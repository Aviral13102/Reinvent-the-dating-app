"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CalendarHeart,
  CalendarPlus,
  CheckCircle2,
  Coffee,
  ExternalLink,
  Heart,
  LayoutDashboard,
  Lock,
  MapPin,
  MessageCircle,
  Pause,
  PhoneCall,
  Play,
  QrCode,
  Quote,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { ArrowLeft } from "lucide-react";
import { StickyRail } from "@/components/shared/StickyRail";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { generateQrSvgDataUrl } from "@/lib/qrAndCalendar";

const STAGES = [
  {
    id: 1,
    short: "1. Verified Onboarding",
    title: "Verified-Only Entry & DPDP Consent",
    evaluatorWhy:
      "Fake profiles and catfishing are complaint #1 on Indian dating apps (38% encounter catfish). Common Table verifies identity via eLitmus ID / Work Email / DigiLocker + live selfie, stores only a SHA-256 hash (zero pH scores or raw IDs), and collects unbundled DPDP Act 2023 consent.",
    source: "DPDP Act 2023 · Reddit r/IndianBoysOnTinder",
  },
  {
    id: 2,
    short: "2. Thursday Drop",
    title: "Women-First Gale–Shapley Weekly Drop",
    evaluatorWhy:
      "79% of Gen Z report swipe fatigue. Instead of an infinite deck, Deferred Acceptance (Gale–Shapley) pairs 1–3 curated matches every Thursday with 0 blocking pairs. Women-First Visibility ensures Ananya reviews Rohan first before his card unlocks — preventing message overload.",
    source: "Hitsch, Hortaçsu & Ariely (AER 2010) · Pew Research 2023",
  },
  {
    id: 3,
    short: "3. Ghost-Proof Chat",
    title: "Max 3 Active Chats & Inline Café Proposal",
    evaluatorWhy:
      "Ghosting research links flaking to choice abundance & frictionless exit. Capping active 1:1 threads at 3, attaching Ananya's opening note, and adding inline 'Propose Café & Time' cards pushes conversations offline fast — backed by Masked Calling and polite Close-the-Loop exits.",
    source: "LeFebvre / Timmermans Ghosting Studies",
  },
  {
    id: 4,
    short: "4. Date Pass & QR",
    title: "Sachet UPI Date Pass & Café QR Voucher",
    evaluatorWhy:
      "Only ~1–1.5% of Indian users buy subscriptions, and Tinder/Bumble paywalls triggered backlash. Inspired by Breeze (Netherlands), we charge ₹149 per confirmed date — bundling ₹100 partner café credit — so revenue aligns with real dates, never endless swiping.",
    source: "Breeze Pay-Per-Date Model · RBI e-Mandate Rules",
  },
  {
    id: 5,
    short: "5. Safety & Refund",
    title: "Live Share-My-Date & No-Show Protection",
    evaluatorWhy:
      "Safety concerns drive ~35% of female uninstalls in India. Both partners share a live read-only safety card with a trusted friend and tap 'Arrived Safely'. If someone flakes, the other user automatically receives a ₹149 Commitment Credit refund while repeat no-shows hit a 14-day cooldown.",
    source: "IT Rules 2021 · Redseer India Safety Data",
  },
  {
    id: 6,
    short: "6. Group Tables",
    title: "3+3 Group Tables & Post-Table Reconnect",
    evaluatorWhy:
      "Timeleft scaled to €18M ARR proving young urban migrants gladly pay to fight loneliness in groups. Our café tables lock atomically at 3 women + 3 men (notice Men 3/3 FULL lock!). Afterward, private double-opt-in reconnects turn table sparks into 1:1 chats.",
    source: "Timeleft Growth · Bengaluru Run-Club Trend",
  },
] as const;

export function InteractiveWalkthrough({
  defaultEvaluatorMode = false,
  compactHeader = false,
  sidebarLayout = false,
  afterContentSlot,
}: {
  defaultEvaluatorMode?: boolean;
  compactHeader?: boolean;
  sidebarLayout?: boolean;
  afterContentSlot?: React.ReactNode;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [stage, setStage] = React.useState(2);
  const [mobileView, setMobileView] = React.useState<"ananya" | "rohan">("ananya");
  const [evaluatorMode, setEvaluatorMode] = React.useState(defaultEvaluatorMode);
  const [autoPlaying, setAutoPlaying] = React.useState(false);

  // Interactive twin-screen simulation states
  const [ananyaAccepted, setAnanyaAccepted] = React.useState(false);
  const [rohanAccepted, setRohanAccepted] = React.useState(false);
  const [proposalSent, setProposalSent] = React.useState(false);
  const [proposalAccepted, setProposalAccepted] = React.useState(false);
  const [ananyaPaid, setAnanyaPaid] = React.useState(false);
  const [rohanPaid, setRohanPaid] = React.useState(false);
  const [checkedIn, setCheckedIn] = React.useState(false);
  const [outcome, setOutcome] = React.useState<"great" | "noshow">("great");
  const [ananyaPhoto, setAnanyaPhoto] = React.useState<0 | 1>(0);
  const [rohanPhoto, setRohanPhoto] = React.useState<0 | 1>(0);
  const [reconnectMutual, setReconnectMutual] = React.useState(false);
  const [launchingId, setLaunchingId] = React.useState<string | null>(null);

  const voucherQr = React.useMemo(() => generateQrSvgDataUrl("CT-TW12-4918", "#1C1613"), []);

  const resetAll = React.useCallback(() => {
    setAutoPlaying(false);
    setAnanyaAccepted(false);
    setRohanAccepted(false);
    setProposalSent(false);
    setProposalAccepted(false);
    setAnanyaPaid(false);
    setRohanPaid(false);
    setCheckedIn(false);
    setOutcome("great");
    setReconnectMutual(false);
    setStage(1);
  }, []);

  React.useEffect(() => {
    if (!autoPlaying) return;
    const t = window.setInterval(() => {
      setStage((s) => {
        if (s === 2) {
          setAnanyaAccepted(true);
          setRohanAccepted(true);
        } else if (s === 3) {
          setProposalSent(true);
          setProposalAccepted(true);
        } else if (s === 4) {
          setAnanyaPaid(true);
          setRohanPaid(true);
        } else if (s === 5) {
          setCheckedIn(true);
        }
        return s >= 6 ? 1 : s + 1;
      });
    }, 3400);
    return () => window.clearInterval(t);
  }, [autoPlaying]);

  async function launchLiveAccount(email: string, password: string, target: string, label: string) {
    setLaunchingId(email);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) throw new Error("Login failed");
      showToast(`Signed into real backend as ${label}`, "success");
      router.push(target);
      router.refresh();
    } catch {
      showToast("Could not launch live session", "error");
    } finally {
      setLaunchingId(null);
    }
  }

  const currentMeta = STAGES[stage - 1];
  const ananyaWallet = outcome === "noshow" ? 249 : ananyaPaid ? 0 : 100;

  const reasoningCallout = evaluatorMode && (
    <div className="mt-4 rounded-2xl mesh-hero-dark p-5 text-white animate-fade-up">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-4xl">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E9B85B]">
            Product Reasoning · Stage {currentMeta.id}: {currentMeta.title}
          </p>
          <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-white/90">
            {currentMeta.evaluatorWhy}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-[10px] font-medium text-[#CFE3D7]">
          {currentMeta.source}
        </span>
      </div>
    </div>
  );

  const mobileSwitcher = (
    <div className="mt-5 grid grid-cols-2 gap-2 lg:hidden rounded-2xl bg-[#F4ECE1] p-1">
      <button
        type="button"
        onClick={() => setMobileView("ananya")}
        className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold cursor-pointer ${
          mobileView === "ananya" ? "bg-white text-[#1C1613] shadow-xs" : "text-[#685E56]"
        }`}
      >
        <img src="/showcase/ananya-cafe.jpg" alt="Ananya" className="h-5 w-5 rounded-full object-cover" />
        Ananya&apos;s Phone
      </button>
      <button
        type="button"
        onClick={() => setMobileView("rohan")}
        className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold cursor-pointer ${
          mobileView === "rohan" ? "bg-white text-[#1C1613] shadow-xs" : "text-[#685E56]"
        }`}
      >
        <img src="/showcase/rohan-cafe.jpg" alt="Rohan" className="h-5 w-5 rounded-full object-cover" />
        Rohan&apos;s Phone
      </button>
    </div>
  );

  const twinScreens = (
      <div className="mt-5 grid gap-6 lg:grid-cols-2 items-stretch">
        {/* ==================== ANANYA'S SCREEN ==================== */}
        <div
          className={`flex flex-col rounded-[2rem] border border-[#E6DBCC] bg-white shadow-[0_24px_60px_-28px_rgba(28,22,19,0.22)] overflow-hidden transition-all ${
            mobileView === "rohan" ? "hidden lg:flex" : "flex"
          }`}
        >
          {/* Phone Top Bar */}
          <div className="flex items-center justify-between border-b border-[#E6DBCC] bg-[#FAF6F0] px-5 py-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/showcase/ananya-cafe.jpg"
                alt="Ananya Sharma"
                className="h-9 w-9 rounded-full object-cover border-2 border-[#C85A32]"
              />
              <div>
                <p className="text-xs font-bold text-[#1C1613]">Ananya&apos;s View · Woman</p>
                <p className="text-[10px] text-[#275840] font-medium flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" />
                  Indiranagar · eLitmus Verified
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F2EC] border border-[#CFE3D7] px-2.5 py-1 text-[10px] font-bold text-[#275840]">
              <Wallet className="h-3 w-3" />
              ₹{ananyaWallet}
            </span>
          </div>

          <div className="flex-1 p-5 sm:p-6 space-y-4">
            {/* Stage 1: Onboarding & DPDP */}
            {stage === 1 && (
              <div className="space-y-4 animate-fade-up">
                <div className="flex gap-4 items-center">
                  <img
                    src={ananyaPhoto === 0 ? "/showcase/ananya-cafe.jpg" : "/showcase/ananya-park.jpg"}
                    alt="Ananya Sharma AI portrait"
                    onClick={() => setAnanyaPhoto((p) => (p === 0 ? 1 : 0))}
                    className="h-32 w-24 rounded-2xl object-cover border border-[#E6DBCC] cursor-pointer shadow-xs"
                  />
                  <div className="space-y-1.5">
                    <Badge tone="sage"><ShieldCheck className="h-3 w-3" />Identity + Liveness OK</Badge>
                    <h3 className="font-editorial text-xl font-semibold text-[#1C1613]">Ananya Sharma, 25</h3>
                    <p className="text-xs text-[#685E56]">Product Analyst · Indiranagar</p>
                    <p className="font-mono text-[10px] text-[#685E56] bg-[#F4ECE1] px-2 py-0.5 rounded inline-block">
                      sha256:bdbf006a4b75… (no pH score)
                    </p>
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  {[
                    "Hard 18+ age verification passed",
                    "Separate DPDP opt-in (zero hiring data imported)",
                    "Women-First Visibility enabled by default",
                    "Neighbourhood proximity only (no live GPS)",
                  ].map((t) => (
                    <div key={t} className="flex items-center gap-2 rounded-xl bg-[#FAF6F0] border border-[#E6DBCC] px-3 py-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#275840] shrink-0" />
                      <span>{t}</span>
                    </div>
                  ))}
                </div>
                <Button size="sm" variant="outline" onClick={() => setAnanyaPhoto((p) => (p === 0 ? 1 : 0))}>
                  Toggle Ananya&apos;s Photo ({ananyaPhoto + 1}/2)
                </Button>
              </div>
            )}

            {/* Stage 2: Thursday Drop (Ananya reviews Rohan) */}
            {stage === 2 && (
              <div className="space-y-4 animate-fade-up">
                <div className="flex items-center justify-between">
                  <Badge tone="terracotta"><Sparkles className="h-3 w-3" />Thursday Drop · 1 of 2</Badge>
                  <span className="text-[11px] font-bold text-[#C85A32]">96% Stable Match</span>
                </div>

                <div className="grid sm:grid-cols-12 gap-4 items-start">
                  <div className="sm:col-span-5 relative overflow-hidden rounded-2xl border border-[#E6DBCC]">
                    <img
                      src={rohanPhoto === 0 ? "/showcase/rohan-cafe.jpg" : "/showcase/rohan-outdoor.jpg"}
                      alt="Rohan Kulkarni AI portrait"
                      className="h-52 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setRohanPhoto((p) => (p === 0 ? 1 : 0))}
                      className="absolute bottom-2 right-2 rounded-full bg-[#1C1613]/75 px-2.5 py-0.5 text-[10px] font-medium text-white cursor-pointer"
                    >
                      Photo {rohanPhoto + 1}/2
                    </button>
                  </div>
                  <div className="sm:col-span-7 space-y-2.5">
                    <div>
                      <h3 className="font-editorial text-xl font-semibold text-[#1C1613]">Rohan Kulkarni, 26</h3>
                      <p className="text-xs text-[#685E56]">Software Engineer · Koramangala</p>
                    </div>
                    <div className="space-y-1.5 text-[11px]">
                      {[
                        { l: "Values & Intent", v: 98, c: "#C85A32" },
                        { l: "Weekend Rhythm", v: 95, c: "#275840" },
                        { l: "Locality Proximity", v: 85, c: "#B56817" },
                      ].map((bar) => (
                        <div key={bar.l}>
                          <div className="flex justify-between mb-0.5">
                            <span className="text-[#685E56]">{bar.l}</span>
                            <span className="font-semibold">{bar.v}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#F4ECE1]">
                            <div className="h-full rounded-full animate-bar-grow" style={{ width: `${bar.v}%`, backgroundColor: bar.c }} />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-xl border border-[#CFE3D7] bg-[#E6F2EC]/60 p-2.5 text-[11px]">
                      <p className="font-semibold text-[#275840] flex items-center gap-1">
                        <Quote className="h-3 w-3" /> Wingperson Vouch · Siddharth T.
                      </p>
                      <p className="mt-0.5 italic text-[#1C1613]">&ldquo;Zero ego, makes great pour-over, always on time.&rdquo;</p>
                    </div>
                  </div>
                </div>

                {ananyaAccepted ? (
                  <div className="flex items-center justify-between rounded-2xl bg-[#E6F2EC] border border-[#CFE3D7] p-3.5 text-xs">
                    <span className="font-semibold text-[#275840]">
                      ✓ You said Yes! Rohan&apos;s screen is now unlocked →
                    </span>
                    {!rohanAccepted && (
                      <Button size="sm" variant="sage" onClick={() => setMobileView("rohan")}>
                        View Rohan
                      </Button>
                    )}
                  </div>
                ) : (
                  <Button
                    className="w-full btn-gradient-primary text-white"
                    size="lg"
                    onClick={() => {
                      setAnanyaAccepted(true);
                      showToast("Ananya accepted! Rohan's Drop card just unlocked.", "success");
                    }}
                  >
                    <Heart className="h-4 w-4" />
                    Say Yes + Send Note (&ldquo;Cubbon Park run + coffee?&rdquo;)
                  </Button>
                )}
              </div>
            )}

            {/* Stage 3: Ghost-Proof Chat */}
            {stage === 3 && (
              <div className="space-y-3 animate-fade-up">
                <div className="flex items-center justify-between text-xs">
                  <Badge tone="terracotta"><MessageCircle className="h-3 w-3" />Active Chats: 1 / 3</Badge>
                  <span className="text-[11px] text-[#275840] font-medium flex items-center gap-1">
                    <PhoneCall className="h-3 w-3" /> Masked Call Ready
                  </span>
                </div>
                <div className="rounded-2xl border border-[#E6DBCC] bg-[#FAF6F0] p-3.5 space-y-2.5 text-xs">
                  <div className="flex justify-end">
                    <span className="rounded-2xl btn-gradient-primary px-3 py-2 text-white max-w-[85%]">
                      Love that you do Saturday Cubbon runs — coffee near 12th Main?
                    </span>
                  </div>
                  {proposalSent ? (
                    <div className="rounded-2xl border border-[#E6DBCC] bg-white p-3.5 space-y-2 max-w-[88%]">
                      <p className="text-[10px] font-bold uppercase text-[#C85A32] flex items-center gap-1">
                        <Coffee className="h-3 w-3" /> Rohan&apos;s Date Proposal
                      </p>
                      <p className="font-editorial text-sm font-semibold">Third Wave Coffee · 12th Main</p>
                      <p className="text-[11px] text-[#685E56]">Saturday · 4:30 PM (₹100 credit included)</p>
                      {proposalAccepted ? (
                        <Badge tone="sage">✓ Accepted! Proceed to Date Pass</Badge>
                      ) : (
                        <Button
                          size="sm"
                          className="w-full btn-gradient-sage text-white"
                          onClick={() => {
                            setProposalAccepted(true);
                            showToast("Date proposal accepted! Both ready for Date Pass.", "success");
                          }}
                        >
                          Accept Café &amp; Time
                        </Button>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#685E56] italic">
                      Waiting for Rohan to propose a café &amp; slot from his phone →
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Stage 4: Date Pass UPI & QR */}
            {stage === 4 && (
              <div className="space-y-4 animate-fade-up">
                <div className="rounded-2xl border border-[#E6DBCC] bg-[#FAF6F0] p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#1C1613]">Third Wave Coffee · Sat 4:30 PM</p>
                    <p className="text-[11px] text-[#275840]">₹149 Date Pass − ₹100 credit = <strong>₹49 UPI</strong></p>
                  </div>
                  {ananyaPaid ? (
                    <Badge tone="sage">✓ PAID</Badge>
                  ) : (
                    <Button size="sm" className="btn-gradient-primary text-white" onClick={() => setAnanyaPaid(true)}>
                      Pay ₹49
                    </Button>
                  )}
                </div>
                {ananyaPaid && (
                  <div className="flex items-center gap-4 rounded-2xl border border-[#CFE3D7] bg-[#E6F2EC]/60 p-4 animate-pop-in">
                    <img src={voucherQr} alt="Café QR Voucher" className="h-24 w-24 rounded-xl bg-white p-1.5 border border-[#E6DBCC]" />
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-[#275840] flex items-center gap-1">
                        <QrCode className="h-3.5 w-3.5" /> CT-TW12-4918
                      </p>
                      <p className="text-[#1C1613]">Scan at counter for ₹100 bill credit.</p>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C85A32]">
                        <CalendarPlus className="h-3.5 w-3.5" /> Add to Calendar (.ics)
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Stage 5: Safety Suite & No-Show Protection */}
            {stage === 5 && (
              <div className="space-y-4 animate-fade-up">
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant={checkedIn ? "sage" : "outline"} onClick={() => setCheckedIn(true)}>
                    <MapPin className="h-3.5 w-3.5" />
                    {checkedIn ? "Checked In Safely ✓" : "Tap: Arrived Safely"}
                  </Button>
                  <Link href="/share/blru-ananya-rohan-4918">
                    <Button size="sm" variant="outline">
                      <Share2 className="h-3.5 w-3.5 text-[#275840]" />
                      Share-My-Date
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                  </Link>
                </div>

                <div className="rounded-2xl border border-[#E6DBCC] bg-[#FAF6F0] p-4 space-y-2.5 text-xs">
                  <p className="font-semibold text-[#1C1613]">Try Post-Date Outcome:</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setOutcome("great")}
                      className={`flex-1 rounded-xl border py-2 font-semibold cursor-pointer ${
                        outcome === "great" ? "border-[#275840] bg-[#275840] text-white" : "bg-white border-[#E6DBCC]"
                      }`}
                    >
                      Great Date ✓
                    </button>
                    <button
                      type="button"
                      onClick={() => setOutcome("noshow")}
                      className={`flex-1 rounded-xl border py-2 font-semibold cursor-pointer ${
                        outcome === "noshow" ? "border-[#B4382A] bg-[#B4382A] text-white" : "bg-white border-[#E6DBCC]"
                      }`}
                    >
                      Rohan No-Show
                    </button>
                  </div>
                  {outcome === "noshow" ? (
                    <p className="rounded-xl bg-[#FCECEB] border border-[#F1C9C5] p-2.5 text-[#A22D21] font-medium">
                      Instant auto-refund: <strong>+₹149 Commitment Credit</strong> added to Ananya&apos;s wallet (now ₹249).
                    </p>
                  ) : (
                    <p className="text-[#275840] font-medium">
                      Both reliability scores +1% — next Drop prioritizes similar profiles.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Stage 6: 3+3 Group Table */}
            {stage === 6 && (
              <div className="space-y-4 animate-fade-up">
                <div className="rounded-2xl border border-[#E6DBCC] bg-[#FAF6F0] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="font-editorial text-lg font-semibold text-[#1C1613]">
                      Thursday Espresso &amp; Books
                    </p>
                    <Badge tone="sage">3W + 3M</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-[11px]">
                    <div>
                      <span className="text-[#685E56]">Women: 2/3</span>
                      <div className="mt-1 flex gap-1">
                        <span className="h-2 flex-1 rounded-full bg-[#C85A32]" />
                        <span className="h-2 flex-1 rounded-full bg-[#C85A32]" />
                        <span className="h-2 flex-1 rounded-full border border-[#D9CCB9]" />
                      </div>
                    </div>
                    <div>
                      <span className="text-[#275840] font-semibold">Men: 3/3 FULL</span>
                      <div className="mt-1 flex gap-1">
                        <span className="h-2 flex-1 rounded-full bg-[#275840]" />
                        <span className="h-2 flex-1 rounded-full bg-[#275840]" />
                        <span className="h-2 flex-1 rounded-full bg-[#275840]" />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-2xl border border-[#E6DBCC] bg-white p-3.5">
                  <div className="flex items-center gap-3">
                    <img src="/showcase/rohan-outdoor.jpg" alt="Rohan" className="h-10 w-10 rounded-xl object-cover" />
                    <div className="text-xs">
                      <p className="font-semibold text-[#1C1613]">Post-Table Reconnect: Rohan</p>
                      <p className="text-[#685E56]">Private — revealed only if mutual</p>
                    </div>
                  </div>
                  {reconnectMutual ? (
                    <Badge tone="sage">✓ 1:1 Unlocked</Badge>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setReconnectMutual(true)}>
                      Say Hi 1:1
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ==================== ROHAN'S SCREEN ==================== */}
        <div
          className={`flex flex-col rounded-[2rem] border border-[#E6DBCC] bg-white shadow-[0_24px_60px_-28px_rgba(28,22,19,0.22)] overflow-hidden transition-all ${
            mobileView === "ananya" ? "hidden lg:flex" : "flex"
          }`}
        >
          {/* Phone Top Bar */}
          <div className="flex items-center justify-between border-b border-[#E6DBCC] bg-[#FAF6F0] px-5 py-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/showcase/rohan-cafe.jpg"
                alt="Rohan Kulkarni"
                className="h-9 w-9 rounded-full object-cover border-2 border-[#275840]"
              />
              <div>
                <p className="text-xs font-bold text-[#1C1613]">Rohan&apos;s View · Man</p>
                <p className="text-[10px] text-[#275840] font-medium flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" />
                  Koramangala · eLitmus Verified
                </p>
              </div>
            </div>
            <Badge tone={outcome === "noshow" ? "danger" : "neutral"}>
              {outcome === "noshow" ? "No-Show Strike Logged" : "94% Show-Up"}
            </Badge>
          </div>

          <div className="flex-1 p-5 sm:p-6 space-y-4">
            {/* Stage 1: Onboarding */}
            {stage === 1 && (
              <div className="space-y-4 animate-fade-up">
                <div className="flex gap-4 items-center">
                  <img
                    src={rohanPhoto === 0 ? "/showcase/rohan-cafe.jpg" : "/showcase/rohan-outdoor.jpg"}
                    alt="Rohan Kulkarni AI portrait"
                    onClick={() => setRohanPhoto((p) => (p === 0 ? 1 : 0))}
                    className="h-32 w-24 rounded-2xl object-cover border border-[#E6DBCC] cursor-pointer shadow-xs"
                  />
                  <div className="space-y-1.5">
                    <Badge tone="sage"><ShieldCheck className="h-3 w-3" />Identity + Liveness OK</Badge>
                    <h3 className="font-editorial text-xl font-semibold text-[#1C1613]">Rohan Kulkarni, 26</h3>
                    <p className="text-xs text-[#685E56]">Software Engineer · Koramangala</p>
                    <p className="font-mono text-[10px] text-[#685E56] bg-[#F4ECE1] px-2 py-0.5 rounded inline-block">
                      sha256:9f2a11c8e402… (no pH score)
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl border border-[#CFE3D7] bg-[#E6F2EC]/60 p-3.5 text-xs space-y-1">
                  <p className="font-semibold text-[#275840]">Ratio Gate Passed · Bengaluru 50% Women</p>
                  <p className="text-[#1C1613]">
                    When a city dips below 40% women, new male signups queue transparently until balance returns.
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setRohanPhoto((p) => (p === 0 ? 1 : 0))}>
                  Toggle Rohan&apos;s Photo ({rohanPhoto + 1}/2)
                </Button>
              </div>
            )}

            {/* Stage 2: Women-First Locked vs Unlocked */}
            {stage === 2 && (
              <div className="space-y-4 animate-fade-up h-full flex flex-col justify-center">
                {!ananyaAccepted ? (
                  <div className="rounded-2xl border border-dashed border-[#D9CCB9] bg-[#FAF6F0] p-8 text-center space-y-2.5">
                    <Lock className="mx-auto h-8 w-8 text-[#685E56]" />
                    <h3 className="font-editorial text-lg font-semibold text-[#1C1613]">
                      Waiting for Women-First Review
                    </h3>
                    <p className="text-xs text-[#685E56] max-w-xs mx-auto">
                      Ananya enabled Women-First Visibility. Click <strong>&ldquo;Say Yes + Send Note&rdquo;</strong> on Ananya&apos;s phone to unlock this card live!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4 animate-pop-in">
                    <div className="flex items-center justify-between">
                      <Badge tone="sage"><Sparkles className="h-3 w-3" />Unlocked! Ananya wants to meet</Badge>
                      <span className="text-[11px] font-bold text-[#C85A32]">96% Match</span>
                    </div>
                    <div className="flex gap-3.5 items-start">
                      <img src="/showcase/ananya-cafe.jpg" alt="Ananya" className="h-28 w-24 rounded-2xl object-cover border border-[#E6DBCC]" />
                      <div className="space-y-1.5">
                        <h3 className="font-editorial text-xl font-semibold text-[#1C1613]">Ananya Sharma, 25</h3>
                        <p className="text-xs text-[#685E56]">Product Analyst · Indiranagar</p>
                        <p className="rounded-xl bg-[#FCEBE4] border border-[#F0D1C5] p-2 text-xs italic text-[#1C1613]">
                          &ldquo;Cubbon Park run + coffee near 12th Main?&rdquo;
                        </p>
                      </div>
                    </div>
                    {rohanAccepted ? (
                      <Badge tone="sage" className="py-2 px-4">✓ Mutual Match! Move to Stage 3 Chat →</Badge>
                    ) : (
                      <Button
                        className="w-full btn-gradient-sage text-white"
                        size="lg"
                        onClick={() => {
                          setRohanAccepted(true);
                          showToast("Mutual Match unlocked between Ananya & Rohan!", "success");
                        }}
                      >
                        <Heart className="h-4 w-4" />
                        Accept Intro &amp; Open Logistics Chat
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Stage 3: Rohan Proposes Date */}
            {stage === 3 && (
              <div className="space-y-3 animate-fade-up">
                <div className="flex items-center justify-between text-xs">
                  <Badge tone="sage">Ghost-Proof Cap: 1 / 3</Badge>
                  <span className="text-[11px] text-[#685E56]">No dry &ldquo;hi&rdquo; needed</span>
                </div>
                <div className="rounded-2xl border border-[#E6DBCC] bg-[#FAF6F0] p-3.5 space-y-3 text-xs">
                  <p className="rounded-2xl bg-white border border-[#E6DBCC] px-3 py-2 max-w-[85%]">
                    Ananya: Love that you do Saturday Cubbon runs — coffee near 12th Main?
                  </p>
                  {proposalSent ? (
                    <div className="rounded-2xl border border-[#CFE3D7] bg-[#E6F2EC] p-3 text-[#275840] font-medium">
                      ✓ Date Proposal Sent: Third Wave Coffee · Sat 4:30 PM
                      {proposalAccepted && <span className="block mt-1 font-bold">→ Ananya accepted!</span>}
                    </div>
                  ) : (
                    <Button
                      className="w-full btn-gradient-primary text-white"
                      onClick={() => {
                        setProposalSent(true);
                        showToast("Proposal sent to Ananya's chat!", "success");
                      }}
                    >
                      <Coffee className="h-4 w-4" />
                      Send Inline Proposal: Third Wave · Sat 4:30 PM
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Stage 4: Rohan Pays Date Pass */}
            {stage === 4 && (
              <div className="space-y-4 animate-fade-up">
                <div className="rounded-2xl border border-[#E6DBCC] bg-[#FAF6F0] p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#1C1613]">Third Wave Coffee · Sat 4:30 PM</p>
                    <p className="text-[11px] text-[#685E56]">₹149 Date Pass (incl. ₹100 café credit)</p>
                  </div>
                  {rohanPaid ? (
                    <Badge tone="sage">✓ PAID</Badge>
                  ) : (
                    <Button size="sm" className="btn-gradient-sage text-white" onClick={() => setRohanPaid(true)}>
                      Pay ₹149 UPI
                    </Button>
                  )}
                </div>
                {rohanPaid && (
                  <div className="flex items-center gap-4 rounded-2xl border border-[#CFE3D7] bg-[#E6F2EC]/60 p-4 animate-pop-in">
                    <img src={voucherQr} alt="Café QR Voucher" className="h-24 w-24 rounded-xl bg-white p-1.5 border border-[#E6DBCC]" />
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-[#275840]">CT-TW12-4918 · Confirmed</p>
                      <p className="text-[#1C1613]">Zero subscription required. Pay only when a real date happens.</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Stage 5: Rohan Safety / Accountability */}
            {stage === 5 && (
              <div className="space-y-4 animate-fade-up">
                <div className="rounded-2xl border border-[#CFE3D7] bg-[#E6F2EC]/60 p-4 space-y-1.5 text-xs">
                  <p className="font-semibold text-[#275840]">Live Trusted-Friend Safety Card</p>
                  <p className="text-[#1C1613]">
                    Status: <strong>{checkedIn ? "Ananya checked in safely ✓" : "Waiting for check-in"}</strong>
                  </p>
                  <p className="text-[#685E56]">Emergency 112 · Women Helpline 181 · 24h Grievance Officer</p>
                </div>
                {outcome === "noshow" ? (
                  <div className="rounded-2xl border border-[#F1C9C5] bg-[#FCECEB] p-4 text-xs text-[#A22D21]">
                    <p className="font-bold">Accountability Rule Triggered</p>
                    <p className="mt-1">Show-up score −12%. A 2nd no-show automatically places a 14-day Drop cooldown.</p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[#E6DBCC] bg-[#FAF6F0] p-4 text-xs text-[#1C1613]">
                    Showing up builds trust: reliability badge rises to <strong>95%</strong> and unlocks priority Drops.
                  </div>
                )}
              </div>
            )}

            {/* Stage 6: Rohan Blocked by 3/3 Lock */}
            {stage === 6 && (
              <div className="space-y-4 animate-fade-up">
                <div className="rounded-2xl border border-[#EED9B8] bg-[#FDF2E0] p-4 text-xs space-y-1">
                  <p className="font-bold text-[#9B5B14]">Strict 3+3 Atomic Lock Active</p>
                  <p className="text-[#6B4A1E]">
                    Because Men&apos;s seats are 3/3 FULL on Koramangala Trivia, new male bookings are blocked atomically — guaranteeing women never walk into a skewed room.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E6DBCC] bg-white p-4 text-xs flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-[#1C1613]">Already booked Indiranagar Espresso</p>
                    <p className="text-[#685E56]">
                      {reconnectMutual ? "Mutual match with Ananya!" : "Tap to mirror Ananya's reconnect vote"}
                    </p>
                  </div>
                  <Badge tone={reconnectMutual ? "sage" : "neutral"}>
                    {reconnectMutual ? "1:1 Open" : "Private"}
                  </Badge>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
  );

  const liveLaunchCard = (
    <div className="mt-8 rounded-3xl border border-[#E6DBCC] bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#C85A32]">
            Ready to Test the Real App?
          </p>
          <h3 className="mt-1 font-editorial text-xl font-semibold text-[#1C1613]">
            Launch live backend sessions with these exact profiles
          </h3>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button
            disabled={launchingId !== null}
            className="btn-gradient-primary text-white"
            onClick={() => launchLiveAccount("ananya@commontable.in", "Coffee@2026", "/drop", "Ananya Sharma")}
          >
            {launchingId === "ananya@commontable.in" ? "Opening…" : "Test Live as Ananya"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
          <Button
            disabled={launchingId !== null}
            variant="sage"
            onClick={() => launchLiveAccount("rohan@commontable.in", "Coffee@2026", "/drop", "Rohan Kulkarni")}
          >
            {launchingId === "rohan@commontable.in" ? "Opening…" : "Test Live as Rohan"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
          <Button
            disabled={launchingId !== null}
            variant="outline"
            onClick={() => launchLiveAccount("admin@commontable.in", "Admin@2026", "/admin", "Operations Admin")}
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            Open Admin Console
          </Button>
        </div>
      </div>
    </div>
  );

  if (sidebarLayout) {
    return (
      <div className="mx-auto flex w-full max-w-[1600px] min-h-screen flex-col lg:flex-row lg:items-start">
        {/* Compact Sticky Mobile Bar (phones/tablets only) */}
        <header className="lg:hidden sticky top-0 z-30 border-b border-[#E6DBCC] glass-panel px-3.5 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-xl border border-[#E6DBCC] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1C1613]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Link>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEvaluatorMode((v) => !v)}
                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer ${
                  evaluatorMode
                    ? "border-[#1C1613] bg-[#1C1613] text-white"
                    : "border-[#E6DBCC] bg-white text-[#1C1613]"
                }`}
              >
                <BookOpen className="h-3 w-3" />
                Reasoning
              </button>
              <Button
                size="sm"
                variant={autoPlaying ? "sage" : "outline"}
                onClick={() => setAutoPlaying((p) => !p)}
                className="px-2.5"
              >
                {autoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </Button>
              <Button size="sm" variant="outline" onClick={resetAll} className="px-2" title="Reset">
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {STAGES.map((s) => {
              const active = stage === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setAutoPlaying(false);
                    setStage(s.id);
                  }}
                  className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                    active
                      ? "btn-gradient-primary border-transparent text-white"
                      : "border-[#E6DBCC] bg-white text-[#685E56]"
                  }`}
                >
                  {s.short}
                </button>
              );
            })}
          </div>
        </header>

        {/* Left Sticky Walkthrough Rail (Desktop only — unchanged) */}
        <aside className="hidden lg:block lg:w-64 xl:w-72 shrink-0">
          <StickyRail
            topOffset={0}
            bottomOffset={0}
            className="flex flex-col gap-4 glass-panel border-b lg:border-b-0 lg:border-r border-[#E6DBCC] lg:rounded-br-3xl p-4 xl:p-5"
          >
            <div className="space-y-2.5">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DBCC] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1613] hover:text-[#C85A32]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Common Table
              </Link>
              <Badge tone="sage" className="w-fit">
                <ShieldCheck className="h-3.5 w-3.5" />
                Walkthrough &amp; Evaluator Mode
              </Badge>
            </div>

            <div className="space-y-1">
              <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#685E56]">
                6 Stages
              </p>
              {STAGES.map((s) => {
                const active = stage === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setAutoPlaying(false);
                      setStage(s.id);
                    }}
                    className={`w-full text-left rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer transition-all ${
                      active
                        ? "btn-gradient-primary text-white shadow-sm"
                        : "text-[#685E56] hover:bg-[#F4ECE1] hover:text-[#1C1613]"
                    }`}
                  >
                    {s.short}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 border-t border-[#E6DBCC] pt-3">
              <button
                type="button"
                onClick={() => setEvaluatorMode((v) => !v)}
                className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer transition-all ${
                  evaluatorMode
                    ? "border-[#1C1613] bg-[#1C1613] text-white"
                    : "border-[#E6DBCC] bg-white text-[#1C1613] hover:bg-[#F4ECE1]"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Evaluator Reasoning {evaluatorMode ? "ON" : "OFF"}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  variant={autoPlaying ? "sage" : "outline"}
                  onClick={() => setAutoPlaying((p) => !p)}
                >
                  {autoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {autoPlaying ? "Pause" : "Auto-Play"}
                </Button>
                <Button size="sm" variant="outline" onClick={resetAll}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={stage === 1}
                  onClick={() => {
                    setAutoPlaying(false);
                    setStage((s) => Math.max(1, s - 1));
                  }}
                >
                  ← Prev
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={stage === STAGES.length}
                  onClick={() => {
                    setAutoPlaying(false);
                    setStage((s) => Math.min(STAGES.length, s + 1));
                  }}
                >
                  Next →
                </Button>
              </div>
            </div>

            <div className="space-y-2 border-t border-[#E6DBCC] pt-3">
              <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-[#C85A32]">
                Launch Live Session
              </p>
              <Button
                size="sm"
                disabled={launchingId !== null}
                className="btn-gradient-primary text-white w-full justify-between"
                onClick={() => launchLiveAccount("ananya@commontable.in", "Coffee@2026", "/drop", "Ananya Sharma")}
              >
                <span>{launchingId === "ananya@commontable.in" ? "Opening…" : "Live as Ananya"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                disabled={launchingId !== null}
                variant="sage"
                className="w-full justify-between"
                onClick={() => launchLiveAccount("rohan@commontable.in", "Coffee@2026", "/drop", "Rohan Kulkarni")}
              >
                <span>{launchingId === "rohan@commontable.in" ? "Opening…" : "Live as Rohan"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                disabled={launchingId !== null}
                variant="outline"
                className="w-full justify-start"
                onClick={() => launchLiveAccount("admin@commontable.in", "Admin@2026", "/admin", "Operations Admin")}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Admin Console
              </Button>
            </div>
          </StickyRail>
        </aside>

        {/* Right Scrollable Stage */}
        <main
          id="walkthrough"
          className="flex-1 min-w-0 min-h-screen px-5 py-7 pb-16 sm:px-8 space-y-6"
        >
          <div className="max-w-2xl">
            <Badge tone="terracotta" className="mb-3">
              <Sparkles className="h-3 w-3" />
              Interactive Twin-Screen Walkthrough · AI-Generated Showcase Profiles
            </Badge>
            <h1 className="font-editorial text-3xl font-semibold text-[#1C1613] sm:text-4xl">
              Watch Ananya &amp; Rohan go from Drop to coffee date
            </h1>
            <p className="mt-2 text-sm text-[#685E56]">
              Click actions on either phone to watch the other person&apos;s screen update live — no sign-in needed.
            </p>
          </div>

          {reasoningCallout}
          {mobileSwitcher}
          {twinScreens}
          <div className="lg:hidden">{liveLaunchCard}</div>
          {afterContentSlot}
        </main>
      </div>
    );
  }

  return (
    <section
      id="walkthrough"
      className="mx-auto w-full max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <Badge tone="terracotta" className="mb-3">
            <Sparkles className="h-3 w-3" />
            Interactive Twin-Screen Walkthrough · AI-Generated Showcase Profiles
          </Badge>
          <h2 className="font-editorial text-3xl font-semibold text-[#1C1613] sm:text-4xl">
            {compactHeader
              ? "Experience both sides of a real match"
              : "Watch Ananya & Rohan go from Drop to coffee date"}
          </h2>
          <p className="mt-2 text-sm text-[#685E56]">
            Click actions on either phone to watch the other person&apos;s screen update live — no sign-in needed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEvaluatorMode((v) => !v)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold cursor-pointer transition-all ${
              evaluatorMode
                ? "border-[#1C1613] bg-[#1C1613] text-white"
                : "border-[#E6DBCC] bg-white text-[#1C1613] hover:bg-[#F4ECE1]"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Evaluator Reasoning {evaluatorMode ? "ON" : "OFF"}
          </button>
          <Button
            size="sm"
            variant={autoPlaying ? "sage" : "outline"}
            onClick={() => setAutoPlaying((p) => !p)}
          >
            {autoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoPlaying ? "Pause Tour" : "Auto-Play"}
          </Button>
          <Button size="sm" variant="ghost" onClick={resetAll}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Stage Stepper Pills + Prev/Next */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 flex-1 min-w-0">
          {STAGES.map((s) => {
            const active = stage === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setAutoPlaying(false);
                  setStage(s.id);
                }}
                className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold cursor-pointer transition-all ${
                  active
                    ? "btn-gradient-primary border-transparent text-white shadow-sm"
                    : "border-[#E6DBCC] bg-white text-[#685E56] hover:border-[#C85A32]/50 hover:text-[#1C1613]"
                }`}
              >
                {s.short}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            size="sm"
            variant="outline"
            disabled={stage === 1}
            onClick={() => {
              setAutoPlaying(false);
              setStage((s) => Math.max(1, s - 1));
            }}
          >
            ← Back
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={stage === STAGES.length}
            onClick={() => {
              setAutoPlaying(false);
              setStage((s) => Math.min(STAGES.length, s + 1));
            }}
          >
            Next →
          </Button>
        </div>
      </div>

      {reasoningCallout}
      {mobileSwitcher}
      {twinScreens}
      {liveLaunchCard}
      {afterContentSlot}
    </section>
  );
}
