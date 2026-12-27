import type {
  Activity,
  Album,
  Application,
  Banner,
  BaseEntity,
  Commission,
  CotisationPayment,
  DocumentItem,
  EventItem,
  EventRegistration,
  FaqItem,
  MediaItem,
  Member,
  MemberCotisation,
  NewsArticle,
  Newsletter,
  Partner,
  ProfileUpdateInput,
  Role,
  SessionUser,
  SitePage,
  SiteSettings,
  SocialPost,
  User,
} from "@/types";

/**
 * Client API AFSHCI.
 *
 * Sécurité : aucune donnée d'authentification n'est stockée par le front-end.
 * La session est portée par un cookie HttpOnly posé par le serveur (invisible
 * du JavaScript) ; le cookie CSRF lisible (csrftoken) est uniquement recopié
 * dans l'en-tête X-CSRFToken pour les requêtes mutantes.
 */
const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export function readCsrfCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

let csrfRequest: Promise<void> | null = null;
let csrfTokenInMemory: string | null = null;

function rememberCsrfToken(token: unknown): void {
  if (typeof token === "string" && token) {
    csrfTokenInMemory = token;
  }
}

async function fetchCsrfCookie(): Promise<void> {
  if (!csrfRequest) {
    csrfRequest = fetch(`${API_BASE}/auth/csrf/`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: { Accept: "application/json" },
    })
      .then(async (response) => {
        if (!response.ok) return;
        try {
          const payload = await response.json() as { csrfToken?: string };
          rememberCsrfToken(payload.csrfToken);
        } catch {
          // Le cookie reste disponible comme solution de repli.
        }
      })
      .catch(() => undefined)
      .finally(() => {
        csrfRequest = null;
      });
  }
  return csrfRequest;
}

async function ensureCsrfToken(): Promise<string> {
  let token = csrfTokenInMemory || readCsrfCookie();
  if (!token) {
    await fetchCsrfCookie();
    token = csrfTokenInMemory || readCsrfCookie();
  }
  return token ?? "";
}

function firstMessage(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    for (const entry of value) {
      const message = firstMessage(entry);
      if (message) return message;
    }
    return null;
  }
  if (value && typeof value === "object") {
    for (const entry of Object.values(value as Record<string, unknown>)) {
      const message = firstMessage(entry);
      if (message) return message;
    }
  }
  return null;
}

function extractError(data: unknown, fallback: string): string {
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (typeof data === "object" && !Array.isArray(data)) {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === "string") return record.detail;
  }
  return firstMessage(data) ?? fallback;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  retryOnCsrf?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, signal, retryOnCsrf = true } = options;
  const mutating = method !== "GET";
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (mutating) {
    const token = await ensureCsrfToken();
    if (token) headers["X-CSRFToken"] = token;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: "include",
      cache: "no-store",
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    throw new ApiError("Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.", 0);
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message = extractError(data, `Le serveur a renvoyé une erreur (${response.status}).`);
    // Cookie CSRF expiré ou renouvelé (ex. après connexion) : un seul nouvel essai.
    if (response.status === 403 && mutating && retryOnCsrf && /csrf/i.test(message)) {
      await fetchCsrfCookie();
      return request<T>(path, { ...options, retryOnCsrf: false });
    }
    if (response.status === 401 && !path.startsWith("/auth/login") && !path.startsWith("/auth/me")) {
      window.dispatchEvent(new CustomEvent("afshci:unauthorized"));
    }
    throw new ApiError(message, response.status, data);
  }

  if (data && typeof data === "object" && "csrfToken" in data) {
    rememberCsrfToken((data as { csrfToken?: unknown }).csrfToken);
  }

  return data as T;
}

export interface BootstrapPayload {
  members: Member[];
  cotisations: MemberCotisation[];
  news: NewsArticle[];
  events: EventItem[];
  eventRegistrations: EventRegistration[];
  applications: Application[];
  partners: Partner[];
  media: MediaItem[];
  albums: Album[];
  pages: SitePage[];
  newsletters: Newsletter[];
  socialPosts: SocialPost[];
  banners: Banner[];
  users: User[];
  roles: Role[];
  activities: Activity[];
  faqs: FaqItem[];
  documents: DocumentItem[];
  commissions: Commission[];
  settings: SiteSettings;
}

export interface ApplicationInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  function: string;
  city: string;
  message: string;
  consent: boolean;
}

export interface SubscriptionInput {
  channel: "email" | "whatsapp";
  email?: string;
  phone?: string;
  consent: boolean;
  source?: string;
}

export interface EventRegistrationInput {
  eventId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  consent: boolean;
}

export interface CotisationPaymentInput {
  amount: number;
  paidAt: string;
  method: CotisationPayment["method"];
  reference?: string;
  note?: string;
}

export const api = {
  csrf() {
    return request<{ status: string; csrfToken: string }>("/auth/csrf/");
  },
  login(email: string, password: string) {
    return request<{ user: SessionUser }>("/auth/login/", {
      method: "POST",
      body: { email, password },
    });
  },
  me() {
    return request<{ user: SessionUser }>("/auth/me/");
  },
  logout() {
    return request<void>("/auth/logout/", { method: "POST" });
  },
  updateProfile(patch: ProfileUpdateInput) {
    return request<{ user: SessionUser }>("/auth/profile/", { method: "PATCH", body: patch });
  },
  revokeOtherSessions() {
    return request<{ revoked: number }>("/auth/sessions/revoke-others/", { method: "POST" });
  },
  publicBootstrap(signal?: AbortSignal) {
    return request<BootstrapPayload>("/bootstrap/public/", { signal });
  },
  adminBootstrap(signal?: AbortSignal) {
    return request<BootstrapPayload>("/bootstrap/admin/", { signal });
  },
  updateSettings(patch: Partial<SiteSettings>) {
    return request<SiteSettings>("/settings/", { method: "PATCH", body: patch });
  },
  createApplication(input: ApplicationInput) {
    return request<Application>("/applications/", { method: "POST", body: input });
  },
  createSubscription(input: SubscriptionInput) {
    return request<{ id: string }>("/newsletter-subscriptions/", {
      method: "POST",
      body: input,
    });
  },
  createEventRegistration(input: EventRegistrationInput) {
    return request<Pick<EventRegistration, "id" | "eventId" | "eventTitle" | "status" | "createdAt">>(
      "/event-registrations/",
      { method: "POST", body: input },
    );
  },
  addCotisationPayment(id: string, input: CotisationPaymentInput) {
    return request<MemberCotisation>(`/cotisations/${encodeURIComponent(id)}/payments/`, {
      method: "POST",
      body: input,
    });
  },
  createRecord<T extends BaseEntity>(endpoint: string, payload: T) {
    return request<T>(`/${endpoint}/`, { method: "POST", body: payload });
  },
  updateRecord<T extends BaseEntity>(endpoint: string, id: string, patch: Partial<T>) {
    return request<T>(`/${endpoint}/${encodeURIComponent(id)}/`, { method: "PATCH", body: patch });
  },
  deleteRecord(endpoint: string, id: string) {
    return request<void>(`/${endpoint}/${encodeURIComponent(id)}/`, { method: "DELETE" });
  },
};
