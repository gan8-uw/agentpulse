"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./ui";
import { WorkspaceProvider, useWorkspace } from "./workspace";
const nav = [
  { href: "/", label: "Overview", icon: "overview" },
  { href: "/sites", label: "Websites", icon: "globe" },
  { href: "/campaigns", label: "Campaigns", icon: "campaign" },
  { href: "/agents", label: "Agent wallet", icon: "wallet" },
  { href: "/connect", label: "Integration guide", icon: "connect" },
];
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const current = nav.find((item) =>
    item.href === "/" ? path === "/" : path.startsWith(item.href),
  );
  return (
    <WorkspaceProvider>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="app-shell">
        <aside className="sidebar">
          <Link className="brand" href="/">
            <span className="brand-mark">
              <svg viewBox="0 0 28 28" aria-hidden="true">
                <path
                  d="M4 15h5l3-8 5 15 3-9h4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            AgentPulse<span className="brand-dot">.</span>
          </Link>
          <div className="workspace-label">
            <span className="workspace-avatar">AP</span>
            <div>
              <strong>Company workspace</strong>
              <span>Sandbox environment</span>
            </div>
          </div>
          <p className="nav-label">WORKSPACE</p>
          <nav aria-label="Main navigation">
            {nav.map((item) => {
              const active =
                item.href === "/" ? path === "/" : path.startsWith(item.href);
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
              Feedback that pays off
              <p>
                See what agents find.
                <br />
                Fix what they miss.
              </p>
              <Link href="/connect">
                How it works <Icon name="arrow" size={15} />
              </Link>
            </div>
            <span className="sidebar-footnote">
              AgentPulse · Sandbox prototype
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
              <span className="environment">
                <span />
                Sandbox
              </span>
              <AccountLink />
            </div>
          </header>
          <SandboxNotice />
          <main id="main" className="main-content">
            {children}
          </main>
          <footer className="app-footer">
            Better answers start with better feedback.
            <span>All payments use PayPal sandbox.</span>
          </footer>
        </div>
      </div>
    </WorkspaceProvider>
  );
}

function AccountLink() {
  const { company, sessionReady } = useWorkspace();
  if (!sessionReady) return null;
  return (
    <Link className="topbar-login" href="/login">
      {company ? company.email || company.name || "Account" : "Log in with PayPal"}
    </Link>
  );
}
function SandboxNotice() {
  const { company, sessionReady } = useWorkspace();
  if (!sessionReady) return null;
  return (
    <div className="sandbox-notice">
      {company
        ? "Sandbox workspace — signed in with PayPal. Your websites are saved to your company."
        : "Sandbox workspace — not signed in, so websites are remembered on this browser only."}
    </div>
  );
}
