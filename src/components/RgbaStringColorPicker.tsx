import React from "react";

import { AlphaColorPicker } from "./common/AlphaColorPicker";
import { ColorModel, ColorPickerBaseProps } from "../types";
import { equalColorObjects } from "../utils/compare";
import { rgbaStringToHsva, hsvaToRgbaString } from "../utils/convert";

const colorModel: ColorModel<string> = {
  defaultColor: "rgba(0, 0, 0, 1)",
  toInternal: rgbaStringToHsva,
  fromInternal: hsvaToRgbaString,
  equal: (first, second) => equalColorObjects(rgbaStringToHsva(first), rgbaStringToHsva(second)),
};

export const RgbaStringColorPicker = (
  props: Partial<ColorPickerBaseProps<string>>
): React.ReactElement => <AlphaColorPicker {...props} colorModel={colorModel} />;
