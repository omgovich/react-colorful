import React from "react";

import { ColorPicker } from "./common/ColorPicker";
import { ColorModel, ColorPickerBaseProps } from "../types";
import { equalColorObjects } from "../utils/compare";
import { rgbStringToHsva, hsvaToRgbString } from "../utils/convert";

const colorModel: ColorModel<string> = {
  defaultColor: "rgb(0, 0, 0)",
  toInternal: rgbStringToHsva,
  fromInternal: hsvaToRgbString,
  equal: (first, second) => equalColorObjects(rgbStringToHsva(first), rgbStringToHsva(second)),
};

export const RgbStringColorPicker = (
  props: Partial<ColorPickerBaseProps<string>>
): React.ReactElement => <ColorPicker {...props} colorModel={colorModel} />;
