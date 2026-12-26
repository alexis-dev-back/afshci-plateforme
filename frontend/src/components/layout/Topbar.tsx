import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  CalendarDays,
  ChevronDown,
  Handshake,
  LogOut,
  Menu,
  Newspaper,
  Search,
  Settings,
  UserPlus,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useApp } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { useOutsideClick } from "@/hooks/useUi";
import { cn } from "@/lib/cn";
import { formatDateShort, formatRelativeTime } from "@/lib/format";
import { getRouteTitle } from "@/data/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/context/ToastContext";
import type { PermissionModule } from "@/types";

interface TopbarProps {
  onOpenSidebar: () => void;
}

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  to: string;
}

interface SearchGroup {
  label: string;
  icon: LucideIcon;
  results: SearchResult[];
}

const quickLinks: { label: string; to: string; icon: LucideIcon; module: PermissionModule }[] = [
  { label: "Actualités", to: "/admin/actualites", icon: Newspaper, module: "content" },
  { label: "Membres", to: "/admin/membres", icon: Users, module: "members" },
  { label: "Demandes d'adhésion", to: "/admin/adhesions", icon: UserPlus, module: "applications" },
  { label: "Journal d'activités", to: "/admin/journal", icon: CalendarDays, module: "settings" },
];

export function Topbar({ onOpenSidebar }: TopbarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { members, news, events, partners, applications } = useApp();
  const toast = useToast();
  const permissions = user?.permissions;
  const canView = (module: PermissionModule) => permissions?.[module]?.view === true;
  const visibleQuickLinks = quickLinks.filter((link) => canView(link.module));
  const isDashboard = location.pathname === "/admin";
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const notificationsRef = useOutsideClick<HTMLDivElement>(
    () => setNotificationsOpen(false),
    notificationsOpen,
  );
  const profileRef = useOutsideClick<HTMLDivElement>(() => setProfileOpen(false), profileOpen);

  useEffect(() => {
    setSearchOpen(false);
    setNotificationsOpen(false);
    setProfileOpen(false);
    setQuery("");
  }, [location.pathname]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
      if (event.key === "Escape") setSearchOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      const timer = window.setTimeout(() => searchInputRef.current?.focus(), 30);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [searchOpen]);

  const pendingApplications = useMemo(
    () =>
      canView("applications")
        ? applications.items
            .filter((application) => application.status === "pending")
            .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [applications.items, permissions],
  );

  const upcomingEvents = useMemo(() => {
    if (!canView("events")) return [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return events.items
      .filter(
        (event) =>
          (event.status === "upcoming" || event.status === "ongoing") &&
          new Date(`${event.date}T23:59:59`).getTime() >= today.getTime(),
      )
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
      .slice(0, 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events.items, permissions]);

  const title = getRouteTitle(location.pathname);
  const displayName = `${user?.firstName ?? "Admin"} ${user?.lastName ?? "AFSHCI"}`;
  const roleName = user?.role?.name ?? "Administrateur";

  const normalizedQuery = query.trim().toLowerCase();
  const groups = useMemo<SearchGroup[]>(() => {
    if (normalizedQuery.length < 2) return [];
    const matches = (...values: string[]) =>
      values.some((value) => value.toLowerCase().includes(normalizedQuery));

    const memberResults: SearchResult[] = members.items
      .filter((member) =>
        matches(
          member.firstName,
          member.lastName,
          `${member.firstName} ${member.lastName}`,
          member.company,
          member.email,
        ),
      )
      .slice(0, 3)
      .map((member) => ({
        id: member.id,
        title: `${member.firstName} ${member.lastName}`,
        subtitle: `${member.function} · ${member.company}`,
        to: `/admin/membres?q=${encodeURIComponent(`${member.firstName} ${member.lastName}`)}`,
      }));

    const newsResults: SearchResult[] = news.items
      .filter((article) => matches(article.title, article.category, article.author))
      .slice(0, 3)
      .map((article) => ({
        id: article.id,
        title: article.title,
        subtitle: `${article.category} · ${article.status === "published" ? "Publié" : "Brouillon"}`,
        to: `/admin/actualites?q=${encodeURIComponent(article.title)}`,
      }));

    const eventResults: SearchResult[] = events.items
      .filter((event) => matches(event.title, event.location, event.city))
      .slice(0, 3)
      .map((event) => ({
        id: event.id,
        title: event.title,
        subtitle: `${formatDateShort(event.date)} · ${event.location}`,
        to: `/admin/evenements?q=${encodeURIComponent(event.title)}`,
      }));

    const partnerResults: SearchResult[] = partners.items
      .filter((partner) => matches(partner.name, partner.category, partner.description))
      .slice(0, 2)
      .map((partner) => ({
        id: partner.id,
        title: partner.name,
        subtitle: `${partner.category} · ${partner.active ? "Visible" : "Masqué"}`,
        to: `/admin/partenaires?q=${encodeURIComponent(partner.name)}`,
      }));

    return [
      { label: "Membres", icon: Users, results: memberResults },
      { label: "Actualités", icon: Newspaper, results: newsResults },
      { label: "Événements", icon: CalendarDays, results: eventResults },
      { label: "Partenaires", icon: Handshake, results: partnerResults },
    ].filter((group) => group.results.length > 0);
  }, [normalizedQuery, members.items, news.items, events.items, partners.items]);

  const firstResult = groups[0]?.results[0];

  function goToResult(to: string) {
    setSearchOpen(false);
    setQuery("");
    navigate(to);
  }

  function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" && firstResult) {
      event.preventDefault();
      goToResult(firstResult.to);
    }
  }

  async function handleLogout() {
    await logout();
    toast.success("Vous êtes déconnecté", "À bientôt sur l'espace administrateur AFSHCI.");
    navigate("/login");
  }

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 bg-white",
          !isDashboard && "border-b border-ink-100/80",
          isDashboard ? "shadow-[0_1px_0_rgba(42,11,59,0.025)]" : "",
        )}
      >
        <div
          className={cn(
            "flex items-center gap-3",
            isDashboard
              ? "min-h-[88px] py-4 pl-4 pr-4 sm:min-h-[100px] sm:py-0 sm:pl-6 sm:pr-4"
              : "h-[78px] px-4 sm:px-6 lg:px-8",
          )}
        >
          <button
            type="button"
            onClick={onOpenSidebar}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-ink-100 text-ink-600 transition hover:bg-ink-50 lg:hidden"
            aria-label="Ouvrir le menu"
          >
            <Menu className="h-[19px] w-[19px]" />
          </button>

          <div className="min-w-0 flex-1">
            {isDashboard ? (
              <>
                <h1 className="text-[24px] font-bold leading-tight tracking-[-0.025em] text-ink-900 sm:text-[30px]">
                  Bienvenue, {roleName}
                </h1>
                <p className="mt-1 text-[12.5px] font-medium text-ink-500 sm:text-[15px]">
                  Gestion du site web de l&apos;AFSHCI
                </p>
              </>
            ) : (
              <>
                <p className="hidden text-[9px] font-semibold uppercase tracking-[0.16em] text-ink-400 sm:block">
                  Administration
                </p>
                <h1 className="truncate text-[17px] font-semibold tracking-tight text-ink-900 sm:text-[19px]">
                  {title}
                </h1>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {!isDashboard ? (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="hidden h-11 w-11 items-center justify-center rounded-2xl border border-ink-100 bg-white text-ink-500 shadow-card transition hover:border-brand-200 hover:text-brand-700 sm:flex"
                aria-label="Rechercher dans l'interface"
              >
                <Search className="h-[18px] w-[18px]" />
              </button>
            ) : null}

            <div className="relative" ref={notificationsRef}>
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((current) => !current);
                  setProfileOpen(false);
                }}
                className={cn(
                  "relative flex h-11 w-11 items-center justify-center rounded-2xl border border-ink-100 bg-white text-ink-700 shadow-card transition hover:border-brand-200 hover:text-brand-800 sm:h-[52px] sm:w-[52px]",
                  notificationsOpen && "border-brand-200 text-brand-800",
                )}
                aria-label={`Notifications${pendingApplications.length ? `, ${pendingApplications.length} demandes en attente` : ""}`}
                aria-expanded={notificationsOpen}
              >
                <Bell className="h-[19px] w-[19px] stroke-[1.8]" />
                {pendingApplications.length > 0 ? (
                  <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white sm:right-3 sm:top-3" />
                ) : null}
              </button>

              {notificationsOpen ? (
                <div className="absolute right-0 top-full z-50 mt-3 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-raised animate-fade-up">
                  <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3.5">
                    <p className="text-[14px] font-semibold text-ink-900">Notifications</p>
                    <Badge tone="gold">{pendingApplications.length} à traiter</Badge>
                  </div>
                  <div className="max-h-[400px] overflow-y-auto">
                    {pendingApplications.length > 0 ? (
                      <div className="border-b border-ink-100 p-2">
                        <p className="px-2.5 pb-1 pt-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                          Demandes d&apos;adhésion
                        </p>
                        {pendingApplications.slice(0, 3).map((application) => (
                          <Link
                            key={application.id}
                            to="/admin/adhesions"
                            onClick={() => setNotificationsOpen(false)}
                            className="flex items-start gap-3 rounded-xl px-2.5 py-2.5 transition hover:bg-brand-50/70"
                          >
                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">
                              <UserPlus className="h-4 w-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-[12.5px] font-semibold text-ink-800">
                                {application.firstName} {application.lastName}
                              </span>
                              <span className="mt-0.5 block truncate text-[10.5px] text-ink-400">
                                {application.function} ·{" "}
                                {formatRelativeTime(application.submittedAt)}
                              </span>
                            </span>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <div className="border-b border-ink-100 px-4 py-5 text-center text-xs text-ink-400">
                        Aucune demande en attente.
                      </div>
                    )}

                    <div className="p-2">
                      <p className="px-2.5 pb-1 pt-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                        Prochains événements
                      </p>
                      {upcomingEvents.length > 0 ? (
                        upcomingEvents.map((event) => (
                          <Link
                            key={event.id}
                            to="/admin/evenements"
                            onClick={() => setNotificationsOpen(false)}
                            className="flex items-start gap-3 rounded-xl px-2.5 py-2.5 transition hover:bg-brand-50/70"
                          >
                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                              <CalendarDays className="h-4 w-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-[12.5px] font-semibold text-ink-800">
                                {event.title}
                              </span>
                              <span className="mt-0.5 block truncate text-[10.5px] text-ink-400">
                                {formatDateShort(event.date)} · {event.time.replace(":", " h ")}
                              </span>
                            </span>
                          </Link>
                        ))
                      ) : (
                        <p className="px-2.5 py-2 text-xs text-ink-400">
                          Aucun événement à venir.
                        </p>
                      )}
                    </div>
                  </div>
                  <Link
                    to="/admin/adhesions"
                    onClick={() => setNotificationsOpen(false)}
                    className="block border-t border-ink-100 bg-ink-50/60 px-4 py-3 text-center text-[11.5px] font-semibold text-brand-800 transition hover:bg-ink-100"
                  >
                    Voir toutes les demandes
                  </Link>
                </div>
              ) : null}
            </div>

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((current) => !current);
                  setNotificationsOpen(false);
                }}
                className={cn(
                  "flex items-center gap-2.5 rounded-2xl border border-ink-100 bg-white p-1.5 shadow-card transition hover:border-brand-200 sm:gap-3 sm:py-2 sm:pl-2 sm:pr-3.5",
                  profileOpen && "border-brand-200",
                )}
                aria-label="Menu du profil"
                aria-expanded={profileOpen}
              >
                <Avatar
                  firstName={user?.firstName ?? "Admin"}
                  lastName={user?.lastName ?? "AFSHCI"}
                  src={user?.avatar}
                  size="lg"
                  className="h-10 w-10 sm:h-11 sm:w-11"
                />
                <span className="hidden min-w-0 text-left sm:block">
                  <span className="block max-w-[142px] truncate text-[14px] font-semibold leading-5 text-ink-900">
                    {displayName}
                  </span>
                  <span className="block max-w-[142px] truncate text-[11.5px] leading-4 text-ink-400">
                    {roleName}
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    "mr-0.5 hidden h-4 w-4 text-ink-400 transition-transform sm:block",
                    profileOpen && "rotate-180",
                  )}
                />
              </button>

              {profileOpen ? (
                <div className="absolute right-0 top-full z-50 mt-3 w-[264px] overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-raised animate-fade-up">
                  <div className="border-b border-ink-100 px-4 py-4">
                    <p className="truncate text-[14px] font-semibold text-ink-900">{displayName}</p>
                    <p className="mt-0.5 truncate text-[11px] text-ink-400">{user?.email}</p>
                    <Badge tone="brand" className="mt-2.5">
                      {roleName}
                    </Badge>
                  </div>
                  <div className="p-1.5">
                    <NavLink
                      to="/admin/profil"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-xs font-medium text-ink-600 transition hover:bg-brand-50/70 hover:text-ink-900"
                    >
                      <UserRound className="h-4 w-4 text-ink-400" />
                      Mon profil
                    </NavLink>
                    {canView("settings") ? (
                      <NavLink
                        to="/admin/configuration"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-xs font-medium text-ink-600 transition hover:bg-brand-50/70 hover:text-ink-900"
                      >
                        <Settings className="h-4 w-4 text-ink-400" />
                        Configuration du site
                      </NavLink>
                    ) : null}
                  </div>
                  <div className="border-t border-ink-100 p-1.5">
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-xs font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Se déconnecter
                    </button>
                  </div>
                  <p className="border-t border-ink-100 bg-ink-50/60 px-4 py-2.5 text-[9px] text-ink-400">
                    Dernière connexion{" "}
                    {user?.lastLogin ? formatRelativeTime(user.lastLogin) : "—"}
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      {searchOpen ? (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center bg-brand-950/45 px-4 pt-[8vh] backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSearchOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Recherche globale"
        >
          <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/20 bg-white shadow-raised animate-scale-in">
            <div className="flex items-center gap-3 border-b border-ink-100 px-4 py-3.5">
              <Search className="h-5 w-5 shrink-0 text-ink-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Rechercher un membre, une actualité, un événement…"
                aria-label="Recherche globale"
                className="h-8 min-w-0 flex-1 bg-transparent text-[13px] text-ink-900 outline-none placeholder:text-ink-400"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
                aria-label="Fermer la recherche"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[62vh] overflow-y-auto p-2">
              {normalizedQuery.length < 2 ? (
                <div className="p-1">
                  <p className="px-2.5 pb-1.5 pt-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                    Accès rapides
                  </p>
                  {visibleQuickLinks.map((link) => {
                    const Icon = link.icon;
                    return (
                      <button
                        key={link.to}
                        type="button"
                        onClick={() => goToResult(link.to)}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-xs font-medium text-ink-600 transition hover:bg-brand-50/70 hover:text-ink-900"
                      >
                        <Icon className="h-4 w-4 text-ink-400" />
                        {link.label}
                      </button>
                    );
                  })}
                  <p className="px-2.5 pb-1 pt-3 text-[10px] text-ink-400">
                    Astuce : utilisez Ctrl + K pour ouvrir la recherche.
                  </p>
                </div>
              ) : groups.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <Search className="mx-auto h-5 w-5 text-ink-300" />
                  <p className="mt-2 text-xs font-semibold text-ink-700">Aucun résultat</p>
                  <p className="mt-0.5 text-[11px] text-ink-400">
                    Essayez un nom, un titre d&apos;actualité ou un événement.
                  </p>
                </div>
              ) : (
                groups.map((group) => {
                  const Icon = group.icon;
                  return (
                    <div key={group.label} className="py-1">
                      <p className="flex items-center gap-1.5 px-2.5 pb-1 pt-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                        <Icon className="h-3 w-3" />
                        {group.label}
                      </p>
                      {group.results.map((result) => (
                        <button
                          key={`${group.label}-${result.id}`}
                          type="button"
                          onClick={() => goToResult(result.to)}
                          className="block w-full rounded-xl px-2.5 py-2.5 text-left transition hover:bg-brand-50/70"
                        >
                          <span className="block truncate text-xs font-semibold text-ink-800">
                            {result.title}
                          </span>
                          <span className="mt-0.5 block truncate text-[10px] text-ink-400">
                            {result.subtitle}
                          </span>
                        </button>
                      ))}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
