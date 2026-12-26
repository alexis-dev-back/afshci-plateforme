import { useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  Download,
  Eye,
  EyeOff,
  FileArchive,
  FileSpreadsheet,
  FileText,
  Files,
  Pencil,
  SearchX,
  Trash2,
  Upload,
} from "lucide-react";
import type { DocumentItem } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select, Input } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { DataTable, type TableColumn } from "@/components/ui/DataTable";
import { Toggle } from "@/components/ui/Toggle";
import { Pagination } from "@/components/ui/Pagination";
import { useApp } from "@/context/DataContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import {
  downloadTextFile,
  formatDateShort,
  formatNumber,
  formatRelativeTime,
} from "@/lib/format";

const PAGE_SIZE = 8;
const documentCategories = ["Documents officiels", "Adhésion", "Rapports", "Formation", "Partenariats", "Communication", "Autre"];
const documentTypes: Array<DocumentItem["type"]> = ["PDF", "DOCX", "XLSX", "PPTX"];

const typeStyles: Record<DocumentItem["type"], { icon: typeof FileText; className: string }> = {
  PDF: { icon: FileText, className: "bg-red-50 text-red-600" },
  DOCX: { icon: FileText, className: "bg-sky-50 text-sky-600" },
  XLSX: { icon: FileSpreadsheet, className: "bg-emerald-50 text-emerald-600" },
  PPTX: { icon: FileArchive, className: "bg-gold-50 text-gold-700" },
};

interface DocumentFormState {
  name: string;
  category: string;
  type: DocumentItem["type"];
  size: string;
  published: boolean;
}

function emptyForm(): DocumentFormState {
  return { name: "", category: "Documents officiels", type: "PDF", size: "—", published: true };
}

function humanFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}

function inferType(filename: string): DocumentItem["type"] {
  const extension = filename.split(".").pop()?.toUpperCase() ?? "";
  return documentTypes.includes(extension as DocumentItem["type"])
    ? (extension as DocumentItem["type"])
    : "PDF";
}

export function DocumentsPage() {
  const { documents, logActivity } = useApp();
  const confirm = useConfirm();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentItem | null>(null);
  const [form, setForm] = useState<DocumentFormState>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof DocumentFormState, string>>>({});
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  const publishedCount = documents.items.filter((item) => item.published).length;
  const totalDownloads = documents.items.reduce((sum, item) => sum + item.downloads, 0);
  const usedCategories = new Set(documents.items.map((item) => item.category)).size;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...documents.items]
      .filter((item) => {
        const matchesSearch = !query || `${item.name} ${item.category} ${item.type}`.toLowerCase().includes(query);
        const matchesCategory = !categoryFilter || item.category === categoryFilter;
        const matchesType = !typeFilter || item.type === typeFilter;
        const matchesStatus = !statusFilter || (statusFilter === "published" ? item.published : !item.published);
        return matchesSearch && matchesCategory && matchesType && matchesStatus;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [documents.items, search, categoryFilter, typeFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const filtersActive = Boolean(search || categoryFilter || typeFilter || statusFilter);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm());
    setSelectedFile(null);
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(item: DocumentItem) {
    setEditing(item);
    setForm({
      name: item.name,
      category: item.category,
      type: item.type,
      size: item.size,
      published: item.published,
    });
    setSelectedFile(null);
    setErrors({});
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
    setSelectedFile(null);
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      toast.error("Fichier trop volumineux", "La taille maximale autorisée est de 20 Mo.");
      return;
    }
    setSelectedFile(file.name);
    setForm((current) => ({
      ...current,
      name: current.name || file.name.replace(/\.[^.]+$/, ""),
      type: inferType(file.name),
      size: humanFileSize(file.size),
    }));
    toast.info("Fichier prêt", "Le fichier est associé à la fiche. Aucun contenu binaire n'est conservé dans la maquette.");
    event.target.value = "";
  }

  function save() {
    const nextErrors: Partial<Record<keyof DocumentFormState, string>> = {};
    if (form.name.trim().length < 3) nextErrors.name = "Indiquez le nom du document.";
    if (!form.category) nextErrors.category = "Sélectionnez une catégorie.";
    if (!form.size.trim()) nextErrors.size = "Renseignez le poids du fichier.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez les champs signalés.");
      return;
    }
    const payload = {
      name: form.name.trim(),
      category: form.category,
      type: form.type,
      size: form.size.trim(),
      published: form.published,
    };
    if (editing) {
      documents.update(editing.id, payload);
      logActivity(`Modification du document « ${payload.name} »`, "Contenus");
      toast.success("Document mis à jour", "La fiche documentaire a été enregistrée.");
    } else {
      documents.create({
        ...payload,
        createdAt: new Date().toISOString(),
        downloads: 0,
      });
      logActivity(`Ajout du document « ${payload.name} »`, "Contenus");
      toast.success("Document ajouté", "Il est disponible dans la bibliothèque de documents.");
    }
    closeModal();
    setPage(1);
  }

  function togglePublished(item: DocumentItem) {
    documents.update(item.id, { published: !item.published });
    logActivity(
      `${item.published ? "Dépublication" : "Publication"} du document « ${item.name} »`,
      "Contenus",
    );
    toast.success(
      item.published ? "Document masqué" : "Document publié",
      item.published ? "Il n'est plus proposé au téléchargement." : "Il est proposé au téléchargement sur le site.",
    );
  }

  function download(item: DocumentItem) {
    downloadTextFile(
      `${item.name}.txt`,
      `AFSHCI — Document de démonstration\n\nTitre : ${item.name}\nCatégorie : ${item.category}\nFormat : ${item.type}\nPoids affiché : ${item.size}\n\nCe fichier texte remplace le document original dans cette maquette. Aucun contenu réel n'est associé à cette fiche.`,
    );
    documents.update(item.id, { downloads: item.downloads + 1 });
    logActivity(`Téléchargement simulé du document « ${item.name} »`, "Contenus");
    toast.success("Téléchargement simulé", "Un fichier texte de démonstration a été généré.");
  }

  async function remove(item: DocumentItem) {
    const accepted = await confirm({
      title: "Supprimer ce document ?",
      message: (
        <>
          Le document <strong>« {item.name} »</strong> sera définitivement retiré de la bibliothèque.
        </>
      ),
      confirmLabel: "Supprimer",
      destructive: true,
    });
    if (!accepted) return;
    documents.remove(item.id);
    logActivity(`Suppression du document « ${item.name} »`, "Contenus");
    toast.success("Document supprimé", "La fiche a été retirée de la bibliothèque.");
  }

  const columns: Array<TableColumn<DocumentItem>> = [
    {
      key: "document",
      header: "Document",
      render: (item) => {
        const style = typeStyles[item.type];
        const Icon = style.icon;
        return (
          <div className="flex items-center gap-2.5">
            <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", style.className)}>
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium text-ink-900">{item.name}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[9.5px] text-ink-400">
                <span className="font-semibold">{item.type}</span>
                <span className="text-ink-200">•</span>
                {item.size}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "category",
      header: "Catégorie",
      render: (item) => <Badge tone="brand">{item.category}</Badge>,
    },
    {
      key: "date",
      header: "Ajouté le",
      render: (item) => (
        <div>
          <p className="text-[11px] text-ink-700">{formatDateShort(item.createdAt)}</p>
          <p className="mt-0.5 text-[9.5px] text-ink-400">{formatRelativeTime(item.createdAt)}</p>
        </div>
      ),
    },
    {
      key: "downloads",
      header: "Téléchargements",
      render: (item) => (
        <span className="inline-flex items-center gap-1.5 text-[11px] tabular-nums text-ink-600">
          <Download className="h-3 w-3 text-ink-400" />
          {formatNumber(item.downloads)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Statut",
      render: (item) => (
        <Badge tone={item.published ? "emerald" : "slate"} dot>
          {item.published ? "Publié" : "Masqué"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (item) => (
        <div className="flex items-center justify-end gap-0.5">
          <button type="button" onClick={() => download(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700" aria-label={`Télécharger ${item.name}`}>
            <Download className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => togglePublished(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700" aria-label={item.published ? "Masquer" : "Publier"}>
            {item.published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
          <button type="button" onClick={() => openEdit(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700" aria-label={`Modifier ${item.name}`}>
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => void remove(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-red-50 hover:text-red-600" aria-label={`Supprimer ${item.name}`}>
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Documents"
        description="Centralisez les documents officiels, formulaires, rapports et supports mis à disposition des membres."
        actions={
          <Button variant="gold" onClick={openCreate}>
            <Upload className="h-4 w-4" />
            Ajouter un document
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Documents", value: documents.items.length, helper: "Bibliothèque locale", icon: Files, tone: "bg-brand-50 text-brand-700" },
          { label: "Publiés", value: publishedCount, helper: `${documents.items.length - publishedCount} masqué(s)`, icon: Eye, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Téléchargements", value: totalDownloads, helper: "Cumul simulé", icon: Download, tone: "bg-gold-50 text-gold-700" },
          { label: "Catégories", value: usedCategories, helper: "Classement des fichiers", icon: FileArchive, tone: "bg-sky-50 text-sky-700" },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="flex items-center gap-3.5 p-4">
              <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", stat.tone)}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-xl font-semibold leading-none tracking-tight text-ink-900">
                  {typeof stat.value === "number" ? formatNumber(stat.value) : stat.value}
                </p>
                <p className="mt-1 text-[11.5px] font-medium text-ink-600">{stat.label}</p>
                <p className="mt-0.5 text-[10px] text-ink-400">{stat.helper}</p>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-brand-100 bg-brand-50/60 px-3.5 py-2.5 text-[10.5px] leading-5 text-brand-800">
        <Upload className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Les fichiers ne sont pas réellement stockés ni téléversés dans cette maquette. Les
          téléchargements génèrent un fichier texte de démonstration.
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
            placeholder="Rechercher un document…"
            className="xl:max-w-xs"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex xl:ml-auto">
            <Select
              aria-label="Filtrer par catégorie"
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setPage(1);
              }}
              options={[
                { value: "", label: "Toutes les catégories" },
                ...Array.from(new Set([...documentCategories, ...documents.items.map((item) => item.category)])).map((category) => ({ value: category, label: category })),
              ]}
              className="w-full sm:w-[180px]"
            />
            <Select
              aria-label="Filtrer par format"
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value);
                setPage(1);
              }}
              options={[
                { value: "", label: "Tous les formats" },
                ...documentTypes.map((type) => ({ value: type, label: type })),
              ]}
              className="w-full sm:w-[140px]"
            />
            <Select
              aria-label="Filtrer par statut"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              options={[
                { value: "", label: "Tous les statuts" },
                { value: "published", label: "Publiés" },
                { value: "draft", label: "Masqués" },
              ]}
              className="w-full sm:w-[150px]"
            />
            {filtersActive ? (
              <Button
                variant="ghost"
                className="col-span-2 sm:col-auto"
                onClick={() => {
                  setSearch("");
                  setCategoryFilter("");
                  setTypeFilter("");
                  setStatusFilter("");
                  setPage(1);
                }}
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
          emptyTitle="Aucun document trouvé"
          emptyDescription="Modifiez vos filtres ou ajoutez un nouveau document à la bibliothèque."
          emptyAction={
            <Button size="sm" onClick={openCreate}>
              <Upload className="h-3.5 w-3.5" /> Ajouter un document
            </Button>
          }
          mobileRender={(item) => {
            const style = typeStyles[item.type];
            const Icon = style.icon;
            return (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", style.className)}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-ink-900">{item.name}</p>
                      <p className="text-[9.5px] text-ink-400">{item.type} · {item.size}</p>
                    </div>
                  </div>
                  <Badge tone={item.published ? "emerald" : "slate"} dot>{item.published ? "Publié" : "Masqué"}</Badge>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[9.5px] text-ink-400">
                  <Badge tone="brand">{item.category}</Badge>
                  <span className="flex items-center gap-1"><Download className="h-3 w-3" />{formatNumber(item.downloads)}</span>
                  <span>· {formatDateShort(item.createdAt)}</span>
                </div>
                <div className="mt-2.5 flex justify-end gap-0.5 border-t border-ink-100 pt-2">
                  <button type="button" onClick={() => download(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 hover:bg-brand-50 hover:text-brand-700" aria-label="Télécharger"><Download className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => togglePublished(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 hover:bg-brand-50 hover:text-brand-700" aria-label="Changer la visibilité">{item.published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</button>
                  <button type="button" onClick={() => openEdit(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 hover:bg-brand-50 hover:text-brand-700" aria-label="Modifier"><Pencil className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => void remove(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 hover:bg-red-50 hover:text-red-600" aria-label="Supprimer"><Trash2 className="h-3.5 w-3.5" /></button>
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
          itemLabel="documents"
        />
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        size="lg"
        title={editing ? "Modifier le document" : "Ajouter un document"}
        description="Renseignez les métadonnées du document. Le fichier binaire n'est pas conservé dans la maquette."
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>Annuler</Button>
            <Button variant="gold" onClick={save}>{editing ? "Enregistrer" : "Ajouter à la bibliothèque"}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-ink-300 bg-ink-50/60 px-4 py-6 text-center transition hover:border-brand-300 hover:bg-brand-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink-400 shadow-sm">
              <Upload className="h-4 w-4" />
            </span>
            <p className="mt-2 text-[12px] font-medium text-ink-700">
              {selectedFile ?? "Cliquez pour sélectionner un fichier"}
            </p>
            <p className="mt-0.5 text-[10px] text-ink-400">PDF, DOCX, XLSX ou PPTX — 20 Mo maximum (simulation)</p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
              className="sr-only"
              onChange={handleFile}
            />
          </div>

          <Input
            label="Nom du document"
            required
            value={form.name}
            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            error={errors.name}
            placeholder="Rapport d'activités 2026"
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Catégorie"
              required
              value={form.category}
              onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
              error={errors.category}
              options={documentCategories.map((category) => ({ value: category, label: category }))}
            />
            <Select
              label="Format"
              value={form.type}
              onChange={(event) => setForm((current) => ({ ...current, type: event.target.value as DocumentItem["type"] }))}
              options={documentTypes.map((type) => ({ value: type, label: type }))}
            />
            <Input
              label="Poids affiché"
              required
              value={form.size}
              onChange={(event) => setForm((current) => ({ ...current, size: event.target.value }))}
              error={errors.size}
              placeholder="1,2 Mo"
            />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border border-ink-100 bg-ink-50/60 p-3.5">
            <div>
              <p className="text-[11px] font-medium text-ink-700">Publication</p>
              <p className="mt-0.5 text-[10px] leading-4 text-ink-400">
                Un document publié est proposé au téléchargement sur le site public.
              </p>
            </div>
            <Toggle
              checked={form.published}
              onChange={(checked) => setForm((current) => ({ ...current, published: checked }))}
              label="Publier le document"
            />
          </div>
          <p className="text-[9.5px] leading-4 text-ink-400">
            Le téléchargement simulé génère un fichier texte contenant les métadonnées. Aucun fichier
            original n&apos;est stocké.
          </p>
        </div>
      </Modal>
    </div>
  );
}
