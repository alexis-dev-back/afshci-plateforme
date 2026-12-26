import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Eye,
  Film,
  FolderPlus,
  ImageIcon,
  Images,
  Pencil,
  Play,
  SearchX,
  Trash2,
  Upload,
} from "lucide-react";
import type { MediaItem, MediaType } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SearchInput } from "@/components/ui/SearchInput";
import { Input, Select, Textarea } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { useApp } from "@/context/DataContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import { useSimulatedLoading } from "@/hooks/useUi";
import { cn } from "@/lib/cn";
import { formatDateShort, truncate } from "@/lib/format";

const PAGE_SIZE = 9;

interface MediaFormState {
  name: string;
  type: MediaType;
  url: string;
  poster: string;
  albumId: string;
  description: string;
}

function emptyMediaForm(albumId = ""): MediaFormState {
  return {
    name: "",
    type: "image",
    url: "",
    poster: "",
    albumId,
    description: "",
  };
}

type MediaErrors = Partial<Record<keyof MediaFormState, string>>;

interface AlbumFormState {
  name: string;
  description: string;
  cover: string;
}

export function MediaPage() {
  const { media, albums, logActivity } = useApp();
  const confirm = useConfirm();
  const toast = useToast();
  const loading = useSimulatedLoading();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<MediaType | "all">("all");
  const [albumFilter, setAlbumFilter] = useState("");
  const [page, setPage] = useState(1);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [albumModalOpen, setAlbumModalOpen] = useState(false);
  const [editingMedia, setEditingMedia] = useState<MediaItem | null>(null);
  const [preview, setPreview] = useState<MediaItem | null>(null);
  const [form, setForm] = useState<MediaFormState>(() => emptyMediaForm());
  const [errors, setErrors] = useState<MediaErrors>({});
  const [albumForm, setAlbumForm] = useState<AlbumFormState>({ name: "", description: "", cover: "" });
  const [albumErrors, setAlbumErrors] = useState<Partial<Record<keyof AlbumFormState, string>>>({});
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const action = searchParams.get("action");
    if (action !== "importer" && action !== "nouveau") return;
    setEditingMedia(null);
    setForm(emptyMediaForm(albumFilter));
    setErrors({});
    setMediaModalOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete("action");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, albumFilter]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...media.items]
      .filter((item) => {
        const matchesSearch =
          !query ||
          `${item.name} ${item.description} ${albumName(item.albumId)}`
            .toLowerCase()
            .includes(query);
        const matchesType = typeFilter === "all" || item.type === typeFilter;
        const matchesAlbum = !albumFilter || item.albumId === albumFilter;
        return matchesSearch && matchesType && matchesAlbum;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [media.items, search, typeFilter, albumFilter, albums.items]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const imageCount = media.items.filter((item) => item.type === "image").length;
  const videoCount = media.items.length - imageCount;
  const filtersActive = Boolean(search || typeFilter !== "all" || albumFilter);

  function albumName(id: string): string {
    return albums.items.find((album) => album.id === id)?.name ?? "Non classé";
  }

  function openCreate() {
    setEditingMedia(null);
    setForm(emptyMediaForm(albumFilter));
    setErrors({});
    setMediaModalOpen(true);
  }

  function openEdit(item: MediaItem) {
    setEditingMedia(item);
    setForm({
      name: item.name,
      type: item.type,
      url: item.url,
      poster: item.poster ?? "",
      albumId: item.albumId,
      description: item.description,
    });
    setErrors({});
    setPreview(null);
    setMediaModalOpen(true);
  }

  function closeMediaModal() {
    setMediaModalOpen(false);
    setEditingMedia(null);
  }

  function saveMedia() {
    const nextErrors: MediaErrors = {};
    if (form.name.trim().length < 2) nextErrors.name = "Donnez un nom au média.";
    if (form.type === "image" && !form.url)
      nextErrors.url = "Importez une image pour ce média.";
    if (form.type === "video" && !form.url.trim())
      nextErrors.url = "Indiquez l'URL de la vidéo.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Média incomplet", "Vérifiez les informations du média avant d'enregistrer.");
      return;
    }

    const approximateSize =
      form.type === "image" && form.url.startsWith("data:")
        ? `${(form.url.length * 0.75 / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`
        : editingMedia?.size ?? "Lien vidéo";

    if (editingMedia) {
      media.update(editingMedia.id, {
        name: form.name.trim(),
        type: form.type,
        url: form.url,
        poster: form.type === "video" ? form.poster || undefined : undefined,
        albumId: form.albumId,
        description: form.description.trim(),
        size: approximateSize,
      });
      logActivity(`Modification du média « ${form.name.trim()} »`, "Médias");
      toast.success("Média mis à jour", "Les informations ont été enregistrées.");
    } else {
      media.create({
        name: form.name.trim(),
        type: form.type,
        url: form.url,
        poster: form.type === "video" ? form.poster || undefined : undefined,
        albumId: form.albumId,
        description: form.description.trim(),
        size: approximateSize,
        createdAt: new Date().toISOString(),
      });
      logActivity(
        `Import du média « ${form.name.trim()} » (${form.type === "image" ? "image" : "vidéo"})`,
        "Médias",
      );
      toast.success("Média importé", "Le fichier a été ajouté à la galerie locale.");
    }
    closeMediaModal();
    setPage(1);
  }

  async function removeMedia(item: MediaItem) {
    const accepted = await confirm({
      title: "Supprimer ce média ?",
      message: (
        <>
          Le média <strong>« {item.name} »</strong> sera retiré de la galerie. Cette action ne peut
          pas être annulée.
        </>
      ),
      confirmLabel: "Supprimer",
      destructive: true,
    });
    if (!accepted) return;
    media.remove(item.id);
    setPreview(null);
    logActivity(`Suppression du média « ${item.name} »`, "Médias");
    toast.success("Média supprimé", "Le fichier a été retiré de la galerie.");
  }

  function saveAlbum() {
    const nextErrors: Partial<Record<keyof AlbumFormState, string>> = {};
    if (albumForm.name.trim().length < 2) nextErrors.name = "Donnez un nom à l'album.";
    if (!albumForm.cover) nextErrors.cover = "Ajoutez une image de couverture.";
    setAlbumErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    albums.create({
      name: albumForm.name.trim(),
      description: albumForm.description.trim(),
      cover: albumForm.cover,
      createdAt: new Date().toISOString(),
    });
    logActivity(`Création de l'album média « ${albumForm.name.trim()} »`, "Médias");
    toast.success("Album créé", "Vous pouvez désormais y classer vos médias.");
    setAlbumModalOpen(false);
    setAlbumForm({ name: "", description: "", cover: "" });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Galerie média"
        description={`${media.items.length} médias · ${imageCount} images et ${videoCount} vidéos répartis dans ${albums.items.length} albums. Importez, classez et prévisualisez vos fichiers.`}
        actions={
          <>
            <Button variant="outline" onClick={() => setAlbumModalOpen(true)}>
              <FolderPlus className="h-4 w-4" />
              Nouvel album
            </Button>
            <Button variant="gold" onClick={openCreate}>
              <Upload className="h-4 w-4" />
              Importer un média
            </Button>
          </>
        }
      />

      <Card>
        <div className="space-y-3 border-b border-ink-100 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Rechercher un média…"
              className="lg:max-w-sm"
            />
            <div className="flex flex-1 flex-wrap items-center gap-2 lg:justify-end">
              <div className="flex rounded-lg border border-ink-200 bg-white p-0.5">
                {[
                  { value: "all" as const, label: "Tous", count: media.items.length },
                  { value: "image" as const, label: "Images", count: imageCount },
                  { value: "video" as const, label: "Vidéos", count: videoCount },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setTypeFilter(option.value);
                      setPage(1);
                    }}
                    className={cn(
                      "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium transition",
                      typeFilter === option.value
                        ? "bg-brand-900 text-white"
                        : "text-ink-500 hover:text-ink-800",
                    )}
                  >
                    {option.label}
                    <span
                      className={cn(
                        "text-[9px]",
                        typeFilter === option.value ? "text-white/60" : "text-ink-400",
                      )}
                    >
                      {option.count}
                    </span>
                  </button>
                ))}
              </div>
              {filtersActive ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setTypeFilter("all");
                    setAlbumFilter("");
                    setPage(1);
                  }}
                >
                  <SearchX className="h-3.5 w-3.5" />
                  Réinitialiser
                </Button>
              ) : null}
            </div>
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => {
                setAlbumFilter("");
                setPage(1);
              }}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition",
                !albumFilter
                  ? "border-brand-900 bg-brand-900 text-white"
                  : "border-ink-200 bg-white text-ink-500 hover:border-brand-200 hover:text-brand-800",
              )}
            >
              Tous les albums ({media.items.length})
            </button>
            {albums.items.map((album) => {
              const count = media.items.filter((item) => item.albumId === album.id).length;
              return (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => {
                    setAlbumFilter(album.id);
                    setPage(1);
                  }}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition",
                    albumFilter === album.id
                      ? "border-brand-900 bg-brand-900 text-white"
                      : "border-ink-200 bg-white text-ink-500 hover:border-brand-200 hover:text-brand-800",
                  )}
                >
                  {album.name} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="overflow-hidden rounded-xl border border-ink-100">
                <div className="aspect-video animate-pulse bg-ink-100" />
                <div className="space-y-2 p-3">
                  <div className="h-3 w-2/3 animate-pulse rounded bg-ink-100" />
                  <div className="h-2 w-1/3 animate-pulse rounded bg-ink-100" />
                </div>
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Images}
            title="Aucun média trouvé"
            description={
              filtersActive
                ? "Modifiez la recherche ou les filtres pour retrouver vos fichiers."
                : "Importez vos premières images et vidéos pour constituer la galerie."
            }
            action={
              <Button size="sm" onClick={openCreate}>
                <Upload className="h-3.5 w-3.5" />
                Importer un média
              </Button>
            }
            compact
            className="m-5"
          />
        ) : (
          <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
            {rows.map((item) => {
              const src = item.type === "image" ? item.url : item.poster;
              return (
                <div
                  key={item.id}
                  className="group overflow-hidden rounded-xl border border-ink-200/80 bg-white transition hover:shadow-card"
                >
                  <div className="relative aspect-video overflow-hidden bg-ink-100">
                    {src ? (
                      <img
                        src={src}
                        alt={item.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-ink-300">
                        <ImageIcon className="h-8 w-8" />
                      </div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-brand-950/45 opacity-0 transition group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => setPreview(item)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink-700 shadow-sm transition hover:bg-brand-50 hover:text-brand-800"
                        aria-label={`Prévisualiser ${item.name}`}
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink-700 shadow-sm transition hover:bg-brand-50 hover:text-brand-800"
                        aria-label={`Modifier ${item.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeMedia(item)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-red-600 shadow-sm transition hover:bg-red-50"
                        aria-label={`Supprimer ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="absolute left-2 top-2 flex gap-1.5">
                      <Badge tone={item.type === "video" ? "gold" : "brand"} className="bg-white/95">
                        {item.type === "video" ? (
                          <>
                            <Film className="h-3 w-3" /> Vidéo
                          </>
                        ) : (
                          <>
                            <ImageIcon className="h-3 w-3" /> Image
                          </>
                        )}
                      </Badge>
                    </div>
                    {item.type === "video" ? (
                      <button
                        type="button"
                        onClick={() => setPreview(item)}
                        className="absolute inset-0 m-auto flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-brand-900 shadow-sm transition hover:scale-105"
                        aria-label="Lire la vidéo"
                      >
                        <Play className="ml-0.5 h-4 w-4 fill-current" />
                      </button>
                    ) : null}
                  </div>
                  <div className="p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium text-ink-900">{item.name}</p>
                        <p className="mt-0.5 truncate text-[10px] text-ink-400">
                          {albumName(item.albumId)} · {formatDateShort(item.createdAt)}
                        </p>
                      </div>
                      <span className="shrink-0 text-[9px] text-ink-400">{item.size}</span>
                    </div>
                    {item.description ? (
                      <p className="mt-1.5 text-[10.5px] leading-4 text-ink-500 line-clamp-1">
                        {truncate(item.description, 100)}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <Pagination
          page={safePage}
          pageSize={PAGE_SIZE}
          totalItems={filtered.length}
          onPageChange={setPage}
          itemLabel="médias"
        />
      </Card>

      <Modal
        open={mediaModalOpen}
        onClose={closeMediaModal}
        size="lg"
        title={editingMedia ? "Modifier le média" : "Importer un média"}
        description="Ajoutez une image par son adresse ou un fichier depuis votre appareil ; le média est enregistré dans la galerie sur le serveur."
        footer={
          <>
            <Button variant="outline" onClick={closeMediaModal}>
              Annuler
            </Button>
            <Button variant="gold" onClick={saveMedia}>
              {editingMedia ? "Enregistrer" : "Ajouter à la galerie"}
            </Button>
          </>
        }
      >
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-4">
            <Select
              label="Type de média"
              value={form.type}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  type: event.target.value as MediaType,
                  url: "",
                  poster: "",
                }))
              }
              options={[
                { value: "image", label: "Image" },
                { value: "video", label: "Vidéo" },
              ]}
            />
            <Input
              label="Nom du média"
              required
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              error={errors.name}
              placeholder="Ex. Gala d'excellence — salle"
            />
            <Select
              label="Album"
              value={form.albumId}
              onChange={(event) => setForm((current) => ({ ...current, albumId: event.target.value }))}
              options={[
                { value: "", label: "Non classé" },
                ...albums.items.map((album) => ({ value: album.id, label: album.name })),
              ]}
            />
            <Textarea
              label="Description"
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
              placeholder="Décrivez le contenu et le contexte de ce média."
              className="min-h-[90px]"
            />
          </div>
          <div className="space-y-4">
            {form.type === "image" ? (
              <>
                <ImageUpload
                  label="Fichier image"
                  value={form.url}
                  onChange={(value) => setForm((current) => ({ ...current, url: value }))}
                  hint="JPG, PNG ou WebP. Compression automatique."
                />
                {errors.url ? <p className="text-xs text-red-600">{errors.url}</p> : null}
              </>
            ) : (
              <>
                <Input
                  label="URL de la vidéo"
                  required
                  value={form.url}
                  onChange={(event) => setForm((current) => ({ ...current, url: event.target.value }))}
                  error={errors.url}
                  placeholder="https://videos.exemple.ci/fichier.mp4"
                  hint="La lecture vidéo est simulée dans cette maquette."
                />
                <ImageUpload
                  label="Miniature (poster)"
                  value={form.poster}
                  onChange={(value) => setForm((current) => ({ ...current, poster: value }))}
                  hint="Image affichée avant lecture."
                />
              </>
            )}
            <div className="rounded-lg border border-ink-100 bg-ink-50/60 p-3.5">
              <p className="text-[11px] font-medium text-ink-700">Prévisualisation</p>
              <p className="mt-1 text-[10.5px] leading-5 text-ink-500">
                Utilisez l'icône œil de la galerie pour afficher le média en grand avant de le
                diffuser.
              </p>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        size="xl"
        title={preview?.name ?? "Aperçu du média"}
        description={preview ? `${albumName(preview.albumId)} · ${formatDateShort(preview.createdAt)}` : undefined}
        footer={
          preview ? (
            <>
              <Button
                variant="dangerSoft"
                className="mr-auto"
                onClick={() => void removeMedia(preview)}
              >
                <Trash2 className="h-4 w-4" />
                Supprimer
              </Button>
              <Button variant="outline" onClick={() => setPreview(null)}>
                Fermer
              </Button>
              <Button onClick={() => openEdit(preview)}>
                <Pencil className="h-4 w-4" />
                Modifier
              </Button>
            </>
          ) : null
        }
      >
        {preview ? (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-lg bg-ink-950">
              {preview.type === "image" ? (
                <img
                  src={preview.url}
                  alt={preview.name}
                  className="mx-auto max-h-[480px] w-full object-contain"
                />
              ) : (
                <div className="relative flex aspect-video items-center justify-center overflow-hidden">
                  {preview.poster ? (
                    <img
                      src={preview.poster}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover opacity-55"
                    />
                  ) : null}
                  <div className="relative z-10 text-center">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-brand-900">
                      <Play className="ml-1 h-5 w-5 fill-current" />
                    </span>
                    <p className="mt-3 text-xs font-medium text-white">Aperçu vidéo simulé</p>
                    <p className="mt-1 text-[10px] text-white/60">
                      La lecture sera disponible après intégration du backend.
                    </p>
                  </div>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={preview.type === "video" ? "gold" : "brand"}>
                {preview.type === "video" ? "Vidéo" : "Image"}
              </Badge>
              <Badge tone="slate">{preview.size}</Badge>
              <Badge tone="slate">{albumName(preview.albumId)}</Badge>
            </div>
            <p className="text-sm leading-6 text-ink-600">
              {preview.description || "Aucune description pour ce média."}
            </p>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={albumModalOpen}
        onClose={() => setAlbumModalOpen(false)}
        size="md"
        title="Créer un album"
        description="Regroupez vos médias par thématique."
        footer={
          <>
            <Button variant="outline" onClick={() => setAlbumModalOpen(false)}>
              Annuler
            </Button>
            <Button onClick={saveAlbum}>Créer l'album</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Nom de l'album"
            required
            value={albumForm.name}
            onChange={(event) => setAlbumForm((current) => ({ ...current, name: event.target.value }))}
            error={albumErrors.name}
            placeholder="Ex. Galerie du gala 2026"
          />
          <Textarea
            label="Description"
            value={albumForm.description}
            onChange={(event) =>
              setAlbumForm((current) => ({ ...current, description: event.target.value }))
            }
            placeholder="Décrivez le contenu de cet album."
            className="min-h-[80px]"
          />
          <ImageUpload
            label="Image de couverture"
            value={albumForm.cover}
            onChange={(value) => setAlbumForm((current) => ({ ...current, cover: value }))}
            hint="Cette image représentera l'album."
          />
          {albumErrors.cover ? <p className="text-xs text-red-600">{albumErrors.cover}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
