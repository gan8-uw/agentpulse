"use client";
import { useState } from "react";
import Link from "next/link";
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    overview: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    globe: (
      <>
        <circle cx="12" cy="12" r="9" />
        <ellipse cx="12" cy="12" rx="4" ry="9" />
        <path d="M3 12h18" />
      </>
    ),
    campaign: <path d="m3 11 16-6v14L3 13Zm3 3 2 6h4l-2-5M22 9v6" />,
    agent: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="4" />
        <path d="M12 3v4M8 16h8" />
        <circle cx="8" cy="12" r=".5" />
        <circle cx="16" cy="12" r=".5" />
      </>
    ),
    connect: (
      <path d="m8 3 4 4-5 5-4-4m13 13-4-4 5-5 4 4M3 3l3 3m12 12 3 3M8 16l8-8" />
    ),
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    back: <path d="M19 12H5m5-5-5 5 5 5" />,
    plus: <path d="M12 5v14M5 12h14" />,
    chart: <path d="M4 4v16h16M8 15l4-5 4 3 5-8" />,
    wallet: (
      <>
        <path d="M4 6h16v15H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h13v2" />
        <path d="M16 11h6v5h-6Z" />
      </>
    ),
    check: <path d="m5 12 4 4 10-10" />,
    copy: (
      <>
        <rect x="8" y="8" width="12" height="13" rx="2" />
        <path d="M16 8V3H3v13h5" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M6 7a7 7 0 0 1 12-2l2 3M4 16l2 3a7 7 0 0 0 12-2" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] ?? paths.globe}
    </svg>
  );
}
export function Brand({
  href = "/",
  inline = false,
  tagline,
}: {
  href?: string;
  inline?: boolean;
  tagline?: string;
}) {
  return (
    <Link href={href} className={inline ? "brand brand-inline" : "brand"}>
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
      <span className="brand-lockup">
        <span className="brand-word">
          PayOFF<span className="brand-dot" aria-hidden="true">.</span>
        </span>
        {tagline ? <span className="brand-tagline">{tagline}</span> : null}
      </span>
    </Link>
  );
}
export function PageHeading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        <p className="muted">{description}</p>
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}
export function Badge({ value }: { value: string }) {
  return (
    <span
      className={`badge badge-${value.replace(/[^a-z]/gi, "").toLowerCase()}`}
    >
      {value.replaceAll("_", " ")}
    </span>
  );
}
export function ErrorNotice({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div className="notice error" role="alert">
      <span>{message}</span>
      {retry && (
        <button className="text-button" type="button" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
}
export function Loading() {
  return (
    <div className="loading" role="status">
      <span className="spinner" />
      Loading workspace…
    </div>
  );
}
export function Empty({
  title,
  children,
  href,
  action,
  icon = "globe",
}: {
  title: string;
  children: React.ReactNode;
  href?: string;
  action?: string;
  icon?: string;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} size={28} />
      </div>
      <h3>{title}</h3>
      <p>{children}</p>
      {href && (
        <Link className="button" href={href}>
          {action}
          <Icon name="arrow" size={16} />
        </Link>
      )}
    </div>
  );
}
export function CopyButton({
  value,
  label = "Copy",
  prominent = false,
}: {
  value: string;
  label?: string;
  prominent?: boolean;
}) {
  const [status, setStatus] = useState("");
  return (
    <span className="copy-control">
      <button
        className={prominent ? "button" : "button secondary small"}
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setStatus("Copied");
            return;
          } catch {
            // Some browsers block the async clipboard API. The selection fallback
            // still copies on the same click.
          }
          try {
            const area = document.createElement("textarea");
            area.value = value;
            area.setAttribute("readonly", "");
            area.style.position = "fixed";
            area.style.left = "-9999px";
            document.body.appendChild(area);
            area.select();
            const ok = document.execCommand("copy");
            area.remove();
            setStatus(ok ? "Copied" : "Copy unavailable; select and copy the text.");
          } catch {
            setStatus("Copy unavailable; select and copy the text.");
          }
        }}
      >
        <Icon name="copy" size={15} />
        {label}
      </button>
      <span className="small muted" role="status">
        {status}
      </span>
    </span>
  );
}
export function Metric({
  label,
  value,
  note,
  icon,
}: {
  label: string;
  value: string | number;
  note: string;
  icon: string;
}) {
  return (
    <div className="metric">
      <div className="metric-label">
        {label}
        <Icon name={icon} />
      </div>
      <strong>{value}</strong>
      <span>{note}</span>
    </div>
  );
}
