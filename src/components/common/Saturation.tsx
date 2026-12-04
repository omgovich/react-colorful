import React from "react";
import { Interactive, Interaction } from "./Interactive";
import { Pointer } from "./Pointer";
import { HsvaColor, ColorPickerAriaText } from "../../types";
import { hsvaToHslString } from "../../utils/convert";
import { clamp } from "../../utils/clamp";
import { round } from "../../utils/round";
import { getAriaText } from "../../utils/ariaText";

interface Props {
  hsva: HsvaColor;
  ariaText?: ColorPickerAriaText;
  onChange: (newColor: { s: number; v: number }) => void;
  onChangeEnd?: () => void;
}

const SaturationBase = ({ hsva, ariaText, onChange, onChangeEnd }: Props) => {
  const handleMove = (interaction: Interaction) => {
    onChange({
      s: interaction.left * 100,
      v: 100 - interaction.top * 100,
    });
  };

  const handleKey = (offset: Interaction) => {
    // Saturation and brightness always fit into [0, 100] range
    onChange({
      s: clamp(hsva.s + offset.left * 100, 0, 100),
      v: clamp(hsva.v - offset.top * 100, 0, 100),
    });
  };

  const containerStyle = {
    backgroundColor: hsvaToHslString({ h: hsva.h, s: 100, v: 100, a: 1 }),
  };

  return (
    <div className="react-colorful__saturation" style={containerStyle}>
      <Interactive
        onMove={handleMove}
        onKey={handleKey}
        onEnd={onChangeEnd}
        aria-label={getAriaText(ariaText, "Color")}
        aria-valuetext={`${getAriaText(ariaText, "Saturation")} ${round(hsva.s)}%, ${getAriaText(
          ariaText,
          "Brightness"
        )} ${round(hsva.v)}%`}
        aria-valuenow={round(hsva.s)}
      >
        <Pointer
          className="react-colorful__saturation-pointer"
          top={1 - hsva.v / 100}
          left={hsva.s / 100}
          color={hsvaToHslString(hsva)}
        />
      </Interactive>
    </div>
  );
};

export const Saturation = React.memo(SaturationBase);
