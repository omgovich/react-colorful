import React from "react";

import { OkhsvPicker } from "./common/OkhsvPicker";
import { GamutColorModel, GamutPickerProps } from "../types";
import {
  equalOklabString,
  formatOklaba,
  parseOklaba,
  oklabaToOkhsva,
  okhsvaToOklaba,
} from "../utils/oklab";

const colorModel: GamutColorModel<string> = {
  defaultColor: "oklab(0 0 0 / 1)",
  toInternal: (color, gamut, previous) => oklabaToOkhsva(parseOklaba(color), gamut, previous),
  fromInternal: (okhsva, gamut) => formatOklaba(okhsvaToOklaba(okhsva, gamut)),
  equal: equalOklabString,
};

// The OKLCH pickers' square and sliders, with colors written as OKLab
export const OklabaStringColorPicker = (props: GamutPickerProps<string>): React.ReactElement => (
  <OkhsvPicker {...props} alpha colorModel={colorModel} />
);
