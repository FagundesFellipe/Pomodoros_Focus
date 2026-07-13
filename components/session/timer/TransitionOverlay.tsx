"use client";

import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import type { BlockSnapshot } from "@/lib/types/session";
import { Badge } from "@/components/ui/badge";

interface TransitionOverlayProps {
  nextBlock: BlockSnapshot;
  /** Fired once the countdown reaches zero. Must be stable (useCallback). */
  onComplete: () => void;
  /** Seconds to count down from. Defaults to 3 (section 10.13.3). */
  from?: number;
}

function durationLabel(block: BlockSnapshot): string {
  const { hours, minutes } = block;
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
}

/**
 * Full-screen "next up" overlay shown between blocks when auto-advance is on
 * (section 10.13.3, CA-014). Gives the user a 3-2-1 heads-up before the next
 * block's timer starts ticking, instead of jumping straight into it.
 */
export default function TransitionOverlay({
  nextBlock,
  onComplete,
  from = 3,
}: TransitionOverlayProps) {
  const [count, setCount] = useState(from);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (count <= 0) {
      onComplete();
      return;
    }
    const timer = setTimeout(() => setCount((current) => current - 1), 1000);
    return () => clearTimeout(timer);
  }, [count, onComplete]);

  if (count <= 0) return null;

  const isFocus = nextBlock.type === "focus";

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-background/95 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Starting next block"
    >
      <div className="flex flex-col items-center gap-2">
        <span className="text-xs uppercase tracking-widest text-muted-foreground">
          Next up
        </span>
        <div className="flex items-center gap-2">
          <Badge variant={isFocus ? "default" : "secondary"}>
            {isFocus ? "Foco" : "Descanso"}
          </Badge>
          <span className="max-w-[16rem] truncate text-lg font-medium text-foreground">
            {nextBlock.title}
          </span>
          <span className="tabular-nums text-muted-foreground">
            · {durationLabel(nextBlock)}
          </span>
        </div>
      </div>
      <span
        key={count}
        aria-live="assertive"
        className={
          "font-display text-[6rem] leading-none text-primary sm:text-[9rem] " +
          (reducedMotion ? "" : "animate-in fade-in-0 zoom-in-95 duration-300")
        }
      >
        {count}
      </span>
    </div>
  );
}
