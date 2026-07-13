"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

interface CompletionScreenProps {
  routineName: string;
  blockCount: number;
  /** Clears the finished session from storage before navigating away. */
  onDismiss: () => void;
}

/**
 * Shown once the final block completes (CA-023). Celebrates the finished
 * routine and offers a way back home; dismissing clears the stored session so a
 * reload doesn't reopen a completed timer (section 10.12.5).
 */
export default function CompletionScreen({
  routineName,
  blockCount,
  onDismiss,
}: CompletionScreenProps) {
  const router = useRouter();

  const handleHome = () => {
    onDismiss();
    router.replace("/");
  };

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <p className="text-5xl" aria-hidden="true">
        🎉
      </p>
      <div className="space-y-2">
        <h1 className="font-display text-3xl text-foreground sm:text-4xl">
          Session complete
        </h1>
        <p className="text-muted-foreground">
          You finished all {blockCount} {blockCount === 1 ? "block" : "blocks"} of{" "}
          <span className="font-medium text-foreground">{routineName}</span>.
        </p>
      </div>
      <Button size="lg" onClick={handleHome}>
        Back to home
      </Button>
    </div>
  );
}
