import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import TimerDisplay from "@/components/session/timer/TimerDisplay";

describe("TimerDisplay", () => {
  it("renders MM:SS for sub-hour durations", () => {
    render(<TimerDisplay remainingMs={25 * 60 * 1000} />);
    expect(screen.getByText("25:00")).toBeInTheDocument();
  });

  it("renders HH:MM:SS once a block is an hour or longer", () => {
    render(<TimerDisplay remainingMs={(60 * 60 + 5) * 1000} />);
    expect(screen.getByText("01:00:05")).toBeInTheDocument();
  });

  it("uses monospaced tabular-nums for stable digit width", () => {
    render(<TimerDisplay remainingMs={90_000} />);
    const el = screen.getByText("01:30");
    expect(el.className).toContain("font-mono");
    expect(el.className).toContain("tabular-nums");
  });

  it("shows a Paused label and dims the digits when paused", () => {
    render(<TimerDisplay remainingMs={90_000} paused />);
    expect(screen.getByText("Paused")).toBeInTheDocument();
    expect(screen.getByText("01:30").className).toContain("text-foreground/50");
  });
});
