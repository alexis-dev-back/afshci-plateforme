const PREFIX = "afshci-admin:v2:";

export const STORAGE_KEYS = {
  session: `${PREFIX}session`,
  token: `${PREFIX}token`,
  members: `${PREFIX}members`,
  news: `${PREFIX}news`,
  events: `${PREFIX}events`,
  applications: `${PREFIX}applications`,
  partners: `${PREFIX}partners`,
  media: `${PREFIX}media`,
  albums: `${PREFIX}albums`,
  pages: `${PREFIX}pages`,
  newsletters: `${PREFIX}newsletters`,
  socialPosts: `${PREFIX}social-posts`,
  banners: `${PREFIX}banners`,
  users: `${PREFIX}users`,
  roles: `${PREFIX}roles`,
  activities: `${PREFIX}activities`,
  settings: `${PREFIX}settings`,
  faqs: `${PREFIX}faqs`,
  documents: `${PREFIX}documents`,
  commissions: `${PREFIX}commissions`,
  sidebarCollapsed: `${PREFIX}sidebar-collapsed`,
} as const;

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const value = window.localStorage.getItem(key);
    if (!value) return fallback;
    return JSON.parse(value) as T;
  } catch (error) {
    console.warn(`Lecture du stockage impossible pour ${key}`, error);
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Écriture du stockage impossible pour ${key}`, error);
    window.dispatchEvent(
      new CustomEvent("afshci:storage-error", {
        detail:
          "La sauvegarde locale a échoué. La taille des fichiers importés est probablement trop importante.",
      }),
    );
  }
}

export function removeStorage(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    console.warn(`Suppression du stockage impossible pour ${key}`, error);
  }
}

export function clearDemoData(): void {
  try {
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => window.localStorage.removeItem(key));
  } catch (error) {
    console.warn("Réinitialisation du stockage impossible", error);
  }
}

export function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
