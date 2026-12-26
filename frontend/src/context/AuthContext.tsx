import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { SessionUser } from "@/types";
import { api, ApiError, getToken, setToken } from "@/services/api";
import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from "@/services/storage";

interface LoginResult {
  ok: boolean;
  error?: string;
}

interface AuthContextValue {
  user: SessionUser | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => void;
  updateSession: (patch: Partial<SessionUser>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readSession(): SessionUser | null {
  const token = getToken();
  const session = readStorage<SessionUser | null>(STORAGE_KEYS.session, null);
  if (!token || !session?.id) return null;
  return session;
}

function persistSession(session: SessionUser): void {
  writeStorage(STORAGE_KEYS.session, session);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(() => readSession());

  const clearLocalSession = useCallback(() => {
    setToken(null);
    removeStorage(STORAGE_KEYS.session);
    setUser(null);
  }, []);

  // Vérifie le jeton enregistré auprès de l'API au démarrage.
  useEffect(() => {
    if (!getToken()) return;
    let cancelled = false;
    api
      .me()
      .then(({ user: fresh }) => {
        if (cancelled || !getToken()) return;
        setUser(fresh);
        persistSession(fresh);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) clearLocalSession();
      });
    return () => {
      cancelled = true;
    };
  }, [clearLocalSession]);

  // Toute réponse 401 de l'API (jeton expiré ou révoqué) ferme la session locale.
  useEffect(() => {
    function onUnauthorized() {
      clearLocalSession();
    }
    window.addEventListener("afshci:unauthorized", onUnauthorized);
    return () => window.removeEventListener("afshci:unauthorized", onUnauthorized);
  }, [clearLocalSession]);

  const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
    try {
      const result = await api.login(email.trim().toLowerCase(), password);
      setToken(result.token);
      persistSession(result.user);
      setUser(result.user);
      return { ok: true };
    } catch (error) {
      if (error instanceof ApiError) {
        return {
          ok: false,
          error:
            error.status === 0
              ? error.message
              : error.message || "Adresse e-mail ou mot de passe incorrect.",
        };
      }
      return { ok: false, error: "Connexion impossible. Réessayez dans un instant." };
    }
  }, []);

  const logout = useCallback(() => {
    const token = getToken();
    if (token) {
      void api.logout().catch(() => {
        /* Le jeton sera de toute façon supprimé côté navigateur. */
      });
    }
    clearLocalSession();
  }, [clearLocalSession]);

  const updateSession = useCallback((patch: Partial<SessionUser>) => {
    setUser((current) => {
      if (!current) return current;
      const next = { ...current, ...patch };
      persistSession(next);
      return next;
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      logout,
      updateSession,
    }),
    [user, login, logout, updateSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé dans AuthProvider.");
  return context;
}
