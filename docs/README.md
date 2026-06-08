# Sockudo AI Transport Docs

`@sockudo/ai-transport` follows the `@ably/ai-transport` public API shape while targeting Sockudo's
AI Transport wire protocol. Parity status is tracked in
[`../FEATURE_PARITY.md`](../FEATURE_PARITY.md).

## Quickstarts

- Vercel `useChat`: [`../demo/nextjs-usechat`](../demo/nextjs-usechat)
- Core SDK: [`../demo/nextjs-core-sdk`](../demo/nextjs-core-sdk)
- Standalone Node agent: [`../demo/node-agent`](../demo/node-agent)

Run the default chat demo:

```bash
make demo
```

## Concepts

- [Sessions](concepts/sessions.md)
- [Turns](concepts/turns.md)
- [Transport](concepts/transport.md)
- [Codec](concepts/codec.md)
- [Conversation tree](concepts/tree.md)

## Guides

- [Custom codec](guides/custom-codec.md)
- [Errors](guides/errors.md)
- [Troubleshooting](guides/troubleshooting.md)
- [Generated snippets](snippets/generated.md)

Snippet references used by these docs:

- snippet:usechat-provider
- snippet:usechat-sync
- snippet:usechat-route
- snippet:core-provider
- snippet:core-branch-views
- snippet:core-route
- snippet:node-agent-poke
- snippet:node-agent-suspended
