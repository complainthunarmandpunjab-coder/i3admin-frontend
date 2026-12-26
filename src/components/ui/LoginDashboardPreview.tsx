import React, { useState, useEffect } from 'react';
import {
  LayoutGrid,
  FileSpreadsheet,
  FileCheck2,
  CreditCard,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  ArrowUpRight,
  Globe2,
  Users,
  Bell,
  Pause,
  Play
} from 'lucide-react';

type PreviewTabKey = 'overview' | 'pipeline' | 'visa' | 'finance';

interface ShowcaseTab {
  key: PreviewTabKey;
  label: string;
  tagline: string;
  icon: React.ReactNode;
}

const SHOWCASE_TABS: ShowcaseTab[] = [
  {
    key: 'overview',
    label: 'Executive Overview',
    tagline: '360° real-time admissions & conversion pulse',
    icon: <LayoutGrid className="w-3.5 h-3.5" />
  },
  {
    key: 'pipeline',
    label: 'Smart Lead Routing',
    tagline: 'Google Sheets & Meta Ads auto-assigned to consultants',
    icon: <FileSpreadsheet className="w-3.5 h-3.5" />
  },
  {
    key: 'visa',
    label: 'Admissions & Visa',
    tagline: 'Offer letters, CAS tracking & digital consent PDFs',
    icon: <FileCheck2 className="w-3.5 h-3.5" />
  },
  {
    key: 'finance',
    label: 'Finance & Slips',
    tagline: 'Fee installments, receipts & automated 6 PM reporting',
    icon: <CreditCard className="w-3.5 h-3.5" />
  }
];

const DUMMY_PIPELINE = [
  { name: 'Zara Tariq', dest: 'United Kingdom', tag: 'Google Sheet', stage: 'Hot Lead', color: 'bg-rose-500/15 text-rose-300 border-rose-400/30' },
  { name: 'Hamza Sheikh', dest: 'Germany', tag: 'Meta Ads', stage: 'Qualified', color: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30' },
  { name: 'Ayesha Malik', dest: 'France', tag: 'Website', stage: 'Counseling', color: 'bg-sky-500/15 text-sky-300 border-sky-400/30' }
];

const DUMMY_APPLICATIONS = [
  { code: 'APP-2026-084', student: 'Usman Farooq', uni: 'University of Hertfordshire • UK', stage: 'Unconditional Offer', pct: 88 },
  { code: 'APP-2026-091', student: 'Hira Siddiqui', uni: 'SRH Berlin University • Germany', stage: 'Visa Approved', pct: 100 },
  { code: 'APP-2026-103', student: 'Saad Mehmood', uni: 'Dublin Business School • Ireland', stage: 'CAS Processing', pct: 72 }
];

const DUMMY_LEDGER = [
  { student: 'Usman Farooq', ref: 'REC-88412', amount: 'PKR 150,000', status: 'PAID' },
  { student: 'Hira Siddiqui', ref: 'REC-88419', amount: 'PKR 120,000', status: 'PARTIAL' },
  { student: 'Noor Fatima', ref: 'REC-88425', amount: 'PKR 160,000', status: 'PAID' }
];

export const LoginDashboardPreview: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SHOWCASE_TABS.length);
    }, 3800);
    return () => clearInterval(timer);
  }, [isPaused]);

  const activeTab = SHOWCASE_TABS[activeIndex];

  return (
    <div
      className="relative w-full select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Ambient Marketing Glow */}
      <div className="pointer-events-none absolute -inset-4 rounded-[32px] bg-gradient-to-tr from-sky-500/20 via-indigo-500/15 to-amber-400/20 blur-2xl opacity-80" />

      {/* Top Marketing Copy */}
      <div className="relative mb-4 flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-[11px] font-medium mb-2">
            <Sparkles className="w-3 h-3 text-amber-500" />
            Next-Gen Study Abroad CRM
          </span>
          <h2 className="text-xl xl:text-2xl font-semibold tracking-tight text-slate-900 leading-snug">
            Admissions, Visas &amp; Finance —{' '}
            <span className="bg-gradient-to-r from-indigo-600 via-sky-600 to-cyan-500 bg-clip-text text-transparent">
              All in One Command Center
            </span>
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setIsPaused((p) => !p)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-medium shadow-sm transition-colors cursor-pointer"
        >
          {isPaused ? <Play className="w-3 h-3 text-emerald-400" /> : <Pause className="w-3 h-3 text-sky-400" />}
          <span>{isPaused ? 'Resume Tour' : 'Auto Showcase'}</span>
        </button>
      </div>

      {/* Uplevel Dark-Glass SaaS CRM Mockup Frame */}
      <div className="relative rounded-[24px] bg-[#0B1224] text-slate-100 border border-slate-700/70 shadow-[0_30px_80px_rgba(15,23,42,0.28)] overflow-hidden">
        {/* Top Window Chrome + Floating Live Activity Pill */}
        <div className="px-5 py-3 bg-white/[0.03] border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400/90" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/90" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/90" />
            <span className="ml-2 text-[11px] text-slate-400 font-normal">
              crm.i3globaleducation.com
            </span>
          </div>

          <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-[10px] text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            <span>Live Pipeline Sync • 2026 Intake</span>
          </div>
        </div>

        {/* Sleek Top Navigation Pill Tabs */}
        <div className="px-5 pt-3.5 pb-2 border-b border-white/[0.07] flex items-center gap-1.5 overflow-x-auto">
          {SHOWCASE_TABS.map((tab, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-medium shadow-lg shadow-sky-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main Interactive Showcase Canvas */}
        <div className="p-5 min-h-[370px] flex flex-col justify-between">
          <div key={activeTab.key} className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {/* Active Tab Subtitle Bar */}
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-white">{activeTab.label}</h3>
                <p className="text-[11px] text-slate-400">{activeTab.tagline}</p>
              </div>
              <span className="text-[10px] px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-sky-300 font-mono">
                Sample View
              </span>
            </div>

            {/* 1. OVERVIEW */}
            {activeTab.key === 'overview' && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Monthly Leads</span>
                      <Users className="w-3.5 h-3.5 text-sky-400" />
                    </div>
                    <div className="text-xl font-semibold text-white mt-1">1,480</div>
                    <div className="text-[10px] text-emerald-400 flex items-center gap-0.5 mt-1">
                      <ArrowUpRight className="w-3 h-3" /> +24.8% vs last month
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>University Offers</span>
                      <Globe2 className="w-3.5 h-3.5 text-indigo-400" />
                    </div>
                    <div className="text-xl font-semibold text-white mt-1">312</div>
                    <div className="text-[10px] text-sky-300 mt-1">UK • EU • Canada</div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/15 to-teal-500/5 border border-emerald-400/25">
                    <div className="flex items-center justify-between text-[11px] text-emerald-300">
                      <span>Visa Approval</span>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    </div>
                    <div className="text-xl font-semibold text-white mt-1">97.2%</div>
                    <div className="text-[10px] text-emerald-300/80 mt-1">Verified Outcomes</div>
                  </div>
                </div>

                {/* Smooth SVG Area Growth Chart */}
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
                      Enrollment &amp; Revenue Velocity
                    </span>
                    <span className="text-[10px] text-slate-400">Q3 – Q4 2026</span>
                  </div>
                  <svg viewBox="0 0 500 115" className="w-full h-28 overflow-visible">
                    <defs>
                      <linearGradient id="crmAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0,95 C60,82 110,88 170,62 C230,36 280,55 340,28 C400,10 450,18 500,6 L500,115 L0,115 Z"
                      fill="url(#crmAreaGrad)"
                    />
                    <path
                      d="M0,95 C60,82 110,88 170,62 C230,36 280,55 340,28 C400,10 450,18 500,6"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    {[
                      { cx: 170, cy: 62 },
                      { cx: 340, cy: 28 },
                      { cx: 500, cy: 6 }
                    ].map((pt, i) => (
                      <circle key={i} cx={pt.cx} cy={pt.cy} r="4" fill="#0B1224" stroke="#38bdf8" strokeWidth="2.5" />
                    ))}
                  </svg>
                </div>
              </div>
            )}

            {/* 2. SMART LEAD ROUTING */}
            {activeTab.key === 'pipeline' && (
              <div className="space-y-2.5">
                <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-400/25 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-sky-200">
                    <Bell className="w-4 h-4 text-sky-400 animate-bounce" />
                    <span>Auto-Routing Active: Google Form &amp; Meta leads route to consultants in &lt;2s</span>
                  </div>
                </div>
                <div className="space-y-2">
                  {DUMMY_PIPELINE.map((item) => (
                    <div
                      key={item.name}
                      className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-medium text-white">{item.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Destination: {item.dest} • Source: {item.tag}
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] border ${item.color}`}>
                        {item.stage}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. ADMISSIONS & VISA */}
            {activeTab.key === 'visa' && (
              <div className="space-y-2.5">
                {DUMMY_APPLICATIONS.map((app) => (
                  <div key={app.code} className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-mono text-sky-300 mr-2">{app.code}</span>
                        <span className="text-xs font-medium text-white">{app.student}</span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                        {app.stage}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">{app.uni}</div>
                    <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 rounded-full transition-all duration-700"
                        style={{ width: `${app.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 4. FINANCE & SLIPS */}
            {activeTab.key === 'finance' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/25">
                    <div className="text-[10px] text-emerald-300 uppercase tracking-wider">Fee Collected</div>
                    <div className="text-lg font-semibold text-white font-mono mt-0.5">PKR 2,840,000</div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/25">
                    <div className="text-[10px] text-amber-300 uppercase tracking-wider">Automated Reports</div>
                    <div className="text-sm font-medium text-white mt-1">Daily 6:00 PM Executive Summary</div>
                  </div>
                </div>
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 divide-y divide-white/[0.07]">
                  {DUMMY_LEDGER.map((row) => (
                    <div key={row.ref} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-medium text-white">{row.student}</div>
                        <div className="text-[10px] font-mono text-slate-400">{row.ref}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-slate-200">{row.amount}</div>
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded-full ${
                            row.status === 'PAID'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {row.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Progress & Dots */}
          <div className="pt-3 mt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
            <span>Interactive CRM Preview • Click tabs to explore</span>
            <div className="flex items-center gap-1.5">
              {SHOWCASE_TABS.map((t, i) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveIndex(i)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    i === activeIndex ? 'w-6 bg-sky-400' : 'w-1.5 bg-white/20 hover:bg-white/40'
                  }`}
                  aria-label={`Show ${t.label}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
