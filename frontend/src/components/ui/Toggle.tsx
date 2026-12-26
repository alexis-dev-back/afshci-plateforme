import { cn } from "@/lib/cn";

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  size?: "sm" | "md";
}

export function Toggle({ checked, onChange, label, disabled = false, size = "md" }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex shrink-0 items-center rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2",
        checked ? "border-brand-900 bg-brand-900" : "border-ink-300 bg-ink-200",
        size === "sm" ? "h-5 w-9" : "h-6 w-11",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <span
        className={cn(
          "inline-block transform rounded-full bg-white shadow-sm transition-transform duration-150",
          size === "sm" ? "h-3.5 w-3.5" : "h-[18px] w-[18px]",
          checked
            ? size === "sm"
              ? "translate-x-[18px]"
              : "translate-x-[22px]"
            : "translate-x-[3px]",
        )}
      />
    </button>
  );
}
