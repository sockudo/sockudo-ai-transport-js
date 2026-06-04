import {
  HEADER_CODEC_MESSAGE_ID,
  HEADER_EVENT_ID,
  HEADER_FORK_OF,
  HEADER_INPUT_CLIENT_ID,
  HEADER_INVOCATION_ID,
  HEADER_MSG_REGENERATE,
  HEADER_PARENT,
  HEADER_ROLE,
  HEADER_TURN_CLIENT_ID,
  HEADER_TURN_CONTINUE,
  HEADER_TURN_ID,
} from "./constants.js";

/** Immutable string header map. */
export type HeaderMap = Readonly<Record<string, string>>;

/** Extras shape carrying Sockudo AI metadata tiers. */
export interface AiExtras {
  /** AI metadata tiers. */
  ai?: {
    /** SDK-interpreted transport headers. */
    transport?: Record<string, unknown>;
    /** Opaque codec headers. */
    codec?: Record<string, unknown>;
  };
}

/** Inputs for canonical transport header construction. */
export interface BuildTransportHeadersOptions {
  /** Message role. */
  role?: string;
  /** Turn identity. */
  turnId?: string;
  /** Codec message identity. */
  codecMessageId?: string;
  /** Verified turn client identity. */
  turnClientId?: string;
  /** Parent codec message identity. */
  parent?: string;
  /** Fork source codec message identity. */
  forkOf?: string;
  /** Whether this message regenerates another. */
  regenerates?: boolean;
  /** Invocation identity. */
  invocationId?: string;
  /** Verified input client identity. */
  inputClientId?: string;
  /** Input event identity. */
  inputEventId?: string;
  /** Whether this turn continues a suspended turn. */
  turnContinue?: boolean;
}

/** Reads `extras.ai.transport` into a null-prototype string map. */
export function getTransportHeaders(extras: unknown): HeaderMap {
  return readHeaderTier(extras, "transport");
}

/** Reads `extras.ai.codec` into a null-prototype string map. */
export function getCodecHeaders(extras: unknown): HeaderMap {
  return readHeaderTier(extras, "codec");
}

/** Creates a mutable null-prototype writer for string headers. */
export function headerWriter(): {
  readonly headers: Record<string, string>;
  str(key: string, value: string | undefined): void;
  bool(key: string, value: boolean | undefined): void;
  json(key: string, value: unknown): void;
  set(key: string, value: string | number | boolean | undefined): void;
  setJson(key: string, value?: unknown): void;
} {
  const headers = Object.create(null) as Record<string, string>;
  return {
    headers,
    str(key, value) {
      if (value !== undefined) {
        headers[key] = value;
      }
    },
    bool(key, value) {
      if (value !== undefined) {
        headers[key] = value ? "true" : "false";
      }
    },
    json(key, value) {
      if (value !== undefined) {
        headers[key] = JSON.stringify(value);
      }
    },
    set(key, value) {
      if (value !== undefined) {
        headers[key] =
          typeof value === "boolean" ? String(value) : String(value);
      }
    },
    setJson(key, value) {
      this.json(key, value);
    },
  };
}

/** Creates typed readers over string headers. */
export function headerReader(headers: HeaderMap): {
  str(key: string): string | undefined;
  bool(key: string): boolean | undefined;
  string(key: string): string | undefined;
  boolean(key: string): boolean | undefined;
  json(key: string): unknown;
} {
  return {
    str(key) {
      return headers[key];
    },
    bool(key) {
      const value = headers[key];
      if (value === "true") {
        return true;
      }
      if (value === "false") {
        return false;
      }
      return undefined;
    },
    string(key) {
      return this.str(key);
    },
    boolean(key) {
      return this.bool(key);
    },
    json(key: string) {
      const value = headers[key];
      if (value === undefined) {
        return undefined;
      }
      try {
        return JSON.parse(value) as unknown;
      } catch {
        return undefined;
      }
    },
  };
}

/** Merges header maps into a new null-prototype map. */
export function mergeHeaders(...sources: readonly HeaderMap[]): HeaderMap {
  const merged = Object.create(null) as Record<string, string>;
  for (const source of sources) {
    for (const [key, value] of Object.entries(source)) {
      merged[key] = value;
    }
  }
  return merged;
}

/** Returns a shallow copy with `undefined` properties omitted. */
export function stripUndefined<T extends Record<string, unknown>>(
  value: T,
): Partial<T> {
  const stripped: Partial<T> = {};
  for (const key of Object.keys(value) as (keyof T)[]) {
    if (value[key] !== undefined) {
      stripped[key] = value[key];
    }
  }
  return stripped;
}

/** Builds canonical Sockudo AI transport headers. */
export function buildTransportHeaders(
  options: BuildTransportHeadersOptions,
): HeaderMap {
  const writer = headerWriter();
  writer.set(HEADER_ROLE, options.role);
  writer.set(HEADER_TURN_ID, options.turnId);
  writer.set(HEADER_CODEC_MESSAGE_ID, options.codecMessageId);
  writer.set(HEADER_TURN_CLIENT_ID, options.turnClientId);
  writer.set(HEADER_PARENT, options.parent);
  writer.set(HEADER_FORK_OF, options.forkOf);
  writer.set(HEADER_MSG_REGENERATE, options.regenerates);
  writer.set(HEADER_INVOCATION_ID, options.invocationId);
  writer.set(HEADER_INPUT_CLIENT_ID, options.inputClientId);
  writer.set(HEADER_EVENT_ID, options.inputEventId);
  writer.set(HEADER_TURN_CONTINUE, options.turnContinue);
  return writer.headers;
}

function readHeaderTier(
  extras: unknown,
  tier: "transport" | "codec",
): HeaderMap {
  const result = Object.create(null) as Record<string, string>;
  const ai = asRecord(asRecord(extras)?.ai);
  const source = asRecord(ai?.[tier]);
  if (!source) {
    return result;
  }
  for (const [key, value] of Object.entries(source)) {
    if (typeof value === "string") {
      result[key] = value;
    }
  }
  return result;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : undefined;
}
