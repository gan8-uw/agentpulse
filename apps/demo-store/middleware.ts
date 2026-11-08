import {
  NextResponse,
  type NextRequest,
  type NextFetchEvent,
} from "next/server";

// Any request carrying an AgentPulse visit token is logged to the backend (proof of visit).
export function middleware(req: NextRequest, event: NextFetchEvent) {
  const token = req.headers.get("x-agentpulse-visit");
  if (token) {
    event.waitUntil(
      fetch(`${process.env.NEXT_PUBLIC_API_URL}/visits/log`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-agentpulse-site-key": process.env.AGENTPULSE_SITE_KEY ?? "",
        },
        body: JSON.stringify({
          visit_token: token,
          path: req.nextUrl.pathname,
          user_agent: req.headers.get("user-agent"),
          region: req.headers.get("x-vercel-ip-country") ?? undefined,
        }),
      }).catch(() => {}),
    );
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next|favicon.ico).*)"] };
