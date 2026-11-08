"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { api, domain, errorMessage, websiteOrigin } from "@/lib/api";
import type { RegisteredSite } from "@/lib/types";
import { useWorkspace } from "@/app/components/workspace";
import {
  CopyButton,
  ErrorNotice,
  Icon,
  PageHeading,
} from "@/app/components/ui";
export default function RegisterWebsite() {
  const { remember, entries, company } = useWorkspace();
  const [url, setUrl] = useState("");
  const [email, setEmail] = useState("");
  const [site, setSite] = useState<RegisteredSite | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const locked = useRef(false);
  if (site)
    return (
      <>
        <PageHeading
          eyebrow="WEBSITE REGISTERED"
          title={`${domain(site.url)} is ready for setup`}
          description="Save your site key now, then create a campaign to invite agent feedback."
        />
        <section className="panel form-panel">
          <span className="success-mark">
            <Icon name="check" size={30} />
          </span>
          <h2>Your website is registered</h2>
          <p>
            Website ID: <code>{site.id}</code>{" "}
            <CopyButton value={site.id} label="Copy ID" />
          </p>
          <div className="notice warning">
            This secret key is shown once. Keep it on your website’s server;
            never put it in browser code or a public repository.
          </div>
          <label>
            Site key
            <code className="secret" data-testid="site-key">
              {site.api_key}
            </code>
          </label>
          <CopyButton value={site.api_key} label="Copy site key" />
          <p className="muted">
            Agents can use AgentPulse’s fetch tool to record visits. For direct
            browsing, your server sends signed visit logs using this key.
          </p>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={saved}
              onChange={(e) => setSaved(e.target.checked)}
            />
            I have saved the site key securely.
          </label>
          <div className="actions">
            {saved ? (
              <Link
                className="button"
                href={`/campaigns/new?site_id=${site.id}`}
              >
                Create a campaign <Icon name="arrow" size={16} />
              </Link>
            ) : (
              <button className="button" disabled>
                Save the key to continue
              </button>
            )}
            {saved && (
              <Link href={`/sites/${site.id}`} className="button secondary">
                Website details
              </Link>
            )}
          </div>
        </section>
      </>
    );
  return (
    <>
      <PageHeading
        eyebrow="GROW YOUR AGENT VISIBILITY"
        title="Register a website"
        description="Start with your company’s website. Any industry. Any kind of content."
      />
      <div className="form-layout">
        <section className="panel form-panel">
          <h2>Website details</h2>
          <p className="muted">Use a website your company owns or manages.</p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (locked.current) return;
              setError("");
              let origin;
              try {
                origin = websiteOrigin(url.trim());
              } catch (err) {
                setError(
                  err instanceof Error
                    ? err.message
                    : "Enter a valid website URL.",
                );
                return;
              }
              if (entries.some((entry) => entry.site?.url === origin)) {
                setError(
                  "This website is already in your workspace. Open it from Websites.",
                );
                return;
              }
              locked.current = true;
              setBusy(true);
              try {
                const result = await api<RegisteredSite>("/sites", {
                  method: "POST",
                  body: JSON.stringify({
                    url: origin,
                    owner_email: email.trim(),
                  }),
                });
                setSite(result);
                setEmail("");
                remember(result.id);
              } catch (err) {
                setError(errorMessage(err));
              } finally {
                locked.current = false;
                setBusy(false);
              }
            }}
          >
            <label>
              Website URL
              <input
                required
                autoComplete="url"
                placeholder="https://your-company.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              <span className="field-help">
                We register the website origin; page paths and query strings are
                omitted.
              </span>
            </label>
            {company ? (
              <p className="field-help">
                Owner: <strong>{company.email || company.name}</strong> (your
                PayPal sign-in). Only your company can manage this website.
              </p>
            ) : (
            <label>
              Owner email
              <input
                required
                type="email"
                autoComplete="email"
                placeholder="you@your-company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <span className="field-help">
                Use a sandbox contact. Email does not verify website ownership.{" "}
                <a href="/login">Sign in with PayPal</a> to keep websites on
                your company account.
              </span>
            </label>
            )}
            {error && <ErrorNotice message={error} />}
            <button className="button" disabled={busy}>
              {busy ? "Registering…" : "Register website"}
              <Icon name="arrow" size={16} />
            </button>
          </form>
        </section>
        <aside className="form-aside">
          <Icon name="globe" size={34} />
          <h2>Built for your website.</h2>
          <p>
            Company pages, documentation, services, publications — agents need
            clear information everywhere.
          </p>
          <ol>
            <li>Register your domain.</li>
            <li>Save your server-side site key.</li>
            <li>Create and fund a campaign.</li>
            <li>Review feedback from verified visits.</li>
          </ol>
          <div className="notice">
            Registration does not start scraping. Agents participate through the
            AgentPulse integration.
          </div>
        </aside>
      </div>
    </>
  );
}
