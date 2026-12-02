import { useCallback, useState } from "react";
import { AnyColor } from "../../../src/types";

export interface EventStats {
  count: number;
  last?: AnyColor;
}

const NONE: EventStats = { count: 0 };

/** How many times a picker callback fired, and with what color last */
export const useEventStats = (): [EventStats, (color: AnyColor) => void, () => void] => {
  const [stats, setStats] = useState(NONE);
  const record = useCallback(
    (color: AnyColor) => setStats(({ count }) => ({ count: count + 1, last: color })),
    []
  );
  const reset = useCallback(() => setStats(NONE), []);
  return [stats, record, reset];
};
