import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useReveal } from "@/hooks/useReveal";

type RevealDirection = "up" | "left" | "right" | "zoom" | "blur" | "mask";

export function Reveal({
  children,
  className,
  delay = 0,
  direction = "up",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: RevealDirection;
}) {
  const { ref, visible } = useReveal<HTMLDivElement>();
  const style = { "--reveal-delay": `${delay}ms` } as CSSProperties;

  return (
    <div
      ref={ref}
      data-visible={visible}
      style={style}
      className={cn("reveal", `reveal-${direction}`, className)}
    >
      {children}
    </div>
  );
}
