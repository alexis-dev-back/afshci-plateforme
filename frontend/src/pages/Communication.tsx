import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  Facebook,
  GalleryHorizontalEnd,
  Image as ImageIcon,
  Info,
  Linkedin,
  Mail,
  MailCheck,
  MessageCircle,
  Pencil,
  Plus,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { Banner, Newsletter, NewsletterChannel, SocialPlatform, SocialPost } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { SearchInput } from "@/components/ui/SearchInput";
import { Input, Select, Textarea } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { DataTable, type TableColumn } from "@/components/ui/DataTable";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { Toggle } from "@/components/ui/Toggle";
import { useApp } from "@/context/DataContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import {
  formatDateTime,
  formatNumber,
  formatRelativeTime,
  toDateInput,
  toDateTimeInput,
} from "@/lib/format";
import { communicationStatusMeta, socialStatusMeta } from "@/lib/labels";

export type CommunicationSection = "newsletters" | "social" | "banners";

const sectionContent: Record<
  CommunicationSection,
  { title: string; description: string; tab: string }
> = {
  newsletters: {
    title: "Newsletters",
    description:
      "Rédigez, programmez et analysez les messages d'information envoyés aux membres et aux partenaires par e-mail ou WhatsApp.",
    tab: "Newsletters",
  },
  social: {
    title: "Publications réseaux sociaux",
    description:
      "Préparez les publications Facebook et LinkedIn de l'association, programmez-les et suivez leur statut.",
    tab: "Réseaux sociaux",
  },
  banners: {
    title: "Bannières et sliders",
    description:
      "Pilotez les visuels promotionnels affichés sur le site : accueil, bandeau actualités et pied de page.",
    tab: "Bannières",
  },
};

const audienceOptions = [
  "Tous les membres",
  "Membres actives",
  "Nouvelles membres",
  "Partenaires",
  "Bureau exécutif",
];

interface NewsletterFormState {
  subject: string;
  preheader: string;
  content: string;
  audience: string;
  channels: NewsletterChannel[];
  status: Newsletter["status"];
  scheduledAt: string;
}

interface SocialFormState {
  platform: SocialPlatform;
  content: string;
  status: SocialPost["status"];
  scheduledAt: string;
}

interface BannerFormState {
  title: string;
  subtitle: string;
  image: string;
  link: string;
  position: Banner["position"];
  active: boolean;
  startDate: string;
  endDate: string;
}

function emptyNewsletter(): NewsletterFormState {
  return {
    subject: "",
    preheader: "",
    content: "",
    audience: "Tous les membres",
    channels: ["email"],
    status: "draft",
    scheduledAt: "",
  };
}

function getNewsletterChannels(item: Pick<Newsletter, "channels">): NewsletterChannel[] {
  return item.channels?.length ? item.channels : ["email"];
}

function formatNewsletterChannels(channels: NewsletterChannel[]): string {
  const hasEmail = channels.includes("email");
  const hasWhatsapp = channels.includes("whatsapp");
  if (hasEmail && hasWhatsapp) return "E-mail + WhatsApp";
  return hasWhatsapp ? "WhatsApp" : "E-mail";
}

function emptySocial(): SocialFormState {
  return { platform: "linkedin", content: "", status: "draft", scheduledAt: "" };
}

function emptyBanner(): BannerFormState {
  const today = new Date();
  const later = new Date();
  later.setDate(later.getDate() + 30);
  return {
    title: "",
    subtitle: "",
    image: "",
    link: "",
    position: "Accueil — hero",
    active: true,
    startDate: today.toISOString().slice(0, 10),
    endDate: later.toISOString().slice(0, 10),
  };
}

function PanelHeading({
  title,
  count,
  actionLabel,
  onAction,
}: {
  title: string;
  count: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-semibold tracking-tight text-ink-900">{title}</h2>
        <p className="mt-0.5 text-[11px] text-ink-400">{count}</p>
      </div>
      <Button variant="gold" size="sm" onClick={onAction}>
        <Plus className="h-3.5 w-3.5" />
        {actionLabel}
      </Button>
    </div>
  );
}

function SimulationNotice({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-brand-100 bg-brand-50/60 px-3.5 py-2.5 text-[10.5px] leading-5 text-brand-800">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function CommunicationPage({ section }: { section: CommunicationSection }) {
  const navigate = useNavigate();
  const meta = sectionContent[section];
  const tabs: Array<{ value: CommunicationSection; label: string }> = [
    { value: "newsletters", label: "Newsletters" },
    { value: "social", label: "Réseaux sociaux" },
    { value: "banners", label: "Bannières" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={meta.title}
        description={meta.description}
        actions={
          <Badge tone="gold" className="px-3 py-1">
            <Sparkles className="h-3 w-3" />
            Communication simulée
          </Badge>
        }
      />

      <div className="overflow-x-auto">
        <Tabs
          items={tabs.map((tab) => ({ value: tab.value, label: tab.label }))}
          value={section}
          onChange={(value) => navigate(value === "newsletters" ? "/admin/communication/newsletters" : value === "social" ? "/admin/communication/reseaux-sociaux" : "/admin/communication/bannieres")}
          className="min-w-max"
        />
      </div>

      {section === "newsletters" ? <NewslettersPanel /> : null}
      {section === "social" ? <SocialPanel /> : null}
      {section === "banners" ? <BannersPanel /> : null}
    </div>
  );
}

function NewslettersPanel() {
  const { newsletters, members, partners, logActivity } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Newsletter | null>(null);
  const [form, setForm] = useState<NewsletterFormState>(emptyNewsletter);
  const [errors, setErrors] = useState<Partial<Record<keyof NewsletterFormState, string>>>({});
  const [preview, setPreview] = useState<Newsletter | null>(null);
  const [previewChannel, setPreviewChannel] = useState<NewsletterChannel>("email");

  const sentCount = newsletters.items.filter((item) => item.status === "sent").length;
  const scheduledCount = newsletters.items.filter((item) => item.status === "scheduled").length;
  const draftCount = newsletters.items.filter((item) => item.status === "draft").length;
  const openRates = newsletters.items.filter((item) => typeof item.openRate === "number");
  const averageOpen = openRates.length
    ? openRates.reduce((sum, item) => sum + (item.openRate ?? 0), 0) / openRates.length
    : 0;

  const audienceBreakdown = useMemo(() => {
    const recentLimit = new Date();
    recentLimit.setFullYear(recentLimit.getFullYear() - 1);
    const memberAudience = (predicate: (item: (typeof members.items)[number]) => boolean) => {
      const list = members.items.filter((item) => item.status === "active" && predicate(item));
      return {
        email: list.filter((item) => item.email.trim().length > 0).length,
        whatsapp: list.filter((item) => item.phone.trim().length > 0).length,
      };
    };
    const activePartners = partners.items.filter((item) => item.active);
    return {
      "Tous les membres": memberAudience(() => true),
      "Membres actives": memberAudience(() => true),
      "Nouvelles membres": memberAudience((item) => new Date(item.joinDate) >= recentLimit),
      Partenaires: {
        email: activePartners.filter((item) => item.email.trim().length > 0).length,
        whatsapp: activePartners.filter((item) => item.phone.trim().length > 0).length,
      },
      "Bureau exécutif": { email: 8, whatsapp: 8 },
    } as Record<string, { email: number; whatsapp: number }>;
  }, [members.items, partners.items]);

  const audienceCounts = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(audienceBreakdown).map(([audience, counts]) => [
          audience,
          Math.max(counts.email, counts.whatsapp),
        ]),
      ) as Record<string, number>,
    [audienceBreakdown],
  );

  function countRecipients(audience: string, channels: NewsletterChannel[]): number {
    const counts = audienceBreakdown[audience] ?? { email: 0, whatsapp: 0 };
    if (channels.length === 0) return 0;
    return Math.max(...channels.map((channel) => counts[channel]));
  }

  function openPreview(item: Newsletter, channel?: NewsletterChannel) {
    const channels = getNewsletterChannels(item);
    setPreviewChannel(channel && channels.includes(channel) ? channel : channels[0]);
    setPreview(item);
  }

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...newsletters.items]
      .filter((item) => {
        const matchesSearch =
          !query ||
          `${item.subject} ${item.preheader} ${item.audience} ${formatNewsletterChannels(getNewsletterChannels(item))}`
            .toLowerCase()
            .includes(query);
        const matchesStatus = !statusFilter || item.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [newsletters.items, search, statusFilter]);

  function openCreate() {
    setEditing(null);
    setForm(emptyNewsletter());
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(item: Newsletter) {
    setEditing(item);
    setForm({
      subject: item.subject,
      preheader: item.preheader,
      content: item.content,
      audience: item.audience,
      channels: getNewsletterChannels(item),
      status: item.status,
      scheduledAt: item.scheduledAt ? toDateTimeInput(item.scheduledAt) : "",
    });
    setErrors({});
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
  }

  function toggleChannel(channel: NewsletterChannel) {
    setForm((current) => {
      const active = current.channels.includes(channel);
      if (active && current.channels.length === 1) return current;
      return {
        ...current,
        channels: active
          ? current.channels.filter((item) => item !== channel)
          : [...current.channels, channel],
      };
    });
    setErrors((current) => ({ ...current, channels: undefined }));
  }

  function save(sendNow = false) {
    const nextErrors: Partial<Record<keyof NewsletterFormState, string>> = {};
    if (form.channels.length === 0)
      nextErrors.channels = "Choisissez au moins un canal d'envoi (e-mail ou WhatsApp).";
    if (form.subject.trim().length < 5) nextErrors.subject = "Le sujet doit contenir au moins 5 caractères.";
    if (form.channels.includes("email") && form.preheader.trim().length < 10)
      nextErrors.preheader = "Ajoutez un texte de pré-en-tête d'au moins 10 caractères.";
    if (form.content.trim().length < 20)
      nextErrors.content = "Rédigez le contenu du message.";
    if (form.status === "scheduled" && !form.scheduledAt)
      nextErrors.scheduledAt = "Choisissez la date et l'heure d'envoi.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez les champs signalés.");
      return;
    }

    const status: Newsletter["status"] = sendNow ? "sent" : form.status;
    const channelLabel = formatNewsletterChannels(form.channels);
    const payload = {
      subject: form.subject.trim(),
      preheader: form.preheader.trim(),
      content: form.content.trim(),
      audience: form.audience,
      channels: form.channels,
      status,
      scheduledAt: form.status === "scheduled" ? new Date(form.scheduledAt).toISOString() : undefined,
      sentAt: sendNow ? new Date().toISOString() : editing?.sentAt,
      recipients: countRecipients(form.audience, form.channels),
      openRate: sendNow ? undefined : editing?.openRate,
      createdAt: editing?.createdAt ?? new Date().toISOString(),
    };

    if (editing) {
      newsletters.update(editing.id, payload);
      logActivity(`Modification de la newsletter « ${payload.subject} »`, "Communication");
      toast.success("Newsletter mise à jour", "Les modifications ont été enregistrées.");
    } else {
      newsletters.create(payload);
      logActivity(
        `${sendNow ? "Envoi" : "Création"} de la newsletter « ${payload.subject} » (${channelLabel})`,
        "Communication",
      );
      toast.success(
        sendNow ? "Message envoyé (simulation)" : "Newsletter créée",
        sendNow
          ? `Envoi simulé par ${channelLabel} à ${formatNumber(payload.recipients)} destinataires.`
          : "La newsletter apparaît dans la liste.",
      );
    }
    closeModal();
  }

  async function sendNewsletter(item: Newsletter) {
    const channels = getNewsletterChannels(item);
    const channelLabel = formatNewsletterChannels(channels);
    const recipients = countRecipients(item.audience, channels) || item.recipients;
    const accepted = await confirm({
      title: "Envoyer ce message ?",
      message: (
        <>
          L&apos;envoi de <strong>« {item.subject} »</strong> par <strong>{channelLabel}</strong> à{" "}
          <strong>{formatNumber(recipients)} destinataires</strong> est simulé dans cette maquette.
          Aucun e-mail ni message WhatsApp réel ne sera expédié.
        </>
      ),
      confirmLabel: "Lancer l'envoi simulé",
    });
    if (!accepted) return;
    newsletters.update(item.id, {
      status: "sent",
      sentAt: new Date().toISOString(),
      recipients,
      openRate: undefined,
    });
    logActivity(`Envoi simulé (${channelLabel}) de la newsletter « ${item.subject} »`, "Communication");
    toast.success(
      "Envoi simulé terminé",
      "Le suivi d'ouverture e-mail et la diffusion WhatsApp restent simulés dans cette maquette.",
    );
  }

  async function removeNewsletter(item: Newsletter) {
    const accepted = await confirm({
      title: "Supprimer cette newsletter ?",
      message: (
        <>
          La newsletter <strong>« {item.subject} »</strong> sera définitivement supprimée.
        </>
      ),
      confirmLabel: "Supprimer",
      destructive: true,
    });
    if (!accepted) return;
    newsletters.remove(item.id);
    logActivity(`Suppression de la newsletter « ${item.subject} »`, "Communication");
    toast.success("Newsletter supprimée", "L'élément a été retiré de l'historique.");
  }

  const columns: Array<TableColumn<Newsletter>> = [
    {
      key: "subject",
      header: "Newsletter",
      render: (item) => (
        <div className="min-w-0 max-w-[340px]">
          <p className="truncate text-[12px] font-medium text-ink-900">{item.subject}</p>
          <p className="mt-0.5 truncate text-[10px] text-ink-400">{item.preheader || "Message WhatsApp"}</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {getNewsletterChannels(item).map((channel) => (
              <Badge
                key={channel}
                tone={channel === "email" ? "brand" : "emerald"}
                className="px-1.5 py-0 text-[9.5px] leading-4"
              >
                {channel === "email" ? "E-mail" : "WhatsApp"}
              </Badge>
            ))}
          </div>
        </div>
      ),
    },
    {
      key: "audience",
      header: "Audience",
      render: (item) => <Badge tone="brand">{item.audience}</Badge>,
    },
    {
      key: "status",
      header: "Statut",
      render: (item) => {
        const meta = communicationStatusMeta[item.status];
        return (
          <div>
            <Badge tone={meta.tone} dot>{meta.label}</Badge>
            <p className="mt-1 text-[9.5px] text-ink-400">
              {item.status === "sent" && item.sentAt
                ? formatRelativeTime(item.sentAt)
                : item.status === "scheduled" && item.scheduledAt
                  ? formatDateTime(item.scheduledAt)
                  : formatRelativeTime(item.createdAt)}
            </p>
          </div>
        );
      },
    },
    {
      key: "recipients",
      header: "Destinataires",
      render: (item) => {
        const channels = getNewsletterChannels(item);
        const helper = item.openRate
          ? `${item.openRate.toFixed(1).replace(".", ",")} % d'ouverture`
          : channels.includes("whatsapp") && !channels.includes("email")
            ? "Diffusion WhatsApp simulée"
            : channels.includes("whatsapp")
              ? "E-mail + WhatsApp"
              : "Ouverture en attente";
        return (
          <div>
            <p className="text-[11.5px] font-medium tabular-nums text-ink-800">
              {formatNumber(item.recipients)}
            </p>
            <p className="text-[9.5px] text-ink-400">{helper}</p>
          </div>
        );
      },
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (item) => (
        <div className="flex items-center justify-end gap-0.5">
          <button
            type="button"
            onClick={() => openPreview(item)}
            aria-label={`Aperçu de ${item.subject}`}
            className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          {item.status !== "sent" ? (
            <button
              type="button"
              onClick={() => void sendNewsletter(item)}
              aria-label={`Envoyer ${item.subject}`}
              className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-emerald-50 hover:text-emerald-700"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => openEdit(item)}
            aria-label={`Modifier ${item.subject}`}
            className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void removeNewsletter(item)}
            aria-label={`Supprimer ${item.subject}`}
            className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const hasEmail = form.channels.includes("email");
  const hasWhatsapp = form.channels.includes("whatsapp");
  const selectedRecipients = countRecipients(form.audience, form.channels);
  const selectedAudienceSplit = audienceBreakdown[form.audience] ?? { email: 0, whatsapp: 0 };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Newsletters", value: newsletters.items.length, helper: `${draftCount} brouillon(s)`, icon: Mail, tone: "bg-brand-50 text-brand-700" },
          { label: "Envoyées", value: sentCount, helper: "Historique simulé", icon: MailCheck, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Programmées", value: scheduledCount, helper: "En attente d'envoi", icon: CalendarClock, tone: "bg-gold-50 text-gold-700" },
          { label: "Taux d'ouverture", value: `${averageOpen.toFixed(1).replace(".", ",")} %`, helper: "Moyenne des envois", icon: BarChart3, tone: "bg-sky-50 text-sky-700" },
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
      </div>

      <SimulationNotice>
        Les envois par e-mail et WhatsApp, taux d&apos;ouverture et destinataires sont simulés. Aucune connexion à un
        service d&apos;e-mailing ou à l&apos;API WhatsApp Business n&apos;est établie.
      </SimulationNotice>

      <PanelHeading
        title="Historique des newsletters"
        count={`${filtered.length} newsletter(s) affichée(s)`}
        actionLabel="Nouvelle newsletter"
        onAction={openCreate}
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Rechercher un sujet, une audience…"
            className="sm:max-w-sm"
          />
          <Select
            aria-label="Filtrer par statut"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            options={[
              { value: "", label: "Tous les statuts" },
              { value: "draft", label: "Brouillons" },
              { value: "scheduled", label: "Programmées" },
              { value: "sent", label: "Envoyées" },
            ]}
            className="sm:ml-auto sm:w-[180px]"
          />
        </div>
        <DataTable
          columns={columns}
          rows={filtered}
          emptyTitle="Aucune newsletter"
          emptyDescription={search || statusFilter ? "Modifiez vos filtres pour retrouver une newsletter." : "Créez votre première newsletter pour informer votre réseau."}
          mobileRender={(item) => {
            const meta = communicationStatusMeta[item.status];
            return (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium text-ink-900">{item.subject}</p>
                    <p className="mt-0.5 text-[10px] text-ink-400 line-clamp-2">{item.preheader}</p>
                  </div>
                  <Badge tone={meta.tone} dot>{meta.label}</Badge>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] text-ink-400">
                  <Badge tone="brand">{item.audience}</Badge>
                  {getNewsletterChannels(item).map((channel) => (
                    <Badge
                      key={channel}
                      tone={channel === "email" ? "brand" : "emerald"}
                      className="px-1.5 py-0 text-[9.5px] leading-4"
                    >
                      {channel === "email" ? "E-mail" : "WhatsApp"}
                    </Badge>
                  ))}
                  <span>{formatNumber(item.recipients)} destinataires</span>
                  {item.openRate ? <span>· {item.openRate.toFixed(1).replace(".", ",")} % d&apos;ouverture</span> : null}
                </div>
                <div className="mt-2.5 flex justify-end gap-0.5 border-t border-ink-100 pt-2">
                  <button type="button" onClick={() => openPreview(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 hover:bg-brand-50 hover:text-brand-700" aria-label="Aperçu"><Eye className="h-3.5 w-3.5" /></button>
                  {item.status !== "sent" ? <button type="button" onClick={() => void sendNewsletter(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 hover:bg-emerald-50 hover:text-emerald-700" aria-label="Envoyer"><Send className="h-3.5 w-3.5" /></button> : null}
                  <button type="button" onClick={() => openEdit(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 hover:bg-brand-50 hover:text-brand-700" aria-label="Modifier"><Pencil className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => void removeNewsletter(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 hover:bg-red-50 hover:text-red-600" aria-label="Supprimer"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            );
          }}
        />
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        size="xl"
        title={editing ? "Modifier la newsletter" : "Nouvelle newsletter"}
        description="Composez votre message et choisissez l'audience et les canaux (e-mail, WhatsApp). L'envoi reste simulé."
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>Annuler</Button>
            <Button variant="outline" onClick={() => save(true)}>
              <Send className="h-4 w-4" />
              Enregistrer et envoyer
            </Button>
            <Button variant="gold" onClick={() => save(false)}>
              {editing ? "Enregistrer" : form.status === "scheduled" ? "Programmer" : "Enregistrer le brouillon"}
            </Button>
          </>
        }
      >
        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-4">
            <Input
              label={hasEmail && hasWhatsapp ? "Sujet / titre du message" : hasWhatsapp ? "Titre du message WhatsApp" : "Sujet"}
              required
              value={form.subject}
              onChange={(event) => setForm((current) => ({ ...current, subject: event.target.value }))}
              error={errors.subject}
              placeholder="AFSHCI Infos #25 — Les rendez-vous du trimestre"
            />
            {hasEmail ? (
              <Input
                label="Pré-en-tête"
                required
                value={form.preheader}
                onChange={(event) => setForm((current) => ({ ...current, preheader: event.target.value }))}
                error={errors.preheader}
                placeholder="Le texte visible à côté du sujet dans la boîte de réception."
              />
            ) : null}
            <Textarea
              label={hasEmail && hasWhatsapp ? "Contenu du message" : hasWhatsapp ? "Contenu du message WhatsApp" : "Contenu de l'e-mail"}
              required
              value={form.content}
              onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))}
              error={errors.content}
              className="min-h-[240px]"
              hint={
                hasWhatsapp && !hasEmail
                  ? "Rédigez un message court et lisible sur mobile. Séparez les paragraphes par une ligne vide."
                  : hasWhatsapp
                    ? "Séparez les paragraphes par une ligne vide. Pour WhatsApp, privilégiez un message court et lisible sur mobile."
                    : "Séparez les paragraphes par une ligne vide. Le rendu est volontairement simple dans la maquette."
              }
            />
          </div>
          <div className="space-y-4">
            <div>
              <p className="mb-1.5 flex items-center gap-1 text-[13px] font-medium text-ink-700">
                Canaux d&apos;envoi
                <span className="text-red-500" aria-hidden="true">*</span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(["email", "whatsapp"] as const).map((channel) => {
                  const active = form.channels.includes(channel);
                  const Icon = channel === "email" ? Mail : MessageCircle;
                  return (
                    <button
                      key={channel}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleChannel(channel)}
                      className={cn(
                        "flex items-start gap-2 rounded-lg border px-3 py-2.5 text-left transition",
                        active
                          ? "border-brand-400 bg-brand-50 text-brand-900 ring-1 ring-brand-200"
                          : "border-ink-200 bg-white text-ink-500 hover:border-ink-300",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                          active ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-500",
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[12px] font-semibold">
                          {channel === "email" ? "E-mail" : "WhatsApp"}
                        </span>
                        <span className="mt-0.5 block text-[10px] leading-4 text-ink-400">
                          {channel === "email" ? "Adresses e-mail" : "Numéros de téléphone"}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {errors.channels ? (
                <p className="mt-1.5 text-xs text-red-600" role="alert">
                  {errors.channels}
                </p>
              ) : (
                <p className="mt-1.5 text-[10px] leading-4 text-ink-400">
                  Sélectionnez un ou plusieurs canaux. WhatsApp permet de joindre les membres sans adresse e-mail.
                </p>
              )}
            </div>
            <Select
              label="Audience"
              value={form.audience}
              onChange={(event) => setForm((current) => ({ ...current, audience: event.target.value }))}
              options={audienceOptions.map((audience) => ({
                value: audience,
                label: `${audience} (${formatNumber(audienceCounts[audience] ?? 0)})`,
              }))}
            />
            <Select
              label="Statut"
              value={form.status}
              onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as Newsletter["status"] }))}
              options={[
                { value: "draft", label: "Brouillon" },
                { value: "scheduled", label: "Programmée" },
                ...(editing?.status === "sent" ? [{ value: "sent", label: "Envoyée", disabled: true }] : []),
              ]}
            />
            {form.status === "scheduled" ? (
              <Input
                label="Date et heure d'envoi"
                type="datetime-local"
                required
                value={form.scheduledAt}
                onChange={(event) => setForm((current) => ({ ...current, scheduledAt: event.target.value }))}
                error={errors.scheduledAt}
              />
            ) : null}
            <div className="rounded-lg border border-ink-100 bg-ink-50/60 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-ink-700">
                <Users className="h-3.5 w-3.5 text-brand-700" />
                Estimation des destinataires
              </p>
              <p className="mt-1 text-2xl font-semibold tracking-tight text-ink-900">
                {formatNumber(selectedRecipients)}
              </p>
              <p className="mt-1 text-[10px] leading-4 text-ink-400">
                {form.channels.length === 0
                  ? "Sélectionnez au moins un canal d'envoi pour estimer les destinataires."
                  : (
                    <>
                      {hasEmail ? `E-mail : ${formatNumber(selectedAudienceSplit.email)}` : null}
                      {hasEmail && hasWhatsapp ? " · " : null}
                      {hasWhatsapp ? `WhatsApp : ${formatNumber(selectedAudienceSplit.whatsapp)}` : null}
                    </>
                  )}
              </p>
              <p className="mt-1 text-[10px] leading-4 text-ink-400">
                Calcul simulé à partir des membres et partenaires actifs de la base.
              </p>
            </div>
            <Button
              variant="outline"
              fullWidth
              onClick={() => {
                if (form.subject.trim().length < 5) {
                  toast.info("Ajoutez un sujet", "Le sujet est nécessaire pour afficher l'aperçu.");
                  return;
                }
                const channels = form.channels.length > 0 ? form.channels : (["email"] as NewsletterChannel[]);
                openPreview(
                  {
                    id: editing?.id ?? "preview",
                    subject: form.subject,
                    preheader: form.preheader,
                    content: form.content,
                    audience: form.audience,
                    channels,
                    status: form.status,
                    recipients: countRecipients(form.audience, channels),
                    createdAt: new Date().toISOString(),
                  },
                  channels[0],
                );
              }}
            >
              <Eye className="h-4 w-4" />
              Aperçu du message
            </Button>
          </div>
        </div>
      </Modal>

      <NewsletterPreview
        newsletter={preview}
        channel={previewChannel}
        onChannelChange={setPreviewChannel}
        onClose={() => setPreview(null)}
      />
    </div>
  );
}

function NewsletterPreview({
  newsletter,
  channel,
  onChannelChange,
  onClose,
}: {
  newsletter: Newsletter | null;
  channel: NewsletterChannel;
  onChannelChange: (channel: NewsletterChannel) => void;
  onClose: () => void;
}) {
  const channels = newsletter ? getNewsletterChannels(newsletter) : [];
  const activeChannel = channels.includes(channel) ? channel : (channels[0] ?? "email");
  return (
    <Modal
      open={Boolean(newsletter)}
      onClose={onClose}
      size="lg"
      title="Aperçu du message"
      description={
        activeChannel === "email"
          ? "Rendu simplifié de l'e-mail — aucun envoi réel, les liens et images sont simulés."
          : "Rendu simplifié du message WhatsApp — aucun envoi réel n'est effectué."
      }
      footer={<Button variant="outline" onClick={onClose}>Fermer</Button>}
    >
      {newsletter ? (
        <div className="space-y-4">
          {channels.length > 1 ? (
            <div role="tablist" aria-label="Canal d'aperçu" className="inline-flex rounded-lg bg-ink-100 p-1">
              {channels.map((item) => {
                const Icon = item === "email" ? Mail : MessageCircle;
                return (
                  <button
                    key={item}
                    type="button"
                    role="tab"
                    aria-selected={activeChannel === item}
                    onClick={() => onChannelChange(item)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-semibold transition",
                      activeChannel === item
                        ? "bg-white text-brand-800 shadow-sm"
                        : "text-ink-500 hover:text-ink-700",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item === "email" ? "E-mail" : "WhatsApp"}
                  </button>
                );
              })}
            </div>
          ) : null}

          {activeChannel === "email" ? (
            <div className="overflow-hidden rounded-xl border border-ink-200">
              <div className="flex items-center justify-between border-b border-ink-100 bg-ink-50 px-4 py-2.5">
                <p className="text-[10px] text-ink-400">
                  De : <span className="font-medium text-ink-600">AFSHCI &lt;contact@afshci.ci&gt;</span>
                </p>
                <Badge tone={communicationStatusMeta[newsletter.status].tone}>
                  {communicationStatusMeta[newsletter.status].label}
                </Badge>
              </div>
              <div className="bg-white p-5 sm:p-7">
                <div className="border-b border-ink-100 pb-4">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg border border-ink-100 p-1">
                      <img src="/logo-afshci.jpg" alt="" className="h-full w-full object-contain" />
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold tracking-[0.12em] text-ink-900">AFSHCI</p>
                      <p className="text-[9px] text-ink-400">Les femmes de l&apos;hospitalité ivoirienne</p>
                    </div>
                  </div>
                </div>
                <p className="mt-4 text-[15px] font-semibold leading-6 text-ink-900">{newsletter.subject}</p>
                <p className="mt-1 text-[10.5px] text-ink-400">{newsletter.preheader}</p>
                <div className="mt-4 space-y-3 text-[12px] leading-6 text-ink-600">
                  {newsletter.content.split(/\n{2,}/).map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
                <div className="mt-6 rounded-lg bg-brand-950 px-4 py-4 text-center">
                  <p className="text-[11px] font-semibold text-gold-200">AFSHCI</p>
                  <p className="mt-1 text-[9.5px] leading-4 text-white/50">
                    Cocody, Riviera 3 · Abidjan · contact@afshci.ci
                  </p>
                </div>
              </div>
              <div className="border-t border-ink-100 bg-ink-50 px-4 py-2 text-center text-[9px] text-ink-400">
                Vous recevez ce message car vous êtes membre de l&apos;AFSHCI. Se désabonner · Gérer mes préférences
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-emerald-100 bg-[#EEF7F0]">
              <div className="flex items-center gap-2.5 border-b border-emerald-100 bg-white px-4 py-2.5">
                <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-ink-100 p-1">
                  <img src="/logo-afshci.jpg" alt="" className="h-full w-full object-contain" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold text-ink-900">AFSHCI</p>
                  <p className="text-[9px] text-ink-400">Message WhatsApp — aperçu simulé</p>
                </div>
                <Badge tone="emerald">WhatsApp</Badge>
              </div>
              <div className="px-4 py-6 sm:px-8">
                <div className="ml-auto max-w-[460px] rounded-2xl rounded-tr-sm bg-white p-4 shadow-[0_10px_26px_-18px_rgba(43,11,59,0.45)]">
                  <p className="text-[12.5px] font-semibold leading-5 text-ink-900">{newsletter.subject}</p>
                  <div className="mt-2 space-y-2 text-[12px] leading-6 text-ink-700">
                    {newsletter.content.split(/\n{2,}/).map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                  </div>
                  <p className="mt-3 text-right text-[9px] text-ink-400">AFSHCI · aperçu</p>
                </div>
                <p className="mt-5 text-center text-[9.5px] leading-4 text-ink-500">
                  Vous recevez ce message car vous avez accepté les communications WhatsApp de l&apos;AFSHCI.
                  Répondez STOP pour ne plus les recevoir.
                </p>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}

function PlatformIcon({ platform, className }: { platform: SocialPlatform; className?: string }) {
  return platform === "facebook" ? <Facebook className={className} /> : <Linkedin className={className} />;
}

function SocialPanel() {
  const { socialPosts, logActivity } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const [platformFilter, setPlatformFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SocialPost | null>(null);
  const [form, setForm] = useState<SocialFormState>(emptySocial);
  const [errors, setErrors] = useState<Partial<Record<keyof SocialFormState, string>>>({});

  const published = socialPosts.items.filter((item) => item.status === "published").length;
  const scheduled = socialPosts.items.filter((item) => item.status === "scheduled").length;
  const drafts = socialPosts.items.filter((item) => item.status === "draft").length;
  const likes = socialPosts.items.reduce((sum, item) => sum + (item.likes ?? 0), 0);

  const filtered = useMemo(
    () =>
      [...socialPosts.items]
        .filter((item) => (!platformFilter || item.platform === platformFilter) && (!statusFilter || item.status === statusFilter))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [socialPosts.items, platformFilter, statusFilter],
  );

  function openCreate(platform: SocialPlatform = "linkedin") {
    setEditing(null);
    setForm({ ...emptySocial(), platform });
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(item: SocialPost) {
    setEditing(item);
    setForm({
      platform: item.platform,
      content: item.content,
      status: item.status,
      scheduledAt: item.scheduledAt ? toDateTimeInput(item.scheduledAt) : "",
    });
    setErrors({});
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
  }

  function save(publishNow = false) {
    const nextErrors: Partial<Record<keyof SocialFormState, string>> = {};
    if (form.content.trim().length < 10) nextErrors.content = "Rédigez un message d'au moins 10 caractères.";
    if (form.status === "scheduled" && !form.scheduledAt)
      nextErrors.scheduledAt = "Choisissez la date et l'heure de publication.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez le contenu et la programmation.");
      return;
    }
    const status: SocialPost["status"] = publishNow ? "published" : form.status;
    const payload = {
      platform: form.platform,
      content: form.content.trim(),
      status,
      scheduledAt: form.status === "scheduled" ? new Date(form.scheduledAt).toISOString() : undefined,
      publishedAt: publishNow ? new Date().toISOString() : editing?.publishedAt,
      createdAt: editing?.createdAt ?? new Date().toISOString(),
      likes: editing?.likes,
    };
    if (editing) {
      socialPosts.update(editing.id, payload);
      logActivity(`Modification d'une publication ${form.platform}`, "Communication");
      toast.success("Publication mise à jour", "Le message a été enregistré.");
    } else {
      socialPosts.create(payload);
      logActivity(`Création d'une publication ${form.platform}`, "Communication");
      toast.success(
        publishNow ? "Publication simulée" : "Publication enregistrée",
        publishNow
          ? "Le post est marqué comme publié dans la maquette."
          : "Vous pouvez la programmer ou la publier plus tard.",
      );
    }
    closeModal();
  }

  function publishNow(item: SocialPost) {
    socialPosts.update(item.id, {
      status: "published",
      publishedAt: new Date().toISOString(),
      scheduledAt: undefined,
    });
    logActivity(`Publication simulée sur ${item.platform}`, "Communication");
    toast.success("Publication simulée", "Aucune connexion réelle au réseau social n'est établie.");
  }

  async function removePost(item: SocialPost) {
    const accepted = await confirm({
      title: "Supprimer cette publication ?",
      message: "Le message sera retiré de l'historique de préparation. Cette action est irréversible.",
      confirmLabel: "Supprimer",
      destructive: true,
    });
    if (!accepted) return;
    socialPosts.remove(item.id);
    logActivity(`Suppression d'une publication ${item.platform}`, "Communication");
    toast.success("Publication supprimée", "Le message a été retiré.");
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Publications", value: socialPosts.items.length, helper: "Tous statuts confondus", icon: Share2, tone: "bg-brand-50 text-brand-700" },
          { label: "Publiées", value: published, helper: "Simulation uniquement", icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Programmées", value: scheduled, helper: "À venir", icon: CalendarClock, tone: "bg-gold-50 text-gold-700" },
          { label: "Interactions", value: formatNumber(likes), helper: "Mentions J'aime simulées", icon: BarChart3, tone: "bg-sky-50 text-sky-700" },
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
      </div>

      <SimulationNotice>
        Cet espace prépare les publications sans connexion aux réseaux sociaux. Aucune publication
        réelle n&apos;est effectuée depuis Facebook ou LinkedIn.
      </SimulationNotice>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-ink-900">File de publication</h2>
          <p className="mt-0.5 text-[11px] text-ink-400">{filtered.length} publication(s) · {drafts} brouillon(s)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => openCreate("facebook")}>
            <Facebook className="h-3.5 w-3.5" />
            Facebook
          </Button>
          <Button variant="gold" size="sm" onClick={() => openCreate("linkedin")}>
            <Plus className="h-3.5 w-3.5" />
            Nouvelle publication
          </Button>
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center">
          <Select
            aria-label="Filtrer par réseau"
            value={platformFilter}
            onChange={(event) => setPlatformFilter(event.target.value)}
            options={[
              { value: "", label: "Tous les réseaux" },
              { value: "linkedin", label: "LinkedIn" },
              { value: "facebook", label: "Facebook" },
            ]}
            className="sm:w-[180px]"
          />
          <Select
            aria-label="Filtrer par statut"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            options={[
              { value: "", label: "Tous les statuts" },
              { value: "draft", label: "Brouillons" },
              { value: "scheduled", label: "Programmées" },
              { value: "published", label: "Publiées" },
            ]}
            className="sm:w-[180px]"
          />
          <p className="text-[10px] text-ink-400 sm:ml-auto">Aperçu local · aucune API connectée</p>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <Share2 className="mx-auto h-6 w-6 text-ink-300" />
            <p className="mt-2 text-xs font-medium text-ink-700">Aucune publication</p>
            <p className="mt-0.5 text-[10px] text-ink-400">Modifiez les filtres ou créez un nouveau message.</p>
          </div>
        ) : (
          <div className="grid gap-3 p-4 md:grid-cols-2">
            {filtered.map((item) => {
              const meta = socialStatusMeta[item.status];
              return (
                <article key={item.id} className="flex flex-col rounded-xl border border-ink-200/80 bg-white p-4 transition hover:border-brand-200 hover:shadow-card">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg text-white", item.platform === "linkedin" ? "bg-[#0A66C2]" : "bg-[#1877F2]")}>
                        <PlatformIcon platform={item.platform} className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[11.5px] font-semibold text-ink-800">
                          {item.platform === "linkedin" ? "LinkedIn" : "Facebook"}
                        </p>
                        <p className="text-[9.5px] text-ink-400">AFSHCI · {formatRelativeTime(item.createdAt)}</p>
                      </div>
                    </div>
                    <Badge tone={meta.tone} dot>{meta.label}</Badge>
                  </div>
                  <p className="mt-3 flex-1 whitespace-pre-line text-[11.5px] leading-5 text-ink-600 line-clamp-5">
                    {item.content}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[9.5px] text-ink-400">
                    {item.status === "scheduled" && item.scheduledAt ? (
                      <span className="flex items-center gap-1"><CalendarClock className="h-3 w-3" />{formatDateTime(item.scheduledAt)}</span>
                    ) : null}
                    {item.status === "published" && item.publishedAt ? (
                      <span className="flex items-center gap-1"><Clock3 className="h-3 w-3" />Publié {formatRelativeTime(item.publishedAt)}</span>
                    ) : null}
                    {typeof item.likes === "number" ? <span>· {formatNumber(item.likes)} J&apos;aime</span> : null}
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink-100 pt-2.5">
                    <div className="flex flex-wrap gap-1">
                      {item.status !== "published" ? (
                        <button type="button" onClick={() => publishNow(item)} className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[10px] font-medium text-emerald-700 transition hover:bg-emerald-50">
                          <Send className="h-3 w-3" /> Publier (simulé)
                        </button>
                      ) : null}
                      <button type="button" onClick={() => openEdit(item)} className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[10px] font-medium text-ink-500 transition hover:bg-brand-50 hover:text-brand-700">
                        <Pencil className="h-3 w-3" /> Modifier
                      </button>
                    </div>
                    <button type="button" onClick={() => void removePost(item)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-red-50 hover:text-red-600" aria-label="Supprimer la publication">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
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
        title={editing ? "Modifier la publication" : "Nouvelle publication"}
        description="Préparez le message pour Facebook ou LinkedIn. La publication reste simulée."
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>Annuler</Button>
            <Button variant="outline" onClick={() => save(true)}>
              <Send className="h-4 w-4" />
              Publier maintenant (simulé)
            </Button>
            <Button variant="gold" onClick={() => save(false)}>
              {editing ? "Enregistrer" : form.status === "scheduled" ? "Programmer" : "Enregistrer le brouillon"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Réseau social"
              value={form.platform}
              onChange={(event) => setForm((current) => ({ ...current, platform: event.target.value as SocialPlatform }))}
              options={[
                { value: "linkedin", label: "LinkedIn" },
                { value: "facebook", label: "Facebook" },
              ]}
            />
            <Select
              label="Statut"
              value={form.status}
              onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as SocialPost["status"] }))}
              options={[
                { value: "draft", label: "Brouillon" },
                { value: "scheduled", label: "Programmée" },
                ...(editing?.status === "published" ? [{ value: "published", label: "Publiée", disabled: true }] : []),
              ]}
            />
          </div>
          {form.status === "scheduled" ? (
            <Input
              label="Date et heure de publication"
              type="datetime-local"
              required
              value={form.scheduledAt}
              onChange={(event) => setForm((current) => ({ ...current, scheduledAt: event.target.value }))}
              error={errors.scheduledAt}
            />
          ) : null}
          <div>
            <Textarea
              label="Message"
              required
              value={form.content}
              onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))}
              error={errors.content}
              className="min-h-[170px]"
              placeholder="Partagez une actualité, un événement ou une annonce avec votre communauté."
              hint={`${form.content.length} caractère(s) — ajoutez les hashtags pertinents (#AFSHCI, #Hospitalité).`}
            />
          </div>
          <div className={cn("rounded-xl border p-3.5", form.platform === "linkedin" ? "border-sky-100 bg-sky-50/60" : "border-brand-100 bg-brand-50/60")}>
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-ink-700">
              <PlatformIcon platform={form.platform} className="h-3.5 w-3.5" />
              Aperçu {form.platform === "linkedin" ? "LinkedIn" : "Facebook"}
            </p>
            <p className="mt-2 whitespace-pre-line text-[11px] leading-5 text-ink-600">
              {form.content.trim() || "Votre message apparaîtra ici."}
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function BannersPanel() {
  const { banners, logActivity } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const [positionFilter, setPositionFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [form, setForm] = useState<BannerFormState>(emptyBanner);
  const [errors, setErrors] = useState<Partial<Record<keyof BannerFormState, string>>>({});
  const [preview, setPreview] = useState<Banner | null>(null);

  const active = banners.items.filter((item) => item.active).length;
  const positions = Array.from(new Set(banners.items.map((item) => item.position)));

  const filtered = useMemo(
    () => [...banners.items].filter((item) => !positionFilter || item.position === positionFilter),
    [banners.items, positionFilter],
  );

  function isLive(banner: Banner): boolean {
    const today = new Date().toISOString().slice(0, 10);
    return banner.active && today >= banner.startDate && today <= banner.endDate;
  }

  function openCreate() {
    setEditing(null);
    setForm(emptyBanner());
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(banner: Banner) {
    setEditing(banner);
    setForm({
      title: banner.title,
      subtitle: banner.subtitle,
      image: banner.image,
      link: banner.link,
      position: banner.position,
      active: banner.active,
      startDate: toDateInput(banner.startDate),
      endDate: toDateInput(banner.endDate),
    });
    setErrors({});
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
  }

  function save() {
    const nextErrors: Partial<Record<keyof BannerFormState, string>> = {};
    if (form.title.trim().length < 3) nextErrors.title = "Indiquez un titre de bannière.";
    if (form.subtitle.trim().length < 5) nextErrors.subtitle = "Ajoutez un sous-titre.";
    if (!form.image) nextErrors.image = "Ajoutez un visuel pour la bannière.";
    if (!form.startDate || !form.endDate) nextErrors.endDate = "Définissez la période de diffusion.";
    if (form.startDate && form.endDate && form.endDate < form.startDate)
      nextErrors.endDate = "La date de fin doit être postérieure à la date de début.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez les champs signalés.");
      return;
    }
    const payload = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      image: form.image,
      link: form.link.trim(),
      position: form.position,
      active: form.active,
      startDate: form.startDate,
      endDate: form.endDate,
    };
    if (editing) {
      banners.update(editing.id, payload);
      logActivity(`Modification de la bannière « ${payload.title} »`, "Communication");
      toast.success("Bannière mise à jour", "Le visuel a été enregistré.");
    } else {
      banners.create(payload);
      logActivity(`Création de la bannière « ${payload.title} »`, "Communication");
      toast.success("Bannière créée", "Elle apparaît dans la liste des visuels.");
    }
    closeModal();
  }

  function toggleActive(banner: Banner) {
    banners.update(banner.id, { active: !banner.active });
    logActivity(`${banner.active ? "Désactivation" : "Activation"} de la bannière « ${banner.title} »`, "Communication");
    toast.success(
      banner.active ? "Bannière désactivée" : "Bannière activée",
      banner.active ? "Elle n'est plus affichée sur le site." : "Elle sera affichée pendant sa période de diffusion.",
    );
  }

  async function removeBanner(banner: Banner) {
    const accepted = await confirm({
      title: "Supprimer cette bannière ?",
      message: (
        <>
          Le visuel <strong>« {banner.title} »</strong> sera définitivement supprimé.
        </>
      ),
      confirmLabel: "Supprimer",
      destructive: true,
    });
    if (!accepted) return;
    banners.remove(banner.id);
    logActivity(`Suppression de la bannière « ${banner.title} »`, "Communication");
    toast.success("Bannière supprimée", "Le visuel a été retiré.");
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Bannières", value: banners.items.length, helper: "Tous emplacements", icon: GalleryHorizontalEnd, tone: "bg-brand-50 text-brand-700" },
          { label: "Actives", value: active, helper: "Visibles sur le site", icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Emplacements", value: positions.length, helper: "Zones de diffusion", icon: ImageIcon, tone: "bg-gold-50 text-gold-700" },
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
      </div>

      <SimulationNotice>
        Les bannières sont des visuels de démonstration. Les liens associés ne mènent pas à un site
        public dans cette maquette.
      </SimulationNotice>

      <PanelHeading
        title="Visuels promotionnels"
        count={`${filtered.length} bannière(s) · ${positions.length} emplacement(s)`}
        actionLabel="Nouvelle bannière"
        onAction={openCreate}
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center">
          <Select
            aria-label="Filtrer par emplacement"
            value={positionFilter}
            onChange={(event) => setPositionFilter(event.target.value)}
            options={[
              { value: "", label: "Tous les emplacements" },
              ...Array.from(new Set(["Accueil — hero", "Bandeau actualités", "Pied de page", ...positions])).map((position) => ({ value: position, label: position })),
            ]}
            className="sm:w-[240px]"
          />
          <p className="text-[10px] text-ink-400 sm:ml-auto">Visuels stockés localement</p>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <GalleryHorizontalEnd className="mx-auto h-6 w-6 text-ink-300" />
            <p className="mt-2 text-xs font-medium text-ink-700">Aucune bannière</p>
            <p className="mt-0.5 text-[10px] text-ink-400">Créez un visuel pour mettre en avant une actualité.</p>
          </div>
        ) : (
          <div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((banner) => (
              <article key={banner.id} className="group overflow-hidden rounded-xl border border-ink-200/80 bg-white transition hover:border-brand-200 hover:shadow-card">
                <div className="relative aspect-[16/8] overflow-hidden bg-ink-100">
                  <img src={banner.image} alt="" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-950/75 via-brand-950/10 to-transparent" />
                  <div className="absolute left-2.5 top-2.5 flex gap-1.5">
                    <Badge tone={isLive(banner) ? "emerald" : banner.active ? "amber" : "slate"} dot>
                      {isLive(banner) ? "En ligne" : banner.active ? "Hors période" : "Désactivée"}
                    </Badge>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-gold-300">{banner.position}</p>
                    <p className="mt-0.5 text-[13px] font-semibold text-white">{banner.title}</p>
                    <p className="mt-0.5 text-[10px] text-white/70 line-clamp-1">{banner.subtitle}</p>
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="flex items-center gap-1.5 text-[9.5px] text-ink-400">
                    <CalendarDays className="h-3 w-3" />
                    Du {formatDateTime(`${banner.startDate}T00:00:00`).split(" · ")[0]} au {formatDateTime(`${banner.endDate}T00:00:00`).split(" · ")[0]}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 border-t border-ink-100 pt-2.5">
                    <div className="flex items-center gap-0.5">
                      <button type="button" onClick={() => setPreview(banner)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700" aria-label="Aperçu de la bannière">
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => openEdit(banner)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700" aria-label="Modifier la bannière">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => void removeBanner(banner)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-red-50 hover:text-red-600" aria-label="Supprimer la bannière">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <Toggle checked={banner.active} onChange={() => toggleActive(banner)} label="Activer la bannière" size="sm" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        size="xl"
        title={editing ? "Modifier la bannière" : "Nouvelle bannière"}
        description="Le visuel sera affiché sur la zone choisie pendant la période de diffusion définie."
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>Annuler</Button>
            <Button variant="gold" onClick={save}>{editing ? "Enregistrer" : "Créer la bannière"}</Button>
          </>
        }
      >
        <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-4">
            <Input
              label="Titre"
              required
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              error={errors.title}
              placeholder="Gala d'excellence 2026"
            />
            <Input
              label="Sous-titre"
              required
              value={form.subtitle}
              onChange={(event) => setForm((current) => ({ ...current, subtitle: event.target.value }))}
              error={errors.subtitle}
              placeholder="Réservez votre table pour la soirée de l'année."
            />
            <Select
              label="Emplacement"
              value={form.position}
              onChange={(event) => setForm((current) => ({ ...current, position: event.target.value as Banner["position"] }))}
              options={[
                { value: "Accueil — hero", label: "Accueil — hero" },
                { value: "Bandeau actualités", label: "Bandeau actualités" },
                { value: "Pied de page", label: "Pied de page" },
              ]}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Date de début"
                type="date"
                required
                value={form.startDate}
                onChange={(event) => setForm((current) => ({ ...current, startDate: event.target.value }))}
              />
              <Input
                label="Date de fin"
                type="date"
                required
                value={form.endDate}
                onChange={(event) => setForm((current) => ({ ...current, endDate: event.target.value }))}
                error={errors.endDate}
              />
            </div>
            <Input
              label="Lien cible"
              value={form.link}
              onChange={(event) => setForm((current) => ({ ...current, link: event.target.value }))}
              placeholder="/agenda/gala-2026"
              hint="Chemin relatif du site public. La navigation n'est pas active dans la maquette."
            />
          </div>
          <div className="space-y-4">
            <ImageUpload
              label="Visuel de la bannière"
              value={form.image}
              onChange={(value) => setForm((current) => ({ ...current, image: value }))}
              aspect="wide"
              hint="Image paysage 16:8, 1600 px de large recommandé."
            />
            {errors.image ? <p className="text-xs text-red-600">{errors.image}</p> : null}
            <div className="rounded-lg border border-ink-100 bg-ink-50/60 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium text-ink-700">Activation</p>
                  <p className="mt-0.5 text-[10px] leading-4 text-ink-400">
                    Une bannière active n&apos;est visible que pendant sa période de diffusion.
                  </p>
                </div>
                <Toggle
                  checked={form.active}
                  onChange={(checked) => setForm((current) => ({ ...current, active: checked }))}
                  label="Activer la bannière"
                />
              </div>
            </div>
            {form.image ? (
              <div className="overflow-hidden rounded-xl border border-ink-200">
                <div className="relative aspect-[16/8]">
                  <img src={form.image} alt="" className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-950/80 via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <p className="text-[8px] font-semibold uppercase tracking-[0.12em] text-gold-300">{form.position}</p>
                    <p className="text-[12px] font-semibold text-white">{form.title || "Titre de la bannière"}</p>
                    <p className="text-[9px] text-white/70">{form.subtitle || "Sous-titre"}</p>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        size="xl"
        title="Aperçu dans le site"
        description="Rendu approximatif de la bannière sur la page publique."
        footer={<Button variant="outline" onClick={() => setPreview(null)}>Fermer</Button>}
      >
        {preview ? (
          <div className="overflow-hidden rounded-xl border border-ink-200">
            <div className="flex items-center justify-between border-b border-ink-100 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <img src="/logo-afshci.jpg" alt="" className="h-6 w-6 object-contain" />
                <span className="text-[10px] font-semibold tracking-[0.12em] text-ink-900">AFSHCI</span>
              </div>
              <span className="text-[9px] text-ink-400">Aperçu de démonstration</span>
            </div>
            <div className="relative min-h-[240px]">
              <img src={preview.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-brand-950/80 via-brand-950/40 to-transparent" />
              <div className="relative flex min-h-[240px] max-w-lg flex-col justify-center p-6 sm:p-8">
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-gold-300">{preview.position}</p>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white">{preview.title}</h3>
                <p className="mt-1.5 text-[12px] leading-5 text-white/75">{preview.subtitle}</p>
                <span className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-lg bg-gold-300 px-3 py-2 text-[11px] font-semibold text-brand-950">
                  En savoir plus
                  <X className="h-3 w-3 rotate-45" />
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-ink-100 bg-ink-50 px-4 py-2 text-[9px] text-ink-400">
              <span>Lien : {preview.link || "non défini"}</span>
              <span>Diffusion du {preview.startDate} au {preview.endDate}</span>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
