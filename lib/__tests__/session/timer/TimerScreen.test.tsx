import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import TimerScreen from "@/components/session/timer/TimerScreen";
import type { BlockSnapshot, Session } from "@/lib/types/session";
import type { UseSessionTimer } from "@/lib/hooks/useSessionTimer";

const mockReplace = vi.fn();
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: mockPush }),
}));

const mockClearSession = vi.fn();
const mockSaveSession = vi.fn();
vi.mock("@/lib/session/storage", () => ({
  clearSession: () => mockClearSession(),
  saveSession: (session: Session) => mockSaveSession(session),
}));

const pause = vi.fn();
const resume = vi.fn();
const completeAndAdvance = vi.fn();
const confirmTransition = vi.fn();

let hookValue: UseSessionTimer;
vi.mock("@/lib/hooks/useSessionTimer", () => ({
  useSessionTimer: () => hookValue,
}));

const blocks: BlockSnapshot[] = [
  { id: "b0", type: "focus", title: "Write", hours: 0, minutes: 25, background: "gradient-purple", position: 0 },
  { id: "b1", type: "rest", title: "Break", hours: 0, minutes: 5, background: "gradient-cyan", position: 1 },
];

function session(overrides: Partial<Session> = {}): Session {
  return {
    routineName: "Deep Work",
    snapshot: blocks,
    currentBlockIndex: 0,
    state: "running",
    timeRemaining: 25 * 60 * 1000,
    expectedEndTime: 0,
    startedAt: 0,
    isPaused: false,
    config: { autoAdvance: true, soundEnabled: true },
    schemaVersion: 1,
    ...overrides,
  };
}

function base(overrides: Partial<UseSessionTimer> = {}): UseSessionTimer {
  return {
    status: "ready",
    session: session(),
    displayRemaining: 25 * 60 * 1000,
    pause,
    resume,
    completeAndAdvance,
    confirmTransition,
    ...overrides,
  };
}

beforeEach(() => vi.clearAllMocks());

describe("TimerScreen", () => {
  it("shows a loading state", () => {
    hookValue = base({ status: "loading", session: null });
    render(<TimerScreen />);
    expect(screen.getByText(/loading session/i)).toBeInTheDocument();
  });

  it("shows a no-session state with a way home", async () => {
    const user = userEvent.setup();
    hookValue = base({ status: "missing", session: null });
    render(<TimerScreen />);
    expect(screen.getByText(/no active session/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /back to home/i }));
    expect(mockReplace).toHaveBeenCalledWith("/");
  });

  it("renders the active running block with controls and next-block preview", () => {
    hookValue = base();
    render(<TimerScreen />);

    expect(screen.getByText("Deep Work")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Write" })).toBeInTheDocument();
    expect(screen.getByText("25:00")).toBeInTheDocument();
    expect(screen.getByText("Block 1 of 2")).toBeInTheDocument();
    expect(screen.getByText("Break")).toBeInTheDocument(); // next block
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("wires the Pause and Complete & Advance actions", async () => {
    const user = userEvent.setup();
    hookValue = base();
    render(<TimerScreen />);

    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(pause).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Complete & Advance" }));
    expect(completeAndAdvance).toHaveBeenCalledTimes(1);
  });

  it("shows a paused indicator and Continue control", async () => {
    const user = userEvent.setup();
    hookValue = base({
      session: session({ state: "paused", isPaused: true }),
      displayRemaining: 12_000,
    });
    render(<TimerScreen />);

    expect(screen.getByText("Paused")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(resume).toHaveBeenCalledTimes(1);
  });

  it("shows the last-block hint on the final block", () => {
    hookValue = base({ session: session({ currentBlockIndex: 1 }) });
    render(<TimerScreen />);
    expect(screen.getByText("Last block")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Complete" })).toBeInTheDocument();
  });

  it("renders the completion screen when the session is complete", async () => {
    const user = userEvent.setup();
    hookValue = base({
      session: session({ state: "completed", currentBlockIndex: 1 }),
    });
    render(<TimerScreen />);

    expect(screen.getByText("Session complete")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /home/i }));
    expect(mockClearSession).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/");
  });

  it("hides Run Again on completion when the session has no routine or Traditional origin", () => {
    hookValue = base({
      session: session({ state: "completed", currentBlockIndex: 1 }),
    });
    render(<TimerScreen />);
    expect(screen.queryByRole("button", { name: /run again/i })).not.toBeInTheDocument();
  });

  it("Run Again for a routine session clears storage and navigates to prepare with routineId", async () => {
    const user = userEvent.setup();
    hookValue = base({
      session: session({
        state: "completed",
        currentBlockIndex: 1,
        routineId: "routine-123",
      }),
    });
    render(<TimerScreen />);

    await user.click(screen.getByRole("button", { name: /run again/i }));
    expect(mockClearSession).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith("/prepare?routineId=routine-123");
  });

  it("Run Again for a Traditional Mode session stages a fresh session and navigates to prepare", async () => {
    const user = userEvent.setup();
    hookValue = base({
      session: session({
        state: "completed",
        currentBlockIndex: 1,
        routineName: "Traditional Mode",
        traditionalConfig: {
          focusDurationMinutes: 25,
          restDurationMinutes: 5,
          cycles: 1,
        },
      }),
    });
    render(<TimerScreen />);

    await user.click(screen.getByRole("button", { name: /run again/i }));
    expect(mockClearSession).toHaveBeenCalledTimes(1);
    expect(mockSaveSession).toHaveBeenCalledTimes(1);
    expect(mockSaveSession.mock.calls[0][0]).toMatchObject({ state: "idle" });
    expect(mockPush).toHaveBeenCalledWith("/prepare");
  });

  it("shows the auto-advance transition overlay and confirms after the countdown", () => {
    vi.useFakeTimers();
    hookValue = base({ session: session({ state: "transitioning", currentBlockIndex: 1 }) });
    render(<TimerScreen />);

    expect(screen.getByText("Next up")).toBeInTheDocument();
    expect(confirmTransition).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(confirmTransition).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
