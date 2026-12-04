import { ColorPickerAriaText } from "../types";

// The text to announce for a control: the user's own from `ariaText`, or the English `label`,
// whose lowercase is the key (`"Hue"` → `ariaText.hue`)
export const getAriaText = (text: ColorPickerAriaText | undefined, label: string): string =>
  (text && text[label.toLowerCase() as keyof ColorPickerAriaText]) || label;
