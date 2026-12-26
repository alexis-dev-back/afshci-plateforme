import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "gold" | "secondary" | "outline" | "ghost" | "danger" | "dangerSoft";
type Size = "sm" | "md" | "lg" | "icon";

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-brand-900 text-white border border-brand-900 hover:bg-brand-800 focus-visible:ring-brand-700 shadow-sm",
  gold:
    "bg-gold-300 text-brand-950 border border-gold-300 hover:bg-gold-200 focus-visible:ring-gold-400 shadow-sm",
  secondary:
    "bg-brand-50 text-brand-800 border border-brand-100 hover:bg-brand-100 focus-visible:ring-brand-300",
  outline:
    "bg-white text-ink-700 border border-ink-200 hover:bg-ink-50 hover:text-ink-900 focus-visible:ring-brand-300",
  ghost:
    "bg-transparent text-ink-600 border border-transparent hover:bg-ink-100 hover:text-ink-900 focus-visible:ring-brand-300",
  danger:
    "bg-red-600 text-white border border-red-600 hover:bg-red-700 focus-visible:ring-red-400 shadow-sm",
  dangerSoft:
    "bg-red-50 text-red-700 border border-red-100 hover:bg-red-100 focus-visible:ring-red-300",
};

const sizeClasses: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-lg",
  lg: "h-11 px-5 text-sm gap-2 rounded-lg",
  icon: "h-10 w-10 rounded-lg",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
}

export function buttonStyles(
  variant: Variant = "primary",
  size: Size = "md",
  className?: string,
): string {
  return cn(
    "inline-flex items-center justify-center font-medium transition-colors duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
    "disabled:opacity-50 disabled:pointer-events-none select-none whitespace-nowrap",
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    fullWidth = false,
    className,
    children,
    disabled,
    type = "button",
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={buttonStyles(variant, size, cn(fullWidth && "w-full", className))}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
});
