import type { Session } from "@/lib/types/session";
import { calculateTimeRemaining, getCurrentTimestamp } from "./time";

/**
 * Freezes the running timer. `timeRemaining` is recomputed from
 * `expectedEndTime` at the moment of pausing so the frozen value is accurate
 * regardless of how stale the last visual tick was (section 10.12.2, CA-011).
 * No-op for any non-running state.
 */
export function pauseSession(
  session: Session,
  now: number = getCurrentTimestamp(),
): Session {
  if (session.state !== "running") return session;
  const timeRemaining = calculateTimeRemaining(session.expectedEndTime, now);
  return {
    ...session,
    state: "paused",
    isPaused: true,
    pausedAt: now,
    timeRemaining,
  };
}

/**
 * Resumes a paused session. A fresh `expectedEndTime` is derived from the
 * frozen `timeRemaining` so the countdown continues from exactly where it was
 * paused (section 10.12.2, CA-012). No-op for any non-paused state.
 */
export function resumeSession(
  session: Session,
  now: number = getCurrentTimestamp(),
): Session {
  if (session.state !== "paused") return session;
  return {
    ...session,
    state: "running",
    isPaused: false,
    pausedAt: undefined,
    expectedEndTime: now + session.timeRemaining,
  };
}
