import React from "react";
import { render, cleanup, fireEvent, act } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import * as manipulation from "../src/hooks/useColorManipulation";
import {
  OklchColorPicker,
  OklchaColorPicker,
  OklchStringColorPicker,
  OklchaStringColorPicker,
} from "../src";
import { cusp, linearRgb, okhsvToOklch, oklchToOkhsv } from "../src/utils/okhsv";
import { hueColor, hueGradient, squareLayers } from "../src/utils/okhsvGradients";
import {
  equalOklchString,
  formatOklch,
  formatOklcha,
  oklchaToOkhsva,
  parseOklcha,
  okhsvaToOklcha,
} from "../src/utils/oklch";

afterEach(cleanup);

// Fix to pass `pageX` and `pageY`
// See https://github.com/testing-library/react-testing-library/issues/268
class FakeMouseEvent extends MouseEvent {
  constructor(type, values = {}) {
    super(type, { buttons: 1, bubbles: true, ...values });
    // jsdom's `pageX` and `pageY` are getters: shadow them with own properties
    Object.defineProperties(this, {
      pageX: { value: values.pageX || 0 },
      pageY: { value: values.pageY || 0 },
    });
  }
}

Object.defineProperties(HTMLElement.prototype, {
  getBoundingClientRect: {
    get: () => () => ({ left: 5, top: 5, width: 100, height: 100 }),
  },
});

// A deterministic stand-in for `Math.random`
const random = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const RAD = Math.PI / 180;

// How far an OKLCH color is outside the gamut: the worst linear channel past 0 or 1
const outside = (l, c, h, gamut) =>
  Math.max(
    0,
    ...linearRgb(l, c * Math.cos(h * RAD), c * Math.sin(h * RAD), gamut).map((x) =>
      Math.max(-x, x - 1)
    )
  );

// Next to sRGB blue the square steps over a dip in the gamut (see `cuspSaturation`)
const tolerance = (h, gamut) => (gamut === "srgb" && h > 262 && h < 266 ? 2e-3 : 1e-9);

describe("okhsv", () => {
  it("Puts white, greys and black on the left and at the bottom", () => {
    for (const gamut of ["srgb", "p3"]) {
      expect(okhsvToOklch(90, 0, 1, gamut)[0]).toBeCloseTo(1, 12);
      expect(okhsvToOklch(90, 0, 1, gamut)[1]).toBe(0);
      expect(okhsvToOklch(90, 0.7, 0, gamut)).toEqual([0, 0]);
      expect(okhsvToOklch(90, 0, 0.5, gamut)[1]).toBe(0);
    }
  });

  it("Puts the most vivid color of a hue in the top right corner", () => {
    for (const gamut of ["srgb", "p3"]) {
      for (let h = 0; h < 360; h += 15) {
        const [l, c] = okhsvToOklch(h, 1, 1, gamut);
        expect(l).toBeCloseTo(cusp(h, gamut)[0], 10);
        expect(c).toBeCloseTo(cusp(h, gamut)[1], 10);
      }
    }
    // The sRGB primaries and secondaries: #f00, #ff0, #0f0, #0ff, #00f, #f0f
    for (const [l, c, h] of [
      [0.62796, 0.25768, 29.234],
      [0.96798, 0.21101, 109.769],
      [0.86644, 0.29483, 142.495],
      [0.9054, 0.15455, 194.769],
      [0.45201, 0.31321, 264.052],
      [0.70167, 0.32249, 328.363],
    ]) {
      expect(cusp(h, "srgb")[0]).toBeCloseTo(l, 4);
      expect(cusp(h, "srgb")[1]).toBeCloseTo(c, 4);
    }
  });

  it("Reaches further in P3 than in sRGB", () => {
    expect(okhsvToOklch(145, 1, 1, "p3")[1]).toBeGreaterThan(okhsvToOklch(145, 1, 1, "srgb")[1]);
  });

  it("Reaches every color of the gamut, and turns it back to the same color", () => {
    const next = random(42);
    for (let i = 0; i < 3000; i++) {
      const gamut = i % 2 ? "p3" : "srgb";
      const [l, c, h] = [next(), next() * 0.4, next() * 360];
      if (outside(l, c, h, gamut) > 1e-12) continue;

      const [s, v] = oklchToOkhsv(l, c, h, gamut);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(1 + 1e-9);
      expect(v).toBeLessThanOrEqual(1 + 1e-9);

      const [l2, c2] = okhsvToOklch(h, s, v, gamut);
      expect(l2).toBeCloseTo(l, 9);
      expect(c2).toBeCloseTo(c, 9);
    }
  });

  it("Reaches pure blue and the whole #0000xx axis", () => {
    // The right side of the square: straight from the cusp to black
    const [l, c] = cusp(264.052, "srgb");
    for (let v = 0.05; v <= 1; v += 0.05) {
      const [lv, cv] = okhsvToOklch(264.052, 1, v, "srgb");
      expect(cv / lv).toBeCloseTo(c / l, 9);
    }
    expect(l).toBeCloseTo(0.452, 3);
    expect(c).toBeCloseTo(0.3132, 4);
  });

  it("Keeps the whole square in the gamut", () => {
    for (const gamut of ["srgb", "p3"]) {
      for (let h = 0; h < 360; h += 1.5)
        for (let s = 0; s <= 1; s += 0.1)
          for (let v = 0; v <= 1; v += 0.1) {
            const [l, c] = okhsvToOklch(h, s, v, gamut);
            expect(outside(l, c, h, gamut)).toBeLessThanOrEqual(tolerance(h, gamut));
          }
    }
  });

  it("Moves the cusp smoothly with the hue, even by the blue corner", () => {
    // Steps of 1e-5°: the way back into the gamut by the blue corner can be hair-thin
    for (let h = 263.8; h < 264.3; h += 1e-5) {
      const [l1, c1] = cusp(h, "srgb");
      const [l2, c2] = cusp(h + 1e-5, "srgb");
      expect(Math.hypot(l2 - l1, c2 - c1)).toBeLessThan(1e-4);
    }
    // A hue where it is narrower than any step: a color inside sRGB keeps its chroma
    const okhsva = oklchaToOkhsva({ l: 0.45, c: 0.31, h: 264.2078038, a: 1 }, "srgb");
    expect(okhsvToOklch(okhsva.h, okhsva.s, okhsva.v, "srgb")[1]).toBeCloseTo(0.31, 9);
  });
});

describe("Okhsva", () => {
  it("Writes every color it emits the same way once reopened", () => {
    const next = random(7);
    for (let i = 0; i < 1000; i++) {
      const gamut = i % 2 ? "p3" : "srgb";
      // Every tenth hue sits by the blue corner of sRGB
      const h = i % 10 ? next() * 360 : 263.5 + next();
      const source = { h, s: next(), v: next(), a: next() };
      const color = okhsvaToOklcha(source, gamut);

      expect(outside(color.l, color.c, color.h, gamut)).toBeLessThanOrEqual(
        tolerance(h, gamut) + 1e-5
      );
      expect(okhsvaToOklcha(oklchaToOkhsva(color, gamut), gamut)).toEqual(color);
      // Also with the Okhsva it came from, as the picker reopens it on a gamut switch
      expect(okhsvaToOklcha(oklchaToOkhsva(color, gamut, source), gamut)).toEqual(color);
    }
  });

  it("Writes a color the same way after a gamut switch reopened it", () => {
    const source = { h: 111.6137, s: 0.4463, v: 1, a: 1 };
    const color = okhsvaToOklcha(source, "srgb");
    expect(okhsvaToOklcha(oklchaToOkhsva(color, "srgb", source), "srgb")).toEqual(color);
  });

  it("Keeps pure blue as it is", () => {
    const color = { l: 0.452, c: 0.3132, h: 264.05, a: 1 };
    expect(okhsvaToOklcha(oklchaToOkhsva(color, "srgb"), "srgb")).toEqual(color);
  });

  it("Turns NaN into 0", () => {
    expect(oklchaToOkhsva({ l: NaN, c: NaN, h: NaN, a: 1 }, "srgb")).toEqual({
      h: 0,
      s: 0,
      v: 0,
      a: 1,
    });
  });

  it("Shows a color outside the gamut at the edge", () => {
    expect(oklchaToOkhsva({ l: 0.6, c: 0.4, h: 145, a: 1 }, "srgb").s).toBe(1);
  });

  it("Keeps the hue of a grey color", () => {
    const okhsva = oklchaToOkhsva({ l: 0.5, c: 0, h: 200, a: 1 }, "srgb");
    expect(okhsva.h).toBe(200);
    expect(okhsva.s).toBe(0);
    expect(okhsvaToOklcha(okhsva, "srgb")).toEqual({ l: 0.5, c: 0, h: 200, a: 1 });
  });

  it("Keeps the saturation of black from the previous color", () => {
    const previous = { h: 30, s: 0.7, v: 0.5, a: 1 };
    expect(oklchaToOkhsva({ l: 0, c: 0, h: 30, a: 1 }, "srgb", previous).s).toBe(0.7);
    expect(oklchaToOkhsva({ l: 0, c: 0, h: 30, a: 1 }, "srgb").s).toBe(0);
  });

  it("Keeps the hue it wrote, even when rounding moved it", () => {
    for (const previous of [
      { h: 359.996, s: 0.5, v: 0.8, a: 1 },
      { h: 123.456, s: 0.5, v: 0.8, a: 1 },
    ]) {
      const color = okhsvaToOklcha(previous, "srgb");
      expect(oklchaToOkhsva(color, "p3", previous).h).toBe(previous.h);
    }
  });

  it("Writes black with no chroma, even if rounding left some", () => {
    const color = okhsvaToOklcha({ h: 264.052, s: 1, v: 0.000005, a: 1 }, "srgb");
    expect(color).toEqual({ l: 0, c: 0, h: 264.05, a: 1 });
  });

  it("Shows a chroma far past the gamut, even an infinite one, at the edge at every hue", () => {
    for (const gamut of ["srgb", "p3"]) {
      for (let h = 0; h < 360; h += 10) {
        for (const c of [0.25, 0.4, 1, Infinity]) {
          const okhsva = oklchaToOkhsva({ l: 0.6, c, h, a: 1 }, gamut);
          const shown = okhsvaToOklcha(okhsva, gamut).c;
          expect(shown).toBeGreaterThan(0.02);
          // A chroma the gamut can't show lands on the edge: the right side (s = 1) below the
          // cusp, the top (v = 1) above it
          if (shown < c - 1e-4) expect(Math.max(okhsva.s, okhsva.v)).toBeCloseTo(1, 6);
        }
      }
    }
    const { s, v } = oklchaToOkhsva(parseOklcha("oklch(0.6 1e309 110)"), "srgb");
    expect(Math.max(s, v)).toBeCloseTo(1, 6);
  });

  it("Emits no chroma at black and white", () => {
    expect(okhsvaToOklcha({ h: 30, s: 0.8, v: 0, a: 1 }, "srgb")).toEqual({
      l: 0,
      c: 0,
      h: 30,
      a: 1,
    });
    expect(okhsvaToOklcha({ h: 30, s: 0, v: 1, a: 1 }, "p3")).toEqual({ l: 1, c: 0, h: 30, a: 1 });
  });
});

describe("strings", () => {
  it("Parses OKLCH strings", () => {
    const test = (input, output) => expect(parseOklcha(input)).toEqual(output);

    test("oklch(0.6 0.15 260)", { l: 0.6, c: 0.15, h: 260, a: 1 });
    test("oklch(60% 0.15 260)", { l: 0.6, c: 0.15, h: 260, a: 1 });
    test("OKLCH(0.6 50% 260deg)", { l: 0.6, c: 0.2, h: 260, a: 1 });
    test("oklch(.6 .15 0.5turn / 0.5)", { l: 0.6, c: 0.15, h: 180, a: 0.5 });
    test("oklch(0.6 0.15 -90 / 50%)", { l: 0.6, c: 0.15, h: 270, a: 0.5 });
    test("oklch(1.5 -1 20)", { l: 1, c: 0, h: 20, a: 1 });
    test("oklch(0.6 0.15 none)", { l: 0.6, c: 0.15, h: 0, a: 1 });
    test("oklch(+0.6 1.5e-1 2e1)", { l: 0.6, c: 0.15, h: 20, a: 1 });
    test("rgb(0, 0, 0)", { l: 0, c: 0, h: 0, a: 1 });
    // A unit where CSS allows none: not a color
    test("oklch(0.6deg 0.15 260)", { l: 0, c: 0, h: 0, a: 1 });
    test("oklch(0.6 0.15 260%)", { l: 0, c: 0, h: 0, a: 1 });
    test("oklch(0.6 0.15 260 / 0.5deg)", { l: 0, c: 0, h: 0, a: 1 });
    test("oklch(none% 0.15 260)", { l: 0, c: 0, h: 0, a: 1 });
    test("oklch(0.6 0.15 nonedeg)", { l: 0, c: 0, h: 0, a: 1 });
    test("oklch(0.6 0.15 260 / none%)", { l: 0, c: 0, h: 0, a: 1 });
  });

  it("Compares OKLCH strings by their values", () => {
    expect(equalOklchString("oklch(0.7 0.1 20)", "oklch(0.7 0.12 0)")).toBe(false);
    expect(equalOklchString("oklch(0.6 0.15 260)", "oklch(60% 0.15 260deg)")).toBe(true);
    expect(equalOklchString("oklch(0.6 0.15 260 / 1)", "oklch(0.6 0.15 260)")).toBe(true);
    expect(equalOklchString("oklch(0.6 0.15 260 / 0.5)", "oklch(0.6 0.15 260)")).toBe(false);
  });

  it("Formats OKLCH strings", () => {
    expect(formatOklch({ l: 0.6, c: 0.1234, h: 260.5, a: 0.5 })).toBe("oklch(0.6 0.1234 260.5)");
    expect(formatOklcha({ l: 0.6, c: 0.1234, h: 260.5, a: 0.5 })).toBe(
      "oklch(0.6 0.1234 260.5 / 0.5)"
    );
    expect(formatOklcha({ l: 0.6, c: 0.1234, h: 260.5, a: 1 })).toBe("oklch(0.6 0.1234 260.5 / 1)");
  });
});

describe("drawing", () => {
  it("Draws the square as seven masked columns", () => {
    const saturations = [0, 0.2, 0.5, 0.77, 0.91, 0.98, 1];
    for (const [h, gamut] of [
      [260, "srgb"],
      [145, "p3"],
    ]) {
      const layers = squareLayers(h, gamut);
      expect(layers).toHaveLength(7);
      layers.forEach(({ background: layer }, i) => {
        expect(layer).toMatch(/^linear-gradient\(to bottom in oklab, /);
        const stops = [...layer.matchAll(/oklch\(([\d.]+) ([\d.]+) ([\d.]+)\) ([\d.]+)%/g)];
        expect(stops.length).toBeGreaterThan(10);
        // Each stop is the column's color at that value, top to bottom
        for (const [, l, c, hue, y] of stops) {
          const [el, ec] = okhsvToOklch(h, saturations[i], 1 - y / 100, gamut);
          expect(Math.hypot(l - el, c - ec)).toBeLessThan(1e-4);
          expect(Number(hue)).toBe(h);
        }
        // Between two stops the browser draws a straight line in OKLab: it stays on the column
        const points = stops.map(([, l, c, , y]) => [y / 100, Number(l), Number(c)]);
        for (let y = 0.005; y < 1; y += 0.01) {
          const k = points.findIndex(([position]) => position >= y);
          const [[y0, l0, c0], [y1, l1, c1]] = [points[k - 1], points[k]];
          const t = (y - y0) / (y1 - y0);
          const [el, ec] = okhsvToOklch(h, saturations[i], 1 - y, gamut);
          expect(Math.hypot(l0 + t * (l1 - l0) - el, c0 + t * (c1 - c0) - ec)).toBeLessThan(0.0015);
        }
      });
    }
    // Each layer fades in where the previous one is fully opaque
    const masks = squareLayers(260, "srgb").map((layer) => layer.mask);
    expect(masks[0]).toBeUndefined();
    expect(masks[1]).toBe("linear-gradient(to right, transparent 0%, #000 20%)");
    expect(masks[6]).toBe("linear-gradient(to right, transparent 98%, #000 100%)");
  });

  it("Blends the columns close to the square in between", () => {
    // Browsers blend layers linearly in a gamma encoding: model that between every two
    // neighbouring columns and compare with the exact square. The encoding is the gamut's own or
    // sRGB's, past 0..1 for P3 colors; the transfer keeps the sign there
    const transfer = (f) => (x) => Math.sign(x) * f(Math.abs(x));
    const encode = transfer((x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
    const decode = transfer((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    // Linear sRGB or P3 → OKLab, the inverse of `linearRgb`, found by Newton steps from a guess
    const toLab = (rgb, gamut, guess) => {
      let lab = guess;
      for (let step = 0; step < 6; step++) {
        const f = (x) => linearRgb(x[0], x[1], x[2], gamut);
        const now = f(lab);
        const jacobian = [0, 1, 2].map((j) => {
          const moved = lab.map((v, k) => (k === j ? v + 1e-7 : v));
          return f(moved).map((v, i) => (v - now[i]) / 1e-7);
        });
        // Solve J·d = rgb − now (3×3, by Cramer's rule)
        const [a, b, c] = jacobian;
        const det = (x, y, z) =>
          x[0] * (y[1] * z[2] - y[2] * z[1]) -
          y[0] * (x[1] * z[2] - x[2] * z[1]) +
          z[0] * (x[1] * y[2] - x[2] * y[1]);
        const r = rgb.map((v, i) => v - now[i]);
        const d = det(a, b, c);
        lab = [det(r, b, c) / d, det(a, r, c) / d, det(a, b, r) / d].map((v, i) => lab[i] + v);
      }
      return lab;
    };
    const lab = (h, s, v, gamut) => {
      const [l, c] = okhsvToOklch(h, s, v, gamut);
      return [l, c * Math.cos(h * RAD), c * Math.sin(h * RAD)];
    };

    for (const [gamut, encoding, limit] of [
      ["srgb", "srgb", 0.006],
      ["p3", "p3", 0.006],
      ["p3", "srgb", 0.02],
    ]) {
      for (let h = 0; h < 360; h += 30) {
        // The layers' saturations, from their masks
        const saturations = [0].concat(
          squareLayers(h, gamut)
            .slice(1)
            .map(({ mask }) => Number(/#000 ([\d.]+)%/.exec(mask)[1]) / 100)
        );
        for (let v = 0.25; v <= 1; v += 0.125) {
          for (let i = 1; i < saturations.length; i++) {
            const [s0, s1] = [saturations[i - 1], saturations[i]];
            const [from, to] = [s0, s1].map((s) =>
              linearRgb(...lab(h, s, v, gamut), encoding).map(encode)
            );
            for (const t of [0.25, 0.5, 0.75]) {
              const exact = lab(h, s0 + t * (s1 - s0), v, gamut);
              const blend = from.map((x, k) => decode(x + t * (to[k] - x)));
              const drawn = toLab(blend, encoding, exact);
              expect(Math.hypot(...drawn.map((x, k) => x - exact[k]))).toBeLessThan(limit);
            }
          }
        }
      }
    }
  });

  it("Draws the hue bar without steps", () => {
    const toLab = (l, c, h) => [
      l,
      c * Math.cos((h * Math.PI) / 180),
      c * Math.sin((h * Math.PI) / 180),
    ];
    for (const gamut of ["srgb", "p3"]) {
      const bar = hueGradient(gamut);
      expect(bar).toMatch(/^linear-gradient\(to right in oklab, oklab\(/);
      // Each stop is the hue's bar color
      const stops = [...bar.matchAll(/oklab\((-?[\d.]+) (-?[\d.]+) (-?[\d.]+)\) ([\d.]+)%/g)];
      for (const [, l, a, b, t] of stops) {
        const h = t * 3.6;
        const expected = toLab(...hueColor(h, gamut), h);
        expect(Math.hypot(l - expected[0], a - expected[1], b - expected[2])).toBeLessThan(1e-4);
      }
      // The stops cover the whole circle: between two of them the browser draws a straight line
      // in OKLab, and it stays close to the bar color everywhere
      const points = stops.map(([, l, a, b, t]) => [Number(t), [l, a, b].map(Number)]);
      expect(points[0][0]).toBe(0);
      expect(points[points.length - 1][0]).toBe(100);
      for (let h = 0.25; h < 360; h += 0.25) {
        const t = h / 3.6;
        const i = points.findIndex(([position]) => position >= t);
        const [[t0, from], [t1, to]] = [points[i - 1], points[i]];
        const drawn = from.map((v, j) => v + ((t - t0) / (t1 - t0)) * (to[j] - v));
        const expected = toLab(...hueColor(h, gamut), h);
        expect(Math.hypot(...drawn.map((v, j) => v - expected[j]))).toBeLessThan(0.004);
      }
      // No hard steps, not even at pure red, green or blue
      let previous = toLab(...hueColor(0, gamut), 0);
      for (let h = 0.25; h <= 360; h += 0.25) {
        const color = toLab(...hueColor(h, gamut), h);
        expect(Math.hypot(...color.map((v, i) => v - previous[i]))).toBeLessThan(0.01);
        previous = color;
      }
    }
    // Yellow stays light enough to look yellow
    expect(hueColor(110, "srgb")[0]).toBeGreaterThan(0.8);
  });
});

describe("pickers", () => {
  const square = (container) =>
    container.querySelector(".react-colorful__saturation .react-colorful__interactive");

  const pointer = (container, control) =>
    container.querySelector(`.react-colorful__${control}-pointer`).style;

  // Where the square's pointer of a P3 picker should show a color
  const expectPointerAt = (container, { l, c, h }) => {
    const [saturation, value] = oklchToOkhsv(l, c, h, "p3");
    expect(parseFloat(pointer(container, "saturation").left)).toBeCloseTo(100 * saturation, 1);
    expect(parseFloat(pointer(container, "saturation").top)).toBeCloseTo(100 * (1 - value), 1);
  };

  it("Gives the hook the same color model on every render", () => {
    // A new model is a new gamut to the hook: it would redraw the color on every render
    const spy = vi.spyOn(manipulation, "useColorManipulation");
    const color = { l: 0.6, c: 0.1, h: 145 };
    const { rerender } = render(<OklchColorPicker color={color} />);
    rerender(<OklchColorPicker color={{ ...color }} />);
    rerender(<OklchColorPicker color={{ ...color }} gamut="p3" />);
    rerender(<OklchColorPicker color={{ ...color }} gamut="p3" />);
    rerender(<OklchColorPicker color={{ ...color }} />);

    const models = spy.mock.calls.map(([model]) => model);
    spy.mockRestore();
    // A new model only when the gamut changes: srgb → p3 and p3 → srgb
    expect(models.filter((model, i) => i > 0 && model !== models[i - 1])).toHaveLength(2);
  });

  it("Hydrates the HTML of a server that computes the math a bit apart", ({ task, skip }) => {
    // Preact's hydration doesn't compare attributes
    if (task.file.projectName === "preact") skip();

    // Node and browsers can compute `Math.cbrt` and the like a bit apart (Node placed this
    // pointer at 72.78743122375207%, Chrome at 72.78743122375204%): the pointer's style must
    // not tell, or React finds the server's HTML doesn't match
    const picker = <OklchColorPicker color={{ l: 0.84, c: 0.26, h: 146 }} gamut="p3" />;
    const { cbrt } = Math;
    Math.cbrt = (x) => cbrt(x) * (1 + Number.EPSILON);
    const html = renderToString(picker);
    Math.cbrt = cbrt;

    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.appendChild(container);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    act(() => {
      hydrateRoot(container, picker);
    });
    const errors = error.mock.calls.map((args) => args.join(" "));
    error.mockRestore();
    container.remove();

    expect(errors.filter((message) => /did not match|hydrat/i.test(message))).toEqual([]);
  });

  it("Renders the square, the hue and the alpha sliders", () => {
    const { container } = render(<OklchaColorPicker />);
    expect(container.querySelector(".react-colorful__saturation")).not.toBeNull();
    expect(container.querySelector(".react-colorful__hue")).not.toBeNull();
    expect(container.querySelector(".react-colorful__alpha")).not.toBeNull();
    expect(container.querySelector(".react-colorful__last-control").className).toContain(
      "react-colorful__alpha"
    );
  });

  it("Doesn't trigger `onChange` after mounting, even for a color outside the gamut", () => {
    const handleChange = vi.fn();
    render(<OklchColorPicker color={{ l: 0.6, c: 0.4, h: 145 }} onChange={handleChange} />);
    expect(handleChange).not.toHaveBeenCalled();
  });

  it("Doesn't trigger `onChange` when the gamut changes", () => {
    const handleChange = vi.fn();
    const color = { l: 0.6, c: 0.15, h: 145 };
    const { rerender } = render(<OklchColorPicker color={color} onChange={handleChange} />);
    rerender(<OklchColorPicker color={color} gamut="p3" onChange={handleChange} />);
    expect(handleChange).not.toHaveBeenCalled();
  });

  it("Keeps the picked color when the gamut changes and the parent doesn't pass it back", () => {
    for (const color of [undefined, "oklch(0.5 0.1 30)"]) {
      const handleChange = vi.fn();
      const { container, rerender } = render(
        <OklchStringColorPicker color={color} onChange={handleChange} />
      );
      fireEvent(square(container), new FakeMouseEvent("mousedown", { pageX: 30, pageY: 30 }));
      const picked = parseOklcha(handleChange.mock.calls[0][0]);

      rerender(<OklchStringColorPicker color={color} gamut="p3" onChange={handleChange} />);
      // The pointer still shows the picked color: it wasn't reset to `color` or black
      expectPointerAt(container, picked);
      cleanup();
    }
  });

  it("Keeps the picked color of an object picker with no `color` prop on a gamut switch", () => {
    const handleChange = vi.fn();
    const { container, rerender } = render(<OklchColorPicker onChange={handleChange} />);
    fireEvent(square(container), new FakeMouseEvent("mousedown", { pageX: 30, pageY: 30 }));
    const picked = handleChange.mock.calls[0][0];

    rerender(<OklchColorPicker gamut="p3" onChange={handleChange} />);
    // Still the picked color, not back at the default black
    expectPointerAt(container, picked);
    expect(handleChange).toHaveBeenCalledTimes(1);
  });

  it("Keeps saturation and value when the hue moves", () => {
    const handleChange = vi.fn();
    const color = { l: 0.6, c: 0.1, h: 145 };
    const { container } = render(<OklchColorPicker color={color} onChange={handleChange} />);
    const hue = container.querySelector(".react-colorful__hue .react-colorful__interactive");

    fireEvent(hue, new FakeMouseEvent("mousedown", { pageX: 55, pageY: 0 }));

    const okhsva = oklchaToOkhsva({ ...color, a: 1 }, "srgb");
    const { l, c, h } = okhsvaToOklcha({ ...okhsva, h: 180 }, "srgb");
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange.mock.calls[0][0]).toEqual({ l, c, h });
  });

  it("Places the pointers", () => {
    const color = okhsvaToOklcha({ h: 90, s: 0.5, v: 0.75, a: 0.3 }, "srgb");
    const { container } = render(<OklchaColorPicker color={color} />);
    const square = pointer(container, "saturation");
    expect(parseFloat(square.top)).toBeCloseTo(25, 1);
    expect(parseFloat(square.left)).toBeCloseTo(50, 1);
    expect(parseFloat(pointer(container, "hue").left)).toBeCloseTo(25, 5);
    expect(parseFloat(pointer(container, "alpha").left)).toBeCloseTo(30, 5);
  });

  it("Moves the pointer, keeps the chroma and the focus when the gamut changes", () => {
    const color = { l: 0.6, c: 0.15, h: 145 };
    const { container, rerender } = render(<OklchColorPicker color={color} />);
    square(container).focus();

    rerender(<OklchColorPicker color={color} gamut="p3" />);

    // jsdom, like browsers, keeps 6 significant digits of a CSS value
    expect(parseFloat(pointer(container, "saturation").left)).toBeCloseTo(
      100 * oklchToOkhsv(0.6, 0.15, 145, "p3")[0],
      3
    );
    expect(document.activeElement).toBe(square(container));
  });

  it("Keeps dragging and calls `onChangeEnd` when the gamut changes mid-drag", () => {
    const handleChange = vi.fn();
    const handleChangeEnd = vi.fn();
    const color = "oklch(0.6 0.1 145)";
    const props = { color, onChange: handleChange, onChangeEnd: handleChangeEnd };
    const { container, rerender } = render(<OklchStringColorPicker {...props} />);

    fireEvent(square(container), new FakeMouseEvent("mousedown", { pageX: 30, pageY: 30 }));
    rerender(<OklchStringColorPicker {...props} gamut="p3" />);
    fireEvent(square(container), new FakeMouseEvent("mousemove", { pageX: 90, pageY: 30 }));
    fireEvent(square(container), new FakeMouseEvent("mouseup", { pageX: 90, pageY: 30 }));

    // The move after the switch still goes through, in P3
    const last = parseOklcha(handleChange.mock.calls[handleChange.mock.calls.length - 1][0]);
    expect(oklchToOkhsv(last.l, last.c, last.h, "p3")[0]).toBeCloseTo(0.85, 3);
    expect(handleChangeEnd).toHaveBeenCalledTimes(1);
  });

  it("Calls `onChangeEnd` when the gamut changes right before the release", () => {
    const handleChangeEnd = vi.fn();
    const props = { color: "oklch(0.6 0.1 145)", onChangeEnd: handleChangeEnd };
    const { container, rerender } = render(<OklchStringColorPicker {...props} />);

    fireEvent(square(container), new FakeMouseEvent("mousedown", { pageX: 30, pageY: 30 }));
    rerender(<OklchStringColorPicker {...props} gamut="p3" />);
    fireEvent(square(container), new FakeMouseEvent("mouseup", { pageX: 30, pageY: 30 }));

    expect(handleChangeEnd).toHaveBeenCalledTimes(1);
  });

  it("Changes hue and alpha with arrow keys", () => {
    const handleChange = vi.fn((color) => color);
    const { container } = render(
      <OklchaStringColorPicker color="oklch(0.6 0 145 / 1)" onChange={handleChange} />
    );
    const control = (name) =>
      container.querySelector(`.react-colorful__${name} .react-colorful__interactive`);

    control("hue").focus();
    fireEvent.keyDown(document.activeElement, { keyCode: 39 });
    expect(handleChange).toHaveLastReturnedWith("oklch(0.6 0 163 / 1)");

    control("alpha").focus();
    fireEvent.keyDown(document.activeElement, { keyCode: 37 });
    expect(handleChange).toHaveLastReturnedWith("oklch(0.6 0 163 / 0.95)");
  });

  it("Keeps the saturation of black on a gamut switch", () => {
    const handleChange = vi.fn((color) => color);
    const { container, rerender } = render(
      <OklchColorPicker color={{ l: 0.6, c: 0.1, h: 145 }} onChange={handleChange} />
    );
    const pointer = () => container.querySelector(".react-colorful__saturation-pointer");

    // To the bottom of the square, 60% across: black, which has no saturation to tell
    fireEvent(square(container), new FakeMouseEvent("mousedown", { pageX: 65, pageY: 105 }));
    const black = handleChange.mock.results[0].value;
    expect(black).toEqual({ l: 0, c: 0, h: 145 });

    rerender(<OklchColorPicker color={black} onChange={handleChange} gamut="p3" />);
    expect(pointer().style.left).toBe("60%");
  });

  it("Writes the right end of the hue slider as 0 and keeps the pointer there", () => {
    const handleChange = vi.fn((color) => color);
    const { container, rerender } = render(
      <OklchStringColorPicker color="oklch(0.6 0 350)" onChange={handleChange} />
    );
    const hue = container.querySelector(".react-colorful__hue .react-colorful__interactive");

    hue.focus();
    fireEvent.keyDown(document.activeElement, { keyCode: 39 });
    expect(handleChange).toHaveLastReturnedWith("oklch(0.6 0 0)");

    // The parent passes the color back: the same color, so the pointer stays at the right end
    rerender(<OklchStringColorPicker color="oklch(0.6 0 0)" onChange={handleChange} />);
    expect(container.querySelector(".react-colorful__hue-pointer").style.left).toBe("100%");

    // A gamut switch redraws the color, and the pointer still stays there
    rerender(<OklchStringColorPicker color="oklch(0.6 0 0)" onChange={handleChange} gamut="p3" />);
    expect(container.querySelector(".react-colorful__hue-pointer").style.left).toBe("100%");
    expect(okhsvaToOklcha({ h: 359.996, s: 0.5, v: 0.6, a: 1 }, "srgb").h).toBe(0);
  });

  it("Emits an OKLCH color in the gamut after a mouse interaction", () => {
    const handleChange = vi.fn();
    const { container } = render(
      <OklchColorPicker color={{ l: 0.6, c: 0.1, h: 145 }} onChange={handleChange} />
    );

    fireEvent(square(container), new FakeMouseEvent("mousedown", { pageX: 105, pageY: 30 }));

    const [color] = handleChange.mock.calls[0];
    expect(Object.keys(color)).toEqual(["l", "c", "h"]);
    expect(color.h).toBe(145);
    // The right edge, three quarters up: rounded, but inside the gamut
    const [l, c] = okhsvToOklch(145, 1, 0.75, "srgb");
    expect(color.l).toBeCloseTo(l, 4);
    expect(color.c).toBeCloseTo(c, 4);
    expect(outside(color.l, color.c, color.h, "srgb")).toBeLessThan(1e-9);
  });

  it("Lets P3 reach a higher chroma", () => {
    const pick = (gamut) => {
      const handleChange = vi.fn();
      const { container } = render(
        <OklchStringColorPicker color="oklch(0.6 0.1 145)" gamut={gamut} onChange={handleChange} />
      );
      fireEvent(square(container), new FakeMouseEvent("mousedown", { pageX: 105, pageY: 45 }));
      cleanup();
      return parseOklcha(handleChange.mock.calls[0][0]).c;
    };

    expect(pick("p3")).toBeGreaterThan(pick("srgb"));
  });

  it("Changes saturation and value with arrow keys", () => {
    const handleChange = vi.fn((color) => color);
    const { container } = render(
      <OklchStringColorPicker color="oklch(0.6 0 200)" onChange={handleChange} />
    );

    square(container).focus();
    fireEvent.keyDown(document.activeElement, { keyCode: 38 }); // up: more value
    fireEvent.keyDown(document.activeElement, { keyCode: 39 }); // right: more saturation

    expect(handleChange).toHaveReturnedTimes(2);
    expect(parseOklcha(handleChange.mock.results[0].value).l).toBeGreaterThan(0.6);
    const { c, h } = parseOklcha(handleChange.mock.results[1].value);
    expect(c).toBeGreaterThan(0);
    // A grey color keeps its hue
    expect(h).toBe(200);
  });

  it("Changes alpha", () => {
    const handleChange = vi.fn();
    const { container } = render(
      <OklchaStringColorPicker color="oklch(0.6 0.1 145 / 1)" onChange={handleChange} />
    );
    const alpha = container.querySelector(".react-colorful__alpha .react-colorful__interactive");

    fireEvent(alpha, new FakeMouseEvent("mousedown", { pageX: 55, pageY: 0 }));

    expect(handleChange).toHaveBeenCalledWith("oklch(0.6 0.1 145 / 0.5)");
  });
});

it("Announces the text passed in `ariaText`", () => {
  const ariaText = {
    color: "Couleur",
    saturation: "Saturación",
    brightness: "Brillo",
    hue: "Tono",
    alpha: "Opacidad",
  };
  const result = render(
    <OklchaColorPicker color={{ l: 1, c: 0, h: 0, a: 0.5 }} ariaText={ariaText} />
  );
  const nodes = [...result.container.querySelectorAll(".react-colorful__interactive")];

  expect(
    nodes.map((node) => [node.getAttribute("aria-label"), node.getAttribute("aria-valuetext")])
  ).toEqual([
    ["Couleur", "Saturación 0%, Brillo 100%"],
    ["Tono", null],
    ["Opacidad", "50%"],
  ]);
  expect(result.container.firstChild.hasAttribute("ariatext")).toBe(false);
});
