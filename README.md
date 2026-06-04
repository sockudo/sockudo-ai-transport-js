# `@sockudo/ai-transport`

TypeScript SDK for Sockudo AI Transport.

This package is a 1:1 API-parity port of `@ably/ai-transport` targeting the Sockudo AI Transport
wire protocol. The realtime substrate is the existing `@sockudo/client` SDK peer dependency; this
package must not duplicate connection, protocol, recovery, history, or mutation logic that belongs
there. Only the future `src/realtime/` adapter may import `@sockudo/client`.

## Quickstart

```ts
import { version } from "@sockudo/ai-transport";

console.log(version);
```

Transport, codec, React, and Vercel examples will be added as the implementation prompts land.

## Entry Points

- `@sockudo/ai-transport`
- `@sockudo/ai-transport/react`
- `@sockudo/ai-transport/vercel`
- `@sockudo/ai-transport/vercel/react`

Each entry ships ESM, UMD-for-CommonJS, and declaration files.

## Protocol Sources

- `sockudo/plans/ai-transport/02-sdk-prompts.md`
- `sockudo/docs/specs/ai-transport-wire-protocol.md`

Wire names, header keys, error codes, defaults, and public type names are frozen by those sources.
