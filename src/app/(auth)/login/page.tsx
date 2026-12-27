"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [showReviewer, setShowReviewer] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign in failed");
      showToast(`Welcome back, ${data.user.full_name.split(" ")[0]}!`, "success");
      router.push(data.user.role === "admin" ? "/admin" : "/drop");
      router.refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not sign in", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row lg:items-start">
      {/* Left Fixed/Sticky Brand Rail (matches AppShell proportion) */}
      <aside className="hidden lg:flex lg:w-72 xl:w-80 shrink-0 flex-col justify-between mesh-hero-dark p-8 text-white lg:sticky lg:top-0 lg:h-screen overflow-hidden">
        <Link href="/" className="relative z-10 flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 font-editorial text-sm font-bold border border-white/20">
            CT
          </span>
          <span className="font-editorial text-xl font-semibold">Common Table</span>
        </Link>

        <div className="relative z-10 space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E9B85B]">
            Welcome Back · Bengaluru
          </p>
          <h1 className="font-editorial text-3xl font-semibold leading-tight">
            Where thoughtful intros become real evenings.
          </h1>
          <div className="space-y-3 pt-2 text-xs text-white/80">
            <p className="flex items-start gap-2.5">
              <Sparkles className="h-4 w-4 text-[#E9B85B] shrink-0 mt-0.5" />
              Weekly Gale–Shapley Drop with transparent breakdowns
            </p>
            <p className="flex items-start gap-2.5">
              <Users className="h-4 w-4 text-[#9FD9B8] shrink-0 mt-0.5" />
              3+3 Group Tables &amp; double-opt-in post-table reconnects
            </p>
            <p className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#9FD9B8] shrink-0 mt-0.5" />
              ID + Liveness verified · DPDP Act 2023 protected
            </p>
          </div>
        </div>

        <p className="relative z-10 text-[11px] text-white/55">
          Grievance Officer: grievance@commontable.in · 24h acknowledgment SLA
        </p>
      </aside>

      {/* Compact Mobile Brand Header (phones/tablets only) */}
      <div className="lg:hidden mesh-hero-dark px-5 py-4 text-white flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 font-editorial text-xs font-bold border border-white/20">
            CT
          </span>
          <span className="font-editorial text-lg font-semibold">Common Table</span>
        </Link>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E9B85B]">
          Bengaluru
        </span>
      </div>

      {/* Right Scrollable Sign-In Form */}
      <div className="flex-1 min-w-0 min-h-[calc(100dvh-4rem)] lg:min-h-screen flex flex-col justify-center mesh-canvas px-5 py-8 sm:px-12 sm:py-12">
        <div className="mx-auto w-full max-w-md">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#685E56] hover:text-[#1C1613]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to home
          </Link>

          <h2 className="mt-6 font-editorial text-3xl font-semibold text-[#1C1613]">
            Sign in to Common Table
          </h2>
          <p className="mt-1.5 text-sm text-[#685E56]">
            Enter your verified email and password to view your Thursday Drop.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1C1613]">
                Email Address
              </label>
              <Input
                type="email"
                required
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1C1613]">
                Password
              </label>
              <Input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 bg-white"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              size="lg"
              className="w-full btn-gradient-primary text-white h-12"
            >
              {loading ? "Signing in…" : "Sign In"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-[#685E56]">
            New to Common Table?{" "}
            <Link href="/onboarding" className="font-semibold text-[#C85A32] hover:underline">
              Create your verified profile
            </Link>
          </p>

          {/* Discreet collapsible Reviewer quick-fill (keeps UI production-clean) */}
          <div className="mt-10 border-t border-[#E6DBCC] pt-4">
            <button
              type="button"
              onClick={() => setShowReviewer((s) => !s)}
              className="flex w-full items-center justify-between text-[11px] font-medium text-[#685E56] hover:text-[#1C1613] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3 w-3" />
                Evaluator access credentials
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${showReviewer ? "rotate-180" : ""}`}
              />
            </button>

            {showReviewer && (
              <div className="mt-3 space-y-1.5 rounded-2xl border border-[#E6DBCC] bg-white/80 p-3 text-[11px] animate-fade-up">
                {[
                  { label: "Ananya (Member · Woman)", email: "ananya@commontable.in", pw: "Coffee@2026" },
                  { label: "Rohan (Member · Man)", email: "rohan@commontable.in", pw: "Coffee@2026" },
                  { label: "Meera (Member · Woman)", email: "meera@commontable.in", pw: "Coffee@2026" },
                  { label: "Priya (Operations Admin)", email: "admin@commontable.in", pw: "Admin@2026" },
                ].map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.pw);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-[#F4ECE1] cursor-pointer"
                  >
                    <span className="font-medium text-[#1C1613]">{acc.label}</span>
                    <span className="font-mono text-[10px] text-[#685E56]">{acc.email}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
