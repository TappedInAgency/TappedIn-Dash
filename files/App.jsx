import { useState, useMemo } from "react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import data from "./data.json";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const sd  = (a, b) => (!b || b === 0) ? null : a / b;
const fmt$ = (v, dec = 0) =>
  v == null ? "—" : "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
const fmtPct = (v) => v == null ? "—" : (v * 100).toFixed(1) + "%";
const fmtK   = (v) => v >= 1000 ? (v / 1000).toFixed(1) + "k" : String(v);

const PLATFORM_COLORS = {
  TikTok:    "#f87171",
  Instagram: "#fb923c",
  Reddit:    "#a78bfa",
  "Twitter/X": "#60a5fa",
  YouTube:   "#34d399",
};

const MODEL_COLORS = ["#818cf8", "#6ee7b7", "#fbbf24", "#f87171", "#a78bfa"];

// ─── Shared UI ───────────────────────────────────────────────────────────────

function PageShell({ children, activeTab, setActiveTab }) {
  const TABS = [
    { id: "overview",  label: "Overview" },
    { id: "models",    label: "Models" },
    { id: "chatters",  label: "Chatters" },
    { id: "traffic",   label: "Traffic" },
    { id: "outreach",  label: "Outreach" },
  ];
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#e8e6e0]">
      {/* Top bar */}
      <header className="border-b border-white/[0.06] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
            <span className="mono text-indigo-400 text-xs font-medium">A</span>
          </div>
          <span className="mono text-sm text-white/50 tracking-widest uppercase">Agency OS</span>
        </div>
        <div className="mono text-xs text-white/25">{data.meta.period}</div>
      </header>

      {/* Nav */}
      <nav className="border-b border-white/[0.06] px-6 flex gap-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`mono text-xs tracking-wide py-3 px-4 border-b-2 transition-all ${
              activeTab === t.id
                ? "border-indigo-400 text-indigo-300"
                : "border-transparent text-white/30 hover:text-white/60"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main className="p-6 max-w-[1400px] mx-auto">{children}</main>
    </div>
  );
}

function KPI({ label, value, sub, accent = false }) {
  return (
    <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-5">
      <div className="mono text-[11px] tracking-widest text-white/30 uppercase mb-2">{label}</div>
      <div className={`text-2xl font-semibold tabular ${accent ? "text-indigo-300" : "text-white/90"}`}>{value}</div>
      {sub && <div className="mono text-[11px] text-white/25 mt-1">{sub}</div>}
    </div>
  );
}

function Section({ title, children, action }) {
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="mono text-[11px] tracking-widest uppercase text-white/40">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

function Card({ children, className = "" }) {
  return (
    <div className={`bg-white/[0.03] border border-white/[0.06] rounded-xl ${className}`}>
      {children}
    </div>
  );
}

function Badge({ children, variant = "default" }) {
  const styles = {
    default:  "bg-white/[0.06] text-white/40",
    green:    "bg-emerald-500/10 text-emerald-400",
    red:      "bg-red-500/10 text-red-400",
    amber:    "bg-amber-500/10 text-amber-400",
    indigo:   "bg-indigo-500/10 text-indigo-400",
    blue:     "bg-blue-500/10 text-blue-400",
  };
  return (
    <span className={`mono text-[10px] font-medium px-2 py-0.5 rounded-full uppercase tracking-wide ${styles[variant]}`}>
      {children}
    </span>
  );
}

function TierBadge({ score }) {
  if (score >= 90) return <Badge variant="green">S</Badge>;
  if (score >= 75) return <Badge variant="blue">A</Badge>;
  if (score >= 55) return <Badge variant="amber">B</Badge>;
  return <Badge variant="red">C</Badge>;
}

function StatusBadge({ status }) {
  if (status === "active") return <Badge variant="green">active</Badge>;
  if (status === "paused") return <Badge variant="amber">paused</Badge>;
  return <Badge>{status}</Badge>;
}

function DeltaChip({ current, previous }) {
  if (!previous) return null;
  const pct = ((current - previous) / previous) * 100;
  const up  = pct >= 0;
  return (
    <span className={`mono text-[11px] font-medium ${up ? "text-emerald-400" : "text-red-400"}`}>
      {up ? "▲" : "▼"} {Math.abs(pct).toFixed(1)}%
    </span>
  );
}

function Sparkline({ values, color = "#818cf8", width = 60, height = 20 }) {
  if (!values || values.length < 2) return null;
  const min = Math.min(...values), max = Math.max(...values);
  const rng = max - min || 1;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * (width - 4) + 2;
    const y = height - 2 - ((v - min) / rng) * (height - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  const up = values[values.length - 1] >= values[values.length - 2];
  const c  = color === "auto" ? (up ? "#34d399" : "#f87171") : color;
  return (
    <svg width={width} height={height}>
      <polyline points={pts} fill="none" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts.split(" ").at(-1).split(",")[0]} cy={pts.split(" ").at(-1).split(",")[1]} r="2.5" fill={c} />
    </svg>
  );
}

// Custom tooltip for charts
function ChartTooltip({ active, payload, label, prefix = "$" }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#111] border border-white/10 rounded-lg px-3 py-2 mono text-xs">
      <div className="text-white/40 mb-1">{label}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-white/60">{p.name}</span>
          <span className="text-white ml-1">{prefix}{Number(p.value).toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Computed data ────────────────────────────────────────────────────────────

function useComputedData() {
  return useMemo(() => {
    const { models, model_metrics, chatters, chatter_sessions, chatter_weekly,
            traffic_logs, traffic_weekly, outreach_logs, meta } = data;

    // Model computed
    const modelData = models.map((m) => {
      const mx = model_metrics.find((x) => x.model_id === m.id) || {};
      const arpu    = sd(mx.gross_revenue, mx.active_subs);
      const rebill  = sd(mx.rebill_count, mx.rebill_attempts);
      const ppvCvr  = sd(mx.ppv_purchased, mx.ppv_sent);
      const growth  = (mx.new_subs || 0) - (mx.expired_subs || 0);
      const growthPct = mx.prev_revenue ? sd(mx.gross_revenue - mx.prev_revenue, mx.prev_revenue) : 0;
      const norm = (v, b) => Math.min((v || 0) / b, 1.5);
      const raw  =
        norm(arpu,  25) * 0.35 +
        norm(rebill, 0.80) * 0.30 +
        norm(ppvCvr, 0.25) * 0.20 +
        norm(Math.max(growth, 0), 30) * 0.15;
      const score = Math.min(Math.round(raw * 100), 100);
      return { ...m, ...mx, arpu, rebill, ppvCvr, growth, growthPct, score };
    });

    // Chatter computed
    const chatterData = chatter_sessions.map((s) => {
      const info = chatters.find((c) => c.id === s.chatter_id) || {};
      const rph        = sd(s.revenue, s.hours);
      const ppvBuyRate = sd(s.ppv_purchased, s.ppv_opened);
      const ppvOpenRate= sd(s.ppv_opened, s.ppv_sent);
      const spendConv  = sd(s.new_spenders, s.msgs_recv);
      const history    = chatter_weekly.filter((w) => w.chatter_id === s.chatter_id).map((w) => w.rph);
      const prevRph    = history.length >= 2 ? history[history.length - 2] : null;
      const payEst     = info.pay_type === "revenue_share"
        ? s.revenue * (info.pay_value / 100)
        : s.hours * info.pay_value;
      return { ...info, ...s, rph, ppvBuyRate, ppvOpenRate, spendConv, history, prevRph, payEst };
    });

    // Traffic aggregated by platform
    const platMap = {};
    traffic_logs.forEach((t) => {
      if (!platMap[t.platform]) platMap[t.platform] = { platform: t.platform, clicks: 0, visits: 0, new_subs: 0, revenue: 0, ad_spend: 0, sources: [] };
      platMap[t.platform].clicks   += t.clicks;
      platMap[t.platform].visits   += t.visits || 0;
      platMap[t.platform].new_subs += t.new_subs;
      platMap[t.platform].revenue  += t.revenue;
      platMap[t.platform].ad_spend += t.ad_spend || 0;
      platMap[t.platform].sources.push(t);
    });
    const platformData = Object.values(platMap).map((p) => ({
      ...p,
      clickToSub:  sd(p.new_subs, p.clicks),
      revPerClick: sd(p.revenue, p.clicks),
      revPerSub:   sd(p.revenue, p.new_subs),
      roas:        p.ad_spend > 0 ? sd(p.revenue, p.ad_spend) : null,
    })).sort((a, b) => b.revenue - a.revenue);

    // Outreach computed
    const outreachData = outreach_logs.map((o) => {
      const info = chatters.find((c) => c.id === o.chatter_id) || {};
      return {
        ...o,
        chatter_name: info.name || "—",
        replyRate:  sd(o.replies, o.dms),
        leadRate:   sd(o.leads, o.replies),
        closeRate:  sd(o.closes, o.leads),
        fullFunnel: sd(o.closes, o.dms),
        revPerDm:   sd(o.revenue, o.dms),
        revPerClose:sd(o.revenue, o.closes),
      };
    });

    // Totals
    const totalRevenue = modelData.reduce((s, m) => s + (m.gross_revenue || 0), 0);
    const totalAgency  = modelData.reduce((s, m) => s + (m.gross_revenue || 0) * (m.agency_split / 100), 0);
    const totalSubs    = modelData.reduce((s, m) => s + (m.active_subs || 0), 0);

    return { modelData, chatterData, platformData, outreachData, totalRevenue, totalAgency, totalSubs, chatters, meta };
  }, []);
}

// ─── Overview Page ────────────────────────────────────────────────────────────

function Overview({ d }) {
  const { modelData, chatterData, platformData, totalRevenue, totalAgency, totalSubs, meta } = d;
  const avgRPH    = chatterData.reduce((s, c) => s + (c.rph || 0), 0) / chatterData.length;
  const topModel  = [...modelData].sort((a, b) => b.gross_revenue - a.gross_revenue)[0];
  const topChatter= [...chatterData].sort((a, b) => (b.rph || 0) - (a.rph || 0))[0];

  // Revenue breakdown for stacked bar
  const revenueBreakdown = modelData.map((m, i) => ({
    name: m.name,
    Subs: m.sub_revenue || 0,
    PPV:  m.ppv_revenue || 0,
    Tips: m.tips_revenue || 0,
  }));

  return (
    <div>
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <KPI label="Gross revenue"      value={fmt$(totalRevenue)}  sub="+12.4% vs last period" accent />
        <KPI label="Agency revenue"     value={fmt$(totalAgency)}   sub="25% avg split" />
        <KPI label="Active subscribers" value={totalSubs.toLocaleString()} sub="+83 net new" />
        <KPI label="Avg chatter RPH"    value={fmt$(avgRPH, 2)} sub={`benchmark ${fmt$(meta.benchmarks.rph, 0)}/hr`} />
      </div>

      {/* Revenue trend + breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        <Card className="lg:col-span-2 p-5">
          <div className="mono text-[11px] text-white/30 uppercase tracking-widest mb-4">Weekly revenue trend</div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={data.revenue_weekly} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <defs>
                {Object.keys(MODEL_COLORS).map((k, i) => (
                  <linearGradient key={i} id={`g${i}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={MODEL_COLORS[i]} stopOpacity={0.15} />
                    <stop offset="95%" stopColor={MODEL_COLORS[i]} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
              <XAxis dataKey="week" tick={{ fill: "#ffffff30", fontSize: 10, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#ffffff30", fontSize: 10, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<ChartTooltip />} />
              {["Aria","Nova","Jade","Skye","Luna"].map((name, i) => (
                <Area key={name} type="monotone" dataKey={name} stroke={MODEL_COLORS[i]} strokeWidth={1.5} fill={`url(#g${i})`} dot={false} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5">
          <div className="mono text-[11px] text-white/30 uppercase tracking-widest mb-4">Revenue mix</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={revenueBreakdown} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
              <XAxis dataKey="name" tick={{ fill: "#ffffff30", fontSize: 10, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#ffffff30", fontSize: 10, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="Subs" stackId="a" fill="#818cf8" radius={[0,0,0,0]} />
              <Bar dataKey="PPV"  stackId="a" fill="#6ee7b7" radius={[0,0,0,0]} />
              <Bar dataKey="Tips" stackId="a" fill="#fbbf24" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-3 mt-3 justify-center">
            {[["Subs","#818cf8"],["PPV","#6ee7b7"],["Tips","#fbbf24"]].map(([l,c])=>(
              <div key={l} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-sm" style={{background:c}} />
                <span className="mono text-[10px] text-white/30">{l}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Top model + chatter spotlights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <Card className="p-5 border-indigo-500/20">
          <div className="mono text-[11px] text-white/30 uppercase tracking-widest mb-4">Top model</div>
          <div className="flex items-start justify-between">
            <div>
              <div className="text-lg font-semibold text-white mb-1">{topModel.name}</div>
              <div className="mono text-xs text-white/30 mb-3">{topModel.platform} · {topModel.niche}</div>
              <div className="grid grid-cols-2 gap-x-8 gap-y-2">
                <div><div className="mono text-[10px] text-white/25 uppercase">Revenue</div><div className="tabular font-medium text-indigo-300">{fmt$(topModel.gross_revenue)}</div></div>
                <div><div className="mono text-[10px] text-white/25 uppercase">Subs</div><div className="tabular font-medium text-white/70">{topModel.active_subs}</div></div>
                <div><div className="mono text-[10px] text-white/25 uppercase">ARPU</div><div className="tabular font-medium text-white/70">{fmt$(topModel.arpu, 2)}</div></div>
                <div><div className="mono text-[10px] text-white/25 uppercase">Rebill</div><div className="tabular font-medium text-white/70">{fmtPct(topModel.rebill)}</div></div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <TierBadge score={topModel.score} />
              <div className="mono text-[11px] text-white/30">Score {topModel.score}/100</div>
            </div>
          </div>
        </Card>

        <Card className="p-5 border-emerald-500/20">
          <div className="mono text-[11px] text-white/30 uppercase tracking-widest mb-4">Top chatter</div>
          <div className="flex items-start justify-between">
            <div>
              <div className="text-lg font-semibold text-white mb-1">{topChatter.name}</div>
              <div className="mono text-xs text-white/30 mb-3">{topChatter.shift} shift · {topChatter.timezone}</div>
              <div className="grid grid-cols-2 gap-x-8 gap-y-2">
                <div><div className="mono text-[10px] text-white/25 uppercase">RPH</div><div className="tabular font-medium text-emerald-300">{fmt$(topChatter.rph, 2)}</div></div>
                <div><div className="mono text-[10px] text-white/25 uppercase">Revenue</div><div className="tabular font-medium text-white/70">{fmt$(topChatter.revenue)}</div></div>
                <div><div className="mono text-[10px] text-white/25 uppercase">PPV buy</div><div className="tabular font-medium text-white/70">{fmtPct(topChatter.ppvBuyRate)}</div></div>
                <div><div className="mono text-[10px] text-white/25 uppercase">Upsells</div><div className="tabular font-medium text-white/70">{topChatter.upsells}</div></div>
              </div>
            </div>
            <Sparkline values={topChatter.history} color="auto" width={72} height={28} />
          </div>
        </Card>
      </div>

      {/* Quick tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section title="Models ranked by revenue">
          <Card>
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/[0.05]">
                  {["#","Model","Revenue","Subs","Tier"].map((h) => (
                    <th key={h} className={`mono text-[10px] uppercase tracking-widest text-white/25 px-4 py-3 ${h==="#"||h==="Model"?"text-left":"text-right"}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...modelData].sort((a,b) => b.gross_revenue - a.gross_revenue).map((m, i) => (
                  <tr key={m.id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                    <td className="mono text-[11px] text-white/20 px-4 py-3">{i+1}</td>
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-white/80">{m.name}</div>
                      <div className="mono text-[10px] text-white/25">{m.niche}</div>
                    </td>
                    <td className="mono text-[11px] text-white/60 tabular text-right px-4 py-3">{fmt$(m.gross_revenue)}</td>
                    <td className="mono text-[11px] text-white/40 tabular text-right px-4 py-3">{m.active_subs}</td>
                    <td className="text-right px-4 py-3"><TierBadge score={m.score} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </Section>

        <Section title="Traffic by platform">
          <Card>
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/[0.05]">
                  {["Platform","Revenue","Clicks","Conv.","Rev/click"].map((h) => (
                    <th key={h} className={`mono text-[10px] uppercase tracking-widest text-white/25 px-4 py-3 ${h==="Platform"?"text-left":"text-right"}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {platformData.map((p) => (
                  <tr key={p.platform} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ background: PLATFORM_COLORS[p.platform] || "#888" }} />
                        <span className="text-sm text-white/70">{p.platform}</span>
                      </div>
                    </td>
                    <td className="mono text-[11px] text-white/60 tabular text-right px-4 py-3">{fmt$(p.revenue)}</td>
                    <td className="mono text-[11px] text-white/40 tabular text-right px-4 py-3">{fmtK(p.clicks)}</td>
                    <td className="mono text-[11px] tabular text-right px-4 py-3">
                      <span className={p.clickToSub >= 0.015 ? "text-emerald-400" : "text-red-400"}>
                        {fmtPct(p.clickToSub)}
                      </span>
                    </td>
                    <td className="mono text-[11px] tabular text-right px-4 py-3">
                      <span className={p.revPerClick >= 0.65 ? "text-emerald-400" : "text-amber-400"}>
                        {fmt$(p.revPerClick, 2)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </Section>
      </div>
    </div>
  );
}

// ─── Models Page ──────────────────────────────────────────────────────────────

function Models({ d }) {
  const { modelData } = d;
  const [expanded, setExpanded] = useState(null);
  const sorted = [...modelData].sort((a, b) => b.gross_revenue - a.gross_revenue);

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <KPI label="Total models"    value={modelData.length}                                           sub={`${modelData.filter(m=>m.status==="active").length} active`} />
        <KPI label="Best ARPU"       value={fmt$([...modelData].sort((a,b)=>(b.arpu||0)-(a.arpu||0))[0]?.arpu, 2)} sub={[...modelData].sort((a,b)=>(b.arpu||0)-(a.arpu||0))[0]?.name} accent />
        <KPI label="Best rebill"     value={fmtPct([...modelData].sort((a,b)=>(b.rebill||0)-(a.rebill||0))[0]?.rebill)} sub={[...modelData].sort((a,b)=>(b.rebill||0)-(a.rebill||0))[0]?.name} />
        <KPI label="Best PPV conv."  value={fmtPct([...modelData].sort((a,b)=>(b.ppvCvr||0)-(a.ppvCvr||0))[0]?.ppvCvr)} sub={[...modelData].sort((a,b)=>(b.ppvCvr||0)-(a.ppvCvr||0))[0]?.name} />
      </div>

      <Section title="Model performance table">
        <Card>
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/[0.05]">
                {["Model","Status","Revenue","Subs","ARPU","Rebill","PPV conv.","Δ Subs","Score"].map((h) => (
                  <th key={h} className={`mono text-[10px] uppercase tracking-widest text-white/25 px-4 py-3 ${["Model","Status"].includes(h)?"text-left":"text-right"}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((m) => (
                <>
                  <tr
                    key={m.id}
                    className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors cursor-pointer"
                    onClick={() => setExpanded(expanded === m.id ? null : m.id)}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center flex-shrink-0">
                          <span className="mono text-[10px] text-indigo-400">{m.avatar_initials}</span>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-white/80">{m.name}</div>
                          <div className="mono text-[10px] text-white/25">{m.niche}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={m.status} /></td>
                    <td className="mono text-[11px] text-white/70 tabular text-right px-4 py-3 font-medium">{fmt$(m.gross_revenue)}</td>
                    <td className="mono text-[11px] text-white/40 tabular text-right px-4 py-3">{m.active_subs}</td>
                    <td className="mono text-[11px] text-white/60 tabular text-right px-4 py-3">{fmt$(m.arpu, 2)}</td>
                    <td className="mono text-[11px] tabular text-right px-4 py-3">
                      <span className={(m.rebill||0) >= 0.80 ? "text-emerald-400" : "text-red-400"}>{fmtPct(m.rebill)}</span>
                    </td>
                    <td className="mono text-[11px] tabular text-right px-4 py-3">
                      <span className={(m.ppvCvr||0) >= 0.25 ? "text-emerald-400" : "text-amber-400"}>{fmtPct(m.ppvCvr)}</span>
                    </td>
                    <td className="mono text-[11px] tabular text-right px-4 py-3">
                      <span className={m.growth >= 0 ? "text-emerald-400" : "text-red-400"}>{m.growth >= 0 ? "+" : ""}{m.growth}</span>
                    </td>
                    <td className="text-right px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <span className="mono text-[11px] text-white/40">{m.score}</span>
                        <TierBadge score={m.score} />
                      </div>
                    </td>
                  </tr>

                  {expanded === m.id && (
                    <tr key={`${m.id}-exp`} className="bg-white/[0.01]">
                      <td colSpan={9} className="px-6 py-4">
                        <div className="grid grid-cols-4 gap-4">
                          {[
                            { label:"Sub revenue",  value: fmt$(m.sub_revenue) },
                            { label:"PPV revenue",  value: fmt$(m.ppv_revenue) },
                            { label:"Tips revenue", value: fmt$(m.tips_revenue) },
                            { label:"MoM growth",   value: fmtPct(m.growthPct) },
                            { label:"PPV sent",     value: m.ppv_sent },
                            { label:"PPV purchased",value: m.ppv_purchased },
                            { label:"Rebills",      value: `${m.rebill_count}/${m.rebill_attempts}` },
                            { label:"Agency rev.",  value: fmt$(m.gross_revenue * m.agency_split / 100) },
                          ].map(({ label, value }) => (
                            <div key={label} className="bg-white/[0.03] rounded-lg p-3 border border-white/[0.05]">
                              <div className="mono text-[10px] text-white/25 uppercase mb-1">{label}</div>
                              <div className="mono text-sm text-white/60">{value}</div>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-2 border-t border-white/[0.03]">
            <span className="mono text-[10px] text-white/20">Click a row to expand. Green = above benchmark, Red = below.</span>
          </div>
        </Card>
      </Section>
    </div>
  );
}

// ─── Chatters Page ────────────────────────────────────────────────────────────

function Chatters({ d }) {
  const { chatterData, meta } = d;
  const sorted = [...chatterData].sort((a, b) => (b.rph || 0) - (a.rph || 0));
  const topId  = sorted[0]?.id;
  const botId  = sorted[sorted.length - 1]?.id;
  const maxRPH = Math.max(...sorted.map((c) => c.rph || 0));
  const totalRev = chatterData.reduce((s, c) => s + c.revenue, 0);
  const totalHrs = chatterData.reduce((s, c) => s + c.hours, 0);

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <KPI label="Active chatters"   value={chatterData.length}                       sub="Across 3 shifts" />
        <KPI label="Avg RPH"           value={fmt$(sd(totalRev, totalHrs), 2)}          sub={`benchmark ${fmt$(meta.benchmarks.rph, 0)}/hr`} accent />
        <KPI label="Total hours"       value={totalHrs + " hrs"}                        sub="This period" />
        <KPI label="Revenue generated" value={fmt$(totalRev)}                           sub="By chatter team" />
      </div>

      {/* Top / bottom spotlight */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {[
          { c: sorted[0],              label: "Top performer",    borderCls: "border-emerald-500/20", valCls: "text-emerald-300" },
          { c: sorted[sorted.length-1], label: "Needs attention", borderCls: "border-red-500/20",     valCls: "text-red-400"     },
        ].map(({ c, label, borderCls, valCls }) => c && (
          <Card key={c.id} className={`p-5 ${borderCls}`}>
            <div className="flex items-start justify-between mb-4">
              <Badge variant={label === "Top performer" ? "green" : "red"}>{label}</Badge>
              <Sparkline values={c.history} color="auto" width={72} height={24} />
            </div>
            <div className="text-lg font-semibold text-white mb-1">{c.name}</div>
            <div className="mono text-xs text-white/30 mb-4 capitalize">{c.shift} · {c.timezone}</div>
            <div className="grid grid-cols-3 gap-4">
              <div><div className="mono text-[10px] text-white/25 uppercase mb-1">RPH</div><div className={`tabular font-semibold ${valCls}`}>{fmt$(c.rph, 2)}</div></div>
              <div><div className="mono text-[10px] text-white/25 uppercase mb-1">Revenue</div><div className="tabular font-medium text-white/60">{fmt$(c.revenue)}</div></div>
              <div><div className="mono text-[10px] text-white/25 uppercase mb-1">PPV buy</div><div className="tabular font-medium text-white/60">{fmtPct(c.ppvBuyRate)}</div></div>
            </div>
          </Card>
        ))}
      </div>

      {/* Leaderboard table */}
      <Section title="Chatter leaderboard — ranked by RPH">
        <Card>
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/[0.05]">
                {["#","Chatter","RPH","WoW","4-wk trend","Revenue","Hours","PPV buy","Spend conv.","Pay est."].map((h) => (
                  <th key={h} className={`mono text-[10px] uppercase tracking-widest text-white/25 px-3 py-3 ${["#","Chatter"].includes(h)?"text-left":"text-right"}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((c, i) => {
                const isTop = c.id === topId;
                const isBot = c.id === botId;
                const above = (c.rph || 0) >= meta.benchmarks.rph;
                return (
                  <tr key={c.id} className={`border-b border-white/[0.03] transition-colors ${isTop ? "bg-emerald-500/[0.03]" : isBot ? "bg-red-500/[0.03]" : "hover:bg-white/[0.02]"}`}>
                    <td className="mono text-[11px] text-white/20 px-3 py-3">{i+1}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white/80">{c.name}</span>
                        {isTop && <Badge variant="green">Top</Badge>}
                        {isBot && <Badge variant="red">Low</Badge>}
                        <span className="mono text-[10px] text-white/20 capitalize">{c.shift}</span>
                      </div>
                    </td>
                    <td className="mono text-[11px] tabular text-right px-3 py-3 font-semibold">
                      <span className={above ? "text-white/80" : "text-red-400"}>{fmt$(c.rph, 2)}</span>
                    </td>
                    <td className="text-right px-3 py-3">
                      <DeltaChip current={c.rph} previous={c.prevRph} />
                    </td>
                    <td className="text-right px-3 py-3">
                      <div className="flex justify-end">
                        <Sparkline values={c.history} color="auto" width={60} height={20} />
                      </div>
                    </td>
                    <td className="mono text-[11px] text-white/50 tabular text-right px-3 py-3">{fmt$(c.revenue)}</td>
                    <td className="mono text-[11px] text-white/30 tabular text-right px-3 py-3">{c.hours}h</td>
                    <td className="mono text-[11px] tabular text-right px-3 py-3">
                      <span className={(c.ppvBuyRate||0) >= 0.35 ? "text-emerald-400" : "text-amber-400"}>{fmtPct(c.ppvBuyRate)}</span>
                    </td>
                    <td className="mono text-[11px] tabular text-right px-3 py-3">
                      <span className={(c.spendConv||0) >= 0.03 ? "text-emerald-400" : "text-amber-400"}>{fmtPct(c.spendConv)}</span>
                    </td>
                    <td className="mono text-[11px] text-white/50 tabular text-right px-3 py-3">{fmt$(c.payEst)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </Section>

      {/* RPH bar chart */}
      <Section title="RPH vs benchmark">
        <Card className="p-5">
          <div className="space-y-3">
            {sorted.map((c) => {
              const above = (c.rph || 0) >= meta.benchmarks.rph;
              const w = Math.round(((c.rph || 0) / maxRPH) * 100);
              const benchW = Math.round((meta.benchmarks.rph / maxRPH) * 100);
              return (
                <div key={c.id}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="mono text-[11px] text-white/40">{c.name}</span>
                    <span className={`mono text-[11px] font-medium tabular ${above ? "text-white/60" : "text-red-400"}`}>{fmt$(c.rph, 2)}</span>
                  </div>
                  <div className="relative h-1.5 bg-white/[0.06] rounded-full">
                    <div
                      className="absolute inset-y-0 left-0 rounded-full transition-all"
                      style={{ width: `${w}%`, background: above ? "#818cf8" : "#f87171" }}
                    />
                    <div className="absolute inset-y-0 w-px bg-white/30" style={{ left: `${benchW}%` }} />
                  </div>
                </div>
              );
            })}
            <div className="flex items-center gap-2 pt-1">
              <div className="w-3 h-px bg-white/30" />
              <span className="mono text-[10px] text-white/25">Benchmark ${meta.benchmarks.rph}/hr</span>
            </div>
          </div>
        </Card>
      </Section>
    </div>
  );
}

// ─── Traffic Page ─────────────────────────────────────────────────────────────

function Traffic({ d }) {
  const { platformData, meta } = d;
  const totClicks = platformData.reduce((s, p) => s + p.clicks, 0);
  const totSubs   = platformData.reduce((s, p) => s + p.new_subs, 0);
  const totRev    = platformData.reduce((s, p) => s + p.revenue, 0);

  // Score each platform: revPerClick 50% + CTS 30% + revenue 20%
  const maxRPC = Math.max(...platformData.map(p => p.revPerClick || 0)) || 1;
  const maxCTS = Math.max(...platformData.map(p => p.clickToSub  || 0)) || 1;
  const maxRev = Math.max(...platformData.map(p => p.revenue)) || 1;
  const withScore = platformData.map(p => ({
    ...p,
    score: Math.round(
      ((p.revPerClick||0)/maxRPC)*50 +
      ((p.clickToSub ||0)/maxCTS)*30 +
      (p.revenue/maxRev)*20
    ),
  })).sort((a, b) => b.score - a.score);

  // Weekly trend chart data
  const weeklyByPlatform = {};
  data.traffic_weekly.forEach((w) => {
    if (!weeklyByPlatform[w.platform]) weeklyByPlatform[w.platform] = [];
    weeklyByPlatform[w.platform].push(w);
  });

  const trendChartData = ["Wk 1","Wk 2","Wk 3","Wk 4"].map((wk) => {
    const row = { week: wk };
    Object.keys(weeklyByPlatform).forEach((p) => {
      const wData = weeklyByPlatform[p].find((x) => x.week === wk);
      row[p] = wData?.revenue || 0;
    });
    return row;
  });

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <KPI label="Total clicks"    value={totClicks.toLocaleString()}           sub="+18.2% vs last period" />
        <KPI label="Traffic revenue" value={fmt$(totRev)}                          sub="+12.8%" accent />
        <KPI label="Overall conv."   value={fmtPct(sd(totSubs, totClicks))}        sub={`benchmark ${(meta.benchmarks.click_to_sub*100).toFixed(1)}%`} />
        <KPI label="Rev/click"       value={fmt$(sd(totRev, totClicks), 2)}        sub={`benchmark ${fmt$(meta.benchmarks.rev_per_click, 2)}`} />
      </div>

      {/* Weekly revenue by platform */}
      <Section title="Weekly revenue by platform">
        <Card className="p-5">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={trendChartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
              <XAxis dataKey="week" tick={{ fill: "#ffffff30", fontSize: 10, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#ffffff30", fontSize: 10, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<ChartTooltip />} />
              {Object.keys(weeklyByPlatform).map((p) => (
                <Area key={p} type="monotone" dataKey={p} stroke={PLATFORM_COLORS[p] || "#888"} strokeWidth={1.5} fill="none" dot={false} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-3 justify-center flex-wrap">
            {Object.keys(weeklyByPlatform).map((p) => (
              <div key={p} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ background: PLATFORM_COLORS[p] || "#888" }} />
                <span className="mono text-[10px] text-white/30">{p}</span>
              </div>
            ))}
          </div>
        </Card>
      </Section>

      {/* Platform rankings */}
      <Section title="Platform rankings — composite score">
        <div className="space-y-2">
          {withScore.map((p, i) => {
            const aboveCTS = (p.clickToSub || 0) >= meta.benchmarks.click_to_sub;
            const aboveRPC = (p.revPerClick|| 0) >= meta.benchmarks.rev_per_click;
            const medals   = ["bg-amber-500/20 text-amber-300", "bg-white/10 text-white/40", "bg-orange-500/10 text-orange-400"];
            return (
              <Card key={p.platform} className="p-4">
                <div className="flex items-center gap-4 flex-wrap">
                  <div className={`mono text-[11px] font-medium px-2 py-1 rounded-lg ${medals[i] || "bg-white/[0.04] text-white/20"}`}>
                    #{i+1}
                  </div>
                  <div className="flex items-center gap-2 w-28">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: PLATFORM_COLORS[p.platform] || "#888" }} />
                    <span className="text-sm font-medium text-white/80">{p.platform}</span>
                  </div>
                  <div className="flex-1 min-w-[120px]">
                    <div className="flex justify-between items-center mb-1">
                      <span className="mono text-[10px] text-white/20">Revenue</span>
                      <span className="mono text-[11px] text-white/60 tabular">{fmt$(p.revenue)}</span>
                    </div>
                    <div className="h-1.5 bg-white/[0.06] rounded-full">
                      <div className="h-1.5 rounded-full" style={{ width:`${Math.round((p.revenue/maxRev)*100)}%`, background: PLATFORM_COLORS[p.platform] || "#818cf8" }} />
                    </div>
                  </div>
                  <div className="hidden md:flex items-center gap-6 flex-shrink-0">
                    <div className="text-center">
                      <div className="mono text-[10px] text-white/20 mb-0.5">Conv.</div>
                      <div className={`mono text-[11px] font-medium tabular ${aboveCTS?"text-emerald-400":"text-red-400"}`}>{fmtPct(p.clickToSub)}</div>
                    </div>
                    <div className="text-center">
                      <div className="mono text-[10px] text-white/20 mb-0.5">Rev/click</div>
                      <div className={`mono text-[11px] font-medium tabular ${aboveRPC?"text-emerald-400":"text-amber-400"}`}>{fmt$(p.revPerClick, 2)}</div>
                    </div>
                    <div className="text-center">
                      <div className="mono text-[10px] text-white/20 mb-0.5">Rev/sub</div>
                      <div className="mono text-[11px] font-medium tabular text-white/50">{fmt$(Math.round(p.revPerSub||0))}</div>
                    </div>
                    <div className="text-center">
                      <div className="mono text-[10px] text-white/20 mb-0.5">Score</div>
                      <div className="mono text-[11px] font-bold tabular text-indigo-400">{p.score}</div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </Section>

      {/* Full source table */}
      <Section title="All sources">
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-max">
              <thead>
                <tr className="border-b border-white/[0.05]">
                  {["Platform","Handle","Model","Clicks","New subs","Conv.","Revenue","Rev/click","Rev/sub","Ad spend","ROAS"].map((h) => (
                    <th key={h} className={`mono text-[10px] uppercase tracking-widest text-white/25 px-3 py-3 ${["Platform","Handle","Model"].includes(h)?"text-left":"text-right"}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...data.traffic_logs].sort((a,b) => b.revenue - a.revenue).map((t) => {
                  const model = data.models.find(m => m.id === t.model_id);
                  const ctr   = sd(t.new_subs, t.clicks);
                  const rps   = sd(t.revenue, t.new_subs);
                  return (
                    <tr key={t.id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ background: PLATFORM_COLORS[t.platform] || "#888" }} />
                          <span className="text-sm text-white/60">{t.platform}</span>
                        </div>
                      </td>
                      <td className="mono text-[11px] text-white/40 px-3 py-3">{t.handle}</td>
                      <td className="mono text-[11px] text-white/30 px-3 py-3">{model?.name}</td>
                      <td className="mono text-[11px] text-white/50 tabular text-right px-3 py-3">{t.clicks.toLocaleString()}</td>
                      <td className="mono text-[11px] text-white/50 tabular text-right px-3 py-3">{t.new_subs}</td>
                      <td className="mono text-[11px] tabular text-right px-3 py-3">
                        <span className={(ctr||0) >= meta.benchmarks.click_to_sub ? "text-emerald-400" : "text-red-400"}>{fmtPct(ctr)}</span>
                      </td>
                      <td className="mono text-[11px] text-white/70 tabular text-right px-3 py-3 font-medium">{fmt$(t.revenue)}</td>
                      <td className="mono text-[11px] tabular text-right px-3 py-3">
                        <span className={(sd(t.revenue,t.clicks)||0) >= meta.benchmarks.rev_per_click ? "text-emerald-400" : "text-amber-400"}>{fmt$(sd(t.revenue,t.clicks),2)}</span>
                      </td>
                      <td className="mono text-[11px] text-white/40 tabular text-right px-3 py-3">{fmt$(Math.round(rps||0))}</td>
                      <td className="mono text-[11px] text-white/30 tabular text-right px-3 py-3">{t.ad_spend > 0 ? fmt$(t.ad_spend) : "—"}</td>
                      <td className="mono text-[11px] text-white/50 tabular text-right px-3 py-3">{t.ad_spend > 0 ? (t.revenue/t.ad_spend).toFixed(1)+"×" : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </Section>
    </div>
  );
}

// ─── Outreach Page ────────────────────────────────────────────────────────────

function Outreach({ d }) {
  const { outreachData } = d;
  const totDms    = outreachData.reduce((s,o) => s + o.dms, 0);
  const totReplies= outreachData.reduce((s,o) => s + o.replies, 0);
  const totLeads  = outreachData.reduce((s,o) => s + o.leads, 0);
  const totCloses = outreachData.reduce((s,o) => s + o.closes, 0);
  const totRev    = outreachData.reduce((s,o) => s + o.revenue, 0);

  const typeLabel = { fan_recycling:"Fan recycling", expired_winback:"Expired winback", cold:"Cold" };
  const typeBadge = { fan_recycling:"indigo", expired_winback:"blue", cold:"default" };

  const funnelStages = [
    { label:"DMs sent", value:totDms },
    { label:"Replies",  value:totReplies, rate:sd(totReplies,totDms) },
    { label:"Leads",    value:totLeads,   rate:sd(totLeads,totReplies) },
    { label:"Closes",   value:totCloses,  rate:sd(totCloses,totLeads) },
    { label:"Revenue",  value:totRev,     isRevenue:true },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <KPI label="DMs sent"          value={totDms.toLocaleString()}         sub="+220 vs last period" />
        <KPI label="Full funnel close" value={fmtPct(sd(totCloses,totDms))}   sub="DM → paid sub" accent />
        <KPI label="Revenue from DMs"  value={fmt$(totRev)}                    sub="+$840" />
        <KPI label="Revenue per DM"    value={fmt$(sd(totRev,totDms),2)}       sub="End-to-end" />
      </div>

      {/* Funnel */}
      <Section title="Outreach funnel">
        <Card className="p-6">
          <div className="flex items-center gap-2 flex-wrap">
            {funnelStages.map((s, i) => (
              <>
                <div key={s.label} className="flex-1 min-w-[100px] bg-white/[0.04] border border-white/[0.06] rounded-xl p-4 text-center">
                  <div className="text-xl font-semibold text-white/80 tabular">
                    {s.isRevenue ? fmt$(s.value) : s.value.toLocaleString()}
                  </div>
                  <div className="mono text-[10px] text-white/25 mt-1 uppercase">{s.label}</div>
                  {s.rate != null && (
                    <div className="mono text-[11px] text-indigo-400 mt-1">{fmtPct(s.rate)}</div>
                  )}
                </div>
                {i < funnelStages.length - 1 && (
                  <div key={`arr-${i}`} className="mono text-white/15 text-lg flex-shrink-0">›</div>
                )}
              </>
            ))}
          </div>
        </Card>
      </Section>

      {/* Detailed table */}
      <Section title="Breakdown by chatter and type">
        <Card>
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/[0.05]">
                {["Chatter","Type","Platform","DMs","Reply %","Lead %","Close %","Full funnel","Rev/DM","Rev/close"].map((h) => (
                  <th key={h} className={`mono text-[10px] uppercase tracking-widest text-white/25 px-3 py-3 ${["Chatter","Type","Platform"].includes(h)?"text-left":"text-right"}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...outreachData].sort((a,b) => (b.revPerDm||0)-(a.revPerDm||0)).map((o) => (
                <tr key={o.id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                  <td className="px-3 py-3 text-sm font-medium text-white/70">{o.chatter_name}</td>
                  <td className="px-3 py-3"><Badge variant={typeBadge[o.type]}>{typeLabel[o.type]}</Badge></td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full" style={{ background: PLATFORM_COLORS[o.platform] || "#888" }} />
                      <span className="mono text-[11px] text-white/30">{o.platform}</span>
                    </div>
                  </td>
                  <td className="mono text-[11px] text-white/40 tabular text-right px-3 py-3">{o.dms}</td>
                  <td className="mono text-[11px] text-white/50 tabular text-right px-3 py-3">{fmtPct(o.replyRate)}</td>
                  <td className="mono text-[11px] text-white/50 tabular text-right px-3 py-3">{fmtPct(o.leadRate)}</td>
                  <td className="mono text-[11px] text-white/50 tabular text-right px-3 py-3">{fmtPct(o.closeRate)}</td>
                  <td className="mono text-[11px] text-indigo-400 tabular text-right px-3 py-3 font-medium">{fmtPct(o.fullFunnel)}</td>
                  <td className="mono text-[11px] text-white/60 tabular text-right px-3 py-3">{fmt$(o.revPerDm,2)}</td>
                  <td className="mono text-[11px] text-white/60 tabular text-right px-3 py-3">{fmt$(o.revPerClose,2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </Section>

      {/* Type breakdown */}
      <Section title="Performance by outreach type">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Object.entries(typeLabel).map(([type, label]) => {
            const rows    = outreachData.filter((o) => o.type === type);
            const dms     = rows.reduce((s,o) => s+o.dms, 0);
            const closes  = rows.reduce((s,o) => s+o.closes, 0);
            const rev     = rows.reduce((s,o) => s+o.revenue, 0);
            const rate    = sd(closes, dms);
            const rpdm    = sd(rev, dms);
            return (
              <Card key={type} className="p-5">
                <Badge variant={typeBadge[type]}>{label}</Badge>
                <div className="mt-4 space-y-3">
                  <div className="flex justify-between">
                    <span className="mono text-[10px] text-white/25 uppercase">DMs sent</span>
                    <span className="mono text-[11px] text-white/50 tabular">{dms.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="mono text-[10px] text-white/25 uppercase">Closes</span>
                    <span className="mono text-[11px] text-white/60 tabular">{closes}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="mono text-[10px] text-white/25 uppercase">Full funnel</span>
                    <span className="mono text-[11px] text-indigo-400 font-medium tabular">{fmtPct(rate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="mono text-[10px] text-white/25 uppercase">Revenue</span>
                    <span className="mono text-[11px] text-white/70 font-medium tabular">{fmt$(rev)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="mono text-[10px] text-white/25 uppercase">Rev/DM</span>
                    <span className="mono text-[11px] text-white/60 tabular">{fmt$(rpdm, 2)}</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </Section>
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [activeTab, setActiveTab] = useState("overview");
  const d = useComputedData();

  const pages = {
    overview: <Overview d={d} />,
    models:   <Models   d={d} />,
    chatters: <Chatters d={d} />,
    traffic:  <Traffic  d={d} />,
    outreach: <Outreach d={d} />,
  };

  return (
    <PageShell activeTab={activeTab} setActiveTab={setActiveTab}>
      {pages[activeTab]}
    </PageShell>
  );
}
