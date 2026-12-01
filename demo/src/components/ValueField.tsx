import React, { useState } from "react";
import { AnyColor } from "../../../src/types";
import { formatColor, parseColor } from "../utils/colorValue";

interface Props {
  color: AnyColor;
  /** The story's start color: tells the field which format to accept */
  sample: AnyColor;
  onChange: (color: AnyColor) => void;
}

/**
 * Shows the picker's color and sets it from what is typed. While focused, the field keeps the
 * typed text instead of following the picker, so dragging never rewrites a half-typed value.
 */
export const ValueField = ({ color, sample, onChange }: Props): JSX.Element => {
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const text = event.target.value;
    const parsed = parseColor(text, sample);
    setDraft(text);
    setInvalid(parsed === null);
    if (parsed !== null) onChange(parsed);
  };

  return (
    <input
      aria-label="Value"
      aria-invalid={invalid}
      className={invalid ? "invalid" : undefined}
      value={draft ?? formatColor(color)}
      onChange={handleChange}
      onFocus={() => setDraft(formatColor(color))}
      onBlur={() => {
        setDraft(null);
        setInvalid(false);
      }}
      spellCheck={false}
    />
  );
};
