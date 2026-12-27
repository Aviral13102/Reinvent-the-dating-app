"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarHeart,
  Clock,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  Quote,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { PhotoGallery } from "@/components/shared/PhotoGallery";
import { StickyRail } from "@/components/shared/StickyRail";
import { VoiceIntroPlayer } from "@/components/shared/VoiceIntroPlayer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { emitMeChanged, getCached, setCached } from "@/lib/clientCache";
import { hoursRemaining, intentLabel, verificationLabel } from "@/lib/utils";
import type { CompatibilityBreakdown, PublicProfile, SelfProfile } from "@/types/domain";

interface DropMatchView {
  id: string;
  compatibility_score: number;
  breakdown?: CompatibilityBreakdown;
  match_reasons: string[];
  myDecision: "pending" | "accepted" | "passed";
  otherDecision: "pending" | "accepted" | "passed";
  otherNote: string | null;
  women_first_gated: boolean;
  status: string;
  expires_at: string;
  otherProfile: PublicProfile;
  bookingId: string | null;
  chatId: string | null;
}

interface DropPayload {
  user: SelfProfile;
  latestDrop: {
    id: string;
    label: string;
    pair_count: number;
    blocking_pairs: number;
  } | null;
  ratio: {
    city: string;
    effectiveWomenPct: number;
    minThresholdPct: number;
    waitlistActive: boolean;
  };
  activeChats: number;
  maxActiveChats: number;
  matches: DropMatchView[];
}

export default function DropPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [data, setData] = React.useState<DropPayload | null>(() => getCached<DropPayload>("drop"));
  const [loading, setLoading] = React.useState(() => !getCached<DropPayload>("drop"));
  const [selectedIdx, setSelectedIdx] = React.useState(0);
  const [replyNote, setReplyNote] = React.useState("");
  const [actingId, setActingId] = React.useState<string | null>(null);

  const fetchDrop = React.useCallback(async () => {
    try {
      const res = await fetch("/api/drop");
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as DropPayload;
        setCached("drop", json);
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  React.useEffect(() => {
    fetchDrop();
  }, [fetchDrop]);

  async function respond(matchId: string, decision: "accepted" | "passed") {
    setActingId(matchId);
    try {
      const res = await fetch("/api/drop/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          matchId,
          decision,
          replyNote: decision === "accepted" ? replyNote : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Action failed");

      setReplyNote("");
      emitMeChanged();
      if (decision === "passed") {
        showToast("Politely passed — your next Drop arrives Thursday.", "info");
      } else if (json.bookingId) {
        showToast("Mutual match! Opening your Date-First café card…", "success");
        router.push(`/dates/${json.bookingId}`);
        return;
      } else {
        showToast("Intro accepted! We'll notify you as soon as they respond.", "success");
      }
      await fetchDrop();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not respond", "error");
    } finally {
      setActingId(null);
    }
  }

  if (loading && !data) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 h-[480px] animate-pulse rounded-3xl bg-[#E6DBCC]/60" />
        <div className="lg:col-span-7 h-[480px] animate-pulse rounded-3xl bg-[#E6DBCC]/60" />
      </div>
    );
  }
  if (!data) return null;

  const activeMatches = data.matches.filter((m) => m.status !== "closed" && m.status !== "expired");
  const current = activeMatches[selectedIdx] ?? activeMatches[0];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header Banner */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="terracotta">
              <Sparkles className="h-3 w-3" />
              {data.latestDrop?.label ?? "Thursday Weekly Drop"}
            </Badge>
            {data.user.gender === "woman" && data.user.women_first_visibility && (
              <Badge tone="sage">
                <Lock className="h-3 w-3" />
                Women-First Visibility
              </Badge>
            )}
          </div>
          <h1 className="mt-2 font-editorial text-3xl font-semibold text-[#1C1613]">
            This week&apos;s curated intros
          </h1>
          <p className="mt-1 text-xs text-[#685E56]">
            Paired via Gale–Shapley stable matching ({data.latestDrop?.blocking_pairs ?? 0} blocking pairs).
            Active chats: <strong>{data.activeChats}/{data.maxActiveChats}</strong>.
          </p>
        </div>

        {/* Selector pills for the 1–3 curated matches */}
        {activeMatches.length > 1 && (
          <div className="flex w-full sm:w-auto gap-2 overflow-x-auto no-scrollbar pb-0.5 flex-nowrap sm:flex-wrap">
            {activeMatches.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedIdx(idx);
                  setReplyNote("");
                }}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-all ${
                  current?.id === m.id
                    ? "border-[#1C1613] bg-[#1C1613] text-white shadow-sm"
                    : "border-[#E6DBCC] bg-white text-[#685E56] hover:border-[#C85A32]/50"
                }`}
              >
                <img
                  src={m.otherProfile.avatar_url}
                  alt={m.otherProfile.full_name}
                  className="h-5 w-5 rounded-full object-cover"
                />
                {m.otherProfile.full_name.split(" ")[0]}
                <span className="opacity-75">{m.compatibility_score}%</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Notices */}
      {data.user.is_graduated && (
        <Card className="border-[#CFE3D7] bg-[#E6F2EC] p-5">
          <p className="font-editorial text-lg font-semibold text-[#275840]">
            &ldquo;Designed to be deleted&rdquo; — you&apos;re paused!
          </p>
          <p className="mt-1 text-xs text-[#275840]/80">
            Your profile is hidden from Thursday Drops while you explore your connection.
          </p>
        </Card>
      )}

      {data.user.waitlist_status === "waitlisted" && (
        <Card className="border-[#EED9B8] bg-[#FDF2E0] p-5">
          <p className="font-editorial text-lg font-semibold text-[#9B5B14]">
            Ratio-Gated Waitlist Active
          </p>
          <p className="mt-1 text-xs text-[#6B4A1E]">
            To keep {data.ratio.city} safe &amp; balanced (≥{data.ratio.minThresholdPct}% women, currently{" "}
            {data.ratio.effectiveWomenPct}%), new male seats release in waves. You can still browse Group Tables!
          </p>
        </Card>
      )}

      {!current ? (
        <Card className="p-10 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-[#C85A32]" />
          <h2 className="mt-3 font-editorial text-xl font-semibold text-[#1C1613]">
            You&apos;re all caught up for this Thursday
          </h2>
          <p className="mt-1 text-xs text-[#685E56]">
            Check out this week&apos;s balanced 3+3 Group Tables or your booked dates.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link href="/tables">
              <Button className="btn-gradient-primary text-white">Explore Group Tables</Button>
            </Link>
            <Link href="/dates">
              <Button variant="outline">View My Dates</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left: Sticky Multi-Photo Gallery & Voice Intro */}
          <StickyRail className="lg:col-span-5 space-y-4">
            <PhotoGallery
              key={current.id}
              photos={current.otherProfile.photos}
              alt={current.otherProfile.full_name}
              badgeSlot={
                <div className="flex items-end justify-between text-white">
                  <div>
                    <h2 className="font-editorial text-2xl font-semibold leading-tight">
                      {current.otherProfile.full_name}, {current.otherProfile.age}
                    </h2>
                    <p className="text-xs text-white/85">
                      {current.otherProfile.role_title} · {current.otherProfile.neighbourhood}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#C85A32] px-3 py-1 text-xs font-bold shadow">
                    {current.compatibility_score}%
                  </span>
                </div>
              }
            />

            {current.otherProfile.voice_intro && (
              <VoiceIntroPlayer
                voice={current.otherProfile.voice_intro}
                label={`${current.otherProfile.full_name.split(" ")[0]}'s voice intro`}
              />
            )}
          </StickyRail>

          {/* Right: Editorial Details, 5-Axis Breakdown, Vouch & Actions */}
          <div className="lg:col-span-7 space-y-4">
            <Card className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="sage">
                    <ShieldCheck className="h-3 w-3" />
                    {verificationLabel(current.otherProfile.verification_method)}
                  </Badge>
                  <Badge tone="neutral">
                    <MapPin className="h-3 w-3" />
                    {current.otherProfile.neighbourhood}
                  </Badge>
                  <Badge tone="neutral">{intentLabel(current.otherProfile.intent)}</Badge>
                  <Badge tone="amber">
                    {current.otherProfile.responsiveness_score}% Show-up
                  </Badge>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#685E56]">
                  <Clock className="h-3 w-3" />
                  {hoursRemaining(current.expires_at)}h left
                </span>
              </div>

              {current.otherNote && (
                <div className="rounded-2xl border border-[#F0D1C5] bg-[#FCEBE4]/70 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#C85A32]">
                    Note from {current.otherProfile.full_name.split(" ")[0]}
                  </p>
                  <p className="mt-1 font-editorial text-sm italic text-[#1C1613]">
                    &ldquo;{current.otherNote}&rdquo;
                  </p>
                </div>
              )}

              <p className="text-sm leading-relaxed text-[#1C1613]">
                {current.otherProfile.bio}
              </p>

              {/* Lifestyle Pills */}
              {current.otherProfile.lifestyle && (
                <div className="flex flex-wrap gap-1.5">
                  {[
                    current.otherProfile.lifestyle.height,
                    current.otherProfile.lifestyle.diet,
                    current.otherProfile.lifestyle.work_mode,
                    `From ${current.otherProfile.lifestyle.hometown}`,
                    ...current.otherProfile.lifestyle.interests.slice(0, 3),
                  ].map((pill) => (
                    <span
                      key={pill}
                      className="rounded-full bg-[#F4ECE1] px-3 py-1 text-[11px] font-medium text-[#1C1613]"
                    >
                      {pill}
                    </span>
                  ))}
                </div>
              )}

              {/* Prompts */}
              <div className="grid gap-3 sm:grid-cols-2">
                {current.otherProfile.prompts.map((pr) => (
                  <div
                    key={pr.question}
                    className="rounded-2xl border border-[#E6DBCC] bg-[#FAF6F0] p-4"
                  >
                    <p className="text-[11px] font-medium text-[#685E56]">{pr.question}</p>
                    <p className="mt-1 font-editorial text-sm italic text-[#1C1613]">
                      &ldquo;{pr.answer}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            {/* 5-Axis Compatibility Breakdown */}
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#275840]">
                  Compatibility Breakdown
                </p>
                <span className="font-editorial text-lg font-semibold text-[#C85A32]">
                  {current.compatibility_score} / 100
                </span>
              </div>

              {current.breakdown && (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {[
                    { label: "Values & Intent", val: current.breakdown.values, color: "#C85A32" },
                    { label: "Weekend Rhythm", val: current.breakdown.rhythm, color: "#275840" },
                    { label: "Locality Proximity", val: current.breakdown.proximity, color: "#B56817" },
                    { label: "Communication", val: current.breakdown.communication, color: "#455A6E" },
                  ].map((axis) => (
                    <div key={axis.label} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#685E56]">{axis.label}</span>
                        <span className="font-semibold text-[#1C1613]">{axis.val}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4ECE1]">
                        <div
                          className="h-full rounded-full animate-bar-grow"
                          style={{ width: `${axis.val}%`, backgroundColor: axis.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <ul className="space-y-1.5 border-t border-[#E6DBCC] pt-3">
                {current.match_reasons.map((r) => (
                  <li key={r} className="flex items-center gap-2 text-xs text-[#1C1613]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#275840]" />
                    {r}
                  </li>
                ))}
              </ul>
            </Card>

            {/* Wingperson Vouch Card */}
            {current.otherProfile.vouches && current.otherProfile.vouches.length > 0 && (
              <Card className="border-[#CFE3D7] bg-gradient-to-br from-[#E6F2EC]/80 to-white p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#275840] text-white">
                    <Quote className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#275840]">
                      Wingperson Vouch · {current.otherProfile.vouches[0].author_name} ({current.otherProfile.vouches[0].relation})
                    </p>
                    <p className="mt-1 font-editorial text-sm italic text-[#1C1613]">
                      &ldquo;{current.otherProfile.vouches[0].quote}&rdquo;
                    </p>
                  </div>
                </div>
              </Card>
            )}

            {/* Action Bar with Optional Prompt Reply */}
            <Card className="p-4 sm:p-5 space-y-3">
              {current.status === "date_booked" || current.status === "mutual" ? (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <Badge tone="sage" className="w-fit">
                    <CalendarHeart className="h-3.5 w-3.5" />
                    {current.status === "date_booked" ? "Date Booked" : "Mutual Match Unlocked"}
                  </Badge>
                  <div className="grid grid-cols-2 sm:flex gap-2">
                    {current.chatId && (
                      <Link href={`/chats/${current.chatId}`} className="block">
                        <Button variant="outline" size="sm" className="w-full sm:w-auto">
                          <MessageCircle className="h-3.5 w-3.5" />
                          Open Chat
                        </Button>
                      </Link>
                    )}
                    {current.bookingId && (
                      <Link href={`/dates/${current.bookingId}`} className="block">
                        <Button size="sm" className="btn-gradient-primary text-white w-full sm:w-auto">
                          <CalendarHeart className="h-3.5 w-3.5" />
                          View Date Pass
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              ) : current.myDecision === "accepted" ? (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                  <Badge tone="amber" className="w-fit">
                    Waiting for {current.otherProfile.full_name.split(" ")[0]}
                  </Badge>
                  <p className="text-xs text-[#685E56]">
                    We&apos;ll unlock café scheduling the moment it&apos;s mutual.
                  </p>
                </div>
              ) : (
                <>
                  <Input
                    value={replyNote}
                    onChange={(e) => setReplyNote(e.target.value)}
                    placeholder={`Optional note to ${current.otherProfile.full_name.split(" ")[0]} (sent automatically if mutual)…`}
                  />
                  <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-2.5 sm:gap-3">
                    <Button
                      variant="outline"
                      className="w-full sm:w-auto"
                      disabled={actingId !== null}
                      onClick={() => respond(current.id, "passed")}
                    >
                      <X className="h-4 w-4" />
                      Politely Pass
                    </Button>
                    <Button
                      size="lg"
                      disabled={actingId !== null}
                      onClick={() => respond(current.id, "accepted")}
                      className="btn-gradient-primary text-white w-full sm:w-auto sm:px-7"
                    >
                      <Heart className="h-4 w-4" />
                      {actingId === current.id ? "Sending…" : "Say Yes to Meet"}
                    </Button>
                  </div>
                </>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* Group Tables Banner */}
      <Card className="mesh-hero-dark border-0 text-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E9B85B]">
              <Users className="inline h-3.5 w-3.5 mr-1" />
              Safer in Numbers · Balanced 3+3
            </p>
            <h3 className="mt-1 font-editorial text-xl font-semibold">
              Prefer meeting in a curated café table of 6?
            </h3>
            <p className="mt-1 text-xs text-white/75">
              Join hosted Espresso &amp; Books, Run-Club Brunch, or New-in-Town tables with post-table double-opt-in reconnects.
            </p>
          </div>
          <Link href="/tables">
            <Button variant="secondary">Explore Group Tables</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
