"use client";
import Link from "next/link";
import { domain, money } from "@/lib/api";
import type { Campaign } from "@/lib/types";
import { plural } from "@/lib/format";
import { Badge, Icon } from "./ui";
export function CampaignTable({
  campaigns,
  sites = {},
}: {
  campaigns: Campaign[];
  sites?: Record<string, string>;
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Campaign</th>
            <th>Website</th>
            <th>Status</th>
            <th>Reward pool</th>
            <th>Per report</th>
            <th>
              <span className="sr-only">Open</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {campaigns.map((c) => (
            <tr key={c.id}>
              <td>
                <Link
                  className="table-title"
                  href={`/campaigns/${c.id}?site_id=${encodeURIComponent(c.site_id)}`}
                >
                  {c.tasks[0] || "Website feedback"}
                </Link>
                <span className="table-subtitle">
                  {c.tasks.length > 1 ? `+${plural(c.tasks.length - 1, "more task")} · ` : ""}
                  {c.id}
                </span>
              </td>
              <td>{sites[c.site_id] ? domain(sites[c.site_id]) : c.site_id}</td>
              <td>
                <Badge value={c.status} />
              </td>
              <td>{money(c.balance_usd)}</td>
              <td>{money(c.reward_usd)}</td>
              <td>
                <Link
                  className="table-open"
                  aria-label={`Open campaign ${c.id}`}
                  href={`/campaigns/${c.id}?site_id=${encodeURIComponent(c.site_id)}`}
                >
                  <Icon name="arrow" size={16} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
