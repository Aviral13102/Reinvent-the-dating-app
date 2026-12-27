"use client";

import * as React from "react";
import Link from "next/link";
import { MessageCircle, ShieldCheck, Users } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { getCached, setCached } from "@/lib/clientCache";
import { formatShortTime } from "@/lib/utils";

interface ChatSummary {
  id: string;
  type: "match" | "table";
  title: string;
  subtitle: string;
  avatar_url: string | null;
  is_active: boolean;
  bookingStatus: string | null;
  lastMessage: { body: string; created_at: string } | null;
}

export default function ChatsPage() {
  const cached = React.useMemo(
    () =>
      getCached<{ chats: ChatSummary[]; activeChatsCount: number; maxActiveChats: number }>("chats"),
    []
  );
  const [chats, setChats] = React.useState<ChatSummary[]>(cached?.chats ?? []);
  const [activeCount, setActiveCount] = React.useState(cached?.activeChatsCount ?? 0);
  const [maxChats, setMaxChats] = React.useState(cached?.maxActiveChats ?? 3);
  const [loading, setLoading] = React.useState(!cached);

  React.useEffect(() => {
    fetch("/api/chats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setCached("chats", d);
          setChats(d.chats);
          setActiveCount(d.activeChatsCount);
          setMaxChats(d.maxActiveChats);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="grid gap-6 lg:grid-cols-12 h-[calc(100dvh-10.5rem)] lg:h-[calc(100vh-8rem)] min-h-[420px] lg:min-h-[540px] animate-fade-up">
      {/* Left Conversation Pane */}
      <div className="lg:col-span-4 flex flex-col rounded-3xl border border-[#E6DBCC] bg-white overflow-hidden">
        <div className="border-b border-[#E6DBCC] p-5 space-y-3 bg-[#FAF6F0]/70">
          <div className="flex items-center justify-between">
            <h1 className="font-editorial text-2xl font-semibold text-[#1C1613]">
              Messages
            </h1>
            <Badge tone="terracotta">
              {activeCount}/{maxChats} active
            </Badge>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {Array.from({ length: maxChats }).map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full ${
                  i < activeCount ? "bg-[#C85A32]" : "bg-[#E6DBCC]"
                }`}
              />
            ))}
          </div>
          <p className="flex items-center gap-1.5 text-[11px] text-[#685E56]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#275840]" />
            Max 3 active 1:1 threads — polite Close-the-Loop replaces ghosting.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto soft-scroll p-3 space-y-1.5">
          {loading ? (
            <div className="h-24 animate-pulse rounded-2xl bg-[#E6DBCC]/60" />
          ) : chats.length === 0 ? (
            <p className="p-6 text-center text-xs text-[#685E56]">
              No messages yet. Accept a Thursday Drop intro or join a Group Table!
            </p>
          ) : (
            chats.map((c) => (
              <Link
                key={c.id}
                href={`/chats/${c.id}`}
                className="flex items-center gap-3 rounded-2xl p-3 hover:bg-[#FAF6F0] transition-colors border border-transparent hover:border-[#E6DBCC]"
              >
                {c.type === "table" ? (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E6F2EC] text-[#275840]">
                    <Users className="h-5 w-5" />
                  </span>
                ) : (
                  <img
                    src={c.avatar_url ?? ""}
                    alt={c.title}
                    className="h-12 w-12 shrink-0 rounded-2xl object-cover border border-[#E6DBCC]"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-semibold text-sm text-[#1C1613]">
                      {c.title}
                    </p>
                    {c.lastMessage && (
                      <span className="text-[10px] text-[#685E56] shrink-0">
                        {formatShortTime(c.lastMessage.created_at)}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-[#685E56] mt-0.5">
                    {c.lastMessage?.body ?? c.subtitle}
                  </p>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>

      {/* Right Empty State on Desktop */}
      <Card className="hidden lg:flex lg:col-span-8 flex-col items-center justify-center p-10 text-center bg-white/75">
        <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#FCEBE4] text-[#C85A32]">
          <MessageCircle className="h-7 w-7" />
        </span>
        <h2 className="mt-4 font-editorial text-2xl font-semibold text-[#1C1613]">
          Select a conversation
        </h2>
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#685E56]">
          Propose a café date directly inside chat, send quick voice notes, react with emoji, or hop on a masked audio call without sharing phone numbers.
        </p>
      </Card>
    </div>
  );
}
