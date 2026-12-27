"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  MapPin,
  MessageCircle,
  QrCode,
  Sparkles,
  Users,
} from "lucide-react";
import { UpiCheckoutModal } from "@/components/shared/UpiCheckoutModal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { emitMeChanged, getCached, setCached } from "@/lib/clientCache";
import { generateQrSvgDataUrl } from "@/lib/qrAndCalendar";
import { formatDateTimeIST, formatINR } from "@/lib/utils";
import type { PublicProfile, Venue } from "@/types/domain";

interface GroupTableView {
  id: string;
  title: string;
  description: string;
  host_name: string;
  icebreaker_menu: string[];
  neighbourhood: string;
  scheduled_at: string;
  max_men: number;
  max_women: number;
  bookedWomen: number;
  bookedMen: number;
  ticket_price_inr: number;
  mode: "dating" | "friends";
  venue: Venue | null;
  isBookedByMe: boolean;
  myVoucherCode: string | null;
  myChatId: string | null;
  attendees: Array<{
    id: string;
    first_name: string;
    full_name: string;
    role_title: string;
    avatar_url: string;
    gender: string;
    votedByMe: boolean;
    mutualReconnect: boolean;
    mutualChatId: string | null;
  }>;
}

export default function GroupTablesPage() {
  const { showToast } = useToast();
  const [filter, setFilter] = React.useState<"all" | "dating" | "friends">("all");
  const cachedTables = React.useMemo(
    () =>
      getCached<{ tables: GroupTableView[]; user: PublicProfile | null; userCommitmentCredit: number }>(
        "tables"
      ),
    []
  );
  const [tables, setTables] = React.useState<GroupTableView[]>(cachedTables?.tables ?? []);
  const [user, setUser] = React.useState<PublicProfile | null>(cachedTables?.user ?? null);
  const [credit, setCredit] = React.useState(cachedTables?.userCommitmentCredit ?? 0);
  const [loading, setLoading] = React.useState(!cachedTables);
  const [selected, setSelected] = React.useState<GroupTableView | null>(null);
  const [dietary, setDietary] = React.useState("No preference");
  const [voucherTable, setVoucherTable] = React.useState<GroupTableView | null>(null);
  const [reconnectTable, setReconnectTable] = React.useState<GroupTableView | null>(null);

  const load = React.useCallback(async () => {
    try {
      const res = await fetch("/api/tables");
      if (res.ok) {
        const data = await res.json();
        setCached("tables", data);
        setTables(data.tables);
        setUser(data.user);
        setCredit(data.userCommitmentCredit ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  async function confirmBook(opts: { useCredit: boolean; upiVpa: string }) {
    if (!selected) return;
    const res = await fetch("/api/tables/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tableId: selected.id,
        useCredit: opts.useCredit,
        dietaryPref: dietary,
        upiVpa: opts.upiVpa,
        provider: "upi_intent",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not reserve seat", "error");
      return;
    }
    showToast(`Seat reserved! Check-in QR voucher ${data.voucherCode} ready.`, "success");
    emitMeChanged();
    setSelected(null);
    await load();
  }

  async function voteReconnect(tableId: string, targetUserId: string) {
    const res = await fetch("/api/tables/reconnect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tableId, targetUserId }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not vote", "error");
      return;
    }
    if (data.mutual) {
      showToast("Mutual table reconnect! A private 1:1 chat is now open.", "success");
    } else {
      showToast("Private reconnect vote saved — revealed only if mutual!", "info");
    }
    await load();
    setReconnectTable((prev) => prev);
  }

  const visibleTables = tables.filter((t) => (filter === "all" ? true : t.mode === filter));
  const activeReconnectTable = reconnectTable
    ? tables.find((t) => t.id === reconnectTable.id) ?? reconnectTable
    : null;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge tone="sage">
            <Users className="h-3 w-3" />
            Strict 3 Women + 3 Men Balance
          </Badge>
          <h1 className="mt-2 font-editorial text-3xl font-semibold text-[#1C1613]">
            Group Tables in Bengaluru
          </h1>
          <p className="mt-1 text-xs text-[#685E56]">
            Hosted café tables of 6 with icebreaker menus, QR check-in passes, and private double-opt-in reconnects.
          </p>
        </div>

        <div className="flex w-full sm:w-auto gap-2 overflow-x-auto no-scrollbar pb-0.5 flex-nowrap sm:flex-wrap">
          {[
            { id: "all", label: "All Tables" },
            { id: "dating", label: "Dating (3+3)" },
            { id: "friends", label: "Friends First" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id as "all" | "dating" | "friends")}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold cursor-pointer transition-all ${
                filter === f.id
                  ? "border-[#1C1613] bg-[#1C1613] text-white"
                  : "border-[#E6DBCC] bg-white text-[#685E56] hover:border-[#C85A32]/50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="h-64 animate-pulse rounded-3xl bg-[#E6DBCC]/60" />
          <div className="h-64 animate-pulse rounded-3xl bg-[#E6DBCC]/60" />
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {visibleTables.map((t) => {
            const mySlotFull =
              user?.gender === "woman"
                ? t.bookedWomen >= t.max_women
                : user?.gender === "man"
                  ? t.bookedMen >= t.max_men
                  : false;

            return (
              <Card key={t.id} className="p-6 flex flex-col justify-between card-interactive">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone={t.mode === "dating" ? "terracotta" : "sage"}>
                          {t.mode === "dating" ? "Dating · 3+3" : "Friends First"}
                        </Badge>
                        <Badge tone="neutral">
                          <MapPin className="h-3 w-3" />
                          {t.neighbourhood}
                        </Badge>
                      </div>
                      <h2 className="mt-2 font-editorial text-xl font-semibold text-[#1C1613]">
                        {t.title}
                      </h2>
                      <p className="text-[11px] font-medium text-[#275840]">{t.host_name}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-editorial text-xl font-semibold text-[#1C1613]">
                        {formatINR(t.ticket_price_inr)}
                      </p>
                      <p className="text-[10px] text-[#685E56]">incl. café perk</p>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-[#685E56]">{t.description}</p>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#1C1613]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <CalendarClock className="h-3.5 w-3.5 text-[#C85A32]" />
                      {formatDateTimeIST(t.scheduled_at)}
                    </span>
                    <span className="text-[#685E56]">· {t.venue?.name}</span>
                  </div>

                  {/* Conversation Icebreaker Menu */}
                  <div className="rounded-2xl border border-[#E6DBCC] bg-[#FAF6F0] p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#685E56] mb-1.5">
                      Table Conversation Prompts
                    </p>
                    <ul className="space-y-1 text-[11px] text-[#1C1613]">
                      {t.icebreaker_menu.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Live 3+3 Seat Bars */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-[#685E56]">Women</span>
                        <span className="font-semibold text-[#C85A32]">
                          {t.bookedWomen}/{t.max_women}
                        </span>
                      </div>
                      <div className="flex gap-1">
                        {[0, 1, 2].map((i) => (
                          <span
                            key={i}
                            className="h-2.5 flex-1 rounded-full border transition-all"
                            style={{
                              backgroundColor: i < t.bookedWomen ? "#C85A32" : "transparent",
                              borderColor: i < t.bookedWomen ? "#C85A32" : "#D9CCB9",
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-[#685E56]">Men</span>
                        <span className="font-semibold text-[#275840]">
                          {t.bookedMen}/{t.max_men}
                        </span>
                      </div>
                      <div className="flex gap-1">
                        {[0, 1, 2].map((i) => (
                          <span
                            key={i}
                            className="h-2.5 flex-1 rounded-full border transition-all"
                            style={{
                              backgroundColor: i < t.bookedMen ? "#275840" : "transparent",
                              borderColor: i < t.bookedMen ? "#275840" : "#D9CCB9",
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6DBCC] pt-4">
                  <div className="flex items-center">
                    <div className="flex -space-x-2">
                      {t.attendees.slice(0, 6).map((a) => (
                        <img
                          key={a.id}
                          src={a.avatar_url}
                          alt={a.first_name}
                          className="h-8 w-8 rounded-full border-2 border-white object-cover"
                        />
                      ))}
                    </div>
                    <span className="ml-2.5 text-[11px] font-medium text-[#685E56]">
                      {t.attendees.length}/6 going
                    </span>
                  </div>

                  {t.isBookedByMe ? (
                    <div className="flex flex-wrap gap-1.5">
                      <Button size="sm" variant="sage" onClick={() => setVoucherTable(t)}>
                        <QrCode className="h-3.5 w-3.5" />
                        QR Pass
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setReconnectTable(t)}>
                        <Sparkles className="h-3.5 w-3.5 text-[#C85A32]" />
                        Reconnect
                      </Button>
                      {t.myChatId && (
                        <Link href={`/chats/${t.myChatId}`}>
                          <Button size="sm" variant="ghost">
                            <MessageCircle className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      )}
                    </div>
                  ) : mySlotFull ? (
                    <Button size="sm" variant="outline" disabled>
                      {user?.gender === "man" ? "Men's Slots Full" : "Women's Slots Full"}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      className="btn-gradient-primary text-white"
                      onClick={() => setSelected(t)}
                    >
                      Reserve Seat · {formatINR(t.ticket_price_inr)}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* UPI Checkout Sheet */}
      {selected && (
        <UpiCheckoutModal
          open={Boolean(selected)}
          onClose={() => setSelected(null)}
          title={`Reserve Seat · ${selected.title}`}
          subtitle={`${selected.venue?.name ?? ""} · ${formatDateTimeIST(selected.scheduled_at)}`}
          baseAmountINR={selected.ticket_price_inr}
          creditBalanceINR={credit}
          extraContent={
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#1C1613]">Dietary Preference</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {["No preference", "Vegetarian", "Vegan", "Eggetarian"].map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setDietary(option)}
                    className={`rounded-xl border px-2 py-2 text-[11px] font-semibold cursor-pointer transition-colors ${
                      dietary === option
                        ? "border-[#C85A32] bg-[#FCEBE4] text-[#AD4721]"
                        : "border-[#E6DBCC] bg-white text-[#685E56] hover:bg-[#FAF6F0]"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          }
          onConfirm={confirmBook}
        />
      )}

      {/* QR Check-In Pass Modal */}
      <Modal
        open={Boolean(voucherTable)}
        onClose={() => setVoucherTable(null)}
        title="Group Table Check-In Pass"
        subtitle={voucherTable?.title}
      >
        {voucherTable && (
          <div className="flex flex-col items-center text-center space-y-4">
            <img
              src={generateQrSvgDataUrl(voucherTable.myVoucherCode ?? voucherTable.id, "#1C1613")}
              alt="Table check-in QR"
              className="h-44 w-44 rounded-2xl border border-[#E6DBCC] p-2 bg-white shadow-sm"
            />
            <div>
              <p className="font-mono text-sm font-bold text-[#1C1613]">
                {voucherTable.myVoucherCode}
              </p>
              <p className="text-xs text-[#685E56] mt-0.5">
                {voucherTable.venue?.name} · {formatDateTimeIST(voucherTable.scheduled_at)}
              </p>
            </div>
            <a
              href={`/api/calendar/${voucherTable.id}`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#E6DBCC] bg-white px-4 text-xs font-semibold text-[#1C1613] hover:bg-[#F4ECE1]"
            >
              <CalendarPlus className="h-4 w-4 text-[#C85A32]" />
              Add to Calendar (.ics)
            </a>
          </div>
        )}
      </Modal>

      {/* Post-Table Double-Opt-In Reconnect Modal */}
      <Modal
        open={Boolean(activeReconnectTable)}
        onClose={() => setReconnectTable(null)}
        title="Post-Table Reconnect"
        subtitle="Privately tap who you clicked with — only mutual picks open a 1:1 chat."
      >
        {activeReconnectTable && (
          <div className="space-y-2.5">
            {activeReconnectTable.attendees
              .filter((a) => a.id !== user?.id)
              .map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6DBCC] bg-white p-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={a.avatar_url}
                      alt={a.first_name}
                      className="h-11 w-11 rounded-xl object-cover"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#1C1613]">{a.first_name}</p>
                      <p className="text-[11px] text-[#685E56]">{a.role_title}</p>
                    </div>
                  </div>
                  {a.mutualReconnect && a.mutualChatId ? (
                    <Link href={`/chats/${a.mutualChatId}`}>
                      <Button size="sm" variant="sage">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Open 1:1
                      </Button>
                    </Link>
                  ) : a.votedByMe ? (
                    <Badge tone="amber">Requested</Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => voteReconnect(activeReconnectTable.id, a.id)}
                    >
                      Say Hi 1:1
                    </Button>
                  )}
                </div>
              ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
