import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Download,
  ExternalLink,
  Facebook,
  Globe2,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  Wrench,
} from "lucide-react";
import type { SiteSettings } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { Input, Textarea } from "@/components/ui/Form";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { Toggle } from "@/components/ui/Toggle";
import { Badge } from "@/components/ui/Badge";
import { useApp } from "@/context/DataContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import { downloadTextFile, formatDateTime, isValidEmail } from "@/lib/format";

type SettingsTab = "identite" | "coordonnees" | "reseaux" | "seo" | "systeme";

type SettingsErrors = Partial<Record<keyof SiteSettings, string>>;

function isValidUrl(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function SettingsPage() {
  const { settings, updateSettings, resetDemoData, logActivity } = useApp();
  const confirm = useConfirm();
  const toast = useToast();
  const [tab, setTab] = useState<SettingsTab>("identite");
  const [form, setForm] = useState<SiteSettings>(settings);
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(settings), [form, settings]);

  useEffect(() => {
    function warnBeforeUnload(event: BeforeUnloadEvent) {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [dirty]);

  function patch<K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function validate(): boolean {
    const nextErrors: SettingsErrors = {};
    if (form.name.trim().length < 5) nextErrors.name = "Indiquez le nom complet de l'association.";
    if (form.shortName.trim().length < 2) nextErrors.shortName = "Indiquez le sigle de l'association.";
    if (form.tagline.trim().length < 5) nextErrors.tagline = "Renseignez une accroche.";
    if (!isValidEmail(form.email)) nextErrors.email = "Saisissez une adresse e-mail valide.";
    if (!form.phone.trim()) nextErrors.phone = "Indiquez un numéro de téléphone.";
    if (!form.address.trim()) nextErrors.address = "Renseignez l'adresse du siège.";
    if (!isValidUrl(form.facebook)) nextErrors.facebook = "Saisissez une URL valide (https://…).";
    if (!isValidUrl(form.linkedin)) nextErrors.linkedin = "Saisissez une URL valide (https://…).";
    if (!isValidUrl(form.instagram)) nextErrors.instagram = "Saisissez une URL valide (https://…).";
    if (form.seoTitle.trim().length < 10) nextErrors.seoTitle = "Le titre SEO doit contenir au moins 10 caractères.";
    if (form.seoTitle.length > 70) nextErrors.seoTitle = "Le titre SEO ne doit pas dépasser 70 caractères.";
    if (form.seoDescription.trim().length < 30)
      nextErrors.seoDescription = "La description SEO doit contenir au moins 30 caractères.";
    if (form.seoDescription.length > 170)
      nextErrors.seoDescription = "La description SEO ne doit pas dépasser 170 caractères.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const firstTab: SettingsTab = ["name", "shortName", "tagline", "footerText"].some((key) => key in nextErrors)
        ? "identite"
        : ["email", "phone", "address", "city"].some((key) => key in nextErrors)
          ? "coordonnees"
          : ["facebook", "linkedin", "instagram"].some((key) => key in nextErrors)
            ? "reseaux"
            : "seo";
      setTab(firstTab);
      toast.error("Configuration incomplète", "Vérifiez les champs signalés avant d'enregistrer.");
      return false;
    }
    return true;
  }

  function save() {
    if (!validate()) return;
    setSaving(true);
    window.setTimeout(() => {
      updateSettings({
        ...form,
        name: form.name.trim(),
        shortName: form.shortName.trim(),
        tagline: form.tagline.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        footerText: form.footerText.trim(),
        seoTitle: form.seoTitle.trim(),
        seoDescription: form.seoDescription.trim(),
        seoKeywords: form.seoKeywords.trim(),
      });
      setSavedAt(new Date().toISOString());
      setSaving(false);
      logActivity("Mise à jour de la configuration du site", "Paramètres");
      toast.success("Configuration enregistrée", "Les paramètres du site ont été mis à jour.");
    }, 420);
  }

  function discard() {
    setForm(settings);
    setErrors({});
    toast.info("Modifications annulées", "Le formulaire a été réinitialisé aux valeurs enregistrées.");
  }

  function exportConfiguration() {
    downloadTextFile(
      "afshci-configuration.json",
      JSON.stringify({ exportedAt: new Date().toISOString(), settings: form }, null, 2),
    );
    logActivity("Export de la configuration du site", "Paramètres");
    toast.success("Configuration exportée", "Un fichier JSON a été téléchargé.");
  }

  async function askReset() {
    const accepted = await confirm({
      title: "Recharger les données ?",
      message: (
        <>
          Les données affichées (contenus, membres, demandes, médias, paramètres et comptes) seront
          rechargées depuis le serveur AFSHCI. Aucune donnée enregistrée ne sera supprimée et votre
          session restera active.
        </>
      ),
      confirmLabel: "Recharger",
    });
    if (!accepted) return;
    resetDemoData();
  }

  const tabs: Array<{ value: SettingsTab; label: string; icon: typeof Building2 }> = [
    { value: "identite", label: "Identité", icon: Building2 },
    { value: "coordonnees", label: "Coordonnées", icon: MapPin },
    { value: "reseaux", label: "Réseaux sociaux", icon: Globe2 },
    { value: "seo", label: "Référencement", icon: Search },
    { value: "systeme", label: "Système", icon: Wrench },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Configuration du site"
        description="Définissez l'identité de l'association, les coordonnées, les réseaux sociaux et les paramètres de référencement du site."
        actions={
          <>
            <Button variant="outline" onClick={exportConfiguration}>
              <Download className="h-4 w-4" />
              Exporter
            </Button>
            <Button variant="gold" onClick={save} loading={saving} disabled={!dirty}>
              <Save className="h-4 w-4" />
              Enregistrer
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-ink-400">
        <Badge tone={settings.maintenance ? "amber" : "emerald"} dot>
          {settings.maintenance ? "Site en maintenance" : "Site en ligne"}
        </Badge>
        <span>·</span>
        <span>
          Dernière sauvegarde : {savedAt ? formatDateTime(savedAt) : "valeur de démonstration"}
        </span>
        {dirty ? (
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-gold-50 px-2 py-1 text-[10px] font-medium text-gold-800 ring-1 ring-gold-100">
            <span className="h-1.5 w-1.5 rounded-full bg-gold-500" />
            Modifications non enregistrées
          </span>
        ) : null}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <div className="overflow-x-auto">
            <Tabs
              items={tabs.map((item) => ({ value: item.value, label: item.label, icon: item.icon }))}
              value={tab}
              onChange={setTab}
              className="min-w-max"
            />
          </div>

          {tab === "identite" ? (
            <Card>
              <CardHeader
                title="Identité de l'association"
                description="Ces informations apparaissent dans l'en-tête, le pied de page et les e-mails."
              />
              <div className="space-y-4 p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Nom complet"
                    required
                    value={form.name}
                    onChange={(event) => patch("name", event.target.value)}
                    error={errors.name}
                  />
                  <Input
                    label="Sigle"
                    required
                    value={form.shortName}
                    onChange={(event) => patch("shortName", event.target.value)}
                    error={errors.shortName}
                    hint="Affiché dans la barre latérale et le logo."
                  />
                </div>
                <Input
                  label="Accroche"
                  required
                  value={form.tagline}
                  onChange={(event) => patch("tagline", event.target.value)}
                  error={errors.tagline}
                  hint="Une phrase courte qui résume la mission de l'association."
                />
                <div className="grid gap-5 sm:grid-cols-[140px_1fr]">
                  <ImageUpload
                    label="Logo"
                    value={form.logo}
                    onChange={(value) => patch("logo", value)}
                    aspect="logo"
                    forLogo
                    hint="PNG ou SVG conseillé."
                  />
                  <Textarea
                    label="Texte du pied de page"
                    value={form.footerText}
                    onChange={(event) => patch("footerText", event.target.value.slice(0, 280))}
                    hint={`${form.footerText.length}/280 caractères. Affiché en bas de chaque page publique.`}
                    className="min-h-[96px]"
                  />
                </div>
              </div>
            </Card>
          ) : null}

          {tab === "coordonnees" ? (
            <Card>
              <CardHeader
                title="Coordonnées de l'association"
                description="Informations de contact reprises sur la page publique et dans les documents."
              />
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <Input
                  label="Adresse e-mail"
                  type="email"
                  required
                  value={form.email}
                  onChange={(event) => patch("email", event.target.value)}
                  error={errors.email}
                  icon={<Mail className="h-4 w-4" />}
                />
                <Input
                  label="Téléphone"
                  required
                  value={form.phone}
                  onChange={(event) => patch("phone", event.target.value)}
                  error={errors.phone}
                  icon={<Phone className="h-4 w-4" />}
                />
                <Input
                  label="Adresse du siège"
                  required
                  value={form.address}
                  onChange={(event) => patch("address", event.target.value)}
                  error={errors.address}
                  icon={<MapPin className="h-4 w-4" />}
                  wrapperClassName="sm:col-span-2"
                />
                <Input
                  label="Ville et pays"
                  required
                  value={form.city}
                  onChange={(event) => patch("city", event.target.value)}
                  error={errors.city}
                  wrapperClassName="sm:col-span-2"
                />
                <div className="rounded-lg border border-ink-100 bg-ink-50/60 p-3.5 sm:col-span-2">
                  <p className="text-[11px] font-medium text-ink-700">Horaires d&apos;accueil</p>
                  <p className="mt-1 text-[10.5px] leading-5 text-ink-500">
                    Du lundi au vendredi, de 8 h 30 à 17 h 00. Les demandes reçues en dehors de ces
                    horaires sont traitées le jour ouvré suivant.
                  </p>
                </div>
              </div>
            </Card>
          ) : null}

          {tab === "reseaux" ? (
            <Card>
              <CardHeader
                title="Réseaux sociaux"
                description="Renseignez les adresses des comptes officiels de l'association."
              />
              <div className="space-y-4 p-5">
                {[
                  { key: "facebook" as const, label: "Facebook", icon: Facebook, placeholder: "https://www.facebook.com/afshci" },
                  { key: "linkedin" as const, label: "LinkedIn", icon: Linkedin, placeholder: "https://www.linkedin.com/company/afshci" },
                  { key: "instagram" as const, label: "Instagram", icon: Instagram, placeholder: "https://www.instagram.com/afshci" },
                ].map((network) => {
                  const Icon = network.icon;
                  return (
                    <div key={network.key} className="flex flex-col gap-2 sm:flex-row sm:items-end">
                      <div className="flex-1">
                        <Input
                          label={network.label}
                          type="url"
                          value={form[network.key]}
                          onChange={(event) => patch(network.key, event.target.value)}
                          error={errors[network.key]}
                          placeholder={network.placeholder}
                          icon={<Icon className="h-4 w-4" />}
                        />
                      </div>
                      <Button
                        variant="outline"
                        size="md"
                        onClick={() =>
                          form[network.key]
                            ? window.open(form[network.key], "_blank", "noopener,noreferrer")
                            : toast.info("Lien non renseigné", `Ajoutez l'adresse ${network.label} pour l'ouvrir.`)
                        }
                        className="sm:mb-0"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Ouvrir
                      </Button>
                    </div>
                  );
                })}
                <div className="rounded-lg border border-brand-100 bg-brand-50/60 px-3.5 py-2.5 text-[10.5px] leading-5 text-brand-800">
                  Les liens s&apos;ouvrent dans un nouvel onglet. Aucune publication n&apos;est effectuée
                  depuis cette interface.
                </div>
              </div>
            </Card>
          ) : null}

          {tab === "seo" ? (
            <Card>
              <CardHeader
                title="Référencement et partage"
                description="Optimisez la manière dont le site apparaît dans les moteurs de recherche et sur les réseaux."
              />
              <div className="space-y-4 p-5">
                <Input
                  label="Titre SEO"
                  required
                  value={form.seoTitle}
                  onChange={(event) => patch("seoTitle", event.target.value)}
                  error={errors.seoTitle}
                  hint={`${form.seoTitle.length}/70 caractères recommandés.`}
                />
                <Textarea
                  label="Description SEO"
                  required
                  value={form.seoDescription}
                  onChange={(event) => patch("seoDescription", event.target.value)}
                  error={errors.seoDescription}
                  hint={`${form.seoDescription.length}/170 caractères recommandés.`}
                />
                <Input
                  label="Mots-clés"
                  value={form.seoKeywords}
                  onChange={(event) => patch("seoKeywords", event.target.value)}
                  hint="Séparez les mots-clés par des virgules."
                />
                <div className="rounded-xl border border-ink-200 bg-white p-4">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                    Aperçu dans Google
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-[10px] text-ink-500">
                    <span className="flex h-4 w-4 items-center justify-center overflow-hidden rounded-full border border-ink-100">
                      <img src="/logo-afshci.jpg" alt="" className="h-full w-full object-contain" />
                    </span>
                    afshci.ci
                  </p>
                  <p className="mt-0.5 text-[15px] font-medium leading-5 text-[#1a0dab] line-clamp-2">
                    {form.seoTitle || "Titre de la page"}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-5 text-ink-500 line-clamp-2">
                    {form.seoDescription || "Description de la page."}
                  </p>
                </div>
              </div>
            </Card>
          ) : null}

          {tab === "systeme" ? (
            <div className="space-y-4">
              <Card>
                <CardHeader
                  title="Disponibilité du site"
                  description="Le mode maintenance affiche une page d'information aux visiteurs."
                />
                <div className="p-5">
                  <div className="flex items-center justify-between gap-4 rounded-xl border border-ink-200 p-4">
                    <div className="flex items-start gap-3">
                      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", form.maintenance ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700")}>
                        <Wrench className="h-[18px] w-[18px]" />
                      </span>
                      <div>
                        <p className="text-[12.5px] font-medium text-ink-800">Mode maintenance</p>
                        <p className="mt-0.5 text-[10.5px] leading-5 text-ink-500">
                          {form.maintenance
                            ? "Le site public affichera un message de maintenance après l'enregistrement."
                            : "Le site est actuellement accessible à tous les visiteurs."}
                        </p>
                      </div>
                    </div>
                    <Toggle
                      checked={form.maintenance}
                      onChange={(checked) => {
                        patch("maintenance", checked);
                        toast.info(
                          checked ? "Maintenance activée" : "Maintenance désactivée",
                          checked
                            ? "Enregistrez la configuration pour appliquer le changement."
                            : "Le site sera de nouveau accessible après enregistrement.",
                        );
                      }}
                      label="Activer le mode maintenance"
                    />
                  </div>
                </div>
              </Card>

              <Card>
                <CardHeader
                  title="Zone sensible"
                  description="Actions de maintenance : rechargement des données et sauvegarde de la configuration."
                />
                <div className="space-y-3 p-5">
                  <div className="flex flex-col gap-3 rounded-xl border border-red-100 bg-red-50/40 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-red-600 ring-1 ring-red-100">
                        <RotateCcw className="h-[18px] w-[18px]" />
                      </span>
                      <div>
                        <p className="text-[12.5px] font-medium text-ink-800">Recharger les données du serveur</p>
                        <p className="mt-0.5 max-w-lg text-[10.5px] leading-5 text-ink-500">
                          Recharge l&apos;affichage depuis la base de données AFSHCI, sans rien supprimer.
                          Utile si plusieurs administrateurs travaillent en même temps.
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => void askReset()}>
                      Recharger
                    </Button>
                  </div>
                  <div className="flex flex-col gap-3 rounded-xl border border-ink-200 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ink-50 text-ink-600">
                        <ShieldAlert className="h-[18px] w-[18px]" />
                      </span>
                      <div>
                        <p className="text-[12.5px] font-medium text-ink-800">Sauvegarde de configuration</p>
                        <p className="mt-0.5 text-[10.5px] leading-5 text-ink-500">
                          Téléchargez les paramètres actuels au format JSON pour les archiver.
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={exportConfiguration}>
                      <Download className="h-3.5 w-3.5" />
                      Télécharger
                    </Button>
                  </div>
                </div>
              </Card>
            </div>
          ) : null}

          {dirty ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-200 bg-gold-50/70 px-4 py-3">
              <p className="flex items-center gap-2 text-[11px] text-gold-900">
                <AlertTriangle className="h-3.5 w-3.5" />
                Des modifications ne sont pas encore enregistrées.
              </p>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={discard}>
                  Annuler
                </Button>
                <Button variant="gold" size="sm" onClick={save} loading={saving}>
                  <Save className="h-3.5 w-3.5" />
                  Enregistrer
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <aside className="space-y-4 xl:sticky xl:top-[88px] xl:self-start">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-ink-100 px-4 py-2.5">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                <Sparkles className="h-3 w-3" />
                Aperçu du site
              </p>
              <Badge tone={form.maintenance ? "amber" : "emerald"} dot>
                {form.maintenance ? "Maintenance" : "En ligne"}
              </Badge>
            </div>
            <div className="bg-white p-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg border border-ink-100 p-1">
                  <img src={form.logo || "/logo-afshci.jpg"} alt="" className="h-full w-full object-contain" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold tracking-[0.1em] text-ink-900">
                    {form.shortName || "AFSHCI"}
                  </p>
                  <p className="truncate text-[8.5px] text-ink-400">
                    {form.name || "Nom de l'association"}
                  </p>
                </div>
              </div>
              <div className="mt-3 rounded-lg bg-brand-950 p-4">
                <p className="text-[8px] font-semibold uppercase tracking-[0.12em] text-gold-300">
                  Bienvenue
                </p>
                <p className="mt-1.5 text-[13px] font-semibold leading-5 text-white">
                  {form.tagline || "L'accroche de l'association apparaîtra ici."}
                </p>
                <span className="mt-3 inline-flex rounded-md bg-gold-300 px-2 py-1 text-[8px] font-semibold text-brand-950">
                  Rejoindre l&apos;AFSHCI
                </span>
              </div>
              <div className="mt-3 space-y-1.5 text-[9px] text-ink-500">
                <p className="flex items-center gap-1.5"><Mail className="h-2.5 w-2.5 text-ink-400" />{form.email || "contact@afshci.ci"}</p>
                <p className="flex items-center gap-1.5"><Phone className="h-2.5 w-2.5 text-ink-400" />{form.phone || "+225 27 22 49 80 00"}</p>
                <p className="flex items-start gap-1.5"><MapPin className="mt-0.5 h-2.5 w-2.5 shrink-0 text-ink-400" /><span>{form.address || "Adresse"} · {form.city || "Ville"}</span></p>
              </div>
              <div className="mt-3 border-t border-ink-100 pt-2">
                <p className="text-[8px] leading-4 text-ink-400 line-clamp-3">{form.footerText || "Texte du pied de page."}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">
              <Settings2 className="h-3 w-3" />
              Bonnes pratiques
            </p>
            <ul className="mt-2.5 space-y-2 text-[10px] leading-5 text-ink-500">
              <li>Conservez un titre SEO synthétique et une description informative.</li>
              <li>Vérifiez les coordonnées avant chaque campagne de communication.</li>
              <li>Le mode maintenance doit rester exceptionnel et annoncé aux membres.</li>
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
