import type { BlockSnapshot } from "@/lib/types/session";
import { Badge } from "@/components/ui/badge";

interface NextBlockPreviewProps {
  /** The upcoming block, or null when the active block is the last one. */
  block: BlockSnapshot | null;
}

function durationLabel(block: BlockSnapshot): string {
  const { hours, minutes } = block;
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
}

/**
 * Compact preview of what comes next: type badge, title, and duration. Renders
 * a "last block" hint when nothing follows (section 10.18.1).
 */
export default function NextBlockPreview({ block }: NextBlockPreviewProps) {
  if (!block) {
    return (
      <p className="text-center text-xs uppercase tracking-widest text-muted-foreground">
        Last block
      </p>
    );
  }

  const isFocus = block.type === "focus";

  return (
    <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
      <span className="uppercase tracking-widest">Next</span>
      <Badge variant={isFocus ? "default" : "secondary"} className="text-[10px]">
        {isFocus ? "Foco" : "Descanso"}
      </Badge>
      <span className="max-w-[12rem] truncate font-medium text-foreground">
        {block.title}
      </span>
      <span className="tabular-nums">· {durationLabel(block)}</span>
    </div>
  );
}
