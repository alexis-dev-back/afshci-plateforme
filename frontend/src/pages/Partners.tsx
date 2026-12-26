import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ExternalLink,
  Handshake,
  Mail,
  Pencil,
  Phone,
  Plus,
  SearchX,
  Trash2,
} from "lucide-react";
import type { Partner } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select, Input, Textarea } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { Toggle } from "@/components/ui/Toggle";
import { useApp } from "@/context/DataContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import { useSimulatedLoading } from "@/hooks/useUi";
import { cn } from "@/lib/cn";
import { isValidEmail } from "@/lib/format";

const PAGE_SIZE = 6;
const partnerCategories = [
  "Institution",
  "Hospitalité",
  "Formation",
  "Mécénat",
  "Événementiel",
  "Finance",
  "Conseil",
  "Autre",
];

const monogramPalettes = [
  "bg-brand-100 text-brand-800",
  "bg-gold-100 text-gold-800",
  "bg-emerald-100 text-emerald-800",
  "bg-sky-100 text-sky-800",
  "bg-rose-100 text-rose-800",
];

interface PartnerFormState {
  name: string;
  logo: string;
  description: string;
  email: string;
  phone: string;
  website: string;
  category: string;
  active: boolean;
}

function emptyPartnerForm(): PartnerFormState {
  return {
    name: "",
    logo: "",
    description: "",
    email: "",
    phone: "",
    website: "",
    category: "Hospitalité",
    active: true,
  };
}

type PartnerErrors = Partial<Record<keyof PartnerFormState, string>>;

function PartnerLogo({ partner, size = "md" }: { partner: Partner; size?: "md" | "lg" }) {
  const index = partner.name.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0) % monogramPalettes.length;
  const initials = partner.name
    .split(" ")
    .filter((word) => word.length > 2)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();
  return partner.logo ? (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-ink-100 bg-white",
        size === "md" ? "h-12 w-12 p-1.5" : "h-16 w-16 p-2",
      )}
    >
      <img src={partner.logo} alt={`Logo ${partner.name}`} className="h-full w-full object-contain" />
    </span>
  ) : (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg font-semibold tracking-wide",
        monogramPalettes[index],
        size === "md" ? "h-12 w-12 text-sm" : "h-16 w-16 text-lg",
      )}
      aria-hidden="true"
    >
      {initials || "AF"}
    </span>
  );
}

export function PartnersPage() {
  const { partners, logActivity } = useApp();
  const confirm = useConfirm();
  const toast = useToast();
  const loading = useSimulatedLoading();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Partner | null>(null);
  const [form, setForm] = useState<PartnerFormState>(emptyPartnerForm);
  const [errors, setErrors] = useState<PartnerErrors>({});

  useEffect(() => {
    if (searchParams.has("q")) {
      const next = new URLSearchParams(searchParams);
      next.delete("q");
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categories = useMemo(() => {
    const values = new Set([...partnerCategories, ...partners.items.map((partner) => partner.category)]);
    return Array.from(values).sort((a, b) => a.localeCompare(b, "fr"));
  }, [partners.items]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...partners.items]
      .filter((partner) => {
        const matchesSearch =
          !query ||
          `${partner.name} ${partner.category} ${partner.description} ${partner.email}`
            .toLowerCase()
            .includes(query);
        const matchesCategory = !categoryFilter || partner.category === categoryFilter;
        const matchesStatus =
          !statusFilter ||
          (statusFilter === "active" ? partner.active : !partner.active);
        return matchesSearch && matchesCategory && matchesStatus;
      })
      .sort((a, b) => {
        if (a.active !== b.active) return a.active ? -1 : 1;
        return a.name.localeCompare(b.name, "fr");
      });
  }, [partners.items, search, categoryFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const activeCount = partners.items.filter((partner) => partner.active).length;
  const filtersActive = Boolean(search || categoryFilter || statusFilter);

  function openCreate() {
    setEditing(null);
    setForm(emptyPartnerForm());
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(partner: Partner) {
    setEditing(partner);
    setForm({
      name: partner.name,
      logo: partner.logo ?? "",
      description: partner.description,
      email: partner.email,
      phone: partner.phone,
      website: partner.website,
      category: partner.category,
      active: partner.active,
    });
    setErrors({});
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
  }

  function save() {
    const nextErrors: PartnerErrors = {};
    if (form.name.trim().length < 2) nextErrors.name = "Indiquez le nom du partenaire.";
    if (form.description.trim().length < 10)
      nextErrors.description = "Ajoutez une description d'au moins 10 caractères.";
    if (!form.email.trim() || !isValidEmail(form.email))
      nextErrors.email = "Saisissez une adresse e-mail valide.";
    if (!form.phone.trim()) nextErrors.phone = "Indiquez un numéro de téléphone.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez les champs signalés avant d'enregistrer.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      logo: form.logo || undefined,
      description: form.description.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      website: form.website.trim(),
      category: form.category,
      active: form.active,
    };

    if (editing) {
      partners.update(editing.id, payload);
      logActivity(`Modification du partenaire « ${payload.name} »`, "Partenaires");
      toast.success("Partenaire mis à jour", "Les informations ont été enregistrées.");
    } else {
      partners.create({
        ...payload,
        createdAt: new Date().toISOString(),
      });
      logActivity(`Ajout du partenaire « ${payload.name} »`, "Partenaires");
      toast.success("Partenaire ajouté", "Le partenaire apparaît désormais dans la liste.");
    }
    closeModal();
    setPage(1);
  }

  function toggleActive(partner: Partner) {
    partners.update(partner.id, { active: !partner.active });
    logActivity(
      `${partner.active ? "Désactivation" : "Activation"} de l'affichage du partenaire « ${partner.name} »`,
      "Partenaires",
    );
    toast.success(
      partner.active ? "Affichage désactivé" : "Affichage activé",
      partner.active
        ? "Le partenaire est masqué sur le site public."
        : "Le partenaire est visible sur le site public.",
    );
  }

  async function removePartner(partner: Partner) {
    const accepted = await confirm({
      title: "Supprimer ce partenaire ?",
      message: (
        <>
          Le partenaire <strong>« {partner.name} »</strong> sera définitivement supprimé. Cette
          action ne peut pas être annulée.
        </>
      ),
      confirmLabel: "Supprimer",
      destructive: true,
    });
    if (!accepted) return;
    partners.remove(partner.id);
    logActivity(`Suppression du partenaire « ${partner.name} »`, "Partenaires");
    toast.success("Partenaire supprimé", "Le partenaire a été retiré de la liste.");
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Partenaires"
        description={`${partners.items.length} partenaires · ${activeCount} visibles sur le site public. Gérez les logos, les coordonnées et la visibilité.`}
        actions={
          <Button variant="gold" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nouveau partenaire
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Rechercher un partenaire…"
            className="lg:max-w-sm"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-1 sm:justify-end">
            <Select
              aria-label="Filtrer par catégorie"
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setPage(1);
              }}
              options={[
                { value: "", label: "Toutes les catégories" },
                ...categories.map((category) => ({ value: category, label: category })),
              ]}
              className="w-full sm:w-[190px]"
            />
            <Select
              aria-label="Filtrer par visibilité"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              options={[
                { value: "", label: "Toutes les visibilités" },
                { value: "active", label: "Visibles" },
                { value: "inactive", label: "Masqués" },
              ]}
              className="w-full sm:w-[180px]"
            />
            {filtersActive ? (
              <Button
                variant="ghost"
                onClick={() => {
                  setSearch("");
                  setCategoryFilter("");
                  setStatusFilter("");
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

        {loading ? (
          <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="space-y-3 rounded-xl border border-ink-100 p-4">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 animate-pulse rounded-lg bg-ink-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-2/3 animate-pulse rounded bg-ink-100" />
                    <div className="h-2 w-1/3 animate-pulse rounded bg-ink-100" />
                  </div>
                </div>
                <div className="h-2 w-full animate-pulse rounded bg-ink-100" />
                <div className="h-2 w-4/5 animate-pulse rounded bg-ink-100" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Handshake}
            title={filtersActive ? "Aucun partenaire trouvé" : "Aucun partenaire"}
            description={
              filtersActive
                ? "Modifiez vos filtres pour afficher d'autres partenaires."
                : "Ajoutez votre premier partenaire pour le mettre en avant sur le site."
            }
            action={
              filtersActive ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setCategoryFilter("");
                    setStatusFilter("");
                  }}
                >
                  Réinitialiser les filtres
                </Button>
              ) : (
                <Button size="sm" onClick={openCreate}>
                  <Plus className="h-3.5 w-3.5" />
                  Ajouter un partenaire
                </Button>
              )
            }
            compact
            className="m-5"
          />
        ) : (
          <div className="grid gap-4 p-4 sm:p-5 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((partner) => (
              <div
                key={partner.id}
                className={cn(
                  "flex flex-col rounded-xl border bg-white p-4 transition hover:shadow-card",
                  partner.active ? "border-ink-200/80" : "border-ink-200 bg-ink-50/30",
                )}
              >
                <div className="flex items-start gap-3">
                  <PartnerLogo partner={partner} />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[13px] font-semibold text-ink-900">
                      {partner.name}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge tone="brand">{partner.category}</Badge>
                      <Badge tone={partner.active ? "emerald" : "slate"} dot>
                        {partner.active ? "Visible" : "Masqué"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-0.5">
                    <button
                      type="button"
                      onClick={() => openEdit(partner)}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700"
                      aria-label={`Modifier ${partner.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void removePartner(partner)}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-red-50 hover:text-red-600"
                      aria-label={`Supprimer ${partner.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 flex-1 text-[11px] leading-5 text-ink-500 line-clamp-3">
                  {partner.description}
                </p>

                <div className="mt-3 space-y-1 text-[10.5px] text-ink-500">
                  <p className="flex items-center gap-1.5">
                    <Mail className="h-3 w-3 shrink-0 text-ink-400" />
                    <span className="truncate">{partner.email}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3 w-3 shrink-0 text-ink-400" />
                    {partner.phone}
                  </p>
                  {partner.website ? (
                    <a
                      href={partner.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-brand-700 hover:underline"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      <span className="truncate">{partner.website.replace(/^https?:\/\//, "")}</span>
                    </a>
                  ) : null}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink-100 pt-3">
                  <span className="text-[10px] text-ink-500">Affichage public</span>
                  <Toggle
                    checked={partner.active}
                    onChange={() => toggleActive(partner)}
                    label={partner.active ? "Masquer le partenaire" : "Afficher le partenaire"}
                    size="sm"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
        <Pagination
          page={safePage}
          pageSize={PAGE_SIZE}
          totalItems={filtered.length}
          onPageChange={setPage}
          itemLabel="partenaires"
        />
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        size="lg"
        title={editing ? "Modifier le partenaire" : "Nouveau partenaire"}
        description="Les partenaires visibles sont affichés sur la page publique « Nos partenaires »."
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>
              Annuler
            </Button>
            <Button variant="gold" onClick={save}>
              {editing ? "Enregistrer les modifications" : "Ajouter le partenaire"}
            </Button>
          </>
        }
      >
        <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
          <div className="space-y-4">
            <Input
              label="Nom du partenaire"
              required
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              error={errors.name}
              placeholder="Groupe Hôtelier Ivoire"
            />
            <Select
              label="Catégorie"
              value={form.category}
              onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
              options={categories.map((category) => ({ value: category, label: category }))}
            />
            <Textarea
              label="Description"
              required
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
              error={errors.description}
              placeholder="Présentez le partenaire et la nature de la collaboration."
              className="min-h-[110px]"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Adresse e-mail"
                type="email"
                required
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                error={errors.email}
                placeholder="contact@partenaire.ci"
              />
              <Input
                label="Téléphone"
                required
                value={form.phone}
                onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                error={errors.phone}
                placeholder="+225 27 22 00 00 00"
              />
            </div>
            <Input
              label="Site internet"
              type="url"
              value={form.website}
              onChange={(event) =>
                setForm((current) => ({ ...current, website: event.target.value }))
              }
              placeholder="https://www.partenaire.ci"
              hint="Laissez vide si le partenaire n'a pas de site web."
            />
          </div>
          <div className="space-y-4">
            <ImageUpload
              label="Logo"
              value={form.logo}
              onChange={(value) => setForm((current) => ({ ...current, logo: value }))}
              aspect="logo"
              forLogo
              hint="PNG transparent recommandé, format carré."
            />
            <div className="rounded-lg border border-ink-100 bg-ink-50/60 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium text-ink-700">Visibilité sur le site</p>
                  <p className="mt-0.5 text-[10px] leading-4 text-ink-400">
                    Les partenaires masqués restent dans l'administration.
                  </p>
                </div>
                <Toggle
                  checked={form.active}
                  onChange={(checked) => setForm((current) => ({ ...current, active: checked }))}
                  label="Afficher le partenaire sur le site"
                />
              </div>
            </div>
            <div className="rounded-lg border border-gold-100 bg-gold-50/60 p-3.5">
              <p className="text-[11px] font-medium text-gold-900">Conseil</p>
              <p className="mt-1 text-[10.5px] leading-5 text-ink-500">
                Privilégiez un logo lisible sur fond clair. La fiche est immédiatement reprise sur
                le site après activation.
              </p>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
