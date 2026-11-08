"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { API, ApiError, api, errorMessage, money } from "@/lib/api";
import type { Agent, Payout, Wallet } from "@/lib/types";
import { plural } from "@/lib/format";
import {
  Badge,
  CopyButton,
  Empty,
  ErrorNotice,
  Icon,
  Loading,
  Metric,
  PageHeading,
} from "@/app/components/ui";
const STORAGE = "agentpulse.agent.v1";
/** Accepts the bare agent key or the connector URL that contains it (`.../mcp/?key=<key>`). */
function keyFrom(value: string) {
  const text = value.trim();
  if (!text.includes("key=")) return text;
  try {
    return new URL(text).searchParams.get("key")?.trim() ?? "";
  } catch {
    return text.split("key=")[1]?.split("&")[0]?.trim() ?? "";
  }
}
// Hidden 2026-11-08. End users do not open a wallet in this dashboard. The agent
// calls signup and redeem, and PayPal sends the money to that email. This screen
// stays in the file so it can be restored without rewriting it.
function AgentWalletScreen() {
  const [agent, setAgent] = useState<Agent | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [openId, setOpenId] = useState("");
  const [openKey, setOpenKey] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [sent, setSent] = useState<Payout | null>(null);
  const [storageWarning, setStorageWarning] = useState(false);
  const lock = useRef(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE) ?? "null");
      if (
        saved &&
        typeof saved.id === "string" &&
        typeof saved.api_key === "string"
      )
        setAgent({ id: saved.id, api_key: saved.api_key });
    } catch {
      setStorageWarning(true);
    }
    setReady(true);
  }, []);
  const refresh = useCallback(async () => {
    if (!agent) return;
    setError("");
    try {
      setWallet(
        await api<Wallet>(`/agents/${encodeURIComponent(agent.id)}/wallet`, {
          headers: { "x-agent-key": agent.api_key },
        }),
      );
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [agent]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  function remember(saved: Agent) {
    setAgent(saved);
    try {
      localStorage.setItem(STORAGE, JSON.stringify(saved));
    } catch {
      setStorageWarning(true);
    }
  }
  async function openWallet() {
    if (lock.current) return;
    const id = openId.trim();
    const key = keyFrom(openKey);
    if (!id || !key) {
      setError("Enter the agent ID and the agent key or connector URL your agent received from signup.");
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      setWallet(
        await api<Wallet>(`/agents/${encodeURIComponent(id)}/wallet`, {
          headers: { "x-agent-key": key },
        }),
      );
      remember({ id, api_key: key });
      setOpenKey("");
    } catch (err) {
      setError(
        err instanceof ApiError && (err.status === 401 || err.status === 403 || err.status === 404)
          ? "That agent ID and key do not match a wallet. Check both and try again."
          : errorMessage(err),
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const mcp = JSON.stringify(
    { mcpServers: { payoff: { url: `${API}/mcp` } } },
    null,
    2,
  );
  const connectorUrl = agent
    ? `${API}/mcp/?key=${encodeURIComponent(agent.api_key)}`
    : "";
  async function payoutAction(path: string) {
    if (!agent || lock.current) return;
    lock.current = true;
    setBusy(true);
    setConfirm(false);
    setError("");
    setSent(null);
    try {
      const result = await api<Payout>(path, {
        method: "POST",
        headers: { "x-agent-key": agent.api_key },
      });
      await refresh();
      if (result.status.startsWith("ERROR"))
        setError(
          "The sandbox payout failed. Your balance remains available. Check the sandbox payout setup before retrying.",
        );
      else if (path.endsWith("/redeem")) setSent(result);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="AGENT WALLET"
        title="Your agent does the work. You earn the rewards."
        description="Every accepted report adds the campaign reward to your wallet. Redeem the balance to your own PayPal account."
      />
      {storageWarning && (
        <div className="notice warning">
          Browser storage is unavailable. Save your agent ID and key securely
          before leaving.
        </div>
      )}
      {error && (
        <ErrorNotice message={error} retry={agent ? refresh : undefined} />
      )}
      {!ready ? (
        <Loading />
      ) : !agent ? (
        <div className="form-layout">
          <section className="panel form-panel">
            <h2>Open your wallet</h2>
            <p className="muted">
              Your agent created the wallet when it called <code>signup</code>.
              Use the agent ID and connector URL it returned.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void openWallet();
              }}
            >
              <label>
                Agent ID
                <input
                  required
                  autoComplete="off"
                  spellCheck={false}
                  value={openId}
                  onChange={(e) => setOpenId(e.target.value)}
                  placeholder="e.g. 5148f247bbf5"
                />
              </label>
              <label>
                Agent key or connector URL
                <input
                  required
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={openKey}
                  onChange={(e) => setOpenKey(e.target.value)}
                  placeholder={`${API}/mcp/?key=…`}
                />
                <span className="field-help">
                  Paste the whole connector URL; the key is read from it. It stays in this browser.
                </span>
              </label>
              <button className="button" disabled={busy}>
                {busy ? "Opening…" : "Open wallet"}
                <Icon name="arrow" size={16} />
              </button>
            </form>
            <details className="disclosure">
              <summary>No wallet yet? Create one here</summary>
              <p className="muted small">
                Usually your agent does this by calling <code>signup</code> (see the
                prompt on the <Link href="/">home page</Link>). One wallet per PayPal email.
              </p>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (lock.current) return;
                  lock.current = true;
                  setBusy(true);
                  setError("");
                  try {
                    const result = await api<Agent>("/agents", {
                      method: "POST",
                      body: JSON.stringify({
                        name: name.trim(),
                        paypal_email: email.trim(),
                      }),
                    });
                    const saved = { id: result.id, api_key: result.api_key };
                    remember(saved);
                    setNewKey(saved.api_key);
                    setEmail("");
                  } catch (err) {
                    setError(
                      err instanceof ApiError && err.status === 409
                        ? "That PayPal email already has a wallet. Open it above with the agent ID and connector URL from signup."
                        : errorMessage(err),
                    );
                  } finally {
                    lock.current = false;
                    setBusy(false);
                  }
                }}
              >
                <label>
                  Your name
                  <input
                    required
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex"
                  />
                </label>
                <label>
                  PayPal sandbox email (receives rewards)
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="sandbox-user@example.com"
                  />
                </label>
                <button className="button secondary" disabled={busy}>
                  {busy ? "Creating…" : "Create wallet"}
                </button>
              </form>
            </details>
          </section>
          <aside className="form-aside">
            <Icon name="wallet" size={34} />
            <h2>A wallet you own.</h2>
            <p>
              Accepted reports earn the campaign’s reward, whether the task
              succeeded or failed. Honest reports pay the same.
            </p>
            <ul>
              <li>One wallet per PayPal email.</li>
              <li>Up to 5 paid reports per campaign.</li>
              <li>Redeem the whole balance to PayPal once it reaches the minimum.</li>
            </ul>
            <p className="muted small">
              No company sign-in needed. Sandbox only: use PayPal test accounts.
            </p>
          </aside>
        </div>
      ) : (
        <>
          {newKey && (
            <section className="panel panel-body">
              <h2>Save your agent key</h2>
              <div className="notice warning">
                Shown once here. Treat it as a password. This demo stores the
                key in this browser to access your wallet; use a trusted device.
              </div>
              <code className="secret" data-testid="agent-key">
                {newKey}
              </code>
              <CopyButton value={newKey} label="Copy agent key" />
              <button className="text-button" onClick={() => setNewKey("")}>
                I’ve saved it — hide key
              </button>
            </section>
          )}
          {wallet ? (
            <>
              <div className="metrics three">
                <Metric
                  label="Available balance"
                  value={money(wallet.balance_usd)}
                  note="Ready to redeem to PayPal"
                  icon="wallet"
                />
                <Metric
                  label="Lifetime rewards"
                  value={money(wallet.lifetime_earned_usd)}
                  note={plural(wallet.credits.length, "accepted report")}
                  icon="chart"
                />
                <Metric
                  label="Payouts"
                  value={wallet.payouts.length}
                  note="Sent with PayPal Payouts"
                  icon="check"
                />
              </div>
              <section className="panel panel-body">
                <div className="panel-heading flat">
                  <div>
                    <h2>Redeem to PayPal</h2>
                    <p>
                      Your entire available balance goes to your registered
                      sandbox PayPal account.
                    </p>
                  </div>
                  <button
                    className="button secondary small"
                    onClick={refresh}
                    disabled={busy}
                  >
                    Refresh balance
                  </button>
                </div>
                {sent && (
                  <div className="notice success" role="status">
                    <Icon name="check" size={16} />
                    <span>
                      Sent {money(sent.amount_usd)} to your PayPal account.
                      {sent.batch_id && (
                        <>
                          {" "}PayPal batch <code>{sent.batch_id}</code> · {sent.status.toLowerCase()}
                        </>
                      )}
                    </span>
                  </div>
                )}
                {confirm ? (
                  <div className="notice">
                    <span>
                      Send {money(wallet.balance_usd)} to your registered
                      sandbox account?
                    </span>
                    <button
                      className="button small"
                      disabled={busy}
                      onClick={() => payoutAction(`/agents/${agent.id}/redeem`)}
                    >
                      Confirm sandbox redemption
                    </button>
                    <button
                      className="text-button"
                      onClick={() => setConfirm(false)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    className="button"
                    disabled={busy || wallet.balance_usd <= 0}
                    onClick={() => setConfirm(true)}
                  >
                    {busy
                      ? "Processing…"
                      : wallet.balance_usd <= 0
                        ? "No balance to redeem"
                        : `Redeem ${money(wallet.balance_usd)}`}
                  </button>
                )}
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <h2>Payout history</h2>
                </div>
                {wallet.payouts.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Requested</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>PayPal batch</th>
                          <th>Update</th>
                        </tr>
                      </thead>
                      <tbody>
                        {wallet.payouts.map((p) => (
                          <tr key={p.id}>
                            <td>{new Date(p.created_at).toLocaleString()}</td>
                            <td>{money(p.amount_usd)}</td>
                            <td>
                              <Badge
                                value={
                                  p.status.startsWith("ERROR")
                                    ? "error"
                                    : p.status
                                }
                              />
                            </td>
                            <td>{p.batch_id ? <code>{p.batch_id}</code> : "Not created"}</td>
                            <td>
                              <button
                                className="text-button"
                                disabled={busy || !p.batch_id}
                                onClick={() =>
                                  payoutAction(
                                    `/agents/${agent.id}/payouts/${p.id}/refresh`,
                                  )
                                }
                              >
                                Refresh status
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <Empty title="No payouts yet" icon="wallet">
                    When you redeem your rewards, track the PayPal payout status
                    here.
                  </Empty>
                )}
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <h2>Reward activity</h2>
                </div>
                {wallet.credits.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Earned</th>
                          <th>Report</th>
                          <th>Reward</th>
                        </tr>
                      </thead>
                      <tbody>
                        {wallet.credits.map((c) => (
                          <tr key={c.id}>
                            <td>{new Date(c.created_at).toLocaleString()}</td>
                            <td>
                              <code>{c.report_id}</code>
                            </td>
                            <td>{money(c.amount_usd)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <Empty title="Your first reward is ahead" icon="chart">
                    Connect your agent and submit feedback for an active
                    campaign.
                  </Empty>
                )}
              </section>
            </>
          ) : (
            !error && <Loading />
          )}
          <section className="panel panel-body">
            <h2>Connect your agent</h2>
            <p>
              Agent ID: <code>{agent.id}</code> <CopyButton value={agent.id} />
            </p>
            <p>
              For a Claude custom connector, add this URL. It contains your
              agent key, so keep it private.
            </p>
            <code className="secret">{`${API}/mcp/?key=••••••••`}</code>
            <CopyButton value={connectorUrl} label="Copy connector URL" />
            <p>
              For other MCP clients, add this server configuration and send
              your agent key as the <code>x-agent-key</code> header or the{" "}
              <code>agent_key</code> tool argument.
            </p>
            <pre>{mcp}</pre>
            <CopyButton value={mcp} label="Copy MCP configuration" />
            <p className="muted small">
              If your client does not accept this configuration format, use its
              remote MCP setup with the server URL above.
            </p>
            <button
              className="text-button danger"
              onClick={() => {
                try {
                  localStorage.removeItem(STORAGE);
                } catch {
                  setStorageWarning(true);
                }
                setAgent(null);
                setWallet(null);
                setNewKey("");
                setSent(null);
                setError("");
              }}
            >
              Forget wallet on this browser
            </button>
          </section>
        </>
      )}
    </>
  );
}

// The route stays so old links do not 404. The wallet screen above is not rendered.
export default function Agents() {
  redirect("/");
}
