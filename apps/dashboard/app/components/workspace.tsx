"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { api, errorMessage } from "@/lib/api";
import { clearSession, getSession } from "@/lib/session";
import type { Campaign, Company, Site } from "@/lib/types";
const STORAGE = "agentpulse.company.site-ids.v1";
type Entry = { id: string; site?: Site; campaigns: Campaign[]; error?: string };
type Workspace = {
  /** Signed-in company (Log in with PayPal), or null in the browser-only sandbox workspace. */
  company: Company | null;
  /** False until the session check finishes, so pages don't flash the signed-out state. */
  sessionReady: boolean;
  signOut: () => Promise<void>;
  entries: Entry[];
  loading: boolean;
  storageWarning: boolean;
  reload: () => void;
  remember: (id: string) => void;
  forget: (id: string) => void;
};
const Context = createContext<Workspace | null>(null);
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<string[] | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [storageWarning, setStorageWarning] = useState(false);
  const [company, setCompany] = useState<Company | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionRevision, setSessionRevision] = useState(0);
  const idsRef = useRef<string[]>([]);
  useEffect(() => {
    const bump = () => setSessionRevision((n) => n + 1);
    window.addEventListener("agentpulse-session", bump);
    window.addEventListener("storage", bump);
    return () => {
      window.removeEventListener("agentpulse-session", bump);
      window.removeEventListener("storage", bump);
    };
  }, []);
  useEffect(() => {
    if (!getSession()) {
      setCompany(null);
      setSessionReady(true);
      return;
    }
    const controller = new AbortController();
    api<Company>("/me", { signal: controller.signal })
      .then(setCompany)
      .catch(() => setCompany(null))
      .finally(() => {
        if (!controller.signal.aborted) setSessionReady(true);
      });
    return () => controller.abort();
  }, [sessionRevision]);
  // Signed in: the company's websites come from the backend (stored in Neon), on every device.
  useEffect(() => {
    if (!sessionReady || !company) return;
    const controller = new AbortController();
    setLoading(true);
    api<Entry[]>("/me/sites", { signal: controller.signal })
      .then((next) => setEntries(next))
      .catch((error) =>
        setEntries([{ id: "me", campaigns: [], error: errorMessage(error) }]),
      )
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [sessionReady, company, revision]);
  useEffect(() => {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE) ?? "[]");
      idsRef.current = Array.isArray(parsed)
        ? [
            ...new Set(
              parsed.filter(
                (id): id is string =>
                  typeof id === "string" && /^[a-zA-Z0-9_-]+$/.test(id),
              ),
            ),
          ].slice(0, 100)
        : [];
    } catch {
      setStorageWarning(true);
    }
    setIds(idsRef.current);
  }, []);
  useEffect(() => {
    if (!ids || !sessionReady || company) return;
    const controller = new AbortController();
    setLoading(true);
    Promise.all(
      ids.map(async (id) => {
        try {
          const [site, campaigns] = await Promise.all([
            api<Site>(`/sites/${encodeURIComponent(id)}`, {
              signal: controller.signal,
            }),
            api<Campaign[]>(`/campaigns?site_id=${encodeURIComponent(id)}`, {
              signal: controller.signal,
            }),
          ]);
          return {
            id,
            site: {
              id: site.id,
              url: site.url,
              verify_token: site.verify_token,
            },
            campaigns,
          };
        } catch (error) {
          return { id, campaigns: [], error: errorMessage(error) };
        }
      }),
    ).then((next) => {
      if (!controller.signal.aborted) {
        setEntries(next);
        setLoading(false);
      }
    });
    return () => controller.abort();
  }, [ids, revision, sessionReady, company]);
  const persist = useCallback((next: string[]) => {
    idsRef.current = next;
    setIds(next);
    try {
      localStorage.setItem(STORAGE, JSON.stringify(next));
      setStorageWarning(false);
    } catch {
      setStorageWarning(true);
    }
  }, []);
  const remember = useCallback(
    (id: string) =>
      company
        ? setRevision((n) => n + 1) // owned sites are listed by the backend
        : persist([...new Set([...idsRef.current, id])]),
    [persist, company],
  );
  const forget = useCallback(
    (id: string) =>
      company
        ? setEntries((list) => list.filter((entry) => entry.id !== id))
        : persist(idsRef.current.filter((item) => item !== id)),
    [persist, company],
  );
  const signOut = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {}
    clearSession();
    setCompany(null);
  }, []);
  return (
    <Context.Provider
      value={{
        company,
        sessionReady,
        signOut,
        entries,
        loading: loading || !sessionReady,
        storageWarning,
        remember,
        forget,
        reload: () => setRevision((n) => n + 1),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useWorkspace() {
  const value = useContext(Context);
  if (!value) throw new Error("Workspace provider missing");
  return value;
}
