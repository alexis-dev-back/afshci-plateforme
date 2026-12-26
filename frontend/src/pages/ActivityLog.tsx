import { useMemo, useState } from "react";
import {
  Activity as ActivityIcon,
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  SearchX,
  ShieldAlert,
  Users,
} from "lucide-react";
import type { Activity, ActivityModule } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type TableColumn } from "@/components/ui/DataTable";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { useApp } from "@/context/DataContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import {
  downloadCsv,
  formatDateTime,
  formatNumber,
  formatRelativeTime,
} from "@/lib/format";
import { activityResultMeta } from "@/lib/labels";

const PAGE_SIZE = 10;

const moduleTone: Record<ActivityModule, string> = {
  Contenus: "bg-brand-50 text-brand-700",
  Événements: "bg-amber-50 text-amber-700",
  Membres: "bg-emerald-50 text-emerald-700",
  Adhésions: "bg-gold-50 text-gold-700",
  Partenaires: "bg-sky-50 text-sky-700",
  Médias: "bg-indigo-50 text-indigo-700",
  Communication: "bg-rose-50 text-rose-700",
  Paramètres: "bg-ink-100 text-ink-600",
  Connexion: "bg-slate-100 text-slate-600",
};

const modules: ActivityModule[] = [
  "Contenus",
  "Événements",
  "Membres",
  "Adhésions",
  "Partenaires",
  "Médias",
  "Communication",
  "Paramètres",
  "Connexion",
];

export function ActivityLogPage() {
  const { activities, logActivity } = useApp();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");
  const [resultFilter, setResultFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState("30");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<Activity | null>(null);

  const sorted = useMemo(
    () => [...activities.items].sort((a, b) => b.date.localeCompare(a.date)),
    [activities.items],
  );

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayCount = sorted.filter((activity) => activity.date.slice(0, 10) === todayKey).length;
  const failureCount = sorted.filter((activity) => activity.result === "failure").length;
  const uniqueUsers = new Set(sorted.map((activity) => activity.user)).size;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const now = new Date();
    const limit = periodFilter === "all" ? null : new Date(now.getTime() - Number(periodFilter) * 86400000);
    return sorted.filter((activity) => {
      const matchesSearch =
        !query ||
        `${activity.user} ${activity.action} ${activity.module} ${activity.details ?? ""}`
          .toLowerCase()
          .includes(query);
      const matchesModule = !moduleFilter || activity.module === moduleFilter;
      const matchesResult = !resultFilter || activity.result === resultFilter;
      const inPeriod = !limit || new Date(activity.date) >= limit;
      return matchesSearch && matchesModule && matchesResult && inPeriod;
    });
  }, [sorted, search, moduleFilter, resultFilter, periodFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const filtersActive = Boolean(search || moduleFilter || resultFilter || periodFilter !== "30");

  function resetFilters() {
    setSearch("");
    setModuleFilter("");
    setResultFilter("");
    setPeriodFilter("30");
    setPage(1);
  }

  function exportLog() {
    downloadCsv("afshci-journal-activites.csv", [
      ["Date", "Utilisateur", "Action", "Module", "Résultat", "Détail"],
      ...filtered.map((activity) => [
        formatDateTime(activity.date),
        activity.user,
        activity.action,
        activity.module,
        activity.result === "success" ? "Succès" : "Échec",
        activity.details ?? "",
      ]),
    ]);
    logActivity("Export du journal des activités", "Paramètres");
    toast.success("Journal exporté", "Le fichier CSV a été téléchargé.");
  }

  const columns: Array<TableColumn<Activity>> = [
    {
      key: "date",
      header: "Date",
      render: (activity) => (
        <div className="whitespace-nowrap">
          <p className="text-[11px] font-medium text-ink-800">{formatDateTime(activity.date)}</p>
          <p className="mt-0.5 text-[9.5px] text-ink-400">{formatRelativeTime(activity.date)}</p>
        </div>
      ),
    },
    {
      key: "user",
      header: "Utilisateur",
      render: (activity) => <span className="text-[11.5px] text-ink-700">{activity.user}</span>,
    },
    {
      key: "action",
      header: "Action",
      render: (activity) => (
        <p className="max-w-[380px] text-[11.5px] leading-5 text-ink-700 line-clamp-2">{activity.action}</p>
      ),
    },
    {
      key: "module",
      header: "Module",
      render: (activity) => (
        <span className={cn("inline-flex rounded-md px-2 py-0.5 text-[10px] font-medium", moduleTone[activity.module])}>
          {activity.module}
        </span>
      ),
    },
    {
      key: "result",
      header: "Résultat",
      render: (activity) => {
        const meta = activityResultMeta[activity.result];
        return <Badge tone={meta.tone} dot>{meta.label}</Badge>;
      },
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (activity) => (
        <button
          type="button"
          onClick={() => setDetail(activity)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700"
          aria-label="Voir le détail de l'activité"
        >
          <Eye className="h-3.5 w-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Journal des activités"
        description="Consultez l'historique des actions réalisées dans l'interface : contenus, membres, communication et paramètres."
        actions={
          <Button variant="outline" onClick={exportLog}>
            <Download className="h-4 w-4" />
            Exporter le journal
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Entrées au total", value: sorted.length, helper: "Historique local", icon: FileText, tone: "bg-brand-50 text-brand-700" },
          { label: "Activités aujourd'hui", value: todayCount, helper: "Depuis minuit", icon: ActivityIcon, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Utilisateurs actifs", value: uniqueUsers, helper: "Auteurs d'actions", icon: Users, tone: "bg-sky-50 text-sky-700" },
          { label: "Échecs enregistrés", value: failureCount, helper: "À surveiller", icon: AlertTriangle, tone: "bg-rose-50 text-rose-700" },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="flex items-center gap-3.5 p-4">
              <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", stat.tone)}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-xl font-semibold leading-none tracking-tight text-ink-900">{formatNumber(stat.value)}</p>
                <p className="mt-1 text-[11.5px] font-medium text-ink-600">{stat.label}</p>
                <p className="mt-0.5 text-[10px] text-ink-400">{stat.helper}</p>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-brand-100 bg-brand-50/60 px-3.5 py-2.5 text-[10.5px] leading-5 text-brand-800">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Le journal est conservé dans la base de données sécurisée de l&apos;AFSHCI et partagé entre
          les administrateurs autorisés.
        </span>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Rechercher une action, un utilisateur…"
            className="xl:max-w-xs"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex xl:ml-auto">
            <Select
              aria-label="Filtrer par module"
              value={moduleFilter}
              onChange={(event) => {
                setModuleFilter(event.target.value);
                setPage(1);
              }}
              options={[
                { value: "", label: "Tous les modules" },
                ...modules.map((module) => ({ value: module, label: module })),
              ]}
              className="w-full sm:w-[170px]"
            />
            <Select
              aria-label="Filtrer par résultat"
              value={resultFilter}
              onChange={(event) => {
                setResultFilter(event.target.value);
                setPage(1);
              }}
              options={[
                { value: "", label: "Tous les résultats" },
                { value: "success", label: "Succès" },
                { value: "failure", label: "Échecs" },
              ]}
              className="w-full sm:w-[150px]"
            />
            <Select
              aria-label="Filtrer par période"
              value={periodFilter}
              onChange={(event) => {
                setPeriodFilter(event.target.value);
                setPage(1);
              }}
              options={[
                { value: "1", label: "Dernières 24 h" },
                { value: "7", label: "7 derniers jours" },
                { value: "30", label: "30 derniers jours" },
                { value: "all", label: "Tout l'historique" },
              ]}
              className="w-full sm:w-[170px]"
            />
            {filtersActive ? (
              <Button variant="ghost" onClick={resetFilters} className="col-span-2 sm:col-auto">
                <SearchX className="h-4 w-4" />
                Réinitialiser
              </Button>
            ) : null}
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={rows}
          emptyTitle="Aucune activité trouvée"
          emptyDescription="Aucune entrée ne correspond à ces filtres. Élargissez la période ou réinitialisez la recherche."
          emptyAction={
            <Button variant="outline" size="sm" onClick={resetFilters}>
              Réinitialiser les filtres
            </Button>
          }
          mobileRender={(activity) => (
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11.5px] leading-5 text-ink-800">{activity.action}</p>
                  <p className="mt-0.5 text-[9.5px] text-ink-400">{activity.user} · {formatRelativeTime(activity.date)}</p>
                </div>
                <Badge tone={activityResultMeta[activity.result].tone} dot>
                  {activityResultMeta[activity.result].label}
                </Badge>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className={cn("inline-flex rounded-md px-2 py-0.5 text-[9.5px] font-medium", moduleTone[activity.module])}>
                  {activity.module}
                </span>
                <button type="button" onClick={() => setDetail(activity)} className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[10px] font-medium text-brand-700 hover:bg-brand-50">
                  <Eye className="h-3 w-3" /> Détail
                </button>
              </div>
            </div>
          )}
        />
        <Pagination
          page={safePage}
          pageSize={PAGE_SIZE}
          totalItems={filtered.length}
          onPageChange={setPage}
          itemLabel="activités"
        />
      </Card>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        size="md"
        title="Détail de l'activité"
        description="Information complète telle qu'enregistrée dans le journal."
        footer={<Button variant="outline" onClick={() => setDetail(null)}>Fermer</Button>}
      >
        {detail ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-ink-100 bg-ink-50/50 p-3.5">
              <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", detail.result === "success" ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600")}>
                {detail.result === "success" ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
              </span>
              <div>
                <p className="text-[12.5px] font-medium leading-5 text-ink-800">{detail.action}</p>
                <p className="mt-0.5 text-[10px] text-ink-400">{formatDateTime(detail.date)}</p>
              </div>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">Utilisateur</dt>
                <dd className="mt-0.5 text-[12px] text-ink-800">{detail.user}</dd>
              </div>
              <div>
                <dt className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">Module</dt>
                <dd className="mt-1">
                  <span className={cn("inline-flex rounded-md px-2 py-0.5 text-[10px] font-medium", moduleTone[detail.module])}>
                    {detail.module}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">Résultat</dt>
                <dd className="mt-1">
                  <Badge tone={activityResultMeta[detail.result].tone} dot>
                    {activityResultMeta[detail.result].label}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">Date exacte</dt>
                <dd className="mt-0.5 text-[12px] text-ink-800">{new Date(detail.date).toLocaleString("fr-FR")}</dd>
              </div>
            </dl>
            <div className="rounded-lg border border-ink-100 p-3.5">
              <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">Contexte</p>
              <p className="mt-1 text-[11.5px] leading-5 text-ink-600">
                {detail.details || "Aucun détail complémentaire n'a été enregistré pour cette action."}
              </p>
            </div>
            <p className="text-[9.5px] leading-4 text-ink-400">
              Identifiant de l&apos;entrée : <span className="font-mono">{detail.id}</span> · Journal
              d&apos;activité AFSHCI.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
