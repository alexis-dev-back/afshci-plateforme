import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  Activity,
  ActivityModule,
  Album,
  Application,
  Banner,
  BaseEntity,
  Commission,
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
  Role,
  SitePage,
  SiteSettings,
  SocialPost,
  User,
} from "@/types";
import { seedSettings } from "@/data/seed";
import { api, ApiError, type BootstrapPayload } from "@/services/api";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

/** Identifiant temporaire pour l'affichage optimiste (remplacé par l'identifiant serveur). */
function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export interface CollectionApi<T extends BaseEntity> {
  items: T[];
  create: (input: Omit<T, "id">) => T;
  update: (id: string, patch: Partial<Omit<T, "id">>) => void;
  remove: (id: string) => void;
  replace: (items: T[]) => void;
  reset: () => void;
}

type CollectionKey =
  | "members"
  | "cotisations"
  | "eventRegistrations"
  | "news"
  | "events"
  | "applications"
  | "partners"
  | "media"
  | "albums"
  | "pages"
  | "newsletters"
  | "socialPosts"
  | "banners"
  | "users"
  | "roles"
  | "activities"
  | "faqs"
  | "documents"
  | "commissions";

const ENDPOINTS: Record<CollectionKey, string> = {
  members: "members",
  cotisations: "cotisations",
  eventRegistrations: "event-registrations",
  news: "news",
  events: "events",
  applications: "applications",
  partners: "partners",
  media: "media",
  albums: "albums",
  pages: "pages",
  newsletters: "newsletters",
  socialPosts: "social-posts",
  banners: "banners",
  users: "users",
  roles: "roles",
  activities: "activities",
  faqs: "faqs",
  documents: "documents",
  commissions: "commissions",
};

interface Snapshot {
  members: Member[];
  cotisations: MemberCotisation[];
  eventRegistrations: EventRegistration[];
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

const EMPTY_SNAPSHOT: Snapshot = {
  members: [],
  cotisations: [],
  eventRegistrations: [],
  news: [],
  events: [],
  applications: [],
  partners: [],
  media: [],
  albums: [],
  pages: [],
  newsletters: [],
  socialPosts: [],
  banners: [],
  users: [],
  roles: [],
  activities: [],
  faqs: [],
  documents: [],
  commissions: [],
  settings: { ...seedSettings },
};

function normalizePayload(payload: BootstrapPayload): Snapshot {
  const settings = { ...seedSettings, ...(payload.settings || {}) } as SiteSettings & { id?: number };
  delete settings.id;
  return {
    ...EMPTY_SNAPSHOT,
    ...payload,
    settings,
  };
}

interface DataContextValue {
  members: CollectionApi<Member>;
  cotisations: CollectionApi<MemberCotisation>;
  eventRegistrations: CollectionApi<EventRegistration>;
  news: CollectionApi<NewsArticle>;
  events: CollectionApi<EventItem>;
  applications: CollectionApi<Application>;
  partners: CollectionApi<Partner>;
  media: CollectionApi<MediaItem>;
  albums: CollectionApi<Album>;
  pages: CollectionApi<SitePage>;
  newsletters: CollectionApi<Newsletter>;
  socialPosts: CollectionApi<SocialPost>;
  banners: CollectionApi<Banner>;
  users: CollectionApi<User>;
  roles: CollectionApi<Role>;
  activities: CollectionApi<Activity>;
  faqs: CollectionApi<FaqItem>;
  documents: CollectionApi<DocumentItem>;
  commissions: CollectionApi<Commission>;
  settings: SiteSettings;
  refreshData: () => Promise<void>;
  updateSettings: (patch: Partial<SiteSettings>) => void;
  logActivity: (
    action: string,
    module: ActivityModule,
    result?: "success" | "failure",
    details?: string,
  ) => void;
  resetDemoData: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState<Snapshot>(EMPTY_SNAPSHOT);
  const refreshSeq = useRef(0);
  // L'identité vient uniquement de AuthContext (elle-même alimentée par /auth/me/).
  const userRef = useRef(user);
  userRef.current = user;

  const setList = useCallback(
    (key: CollectionKey, updater: (items: BaseEntity[]) => BaseEntity[]) => {
      setData((previous) => {
        const current = previous[key] as unknown as BaseEntity[];
        return { ...previous, [key]: updater(current) } as Snapshot;
      });
    },
    [],
  );

  const reportFailure = useCallback(
    (error: unknown) => {
      if (error instanceof ApiError && error.status === 401) return;
      const message =
        error instanceof Error ? error.message : "Le serveur n'a pas pu enregistrer la modification.";
      toast.error("Enregistrement impossible", message);
    },
    [toast],
  );

  const refresh = useCallback(async () => {
    const seq = ++refreshSeq.current;
    const admin = Boolean(userRef.current);
    try {
      const payload = admin ? await api.adminBootstrap() : await api.publicBootstrap();
      if (seq !== refreshSeq.current) return;
      setData(normalizePayload(payload));
    } catch (error) {
      if (seq !== refreshSeq.current) return;
      if (error instanceof ApiError && error.status === 401) return;
      toast.error(
        "Chargement impossible",
        error instanceof Error ? error.message : "Les données du serveur sont indisponibles.",
      );
    }
  }, [toast]);

  // Charge les données publiques au démarrage, puis les données complètes dès que
  // le serveur confirme qu'un administrateur est connecté (et inversement à la déconnexion).
  useEffect(() => {
    void refresh();
  }, [user?.id, refresh]);

  // Chaque mutation est envoyée au serveur, qui seul valide, autorise et enregistre.
  // En cas de refus (401/403/400), l'affichage revient à l'état enregistré en base.
  const createEntity = useCallback(
    <T extends BaseEntity,>(key: CollectionKey, prefix: string, input: Omit<T, "id">): T => {
      const entity = { ...input, id: makeId(prefix) } as T;
      setList(key, (items) => [entity, ...items]);
      void api
        .createRecord<T>(ENDPOINTS[key], entity)
        .then((saved) => {
          setList(key, (items) => items.map((item) => (item.id === entity.id ? saved : item)));
        })
        .catch((error: unknown) => {
          reportFailure(error);
          void refresh();
        });
      return entity;
    },
    [refresh, reportFailure, setList],
  );

  const updateEntity = useCallback(
    (key: CollectionKey, id: string, patch: Partial<BaseEntity>) => {
      setList(key, (items) =>
        items.map((item) => (item.id === id ? ({ ...item, ...patch } as BaseEntity) : item)),
      );
      void api
        .updateRecord<BaseEntity>(ENDPOINTS[key], id, patch)
        .then((saved) => {
          setList(key, (items) => items.map((item) => (item.id === id ? saved : item)));
        })
        .catch((error: unknown) => {
          reportFailure(error);
          void refresh();
        });
    },
    [refresh, reportFailure, setList],
  );

  const deleteEntity = useCallback(
    (key: CollectionKey, id: string) => {
      setList(key, (items) => items.filter((item) => item.id !== id));
      void api.deleteRecord(ENDPOINTS[key], id).catch((error: unknown) => {
        reportFailure(error);
        void refresh();
      });
    },
    [refresh, reportFailure, setList],
  );

  const replaceEntities = useCallback(
    (key: CollectionKey, next: BaseEntity[]) => {
      setList(key, () => next);
    },
    [setList],
  );

  const resetCollection = useCallback(
    (key: CollectionKey) => {
      void key;
      void refresh();
    },
    [refresh],
  );

  const collections = useMemo(() => {
    const make = <T extends BaseEntity,>(key: CollectionKey, prefix: string): CollectionApi<T> => ({
      items: data[key] as unknown as T[],
      create: (input) => createEntity<T>(key, prefix, input),
      update: (id, patch) => updateEntity(key, id, patch as Partial<BaseEntity>),
      remove: (id) => deleteEntity(key, id),
      replace: (items) => replaceEntities(key, items as unknown as BaseEntity[]),
      reset: () => resetCollection(key),
    });
    return {
      members: make<Member>("members", "mem"),
      cotisations: make<MemberCotisation>("cotisations", "cot"),
      eventRegistrations: make<EventRegistration>("eventRegistrations", "reg"),
      news: make<NewsArticle>("news", "news"),
      events: make<EventItem>("events", "evt"),
      applications: make<Application>("applications", "app"),
      partners: make<Partner>("partners", "part"),
      media: make<MediaItem>("media", "med"),
      albums: make<Album>("albums", "alb"),
      pages: make<SitePage>("pages", "page"),
      newsletters: make<Newsletter>("newsletters", "nl"),
      socialPosts: make<SocialPost>("socialPosts", "post"),
      banners: make<Banner>("banners", "ban"),
      users: make<User>("users", "usr"),
      roles: make<Role>("roles", "role"),
      activities: make<Activity>("activities", "act"),
      faqs: make<FaqItem>("faqs", "faq"),
      documents: make<DocumentItem>("documents", "doc"),
      commissions: make<Commission>("commissions", "com"),
    };
  }, [createEntity, data, deleteEntity, replaceEntities, resetCollection, updateEntity]);

  const updateSettings = useCallback(
    (patch: Partial<SiteSettings>) => {
      setData((previous) => ({ ...previous, settings: { ...previous.settings, ...patch } }));
      void api
        .updateSettings(patch)
        .then((server) => {
          const clean = { ...server } as SiteSettings & { id?: number };
          delete clean.id;
          setData((previous) => ({ ...previous, settings: { ...previous.settings, ...clean } }));
        })
        .catch((error: unknown) => {
          reportFailure(error);
          void refresh();
        });
    },
    [refresh, reportFailure],
  );

  // Le journal d'activités est tenu par le serveur : le front-end n'écrit plus
  // d'entrées (les appels historiques à logActivity restent sans effet).
  const logActivity = useCallback(
    (
      _action: string,
      _module: ActivityModule,
      _result: "success" | "failure" = "success",
      _details?: string,
    ) => {
      /* journalisation serveur uniquement */
    },
    [],
  );

  // Les données sont désormais stockées côté serveur : « réinitialiser » recharge
  // simplement l'état enregistré en base, sans aucune suppression.
  const resetDemoData = useCallback(() => {
    window.location.reload();
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      ...collections,
      settings: data.settings,
      refreshData: refresh,
      updateSettings,
      logActivity,
      resetDemoData,
    }),
    [collections, data.settings, refresh, updateSettings, logActivity, resetDemoData],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useApp(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) throw new Error("useApp doit être utilisé dans DataProvider.");
  return context;
}
