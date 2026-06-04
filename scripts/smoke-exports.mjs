import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const entrypoints = [
  "@sockudo/ai-transport",
  "@sockudo/ai-transport/react",
  "@sockudo/ai-transport/vercel",
  "@sockudo/ai-transport/vercel/react",
];

for (const entrypoint of entrypoints) {
  const esmModule = await import(entrypoint);
  const cjsModule = require(entrypoint);

  if (esmModule.version !== "0.0.0" || cjsModule.version !== "0.0.0") {
    throw new Error(`Unexpected version export from ${entrypoint}`);
  }
}
