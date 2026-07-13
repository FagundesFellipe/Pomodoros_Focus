import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

import { useSessionTimer } from "@/lib/hooks/useSessionTimer";
import { saveSession, loadSession } from "@/lib/session/storage";
import type { BlockSnapshot, Session } from "@/lib/types/session";

const playCompletionSound = vi.fn();
vi.mock("@/lib/session/sound", () => ({
  playCompletionSound: () => playCompletionSound(),
}));

// Capture the cross-tab message handler so tests can simulate broadcasts.
let messageHandler: ((message: { type: string }) => void) | null = null;
vi.mock("@/lib/session/sync", () => ({
  SessionSyncChannel: class {
    postMessage = vi.fn();
    close = vi.fn();
    onMessage = (handler: (message: { type: string }) => void) => {
      messageHandler = handler;
      return () => {
        messageHandler = null;
      };
    };
  },
}));

const T0 = 1_700_000_000_000;

const blocks: BlockSnapshot[] = [
  { id: "b0", type: "focus", title: "Focus", hours: 0, minutes: 1, background: "gradient-purple", position: 0 },
  { id: "b1", type: "rest", title: "Rest", hours: 0, minutes: 1, background: "gradient-cyan", position: 1 },
];

function seed(overrides: Partial<Session> = {}): Session {
  const s: Session = {
    routineName: "My Routine",
    snapshot: blocks,
    currentBlockIndex: 0,
    state: "running",
    timeRemaining: 60_000,
    expectedEndTime: T0 + 60_000,
    startedAt: T0,
    isPaused: false,
    config: { autoAdvance: true, soundEnabled: true },
    schemaVersion: 1,
    ...overrides,
  };
  saveSession(s);
  return s;
}

beforeEach(() => {
  localStorage.clear();
  messageHandler = null;
  vi.clearAllMocks();
  vi.useFakeTimers({ now: T0 });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useSessionTimer", () => {
  it("reports missing when there is no stored session", () => {
    const { result } = renderHook(() => useSessionTimer());
    expect(result.current.status).toBe("missing");
    expect(result.current.session).toBeNull();
  });

  it("loads a running session and ticks the display down each second", () => {
    seed();
    const { result } = renderHook(() => useSessionTimer());

    expect(result.current.status).toBe("ready");
    expect(result.current.displayRemaining).toBe(60_000);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.displayRemaining).toBe(59_000);
  });

  it("pauses (freezing time) and resumes (recomputing expectedEndTime)", () => {
    seed({ expectedEndTime: T0 + 60_000 });
    const { result } = renderHook(() => useSessionTimer());

    act(() => {
      vi.advanceTimersByTime(10_000); // 50s left
    });
    act(() => result.current.pause());
    expect(result.current.session?.state).toBe("paused");
    expect(result.current.session?.timeRemaining).toBe(50_000);
    expect(result.current.displayRemaining).toBe(50_000);

    act(() => {
      vi.advanceTimersByTime(30_000); // time passes while paused
    });
    act(() => result.current.resume());
    expect(result.current.session?.state).toBe("running");
    // Resumed 40s after T0, 50s remaining → ends at T0 + 90s.
    expect(result.current.session?.expectedEndTime).toBe(T0 + 90_000);
  });

  it("advances immediately on Complete & Advance without playing sound", () => {
    seed();
    const { result } = renderHook(() => useSessionTimer());

    act(() => result.current.completeAndAdvance());

    expect(result.current.session?.currentBlockIndex).toBe(1);
    expect(result.current.session?.state).toBe("running");
    expect(playCompletionSound).not.toHaveBeenCalled();
    expect(loadSession()?.currentBlockIndex).toBe(1); // persisted
  });

  it("enters transitioning and plays sound on natural block end when auto-advance is on", () => {
    seed({ expectedEndTime: T0 + 2000, config: { autoAdvance: true, soundEnabled: true } });
    const { result } = renderHook(() => useSessionTimer());

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(result.current.session?.currentBlockIndex).toBe(1);
    expect(result.current.session?.state).toBe("transitioning");
    expect(playCompletionSound).toHaveBeenCalledTimes(1);
  });

  it("confirmTransition starts the next block running with a fresh expectedEndTime", () => {
    seed({ expectedEndTime: T0 + 2000, config: { autoAdvance: true, soundEnabled: false } });
    const { result } = renderHook(() => useSessionTimer());

    act(() => {
      vi.advanceTimersByTime(2000); // natural end → transitioning
    });
    expect(result.current.session?.state).toBe("transitioning");

    act(() => {
      vi.advanceTimersByTime(3000); // the 3s "next up" overlay
    });
    act(() => result.current.confirmTransition());

    expect(result.current.session?.state).toBe("running");
    // Next block is 1 minute; expectedEndTime is recomputed from *now*, not
    // from when the block was queued (avoids losing the overlay's 3s).
    expect(result.current.session?.expectedEndTime).toBe(T0 + 2000 + 3000 + 60_000);
  });

  it("confirmTransition is a no-op when the session isn't transitioning", () => {
    seed({ state: "running" });
    const { result } = renderHook(() => useSessionTimer());
    const before = result.current.session;

    act(() => result.current.confirmTransition());

    expect(result.current.session).toBe(before);
  });

  it("goes to waiting on natural end when auto-advance is off", () => {
    seed({
      expectedEndTime: T0 + 2000,
      config: { autoAdvance: false, soundEnabled: false },
    });
    const { result } = renderHook(() => useSessionTimer());

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.session?.state).toBe("waiting");
    expect(result.current.session?.currentBlockIndex).toBe(1);
    expect(playCompletionSound).not.toHaveBeenCalled();

    // Continue from waiting starts the next block running.
    act(() => result.current.resume());
    expect(result.current.session?.state).toBe("running");
  });

  it("completes the session when the last block ends naturally", () => {
    seed({
      currentBlockIndex: 1,
      expectedEndTime: T0 + 1000,
      config: { autoAdvance: true, soundEnabled: false },
    });
    const { result } = renderHook(() => useSessionTimer());

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.session?.state).toBe("completed");
  });

  it("re-reads storage when another tab broadcasts an update", () => {
    seed({ currentBlockIndex: 0 });
    const { result } = renderHook(() => useSessionTimer());
    expect(result.current.session?.currentBlockIndex).toBe(0);

    // Another tab advances the block and broadcasts.
    seed({ currentBlockIndex: 1, state: "paused", timeRemaining: 30_000 });
    act(() => messageHandler?.({ type: "SESSION_UPDATED" }));

    expect(result.current.session?.currentBlockIndex).toBe(1);
    expect(result.current.session?.state).toBe("paused");
    expect(result.current.displayRemaining).toBe(30_000);
  });

  it("clears the timer when another tab broadcasts SESSION_CLEARED", () => {
    seed();
    const { result } = renderHook(() => useSessionTimer());
    expect(result.current.status).toBe("ready");

    act(() => messageHandler?.({ type: "SESSION_CLEARED" }));

    expect(result.current.status).toBe("missing");
    expect(result.current.session).toBeNull();
  });

  it("reconciles an expired running block on load by advancing one block", () => {
    // Stored block expired well in the past.
    saveSession({
      routineName: "R",
      snapshot: blocks,
      currentBlockIndex: 0,
      state: "running",
      timeRemaining: 0,
      expectedEndTime: T0 - 10_000,
      startedAt: T0 - 70_000,
      isPaused: false,
      config: { autoAdvance: true, soundEnabled: true },
      schemaVersion: 1,
    });
    const { result } = renderHook(() => useSessionTimer());

    expect(result.current.session?.currentBlockIndex).toBe(1);
    expect(result.current.session?.state).toBe("running");
  });
});
