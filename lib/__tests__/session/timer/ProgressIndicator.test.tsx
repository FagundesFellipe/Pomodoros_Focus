import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ProgressIndicator from "@/components/session/timer/ProgressIndicator";

describe("ProgressIndicator", () => {
  it("renders 'Block X of Y' with a 1-based index", () => {
    render(<ProgressIndicator currentIndex={2} total={5} />);
    expect(screen.getByText("Block 3 of 5")).toBeInTheDocument();
  });

  it("renders one segment per block", () => {
    const { container } = render(<ProgressIndicator currentIndex={0} total={4} />);
    const segments = container.querySelectorAll('[role="presentation"] > span');
    expect(segments).toHaveLength(4);
  });
});
