/** Keeps the logged-in user in memory and exposes login / logout. */
import { createContext, useContext, useState, type ReactNode } from "react";
import { api, tokenStore } from "../../api/client";
import type { User } from "../../lib/types";

interface AuthValue {
  user: User | null;
  login: (username: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthValue>(null!);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => tokenStore.get()?.user ?? null);

  async function login(username: string, password: string) {
    const { data } = await api.post("/auth/login/", { username, password });
    tokenStore.set(data);
    setUser(data.user);
    return data.user as User;
  }

  function logout() {
    tokenStore.clear();
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
export const homeFor = (u: User) => (u.role === "admin" ? "/admin" : "/app");
