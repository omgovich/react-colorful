import React from "react";

import { AlphaColorPicker } from "./common/AlphaColorPicker";
import { ColorModel, ColorPickerBaseProps } from "../types";
import { equalColorObjects } from "../utils/compare";
import { hsvaStringToHsva, hsvaToHsvaString } from "../utils/convert";

const colorModel: ColorModel<string> = {
  defaultColor: "hsva(0, 0%, 0%, 1)",
  toInternal: hsvaStringToHsva,
  fromInternal: hsvaToHsvaString,
  equal: (first, second) => equalColorObjects(hsvaStringToHsva(first), hsvaStringToHsva(second)),
};

export const HsvaStringColorPicker = (
  props: Partial<ColorPickerBaseProps<string>>
): React.ReactElement => <AlphaColorPicker {...props} colorModel={colorModel} />;
