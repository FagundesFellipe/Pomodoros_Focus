import { describe, it, expect } from "vitest";
import { reconcileSessionOnLoad } from "@/lib/session/reload";
import type { BlockSnapshot, Session } from "@/lib/types/session";

const blocks: BlockSnapshot[] = [
  { id: "b0", type: "focus", title: "Focus", hours: 0, minutes: 25, background: "gradient-purple", position: 0 },
  { id: "b1", type: "rest", title: "Rest", hours: 0, minutes: 5, background: "gradient-cyan", position: 1 },
];

function session(overrides: Partial<Session> = {}): Session {
  return {
    snapshot: blocks,
    currentBlockIndex: 0,
    state: "running",
    timeRemaining: 25 * 60 * 1000,
    expectedEndTime: 1_000_000 + 25 * 60 * 1000,
    startedAt: 1_000_000,
    isPaused: false,
    config: { autoAdvance: false, soundEnabled: true },
    schemaVersion: 1,
    ...overrides,
  };
}

describe("reconcileSessionOnLoad", () => {
  it("recomputes timeRemaining for a still-running block", () => {
    const s = session({ expectedEndTime: 2_000_000 });
    const result = reconcileSessionOnLoad(s, 1_970_000); // 30s left
    expect(result.state).toBe("running");
    expect(result.currentBlockIndex).toBe(0);
    expect(result.timeRemaining).toBe(30_000);
  });

  it("advances exactly one block when the active block expired while away", () => {
    const s = session({ currentBlockIndex: 0, expectedEndTime: 1_000_000 });
    const now = 5_000_000; // long past — several blocks could have elapsed
    const result = reconcileSessionOnLoad(s, now);

    expect(result.currentBlockIndex).toBe(1); // never skips more than one
    expect(result.state).toBe("running");
    expect(result.timeRemaining).toBe(5 * 60 * 1000); // full next-block duration
    expect(result.expectedEndTime).toBe(now + 5 * 60 * 1000);
  });

  it("completes the session when the last block expired", () => {
    const s = session({ currentBlockIndex: 1, expectedEndTime: 1_000_000 });
    const result = reconcileSessionOnLoad(s, 5_000_000);
    expect(result.state).toBe("completed");
    expect(result.timeRemaining).toBe(0);
    expect(result.isPaused).toBe(false);
  });

  it("returns a paused session unchanged (frozen time is authoritative)", () => {
    const s = session({ state: "paused", isPaused: true, timeRemaining: 42_000 });
    const result = reconcileSessionOnLoad(s, 9_999_999);
    expect(result).toBe(s);
  });

  it("returns non-running states (waiting/completed) unchanged", () => {
    const waiting = session({ state: "waiting" });
    expect(reconcileSessionOnLoad(waiting, 9_999_999)).toBe(waiting);
  });
});
