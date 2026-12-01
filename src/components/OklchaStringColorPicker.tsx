import React from "react";

import { OkhsvPicker } from "./common/OkhsvPicker";
import { GamutColorModel, GamutPickerProps } from "../types";
import {
  equalOklchString,
  formatOklcha,
  parseOklcha,
  oklchaToOkhsva,
  okhsvaToOklcha,
} from "../utils/oklch";

const colorModel: GamutColorModel<string> = {
  defaultColor: "oklch(0 0 0 / 1)",
  toInternal: (color, gamut, previous) => oklchaToOkhsva(parseOklcha(color), gamut, previous),
  fromInternal: (okhsva, gamut) => formatOklcha(okhsvaToOklcha(okhsva, gamut)),
  equal: equalOklchString,
};

export const OklchaStringColorPicker = (props: GamutPickerProps<string>): React.ReactElement => (
  <OkhsvPicker {...props} alpha colorModel={colorModel} />
);
