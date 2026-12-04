import React from "react";

import { Interactive, Interaction } from "./Interactive";
import { Pointer } from "./Pointer";
import { OkhsvSaturationLayers } from "./OkhsvSaturationLayers";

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
  onChange: (newColor: { s: number; v: number }) => void;
  onChangeEnd?: () => void;
}

/**
 * Okhsv saturation (left to right) against value (top to bottom), like the square of the other
 * pickers: white in the top left corner, the most vivid color of the hue in the top right one.
 * Drawn with CSS gradients (`OkhsvSaturationLayers`), no canvas: it renders on the server, scales
 * with CSS and keeps the `.react-colorful__saturation` styles.
 */
// No `React.memo`: a top-level call would stay in the bundle of every other picker
export const OkhsvSaturation = ({
  okhsva,
  gamut,
  ariaText,
  onChange,
  onChangeEnd,
}: Props): React.ReactElement => {
  const { h, s, v } = okhsva;

  const handleMove = (interaction: Interaction) => {
    onChange({ s: interaction.left, v: 1 - interaction.top });
  };

  const handleKey = (offset: Interaction) => {
    onChange({ s: clamp(s + offset.left), v: clamp(v - offset.top) });
  };

  const [l, c] = okhsvToOklch(h, s, v, gamut);

  return (
    // The layers cover the whole square: the HSV gradients of `.react-colorful__saturation` would
    // be painted under them for nothing
    <div className="react-colorful__saturation" style={{ backgroundImage: "none" }}>
      <OkhsvSaturationLayers hue={h} gamut={gamut} />
      <Interactive
        onMove={handleMove}
        onKey={handleKey}
        onEnd={onChangeEnd}
        aria-label={getAriaText(ariaText, "Color")}
        aria-valuetext={`${getAriaText(ariaText, "Saturation")} ${round(s * 100)}%, ${getAriaText(
          ariaText,
          "Brightness"
        )} ${round(v * 100)}%`}
        aria-valuenow={round(s * 100)}
      >
        {/* Rounded: Node and browsers can compute the Okhsv math a bit apart, and the server's
            HTML would then not match the style the browser hydrates it with */}
        <Pointer
          className="react-colorful__saturation-pointer"
          top={round(1 - v, 6)}
          left={round(s, 6)}
          color={oklchString(l, c, h)}
        />
      </Interactive>
    </div>
  );
};
