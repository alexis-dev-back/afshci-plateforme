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
import { api, ApiError } from "@/services/api";

interface LoginResult {
  ok: boolean;
  error?: string;
}

interface AuthContextValue {
  user: SessionUser | null;
  isAuthenticated: boolean;
  /** Vrai tant que le serveur n'a pas répondu sur l'état de la session (/auth/me/). */
  loading: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  /** Met à jour les informations d'affichage à partir d'une réponse serveur. */
  updateSession: (patch: Partial<SessionUser>) => void;
  /** Remplace la session par la fiche utilisateur renvoyée par le serveur. */
  applySession: (fresh: SessionUser) => void;
  /** Interroge à nouveau le serveur pour rafraîchir l'utilisateur et ses permissions. */
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Au démarrage : le serveur est la seule source de vérité sur la session.
  // Aucun état d'authentification n'est lu dans le navigateur.
  useEffect(() => {
    let cancelled = false;
    void api.csrf().catch(() => undefined);
    api
      .me()
      .then(({ user: fresh }) => {
        if (!cancelled) setUser(fresh);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { user: fresh } = await api.me();
      setUser(fresh);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setUser(null);
    }
  }, []);

  // Toute réponse 401 de l'API (session expirée ou révoquée) ferme l'affichage connecté.
  useEffect(() => {
    function onUnauthorized() {
      setUser(null);
    }
    window.addEventListener("afshci:unauthorized", onUnauthorized);
    return () => window.removeEventListener("afshci:unauthorized", onUnauthorized);
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
    try {
      const result = await api.login(email.trim().toLowerCase(), password);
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

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      /* Session déjà fermée côté serveur : on efface simplement l'affichage. */
    }
    setUser(null);
  }, []);

  const updateSession = useCallback((patch: Partial<SessionUser>) => {
    setUser((current) => (current ? { ...current, ...patch } : current));
  }, []);

  const applySession = useCallback((fresh: SessionUser) => {
    setUser(fresh);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      loading,
      login,
      logout,
      updateSession,
      applySession,
      refreshUser,
    }),
    [user, loading, login, logout, updateSession, applySession, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé dans AuthProvider.");
  return context;
}
