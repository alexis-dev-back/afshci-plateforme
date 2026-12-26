import { cn } from "@/lib/cn";
import { getInitials } from "@/lib/format";

const palettes = [
  "bg-brand-100 text-brand-800",
  "bg-gold-100 text-gold-800",
  "bg-emerald-100 text-emerald-800",
  "bg-sky-100 text-sky-800",
  "bg-rose-100 text-rose-800",
  "bg-indigo-100 text-indigo-800",
];

const sizes = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-8 w-8 text-[11px]",
  md: "h-9 w-9 text-xs",
  lg: "h-11 w-11 text-sm",
  xl: "h-20 w-20 text-xl",
};

interface AvatarProps {
  firstName: string;
  lastName: string;
  src?: string;
  size?: keyof typeof sizes;
  className?: string;
  status?: "active" | "inactive";
}

export function Avatar({ firstName, lastName, src, size = "md", className, status }: AvatarProps) {
  const seed = `${firstName}${lastName}`.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const palette = palettes[seed % palettes.length];
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      {src ? (
        <img
          src={src}
          alt={`Photo de ${firstName} ${lastName}`}
          className={cn("rounded-full object-cover ring-1 ring-black/5", sizes[size])}
        />
      ) : (
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-full font-semibold tracking-wide ring-1 ring-black/5",
            palette,
            sizes[size],
          )}
          aria-hidden="true"
        >
          {getInitials(firstName, lastName)}
        </span>
      )}
      {status ? (
        <span
          className={cn(
            "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white",
            status === "active" ? "bg-emerald-500" : "bg-ink-300",
          )}
          aria-label={status === "active" ? "Actif" : "Inactif"}
        />
      ) : null}
    </span>
  );
}
