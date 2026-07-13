import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import TransitionOverlay from "@/components/session/timer/TransitionOverlay";
import type { BlockSnapshot } from "@/lib/types/session";

const nextBlock: BlockSnapshot = {
  id: "b1",
  type: "rest",
  title: "Break",
  hours: 0,
  minutes: 5,
  background: "gradient-cyan",
  position: 1,
};

describe("TransitionOverlay", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("shows the next block's info and counts down 3 → 2 → 1 before firing onComplete", () => {
    const onComplete = vi.fn();
    render(<TransitionOverlay nextBlock={nextBlock} onComplete={onComplete} />);

    expect(screen.getByText("Next up")).toBeInTheDocument();
    expect(screen.getByText("Break")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("shows the Focus badge for a focus block", () => {
    render(
      <TransitionOverlay
        nextBlock={{ ...nextBlock, type: "focus", title: "Deep Work" }}
        onComplete={vi.fn()}
      />,
    );
    expect(screen.getByText("Foco")).toBeInTheDocument();
  });
});
