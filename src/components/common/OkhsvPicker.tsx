import React, { useMemo, useRef } from "react";

import { OkhsvSaturation } from "./OkhsvSaturation";
import { OkhsvHue } from "./OkhsvHue";
import { OkhsvAlpha } from "./OkhsvAlpha";

import { AnyColor, ColorModel, GamutColorModel, GamutPickerProps, OkhsvaColor } from "../../types";
import { useColorManipulation } from "../../hooks/useColorManipulation";
import { useStyleSheet } from "../../hooks/useStyleSheet";
import { formatClassName } from "../../utils/format";

interface Props<T extends AnyColor> extends GamutPickerProps<T> {
  colorModel: GamutColorModel<T>;
  alpha?: boolean;
}

// The base of every OKLCH picker: the square, the hue slider and, optionally, the alpha one
export const OkhsvPicker = <T extends AnyColor>({
  className,
  colorModel: model,
  gamut = "srgb",
  alpha,
  color = model.defaultColor,
  onChange,
  onChangeEnd,
  ariaText,
  ...rest
}: Props<T>): React.ReactElement => {
  const nodeRef = useRef<HTMLDivElement>(null);
  useStyleSheet(nodeRef);

  // The picker's current Okhsva, for what a new color can't tell (see `GamutColorModel`)
  const current = useRef<OkhsvaColor>();

  // The picker's model bound to its gamut. A new gamut makes a new model, and the hook redraws
  // the current color with it
  const colorModel = useMemo<ColorModel<T, OkhsvaColor>>(
    () => ({
      ...model,
      toInternal: (color: T) => model.toInternal(color, gamut, current.current),
      fromInternal: (okhsva: OkhsvaColor) => model.fromInternal(okhsva, gamut),
    }),
    [model, gamut]
  );

  const [okhsva, updateOkhsva, commitChange] = useColorManipulation<T, OkhsvaColor>(
    colorModel,
    color,
    onChange,
    onChangeEnd
  );
  current.current = okhsva;

  return (
    <div {...rest} ref={nodeRef} className={formatClassName(["react-colorful", className])}>
      <OkhsvSaturation
        ariaText={ariaText}
        okhsva={okhsva}
        gamut={gamut}
        onChange={updateOkhsva}
        onChangeEnd={commitChange}
      />
      <OkhsvHue
        ariaText={ariaText}
        hue={okhsva.h}
        gamut={gamut}
        onChange={updateOkhsva}
        onChangeEnd={commitChange}
        className={alpha ? undefined : "react-colorful__last-control"}
      />
      {alpha && (
        <OkhsvAlpha
          ariaText={ariaText}
          okhsva={okhsva}
          gamut={gamut}
          onChange={updateOkhsva}
          onChangeEnd={commitChange}
        />
      )}
    </div>
  );
};
