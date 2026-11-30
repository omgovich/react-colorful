import React from "react";
import { render, cleanup, fireEvent } from "@testing-library/react";
import {
  OklabColorPicker,
  OklabaColorPicker,
  OklabStringColorPicker,
  OklabaStringColorPicker,
} from "../src";
import { linearRgb, okhsvToOklch } from "../src/utils/okhsv";
import { okhsvaToOklcha } from "../src/utils/oklch";
import {
  equalOklabString,
  formatOklab,
  formatOklaba,
  oklabaToOkhsva,
  parseOklaba,
  okhsvaToOklaba,
} from "../src/utils/oklab";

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

// How far an OKLab color is outside the gamut: the worst linear channel past 0 or 1
const outside = ({ l, a, b }, gamut) =>
  Math.max(0, ...linearRgb(l, a, b, gamut).map((x) => Math.max(-x, x - 1)));

const toLch = ({ l, a, b }) => ({
  l,
  c: Math.hypot(a, b),
  h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360,
});

describe("conversion", () => {
  it("Writes the same color as the OKLCH pickers, in the cartesian form", () => {
    const next = random(3);
    for (let i = 0; i < 300; i++) {
      const gamut = i % 2 ? "p3" : "srgb";
      const okhsva = { h: next() * 360, s: next(), v: next(), a: 1 };
      const lab = okhsvaToOklaba(okhsva, gamut);
      const lch = okhsvaToOklcha(okhsva, gamut);
      const rad = (lch.h * Math.PI) / 180;
      // Both rounded (the OKLCH form at its written hue, 0.01°): the two forms land within a
      // step of the last digit of each other
      expect(Math.abs(lab.l - lch.l)).toBeLessThanOrEqual(1e-4 + 1e-12);
      expect(lab.a).toBeCloseTo(lch.c * Math.cos(rad), 4);
      expect(lab.b).toBeCloseTo(lch.c * Math.sin(rad), 4);
    }
  });

  it("Reopens every color it emits at the same spot, inside the square", () => {
    const next = random(11);
    for (let i = 0; i < 1000; i++) {
      const gamut = i % 2 ? "p3" : "srgb";
      // Every tenth hue sits by the blue corner of sRGB, where the square steps over a dip
      const h = i % 10 ? next() * 360 : 263.5 + next();
      const color = okhsvaToOklaba({ h, s: next(), v: next(), a: next() }, gamut);
      const tolerance = gamut === "srgb" && h > 262 && h < 266 ? 2e-3 : 1e-9;

      expect(outside(color, gamut)).toBeLessThanOrEqual(tolerance);
      expect(okhsvaToOklaba(oklabaToOkhsva(color, gamut), gamut)).toEqual(color);
    }
  });

  it("Gives a grey hue 0 and no chroma", () => {
    const okhsva = oklabaToOkhsva({ l: 0.5, a: 0, b: 0, alpha: 1 }, "srgb");
    expect(okhsva.h).toBe(0);
    expect(okhsva.s).toBe(0);
    expect(okhsvaToOklaba({ ...okhsva, h: 120 }, "srgb")).toEqual({ l: 0.5, a: 0, b: 0, alpha: 1 });
  });

  it("Keeps the hue it wrote, even when rounding a and b moved it", () => {
    for (const previous of [
      { h: 359.98, s: 0.05, v: 0.3, a: 1 },
      { h: 123.4, s: 0.01, v: 0.5, a: 1 },
    ]) {
      const color = okhsvaToOklaba(previous, "srgb");
      expect(oklabaToOkhsva(color, "p3", previous).h).toBe(previous.h);
    }
  });

  it("Writes black with no chroma, even if rounding left some", () => {
    expect(okhsvaToOklaba({ h: 264.052, s: 1, v: 0.000005, a: 1 }, "srgb")).toEqual({
      l: 0,
      a: 0,
      b: 0,
      alpha: 1,
    });
  });

  it("Shows a color outside the gamut at the edge", () => {
    expect(oklabaToOkhsva({ l: 0.6, a: -0.3, b: 0.3, alpha: 1 }, "srgb").s).toBe(1);
  });
});

describe("strings", () => {
  it("Parses OKLab strings", () => {
    const test = (input, output) => expect(parseOklaba(input)).toEqual(output);

    test("oklab(0.6 -0.1 0.05)", { l: 0.6, a: -0.1, b: 0.05, alpha: 1 });
    test("OKLAB(60% -25% 12.5%)", { l: 0.6, a: -0.1, b: 0.05, alpha: 1 });
    test("oklab(.6 .1 -.05 / 50%)", { l: 0.6, a: 0.1, b: -0.05, alpha: 0.5 });
    test("oklab(0.6 none +1e-1 / 0.3)", { l: 0.6, a: 0, b: 0.1, alpha: 0.3 });
    test("oklab(1.5 0 0)", { l: 1, a: 0, b: 0, alpha: 1 });
    test("oklch(0.6 0.1 20)", { l: 0, a: 0, b: 0, alpha: 1 });
    // OKLab has no angles
    test("oklab(0.6 0.1 20deg)", { l: 0, a: 0, b: 0, alpha: 1 });
  });

  it("Formats and compares OKLab strings", () => {
    const color = { l: 0.6, a: -0.1, b: 0.05, alpha: 0.5 };
    expect(formatOklab(color)).toBe("oklab(0.6 -0.1 0.05)");
    expect(formatOklaba(color)).toBe("oklab(0.6 -0.1 0.05 / 0.5)");
    expect(equalOklabString("oklab(0.6 -0.1 0.05)", "oklab(60% -25% 12.5%)")).toBe(true);
    expect(equalOklabString("oklab(0.6 0.1 0.5)", "oklab(0.6 0.15 0)")).toBe(false);
  });
});

describe("pickers", () => {
  const square = (container) =>
    container.querySelector(".react-colorful__saturation .react-colorful__interactive");

  it("Doesn't trigger `onChange` after mounting or on a gamut switch", () => {
    const handleChange = vi.fn();
    const color = { l: 0.6, a: -0.1, b: 0.05 };
    const { rerender } = render(<OklabColorPicker color={color} onChange={handleChange} />);
    rerender(<OklabColorPicker color={color} gamut="p3" onChange={handleChange} />);
    expect(handleChange).not.toHaveBeenCalled();
  });

  it("Emits an OKLab color after a mouse interaction", () => {
    const handleChange = vi.fn();
    const { container } = render(
      <OklabColorPicker color={{ l: 0.6, a: -0.1, b: 0.05 }} onChange={handleChange} />
    );
    fireEvent(square(container), new FakeMouseEvent("mousedown", { pageX: 105, pageY: 30 }));

    const [color] = handleChange.mock.calls[0];
    expect(Object.keys(color)).toEqual(["l", "a", "b"]);
    // The right edge, three quarters up
    const { l, c, h } = toLch(color);
    const [el, ec] = okhsvToOklch(h, 1, 0.75, "srgb");
    expect(l).toBeCloseTo(el, 4);
    expect(c).toBeCloseTo(ec, 4);
  });

  it("Keeps the hue of a grey on a gamut switch", () => {
    const handleChange = vi.fn((color) => color);
    const { container, rerender } = render(
      <OklabColorPicker color={{ l: 0.6, a: -0.1, b: 0.05 }} onChange={handleChange} />
    );
    const huePointer = () => container.querySelector(".react-colorful__hue-pointer");
    const hueBefore = huePointer().style.left;

    // To the left edge of the square: a grey, which has no hue to tell
    fireEvent(square(container), new FakeMouseEvent("mousedown", { pageX: 5, pageY: 30 }));
    const grey = handleChange.mock.results[0].value;
    expect(grey).toMatchObject({ a: 0, b: 0 });

    rerender(<OklabColorPicker color={grey} onChange={handleChange} gamut="p3" />);
    expect(huePointer().style.left).toBe(hueBefore);
  });

  it("Keeps the alpha in `alpha`, not in the `a` axis", () => {
    const handleChange = vi.fn();
    const { container } = render(
      <OklabaColorPicker color={{ l: 0.6, a: -0.1, b: 0.05, alpha: 1 }} onChange={handleChange} />
    );
    const alpha = container.querySelector(".react-colorful__alpha .react-colorful__interactive");
    fireEvent(alpha, new FakeMouseEvent("mousedown", { pageX: 55, pageY: 0 }));

    expect(handleChange).toHaveBeenCalledWith({ l: 0.6, a: -0.1, b: 0.05, alpha: 0.5 });
  });

  it("Emits OKLab strings", () => {
    const handleChange = vi.fn();
    const { container } = render(
      <OklabStringColorPicker color="oklab(0.6 -0.1 0.05)" onChange={handleChange} />
    );
    fireEvent(square(container), new FakeMouseEvent("mousedown", { pageX: 55, pageY: 45 }));
    expect(handleChange.mock.calls[0][0]).toMatch(/^oklab\([\d.]+ -?[\d.]+ -?[\d.]+\)$/);

    cleanup();
    const handleAlpha = vi.fn();
    const result = render(
      <OklabaStringColorPicker color="oklab(0.6 -0.1 0.05 / 1)" onChange={handleAlpha} />
    );
    const alpha = result.container.querySelector(
      ".react-colorful__alpha .react-colorful__interactive"
    );
    fireEvent(alpha, new FakeMouseEvent("mousedown", { pageX: 55, pageY: 0 }));
    expect(handleAlpha).toHaveBeenCalledWith("oklab(0.6 -0.1 0.05 / 0.5)");
  });
});
