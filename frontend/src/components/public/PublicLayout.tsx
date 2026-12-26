import { Outlet, useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import {
  ArrowUpRight,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Youtube,
} from "lucide-react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { SiteLogo } from "@/components/public/SiteLogo";
import { ScrollProgress } from "@/components/public/ScrollProgress";
import { BackToTop } from "@/components/public/BackToTop";

const socials = [
  { label: "Facebook", href: "https://www.facebook.com/afshci", icon: Facebook },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/afshci", icon: Linkedin },
  { label: "Instagram", href: "https://www.instagram.com/afshci", icon: Instagram },
  { label: "YouTube", href: "https://www.youtube.com/@afshci", icon: Youtube },
];

const footerCols = [
  {
    title: "Association",
    links: [
      { label: "Accueil", to: "/" },
      { label: "À propos", to: "/a-propos" },
      { label: "Gouvernance", to: "/a-propos#gouvernance" },
      { label: "Mot de la présidente", to: "/a-propos#presidente" },
      { label: "Nos partenaires", to: "/partenaires" },
    ],
  },
  {
    title: "Le réseau",
    links: [
      { label: "Nos membres", to: "/membres" },
      { label: "Nos activités", to: "/activites" },
      { label: "Événements", to: "/activites#evenements" },
      { label: "Commissions", to: "/activites#commissions" },
      { label: "Actualités", to: "/actualites" },
    ],
  },
  {
    title: "Ressources",
    links: [
      { label: "Documents", to: "/ressources" },
      { label: "Publications", to: "/ressources" },
      { label: "Galerie média", to: "/ressources" },
      { label: "FAQ", to: "/ressources#faq" },
      { label: "Plan du site", to: "/plan-du-site" },
    ],
  },
  {
    title: "Adhésion",
    links: [
      { label: "Devenir membre", to: "/adherer" },
      { label: "Conditions d’adhésion", to: "/adherer" },
      { label: "Formulaire d’adhésion", to: "/adherer" },
      { label: "Nous contacter", to: "/adherer#contact" },
    ],
  },
];

export function PublicLayout() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname]);

  return (
    <div className="min-h-[100dvh] bg-white font-sans text-[#1E1428]">
      <a
        href="#main-content"
        className="sr-only z-[60] rounded bg-white px-4 py-3 text-[#4B0F5F] focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Aller au contenu principal
      </a>
      <ScrollProgress />
      <PublicHeader />
      <main id="main-content" tabIndex={-1}>
        <div key={location.pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </main>
      <BackToTop />

      <footer className="border-t border-[#E4DEe9] bg-[#F1EFF3] text-[#3B3145]">
        <div className="mx-auto max-w-[1320px] px-5 lg:px-10">
          {/* Social row */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-7">
            <div className="flex items-center gap-2">
              {socials.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={social.label}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#4B0F5F] text-white transition hover:bg-[#2A0B3B]"
                  >
                    <Icon className="h-[17px] w-[17px]" strokeWidth={2} />
                  </a>
                );
              })}
            </div>
            <p className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[#5E5468]">
              <MapPin className="h-4 w-4 text-[#4B0F5F]" />
              Abidjan, Côte d’Ivoire
            </p>
          </div>

          <div className="h-px bg-[#DBD5E1]" />

          {/* Columns */}
          <div className="grid gap-9 py-11 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_1fr_1fr] lg:gap-8">
            <div>
              <SiteLogo className="[&>img]:h-[60px] [&>img]:w-[60px] [&_span>span:first-child]:text-[22px] [&_span>span:last-child]:text-[#5E5468]" />
              <p className="mt-4 max-w-[300px] text-[13.5px] leading-[1.75] text-[#5E5468]">
                Un réseau de femmes leaders engagées pour l’excellence, l’innovation et le
                développement du secteur hôtelier en Côte d’Ivoire.
              </p>
              <a
                href="mailto:contact@afshci.ci"
                className="mt-5 inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#4B0F5F] transition hover:text-[#2A0B3B]"
              >
                <Mail className="h-4 w-4" />
                contact@afshci.ci
              </a>
            </div>

            {footerCols.map((col) => (
              <div key={col.title}>
                <h2 className="text-[14px] font-extrabold uppercase tracking-[0.08em] text-[#2A1238]">
                  {col.title}
                </h2>
                <ul className="mt-4 space-y-2.5 text-[13.5px] leading-[1.5] text-[#5E5468]">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        to={link.to}
                        className="inline-flex items-center gap-1.5 transition hover:text-[#4B0F5F]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="h-px bg-[#DBD5E1]" />

          <div className="flex flex-col gap-2 py-5 text-[12px] text-[#6E6379] sm:flex-row sm:items-center sm:justify-between">
            <span>© 2026 AFSHCI. Tous droits réservés.</span>
            <nav className="flex flex-wrap items-center gap-x-4 gap-y-1.5" aria-label="Liens légaux">
              <Link to="/mentions-legales" className="transition hover:text-[#4B0F5F]">
                Mentions légales
              </Link>
              <Link to="/politique-confidentialite" className="transition hover:text-[#4B0F5F]">
                Politique de confidentialité
              </Link>
              <Link to="/plan-du-site" className="transition hover:text-[#4B0F5F]">
                Plan du site
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-1 font-semibold text-[#4B0F5F] transition hover:text-[#2A0B3B]"
              >
                Administration
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
