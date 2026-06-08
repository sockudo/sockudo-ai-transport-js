import { after } from "next/server";
import { streamText } from "ai";
import { createServerTransport, vercelTurnEndReason } from "@sockudo/ai-transport/vercel";
import { config, realtimeClient } from "../_lib/sockudo";

const transport = createServerTransport({
  client: realtimeClient(),
  channelName: config.channelName,
});

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json()) as Record<string, unknown>;
  const turnId = requireString(body.turnId, "turnId");
  const invocationId = requireString(body.invocationId, "invocationId");
  const inputEventId = requireString(body.inputEventId, "inputEventId");
  const clientId = optionalString(body.clientId);
  const turn = transport.newTurn({
    turnId,
    invocationId,
    inputEventId,
    ...(clientId === undefined ? {} : { clientId }),
    onCancel(request) {
      return (
        request.filter.all === true ||
        request.turnOwners.get(turnId) === clientId
      );
    },
  });

  // @docs-snippet usechat-route
  after(async () => {
    await turn.start();
    const result = streamText({
      model: process.env.SOCKUDO_DEMO_MODEL ?? "openai/gpt-4.1-mini",
      prompt: latestText(body),
      maxOutputTokens: 160,
    });
    const uiStream = result.toUIMessageStream() as unknown as Parameters<
      typeof turn.streamResponse
    >[0];
    const pipe = await turn.streamResponse(uiStream);
    await turn.end(await vercelTurnEndReason(pipe, Promise.resolve(result.finishReason)));
  });
  // @docs-snippet-end

  return new Response(null, { status: 202 });
}

function latestText(body: Record<string, unknown>): string {
  const messages = Array.isArray(body.messages) ? body.messages : [];
  const last = messages.at(-1);
  if (!last || typeof last !== "object") {
    return "Say hello over Sockudo AI Transport.";
  }
  const parts = (last as { parts?: unknown }).parts;
  if (!Array.isArray(parts)) {
    return "Say hello over Sockudo AI Transport.";
  }
  return parts
    .map((part) =>
      part && typeof part === "object" && "text" in part
        ? String((part as { text?: unknown }).text ?? "")
        : "",
    )
    .join("")
    .trim();
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`missing ${field}`);
  }
  return value;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}
