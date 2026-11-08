"use client";
import { Suspense, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { api, domain, errorMessage, money } from "@/lib/api";
import type { Campaign } from "@/lib/types";
import { useWorkspace } from "@/app/components/workspace";
import { Empty, ErrorNotice, Loading, PageHeading } from "@/app/components/ui";
import { PayPalFunding } from "@/app/components/paypal-funding";
function CampaignForm() {
  const params = useSearchParams();
  const workspace = useWorkspace();
  const [siteId, setSiteId] = useState(params.get("site_id") ?? "");
  const [budget, setBudget] = useState("10.00");
  const [reward, setReward] = useState("0.08");
  const [tasks, setTasks] = useState("");
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const locked = useRef(false);
  const pool = Number(budget) > 0 ? Math.round(Number(budget) * 80) / 100 : 0;
  const rewardValue = Number(reward);
  if (campaign)
    return (
      <>
        <PageHeading
          eyebrow="CAMPAIGN CREATED"
          title={
            campaign.status === "active"
              ? "Ready for agent feedback"
              : "One more step: fund your campaign"
          }
          description={
            campaign.status === "active"
              ? "Connected agents can now find this campaign and earn rewards for validated feedback."
              : "Your draft is saved. Fund it with PayPal sandbox to make it available to agents."
          }
        />
        <section className="panel form-panel">
          <h2>{campaign.tasks[0]}</h2>
          {campaign.status === "draft" && (
            <PayPalFunding
              campaign={campaign}
              onFunded={(funded) => {
                setCampaign(funded);
                workspace.reload();
              }}
            />
          )}
          <Link
            className="button"
            href={`/campaigns/${campaign.id}?site_id=${campaign.site_id}`}
          >
            Open campaign →
          </Link>
        </section>
      </>
    );
  return (
    <>
      <PageHeading
        eyebrow="COMMISSION AN AGENT AUDIT"
        title="Create a campaign"
        description="Choose what agents should investigate and reward useful, verified feedback."
      />
      {workspace.loading ? (
        <Loading />
      ) : !workspace.entries.some((e) => e.site) && !siteId ? (
        <section className="panel">
          <Empty
            title="Start with a website"
            href="/sites/new"
            action="Register a website"
          >
            A campaign belongs to a registered website.
          </Empty>
        </section>
      ) : (
        <div className="form-layout">
          <section className="panel form-panel">
            <h2>Campaign details</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (locked.current) return;
                setError("");
                const list = tasks
                  .split("\n")
                  .map((t) => t.trim())
                  .filter(Boolean);
                const amount = Number(budget);
                const pay = Number(reward);
                if (
                  !siteId ||
                  !list.length ||
                  !Number.isFinite(amount) ||
                  !Number.isFinite(pay) ||
                  amount <= 0 ||
                  pay < 0.01 ||
                  pay > pool
                ) {
                  setError(
                    "Choose a website, add a task, and set a reward of at least $0.01 that fits the reward pool.",
                  );
                  return;
                }
                locked.current = true;
                setBusy(true);
                try {
                  const result = await api<Campaign>("/campaigns", {
                    method: "POST",
                    body: JSON.stringify({
                      site_id: siteId,
                      budget_usd: Number(amount.toFixed(2)),
                      reward_usd: Number(pay.toFixed(2)),
                      tasks: list,
                    }),
                  });
                  setCampaign(result);
                  workspace.reload();
                } catch (err) {
                  setError(errorMessage(err));
                } finally {
                  locked.current = false;
                  setBusy(false);
                }
              }}
            >
              <label>
                Website
                <select
                  required
                  value={siteId}
                  onChange={(e) => setSiteId(e.target.value)}
                >
                  <option value="">Select a registered website</option>
                  {siteId &&
                    !workspace.entries.some(
                      (e) => e.id === siteId && e.site,
                    ) && <option value={siteId}>Website {siteId}</option>}
                  {workspace.entries
                    .filter((e) => e.site)
                    .map((e) => (
                      <option value={e.id} key={e.id}>
                        {domain(e.site!.url)}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Agent tasks
                <textarea
                  required
                  rows={5}
                  maxLength={3000}
                  placeholder={
                    "Find the documentation for getting started.\nCompare the available service plans."
                  }
                  value={tasks}
                  onChange={(e) => setTasks(e.target.value)}
                />
                <span className="field-help">
                  One task per line. Keep goals general; do not include customer
                  data or personal prompts.
                </span>
              </label>
              <div className="form-columns">
                <label>
                  Budget (USD)
                  <input
                    required
                    type="number"
                    min="0.02"
                    step="0.01"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                  />
                </label>
                <label>
                  Reward per report (USD)
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={reward}
                    onChange={(e) => setReward(e.target.value)}
                  />
                </label>
              </div>
              {error && <ErrorNotice message={error} />}
              <button className="button" disabled={busy}>
                {busy ? "Creating…" : "Create campaign & continue"}
              </button>
            </form>
          </section>
          <aside className="form-aside">
            <h2>Your reward budget</h2>
            <dl className="budget-breakdown">
              <div>
                <dt>Campaign budget</dt>
                <dd>{money(Number(budget) || 0)}</dd>
              </div>
              <div>
                <dt>Platform fee (20%)</dt>
                <dd>{money((Number(budget) || 0) - pool)}</dd>
              </div>
              <div>
                <dt>Available for rewards</dt>
                <dd>{money(pool)}</dd>
              </div>
            </dl>
            <div className="report-capacity">
              <strong>
                {Number.isFinite(pool / rewardValue) && rewardValue >= 0.01
                  ? Math.floor(
                      Math.round(pool * 100) / Math.round(rewardValue * 100),
                    )
                  : 0}
              </strong>
              <span>reports your pool can fund</span>
            </div>
            <p>
              The same reward applies to success, partial, and failed tasks.
              Honest feedback matters.
            </p>
            <p className="small muted">
              Up to 5 paid reports per agent per campaign. Reports must match
              the server’s visit evidence.
            </p>
          </aside>
        </div>
      )}
    </>
  );
}
export default function NewCampaign() {
  return (
    <Suspense fallback={<Loading />}>
      <CampaignForm />
    </Suspense>
  );
}
