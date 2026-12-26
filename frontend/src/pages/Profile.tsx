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
import { readStorage, writeStorage } from "@/services/storage";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime, formatRelativeTime, isValidEmail } from "@/lib/format";
import { permissionActions, permissionModules, userStatusMeta } from "@/lib/labels";

interface ProfilePreferences {
  applicationEmails: boolean;
  weeklyDigest: boolean;
  securityAlerts: boolean;
}

const PREFERENCES_KEY = "afshci-admin:v1:profile-preferences";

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

export function ProfilePage() {
  const { user, updateSession } = useAuth();
  const { users, roles, activities, logActivity } = useApp();
  const toast = useToast();
  const fullUser = users.items.find((item) => item.id === user?.id);
  const role = roles.items.find((item) => item.id === (fullUser?.roleId ?? user?.roleId));

  const [form, setForm] = useState<ProfileFormState>({
    firstName: fullUser?.firstName ?? user?.firstName ?? "",
    lastName: fullUser?.lastName ?? user?.lastName ?? "",
    email: fullUser?.email ?? user?.email ?? "",
    phone: fullUser?.phone ?? "",
    jobTitle: fullUser?.jobTitle ?? user?.jobTitle ?? "",
    avatar: fullUser?.avatar ?? user?.avatar ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileFormState, string>>>({});
  const [preferences, setPreferences] = useState<ProfilePreferences>(() =>
    readStorage<ProfilePreferences>(PREFERENCES_KEY, defaultPreferences),
  );
  const [saving, setSaving] = useState(false);

  const userActivities = useMemo(
    () =>
      activities.items
        .filter((activity) => activity.user === `${user?.firstName} ${user?.lastName}`)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 6),
    [activities.items, user?.firstName, user?.lastName],
  );

  const permissionCount = useMemo(() => {
    if (!role) return 0;
    return permissionModules.reduce((sum, module) => {
      return sum + permissionActions.filter((action) => role.permissions[module.key][action.key]).length;
    }, 0);
  }, [role]);

  const totalPermissions = permissionModules.length * permissionActions.length;

  function saveProfile() {
    const nextErrors: Partial<Record<keyof ProfileFormState, string>> = {};
    if (form.firstName.trim().length < 2) nextErrors.firstName = "Indiquez votre prénom.";
    if (form.lastName.trim().length < 2) nextErrors.lastName = "Indiquez votre nom.";
    if (!isValidEmail(form.email)) nextErrors.email = "Saisissez une adresse e-mail valide.";
    if (users.items.some((item) => item.email.toLowerCase() === form.email.trim().toLowerCase() && item.id !== fullUser?.id))
      nextErrors.email = "Cette adresse e-mail est déjà utilisée par un autre compte.";
    if (!form.jobTitle.trim()) nextErrors.jobTitle = "Indiquez votre fonction.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez les champs signalés.");
      return;
    }
    if (!fullUser) {
      toast.error("Profil introuvable", "Le compte n'existe plus dans la base de données.");
      return;
    }
    setSaving(true);
    window.setTimeout(() => {
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        jobTitle: form.jobTitle.trim(),
        avatar: form.avatar || undefined,
      };
      users.update(fullUser.id, payload);
      updateSession({
        firstName: payload.firstName,
        lastName: payload.lastName,
        email: payload.email,
        jobTitle: payload.jobTitle,
        avatar: payload.avatar,
      });
      logActivity("Mise à jour de son profil utilisateur", "Paramètres");
      setSaving(false);
      toast.success("Profil mis à jour", "Vos informations personnelles ont été enregistrées.");
    }, 380);
  }

  function togglePreference(key: keyof ProfilePreferences) {
    setPreferences((current) => {
      const next = { ...current, [key]: !current[key] };
      writeStorage(PREFERENCES_KEY, next);
      return next;
    });
    toast.success("Préférence mise à jour", "Votre choix est enregistré sur cet appareil.");
  }

  function revokeOtherSessions() {
    toast.success(
      "Sessions révoquées (simulation)",
      "Dans une version connectée, toutes les autres sessions seraient fermées.",
    );
    logActivity("Révocation des autres sessions simulée", "Connexion");
  }

  if (!fullUser && !user) {
    return (
      <EmptyState
        icon={UserRound}
        title="Profil indisponible"
        description="Aucun utilisateur n'est connecté. Reconnectez-vous pour accéder à votre profil."
        action={<Link to="/login"><Button>Se connecter</Button></Link>}
      />
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Mon profil"
        description="Gérez vos informations personnelles, vos préférences de notification et consultez les accès liés à votre rôle."
        actions={
          <Button variant="gold" onClick={saveProfile} loading={saving}>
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
                status={fullUser?.status}
                className="ring-4 ring-white"
              />
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2 className="text-lg font-semibold tracking-tight text-ink-900">
                    {form.firstName} {form.lastName}
                  </h2>
                  {fullUser ? (
                    <Badge tone={userStatusMeta[fullUser.status].tone} dot>
                      {userStatusMeta[fullUser.status].label}
                    </Badge>
                  ) : null}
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
                {fullUser?.lastLogin ? `Dernière connexion ${formatRelativeTime(fullUser.lastLogin)}` : "Première session"}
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
              description="Ces informations sont visibles dans l'annuaire de l'équipe et dans le journal."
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
                    L&apos;avatar est stocké localement. Sans photo, les initiales sont affichées avec une
                    couleur générée automatiquement.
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
                <Link to="/admin/journal" className="text-[10px] font-medium text-brand-700 hover:text-brand-900">
                  Journal complet
                </Link>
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
                  const allowed = permissionActions.filter((action) => role?.permissions[module.key][action.key]).length;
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
              <Link to="/admin/utilisateurs" className="inline-flex text-[10.5px] font-medium text-brand-700 hover:text-brand-900">
                Voir tous les rôles et permissions
              </Link>
              <div className="rounded-lg border border-gold-100 bg-gold-50/60 px-3.5 py-2.5 text-[10px] leading-5 text-gold-900">
                Les permissions affichées décrivent votre rôle. La maquette ne bloque pas encore les
                actions module par module.
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Préférences de notification"
              description="Choix enregistrés sur cet appareil."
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
                    onChange={() => togglePreference(preference.key)}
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
              description="Informations sur l'authentification de démonstration."
              action={<LockKeyhole className="h-4 w-4 text-ink-400" />}
            />
            <div className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-ink-100 px-3.5 py-2.5">
                <div>
                  <p className="text-[11px] font-medium text-ink-700">Mot de passe</p>
                  <p className="mt-0.5 text-[9.5px] text-ink-400">Commun à tous les comptes de démonstration</p>
                </div>
                <code className="rounded bg-ink-50 px-2 py-1 text-[9.5px] text-ink-600 ring-1 ring-ink-200">afshci2026</code>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg border border-ink-100 px-3.5 py-2.5">
                <div>
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-ink-700">
                    <Laptop className="h-3.5 w-3.5 text-ink-400" />
                    Session actuelle
                  </p>
                  <p className="mt-0.5 text-[9.5px] text-ink-400">Navigateur · {formatDateTime(new Date())}</p>
                </div>
                <Badge tone="emerald" dot>Active</Badge>
              </div>
              <Button variant="outline" size="sm" fullWidth onClick={revokeOtherSessions}>
                <ShieldCheck className="h-3.5 w-3.5" />
                Révoquer les autres sessions (simulé)
              </Button>
              <p className="text-[9px] leading-4 text-ink-400">
                La connexion est une simulation locale. Le mot de passe n&apos;est pas réellement modifiable
                dans cette maquette.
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
                <dd className="text-ink-700">{fullUser?.createdAt ? formatDate(fullUser.createdAt) : "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-400">Identifiant</dt>
                <dd className="font-mono text-[9.5px] text-ink-600">{user?.id}</dd>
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
