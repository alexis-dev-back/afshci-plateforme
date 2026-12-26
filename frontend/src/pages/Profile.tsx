import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  CheckCircle2,
  Clock3,
  KeyRound,
  Laptop,
  LockKeyhole,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  ShieldOff,
  UserRound,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Input } from "@/components/ui/Form";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { Toggle } from "@/components/ui/Toggle";
import { EmptyState } from "@/components/ui/EmptyState";
import { useApp } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, ApiError } from "@/services/api";
import { cn } from "@/lib/cn";
import { formatDate, formatRelativeTime } from "@/lib/format";
import { permissionActions, permissionModules, userStatusMeta } from "@/lib/labels";
import type { ProfilePreferences } from "@/types";

const defaultPreferences: ProfilePreferences = {
  applicationEmails: true,
  weeklyDigest: true,
  securityAlerts: true,
};

interface ProfileFormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  jobTitle: string;
  avatar: string;
}

type ProfileField = keyof ProfileFormState;

function extractFieldErrors(data: unknown): Partial<Record<ProfileField, string>> {
  const result: Partial<Record<ProfileField, string>> = {};
  if (!data || typeof data !== "object") return result;
  const record = data as Record<string, unknown>;
  (["firstName", "lastName", "email", "jobTitle"] as ProfileField[]).forEach((field) => {
    const value = record[field];
    if (Array.isArray(value) && typeof value[0] === "string") result[field] = value[0];
    else if (typeof value === "string") result[field] = value;
  });
  return result;
}

export function ProfilePage() {
  const { user, applySession } = useAuth();
  const { activities } = useApp();
  const toast = useToast();

  const [form, setForm] = useState<ProfileFormState>(() => ({
    firstName: user?.firstName ?? "",
    lastName: user?.lastName ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    jobTitle: user?.jobTitle ?? "",
    avatar: user?.avatar ?? "",
  }));
  const [errors, setErrors] = useState<Partial<Record<ProfileField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [savingPreference, setSavingPreference] = useState<string | null>(null);
  const [revoking, setRevoking] = useState(false);

  // Rôle et permissions proviennent uniquement de la session renvoyée par le serveur.
  const permissions = user?.permissions;
  const role = user?.role ?? null;
  const preferences: ProfilePreferences = user?.preferences ?? defaultPreferences;

  const userActivities = useMemo(
    () =>
      activities.items
        .filter((activity) => activity.user === `${user?.firstName} ${user?.lastName}`)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 6),
    [activities.items, user?.firstName, user?.lastName],
  );

  const permissionCount = useMemo(() => {
    if (!permissions) return 0;
    return permissionModules.reduce(
      (sum, module) =>
        sum + permissionActions.filter((action) => permissions[module.key][action.key]).length,
      0,
    );
  }, [permissions]);

  const totalPermissions = permissionModules.length * permissionActions.length;

  async function saveProfile() {
    if (!user) return;
    const nextErrors: Partial<Record<ProfileField, string>> = {};
    if (!form.firstName.trim()) nextErrors.firstName = "Indiquez votre prénom.";
    if (!form.lastName.trim()) nextErrors.lastName = "Indiquez votre nom.";
    if (!form.email.trim()) nextErrors.email = "Indiquez votre adresse e-mail.";
    if (!form.jobTitle.trim()) nextErrors.jobTitle = "Indiquez votre fonction.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez les champs signalés.");
      return;
    }
    setSaving(true);
    try {
      // Le serveur valide et enregistre ; il renvoie la fiche utilisateur à jour.
      const result = await api.updateProfile({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        jobTitle: form.jobTitle.trim(),
        avatar: form.avatar,
      });
      applySession(result.user);
      toast.success("Profil mis à jour", "Vos informations personnelles ont été enregistrées sur le serveur.");
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(extractFieldErrors(error.data));
        toast.error("Enregistrement impossible", error.message);
      } else {
        toast.error("Enregistrement impossible", "Le serveur n'a pas pu enregistrer votre profil.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function togglePreference(key: keyof ProfilePreferences) {
    if (!user || savingPreference) return;
    setSavingPreference(key);
    const next: ProfilePreferences = { ...preferences, [key]: !preferences[key] };
    try {
      const result = await api.updateProfile({ preferences: next });
      applySession(result.user);
      toast.success("Préférence mise à jour", "Votre choix est enregistré sur votre compte.");
    } catch (error) {
      toast.error(
        "Enregistrement impossible",
        error instanceof Error ? error.message : "Réessayez dans un instant.",
      );
    } finally {
      setSavingPreference(null);
    }
  }

  async function revokeOtherSessions() {
    setRevoking(true);
    try {
      const result = await api.revokeOtherSessions();
      toast.success(
        "Autres sessions fermées",
        result.revoked > 0
          ? `${result.revoked} autre(s) session(s) ont été fermées sur le serveur.`
          : "Aucune autre session active n'a été trouvée.",
      );
    } catch (error) {
      toast.error(
        "Action impossible",
        error instanceof Error ? error.message : "Réessayez dans un instant.",
      );
    } finally {
      setRevoking(false);
    }
  }

  if (!user) {
    return (
      <EmptyState
        icon={UserRound}
        title="Profil indisponible"
        description="Aucun utilisateur n'est connecté. Reconnectez-vous pour accéder à votre profil."
        action={<Link to="/login"><Button>Se connecter</Button></Link>}
      />
    );
  }

  const status = user.status ?? "active";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Mon profil"
        description="Gérez vos informations personnelles, vos préférences de notification et consultez les accès liés à votre rôle."
        actions={
          <Button variant="gold" onClick={() => void saveProfile()} loading={saving}>
            <Save className="h-4 w-4" />
            Enregistrer le profil
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="relative h-24 bg-brand-950">
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 20%, rgba(224,196,107,0.5), transparent 35%), radial-gradient(circle at 80% 0%, rgba(167,127,193,0.6), transparent 45%)",
            }}
          />
        </div>
        <div className="px-4 pb-4 sm:px-5">
          <div className="-mt-9 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-3">
              <Avatar
                firstName={form.firstName}
                lastName={form.lastName}
                src={form.avatar}
                size="xl"
                status={status}
                className="ring-4 ring-white"
              />
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2 className="text-lg font-semibold tracking-tight text-ink-900">
                    {form.firstName} {form.lastName}
                  </h2>
                  <Badge tone={userStatusMeta[status].tone} dot>
                    {userStatusMeta[status].label}
                  </Badge>
                </div>
                <p className="mt-0.5 text-[11.5px] text-ink-500">{form.jobTitle} · {role?.name ?? "Administrateur"}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pb-1">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[10px] text-ink-500">
                <Mail className="h-3 w-3 text-ink-400" /> {form.email}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[10px] text-ink-500">
                <Clock3 className="h-3 w-3 text-ink-400" />
                {user.lastLogin ? `Dernière connexion ${formatRelativeTime(user.lastLogin)}` : "Première session"}
              </span>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Informations personnelles"
              description="Ces informations sont enregistrées sur le serveur et visibles dans l'annuaire de l'équipe."
            />
            <div className="space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Prénom"
                  required
                  value={form.firstName}
                  onChange={(event) => setForm((current) => ({ ...current, firstName: event.target.value }))}
                  error={errors.firstName}
                />
                <Input
                  label="Nom"
                  required
                  value={form.lastName}
                  onChange={(event) => setForm((current) => ({ ...current, lastName: event.target.value }))}
                  error={errors.lastName}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Adresse e-mail"
                  type="email"
                  required
                  value={form.email}
                  onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                  error={errors.email}
                  icon={<Mail className="h-4 w-4" />}
                />
                <Input
                  label="Téléphone"
                  value={form.phone}
                  onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                  icon={<Phone className="h-4 w-4" />}
                  placeholder="+225 07 00 00 00 00"
                />
              </div>
              <Input
                label="Fonction"
                required
                value={form.jobTitle}
                onChange={(event) => setForm((current) => ({ ...current, jobTitle: event.target.value }))}
                error={errors.jobTitle}
              />
              <div className="flex flex-col gap-4 border-t border-ink-100 pt-4 sm:flex-row sm:items-start">
                <ImageUpload
                  label="Photo de profil"
                  value={form.avatar}
                  onChange={(value) => setForm((current) => ({ ...current, avatar: value }))}
                  aspect="logo"
                  forLogo
                  hint="Optionnelle."
                  className="w-28"
                />
                <div className="flex-1 rounded-lg border border-ink-100 bg-ink-50/60 p-3.5">
                  <p className="text-[11px] font-medium text-ink-700">Identité visuelle</p>
                  <p className="mt-1 text-[10.5px] leading-5 text-ink-500">
                    La photo est enregistrée sur le serveur avec votre profil. Sans photo, les initiales sont
                    affichées avec une couleur générée automatiquement.
                  </p>
                  {form.avatar ? (
                    <Button variant="ghost" size="sm" className="mt-2" onClick={() => setForm((current) => ({ ...current, avatar: "" }))}>
                      Retirer la photo
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Activité récente"
              description="Dernières actions enregistrées sous votre nom."
              action={
                permissions?.settings?.view ? (
                  <Link to="/admin/journal" className="text-[10px] font-medium text-brand-700 hover:text-brand-900">
                    Journal complet
                  </Link>
                ) : null
              }
            />
            <div className="p-3">
              {userActivities.length === 0 ? (
                <p className="px-2 py-6 text-center text-[11px] text-ink-400">
                  Aucune activité récente enregistrée à votre nom.
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {userActivities.map((activity) => (
                    <li key={activity.id} className="flex items-start gap-2.5 rounded-lg px-2 py-2 transition hover:bg-ink-50/60">
                      <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full", activity.result === "success" ? "bg-brand-50 text-brand-700" : "bg-red-50 text-red-600")}>
                        {activity.result === "success" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <ShieldOff className="h-3.5 w-3.5" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] leading-4 text-ink-700 line-clamp-2">{activity.action}</span>
                        <span className="mt-0.5 block text-[9.5px] text-ink-400">{activity.module} · {formatRelativeTime(activity.date)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Rôle et accès"
              description={`${permissionCount} permissions sur ${totalPermissions} disponibles.`}
              action={<Badge tone={role?.locked ? "gold" : "brand"}>{role?.name ?? "Administrateur"}</Badge>}
            />
            <div className="space-y-3 p-5">
              <div className="rounded-lg border border-ink-100 bg-ink-50/50 p-3.5">
                <p className="text-[10.5px] leading-5 text-ink-500">{role?.description}</p>
              </div>
              <div className="space-y-2">
                {permissionModules.slice(0, 4).map((module) => {
                  const allowed = permissions
                    ? permissionActions.filter((action) => permissions[module.key][action.key]).length
                    : 0;
                  return (
                    <div key={module.key} className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className="text-ink-600">{module.label}</span>
                      <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-medium", allowed === 0 ? "bg-ink-100 text-ink-500" : allowed === permissionActions.length ? "bg-emerald-50 text-emerald-700" : "bg-brand-50 text-brand-700")}>
                        {allowed === 0 ? "Aucun accès" : allowed === permissionActions.length ? "Accès complet" : `${allowed}/${permissionActions.length} actions`}
                      </span>
                    </div>
                  );
                })}
              </div>
              {permissions?.settings?.view ? (
                <Link to="/admin/utilisateurs" className="inline-flex text-[10.5px] font-medium text-brand-700 hover:text-brand-900">
                  Voir tous les rôles et permissions
                </Link>
              ) : null}
              <div className="rounded-lg border border-gold-100 bg-gold-50/60 px-3.5 py-2.5 text-[10px] leading-5 text-gold-900">
                Les permissions sont contrôlées par le serveur à chaque requête. Une action non autorisée
                est refusée, même si l&apos;interface l&apos;affichait.
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Préférences de notification"
              description="Choix enregistrés sur votre compte."
              action={<Bell className="h-4 w-4 text-ink-400" />}
            />
            <div className="space-y-3.5 p-5">
              {[
                { key: "applicationEmails" as const, title: "Nouvelles demandes d'adhésion", description: "Recevoir un résumé des demandes à traiter." },
                { key: "weeklyDigest" as const, title: "Résumé hebdomadaire", description: "Un bilan des activités de l'association chaque lundi." },
                { key: "securityAlerts" as const, title: "Alertes de sécurité", description: "Être informé des connexions inhabituelles." },
              ].map((preference) => (
                <div key={preference.key} className="flex items-start justify-between gap-3 border-b border-ink-100 pb-3 last:border-0 last:pb-0">
                  <div>
                    <p className="text-[11.5px] font-medium text-ink-700">{preference.title}</p>
                    <p className="mt-0.5 text-[10px] leading-4 text-ink-400">{preference.description}</p>
                  </div>
                  <Toggle
                    checked={preferences[preference.key]}
                    onChange={() => void togglePreference(preference.key)}
                    disabled={savingPreference !== null}
                    label={preference.title}
                    size="sm"
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Sécurité du compte"
              description="Authentification et session gérées par le serveur."
              action={<LockKeyhole className="h-4 w-4 text-ink-400" />}
            />
            <div className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-ink-100 px-3.5 py-2.5">
                <div>
                  <p className="text-[11px] font-medium text-ink-700">Mot de passe</p>
                  <p className="mt-0.5 text-[9.5px] text-ink-400">
                    Défini par le super administrateur. Contactez-le pour le réinitialiser.
                  </p>
                </div>
                <Badge tone="brand">Protégé</Badge>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg border border-ink-100 px-3.5 py-2.5">
                <div>
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-ink-700">
                    <Laptop className="h-3.5 w-3.5 text-ink-400" />
                    Session actuelle
                  </p>
                  <p className="mt-0.5 text-[9.5px] text-ink-400">
                    Cookie de session HttpOnly · protection CSRF active
                  </p>
                </div>
                <Badge tone="emerald" dot>Active</Badge>
              </div>
              <Button
                variant="outline"
                size="sm"
                fullWidth
                onClick={() => void revokeOtherSessions()}
                loading={revoking}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Révoquer les autres sessions
              </Button>
              <p className="text-[9px] leading-4 text-ink-400">
                La session est ouverte et contrôlée par le serveur : le navigateur ne conserve aucune donnée
                d&apos;authentification. Elle expire automatiquement après 8 heures.
              </p>
            </div>
          </Card>

          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">
              <KeyRound className="h-3 w-3" />
              Compte
            </p>
            <dl className="mt-2.5 space-y-2 text-[10.5px]">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-400">Créé le</dt>
                <dd className="text-ink-700">{user.createdAt ? formatDate(user.createdAt) : "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-400">Identifiant</dt>
                <dd className="font-mono text-[9.5px] text-ink-600">{user.id}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-400">Localisation</dt>
                <dd className="flex items-center gap-1 text-ink-700"><MapPin className="h-3 w-3 text-ink-400" />Abidjan</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
