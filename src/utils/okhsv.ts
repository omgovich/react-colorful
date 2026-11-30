import { clamp } from "./clamp";
import { ColorGamut } from "../types";

// Okhsv, the internal color of the OKLCH pickers: hue, saturation and value like HSV, but built on
// OKLab, so that hue and saturation look even (https://bottosson.github.io/posts/colorpicker/).
// Björn Ottosson defines it for sRGB with an approximation of its gamut; here it takes the exact
// gamut, sRGB or Display P3.

// π / 180 as a literal: a top-level `Math.PI / 180` would stay in every picker's bundle
export const RAD = 0.017453292519943295;

// OKLab → LMS (cube roots) and LMS → linear sRGB, at full precision: derived from the CSS Color 4
// matrices (https://www.w3.org/TR/css-color-4/#color-conversion-code), as in colord
const LAB_TO_LMS = [
  [0.3963377773761749, 0.2158037573099136],
  [-0.1055613458156586, -0.0638541728258133],
  [-0.0894841775298119, -1.2914855480194092],
];
const LMS_TO_RGB = [
  [4.0767416360759583, -3.3077115392580616, 0.2309699031821043],
  [-1.2684379732850317, 2.6097573492876887, -0.3413193760026573],
  [-0.0041960761386756, -0.7034186179359363, 1.7076146940746117],
];
// Linear sRGB → linear Display P3, derived from both primaries and the shared D65 white point
// so that white maps to white exactly (rounded tables put it at 1.0000001, outside the gamut)
const RGB_TO_P3 = [
  [0.8224619687143625, 0.17753803128563805, 0],
  [0.03319419885096158, 0.9668058011490385, 0],
  [0.017082630721120033, 0.07239744066396339, 0.9105199286149165],
];

// Beyond the saturation (chroma / lightness) of any P3 color; the end of the search for the cusp
const MAX_SATURATION = 2;

// The coefficients `[x⁰, x¹, x², x³]` of a cubic polynomial
type Cubic = number[];

const evaluate = ([a, b, c, d]: Cubic, x: number): number => a + x * (b + x * (c + x * d));

// Applies a 3×3 matrix to three vectors (numbers or the coefficients of cubics alike)
const mix = (matrix: number[][], [x, y, z]: number[][]): number[][] =>
  matrix.map(([u, v, w]) => x.map((_, i) => u * x[i] + v * y[i] + w * z[i]));

const toGamut = (rgb: number[][], gamut: ColorGamut) =>
  gamut === "p3" ? mix(RGB_TO_P3, rgb) : rgb;

/**
 * The linear RGB channels of an OKLab color in the gamut. `mix` works on vectors (the coefficients
 * of the cubics in `channels`), so each value goes in as a vector of one
 */
export const linearRgb = (l: number, a: number, b: number, gamut: ColorGamut): number[] => {
  const lms = LAB_TO_LMS.map(([u, v]) => [Math.pow(l + u * a + v * b, 3)]);
  return toGamut(mix(LMS_TO_RGB, lms), gamut).map(([x]) => x);
};

/**
 * Going from white towards a hue by saturation `S` (chroma / lightness), every linear RGB channel
 * is a cubic in `S`; a color of lightness `L` has these channels times `L³`. Returns the cubics
 */
const channels = (h: number, gamut: ColorGamut): Cubic[] => {
  const cos = Math.cos(h * RAD);
  const sin = Math.sin(h * RAD);

  // Each LMS component is (1 + k·S)³
  const lms = LAB_TO_LMS.map(([u, v]) => {
    const k = u * cos + v * sin;
    return [1, 3 * k, 3 * k * k, k * k * k];
  });

  return toGamut(mix(LMS_TO_RGB, lms), gamut);
};

// How far a color is below the gamut, as a share of its brightest channel: what its darkest
// channel would read once the color is scaled to touch the top of the gamut. 0 inside; anything
// up to 1e-9 is float noise
const violation = (rgb: Cubic[], s: number): number => {
  const values = rgb.map((channel) => evaluate(channel, s));
  const worst = -Math.min(...values) / Math.max(...values);
  return worst > 1e-9 ? worst : 0;
};

// Where a cubic turns: the roots of its derivative b + 2c·x + 3d·x², in ascending order
const turningPoints = ([, b, c, d]: Cubic): number[] => {
  // Nearly a parabola: one turning point, or none for a straight line
  if (Math.abs(d) < 1e-12) return Math.abs(c) < 1e-12 ? [] : [-b / (2 * c)];

  const discriminant = c * c - 3 * b * d;
  if (discriminant <= 0) return [];

  const root = Math.sqrt(discriminant);
  return [(-c - root) / (3 * d), (-c + root) / (3 * d)].sort((x, y) => x - y);
};

// Bisection: where `outside` turns true on `[inside, outside]`, from the inside
const bisect = (outside: (x: number) => boolean, lo: number, hi: number): number => {
  for (let step = 0; step < 40; step++) {
    const mid = (lo + hi) / 2;
    if (outside(mid)) hi = mid;
    else lo = mid;
  }
  return lo;
};

/**
 * The saturation, from `from` on, where a channel first drops below 0. Each channel's cubic is
 * split at its turning points into monotonic pieces, and the earliest piece that crosses 0 is
 * bisected
 */
const firstExit = (rgb: Cubic[], from = 0): number => {
  let edge = MAX_SATURATION;

  for (const channel of rgb) {
    const outside = (x: number) => evaluate(channel, x) < 0;
    const turns = turningPoints(channel).filter((x) => x > from && x < edge);
    const bounds = [from, ...turns, edge];

    // The first bound outside the gamut closes the piece with the exit; `from` itself can sit a
    // hair outside it, past a way back into the gamut found to float precision
    const i = bounds.findIndex(outside);
    if (i === 0) edge = from;
    else if (i > 0) edge = bisect(outside, bounds[i - 1], bounds[i]);
  }

  return edge;
};

// Golden-section search: where a function with a single dip on `[lo, hi]` is the lowest
const argMin = (f: (x: number) => number, lo: number, hi: number): number => {
  for (let step = 0; step < 60; step++) {
    const a = lo + 0.381966 * (hi - lo);
    const b = hi - 0.381966 * (hi - lo);
    if (f(a) < f(b)) hi = b;
    else lo = a;
  }
  return (lo + hi) / 2;
};

// How deep a dip past the first exit the cusp steps over, at most (see `cuspSaturation`): fully
// up to the gap, fading out up to twice the gap so that the cusp never jumps
const GAP = 1e-3;

/**
 * The saturation of the cusp, the most vivid color of a hue: where the color leaves the gamut,
 * going from white towards the hue.
 *
 * Next to sRGB blue (264°) the hue only grazes the blue corner of the RGB cube: past the first
 * exit the red channel dips below 0 (by up to 0.0014 in linear light, at 263.9°) and comes back,
 * to 0 at `#0000ff` and into the gamut for a stretch between 264.06° and 264.2°. Stopping at the
 * first exit would make pure blue unreachable, so the cusp steps over such a dip: the closer the
 * color comes back, the further the cusp moves towards the point where it comes back, and where
 * it comes back into the gamut, the cusp is where it leaves it again. The move is gradual, so the
 * cusp doesn't jump as the hue changes; that last step doesn't jump either, as the dips before a
 * way back into the gamut are shallower than the gap (under 0.00075). The colors in the dip are
 * outside sRGB by less than twice the gap. Nothing else comes back into the gamut along the
 * saturation, in sRGB or in P3.
 */
const cuspSaturation = (h: number, gamut: ColorGamut): number => {
  const rgb = channels(h, gamut);
  const exit = firstExit(rgb);

  // The channel that leaves the gamut there, and the bottom of its dip
  const channel = rgb.reduce((a, b) => (evaluate(b, exit) < evaluate(a, exit) ? b : a));
  const [bottom] = turningPoints(channel).filter((x) => x > exit && x < MAX_SATURATION);
  if (bottom === undefined) return exit;

  // Past the bottom the channel comes back up while another one goes down, so the distance from
  // the gamut falls and then rises again. Up to where it rises past the bottom's depth, it has one
  // lowest point: where the color comes closest to the gamut
  const peak = violation(rgb, bottom);
  let end = bottom;
  while (end < MAX_SATURATION && violation(rgb, end) <= peak) end += 0.005;
  const back = argMin((x) => violation(rgb, x), bottom, Math.min(end, MAX_SATURATION));
  const low = violation(rgb, back);
  // Back inside the gamut: the cusp is where the color leaves it again
  if (!low) return firstExit(rgb, back);

  // How far the color came back after the dip: 1 once it is down to a quarter of the dip's
  // depth, 0 while it is above three quarters (in between, the cusp slides, so it never jumps)
  const cameBack = clamp(1.5 - (2 * low) / peak);
  // How shallow the dip was: 1 up to the gap, 0 from twice the gap
  const shallow = clamp(2 - peak / GAP);
  // Both move the cusp towards `back`
  return exit + (back - exit) * cameBack * shallow;
};

// The last cusp per gamut: drawing a hue converts thousands of colors of that one hue
const cuspCache: Partial<Record<ColorGamut, { hue: number; cusp: [number, number] }>> = {};

/** The lightness and chroma of the most vivid color of a hue */
export const cusp = (h: number, gamut: ColorGamut): [number, number] => {
  const cached = cuspCache[gamut];
  if (cached && cached.hue === h) return cached.cusp;

  const s = cuspSaturation(h, gamut);
  // Scaled so that its brightest channel is 1
  const l = Math.cbrt(1 / Math.max(...channels(h, gamut).map((channel) => evaluate(channel, s))));
  cuspCache[gamut] = { hue: h, cusp: [l, l * s] };
  return [l, l * s];
};

// Okhsv's "toe": OKLab lightness → a lightness closer to CIE L* in the dark tones, and back
const K1 = 0.206;
const K2 = 0.03;
const K3 = (1 + K1) / (1 + K2);

const toe = (x: number): number =>
  0.5 * (K3 * x - K1 + Math.sqrt((K3 * x - K1) * (K3 * x - K1) + 4 * K2 * K3 * x));

const toeInv = (x: number): number => (x * x + K1 * x) / (K3 * (x + K2));

// How the top edge of the square bends from white to the cusp (Okhsv's S₀)
const S0 = 0.5;

// The Okhsv triangle of a hue, white – cusp – black: `tMax` is the slope of its top side (cusp
// to white), `k` how the saturation bends along it, from the slope of its bottom side (cusp to
// black)
const triangle = (h: number, gamut: ColorGamut) => {
  const [l, c] = cusp(h, gamut);
  return { tMax: c / (1 - l), k: 1 - (S0 * l) / c };
};

// How much a top-edge color of the square (before scaling) is scaled to touch the gamut
const topScale = (h: number, lv: number, cv: number, gamut: ColorGamut): number => {
  const lvt = toeInv(lv);
  const cvt = (cv * lvt) / lv;
  const rgb = linearRgb(lvt, cvt * Math.cos(h * RAD), cvt * Math.sin(h * RAD), gamut);
  return Math.cbrt(1 / Math.max(rgb[0], rgb[1], rgb[2], 0));
};

/** Okhsv → OKLCH lightness and chroma (Ottosson's `okhsv_to_srgb`, with the exact cusp) */
export const okhsvToOklch = (
  h: number,
  s: number,
  v: number,
  gamut: ColorGamut
): [number, number] => {
  const { tMax, k } = triangle(h, gamut);

  // The top edge of the triangle (v = 1)
  const d = S0 + tMax - tMax * k * s;
  const lv = 1 - (s * S0) / d;
  const cv = (s * tMax * S0) / d;

  // Down to black by v, through the toe; then scaled so that the top edge touches the gamut
  const l = toeInv(v * lv);
  const scale = topScale(h, lv, cv, gamut);
  return [l * scale, ((l * cv) / lv) * scale];
};

/** OKLCH lightness and chroma → Okhsv saturation and value (Ottosson's `srgb_to_okhsv`) */
export const oklchToOkhsv = (
  l: number,
  c: number,
  h: number,
  gamut: ColorGamut
): [number, number] => {
  // Black, then greys
  if (l <= 0) return [0, 0];
  if (c <= 0) return [0, toe(l)];

  const { tMax, k } = triangle(h, gamut);

  // Back to the top edge of the triangle along the line through black
  const t = tMax / (c + l * tMax);
  const lv = t * l;
  const cv = t * c;

  const lr = toe(l / topScale(h, lv, cv, gamut));
  return [((S0 + tMax) * cv) / (tMax * S0 + tMax * k * cv), lr / lv];
};

/**
 * The most vivid color of a hue at a lightness: on the edge of the gamut, which runs from white
 * to the cusp along the top of the square and from the cusp straight to black down its right side
 */
export const edgeChroma = (l: number, h: number, gamut: ColorGamut): number => {
  const [cuspL, cuspC] = cusp(h, gamut);
  if (l <= cuspL) return (l * cuspC) / cuspL;

  // Along the top, the lightness falls from 1 (white, s = 0) to the cusp's (s = 1)
  let lo = 0;
  let hi = 1;
  for (let step = 0; step < 30; step++) {
    const mid = (lo + hi) / 2;
    if (okhsvToOklch(h, mid, 1, gamut)[0] > l) lo = mid;
    else hi = mid;
  }
  return okhsvToOklch(h, lo, 1, gamut)[1];
};

/**
 * Whether a color lies past the edge of the square: a color rounded as it is written can land a
 * hair outside the gamut
 */
export const pastEdge = (l: number, c: number, h: number, gamut: ColorGamut): boolean => {
  const [s, v] = oklchToOkhsv(l, c, h, gamut);
  return s > 1 + 1e-9 || v > 1 + 1e-9;
};
