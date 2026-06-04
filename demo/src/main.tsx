import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useChat } from "@ai-sdk/react";
import Sockudo from "@sockudo/client";
import { SockudoProvider } from "@sockudo/client/react";
import type { ChatTransport as AiSdkChatTransport, UIMessage } from "ai";
import {
  ChatTransportProvider,
  useActiveTurns,
  useChatTransport,
  useMessageSync,
  useView,
} from "@sockudo/ai-transport/vercel/react";
import "./styles.css";

interface DemoConfig {
  appKey: string;
  channelName: string;
  host: string;
  port: number;
  model: string;
}

function App(): React.ReactElement {
  const [config, setConfig] = useState<DemoConfig | undefined>();
  const [configError, setConfigError] = useState<string | undefined>();

  useEffect(() => {
    void fetch("/api/config")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`config request failed: ${String(response.status)}`);
        }
        return response.json() as Promise<DemoConfig>;
      })
      .then(setConfig)
      .catch((error: unknown) => {
        setConfigError(error instanceof Error ? error.message : String(error));
      });
  }, []);

  if (configError) {
    return <main className="shell">Configuration failed: {configError}</main>;
  }
  if (!config) {
    return <main className="shell">Loading Sockudo AI Transport demo...</main>;
  }
  return <ConnectedApp config={config} />;
}

function ConnectedApp({ config }: { config: DemoConfig }): React.ReactElement {
  const clientId = useMemo(
    () => `demo-${Math.random().toString(36).slice(2, 9)}`,
    [],
  );
  const client = useMemo(
    () =>
      new Sockudo(config.appKey, {
        cluster: "local",
        forceTLS: false,
        enabledTransports: ["ws"],
        wsHost: config.host,
        wsPort: config.port,
        wssPort: config.port,
        protocolVersion: 2,
        clientId,
        channelAuthorization: {
          transport: "fetch",
          endpoint: "/api/channel-auth",
        },
        versionedMessages: {
          endpoint: "/api/versioned-messages",
        },
      }),
    [clientId, config.appKey, config.host, config.port],
  );

  useEffect(() => {
    return () => {
      client.disconnect();
    };
  }, [client]);

  return (
    <SockudoProvider client={client}>
      <ChatTransportProvider channelName={config.channelName} api="/api/chat">
        <ChatExperience config={config} clientId={clientId} />
      </ChatTransportProvider>
    </SockudoProvider>
  );
}

function ChatExperience({
  config,
  clientId,
}: {
  config: DemoConfig;
  clientId: string;
}): React.ReactElement {
  const { chatTransport, transport, chatTransportError, transportError } =
    useChatTransport();
  const chat = useChat({
    id: config.channelName,
    transport: chatTransport as unknown as AiSdkChatTransport<UIMessage>,
  });
  const view = useView({ limit: 30 });
  const activeTurns = useActiveTurns();
  const conversationRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState(
    "Say hello over Sockudo AI Transport in one sentence.",
  );

  useMessageSync({
    setMessages: chat.setMessages as unknown as Parameters<
      typeof useMessageSync
    >[0]["setMessages"],
  });

  const activeTurnCount = Array.from(activeTurns.values()).reduce(
    (total, turns) => total + turns.size,
    0,
  );
  const canStop = chat.status === "streaming" || activeTurnCount > 0;
  useEffect(() => {
    const node = conversationRef.current;
    if (!node) {
      return;
    }
    node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [chat.messages.length, chat.status]);

  return (
    <main className="shell">
      <section className="topbar">
        <div>
          <h1>Sockudo AI Transport</h1>
          <p>
            Channel <strong>{config.channelName}</strong> · model{" "}
            <strong>{config.model}</strong>
          </p>
        </div>
        <div className="status-grid">
          <Status label="client" value={clientId} />
          <Status label="chat" value={chat.status} />
          <Status label="view" value={`${String(view.messages.length)} msgs`} />
          <Status label="turns" value={String(activeTurnCount)} />
        </div>
      </section>

      {(chatTransportError || transportError || chat.error) && (
        <section className="error-band">
          {chatTransportError?.message ??
            transportError?.message ??
            chat.error?.message}
        </section>
      )}

      <section className="workspace">
        <div ref={conversationRef} className="conversation" aria-live="polite">
          {chat.messages.length === 0 ? (
            <div className="empty-state">
              Open this URL in a second tab to verify multi-device sync, then
              send a message from either tab.
            </div>
          ) : (
            chat.messages.map((message) => (
              <MessageBubble key={message.id} message={message as UIMessage} />
            ))
          )}
        </div>

        <aside className="inspector">
          <h2>Realtime View</h2>
          <dl>
            <dt>hasOlder</dt>
            <dd>{view.hasOlder ? "yes" : "no"}</dd>
            <dt>loading</dt>
            <dd>{view.loading ? "yes" : "no"}</dd>
            <dt>nodes</dt>
            <dd>{view.nodes.length}</dd>
          </dl>
          <button
            type="button"
            className="secondary"
            onClick={() => void view.loadOlder(30)}
            disabled={view.loading}
          >
            Load Older
          </button>
        </aside>
      </section>

      <form
        className="composer"
        onSubmit={(event) => {
          event.preventDefault();
          const text = draft.trim();
          if (!text) {
            return;
          }
          setDraft("");
          void chat.sendMessage({ text });
        }}
      >
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.currentTarget.value)}
          placeholder="Type a message"
          rows={3}
        />
        <div className="actions">
          <button type="submit" disabled={!draft.trim()}>
            Send
          </button>
          <button
            type="button"
            className="secondary"
            disabled={!canStop}
            onClick={() => {
              chat.stop();
              void transport.cancel({ own: true });
            }}
          >
            Stop
          </button>
        </div>
      </form>
    </main>
  );
}

function Status({
  label,
  value,
}: {
  label: string;
  value: string;
}): React.ReactElement {
  return (
    <div className="status">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function MessageBubble({ message }: { message: UIMessage }): React.ReactNode {
  const parts = message.parts.filter(isVisiblePart);
  if (parts.length === 0) {
    return null;
  }
  return (
    <article className={`message ${message.role}`}>
      <div className="avatar">{message.role === "user" ? "U" : "A"}</div>
      <div className="bubble">
        <header>{message.role === "user" ? "You" : "Assistant"}</header>
        {parts.map((part, index) => (
          <Part key={`${message.id}-${String(index)}`} part={part} />
        ))}
      </div>
    </article>
  );
}

function Part({ part }: { part: UIMessage["parts"][number] }): React.ReactNode {
  if (part.type === "text") {
    return part.text.trim() ? <p>{part.text}</p> : null;
  }
  if (part.type === "reasoning") {
    return part.text.trim() ? <p className="reasoning">{part.text}</p> : null;
  }
  if (part.type === "dynamic-tool") {
    const record = recordPart(part);
    const state = typeof record.state === "string" ? record.state : "tool";
    const name = typeof record.toolName === "string" ? record.toolName : "tool";
    return (
      <div className="tool-pill">
        <span>{name}</span>
        <strong>{state.replaceAll("-", " ")}</strong>
      </div>
    );
  }
  if (part.type === "file") {
    const record = recordPart(part);
    const url = typeof record.url === "string" ? record.url : "";
    return (
      <a className="attachment" href={url} target="_blank" rel="noreferrer">
        {typeof record.filename === "string" ? record.filename : url}
      </a>
    );
  }
  if (part.type === "source-url") {
    const record = recordPart(part);
    const url = typeof record.url === "string" ? record.url : "";
    return (
      <a className="source" href={url} target="_blank" rel="noreferrer">
        {typeof record.title === "string" ? record.title : url}
      </a>
    );
  }
  if (part.type === "data-error") {
    return (
      <p className="error-text">{String(recordPart(part).data ?? "Error")}</p>
    );
  }
  return null;
}

function isVisiblePart(part: UIMessage["parts"][number]): boolean {
  if (part.type === "text" || part.type === "reasoning") {
    const text = recordPart(part).text;
    return typeof text === "string" && text.trim().length > 0;
  }
  if (part.type === "dynamic-tool") {
    return true;
  }
  if (part.type === "file" || part.type === "source-url") {
    return true;
  }
  return part.type === "data-error";
}

function recordPart(part: UIMessage["parts"][number]): Record<string, unknown> {
  return part as unknown as Record<string, unknown>;
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
