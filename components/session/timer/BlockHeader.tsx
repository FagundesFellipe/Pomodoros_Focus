import type { BlockSnapshot } from "@/lib/types/session";
import { Badge } from "@/components/ui/badge";

interface BlockHeaderProps {
  routineName: string;
  block: BlockSnapshot;
}

/**
 * Top-of-screen identity for the active block: routine name, a FOCO/DESCANSO
 * type badge, and the block title set in Abril Fatface (section 10.10).
 */
export default function BlockHeader({ routineName, block }: BlockHeaderProps) {
  const isFocus = block.type === "focus";

  return (
    <header className="flex flex-col items-center gap-3 text-center">
      <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
        {routineName}
      </p>
      <Badge
        variant={isFocus ? "default" : "secondary"}
        className="px-3 py-1 text-xs uppercase tracking-wider"
      >
        {isFocus ? "Foco" : "Descanso"}
      </Badge>
      <h1 className="font-display text-3xl text-foreground sm:text-4xl">
        {block.title}
      </h1>
    </header>
  );
}
