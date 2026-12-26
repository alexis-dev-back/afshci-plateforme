import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Menu,
  Search,
  X,
  Youtube,
} from "lucide-react";
import { publicNav } from "@/data/publicNav";
import { cn } from "@/lib/cn";
import { SiteLogo } from "@/components/public/SiteLogo";
import { useScrolled } from "@/hooks/useScrollMotion";

const socials = [
  { label: "Facebook", href: "https://www.facebook.com/afshci", icon: Facebook },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/afshci", icon: Linkedin },
  { label: "Instagram", href: "https://www.instagram.com/afshci", icon: Instagram },
  { label: "YouTube", href: "https://www.youtube.com/@afshci", icon: Youtube },
];

export function PublicHeader() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const scrolled = useScrolled(24);

  useEffect(() => {
    setOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b border-[#E7E1EC] bg-white/95 backdrop-blur transition-shadow duration-500 supports-[backdrop-filter]:bg-white/90",
        scrolled && "shadow-[0_18px_44px_-28px_rgba(27,15,38,0.5)]",
      )}
    >
      {/* Utility bar */}
      <div
        className={cn(
          "hidden overflow-hidden border-b bg-[#F6F4F8] text-[#5E5468] transition-all duration-500 ease-out sm:block",
          scrolled ? "max-h-0 border-b-0 opacity-0" : "max-h-[36px] border-[#ECE7F0] opacity-100",
        )}
      >
        <div className="mx-auto flex h-[36px] max-w-[1320px] items-center justify-between gap-4 px-5 text-[12px] lg:px-10">
          <div className="flex items-center gap-6">
            <a
              href="mailto:contact@afshci.ci"
              className="inline-flex items-center gap-2 transition hover:text-[#4B0F5F]"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>contact@afshci.ci</span>
            </a>
            <span className="hidden items-center gap-2 md:inline-flex">
              <MapPin className="h-3.5 w-3.5" />
              Abidjan, Côte d’Ivoire
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-[11.5px] text-[#7A6F85] md:inline">Suivez-nous</span>
            <div className="flex items-center gap-1">
              {socials.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={social.label}
                    className="flex h-7 w-7 items-center justify-center text-[#5E5468] transition hover:text-[#4B0F5F]"
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div
        className={cn(
          "mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-5 transition-[height] duration-500 ease-out lg:px-10",
          scrolled ? "h-[62px] lg:h-[66px]" : "h-[72px] lg:h-[78px]",
        )}
      >
        <SiteLogo
          className={cn(
            "transition-transform duration-500 ease-out [&>img]:transition-all [&>img]:duration-500 [&>img]:ease-out [&_span>span:first-child]:text-[21px] [&_span>span:last-child]:hidden",
            scrolled
              ? "scale-[0.92] [&>img]:h-[48px] [&>img]:w-[48px]"
              : "scale-100 [&>img]:h-[56px] [&>img]:w-[56px]",
          )}
        />

        <nav className="hidden h-full items-center xl:flex" aria-label="Navigation principale">
          {publicNav.map((item) => {
            const active =
              item.to === "/"
                ? location.pathname === "/"
                : location.pathname === item.to ||
                  location.pathname.startsWith(`${item.to}/`);

            return (
              <div key={item.label} className="group relative flex h-full items-center">
                <NavLink
                  to={item.to}
                  className={cn(
                    "relative flex h-full items-center gap-1 whitespace-nowrap px-3 text-[15px] font-extrabold tracking-[-0.01em] transition",
                    active ? "text-[#4B0F5F]" : "text-[#1E1428] hover:text-[#4B0F5F]",
                  )}
                >
                  <span>{item.label}</span>
                  {item.children ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  ) : null}
                  <span
                    className={cn(
                      "absolute bottom-0 left-3 right-3 h-[3px] bg-[#4B0F5F] transition-opacity",
                      active ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                    )}
                  />
                </NavLink>
                {item.children ? (
                  <div className="invisible absolute left-0 top-full z-30 w-[270px] translate-y-1 border border-[#E7E1EC] bg-white p-2 opacity-0 shadow-[0_24px_48px_-24px_rgba(27,15,38,0.35)] transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                    <p className="px-3 pb-1.5 pt-2 text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#8A7F94]">
                      {item.label}
                    </p>
                    {item.children.map((child) => (
                      <Link
                        key={child.label}
                        to={child.to}
                        className="flex items-center justify-between gap-3 px-3 py-2.5 text-[13.5px] font-semibold text-[#33253F] transition hover:bg-[#F6F4F8] hover:text-[#4B0F5F]"
                      >
                        {child.label}
                        <ArrowRight className="h-3.5 w-3.5 opacity-50" />
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSearchOpen((value) => !value)}
            aria-label={searchOpen ? "Fermer la recherche" : "Rechercher"}
            aria-expanded={searchOpen}
            aria-controls="public-search-panel"
            className="flex h-10 w-10 items-center justify-center border border-transparent text-[#1E1428] transition hover:border-[#E7E1EC] hover:text-[#4B0F5F]"
          >
            {searchOpen ? <X className="h-[19px] w-[19px]" /> : <Search className="h-[19px] w-[19px]" />}
          </button>
          <Link
            to="/adherer"
            className="btn-shine group hidden h-10 items-center justify-center gap-2 bg-[#4B0F5F] px-5 text-[13.5px] font-bold text-white transition hover:bg-[#2A0B3B] sm:inline-flex"
          >
            Adhérer
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={open}
            aria-controls="public-mobile-menu"
            className="flex h-10 w-10 items-center justify-center border border-[#E7E1EC] text-[#1E1428] transition hover:text-[#4B0F5F] xl:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {searchOpen ? (
        <div id="public-search-panel" className="animate-panel-in border-t border-[#E7E1EC] bg-white">
          <form
            className="mx-auto flex max-w-[1320px] items-center gap-3 px-5 py-4 lg:px-10"
            onSubmit={(event) => {
              event.preventDefault();
              window.location.assign(`/actualites?q=${encodeURIComponent(query)}`);
            }}
          >
            <Search className="h-5 w-5 shrink-0 text-[#8A7F94]" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher une actualité, un événement…"
              className="h-10 flex-1 border-0 bg-transparent text-[15px] text-[#1E1428] outline-none placeholder:text-[#A095AA]"
            />
            <button
              type="submit"
              className="h-10 bg-[#4B0F5F] px-5 text-[13px] font-bold text-white transition hover:bg-[#2A0B3B]"
            >
              Rechercher
            </button>
          </form>
        </div>
      ) : null}

      {open ? (
        <div id="public-mobile-menu" className="animate-panel-in max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-[#E7E1EC] bg-white xl:hidden">
          <nav className="mx-auto flex max-w-[1320px] flex-col px-5 py-2" aria-label="Navigation mobile">
            {publicNav.map((item) => item.children ? (
              <details key={item.label} className="group border-b border-[#EFEAF3]">
                <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 text-[15px] font-extrabold text-[#1E1428]">
                  {item.label}
                  <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
                </summary>
                <div className="flex flex-col border-l-2 border-[#4B0F5F] pb-2 pl-3">
                  {item.children.map((child) => (
                    <Link
                      key={child.label}
                      to={child.to}
                      onClick={() => setOpen(false)}
                      className="py-2.5 text-[13.5px] font-semibold text-[#5E5468] hover:text-[#4B0F5F]"
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              </details>
            ) : (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setOpen(false)}
                className="border-b border-[#EFEAF3] py-3.5 text-[15px] font-extrabold text-[#1E1428]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/adherer"
              onClick={() => setOpen(false)}
              className="my-4 flex h-11 items-center justify-center gap-2 bg-[#4B0F5F] px-5 text-center text-sm font-bold text-white"
            >
              Adhérer
              <ArrowRight className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
