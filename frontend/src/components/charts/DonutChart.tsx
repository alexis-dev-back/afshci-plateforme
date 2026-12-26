import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/cn";

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  slices: DonutSlice[];
  totalLabel?: string;
  centerValue?: string | number;
  className?: string;
}

export function DonutChart({
  slices,
  totalLabel = "Total",
  centerValue,
  className,
}: DonutChartProps) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  let cursor = 0;
  const stops = slices.map((slice) => {
    const start = cursor;
    const percentage = total > 0 ? (slice.value / total) * 100 : 0;
    cursor += percentage;
    return `${slice.color} ${start}% ${cursor}%`;
  });
  const gradient = `conic-gradient(${stops.join(", ") || "#EFEFF1 0% 100%"})`;

  return (
    <div className={cn("flex items-center gap-6", className)}>
      <div className="relative h-32 w-32 shrink-0">
        <div
          className="h-full w-full rounded-full"
          style={{ background: gradient }}
          role="img"
          aria-label={`Répartition : ${slices
            .map((slice) => `${slice.label}, ${slice.value}`)
            .join(" ; ")}`}
        />
        <div className="absolute inset-[18px] flex flex-col items-center justify-center rounded-full bg-white text-center">
          <span className="text-xl font-semibold leading-none tracking-tight text-ink-900">
            {centerValue ?? formatNumber(total)}
          </span>
          <span className="mt-1 text-[9px] uppercase tracking-wide text-ink-400">{totalLabel}</span>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-2">
        {slices.map((slice) => (
          <li key={slice.label} className="flex items-center justify-between gap-3 text-xs">
            <span className="flex min-w-0 items-center gap-2 text-ink-600">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: slice.color }}
              />
              <span className="truncate">{slice.label}</span>
            </span>
            <span className="shrink-0 font-medium text-ink-900">{slice.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
