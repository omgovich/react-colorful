import { fileURLToPath } from "node:url";
import { defineConfig, normalizePath } from "vite";

// Forward slashes like the ids Vite passes, Windows included
const librarySrc = normalizePath(fileURLToPath(new URL("./src/", import.meta.url)));

// `npm run build-demo` writes here (gitignored), and Vercel serves it
const playgroundDist = fileURLToPath(new URL("./demo/dist/", import.meta.url));

// The library imports its stylesheet as a string (`import styles from "../css/styles.css"`),
// which microbundle's `--css inline` provides in the build. `?inline` does the same in Vite.
// Only for the library: the playground imports its own CSS the usual way.
const cssAsString = {
  name: "css-as-string",
  enforce: "pre",
  async resolveId(source, importer, options) {
    if (!source.endsWith(".css") || !importer?.startsWith(librarySrc)) return null;
    const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
    return resolved && { ...resolved, id: `${resolved.id}?inline` };
  },
};

// `src/index.ts` re-exports the color types with a plain `export { ... } from "./types"`. Vite
// compiles one file at a time and can't tell those names are types, so the browser would look for
// them at runtime. Mark the re-export as type-only for the demo; the source stays as it is.
const typeOnlyReexports = {
  name: "type-only-reexports",
  enforce: "pre",
  transform(code, id) {
    if (!id.endsWith("/src/index.ts")) return null;
    return code.replace(/export (\{[^}]*\} from "\.\/types")/g, "export type $1");
  },
};

// `npm run start-demo:preact` runs the playground on Preact, the way Preact apps use the library.
// The tests reuse these aliases to run on Preact too
export const preactAliases = [
  { find: /^react(-dom)?$/, replacement: "preact/compat" },
  { find: /^react-dom\/client$/, replacement: "preact/compat/client" },
  { find: /^react\/jsx(-dev)?-runtime$/, replacement: "preact/jsx-runtime" },
];

export default defineConfig(({ mode }) => ({
  root: "demo/src",
  publicDir: false,
  // demo/dist sits outside the root, so Vite would not empty it on its own and old hashed files
  // would pile up
  build: { outDir: playgroundDist, emptyOutDir: true },
  plugins: [cssAsString, typeOnlyReexports],
  resolve: { alias: mode === "preact" ? preactAliases : [] },
  oxc: { jsx: { runtime: "classic" } },
}));
