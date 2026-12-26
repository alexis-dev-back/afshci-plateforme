import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe2,
  Pencil,
  SearchX,
} from "lucide-react";
import type { SitePage } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select, Input, Textarea } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { Toggle } from "@/components/ui/Toggle";
import { EmptyState } from "@/components/ui/EmptyState";
import { useApp } from "@/context/DataContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import { formatDateShort, formatRelativeTime } from "@/lib/format";

interface PageFormState {
  title: string;
  slug: string;
  description: string;
  content: string;
  image: string;
  published: boolean;
}

type PageErrors = Partial<Record<keyof PageFormState, string>>;

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function emptyForm(): PageFormState {
  return { title: "", slug: "", description: "", content: "", image: "", published: false };
}

export function PagesContentPage() {
  const { pages, logActivity } = useApp();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState("");
  const [editing, setEditing] = useState<SitePage | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [preview, setPreview] = useState<SitePage | null>(null);
  const [form, setForm] = useState<PageFormState>(emptyForm);
  const [errors, setErrors] = useState<PageErrors>({});
  const [slugTouched, setSlugTouched] = useState(false);

  useEffect(() => {
    if (searchParams.has("q")) {
      const next = new URLSearchParams(searchParams);
      next.delete("q");
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const publishedCount = pages.items.filter((page) => page.published).length;
  const mainPages = pages.items.filter((page) => ["accueil", "presentation", "gouvernance", "missions"].includes(page.slug)).length;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...pages.items]
      .filter((page) => {
        const matchesSearch =
          !query ||
          `${page.title} ${page.slug} ${page.description} ${page.content}`
            .toLowerCase()
            .includes(query);
        const matchesStatus =
          !statusFilter || (statusFilter === "published" ? page.published : !page.published);
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [pages.items, search, statusFilter]);

  const filtersActive = Boolean(search || statusFilter);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm());
    setErrors({});
    setSlugTouched(false);
    setEditOpen(true);
  }

  function openEdit(page: SitePage) {
    setEditing(page);
    setForm({
      title: page.title,
      slug: page.slug,
      description: page.description,
      content: page.content,
      image: page.image,
      published: page.published,
    });
    setErrors({});
    setSlugTouched(true);
    setEditOpen(true);
  }

  function closeEdit() {
    setEditOpen(false);
    setEditing(null);
  }

  function updateTitle(title: string) {
    setForm((current) => ({
      ...current,
      title,
      slug: slugTouched ? current.slug : slugify(title),
    }));
  }

  function save() {
    const nextErrors: PageErrors = {};
    const slug = slugify(form.slug || form.title);
    if (form.title.trim().length < 3) nextErrors.title = "Indiquez un titre d'au moins 3 caractères.";
    if (!slug) nextErrors.slug = "Renseignez une adresse de page valide.";
    if (pages.items.some((page) => page.slug === slug && page.id !== editing?.id))
      nextErrors.slug = "Cette adresse est déjà utilisée par une autre page.";
    if (form.description.trim().length < 10)
      nextErrors.description = "Rédigez une description d'au moins 10 caractères.";
    if (form.content.trim().length < 20)
      nextErrors.content = "Le contenu doit contenir au moins 20 caractères.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez les champs signalés avant d'enregistrer.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      slug,
      description: form.description.trim(),
      content: form.content.trim(),
      image: form.image,
      published: form.published,
      updatedAt: new Date().toISOString(),
    };

    if (editing) {
      pages.update(editing.id, payload);
      logActivity(`Modification de la page « ${payload.title} »`, "Contenus");
      toast.success("Page mise à jour", "Le contenu est enregistré et reflète vos modifications.");
    } else {
      pages.create(payload);
      logActivity(`Création de la page « ${payload.title} »`, "Contenus");
      toast.success("Page créée", "La nouvelle page est disponible dans le gestionnaire.");
    }
    closeEdit();
  }

  function togglePublished(page: SitePage) {
    pages.update(page.id, { published: !page.published, updatedAt: new Date().toISOString() });
    logActivity(
      `${page.published ? "Dépublication" : "Publication"} de la page « ${page.title} »`,
      "Contenus",
    );
    toast.success(
      page.published ? "Page dépubliée" : "Page publiée",
      page.published
        ? "La page n'est plus visible sur le site public."
        : "La page est désormais visible sur le site public.",
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Gestion des pages"
        description="Structurez les pages institutionnelles du site : présentation, gouvernance, missions, contact et mentions utiles."
        actions={
          <>
            <Link to="/" target="_blank" rel="noreferrer" className={buttonStyles("outline")}>
              <ExternalLink className="h-4 w-4" />
              Voir le site
            </Link>
            <Button variant="gold" onClick={openCreate}>
              <FileText className="h-4 w-4" />
              Nouvelle page
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Pages au total", value: pages.items.length, helper: "Toutes les pages éditoriales", icon: FileText, tone: "bg-brand-50 text-brand-700" },
          { label: "Pages publiées", value: publishedCount, helper: `${pages.items.length - publishedCount} en brouillon`, icon: Globe2, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Pages principales", value: mainPages, helper: "Accueil, présentation, gouvernance…", icon: CheckCircle2, tone: "bg-gold-50 text-gold-700" },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="flex items-center gap-3.5 p-4">
              <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", stat.tone)}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0">
                <p className="text-xl font-semibold leading-none tracking-tight text-ink-900">{stat.value}</p>
                <p className="mt-1 text-[11.5px] font-medium text-ink-600">{stat.label}</p>
                <p className="mt-0.5 truncate text-[10px] text-ink-400">{stat.helper}</p>
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Rechercher une page, un mot-clé…"
            className="lg:max-w-sm"
          />
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            <Select
              aria-label="Filtrer par statut"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              options={[
                { value: "", label: "Toutes les pages" },
                { value: "published", label: "Publiées" },
                { value: "draft", label: "Brouillons" },
              ]}
              className="w-full sm:w-[180px]"
            />
            {filtersActive ? (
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
            icon={FileText}
            title={filtersActive ? "Aucune page trouvée" : "Aucune page institutionnelle"}
            description={
              filtersActive
                ? "Modifiez votre recherche ou vos filtres pour retrouver une page."
                : "Créez votre première page pour structurer le site public."
            }
            action={
              filtersActive ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("");
                  }}
                >
                  Réinitialiser les filtres
                </Button>
              ) : (
                <Button size="sm" onClick={openCreate}>
                  Créer une page
                </Button>
              )
            }
            compact
            className="m-5"
          />
        ) : (
          <div className="grid gap-4 p-4 sm:p-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((page) => (
              <article
                key={page.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-ink-200/80 bg-white transition hover:border-brand-200 hover:shadow-card"
              >
                <div className="relative h-32 overflow-hidden bg-ink-100">
                  {page.image ? (
                    <img
                      src={page.image}
                      alt=""
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-ink-300">
                      <FileText className="h-8 w-8" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-950/45 via-transparent to-transparent" />
                  <div className="absolute left-2.5 top-2.5">
                    <Badge tone={page.published ? "emerald" : "slate"} dot>
                      {page.published ? "Publiée" : "Brouillon"}
                    </Badge>
                  </div>
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center gap-1.5 text-[10px] text-white/90">
                    <Globe2 className="h-3 w-3" />
                    <span className="truncate">afshci.ci/{page.slug}</span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[13px] font-semibold leading-5 text-ink-900">{page.title}</h3>
                    <div className="flex shrink-0 gap-0.5">
                      <button
                        type="button"
                        onClick={() => setPreview(page)}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700"
                        aria-label={`Aperçu de ${page.title}`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(page)}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700"
                        aria-label={`Modifier ${page.title}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-1.5 flex-1 text-[11px] leading-5 text-ink-500 line-clamp-2">
                    {page.description}
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink-100 pt-2.5">
                    <span className="flex items-center gap-1 text-[9.5px] text-ink-400">
                      <CalendarClock className="h-3 w-3" />
                      Modifiée {formatRelativeTime(page.updatedAt)}
                    </span>
                    <Toggle
                      checked={page.published}
                      onChange={() => togglePublished(page)}
                      label={page.published ? "Dépublier la page" : "Publier la page"}
                      size="sm"
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={editOpen}
        onClose={closeEdit}
        size="xl"
        title={editing ? `Modifier « ${editing.title} »` : "Nouvelle page institutionnelle"}
        description="Renseignez les informations éditoriales de la page. Elles seront reprises sur le site public."
        footer={
          <>
            <Button variant="outline" onClick={closeEdit}>
              Annuler
            </Button>
            <Button variant="gold" onClick={save}>
              {editing ? "Enregistrer les modifications" : "Créer la page"}
            </Button>
          </>
        }
      >
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-4">
            <Input
              label="Titre de la page"
              required
              value={form.title}
              onChange={(event) => updateTitle(event.target.value)}
              error={errors.title}
              placeholder="Présentation de l'association"
            />
            <Input
              label="Adresse de la page"
              required
              value={form.slug}
              onChange={(event) => {
                setSlugTouched(true);
                setForm((current) => ({ ...current, slug: slugify(event.target.value) }));
              }}
              error={errors.slug}
              hint="Utilisez des minuscules et des tirets. Exemple : nos-missions."
              trailing={
                <span className="px-2 text-[10px] font-medium text-ink-400">afshci.ci/</span>
              }
              className="pr-20"
            />
            <Textarea
              label="Description courte"
              required
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
              error={errors.description}
              className="min-h-[80px]"
              hint="Utilisée dans les résultats de recherche et sur les cartes de navigation."
            />
            <Textarea
              label="Contenu de la page"
              required
              value={form.content}
              onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))}
              error={errors.content}
              className="min-h-[220px] font-normal"
              hint="Séparez les paragraphes par une ligne vide."
            />
          </div>
          <div className="space-y-4">
            <ImageUpload
              label="Image d'illustration"
              value={form.image}
              onChange={(value) => setForm((current) => ({ ...current, image: value }))}
              aspect="wide"
              hint="Format paysage 16:7 recommandé."
            />
            <div className="rounded-lg border border-ink-100 bg-ink-50/60 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium text-ink-700">Publication</p>
                  <p className="mt-0.5 text-[10px] leading-4 text-ink-400">
                    Les brouillons restent invisibles sur le site public.
                  </p>
                </div>
                <Toggle
                  checked={form.published}
                  onChange={(checked) => setForm((current) => ({ ...current, published: checked }))}
                  label="Publier la page sur le site"
                />
              </div>
            </div>
            <div className="rounded-lg border border-brand-100 bg-brand-50/60 p-3.5">
              <p className="text-[11px] font-medium text-brand-900">Aperçu éditorial</p>
              <p className="mt-1 text-[10.5px] leading-5 text-ink-500">
                Une fois enregistrée, vous pouvez vérifier le rendu de la page depuis le bouton
                d&apos;aperçu, sans quitter l&apos;administration.
              </p>
            </div>
            {editing ? (
              <p className="text-[10px] text-ink-400">
                Dernière modification : {formatDateShort(editing.updatedAt)}
              </p>
            ) : null}
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        size="2xl"
        title="Aperçu de la page"
        description="Visualisation du rendu éditorial — le site public complet n'est pas inclus dans la maquette."
        footer={
          <>
            <span className="mr-auto flex items-center gap-1.5 text-[10px] text-ink-400">
              {preview?.published ? (
                <>
                  <Eye className="h-3 w-3" /> Page publiée
                </>
              ) : (
                <>
                  <EyeOff className="h-3 w-3" /> Brouillon non visible
                </>
              )}
            </span>
            <Button variant="outline" onClick={() => setPreview(null)}>
              Fermer
            </Button>
            {preview ? (
              <Button
                variant="gold"
                onClick={() => {
                  setPreview(null);
                  openEdit(preview);
                }}
              >
                <Pencil className="h-4 w-4" />
                Modifier cette page
              </Button>
            ) : null}
          </>
        }
      >
        {preview ? (
          <div className="overflow-hidden rounded-xl border border-ink-200 bg-white">
            <div className="flex items-center gap-2 border-b border-ink-100 bg-ink-50 px-4 py-2.5">
              <span className="h-2 w-2 rounded-full bg-red-300" />
              <span className="h-2 w-2 rounded-full bg-gold-300" />
              <span className="h-2 w-2 rounded-full bg-emerald-300" />
              <span className="ml-3 flex-1 truncate rounded-md bg-white px-3 py-1 text-[10px] text-ink-400 ring-1 ring-ink-200">
                https://www.afshci.ci/{preview.slug}
              </span>
            </div>
            <div className="max-h-[55vh] overflow-y-auto">
              <header className="flex items-center justify-between border-b border-ink-100 px-5 py-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-md border border-ink-100 p-0.5">
                    <img src="/logo-afshci.jpg" alt="" className="h-full w-full object-contain" />
                  </span>
                  <span className="text-xs font-semibold tracking-[0.12em] text-ink-900">AFSHCI</span>
                </div>
                <div className="hidden items-center gap-4 text-[10px] text-ink-400 sm:flex">
                  <span className="text-brand-800">Accueil</span>
                  <span>L&apos;association</span>
                  <span>Activités</span>
                  <span>Contact</span>
                </div>
              </header>
              <div className="relative h-44 sm:h-56">
                {preview.image ? (
                  <img src={preview.image} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center bg-brand-900 text-white/40">
                    <FileText className="h-10 w-10" />
                  </div>
                )}
                <div className="absolute inset-0 bg-brand-950/55" />
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-gold-300">
                    AFSHCI · {preview.published ? "Page publiée" : "Aperçu brouillon"}
                  </p>
                  <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-white sm:text-2xl">
                    {preview.title}
                  </h2>
                  <p className="mt-1 max-w-xl text-[11px] leading-5 text-white/70">{preview.description}</p>
                </div>
              </div>
              <div className="px-5 py-6 sm:px-8">
                <div className="space-y-4 text-[12px] leading-6 text-ink-600">
                  {preview.content.split(/\n{2,}/).map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
                <div className="mt-7 rounded-lg border border-gold-100 bg-gold-50/60 px-4 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-gold-800">
                    Rejoindre l&apos;AFSHCI
                  </p>
                  <p className="mt-1 text-[10.5px] leading-5 text-ink-500">
                    Un réseau de femmes engagées dans l&apos;hôtellerie ivoirienne. Contact :
                    contact@afshci.ci
                  </p>
                </div>
              </div>
              <footer className="border-t border-ink-100 bg-ink-50 px-5 py-3 text-[9px] text-ink-400">
                © {new Date().getFullYear()} AFSHCI — Aperçu de démonstration
              </footer>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
