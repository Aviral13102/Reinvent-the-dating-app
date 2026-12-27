"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  Coffee,
  ExternalLink,
  Flag,
  MapPin,
  MessageCircle,
  PhoneCall,
  QrCode,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { MaskedCallModal } from "@/components/shared/MaskedCallModal";
import { StickyRail } from "@/components/shared/StickyRail";
import { UpiCheckoutModal } from "@/components/shared/UpiCheckoutModal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { generateQrSvgDataUrl } from "@/lib/qrAndCalendar";
import { formatDateTimeIST, formatINR } from "@/lib/utils";
import type { PublicProfile, SelfProfile, Venue } from "@/types/domain";

interface DateDetailPayload {
  user: SelfProfile;
  booking: {
    id: string;
    match_id: string;
    venue_id: string;
    mySlots: string[];
    otherSlots: string[];
    confirmed_slot: string | null;
    status: string;
    myPaid: boolean;
    otherPaid: boolean;
    date_pass_price_inr: number;
    voucher_code: string;
    safety_share_token: string;
    hasCheckedIn: boolean;
    hasSubmittedFeedback: boolean;
    chatId: string | null;
  };
  otherProfile: PublicProfile | null;
  venue: Venue | null;
  venues: Venue[];
  slotOptions: Array<{ iso: string; label: string; day: string }>;
}

export default function DateDetailPage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [data, setData] = React.useState<DateDetailPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [selectedSlots, setSelectedSlots] = React.useState<string[]>([]);
  const [selectedVenueId, setSelectedVenueId] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const [payOpen, setPayOpen] = React.useState(false);
  const [callOpen, setCallOpen] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(false);
  const [reportCategory, setReportCategory] = React.useState<
    "harassment" | "fake_profile" | "no_show" | "off_platform_safety" | "other"
  >("harassment");
  const [reportDetails, setReportDetails] = React.useState("");

  const [showedUp, setShowedUp] = React.useState(true);
  const [feltSafe, setFeltSafe] = React.useState(true);
  const [wouldMeetAgain, setWouldMeetAgain] = React.useState(true);
  const [privateNote, setPrivateNote] = React.useState("");
  const [submittingFb, setSubmittingFb] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/dates/${params.id}`, { cache: "no-store" });
      if (res.ok) {
        const json: DateDetailPayload = await res.json();
        setData(json);
        setSelectedSlots(json.booking.mySlots);
        setSelectedVenueId(json.booking.venue_id);
      }
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  React.useEffect(() => {
    load();
  }, [load]);

  function toggleSlot(iso: string) {
    setSelectedSlots((prev) =>
      prev.includes(iso) ? prev.filter((s) => s !== iso) : [...prev, iso]
    );
  }

  async function savePlan() {
    if (!data) return;
    setSaving(true);
    try {
      const res = await fetch("/api/dates/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: data.booking.id,
          slots: selectedSlots,
          venue_id: selectedVenueId,
        }),
      });
      if (!res.ok) throw new Error("Could not save");
      showToast("Availability & partner café saved!", "success");
      await load();
    } catch {
      showToast("Could not save date plan", "error");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDatePass(opts: { useCredit: boolean; upiVpa: string }) {
    if (!data) return;
    const orderRes = await fetch("/api/payments/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "date_pass",
        referenceId: data.booking.id,
        useCredit: opts.useCredit,
        upiVpa: opts.upiVpa,
      }),
    });
    const order = await orderRes.json();
    if (!orderRes.ok) {
      showToast(order.error || "Order failed", "error");
      return;
    }
    const verifyRes = await fetch("/api/payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId: order.paymentId }),
    });
    if (!verifyRes.ok) {
      showToast("Verification failed", "error");
      return;
    }
    showToast("Date Pass confirmed! QR café voucher unlocked.", "success");
    setPayOpen(false);
    await load();
  }

  async function handleCheckIn() {
    if (!data) return;
    const res = await fetch("/api/dates/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId: data.booking.id, check_in: true }),
    });
    if (res.ok) {
      showToast("Checked in safely — Share-My-Date card updated!", "success");
      await load();
    }
  }

  async function submitFeedback() {
    if (!data) return;
    setSubmittingFb(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_type: "date",
          booking_id: data.booking.id,
          showed_up: showedUp,
          felt_safe: feltSafe,
          would_meet_again: wouldMeetAgain,
          private_note: privateNote,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      showToast(
        json.creditRefunded > 0
          ? `₹${json.creditRefunded} refunded to your Commitment Credit wallet.`
          : "Private feedback saved!",
        json.creditRefunded > 0 ? "info" : "success"
      );
      await load();
    } finally {
      setSubmittingFb(false);
    }
  }

  async function fileReport() {
    if (!data?.otherProfile) return;
    const res = await fetch("/api/safety/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reportedUserId: data.otherProfile.id,
        category: reportCategory,
        details: reportDetails || "Reported from Date Card safety panel.",
        alsoBlock: true,
      }),
    });
    if (res.ok) {
      showToast("Report filed & user blocked. 24h Grievance SLA triggered.", "info");
      setReportOpen(false);
      await load();
    }
  }

  if (loading && !data) {
    return <div className="h-80 animate-pulse rounded-3xl bg-[#E6DBCC]/60" />;
  }
  if (!data) return null;

  const { booking, otherProfile, venue, venues, slotOptions, user } = data;
  const qrUrl = generateQrSvgDataUrl(booking.voucher_code || booking.id, "#1C1613");

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/dates" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#685E56] hover:text-[#1C1613]">
          <ArrowLeft className="h-3.5 w-3.5" />
          All Dates
        </Link>
        <div className="flex items-center gap-2">
          {booking.confirmed_slot && (
            <a
              href={`/api/calendar/${booking.id}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E6DBCC] bg-white px-3 text-xs font-semibold text-[#1C1613] hover:bg-[#F4ECE1]"
            >
              <CalendarPlus className="h-3.5 w-3.5 text-[#C85A32]" />
              Add to Calendar (.ics)
            </a>
          )}
          {booking.chatId && (
            <Link href={`/chats/${booking.chatId}`}>
              <Button variant="outline" size="sm">
                <MessageCircle className="h-3.5 w-3.5" />
                Chat
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* 2-Column Desktop Layout: Sticky Left Summary/QR/Safety + Scrollable Right Plan/Feedback */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Sticky Rail: Match Summary, Scannable Café QR Voucher & Safety Suite */}
        <StickyRail className="lg:col-span-5 space-y-5">
          <Card className="p-5">
            <div className="flex items-center gap-3.5">
              {otherProfile && (
                <img
                  src={otherProfile.avatar_url}
                  alt={otherProfile.full_name}
                  className="h-14 w-14 rounded-2xl border border-[#E6DBCC] object-cover shrink-0"
                />
              )}
              <div className="min-w-0">
                <Badge tone={booking.status === "confirmed" || booking.status === "completed" ? "sage" : booking.status === "no_show" ? "danger" : "terracotta"}>
                  {booking.status.replace("_", " ").toUpperCase()}
                </Badge>
                <h1 className="mt-1 font-editorial text-xl font-semibold text-[#1C1613] truncate">
                  Coffee with {otherProfile?.full_name}
                </h1>
                <p className="text-xs text-[#685E56]">
                  {venue?.name} · {booking.confirmed_slot ? formatDateTimeIST(booking.confirmed_slot) : "Pick overlapping slot"}
                </p>
              </div>
            </div>
          </Card>

          {/* QR Voucher Pass */}
          <Card className="overflow-hidden border-[#E6DBCC]">
            <div className="mesh-hero-dark p-5 text-white">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#E9B85B]">
                  <QrCode className="h-3.5 w-3.5" />
                  Date Pass Voucher
                </span>
                <Badge tone="sage">{booking.myPaid ? "ACTIVE" : "PENDING"}</Badge>
              </div>
              <p className="mt-2 font-editorial text-xl font-semibold">{venue?.name}</p>
              <p className="text-xs text-white/75">{venue?.date_pass_perk}</p>
            </div>
            <div className="p-6 flex flex-col items-center text-center bg-white">
              {booking.myPaid ? (
                <>
                  <img src={qrUrl} alt="Date Pass QR Voucher" className="h-44 w-44 rounded-2xl border border-[#E6DBCC] p-2 shadow-xs" />
                  <p className="mt-3 font-mono text-sm font-bold tracking-wider text-[#1C1613]">
                    {booking.voucher_code}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#685E56]">
                    Show at the café counter to claim ₹100 bill credit.
                  </p>
                </>
              ) : (
                <div className="space-y-3 py-4">
                  <p className="text-xs text-[#685E56]">
                    Unlock your scannable ₹100 café bill credit voucher &amp; no-show refund protection.
                  </p>
                  <Button size="lg" className="btn-gradient-primary text-white w-full" onClick={() => setPayOpen(true)}>
                    Pay {formatINR(booking.date_pass_price_inr)} via UPI
                  </Button>
                </div>
              )}
            </div>
          </Card>

          {/* Safety Suite */}
          <Card className="border-[#CFE3D7] bg-gradient-to-br from-[#E6F2EC] to-white p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#275840]">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="font-editorial text-lg font-semibold">Safety &amp; Privacy Suite</h2>
            </div>
            <div className="grid gap-2">
              <Link href={`/share/${booking.safety_share_token}`}>
                <Button size="md" variant="sage" className="w-full justify-between">
                  <span className="inline-flex items-center gap-2">
                    <Share2 className="h-4 w-4" />
                    Share-My-Date Live Card
                  </span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </Link>
              <Button size="md" variant="outline" className="w-full justify-start" onClick={handleCheckIn} disabled={booking.hasCheckedIn}>
                <MapPin className="h-4 w-4 text-[#275840]" />
                {booking.hasCheckedIn ? "Checked In Safely ✓" : "Tap When You Arrive Safely"}
              </Button>
              <Button size="md" variant="outline" className="w-full justify-start" onClick={() => setCallOpen(true)}>
                <PhoneCall className="h-4 w-4 text-[#C85A32]" />
                Masked In-App Audio Call
              </Button>
              <Button size="sm" variant="ghost" className="w-full justify-start text-[#A22D21]" onClick={() => setReportOpen(true)}>
                <Flag className="h-3.5 w-3.5" />
                Report or Block User
              </Button>
            </div>
          </Card>
        </StickyRail>

        {/* Right Scrollable Column: Slot Overlap Matrix, Café Picker & Post-Date Feedback */}
        <div className="lg:col-span-7 space-y-5">
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Coffee className="h-4 w-4 text-[#C85A32]" />
              <h2 className="font-editorial text-lg font-semibold text-[#1C1613]">
                1. Overlapping slots &amp; partner café
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {slotOptions.map((s) => {
                const mine = selectedSlots.includes(s.iso);
                const theirs = booking.otherSlots.includes(s.iso);
                const overlap = mine && theirs;
                return (
                  <button
                    key={s.iso}
                    type="button"
                    onClick={() => toggleSlot(s.iso)}
                    className={`min-h-[52px] rounded-xl border px-3 py-2.5 text-left text-xs cursor-pointer transition-all ${
                      overlap
                        ? "border-[#275840] bg-[#E6F2EC] text-[#275840] font-semibold"
                        : mine
                          ? "border-[#C85A32] bg-[#FCEBE4] text-[#AD4721] font-medium"
                          : "border-[#E6DBCC] bg-white text-[#685E56]"
                    }`}
                  >
                    <div>{s.label}</div>
                    {overlap ? <span className="text-[10px]">✓ Both free</span> : theirs ? <span className="text-[10px] text-[#275840]">Match free</span> : null}
                  </button>
                );
              })}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {venues.slice(0, 6).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVenueId(v.id)}
                  className={`rounded-xl border p-3.5 text-left text-xs cursor-pointer transition-all ${
                    selectedVenueId === v.id ? "border-[#C85A32] bg-[#FCEBE4]/60" : "border-[#E6DBCC] bg-white hover:border-[#C85A32]/40"
                  }`}
                >
                  <p className="font-semibold text-[#1C1613]">{v.name}</p>
                  <p className="text-[11px] text-[#685E56]">{v.neighbourhood}</p>
                  <p className="mt-1 text-[10px] font-medium text-[#275840]">{v.date_pass_perk}</p>
                </button>
              ))}
            </div>

            <Button onClick={savePlan} disabled={saving} variant="secondary" size="sm">
              <CalendarCheck className="h-3.5 w-3.5" />
              {saving ? "Saving…" : "Update Slots & Café"}
            </Button>
          </Card>

          {/* Post-Date Feedback */}
          <Card className="p-6 space-y-4">
            <h2 className="font-editorial text-lg font-semibold text-[#1C1613]">
              Private Post-Date Check-In
            </h2>
            {booking.hasSubmittedFeedback ? (
              <Badge tone="sage">
                <CheckCircle2 className="h-3 w-3" />
                Feedback recorded — improves next Thursday&apos;s Drop
              </Badge>
            ) : (
              <div className="space-y-3 text-xs">
                {[
                  { label: "Did they show up on time?", val: showedUp, set: setShowedUp, noLabel: "No (Refund ₹149)" },
                  { label: "Did you feel safe & respected?", val: feltSafe, set: setFeltSafe, noLabel: "No" },
                  { label: "Would you meet again?", val: wouldMeetAgain, set: setWouldMeetAgain, noLabel: "No" },
                ].map((row) => (
                  <div key={row.label} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-[#E6DBCC] bg-[#FAF6F0] px-4 py-3">
                    <span className="font-medium text-[#1C1613]">{row.label}</span>
                    <div className="flex gap-1.5 shrink-0">
                      <button type="button" onClick={() => row.set(true)} className={`flex-1 sm:flex-none rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${row.val ? "bg-[#275840] text-white" : "bg-white border border-[#E6DBCC]"}`}>
                        Yes
                      </button>
                      <button type="button" onClick={() => row.set(false)} className={`flex-1 sm:flex-none rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${!row.val ? "bg-[#B4382A] text-white" : "bg-white border border-[#E6DBCC]"}`}>
                        {row.noLabel}
                      </button>
                    </div>
                  </div>
                ))}
                <Textarea rows={2} placeholder="Private note (never shared with your match)…" value={privateNote} onChange={(e) => setPrivateNote(e.target.value)} />
                <Button onClick={submitFeedback} disabled={submittingFb} className="w-full">
                  {submittingFb ? "Submitting…" : "Submit Private Feedback"}
                </Button>
              </div>
            )}
          </Card>
        </div>
      </div>

      <UpiCheckoutModal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title="Date Pass Checkout"
        subtitle="Includes ₹100 partner café credit + no-show refund protection"
        baseAmountINR={booking.date_pass_price_inr}
        creditBalanceINR={user.commitment_credit_inr}
        onConfirm={confirmDatePass}
      />

      <MaskedCallModal
        open={callOpen}
        onClose={() => setCallOpen(false)}
        name={otherProfile?.full_name ?? "Match"}
        avatarUrl={otherProfile?.avatar_url}
        neighbourhood={otherProfile?.neighbourhood}
      />

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report & Block User" subtitle="IT Rules 2021 · 24h acknowledgment SLA">
        <div className="space-y-3">
          <select
            value={reportCategory}
            onChange={(e) => setReportCategory(e.target.value as typeof reportCategory)}
            className="h-10 w-full rounded-xl border border-[#E6DBCC] bg-white px-3 text-sm"
          >
            <option value="harassment">Harassment or unwanted messages</option>
            <option value="fake_profile">Fake or misleading profile</option>
            <option value="no_show">No-show at confirmed date</option>
            <option value="off_platform_safety">Safety concern off-platform</option>
            <option value="other">Other</option>
          </select>
          <Textarea rows={3} placeholder="Share details so Trust & Safety can act fast…" value={reportDetails} onChange={(e) => setReportDetails(e.target.value)} />
          <Button variant="danger" className="w-full" onClick={fileReport}>
            Submit Safety Report &amp; Block
          </Button>
        </div>
      </Modal>
    </div>
  );
}
