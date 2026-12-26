import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";
import { useApp } from "@/context/DataContext";

interface SiteLogoProps {
  className?: string;
  inverse?: boolean;
}

export function SiteLogo({ className, inverse = false }: SiteLogoProps) {
  const { settings } = useApp();

  return (
    <Link
      to="/"
      className={cn("flex min-w-0 shrink-0 items-center gap-2", className)}
    >
      <img
        src={settings.logo || "/logo-afshci.jpg"}
        alt=""
        className="h-[72px] w-[72px] shrink-0 object-contain"
      />
      <span className="min-w-0 leading-none">
        <span
          className={cn(
            "block text-[23px] font-bold leading-none tracking-[-0.015em]",
            inverse ? "text-white" : "text-[#2B1238]",
          )}
        >
          {settings.shortName}
        </span>
        <span
          className={cn(
            "mt-1 block max-w-[190px] text-[9.5px] font-medium leading-[12px]",
            inverse ? "text-white/65" : "text-[#6B5A78]",
          )}
        >
          Association des Femmes du Secteur
          <br />
          Hôtelier de Côte d&apos;Ivoire
        </span>
      </span>
    </Link>
  );
}
