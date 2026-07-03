import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import TimerBackground from "@/components/session/timer/TimerBackground";

describe("TimerBackground", () => {
  it("renders children above the background layer", () => {
    render(
      <TimerBackground background="gradient-purple">
        <p>content</p>
      </TimerBackground>,
    );
    expect(screen.getByText("content")).toBeInTheDocument();
  });

  it("applies the futuristic fallback class for an unknown background", () => {
    render(
      <TimerBackground background="???">
        <span>x</span>
      </TimerBackground>,
    );
    expect(screen.getByTestId("timer-background").className).toContain(
      "bg-futuristic-fallback",
    );
  });

  it("applies a preset as an inline background style", () => {
    render(
      <TimerBackground background="gradient-purple">
        <span>x</span>
      </TimerBackground>,
    );
    const layer = screen.getByTestId("timer-background");
    expect(layer.getAttribute("style")).toContain("background");
    expect(layer.className).not.toContain("bg-futuristic-fallback");
  });
});
