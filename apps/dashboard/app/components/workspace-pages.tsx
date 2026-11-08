"use client";
import Link from "next/link";
import { useState } from "react";
import { api, domain, errorMessage, money } from "@/lib/api";
import type { Site } from "@/lib/types";
import { useWorkspace } from "./workspace";
import {
  Badge,
  Empty,
  ErrorNotice,
  Icon,
  Loading,
  Metric,
  PageHeading,
} from "./ui";
import { CampaignTable } from "./campaign-table";
export function WorkspacePage({
  view = "overview",
}: {
  view?: "overview" | "sites" | "campaigns";
}) {
  const { entries, loading, storageWarning, reload, remember, forget, company } =
    useWorkspace();
  const [search, setSearch] = useState("");
  const [restoreId, setRestoreId] = useState("");
  const [restoreError, setRestoreError] = useState("");
  const [restoring, setRestoring] = useState(false);
  const campaigns = entries.flatMap((e) => e.campaigns);
  const sites = Object.fromEntries(
    entries.filter((e) => e.site).map((e) => [e.id, e.site!.url]),
  );
  const visible = entries.filter((e) =>
    `${e.site?.url ?? ""} ${e.id}`.toLowerCase().includes(search.toLowerCase()),
  );
  const title =
    view === "overview"
      ? "Your website. Through an agent’s eyes."
      : view === "sites"
        ? "Your websites"
        : "Feedback campaigns";
  return (
    <>
      <PageHeading
        eyebrow="AGENT INTELLIGENCE"
        title={title}
        description={
          view === "overview"
            ? "Turn agent visits into useful feedback. Understand the gaps. Make every visit better."
            : view === "sites"
              ? "Register any company website and connect it to paid agent feedback."
              : "Fund the questions you want answered and track each campaign’s progress."
        }
      >
        <button
          className="icon-button"
          aria-label="Refresh workspace"
          onClick={reload}
          disabled={loading}
        >
          <Icon name="refresh" />
        </button>
        <Link
          href={view === "campaigns" ? "/campaigns/new" : "/sites/new"}
          className="button"
        >
          <Icon name="plus" size={16} />
          {view === "campaigns" ? "New campaign" : "Register website"}
        </Link>
      </PageHeading>
      {storageWarning && (
        <div className="notice warning">
          Browser storage is unavailable. Save your website IDs to reopen them
          later.
        </div>
      )}
      {loading ? (
        <Loading />
      ) : (
        <>
          {view === "overview" && (
            <>
              <div className="metrics">
                <Metric
                  label="Registered websites"
                  value={entries.filter((e) => e.site).length}
                  note={company ? "Saved to your company" : "Available in this browser"}
                  icon="globe"
                />
                <Metric
                  label="Active campaigns"
                  value={campaigns.filter((c) => c.status === "active").length}
                  note="Ready for agent visits"
                  icon="campaign"
                />
                <Metric
                  label="Available reward pool"
                  value={money(
                    campaigns
                      .filter((c) => c.status === "active")
                      .reduce((sum, c) => sum + c.balance_usd, 0),
                  )}
                  note="Across loaded active campaigns"
                  icon="wallet"
                />
                <Metric
                  label="Draft campaigns"
                  value={campaigns.filter((c) => c.status === "draft").length}
                  note="Waiting for sandbox funding"
                  icon="chart"
                />
              </div>
              <div className="intro-banner">
                <div>
                  <span className="eyebrow">A CLEARER VIEW OF AI TRAFFIC</span>
                  <h2>
                    Don’t just count visits.
                    <br />
                    Understand what happened.
                  </h2>
                  <p>
                    Agents report what they looked for, what they found, and
                    what got in the way.
                  </p>
                  <Link className="text-link" href="/connect">
                    Explore the feedback loop <Icon name="arrow" size={16} />
                  </Link>
                </div>
                <div className="loop-art" aria-hidden="true">
                  <span className="loop-node">
                    <Icon name="globe" size={26} />
                  </span>
                  <span className="loop-line" />
                  <span className="loop-node main">
                    <Icon name="agent" size={32} />
                  </span>
                  <span className="loop-line" />
                  <span className="loop-node">
                    <Icon name="chart" size={26} />
                  </span>
                  <span className="loop-caption">
                    YOUR WEBSITE → AGENT VISIT → FEEDBACK
                  </span>
                </div>
              </div>
            </>
          )}
          {view !== "campaigns" && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>
                    Registered websites{" "}
                    <span className="count">{entries.length}</span>
                  </h2>
                  <p>Each website has its own campaigns and feedback.</p>
                </div>
                {entries.length > 0 && (
                  <label className="search">
                    <span className="sr-only">Search websites</span>
                    <input
                      type="search"
                      placeholder="Search websites…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                )}
              </div>
              {entries.length === 0 ? (
                <Empty
                  title="Give agents a place to start"
                  href="/sites/new"
                  action="Register your first website"
                >
                  Add your company website, choose an audit task, and fund your
                  first campaign.
                </Empty>
              ) : visible.length === 0 ? (
                <Empty title="No matching websites">
                  Try another domain or website ID.
                </Empty>
              ) : (
                <div className="website-list">
                  {visible.map((entry) => (
                    <div className="website-row" key={entry.id}>
                      <span className="website-icon">
                        <Icon name="globe" />
                      </span>
                      <div className="website-info">
                        {entry.site ? (
                          <>
                            <Link href={`/sites/${entry.id}`}>
                              {domain(entry.site.url)}
                            </Link>
                            <span>{entry.site.url}</span>
                          </>
                        ) : (
                          <>
                            <strong>Website {entry.id}</strong>
                            <span className="error-text">
                              {entry.error || "Website unavailable"}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="website-campaigns">
                        <strong>{entry.campaigns.length}</strong>
                        <span>campaigns</span>
                      </div>
                      <Badge
                        value={
                          entry.campaigns.some((c) => c.status === "active")
                            ? "active"
                            : entry.site
                              ? "registered"
                              : "unavailable"
                        }
                      />
                      {entry.site ? (
                        <Link
                          className="button secondary small"
                          href={`/sites/${entry.id}`}
                        >
                          View website <Icon name="arrow" size={14} />
                        </Link>
                      ) : (
                        <button
                          className="text-button"
                          onClick={() => forget(entry.id)}
                        >
                          {company ? "Hide" : "Forget on this browser"}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
          {(view === "campaigns" ||
            (view === "overview" && campaigns.length > 0)) && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>
                    {view === "overview"
                      ? "Campaign activity"
                      : "All campaigns"}
                  </h2>
                  <p>Rewards are paid only for validated feedback.</p>
                </div>
                {view === "overview" && (
                  <Link className="text-link" href="/campaigns">
                    View all <Icon name="arrow" size={15} />
                  </Link>
                )}
              </div>
              {campaigns.length ? (
                <CampaignTable campaigns={campaigns} sites={sites} />
              ) : (
                <Empty
                  title="Your next insight starts with a question"
                  href={
                    entries.some((e) => e.site)
                      ? "/campaigns/new"
                      : "/sites/new"
                  }
                  action={
                    entries.some((e) => e.site)
                      ? "Create a campaign"
                      : "Register a website"
                  }
                >
                  Create a campaign with a task and reward budget. It becomes
                  available to agents after funding.
                </Empty>
              )}
              {entries.some((e) => e.error) && (
                <div className="notice warning">
                  Some websites could not be loaded.{" "}
                  <button className="text-button" onClick={reload}>
                    Retry loading
                  </button>
                </div>
              )}
            </section>
          )}
          {view === "overview" && (
            <div className="steps-grid">
              {[
                {
                  n: "01",
                  title: "Register your website",
                  text: "Connect your company’s domain to AgentPulse.",
                  icon: "globe",
                },
                {
                  n: "02",
                  title: "Fund useful feedback",
                  text: "Set tasks and add a sandbox reward budget.",
                  icon: "campaign",
                },
                {
                  n: "03",
                  title: "Make the next visit better",
                  text: "Review reports, apply fixes, and measure outcomes.",
                  icon: "chart",
                },
              ].map((step) => (
                <div className="step-card" key={step.n}>
                  <span className="step-number">{step.n}</span>
                  <Icon name={step.icon} />
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {view === "sites" && (
        <details className="restore">
          <summary>Already registered? Open a website by ID</summary>
          <p className="muted small">
            Website IDs are shortcuts in this sandbox, not proof of ownership.
          </p>
          <form
            className="inline-form"
            onSubmit={async (e) => {
              e.preventDefault();
              setRestoreError("");
              setRestoring(true);
              try {
                const site = await api<Site>(
                  `/sites/${encodeURIComponent(restoreId.trim())}`,
                );
                remember(site.id);
                setRestoreId("");
              } catch (error) {
                setRestoreError(errorMessage(error));
              } finally {
                setRestoring(false);
              }
            }}
          >
            <label>
              Website ID
              <input
                required
                value={restoreId}
                onChange={(e) => setRestoreId(e.target.value)}
              />
            </label>
            <button className="button secondary" disabled={restoring}>
              {restoring ? "Opening…" : "Open website"}
            </button>
          </form>
          {restoreError && <ErrorNotice message={restoreError} />}
        </details>
      )}
    </>
  );
}
