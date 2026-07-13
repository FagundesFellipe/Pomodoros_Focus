import { formatTimeRemaining } from "@/lib/session/time";

interface TimerDisplayProps {
  /** Remaining time for the active block, in milliseconds. */
  remainingMs: number;
  /** Dim + label the display while paused (section 10.12.2). */
  paused?: boolean;
}

/**
 * The large countdown. Rendered in Geist Mono with `tabular-nums` so digits
 * don't shift width as they change (section 10.10.5). Format is MM:SS, or
 * HH:MM:SS once the block runs an hour or longer.
 */
export default function TimerDisplay({ remainingMs, paused = false }: TimerDisplayProps) {
  const formatted = formatTimeRemaining(remainingMs);

  return (
    <div className="flex flex-col items-center gap-2">
      <time
        aria-label={`Time remaining ${formatted}`}
        className={
          "font-mono text-7xl leading-none tabular-nums tracking-tight sm:text-8xl md:text-9xl " +
          (paused ? "text-foreground/50" : "text-foreground")
        }
      >
        {formatted}
      </time>
      {paused && (
        <span className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
          Paused
        </span>
      )}
    </div>
  );
}
