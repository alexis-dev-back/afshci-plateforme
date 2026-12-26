import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Check,
  CheckCircle2,
  Download,
  Eye,
  Info,
  Mail,
  MapPin,
  Phone,
  UserPlus,
  X,
  XCircle,
} from "lucide-react";
import type { Application, RequestStatus } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { SearchInput } from "@/components/ui/SearchInput";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Textarea } from "@/components/ui/Form";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { useApp } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import { useSimulatedLoading } from "@/hooks/useUi";
import {
  downloadCsv,
  formatDate,
  formatDateShort,
  formatRelativeTime,
} from "@/lib/format";
import { requestStatusMeta } from "@/lib/labels";

const PAGE_SIZE = 5;

const statusTabs: Array<{ value: RequestStatus | "all"; label: string }> = [
  { value: "all", label: "Toutes" },
  { value: "pending", label: "En attente" },
  { value: "info", label: "Complément demandé" },
  { value: "approved", label: "Acceptées" },
  { value: "rejected", label: "Rejetées" },
];

export function ApplicationsPage() {
  const { applications, members, logActivity } = useApp();
  const { user } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();
  const loading = useSimulatedLoading();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState<RequestStatus | "all">("all");
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Application | null>(null);
  const [infoTarget, setInfoTarget] = useState<Application | null>(null);
  const [actionText, setActionText] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (searchParams.has("q")) {
      const next = new URLSearchParams(searchParams);
      next.delete("q");
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...applications.items]
      .filter((application) => {
        const matchesTab = tab === "all" || application.status === tab;
        const matchesSearch =
          !query ||
          `${application.firstName} ${application.lastName} ${application.company} ${application.email} ${application.function} ${application.city}`
            .toLowerCase()
            .includes(query);
        return matchesTab && matchesSearch;
      })
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }, [applications.items, tab, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const selected = selectedId ? applications.items.find((item) => item.id === selectedId) ?? null : null;
  const pendingCount = applications.items.filter((item) => item.status === "pending").length;

  function countsFor(value: RequestStatus | "all"): number {
    if (value === "all") return applications.items.length;
    return applications.items.filter((item) => item.status === value).length;
  }

  function openAction(target: Application, type: "reject" | "info") {
    setActionText(
      type === "info"
        ? `Bonjour ${target.firstName},\n\nMerci pour votre demande d'adhésion à l'AFSHCI. Afin de compléter votre dossier, nous vous invitons à nous transmettre :\n\n- \n\nNous restons à votre disposition pour toute question.\n\nBien cordialement,\nL'équipe AFSHCI`
        : "",
    );
    setActionError("");
    setSelectedId(null);
    if (type === "reject") setRejectTarget(target);
    else setInfoTarget(target);
  }

  async function acceptApplication(application: Application) {
    const duplicate = members.items.find(
      (member) => member.email.toLowerCase() === application.email.toLowerCase(),
    );
    const accepted = await confirm({
      title: "Accepter cette demande d'adhésion ?",
      message: (
        <>
          <strong>{application.firstName} {application.lastName}</strong> sera ajouté
          {duplicate ? " au registre (une fiche existe déjà avec cet e-mail)" : " au registre des membres"}
          . La demande sera marquée comme acceptée.
        </>
      ),
      confirmLabel: "Accepter et ajouter",
    });
    if (!accepted) return;

    const processedAt = new Date().toISOString();
    applications.update(application.id, {
      status: "approved",
      processedAt,
      processedBy: `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim(),
      note: duplicate
        ? "Dossier accepté. Une fiche membre existait déjà avec cette adresse e-mail."
        : "Dossier accepté. Fiche membre créée automatiquement.",
    });

    if (!duplicate) {
      members.create({
        firstName: application.firstName,
        lastName: application.lastName,
        function: application.function,
        company: application.company,
        phone: application.phone,
        email: application.email,
        joinDate: processedAt.slice(0, 10),
        status: "active",
        membershipType: "Membre active",
        city: application.city,
        bio: application.message,
      });
    }

    logActivity(
      `Acceptation de la demande d'adhésion de ${application.firstName} ${application.lastName}`,
      "Adhésions",
    );
    toast.success(
      "Demande acceptée",
      duplicate
        ? "La demande est validée. Une fiche membre existait déjà."
        : "La demande est validée et la fiche membre a été créée.",
    );
    setSelectedId(null);
  }

  function rejectApplication() {
    if (!rejectTarget) return;
    if (actionText.trim().length < 10) {
      setActionError("Indiquez un motif d'au moins 10 caractères.");
      return;
    }
    const processedAt = new Date().toISOString();
    applications.update(rejectTarget.id, {
      status: "rejected",
      processedAt,
      processedBy: `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim(),
      note: actionText.trim(),
    });
    logActivity(
      `Rejet de la demande d'adhésion de ${rejectTarget.firstName} ${rejectTarget.lastName}`,
      "Adhésions",
    );
    toast.success("Demande rejetée", "Le motif a été enregistré dans le dossier.");
    setRejectTarget(null);
    setActionText("");
  }

  function requestInfo() {
    if (!infoTarget) return;
    if (actionText.trim().length < 10) {
      setActionError("Rédigez un message d'au moins 10 caractères.");
      return;
    }
    const processedAt = new Date().toISOString();
    applications.update(infoTarget.id, {
      status: "info",
      processedAt,
      processedBy: `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim(),
      note: actionText.trim(),
    });
    logActivity(
      `Demande d'informations complémentaires à ${infoTarget.firstName} ${infoTarget.lastName}`,
      "Adhésions",
    );
    toast.success(
      "Message enregistré",
      "La demande est marquée « Complément demandé ». Aucun e-mail réel n'est envoyé dans cette maquette.",
    );
    setInfoTarget(null);
    setActionText("");
  }

  function exportApplications() {
    const source = filtered.length > 0 ? filtered : applications.items;
    downloadCsv(`afshci-demandes-adhesion-${new Date().toISOString().slice(0, 10)}.csv`, [
      [
        "Prénom",
        "Nom",
        "Fonction",
        "Établissement",
        "E-mail",
        "Téléphone",
        "Ville",
        "Date de soumission",
        "Statut",
      ],
      ...source.map((application) => [
        application.firstName,
        application.lastName,
        application.function,
        application.company,
        application.email,
        application.phone,
        application.city,
        formatDateShort(application.submittedAt),
        requestStatusMeta[application.status].label,
      ]),
    ]);
    logActivity(`Export des demandes d'adhésion (${source.length})`, "Adhésions");
    toast.success("Demandes exportées", `${source.length} demandes ont été exportées au format CSV.`);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Demandes d'adhésion"
        description={`${pendingCount} demande${pendingCount > 1 ? "s" : ""} en attente de traitement. Examinez les dossiers, demandez des compléments ou validez l'entrée dans le réseau.`}
        actions={
          <Button variant="outline" onClick={exportApplications}>
            <Download className="h-4 w-4" />
            Exporter
          </Button>
        }
      />

      <Card>
        <div className="border-b border-ink-100 px-4 pt-4 sm:px-5">
          <Tabs
            items={statusTabs.map((item) => ({
              value: item.value,
              label: item.label,
              count: countsFor(item.value),
            }))}
            value={tab}
            onChange={(value) => {
              setTab(value);
              setPage(1);
            }}
          />
        </div>
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Rechercher un demandeur, un établissement…"
            className="sm:max-w-sm"
          />
          <div className="flex flex-1 items-center gap-2 sm:justify-end">
            <Badge tone={tab === "pending" ? "amber" : "slate"}>
              {filtered.length} dossier{filtered.length > 1 ? "s" : ""}
            </Badge>
            {tab === "pending" ? (
              <p className="text-[10px] text-ink-400">Objectif de traitement : 10 jours ouvrés</p>
            ) : null}
          </div>
        </div>

        {loading ? (
          <div className="space-y-4 p-5">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex items-start gap-3 rounded-xl border border-ink-100 p-4">
                <div className="h-10 w-10 animate-pulse rounded-full bg-ink-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 animate-pulse rounded bg-ink-100" />
                  <div className="h-2 w-1/2 animate-pulse rounded bg-ink-100" />
                  <div className="h-2 w-2/3 animate-pulse rounded bg-ink-100" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={UserPlus}
            title="Aucune demande"
            description={
              search
                ? "Aucune demande ne correspond à votre recherche."
                : "Aucune demande ne correspond à ce filtre pour le moment."
            }
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setTab("all");
                }}
              >
                Afficher toutes les demandes
              </Button>
            }
            compact
            className="m-5"
          />
        ) : (
          <ul className="divide-y divide-ink-100">
            {rows.map((application) => {
              const meta = requestStatusMeta[application.status];
              return (
                <li key={application.id} className="p-4 transition hover:bg-ink-50/40 sm:px-5">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <Avatar
                        firstName={application.firstName}
                        lastName={application.lastName}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedId(application.id)}
                            className="truncate text-left text-[13px] font-semibold text-ink-900 hover:text-brand-700"
                          >
                            {application.firstName} {application.lastName}
                          </button>
                          <Badge tone={meta.tone} dot>
                            {meta.label}
                          </Badge>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-ink-600">
                          {application.function} · {application.company}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-ink-400">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {application.city}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Mail className="h-3 w-3" /> {application.email}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {application.phone}
                          </span>
                        </div>
                        <p className="mt-2 max-w-2xl text-[11px] leading-5 text-ink-500 line-clamp-2">
                          « {application.message} »
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
                      <p className="text-[10px] text-ink-400">
                        Reçue {formatRelativeTime(application.submittedAt)}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedId(application.id)}
                        >
                          <Eye className="h-3 w-3" />
                          Consulter
                        </Button>
                        {application.status === "pending" || application.status === "info" ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void acceptApplication(application)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Accepter
                            </button>
                            <button
                              type="button"
                              onClick={() => openAction(application, "reject")}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink-200 text-ink-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                              aria-label="Rejeter la demande"
                              title="Rejeter"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination
          page={safePage}
          pageSize={PAGE_SIZE}
          totalItems={filtered.length}
          onPageChange={setPage}
          itemLabel="demandes"
        />
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        size="lg"
        title="Dossier d'adhésion"
        description={selected ? `Reçu le ${formatDate(selected.submittedAt)}` : undefined}
        footer={
          selected ? (
            <>
              {selected.status === "pending" || selected.status === "info" ? (
                <>
                  <Button
                    variant="dangerSoft"
                    className="mr-auto"
                    onClick={() => openAction(selected, "reject")}
                  >
                    <XCircle className="h-4 w-4" />
                    Rejeter
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => openAction(selected, "info")}
                  >
                    <Info className="h-4 w-4" />
                    Demander des informations
                  </Button>
                  <Button onClick={() => void acceptApplication(selected)}>
                    <Check className="h-4 w-4" />
                    Accepter la demande
                  </Button>
                </>
              ) : (
                <Button variant="outline" onClick={() => setSelectedId(null)}>
                  Fermer
                </Button>
              )}
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-col items-center gap-4 rounded-lg bg-ink-50/70 p-5 text-center sm:flex-row sm:text-left">
              <Avatar
                firstName={selected.firstName}
                lastName={selected.lastName}
                size="xl"
              />
              <div>
                <h3 className="text-lg font-semibold tracking-tight text-ink-900">
                  {selected.firstName} {selected.lastName}
                </h3>
                <p className="mt-0.5 text-xs text-ink-500">
                  {selected.function} · {selected.company}
                </p>
                <div className="mt-2 flex flex-wrap justify-center gap-1.5 sm:justify-start">
                  <Badge tone={requestStatusMeta[selected.status].tone} dot>
                    {requestStatusMeta[selected.status].label}
                  </Badge>
                  <Badge tone="slate">
                    <MapPin className="h-3 w-3" />
                    {selected.city}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-ink-100 p-3.5">
                <p className="text-[10px] uppercase tracking-wide text-ink-400">Coordonnées</p>
                <div className="mt-2 space-y-1.5 text-xs text-ink-700">
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-ink-400" /> {selected.email}
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-ink-400" /> {selected.phone}
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-ink-400" /> {selected.city}
                  </p>
                </div>
              </div>
              <div className="rounded-lg border border-ink-100 p-3.5">
                <p className="text-[10px] uppercase tracking-wide text-ink-400">Traitement</p>
                <div className="mt-2 space-y-1.5 text-xs text-ink-700">
                  <p>Soumise le {formatDateShort(selected.submittedAt)}</p>
                  {selected.processedAt ? (
                    <p>Traitée le {formatDateShort(selected.processedAt)}</p>
                  ) : (
                    <p className="text-amber-600">En attente de traitement</p>
                  )}
                  {selected.processedBy ? <p>Par {selected.processedBy}</p> : null}
                </div>
              </div>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-wide text-ink-400">Message du demandeur</p>
              <p className="mt-1.5 rounded-lg border border-ink-100 bg-white p-3.5 text-xs leading-6 text-ink-600">
                « {selected.message} »
              </p>
            </div>

            {selected.note ? (
              <div
                className={
                  selected.status === "rejected"
                    ? "rounded-lg border border-red-100 bg-red-50/60 p-3.5"
                    : "rounded-lg border border-ink-100 bg-ink-50/60 p-3.5"
                }
              >
                <p className="text-[10px] uppercase tracking-wide text-ink-400">Note de traitement</p>
                <p className="mt-1 whitespace-pre-line text-xs leading-5 text-ink-600">
                  {selected.note}
                </p>
              </div>
            ) : null}

            {selected.status === "approved" ? (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-100 bg-emerald-50/60 p-3.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <p className="text-[11px] leading-5 text-emerald-800">
                  Cette demande a été acceptée. La fiche du membre est disponible dans le registre
                  des membres.
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          setRejectTarget(null);
          setActionError("");
        }}
        size="md"
        title="Rejeter la demande"
        description={
          rejectTarget
            ? `${rejectTarget.firstName} ${rejectTarget.lastName} · ${rejectTarget.company}`
            : undefined
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Annuler
            </Button>
            <Button variant="danger" onClick={rejectApplication}>
              Confirmer le rejet
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs leading-5 text-ink-500">
            Le motif sera enregistré dans le dossier et la demande sera marquée comme rejetée.
            Aucun e-mail réel n'est envoyé dans cette maquette.
          </p>
          <Textarea
            label="Motif du rejet"
            required
            value={actionText}
            onChange={(event) => {
              setActionText(event.target.value);
              setActionError("");
            }}
            placeholder="Ex. L'activité professionnelle ne relève pas du périmètre de l'association."
            error={actionError}
            className="min-h-[120px]"
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(infoTarget)}
        onClose={() => {
          setInfoTarget(null);
          setActionError("");
        }}
        size="md"
        title="Demander des informations"
        description={
          infoTarget
            ? `${infoTarget.firstName} ${infoTarget.lastName} · ${infoTarget.company}`
            : undefined
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setInfoTarget(null)}>
              Annuler
            </Button>
            <Button onClick={requestInfo}>Enregistrer la demande</Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs leading-5 text-ink-500">
            La demande passera au statut « Complément demandé ». Aucun e-mail réel n'est envoyé
            dans cette maquette.
          </p>
          <Textarea
            label="Message au demandeur"
            required
            value={actionText}
            onChange={(event) => {
              setActionText(event.target.value);
              setActionError("");
            }}
            error={actionError}
            className="min-h-[220px]"
          />
        </div>
      </Modal>
    </div>
  );
}
