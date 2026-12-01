import React from "react";

import { OkhsvPicker } from "./common/OkhsvPicker";
import { GamutColorModel, GamutPickerProps, OklabColor } from "../types";
import { equalColorObjects } from "../utils/compare";
import { oklabaToOkhsva, okhsvaToOklaba } from "../utils/oklab";

const colorModel: GamutColorModel<OklabColor> = {
  defaultColor: { l: 0, a: 0, b: 0 },
  toInternal: (color, gamut, previous) => oklabaToOkhsva({ ...color, alpha: 1 }, gamut, previous),
  fromInternal: (okhsva, gamut) => {
    const { l, a, b } = okhsvaToOklaba(okhsva, gamut);
    return { l, a, b };
  },
  equal: equalColorObjects,
};

// The OKLCH pickers' square and sliders, with colors written as OKLab
export const OklabColorPicker = (props: GamutPickerProps<OklabColor>): React.ReactElement => (
  <OkhsvPicker {...props} colorModel={colorModel} />
);
