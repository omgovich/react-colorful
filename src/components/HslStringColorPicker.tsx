import React from "react";

import { ColorPicker } from "./common/ColorPicker";
import { ColorModel, ColorPickerBaseProps } from "../types";
import { equalColorObjects } from "../utils/compare";
import { hslStringToHsva, hsvaToHslString } from "../utils/convert";

const colorModel: ColorModel<string> = {
  defaultColor: "hsl(0, 0%, 0%)",
  toInternal: hslStringToHsva,
  fromInternal: hsvaToHslString,
  equal: (first, second) => equalColorObjects(hslStringToHsva(first), hslStringToHsva(second)),
};

export const HslStringColorPicker = (
  props: Partial<ColorPickerBaseProps<string>>
): React.ReactElement => <ColorPicker {...props} colorModel={colorModel} />;
