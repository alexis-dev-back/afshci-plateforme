export interface BaseEntity {
  id: string;
}

export type EntityStatus = "active" | "inactive";
export type PublicationStatus = "published" | "draft";
export type RequestStatus = "pending" | "approved" | "rejected" | "info";
export type EventStatus = "upcoming" | "ongoing" | "completed" | "cancelled";
export type CommunicationStatus = "draft" | "scheduled" | "sent" | "published";
export type SocialPlatform = "facebook" | "linkedin";
export type PermissionAction =
  | "view"
  | "create"
  | "edit"
  | "delete"
  | "publish"
  | "approve";
export type PermissionModule =
  | "content"
  | "events"
  | "members"
  | "applications"
  | "partners"
  | "communication"
  | "settings";

export type PermissionMap = Record<
  PermissionModule,
  Record<PermissionAction, boolean>
>;

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: PermissionMap;
  locked?: boolean;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  roleId: string;
  status: EntityStatus;
  lastLogin: string;
  createdAt: string;
  avatar?: string;
  jobTitle: string;
}

export type NewsCategory =
  | "Vie de l'association"
  | "Formation"
  | "Événement"
  | "Partenariat"
  | "Communiqué"
  | "Portrait";

export interface NewsArticle extends BaseEntity {
  title: string;
  summary: string;
  content: string;
  cover: string;
  category: NewsCategory;
  author: string;
  status: PublicationStatus;
  publishedAt: string;
  createdAt: string;
  views: number;
}

export interface EventItem extends BaseEntity {
  title: string;
  description: string;
  poster: string;
  date: string;
  endDate?: string;
  time: string;
  location: string;
  city: string;
  status: EventStatus;
  capacity: number;
  registered: number;
  createdAt: string;
}

export type MembershipType =
  | "Membre fondatrice"
  | "Membre active"
  | "Membre honoraire"
  | "Membre bienfaitrice";

export interface Member extends BaseEntity {
  firstName: string;
  lastName: string;
  function: string;
  company: string;
  phone: string;
  email: string;
  joinDate: string;
  status: EntityStatus;
  membershipType: MembershipType;
  city: string;
  bio: string;
  avatar?: string;
  publicProfile?: boolean;
}

export type CotisationStatus = "unpaid" | "partial" | "paid" | "waived";
export type CotisationPaymentMethod = "cash" | "mobile" | "bank" | "check" | "other";

export interface CotisationPayment extends BaseEntity {
  amount: number;
  paidAt: string;
  method: CotisationPaymentMethod;
  reference: string;
  note: string;
  createdAt: string;
  recordedByName: string;
}

export interface MemberCotisation extends BaseEntity {
  memberId: string;
  memberName: string;
  year: number;
  amountDue: number;
  amountPaid: number;
  balance: number;
  status: CotisationStatus;
  waived: boolean;
  note: string;
  payments: CotisationPayment[];
  createdAt: string;
}

export type EventRegistrationStatus = "registered" | "attended" | "cancelled";

export interface EventRegistration extends BaseEntity {
  eventId: string;
  eventTitle: string;
  memberId: string | null;
  memberName: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  status: EventRegistrationStatus;
  consentAt: string;
  createdAt: string;
  registeredByName: string;
  notes: string;
}

export interface Application extends BaseEntity {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  function: string;
  city: string;
  message: string;
  submittedAt: string;
  status: RequestStatus;
  note?: string;
  processedAt?: string;
  processedBy?: string;
  privacyConsentAt?: string;
}

export interface Partner extends BaseEntity {
  name: string;
  logo?: string;
  description: string;
  email: string;
  phone: string;
  website: string;
  category: string;
  active: boolean;
  createdAt: string;
}

export type MediaType = "image" | "video";

export interface Album extends BaseEntity {
  name: string;
  description: string;
  cover: string;
  createdAt: string;
}

export interface MediaItem extends BaseEntity {
  name: string;
  type: MediaType;
  url: string;
  albumId: string;
  description: string;
  size: string;
  createdAt: string;
  poster?: string;
}

export interface SitePage extends BaseEntity {
  slug: string;
  title: string;
  description: string;
  content: string;
  image: string;
  published: boolean;
  updatedAt: string;
}

export type NewsletterChannel = "email" | "whatsapp";

export interface Newsletter extends BaseEntity {
  subject: string;
  preheader: string;
  content: string;
  audience: string;
  channels?: NewsletterChannel[];
  status: "draft" | "scheduled" | "sent";
  scheduledAt?: string;
  sentAt?: string;
  recipients: number;
  openRate?: number;
  createdAt: string;
}

export interface SocialPost extends BaseEntity {
  platform: SocialPlatform;
  content: string;
  status: "draft" | "scheduled" | "published";
  scheduledAt?: string;
  publishedAt?: string;
  createdAt: string;
  likes?: number;
}

export interface Banner extends BaseEntity {
  title: string;
  subtitle: string;
  image: string;
  link: string;
  position: "Accueil — hero" | "Bandeau actualités" | "Pied de page";
  active: boolean;
  startDate: string;
  endDate: string;
}

export type ActivityModule =
  | "Contenus"
  | "Événements"
  | "Membres"
  | "Adhésions"
  | "Partenaires"
  | "Médias"
  | "Communication"
  | "Paramètres"
  | "Connexion";

export interface Activity extends BaseEntity {
  user: string;
  action: string;
  module: ActivityModule;
  date: string;
  result: "success" | "failure";
  details?: string;
}

export interface Commission extends BaseEntity {
  name: string;
  description: string;
  president: string;
  membersCount: number;
  status: EntityStatus;
  color: "brand" | "gold" | "emerald" | "sky";
}

export interface FaqItem extends BaseEntity {
  question: string;
  answer: string;
  category: string;
  published: boolean;
  order: number;
  updatedAt: string;
}

export interface DocumentItem extends BaseEntity {
  name: string;
  category: string;
  type: "PDF" | "DOCX" | "XLSX" | "PPTX";
  size: string;
  published: boolean;
  createdAt: string;
  downloads: number;
}

export interface SiteSettings {
  name: string;
  shortName: string;
  tagline: string;
  logo: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  facebook: string;
  linkedin: string;
  instagram: string;
  footerText: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  maintenance: boolean;
}

export interface VisitPoint {
  label: string;
  value: number;
}

export interface DashboardData {
  visits: VisitPoint[];
  topPages: { label: string; value: number; percentage: number }[];
}

export interface ProfilePreferences {
  applicationEmails: boolean;
  weeklyDigest: boolean;
  securityAlerts: boolean;
}

export interface SessionRole {
  id: string;
  name: string;
  description: string;
  permissions: PermissionMap;
  locked?: boolean;
}

/**
 * Utilisateur connecté tel que renvoyé par le serveur (/auth/me/, /auth/login/).
 * Les permissions et le rôle sont calculés côté serveur : le front-end se
 * contente de les afficher (masquage indicatif de l'interface).
 */
export interface SessionUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  roleId: string;
  status?: EntityStatus;
  lastLogin?: string;
  createdAt?: string;
  jobTitle: string;
  avatar?: string;
  permissions: PermissionMap;
  role: SessionRole | null;
  preferences: ProfilePreferences;
}

export interface ProfileUpdateInput {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  jobTitle?: string;
  avatar?: string;
  preferences?: Partial<ProfilePreferences>;
}
