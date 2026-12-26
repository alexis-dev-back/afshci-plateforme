import { cn } from "@/lib/cn";

interface TabItem<T extends string> {
  value: T;
  label: string;
  count?: number;
  icon?: React.ComponentType<{ className?: string }>;
}

interface TabsProps<T extends string> {
  items: Array<TabItem<T>>;
  value: T;
  onChange: (value: T) => void;
  variant?: "underline" | "pills";
  className?: string;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  variant = "underline",
  className,
}: TabsProps<T>) {
  return (
    <div
      className={cn(
        "flex overflow-x-auto",
        variant === "underline" ? "gap-5 border-b border-ink-200" : "gap-1.5 rounded-xl bg-ink-100 p-1",
        className,
      )}
      role="tablist"
    >
      {items.map((item) => {
        const active = item.value === value;
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300",
              variant === "underline"
                ? cn(
                    "-mb-px border-b-2 px-0.5 pb-3 pt-1",
                    active
                      ? "border-brand-800 text-brand-900"
                      : "border-transparent text-ink-500 hover:text-ink-800",
                  )
                : cn(
                    "h-8 rounded-lg px-3 text-xs",
                    active
                      ? "bg-white text-ink-900 shadow-sm"
                      : "text-ink-500 hover:text-ink-800",
                  ),
            )}
          >
            {Icon ? <Icon className="h-4 w-4" /> : null}
            {item.label}
            {typeof item.count === "number" ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none",
                  active ? "bg-brand-100 text-brand-800" : "bg-ink-100 text-ink-500",
                )}
              >
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
