import { describe, it, expect } from "vitest";
import { pauseSession, resumeSession } from "@/lib/session/controls";
import type { Session } from "@/lib/types/session";

function runningSession(overrides: Partial<Session> = {}): Session {
  const now = 1_000_000;
  return {
    snapshot: [
      {
        id: "b0",
        type: "focus",
        title: "Focus",
        hours: 0,
        minutes: 25,
        background: "gradient-purple",
        position: 0,
      },
    ],
    currentBlockIndex: 0,
    state: "running",
    timeRemaining: 25 * 60 * 1000,
    expectedEndTime: now + 25 * 60 * 1000,
    startedAt: now,
    isPaused: false,
    config: { autoAdvance: false, soundEnabled: true },
    schemaVersion: 1,
    ...overrides,
  };
}

describe("pauseSession", () => {
  it("freezes timeRemaining computed from expectedEndTime at pause time", () => {
    const session = runningSession({ expectedEndTime: 2_000_000 });
    const paused = pauseSession(session, 1_970_000); // 30s before end

    expect(paused.state).toBe("paused");
    expect(paused.isPaused).toBe(true);
    expect(paused.pausedAt).toBe(1_970_000);
    expect(paused.timeRemaining).toBe(30_000);
  });

  it("clamps negative remaining to zero", () => {
    const session = runningSession({ expectedEndTime: 1_000_000 });
    const paused = pauseSession(session, 1_500_000); // already past end
    expect(paused.timeRemaining).toBe(0);
  });

  it("is a no-op for a non-running session", () => {
    const session = runningSession({ state: "paused" });
    expect(pauseSession(session)).toBe(session);
  });
});

describe("resumeSession", () => {
  it("derives a fresh expectedEndTime from the frozen timeRemaining", () => {
    const session = runningSession({
      state: "paused",
      isPaused: true,
      pausedAt: 1_500_000,
      timeRemaining: 90_000,
    });
    const resumed = resumeSession(session, 3_000_000);

    expect(resumed.state).toBe("running");
    expect(resumed.isPaused).toBe(false);
    expect(resumed.pausedAt).toBeUndefined();
    expect(resumed.expectedEndTime).toBe(3_090_000);
  });

  it("is a no-op for a non-paused session", () => {
    const session = runningSession();
    expect(resumeSession(session)).toBe(session);
  });
});
