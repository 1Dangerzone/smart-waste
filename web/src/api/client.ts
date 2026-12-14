/**
 * Talks to the Django API. Adds the login token to every call,
 * refreshes it when it expires, and logs out if that fails.
 */
import axios, { AxiosError } from "axios";

export const api = axios.create({ baseURL: `${import.meta.env.VITE_API_URL}/api` });

const KEY = "sw_auth";
export const tokenStore = {
  get: () => {
    try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; }
  },
  set: (v: unknown) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } },
  clear: () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } },
};

api.interceptors.request.use((config) => {
  const t = tokenStore.get();
  if (t?.access) config.headers.Authorization = `Bearer ${t.access}`;
  return config;
});

let refreshing: Promise<string> | null = null;
api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as any;
    const t = tokenStore.get();
    if (error.response?.status === 401 && t?.refresh && !original._retry) {
      original._retry = true;
      try {
        refreshing ??= axios
          .post(`${import.meta.env.VITE_API_URL}/api/auth/refresh/`, { refresh: t.refresh })
          .then((r) => r.data.access);
        const access = await refreshing;
        refreshing = null;
        tokenStore.set({ ...t, access });
        original.headers.Authorization = `Bearer ${access}`;
        return api(original);
      } catch {
        refreshing = null;
        tokenStore.clear();
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

/** Reads the backend's {error:{message}} shape into one readable line. */
export function errorMessage(e: unknown): string {
  const err = e as AxiosError<any>;
  return err.response?.data?.error?.message || err.message || "Something went wrong.";
}
