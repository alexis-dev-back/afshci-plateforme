import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Tone } from "@/lib/labels";

const toneClasses: Record<Tone, string> = {
  brand: "bg-brand-50 text-brand-800 border-brand-100",
  gold: "bg-gold-50 text-gold-800 border-gold-200",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
  amber: "bg-amber-50 text-amber-800 border-amber-100",
  red: "bg-red-50 text-red-700 border-red-100",
  slate: "bg-ink-100 text-ink-600 border-ink-200",
  sky: "bg-sky-50 text-sky-700 border-sky-100",
};

const dotClasses: Record<Tone, string> = {
  brand: "bg-brand-500",
  gold: "bg-gold-500",
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  red: "bg-red-500",
  slate: "bg-ink-400",
  sky: "bg-sky-500",
};

interface BadgeProps {
  tone?: Tone;
  children: ReactNode;
  dot?: boolean;
  className?: string;
}

export function Badge({ tone = "slate", children, dot = false, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-5",
        toneClasses[tone],
        className,
      )}
    >
      {dot ? <span className={cn("h-1.5 w-1.5 rounded-full", dotClasses[tone])} /> : null}
      {children}
    </span>
  );
}
