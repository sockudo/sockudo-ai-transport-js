# `@sockudo/ai-transport`

TypeScript SDK for Sockudo AI Transport.

This package is a 1:1 API-parity port of `@ably/ai-transport` targeting the Sockudo AI Transport
wire protocol. The realtime substrate is the existing `@sockudo/client` SDK peer dependency; this
package does not duplicate connection, protocol, recovery, history, or mutation logic that belongs
there. Only `src/realtime/` imports `@sockudo/client`.

## Install

```bash
pnpm add @sockudo/ai-transport @sockudo/client
```

React and Vercel helpers use optional peers:

```bash
pnpm add react react-dom ai @ai-sdk/react
```

## Quickstart: Vercel `useChat`

The Vercel path mirrors Ably's getting-started flow with Sockudo channel auth, versioned-message
proxying, and `streamText` in a route handler.

```tsx
import { ChatTransportProvider } from "@sockudo/ai-transport/vercel/react";
```

See `demo/nextjs-usechat` and `docs/snippets/generated.md#usechat-provider`.

## Quickstart: Core SDK

The core path uses `TransportProvider`, `useView`, `send`, `edit`, `regenerate`, and multiple branch
views without Vercel `useChat`.

```tsx
import { TransportProvider, useView } from "@sockudo/ai-transport/react";
```

See `demo/nextjs-core-sdk` and `docs/snippets/generated.md#core-provider`.

## Run Demos

```bash
make demo       # Next.js useChat app + Sockudo compose
make demo-core  # Core SDK app + Sockudo compose
make demo-node  # Standalone Node agent + Sockudo compose
```

The cold path is designed to reach a working chat in under 15 minutes on a machine with Docker, Node
20+, pnpm, and a model provider key available as `AI_GATEWAY_API_KEY` or `VERCEL_API_KEY`.

## Entry Points

- `@sockudo/ai-transport`
- `@sockudo/ai-transport/react`
- `@sockudo/ai-transport/vercel`
- `@sockudo/ai-transport/vercel/react`

Each entry ships ESM, UMD-for-CommonJS, and declaration files.

## Compatibility Matrix

These lanes are part of CI for the `0.1.x` release line.

| Surface        | Supported range                                  | CI evidence                                                                |
| -------------- | ------------------------------------------------ | -------------------------------------------------------------------------- |
| Node.js        | 20, 22                                           | `validate` and `integration` matrix                                        |
| Browsers       | Last 2 evergreen families via Playwright engines | `browser-smoke` on Chromium, Firefox, WebKit against `demo/nextjs-usechat` |
| React          | 18, 19                                           | `react-compat` matrix                                                      |
| Vercel AI SDK  | `ai` v6                                          | locked dev lane plus peer range `^6`                                       |
| Sockudo server | 4.x with AI Transport wire protocol v1           | pinned integration server SHA `f66434eab44e688d3df42e56d8ebaf9aba6b1575`   |
| Sockudo client | `@sockudo/client` `^1.3.0`                       | peer dependency and integration adapter tests                              |

When `@sockudo/client` exposes server handshake feature flags, the SDK checks for `ai-transport`
during client transport construction. If a server explicitly advertises feature flags without
`ai-transport`, construction throws `ErrorInfo` code `104007` with a clear configuration error.

## Protocol Sources

- `sockudo/plans/ai-transport/02-sdk-prompts.md`
- `sockudo/docs/specs/ai-transport-wire-protocol.md`

Wire names, header keys, error codes, defaults, and public type names are frozen by those sources.

## Documentation

- `docs/README.md` for guides and quickstarts.
- `FEATURE_PARITY.md` for the generated feature parity receipt.
- `docs/api/reference` after running `pnpm docs:build`.
- `docs/release.md` for release, provenance, CDN/UMD artifact, and dependency policy notes.
- `SECURITY.md` for vulnerability disclosure.
