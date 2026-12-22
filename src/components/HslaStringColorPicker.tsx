import React from "react";

import { AlphaColorPicker } from "./common/AlphaColorPicker";
import { ColorModel, ColorPickerBaseProps } from "../types";
import { equalColorObjects } from "../utils/compare";
import { hslaStringToHsva, hsvaToHslaString } from "../utils/convert";

const colorModel: ColorModel<string> = {
  defaultColor: "hsla(0, 0%, 0%, 1)",
  toInternal: hslaStringToHsva,
  fromInternal: hsvaToHslaString,
  equal: (first, second) => equalColorObjects(hslaStringToHsva(first), hslaStringToHsva(second)),
};

export const HslaStringColorPicker = (
  props: Partial<ColorPickerBaseProps<string>>
): React.ReactElement => <AlphaColorPicker {...props} colorModel={colorModel} />;
