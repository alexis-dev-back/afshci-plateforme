import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Eye,
  EyeOff,
  FilterX,
  Newspaper,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { NewsArticle, NewsCategory, PublicationStatus } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select, Input, Textarea } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { DataTable, type TableColumn } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Pagination } from "@/components/ui/Pagination";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { useApp } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import { useSimulatedLoading } from "@/hooks/useUi";
import { cn } from "@/lib/cn";
import {
  formatDateShort,
  formatNumber,
  formatRelativeTime,
  toDateInput,
} from "@/lib/format";
import { newsCategories, publicationStatusMeta, type Tone } from "@/lib/labels";

const PAGE_SIZE = 7;

const categoryTone: Record<NewsCategory, Tone> = {
  "Vie de l'association": "brand",
  Formation: "sky",
  Événement: "gold",
  Partenariat: "emerald",
  Communiqué: "red",
  Portrait: "slate",
};

interface NewsFormState {
  title: string;
  summary: string;
  content: string;
  cover: string;
  category: NewsCategory | "";
  author: string;
  status: PublicationStatus;
  publishedAt: string;
}

function emptyForm(author: string): NewsFormState {
  return {
    title: "",
    summary: "",
    content: "",
    cover: "",
    category: "",
    author,
    status: "draft",
    publishedAt: new Date().toISOString().slice(0, 10),
  };
}

type FormErrors = Partial<Record<keyof NewsFormState, string>>;

export function NewsPage() {
  const { news, users, logActivity } = useApp();
  const { user } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();
  const loading = useSimulatedLoading();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(() => searchParams.get("action") === "nouveau");
  const [editing, setEditing] = useState<NewsArticle | null>(null);
  const [form, setForm] = useState<NewsFormState>(() =>
    emptyForm(`${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim()),
  );
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (searchParams.has("action") || searchParams.has("q")) {
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      next.delete("q");
      setSearchParams(next, { replace: true });
    }
    // Nettoyage unique des paramètres de navigation rapide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const authorOptions = useMemo(() => {
    const names = new Set<string>([
      ...users.items.filter((item) => item.status === "active").map((item) => `${item.firstName} ${item.lastName}`),
      ...news.items.map((article) => article.author),
    ]);
    return Array.from(names)
      .sort((a, b) => a.localeCompare(b, "fr"))
      .map((name) => ({ value: name, label: name }));
  }, [users.items, news.items]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...news.items]
      .filter((article) => {
        const matchesSearch =
          !query ||
          `${article.title} ${article.summary} ${article.author} ${article.category}`
            .toLowerCase()
            .includes(query);
        const matchesCategory = !category || article.category === category;
        const matchesStatus = !status || article.status === status;
        return matchesSearch && matchesCategory && matchesStatus;
      })
      .sort((a, b) => (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt));
  }, [news.items, search, category, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const publishedCount = news.items.filter((article) => article.status === "published").length;
  const filtersActive = Boolean(search || category || status);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm(`${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim()));
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(article: NewsArticle) {
    setEditing(article);
    setForm({
      title: article.title,
      summary: article.summary,
      content: article.content,
      cover: article.cover,
      category: article.category,
      author: article.author,
      status: article.status,
      publishedAt: toDateInput(article.publishedAt),
    });
    setErrors({});
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
  }

  function validate(nextStatus: PublicationStatus): FormErrors {
    const nextErrors: FormErrors = {};
    if (form.title.trim().length < 5) nextErrors.title = "Le titre doit contenir au moins 5 caractères.";
    if (form.summary.trim().length < 10)
      nextErrors.summary = "Rédigez un résumé d'au moins 10 caractères.";
    if (form.content.trim().length < 20)
      nextErrors.content = "Le contenu doit contenir au moins 20 caractères.";
    if (!form.category) nextErrors.category = "Sélectionnez une catégorie.";
    if (!form.author.trim()) nextErrors.author = "Indiquez un auteur.";
    if (!form.publishedAt) nextErrors.publishedAt = "Choisissez une date de publication.";
    if (nextStatus === "published" && !form.cover) {
      nextErrors.cover = "Ajoutez une image de couverture avant de publier.";
    }
    return nextErrors;
  }

  function commit(nextStatus: PublicationStatus) {
    const nextErrors = validate(nextStatus);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez les champs signalés avant d'enregistrer.");
      return;
    }
    const publishedAt = new Date(`${form.publishedAt}T10:00:00`).toISOString();
    if (editing) {
      news.update(editing.id, {
        title: form.title.trim(),
        summary: form.summary.trim(),
        content: form.content.trim(),
        cover: form.cover,
        category: form.category as NewsCategory,
        author: form.author.trim(),
        status: nextStatus,
        publishedAt,
      });
      logActivity(
        `${nextStatus === "published" ? "Publication" : "Mise à jour"} de l'actualité « ${form.title.trim()} »`,
        "Contenus",
      );
      toast.success("Actualité mise à jour", "Vos modifications ont été enregistrées.");
    } else {
      news.create({
        title: form.title.trim(),
        summary: form.summary.trim(),
        content: form.content.trim(),
        cover: form.cover,
        category: form.category as NewsCategory,
        author: form.author.trim(),
        status: nextStatus,
        publishedAt,
        createdAt: new Date().toISOString(),
        views: 0,
      });
      logActivity(
        `${nextStatus === "published" ? "Publication" : "Création du brouillon"} « ${form.title.trim()} »`,
        "Contenus",
      );
      toast.success(
        nextStatus === "published" ? "Actualité publiée" : "Brouillon enregistré",
        nextStatus === "published"
          ? "L'actualité est désormais visible dans la liste."
          : "Vous pourrez la compléter et la publier plus tard.",
      );
    }
    setPage(1);
    closeModal();
  }

  async function toggleStatus(article: NewsArticle) {
    const publishing = article.status === "draft";
    if (publishing && !article.cover) {
      toast.error("Publication impossible", "Ajoutez une image de couverture à cet article.");
      return;
    }
    news.update(article.id, {
      status: publishing ? "published" : "draft",
      publishedAt: publishing ? new Date().toISOString() : article.publishedAt,
    });
    logActivity(
      `${publishing ? "Publication" : "Dépublication"} de l'actualité « ${article.title} »`,
      "Contenus",
    );
    toast.success(
      publishing ? "Actualité publiée" : "Actualité repassée en brouillon",
      publishing ? "Le contenu est visible sur le site." : "Le contenu n'est plus visible publiquement.",
    );
  }

  async function removeArticle(article: NewsArticle) {
    const accepted = await confirm({
      title: "Supprimer cette actualité ?",
      message: (
        <>
          L'article <strong>« {article.title} »</strong> sera définitivement supprimé. Cette action ne
          peut pas être annulée.
        </>
      ),
      confirmLabel: "Supprimer",
      destructive: true,
    });
    if (!accepted) return;
    news.remove(article.id);
    logActivity(`Suppression de l'actualité « ${article.title} »`, "Contenus");
    toast.success("Actualité supprimée", "L'article a été retiré de la liste.");
  }

  const columns: Array<TableColumn<NewsArticle>> = [
    {
      key: "article",
      header: "Article",
      render: (article) => (
        <div className="flex min-w-[260px] items-center gap-3">
          {article.cover ? (
            <img
              src={article.cover}
              alt=""
              className="h-11 w-16 shrink-0 rounded-md object-cover ring-1 ring-black/5"
            />
          ) : (
            <span className="flex h-11 w-16 shrink-0 items-center justify-center rounded-md bg-ink-100 text-ink-300">
              <Newspaper className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0">
            <p className="max-w-[320px] truncate text-[12.5px] font-medium text-ink-900">
              {article.title}
            </p>
            <p className="mt-0.5 max-w-[320px] truncate text-[10.5px] text-ink-400">
              {article.summary}
            </p>
            <p className="mt-0.5 text-[10px] text-ink-400">Par {article.author}</p>
          </div>
        </div>
      ),
    },
    {
      key: "category",
      header: "Catégorie",
      render: (article) => (
        <Badge tone={categoryTone[article.category]}>{article.category}</Badge>
      ),
    },
    {
      key: "status",
      header: "Statut",
      render: (article) => {
        const meta = publicationStatusMeta[article.status];
        return (
          <Badge tone={meta.tone} dot>
            {meta.label}
          </Badge>
        );
      },
    },
    {
      key: "date",
      header: "Publication",
      render: (article) => (
        <div>
          <p className="text-[11.5px] text-ink-700">{formatDateShort(article.publishedAt)}</p>
          <p className="mt-0.5 text-[10px] text-ink-400">
            {article.status === "published" ? "En ligne" : "Non publié"}
          </p>
        </div>
      ),
    },
    {
      key: "views",
      header: "Vues",
      render: (article) => (
        <span className="inline-flex items-center gap-1.5 text-[11.5px] tabular-nums text-ink-600">
          <Eye className="h-3.5 w-3.5 text-ink-300" />
          {formatNumber(article.views)}
        </span>
      ),
      headerClassName: "text-right",
      className: "text-right",
    },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      className: "text-right",
      render: (article) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => openEdit(article)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-brand-50 hover:text-brand-700"
            aria-label={`Modifier ${article.title}`}
            title="Modifier"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void toggleStatus(article)}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg transition",
              article.status === "published"
                ? "text-ink-400 hover:bg-amber-50 hover:text-amber-700"
                : "text-ink-400 hover:bg-emerald-50 hover:text-emerald-700",
            )}
            aria-label={article.status === "published" ? "Dépublier" : "Publier"}
            title={article.status === "published" ? "Dépublier" : "Publier"}
          >
            {article.status === "published" ? (
              <EyeOff className="h-3.5 w-3.5" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => void removeArticle(article)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-red-50 hover:text-red-600"
            aria-label={`Supprimer ${article.title}`}
            title="Supprimer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Actualités"
        description={`${news.items.length} articles au total · ${publishedCount} publiés sur le site. Gérez les contenus éditoriaux de l'association.`}
        actions={
          <Button variant="gold" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nouvelle actualité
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
            placeholder="Rechercher un titre, un auteur…"
            className="lg:max-w-sm"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-1 sm:justify-end">
            <Select
              aria-label="Filtrer par catégorie"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
              options={[
                { value: "", label: "Toutes les catégories" },
                ...newsCategories.map((item) => ({ value: item, label: item })),
              ]}
              className="w-full sm:w-[190px]"
            />
            <Select
              aria-label="Filtrer par statut"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              options={[
                { value: "", label: "Tous les statuts" },
                { value: "published", label: "Publié" },
                { value: "draft", label: "Brouillon" },
              ]}
              className="w-full sm:w-[150px]"
            />
            {filtersActive ? (
              <Button
                variant="ghost"
                onClick={() => {
                  setSearch("");
                  setCategory("");
                  setStatus("");
                  setPage(1);
                }}
                className="col-span-2 sm:col-auto"
              >
                <FilterX className="h-4 w-4" />
                Réinitialiser
              </Button>
            ) : null}
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          emptyTitle={filtersActive ? "Aucune actualité trouvée" : "Aucune actualité"}
          emptyDescription={
            filtersActive
              ? "Modifiez vos filtres ou votre recherche pour afficher d'autres articles."
              : "Commencez par rédiger votre première actualité pour animer le site."
          }
          emptyAction={
            filtersActive ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setCategory("");
                  setStatus("");
                }}
              >
                Réinitialiser les filtres
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={openCreate}>
                <Plus className="h-3.5 w-3.5" />
                Créer une actualité
              </Button>
            )
          }
          mobileRender={(article) => {
            const meta = publicationStatusMeta[article.status];
            return (
              <div className="space-y-3">
                <div className="flex gap-3">
                  {article.cover ? (
                    <img
                      src={article.cover}
                      alt=""
                      className="h-16 w-20 shrink-0 rounded-lg object-cover ring-1 ring-black/5"
                    />
                  ) : (
                    <span className="flex h-16 w-20 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-300">
                      <Newspaper className="h-5 w-5" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium leading-5 text-ink-900 line-clamp-2">
                      {article.title}
                    </p>
                    <p className="mt-0.5 text-[10px] text-ink-400">
                      {article.author} · {formatRelativeTime(article.publishedAt)}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <Badge tone={categoryTone[article.category]}>{article.category}</Badge>
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-ink-100 pt-2">
                  <span className="flex items-center gap-1 text-[10.5px] text-ink-400">
                    <Eye className="h-3.5 w-3.5" />
                    {formatNumber(article.views)} vues
                  </span>
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="sm" onClick={() => openEdit(article)}>
                      <Pencil className="h-3 w-3" />
                      Modifier
                    </Button>
                    <button
                      type="button"
                      onClick={() => void toggleStatus(article)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 hover:bg-ink-100"
                      aria-label={article.status === "published" ? "Dépublier" : "Publier"}
                    >
                      {article.status === "published" ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeArticle(article)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
                      aria-label="Supprimer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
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
          itemLabel="articles"
        />
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        size="xl"
        title={editing ? "Modifier l'actualité" : "Nouvelle actualité"}
        description="Renseignez les informations éditoriales. Les champs marqués d'un astérisque sont obligatoires."
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>
              Annuler
            </Button>
            {form.status === "published" ? (
              <Button onClick={() => commit("published")}>
                {editing ? "Enregistrer les modifications" : "Enregistrer et publier"}
              </Button>
            ) : (
              <>
                <Button variant="secondary" onClick={() => commit("draft")}>
                  Enregistrer le brouillon
                </Button>
                <Button variant="gold" onClick={() => commit("published")}>
                  Publier
                </Button>
              </>
            )}
          </>
        }
      >
        <div className="grid gap-5 md:grid-cols-[1.55fr_1fr]">
          <div className="space-y-4">
            <Input
              label="Titre"
              required
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              error={errors.title}
              placeholder="Ex. Gala d'excellence 2026 : célébrons les femmes de l'hospitalité"
              maxLength={140}
            />
            <Textarea
              label="Résumé"
              required
              value={form.summary}
              onChange={(event) =>
                setForm((current) => ({ ...current, summary: event.target.value }))
              }
              error={errors.summary}
              placeholder="Un paragraphe court affiché dans les listes et sur le site."
              maxLength={260}
              className="min-h-[88px]"
              hint={`${form.summary.length}/260 caractères`}
            />
            <Textarea
              label="Contenu"
              required
              value={form.content}
              onChange={(event) =>
                setForm((current) => ({ ...current, content: event.target.value }))
              }
              error={errors.content}
              placeholder="Rédigez le contenu de l'article. Séparez les paragraphes par une ligne vide."
              className="min-h-[220px]"
              hint={`${form.content.length} caractères · structuré en paragraphes`}
            />
          </div>

          <div className="space-y-4">
            <ImageUpload
              label="Image de couverture"
              value={form.cover}
              onChange={(value) => setForm((current) => ({ ...current, cover: value }))}
              hint="Format recommandé : 16:9, 1600 × 900 px, 8 Mo maximum."
            />
            {errors.cover ? <p className="text-xs text-red-600">{errors.cover}</p> : null}
            <Select
              label="Catégorie"
              required
              value={form.category}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  category: event.target.value as NewsCategory,
                }))
              }
              error={errors.category}
              placeholder="Sélectionner une catégorie"
              options={newsCategories.map((item) => ({ value: item, label: item }))}
            />
            <Select
              label="Auteur"
              required
              value={form.author}
              onChange={(event) => setForm((current) => ({ ...current, author: event.target.value }))}
              error={errors.author}
              placeholder="Sélectionner un auteur"
              options={authorOptions}
            />
            <Input
              label="Date de publication"
              type="date"
              required
              value={form.publishedAt}
              onChange={(event) =>
                setForm((current) => ({ ...current, publishedAt: event.target.value }))
              }
              error={errors.publishedAt}
            />
            <Select
              label="Statut de publication"
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  status: event.target.value as PublicationStatus,
                }))
              }
              options={[
                { value: "draft", label: "Brouillon" },
                { value: "published", label: "Publié" },
              ]}
              hint="Un brouillon reste visible uniquement dans l'administration."
            />
          </div>
        </div>
      </Modal>

      <p className="text-[10px] text-ink-400">
        Astuce : utilisez le bouton <Eye className="inline h-3 w-3" /> du tableau pour publier ou
        dépublier un article en un clic.{" "}
        <Link to="/admin/configuration" className="font-medium text-brand-700 underline-offset-2 hover:underline">
          Configurer les pages du site
        </Link>
      </p>
    </div>
  );
}
