import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  HelpCircle,
  Pencil,
  Plus,
  SearchX,
  Trash2,
} from "lucide-react";
import type { FaqItem } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select, Input, Textarea } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { Toggle } from "@/components/ui/Toggle";
import { EmptyState } from "@/components/ui/EmptyState";
import { useApp } from "@/context/DataContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import { formatRelativeTime } from "@/lib/format";

const categories = ["Adhésion", "Membre", "Événements", "Partenariat", "Documents", "Contact", "Autre"];

interface FaqFormState {
  question: string;
  answer: string;
  category: string;
  published: boolean;
  order: string;
}

function emptyForm(nextOrder: number): FaqFormState {
  return { question: "", answer: "", category: "Adhésion", published: true, order: String(nextOrder) };
}

export function FaqPage() {
  const { faqs, logActivity } = useApp();
  const confirm = useConfirm();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FaqItem | null>(null);
  const [form, setForm] = useState<FaqFormState>(() => emptyForm(1));
  const [errors, setErrors] = useState<Partial<Record<keyof FaqFormState, string>>>({});

  const publishedCount = faqs.items.filter((item) => item.published).length;
  const usedCategories = new Set(faqs.items.map((item) => item.category)).size;
  const topCategory = useMemo(() => {
    const counts = new Map<string, number>();
    faqs.items.forEach((item) => counts.set(item.category, (counts.get(item.category) ?? 0) + 1));
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";
  }, [faqs.items]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...faqs.items]
      .filter((item) => {
        const matchesSearch =
          !query || `${item.question} ${item.answer} ${item.category}`.toLowerCase().includes(query);
        const matchesCategory = !categoryFilter || item.category === categoryFilter;
        const matchesStatus =
          !statusFilter || (statusFilter === "published" ? item.published : !item.published);
        return matchesSearch && matchesCategory && matchesStatus;
      })
      .sort((a, b) => a.order - b.order);
  }, [faqs.items, search, categoryFilter, statusFilter]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm(faqs.items.length + 1));
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(item: FaqItem) {
    setEditing(item);
    setForm({
      question: item.question,
      answer: item.answer,
      category: item.category,
      published: item.published,
      order: String(item.order),
    });
    setErrors({});
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
  }

  function save() {
    const nextErrors: Partial<Record<keyof FaqFormState, string>> = {};
    if (form.question.trim().length < 10) nextErrors.question = "La question doit contenir au moins 10 caractères.";
    if (form.answer.trim().length < 20) nextErrors.answer = "Rédigez une réponse d'au moins 20 caractères.";
    if (!form.category) nextErrors.category = "Sélectionnez une catégorie.";
    const order = Number(form.order);
    if (!Number.isFinite(order) || order < 1) nextErrors.order = "Indiquez un ordre positif.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez les champs signalés.");
      return;
    }
    const payload = {
      question: form.question.trim(),
      answer: form.answer.trim(),
      category: form.category,
      published: form.published,
      order,
      updatedAt: new Date().toISOString(),
    };
    if (editing) {
      faqs.update(editing.id, payload);
      logActivity(`Modification de la question FAQ « ${payload.question} »`, "Contenus");
      toast.success("Question mise à jour", "La FAQ est à jour.");
    } else {
      faqs.create(payload);
      logActivity(`Ajout d'une question FAQ « ${payload.question} »`, "Contenus");
      toast.success("Question ajoutée", "Elle apparaît dans la liste de la FAQ.");
    }
    closeModal();
  }

  function togglePublished(item: FaqItem) {
    faqs.update(item.id, { published: !item.published, updatedAt: new Date().toISOString() });
    logActivity(
      `${item.published ? "Dépublication" : "Publication"} de la question « ${item.question} »`,
      "Contenus",
    );
    toast.success(
      item.published ? "Question masquée" : "Question publiée",
      item.published ? "Elle n'apparaît plus sur le site public." : "Elle est désormais visible sur le site.",
    );
  }

  function move(item: FaqItem, direction: -1 | 1) {
    const ordered = [...faqs.items].sort((a, b) => a.order - b.order);
    const index = ordered.findIndex((entry) => entry.id === item.id);
    const target = ordered[index + direction];
    if (!target) return;
    const currentOrder = item.order;
    faqs.update(item.id, { order: target.order, updatedAt: new Date().toISOString() });
    faqs.update(target.id, { order: currentOrder, updatedAt: new Date().toISOString() });
    logActivity(`Réorganisation de la FAQ « ${item.question} »`, "Contenus");
    toast.success("Ordre mis à jour", "La position de la question a été modifiée.");
  }

  async function remove(item: FaqItem) {
    const accepted = await confirm({
      title: "Supprimer cette question ?",
      message: (
        <>
          La question <strong>« {item.question} »</strong> sera définitivement supprimée de la FAQ.
        </>
      ),
      confirmLabel: "Supprimer",
      destructive: true,
    });
    if (!accepted) return;
    faqs.remove(item.id);
    logActivity(`Suppression de la question FAQ « ${item.question} »`, "Contenus");
    toast.success("Question supprimée", "L'élément a été retiré de la FAQ.");
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="FAQ"
        description="Répondez aux questions fréquentes des membres et des visiteurs, et organisez les réponses par thème."
        actions={
          <Button variant="gold" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nouvelle question
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Questions", value: faqs.items.length, helper: "Toutes catégories", icon: HelpCircle, tone: "bg-brand-50 text-brand-700" },
          { label: "Publiées", value: publishedCount, helper: `${faqs.items.length - publishedCount} masquée(s)`, icon: Eye, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Catégories", value: usedCategories, helper: "Thèmes représentés", icon: SearchX, tone: "bg-gold-50 text-gold-700" },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="flex items-center gap-3.5 p-4">
              <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", stat.tone)}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-xl font-semibold leading-none tracking-tight text-ink-900">{stat.value}</p>
                <p className="mt-1 text-[11.5px] font-medium text-ink-600">{stat.label}</p>
                <p className="mt-0.5 text-[10px] text-ink-400">{stat.helper}</p>
              </div>
            </Card>
          );
        })}
        <Card className="flex items-center gap-3.5 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
            <HelpCircle className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold leading-tight text-ink-900">{topCategory}</p>
            <p className="mt-1 text-[11.5px] font-medium text-ink-600">Thème principal</p>
            <p className="mt-0.5 text-[10px] text-ink-400">Catégorie la plus représentée</p>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Rechercher une question…"
            className="xl:max-w-sm"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex xl:ml-auto">
            <Select
              aria-label="Filtrer par catégorie"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              options={[
                { value: "", label: "Toutes les catégories" },
                ...Array.from(new Set([...categories, ...faqs.items.map((item) => item.category)])).map((category) => ({ value: category, label: category })),
              ]}
              className="w-full sm:w-[190px]"
            />
            <Select
              aria-label="Filtrer par statut"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              options={[
                { value: "", label: "Tous les statuts" },
                { value: "published", label: "Publiées" },
                { value: "draft", label: "Masquées" },
              ]}
              className="w-full sm:w-[160px]"
            />
            {search || categoryFilter || statusFilter ? (
              <Button
                variant="ghost"
                className="col-span-2 sm:col-auto"
                onClick={() => {
                  setSearch("");
                  setCategoryFilter("");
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
            icon={HelpCircle}
            title={search || categoryFilter || statusFilter ? "Aucune question trouvée" : "La FAQ est vide"}
            description={
              search || categoryFilter || statusFilter
                ? "Modifiez vos filtres pour afficher d'autres questions."
                : "Ajoutez les premières questions pour aider vos membres et vos visiteurs."
            }
            action={
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-3.5 w-3.5" />
                Ajouter une question
              </Button>
            }
            compact
            className="m-5"
          />
        ) : (
          <ul className="divide-y divide-ink-100">
            {filtered.map((item) => {
              const isOpen = expanded.includes(item.id);
              const position = faqs.items.filter((entry) => entry.order <= item.order).length;
              return (
                <li key={item.id} className="px-4 py-3 transition hover:bg-ink-50/30 sm:px-5">
                  <div className="flex items-start gap-3">
                    <div className="flex shrink-0 flex-col items-center gap-0.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => move(item, -1)}
                        disabled={position <= 1}
                        className="flex h-5 w-5 items-center justify-center rounded text-ink-300 transition hover:bg-ink-100 hover:text-ink-600 disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label="Monter la question"
                      >
                        <ChevronUp className="h-3 w-3" />
                      </button>
                      <span className="text-[9px] font-semibold tabular-nums text-ink-300">{item.order}</span>
                      <button
                        type="button"
                        onClick={() => move(item, 1)}
                        disabled={position >= faqs.items.length}
                        className="flex h-5 w-5 items-center justify-center rounded text-ink-300 transition hover:bg-ink-100 hover:text-ink-600 disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label="Descendre la question"
                      >
                        <ChevronDown className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpanded((current) =>
                            current.includes(item.id)
                              ? current.filter((id) => id !== item.id)
                              : [...current, item.id],
                          )
                        }
                        className="flex w-full items-start justify-between gap-3 text-left"
                        aria-expanded={isOpen}
                      >
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-medium leading-5 text-ink-900">{item.question}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <Badge tone="brand">{item.category}</Badge>
                            <Badge tone={item.published ? "emerald" : "slate"} dot>
                              {item.published ? "Publiée" : "Masquée"}
                            </Badge>
                            <span className="text-[9.5px] text-ink-400">Mise à jour {formatRelativeTime(item.updatedAt)}</span>
                          </div>
                        </div>
                        <ChevronDown className={cn("mt-1 h-4 w-4 shrink-0 text-ink-400 transition-transform", isOpen && "rotate-180")} />
                      </button>
                      {isOpen ? (
                        <p className="mt-2.5 rounded-lg bg-ink-50/60 px-3.5 py-2.5 text-[11.5px] leading-6 text-ink-600">
                          {item.answer}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => togglePublished(item)}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700"
                        aria-label={item.published ? "Masquer la question" : "Publier la question"}
                      >
                        {item.published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700"
                        aria-label="Modifier la question"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(item)}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-red-50 hover:text-red-600"
                        aria-label="Supprimer la question"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        size="lg"
        title={editing ? "Modifier la question" : "Nouvelle question fréquente"}
        description="La FAQ est affichée publiquement et peut être filtrée par catégorie."
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>Annuler</Button>
            <Button variant="gold" onClick={save}>{editing ? "Enregistrer" : "Ajouter la question"}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Question"
            required
            value={form.question}
            onChange={(event) => setForm((current) => ({ ...current, question: event.target.value }))}
            error={errors.question}
            placeholder="Comment devenir membre de l'AFSHCI ?"
          />
          <Textarea
            label="Réponse"
            required
            value={form.answer}
            onChange={(event) => setForm((current) => ({ ...current, answer: event.target.value }))}
            error={errors.answer}
            className="min-h-[150px]"
            placeholder="Rédigez une réponse claire et utile pour les visiteurs et les membres."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Catégorie"
              required
              value={form.category}
              onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
              error={errors.category}
              options={categories.map((category) => ({ value: category, label: category }))}
            />
            <Input
              label="Ordre d'affichage"
              type="number"
              min={1}
              value={form.order}
              onChange={(event) => setForm((current) => ({ ...current, order: event.target.value }))}
              error={errors.order}
              hint="Les nombres les plus petits sont affichés en premier."
            />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border border-ink-100 bg-ink-50/60 p-3.5">
            <div>
              <p className="text-[11px] font-medium text-ink-700">Publication sur le site</p>
              <p className="mt-0.5 text-[10px] leading-4 text-ink-400">
                Les questions masquées restent disponibles dans l&apos;administration.
              </p>
            </div>
            <Toggle
              checked={form.published}
              onChange={(checked) => setForm((current) => ({ ...current, published: checked }))}
              label="Publier la question"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
