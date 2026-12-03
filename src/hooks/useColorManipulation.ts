import { useState, useEffect, useCallback, useRef } from "react";
import { ColorModel, AnyColor, HsvaColor, InternalColor } from "../types";
import { equalColorObjects } from "../utils/compare";
import { useEventCallback } from "./useEventCallback";

// `I` is the picker's internal representation of the color, HSVA by default
export function useColorManipulation<T extends AnyColor, I extends InternalColor = HsvaColor>(
  colorModel: ColorModel<T, I>,
  color: T,
  onChange?: (color: T) => void,
  onChangeEnd?: (color: T) => void
): [I, (color: Partial<I>) => void, () => void] {
  // Save onChange callback in the ref for avoiding "useCallback hell"
  const onChangeCallback = useEventCallback<T>(onChange);
  const onChangeEndCallback = useEventCallback<T>(onChangeEnd);

  // No matter which color format the picker takes (HEX, RGB(A), HSL(A), …),
  // all internal calculations work on its internal representation (HSVA by default)
  const [internal, updateInternal] = useState<I>(() => colorModel.toInternal(color));

  // By using this ref we're able to prevent extra updates
  // and the effects recursion during the color conversion
  const cache = useRef({ color, internal, colorModel });
  const isDirty = useRef(false);
  // The internal value as of the user's latest input, which `internal` only reaches on the next render
  const latest = useRef(internal);

  // The `color` prop as of the last render: tells a new prop from a new color model
  const prop = useRef(color);
  // The colors sent to the parent during the current gesture, since the parent last set its own
  const sent = useRef<T[]>([]);

  useEffect(() => {
    // A `color` prop that isn't a color we sent to the parent: show it. The gesture in
    // progress is overridden, so it owes no `onChangeEnd`. A new color model alone redraws the
    // current color with it, and the gesture goes on.
    // The parent can re-render with a color we sent a few moves ago: Preact can run the effect
    // of a render after a newer move has been sent. Showing such a color would undo the newer
    // moves and lose the hue of a dark color, so it's ignored as an echo
    const isNewColor =
      color !== prop.current &&
      !~sent.current.indexOf(color) &&
      !colorModel.equal(color, cache.current.color);
    prop.current = color;
    if (isNewColor || colorModel !== cache.current.colorModel) {
      const newColor = isNewColor ? color : cache.current.color;
      const newInternal = colorModel.toInternal(newColor);
      cache.current = { internal: newInternal, color: newColor, colorModel };
      updateInternal((latest.current = newInternal));
      if (isNewColor) {
        isDirty.current = false;
        sent.current = [];
      }
    }
  }, [color, colorModel]);

  // Merge the current internal value with updated params.
  // For example, when a child component sends `h` or `s` only.
  // Trigger `onChange` callback only if an updated color is different from cached one;
  // save the new color to the ref to prevent unnecessary updates.
  // This runs in the event handler rather than in an effect: browsers can deliver the release
  // right after the last move, before React renders it, and `onChangeEnd` must send its color
  const handleChange = useCallback(
    (params: Partial<I>) => {
      const newInternal = (latest.current = Object.assign({}, latest.current, params));
      let newColor;
      updateInternal(newInternal);
      if (
        !equalColorObjects(newInternal, cache.current.internal) &&
        !colorModel.equal((newColor = colorModel.fromInternal(newInternal)), cache.current.color)
      ) {
        cache.current = { internal: newInternal, color: newColor, colorModel };
        isDirty.current = true;
        sent.current.push(newColor);
        onChangeCallback(newColor);
      }
    },
    [colorModel, onChangeCallback]
  );

  const commitChange = useCallback(() => {
    sent.current = [];
    if (isDirty.current) {
      isDirty.current = false;
      onChangeEndCallback(cache.current.color);
    }
  }, [onChangeEndCallback]);

  return [internal, handleChange, commitChange];
}
