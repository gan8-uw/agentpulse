"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Brand, Icon, Loading } from "./ui";
import { WorkspaceProvider, useWorkspace } from "./workspace";
const nav = [
  { href: "/overview", label: "Overview", icon: "overview" },
  { href: "/sites", label: "Websites", icon: "globe" },
  { href: "/campaigns", label: "Campaigns", icon: "campaign" },
];
// 2026-11-08: /agents and /connect are hidden. A signed-in merchant does not set up
// MCP or agents in this dashboard. An end user does not open a wallet here; the
// agent pays the PayPal email from signup. The pages redirect home. PublicFrame
// below is unused until a public page needs it again.
const HIDDEN_ROUTES = ["/agents", "/connect"];
const isHidden = (path: string) =>
  HIDDEN_ROUTES.some((route) => path === route || path.startsWith(`${route}/`));
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === "/") return <>{children}</>;
  return (
    <WorkspaceProvider>
      <AuthGate>{children}</AuthGate>
    </WorkspaceProvider>
  );
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { company, sessionReady } = useWorkspace();
  const signingIn = path === "/login" || path.startsWith("/login/");
  const hidden = isHidden(path);
  useEffect(() => {
    if (hidden) {
      router.replace("/");
      return;
    }
    if (!sessionReady) return;
    if (!company && !signingIn) router.replace("/login");
    if (company && path === "/login") router.replace("/overview");
  }, [sessionReady, company, signingIn, hidden, path, router]);
  if (hidden) {
    return (
      <div className="auth-screen">
        <main id="main">
          <Loading />
        </main>
      </div>
    );
  }
  if (!sessionReady || (!company && !signingIn) || (company && path === "/login")) {
    return (
      <div className="auth-screen">
        <main id="main">
          <Loading />
        </main>
      </div>
    );
  }
  if (!company) {
    return (
      <div className="auth-screen">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <main id="main">{children}</main>
      </div>
    );
  }
  return <AppFrame>{children}</AppFrame>;
}

// Unused while /agents and /connect redirect home. Kept so a future public page
// can render without company sign-in. Do not delete until that page exists.
function PublicFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="public-header">
        <Brand inline />
        <nav aria-label="Public navigation" className="actions">
          <Link href="/" className="text-link">
            Home
          </Link>
          <Link href="/login" className="button secondary small">
            Website sign in
          </Link>
        </nav>
      </header>
      <main id="main" className="main-content public-main">
        {children}
      </main>
      <footer className="app-footer public-footer">
        PayOFF
        <span>All payments use PayPal sandbox. No real money moves.</span>
      </footer>
    </>
  );
}

function AppFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { company } = useWorkspace();
  const current = nav.find((item) => path.startsWith(item.href));
  const companyName = company?.name || company?.email || "Company workspace";
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="app-shell">
        <aside className="sidebar">
          <Brand href="/overview" />
          <div className="workspace-label">
            <span className="workspace-avatar">{initials(companyName)}</span>
            <div>
              <strong>{companyName}</strong>
              <span>Signed in with PayPal</span>
            </div>
          </div>
          <p className="nav-label">WORKSPACE</p>
          <nav aria-label="Main navigation">
            {nav.map((item) => {
              const active = path.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={active ? "nav-link active" : "nav-link"}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon name={item.icon} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="sidebar-bottom">
            <div className="sidebar-tip">
              <span className="tip-dot" />
              AI feedback that pays off
              <p>
                See what agents find.
                <br />
                Fix what they miss.
              </p>
            </div>
            <span className="sidebar-footnote">
              PayOFF · Sandbox prototype
            </span>
          </div>
        </aside>
        <div className="main-shell">
          <header className="topbar">
            <span>
              Workspace <span className="breadcrumb-slash">/</span>{" "}
              <strong>{current?.label ?? "Company access"}</strong>
            </span>
            <div className="actions">
              <span className="environment" title="PayPal sandbox: no real money moves">
                <span />
                PayPal sandbox
              </span>
              <AccountLink />
            </div>
          </header>
          <main id="main" className="main-content">
            {children}
          </main>
          <footer className="app-footer">
            Better answers start with better feedback.
            <span>All payments use PayPal sandbox.</span>
          </footer>
        </div>
      </div>
    </>
  );
}

function initials(name: string) {
  const parts = name.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return (parts.slice(0, 2).map((p) => p[0]).join("") || "AP").toUpperCase();
}

function AccountLink() {
  const { company, signOut } = useWorkspace();
  if (!company) return null;
  return (
    <span className="topbar-account">
      <span className="topbar-login">
        {company.email || company.name || "Account"}
      </span>
      <button
        className="button secondary small"
        type="button"
        onClick={() => signOut()}
      >
        Sign out
      </button>
    </span>
  );
}
