import React from "react";

import { ColorPicker } from "./common/ColorPicker";
import { ColorModel, ColorPickerBaseProps } from "../types";
import { equalColorObjects } from "../utils/compare";
import { hsvStringToHsva, hsvaToHsvString } from "../utils/convert";

const colorModel: ColorModel<string> = {
  defaultColor: "hsv(0, 0%, 0%)",
  toInternal: hsvStringToHsva,
  fromInternal: hsvaToHsvString,
  equal: (first, second) => equalColorObjects(hsvStringToHsva(first), hsvStringToHsva(second)),
};

export const HsvStringColorPicker = (
  props: Partial<ColorPickerBaseProps<string>>
): React.ReactElement => <ColorPicker {...props} colorModel={colorModel} />;
