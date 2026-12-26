import { useApp } from "@/context/DataContext";
import { cn } from "@/lib/cn";

interface LogoProps {
  collapsed?: boolean;
  className?: string;
  logoSrc?: string;
  theme?: "dark" | "light";
  compact?: boolean;
}

export function Logo({
  collapsed = false,
  className,
  logoSrc,
  theme = "dark",
  compact = false,
}: LogoProps) {
  const { settings } = useApp();
  const source = logoSrc || settings.logo;
  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center overflow-hidden drop-shadow-[0_5px_12px_rgba(21,4,30,0.25)]",
          collapsed ? "h-[42px] w-[42px]" : "h-[62px] w-[62px]",
        )}
      >
        <img
          src={source || "/logo-afshci.jpg"}
          alt="Logo AFSHCI"
          className="h-full w-full object-contain"
        />
      </span>
      {!collapsed ? (
        <span className="min-w-0">
          <span
            className={cn(
              "block truncate text-[24px] font-bold leading-none tracking-[0.015em]",
              theme === "dark" ? "text-white" : "text-ink-900",
            )}
          >
            {settings.shortName || "AFSHCI"}
          </span>
          {!compact ? (
            <span
              className={cn(
                "mt-1.5 block max-w-[178px] text-[10px] font-medium leading-[13px]",
                theme === "dark" ? "text-white/65" : "text-ink-500",
              )}
            >
              Association des Femmes du Secteur Hôtelier de Côte d&apos;Ivoire
            </span>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
