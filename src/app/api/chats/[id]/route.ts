import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getActive1to1ChatCount, loadStoreAsync } from "@/lib/store/localStore";
import { buildSlotOptions } from "@/lib/store/seedData";
import { toPublicProfile, toSelfProfile } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const store = await loadStoreAsync();

  const chat = store.chats.find((c) => c.id === id);
  if (!chat) return NextResponse.json({ error: "Chat not found" }, { status: 404 });
  if (!chat.participant_ids.includes(user.id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const messages = store.messages
    .filter((m) => m.chat_id === chat.id)
    .map((m) => {
      if (m.sender_id !== "system" && m.sender_id !== user.id) {
        if (!m.read_by) m.read_by = [];
        if (!m.read_by.includes(user.id)) {
          m.read_by.push(user.id);
        }
      }
      const sender =
        m.sender_id === "system"
          ? null
          : store.profiles.find((p) => p.id === m.sender_id);
      return {
        ...m,
        senderName:
          m.sender_id === "system"
            ? "Common Table"
            : sender?.full_name.split(" ")[0] ?? "Member",
      };
    });

  const match = chat.match_id
    ? store.matches.find((m) => m.id === chat.match_id) ?? null
    : null;
  const booking = chat.match_id
    ? store.date_bookings.find((b) => b.match_id === chat.match_id) ?? null
    : null;
  const table = chat.table_id
    ? store.group_tables.find((t) => t.id === chat.table_id) ?? null
    : null;
  const otherId =
    chat.type === "match"
      ? chat.participant_ids.find((pid) => pid !== user.id)
      : undefined;
  const other = otherId ? store.profiles.find((p) => p.id === otherId) : null;

  return NextResponse.json(
    {
      user: toSelfProfile(user),
      chat,
      messages,
      match,
      booking,
      table,
      venues: store.venues,
      slotOptions: buildSlotOptions(),
      otherProfile: other ? toPublicProfile(other) : null,
      activeChatsCount: getActive1to1ChatCount(store, user.id),
      maxActiveChats: 3,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
