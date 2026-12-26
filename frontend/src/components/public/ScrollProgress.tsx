import type { CSSProperties } from "react";
import { useScrollProgress } from "@/hooks/useScrollMotion";

export function ScrollProgress() {
  const progress = useScrollProgress();

  return (
    <div
      className="scroll-progress"
      style={{ "--scroll-progress": progress } as CSSProperties}
      aria-hidden="true"
    />
  );
}
