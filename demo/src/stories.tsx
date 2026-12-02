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

/** What the playground passes to a picker of colors of type `T` */
export interface PickerProps<T extends AnyColor = AnyColor> {
  color?: T;
  onChange?: (color: T) => void;
  onChangeEnd?: (color: T) => void;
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

// Keeps `T` from being inferred from this position, so the picker alone decides it
type NoInfer<T> = [T][T extends unknown ? 0 : never];

type StoryInput<T extends AnyColor> = Omit<StoryDef, "Picker" | "initialColor"> & {
  Picker: React.ComponentType<PickerProps<T>>;
  initialColor: NoInfer<T>;
};

/**
 * Checks that a story's start color is in its picker's format (`RgbColorPicker` with "#406090"
 * does not compile), then widens the story to the common type the playground works with.
 */
const story = <T extends AnyColor>(input: StoryInput<T>): StoryDef =>
  (input as unknown) as StoryDef;

// The same color in an sRGB and a P3 picker, side by side: on a P3 screen the right edge of
// the P3 square is visibly more vivid (greens most of all)
const OklchGamuts = (props: PickerProps<string>): JSX.Element => (
  <div className="gamuts">
    <div>
      <OklchStringColorPicker {...props} />
      sRGB
    </div>
    <div>
      <OklchStringColorPicker {...props} gamut="p3" />
      P3
    </div>
  </div>
);

export const stories: StoryDef[] = [
  story({
    id: "hex",
    group: "HEX",
    title: "HEX",
    Picker: HexColorPicker,
    initialColor: "#406090",
    hexInput: { alpha: false },
  }),
  story({
    id: "hex-alpha",
    group: "HEX",
    title: "HEX Alpha",
    Picker: HexAlphaColorPicker,
    initialColor: "#40609088",
    hexInput: { alpha: true },
  }),
  story({
    id: "rgb",
    group: "RGB",
    title: "RGB",
    Picker: RgbColorPicker,
    initialColor: { r: 60, g: 80, b: 120 },
  }),
  story({
    id: "rgb-string",
    group: "RGB",
    title: "RGB String",
    Picker: RgbStringColorPicker,
    initialColor: "rgb(60, 80, 120)",
  }),
  story({
    id: "rgba",
    group: "RGB",
    title: "RGBA",
    Picker: RgbaColorPicker,
    initialColor: { r: 60, g: 80, b: 120, a: 0.5 },
  }),
  story({
    id: "rgba-string",
    group: "RGB",
    title: "RGBA String",
    Picker: RgbaStringColorPicker,
    initialColor: "rgba(60, 80, 120, 0.5)",
  }),
  story({
    id: "hsl",
    group: "HSL",
    title: "HSL",
    Picker: HslColorPicker,
    initialColor: { h: 200, s: 25, l: 32 },
  }),
  story({
    id: "hsl-string",
    group: "HSL",
    title: "HSL String",
    Picker: HslStringColorPicker,
    initialColor: "hsl(200, 25%, 32%)",
  }),
  story({
    id: "hsla",
    group: "HSL",
    title: "HSLA",
    Picker: HslaColorPicker,
    initialColor: { h: 200, s: 25, l: 32, a: 0.5 },
  }),
  story({
    id: "hsla-string",
    group: "HSL",
    title: "HSLA String",
    Picker: HslaStringColorPicker,
    initialColor: "hsl(200, 25%, 32%, 0.5)",
  }),
  story({
    id: "hsv",
    group: "HSV",
    title: "HSV",
    Picker: HsvColorPicker,
    initialColor: { h: 200, s: 25, v: 50 },
  }),
  story({
    id: "hsv-string",
    group: "HSV",
    title: "HSV String",
    Picker: HsvStringColorPicker,
    initialColor: "hsv(200, 25%, 50%)",
  }),
  story({
    id: "hsva",
    group: "HSV",
    title: "HSVA",
    Picker: HsvaColorPicker,
    initialColor: { h: 200, s: 25, v: 50, a: 0.5 },
  }),
  story({
    id: "hsva-string",
    group: "HSV",
    title: "HSVA String",
    Picker: HsvaStringColorPicker,
    initialColor: "hsva(200, 25%, 50%, 0.5)",
  }),
  story({
    id: "oklch",
    group: "OKLCH",
    title: "OKLCH",
    Picker: OklchColorPicker,
    initialColor: { l: 0.6, c: 0.15, h: 250 },
    gamut: true,
  }),
  story({
    id: "oklch-string",
    group: "OKLCH",
    title: "OKLCH String",
    Picker: OklchStringColorPicker,
    initialColor: "oklch(0.6 0.15 250)",
    gamut: true,
  }),
  story({
    id: "oklcha",
    group: "OKLCH",
    title: "OKLCHA",
    Picker: OklchaColorPicker,
    initialColor: { l: 0.6, c: 0.15, h: 250, a: 0.5 },
    gamut: true,
  }),
  story({
    id: "oklcha-string",
    group: "OKLCH",
    title: "OKLCHA String",
    Picker: OklchaStringColorPicker,
    initialColor: "oklch(0.6 0.15 250 / 0.5)",
    gamut: true,
  }),
  story({
    id: "oklab",
    group: "OKLab",
    title: "OKLab",
    Picker: OklabColorPicker,
    initialColor: { l: 0.6, a: -0.05, b: -0.14 },
    gamut: true,
  }),
  story({
    id: "oklab-string",
    group: "OKLab",
    title: "OKLab String",
    Picker: OklabStringColorPicker,
    initialColor: "oklab(0.6 -0.05 -0.14)",
    gamut: true,
  }),
  story({
    id: "oklaba",
    group: "OKLab",
    title: "OKLaba",
    Picker: OklabaColorPicker,
    initialColor: { l: 0.6, a: -0.05, b: -0.14, alpha: 0.5 },
    gamut: true,
  }),
  story({
    id: "oklaba-string",
    group: "OKLab",
    title: "OKLaba String",
    Picker: OklabaStringColorPicker,
    initialColor: "oklab(0.6 -0.05 -0.14 / 0.5)",
    gamut: true,
  }),
  story({
    id: "oklch-gamuts",
    group: "Special",
    title: "OKLCH sRGB vs P3",
    Picker: OklchGamuts,
    initialColor: "oklch(0.85 0.2 145)",
  }),
];
