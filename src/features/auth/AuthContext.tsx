import { createContext, useContext, type ReactNode } from "react";
import type { Role } from "../../lib/types";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { apiRequest } from "../../lib/api";

type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

type CreateUserInput = {
  name: string;
  email: string;
  password: string;
  role: Role;
  active: boolean;
};

type AuthContextValue = {
  role: Role | null;
  token: string | null;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  bootstrapAdmin: (name: string, email: string, password: string) => Promise<void>;
  bootstrapSuperAdmin: (name: string, email: string, password: string) => Promise<void>;
  createUser: (input: CreateUserInput) => Promise<void>;
  signOut: () => void;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isTeacher: boolean;
  isStudent: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useLocalStorage<string | null>("safex-token", null);
  const [user, setUser] = useLocalStorage<AuthUser | null>("safex-user", null);

  const persistSession = (session: { token: string; user: AuthUser }) => {
    setToken(session.token);
    setUser(session.user);
  };

  return (
    <AuthContext.Provider
      value={{
        role: user?.role ?? null,
        token,
        user,
        login: async (email, password) => {
          const session = await apiRequest<{ token: string; user: AuthUser }>("/auth/login", {
            method: "POST",
            body: JSON.stringify({ email, password }),
          });
          persistSession(session);
        },
        bootstrapAdmin: async (name, email, password) => {
          const session = await apiRequest<{ token: string; user: AuthUser }>("/auth/bootstrap-admin", {
            method: "POST",
            body: JSON.stringify({ name, email, password }),
          });
          persistSession(session);
        },
        bootstrapSuperAdmin: async (name, email, password) => {
          const session = await apiRequest<{ token: string; user: AuthUser }>("/auth/bootstrap-super-admin", {
            method: "POST",
            body: JSON.stringify({ name, email, password }),
          });
          persistSession(session);
        },
        createUser: async (input) => {
          await apiRequest<{ data: AuthUser }>("/auth/create-user", {
            method: "POST",
            token: token ?? undefined,
            body: JSON.stringify(input),
          });
        },
        signOut: () => {
          setToken(null);
          setUser(null);
        },
        isSuperAdmin: user?.role === "SuperAdmin",
        isAdmin: user?.role === "SuperAdmin" || user?.role === "Admin",
        isTeacher: user?.role === "Teacher",
        isStudent: user?.role === "Student",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
