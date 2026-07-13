"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { Session } from "@/lib/types/session";
import { loadSession, saveSession } from "@/lib/session/storage";
import { validateAndRestoreSession } from "@/lib/session/restore";
import { reconcileSessionOnLoad } from "@/lib/session/reload";
import { pauseSession, resumeSession } from "@/lib/session/controls";
import { handleBlockCompletion } from "@/lib/session/completion";
import { transitionState } from "@/lib/session/state-machine";
import { calculateTimeRemaining, getCurrentTimestamp } from "@/lib/session/time";
import { playCompletionSound } from "@/lib/session/sound";
import { SessionSyncChannel } from "@/lib/session/sync";
import { useInterval } from "./useInterval";

export type TimerStatus = "loading" | "ready" | "missing";

export interface UseSessionTimer {
  status: TimerStatus;
  session: Session | null;
  /** Remaining ms for the active block, recomputed every second while running. */
  displayRemaining: number;
  pause: () => void;
  resume: () => void;
  completeAndAdvance: () => void;
  /** Ends the `transitioning` overlay and starts the next block ticking. */
  confirmTransition: () => void;
}

/**
 * Owns the live timer session: restores + reconciles it on mount, ticks the
 * display every second (recomputing from `expectedEndTime`, never counting), and
 * exposes pause / resume / complete actions. Every real state change is
 * persisted to localStorage and broadcast to other tabs; incoming broadcasts
 * re-read storage so all tabs converge (CLAUDE.md multi-tab sync).
 */
export function useSessionTimer(): UseSessionTimer {
  const [status, setStatus] = useState<TimerStatus>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [displayRemaining, setDisplayRemaining] = useState(0);

  const syncRef = useRef<SessionSyncChannel | null>(null);

  // Persist + broadcast a genuine state change and refresh local display.
  const commit = useCallback((next: Session) => {
    saveSession(next);
    syncRef.current?.postMessage("SESSION_UPDATED", next);
    setSession(next);
    setDisplayRemaining(
      next.state === "running"
        ? calculateTimeRemaining(next.expectedEndTime)
        : next.timeRemaining,
    );
  }, []);

  // ── Mount: restore, reconcile against the clock, subscribe to other tabs ──
  // This is a one-time initialization from external stores (localStorage +
  // BroadcastChannel) that must run *after* hydration — the server and the
  // first client render both show "loading", then this effect swaps in the
  // real session. That makes the synchronous setState here intentional and
  // SSR-correct, so the set-state-in-effect rule is disabled for this block.
  useEffect(() => {
    const channel = new SessionSyncChannel();
    syncRef.current = channel;

    const raw = loadSession();
    const restored = raw ? validateAndRestoreSession(raw) : null;
    if (!restored) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStatus("missing");
      return () => channel.close();
    }
    const reconciled = reconcileSessionOnLoad(restored);
    // reconcile may have advanced/completed the session — persist if it changed.
    if (reconciled !== restored) {
      saveSession(reconciled);
    }
    setSession(reconciled);
    setDisplayRemaining(
      reconciled.state === "running"
        ? calculateTimeRemaining(reconciled.expectedEndTime)
        : reconciled.timeRemaining,
    );
    setStatus("ready");

    const unsubscribe = channel.onMessage((message) => {
      if (message.type === "SESSION_CLEARED") {
        setSession(null);
        setStatus("missing");
        return;
      }
      const incoming = loadSession();
      const valid = incoming ? validateAndRestoreSession(incoming) : null;
      if (valid) {
        setSession(valid);
        setDisplayRemaining(
          valid.state === "running"
            ? calculateTimeRemaining(valid.expectedEndTime)
            : valid.timeRemaining,
        );
      }
    });

    return () => {
      unsubscribe();
      channel.close();
    };
  }, []);

  // ── Natural block end (timer reached zero on its own) ────────────────────
  const handleNaturalEnd = useCallback(
    (current: Session) => {
      const { update, isSessionComplete } = handleBlockCompletion(current, false);
      const next: Session = { ...current, ...update };

      if (current.config.soundEnabled) {
        playCompletionSound();
      }
      commit(next);
      if (isSessionComplete) {
        syncRef.current?.postMessage("BLOCK_COMPLETED", next);
      }
    },
    [commit],
  );

  // ── End of the auto-advance "next up" overlay ─────────────────────────────
  // Re-reads storage first so that if another tab already advanced this
  // session past `transitioning` (e.g. its own overlay finished first), this
  // tab doesn't redundantly re-commit a fresh `expectedEndTime` (idempotency,
  // section 10.15.5).
  const confirmTransition = useCallback(() => {
    if (!session || session.state !== "transitioning") return;
    const stored = loadSession();
    const current = stored ? validateAndRestoreSession(stored) : null;
    if (!current || current.state !== "transitioning") return;

    const now = getCurrentTimestamp();
    commit({
      ...current,
      state: transitionState(current.state, "running"),
      expectedEndTime: now + current.timeRemaining,
    });
  }, [session, commit]);

  // ── Per-second visual tick (running only) ────────────────────────────────
  useInterval(
    () => {
      if (!session || session.state !== "running") return;
      const remaining = calculateTimeRemaining(session.expectedEndTime);
      if (remaining <= 0) {
        handleNaturalEnd(session);
      } else {
        setDisplayRemaining(remaining);
      }
    },
    session?.state === "running" ? 1000 : null,
  );

  // ── Actions ──────────────────────────────────────────────────────────────
  const pause = useCallback(() => {
    if (!session) return;
    const next = pauseSession(session);
    if (next !== session) commit(next);
  }, [session, commit]);

  const resume = useCallback(() => {
    if (!session) return;
    // `waiting` (auto-advance off, block already loaded) resumes like a pause.
    if (session.state === "waiting") {
      const now = getCurrentTimestamp();
      commit({
        ...session,
        state: transitionState(session.state, "running"),
        isPaused: false,
        pausedAt: undefined,
        expectedEndTime: now + session.timeRemaining,
      });
      return;
    }
    const next = resumeSession(session);
    if (next !== session) commit(next);
  }, [session, commit]);

  const completeAndAdvance = useCallback(() => {
    if (!session) return;
    const { update } = handleBlockCompletion(session, true); // manual: silent
    commit({ ...session, ...update });
  }, [session, commit]);

  return useMemo(
    () => ({
      status,
      session,
      displayRemaining,
      pause,
      resume,
      completeAndAdvance,
      confirmTransition,
    }),
    [status, session, displayRemaining, pause, resume, completeAndAdvance, confirmTransition],
  );
}
