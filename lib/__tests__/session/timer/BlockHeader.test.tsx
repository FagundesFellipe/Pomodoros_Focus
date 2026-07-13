import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import BlockHeader from "@/components/session/timer/BlockHeader";
import type { BlockSnapshot } from "@/lib/types/session";

const focusBlock: BlockSnapshot = {
  id: "b0",
  type: "focus",
  title: "Write report",
  hours: 0,
  minutes: 25,
  background: "gradient-purple",
  position: 0,
};

describe("BlockHeader", () => {
  it("shows the routine name, block title, and a Foco badge for focus blocks", () => {
    render(<BlockHeader routineName="Deep Work" block={focusBlock} />);
    expect(screen.getByText("Deep Work")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Write report" })).toBeInTheDocument();
    expect(screen.getByText("Foco")).toBeInTheDocument();
  });

  it("shows a Descanso badge for rest blocks", () => {
    render(
      <BlockHeader
        routineName="Deep Work"
        block={{ ...focusBlock, type: "rest", title: "Break" }}
      />,
    );
    expect(screen.getByText("Descanso")).toBeInTheDocument();
  });
});
