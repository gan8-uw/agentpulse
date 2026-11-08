"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { api, domain, errorMessage } from "@/lib/api";
import type { Campaign, Site } from "@/lib/types";
import { useWorkspace } from "@/app/components/workspace";
import {
  Badge,
  CopyButton,
  Empty,
  ErrorNotice,
  Loading,
  PageHeading,
} from "@/app/components/ui";
import { CampaignTable } from "@/app/components/campaign-table";
export default function Website({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { remember } = useWorkspace();
  const [data, setData] = useState<{
    site: Site;
    campaigns: Campaign[];
  } | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let live = true;
    setError("");
    setData(null);
    Promise.all([
      api<Site>(`/sites/${encodeURIComponent(id)}`),
      api<Campaign[]>(`/campaigns?site_id=${encodeURIComponent(id)}`),
    ])
      .then(([site, campaigns]) => {
        if (live) setData({ site, campaigns });
      })
      .catch((e) => {
        if (live) setError(errorMessage(e));
      });
    return () => {
      live = false;
    };
  }, [id, revision]);
  if (error)
    return (
      <ErrorNotice message={error} retry={() => setRevision((n) => n + 1)} />
    );
  if (!data) return <Loading />;
  return (
    <>
      <PageHeading
        eyebrow="WEBSITE DETAILS"
        title={domain(data.site.url)}
        description={data.site.url}
      >
        <Link href={`/campaigns/new?site_id=${id}`} className="button">
          New campaign
        </Link>
      </PageHeading>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Website connection</h2>
            <p>
              Registration is complete. An active campaign makes this site
              available to agents.
            </p>
          </div>
          <Badge
            value={
              data.campaigns.some((c) => c.status === "active")
                ? "active"
                : "registered"
            }
          />
        </div>
        <div className="panel-body">
          <dl className="detail-grid">
            <div>
              <dt>Website ID</dt>
              <dd>
                <code>{id}</code> <CopyButton value={id} />
              </dd>
            </div>
            <div>
              <dt>Website</dt>
              <dd>{data.site.url}</dd>
            </div>
            <div>
              <dt>Visit evidence</dt>
              <dd>AgentPulse fetch tool or signed server logs</dd>
            </div>
            <div>
              <dt>Domain ownership</dt>
              <dd>Not verified in this prototype</dd>
            </div>
          </dl>
          <button
            className="button secondary small"
            onClick={() => remember(id)}
          >
            Remember in this browser
          </button>
          <p className="muted small">
            Your secret site key was shown during registration. It is not stored
            by this dashboard.
          </p>
          <Link className="text-link" href="/connect">
            View integration instructions →
          </Link>
        </div>
      </section>
      <section className="panel">
        <div className="panel-heading">
          <h2>Campaigns</h2>
        </div>
        {data.campaigns.length ? (
          <CampaignTable
            campaigns={data.campaigns}
            sites={{ [id]: data.site.url }}
          />
        ) : (
          <Empty
            title="No campaigns yet"
            href={`/campaigns/new?site_id=${id}`}
            action="Create a campaign"
          >
            Set a task and fund a reward pool to start collecting feedback.
          </Empty>
        )}
      </section>
    </>
  );
}
