import { clamp } from "./clamp";
import { round } from "./round";
import { parseColorFunction, percentOf } from "./colorFunction";
import { RAD, okhsvToOklch, pastEdge } from "./okhsv";
import { oklchaToOkhsva } from "./oklch";
import { OklabaColor, ColorGamut, OkhsvaColor } from "../types";

// OKLab pickers: the OKLCH pickers' square and sliders, with colors written as OKLab, the
// cartesian form of the same space (`a` = c·cos h, `b` = c·sin h)

// How far apart two hues are around the circle, 0..180°
const hueDistance = (a: number, b: number): number =>
  Math.abs(((((a - b) % 360) + 540) % 360) - 180);

/**
 * Turns an OKLab color into the picker's Okhsva; a color outside the gamut is shown at the edge.
 * A grey (a = b = 0) has no hue: it keeps the one of the `previous` Okhsva, or gets 0°
 */
export const oklabaToOkhsva = (
  { l, a, b, alpha }: OklabaColor,
  gamut: ColorGamut,
  previous?: OkhsvaColor
): OkhsvaColor => {
  // `|| 0` turns NaN into 0
  const labA = a || 0;
  const labB = b || 0;
  const c = Math.hypot(labA, labB);
  let h = Math.atan2(labB, labA) / RAD;

  // A grey has no hue, and the color the picker wrote for the previous hue keeps that hue:
  // rounding `a` and `b` turns the angle by up to about 1e-5 / c radians, degrees for a nearly
  // grey color
  if (previous && hueDistance(h, previous.h) * RAD * c <= 1e-5) h = previous.h;

  return oklchaToOkhsva({ l, c, h, a: alpha }, gamut, previous);
};

/**
 * Turns the picker's Okhsva into an OKLab color. `a` and `b` are rounded separately, which can
 * move the color a hair past the edge of the gamut; then the chroma steps back until it fits, so
 * the color is always inside the gamut (but for the dip next to sRGB blue, see `cuspSaturation`).
 * Reopened, it is written the same way again. Reopened with the previous Okhsva (on a gamut
 * switch), `a` or `b` can move by a rounding step, as the length of the rounded axes is not quite
 * the chroma they were rounded from
 */
export const okhsvaToOklaba = (
  { h, s, v, a: alpha }: OkhsvaColor,
  gamut: ColorGamut
): OklabaColor => {
  const [l, c] = okhsvToOklch(h, s, v, gamut);
  const lightness = round(l, 4);

  // `a` and `b` of a chroma, rounded as they are written
  const axes = (chroma: number) => [
    round(chroma * Math.cos(h * RAD), 5),
    round(chroma * Math.sin(h * RAD), 5),
  ];

  // Black once rounded has no chroma either
  let chroma = lightness ? c : 0;
  const past = ([a, b]: number[]) =>
    pastEdge(lightness, Math.hypot(a, b), Math.atan2(b, a) / RAD, gamut);
  while (chroma > 0 && past(axes(chroma))) chroma -= 1e-5;

  const [a, b] = axes(chroma);
  // `+ 0` turns -0 into 0
  return { l: lightness, a: a + 0, b: b + 0, alpha: round(alpha, 2) };
};

/**
 * Parses `oklab(L a b)` and `oklab(L a b / A)`: L as a number or a percentage, a and b as
 * numbers or percentages (100% is 0.4, as in CSS), A as a number or a percentage
 */
export const parseOklaba = (value: string): OklabaColor => {
  const components = parseColorFunction("oklab", value, ["%", "%", "%"]);
  if (!components) return { l: 0, a: 0, b: 0, alpha: 1 };

  const [l, a, b, alpha] = components;
  return {
    l: clamp(percentOf(l)),
    a: percentOf(a, 0.4),
    b: percentOf(b, 0.4),
    alpha: alpha ? clamp(percentOf(alpha)) : 1,
  };
};

/** Whether two OKLab strings are the same color: compares the parsed values, not the text */
export const equalOklabString = (first: string, second: string): boolean => {
  const p = parseOklaba(first);
  const q = parseOklaba(second);
  return p.l === q.l && p.a === q.a && p.b === q.b && p.alpha === q.alpha;
};

const oklabString = (l: number, a: number, b: number, alpha?: number): string => {
  const alphaPart = alpha === undefined ? "" : ` / ${round(alpha, 3)}`;
  return `oklab(${round(l, 5)} ${round(a, 5)} ${round(b, 5)}${alphaPart})`;
};

export const formatOklab = ({ l, a, b }: OklabaColor): string => oklabString(l, a, b);

export const formatOklaba = ({ l, a, b, alpha }: OklabaColor): string =>
  oklabString(l, a, b, alpha);
