import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import NextBlockPreview from "@/components/session/timer/NextBlockPreview";
import type { BlockSnapshot } from "@/lib/types/session";

const block: BlockSnapshot = {
  id: "b1",
  type: "rest",
  title: "Short break",
  hours: 1,
  minutes: 30,
  background: "gradient-cyan",
  position: 1,
};

describe("NextBlockPreview", () => {
  it("shows the next block type, title, and duration", () => {
    render(<NextBlockPreview block={block} />);
    expect(screen.getByText("Next")).toBeInTheDocument();
    expect(screen.getByText("Descanso")).toBeInTheDocument();
    expect(screen.getByText("Short break")).toBeInTheDocument();
    expect(screen.getByText("· 1h 30m")).toBeInTheDocument();
  });

  it("formats minute-only and hour-only durations", () => {
    const { rerender } = render(
      <NextBlockPreview block={{ ...block, hours: 0, minutes: 5 }} />,
    );
    expect(screen.getByText("· 5m")).toBeInTheDocument();
    rerender(<NextBlockPreview block={{ ...block, hours: 2, minutes: 0 }} />);
    expect(screen.getByText("· 2h")).toBeInTheDocument();
  });

  it("renders a 'Last block' hint when there is no next block", () => {
    render(<NextBlockPreview block={null} />);
    expect(screen.getByText("Last block")).toBeInTheDocument();
  });

  it("labels focus blocks as Foco", () => {
    render(<NextBlockPreview block={{ ...block, type: "focus" }} />);
    expect(screen.getByText("Foco")).toBeInTheDocument();
  });
});
