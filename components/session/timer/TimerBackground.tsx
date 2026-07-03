import type { ReactNode } from "react";
import { resolveBackground } from "@/lib/session/background";

interface TimerBackgroundProps {
  /** The active block's `background` config value. */
  background?: string | null;
  children: ReactNode;
}

/**
 * Full-screen background layer for the timer. Applies the block's configured
 * background (preset, CSS value, or futuristic-gradient fallback) with a dark
 * scrim on top so foreground text stays legible over any image or bright
 * gradient (section 10.17.4-10.17.6).
 */
export default function TimerBackground({ background, children }: TimerBackgroundProps) {
  const { className, style } = resolveBackground(background);

  return (
    <div className="relative min-h-full w-full">
      <div
        aria-hidden="true"
        className={"absolute inset-0 " + className}
        style={style}
        data-testid="timer-background"
      />
      {/* Legibility overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-background/60"
      />
      <div className="relative z-10 flex min-h-full flex-col">{children}</div>
    </div>
  );
}
