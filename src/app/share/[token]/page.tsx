import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import { BackButton } from "@/components/shared/BackButton";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { loadStoreAsync } from "@/lib/store/localStore";
import { formatDateTimeIST, verificationLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ShareMyDatePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const store = await loadStoreAsync();
  const booking = store.date_bookings.find((b) => b.safety_share_token === token);
  if (!booking) return notFound();

  const venue = store.venues.find((v) => v.id === booking.venue_id);
  const userA = store.profiles.find((p) => p.id === booking.user_a_id);
  const userB = store.profiles.find((p) => p.id === booking.user_b_id);
  const checkedIn = booking.checked_in_by.length > 0;

  return (
    <div className="min-h-screen bg-[#FAF7F2] px-4 py-10">
      <div className="mx-auto max-w-md space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BackButton fallbackHref="/" label="Back" />
            <Link href="/" className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#C85A32] font-editorial text-xs font-bold text-white">
                CT
              </span>
              <span className="hidden sm:inline font-editorial text-sm font-semibold text-[#1F1B18]">
                Common Table Safety Card
              </span>
            </Link>
          </div>
          <Badge tone="sage">
            <ShieldCheck className="h-3 w-3" />
            Live Read-Only
          </Badge>
        </div>

        <Card className="p-6 space-y-4 border-[#CFE3D7]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2D5A43]">
              Shared Date Plan
            </p>
            <h1 className="mt-1 font-editorial text-2xl font-semibold text-[#1F1B18]">
              {userA?.full_name.split(" ")[0] ?? "Member"} is meeting{" "}
              {userB?.full_name.split(" ")[0] ?? "Match"}
            </h1>
            <p className="mt-1 text-xs text-[#6B625B]">
              Shared privately with a trusted friend before leaving for the date.
            </p>
          </div>

          <div className="rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] p-4 space-y-2 text-xs">
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-[#C85A32] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#1F1B18]">{venue?.name ?? "Partner Café"}</p>
                <p className="text-[#6B625B]">{venue?.address}</p>
              </div>
            </div>
            {booking.confirmed_slot && (
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-[#C85A32]" />
                <span className="font-medium text-[#1F1B18]">
                  {formatDateTimeIST(booking.confirmed_slot)}
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl border border-[#E8E0D5] bg-white p-3">
              <p className="text-[10px] text-[#6B625B]">Identity Status</p>
              <p className="mt-0.5 font-semibold text-[#2D5A43]">
                {userB ? verificationLabel(userB.verification_method) : "Verified"}
              </p>
            </div>
            <div className="rounded-xl border border-[#E8E0D5] bg-white p-3">
              <p className="text-[10px] text-[#6B625B]">Check-In Status</p>
              <p className="mt-0.5 flex items-center gap-1 font-semibold text-[#1F1B18]">
                {checkedIn ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#2D5A43]" />
                    Arrived Safely
                  </>
                ) : (
                  "Awaiting arrival"
                )}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#F1C9C5] bg-[#FCECEB]/60 p-3.5 text-[11px] text-[#6B261E]">
            <p className="font-semibold">Emergency &amp; Grievance Contact</p>
            <p className="mt-0.5">
              India Emergency: <strong>112</strong> · Women Helpline: <strong>181</strong>
              <br />
              Common Table Trust &amp; Safety (24h ack): <strong>safety@commontable.in</strong>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
