import { hexToRgba } from "./convert";
import { InternalColor, ObjectColor } from "../types";

// Compares colors and internal representations alike (`useColorManipulation` does the latter)
export const equalColorObjects = (
  first: ObjectColor | InternalColor,
  second: ObjectColor | InternalColor
): boolean => {
  if (first === second) return true;

  for (const prop in first) {
    // The following allows for a type-safe calling of this function (first & second have to be HSL, HSV, or RGB)
    // with type-unsafe iterating over object keys. TS does not allow this without an index (`[key: string]: number`)
    // on an object to define how iteration is normally done. To ensure extra keys are not allowed on our types,
    // we must cast our object to unknown (as RGB demands `r` be a key, while `Record<string, x>` does not care if
    // there is or not), and then as a type TS can iterate over.
    if (
      ((first as unknown) as Record<string, number>)[prop] !==
      ((second as unknown) as Record<string, number>)[prop]
    )
      return false;
  }

  return true;
};

// Spaces can separate channels: removing them all makes rgb(1 200 0) equal to rgb(120 0 0).
const normalize = (color: string) =>
  color
    .trim()
    .replace(/\s+/g, " ")
    .replace(/ ?([(),/]) ?/g, "$1");

export const equalColorString = (first: string, second: string): boolean => {
  return normalize(first) === normalize(second);
};

export const equalHex = (first: string, second: string): boolean => {
  if (first.toLowerCase() === second.toLowerCase()) return true;

  // To compare colors like `#FFF` and `ffffff` we convert them into RGB objects
  return equalColorObjects(hexToRgba(first), hexToRgba(second));
};
