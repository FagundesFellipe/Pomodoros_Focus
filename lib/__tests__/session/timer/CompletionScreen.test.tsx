import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CompletionScreen from "@/components/session/timer/CompletionScreen";

const mockReplace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

beforeEach(() => vi.clearAllMocks());

const baseProps = {
  routineName: "Deep Work",
  blockCount: 4,
  totalDurationLabel: "2h",
  canRunAgain: false,
  runningAgain: false,
  runAgainError: null,
  onRunAgain: vi.fn(),
  onDismiss: vi.fn(),
};

describe("CompletionScreen", () => {
  it("celebrates the finished routine with its block count and total duration", () => {
    render(<CompletionScreen {...baseProps} />);
    expect(screen.getByText("Session complete")).toBeInTheDocument();
    expect(screen.getByText(/all 4 blocks of/i)).toBeInTheDocument();
    expect(screen.getByText("Deep Work")).toBeInTheDocument();
    expect(screen.getByText(/2h total/i)).toBeInTheDocument();
  });

  it("dismisses (clearing the session) and navigates home", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(<CompletionScreen {...baseProps} onDismiss={onDismiss} />);
    await user.click(screen.getByRole("button", { name: /home/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/");
  });

  it("hides Run Again when the session can't be restarted", () => {
    render(<CompletionScreen {...baseProps} canRunAgain={false} />);
    expect(screen.queryByRole("button", { name: /run again/i })).not.toBeInTheDocument();
  });

  it("shows Run Again and fires the callback when the session can be restarted", async () => {
    const user = userEvent.setup();
    const onRunAgain = vi.fn();
    render(<CompletionScreen {...baseProps} canRunAgain onRunAgain={onRunAgain} />);
    await user.click(screen.getByRole("button", { name: /run again/i }));
    expect(onRunAgain).toHaveBeenCalledTimes(1);
  });

  it("disables Run Again and shows a starting label while restarting", () => {
    render(<CompletionScreen {...baseProps} canRunAgain runningAgain />);
    expect(screen.getByRole("button", { name: /starting/i })).toBeDisabled();
  });

  it("shows an error message when restarting fails", () => {
    render(
      <CompletionScreen {...baseProps} canRunAgain runAgainError="Routine no longer exists." />,
    );
    expect(screen.getByText("Routine no longer exists.")).toBeInTheDocument();
  });
});
