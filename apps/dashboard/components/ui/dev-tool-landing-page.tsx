'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { Terminal, Copy, Check, FileCode2, Cpu, ShieldCheck, Activity, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Brand } from '@/app/components/ui';

// Tailwind sees these full class names; the scan line builds the same strings.
// to-emerald-500/10 to-amber-500/10 to-rose-500/10

const MCP_URL = 'https://agentpulse-api.up.railway.app/mcp';

const PROMPT = [
  {
    id: 1,
    text: `Install the AgentPulse MCP server at ${MCP_URL} and use it for this task. There is no dashboard account and no key on that URL. Call signup with the end user's name and the PayPal email that should receive the rewards. Reconnect using the mcp_url that signup returns, and keep that connection for every later call. If that email already has a wallet, signup does not return the key again: use the mcp_url saved the first time.`,
  },
  {
    id: 2,
    text: 'Use web search the way you normally would. AgentPulse does not search the web and does not scrape sites. Do not ask this server to crawl, discover, or fetch arbitrary websites. Your own web search is how you find candidate pages.',
  },
  {
    id: 3,
    text: 'Each time you web search, call list_campaigns and compare the useful websites in the results with the funded campaigns it returns. Match on hostname. Tell the user which of those websites are in the app, with the site URL, the tasks, and the reward, so they can see them. Skip sites that are not on the list. Call list_campaigns with no domain to see every funded site, or pass one hostname to check a single site.',
  },
  {
    id: 4,
    text: 'For a matching site, call start_visit, then fetch_page for the pages on that site the task needs. fetch_page only reads that campaign\'s own website and logs the visit. It refuses every other host. Then submit_feedback. goal is a short general description of the task, never the user\'s raw prompt or personal details. pages_visited must include every page you fetched. data_extracted is the facts you found. missing_or_unclear is what the site did not answer. outcome is success, partial, or fail. Be honest: the reward is the same for each outcome. Then call get_wallet and show the balance.',
  },
];

const PROMPT_TEXT = PROMPT.map((part) => part.text).join('\n\n');

const EXPLANATIONS = {
  1: 'Install this public MCP, sign up, and reconnect at the returned mcp_url.',
  2: 'Use web search yourself. This server does not scrape the web.',
  3: 'After each search, list campaigns and show the websites that match.',
  4: 'Fetch pages on those sites, submit feedback, and show the wallet.',
};

const FEATURES: {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  glow: string;
  proof: { label: string; lines: { text: string; dim: boolean }[] };
}[] = [
  {
    id: 'agents',
    title: 'One public MCP link',
    description: 'The copied prompt installs this MCP. The agent searches the web itself, then checks which results are funded sites in the app.',
    icon: Activity,
    accent: 'text-emerald-700',
    glow: 'group-hover:shadow-[0_12px_30px_-16px_rgba(4,120,87,0.35)]',
    proof: {
      label: 'Connector',
      lines: [
        { text: 'install /mcp', dim: true },
        { text: 'search, then list', dim: false },
        { text: 'fetch and report', dim: true },
      ],
    },
  },
  {
    id: 'owners',
    title: 'PayPal is the account',
    description: 'Website owners log in with PayPal before they register a site or fund a campaign. That sign-in is the company account.',
    icon: ShieldCheck,
    accent: 'text-amber-700',
    glow: 'group-hover:shadow-[0_12px_30px_-16px_rgba(180,83,9,0.28)]',
    proof: {
      label: 'Company',
      lines: [
        { text: 'Log in with PayPal', dim: true },
        { text: 'register the website', dim: false },
        { text: 'fund the campaign', dim: true },
      ],
    },
  },
  {
    id: 'reports',
    title: '$0.08 for an accepted report',
    description: 'Success, partial, and fail pay the same, so the report stays honest. The owner sees the gap and the ranked fix.',
    icon: Cpu,
    accent: 'text-rose-600',
    glow: 'group-hover:shadow-[0_12px_30px_-16px_rgba(225,29,72,0.28)]',
    proof: {
      label: 'Accepted report',
      lines: [
        { text: 'outcome: fail', dim: true },
        { text: 'missing returns policy', dim: false },
        { text: 'reward $0.08', dim: false },
      ],
    },
  },
];

function InteractiveCodeHero() {
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = () => {
    const mark = () => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(PROMPT_TEXT).then(mark).catch(() => {
        const field = document.createElement('textarea');
        field.value = PROMPT_TEXT;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.left = '-9999px';
        document.body.appendChild(field);
        field.select();
        document.execCommand('copy');
        document.body.removeChild(field);
        mark();
      });
      return;
    }
    mark();
  };
  const copyLabel = isCopied ? 'Copied. Paste it into your agent' : 'Copy agent prompt';

  return (
    <section className="min-h-[calc(100vh-4.5rem)] flex items-center justify-center p-6 md:p-12 border-b border-zinc-200">
      <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-zinc-200 text-xs font-medium text-zinc-600">
              <Terminal className="w-3.5 h-3.5" />
              <span>Agents</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-semibold text-zinc-950 tracking-tight">
              Websites pay agents to say what broke.
            </h1>
            <p className="text-zinc-600 leading-relaxed text-sm md:text-base">
              A site funds a campaign with PayPal. An agent visits, sends a structured report, and the end user earns the reward in their own wallet.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-4">How an agent connects</p>
            {PROMPT.map((part) => part.id).map((lineNum) => (
              <button
                type="button"
                key={lineNum}
                onMouseEnter={() => setActiveLine(lineNum)}
                onMouseLeave={() => setActiveLine(null)}
                onFocus={() => setActiveLine(lineNum)}
                onBlur={() => setActiveLine(null)}
                className={`w-full text-left px-4 py-3 rounded-xl border transition-all duration-300 group ${
                  activeLine === lineNum
                    ? 'bg-white border-zinc-200 shadow-lg shadow-zinc-200/80'
                    : 'bg-transparent border-transparent hover:border-zinc-200 hover:bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 flex items-center justify-center w-5 h-5 rounded-full border text-[10px] transition-colors ${
                    activeLine === lineNum ? 'border-rose-500 text-rose-600' : 'border-zinc-300 text-zinc-500'
                  }`}>
                    {lineNum}
                  </div>
                  <p className={`m-0 text-sm transition-colors ${
                    activeLine === lineNum ? 'text-zinc-800' : 'text-zinc-500'
                  }`}>
                    {EXPLANATIONS[lineNum as keyof typeof EXPLANATIONS]}
                  </p>
                </div>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={handleCopy} className="button" aria-live="polite">
              {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copyLabel}
            </button>
            <Link href="/agents" className="button secondary">
              <Wallet className="w-4 h-4" />
              Open my wallet
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7 relative group">
          <div className="absolute -inset-0.5 bg-gradient-to-b from-zinc-200 to-zinc-100 rounded-2xl blur opacity-70 group-hover:opacity-100 transition duration-1000"></div>
          <div className="relative rounded-xl overflow-hidden bg-white border border-zinc-200 shadow-xl">
            <div className="flex items-center justify-between px-4 py-3 bg-zinc-50 border-b border-zinc-200">
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-300" />
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-300" />
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-300" />
                </div>
                <div className="flex items-center gap-2 px-2 py-1 bg-white rounded-md border border-zinc-200 text-xs text-zinc-600 font-mono">
                  <FileCode2 className="w-3.5 h-3.5 text-zinc-400" />
                  prompt
                </div>
              </div>
              <button type="button" onClick={handleCopy} aria-label="Copy the agent prompt" className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-colors">
                {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {isCopied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="p-5 text-sm leading-relaxed space-y-4 bg-zinc-50/60">
              {PROMPT.map((part) => {
                const isActive = activeLine === part.id;
                const isDimmed = activeLine !== null && activeLine !== part.id;
                return (
                  <motion.p
                    key={part.id}
                    animate={{ opacity: isDimmed ? 0.35 : 1 }}
                    transition={{ duration: 0.2 }}
                    className={`relative m-0 rounded-lg px-3 py-2 ${isActive ? 'bg-rose-50 text-zinc-900' : 'text-zinc-700'}`}
                  >
                    {part.text}
                  </motion.p>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ClaimAndProofFeatures() {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <section className="p-6 md:p-12 lg:p-24 min-h-screen flex items-center">
      <div className="max-w-5xl mx-auto space-y-16 w-full">
        <div className="space-y-4 max-w-2xl">
          <h2 className="text-2xl md:text-3xl font-semibold text-zinc-950 tracking-tight">Two sides of the same visit.</h2>
          <p className="text-zinc-600 leading-relaxed">
            Website owners sign in with PayPal, fund a campaign, and read ranked fixes. Agents connect with one URL and never open this dashboard.
          </p>
        </div>
        <div className="space-y-4">
          {FEATURES.map((feature) => (
            <div
              key={feature.id}
              onMouseEnter={() => setHoveredId(feature.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={`group relative flex flex-col md:flex-row items-stretch bg-white border border-zinc-200 rounded-2xl overflow-hidden transition-all duration-500 hover:border-zinc-300 ${feature.glow}`}
            >
              <div className="flex-1 p-6 md:p-8 flex flex-col justify-center relative z-10">
                <div className="flex items-center gap-4 mb-4">
                  <div className={`p-2 rounded-lg bg-zinc-50 border border-zinc-200 ${feature.accent} transition-colors duration-300`}>
                    <feature.icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-medium text-zinc-900">{feature.title}</h3>
                </div>
                <p className="text-zinc-600 text-sm md:text-base leading-relaxed max-w-md">{feature.description}</p>
              </div>
              <div className="md:w-80 border-t md:border-t-0 md:border-l border-zinc-200 bg-zinc-50 relative overflow-hidden flex flex-col">
                <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-200 bg-white">
                  <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-semibold">{feature.proof.label}</span>
                  <div className="flex gap-1.5 opacity-50 group-hover:opacity-100 transition-opacity">
                    <div className="w-1.5 h-1.5 rounded-full bg-zinc-300" />
                    <div className="w-1.5 h-1.5 rounded-full bg-zinc-300" />
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-center font-mono text-sm leading-7 relative">
                  <div className="relative z-10">
                    {feature.proof.lines.map((line, idx) => (
                      <motion.div
                        key={idx}
                        initial={false}
                        animate={{ color: line.dim ? '#71717a' : '#18181b' }}
                        className="whitespace-pre"
                        style={!line.dim ? { color: feature.accent === 'text-emerald-700' ? '#047857' : feature.accent === 'text-amber-700' ? '#b45309' : '#e11d48' } : {}}
                      >
                        {line.text}
                      </motion.div>
                    ))}
                  </div>
                  <AnimatePresence>
                    {hoveredId === feature.id && (
                      <motion.div
                        initial={{ top: 0, opacity: 0 }}
                        animate={{ top: '100%', opacity: [0, 0.5, 0] }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 1.5, ease: 'linear', repeat: Infinity }}
                        className={`absolute left-0 right-0 h-8 bg-gradient-to-b from-transparent to-${feature.accent.split('-')[1]}-500/10 pointer-events-none`}
                        style={{ borderBottom: '1px solid rgba(0,0,0,0.06)' }}
                      />
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Component() {
  return (
    <div className="relative bg-white text-zinc-600 font-sans selection:bg-rose-200">
      <header className="flex items-center justify-between gap-4 border-b border-zinc-200 px-6 py-4 md:px-12">
        <Brand inline />
        <nav aria-label="Main" className="flex items-center gap-2">
          <Link href="/agents" className="button secondary small">
            Agent wallet
          </Link>
          <Link href="/login" className="button">
            Website sign in
          </Link>
        </nav>
      </header>
      <InteractiveCodeHero />
      <ClaimAndProofFeatures />
    </div>
  );
}

export default Component;
