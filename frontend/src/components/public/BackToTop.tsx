import { ArrowUp } from "lucide-react";
import { useScrolled, prefersReducedMotion } from "@/hooks/useScrollMotion";
import { cn } from "@/lib/cn";

export function BackToTop() {
  const visible = useScrolled(700);

  return (
    <button
      type="button"
      aria-label="Revenir en haut de la page"
      tabIndex={visible ? 0 : -1}
      onClick={() => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      }}
      className={cn(
        "group fixed bottom-6 right-5 z-40 flex h-11 w-11 items-center justify-center border border-[#E2B34A] bg-[#2A0B3B] text-white shadow-[0_18px_36px_-16px_rgba(27,15,38,0.6)] transition-all duration-500 hover:bg-[#4B0F5F] sm:right-8",
        visible
          ? "pointer-events-auto translate-y-0 opacity-100"
          : "pointer-events-none translate-y-6 opacity-0",
      )}
    >
      <ArrowUp className="h-5 w-5 transition-transform duration-300 group-hover:-translate-y-0.5" />
    </button>
  );
}
