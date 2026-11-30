import React from "react";

import { OkhsvPicker } from "./common/OkhsvPicker";
import { GamutColorModel, GamutPickerProps, OklchaColor } from "../types";
import { equalColorObjects } from "../utils/compare";
import { oklchaToOkhsva, okhsvaToOklcha } from "../utils/oklch";

const colorModel: GamutColorModel<OklchaColor> = {
  defaultColor: { l: 0, c: 0, h: 0, a: 1 },
  toInternal: oklchaToOkhsva,
  fromInternal: okhsvaToOklcha,
  equal: equalColorObjects,
};

export const OklchaColorPicker = (props: GamutPickerProps<OklchaColor>): React.ReactElement => (
  <OkhsvPicker {...props} alpha colorModel={colorModel} />
);
