import { defineConfig } from "vite";

// The library imports its stylesheet as a string (`import styles from "../css/styles.css"`),
// which microbundle's `--css inline` provides in the build. `?inline` does the same in Vite.
const cssAsString = {
  name: "css-as-string",
  enforce: "pre",
  async resolveId(source, importer, options) {
    if (!source.endsWith(".css")) return null;
    const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
    return resolved && { ...resolved, id: `${resolved.id}?inline` };
  },
};

export default defineConfig({
  root: "demo/src",
  publicDir: false,
  plugins: [cssAsString],
  oxc: { jsx: { runtime: "classic" } },
});
