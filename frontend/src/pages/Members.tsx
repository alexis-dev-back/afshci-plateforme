import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Download,
  Eye,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  SearchX,
  Building2,
  UserCheck,
  UserX,
} from "lucide-react";
import type { EntityStatus, Member, MembershipType } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select, Input, Textarea } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { DataTable, type TableColumn } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Pagination } from "@/components/ui/Pagination";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { useApp } from "@/context/DataContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import { useSimulatedLoading } from "@/hooks/useUi";
import { cn } from "@/lib/cn";
import {
  downloadCsv,
  formatDate,
  formatDateShort,
  isValidEmail,
  toDateInput,
} from "@/lib/format";
import {
  memberStatusMeta,
  membershipTypes,
  type Tone,
} from "@/lib/labels";

const PAGE_SIZE = 8;

const membershipTone: Record<MembershipType, Tone> = {
  "Membre fondatrice": "gold",
  "Membre active": "brand",
  "Membre honoraire": "slate",
  "Membre bienfaitrice": "emerald",
};

interface MemberFormState {
  firstName: string;
  lastName: string;
  function: string;
  company: string;
  phone: string;
  email: string;
  joinDate: string;
  status: EntityStatus;
  membershipType: MembershipType;
  city: string;
  bio: string;
  avatar: string;
  publicProfile: boolean;
}

type MemberErrors = Partial<Record<keyof MemberFormState, string>>;

function emptyMemberForm(): MemberFormState {
  return {
    firstName: "",
    lastName: "",
    function: "",
    company: "",
    phone: "",
    email: "",
    joinDate: new Date().toISOString().slice(0, 10),
    status: "active",
    membershipType: "Membre active",
    city: "Abidjan",
    bio: "",
    avatar: "",
    publicProfile: false,
  };
}

function toForm(member: Member): MemberFormState {
  return {
    firstName: member.firstName,
    lastName: member.lastName,
    function: member.function,
    company: member.company,
    phone: member.phone,
    email: member.email,
    joinDate: toDateInput(member.joinDate),
    status: member.status,
    membershipType: member.membershipType,
    city: member.city,
    bio: member.bio,
    avatar: member.avatar ?? "",
    publicProfile: member.publicProfile ?? false,
  };
}

export function MembersPage() {
  const { members, logActivity } = useApp();
  const confirm = useConfirm();
  const toast = useToast();
  const loading = useSimulatedLoading();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(() => searchParams.get("action") === "nouveau");
  const [editing, setEditing] = useState<Member | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<MemberFormState>(emptyMemberForm);
  const [errors, setErrors] = useState<MemberErrors>({});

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
    return [...members.items]
      .filter((member) => {
        const matchesSearch =
          !query ||
          `${member.firstName} ${member.lastName} ${member.function} ${member.company} ${member.email} ${member.phone} ${member.city}`
            .toLowerCase()
            .includes(query);
        const matchesStatus = !statusFilter || member.status === statusFilter;
        const matchesType = !typeFilter || member.membershipType === typeFilter;
        return matchesSearch && matchesStatus && matchesType;
      })
      .sort((a, b) => `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, "fr"));
  }, [members.items, search, statusFilter, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const filtersActive = Boolean(search || statusFilter || typeFilter);
  const activeCount = members.items.filter((member) => member.status === "active").length;
  const selectedMember = selectedId ? members.items.find((member) => member.id === selectedId) ?? null : null;

  function openCreate() {
    setEditing(null);
    setForm(emptyMemberForm());
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(member: Member) {
    setEditing(member);
    setForm(toForm(member));
    setErrors({});
    setSelectedId(null);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
  }

  function save() {
    const nextErrors: MemberErrors = {};
    if (form.firstName.trim().length < 2) nextErrors.firstName = "Indiquez un prénom.";
    if (form.lastName.trim().length < 2) nextErrors.lastName = "Indiquez un nom.";
    if (!form.function.trim()) nextErrors.function = "Indiquez la fonction.";
    if (!form.company.trim()) nextErrors.company = "Indiquez l'établissement.";
    if (!form.phone.trim()) nextErrors.phone = "Indiquez un numéro de téléphone.";
    if (!form.email.trim() || !isValidEmail(form.email))
      nextErrors.email = "Saisissez une adresse e-mail valide.";
    if (!form.joinDate) nextErrors.joinDate = "Sélectionnez la date d'adhésion.";
    if (!form.city.trim()) nextErrors.city = "Indiquez la ville.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez les champs signalés avant d'enregistrer.");
      return;
    }

    const duplicateEmail = members.items.find(
      (member) =>
        member.email.toLowerCase() === form.email.trim().toLowerCase() && member.id !== editing?.id,
    );
    if (duplicateEmail) {
      setErrors((current) => ({ ...current, email: "Cette adresse e-mail est déjà utilisée." }));
      toast.error("Adresse e-mail déjà utilisée", "Un autre membre possède cette adresse.");
      return;
    }

    const payload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      function: form.function.trim(),
      company: form.company.trim(),
      phone: form.phone.trim(),
      email: form.email.trim().toLowerCase(),
      joinDate: form.joinDate,
      status: form.status,
      membershipType: form.membershipType,
      city: form.city.trim(),
      bio: form.bio.trim(),
      avatar: form.avatar || undefined,
      publicProfile: form.publicProfile,
    };

    if (editing) {
      members.update(editing.id, payload);
      logActivity(`Modification de la fiche de ${payload.firstName} ${payload.lastName}`, "Membres");
      toast.success("Fiche mise à jour", "Les informations du membre ont été enregistrées.");
    } else {
      members.create(payload);
      logActivity(`Ajout de la membre ${payload.firstName} ${payload.lastName}`, "Membres");
      toast.success("Membre ajouté", "La nouvelle adhérente apparaît désormais dans la liste.");
    }
    closeModal();
    setPage(1);
  }

  async function toggleStatus(member: Member) {
    const nextStatus: EntityStatus = member.status === "active" ? "inactive" : "active";
    if (nextStatus === "inactive") {
      const accepted = await confirm({
        title: "Désactiver ce membre ?",
        message: (
          <>
            La fiche de <strong>{member.firstName} {member.lastName}</strong> restera conservée, mais
            le membre sera marqué comme inactif et ne pourra plus être considéré comme adhérent à
            jour.
          </>
        ),
        confirmLabel: "Désactiver",
        destructive: true,
      });
      if (!accepted) return;
    }
    members.update(member.id, { status: nextStatus });
    logActivity(
      `${nextStatus === "active" ? "Réactivation" : "Désactivation"} de la membre ${member.firstName} ${member.lastName}`,
      "Membres",
    );
    toast.success(
      nextStatus === "active" ? "Membre réactivé" : "Membre désactivé",
      nextStatus === "active"
        ? "Le membre est de nouveau actif."
        : "Le membre a été marqué comme inactif.",
    );
  }

  function exportMembers() {
    const exportRows = filtered.length > 0 ? filtered : members.items;
    downloadCsv(
      `afshci-membres-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        [
          "Prénom",
          "Nom",
          "Fonction",
          "Établissement",
          "Téléphone",
          "E-mail",
          "Ville",
          "Type d'adhésion",
          "Date d'adhésion",
          "Statut",
        ],
        ...exportRows.map((member) => [
          member.firstName,
          member.lastName,
          member.function,
          member.company,
          member.phone,
          member.email,
          member.city,
          member.membershipType,
          formatDateShort(member.joinDate),
          member.status === "active" ? "Active" : "Inactive",
        ]),
      ],
    );
    logActivity(
      `Export de la liste des membres (${exportRows.length} enregistrements)`,
      "Membres",
    );
    toast.success("Liste exportée", `${exportRows.length} membres ont été exportés au format CSV.`);
  }

  const columns: Array<TableColumn<Member>> = [
    {
      key: "member",
      header: "Membre",
      render: (member) => (
        <button
          type="button"
          onClick={() => setSelectedId(member.id)}
          className="flex min-w-[190px] items-center gap-3 text-left"
        >
          <Avatar
            firstName={member.firstName}
            lastName={member.lastName}
            src={member.avatar}
            size="md"
            status={member.status}
          />
          <span className="min-w-0">
            <span className="block truncate text-[12.5px] font-medium text-ink-900">
              {member.firstName} {member.lastName}
            </span>
            <span className="mt-0.5 flex items-center gap-1 text-[10px] text-ink-400">
              <MapPin className="h-3 w-3" />
              {member.city}
            </span>
          </span>
        </button>
      ),
    },
    {
      key: "company",
      header: "Fonction & établissement",
      render: (member) => (
        <div className="max-w-[210px]">
          <p className="truncate text-[11.5px] font-medium text-ink-700">{member.function}</p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[10.5px] text-ink-400">
            <Building2 className="h-3 w-3 shrink-0" />
            {member.company}
          </p>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contact",
      render: (member) => (
        <div className="space-y-0.5">
          <p className="flex items-center gap-1.5 text-[10.5px] text-ink-600">
            <Phone className="h-3 w-3 text-ink-300" />
            {member.phone}
          </p>
          <p className="flex items-center gap-1.5 text-[10.5px] text-ink-500">
            <Mail className="h-3 w-3 text-ink-300" />
            <span className="max-w-[160px] truncate">{member.email}</span>
          </p>
        </div>
      ),
    },
    {
      key: "membership",
      header: "Adhésion",
      render: (member) => (
        <div>
          <Badge tone={membershipTone[member.membershipType]}>{member.membershipType}</Badge>
          <p className="mt-1 text-[10px] text-ink-400">Depuis le {formatDateShort(member.joinDate)}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Statut",
      render: (member) => {
        const meta = memberStatusMeta[member.status];
        return (
          <Badge tone={meta.tone} dot>
            {meta.label}
          </Badge>
        );
      },
    },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      className: "text-right",
      render: (member) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setSelectedId(member.id)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
            aria-label={`Consulter la fiche de ${member.firstName} ${member.lastName}`}
            title="Consulter la fiche"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => openEdit(member)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-brand-50 hover:text-brand-700"
            aria-label={`Modifier ${member.firstName} ${member.lastName}`}
            title="Modifier"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void toggleStatus(member)}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 transition",
              member.status === "active"
                ? "hover:bg-amber-50 hover:text-amber-700"
                : "hover:bg-emerald-50 hover:text-emerald-700",
            )}
            aria-label={member.status === "active" ? "Désactiver" : "Réactiver"}
            title={member.status === "active" ? "Désactiver" : "Réactiver"}
          >
            {member.status === "active" ? (
              <UserX className="h-3.5 w-3.5" />
            ) : (
              <UserCheck className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Membres"
        description={`${members.items.length} adhérentes enregistrées · ${activeCount} actives. Gérez les fiches, les statuts et les informations de contact.`}
        actions={
          <>
            <Button variant="outline" onClick={exportMembers}>
              <Download className="h-4 w-4" />
              Exporter la liste
            </Button>
            <Button variant="gold" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Ajouter un membre
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Rechercher un nom, un établissement…"
            className="xl:max-w-sm"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-1 sm:justify-end">
            <Select
              aria-label="Filtrer par statut"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              options={[
                { value: "", label: "Tous les statuts" },
                { value: "active", label: "Actives" },
                { value: "inactive", label: "Inactives" },
              ]}
              className="w-full sm:w-[150px]"
            />
            <Select
              aria-label="Filtrer par type d'adhésion"
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value);
                setPage(1);
              }}
              options={[
                { value: "", label: "Tous les types" },
                ...membershipTypes.map((type) => ({ value: type, label: type })),
              ]}
              className="w-full sm:w-[180px]"
            />
            {filtersActive ? (
              <Button
                variant="ghost"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("");
                  setTypeFilter("");
                  setPage(1);
                }}
                className="col-span-2 sm:col-auto"
              >
                <SearchX className="h-4 w-4" />
                Réinitialiser
              </Button>
            ) : null}
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          emptyTitle={filtersActive ? "Aucun membre trouvé" : "Aucun membre enregistré"}
          emptyDescription={
            filtersActive
              ? "Aucun membre ne correspond à votre recherche et à vos filtres."
              : "Ajoutez la première adhérente pour commencer à gérer le registre."
          }
          emptyAction={
            filtersActive ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("");
                  setTypeFilter("");
                }}
              >
                Réinitialiser les filtres
              </Button>
            ) : (
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-3.5 w-3.5" />
                Ajouter un membre
              </Button>
            )
          }
          mobileRender={(member) => {
            const meta = memberStatusMeta[member.status];
            return (
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Avatar
                    firstName={member.firstName}
                    lastName={member.lastName}
                    src={member.avatar}
                    size="lg"
                    status={member.status}
                  />
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => setSelectedId(member.id)}
                      className="block truncate text-left text-[13px] font-medium text-ink-900"
                    >
                      {member.firstName} {member.lastName}
                    </button>
                    <p className="mt-0.5 truncate text-[11px] text-ink-500">{member.function}</p>
                    <p className="mt-0.5 truncate text-[10.5px] text-ink-400">{member.company}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Badge tone={membershipTone[member.membershipType]}>
                        {member.membershipType}
                      </Badge>
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="grid gap-1 rounded-lg bg-ink-50/70 p-2.5 text-[10.5px] text-ink-500">
                  <span className="flex items-center gap-1.5">
                    <Phone className="h-3 w-3 text-ink-400" /> {member.phone}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Mail className="h-3 w-3 text-ink-400" /> {member.email}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-3 w-3 text-ink-400" /> {member.city} · Membre depuis le{" "}
                    {formatDateShort(member.joinDate)}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-1 border-t border-ink-100 pt-2">
                  <Button variant="outline" size="sm" onClick={() => setSelectedId(member.id)}>
                    <Eye className="h-3 w-3" />
                    Consulter
                  </Button>
                  <button
                    type="button"
                    onClick={() => openEdit(member)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 hover:bg-brand-50 hover:text-brand-700"
                    aria-label="Modifier"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleStatus(member)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 hover:bg-ink-100"
                    aria-label={member.status === "active" ? "Désactiver" : "Réactiver"}
                  >
                    {member.status === "active" ? (
                      <UserX className="h-3.5 w-3.5" />
                    ) : (
                      <UserCheck className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          }}
        />
        <Pagination
          page={safePage}
          pageSize={PAGE_SIZE}
          totalItems={filtered.length}
          onPageChange={setPage}
          itemLabel="membres"
        />
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        size="xl"
        title={editing ? "Modifier le membre" : "Ajouter un membre"}
        description="La fiche est conservée localement dans cette maquette. Aucun compte utilisateur n'est créé automatiquement."
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>
              Annuler
            </Button>
            <Button variant="gold" onClick={save}>
              {editing ? "Enregistrer les modifications" : "Ajouter le membre"}
            </Button>
          </>
        }
      >
        <div className="grid gap-5 md:grid-cols-[1.5fr_1fr]">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Prénom"
                required
                value={form.firstName}
                onChange={(event) =>
                  setForm((current) => ({ ...current, firstName: event.target.value }))
                }
                error={errors.firstName}
                placeholder="Aminata"
              />
              <Input
                label="Nom"
                required
                value={form.lastName}
                onChange={(event) =>
                  setForm((current) => ({ ...current, lastName: event.target.value }))
                }
                error={errors.lastName}
                placeholder="Koné"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Fonction"
                required
                value={form.function}
                onChange={(event) =>
                  setForm((current) => ({ ...current, function: event.target.value }))
                }
                error={errors.function}
                placeholder="Directrice générale"
              />
              <Input
                label="Établissement"
                required
                value={form.company}
                onChange={(event) =>
                  setForm((current) => ({ ...current, company: event.target.value }))
                }
                error={errors.company}
                placeholder="Hôtel Baobab Plateau"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Téléphone"
                required
                value={form.phone}
                onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                error={errors.phone}
                placeholder="+225 07 07 12 34 56"
              />
              <Input
                label="Adresse e-mail"
                type="email"
                required
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                error={errors.email}
                placeholder="prenom.nom@etablissement.ci"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Ville"
                required
                value={form.city}
                onChange={(event) => setForm((current) => ({ ...current, city: event.target.value }))}
                error={errors.city}
                placeholder="Abidjan"
              />
              <Input
                label="Date d'adhésion"
                type="date"
                required
                value={form.joinDate}
                onChange={(event) =>
                  setForm((current) => ({ ...current, joinDate: event.target.value }))
                }
                error={errors.joinDate}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Type d'adhésion"
                value={form.membershipType}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    membershipType: event.target.value as MembershipType,
                  }))
                }
                options={membershipTypes.map((type) => ({ value: type, label: type }))}
              />
              <Select
                label="Statut"
                value={form.status}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    status: event.target.value as EntityStatus,
                  }))
                }
                options={[
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                ]}
              />
            </div>
            <Textarea
              label="Présentation / biographie"
              value={form.bio}
              onChange={(event) => setForm((current) => ({ ...current, bio: event.target.value }))}
              placeholder="Quelques lignes sur le parcours et l'engagement du membre."
              className="min-h-[100px]"
              maxLength={600}
              hint={`${form.bio.length}/600 caractères`}
            />
          </div>
          <div className="space-y-4">
            <ImageUpload
              label="Photo du membre"
              value={form.avatar}
              onChange={(value) => setForm((current) => ({ ...current, avatar: value }))}
              aspect="logo"
              hint="Photo carrée recommandée."
            />
            <label className="flex items-start gap-2 rounded-lg border border-ink-200 p-3 text-[11px] leading-5 text-ink-700">
              <input
                type="checkbox"
                checked={form.publicProfile}
                onChange={(event) =>
                  setForm((current) => ({ ...current, publicProfile: event.target.checked }))
                }
                className="mt-1 h-4 w-4 accent-[#6B2189]"
              />
              <span>
                <strong className="block text-ink-900">Autorisation de publication obtenue</strong>
                Afficher le nom, la fonction, l’établissement, la biographie et la photo sur le site public.
              </span>
            </label>
            <div className="rounded-lg border border-brand-100 bg-brand-50/50 p-3.5">
              <p className="text-[11px] font-medium text-brand-900">Bon à savoir</p>
              <ul className="mt-1.5 space-y-1 text-[10.5px] leading-5 text-ink-500">
                <li>• Un membre inactif reste consultable dans le registre.</li>
                <li>• L'adresse e-mail doit être unique.</li>
                <li>• La date d'adhésion sert au suivi des renouvellements.</li>
              </ul>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(selectedMember)}
        onClose={() => setSelectedId(null)}
        size="lg"
        title="Fiche du membre"
        footer={
          selectedMember ? (
            <>
              <Button
                variant={selectedMember.status === "active" ? "dangerSoft" : "secondary"}
                onClick={() => void toggleStatus(selectedMember)}
                className="mr-auto"
              >
                {selectedMember.status === "active" ? (
                  <>
                    <UserX className="h-4 w-4" /> Désactiver
                  </>
                ) : (
                  <>
                    <UserCheck className="h-4 w-4" /> Réactiver
                  </>
                )}
              </Button>
              <Button variant="outline" onClick={() => setSelectedId(null)}>
                Fermer
              </Button>
              <Button onClick={() => openEdit(selectedMember)}>
                <Pencil className="h-4 w-4" />
                Modifier
              </Button>
            </>
          ) : null
        }
      >
        {selectedMember ? (
          <div className="space-y-5">
            <div className="flex flex-col items-center gap-4 rounded-lg bg-brand-50/60 p-5 text-center sm:flex-row sm:text-left">
              <Avatar
                firstName={selectedMember.firstName}
                lastName={selectedMember.lastName}
                src={selectedMember.avatar}
                size="xl"
              />
              <div className="min-w-0">
                <h3 className="text-lg font-semibold tracking-tight text-ink-900">
                  {selectedMember.firstName} {selectedMember.lastName}
                </h3>
                <p className="mt-0.5 text-xs text-ink-500">
                  {selectedMember.function} · {selectedMember.company}
                </p>
                <div className="mt-2 flex flex-wrap justify-center gap-1.5 sm:justify-start">
                  <Badge tone={membershipTone[selectedMember.membershipType]}>
                    {selectedMember.membershipType}
                  </Badge>
                  <Badge tone={memberStatusMeta[selectedMember.status].tone} dot>
                    {memberStatusMeta[selectedMember.status].label}
                  </Badge>
                  <Badge tone="slate">
                    <MapPin className="h-3 w-3" />
                    {selectedMember.city}
                  </Badge>
                </div>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-ink-100 p-3.5">
                <p className="text-[10px] uppercase tracking-wide text-ink-400">Coordonnées</p>
                <div className="mt-2 space-y-1.5 text-xs text-ink-700">
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-ink-400" /> {selectedMember.phone}
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-ink-400" /> {selectedMember.email}
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-ink-400" /> {selectedMember.city}
                  </p>
                </div>
              </div>
              <div className="rounded-lg border border-ink-100 p-3.5">
                <p className="text-[10px] uppercase tracking-wide text-ink-400">Adhésion</p>
                <div className="mt-2 space-y-1.5 text-xs text-ink-700">
                  <p className="flex items-center gap-2">
                    <Building2 className="h-3.5 w-3.5 text-ink-400" /> {selectedMember.company}
                  </p>
                  <p>
                    <span className="text-ink-400">Depuis le </span>
                    {formatDate(selectedMember.joinDate)}
                  </p>
                  <p>
                    <span className="text-ink-400">Type : </span>
                    {selectedMember.membershipType}
                  </p>
                </div>
              </div>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wide text-ink-400">Présentation</p>
              <p className="mt-1.5 text-xs leading-6 text-ink-600">{selectedMember.bio}</p>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
