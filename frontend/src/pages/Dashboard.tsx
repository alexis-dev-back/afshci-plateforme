import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Handshake,
  Image as ImageIcon,
  LogIn,
  Mail,
  MapPin,
  Newspaper,
  Settings2,
  UserPlus,
  UserRound,
  Users,
  Eye,
} from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { VisitsChart } from "@/components/charts/VisitsChart";
import { useApp } from "@/context/DataContext";
import { seedAudience, seedVisitSummary } from "@/data/seed";
import { cn } from "@/lib/cn";
import { formatDate, formatRelativeTime } from "@/lib/format";
import { eventStatusMeta } from "@/lib/labels";
import type { ActivityModule } from "@/types";

interface ActivityMeta {
  icon: typeof Newspaper;
  iconClass: string;
  badgeClass: string;
  badgeLabel: string;
}

const activityMeta: Record<ActivityModule, ActivityMeta> = {
  Adhésions: {
    icon: UserPlus,
    iconClass: "bg-[#F4E9FA] text-[#82318E]",
    badgeClass: "bg-[#FCF2DE] text-[#9A6521]",
    badgeLabel: "À traiter",
  },
  Contenus: {
    icon: Newspaper,
    iconClass: "bg-[#F4E9FA] text-[#82318E]",
    badgeClass: "bg-[#E7F6EC] text-[#2F7D4D]",
    badgeLabel: "Publié",
  },
  Événements: {
    icon: CalendarDays,
    iconClass: "bg-[#F4E9FA] text-[#82318E]",
    badgeClass: "bg-[#E7F6EC] text-[#2F7D4D]",
    badgeLabel: "Mis à jour",
  },
  Membres: {
    icon: UserRound,
    iconClass: "bg-[#F4E9FA] text-[#82318E]",
    badgeClass: "bg-[#F2E4FA] text-[#82318E]",
    badgeLabel: "Membre",
  },
  Partenaires: {
    icon: Handshake,
    iconClass: "bg-gold-50 text-gold-600",
    badgeClass: "bg-gold-50 text-gold-700",
    badgeLabel: "Partenaire",
  },
  Médias: {
    icon: ImageIcon,
    iconClass: "bg-[#F4E9FA] text-[#82318E]",
    badgeClass: "bg-[#F2E4FA] text-[#82318E]",
    badgeLabel: "Média",
  },
  Communication: {
    icon: Mail,
    iconClass: "bg-[#F4E9FA] text-[#82318E]",
    badgeClass: "bg-[#F2E4FA] text-[#82318E]",
    badgeLabel: "Communication",
  },
  Paramètres: {
    icon: Settings2,
    iconClass: "bg-ink-100 text-ink-600",
    badgeClass: "bg-ink-100 text-ink-600",
    badgeLabel: "Paramètres",
  },
  Connexion: {
    icon: LogIn,
    iconClass: "bg-ink-100 text-ink-500",
    badgeClass: "bg-ink-100 text-ink-600",
    badgeLabel: "Connexion",
  },
};

function dashboardTimeAgo(value: string): string {
  const elapsed = Date.now() - new Date(value).getTime();
  if (Number.isNaN(elapsed) || elapsed < 0) return formatRelativeTime(value).toLowerCase();
  if (elapsed < 60_000) return "à l'instant";
  if (elapsed < 3_600_000) return `il y a ${Math.floor(elapsed / 60_000)} min`;
  if (elapsed < 86_400_000) return `il y a ${Math.floor(elapsed / 3_600_000)} h`;
  return formatRelativeTime(value).toLowerCase();
}

const quickActions = [
  {
    label: "Publier une actualité",
    icon: Newspaper,
    to: "/admin/actualites?action=nouveau",
  },
  {
    label: "Créer un événement",
    icon: CalendarDays,
    to: "/admin/evenements?action=nouveau",
  },
  {
    label: "Ajouter un membre",
    icon: UserPlus,
    to: "/admin/membres?action=nouveau",
  },
  {
    label: "Importer des médias",
    icon: ImageIcon,
    to: "/admin/galerie?action=importer",
  },
];

export function DashboardPage() {
  const { members, events, news, partners, activities } = useApp();
  const [range, setRange] = useState<"30" | "7">("30");

  const newMembersThisMonth = useMemo(() => {
    const threshold = new Date();
    threshold.setDate(threshold.getDate() - 30);
    return members.items.filter(
      (member) => new Date(`${member.joinDate}T23:59:59`).getTime() >= threshold.getTime(),
    ).length;
  }, [members.items]);

  const upcomingEvents = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return events.items
      .filter(
        (event) =>
          (event.status === "upcoming" || event.status === "ongoing") &&
          new Date(`${event.date}T23:59:59`).getTime() >= today.getTime(),
      )
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  }, [events.items]);

  const recentActivities = useMemo(
    () =>
      activities.items
        .filter((activity) => activity.module !== "Connexion")
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 4),
    [activities.items],
  );

  const publishedThisMonth = useMemo(() => {
    const threshold = new Date();
    threshold.setDate(threshold.getDate() - 30);
    return news.items.filter(
      (article) =>
        article.status === "published" &&
        new Date(article.publishedAt).getTime() >= threshold.getTime(),
    ).length;
  }, [news.items]);

  const visitTotal = seedVisitSummary.visits;
  const visitTrend = seedVisitSummary.trend;

  const chartData = range === "30" ? seedAudience : seedAudience.slice(-7);
  const labelIndexes =
    range === "30" ? [0, 4, 9, 14, 19, 24, 29] : chartData.map((_, index) => index);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 min-[1650px]:grid-cols-5">
        <StatCard
          label="Membres"
          value={members.items.length}
          helper={`+${newMembersThisMonth} ce mois`}
          helperTone="positive"
          icon={Users}
          tone="brand"
          to="/admin/membres"
        />
        <StatCard
          label="Événements"
          value={events.items.length}
          helper={`+${upcomingEvents.length} à venir`}
          helperTone="positive"
          icon={CalendarDays}
          tone="gold"
          to="/admin/evenements"
        />
        <StatCard
          label="Actualités"
          value={news.items.length}
          helper={`+${publishedThisMonth} ce mois`}
          helperTone="positive"
          icon={Newspaper}
          tone="brand"
          to="/admin/actualites"
        />
        <StatCard
          label="Partenaires"
          value={partners.items.length}
          helper="Aucun changement"
          helperTone="neutral"
          icon={Handshake}
          tone="gold"
          to="/admin/partenaires"
        />
        <StatCard
          label="Visites du site"
          value={visitTotal}
          helper={`+${visitTrend} % (30 jours)`}
          helperTone="positive"
          icon={Eye}
          tone="brand"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,1fr)]">
        <section className="flex min-h-[289px] flex-col rounded-2xl border border-ink-100 bg-white p-4 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[21px] font-bold tracking-[-0.025em] text-ink-900">
              Audience du site
            </h2>
            <div className="relative">
              <select
                value={range}
                onChange={(event) => setRange(event.target.value as "30" | "7")}
                aria-label="Période d'audience"
                className="h-8 appearance-none rounded-lg border border-ink-200 bg-white pl-3 pr-8 text-[12.5px] font-medium text-ink-600 outline-none transition hover:border-brand-200 focus:ring-2 focus:ring-brand-200"
              >
                <option value="30">30 derniers jours</option>
                <option value="7">7 derniers jours</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
            </div>
          </div>
          <div className="mt-2.5 flex-1">
            <VisitsChart data={chartData} labelIndexes={labelIndexes} />
          </div>
        </section>

        <section className="flex min-h-[289px] flex-col rounded-2xl border border-ink-100 bg-white p-4 shadow-card">
          <h2 className="text-[21px] font-bold tracking-[-0.025em] text-ink-900">
            Actions rapides
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.label}
                  to={action.to}
                  className="group flex h-[60px] items-center gap-3 rounded-lg bg-[#F2E4FA] px-4 transition hover:bg-[#EAD6F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
                >
                  <Icon className="h-[22px] w-[22px] shrink-0 text-brand-800 transition group-hover:scale-105" />
                  <span className="text-[14px] font-medium leading-[1.3] text-ink-800">
                    {action.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className="flex min-h-[333px] flex-col rounded-2xl border border-ink-100 bg-white p-4 shadow-card">
          <h2 className="text-[21px] font-bold tracking-[-0.025em] text-ink-900">
            Dernières activités
          </h2>
          <ul className="mt-3 flex-1 divide-y divide-ink-50">
            {recentActivities.map((activity) => {
              const meta = activityMeta[activity.module];
              const Icon = meta.icon;
              const details = activity.details
                ? activity.details
                : `Par ${activity.user}`;
              return (
                <li key={activity.id} className="flex items-center gap-4 py-2">
                  <span
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
                      meta.iconClass,
                    )}
                  >
                    <Icon className="h-5 w-5 stroke-[1.8]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold text-ink-900">
                      {activity.action}
                    </span>
                    <span className="mt-0.5 block truncate text-[12px] text-ink-500">
                      {details} — {dashboardTimeAgo(activity.date)}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-3 py-1 text-[11.5px] font-semibold leading-4",
                      meta.badgeClass,
                    )}
                  >
                    {meta.badgeLabel}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="flex min-h-[333px] flex-col rounded-2xl border border-ink-100 bg-white p-4 shadow-card">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[21px] font-bold tracking-[-0.025em] text-ink-900">
              Prochains événements
            </h2>
            <Link
              to="/admin/evenements"
              className="group inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-700 transition hover:text-brand-900"
            >
              Voir tout
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
          <div className="mt-3 flex flex-1 flex-col divide-y divide-ink-50">
            {upcomingEvents.slice(0, 2).map((event) => {
              const meta = eventStatusMeta[event.status];
              const eventPlace =
                event.location === event.city
                  ? event.city
                  : `${event.location}, ${event.city}`;
              return (
                <Link
                  key={event.id}
                  to="/admin/evenements"
                  className="group flex flex-1 items-start gap-4 py-3 first:pt-0 last:pb-0"
                >
                  <img
                    src={event.poster || "/images/evenement-conference.jpg"}
                    alt=""
                    className="h-[88px] w-[126px] shrink-0 rounded-lg object-cover sm:h-[100px] sm:w-[160px]"
                  />
                  <span className="flex min-w-0 flex-1 flex-col justify-between self-stretch py-0.5">
                    <span className="block">
                      <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink-500">
                        <CalendarDays className="h-[15px] w-[15px]" />
                        {formatDate(event.date)}
                      </span>
                      <span className="mt-1 block text-[14.5px] font-bold leading-[1.3] text-ink-900 line-clamp-2">
                        {event.title}
                      </span>
                    </span>
                    <span className="mt-2 flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1 text-[12.5px] text-ink-500">
                        <MapPin className="h-[15px] w-[15px] shrink-0" />
                        <span className="truncate">{eventPlace}</span>
                      </span>
                      <span className="shrink-0 rounded-md border border-brand-200 bg-white px-2 py-0.5 text-[11.5px] font-semibold leading-5 text-brand-700 shadow-[0_1px_2px_rgba(43,11,59,0.04)]">
                        {meta.label}
                      </span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
