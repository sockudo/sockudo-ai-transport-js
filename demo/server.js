import { createServer as createHttpServer } from "node:http";
import { createHash, createHmac } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { convertToModelMessages, streamText } from "ai";
import { createServer as createViteServer } from "vite";
import { createSockudoRealtimeClient } from "@sockudo/ai-transport";
import {
  createServerTransport,
  vercelTurnEndReason,
} from "@sockudo/ai-transport/vercel";

const rootDir = dirname(fileURLToPath(import.meta.url));
const sockudoRoot = resolve(rootDir, "../../sockudo");
await loadEnv(resolve(sockudoRoot, ".env"));

if (!process.env.AI_GATEWAY_API_KEY && process.env.VERCEL_API_KEY) {
  process.env.AI_GATEWAY_API_KEY = process.env.VERCEL_API_KEY;
}

const config = {
  appId: process.env.SOCKUDO_APP_ID ?? "app-id",
  appKey: process.env.SOCKUDO_APP_KEY ?? "app-key",
  appSecret: process.env.SOCKUDO_APP_SECRET ?? "app-secret",
  channelName: process.env.SOCKUDO_CHANNEL_NAME ?? "private-ai-demo-final",
  host: process.env.SOCKUDO_HOST ?? "127.0.0.1",
  port: Number(process.env.SOCKUDO_PORT ?? "6001"),
  model: process.env.SOCKUDO_DEMO_MODEL ?? "openai/gpt-4.1-mini",
};

const vite = await createViteServer({
  root: rootDir,
  configFile: resolve(rootDir, "vite.config.ts"),
  server: { middlewareMode: true },
  appType: "spa",
});

const realtimeClient = await createSockudoRealtimeClient(config.appKey, {
  clientOptions: {
    cluster: "local",
    forceTLS: false,
    enabledTransports: ["ws"],
    wsHost: config.host,
    wsPort: config.port,
    wssPort: config.port,
    protocolVersion: 2,
    channelAuthorization: {
      transport: "fetch",
      endpoint: "http://127.0.0.1:5173/api/channel-auth",
      customHandler(params, callback) {
        callback(null, channelAuth(params.socketId, params.channelName));
      },
    },
    versionedMessages: {
      endpoint: "http://127.0.0.1:5173/api/versioned-messages",
    },
  },
});

const serverTransport = createServerTransport({
  client: realtimeClient,
  channelName: config.channelName,
  onError(error) {
    console.error("[sockudo-ai-demo] server transport error", {
      code: error.code,
      statusCode: error.statusCode,
      message: error.message,
    });
  },
});

const server = createHttpServer(async (request, response) => {
  try {
    if (request.url === "/api/config" && request.method === "GET") {
      sendJson(response, 200, {
        appKey: config.appKey,
        channelName: config.channelName,
        host: config.host,
        port: config.port,
        model: config.model,
      });
      return;
    }

    if (request.url === "/api/channel-auth" && request.method === "POST") {
      await handleChannelAuth(request, response);
      return;
    }

    if (
      request.url === "/api/versioned-messages" &&
      request.method === "POST"
    ) {
      await handleVersionedMessages(request, response);
      return;
    }

    if (request.url === "/api/chat" && request.method === "POST") {
      await handleChat(request, response);
      return;
    }

    vite.middlewares(request, response, (error) => {
      if (error) {
        vite.ssrFixStacktrace(error);
        console.error("[sockudo-ai-demo] vite middleware error", {
          message: error instanceof Error ? error.message : String(error),
        });
        response.statusCode = 500;
        response.end("internal server error");
      }
    });
  } catch (error) {
    console.error("[sockudo-ai-demo] request failed", {
      message: error instanceof Error ? error.message : String(error),
    });
    if (!response.headersSent) {
      response.statusCode = 500;
      response.end("internal server error");
    }
  }
});

server.listen(5173, "127.0.0.1", () => {
  console.log("[sockudo-ai-demo] ready at http://127.0.0.1:5173");
  console.log("[sockudo-ai-demo] sockudo ws target", {
    host: config.host,
    port: config.port,
    channelName: config.channelName,
    model: config.model,
  });
});

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

async function handleChat(request, response) {
  const body = await readJson(request);
  if (!body.turnId || !body.invocationId || !body.inputEventId) {
    sendJson(response, 400, { error: "missing Sockudo AI turn metadata" });
    return;
  }

  const turn = serverTransport.newTurn({
    turnId: body.turnId,
    invocationId: body.invocationId,
    inputEventId: body.inputEventId,
    clientId: typeof body.clientId === "string" ? body.clientId : undefined,
    parent: typeof body.parent === "string" ? body.parent : undefined,
    forkOf: typeof body.forkOf === "string" ? body.forkOf : undefined,
    onAbort: async (write) => {
      await write({ type: "abort" });
    },
    onError(error) {
      console.error("[sockudo-ai-demo] turn error", {
        code: error.code,
        statusCode: error.statusCode,
        message: error.message,
      });
    },
  });

  response.statusCode = 202;
  response.end("accepted");

  void runTurn(turn, body).catch((error) => {
    console.error("[sockudo-ai-demo] turn failed", {
      message: error instanceof Error ? error.message : String(error),
    });
  });
}

async function runTurn(turn, body) {
  await turn.start();

  const messages = normalizeMessages(body);
  const modelMessages = await convertToModelMessages(messages, {
    ignoreIncompleteToolCalls: true,
  });
  const result = streamText({
    model: config.model,
    system:
      "You are a concise assistant used to verify Sockudo AI Transport realtime streaming. Answer the user's latest request directly in one or two short sentences. Do not repeat phrases, restate the transport name unless asked, or continue after the answer is complete.",
    messages: modelMessages,
    maxOutputTokens: 120,
  });
  const uiStream = result.toUIMessageStream({
    originalMessages: messages,
  });
  const pipeResult = await turn.streamResponse(uiStream);
  const reason = await vercelTurnEndReason(pipeResult, result.finishReason);
  await turn.end(reason);
}

async function handleVersionedMessages(request, response) {
  const body = await readJson(request);
  const channel = requireString(body.channel, "channel");
  if (channel !== config.channelName) {
    sendJson(response, 400, { error: "unexpected channel" });
    return;
  }

  switch (body.action) {
    case "publish_create": {
      const sockudoResponse = await sockudoRequest(
        "POST",
        `/apps/${config.appId}/events`,
        {
          name: body.name ?? "sockudo:message.create",
          channel,
          data: encodePublishData(body.data),
          extras: normalizeExtras(body.extras),
          message_id: requireString(body.messageId, "messageId"),
          client_id: optionalString(body.clientId),
          socket_id: optionalString(body.socketId),
          op_id: optionalString(body.opId),
        },
      );
      sendJson(
        response,
        200,
        normalizeAck(sockudoResponse, body.messageSerial),
      );
      return;
    }
    case "message_append": {
      const messageSerial = requireString(body.messageSerial, "messageSerial");
      const sockudoResponse = await sockudoRequest(
        "POST",
        `/apps/${config.appId}/channels/${encodeURIComponent(channel)}/messages/${encodeURIComponent(messageSerial)}/${
          body.data === "" ? "update" : "append"
        }`,
        mutationBody(body),
      );
      sendJson(response, 200, normalizeAck(sockudoResponse, messageSerial));
      return;
    }
    case "message_update": {
      const messageSerial = requireString(body.messageSerial, "messageSerial");
      const sockudoResponse = await sockudoRequest(
        "POST",
        `/apps/${config.appId}/channels/${encodeURIComponent(channel)}/messages/${encodeURIComponent(messageSerial)}/update`,
        mutationBody(body),
      );
      sendJson(response, 200, normalizeAck(sockudoResponse, messageSerial));
      return;
    }
    case "message_delete": {
      const messageSerial = requireString(body.messageSerial, "messageSerial");
      const sockudoResponse = await sockudoRequest(
        "POST",
        `/apps/${config.appId}/channels/${encodeURIComponent(channel)}/messages/${encodeURIComponent(messageSerial)}/delete`,
        mutationBody(body),
      );
      sendJson(response, 200, normalizeAck(sockudoResponse, messageSerial));
      return;
    }
    case "channel_history": {
      const query = queryString(body.params ?? {});
      const sockudoResponse = await sockudoRequest(
        "GET",
        `/apps/${config.appId}/channels/${encodeURIComponent(channel)}/history${
          query ? `?${query}` : ""
        }`,
      );
      sendJson(response, 200, sockudoResponse);
      return;
    }
    default:
      sendJson(response, 400, {
        error: "unsupported versioned-message action",
      });
  }
}

async function handleChannelAuth(request, response) {
  const body = await readText(request);
  const params = new URLSearchParams(body);
  const socketId = params.get("socket_id");
  const channelName = params.get("channel_name");
  if (!socketId || !channelName || channelName !== config.channelName) {
    sendJson(response, 403, { error: "channel authorization denied" });
    return;
  }
  sendJson(response, 200, channelAuth(socketId, channelName));
}

function channelAuth(socketId, channelName) {
  const signature = createHmac("sha256", config.appSecret)
    .update(`${socketId}:${channelName}`)
    .digest("hex");
  return { auth: `${config.appKey}:${signature}` };
}

function normalizeMessages(body) {
  const messages = Array.isArray(body.messages) ? body.messages : [];
  const includeHistory = process.env.SOCKUDO_DEMO_INCLUDE_HISTORY === "true";
  const history =
    includeHistory && Array.isArray(body.history) ? body.history : [];
  return [...history, ...messages]
    .filter(isUiMessage)
    .map(sanitizeUiMessage)
    .filter(Boolean)
    .slice(-12);
}

function isUiMessage(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.role === "string" &&
    Array.isArray(value.parts)
  );
}

function sanitizeUiMessage(message) {
  if (message.role !== "user" && message.role !== "assistant") {
    return undefined;
  }
  const parts = message.parts
    .map((part) => sanitizePart(part, message.role))
    .filter(Boolean);
  if (parts.length === 0) {
    return undefined;
  }
  return {
    id: typeof message.id === "string" ? message.id : undefined,
    role: message.role,
    parts,
  };
}

function sanitizePart(part, role) {
  if (!part || typeof part !== "object" || part.type !== "text") {
    return undefined;
  }
  const text = typeof part.text === "string" ? part.text.trim() : "";
  if (!text) {
    return undefined;
  }
  return {
    type: "text",
    text: clampText(role === "assistant" ? squashRepeatedLines(text) : text),
  };
}

function squashRepeatedLines(text) {
  const lines = text
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean);
  const compacted = [];
  for (const line of lines) {
    if (compacted.at(-1) !== line) {
      compacted.push(line);
    }
  }
  return compacted.join("\n");
}

function clampText(text) {
  return text.length <= 1600 ? text : `${text.slice(0, 1600)}...`;
}

async function readJson(request) {
  const raw = await readText(request);
  if (raw.length === 0) {
    return {};
  }
  return JSON.parse(raw);
}

async function readText(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function sockudoRequest(method, pathWithQuery, body) {
  const rawBody =
    body === undefined ? undefined : JSON.stringify(compact(body));
  const url = new URL(
    `http://${config.host}:${String(config.port)}${pathWithQuery}`,
  );
  const path = url.pathname;
  const params = Object.fromEntries(url.searchParams.entries());
  params.auth_key = config.appKey;
  params.auth_timestamp = String(Math.floor(Date.now() / 1000));
  params.auth_version = "1.0";
  if (rawBody !== undefined) {
    params.body_md5 = createHash("md5").update(rawBody).digest("hex");
  }
  const sortedQuery = new URLSearchParams(
    Object.entries(params).sort(([left], [right]) => left.localeCompare(right)),
  ).toString();
  const stringToSign = [method, path, sortedQuery].join("\n");
  const signature = createHmac("sha256", config.appSecret)
    .update(stringToSign)
    .digest("hex");
  url.search = `${sortedQuery}&auth_signature=${signature}`;

  const requestOptions = {
    method,
    headers:
      rawBody === undefined
        ? undefined
        : { "Content-Type": "application/json" },
  };
  if (rawBody !== undefined) {
    requestOptions.body = rawBody;
  }
  const sockudoResponse = await fetch(url, requestOptions);
  const text = await sockudoResponse.text();
  let payload;
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    payload = { error: text };
  }
  if (!sockudoResponse.ok) {
    const error = new Error(
      payload.message ?? payload.error ?? "Sockudo request failed",
    );
    error.statusCode = sockudoResponse.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

function mutationBody(body) {
  return compact({
    data: body.data,
    name: body.name,
    extras: normalizeExtras(body.extras),
    clear_fields: body.clearFields,
    client_id: body.clientId,
    socket_id: body.socketId,
    description: body.description,
    metadata: body.metadata,
    op_id: body.opId,
  });
}

function normalizeExtras(extras) {
  if (!extras || typeof extras !== "object") {
    return extras;
  }
  const root = { ...extras };
  if (!root.ai || typeof root.ai !== "object") {
    return root;
  }
  const ai = { ...root.ai };
  if (ai.codec && typeof ai.codec === "object") {
    ai.codec = Object.fromEntries(
      Object.entries(ai.codec).map(([key, value]) => [toKebabCase(key), value]),
    );
  }
  root.ai = ai;
  return root;
}

function encodePublishData(data) {
  if (typeof data === "string") {
    return data;
  }
  return JSON.stringify(data ?? null);
}

function normalizeAck(payload, fallbackMessageSerial) {
  const ack =
    payload.channels && typeof payload.channels === "object"
      ? payload.channels[config.channelName]
      : payload;
  if (!ack || typeof ack !== "object") {
    return {
      messageSerial: fallbackMessageSerial,
    };
  }
  return {
    messageSerial:
      ack.message_serial ?? ack.messageSerial ?? fallbackMessageSerial,
    historySerial: ack.history_serial ?? ack.historySerial,
    deliverySerial: ack.delivery_serial ?? ack.deliverySerial,
    versionSerial: ack.version_serial ?? ack.versionSerial,
    status: ack.status,
  };
}

function requireString(value, name) {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`missing ${name}`);
  }
  return value;
}

function optionalString(value) {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function compact(value) {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  );
}

function queryString(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      search.set(toSnakeCase(key), String(value));
    }
  }
  return search.toString();
}

function toSnakeCase(value) {
  return value.replace(/[A-Z]/gu, (letter) => `_${letter.toLowerCase()}`);
}

function toKebabCase(value) {
  return value.replace(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`);
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json",
  });
  response.end(JSON.stringify(payload));
}

async function loadEnv(path) {
  let content;
  try {
    content = await readFile(path, "utf8");
  } catch {
    return;
  }
  for (const line of content.split(/\r?\n/u)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const index = trimmed.indexOf("=");
    if (index === -1) {
      continue;
    }
    const key = trimmed.slice(0, index).trim();
    const value = trimmed
      .slice(index + 1)
      .trim()
      .replace(/^['"]|['"]$/gu, "");
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function shutdown() {
  serverTransport.close();
  realtimeClient.close();
  server.close(() => {
    void vite.close().then(() => process.exit(0));
  });
}
