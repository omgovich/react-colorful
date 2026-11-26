import React from "react";

import { OkhsvPicker } from "./common/OkhsvPicker";
import { GamutColorModel, GamutPickerProps } from "../types";
import {
  equalOklabString,
  formatOklab,
  parseOklaba,
  oklabaToOkhsva,
  okhsvaToOklaba,
} from "../utils/oklab";

const colorModel: GamutColorModel<string> = {
  defaultColor: "oklab(0 0 0)",
  toInternal: (color, gamut, previous) =>
    oklabaToOkhsva({ ...parseOklaba(color), alpha: 1 }, gamut, previous),
  fromInternal: (okhsva, gamut) => formatOklab(okhsvaToOklaba(okhsva, gamut)),
  equal: equalOklabString,
};

// The OKLCH pickers' square and sliders, with colors written as OKLab
export const OklabStringColorPicker = (props: GamutPickerProps<string>): React.ReactElement => (
  <OkhsvPicker {...props} colorModel={colorModel} />
);
