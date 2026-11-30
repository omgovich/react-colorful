import { clamp } from "./clamp";
import { round } from "./round";
import { parseHue } from "./convert";
import { parseColorFunction, percentOf } from "./colorFunction";
import { edgeChroma, oklchToOkhsv, okhsvToOklch } from "./okhsv";
import { OklchaColor, ColorGamut, OkhsvaColor } from "../types";

// OKLCH pickers. Inside they work in Okhsv, like the other pickers work in HSV: the square shows
// saturation (left to right) against value (top to bottom), with the most vivid color of the hue
// in the top right corner. Colors come in and go out as OKLCH. The Okhsv math is in `okhsv.ts`,
// the gradients that draw the square and the hue bar in `okhsvGradients.ts`.

export const oklchString = (l: number, c: number, h: number, a?: number): string => {
  const alpha = a === undefined ? "" : ` / ${round(a, 3)}`;
  return `oklch(${round(l, 5)} ${round(c, 5)} ${round(h, 3)}${alpha})`;
};

/**
 * Turns a color into the picker's Okhsva; a color outside the gamut is shown at the edge. What
 * the color can't tell is kept from the `previous` Okhsva, so the pointers stay where they are on
 * a gamut switch: the saturation of black, and 360° at the right end of the hue slider (written
 * as 0°)
 */
export const oklchaToOkhsva = (
  color: OklchaColor,
  gamut: ColorGamut,
  previous?: OkhsvaColor
): OkhsvaColor => {
  // `|| 0` turns NaN (a broken prop) into 0 instead of letting it into the picker and its styles
  const l = clamp(color.l || 0);
  const hue = parseHue(color.h) || 0;
  // A color past the gamut (up to an infinite chroma) is shown at the edge of the square: Okhsv
  // itself only holds inside the gamut
  const c = Math.min(Math.max(0, color.c || 0), edgeChroma(l, hue, gamut));
  const [s, v] = oklchToOkhsv(l, c, hue, gamut);

  // The color the picker wrote for the previous hue keeps that hue for the slider, rounded or
  // 360° (written as 0°); saturation and value stay those of the hue as written, so that the
  // color is written the same way again
  const h = previous && round(previous.h, 2) % 360 === hue % 360 ? previous.h : hue;
  return { h, s: v ? clamp(s) : previous ? previous.s : 0, v: clamp(v), a: color.a };
};

/**
 * Turns the picker's Okhsva into a color, rounded as it is written. A rounded chroma that steps
 * past the edge of the gamut is taken back to it, so the color is always inside the gamut
 * (but for the dip next to sRGB blue, see `cuspSaturation`).
 * Reopened, the color is written the same way again; its spot may move a little as the rounding
 * moves it: under 1% of the square, more only next to black, where the rounding is coarse
 */
export const okhsvaToOklcha = ({ h, s, v, a }: OkhsvaColor, gamut: ColorGamut): OklchaColor => {
  // The color at the hue as it is written, so that the color reads back the same
  const hue = round(h, 2);
  const [l, c] = okhsvToOklch(hue, s, v, gamut);
  const lightness = round(l, 4);

  // Rounded to the nearest step, but never past the edge of the gamut at the written lightness
  // and hue; black once rounded has no chroma either
  const edge = Math.floor(edgeChroma(lightness, hue, gamut) * 1e5) / 1e5;
  const chroma = lightness ? Math.min(round(c, 5), edge) : 0;

  return {
    l: lightness,
    c: chroma,
    // The right end of the hue slider is 360, and rounding can reach it too (359.996). It is
    // written as 0, as colord and most tools do, so a parent that normalizes the hue gets back
    // the same color
    h: hue % 360,
    a: round(a, 2),
  };
};

/**
 * Parses `oklch(L C H)` and `oklch(L C H / A)`: L as a number or a percentage, C as a number or
 * a percentage (100% is 0.4, as in CSS), H with an optional angle unit, A as a number or a
 * percentage
 */
export const parseOklcha = (value: string): OklchaColor => {
  const components = parseColorFunction("oklch", value, ["%", "%", "deg|rad|grad|turn"]);
  if (!components) return { l: 0, c: 0, h: 0, a: 1 };

  const [l, c, h, a] = components;
  return {
    l: clamp(percentOf(l)),
    c: Math.max(0, percentOf(c, 0.4)),
    h: parseHue(h.value, h.unit) || 0,
    a: a ? clamp(percentOf(a)) : 1,
  };
};

/**
 * Whether two OKLCH strings are the same color. Comparing the parsed values, not the text:
 * removing spaces to compare would merge `oklch(0.7 0.1 20)` and `oklch(0.7 0.12 0)`
 */
export const equalOklchString = (first: string, second: string): boolean => {
  const a = parseOklcha(first);
  const b = parseOklcha(second);
  return a.l === b.l && a.c === b.c && a.h === b.h && a.a === b.a;
};

export const formatOklch = ({ l, c, h }: OklchaColor): string => oklchString(l, c, h);

export const formatOklcha = ({ l, c, h, a }: OklchaColor): string => oklchString(l, c, h, a);
