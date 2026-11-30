import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  oxc: { jsx: { runtime: "classic" } },
  resolve: {
    alias: [
      {
        find: /^.*\.css$/,
        replacement: fileURLToPath(new URL("tests/__mocks__/styles.css.mock.ts", import.meta.url)),
      },
    ],
  },
  test: {
    include: ["tests/**/*.{test,spec}.?(c|m)[jt]s?(x)"],
    environment: "jsdom",
    globals: true,
    coverage: {
      provider: "v8",
      include: ["src/**"],
      reporter: ["text", "lcov", "clover", "json"],
    },
  },
});
