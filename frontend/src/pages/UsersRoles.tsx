import { useMemo, useState } from "react";
import {
  Check,
  KeyRound,
  Mail,
  Pencil,
  Plus,
  SearchX,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import type {
  EntityStatus,
  PermissionAction,
  PermissionMap,
  PermissionModule,
  Role,
  User,
} from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Tabs } from "@/components/ui/Tabs";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select, Input, Textarea } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { DataTable, type TableColumn } from "@/components/ui/DataTable";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { useApp } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import { formatRelativeTime, isValidEmail } from "@/lib/format";
import {
  permissionActions,
  permissionModules,
  userStatusMeta,
} from "@/lib/labels";

type TabValue = "users" | "roles";

function emptyPermissionMap(): PermissionMap {
  const modulePermissions = (): Record<PermissionAction, boolean> => ({
    view: false,
    create: false,
    edit: false,
    delete: false,
    publish: false,
    approve: false,
  });
  return {
    content: modulePermissions(),
    events: modulePermissions(),
    members: modulePermissions(),
    applications: modulePermissions(),
    partners: modulePermissions(),
    communication: modulePermissions(),
    settings: modulePermissions(),
  };
}

interface UserFormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  jobTitle: string;
  roleId: string;
  status: EntityStatus;
  avatar: string;
}

interface RoleFormState {
  name: string;
  description: string;
  permissions: PermissionMap;
}

type UserErrors = Partial<Record<keyof UserFormState, string>>;
type RoleErrors = Partial<Record<"name" | "description", string>>;

export function UsersRolesPage() {
  const { users, roles, logActivity } = useApp();
  const { user: sessionUser, updateSession, refreshUser } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();
  const [tab, setTab] = useState<TabValue>("users");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [userModal, setUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userForm, setUserForm] = useState<UserFormState>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    jobTitle: "",
    roleId: "",
    status: "active",
    avatar: "",
  });
  const [userErrors, setUserErrors] = useState<UserErrors>({});

  const [roleModal, setRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [roleForm, setRoleForm] = useState<RoleFormState>({
    name: "",
    description: "",
    permissions: emptyPermissionMap(),
  });
  const [roleErrors, setRoleErrors] = useState<RoleErrors>({});
  const [deleteRole, setDeleteRole] = useState<Role | null>(null);

  const activeUsers = users.items.filter((user) => user.status === "active").length;
  const admins = users.items.filter((user) => user.roleId === "super-admin" || user.roleId === "admin").length;

  function roleName(roleId: string): string {
    return roles.items.find((role) => role.id === roleId)?.name ?? "Sans rôle";
  }

  function countUsers(roleId: string): number {
    return users.items.filter((user) => user.roleId === roleId).length;
  }

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...users.items]
      .filter((user) => {
        const matchesSearch =
          !query ||
          `${user.firstName} ${user.lastName} ${user.email} ${user.jobTitle} ${roleName(user.roleId)}`
            .toLowerCase()
            .includes(query);
        const matchesRole = !roleFilter || user.roleId === roleFilter;
        const matchesStatus = !statusFilter || user.status === statusFilter;
        return matchesSearch && matchesRole && matchesStatus;
      })
      .sort((a, b) => a.lastName.localeCompare(b.lastName, "fr"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users.items, roles.items, search, roleFilter, statusFilter]);

  function openCreateUser() {
    setEditingUser(null);
    setUserForm({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      jobTitle: "",
      roleId: roles.items.find((role) => role.id !== "super-admin")?.id ?? roles.items[0]?.id ?? "",
      status: "active",
      avatar: "",
    });
    setUserErrors({});
    setUserModal(true);
  }

  function openEditUser(user: User) {
    setEditingUser(user);
    setUserForm({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      jobTitle: user.jobTitle,
      roleId: user.roleId,
      status: user.status,
      avatar: user.avatar ?? "",
    });
    setUserErrors({});
    setUserModal(true);
  }

  function closeUserModal() {
    setUserModal(false);
    setEditingUser(null);
  }

  function saveUser() {
    const nextErrors: UserErrors = {};
    if (userForm.firstName.trim().length < 2) nextErrors.firstName = "Indiquez le prénom.";
    if (userForm.lastName.trim().length < 2) nextErrors.lastName = "Indiquez le nom.";
    if (!isValidEmail(userForm.email)) nextErrors.email = "Saisissez une adresse e-mail valide.";
    if (users.items.some((user) => user.email.toLowerCase() === userForm.email.trim().toLowerCase() && user.id !== editingUser?.id))
      nextErrors.email = "Cette adresse e-mail est déjà utilisée par un compte.";
    if (!userForm.jobTitle.trim()) nextErrors.jobTitle = "Indiquez la fonction.";
    if (!userForm.roleId) nextErrors.roleId = "Sélectionnez un rôle.";
    if (editingUser?.id === sessionUser?.id && userForm.status === "inactive")
      nextErrors.status = "Vous ne pouvez pas désactiver votre propre compte.";
    setUserErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez les champs signalés.");
      return;
    }

    const payload = {
      firstName: userForm.firstName.trim(),
      lastName: userForm.lastName.trim(),
      email: userForm.email.trim().toLowerCase(),
      phone: userForm.phone.trim(),
      jobTitle: userForm.jobTitle.trim(),
      roleId: userForm.roleId,
      status: userForm.status,
      avatar: userForm.avatar || undefined,
    };

    if (editingUser) {
      users.update(editingUser.id, payload);
      logActivity(`Modification du compte de ${payload.firstName} ${payload.lastName}`, "Paramètres");
      if (editingUser.id === sessionUser?.id) {
        updateSession({
          firstName: payload.firstName,
          lastName: payload.lastName,
          email: payload.email,
          jobTitle: payload.jobTitle,
          roleId: payload.roleId,
          avatar: payload.avatar,
        });
      }
      toast.success("Compte mis à jour", "Les informations de l'utilisateur ont été enregistrées.");
    } else {
      users.create({
        ...payload,
        lastLogin: "",
        createdAt: new Date().toISOString(),
      });
      logActivity(`Création du compte de ${payload.firstName} ${payload.lastName}`, "Paramètres");
      toast.success("Compte créé", "L'utilisateur peut se connecter avec le mot de passe par défaut défini par l'association.");
    }
    closeUserModal();
  }

  async function toggleUserStatus(user: User) {
    if (user.id === sessionUser?.id) {
      toast.error("Action impossible", "Vous ne pouvez pas désactiver votre propre compte.");
      return;
    }
    const nextStatus: EntityStatus = user.status === "active" ? "inactive" : "active";
    if (nextStatus === "inactive") {
      const accepted = await confirm({
        title: "Désactiver ce compte ?",
        message: (
          <>
            <strong>{user.firstName} {user.lastName}</strong> ne pourra plus accéder à l&apos;interface
            d&apos;administration. Ses contenus et son historique sont conservés.
          </>
        ),
        confirmLabel: "Désactiver",
        destructive: true,
      });
      if (!accepted) return;
    }
    users.update(user.id, { status: nextStatus });
    logActivity(
      `${nextStatus === "active" ? "Activation" : "Désactivation"} du compte de ${user.firstName} ${user.lastName}`,
      "Paramètres",
    );
    toast.success(
      nextStatus === "active" ? "Compte activé" : "Compte désactivé",
      nextStatus === "active"
        ? "L'utilisateur peut à nouveau se connecter."
        : "L'accès à l'interface a été révoqué.",
    );
  }

  async function removeUser(user: User) {
    if (user.id === sessionUser?.id) {
      toast.error("Action impossible", "Vous ne pouvez pas supprimer votre propre compte.");
      return;
    }
    const accepted = await confirm({
      title: "Supprimer ce compte ?",
      message: (
        <>
          Le compte de <strong>{user.firstName} {user.lastName}</strong> sera définitivement supprimé.
          Cette action est irréversible.
        </>
      ),
      confirmLabel: "Supprimer",
      destructive: true,
    });
    if (!accepted) return;
    users.remove(user.id);
    logActivity(`Suppression du compte de ${user.firstName} ${user.lastName}`, "Paramètres");
    toast.success("Compte supprimé", "L'utilisateur a été retiré de l'équipe.");
  }

  function openCreateRole() {
    setEditingRole(null);
    setRoleForm({ name: "", description: "", permissions: emptyPermissionMap() });
    setRoleErrors({});
    setRoleModal(true);
  }

  function openEditRole(role: Role) {
    setEditingRole(role);
    setRoleForm({
      name: role.name,
      description: role.description,
      permissions: JSON.parse(JSON.stringify(role.permissions)) as PermissionMap,
    });
    setRoleErrors({});
    setRoleModal(true);
  }

  function closeRoleModal() {
    setRoleModal(false);
    setEditingRole(null);
  }

  function saveRole() {
    const nextErrors: RoleErrors = {};
    if (roleForm.name.trim().length < 3) nextErrors.name = "Le nom du rôle doit contenir au moins 3 caractères.";
    if (roleForm.description.trim().length < 10)
      nextErrors.description = "Décrivez les responsabilités du rôle.";
    if (roles.items.some((role) => role.name.toLowerCase() === roleForm.name.trim().toLowerCase() && role.id !== editingRole?.id))
      nextErrors.name = "Un rôle porte déjà ce nom.";
    setRoleErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Formulaire incomplet", "Vérifiez le nom et la description du rôle.");
      return;
    }

    const payload = {
      name: roleForm.name.trim(),
      description: roleForm.description.trim(),
      permissions: roleForm.permissions,
    };

    if (editingRole) {
      if (editingRole.locked) {
        toast.error("Rôle système protégé", "Le super administrateur ne peut pas être modifié.");
        return;
      }
      roles.update(editingRole.id, payload);
      logActivity(`Mise à jour du rôle « ${payload.name} »`, "Paramètres");
      toast.success("Rôle mis à jour", "La matrice de permissions a été enregistrée.");
    } else {
      roles.create(payload);
      logActivity(`Création du rôle « ${payload.name} »`, "Paramètres");
      toast.success("Rôle créé", "Vous pouvez désormais l'attribuer à un utilisateur.");
    }
    // Les permissions sont recalculées par le serveur : on rafraîchit la session
    // (notamment si le rôle modifié est celui de l'utilisateur connecté).
    window.setTimeout(() => void refreshUser(), 500);
    closeRoleModal();
  }

  function confirmDeleteRole(role: Role) {
    if (role.locked) {
      toast.error("Rôle système protégé", "Le super administrateur ne peut pas être supprimé.");
      return;
    }
    if (countUsers(role.id) > 0) {
      toast.error(
        "Rôle utilisé",
        `${countUsers(role.id)} utilisateur(s) disposent de ce rôle. Réaffectez-les avant de supprimer.`,
      );
      return;
    }
    setDeleteRole(role);
  }

  function removeRole() {
    if (!deleteRole) return;
    roles.remove(deleteRole.id);
    logActivity(`Suppression du rôle « ${deleteRole.name} »`, "Paramètres");
    toast.success("Rôle supprimé", "Le rôle a été retiré de la matrice des accès.");
    setDeleteRole(null);
  }

  function togglePermission(module: PermissionModule, action: PermissionAction) {
    setRoleForm((current) => ({
      ...current,
      permissions: {
        ...current.permissions,
        [module]: {
          ...current.permissions[module],
          [action]: !current.permissions[module][action],
        },
      },
    }));
  }

  function toggleModuleRow(module: PermissionModule) {
    const allActive = permissionActions.every((action) => roleForm.permissions[module][action.key]);
    setRoleForm((current) => ({
      ...current,
      permissions: {
        ...current.permissions,
        [module]: {
          view: !allActive,
          create: !allActive,
          edit: !allActive,
          delete: !allActive,
          publish: !allActive,
          approve: !allActive,
        },
      },
    }));
  }

  function grantAll() {
    const permissions = emptyPermissionMap();
    permissionModules.forEach((module) => {
      permissionActions.forEach((action) => {
        permissions[module.key][action.key] = true;
      });
    });
    setRoleForm((current) => ({ ...current, permissions }));
  }

  function clearAll() {
    setRoleForm((current) => ({ ...current, permissions: emptyPermissionMap() }));
  }

  const userColumns: Array<TableColumn<User>> = [
    {
      key: "user",
      header: "Utilisateur",
      render: (user) => (
        <div className="flex items-center gap-2.5">
          <Avatar firstName={user.firstName} lastName={user.lastName} src={user.avatar} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-[12px] font-medium text-ink-900">
              {user.firstName} {user.lastName}
              {user.id === sessionUser?.id ? (
                <span className="ml-1.5 rounded bg-brand-50 px-1 py-0.5 text-[8px] font-semibold uppercase tracking-wide text-brand-700">Vous</span>
              ) : null}
            </p>
            <p className="mt-0.5 truncate text-[10px] text-ink-400">{user.jobTitle}</p>
          </div>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contact",
      render: (user) => (
        <div className="min-w-0">
          <p className="flex items-center gap-1 truncate text-[10.5px] text-ink-600">
            <Mail className="h-3 w-3 shrink-0 text-ink-400" /> {user.email}
          </p>
          <p className="mt-0.5 text-[9.5px] text-ink-400">{user.phone || "Téléphone non renseigné"}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Rôle",
      render: (user) => (
        <Badge tone={user.roleId === "super-admin" ? "gold" : "brand"}>{roleName(user.roleId)}</Badge>
      ),
    },
    {
      key: "status",
      header: "Statut",
      render: (user) => {
        const meta = userStatusMeta[user.status];
        return (
          <div>
            <Badge tone={meta.tone} dot>{meta.label}</Badge>
            <p className="mt-0.5 text-[9px] text-ink-400">
              {user.lastLogin ? `Vu ${formatRelativeTime(user.lastLogin)}` : "Jamais connecté"}
            </p>
          </div>
        );
      },
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (user) => (
        <div className="flex items-center justify-end gap-0.5">
          <button
            type="button"
            onClick={() => openEditUser(user)}
            className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700"
            aria-label={`Modifier ${user.firstName} ${user.lastName}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void toggleUserStatus(user)}
            disabled={user.id === sessionUser?.id}
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition disabled:cursor-not-allowed disabled:opacity-30",
              user.status === "active" ? "hover:bg-amber-50 hover:text-amber-700" : "hover:bg-emerald-50 hover:text-emerald-700",
            )}
            aria-label={user.status === "active" ? "Désactiver le compte" : "Activer le compte"}
          >
            {user.status === "active" ? <ShieldOff className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => void removeUser(user)}
            disabled={user.id === sessionUser?.id}
            className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
            aria-label={`Supprimer ${user.firstName} ${user.lastName}`}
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
        title="Utilisateurs et rôles"
        description="Gérez les accès à l'interface d'administration et définissez précisément les permissions de chaque rôle."
        actions={
          tab === "users" ? (
            <Button variant="gold" onClick={openCreateUser}>
              <UserPlus className="h-4 w-4" />
              Inviter un utilisateur
            </Button>
          ) : (
            <Button variant="gold" onClick={openCreateRole}>
              <Plus className="h-4 w-4" />
              Nouveau rôle
            </Button>
          )
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Comptes", value: users.items.length, helper: `${activeUsers} actifs`, icon: Users, tone: "bg-brand-50 text-brand-700" },
          { label: "Administrateurs", value: admins, helper: "Super admin et admins", icon: ShieldCheck, tone: "bg-gold-50 text-gold-700" },
          { label: "Rôles", value: roles.items.length, helper: "Matrices de permissions", icon: KeyRound, tone: "bg-sky-50 text-sky-700" },
          { label: "Comptes désactivés", value: users.items.length - activeUsers, helper: "Accès révoqué", icon: ShieldOff, tone: "bg-ink-100 text-ink-600" },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="flex items-center gap-3.5 p-4">
              <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", stat.tone)}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-xl font-semibold leading-none tracking-tight text-ink-900">{formatStat(stat.value)}</p>
                <p className="mt-1 text-[11.5px] font-medium text-ink-600">{stat.label}</p>
                <p className="mt-0.5 text-[10px] text-ink-400">{stat.helper}</p>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="overflow-x-auto">
        <Tabs
          items={[
            { value: "users", label: "Utilisateurs", count: users.items.length, icon: Users },
            { value: "roles", label: "Rôles et permissions", count: roles.items.length, icon: ShieldCheck },
          ]}
          value={tab}
          onChange={setTab}
          className="min-w-max"
        />
      </div>

      {tab === "users" ? (
        <Card>
          <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Rechercher un utilisateur…"
              className="xl:max-w-xs"
            />
            <div className="grid grid-cols-2 gap-2 sm:flex xl:ml-auto">
              <Select
                aria-label="Filtrer par rôle"
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
                options={[
                  { value: "", label: "Tous les rôles" },
                  ...roles.items.map((role) => ({ value: role.id, label: role.name })),
                ]}
                className="w-full sm:w-[200px]"
              />
              <Select
                aria-label="Filtrer par statut"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                options={[
                  { value: "", label: "Tous les statuts" },
                  { value: "active", label: "Actifs" },
                  { value: "inactive", label: "Désactivés" },
                ]}
                className="w-full sm:w-[160px]"
              />
              {search || roleFilter || statusFilter ? (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSearch("");
                    setRoleFilter("");
                    setStatusFilter("");
                  }}
                  className="col-span-2 sm:col-auto"
                >
                  <SearchX className="h-4 w-4" />
                  Réinitialiser
                </Button>
              ) : null}
            </div>
          </div>
          <DataTable
            columns={userColumns}
            rows={filteredUsers}
            emptyTitle="Aucun utilisateur trouvé"
            emptyDescription="Modifiez vos filtres ou invitez un nouveau membre de l'équipe."
            emptyAction={
              <Button size="sm" onClick={openCreateUser}>
                <UserPlus className="h-3.5 w-3.5" /> Inviter un utilisateur
              </Button>
            }
            mobileRender={(user) => (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar firstName={user.firstName} lastName={user.lastName} src={user.avatar} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium text-ink-900">{user.firstName} {user.lastName}</p>
                      <p className="truncate text-[10px] text-ink-400">{user.jobTitle}</p>
                    </div>
                  </div>
                  <Badge tone={userStatusMeta[user.status].tone} dot>{userStatusMeta[user.status].label}</Badge>
                </div>
                <p className="mt-2 flex items-center gap-1 text-[10px] text-ink-500"><Mail className="h-3 w-3" />{user.email}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <Badge tone={user.roleId === "super-admin" ? "gold" : "brand"}>{roleName(user.roleId)}</Badge>
                  <div className="flex gap-0.5">
                    <button type="button" onClick={() => openEditUser(user)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 hover:bg-brand-50 hover:text-brand-700" aria-label="Modifier"><Pencil className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => void toggleUserStatus(user)} disabled={user.id === sessionUser?.id} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-30" aria-label="Changer le statut">{user.status === "active" ? <ShieldOff className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}</button>
                    <button type="button" onClick={() => void removeUser(user)} disabled={user.id === sessionUser?.id} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30" aria-label="Supprimer"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              </div>
            )}
          />
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="rounded-lg border border-gold-100 bg-gold-50/60 px-4 py-3 text-[10.5px] leading-5 text-gold-900">
            <span className="font-semibold">Principe de moindre privilège :</span> attribuez uniquement les
            actions nécessaires à chaque rôle. Les modifications s&apos;appliquent aux comptes concernés.
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {roles.items.map((role) => {
              const userCount = countUsers(role.id);
              const allowed = permissionModules.filter((module) =>
                permissionActions.some((action) => role.permissions[module.key][action.key]),
              ).length;
              return (
                <Card key={role.id} className="flex flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", role.locked ? "bg-gold-50 text-gold-700" : "bg-brand-50 text-brand-700")}>
                        <ShieldCheck className="h-[18px] w-[18px]" />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-[13px] font-semibold text-ink-900">{role.name}</h3>
                          {role.locked ? <Badge tone="gold">Système</Badge> : null}
                        </div>
                        <p className="mt-1 text-[10.5px] leading-5 text-ink-500">{role.description}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-0.5">
                      <button type="button" onClick={() => openEditRole(role)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-brand-50 hover:text-brand-700" aria-label={`Modifier ${role.name}`}><Pencil className="h-3.5 w-3.5" /></button>
                      {!role.locked ? (
                        <button type="button" onClick={() => confirmDeleteRole(role)} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-red-50 hover:text-red-600" aria-label={`Supprimer ${role.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink-100 pt-3 text-[10px] text-ink-400">
                    <span className="flex items-center gap-1"><Users className="h-3 w-3" />{userCount} utilisateur(s)</span>
                    <span className="text-ink-200">•</span>
                    <span>{allowed}/{permissionModules.length} modules autorisés</span>
                    <span className="text-ink-200">•</span>
                    <span className="font-mono text-[9px]">{role.id}</span>
                    <Button variant="ghost" size="sm" className="ml-auto" onClick={() => openEditRole(role)}>
                      Permissions
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      <Modal
        open={userModal}
        onClose={closeUserModal}
        size="lg"
        title={editingUser ? "Modifier l'utilisateur" : "Inviter un utilisateur"}
        description="Le mot de passe de démonstration commun est « afshci2026 ». Aucun e-mail d'invitation réel n'est envoyé."
        footer={
          <>
            <Button variant="outline" onClick={closeUserModal}>Annuler</Button>
            <Button variant="gold" onClick={saveUser}>
              {editingUser ? "Enregistrer les modifications" : "Créer le compte"}
            </Button>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-[1fr_auto]">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Prénom" required value={userForm.firstName} onChange={(event) => setUserForm((current) => ({ ...current, firstName: event.target.value }))} error={userErrors.firstName} />
              <Input label="Nom" required value={userForm.lastName} onChange={(event) => setUserForm((current) => ({ ...current, lastName: event.target.value }))} error={userErrors.lastName} />
            </div>
            <Input label="Adresse e-mail" type="email" required value={userForm.email} onChange={(event) => setUserForm((current) => ({ ...current, email: event.target.value }))} error={userErrors.email} icon={<Mail className="h-4 w-4" />} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Téléphone" value={userForm.phone} onChange={(event) => setUserForm((current) => ({ ...current, phone: event.target.value }))} placeholder="+225 07 00 00 00 00" />
              <Input label="Fonction" required value={userForm.jobTitle} onChange={(event) => setUserForm((current) => ({ ...current, jobTitle: event.target.value }))} error={userErrors.jobTitle} placeholder="Responsable communication" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Rôle" required value={userForm.roleId} onChange={(event) => setUserForm((current) => ({ ...current, roleId: event.target.value }))} error={userErrors.roleId} options={roles.items.map((role) => ({ value: role.id, label: role.name }))} />
              <Select
                label="Statut du compte"
                value={userForm.status}
                onChange={(event) => setUserForm((current) => ({ ...current, status: event.target.value as EntityStatus }))}
                error={userErrors.status}
                options={[
                  { value: "active", label: "Actif" },
                  { value: "inactive", label: "Désactivé" },
                ]}
              />
            </div>
          </div>
          <div className="w-full sm:w-32">
            <ImageUpload
              label="Avatar"
              value={userForm.avatar}
              onChange={(value) => setUserForm((current) => ({ ...current, avatar: value }))}
              aspect="logo"
              forLogo
              hint="Optionnel"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={roleModal}
        onClose={closeRoleModal}
        size="2xl"
        title={editingRole ? `${editingRole.locked ? "Consulter" : "Modifier"} le rôle « ${editingRole.name} »` : "Nouveau rôle"}
        description={editingRole?.locked ? "Ce rôle système est verrouillé. Ses permissions ne peuvent pas être modifiées." : "Définissez les actions autorisées module par module."}
        footer={
          editingRole?.locked ? (
            <Button variant="outline" onClick={closeRoleModal}>Fermer</Button>
          ) : (
            <>
              <Button variant="outline" onClick={closeRoleModal}>Annuler</Button>
              <Button variant="gold" onClick={saveRole}>
                {editingRole ? "Enregistrer les permissions" : "Créer le rôle"}
              </Button>
            </>
          )
        }
      >
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Nom du rôle"
              required
              value={roleForm.name}
              onChange={(event) => setRoleForm((current) => ({ ...current, name: event.target.value }))}
              error={roleErrors.name}
              disabled={Boolean(editingRole?.locked)}
              placeholder="Responsable des partenariats"
            />
            <Textarea
              label="Description"
              required
              value={roleForm.description}
              onChange={(event) => setRoleForm((current) => ({ ...current, description: event.target.value }))}
              error={roleErrors.description}
              disabled={Boolean(editingRole?.locked)}
              className="min-h-[72px]"
              placeholder="Décrivez les responsabilités et le périmètre de ce rôle."
            />
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[12px] font-semibold text-ink-800">Matrice des permissions</p>
                <p className="text-[10px] text-ink-400">Cochez les actions autorisées pour chaque module.</p>
              </div>
              {!editingRole?.locked ? (
                <div className="flex gap-1.5">
                  <Button variant="outline" size="sm" onClick={grantAll}>Tout autoriser</Button>
                  <Button variant="ghost" size="sm" onClick={clearAll}>Tout retirer</Button>
                </div>
              ) : null}
            </div>
            <div className="overflow-x-auto rounded-xl border border-ink-200">
              <table className="w-full min-w-[640px] border-collapse">
                <thead>
                  <tr className="border-b border-ink-100 bg-ink-50/70">
                    <th className="px-3 py-2.5 text-left text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-500">Module</th>
                    {permissionActions.map((action) => (
                      <th key={action.key} className="px-2 py-2.5 text-center text-[9px] font-semibold uppercase tracking-[0.06em] text-ink-500">
                        {action.label}
                      </th>
                    ))}
                    <th className="px-3 py-2.5 text-right text-[9px] font-semibold uppercase tracking-[0.06em] text-ink-500">Ligne</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {permissionModules.map((module) => {
                    const allActive = permissionActions.every((action) => roleForm.permissions[module.key][action.key]);
                    return (
                      <tr key={module.key} className="hover:bg-ink-50/40">
                        <td className="px-3 py-2 text-[11px] font-medium text-ink-700">{module.label}</td>
                        {permissionActions.map((action) => (
                          <td key={action.key} className="px-2 py-2 text-center">
                            <label className="inline-flex cursor-pointer items-center justify-center">
                              <input
                                type="checkbox"
                                checked={roleForm.permissions[module.key][action.key]}
                                onChange={() => togglePermission(module.key, action.key)}
                                disabled={Boolean(editingRole?.locked)}
                                aria-label={`${action.label} — ${module.label}`}
                                className="h-4 w-4 rounded border-ink-300 text-brand-800 focus:ring-brand-300 disabled:cursor-not-allowed disabled:opacity-50"
                              />
                            </label>
                          </td>
                        ))}
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => toggleModuleRow(module.key)}
                            disabled={Boolean(editingRole?.locked)}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[9px] font-medium transition disabled:cursor-not-allowed disabled:opacity-40",
                              allActive ? "bg-emerald-50 text-emerald-700" : "bg-ink-100 text-ink-500 hover:bg-brand-50 hover:text-brand-700",
                            )}
                          >
                            {allActive ? <Check className="h-2.5 w-2.5" /> : null}
                            {allActive ? "Tout" : "Aucun"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[9.5px] leading-4 text-ink-400">
              Les permissions sont contrôlées par le serveur à chaque requête. Toute action hors de vos
              droits est refusée, et l&apos;interface n&apos;affiche que les modules que le serveur vous autorise.
            </p>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(deleteRole)}
        onClose={() => setDeleteRole(null)}
        size="sm"
        title="Supprimer ce rôle ?"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteRole(null)}>Annuler</Button>
            <Button variant="danger" onClick={removeRole}>Supprimer le rôle</Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-ink-600">
          Le rôle <strong>« {deleteRole?.name} »</strong> sera définitivement supprimé. Aucun
          utilisateur n&apos;y est actuellement rattaché.
        </p>
      </Modal>
    </div>
  );
}

function formatStat(value: number): string {
  return new Intl.NumberFormat("fr-FR").format(value);
}
