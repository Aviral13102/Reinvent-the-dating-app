import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { computeCompatibilityBreakdown } from "@/lib/matching/scoring";
import {
  getActive1to1ChatCount,
  getCityRatioStats,
  isMatchVisibleToUser,
  loadStoreAsync,
} from "@/lib/store/localStore";
import { toPublicProfile, toSelfProfile } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const store = await loadStoreAsync();
  const ratio = getCityRatioStats(store);
  const activeChats = getActive1to1ChatCount(store, user.id);
  const latestDrop = store.drops[0] ?? null;

  const userMatches = store.matches
    .filter((m) => isMatchVisibleToUser(m, user.id))
    .map((m) => {
      const otherId = m.user_a_id === user.id ? m.user_b_id : m.user_a_id;
      const other = store.profiles.find((p) => p.id === otherId);
      const myDecision =
        m.user_a_id === user.id ? m.user_a_decision : m.user_b_decision;
      const otherDecision =
        m.user_a_id === user.id ? m.user_b_decision : m.user_a_decision;
      const otherNote = m.user_a_id === user.id ? m.user_b_note : m.user_a_note;
      const booking = store.date_bookings.find((b) => b.match_id === m.id) ?? null;
      const chat = store.chats.find((c) => c.match_id === m.id) ?? null;
      const breakdown =
        m.breakdown ??
        (other
          ? computeCompatibilityBreakdown(
              user,
              other,
              store.quiz_responses.find((q) => q.user_id === user.id),
              store.quiz_responses.find((q) => q.user_id === other.id)
            )
          : undefined);
      return {
        ...m,
        breakdown,
        myDecision,
        otherDecision,
        otherNote: otherNote ?? null,
        otherProfile: other ? toPublicProfile(other) : null,
        bookingId: booking?.id ?? null,
        chatId: chat?.id ?? null,
      };
    })
    .filter((m) => m.otherProfile !== null);

  return NextResponse.json({
    user: toSelfProfile(user),
    latestDrop,
    ratio,
    activeChats,
    maxActiveChats: 3,
    matches: userMatches,
  });
}
