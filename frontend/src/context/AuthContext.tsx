import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ApiError,
  AUTH_STORAGE_KEY,
  UNAUTHORIZED_EVENT,
  apiRequest,
} from "../api/client";
import type {
  AuthContextValue,
  AuthSession,
  LoginResponse,
} from "../features/auth/types";
import type { User } from "../types";

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);

function isJwtExpired(token: string): boolean {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof payload.exp !== "number") return false;
    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

function readValidStoredSession(): AuthSession | null {
  try {
    const saved = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!saved) return null;
    const parsed = JSON.parse(saved) as Partial<AuthSession>;
    if (
      !parsed?.token ||
      typeof parsed.token !== "string" ||
      !parsed?.user ||
      typeof parsed.user.rol !== "string" ||
      isJwtExpired(parsed.token)
    ) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return parsed as AuthSession;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

function loginRequest(email: string, password: string): Promise<LoginResponse> {
  return apiRequest<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() =>
    readValidStoredSession(),
  );
  const [isLoading, setIsLoading] = useState<boolean>(
    () => readValidStoredSession() !== null,
  );

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setSession(null);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (session) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }, [session]);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [logout]);

  useEffect(() => {
    if (!session?.token) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    const currentToken = session.token;

    apiRequest<User>("/api/auth/me", {}, currentToken)
      .then((verifiedUser) => {
        if (!isMounted) return;
        setSession((prev) =>
          prev && prev.token === currentToken
            ? { token: currentToken, user: verifiedUser }
            : prev,
        );
      })
      .catch((error: unknown) => {
        if (!isMounted) return;
        if (error instanceof ApiError && error.status === 401) {
          logout();
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [session?.token, logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isLoading,
      login: async (email, password) => {
        const result = await loginRequest(email, password);
        const enrichedUser = {
          ...result.user,
          email: result.user.email || email,
        };
        const nextSession: AuthSession = {
          token: result.access_token,
          user: enrichedUser,
        };
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextSession));
        setSession(nextSession);
        setIsLoading(false);
        return enrichedUser;
      },
      logout,
    }),
    [session, isLoading, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe utilizarse dentro de AuthProvider.");
  }
  return context;
}

export const useAuth = useAuthContext;
