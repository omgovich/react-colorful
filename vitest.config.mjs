import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { preactAliases } from "./vite.config.mjs";

const cssMock = {
  find: /^.*\.css$/,
  replacement: fileURLToPath(new URL("tests/__mocks__/styles.css.mock.ts", import.meta.url)),
};

// The same tests again on Preact, with the playground's aliases
const preactTestAliases = [
  ...preactAliases,
  { find: /^react-dom\/test-utils$/, replacement: "preact/test-utils" },
  // Its ES module build, which Vite processes, so the aliases above reach its imports too
  {
    find: /^@testing-library\/react$/,
    replacement: "@testing-library/react/dist/@testing-library/react.esm.js",
  },
];

const shared = {
  include: ["tests/**/*.{test,spec}.?(c|m)[jt]s?(x)"],
  environment: "jsdom",
  globals: true,
};

export default defineConfig({
  // Without the dev-only `__self` and `__source` props, which Preact would render as attributes
  oxc: { jsx: { runtime: "classic", development: false } },
  resolve: { alias: [cssMock] },
  test: {
    coverage: {
      provider: "v8",
      include: ["src/**"],
      reporter: ["text", "lcov", "clover", "json"],
    },
    projects: [
      { extends: true, test: { ...shared, name: "react", env: { RENDERER: "react" } } },
      {
        extends: true,
        resolve: { alias: [cssMock, ...preactTestAliases] },
        test: {
          ...shared,
          name: "preact",
          env: { RENDERER: "preact" },
          // Bundle the testing library too, so it gets Preact in place of React as well
          server: { deps: { inline: ["@testing-library/react"] } },
        },
      },
    ],
  },
});
