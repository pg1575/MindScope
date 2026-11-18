"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, ApiError } from "./api";
import type { User } from "./types";

type Status = "loading" | "authenticated" | "anonymous";

interface AuthValue {
  user: User | null;
  status: Status;
  setUser: (user: User | null) => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  /** Call when an API request returns 401: clears the session and goes to /login. */
  handleUnauthenticated: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUserState] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>("loading");

  const setUser = useCallback((next: User | null) => {
    setUserState(next);
    setStatus(next ? "authenticated" : "anonymous");
  }, []);

  const refresh = useCallback(async () => {
    try {
      const { user: me } = await api<{ user: User | null }>("/auth/session");
      setUser(me);
    } catch {
      setUser(null);
    }
  }, [setUser]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
    router.push("/");
  }, [router, setUser]);

  const handleUnauthenticated = useCallback(() => {
    setUser(null);
    const next = window.location.pathname + window.location.search;
    void api("/auth/logout", { method: "POST" }).catch(() => undefined); // clears a stale cookie
    router.replace(`/login?next=${encodeURIComponent(next)}`);
  }, [router, setUser]);

  const value = useMemo(
    () => ({ user, status, setUser, refresh, logout, handleUnauthenticated }),
    [user, status, setUser, refresh, logout, handleUnauthenticated],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}

export function isUnauthenticated(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}
