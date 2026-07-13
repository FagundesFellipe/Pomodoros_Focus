import type { SessionState } from "@/lib/types/session";
import { Button } from "@/components/ui/button";

interface TimerControlsProps {
  state: SessionState;
  isLastBlock: boolean;
  onPause: () => void;
  onResume: () => void;
  onComplete: () => void;
}

/**
 * State-dependent controls. `running` shows Pause; `paused` and `waiting` show
 * Continue (CA-011/012). "Complete & Advance" (or "Complete" on the last block)
 * is always available — the same action as skip (business rules). There is
 * deliberately no permanent "End Session" button (RN-016, section 10.8.3).
 */
export default function TimerControls({
  state,
  isLastBlock,
  onPause,
  onResume,
  onComplete,
}: TimerControlsProps) {
  const isRunning = state === "running";
  const isWaiting = state === "waiting";

  return (
    <div className="flex items-center justify-center gap-3">
      {isRunning ? (
        <Button size="lg" onClick={onPause}>
          Pause
        </Button>
      ) : (
        <Button size="lg" onClick={onResume}>
          {isWaiting ? "Start Next Block" : "Continue"}
        </Button>
      )}
      <Button size="lg" variant="secondary" onClick={onComplete}>
        {isLastBlock ? "Complete" : "Complete & Advance"}
      </Button>
    </div>
  );
}
