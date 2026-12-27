import Link from "next/link";
import {
  ArrowRight,
  CalendarHeart,
  Coffee,
  Lock,
  MessageSquareHeart,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
  Volume2,
} from "lucide-react";
import { InteractiveWalkthrough } from "@/components/showcase/InteractiveWalkthrough";
import { SiteFooter } from "@/components/shared/SiteFooter";
import { Badge } from "@/components/ui/Badge";
import { generateQrSvgDataUrl } from "@/lib/qrAndCalendar";

export default function LandingPage() {
  const sampleQr = generateQrSvgDataUrl("CT-TW12-4918", "#1C1613");

  const pillars = [
    {
      icon: Sparkles,
      title: "Thursday Weekly Drop",
      text: "No swipe deck. A Gale–Shapley stable-matching job curates 1–3 high-intent intros each week with a transparent 5-axis compatibility breakdown.",
      accent: "bg-[#FCEBE4] text-[#C85A32]",
    },
    {
      icon: Coffee,
      title: "Date-First Café Booking",
      text: "Skip weeks of dry texting. Lock overlapping slots in chat, pick a quiet partner café, and redeem a scannable ₹149 Date Pass with ₹100 bill credit.",
      accent: "bg-[#E6F2EC] text-[#275840]",
    },
    {
      icon: Users,
      title: "3+3 Group Tables",
      text: "Weekly café tables strictly balanced at 3 women + 3 men with host icebreakers and double-opt-in post-table reconnects.",
      accent: "bg-[#FDF2E0] text-[#B56817]",
    },
    {
      icon: MessageSquareHeart,
      title: "Ghost-Proof & Safety-First",
      text: "Max 3 active 1:1 chats, polite Close-the-Loop exits, Masked In-App Calling, Share-My-Date live cards, and automatic no-show refund credit.",
      accent: "bg-[#EBF0F5] text-[#3B5266]",
    },
  ];

  return (
    <div className="min-h-screen w-full mesh-canvas relative overflow-x-clip">
      {/* Subtle static ambient radial highlights (fast GPU compositing, zero blur-3xl repaints) */}

      {/* Full-Width Glass Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#E6DBCC]/80 glass-panel">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-2 px-4 sm:px-8 py-3 sm:py-3.5 lg:px-12">
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl btn-gradient-primary font-editorial text-xs sm:text-sm font-bold text-white">
              CT
            </span>
            <div className="min-w-0">
              <p className="font-editorial text-base sm:text-lg font-semibold leading-none text-[#1C1613] truncate">
                Common Table
              </p>
              <p className="hidden sm:block mt-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#685E56]">
                Bengaluru · Verified Singles
              </p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#685E56]">
            <Link href="/tour" className="text-[#C85A32] font-semibold hover:text-[#AD4721] transition-colors">
              Live Walkthrough
            </Link>
            <a href="#how-it-works" className="hover:text-[#1C1613] transition-colors">
              How it works
            </a>
            <a href="#pricing" className="hover:text-[#1C1613] transition-colors">
              Fair Pricing
            </a>
            <Link href="/share/blru-ananya-rohan-4918" className="hover:text-[#1C1613] transition-colors">
              Safety Standard
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <Link
              href="/tour"
              className="md:hidden rounded-xl px-2.5 py-2 text-xs font-semibold text-[#C85A32] hover:bg-[#FCEBE4] transition-colors"
            >
              Tour
            </Link>
            <Link
              href="/login"
              className="rounded-xl px-3 sm:px-4 py-2 text-xs font-semibold text-[#1C1613] hover:bg-[#F4ECE1] transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1 sm:gap-1.5 rounded-xl btn-gradient-primary px-3 sm:px-4 py-2 text-xs font-semibold text-white transition-all whitespace-nowrap"
            >
              Get Started
              <ArrowRight className="hidden sm:inline h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Full-Viewport 12-Column Split Hero */}
      <section className="relative z-10 mx-auto grid w-full max-w-[1440px] items-center gap-10 lg:gap-12 px-5 pb-14 sm:pb-20 pt-8 sm:px-8 lg:grid-cols-12 lg:px-12 lg:pt-16">
        <div className="lg:col-span-7 animate-fade-up">
          <Badge tone="sage" className="mb-4 sm:mb-5 px-3 py-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified 22–30 Urban Singles · Zero Subscriptions
          </Badge>
          <h1 className="font-editorial text-4xl font-semibold leading-[1.08] tracking-tight text-[#1C1613] sm:text-6xl xl:text-7xl">
            Fewer matches.
            <br />
            Real dates.
            <br />
            <span className="bg-gradient-to-r from-[#C85A32] via-[#B54720] to-[#275840] bg-clip-text text-transparent">
              A seat at the table.
            </span>
          </h1>
          <p className="mt-5 sm:mt-6 max-w-2xl text-sm sm:text-lg leading-relaxed text-[#685E56]">
            Built against swipe fatigue and catfishing. Every Thursday at 6 PM IST,
            Common Table pairs verified professionals across Bengaluru for real café
            dates and strictly balanced 3+3 Group Tables.
          </p>

          <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-3.5">
            <Link
              href="/onboarding"
              className="inline-flex h-12 sm:h-13 items-center justify-center gap-2 rounded-2xl btn-gradient-primary px-7 text-sm font-semibold text-white transition-all"
            >
              Join Thursday&apos;s Drop
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/tour"
              className="inline-flex h-12 sm:h-13 items-center justify-center gap-2 rounded-2xl border border-[#E6DBCC] glass-panel px-6 text-sm font-semibold text-[#1C1613] hover:bg-white transition-all"
            >
              Interactive Walkthrough
            </Link>
          </div>

          {/* Live Social Proof Bar */}
          <div className="mt-10 grid max-w-xl grid-cols-3 gap-4 border-t border-[#E6DBCC] pt-6">
            <div>
              <p className="font-editorial text-2xl font-semibold text-[#1C1613] sm:text-3xl">
                50 / 50
              </p>
              <p className="text-xs text-[#685E56]">Balanced Bengaluru ratio</p>
            </div>
            <div>
              <p className="font-editorial text-2xl font-semibold text-[#275840] sm:text-3xl">
                100%
              </p>
              <p className="text-xs text-[#685E56]">ID + Liveness verified</p>
            </div>
            <div>
              <p className="font-editorial text-2xl font-semibold text-[#C85A32] sm:text-3xl">
                ₹149
              </p>
              <p className="text-xs text-[#685E56]">Date Pass incl. ₹100 perk</p>
            </div>
          </div>
        </div>

        {/* Right Showcase — Floating Stacked Product Cards */}
        <div className="relative lg:col-span-5 flex items-center justify-center">
          <div className="relative w-full max-w-[440px] py-6">
            {/* Main Floating Match Card */}
            <div className="rounded-[2rem] border border-[#E6DBCC] bg-white p-3.5 shadow-[0_30px_70px_-28px_rgba(28,22,19,0.35)] animate-float-slow">
              <div className="relative aspect-[4/4.6] overflow-hidden rounded-[1.5rem]">
                <img
                  src="/showcase/ananya-cafe.jpg"
                  alt="Ananya Sharma at a Bengaluru specialty café"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C1613]/85 via-[#1C1613]/25 to-transparent p-5 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-editorial text-2xl font-semibold">Ananya, 25</p>
                      <p className="text-xs text-white/80">Product Analyst · Indiranagar</p>
                    </div>
                    <span className="rounded-full bg-[#C85A32] px-3 py-1 text-xs font-bold">
                      96% Match
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2 rounded-xl glass-dark px-3 py-2 text-[11px]">
                    <Volume2 className="h-3.5 w-3.5 text-[#E9B85B]" />
                    <span>&ldquo;Quick Saturday pour-over over 3 weeks of texting.&rdquo;</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating QR Voucher Card */}
            <div className="hidden sm:flex items-center gap-3 rounded-2xl border border-[#E6DBCC] glass-panel p-3 shadow-xl absolute -left-10 bottom-12 animate-float-reverse">
              <img src={sampleQr} alt="Café voucher QR" className="h-12 w-12 rounded-lg" />
              <div className="text-[11px]">
                <p className="font-semibold text-[#1C1613] flex items-center gap-1">
                  <QrCode className="h-3 w-3 text-[#275840]" />
                  Third Wave · 12th Main
                </p>
                <p className="text-[#275840] font-medium">₹100 credit · Sat 4:30 PM</p>
              </div>
            </div>

            {/* Floating 3+3 Table Pill */}
            <div className="hidden sm:flex items-center gap-2.5 rounded-2xl mesh-hero-dark px-4 py-3 text-white shadow-xl absolute -right-6 top-8 animate-float-reverse" style={{ animationDelay: "1.2s" }}>
              <Users className="h-4 w-4 text-[#E9B85B]" />
              <div className="text-[11px]">
                <p className="font-semibold">Group Table · 3W + 3M</p>
                <p className="text-white/75">2 seats left · Indiranagar</p>
              </div>
            </div>

            {/* Compact Phone-only Summary Strip (since floating side pills hide on < sm) */}
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:hidden">
              <div className="flex items-center gap-2 rounded-2xl border border-[#E6DBCC] bg-white p-2.5">
                <img src={sampleQr} alt="Café voucher QR" className="h-9 w-9 shrink-0 rounded-md" />
                <div className="min-w-0 text-[10px]">
                  <p className="font-semibold text-[#1C1613] truncate">Third Wave</p>
                  <p className="text-[#275840] font-medium">₹100 perk</p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-2xl mesh-hero-dark p-2.5 text-white">
                <Users className="h-4 w-4 shrink-0 text-[#E9B85B]" />
                <div className="min-w-0 text-[10px]">
                  <p className="font-semibold truncate">3W + 3M Table</p>
                  <p className="text-white/75">2 seats left</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Bleed Dark Feature Strip */}
      <section className="w-full mesh-hero-dark py-16 text-white">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="grid gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E9B85B]">
                Why Common Table Exists
              </p>
              <h2 className="mt-2 font-editorial text-3xl font-semibold sm:text-4xl">
                Swipe apps earn when you stay single. We earn when you actually meet.
              </h2>
            </div>
            <div className="lg:col-span-7 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl glass-dark p-5">
                <p className="font-editorial text-3xl font-semibold text-[#E9B85B]">79%</p>
                <p className="mt-1 text-xs text-white/75">
                  of Gen Z report burnout from endless swiping &amp; low-effort chats.
                </p>
              </div>
              <div className="rounded-2xl glass-dark p-5">
                <p className="font-editorial text-3xl font-semibold text-[#9FD9B8]">3 Max</p>
                <p className="mt-1 text-xs text-white/75">
                  active 1:1 chats allowed — polite Close-the-Loop replaces ghosting.
                </p>
              </div>
              <div className="rounded-2xl glass-dark p-5">
                <p className="font-editorial text-3xl font-semibold text-[#F4A07E]">0</p>
                <p className="mt-1 text-xs text-white/75">
                  blocking pairs verified mathematically on every Gale–Shapley Drop.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Embedded Interactive Twin-Screen Walkthrough */}
      <InteractiveWalkthrough compactHeader />

      {/* 4 Pillars Full-Width Grid */}
      <section id="how-it-works" className="mx-auto w-full max-w-[1440px] px-5 py-20 sm:px-8 lg:px-12">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C85A32]">
            Designed for Real-World Chemistry
          </p>
          <h2 className="mt-2 font-editorial text-3xl font-semibold text-[#1C1613] sm:text-4xl">
            Four mechanics that turn matches into actual evenings.
          </h2>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-3xl border border-[#E6DBCC] bg-white p-6 card-interactive"
              >
                <span className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${pillar.accent}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-editorial text-lg font-semibold text-[#1C1613]">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#685E56]">
                  {pillar.text}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Fair Sachet Pricing Band */}
      <section id="pricing" className="mx-auto w-full max-w-[1440px] px-5 pb-20 sm:px-8 lg:px-12">
        <div className="rounded-[2.5rem] border border-[#E6DBCC] bg-white/90 p-7 sm:p-10">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-[#E6DBCC] bg-[#FAF6F0] p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#C85A32]">
                1:1 Date Pass
              </p>
              <p className="mt-2 font-editorial text-4xl font-semibold text-[#1C1613]">
                ₹149 <span className="text-xs font-normal text-[#685E56]">/ confirmed date</span>
              </p>
              <p className="mt-2 text-xs text-[#275840] font-medium">
                Includes ₹100 partner café bill credit + full refund if your match no-shows.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E6DBCC] bg-[#FAF6F0] p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#275840]">
                Group Table Seat
              </p>
              <p className="mt-2 font-editorial text-4xl font-semibold text-[#1C1613]">
                ₹199–249 <span className="text-xs font-normal text-[#685E56]">/ evening</span>
              </p>
              <p className="mt-2 text-xs text-[#685E56]">
                Hosted 3 women + 3 men café meetup with curated icebreakers &amp; double-opt-in reconnect.
              </p>
            </div>
            <div className="rounded-2xl mesh-hero-dark p-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#E9B85B]">
                Monthly Subscriptions
              </p>
              <p className="mt-2 font-editorial text-4xl font-semibold">₹0 required</p>
              <p className="mt-2 text-xs text-white/80">
                Matches, compatibility scores, safety sharing, and basic chat are never locked behind paywalls.
              </p>
            </div>
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#E6DBCC] pt-6">
            <div className="flex items-center gap-2 text-xs text-[#685E56]">
              <Lock className="h-4 w-4 text-[#275840]" />
              DPDP Act 2023 compliant · Separate fresh opt-in · Zero pH test scores stored
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/share/blru-ananya-rohan-4918"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DBCC] bg-white px-4 py-2 text-xs font-semibold text-[#1C1613] hover:bg-[#F4ECE1]"
              >
                <CalendarHeart className="h-3.5 w-3.5 text-[#275840]" />
                Sample Safety Card
              </Link>
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-1.5 rounded-xl btn-gradient-primary px-5 py-2 text-xs font-semibold text-white"
              >
                Create Verified Profile
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <SiteFooter />
    </div>
  );
}
