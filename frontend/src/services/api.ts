import type {
  Activity,
  Album,
  Application,
  Banner,
  BaseEntity,
  Commission,
  DocumentItem,
  EventItem,
  FaqItem,
  MediaItem,
  Member,
  NewsArticle,
  Newsletter,
  Partner,
  Role,
  SessionUser,
  SitePage,
  SiteSettings,
  SocialPost,
  User,
} from "@/types";
import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from "@/services/storage";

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

export function getToken(): string | null {
  return readStorage<string | null>(STORAGE_KEYS.token, null);
}

export function setToken(token: string | null): void {
  if (token) writeStorage(STORAGE_KEYS.token, token);
  else removeStorage(STORAGE_KEYS.token);
}

function extractError(data: unknown, fallback: string): string {
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return String(data[0] ?? fallback);
  if (typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === "string") return record.detail;
    for (const value of Object.values(record)) {
      if (typeof value === "string") return value;
      if (Array.isArray(value) && value.length > 0) return String(value[0]);
    }
  }
  return fallback;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true, signal } = options;
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = getToken();
  if (auth && token) headers.Authorization = `Token ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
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
    if (response.status === 401 && auth && token) {
      window.dispatchEvent(new CustomEvent("afshci:unauthorized"));
    }
    throw new ApiError(
      extractError(data, `Le serveur a renvoyé une erreur (${response.status}).`),
      response.status,
      data,
    );
  }

  return data as T;
}

export interface BootstrapPayload {
  members: Member[];
  news: NewsArticle[];
  events: EventItem[];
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
  submittedAt: string;
  privacyConsentAt: string;
}

export interface SubscriptionInput {
  channel: "email" | "whatsapp";
  email?: string;
  phone?: string;
  consent: boolean;
  source?: string;
  createdAt?: string;
}

export const api = {
  login(email: string, password: string) {
    return request<{ token: string; user: SessionUser }>("/auth/login/", {
      method: "POST",
      body: { email, password },
      auth: false,
    });
  },
  me() {
    return request<{ user: SessionUser }>("/auth/me/");
  },
  logout() {
    return request<void>("/auth/logout/", { method: "POST" });
  },
  publicBootstrap(signal?: AbortSignal) {
    return request<BootstrapPayload>("/bootstrap/public/", { auth: false, signal });
  },
  adminBootstrap(signal?: AbortSignal) {
    return request<BootstrapPayload>("/bootstrap/admin/", { signal });
  },
  updateSettings(patch: Partial<SiteSettings>) {
    return request<SiteSettings>("/settings/", { method: "PATCH", body: patch });
  },
  createApplication(input: ApplicationInput) {
    return request<Application>("/applications/", { method: "POST", body: input, auth: false });
  },
  createSubscription(input: SubscriptionInput) {
    return request<{ id: string }>("/newsletter-subscriptions/", {
      method: "POST",
      body: { ...input, createdAt: input.createdAt ?? new Date().toISOString() },
      auth: false,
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
