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
  // What we had sent to the parent as of this render. The cache object is only ever replaced,
  // never changed in place, so this keeps the render's value after newer moves
  const rendered = cache.current;

  useEffect(() => {
    // A `color` prop that isn't the color we just sent to the parent: show it. The gesture in
    // progress is overridden, so it owes no `onChangeEnd`. A new color model alone redraws the
    // current color with it, and the gesture goes on.
    // Preact can run this effect after the next move has been sent: then a prop that matches
    // what we had sent at render time is an echo of an older move, not a new color. Without
    // `onChange` nothing is sent, so nothing can echo
    const isNewColor =
      color !== prop.current &&
      !colorModel.equal(color, cache.current.color) &&
      !(onChange && colorModel.equal(color, rendered.color));
    prop.current = color;
    if (isNewColor || colorModel !== cache.current.colorModel) {
      const newColor = isNewColor ? color : cache.current.color;
      const newInternal = colorModel.toInternal(newColor);
      cache.current = { internal: newInternal, color: newColor, colorModel };
      updateInternal((latest.current = newInternal));
      if (isNewColor) isDirty.current = false;
    }
    // `rendered` belongs to the render whose `color` this effect handles: no reason to rerun
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
        onChangeCallback(newColor);
      }
    },
    [colorModel, onChangeCallback]
  );

  const commitChange = useCallback(() => {
    if (isDirty.current) {
      isDirty.current = false;
      onChangeEndCallback(cache.current.color);
    }
  }, [onChangeEndCallback]);

  return [internal, handleChange, commitChange];
}
