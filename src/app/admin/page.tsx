"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarHeart,
  CheckCircle2,
  Database,
  IndianRupee,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { StickyRail } from "@/components/shared/StickyRail";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { formatDateTimeIST, hoursRemaining } from "@/lib/utils";

interface AdminPayload {
  metrics: {
    northStarDatesPerWeek: number;
    ratio: {
      city: string;
      womenCount: number;
      menCount: number;
      effectiveWomenPct: number;
      minThresholdPct: number;
      waitlistActive: boolean;
    };
    showUpRatePct: number;
    tableFillPct: number;
    bookedSeats: number;
    totalSeats: number;
    revenueINR: number;
    openReports: number;
    verificationPct: number;
    totalMatches: number;
    persistenceMode: string;
  };
  reports: Array<{
    id: string;
    reporterName: string;
    reportedName: string;
    category: string;
    details: string;
    status: "open" | "acknowledged" | "resolved";
    created_at: string;
  }>;
  recentDrops: Array<{
    id: string;
    label: string;
    triggered_by: string;
    pair_count: number;
    blocking_pairs: number;
    created_at: string;
  }>;
  settings: { simulate_ratio_gate_below_40: boolean };
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [data, setData] = React.useState<AdminPayload | null>(null);
  const [denied, setDenied] = React.useState(false);
  const [runningDrop, setRunningDrop] = React.useState(false);
  const [resetting, setResetting] = React.useState(false);

  const load = React.useCallback(async () => {
    const res = await fetch("/api/admin/metrics", { cache: "no-store" });
    if (res.status === 403 || res.status === 401) {
      setDenied(true);
      return;
    }
    if (res.ok) setData(await res.json());
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  async function runDrop() {
    setRunningDrop(true);
    try {
      const res = await fetch("/api/admin/run-drop", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      showToast(`${json.drop.label}: ${json.createdMatchesCount} stable pairs generated.`, "success");
      await load();
    } finally {
      setRunningDrop(false);
    }
  }

  async function toggleRatio(checked: boolean) {
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ simulate_ratio_gate_below_40: checked }),
    });
    if (res.ok) {
      showToast(checked ? "Ratio gate active (<40% women)." : "Ratio gate restored to live pool.", "info");
      await load();
    }
  }

  async function updateReport(reportId: string, status: "acknowledged" | "resolved") {
    const res = await fetch("/api/admin/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, status }),
    });
    if (res.ok) {
      showToast(`Report marked ${status}`, "success");
      await load();
    }
  }

  async function handleReset() {
    setResetting(true);
    try {
      const res = await fetch("/api/admin/reset", { method: "POST" });
      if (res.ok) {
        showToast("Seeded state restored.", "success");
        await load();
      }
    } finally {
      setResetting(false);
    }
  }

  if (denied) {
    return (
      <div className="min-h-screen mesh-canvas flex items-center justify-center p-6">
        <Card className="max-w-md p-8 text-center space-y-4">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#C85A32]" />
          <h1 className="font-editorial text-2xl font-semibold text-[#1C1613]">
            Operations Console Restricted
          </h1>
          <p className="text-xs text-[#685E56]">
            Sign in with an administrator account to access Trust &amp; Safety metrics and Drop controls.
          </p>
          <Button onClick={() => router.push("/login")} className="btn-gradient-primary text-white">
            Sign in as Admin
          </Button>
        </Card>
      </div>
    );
  }

  if (!data) {
    return <div className="min-h-screen mesh-canvas p-8" />;
  }

  const m = data.metrics;

  return (
    <div className="min-h-screen w-full mesh-canvas">
      <div className="mx-auto flex w-full max-w-[1600px] min-h-screen flex-col lg:flex-row lg:items-start">
        {/* Compact Sticky Mobile Header (phones/tablets only) */}
        <header className="lg:hidden sticky top-0 z-30 border-b border-[#E6DBCC] glass-panel px-3.5 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Link
                href="/"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#E6DBCC] bg-white text-[#685E56]"
                aria-label="Back to Home"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div className="min-w-0">
                <h1 className="font-editorial text-base font-semibold leading-tight text-[#1C1613] truncate">
                  Ops Console
                </h1>
                <p className="text-[10px] text-[#275840] truncate">
                  {m.persistenceMode === "supabase_hybrid" ? "Supabase Cloud" : "Local Store"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Button variant="outline" size="sm" onClick={handleReset} disabled={resetting} className="px-2.5" title="Reset Seed Data">
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" className="btn-gradient-primary text-white px-3" onClick={runDrop} disabled={runningDrop}>
                <Play className="h-3.5 w-3.5" />
                {runningDrop ? "…" : "Drop"}
              </Button>
            </div>
          </div>
          <nav className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 text-[11px] font-semibold">
            <a href="#kpis" className="shrink-0 rounded-full border border-[#E6DBCC] bg-white px-3 py-1 text-[#1C1613]">
              KPIs
            </a>
            <a href="#ratio-gate" className="shrink-0 rounded-full border border-[#E6DBCC] bg-white px-3 py-1 text-[#1C1613]">
              Ratio Gate
            </a>
            <a href="#drops" className="shrink-0 rounded-full border border-[#E6DBCC] bg-white px-3 py-1 text-[#1C1613]">
              Drops
            </a>
            <a href="#safety-queue" className="shrink-0 rounded-full border border-[#E6DBCC] bg-white px-3 py-1 text-[#1C1613]">
              Safety ({m.openReports})
            </a>
          </nav>
        </header>

        {/* Left Sticky Control Rail (Desktop only — unchanged) */}
        <aside className="hidden lg:block lg:w-64 xl:w-72 shrink-0">
          <StickyRail
            topOffset={0}
            bottomOffset={0}
            className="flex flex-col gap-5 glass-panel border-b lg:border-b-0 lg:border-r border-[#E6DBCC] lg:rounded-br-3xl p-5"
          >
            <div className="space-y-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DBCC] bg-white px-3 py-1.5 text-xs font-medium text-[#685E56] hover:text-[#1C1613]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Home
              </Link>
              <div>
                <h1 className="font-editorial text-xl font-semibold leading-tight text-[#1C1613]">
                  Operations &amp; Trust Console
                </h1>
                <p className="mt-1 text-[11px] text-[#685E56] flex items-center gap-1.5">
                  <Database className="h-3.5 w-3.5 text-[#275840] shrink-0" />
                  {m.persistenceMode === "supabase_hybrid"
                    ? "Supabase Cloud Hybrid"
                    : "Local Persistent Store"}
                </p>
              </div>
            </div>

            <nav className="hidden lg:flex flex-col gap-1 text-xs font-medium text-[#685E56]">
              <a href="#kpis" className="rounded-xl px-3 py-2 hover:bg-[#F4ECE1] hover:text-[#1C1613]">
                North-Star &amp; KPIs
              </a>
              <a href="#ratio-gate" className="rounded-xl px-3 py-2 hover:bg-[#F4ECE1] hover:text-[#1C1613]">
                Ratio-Gated Waitlist
              </a>
              <a href="#drops" className="rounded-xl px-3 py-2 hover:bg-[#F4ECE1] hover:text-[#1C1613]">
                Drop History
              </a>
              <a href="#safety-queue" className="rounded-xl px-3 py-2 hover:bg-[#F4ECE1] hover:text-[#1C1613]">
                IT Rules 2021 Queue ({m.openReports})
              </a>
            </nav>

            <div className="flex flex-col gap-2 border-t border-[#E6DBCC] pt-4">
              <Button size="sm" className="btn-gradient-primary text-white w-full" onClick={runDrop} disabled={runningDrop}>
                <Play className="h-3.5 w-3.5" />
                {runningDrop ? "Running…" : "Trigger Weekly Drop"}
              </Button>
              <Button variant="outline" size="sm" className="w-full" onClick={handleReset} disabled={resetting}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Seed Data
              </Button>
            </div>
          </StickyRail>
        </aside>

        {/* Right Scrollable Operations Content */}
        <main className="flex-1 min-w-0 min-h-screen px-5 py-6 pb-16 sm:px-8 space-y-6 animate-fade-up">
        <section id="kpis" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 scroll-mt-6">
          <Card className="p-6 mesh-hero-dark border-0 text-white">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E9B85B]">North-Star Metric</p>
            <p className="mt-2 flex items-center gap-2 font-editorial text-4xl font-semibold">
              <CalendarHeart className="h-7 w-7 text-[#E9B85B]" />
              {m.northStarDatesPerWeek}
            </p>
            <p className="mt-1 text-xs text-white/75">Confirmed &amp; completed dates</p>
          </Card>

          <Card className="p-6">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#275840]">Gender Balance</p>
            <p className="mt-2 flex items-center gap-2 font-editorial text-4xl font-semibold text-[#1C1613]">
              <Users className="h-7 w-7 text-[#275840]" />
              {m.ratio.effectiveWomenPct}%
            </p>
            <p className="mt-1 text-xs text-[#685E56]">{m.ratio.womenCount}W / {m.ratio.menCount}M verified active</p>
          </Card>

          <Card className="p-6">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C85A32]">Sachet Revenue</p>
            <p className="mt-2 flex items-center gap-1 font-editorial text-4xl font-semibold text-[#1C1613]">
              <IndianRupee className="h-6 w-6 text-[#C85A32]" />
              {m.revenueINR.toLocaleString("en-IN")}
            </p>
            <p className="mt-1 text-xs text-[#685E56]">Date Passes + Table Tickets</p>
          </Card>

          <Card className="p-6">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#685E56]">Show-Up Rate</p>
            <p className="mt-2 flex items-center gap-2 font-editorial text-4xl font-semibold text-[#1C1613]">
              <ShieldCheck className="h-7 w-7 text-[#275840]" />
              {m.showUpRatePct}%
            </p>
            <p className="mt-1 text-xs text-[#685E56]">{m.tableFillPct}% table fill ({m.bookedSeats}/{m.totalSeats} seats)</p>
          </Card>
        </section>

        <Card id="ratio-gate" className="p-6 flex flex-wrap items-center justify-between gap-4 scroll-mt-6">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-editorial text-lg font-semibold text-[#1C1613]">
                Ratio-Gated Waitlist ({m.ratio.city})
              </h2>
              <Badge tone={m.ratio.waitlistActive ? "amber" : "sage"}>
                {m.ratio.waitlistActive ? "WAITLIST ACTIVE (<40%)" : "OPEN (≥40%)"}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-[#685E56]">
              Controls whether new male applicants enter the balanced queue automatically.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 rounded-xl border border-[#E6DBCC] bg-[#FAF6F0] px-4 py-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={data.settings.simulate_ratio_gate_below_40}
              onChange={(e) => toggleRatio(e.target.checked)}
              className="h-4 w-4 accent-[#C85A32]"
            />
            Enforce Waitlist Mode (&lt;40%)
          </label>
        </Card>

        <div className="grid gap-6 xl:grid-cols-12">
          <Card id="drops" className="xl:col-span-6 p-6 scroll-mt-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-editorial text-lg font-semibold text-[#1C1613]">Gale–Shapley Drop History</h2>
              <Badge tone="neutral">{m.totalMatches} pairs</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6DBCC] text-[#685E56]">
                    <th className="py-2 pr-2 font-medium">Drop</th>
                    <th className="py-2 pr-2 font-medium">Pairs</th>
                    <th className="py-2 pr-2 font-medium">Stability</th>
                    <th className="py-2 font-medium">Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentDrops.map((d) => (
                    <tr key={d.id} className="border-b border-[#E6DBCC]/50">
                      <td className="py-2.5 pr-2 font-semibold text-[#1C1613]">{d.label}</td>
                      <td className="py-2.5 pr-2">{d.pair_count}</td>
                      <td className="py-2.5 pr-2">
                        <Badge tone="sage">{d.blocking_pairs} blocking</Badge>
                      </td>
                      <td className="py-2.5 text-[#685E56]">{formatDateTimeIST(d.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card id="safety-queue" className="xl:col-span-6 p-6 scroll-mt-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-editorial text-lg font-semibold text-[#1C1613] flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#A22D21]" />
                IT Rules 2021 Safety Queue
              </h2>
              <Badge tone={m.openReports > 0 ? "danger" : "sage"}>{m.openReports} open</Badge>
            </div>
            <div className="space-y-3">
              {data.reports.map((r) => {
                const deadline = new Date(new Date(r.created_at).getTime() + 86400000).toISOString();
                return (
                  <div key={r.id} className="rounded-2xl border border-[#E6DBCC] bg-[#FAF6F0] p-4 text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge tone={r.status === "resolved" ? "sage" : r.status === "acknowledged" ? "amber" : "danger"}>
                          {r.status.toUpperCase()}
                        </Badge>
                        <span className="font-semibold text-[#1C1613]">{r.category.replace("_", " ")}</span>
                      </div>
                      {r.status === "open" && (
                        <span className="text-[10px] font-semibold text-[#A22D21]">
                          {hoursRemaining(deadline)}h left (24h SLA)
                        </span>
                      )}
                    </div>
                    <p className="text-[#1C1613]">{r.details}</p>
                    <p className="text-[11px] text-[#685E56]">
                      {r.reporterName} → {r.reportedName}
                    </p>
                    <div className="flex gap-2">
                      {r.status === "open" && (
                        <Button size="sm" variant="outline" onClick={() => updateReport(r.id, "acknowledged")}>
                          Acknowledge
                        </Button>
                      )}
                      {r.status !== "resolved" && (
                        <Button size="sm" variant="sage" onClick={() => updateReport(r.id, "resolved")}>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Resolve
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </main>
      </div>
    </div>
  );
}
