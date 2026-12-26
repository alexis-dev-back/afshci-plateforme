import { useMemo, useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Form";
import { useAuth } from "@/context/AuthContext";
import { useApp } from "@/context/DataContext";
import { useToast } from "@/context/ToastContext";
import { DEMO_PASSWORD, demoAccounts } from "@/data/seed";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

interface LocationState {
  from?: string;
}

const showDemoAccounts = import.meta.env.VITE_SHOW_DEMO_ACCOUNTS !== "false";

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const { members, events, partners, logActivity } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [email, setEmail] = useState(showDemoAccounts ? "admin@afshci.ci" : "");
  const [password, setPassword] = useState(showDemoAccounts ? DEMO_PASSWORD : "");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const activeMembers = useMemo(
    () => members.items.filter((member) => member.status === "active").length,
    [members.items],
  );

  if (isAuthenticated) return <Navigate to="/admin" replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!email.trim()) {
      setError("Renseignez votre adresse e-mail professionnelle.");
      return;
    }
    if (!password) {
      setError("Renseignez votre mot de passe.");
      return;
    }
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (!result.ok) {
      setError(result.error ?? "Connexion impossible.");
      return;
    }
    window.setTimeout(() => logActivity("Connexion à l'interface d'administration", "Connexion"), 0);
    toast.success("Connexion réussie", "Bienvenue dans votre espace administrateur.");
    const state = location.state as LocationState | null;
    navigate(state?.from && state.from !== "/login" ? state.from : "/admin", { replace: true });
  }

  function useDemoAccount(accountEmail: string) {
    setEmail(accountEmail);
    setPassword(DEMO_PASSWORD);
    setError("");
  }

  return (
    <div className="min-h-[100dvh] bg-white lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative flex flex-col overflow-hidden bg-brand-950 px-6 py-8 text-white sm:px-10 lg:min-h-[100dvh] lg:px-12 lg:py-10">
        <div
          className="pointer-events-none absolute -right-32 -top-24 h-80 w-80 rounded-full border border-white/[0.06]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-40 -left-24 h-[420px] w-[420px] rounded-full bg-brand-800/40 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-10 top-1/3 h-24 w-24 rounded-full bg-gold-300/10 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5">
            <img src="/logo-afshci.jpg" alt="Logo AFSHCI" className="h-full w-full object-contain" />
          </span>
          <div>
            <p className="text-[15px] font-semibold tracking-[0.14em]">AFSHCI</p>
            <p className="text-[10px] tracking-wide text-white/50">Espace administrateur</p>
          </div>
        </div>

        <div className="relative mt-10 max-w-lg lg:my-auto lg:mt-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-300/25 bg-gold-300/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-gold-200">
            <Sparkles className="h-3 w-3" />
            {showDemoAccounts ? "Environnement de démonstration" : "Espace administrateur"}
          </span>
          <h1 className="mt-5 text-3xl font-semibold leading-[1.15] tracking-tight sm:text-[38px]">
            Faites rayonner les femmes de l&apos;hôtellerie ivoirienne.
          </h1>
          <p className="mt-4 max-w-md text-[13px] leading-6 text-white/60">
            Pilotez les contenus, les membres, les événements et la communication de
            l&apos;association depuis un espace unique, pensé pour l&apos;équipe AFSHCI.
          </p>

          <ul className="mt-7 space-y-2.5">
            {[
              "Une vision claire de l'activité de l'association",
              "Des contenus éditoriaux centralisés et maîtrisés",
              "Le suivi des adhésions et de la vie du réseau",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-[12px] text-white/70">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-300" />
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-9 grid grid-cols-3 gap-3 border-t border-white/10 pt-6">
            {[
              { label: "Membres actives", value: activeMembers },
              { label: "Événements", value: events.items.length },
              { label: "Partenaires", value: partners.items.length },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-xl font-semibold tracking-tight text-white">
                  {formatNumber(stat.value)}
                </p>
                <p className="mt-0.5 text-[10px] leading-4 text-white/40">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative mt-8 text-[10px] leading-4 text-white/30 lg:mt-10">
          AFSHCI — Association des Femmes du Secteur Hôtelier de Côte d&apos;Ivoire.
          <br className="hidden sm:block" />{" "}
          {showDemoAccounts
            ? "Environnement de démonstration : les données sont enregistrées sur le serveur."
            : "Espace réservé aux membres autorisés de l’équipe AFSHCI."}
        </p>
      </aside>

      <main className="flex items-center justify-center px-3 py-8 sm:px-8 lg:px-12">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-ink-100 bg-white p-1">
              <img src="/logo-afshci.jpg" alt="Logo AFSHCI" className="h-full w-full object-contain" />
            </span>
            <div>
              <p className="text-sm font-semibold tracking-widest text-ink-900">AFSHCI</p>
              <p className="text-[10px] text-ink-400">Espace administrateur</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-700">
            <LockKeyhole className="h-3 w-3" />
            Accès sécurisé
          </span>
          <h2 className="mt-4 text-[26px] font-semibold tracking-tight text-ink-900">
            Bienvenue dans votre espace
          </h2>
          <p className="mt-1.5 text-[13px] leading-6 text-ink-500">
            Connectez-vous pour gérer l&apos;administration du site de l&apos;AFSHCI.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
            <Input
              label="Adresse e-mail"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError("");
              }}
              placeholder="prenom@afshci.ci"
              icon={<Mail className="h-4 w-4" />}
              required
            />
            <Input
              label="Mot de passe"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
              }}
              placeholder="Votre mot de passe"
              icon={<LockKeyhole className="h-4 w-4" />}
              required
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-[11.5px] text-ink-600">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                  className="h-3.5 w-3.5 rounded border-ink-300 text-brand-800 focus:ring-brand-300"
                />
                Garder ma session ouverte
              </label>
              <span className="text-[11px] text-ink-400" title="Fonction disponible dans la version finale">
                Mot de passe oublié ?
              </span>
            </div>

            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-red-100 bg-red-50 px-3.5 py-2.5 text-[11.5px] leading-5 text-red-700"
              >
                {error}
              </div>
            ) : null}

            <Button type="submit" variant="gold" size="lg" fullWidth loading={loading}>
              {loading ? "Connexion en cours…" : "Se connecter"}
              {!loading ? <ArrowRight className="h-4 w-4" /> : null}
            </Button>
          </form>

          {showDemoAccounts ? (
          <div className="mt-6 rounded-xl border border-ink-100 bg-ink-50/60 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-700">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-700" />
                Comptes de démonstration
              </p>
              <code className="rounded bg-white px-1.5 py-0.5 text-[10px] text-brand-800 ring-1 ring-ink-200">
                {DEMO_PASSWORD}
              </code>
            </div>
            <div className="mt-2.5 space-y-1">
              {demoAccounts.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => useDemoAccount(account.email)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-lg bg-white px-2.5 py-2 text-left ring-1 ring-ink-100 transition hover:ring-brand-200",
                    email === account.email && "ring-brand-300",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[11px] font-medium text-ink-800">
                      {account.role}
                    </span>
                    <span className="block truncate text-[10px] text-ink-400">{account.email}</span>
                  </span>
                  <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wide text-brand-700">
                    Utiliser
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[9.5px] leading-4 text-ink-400">
              Cliquez sur un compte pour préremplir le formulaire. Ces comptes de démonstration
              sont réservés à l&apos;environnement local et à la préproduction.
            </p>
          </div>
          ) : null}

          <p className="mt-6 text-center text-[10px] leading-5 text-ink-400">
            © {new Date().getFullYear()} AFSHCI · {showDemoAccounts ? "Environnement de démonstration" : "Espace administrateur"}
            <br />
            {showDemoAccounts
              ? "Les données sont enregistrées sur le serveur AFSHCI."
              : "Accès protégé par identifiants personnels."}
          </p>
        </div>
      </main>
    </div>
  );
}
