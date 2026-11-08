import { clearSession, getSession } from "./session";
export const API = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"
).replace(/\/$/, "");
export const PAYPAL_LOGIN_URL = `${API}/auth/paypal/start`;
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");
  const session = getSession();
  if (session && !headers.has("Authorization"))
    headers.set("Authorization", `Bearer ${session}`);
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  if (res.status === 401 && session) clearSession(); // expired: show signed-out state
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const detail =
      typeof data?.detail === "string"
        ? data.detail
        : `Request failed (${res.status}). Please try again.`;
    const debugId = data?.paypal?.debug_id;
    throw new ApiError(
      res.status,
      typeof debugId === "string" && debugId
        ? `${detail} (PayPal debug ID: ${debugId})`
        : detail,
    );
  }
  return res.json() as Promise<T>;
}
export const errorMessage = (error: unknown) =>
  error instanceof ApiError
    ? error.message
    : "Unable to reach AgentPulse. Check the connection and try again.";
export const money = (value: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    value,
  );
export function domain(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}
export function websiteOrigin(value: string) {
  const url = new URL(value.includes("://") ? value : `https://${value}`);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new Error(
      "Enter an HTTP or HTTPS website without embedded credentials.",
    );
  if (!url.hostname.includes(".") && url.hostname !== "localhost")
    throw new Error("Enter a full website domain, such as example.com.");
  // The backend accepts public https sites only (local dev may allow http://localhost).
  if (url.protocol === "http:" && url.hostname !== "localhost")
    throw new Error("Use the website’s https:// address.");
  return url.origin;
}
