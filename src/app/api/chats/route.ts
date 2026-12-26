import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getActive1to1ChatCount, loadStoreAsync } from "@/lib/store/localStore";
import { toPublicProfile } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const store = await loadStoreAsync();

  const activeChatsCount = getActive1to1ChatCount(store, user.id);

  const chats = store.chats
    .filter((c) => c.participant_ids.includes(user.id))
    .map((c) => {
      const chatMessages = store.messages.filter((m) => m.chat_id === c.id);
      const lastMessage = chatMessages[chatMessages.length - 1] ?? null;

      if (c.type === "match") {
        const otherId = c.participant_ids.find((id) => id !== user.id);
        const other = otherId ? store.profiles.find((p) => p.id === otherId) : null;
        const booking = store.date_bookings.find((b) => b.match_id === c.match_id) ?? null;
        return {
          ...c,
          title: other?.full_name ?? "Match",
          subtitle: other ? `${other.neighbourhood} · ${other.role_title}` : "",
          avatar_url: other?.avatar_url ?? null,
          otherProfile: other ? toPublicProfile(other) : null,
          bookingId: booking?.id ?? null,
          bookingStatus: booking?.status ?? null,
          lastMessage,
        };
      }

      const table = store.group_tables.find((t) => t.id === c.table_id);
      const venue = table ? store.venues.find((v) => v.id === table.venue_id) : null;
      return {
        ...c,
        title: table?.title ?? "Group Table",
        subtitle: venue ? `${venue.name} · ${c.participant_ids.length}/6 joined` : "",
        avatar_url: null,
        otherProfile: null,
        bookingId: null,
        bookingStatus: null,
        lastMessage,
      };
    })
    .sort((a, b) => {
      const ta = new Date(a.lastMessage?.created_at ?? a.created_at).getTime();
      const tb = new Date(b.lastMessage?.created_at ?? b.created_at).getTime();
      return tb - ta;
    });

  return NextResponse.json(
    {
      user,
      activeChatsCount,
      maxActiveChats: 3,
      chats,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
