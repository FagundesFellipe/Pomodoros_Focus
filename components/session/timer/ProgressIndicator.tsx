interface ProgressIndicatorProps {
  /** Zero-based index of the active block. */
  currentIndex: number;
  /** Total number of blocks in the session. */
  total: number;
}

/**
 * "Block X of Y" progress text plus a segmented bar, one segment per block,
 * with completed and active segments highlighted (section 10.18.1).
 */
export default function ProgressIndicator({ currentIndex, total }: ProgressIndicatorProps) {
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-2">
      <p className="text-sm tabular-nums text-muted-foreground">
        Block {currentIndex + 1} of {total}
      </p>
      <div className="flex w-full gap-1" role="presentation">
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={
              "h-1.5 flex-1 rounded-full " +
              (index < currentIndex
                ? "bg-primary/60"
                : index === currentIndex
                  ? "bg-primary"
                  : "bg-muted")
            }
          />
        ))}
      </div>
    </div>
  );
}
