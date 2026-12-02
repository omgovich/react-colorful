import { AnyColor, ObjectColor } from "../../../src/types";

/** A color as the value field shows it: strings as they are, objects as JSON */
export const formatColor = (color: AnyColor | undefined): string =>
  color === undefined ? "" : typeof color === "string" ? color : JSON.stringify(color);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Compared as lists: joined into one string, a key "b,g,r" would pass for the keys b, g and r
const sortedKeys = (value: Record<string, unknown> | ObjectColor) =>
  JSON.stringify(Object.keys(value).sort());

/**
 * Reads what was typed into the value field of a story whose start color is `sample`.
 * A string story takes any text: a half-typed string shows how the picker handles it.
 * An object story takes JSON with the same keys, each a finite number, and returns null
 * otherwise: `{"x": 1}` or `{"r": "-", …}` would put the picker into a NaN state that looks
 * like a library bug.
 */
export const parseColor = (text: string, sample: AnyColor): AnyColor | null => {
  if (typeof sample === "string") return text;

  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }

  const sameShape =
    isRecord(value) &&
    sortedKeys(value) === sortedKeys(sample) &&
    Object.values(value).every((channel) => typeof channel === "number" && isFinite(channel));

  return sameShape ? (value as AnyColor) : null;
};
