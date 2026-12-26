"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CalendarHeart, CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { getCached, setCached } from "@/lib/clientCache";
import { formatDateTimeIST } from "@/lib/utils";
import type { PublicProfile, Venue } from "@/types/domain";

interface DateListItem {
  id: string;
  status: string;
  confirmed_slot: string | null;
  myPaid: boolean;
  voucher_code?: string;
  otherProfile: PublicProfile | null;
  venue: Venue | null;
  hasSubmittedFeedback: boolean;
}

export default function DatesListPage() {
  const cachedDates = React.useMemo(() => getCached<DateListItem[]>("dates"), []);
  const [dates, setDates] = React.useState<DateListItem[]>(cachedDates ?? []);
  const [loading, setLoading] = React.useState(!cachedDates);

  React.useEffect(() => {
    fetch("/api/dates")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setCached("dates", d.dates);
          setDates(d.dates);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const statusTone = (status: string) => {
    if (status === "confirmed" || status === "completed") return "sage" as const;
    if (status === "no_show") return "danger" as const;
    if (status === "awaiting_payment") return "amber" as const;
    return "terracotta" as const;
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="font-editorial text-3xl font-semibold text-[#1C1613]">
          My Real-World Dates
        </h1>
        <p className="mt-1 text-xs text-[#685E56]">
          Every mutual match converts straight to overlapping café slots, a scannable QR voucher, and a live Share-My-Date safety link.
        </p>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-40 animate-pulse rounded-3xl bg-[#E6DBCC]/60" />
          <div className="h-40 animate-pulse rounded-3xl bg-[#E6DBCC]/60" />
        </div>
      ) : dates.length === 0 ? (
        <Card className="p-10 text-center">
          <CalendarHeart className="mx-auto h-8 w-8 text-[#C85A32]" />
          <h2 className="mt-3 font-editorial text-xl font-semibold text-[#1C1613]">
            No dates booked yet
          </h2>
          <p className="mt-1 text-xs text-[#685E56]">
            Accept a Thursday Drop intro to unlock Date-First café booking.
          </p>
          <div className="mt-5">
            <Link href="/drop">
              <Button className="btn-gradient-primary text-white">Go to Thursday Drop</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {dates.map((d) => (
            <Link key={d.id} href={`/dates/${d.id}`} className="block">
              <Card className="p-5 card-interactive h-full">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    {d.otherProfile && (
                      <img
                        src={d.otherProfile.avatar_url}
                        alt={d.otherProfile.full_name}
                        className="h-16 w-16 rounded-2xl border border-[#E6DBCC] object-cover"
                      />
                    )}
                    <div>
                      <Badge tone={statusTone(d.status)}>
                        {d.status.replace("_", " ").toUpperCase()}
                      </Badge>
                      <h2 className="mt-1.5 font-editorial text-lg font-semibold text-[#1C1613]">
                        Coffee with {d.otherProfile?.full_name.split(" ")[0] ?? "Match"}
                      </h2>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-[#685E56]">
                        <MapPin className="h-3 w-3 text-[#C85A32]" />
                        {d.venue?.name ?? "Pick café"}
                      </p>
                      {d.confirmed_slot && (
                        <p className="text-xs font-medium text-[#1C1613] mt-0.5">
                          {formatDateTimeIST(d.confirmed_slot)}
                        </p>
                      )}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#685E56] shrink-0 mt-1" />
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DBCC] pt-3 text-[11px]">
                  <span className="inline-flex items-center gap-1 text-[#275840] font-medium">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Share-My-Date active
                  </span>
                  {d.myPaid && (
                    <span className="inline-flex items-center gap-1 text-[#275840] font-mono">
                      <CheckCircle2 className="h-3 w-3" />
                      {d.voucher_code ?? "Date Pass Paid"}
                    </span>
                  )}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
