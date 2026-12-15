import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

test("keeps the color controls themselves out of forced color adjustments", () => {
  const style = document.createElement("style");
  const sourceDirectory = dirname(fileURLToPath(import.meta.url));
  style.textContent = readFileSync(resolve(sourceDirectory, "../src/css/styles.css"), "utf8");
  document.head.append(style);

  try {
    const selectors = Array.from(style.sheet.cssRules)
      .filter((rule) => rule.style.getPropertyValue("forced-color-adjust") === "none")
      .flatMap((rule) => rule.selectorText.split(/,\s*/));

    expect(selectors.sort()).toEqual([
      ".react-colorful__alpha",
      ".react-colorful__hue",
      ".react-colorful__saturation",
    ]);
  } finally {
    style.remove();
  }
});
