import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

type StatTone = "brand" | "gold" | "emerald" | "sky" | "rose";
type HelperTone = "positive" | "neutral" | "negative";

const toneClasses: Record<StatTone, string> = {
  brand:
    "bg-gradient-to-br from-[#8B3BA5] to-[#5D1876] text-white shadow-[0_10px_20px_-12px_rgba(95,26,122,0.85)]",
  gold:
    "bg-gradient-to-br from-[#EDB63D] to-[#D88D1E] text-white shadow-[0_10px_20px_-12px_rgba(216,141,30,0.8)]",
  emerald: "bg-gradient-to-br from-emerald-500 to-emerald-700 text-white",
  sky: "bg-gradient-to-br from-sky-500 to-sky-700 text-white",
  rose: "bg-gradient-to-br from-rose-500 to-rose-700 text-white",
};

const helperToneClasses: Record<HelperTone, string> = {
  positive: "text-emerald-600",
  neutral: "text-ink-400",
  negative: "text-red-500",
};

interface StatCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: StatTone;
  helper?: string;
  helperTone?: HelperTone;
  to?: string;
  loading?: boolean;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "brand",
  helper,
  helperTone = "neutral",
  to,
  loading = false,
}: StatCardProps) {
  const HelperIcon =
    helperTone === "positive"
      ? ArrowUpRight
      : helperTone === "negative"
        ? ArrowDownRight
        : ArrowLeftRight;

  const content = (
    <>
      <span
        className={cn(
          "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl",
          toneClasses[tone],
        )}
      >
        <Icon className="h-[26px] w-[26px] stroke-[1.8]" />
      </span>
      <div className="min-w-0">
        {loading ? (
          <div className="h-8 w-28 animate-pulse rounded-lg bg-ink-100" />
        ) : (
          <div className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="whitespace-nowrap text-[29px] font-bold leading-[34px] tracking-[-0.035em] text-ink-900">
              {typeof value === "number" ? formatNumber(value) : value}
            </span>
            <span className="whitespace-nowrap text-[14.5px] font-medium leading-5 text-ink-500">
              {label}
            </span>
          </div>
        )}
        {helper ? (
          <p
            className={cn(
              "mt-2 flex items-center gap-1 whitespace-nowrap text-[12.5px] font-semibold",
              helperToneClasses[helperTone],
            )}
          >
            <HelperIcon className="h-3.5 w-3.5 shrink-0" />
            {helper}
          </p>
        ) : null}
      </div>
    </>
  );

  const className =
    "group flex min-h-[127px] items-center gap-4 rounded-2xl border border-ink-100 bg-white p-4 shadow-card transition duration-150 hover:-translate-y-0.5 hover:border-brand-200/80 hover:shadow-raised";

  if (to) {
    return (
      <Link to={to} className={className} aria-label={`${label} — voir le détail`}>
        {content}
      </Link>
    );
  }

  return <div className={className}>{content}</div>;
}
