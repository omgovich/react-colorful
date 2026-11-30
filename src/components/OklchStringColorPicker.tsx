import React from "react";

import { OkhsvPicker } from "./common/OkhsvPicker";
import { GamutColorModel, GamutPickerProps } from "../types";
import {
  equalOklchString,
  formatOklch,
  parseOklcha,
  oklchaToOkhsva,
  okhsvaToOklcha,
} from "../utils/oklch";

const colorModel: GamutColorModel<string> = {
  defaultColor: "oklch(0 0 0)",
  toInternal: (color, gamut, previous) =>
    oklchaToOkhsva({ ...parseOklcha(color), a: 1 }, gamut, previous),
  fromInternal: (okhsva, gamut) => formatOklch(okhsvaToOklcha(okhsva, gamut)),
  equal: equalOklchString,
};

export const OklchStringColorPicker = (props: GamutPickerProps<string>): React.ReactElement => (
  <OkhsvPicker {...props} colorModel={colorModel} />
);
