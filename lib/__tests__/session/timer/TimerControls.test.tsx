import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TimerControls from "@/components/session/timer/TimerControls";

function setup(props: Partial<React.ComponentProps<typeof TimerControls>> = {}) {
  const onPause = vi.fn();
  const onResume = vi.fn();
  const onComplete = vi.fn();
  render(
    <TimerControls
      state="running"
      isLastBlock={false}
      onPause={onPause}
      onResume={onResume}
      onComplete={onComplete}
      {...props}
    />,
  );
  return { onPause, onResume, onComplete };
}

describe("TimerControls", () => {
  it("shows Pause while running and fires onPause", async () => {
    const user = userEvent.setup();
    const { onPause } = setup({ state: "running" });
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(onPause).toHaveBeenCalledTimes(1);
  });

  it("shows Continue while paused and fires onResume", async () => {
    const user = userEvent.setup();
    const { onResume } = setup({ state: "paused" });
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(onResume).toHaveBeenCalledTimes(1);
  });

  it("shows Start Next Block while waiting and fires onResume", async () => {
    const user = userEvent.setup();
    const { onResume } = setup({ state: "waiting" });
    await user.click(screen.getByRole("button", { name: "Start Next Block" }));
    expect(onResume).toHaveBeenCalledTimes(1);
  });

  it("fires onComplete from the Complete & Advance button", async () => {
    const user = userEvent.setup();
    const { onComplete } = setup();
    await user.click(screen.getByRole("button", { name: "Complete & Advance" }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("labels the completion button 'Complete' on the last block", () => {
    setup({ isLastBlock: true });
    expect(screen.getByRole("button", { name: "Complete" })).toBeInTheDocument();
  });

  it("never renders an End Session button", () => {
    setup();
    expect(screen.queryByRole("button", { name: /end session/i })).toBeNull();
  });
});
