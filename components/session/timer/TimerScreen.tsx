"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";

import { useSessionTimer } from "@/lib/hooks/useSessionTimer";
import { clearSession, saveSession } from "@/lib/session/storage";
import { formatTotalDuration, snapshotTotalMinutes } from "@/lib/session/prepare";
import { createTraditionalSession } from "@/lib/session/traditional";
import { Button } from "@/components/ui/button";

import TimerBackground from "./TimerBackground";
import BlockHeader from "./BlockHeader";
import TimerDisplay from "./TimerDisplay";
import TimerControls from "./TimerControls";
import ProgressIndicator from "./ProgressIndicator";
import NextBlockPreview from "./NextBlockPreview";
import CompletionScreen from "./CompletionScreen";
import TransitionOverlay from "./TransitionOverlay";

const DEFAULT_NAME = "Focus session";

/**
 * The main timer screen. Wires the {@link useSessionTimer} hook to the display,
 * controls, and completion screen. Handles the three top-level states: loading,
 * no-session (redirect prompt), and an active/finished session.
 */
export default function TimerScreen() {
  const router = useRouter();
  const {
    status,
    session,
    displayRemaining,
    pause,
    resume,
    completeAndAdvance,
    confirmTransition,
  } = useSessionTimer();

  const [runningAgain, setRunningAgain] = useState(false);
  const [runAgainError, setRunAgainError] = useState<string | null>(null);

  const handleDismissComplete = useCallback(() => {
    clearSession();
  }, []);

  const handleRunAgain = useCallback(() => {
    if (!session) return;
    setRunAgainError(null);
    setRunningAgain(true);

    if (session.routineId) {
      clearSession();
      router.push(`/prepare?routineId=${session.routineId}`);
      return;
    }

    if (session.traditionalConfig) {
      try {
        const staged = createTraditionalSession({
          ...session.traditionalConfig,
          config: session.config,
        });
        clearSession();
        saveSession(staged);
        router.push("/prepare");
      } catch (err) {
        setRunAgainError(
          err instanceof Error ? err.message : "Failed to restart session.",
        );
        setRunningAgain(false);
      }
      return;
    }

    setRunAgainError("This session can't be restarted.");
    setRunningAgain(false);
  }, [session, router]);

  if (status === "loading") {
    return (
      <div className="flex min-h-full items-center justify-center">
        <p className="text-muted-foreground">Loading session…</p>
      </div>
    );
  }

  if (status === "missing" || !session) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-muted-foreground">No active session.</p>
        <Button onClick={() => router.replace("/")}>Back to home</Button>
      </div>
    );
  }

  const routineName = session.routineName ?? DEFAULT_NAME;
  const currentBlock = session.snapshot[session.currentBlockIndex];
  const isLastBlock = session.currentBlockIndex >= session.snapshot.length - 1;
  const nextBlock = isLastBlock ? null : session.snapshot[session.currentBlockIndex + 1];

  if (session.state === "completed") {
    return (
      <TimerBackground background={currentBlock?.background}>
        <div className="flex min-h-full items-center justify-center px-4 py-10">
          <CompletionScreen
            routineName={routineName}
            blockCount={session.snapshot.length}
            totalDurationLabel={formatTotalDuration(
              snapshotTotalMinutes(session.snapshot),
            )}
            canRunAgain={Boolean(session.routineId || session.traditionalConfig)}
            runningAgain={runningAgain}
            runAgainError={runAgainError}
            onRunAgain={handleRunAgain}
            onDismiss={handleDismissComplete}
          />
        </div>
      </TimerBackground>
    );
  }

  const paused = session.state === "paused";

  return (
    <TimerBackground background={currentBlock.background}>
      <div className="flex min-h-full flex-col items-center justify-between gap-10 px-4 py-10">
        <BlockHeader routineName={routineName} block={currentBlock} />

        <div className="flex flex-col items-center gap-8">
          <TimerDisplay remainingMs={displayRemaining} paused={paused} />
          <TimerControls
            state={session.state}
            isLastBlock={isLastBlock}
            onPause={pause}
            onResume={resume}
            onComplete={completeAndAdvance}
          />
        </div>

        <div className="flex w-full flex-col items-center gap-4">
          <ProgressIndicator
            currentIndex={session.currentBlockIndex}
            total={session.snapshot.length}
          />
          <NextBlockPreview block={nextBlock} />
        </div>
      </div>

      {session.state === "transitioning" && (
        <TransitionOverlay nextBlock={currentBlock} onComplete={confirmTransition} />
      )}
    </TimerBackground>
  );
}
