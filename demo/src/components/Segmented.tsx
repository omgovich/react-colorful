import React from "react";

interface Props<T extends string> {
  label: string;
  value: T;
  options: [value: T, text: string][];
  onChange: (value: T) => void;
}

/** Radio buttons drawn as a segmented control: big targets for a finger */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: Props<T>): JSX.Element {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map(([option, text]) => (
        <label key={option} className={option === value ? "active" : undefined}>
          <input
            type="radio"
            name={label}
            checked={option === value}
            onChange={() => onChange(option)}
          />
          {text}
        </label>
      ))}
    </div>
  );
}
