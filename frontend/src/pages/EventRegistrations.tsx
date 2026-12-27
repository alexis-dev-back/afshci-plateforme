import { useMemo, useState } from "react";
import { CalendarDays, SearchX, Users, UserRoundCheck } from "lucide-react";
import type { EventRegistration, EventRegistrationStatus } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Form";
import { useApp } from "@/context/DataContext";
import { useToast } from "@/context/ToastContext";
import { ApiError, api } from "@/services/api";
import { formatDateShort } from "@/lib/format";

const statusLabels: Record<EventRegistrationStatus, string> = {
  registered: "Inscrit",
  attended: "Présent",
  cancelled: "Annulé",
};
const statusTones: Record<EventRegistrationStatus, "brand" | "emerald" | "slate"> = {
  registered: "brand",
  attended: "emerald",
  cancelled: "slate",
};
const statusOptions = Object.entries(statusLabels).map(([value, label]) => ({ value, label }));

export function EventRegistrationsPage() {
  const { eventRegistrations, events, refreshData } = useApp();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr");
    return eventRegistrations.items
      .filter((registration) => {
        const matchesQuery = !query ||
          `${registration.firstName} ${registration.lastName} ${registration.email} ${registration.phone} ${registration.memberName}`
            .toLocaleLowerCase("fr").includes(query);
        const matchesEvent = !eventFilter || registration.eventId === eventFilter;
        const matchesStatus = !statusFilter || registration.status === statusFilter;
        return matchesQuery && matchesEvent && matchesStatus;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [eventRegistrations.items, search, eventFilter, statusFilter]);

  const activeCount = eventRegistrations.items.filter((item) => item.status !== "cancelled").length;
  const attendedCount = eventRegistrations.items.filter((item) => item.status === "attended").length;

  async function changeStatus(id: string, status: EventRegistrationStatus) {
    setSavingId(id);
    try {
      await api.updateRecord<EventRegistration>("event-registrations", id, { status });
      await refreshData();
      toast.success("Inscription mise à jour", `Nouveau statut : ${statusLabels[status].toLocaleLowerCase("fr")}.`);
    } catch (error) {
      toast.error("Mise à jour impossible", error instanceof ApiError ? error.message : "Le serveur a refusé cette modification.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Inscriptions aux événements"
        description="Consultez les personnes inscrites, retrouvez les membres associés et suivez leur présence."
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Users className="h-5 w-5" /></span><div><p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Inscriptions actives</p><p className="mt-1 text-lg font-semibold text-ink-900">{activeCount}</p></div></Card>
        <Card className="flex items-center gap-3 p-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><UserRoundCheck className="h-5 w-5" /></span><div><p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Présences confirmées</p><p className="mt-1 text-lg font-semibold text-ink-900">{attendedCount}</p></div></Card>
        <Card className="flex items-center gap-3 p-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><CalendarDays className="h-5 w-5" /></span><div><p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Événements suivis</p><p className="mt-1 text-lg font-semibold text-ink-900">{new Set(eventRegistrations.items.map((item) => item.eventId)).size}</p></div></Card>
      </div>
      <Card>
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Rechercher une personne, un e-mail…" className="xl:max-w-sm" />
          <div className="grid flex-1 grid-cols-2 gap-2 sm:flex sm:justify-end">
            <Select aria-label="Filtrer par événement" value={eventFilter} onChange={(event) => setEventFilter(event.target.value)} options={[{ value: "", label: "Tous les événements" }, ...events.items.map((item) => ({ value: item.id, label: item.title }))]} className="w-full sm:max-w-[260px]" />
            <Select aria-label="Filtrer par statut" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} options={[{ value: "", label: "Tous les statuts" }, ...statusOptions]} className="w-full sm:w-[150px]" />
            {search || eventFilter || statusFilter ? <Button variant="ghost" onClick={() => { setSearch(""); setEventFilter(""); setStatusFilter(""); }} className="col-span-2 sm:col-auto"><SearchX className="h-4 w-4" />Réinitialiser</Button> : null}
          </div>
        </div>
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <CalendarDays className="mx-auto h-8 w-8 text-ink-300" />
            <p className="mt-3 text-sm font-medium text-ink-700">Aucune inscription trouvée</p>
            <p className="mt-1 text-xs text-ink-400">Les inscriptions effectuées sur le site apparaîtront ici.</p>
          </div>
        ) : (
          <div className="divide-y divide-ink-100">
            {filtered.map((registration) => (
              <div key={registration.id} className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:px-5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink-900">{registration.firstName} {registration.lastName}</p>
                  <p className="mt-0.5 truncate text-[11px] text-ink-500">{registration.email}{registration.phone ? ` · ${registration.phone}` : ""}</p>
                  <p className="mt-1 truncate text-[10px] text-ink-400">{registration.memberId ? `Membre : ${registration.memberName}` : "Personne externe / membre non rapproché"}</p>
                </div>
                <div className="min-w-0 flex-1 lg:max-w-[360px]">
                  <p className="truncate text-[11px] font-medium text-ink-700">{registration.eventTitle}</p>
                  <p className="mt-1 text-[10px] text-ink-400">Inscription reçue le {formatDateShort(registration.createdAt)}</p>
                </div>
                <div className="flex items-center justify-between gap-3 lg:min-w-[210px] lg:justify-end">
                  <Badge tone={statusTones[registration.status]} dot>{statusLabels[registration.status]}</Badge>
                  <Select aria-label={`Statut de ${registration.firstName} ${registration.lastName}`} value={registration.status} disabled={savingId === registration.id} onChange={(event) => void changeStatus(registration.id, event.target.value as EventRegistrationStatus)} options={statusOptions} className="w-[140px]" />
                </div>
              </div>
            ))}
          </div>
        )}
        {filtered.length ? <p className="border-t border-ink-100 px-4 py-3 text-[10px] text-ink-400">{filtered.length} inscription{filtered.length > 1 ? "s" : ""} affichée{filtered.length > 1 ? "s" : ""}. Les inscriptions publiques nécessitent un consentement.</p> : null}
      </Card>
    </div>
  );
}
