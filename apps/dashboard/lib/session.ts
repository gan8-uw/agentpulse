// Company session from Log in with PayPal. The backend returns it once in the URL fragment of
// /login/callback; the dashboard sends it as `Authorization: Bearer <token>` (see lib/api.ts).
const KEY = "agentpulse.session.v1";

export function getSession(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setSession(token: string) {
  try {
    localStorage.setItem(KEY, token);
  } catch {
    // Storage blocked: the session lasts only until reload.
  }
  window.dispatchEvent(new Event("agentpulse-session"));
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  window.dispatchEvent(new Event("agentpulse-session"));
}
