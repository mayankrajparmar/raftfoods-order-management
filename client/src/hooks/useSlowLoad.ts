import { useEffect, useState } from "react";

/** How long a load may run before we assume the API is cold-starting. */
const SLOW_LOAD_THRESHOLD_MS = 3000;

/**
 * True once `loading` has stayed true for `delayMs` without resolving.
 *
 * Free-tier hosting suspends the API after a period of inactivity, so the
 * first request after a quiet spell can take most of a minute while the
 * process wakes back up. A spinner that says nothing for that long reads as
 * broken rather than slow, so callers use this to swap in an explanation
 * once a load stops looking instant.
 *
 * The timer resets whenever loading flips back to false, so a fast load
 * never flashes the slow-path message.
 */
export function useSlowLoad(
  loading: boolean,
  delayMs: number = SLOW_LOAD_THRESHOLD_MS
): boolean {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!loading) {
      setIsSlow(false);
      return;
    }

    const timer = setTimeout(() => setIsSlow(true), delayMs);
    return () => clearTimeout(timer);
  }, [loading, delayMs]);

  return isSlow;
}
