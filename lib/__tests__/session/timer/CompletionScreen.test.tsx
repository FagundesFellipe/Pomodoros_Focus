import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CompletionScreen from "@/components/session/timer/CompletionScreen";

const mockReplace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

beforeEach(() => vi.clearAllMocks());

describe("CompletionScreen", () => {
  it("celebrates the finished routine with its block count", () => {
    render(
      <CompletionScreen routineName="Deep Work" blockCount={4} onDismiss={vi.fn()} />,
    );
    expect(screen.getByText("Session complete")).toBeInTheDocument();
    expect(screen.getByText(/all 4 blocks of/i)).toBeInTheDocument();
    expect(screen.getByText("Deep Work")).toBeInTheDocument();
  });

  it("dismisses (clearing the session) and navigates home", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(
      <CompletionScreen routineName="Deep Work" blockCount={1} onDismiss={onDismiss} />,
    );
    await user.click(screen.getByRole("button", { name: /back to home/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/");
  });
});
