import React from "react";

import { OkhsvPicker } from "./common/OkhsvPicker";
import { GamutColorModel, GamutPickerProps, OklabaColor } from "../types";
import { equalColorObjects } from "../utils/compare";
import { oklabaToOkhsva, okhsvaToOklaba } from "../utils/oklab";

const colorModel: GamutColorModel<OklabaColor> = {
  defaultColor: { l: 0, a: 0, b: 0, alpha: 1 },
  toInternal: oklabaToOkhsva,
  fromInternal: okhsvaToOklaba,
  equal: equalColorObjects,
};

// The OKLCH pickers' square and sliders, with colors written as OKLab
export const OklabaColorPicker = (props: GamutPickerProps<OklabaColor>): React.ReactElement => (
  <OkhsvPicker {...props} alpha colorModel={colorModel} />
);
