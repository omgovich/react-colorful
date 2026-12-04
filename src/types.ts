import React from "react";

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface RgbaColor extends RgbColor {
  a: number;
}

export interface HslColor {
  h: number;
  s: number;
  l: number;
}

export interface HslaColor extends HslColor {
  a: number;
}

export interface HsvColor {
  h: number;
  s: number;
  v: number;
}

export interface HsvaColor extends HsvColor {
  a: number;
}

export interface OklchColor {
  /** Lightness, 0..1 */
  l: number;
  /** Chroma, 0..~0.37 (absolute, as in CSS `oklch()`) */
  c: number;
  /** Hue in degrees, 0..360 */
  h: number;
}

export interface OklchaColor extends OklchColor {
  a: number;
}

export interface OklabColor {
  /** Lightness, 0..1 */
  l: number;
  /** Green (negative) to red (positive), about -0.4..0.4 */
  a: number;
  /** Blue (negative) to yellow (positive), about -0.4..0.4 */
  b: number;
}

/** OKLab with alpha: `a` is already an axis, so the alpha channel is `alpha`, as in CSS */
export interface OklabaColor extends OklabColor {
  alpha: number;
}

/** The gamut an OKLCH or OKLab picker lets the user pick from */
export type ColorGamut = "srgb" | "p3";

/**
 * The internal color of OKLCH pickers: Okhsv with alpha (see `src/utils/okhsv.ts`), relative to
 * the picker's gamut. Hue in degrees; saturation, value and alpha 0..1. The same shape as
 * `HsvaColor`, but not the same scale (0..100 there): TypeScript can't tell the two apart
 */
export interface OkhsvaColor {
  h: number;
  s: number;
  v: number;
  a: number;
}

export type ObjectColor =
  | RgbColor
  | HslColor
  | HsvColor
  | RgbaColor
  | HslaColor
  | HsvaColor
  | OklchColor
  | OklchaColor
  | OklabColor
  | OklabaColor;

export type AnyColor = string | ObjectColor;

/** The ways a picker can represent a color internally: see `ColorModel` */
export type InternalColor = HsvaColor | OkhsvaColor;

/**
 * Converts between a picker's color format `T` (a HEX string, an RGB object, …) and the
 * picker's internal representation of the color `I`, HSVA by default
 */
export interface ColorModel<T extends AnyColor, I extends InternalColor = HsvaColor> {
  defaultColor: T;
  toInternal: (color: T) => I;
  fromInternal: (internal: I) => T;
  equal: (first: T, second: T) => boolean;
}

// A color model whose conversions also get the gamut, so one model serves both gamuts
export interface GamutColorModel<T extends AnyColor> {
  defaultColor: T;
  // `previous` is the picker's current Okhsva: what a color can't tell (the saturation of black,
  // the hue of a grey written as OKLab) is kept from it
  toInternal: (color: T, gamut: ColorGamut, previous?: OkhsvaColor) => OkhsvaColor;
  fromInternal: (internal: OkhsvaColor, gamut: ColorGamut) => T;
  equal: (first: T, second: T) => boolean;
}

type ColorPickerHTMLAttributes = Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "color" | "onChange" | "onChangeCapture"
>;

/**
 * The text screen readers announce for the picker's controls, e.g. to translate it.
 * Every key is optional and falls back to the English text
 */
export interface ColorPickerAriaText {
  /** The label of the saturation and brightness area: "Color" */
  color?: string;
  /** The word before the saturation in the area's value: "Saturation 50%, Brightness 80%" */
  saturation?: string;
  /** The word before the brightness in the area's value: "Saturation 50%, Brightness 80%" */
  brightness?: string;
  /** The label of the hue slider: "Hue" */
  hue?: string;
  /** The label of the alpha slider: "Alpha" */
  alpha?: string;
}

export interface ColorPickerBaseProps<T extends AnyColor> extends ColorPickerHTMLAttributes {
  color: T;
  onChange: (newColor: T) => void;
  onChangeEnd?: (newColor: T) => void;
  /** The text screen readers announce for the picker's controls, e.g. to translate it */
  ariaText?: ColorPickerAriaText;
}

export interface GamutPickerProps<T extends AnyColor> extends Partial<ColorPickerBaseProps<T>> {
  /**
   * The gamut the picker lets the user pick from: `"srgb"` (default) or `"p3"`.
   * The output keeps the picker's format either way
   */
  gamut?: ColorGamut;
}

type ColorInputHTMLAttributes = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "value"
>;

export interface ColorInputBaseProps extends ColorInputHTMLAttributes {
  color?: string;
  onChange?: (newColor: string) => void;
}
