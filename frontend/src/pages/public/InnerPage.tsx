import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Seo } from "@/components/public/Seo";

export function InnerPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children?: ReactNode;
}) {
  return (
    <div className="bg-[#F6F4F8]">
      <Seo title={title} description={intro} />
      <section className="relative isolate overflow-hidden bg-[#2A0B3B] text-white">
        <div
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] bg-[linear-gradient(115deg,transparent_0%,rgba(107,33,137,0.55)_38%,rgba(75,15,95,0.15)_100%)] lg:block"
          aria-hidden="true"
        />
        <div
          className="animate-glow pointer-events-none absolute -left-24 top-1/2 h-[320px] w-[320px] -translate-y-1/2 rounded-full bg-[#6B2189]/40 blur-[110px]"
          aria-hidden="true"
        />
        <div
          className="animate-glow pointer-events-none absolute right-[12%] top-[-120px] h-[280px] w-[280px] rounded-full bg-[#E2B34A]/15 blur-[100px] [animation-delay:-6s]"
          aria-hidden="true"
        />
        <div
          className="animate-float-slow pointer-events-none absolute -right-10 top-1/2 hidden -translate-y-1/2 select-none text-[200px] font-extrabold leading-none tracking-[-0.06em] text-white/[0.05] lg:block"
          aria-hidden="true"
        >
          AFSHCI
        </div>
        <div className="relative mx-auto max-w-[1320px] px-5 py-12 sm:py-14 lg:px-10 lg:py-20">
          <nav
            aria-label="Fil d’Ariane"
            className="hero-fade flex items-center gap-1.5 text-[12px] font-medium text-white/55"
            style={{ "--fade-delay": "80ms" } as CSSProperties}
          >
            <Link to="/" className="transition hover:text-[#F1C45A]">Accueil</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-white/85">{title}</span>
          </nav>
          <span
            className="hero-fade mt-6 block h-[4px] w-12 bg-[#E2B34A]"
            style={{ "--fade-delay": "160ms" } as CSSProperties}
            aria-hidden="true"
          />
          <h1
            className="hero-fade mt-5 max-w-[900px] text-[32px] font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[42px] lg:text-[54px]"
            style={{ "--fade-delay": "240ms" } as CSSProperties}
          >
            {title}
          </h1>
          <p
            className="hero-fade mt-4 max-w-[720px] text-[15px] leading-[1.75] text-white/75 sm:text-[16.5px]"
            style={{ "--fade-delay": "360ms" } as CSSProperties}
          >
            {intro}
          </p>
        </div>
        <span
          className="pointer-events-none absolute bottom-0 left-0 h-[3px] w-full bg-[linear-gradient(90deg,#E2B34A_0%,#E2B34A_12%,rgba(226,179,74,0)_60%)]"
          aria-hidden="true"
        />
      </section>
      <section className="mx-auto max-w-[1320px] px-5 py-12 lg:px-10 lg:py-16">{children}</section>
    </div>
  );
}
