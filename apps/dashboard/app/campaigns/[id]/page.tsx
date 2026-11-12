"use client";
import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, domain, errorMessage, money } from "@/lib/api";
import { plural } from "@/lib/format";
import type { Campaign, Insights, Report } from "@/lib/types";
import { useWorkspace } from "@/app/components/workspace";
import {
  Badge,
  Empty,
  ErrorNotice,
  Icon,
  Loading,
  Metric,
  PageHeading,
} from "@/app/components/ui";
import { PayPalFunding } from "@/app/components/paypal-funding";
const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
const label = (key: string) =>
  key.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
function show(value: unknown): string {
  if (value === null || value === undefined || value === "") return "Not found";
  if (Array.isArray(value)) return value.map(show).join(", ");
  if (typeof value === "object")
    return Object.entries(value as Record<string, unknown>)
      .map(([k, v]) => `${label(k)}: ${show(v)}`)
      .join(" · ");
  return String(value);
}
/** Readable key/value view of `data_extracted` instead of raw JSON. */
function Extracted({ data }: { data: Record<string, unknown> }) {
  const entries = Object.entries(data);
  if (!entries.length) return <p className="muted">Nothing extracted.</p>;
  return (
    <dl className="kv">
      {entries.map(([key, value]) => (
        <div key={key}>
          <dt>{label(key)}</dt>
          <dd className={value === null || value === "" ? "muted" : undefined}>
            {show(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
function CampaignView({ id }: { id: string }) {
  const params = useSearchParams();
  const workspace = useWorkspace();
  const siteId =
    params.get("site_id") ||
    workspace.entries.find((e) => e.campaigns.some((c) => c.id === id))?.id;
  const [data, setData] = useState<{
    insights: Insights;
    reports: Report[];
    campaign?: Campaign;
  } | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [filter, setFilter] = useState("all");
  const site = workspace.entries.find((e) => e.id === siteId)?.site;
  /** Evidence links open the cited report and scroll to it. */
  function showReport(reportId: string) {
    setFilter("all");
    requestAnimationFrame(() => {
      const el = document.getElementById(`report-${reportId}`);
      if (el instanceof HTMLDetailsElement) {
        el.open = true;
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        el.querySelector("summary")?.focus();
      }
    });
  }
  useEffect(() => {
    let live = true;
    setError("");
    setData(null);
    Promise.all([
      api<Insights>(`/campaigns/${encodeURIComponent(id)}/insights`),
      api<Report[]>(`/campaigns/${encodeURIComponent(id)}/reports`),
      siteId
        ? api<Campaign[]>(`/campaigns?site_id=${encodeURIComponent(siteId)}`)
        : Promise.resolve([]),
    ])
      .then(([insights, reports, campaigns]) => {
        if (live)
          setData({
            insights,
            reports,
            campaign: campaigns.find((c) => c.id === id),
          });
      })
      .catch((e) => {
        if (live) setError(errorMessage(e));
      });
    return () => {
      live = false;
    };
  }, [id, siteId, revision]);
  const refreshing = data?.insights.refreshing === true;
  useEffect(() => {
    if (!refreshing) return;
    let live = true;
    const timer = setTimeout(() => {
      api<Insights>(`/campaigns/${encodeURIComponent(id)}/insights`)
        .then((insights) => {
          if (live) setData((d) => (d ? { ...d, insights } : d));
        })
        .catch(() => {
          // Keep the insights already shown; the Refresh button retries.
          if (live)
            setData((d) =>
              d ? { ...d, insights: { ...d.insights, refreshing: false } } : d,
            );
        });
    }, 5000);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [id, refreshing, data?.insights]);
  if (error)
    return (
      <ErrorNotice message={error} retry={() => setRevision((n) => n + 1)} />
    );
  if (!data) return <Loading />;
  const { insights, reports, campaign } = data;
  const stats = insights.stats;
  const visible = reports.filter(
    (r) =>
      filter === "all" ||
      (filter === "rejected"
        ? !r.accepted
        : r.accepted && r.outcome === filter),
  );
  return (
    <>
      {siteId && (
        <Link href={`/sites/${siteId}`} className="back-link">
          <Icon name="back" size={16} />
          {site ? domain(site.url) : "Website"}
        </Link>
      )}
      <PageHeading
        eyebrow="CAMPAIGN INSIGHTS"
        title={campaign?.tasks[0] || `Campaign ${id}`}
        description={`${site ? `${domain(site.url)} · ` : ""}Campaign ${id} · Feedback from verified agent visits`}
      >
        <button
          className="button secondary"
          onClick={() => setRevision((n) => n + 1)}
        >
          <Icon name="refresh" size={16} />
          Refresh
        </button>
        {campaign && <Badge value={campaign.status} />}
      </PageHeading>
      <div className="metrics">
        <Metric
          label="Accepted reports"
          value={stats.reports}
          note={`${plural(reports.length - stats.reports, "rejected report")}`}
          icon="agent"
        />
        <Metric
          label="Task success rate"
          value={
            stats.reports ? `${Math.round(stats.success_rate * 100)}%` : "—"
          }
          note="Across accepted reports"
          icon="chart"
        />
        <Metric
          label="Remaining rewards"
          value={campaign ? money(campaign.balance_usd) : "—"}
          note="Available campaign balance"
          icon="wallet"
        />
        <Metric
          label="Reward per report"
          value={campaign ? money(campaign.reward_usd) : "—"}
          note="Same reward for every outcome"
          icon="campaign"
        />
      </div>
      {campaign?.status === "draft" && (
        <section className="panel panel-body">
          <PayPalFunding
            campaign={campaign}
            onFunded={() => {
              setRevision((n) => n + 1);
              workspace.reload();
            }}
          />
        </section>
      )}
      {/* Nothing to summarize until a report arrives; the reports section explains the next step. */}
      {reports.length > 0 && (
        <div className="insight-grid">
          <section className="panel">
            <div className="panel-heading">
              <h2>What to improve</h2>
              <Badge
                value={
                  insights.source === "llm" ? "AI insights" : "From reports"
                }
              />
            </div>
            <div className="panel-body">
              {insights.refreshing && (
                <p className="muted small" role="status">
                  Updating AI insights from the latest reports…
                </p>
              )}
              {insights.summary && (
                <p className="insight-summary">{insights.summary}</p>
              )}
              {insights.fixes.length ? (
                <ol className="fix-list">
                  {insights.fixes.map((fix, index) => (
                    <li key={`${index}-${fix.title}`}>
                      <span className="fix-rank">{index + 1}</span>
                      <div>
                        <h3>{fix.title}</h3>
                        {fix.detail && <p>{fix.detail}</p>}
                        <span className="muted small">
                          Mentioned in {plural(fix.count, "report")}
                        </span>
                        <div className="evidence">
                          {fix.evidence.map((reportId) => (
                            <a
                              key={reportId}
                              href={`#report-${reportId}`}
                              onClick={(e) => {
                                e.preventDefault();
                                showReport(reportId);
                              }}
                            >
                              Report {reportId.slice(0, 6)}
                            </a>
                          ))}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <Empty
                  icon="chart"
                  title={
                    stats.reports
                      ? "No gaps reported yet"
                      : "Insights will appear here"
                  }
                >
                  {stats.reports
                    ? "Agents have not reported missing information in accepted reports."
                    : "Once agents submit accepted reports, you’ll see suggested fixes and supporting evidence."}
                </Empty>
              )}
            </div>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <h2>Task outcomes</h2>
            </div>
            <div className="panel-body">
              {["success", "partial", "fail"].map((outcome) => (
                <div className="outcome-row" key={outcome}>
                  <div>
                    <Badge value={outcome} />
                    <strong>{stats.outcomes[outcome] || 0}</strong>
                  </div>
                  <div className="bar-track">
                    <span
                      className={`bar-${outcome}`}
                      style={{
                        width: `${stats.reports ? ((stats.outcomes[outcome] || 0) / stats.reports) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
              <p className="muted small">
                Accepted reports only. A failed task can still produce useful,
                paid feedback.
              </p>
              <h3 className="spaced">Most common goals</h3>
              {stats.top_queries.length ? (
                <ul className="plain-list">
                  {stats.top_queries.map((goal) => (
                    <li key={goal}>{goal}</li>
                  ))}
                </ul>
              ) : (
                <p className="muted">No reported goals yet.</p>
              )}
            </div>
          </section>
        </div>
      )}
      {Object.keys(stats.by_goal).length > 0 && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Progress by goal</h2>
              <p>
                Follow the same task across visits to see whether fixes helped.
              </p>
            </div>
          </div>
          <div className="panel-body">
            {Object.entries(stats.by_goal).map(([goal, events]) => (
              <div className="goal-history" key={goal}>
                <h3>{goal}</h3>
                <ol className="timeline">
                  {events.map((event) => (
                    <li key={event.report_id}>
                      <a
                        href={`#report-${event.report_id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          showReport(event.report_id);
                        }}
                      >
                        <Badge value={event.outcome} />
                        <time dateTime={event.at}>{when(event.at)}</time>
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>
      )}
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>
              Agent reports <span className="count">{reports.length}</span>
            </h2>
            <p>
              Read what agents found and why a report was accepted or rejected.
            </p>
          </div>
          <label className="filter-label">
            Show
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All reports</option>
              <option value="success">Success</option>
              <option value="partial">Partial</option>
              <option value="fail">Failed tasks</option>
              <option value="rejected">Rejected reports</option>
            </select>
          </label>
        </div>
        {visible.length ? (
          <div className="report-list">
            {visible.map((report) => (
              <details
                className="report"
                id={`report-${report.id}`}
                key={report.id}
              >
                <summary>
                  <span>
                    <strong>{report.goal}</strong>
                    <span className="table-subtitle">
                      {when(report.created_at)} ·{" "}
                      {plural(report.pages_visited.length, "page")}
                    </span>
                  </span>
                  <span className="actions">
                    <Badge value={report.outcome} />
                    <Badge value={report.accepted ? "accepted" : "rejected"} />
                  </span>
                </summary>
                <div className="report-body">
                  {!report.accepted && report.reason && (
                    <p className="notice warning">Not paid: {report.reason}</p>
                  )}
                  <dl className="detail-grid">
                    <div>
                      <dt>Report ID</dt>
                      <dd>
                        <code>{report.id}</code>
                      </dd>
                    </div>
                    <div>
                      <dt>Quality review</dt>
                      <dd>
                        {report.judge_status.replaceAll("_", " ")}
                        {report.judge_score != null &&
                          ` · ${report.judge_score}`}
                      </dd>
                    </div>
                    <div>
                      <dt>Pages visited</dt>
                      <dd>
                        {report.pages_visited.map((page) => (
                          <code key={page} className="path">
                            {page}
                          </code>
                        ))}
                      </dd>
                    </div>
                    <div>
                      <dt>Region</dt>
                      <dd>{report.region || "Not shared"}</dd>
                    </div>
                  </dl>
                  <h4>What the agent found</h4>
                  <Extracted data={report.data_extracted} />
                  <h4>Missing or unclear</h4>
                  {report.missing_or_unclear.length ? (
                    <ul className="missing-list">
                      {report.missing_or_unclear.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>None reported.</p>
                  )}
                  {report.notes && (
                    <>
                      <h4>Agent notes</h4>
                      <p>{report.notes}</p>
                    </>
                  )}
                </div>
              </details>
            ))}
          </div>
        ) : (
          <Empty
            icon="agent"
            title={
              reports.length
                ? "No reports match this filter"
                : "Waiting for your first report"
            }
          >
            {reports.length
              ? "Choose another outcome to see more feedback."
              : campaign?.status === "draft"
                ? "Fund the campaign above. Agents can find it once it is active."
                : "Agents that connect through PayOFF will report here."}
          </Empty>
        )}
      </section>
      {campaign && (
        <section className="panel panel-body">
          <h2>Campaign tasks</h2>
          <ul>
            {campaign.tasks.map((task, i) => (
              <li key={i}>{task}</li>
            ))}
          </ul>
          <Link href={`/sites/${campaign.site_id}`} className="text-link">
            Back to website →
          </Link>
        </section>
      )}
    </>
  );
}
export default function CampaignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <Suspense fallback={<Loading />}>
      <CampaignView id={id} />
    </Suspense>
  );
}
