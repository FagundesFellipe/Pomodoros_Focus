import { useEffect, useRef } from "react";

/**
 * Declarative `setInterval`. The latest `callback` is always invoked without
 * resetting the timer, and passing `delay = null` pauses it. Used by the timer
 * screen to re-derive the remaining time every second — the interval is only a
 * visual heartbeat, never the source of truth (CLAUDE.md timer architecture).
 */
export function useInterval(callback: () => void, delay: number | null): void {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (delay === null) return;
    const id = setInterval(() => savedCallback.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
}
