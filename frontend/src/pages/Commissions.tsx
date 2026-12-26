import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  Network,
  Pencil,
  Plus,
  SearchX,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import type { Commission } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select, Input, Textarea } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { Toggle } from "@/components/ui/Toggle";
import { EmptyState } from "@/components/ui/EmptyState";
import { useApp } from "@/context/DataContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

const colorStyles: Record<Commission["color"], { border: string; icon: string; bar: string; soft: string }> = {
  brand: { border: "border-t-brand-600", icon: "bg-brand-50 text-brand-700", bar: "bg-brand-600", soft: "bg-brand-50/60" },
  gold: { border: "border-t-gold-500", icon: "bg-gold-50 text-gold-700", bar: "bg-gold-500", soft: "bg-gold-50/60" },
  emerald: { border: "border-t-emerald-500", icon: "bg-emerald-50 text-emerald-700", bar: "bg-emerald-500", soft: "bg-emerald-50/60" },
  sky: { border: "border-t-sky-500", icon: "bg-sky-50 text-sky-700", bar: "bg-sky-500", soft: "bg-sky-50/60" },
};

interface CommissionFormState {
  name: string;
  description: string;
  president: string;
  membersCount: string;
  status: Commission["status"];
  color: Commission["color"];
}

function emptyForm(): CommissionFormState {
  return {
    name: "",
    description: "",
    president: "",
    membersCount: "5",
    status: "active",
    color: "brand",
  };
}

export function CommissionsPage() {
  const { commissions, members, logActivity } = useApp();
  const confirm = useConfirm();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Commission | null>(null);
  const [form, setForm] = useState<CommissionFormState>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof CommissionFormState, string>>>({});
  const [detail, setDetail] = useState<Commission | null>(null);

  const totalMembers = commissions.items.reduce((sum, item) => sum + item.membersCount, 0);
  const activeCount = commissions.items.filter((item) => item.status === "active").length;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...commissions.items]
      .filter((item) => {
        const matchesSearch =
          !query || `${item.name} ${item.description} ${item.president}`.toLowerCase().includes(query);
        const matchesStatus = !statusFilter || item.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => (a.status === b.status ? a.name.localeCompare(b.name, "fr") : a.status === "active" ? -1 : 1));
  }, [commissions.items, search, statusFilter]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm());
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(item: Commission) {
    setEditing(item);
    setForm({
      name: item.name,
      description: item.description,
      president: item.president,
      membersCount: String(item.membersCount),
      status: item.status,
      color: item.color,
    });
    setErrors({});
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
  }

  function save() {
    const nextErrors: Partial<Record<keyof CommissionFormState, string>> = {};
    if (form.name.trim().length < 3) nextErrors.name = "Indiquez le nom de la commission.";
    if (form.description.trim().length < 20) nextErrors.description = "Décrivez les missions de la commission.";
    if (form.president.trim().length < 3) nextErrors.president = "Indiquez le nom de la présidente.";
    const count = Number(form.membersCount);
    if (!Number.isFinite(count) || count < 1) nextErrors.membersCount = "Indiquez un effectif d'au moins 1.";
    if (commissions.items.some((item) => item.name.toLowerCase() === form.name.trim().toLowerCase() && item.id !== editing?.id))
      nextErrors.name = "Une commission porte déjà ce nom.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez les champs signalés.");
      return;
    }
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      president: form.president.trim(),
      membersCount: count,
      status: form.status,
      color: form.color,
    };
    if (editing) {
      commissions.update(editing.id, payload);
      logActivity(`Modification de la commission « ${payload.name} »`, "Membres");
      toast.success("Commission mise à jour", "Les informations ont été enregistrées.");
    } else {
      commissions.create(payload);
      logActivity(`Création de la commission « ${payload.name} »`, "Membres");
      toast.success("Commission créée", "Elle est désormais visible dans l'organisation.");
    }
    closeModal();
  }

  function toggleStatus(item: Commission) {
    commissions.update(item.id, { status: item.status === "active" ? "inactive" : "active" });
    logActivity(
      `${item.status === "active" ? "Suspension" : "Réactivation"} de la commission « ${item.name} »`,
      "Membres",
    );
    toast.success(
      item.status === "active" ? "Commission suspendue" : "Commission réactivée",
      item.status === "active"
        ? "Elle n'est plus présentée comme active sur le site."
        : "Elle reprend son activité normale.",
    );
  }

  async function remove(item: Commission) {
    const accepted = await confirm({
      title: "Supprimer cette commission ?",
      message: (
        <>
          La commission <strong>« {item.name} »</strong> sera définitivement supprimée. Les membres
          rattachés à l&apos;association ne seront pas affectés.
        </>
      ),
      confirmLabel: "Supprimer",
      destructive: true,
    });
    if (!accepted) return;
    commissions.remove(item.id);
    logActivity(`Suppression de la commission « ${item.name} »`, "Membres");
    toast.success("Commission supprimée", "La commission a été retirée de l'organisation.");
  }

  const linkedMembers = useMemo(() => members.items.filter((member) => member.status === "active").slice(0, 5), [members.items]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Commissions"
        description="Présentez les commissions permanentes de l'association, leurs présidences et leurs effectifs."
        actions={
          <Button variant="gold" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nouvelle commission
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Commissions", value: commissions.items.length, helper: "Organisation permanente", icon: Network, tone: "bg-brand-50 text-brand-700" },
          { label: "Actives", value: activeCount, helper: `${commissions.items.length - activeCount} suspendue(s)`, icon: Users, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Membres engagés", value: totalMembers, helper: "Effectifs cumulés", icon: UserRound, tone: "bg-gold-50 text-gold-700" },
          { label: "Présidences", value: commissions.items.length, helper: "Une présidente par commission", icon: UserRound, tone: "bg-sky-50 text-sky-700" },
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

      <Card>
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Rechercher une commission, une présidente…"
            className="sm:max-w-sm"
          />
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            <Select
              aria-label="Filtrer par statut"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              options={[
                { value: "", label: "Toutes les commissions" },
                { value: "active", label: "Actives" },
                { value: "inactive", label: "Suspendues" },
              ]}
              className="w-full sm:w-[190px]"
            />
            {search || statusFilter ? (
              <Button
                variant="ghost"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("");
                }}
              >
                <SearchX className="h-4 w-4" />
                Réinitialiser
              </Button>
            ) : null}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Network}
            title="Aucune commission trouvée"
            description="Modifiez vos filtres ou créez une nouvelle commission."
            action={
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-3.5 w-3.5" /> Nouvelle commission
              </Button>
            }
            compact
            className="m-5"
          />
        ) : (
          <div className="grid gap-4 p-4 md:grid-cols-2">
            {filtered.map((item) => {
              const style = colorStyles[item.color];
              return (
                <article key={item.id} className={cn("flex flex-col rounded-xl border border-t-[3px] border-ink-200/80 bg-white p-4 transition hover:shadow-card", style.border)}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", style.icon)}>
                        <Network className="h-[18px] w-[18px]" />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-[13.5px] font-semibold text-ink-900">{item.name}</h3>
                          <Badge tone={item.status === "active" ? "emerald" : "slate"} dot>
                            {item.status === "active" ? "Active" : "Suspendue"}
                          </Badge>
                        </div>
                        <p className="mt-1 flex items-center gap-1.5 text-[10px] text-ink-400">
                          <UserRound className="h-3 w-3" />
                          Présidence : <span className="font-medium text-ink-600">{item.president}</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-0.5">
                      <button type="button" onClick={() => setDetail(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700" aria-label={`Voir ${item.name}`}><Eye className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => openEdit(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700" aria-label={`Modifier ${item.name}`}><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => void remove(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-red-50 hover:text-red-600" aria-label={`Supprimer ${item.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>

                  <p className="mt-3 flex-1 text-[11px] leading-5 text-ink-500 line-clamp-3">{item.description}</p>

                  <div className="mt-3">
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="text-ink-500">{item.membersCount} membres</span>
                      <span className="font-medium text-ink-400">{Math.min(100, Math.round((item.membersCount / 10) * 100))} % de l&apos;effectif cible</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100">
                      <div className={cn("h-full rounded-full", style.bar)} style={{ width: `${Math.min(100, (item.membersCount / 10) * 100)}%` }} />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink-100 pt-3">
                    <span className="text-[10px] text-ink-400">Commission active</span>
                    <Toggle
                      checked={item.status === "active"}
                      onChange={() => toggleStatus(item)}
                      label={item.status === "active" ? "Suspendre la commission" : "Réactiver la commission"}
                      size="sm"
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        size="lg"
        title={editing ? "Modifier la commission" : "Nouvelle commission"}
        description="Les commissions structurent l'action de l'association et sont présentées sur la page Gouvernance."
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>Annuler</Button>
            <Button variant="gold" onClick={save}>{editing ? "Enregistrer" : "Créer la commission"}</Button>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-4">
            <Input
              label="Nom de la commission"
              required
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              error={errors.name}
              placeholder="Formation & Carrières"
            />
            <Input
              label="Présidente"
              required
              value={form.president}
              onChange={(event) => setForm((current) => ({ ...current, president: event.target.value }))}
              error={errors.president}
              placeholder="Mariam Ouattara"
              hint="Indiquez le prénom et le nom de la présidente de commission."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Nombre de membres"
                type="number"
                min={1}
                required
                value={form.membersCount}
                onChange={(event) => setForm((current) => ({ ...current, membersCount: event.target.value }))}
                error={errors.membersCount}
              />
              <Select
                label="Statut"
                value={form.status}
                onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as Commission["status"] }))}
                options={[
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Suspendue" },
                ]}
              />
            </div>
          </div>
          <div className="space-y-4">
            <Textarea
              label="Missions et description"
              required
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              error={errors.description}
              className="min-h-[150px]"
              placeholder="Décrivez le rôle de la commission, ses activités et sa contribution au projet associatif."
            />
            <div>
              <p className="text-[13px] font-medium text-ink-700">Couleur d&apos;identification</p>
              <div className="mt-2 flex gap-2">
                {(["brand", "gold", "emerald", "sky"] as const).map((color) => {
                  const style = colorStyles[color];
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setForm((current) => ({ ...current, color }))}
                      aria-label={`Couleur ${color}`}
                      aria-pressed={form.color === color}
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-lg border-2 bg-white transition",
                        form.color === color ? "border-brand-900" : "border-transparent hover:border-ink-200",
                      )}
                    >
                      <span className={cn("h-5 w-5 rounded-full", style.bar)} />
                    </button>
                  );
                })}
              </div>
            </div>
            <div className={cn("rounded-lg border border-ink-100 p-3.5", colorStyles[form.color].soft)}>
              <p className="text-[11px] font-medium text-ink-700">Aperçu</p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className={cn("flex h-7 w-7 items-center justify-center rounded-md", colorStyles[form.color].icon)}>
                  <Network className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold text-ink-800">{form.name || "Nom de la commission"}</p>
                  <p className="text-[9px] text-ink-400">{form.president || "Présidente"} · {form.membersCount || 0} membres</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        size="lg"
        title={detail ? `Commission ${detail.name}` : "Commission"}
        description="Vue d'ensemble de la commission et de sa composition indicative."
        footer={
          <>
            <Button variant="outline" onClick={() => setDetail(null)}>Fermer</Button>
            <Link to="/admin/membres">
              <Button variant="gold">
                Voir les membres
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </>
        }
      >
        {detail ? (
          <div className="space-y-4">
            <div className={cn("rounded-xl border border-ink-100 p-4", colorStyles[detail.color].soft)}>
              <div className="flex items-center gap-2">
                <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", colorStyles[detail.color].icon)}>
                  <Network className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-ink-900">{detail.name}</p>
                  <p className="text-[10px] text-ink-500">Présidence : {detail.president}</p>
                </div>
                <Badge tone={detail.status === "active" ? "emerald" : "slate"} dot className="ml-auto">
                  {detail.status === "active" ? "Active" : "Suspendue"}
                </Badge>
              </div>
              <p className="mt-3 text-[11.5px] leading-6 text-ink-600">{detail.description}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-ink-100 p-3.5">
                <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">Effectif</p>
                <p className="mt-1 text-xl font-semibold text-ink-900">{detail.membersCount}</p>
                <p className="text-[10px] text-ink-400">membres engagés</p>
              </div>
              <div className="rounded-lg border border-ink-100 p-3.5">
                <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">Présidence</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <Avatar firstName={detail.president.split(" ")[0] ?? ""} lastName={detail.president.split(" ").slice(1).join(" ")} size="sm" />
                  <p className="text-[11px] font-medium text-ink-700">{detail.president}</p>
                </div>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold text-ink-800">Composition indicative</p>
              <p className="mt-0.5 text-[9.5px] text-ink-400">
                Exemples de membres actives susceptibles de participer à cette commission.
              </p>
              <ul className="mt-2 divide-y divide-ink-100 rounded-lg border border-ink-100">
                {linkedMembers.map((member) => (
                  <li key={member.id} className="flex items-center gap-2.5 px-3 py-2">
                    <Avatar firstName={member.firstName} lastName={member.lastName} src={member.avatar} size="xs" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-medium text-ink-800">{member.firstName} {member.lastName}</p>
                      <p className="truncate text-[9px] text-ink-400">{member.function} · {member.company}</p>
                    </div>
                    <Badge tone="brand">{member.membershipType.replace("Membre ", "")}</Badge>
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-[9px] italic text-ink-400">
                La composition réelle sera gérée dans une version ultérieure de l&apos;interface.
              </p>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
