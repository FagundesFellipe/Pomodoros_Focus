import type { Session } from "@/lib/types/session";
import { blockDurationMs, calculateTimeRemaining, getCurrentTimestamp } from "./time";

/**
 * Reconciles a restored session against the wall clock after a page reload
 * (F5), following the timer architecture reload rule (CLAUDE.md, CA-016/017):
 *
 * - `paused`: the frozen `timeRemaining` is authoritative — return unchanged.
 * - `running`, not expired: recompute `timeRemaining` from `expectedEndTime`.
 * - `running`, expired: conclude *only* the active block. If it was the last
 *   block the session completes; otherwise the next block starts fresh from the
 *   moment of return with its full duration. We never skip more than one block,
 *   even if several elapsed while the tab was closed.
 * - any other state (`waiting`, `transitioning`, `completed`, …): unchanged.
 */
export function reconcileSessionOnLoad(
  session: Session,
  now: number = getCurrentTimestamp(),
): Session {
  if (session.state !== "running") {
    return session;
  }

  const timeRemaining = calculateTimeRemaining(session.expectedEndTime, now);
  if (timeRemaining > 0) {
    return { ...session, timeRemaining };
  }

  // The active block's timer already elapsed while away.
  const isLastBlock = session.currentBlockIndex >= session.snapshot.length - 1;
  if (isLastBlock) {
    return {
      ...session,
      state: "completed",
      timeRemaining: 0,
      isPaused: false,
      pausedAt: undefined,
    };
  }

  const nextIndex = session.currentBlockIndex + 1;
  const nextBlock = session.snapshot[nextIndex];
  const duration = blockDurationMs(nextBlock.hours, nextBlock.minutes);
  return {
    ...session,
    currentBlockIndex: nextIndex,
    state: "running",
    timeRemaining: duration,
    expectedEndTime: now + duration,
    isPaused: false,
    pausedAt: undefined,
  };
}
