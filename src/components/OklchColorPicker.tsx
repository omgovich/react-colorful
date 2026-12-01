import React from "react";

import { OkhsvPicker } from "./common/OkhsvPicker";
import { GamutColorModel, GamutPickerProps, OklchColor } from "../types";
import { equalColorObjects } from "../utils/compare";
import { oklchaToOkhsva, okhsvaToOklcha } from "../utils/oklch";

const colorModel: GamutColorModel<OklchColor> = {
  defaultColor: { l: 0, c: 0, h: 0 },
  toInternal: (color, gamut, previous) => oklchaToOkhsva({ ...color, a: 1 }, gamut, previous),
  fromInternal: (okhsva, gamut) => {
    const { l, c, h } = okhsvaToOklcha(okhsva, gamut);
    return { l, c, h };
  },
  equal: equalColorObjects,
};

export const OklchColorPicker = (props: GamutPickerProps<OklchColor>): React.ReactElement => (
  <OkhsvPicker {...props} colorModel={colorModel} />
);
