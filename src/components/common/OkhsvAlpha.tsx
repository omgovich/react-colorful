import React from "react";

import { Interactive, Interaction } from "./Interactive";
import { Pointer } from "./Pointer";

import { ColorGamut, ColorPickerAriaText, OkhsvaColor } from "../../types";
import { okhsvToOklch } from "../../utils/okhsv";
import { oklchString } from "../../utils/oklch";
import { clamp } from "../../utils/clamp";
import { round } from "../../utils/round";
import { getAriaText } from "../../utils/ariaText";

interface Props {
  okhsva: OkhsvaColor;
  gamut: ColorGamut;
  ariaText?: ColorPickerAriaText;
  onChange: (newAlpha: { a: number }) => void;
  onChangeEnd?: () => void;
}

// The alpha slider of OKLCH pickers: from transparent to the current color
// No `React.memo`: a top-level call would stay in the bundle of every other picker
export const OkhsvAlpha = ({
  okhsva,
  gamut,
  ariaText,
  onChange,
  onChangeEnd,
}: Props): React.ReactElement => {
  const { h, s, v, a } = okhsva;

  const handleMove = (interaction: Interaction) => {
    onChange({ a: interaction.left });
  };

  const handleKey = (offset: Interaction) => {
    onChange({ a: clamp(a + offset.left) });
  };

  const [l, c] = okhsvToOklch(h, s, v, gamut);
  const gradient = `linear-gradient(90deg, ${oklchString(l, c, h, 0)}, ${oklchString(l, c, h)})`;

  const ariaValue = round(a * 100);

  return (
    <div className="react-colorful__alpha react-colorful__last-control">
      <div className="react-colorful__alpha-gradient" style={{ backgroundImage: gradient }} />
      <Interactive
        onMove={handleMove}
        onKey={handleKey}
        onEnd={onChangeEnd}
        aria-label={getAriaText(ariaText, "Alpha")}
        aria-valuetext={`${ariaValue}%`}
        aria-valuenow={ariaValue}
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <Pointer
          className="react-colorful__alpha-pointer"
          left={a}
          color={oklchString(l, c, h, a)}
        />
      </Interactive>
    </div>
  );
};
