# CLAUDE.md

## Commands

- **Build:** `npm run build`
- **Lint:** `npm run lint`
- **Type check:** `npm run check-types`
- **Test (with coverage):** `npm run test`
- **Test single file:** `npx vitest run tests/utils.test.js` (add `--project react` or `--project preact` for one renderer)
- **Test single case:** `npx vitest run tests/components.test.jsx -t "Works with no props"` (`-t` matches test names)
- **Bundle size check:** `npm run size` (per-picker budgets live in the `size-limit` section of package.json)
- **Dev playground:** `npm run start-demo` (Vite, `vite.config.mjs`); add `-- --host` to open it from a phone on the same network. `npm run build-demo` builds it into `demo/dist`, which is what Vercel deploys for every branch and PR (`vercel.json`). `demo/` is a local playground only (the site lives elsewhere): one story per picker in `demo/src/stories.tsx`, each with a value field, gamut and mount switches and event counters. `npm run start-demo:preact` runs it on Preact (`preact/compat` aliases, "(Preact)" in the tab title)

## Key constraint: bundle size

Every picker has a hard budget (3–3.5 KB depending on the picker; about 6 KB for the OKLCH ones, which have their own gamut math and gradients) enforced by the `size-limit` section of package.json. Since size-limit v11 the metric is minified + **brotli** of an esbuild bundle — don't compare these numbers against gzip figures from older tooling. This shapes all code decisions in the classic pickers: `Object.assign` over spread (smaller output), keyCodes over key strings, no dependencies, manually optimized algorithms. The OKLCH code favours readability over the last bytes (object spread is fine there), as long as it stays within its budget and out of the classic pickers' bundles. Always run `npm run size` after changes that add code.

## Architecture

A ~3.1 KB color picker component library for React. Zero dependencies.

### Internal color model: HSVA

All pickers but the OKLCH ones convert to/from HSVA (Hue/Saturation/Value/Alpha) internally. The external API varies by component (hex string, RGB object, HSL string, etc.) but the internal representation is HSVA. Conversions live in `src/utils/convert.ts`.

The OKLCH pickers keep Okhsv instead (`OkhsvaColor`, `{ h, s, v, a }` with s, v and a in 0..1), Björn Ottosson's HSV built on OKLab, taken against the exact sRGB or P3 gamut; colors still come in and go out as OKLCH. The OKLab pickers are the same pickers with OKLab in and out (`src/utils/oklab.ts` converts). The Okhsv math and the gamut's cusp live in `src/utils/okhsv.ts`, the gradients of the square and the hue bar in `src/utils/okhsvGradients.ts`, the conversions and strings in `src/utils/oklch.ts` (`oklch()` and `oklab()` strings are read by `src/utils/colorFunction.ts`); the components in `src/components/common/Okhsv*.tsx` (`OkhsvPicker`, `OkhsvSaturation`, `OkhsvHue`, `OkhsvAlpha`, like `ColorPicker`, `Saturation`, `Hue`, `Alpha`). Their wrappers pass a `GamutColorModel`, whose conversions also take the gamut; `OkhsvPicker` binds it to the `gamut` prop for the hook. Don't call functions (including `React.memo`) at the top level of the OKLCH and Okhsv modules: the bundler keeps such calls, and the OKLCH code then lands in every picker's bundle.

### ColorModel pattern

Every picker is a thin wrapper that passes a `ColorModel<T>` to a shared base component. A `ColorModel` defines four things: `defaultColor`, `toInternal()` and `fromInternal()` (to and from the internal HSVA), `equal()`. To add a new color format, define a new `ColorModel` constant and wrap `ColorPicker` (or `AlphaColorPicker` for formats with opacity).

### Component hierarchy

- `ColorPicker` — base layout: `Saturation` + `Hue`
- `AlphaColorPicker` — extends base with an `Alpha` slider
- `Saturation` — 2D interactive area (x=saturation, y=value inverted)
- `Hue` / `Alpha` — 1D sliders
- `Interactive` — shared mouse/touch/keyboard handler for all controls. Handles touch vs mouse discrimination, cross-iframe support (via `ownerDocument.defaultView`), passive touch event workaround, and pointer-release-outside-window detection. Be aware of these edge cases when modifying it.

### State management

`useColorManipulation` is the central hook. It holds HSVA state, converts between HSVA and the picker's external format via the `ColorModel`, and fires `onChange`/`onChangeEnd` callbacks. `onChange` fires on every pointer move; `onChangeEnd` fires on pointer-up or key-up. The hook preserves hue/saturation when brightness goes to 0 or 1 (a common color picker UX issue). A new `colorModel` (an OKLCH picker's `gamut`) redraws the current color with it, without firing `onChange`, so a picker's model has to be stable: a module-level constant, never an object built in render (every render would redraw). `ColorModel` and the hook take the internal type as a second parameter, HSVA by default.

### CSS

Styles are inlined in JS (no external CSS files). `useStyleSheet` injects a `<style>` tag once. CSP nonce support via `setNonce()` from `src/utils/nonce.ts`. Users customize appearance by overriding `.react-colorful__*` class names.

### Build

Microbundle produces CJS, ESM, UMD, and `.mjs` outputs. The library is tree-shakeable (`sideEffects: false`). CSS is inlined at build time via `--css inline`.

## Releases

Releases are automated with [Changesets](https://changesets.dev) and `.github/workflows/release.yml`. **Never run `npm run release` (or `npm publish`) locally**: CI publishes through npm trusted publishing (OIDC), with no npm token. Use `npm run check-release` (a dry run) to verify packaging.

- A PR that changes the published package adds a changeset (`npx changeset`, or a `.changeset/<name>.md` file by hand). Its summary is the CHANGELOG.md line: `Fix ... Thanks to @user (via #123)`, crediting the code contributor. Keep entries compact; the details live in the PR. Docs, demo, tests and CI changes need no changeset.
- On push to `master`, the workflow opens or updates a "chore: release" PR that bumps the version, writes CHANGELOG.md and syncs package-lock.json. Merging it publishes to npm and creates a `v<version>` git tag and a GitHub Release for every release, patches included.

## Testing

Tests run on Vitest (`vitest.config.mjs`, jsdom, Jest-style globals plus `vi`) with `@testing-library/react`. Test files with JSX are `.jsx`. CSS imports resolve to `tests/__mocks__/styles.css.mock.ts`, which keeps snapshots free of the stylesheet. The test setup mocks `HTMLElement.getBoundingClientRect` (jsdom doesn't support layout) and uses a custom `FakeMouseEvent` class to provide `pageX`/`pageY` (not supported by `fireEvent`). See the top of `tests/components.test.jsx` for both.

Every test runs twice, as the `react` and the `preact` Vitest projects; the second swaps React for `preact/compat` with the playground's aliases (`preactAliases` in `vite.config.mjs`). So tests must work on both: type into inputs with `fireEvent.input` (Preact doesn't listen to `change`), and don't snapshot an `<input>`'s `value` (Preact sets the property, not the attribute). `process.env.RENDERER` says which project runs (`react` or `preact`), for the rare test whose expected result depends on when the renderer runs effects.

## Code style

- Prettier with 100 char line width
- Strict TypeScript, no `any`
- In a parsing regex, spell a number as `-?(?:\d+\.|\.)?\d+`, never `-?\d*\.?\d+`: both accept the same strings, but the short form backtracks in O(n²) on a long run of digits. The "Parses a long string of digits" test in `tests/utils.test.js` catches it; add new string parsers there
- Do not add "Co-Authored-By" lines to commits or "Generated with Claude Code" to PR descriptions
- Update README.md when public API changes (new props, new components, changed behavior)
