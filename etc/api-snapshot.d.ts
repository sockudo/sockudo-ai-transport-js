// core
export { version } from "./version.js";
export { EVENT_AI_CANCEL, EVENT_AI_INPUT, EVENT_AI_OUTPUT, EVENT_AI_TURN_END, EVENT_AI_TURN_START, HEADER_CODEC_MESSAGE_ID, HEADER_DISCRETE, HEADER_ERROR_CODE, HEADER_ERROR_MESSAGE, HEADER_EVENT_ID, HEADER_FORK_OF, HEADER_INPUT_CLIENT_ID, HEADER_INVOCATION_ID, HEADER_MSG_REGENERATE, HEADER_PARENT, HEADER_ROLE, HEADER_STATUS, HEADER_STREAM, HEADER_STREAM_ID, HEADER_TURN_CLIENT_ID, HEADER_TURN_CONTINUE, HEADER_TURN_ID, HEADER_TURN_REASON, } from "./constants.js";
export { ErrorCode, ErrorInfo, errorInfoIs, formatErrorMessage, statusCodeForErrorCode, toErrorInfo, type ErrorInfoOptions, } from "./errors.js";
export { EventEmitter, type EventEmitterOptions, type EventUnsubscribe, type EventsMap, } from "./event-emitter.js";
export { LogLevel, consoleLogger, makeLogger, redactValue, type LogContext, type LogHandler, type Logger, type MakeLoggerOptions, } from "./logger.js";
export { buildTransportHeaders, getCodecHeaders, getTransportHeaders, headerReader, headerWriter, mergeHeaders, stripUndefined, type AiExtras, type BuildTransportHeadersOptions, type HeaderMap, } from "./utils.js";
export * from "./realtime/index.js";
export * from "./core/codec/index.js";
export * from "./core/transport/index.js";
//# sourceMappingURL=index.d.ts.map

// react
export { version } from "../version.js";
import { createElement, type ReactNode } from "react";
import { ErrorInfo } from "../errors.js";
import type { InboundMessage } from "../realtime/index.js";
import { type BranchSelectionIntent, type ClientTransport, type ClientTransportOptions, type TurnNode, type View } from "../core/transport/index.js";
/**
 * Provider props for the generic AI Transport React layer.
 *
 * Final provider stack: use `@sockudo/client/react`'s `SockudoProvider` as the
 * outer realtime client owner, then place this provider inside it with the
 * AI channel name and transport options. This package imports the peer only
 * through `src/realtime/react`, where the Sockudo client is adapted into the
 * realtime seam.
 *
 * Construction errors are caught and exposed by {@link useClientTransport} as
 * `transportError`; children still render under the provider registry.
 */
export type TransportProviderProps<TInput, TOutput, TProjection, TMessage> = Omit<ClientTransportOptions<TInput, TOutput, TProjection, TMessage>, "client" | "channel" | "channelName"> & {
    /**
     * Registry key and Sockudo channel name for unnamed hook lookups.
     *
     * @defaultValue No default; a channel name is required.
     */
    channelName: string;
    /** Child React tree. */
    children?: ReactNode;
};
/**
 * Options for {@link useClientTransport}.
 *
 * Lookup failures return a throwing `InvalidArgument` stub and set
 * `transportError`; when `skip` is true, `transportError` is omitted.
 */
export interface UseClientTransportOptions {
    /**
     * Provider channel name.
     *
     * @defaultValue Nearest provider in the React tree.
     */
    channelName?: string;
    /**
     * Suppresses lookup and returns an inert throwing stub with no error.
     *
     * @defaultValue `false`.
     */
    skip?: boolean;
    /**
     * Subscribes to resolved transport errors.
     *
     * @defaultValue No callback.
     */
    onError?(error: ErrorInfo): void;
}
/**
 * Result returned by {@link useClientTransport}.
 *
 * Missing, skipped, and failed providers expose a transport proxy that throws
 * {@link ErrorInfo} with {@link ErrorCode.InvalidArgument} on property access.
 */
export interface UseClientTransportResult<TInput, TOutput, TProjection, TMessage> {
    /** Resolved transport or a throwing stub. */
    transport: ClientTransport<TInput, TOutput, TProjection, TMessage>;
    /**
     * Provider construction or lookup error.
     *
     * @defaultValue `undefined` when a transport resolves or lookup is skipped.
     */
    transportError?: ErrorInfo;
}
/**
 * Options for view hooks.
 *
 * Without a resolved view, methods that require one throw {@link ErrorInfo}
 * with {@link ErrorCode.InvalidArgument}; snapshot fields remain stable
 * empties for SSR and pre-mount renders.
 */
export interface UseViewOptions<TInput, TMessage> {
    /**
     * Explicit transport.
     *
     * @defaultValue Context transport.
     */
    transport?: ClientTransport<TInput, unknown, unknown, TMessage>;
    /**
     * Explicit view; wins over `transport`.
     *
     * @defaultValue Transport default view.
     */
    view?: View<TInput, TMessage>;
    /**
     * Auto-load page size once per view instance.
     *
     * @defaultValue No automatic load.
     */
    limit?: number;
    /**
     * Suppresses lookup and returns a stable empty handle.
     *
     * @defaultValue `false`.
     */
    skip?: boolean;
}
/**
 * Branch-aware view hook handle.
 *
 * Methods that need a live view throw {@link ErrorInfo} with
 * {@link ErrorCode.InvalidArgument} when no view is resolved.
 */
export interface ViewHandle<TMessage> {
    /** Current visible messages. */
    messages: readonly TMessage[];
    /** Current visible turn nodes. */
    nodes: readonly TurnNode<unknown>[];
    /** Whether older messages can be loaded. */
    hasOlder: boolean;
    /** Whether a load operation is active. */
    loading: boolean;
    /** Latest load error. */
    loadError?: ErrorInfo;
    /** Loads older messages unless already loading. */
    loadOlder(limit?: number): Promise<void>;
    /** Selects a sibling branch. */
    select(id: string, index: number, intent?: BranchSelectionIntent): void;
    /** Gets selected sibling index. */
    getSelectedIndex(id: string): number;
    /** Gets sibling turn nodes. */
    getSiblings(id: string): readonly TurnNode<unknown>[];
    /** Returns whether siblings exist. */
    hasSiblings(id: string): boolean;
    /** Gets a turn node by turn id or codec message id. */
    getNode(id: string): TurnNode<unknown> | undefined;
    /** Sends a user message. */
    send(message: TMessage): Promise<unknown>;
    /** Requests regeneration. */
    regenerate(target: string, parent: string): Promise<unknown>;
    /** Edits a message. */
    edit(messageId: string, message: TMessage): Promise<unknown>;
    /** Updates a message. */
    update(messageId: string, patch: unknown): Promise<unknown>;
}
/**
 * Options for {@link useCreateView}.
 *
 * Without a resolved transport the hook returns the same stable empty handle as
 * {@link useView}; methods that need a live view throw `InvalidArgument`.
 */
export interface UseCreateViewOptions<TInput, TMessage> {
    /**
     * Explicit transport.
     *
     * @defaultValue Context transport.
     */
    transport?: ClientTransport<TInput, unknown, unknown, TMessage>;
    /**
     * Auto-load page size once per owned view instance.
     *
     * @defaultValue No automatic load.
     */
    limit?: number;
    /**
     * Suppresses view creation.
     *
     * @defaultValue `false`.
     */
    skip?: boolean;
}
/**
 * Options for tree hooks.
 *
 * Tree callbacks do not subscribe to tree changes and throw `InvalidArgument`
 * only when called without a resolved transport.
 */
export interface UseTreeOptions<TInput, TMessage> {
    /**
     * Explicit transport.
     *
     * @defaultValue Context transport.
     */
    transport?: ClientTransport<TInput, unknown, unknown, TMessage>;
}
/**
 * Stable tree helper handle.
 *
 * This handle intentionally does not re-render on tree changes; use
 * {@link useView} for reactive branch snapshots.
 */
export interface TreeHandle {
    /** Gets sibling turn nodes without subscribing to tree changes. */
    getSiblings(id: string): readonly TurnNode<unknown>[];
    /** Returns whether siblings exist without subscribing to tree changes. */
    hasSiblings(id: string): boolean;
    /** Gets a turn node without subscribing to tree changes. */
    getNode(id: string): TurnNode<unknown> | undefined;
}
/**
 * Options for {@link useActiveTurns}.
 *
 * Without a resolved transport, the hook returns a stable empty map.
 */
export interface UseActiveTurnsOptions<TInput, TMessage> {
    /**
     * Explicit transport.
     *
     * @defaultValue Context transport.
     */
    transport?: ClientTransport<TInput, unknown, unknown, TMessage>;
}
/**
 * Options for {@link useSockudoMessages}.
 *
 * Without a resolved transport or when skipped, the hook returns a stable empty
 * list.
 */
export interface UseSockudoMessagesOptions<TInput, TMessage> {
    /**
     * Explicit transport.
     *
     * @defaultValue Context transport.
     */
    transport?: ClientTransport<TInput, unknown, unknown, TMessage>;
    /**
     * Suppresses subscription and returns a stable empty list.
     *
     * @defaultValue `false`.
     */
    skip?: boolean;
}
/**
 * Generic hook bundle returned by {@link createTransportHooks}.
 *
 * The bundled hooks share the same baked type parameters and error behavior as
 * the default exports.
 */
export interface TransportHooks<TInput, TOutput, TProjection, TMessage> {
    /** Provider for a channel-keyed transport registry. */
    TransportProvider(props: TransportProviderProps<TInput, TOutput, TProjection, TMessage>): ReturnType<typeof createElement>;
    /** Reads the nearest or named client transport. */
    useClientTransport(options?: UseClientTransportOptions): UseClientTransportResult<TInput, TOutput, TProjection, TMessage>;
    /** Subscribes to a branch-aware view. */
    useView(options?: UseViewOptions<TInput, TMessage>): ViewHandle<TMessage>;
    /** Creates, owns, and subscribes to an additional view. */
    useCreateView(options?: UseCreateViewOptions<TInput, TMessage>): ViewHandle<TMessage>;
    /** Returns stable tree callbacks without re-rendering on tree changes. */
    useTree(options?: UseTreeOptions<TInput, TMessage>): TreeHandle;
    /** Subscribes to active/suspended turn ownership. */
    useActiveTurns(options?: UseActiveTurnsOptions<TInput, TMessage>): Map<string, Set<string>>;
    /** Subscribes to raw normalized inbound messages. */
    useSockudoMessages(options?: UseSockudoMessagesOptions<TInput, TMessage>): readonly InboundMessage[];
}
/**
 * Creates generic React hooks for a specific codec/message type family.
 *
 * @defaultValue Type parameters default to `unknown`.
 *
 * Returned hooks throw only via synchronous handle/stub access for invalid
 * usage; async transport/view methods reject with {@link ErrorInfo}.
 */
export declare function createTransportHooks<TInput = unknown, TOutput = unknown, TProjection = unknown, TMessage = unknown>(): TransportHooks<TInput, TOutput, TProjection, TMessage>;
/**
 * Provides a channel-keyed AI client transport using the outer
 * `@sockudo/client/react` `SockudoProvider`.
 *
 * @defaultValue No default `channelName`; the prop is required.
 *
 * Construction failures are caught and exposed through
 * {@link useClientTransport}; children continue to render.
 */
export declare function TransportProvider(props: TransportProviderProps<unknown, unknown, unknown, unknown>): ReturnType<typeof createElement>;
/**
 * Reads the nearest or named AI client transport.
 *
 * @defaultValue Uses the nearest provider when `channelName` is omitted.
 *
 * Missing, skipped, and failed providers return a throwing `InvalidArgument`
 * stub; `transportError` is set except when `skip` is true.
 */
export declare function useClientTransport(options?: UseClientTransportOptions): UseClientTransportResult<unknown, unknown, unknown, unknown>;
/**
 * Subscribes to a branch-aware view and returns a reactive snapshot handle.
 *
 * @defaultValue Uses the context transport's default view.
 *
 * Snapshot fields are stable empties before mount; methods that require a
 * resolved view throw {@link ErrorInfo} with {@link ErrorCode.InvalidArgument}.
 */
export declare function useView(options?: UseViewOptions<unknown, unknown>): ViewHandle<unknown>;
/**
 * Creates and owns an additional view for the resolved transport.
 *
 * @defaultValue Uses the context transport and performs no automatic history
 * load unless `limit` is provided.
 *
 * The owned view is closed on unmount or transport change; unresolved transports
 * return the stable empty view handle.
 */
export declare function useCreateView(options?: UseCreateViewOptions<unknown, unknown>): ViewHandle<unknown>;
/**
 * Returns stable tree callbacks without subscribing to tree updates.
 *
 * @defaultValue Uses the context transport.
 *
 * Callback access throws `InvalidArgument` only when invoked without a resolved
 * transport.
 */
export declare function useTree(options?: UseTreeOptions<unknown, unknown>): TreeHandle;
/**
 * Subscribes to active/suspended turn ownership.
 *
 * @defaultValue Uses the context transport.
 *
 * Returns a new `Map<clientId, Set<turnId>>` reference for each turn event and a
 * stable empty map without a resolved transport.
 */
export declare function useActiveTurns(options?: UseActiveTurnsOptions<unknown, unknown>): Map<string, Set<string>>;
/**
 * Subscribes to the raw normalized Sockudo inbound message firehose.
 *
 * @defaultValue Uses the context transport and does not subscribe when `skip` is
 * true.
 *
 * The returned array is append-only for a transport instance and resets on
 * transport changes.
 */
export declare function useSockudoMessages(options?: UseSockudoMessagesOptions<unknown, unknown>): readonly InboundMessage[];
//# sourceMappingURL=index.d.ts.map

// vercel
export { version } from "../version.js";
import { type ClientTransport, type ClientTransportOptions, type ServerTransport, type ServerTransportOptions } from "../core/transport/index.js";
export * from "./codec/index.js";
import { type AI, type VercelInput, type VercelOutput, type VercelProjection } from "./codec/index.js";
/**
 * Client transport options for Vercel UI messages.
 *
 * @defaultValue `api` defaults to `"/api/chat"`.
 */
export type VercelClientTransportOptions = Omit<ClientTransportOptions<VercelInput, VercelOutput, VercelProjection, AI.UIMessage>, "api" | "codec"> & {
    /** Server endpoint URL for the HTTP poke.
     *
     * @defaultValue `"/api/chat"`.
     */
    api?: string;
};
/**
 * Server transport options for Vercel UI messages.
 */
export type VercelServerTransportOptions = Omit<ServerTransportOptions<VercelInput, VercelOutput, VercelProjection, AI.UIMessage>, "codec">;
/**
 * Creates a Sockudo client transport pre-bound to {@link UIMessageCodec}.
 *
 * Async methods reject with `ErrorInfo`; synchronous misuse throws `ErrorInfo`
 * with `InvalidArgument`.
 */
export declare function createClientTransport(options: VercelClientTransportOptions): ClientTransport<VercelInput, VercelOutput, VercelProjection, AI.UIMessage>;
/**
 * Creates a Sockudo server transport pre-bound to {@link UIMessageCodec}.
 *
 * Public methods reject with `ErrorInfo`; synchronous misuse throws
 * `ErrorInfo` with `InvalidArgument`.
 */
export declare function createServerTransport(options: VercelServerTransportOptions): ServerTransport<VercelOutput, VercelProjection, AI.UIMessage>;
export * from "./transport/index.js";
//# sourceMappingURL=index.d.ts.map

// vercel/react
export { version } from "../../version.js";
import { createElement, type ReactNode } from "react";
import { ErrorInfo } from "../../errors.js";
import { type TransportHooks, type TransportProviderProps, type TreeHandle, type UseActiveTurnsOptions, type UseClientTransportOptions, type UseClientTransportResult, type UseCreateViewOptions, type UseSockudoMessagesOptions, type UseTreeOptions, type UseViewOptions, type ViewHandle } from "../../react/index.js";
import type { InboundMessage } from "../../realtime/index.js";
import type { ClientTransport } from "../../core/transport/index.js";
import { type ChatTransport, type ChatTransportOptions } from "../transport/index.js";
import { type AI, type VercelInput, type VercelOutput, type VercelProjection } from "../codec/index.js";
type VercelTransport = ClientTransport<VercelInput, VercelOutput, VercelProjection, AI.UIMessage>;
type MessageSetter = (value: readonly AI.UIMessage[] | ((messages: readonly AI.UIMessage[]) => readonly AI.UIMessage[])) => void;
/**
 * Provider props for the Vercel `useChat` transport layer.
 *
 * `chatOptions` is captured by `useMemo([transport, chatOptions])`; callers
 * should pass a referentially stable object to avoid replacing the chat
 * transport between renders.
 *
 * @defaultValue `api` defaults to `"/api/chat"`.
 */
export type ChatTransportProviderProps = Omit<TransportProviderProps<VercelInput, VercelOutput, VercelProjection, AI.UIMessage>, "api" | "codec"> & {
    /** Server endpoint URL for the route handler.
     *
     * @defaultValue `"/api/chat"`.
     */
    api?: string;
    /** Optional Vercel chat adapter hooks; keep this object stable. */
    chatOptions?: ChatTransportOptions;
    /** Child React tree. */
    children?: ReactNode;
};
/**
 * Options for {@link useChatTransport}.
 *
 * Missing, skipped, and failed providers return throwing stubs. Error fields
 * are set except when `skip` is true.
 */
export interface UseChatTransportOptions {
    /**
     * Provider channel name.
     *
     * @defaultValue Nearest chat transport provider.
     */
    channelName?: string;
    /**
     * Suppresses lookup and returns throwing stubs with no error fields.
     *
     * @defaultValue `false`.
     */
    skip?: boolean;
}
/**
 * Result returned by {@link useChatTransport}.
 *
 * Stub access throws {@link ErrorInfo} with
 * {@link ErrorCode.InvalidArgument}; async methods on real transports reject
 * with {@link ErrorInfo}.
 */
export interface UseChatTransportResult {
    /** Resolved Vercel chat transport or a throwing stub. */
    chatTransport: ChatTransport;
    /** Resolved underlying client transport or a throwing stub. */
    transport: VercelTransport;
    /**
     * Chat transport lookup or construction error.
     *
     * @defaultValue `undefined` when resolved or skipped.
     */
    chatTransportError?: ErrorInfo;
    /**
     * Underlying client transport lookup or construction error.
     *
     * @defaultValue `undefined` when resolved or skipped.
     */
    transportError?: ErrorInfo;
}
/**
 * Options for {@link useMessageSync}.
 */
export interface UseMessageSyncOptions {
    /** Vercel `useChat` `setMessages` function. */
    setMessages: MessageSetter;
    /**
     * Provider channel name.
     *
     * @defaultValue Nearest chat transport provider.
     */
    channelName?: string;
    /**
     * Suppresses subscriptions.
     *
     * @defaultValue `false`.
     */
    skip?: boolean;
}
/**
 * Creates a Vercel-typed generic transport hook bundle.
 *
 * @defaultValue Type parameters are fixed to the Vercel UIMessage codec.
 */
export declare function createTransportHooks(): TransportHooks<VercelInput, VercelOutput, VercelProjection, AI.UIMessage>;
/**
 * Provides a Vercel `ChatTransport` and the underlying Vercel-typed client
 * transport for one Sockudo channel.
 *
 * This component wraps the generic {@link TransportProvider} with
 * {@link UIMessageCodec}. It does not close the chat transport on unmount; the
 * underlying generic transport provider owns lifecycle and strict-mode cleanup.
 */
export declare function ChatTransportProvider(props: ChatTransportProviderProps): ReturnType<typeof createElement>;
/**
 * Reads the nearest or named Vercel chat transport.
 *
 * @defaultValue Uses the nearest provider when `channelName` is omitted.
 *
 * Missing, skipped, and failed providers return throwing stubs; error fields are
 * omitted only when skipped.
 */
export declare function useChatTransport(options?: UseChatTransportOptions): UseChatTransportResult;
/**
 * Synchronizes Sockudo view updates into Vercel `useChat` state.
 *
 * While this client owns an active stream, synchronization is suppressed to
 * avoid Vercel optimistic id replacement flicker. When streaming transitions to
 * `false`, a sync runs immediately.
 */
export declare function useMessageSync(options: UseMessageSyncOptions): void;
/**
 * Merges Sockudo tree messages with Vercel's local optimistic overlay.
 *
 * Tree message order is preserved. Assistant tool-resolution parts from the
 * overlay win only over matching unresolved tree tool parts, preserving the
 * tree part's `type`. Overlay messages unknown to the tree are appended.
 */
export declare function mergeMessages(treeMessages: readonly AI.UIMessage[], overlayMessages: readonly AI.UIMessage[]): readonly AI.UIMessage[];
/**
 * Reads the nearest or named Vercel client transport.
 *
 * @defaultValue Uses the nearest provider when `channelName` is omitted.
 */
export declare function useClientTransport(options?: UseClientTransportOptions): UseClientTransportResult<VercelInput, VercelOutput, VercelProjection, AI.UIMessage>;
/**
 * Subscribes to a Vercel UIMessage view.
 *
 * @defaultValue Uses the context transport's default view.
 */
export declare function useView(options?: UseViewOptions<VercelInput, AI.UIMessage>): ViewHandle<AI.UIMessage>;
/**
 * Creates and owns an additional Vercel UIMessage view.
 *
 * @defaultValue Uses the context transport.
 */
export declare function useCreateView(options?: UseCreateViewOptions<VercelInput, AI.UIMessage>): ViewHandle<AI.UIMessage>;
/**
 * Returns stable tree callbacks for the Vercel transport.
 *
 * @defaultValue Uses the context transport.
 */
export declare function useTree(options?: UseTreeOptions<VercelInput, AI.UIMessage>): TreeHandle;
/**
 * Subscribes to active/suspended Vercel turn ownership.
 *
 * @defaultValue Uses the context transport.
 */
export declare function useActiveTurns(options?: UseActiveTurnsOptions<VercelInput, AI.UIMessage>): Map<string, Set<string>>;
/**
 * Subscribes to raw normalized Sockudo inbound messages for the Vercel
 * transport.
 *
 * @defaultValue Uses the context transport.
 */
export declare function useSockudoMessages(options?: UseSockudoMessagesOptions<VercelInput, AI.UIMessage>): readonly InboundMessage[];
//# sourceMappingURL=index.d.ts.map
