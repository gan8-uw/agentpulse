export type Site = { id: string; url: string; verify_token: string };
export type Company = { id: string; email: string; name: string; created_at: string };
export type RegisteredSite = Site & { api_key: string };
export type Campaign = {
  id: string;
  site_id: string;
  budget_usd: number;
  balance_usd: number;
  reward_usd: number;
  tasks: string[];
  status: "draft" | "active" | "exhausted";
  paypal_capture_id?: string;
};
export type Report = {
  id: string;
  goal: string;
  outcome: "success" | "partial" | "fail";
  pages_visited: string[];
  data_extracted: Record<string, unknown>;
  missing_or_unclear: string[];
  notes?: string;
  region?: string;
  accepted: boolean;
  reason: string;
  judge_status: string;
  judge_score?: number;
  created_at: string;
};
export type Insights = {
  summary: string;
  source: "llm" | "rules";
  refreshing?: boolean;
  fixes: { title: string; detail: string; count: number; evidence: string[] }[];
  stats: {
    reports: number;
    success_rate: number;
    outcomes: Record<string, number>;
    top_queries: string[];
    most_missing: [string, number][];
    by_goal: Record<
      string,
      { at: string; outcome: string; report_id: string }[]
    >;
    regions: Record<string, number>;
  };
};
export type Agent = { id: string; api_key: string };
export type Payout = {
  id: string;
  amount_usd: number;
  batch_id?: string;
  status: string;
  created_at: string;
};
export type Wallet = {
  balance_usd: number;
  lifetime_earned_usd: number;
  credits: {
    id: string;
    report_id: string;
    amount_usd: number;
    created_at: string;
  }[];
  payouts: Payout[];
};
