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
import type { Campaign, Site } from "@/lib/types";
const STORAGE = "agentpulse.company.site-ids.v1";
type Entry = { id: string; site?: Site; campaigns: Campaign[]; error?: string };
type Workspace = {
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
  const idsRef = useRef<string[]>([]);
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
    if (!ids) return;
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
  }, [ids, revision]);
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
    (id: string) => persist([...new Set([...idsRef.current, id])]),
    [persist],
  );
  const forget = useCallback(
    (id: string) => persist(idsRef.current.filter((item) => item !== id)),
    [persist],
  );
  return (
    <Context.Provider
      value={{
        entries,
        loading,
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
