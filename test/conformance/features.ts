export interface FeatureReceipt {
  feature: string;
  specFile: string;
  status: "covered" | "guarded" | "chaos-lite";
}

export const FEATURE_RECEIPTS: readonly FeatureReceipt[] = [
  {
    feature: "Golden transcript replay",
    specFile: "test/conformance/golden-replay.test.ts",
    status: "covered",
  },
  {
    feature: "Golden transcript produce",
    specFile: "test/conformance/golden-produce.test.ts",
    status: "guarded",
  },
  {
    feature: "Token streaming and rollup content equality",
    specFile: "test/conformance/golden-replay.test.ts",
    status: "covered",
  },
  {
    feature: "Cancellation filters and cancelled turns",
    specFile: "test/conformance/golden-replay.test.ts",
    status: "covered",
  },
  {
    feature: "Reconnection and history fallback",
    specFile: "test/conformance/golden-produce.test.ts",
    status: "guarded",
  },
  {
    feature: "Multi-device observer rendering and active turns",
    specFile: "src/react/index.test.ts",
    status: "covered",
  },
  {
    feature: "History/replay paging and branch materialization",
    specFile: "test/conformance/golden-replay.test.ts",
    status: "covered",
  },
  {
    feature: "Branching edit/regenerate/sibling navigation",
    specFile: "test/conformance/golden-replay.test.ts",
    status: "covered",
  },
  {
    feature: "Interruption cancel-then-send/send-alongside",
    specFile: "src/core/transport/client-transport.test.ts",
    status: "covered",
  },
  {
    feature: "Concurrent turns and waitForTurn routing",
    specFile: "test/conformance/golden-replay.test.ts",
    status: "covered",
  },
  {
    feature: "Tool calling server/client continuation",
    specFile: "src/vercel/transport/chat-transport.test.ts",
    status: "covered",
  },
  {
    feature: "Human-in-the-loop suspended continuation",
    specFile: "test/conformance/golden-replay.test.ts",
    status: "covered",
  },
  {
    feature: "Optimistic update POST failure and race reconciliation",
    specFile: "src/core/transport/client-transport.test.ts",
    status: "covered",
  },
  {
    feature: "Agent presence status flow",
    specFile: "src/react/index.test.ts",
    status: "covered",
  },
  {
    feature: "Chain-of-thought reasoning multiplexing",
    specFile: "src/vercel/codec/index.test.ts",
    status: "covered",
  },
  {
    feature: "Double texting patterns",
    specFile: "src/vercel/transport/chat-transport.test.ts",
    status: "covered",
  },
  {
    feature: "Chaos-lite websocket drop stages",
    specFile: "test/conformance/chaos-lite.test.ts",
    status: "chaos-lite",
  },
  {
    feature: "Clock skew serial determinism",
    specFile: "test/conformance/chaos-lite.test.ts",
    status: "chaos-lite",
  },
  {
    feature: "Slow-consumer stream backpressure",
    specFile: "test/conformance/chaos-lite.test.ts",
    status: "chaos-lite",
  },
];
