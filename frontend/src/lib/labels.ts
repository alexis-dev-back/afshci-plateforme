import type {
  EventStatus,
  PublicationStatus,
  RequestStatus,
  EntityStatus,
  CommunicationStatus,
} from "@/types";

export type Tone = "brand" | "gold" | "emerald" | "amber" | "red" | "slate" | "sky";

export interface StatusMeta {
  label: string;
  tone: Tone;
  dot?: string;
}

export const publicationStatusMeta: Record<PublicationStatus, StatusMeta> = {
  published: { label: "Publié", tone: "emerald" },
  draft: { label: "Brouillon", tone: "slate" },
};

export const eventStatusMeta: Record<EventStatus, StatusMeta> = {
  upcoming: { label: "À venir", tone: "brand" },
  ongoing: { label: "En cours", tone: "emerald" },
  completed: { label: "Terminé", tone: "slate" },
  cancelled: { label: "Annulé", tone: "red" },
};

export const requestStatusMeta: Record<RequestStatus, StatusMeta> = {
  pending: { label: "En attente", tone: "amber" },
  approved: { label: "Acceptée", tone: "emerald" },
  rejected: { label: "Rejetée", tone: "red" },
  info: { label: "Complément demandé", tone: "sky" },
};

export const memberStatusMeta: Record<EntityStatus, StatusMeta> = {
  active: { label: "Active", tone: "emerald" },
  inactive: { label: "Inactive", tone: "slate" },
};

export const userStatusMeta: Record<EntityStatus, StatusMeta> = {
  active: { label: "Actif", tone: "emerald" },
  inactive: { label: "Désactivé", tone: "slate" },
};

export const communicationStatusMeta: Record<CommunicationStatus, StatusMeta> = {
  draft: { label: "Brouillon", tone: "slate" },
  scheduled: { label: "Programmé", tone: "brand" },
  sent: { label: "Envoyé", tone: "emerald" },
  published: { label: "Publié", tone: "emerald" },
};

export const socialStatusMeta: Record<
  "draft" | "scheduled" | "published",
  StatusMeta
> = {
  draft: { label: "Brouillon", tone: "slate" },
  scheduled: { label: "Programmé", tone: "brand" },
  published: { label: "Publié", tone: "emerald" },
};

export const activityResultMeta: Record<"success" | "failure", StatusMeta> = {
  success: { label: "Succès", tone: "emerald" },
  failure: { label: "Échec", tone: "red" },
};

export const newsCategories = [
  "Vie de l'association",
  "Formation",
  "Événement",
  "Partenariat",
  "Communiqué",
  "Portrait",
] as const;

export const membershipTypes = [
  "Membre fondatrice",
  "Membre active",
  "Membre honoraire",
  "Membre bienfaitrice",
] as const;

export const permissionModules = [
  { key: "content", label: "Contenus & pages" },
  { key: "events", label: "Événements" },
  { key: "members", label: "Membres" },
  { key: "applications", label: "Adhésions" },
  { key: "partners", label: "Partenaires" },
  { key: "communication", label: "Communication" },
  { key: "settings", label: "Paramètres" },
] as const;

export const permissionActions = [
  { key: "view", label: "Consulter" },
  { key: "create", label: "Ajouter" },
  { key: "edit", label: "Modifier" },
  { key: "delete", label: "Supprimer" },
  { key: "publish", label: "Publier" },
  { key: "approve", label: "Valider" },
] as const;
