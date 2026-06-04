# Sockudo AI Transport Feature Parity Receipt

Pinned Sockudo server SHA: `254472ed39e7069342de196e70468f782136dd54`

This receipt is generated from the permanent conformance-suite manifest and is checked by
`test/conformance/feature-parity.test.ts`.

| Feature                                                | Spec file                                   | Status     |
| ------------------------------------------------------ | ------------------------------------------- | ---------- |
| Golden transcript replay                               | test/conformance/golden-replay.test.ts      | covered    |
| Golden transcript produce                              | test/conformance/golden-produce.test.ts     | guarded    |
| Token streaming and rollup content equality            | test/conformance/golden-replay.test.ts      | covered    |
| Cancellation filters and cancelled turns               | test/conformance/golden-replay.test.ts      | covered    |
| Reconnection and history fallback                      | test/conformance/golden-produce.test.ts     | guarded    |
| Multi-device observer rendering and active turns       | src/react/index.test.ts                     | covered    |
| History/replay paging and branch materialization       | test/conformance/golden-replay.test.ts      | covered    |
| Branching edit/regenerate/sibling navigation           | test/conformance/golden-replay.test.ts      | covered    |
| Interruption cancel-then-send/send-alongside           | src/core/transport/client-transport.test.ts | covered    |
| Concurrent turns and waitForTurn routing               | test/conformance/golden-replay.test.ts      | covered    |
| Tool calling server/client continuation                | src/vercel/transport/chat-transport.test.ts | covered    |
| Human-in-the-loop suspended continuation               | test/conformance/golden-replay.test.ts      | covered    |
| Optimistic update POST failure and race reconciliation | src/core/transport/client-transport.test.ts | covered    |
| Agent presence status flow                             | src/react/index.test.ts                     | covered    |
| Chain-of-thought reasoning multiplexing                | src/vercel/codec/index.test.ts              | covered    |
| Double texting patterns                                | src/vercel/transport/chat-transport.test.ts | covered    |
| Chaos-lite websocket drop stages                       | test/conformance/chaos-lite.test.ts         | chaos-lite |
| Clock skew serial determinism                          | test/conformance/chaos-lite.test.ts         | chaos-lite |
| Slow-consumer stream backpressure                      | test/conformance/chaos-lite.test.ts         | chaos-lite |
