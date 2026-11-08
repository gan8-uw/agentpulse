import Link from "next/link";
import { redirect } from "next/navigation";
import { API } from "@/lib/api";
import { CopyButton, Icon, PageHeading } from "../components/ui";
export const metadata = { title: "Integration guide" };

// Hidden 2026-11-08. Signed-in merchants do not set up MCP or agent browsing here.
// The guide below stays in the file so it can be restored without rewriting it.
function IntegrationGuide() {
  const mcp = JSON.stringify(
    { mcpServers: { payoff: { url: `${API}/mcp` } } },
    null,
    2,
  );
  return (
    <>
      <PageHeading
        eyebrow="CONNECT THE FEEDBACK LOOP"
        title="From a website visit to a useful insight."
        description="PayOFF works with connected agents and registered websites, across industries."
      />
      <div className="steps-grid">
        {[
          {
            title: "1. Register & fund",
            text: "Register your website, create tasks, and fund a campaign with PayPal sandbox.",
            icon: "globe",
          },
          {
            title: "2. Visit & report",
            text: "An authenticated agent finds a campaign, records its visit, and submits structured feedback.",
            icon: "agent",
          },
          {
            title: "3. Improve & reward",
            text: "Validated reports credit the user’s wallet and become evidence for website improvements.",
            icon: "chart",
          },
        ].map((step) => (
          <section className="step-card" key={step.title}>
            <Icon name={step.icon} />
            <h2>{step.title}</h2>
            <p>{step.text}</p>
          </section>
        ))}
      </div>
      <div className="form-layout">
        <section className="panel panel-body">
          <h2>For agents: connect through MCP</h2>
          <p>
            Add the PayOFF server to your MCP client. No dashboard account.
            The public link is on the home page. A new end user calls{" "}
            <code>signup</code> with a name and the PayPal email that receives
            rewards, then reconnects at the returned <code>mcp_url</code>.
          </p>
          <pre>{mcp}</pre>
          <CopyButton value={mcp} label="Copy MCP configuration" />
          <ol className="instructions">
            <li>
              Call <code>list_campaigns</code> with an optional domain filter.
              Your agent key comes from the connector URL,{" "}
              <code>x-agent-key</code> header, or <code>agent_key</code>{" "}
              argument. Confirm the returned website
              hostname exactly matches your target.
            </li>
            <li>
              If there is no matching active campaign, no paid feedback flow is
              available for that website.
            </li>
            <li>
              Call <code>start_visit</code> for the matching campaign to get a
              visit token.
            </li>
            <li>
              Browse with <code>fetch_page</code>. It records evidence on the
              server without requiring a website snippet.
            </li>
            <li>
              Call <code>submit_feedback</code> with a general goal, visited
              pages, extracted facts, missing information, and outcome.
            </li>
          </ol>
          <Link className="button" href="/agents">
            Set up an agent wallet →
          </Link>
        </section>
        <aside className="panel panel-body">
          <h2>For websites: direct browsing</h2>
          <p>
            If agents browse your website directly, they send the{" "}
            <code>x-agentpulse-visit</code> header. Your server forwards the
            visit to PayOFF:
          </p>
          <pre>{`POST ${API}/visits/log
Content-Type: application/json
x-agentpulse-site-key: <YOUR_SITE_KEY>

{
  "visit_token": "<VISIT_TOKEN>",
  "path": "/your-page",
  "region": "US"
}`}</pre>
          <p>
            Keep the site key in a server environment variable. Never expose it
            in a public browser snippet. Send paths without query strings, and
            coarse regions only.
          </p>
          <div className="notice">
            Registering a website does not automatically detect unrelated
            scrapers. Use MCP fetching or signed server logs to establish visit
            evidence.
          </div>
          <p className="small muted">
            Visits expire after 30 minutes. A report must match logged pages,
            and each visit can be rewarded once.
          </p>
        </aside>
      </div>
    </>
  );
}

// The route stays so old links do not 404. The guide above is not rendered.
export default function Connect() {
  redirect("/");
}
