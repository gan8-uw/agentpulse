"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, errorMessage, websiteOrigin } from "@/lib/api";
import type { RegisteredSite } from "@/lib/types";
import { useWorkspace } from "@/app/components/workspace";
import { ErrorNotice, Icon, PageHeading } from "@/app/components/ui";

// The API still returns a site api_key. That key signs visit logs
// (x-agentpulse-site-key) when a website's own server reports pages.
// This demo does not use that. The agent fetch tool records the visit,
// so the key is not shown and registration continues straight to the campaign.
export default function RegisterWebsite() {
  const { remember, entries, company } = useWorkspace();
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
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
                  body: JSON.stringify({ url: origin }),
                });
                remember(result.id);
                router.push(`/campaigns/new?site_id=${result.id}`);
              } catch (err) {
                setError(errorMessage(err));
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
            <p className="field-help">
              Owner: <strong>{company?.email || company?.name || "your PayPal account"}</strong>.
              This website is saved to that account.
            </p>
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
            <li>Create and fund a campaign.</li>
            <li>Review the feedback.</li>
          </ol>
          <div className="notice">
            Registration does not start scraping. Fund a campaign and agents
            find this site on their own.
          </div>
        </aside>
      </div>
    </>
  );
}
