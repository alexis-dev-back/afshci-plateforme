import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Compass, LayoutDashboard } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";

export function NotFoundPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-lg text-center">
        <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-brand-100/70" />
          <span className="absolute inset-3 rounded-full bg-brand-50" />
          <Compass className="relative h-9 w-9 text-brand-700" />
        </div>
        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">
          Erreur 404
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink-900">
          Cette page n&apos;existe pas
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-[13px] leading-6 text-ink-500">
          Le lien est peut-être obsolète, ou la page a été déplacée. Revenez à un espace connu de
          l&apos;administration.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button type="button" onClick={() => navigate(-1)} className={buttonStyles("outline")}>
            <ArrowLeft className="h-4 w-4" />
            Page précédente
          </button>
          <Link to={isAuthenticated ? "/admin" : "/login"} className={buttonStyles("gold")}>
            <LayoutDashboard className="h-4 w-4" />
            {isAuthenticated ? "Tableau de bord" : "Se connecter"}
          </Link>
        </div>
        <div className="mx-auto mt-8 flex max-w-xs items-center justify-center gap-2 text-[10px] text-ink-400">
          <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-md border border-ink-100 bg-white p-0.5">
            <img src="/logo-afshci.jpg" alt="" className="h-full w-full object-contain" />
          </span>
          AFSHCI · Espace administrateur
        </div>
      </div>
    </div>
  );
}
