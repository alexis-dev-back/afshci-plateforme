import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LayoutList,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import type { EventItem, EventStatus } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { SearchInput } from "@/components/ui/SearchInput";
import { Input, Select, Textarea } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { Pagination } from "@/components/ui/Pagination";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { EmptyState } from "@/components/ui/EmptyState";
import { useApp } from "@/context/DataContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import { useSimulatedLoading } from "@/hooks/useUi";
import { useSearchParams } from "react-router-dom";
import { cn } from "@/lib/cn";
import {
  buildCalendarDays,
  formatDateShort,
  formatDateWithWeekday,
  formatMonthYear,
  isSameDay,
  toDateInput,
} from "@/lib/format";
import { eventStatusMeta } from "@/lib/labels";

const PAGE_SIZE = 6;
const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

const statusOptions: Array<{ value: EventStatus; label: string }> = [
  { value: "upcoming", label: "À venir" },
  { value: "ongoing", label: "En cours" },
  { value: "completed", label: "Terminé" },
  { value: "cancelled", label: "Annulé" },
];

const statusChipClasses: Record<EventStatus, string> = {
  upcoming: "border-brand-100 bg-brand-50 text-brand-800",
  ongoing: "border-emerald-100 bg-emerald-50 text-emerald-800",
  completed: "border-ink-200 bg-ink-100 text-ink-600",
  cancelled: "border-red-100 bg-red-50 text-red-700 line-through",
};

interface EventFormState {
  title: string;
  description: string;
  poster: string;
  date: string;
  time: string;
  location: string;
  city: string;
  status: EventStatus;
  capacity: string;
}

type EventFormErrors = Partial<Record<keyof EventFormState, string>>;

function emptyEventForm(date?: string): EventFormState {
  return {
    title: "",
    description: "",
    poster: "",
    date: date ?? new Date().toISOString().slice(0, 10),
    time: "09:00",
    location: "",
    city: "Abidjan",
    status: "upcoming",
    capacity: "50",
  };
}

function sortEvents(events: EventItem[]): EventItem[] {
  const priority: Record<EventStatus, number> = {
    ongoing: 0,
    upcoming: 1,
    completed: 2,
    cancelled: 3,
  };
  return [...events].sort((a, b) => {
    if (priority[a.status] !== priority[b.status]) {
      return priority[a.status] - priority[b.status];
    }
    const comparison = `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`);
    return a.status === "upcoming" || a.status === "ongoing" ? comparison : -comparison;
  });
}

export function EventsPage() {
  const { events, logActivity } = useApp();
  const confirm = useConfirm();
  const toast = useToast();
  const loading = useSimulatedLoading();
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setView] = useState<"list" | "calendar">("list");
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [monthCursor, setMonthCursor] = useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [modalOpen, setModalOpen] = useState(() => searchParams.get("action") === "nouveau");
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [form, setForm] = useState<EventFormState>(() => emptyEventForm());
  const [errors, setErrors] = useState<EventFormErrors>({});

  useEffect(() => {
    if (searchParams.has("action") || searchParams.has("q")) {
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      next.delete("q");
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return sortEvents(
      events.items.filter((event) => {
        const matchesSearch =
          !query ||
          `${event.title} ${event.location} ${event.city} ${event.description}`
            .toLowerCase()
            .includes(query);
        const matchesStatus = !statusFilter || event.status === statusFilter;
        return matchesSearch && matchesStatus;
      }),
    );
  }, [events.items, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const upcomingCount = events.items.filter(
    (event) => event.status === "upcoming" || event.status === "ongoing",
  ).length;
  const calendarDays = buildCalendarDays(monthCursor.getFullYear(), monthCursor.getMonth());
  const today = new Date();

  const eventsByDate = useMemo(() => {
    const map = new Map<string, EventItem[]>();
    filtered.forEach((event) => {
      const list = map.get(event.date) ?? [];
      list.push(event);
      map.set(event.date, list);
    });
    map.forEach((list) => list.sort((a, b) => a.time.localeCompare(b.time)));
    return map;
  }, [filtered]);

  function openCreate(date?: string) {
    setEditing(null);
    setForm(emptyEventForm(date));
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(event: EventItem) {
    setEditing(event);
    setForm({
      title: event.title,
      description: event.description,
      poster: event.poster,
      date: toDateInput(event.date),
      time: event.time,
      location: event.location,
      city: event.city,
      status: event.status,
      capacity: String(event.capacity),
    });
    setErrors({});
    setSelected(null);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
  }

  function save() {
    const nextErrors: EventFormErrors = {};
    if (form.title.trim().length < 5) nextErrors.title = "Le titre doit contenir au moins 5 caractères.";
    if (form.description.trim().length < 10)
      nextErrors.description = "Ajoutez une description d'au moins 10 caractères.";
    if (!form.date) nextErrors.date = "Sélectionnez une date.";
    if (!form.time) nextErrors.time = "Indiquez une heure.";
    if (!form.location.trim()) nextErrors.location = "Indiquez le lieu.";
    if (!form.city.trim()) nextErrors.city = "Indiquez la ville.";
    const capacity = Number(form.capacity);
    if (!form.capacity || Number.isNaN(capacity) || capacity <= 0)
      nextErrors.capacity = "La capacité doit être supérieure à 0.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez les champs signalés avant d'enregistrer.");
      return;
    }

    if (editing) {
      events.update(editing.id, {
        title: form.title.trim(),
        description: form.description.trim(),
        poster: form.poster,
        date: form.date,
        time: form.time,
        location: form.location.trim(),
        city: form.city.trim(),
        status: form.status,
        capacity,
      });
      logActivity(`Modification de l'événement « ${form.title.trim()} »`, "Événements");
      toast.success("Événement mis à jour", "Les informations ont été enregistrées.");
    } else {
      events.create({
        title: form.title.trim(),
        description: form.description.trim(),
        poster: form.poster,
        date: form.date,
        time: form.time,
        location: form.location.trim(),
        city: form.city.trim(),
        status: form.status,
        capacity,
        registered: 0,
        createdAt: new Date().toISOString(),
      });
      logActivity(`Création de l'événement « ${form.title.trim()} »`, "Événements");
      toast.success("Événement créé", "Le nouvel événement a été ajouté à l'agenda.");
    }
    closeModal();
    setPage(1);
  }

  async function removeEvent(event: EventItem) {
    const accepted = await confirm({
      title: "Supprimer cet événement ?",
      message: (
        <>
          L'événement <strong>« {event.title} »</strong> sera supprimé du calendrier et de la liste.
          Cette action ne peut pas être annulée.
        </>
      ),
      confirmLabel: "Supprimer",
      destructive: true,
    });
    if (!accepted) return;
    events.remove(event.id);
    setSelected(null);
    logActivity(`Suppression de l'événement « ${event.title} »`, "Événements");
    toast.success("Événement supprimé", "L'événement a été retiré de l'agenda.");
  }

  function navigateMonth(offset: number) {
    setMonthCursor((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Événements"
        description={`${events.items.length} événements · ${upcomingCount} à venir. Organisez les rendez-vous de l'association et suivez les inscriptions.`}
        actions={
          <>
            <Tabs
              items={[
                { value: "list", label: "Liste", icon: LayoutList },
                { value: "calendar", label: "Calendrier", icon: CalendarDays },
              ]}
              value={view}
              onChange={setView}
              variant="pills"
              className="hidden sm:flex"
            />
            <Button variant="gold" onClick={() => openCreate()}>
              <Plus className="h-4 w-4" />
              Nouvel événement
            </Button>
          </>
        }
      />

      <div className="flex sm:hidden">
        <Tabs
          items={[
            { value: "list", label: "Liste", icon: LayoutList },
            { value: "calendar", label: "Calendrier", icon: CalendarDays },
          ]}
          value={view}
          onChange={setView}
          variant="pills"
          className="w-full"
        />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Rechercher un événement, un lieu…"
            className="sm:max-w-sm"
          />
          <div className="flex flex-1 items-center gap-2 sm:justify-end">
            <Select
              aria-label="Filtrer par statut"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              options={[
                { value: "", label: "Tous les statuts" },
                ...statusOptions,
              ]}
              className="w-full sm:w-[170px]"
            />
            <Badge tone="slate" className="hidden shrink-0 sm:inline-flex">
              {filtered.length} résultat{filtered.length > 1 ? "s" : ""}
            </Badge>
          </div>
        </div>

        {view === "list" ? (
          loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex gap-3">
                  <div className="h-16 w-24 animate-pulse rounded-lg bg-ink-100" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-ink-100" />
                    <div className="h-2 w-1/4 animate-pulse rounded bg-ink-100" />
                    <div className="h-2 w-1/2 animate-pulse rounded bg-ink-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="Aucun événement trouvé"
              description="Modifiez vos filtres ou créez un nouvel événement pour alimenter votre agenda."
              action={
                <Button variant="outline" size="sm" onClick={() => openCreate()}>
                  <Plus className="h-3.5 w-3.5" />
                  Créer un événement
                </Button>
              }
              compact
              className="m-5"
            />
          ) : (
            <>
              <div className="divide-y divide-ink-100">
                {rows.map((event) => {
                  const meta = eventStatusMeta[event.status];
                  const rate = event.capacity
                    ? Math.min(100, Math.round((event.registered / event.capacity) * 100))
                    : 0;
                  return (
                    <div
                      key={event.id}
                      className="flex flex-col gap-3 p-4 transition hover:bg-ink-50/40 sm:flex-row sm:items-center sm:px-5"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        {event.poster ? (
                          <img
                            src={event.poster}
                            alt=""
                            className="h-16 w-24 shrink-0 rounded-lg object-cover ring-1 ring-black/5 sm:h-14 sm:w-20"
                          />
                        ) : (
                          <span className="flex h-16 w-24 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-300 sm:h-14 sm:w-20">
                            <CalendarDays className="h-5 w-5" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setSelected(event)}
                            className="block max-w-full truncate text-left text-[13px] font-medium text-ink-900 transition hover:text-brand-700"
                          >
                            {event.title}
                          </button>
                          <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px] text-ink-500">
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="h-3 w-3 text-ink-300" />
                              {formatDateShort(event.date)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock3 className="h-3 w-3 text-ink-300" />
                              {event.time.replace(":", " h ")}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-ink-300" />
                              {event.location}, {event.city}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-4 pl-[92px] sm:pl-0">
                        <Badge tone={meta.tone} dot>
                          {meta.label}
                        </Badge>
                        <div className="min-w-[100px]">
                          <div className="flex items-center justify-between gap-2 text-[10px] text-ink-500">
                            <span className="inline-flex items-center gap-1">
                              <Users className="h-3 w-3 text-ink-300" />
                              {event.registered}/{event.capacity}
                            </span>
                            <span className="font-medium text-ink-600">{rate} %</span>
                          </div>
                          <div className="mt-1 h-1 overflow-hidden rounded-full bg-ink-100">
                            <div
                              className={cn(
                                "h-full rounded-full",
                                event.status === "cancelled" ? "bg-ink-300" : "bg-brand-500",
                              )}
                              style={{ width: `${rate}%` }}
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => openEdit(event)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-brand-50 hover:text-brand-700"
                            aria-label={`Modifier ${event.title}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void removeEvent(event)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-red-50 hover:text-red-600"
                            aria-label={`Supprimer ${event.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <Pagination
                page={safePage}
                pageSize={PAGE_SIZE}
                totalItems={filtered.length}
                onPageChange={setPage}
                itemLabel="événements"
              />
            </>
          )
        ) : (
          <div className="p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigateMonth(-1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink-200 text-ink-500 transition hover:bg-ink-50"
                  aria-label="Mois précédent"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateMonth(1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink-200 text-ink-500 transition hover:bg-ink-50"
                  aria-label="Mois suivant"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <h2 className="ml-1 text-sm font-semibold capitalize text-ink-900">
                  {formatMonthYear(monthCursor)}
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const current = new Date();
                    setMonthCursor(new Date(current.getFullYear(), current.getMonth(), 1));
                  }}
                >
                  Aujourd'hui
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {statusOptions.map((option) => (
                  <span key={option.value} className="inline-flex items-center gap-1.5 text-[10px] text-ink-500">
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        option.value === "upcoming" && "bg-brand-500",
                        option.value === "ongoing" && "bg-emerald-500",
                        option.value === "completed" && "bg-ink-400",
                        option.value === "cancelled" && "bg-red-500",
                      )}
                    />
                    {option.label}
                  </span>
                ))}
              </div>
            </div>

            <p className="mb-2 text-[10px] text-ink-400 lg:hidden">
              Faites défiler le calendrier horizontalement.
            </p>
            <div className="overflow-x-auto rounded-lg border border-ink-200">
              <div className="min-w-[700px]">
                <div className="grid grid-cols-7 border-b border-ink-200 bg-ink-50/60">
                  {WEEKDAYS.map((day) => (
                    <div
                      key={day}
                      className="px-2 py-2 text-center text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-400"
                    >
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7">
                  {calendarDays.map((day, index) => {
                    const key = toDateInput(day);
                    const dayEvents = eventsByDate.get(key) ?? [];
                    const isCurrentMonth = day.getMonth() === monthCursor.getMonth();
                    const isToday = isSameDay(day, today);
                    return (
                      <div
                        key={key}
                        className={cn(
                          "group relative min-h-[108px] border-b border-r border-ink-100 p-1.5",
                          index % 7 === 6 && "border-r-0",
                          !isCurrentMonth && "bg-ink-50/40",
                          index >= 35 && "border-b-0",
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={cn(
                              "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-medium",
                              isToday
                                ? "bg-brand-900 text-white"
                                : isCurrentMonth
                                  ? "text-ink-700"
                                  : "text-ink-300",
                            )}
                          >
                            {day.getDate()}
                          </span>
                          <button
                            type="button"
                            onClick={() => openCreate(key)}
                            className="flex h-5 w-5 items-center justify-center rounded text-ink-300 opacity-0 transition hover:bg-brand-50 hover:text-brand-700 group-hover:opacity-100 focus:opacity-100"
                            aria-label={`Créer un événement le ${formatDateShort(day)}`}
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="mt-1 space-y-1">
                          {dayEvents.slice(0, 2).map((event) => (
                            <button
                              key={event.id}
                              type="button"
                              onClick={() => setSelected(event)}
                              className={cn(
                                "block w-full truncate rounded border px-1.5 py-1 text-left text-[9px] font-medium transition hover:brightness-95",
                                statusChipClasses[event.status],
                              )}
                              title={`${event.time} — ${event.title}`}
                            >
                              <span className="mr-1 tabular-nums opacity-70">{event.time}</span>
                              {event.title}
                            </button>
                          ))}
                          {dayEvents.length > 2 ? (
                            <button
                              type="button"
                              className="w-full rounded px-1 text-left text-[9px] font-medium text-brand-700 hover:underline"
                              onClick={() => {
                                setSearch("");
                                setStatusFilter("");
                              }}
                            >
                              + {dayEvents.length - 2} autre{dayEvents.length - 2 > 1 ? "s" : ""}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        size="xl"
        title={editing ? "Modifier l'événement" : "Nouvel événement"}
        description="Les informations seront reprises dans l'agenda public de l'association."
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>
              Annuler
            </Button>
            <Button variant="gold" onClick={save}>
              {editing ? "Enregistrer les modifications" : "Créer l'événement"}
            </Button>
          </>
        }
      >
        <div className="grid gap-5 md:grid-cols-[1.5fr_1fr]">
          <div className="space-y-4">
            <Input
              label="Titre de l'événement"
              required
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              error={errors.title}
              placeholder="Ex. Petit-déjeuner networking — Femmes de l'hôtellerie"
              maxLength={140}
            />
            <Textarea
              label="Description"
              required
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
              error={errors.description}
              placeholder="Présentez le programme, le public visé et les informations utiles."
              className="min-h-[170px]"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Date"
                type="date"
                required
                value={form.date}
                onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
                error={errors.date}
              />
              <Input
                label="Heure"
                type="time"
                required
                value={form.time}
                onChange={(event) => setForm((current) => ({ ...current, time: event.target.value }))}
                error={errors.time}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Lieu"
                required
                value={form.location}
                onChange={(event) =>
                  setForm((current) => ({ ...current, location: event.target.value }))
                }
                error={errors.location}
                placeholder="Hôtel Baobab Plateau"
              />
              <Input
                label="Ville"
                required
                value={form.city}
                onChange={(event) => setForm((current) => ({ ...current, city: event.target.value }))}
                error={errors.city}
                placeholder="Abidjan"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Capacité"
                type="number"
                min={1}
                required
                value={form.capacity}
                onChange={(event) =>
                  setForm((current) => ({ ...current, capacity: event.target.value }))
                }
                error={errors.capacity}
              />
              <Select
                label="Statut"
                value={form.status}
                onChange={(event) =>
                  setForm((current) => ({ ...current, status: event.target.value as EventStatus }))
                }
                options={statusOptions}
              />
            </div>
          </div>
          <div className="space-y-4">
            <ImageUpload
              label="Affiche de l'événement"
              value={form.poster}
              onChange={(value) => setForm((current) => ({ ...current, poster: value }))}
              hint="Format portrait ou paysage, 8 Mo maximum."
            />
            <div className="rounded-lg border border-ink-100 bg-ink-50/60 p-3.5">
              <p className="text-[11px] font-medium text-ink-700">Inscriptions</p>
              <p className="mt-1 text-[10.5px] leading-5 text-ink-500">
                Le suivi des inscriptions est simulé dans cette maquette. La capacité permet
                d'afficher un indicateur de remplissage.
              </p>
              {editing ? (
                <p className="mt-2 text-[10.5px] text-ink-500">
                  Actuellement : <strong>{editing.registered}</strong> inscrits sur{" "}
                  <strong>{editing.capacity}</strong> places.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        size="lg"
        title={selected?.title ?? "Détail de l'événement"}
        description={selected ? formatDateWithWeekday(selected.date) : undefined}
        footer={
          selected ? (
            <>
              <Button
                variant="dangerSoft"
                onClick={() => void removeEvent(selected)}
                className="mr-auto"
              >
                <Trash2 className="h-4 w-4" />
                Supprimer
              </Button>
              <Button variant="outline" onClick={() => setSelected(null)}>
                Fermer
              </Button>
              <Button onClick={() => openEdit(selected)}>
                <Pencil className="h-4 w-4" />
                Modifier
              </Button>
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-4">
            {selected.poster ? (
              <img
                src={selected.poster}
                alt=""
                className="h-56 w-full rounded-lg object-cover ring-1 ring-black/5"
              />
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={eventStatusMeta[selected.status].tone} dot>
                {eventStatusMeta[selected.status].label}
              </Badge>
              <Badge tone="slate">
                <Users className="h-3 w-3" />
                {selected.registered} / {selected.capacity} inscrits
              </Badge>
            </div>
            <p className="text-sm leading-6 text-ink-600">{selected.description}</p>
            <div className="grid gap-3 rounded-lg border border-ink-100 bg-ink-50/50 p-4 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <CalendarDays className="mt-0.5 h-4 w-4 text-ink-400" />
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-ink-400">Date</p>
                  <p className="mt-0.5 text-xs text-ink-700">{formatDateShort(selected.date)}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock3 className="mt-0.5 h-4 w-4 text-ink-400" />
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-ink-400">Horaire</p>
                  <p className="mt-0.5 text-xs text-ink-700">{selected.time.replace(":", " h ")}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 sm:col-span-2">
                <MapPin className="mt-0.5 h-4 w-4 text-ink-400" />
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-ink-400">Lieu</p>
                  <p className="mt-0.5 text-xs text-ink-700">
                    {selected.location}, {selected.city}
                  </p>
                </div>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-[10px] text-ink-500">
                <span>Taux de remplissage</span>
                <span className="font-medium">
                  {Math.min(100, Math.round((selected.registered / selected.capacity) * 100))} %
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100">
                <div
                  className="h-full rounded-full bg-brand-500"
                  style={{
                    width: `${Math.min(100, Math.round((selected.registered / selected.capacity) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
