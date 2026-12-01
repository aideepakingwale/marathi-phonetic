import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: { index: "src/index.ts", dom: "src/dom.ts" },
    format: ["esm", "cjs"],
    dts: true,
    clean: true,
    target: "es2019",
    sourcemap: true,
  },
  {
    // Marked as a client component so it works in Next.js server layouts.
    entry: { react: "src/react.ts" },
    format: ["esm", "cjs"],
    dts: true,
    target: "es2019",
    sourcemap: true,
    external: ["react"],
    banner: { js: '"use client";' },
  },
]);
