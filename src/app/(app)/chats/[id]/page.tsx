"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarHeart,
  Check,
  CheckCheck,
  Coffee,
  HeartHandshake,
  Mic,
  PhoneCall,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import { MaskedCallModal } from "@/components/shared/MaskedCallModal";
import { VoiceIntroPlayer } from "@/components/shared/VoiceIntroPlayer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { formatDateTimeIST, formatShortTime } from "@/lib/utils";
import type { MessageProposalPayload, PublicProfile, SelfProfile, Venue } from "@/types/domain";

interface ChatSummaryItem {
  id: string;
  type: "match" | "table";
  title: string;
  avatar_url: string | null;
  lastMessage: { body: string } | null;
}

interface ChatMessageView {
  id: string;
  sender_id: string;
  senderName: string;
  body: string;
  kind: "text" | "system" | "close_loop" | "date_card" | "date_proposal" | "voice_note";
  audio_data_url?: string;
  audio_duration_sec?: number;
  proposal?: MessageProposalPayload;
  reactions?: Record<string, string[]>;
  read_by?: string[];
  created_at: string;
}

interface ChatDetailPayload {
  user: SelfProfile;
  chat: { id: string; type: "match" | "table"; is_active: boolean };
  messages: ChatMessageView[];
  booking: { id: string; status: string } | null;
  table: { title: string } | null;
  venues: Venue[];
  slotOptions: Array<{ iso: string; label: string }>;
  otherProfile: PublicProfile | null;
  activeChatsCount: number;
  maxActiveChats: number;
}

const CLOSE_LOOP_TEMPLATES = [
  "Thank you for chatting — I'm focusing on another connection right now and wishing you the very best!",
  "I really enjoyed learning about you, though I'm not feeling a romantic spark. Wishing you a great week ahead.",
  "Timing is a bit hectic for me this week so I'll close our loop respectfully. Take care!",
];

const QUICK_REACTIONS = ["❤️", "☕", "🙌", "😂"];

export default function ChatRoomPage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [sidebarChats, setSidebarChats] = React.useState<ChatSummaryItem[]>([]);
  const [data, setData] = React.useState<ChatDetailPayload | null>(null);
  const [text, setText] = React.useState("");
  const [sending, setSending] = React.useState(false);

  const [closeOpen, setCloseOpen] = React.useState(false);
  const [callOpen, setCallOpen] = React.useState(false);
  const [proposeOpen, setProposeOpen] = React.useState(false);
  const [propVenueId, setPropVenueId] = React.useState("");
  const [propSlotIso, setPropSlotIso] = React.useState("");

  const [openers, setOpeners] = React.useState<string[]>([]);
  const [openerSource, setOpenerSource] = React.useState("");
  const [loadingOpeners, setLoadingOpeners] = React.useState(false);
  const [activeReactMsgId, setActiveReactMsgId] = React.useState<string | null>(null);
  const bottomRef = React.useRef<HTMLDivElement>(null);
  const reqIdRef = React.useRef(0);

  const load = React.useCallback(async () => {
    const myReqId = ++reqIdRef.current;
    const [detailRes, listRes] = await Promise.all([
      fetch(`/api/chats/${params.id}`, { cache: "no-store" }),
      fetch("/api/chats", { cache: "no-store" }),
    ]);
    // Ignore stale in-flight poll responses that finished after a newer send/load
    if (myReqId !== reqIdRef.current) return;
    if (detailRes.ok) {
      const json: ChatDetailPayload = await detailRes.json();
      setData(json);
      setPropVenueId((p) => p || json.venues[0]?.id || "");
      setPropSlotIso((p) => p || json.slotOptions[1]?.iso || "");
    }
    if (listRes.ok) {
      const list = await listRes.json();
      setSidebarChats(list.chats);
    }
  }, [params.id]);

  React.useEffect(() => {
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, [load]);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messages.length]);

  async function sendPayload(payload: Record<string, unknown>) {
    setSending(true);
    try {
      const res = await fetch(`/api/chats/${params.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Action failed");
      // Cancel any older in-flight poll and merge the saved message immediately
      reqIdRef.current += 1;
      if (json.message) {
        setData((prev) => {
          if (!prev) return prev;
          const exists = prev.messages.some((m) => m.id === json.message.id);
          const nextMessages = exists
            ? prev.messages.map((m) =>
                m.id === json.message.id ? { ...m, ...json.message } : m
              )
            : [
                ...prev.messages,
                {
                  ...json.message,
                  senderName: prev.user.full_name.split(" ")[0],
                },
              ];
          return { ...prev, messages: nextMessages };
        });
      }
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed", "error");
    } finally {
      setSending(false);
    }
  }

  async function sendText() {
    if (!text.trim()) return;
    const msg = text.trim();
    setText("");
    setOpeners([]);
    await sendPayload({ action: "send", kind: "text", body: msg });
  }

  async function sendVoiceNote() {
    await sendPayload({
      action: "send",
      kind: "voice_note",
      body: "Quick voice note: Free Saturday around 4 PM for pour-over?",
      audio_duration_sec: 12,
    });
    showToast("Voice note sent!", "success");
  }

  async function proposeDate() {
    if (!propVenueId || !propSlotIso) return;
    await sendPayload({
      action: "propose_date",
      proposal: { venue_id: propVenueId, slot_iso: propSlotIso },
    });
    setProposeOpen(false);
    showToast("Date proposal sent right inside chat!", "success");
  }

  async function suggestOpeners() {
    setLoadingOpeners(true);
    try {
      const res = await fetch("/api/ai/icebreaker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId: params.id }),
      });
      const json = await res.json();
      if (res.ok) {
        setOpeners(json.openers);
        setOpenerSource(json.source);
      }
    } finally {
      setLoadingOpeners(false);
    }
  }

  async function handleCloseLoop(reason: string) {
    const res = await fetch("/api/chats/close", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chatId: params.id, reason }),
    });
    if (res.ok) {
      showToast("Loop politely closed (+2 responsiveness score).", "success");
      setCloseOpen(false);
      await load();
    }
  }

  if (!data) {
    return <div className="h-[75vh] animate-pulse rounded-3xl bg-[#E6DBCC]/60" />;
  }

  return (
    <div className="grid gap-5 lg:grid-cols-12 h-[calc(100dvh-3.5rem)] lg:h-[calc(100vh-8rem)] lg:min-h-[560px]">
      {/* Desktop Split-Pane Inbox */}
      <div className="hidden lg:flex lg:col-span-4 flex-col rounded-3xl border border-[#E6DBCC] bg-white overflow-hidden">
        <div className="border-b border-[#E6DBCC] p-4 flex items-center justify-between bg-[#FAF6F0]/70">
          <span className="font-editorial text-lg font-semibold text-[#1C1613]">Messages</span>
          <Badge tone="terracotta">
            {data.activeChatsCount}/{data.maxActiveChats} active
          </Badge>
        </div>
        <div className="flex-1 overflow-y-auto soft-scroll p-2.5 space-y-1">
          {sidebarChats.map((c) => {
            const active = c.id === params.id;
            return (
              <Link
                key={c.id}
                href={`/chats/${c.id}`}
                className={`flex items-center gap-3 rounded-2xl p-2.5 transition-colors ${
                  active ? "bg-[#FCEBE4] border border-[#F0D1C5]" : "hover:bg-[#FAF6F0]"
                }`}
              >
                {c.type === "table" ? (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F2EC] text-[#275840]">
                    <Users className="h-4 w-4" />
                  </span>
                ) : (
                  <img
                    src={c.avatar_url ?? ""}
                    alt={c.title}
                    className="h-10 w-10 shrink-0 rounded-xl object-cover border border-[#E6DBCC]"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#1C1613]">{c.title}</p>
                  <p className="truncate text-[11px] text-[#685E56]">{c.lastMessage?.body ?? ""}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Right Active Thread */}
      <div className="lg:col-span-8 flex flex-col min-h-0 rounded-none border-y lg:rounded-3xl lg:border border-[#E6DBCC] bg-white overflow-hidden shadow-xs">
        {/* Thread Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#E6DBCC] px-3 sm:px-4 py-2.5 sm:py-3 bg-[#FAF6F0]/80 shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <Link href="/chats" className="lg:hidden rounded-lg p-1.5 text-[#685E56] hover:bg-[#F4ECE1] shrink-0">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            {data.chat.type === "table" ? (
              <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F2EC] text-[#275840]">
                <Users className="h-5 w-5" />
              </span>
            ) : (
              data.otherProfile && (
                <img src={data.otherProfile.avatar_url} alt={data.otherProfile.full_name} className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-xl object-cover border border-[#E6DBCC]" />
              )
            )}
            <div className="min-w-0">
              <h1 className="font-editorial text-sm sm:text-base font-semibold leading-tight text-[#1C1613] truncate">
                {data.chat.type === "table" ? data.table?.title : data.otherProfile?.full_name}
              </h1>
              <p className="text-[10px] sm:text-[11px] text-[#275840] font-medium truncate">
                {data.chat.type === "table" ? "Verified Table Logistics" : `${data.otherProfile?.neighbourhood ?? ""} · Verified`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {data.chat.type === "match" && (
              <Button size="sm" variant="outline" className="px-2.5" onClick={() => setCallOpen(true)} title="Masked Audio Call">
                <PhoneCall className="h-3.5 w-3.5 text-[#275840]" />
              </Button>
            )}
            {data.chat.type === "match" && data.chat.is_active && (
              <Button size="sm" variant="outline" className="px-2.5 sm:px-3" onClick={() => setProposeOpen(true)} title="Propose Date">
                <Coffee className="h-3.5 w-3.5 text-[#C85A32]" />
                <span className="hidden sm:inline">Propose Date</span>
              </Button>
            )}
            {data.booking && (
              <Link href={`/dates/${data.booking.id}`}>
                <Button size="sm" variant="sage" className="px-2.5 sm:px-3" title="Date Pass">
                  <CalendarHeart className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Date Pass</span>
                </Button>
              </Link>
            )}
            {data.chat.type === "match" && data.chat.is_active && (
              <Button size="sm" variant="ghost" className="px-2" onClick={() => setCloseOpen(true)} title="Close Loop Politely">
                <HeartHandshake className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto soft-scroll p-4 space-y-3 bg-[#FAF6F0]/45">
          {data.messages.map((m) => {
            if (m.kind === "system" || m.kind === "date_card") {
              return (
                <div key={m.id} className="flex justify-center">
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2 text-center text-[11px] ${
                      m.kind === "date_card"
                        ? "border border-[#CFE3D7] bg-[#E6F2EC] text-[#275840] font-medium"
                        : "bg-[#F4ECE1] text-[#685E56]"
                    }`}
                  >
                    {m.body}
                  </div>
                </div>
              );
            }

            const mine = m.sender_id === data.user.id;
            const acceptedCount = m.proposal?.accepted_by?.length ?? 0;
            const alreadyAccepted = m.proposal?.accepted_by?.includes(data.user.id) ?? false;

            return (
              <div key={m.id} className={`group flex flex-col ${mine ? "items-end" : "items-start"}`}>
                {!mine && data.chat.type === "table" && (
                  <span className="mb-0.5 text-[10px] font-medium text-[#685E56]">
                    {m.senderName}
                  </span>
                )}

                {m.kind === "date_proposal" && m.proposal ? (
                  <div className="max-w-[85%] sm:max-w-xs rounded-2xl border border-[#E6DBCC] bg-white p-4 shadow-xs space-y-2.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#C85A32]">
                      <Coffee className="h-3.5 w-3.5" />
                      Café Date Proposal
                    </div>
                    <p className="font-editorial text-base font-semibold text-[#1C1613]">
                      {m.proposal.venue_name}
                    </p>
                    <p className="text-xs text-[#685E56]">
                      {formatDateTimeIST(m.proposal.slot_iso)}
                    </p>
                    {acceptedCount >= 2 ? (
                      <Badge tone="sage">✓ Both Accepted — Ready for Date Pass</Badge>
                    ) : alreadyAccepted ? (
                      <Badge tone="amber">Waiting for reply</Badge>
                    ) : (
                      <Button
                        size="sm"
                        className="w-full btn-gradient-sage text-white"
                        onClick={() => sendPayload({ action: "accept_proposal", messageId: m.id })}
                      >
                        Accept Café &amp; Time
                      </Button>
                    )}
                  </div>
                ) : m.kind === "voice_note" ? (
                  <div className="max-w-[85%] sm:max-w-xs">
                    <VoiceIntroPlayer
                      voice={{
                        transcript: m.body,
                        duration_sec: m.audio_duration_sec ?? 12,
                        audio_data_url: m.audio_data_url,
                      }}
                      label={mine ? "Your voice note" : `${m.senderName}'s voice note`}
                      compact
                    />
                  </div>
                ) : (
                  <div
                    onClick={() =>
                      setActiveReactMsgId((prev) => (prev === m.id ? null : m.id))
                    }
                    className={`max-w-[82%] sm:max-w-[80%] rounded-2xl px-3.5 sm:px-4 py-2.5 text-sm shadow-[0_1px_2px_rgba(0,0,0,0.03)] cursor-pointer lg:cursor-default ${
                      m.kind === "close_loop"
                        ? "border border-[#EED9B8] bg-[#FDF2E0] text-[#6B4A1E] italic"
                        : mine
                          ? "btn-gradient-primary text-white"
                          : "border border-[#E6DBCC] bg-white text-[#1C1613]"
                    }`}
                  >
                    <p className="leading-relaxed break-words">{m.body}</p>
                    <div className={`mt-1 flex items-center justify-end gap-1 text-[9px] ${mine && m.kind !== "close_loop" ? "text-white/75" : "text-[#685E56]"}`}>
                      <span>{formatShortTime(m.created_at)}</span>
                      {mine && ((m.read_by?.length ?? 0) > 1 ? <CheckCheck className="h-3 w-3" /> : <Check className="h-3 w-3" />)}
                    </div>
                  </div>
                )}

                {/* Emoji Reactions + Hover (PC) / Tap (Mobile) Picker */}
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  {m.reactions &&
                    Object.entries(m.reactions).map(([emoji, users]) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => sendPayload({ action: "react", messageId: m.id, emoji })}
                        className="rounded-full border border-[#E6DBCC] bg-white px-2 py-0.5 text-[11px] cursor-pointer"
                      >
                        {emoji} {users.length}
                      </button>
                    ))}
                  <div
                    className={`${
                      activeReactMsgId === m.id ? "flex" : "hidden lg:group-hover:flex"
                    } items-center gap-1 rounded-full border border-[#E6DBCC] bg-white px-1.5 py-0.5 shadow-xs`}
                  >
                    {QUICK_REACTIONS.map((e) => (
                      <button
                        key={e}
                        type="button"
                        onClick={() => {
                          setActiveReactMsgId(null);
                          void sendPayload({ action: "react", messageId: m.id, emoji: e });
                        }}
                        className="px-1.5 py-0.5 text-sm lg:text-[11px] lg:px-1 hover:scale-125 transition-transform cursor-pointer"
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Opener Suggestions */}
        {openers.length > 0 && (
          <div className="border-t border-[#CFE3D7] bg-[#E6F2EC]/70 p-3 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#275840]">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5" />
                Suggested Openers ({openerSource === "gemini" ? "Gemini AI" : "Quiz Overlap"})
              </span>
              <button type="button" onClick={() => setOpeners([])} className="text-[#685E56] cursor-pointer">
                Hide
              </button>
            </div>
            <div className="grid gap-1.5 sm:grid-cols-3">
              {openers.map((op) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => setText(op)}
                  className="rounded-xl border border-[#CFE3D7] bg-white p-2 text-left text-[11px] text-[#1C1613] hover:border-[#275840] cursor-pointer"
                >
                  {op}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Composer */}
        <div className="border-t border-[#E6DBCC] p-2.5 sm:p-3 pb-safe lg:pb-3 bg-white shrink-0">
          {data.chat.is_active ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {data.chat.type === "match" && (
                <>
                  <Button variant="outline" size="md" className="h-11 w-10 sm:h-10 sm:w-auto px-0 sm:px-3 shrink-0" onClick={suggestOpeners} disabled={loadingOpeners} title="Suggest opener">
                    <Sparkles className="h-4 w-4 text-[#C85A32]" />
                  </Button>
                  <Button variant="outline" size="md" className="h-11 w-10 sm:h-10 sm:w-auto px-0 sm:px-3 shrink-0" onClick={sendVoiceNote} disabled={sending} title="Send quick voice note">
                    <Mic className="h-4 w-4 text-[#275840]" />
                  </Button>
                </>
              )}
              <Input
                placeholder="Write a message…"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void sendText();
                  }
                }}
              />
              <Button onClick={() => void sendText()} disabled={sending || !text.trim()} className="btn-gradient-primary text-white h-11 sm:h-10 px-3.5 shrink-0">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <p className="py-1 text-center text-xs text-[#685E56]">
              Loop politely closed — chat slot freed for your next Thursday Drop.
            </p>
          )}
        </div>
      </div>

      {/* Propose Date Modal */}
      <Modal open={proposeOpen} onClose={() => setProposeOpen(false)} title="Propose Café & Time" subtitle="Sends an interactive Date Card right inside this chat.">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C1613]">Partner Café</label>
            <Select value={propVenueId} onChange={(e) => setPropVenueId(e.target.value)}>
              {data.venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.neighbourhood})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C1613]">Time Slot</label>
            <Select value={propSlotIso} onChange={(e) => setPropSlotIso(e.target.value)}>
              {data.slotOptions.map((s) => (
                <option key={s.iso} value={s.iso}>
                  {s.label}
                </option>
              ))}
            </Select>
          </div>
          <Button className="w-full btn-gradient-primary text-white" onClick={proposeDate}>
            Send Date Proposal Card
          </Button>
        </div>
      </Modal>

      {/* Masked Call Modal */}
      <MaskedCallModal
        open={callOpen}
        onClose={() => setCallOpen(false)}
        name={data.otherProfile?.full_name ?? "Match"}
        avatarUrl={data.otherProfile?.avatar_url}
        neighbourhood={data.otherProfile?.neighbourhood}
      />

      {/* Close the Loop Modal */}
      <Modal open={closeOpen} onClose={() => setCloseOpen(false)} title="Close the Loop Politely" subtitle="Zero ghosting — frees 1 of your 3 active slots & boosts your responsiveness score (+2).">
        <div className="space-y-2.5">
          {CLOSE_LOOP_TEMPLATES.map((tpl) => (
            <button
              key={tpl}
              type="button"
              onClick={() => handleCloseLoop(tpl)}
              className="w-full rounded-xl border border-[#E6DBCC] bg-white p-3.5 text-left text-xs leading-relaxed text-[#1C1613] hover:border-[#C85A32] hover:bg-[#FCEBE4]/40 cursor-pointer"
            >
              {tpl}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
