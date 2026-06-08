"use client";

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
import { useEffect, useMemo, useState } from "react";

interface DemoConfig {
  appKey: string;
  channelName: string;
  host: string;
  port: number;
}

export default function Page(): React.ReactElement {
  const [config, setConfig] = useState<DemoConfig>();

  useEffect(() => {
    void fetch("/api/config")
      .then((response) => response.json() as Promise<DemoConfig>)
      .then(setConfig);
  }, []);

  if (!config) {
    return <main className="boot">Loading Sockudo AI Transport...</main>;
  }
  return <UseChatDemo config={config} />;
}

function UseChatDemo({ config }: { config: DemoConfig }): React.ReactElement {
  const clientId = useMemo(
    () => `usechat-${Math.random().toString(36).slice(2)}`,
    [],
  );
  const client = useMemo(
    () => {
      const options = {
        cluster: "local",
        forceTLS: false,
        enabledTransports: ["ws"],
        wsHost: config.host,
        wsPort: config.port,
        wssPort: config.port,
        protocolVersion: 2,
        clientId,
        channelAuthorization: { transport: "ajax", endpoint: "/api/channel-auth" },
        versionedMessages: { endpoint: "/api/versioned-messages" },
      } as unknown as ConstructorParameters<typeof Sockudo>[1];
      return new Sockudo(config.appKey, options);
    },
    [clientId, config.appKey, config.host, config.port],
  );

  useEffect(() => () => client.disconnect(), [client]);

  return (
    <SockudoProvider client={client}>
      {/* @docs-snippet usechat-provider */}
      <ChatTransportProvider
        api="/api/chat"
        channelName={config.channelName}
        chatOptions={{
          prepareSendMessagesRequest(context) {
            return {
              headers: { "x-demo-trigger": context.trigger },
              body: { demoHistoryCount: context.history.length },
            };
          },
        }}
      >
        <ChatConsole channelName={config.channelName} />
      </ChatTransportProvider>
      {/* @docs-snippet-end */}
    </SockudoProvider>
  );
}

function ChatConsole({
  channelName,
}: {
  channelName: string;
}): React.ReactElement {
  const { chatTransport, transportError } = useChatTransport();
  const chat = useChat<UIMessage>({
    id: channelName,
    transport: chatTransport as unknown as AiSdkChatTransport<UIMessage>,
  });
  const view = useView({ limit: 50 });
  const activeTurns = useActiveTurns();
  const [draft, setDraft] = useState("Say hello over Sockudo AI Transport.");

  // @docs-snippet usechat-sync
  useMessageSync({
    setMessages: chat.setMessages as unknown as Parameters<
      typeof useMessageSync
    >[0]["setMessages"],
  });
  // @docs-snippet-end

  const activeTurnCount = Array.from(activeTurns.values()).reduce(
    (count, turns) => count + turns.size,
    0,
  );

  return (
    <main className="app-shell">
      <header>
        <p>Sockudo AI Transport</p>
        <h1>Vercel useChat quickstart</h1>
        <span>{activeTurnCount > 0 ? "streaming" : "idle"}</span>
      </header>
      {transportError && <p className="error">{transportError.message}</p>}
      <section className="messages" aria-live="polite">
        {chat.messages.map((message) => (
          <article key={message.id} className={message.role}>
            <strong>{message.role}</strong>
            <p>{message.parts.map((part) => ("text" in part ? part.text : "")).join("")}</p>
          </article>
        ))}
      </section>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (draft.trim()) {
            void chat.sendMessage({ text: draft.trim() });
            setDraft("");
          }
        }}
      >
        <textarea value={draft} onChange={(event) => setDraft(event.target.value)} />
        <button type="submit" disabled={chat.status === "submitted"}>
          Send
        </button>
        <button type="button" onClick={() => void chat.stop()}>
          Stop
        </button>
        <button type="button" onClick={() => void view.loadOlder(50)}>
          Load older
        </button>
      </form>
    </main>
  );
}
