"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ApiError,
  ApiUnavailableError,
  apiClient,
} from "@/src/lib/http/api-client";
import type { Credentials, User } from "../types/auth.types";

type AuthState = {
  user: User | null;
  pending: boolean;
  connectionError: boolean;
  retrySession: () => void;
  login: (credentials: Credentials) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [pending, setPending] = useState(true);
  const [connectionError, setConnectionError] = useState(false);
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const unsubscribe = apiClient.onSessionLost(() => {
      if (active) {
        queryClient.clear();
        setUser(null);
      }
    });
    void (async () => {
      try {
        const refreshed = await apiClient.refresh();
        if (refreshed) {
          const account = await apiClient.me();
          if (active) setUser(account);
        }
      } catch (error) {
        if (
          error instanceof ApiUnavailableError ||
          error instanceof TypeError ||
          error instanceof ApiError
        ) {
          if (active) setConnectionError(true);
        } else {
          apiClient.clearSession();
        }
      }
      if (active) setPending(false);
    })();
    return () => {
      active = false;
      unsubscribe();
    };
  }, [queryClient, restoreAttempt]);

  async function login(credentials: Credentials) {
    const account = await apiClient.login(credentials);
    queryClient.clear();
    setUser(account);
    setConnectionError(false);
  }

  async function logout() {
    await apiClient.logout();
    queryClient.clear();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        pending,
        connectionError,
        retrySession: () => {
          setPending(true);
          setConnectionError(false);
          setRestoreAttempt((attempt) => attempt + 1);
        },
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
