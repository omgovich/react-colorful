import React from "react";
import {
  HexColorPicker,
  HexAlphaColorPicker,
  RgbColorPicker,
  RgbStringColorPicker,
  RgbaColorPicker,
  RgbaStringColorPicker,
  HslColorPicker,
  HslStringColorPicker,
  HslaColorPicker,
  HslaStringColorPicker,
  HsvColorPicker,
  HsvStringColorPicker,
  HsvaColorPicker,
  HsvaStringColorPicker,
  OklchColorPicker,
  OklchStringColorPicker,
  OklchaColorPicker,
  OklchaStringColorPicker,
  OklabColorPicker,
  OklabaColorPicker,
  OklabStringColorPicker,
  OklabaStringColorPicker,
} from "../../src";
import { AnyColor, ColorGamut } from "../../src/types";

/** What the playground passes to any picker; each picker narrows `AnyColor` to its own format */
export interface PickerProps {
  color?: AnyColor;
  onChange?: (color: AnyColor) => void;
  onChangeEnd?: (color: AnyColor) => void;
  gamut?: ColorGamut;
}

export interface StoryDef {
  id: string;
  group: string;
  title: string;
  Picker: React.ComponentType<PickerProps>;
  initialColor: AnyColor;
  /** Show the sRGB / P3 switch (OKLCH and OKLab pickers) */
  gamut?: boolean;
  /** Show a `HexColorInput` next to the picker; `alpha` lets it take the alpha digits */
  hexInput?: { alpha: boolean };
}

// Every picker takes its own color type; the playground drives them all through `PickerProps`
const anyPicker = (Picker: unknown) => Picker as React.ComponentType<PickerProps>;

// The same color in an sRGB and a P3 picker, side by side: on a P3 screen the right edge of
// the P3 square is visibly more vivid (greens most of all)
const OklchGamuts = (props: PickerProps): JSX.Element => (
  <div className="gamuts">
    <div>
      <OklchStringColorPicker {...(props as React.ComponentProps<typeof OklchStringColorPicker>)} />
      sRGB
    </div>
    <div>
      <OklchStringColorPicker
        {...(props as React.ComponentProps<typeof OklchStringColorPicker>)}
        gamut="p3"
      />
      P3
    </div>
  </div>
);

export const stories: StoryDef[] = [
  {
    id: "hex",
    group: "HEX",
    title: "HEX",
    Picker: anyPicker(HexColorPicker),
    initialColor: "#406090",
    hexInput: { alpha: false },
  },
  {
    id: "hex-alpha",
    group: "HEX",
    title: "HEX Alpha",
    Picker: anyPicker(HexAlphaColorPicker),
    initialColor: "#40609088",
    hexInput: { alpha: true },
  },
  {
    id: "rgb",
    group: "RGB",
    title: "RGB",
    Picker: anyPicker(RgbColorPicker),
    initialColor: { r: 60, g: 80, b: 120 },
  },
  {
    id: "rgb-string",
    group: "RGB",
    title: "RGB String",
    Picker: anyPicker(RgbStringColorPicker),
    initialColor: "rgb(60, 80, 120)",
  },
  {
    id: "rgba",
    group: "RGB",
    title: "RGBA",
    Picker: anyPicker(RgbaColorPicker),
    initialColor: { r: 60, g: 80, b: 120, a: 0.5 },
  },
  {
    id: "rgba-string",
    group: "RGB",
    title: "RGBA String",
    Picker: anyPicker(RgbaStringColorPicker),
    initialColor: "rgba(60, 80, 120, 0.5)",
  },
  {
    id: "hsl",
    group: "HSL",
    title: "HSL",
    Picker: anyPicker(HslColorPicker),
    initialColor: { h: 200, s: 25, l: 32 },
  },
  {
    id: "hsl-string",
    group: "HSL",
    title: "HSL String",
    Picker: anyPicker(HslStringColorPicker),
    initialColor: "hsl(200, 25%, 32%)",
  },
  {
    id: "hsla",
    group: "HSL",
    title: "HSLA",
    Picker: anyPicker(HslaColorPicker),
    initialColor: { h: 200, s: 25, l: 32, a: 0.5 },
  },
  {
    id: "hsla-string",
    group: "HSL",
    title: "HSLA String",
    Picker: anyPicker(HslaStringColorPicker),
    initialColor: "hsl(200, 25%, 32%, 0.5)",
  },
  {
    id: "hsv",
    group: "HSV",
    title: "HSV",
    Picker: anyPicker(HsvColorPicker),
    initialColor: { h: 200, s: 25, v: 50 },
  },
  {
    id: "hsv-string",
    group: "HSV",
    title: "HSV String",
    Picker: anyPicker(HsvStringColorPicker),
    initialColor: "hsv(200, 25%, 50%)",
  },
  {
    id: "hsva",
    group: "HSV",
    title: "HSVA",
    Picker: anyPicker(HsvaColorPicker),
    initialColor: { h: 200, s: 25, v: 50, a: 0.5 },
  },
  {
    id: "hsva-string",
    group: "HSV",
    title: "HSVA String",
    Picker: anyPicker(HsvaStringColorPicker),
    initialColor: "hsva(200, 25%, 50%, 0.5)",
  },
  {
    id: "oklch",
    group: "OKLCH",
    title: "OKLCH",
    Picker: anyPicker(OklchColorPicker),
    initialColor: { l: 0.6, c: 0.15, h: 250 },
    gamut: true,
  },
  {
    id: "oklch-string",
    group: "OKLCH",
    title: "OKLCH String",
    Picker: anyPicker(OklchStringColorPicker),
    initialColor: "oklch(0.6 0.15 250)",
    gamut: true,
  },
  {
    id: "oklcha",
    group: "OKLCH",
    title: "OKLCHA",
    Picker: anyPicker(OklchaColorPicker),
    initialColor: { l: 0.6, c: 0.15, h: 250, a: 0.5 },
    gamut: true,
  },
  {
    id: "oklcha-string",
    group: "OKLCH",
    title: "OKLCHA String",
    Picker: anyPicker(OklchaStringColorPicker),
    initialColor: "oklch(0.6 0.15 250 / 0.5)",
    gamut: true,
  },
  {
    id: "oklab",
    group: "OKLab",
    title: "OKLab",
    Picker: anyPicker(OklabColorPicker),
    initialColor: { l: 0.6, a: -0.05, b: -0.14 },
    gamut: true,
  },
  {
    id: "oklab-string",
    group: "OKLab",
    title: "OKLab String",
    Picker: anyPicker(OklabStringColorPicker),
    initialColor: "oklab(0.6 -0.05 -0.14)",
    gamut: true,
  },
  {
    id: "oklaba",
    group: "OKLab",
    title: "OKLaba",
    Picker: anyPicker(OklabaColorPicker),
    initialColor: { l: 0.6, a: -0.05, b: -0.14, alpha: 0.5 },
    gamut: true,
  },
  {
    id: "oklaba-string",
    group: "OKLab",
    title: "OKLaba String",
    Picker: anyPicker(OklabaStringColorPicker),
    initialColor: "oklab(0.6 -0.05 -0.14 / 0.5)",
    gamut: true,
  },
  {
    id: "oklch-gamuts",
    group: "Special",
    title: "OKLCH sRGB vs P3",
    Picker: OklchGamuts,
    initialColor: "oklch(0.85 0.2 145)",
  },
];
