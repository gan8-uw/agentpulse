"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api, errorMessage } from "@/lib/api";
import { clearSession, getSession } from "@/lib/session";
import type { Campaign, Company, Site } from "@/lib/types";
type Entry = { id: string; site?: Site; campaigns: Campaign[]; error?: string };
type Workspace = {
  /** The company account from Log in with PayPal. Null until that sign-in exists. */
  company: Company | null;
  /** False until the session check finishes, so pages don't flash the signed-out state. */
  sessionReady: boolean;
  signOut: () => Promise<void>;
  entries: Entry[];
  loading: boolean;
  reload: () => void;
  remember: (id: string) => void;
  forget: (id: string) => void;
};
const Context = createContext<Workspace | null>(null);
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [company, setCompany] = useState<Company | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionRevision, setSessionRevision] = useState(0);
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
      setEntries([]);
      setLoading(false);
      setSessionReady(true);
      return;
    }
    const controller = new AbortController();
    api<Company>("/me", { signal: controller.signal })
      .then(setCompany)
      .catch(() => {
        setCompany(null);
        setEntries([]);
      })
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
  const remember = useCallback(() => setRevision((n) => n + 1), []);
  const forget = useCallback((id: string) => {
    setEntries((list) => list.filter((entry) => entry.id !== id));
  }, []);
  const signOut = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {}
    clearSession();
    setCompany(null);
    setEntries([]);
  }, []);
  return (
    <Context.Provider
      value={{
        company,
        sessionReady,
        signOut,
        entries,
        loading: loading || !sessionReady,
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
