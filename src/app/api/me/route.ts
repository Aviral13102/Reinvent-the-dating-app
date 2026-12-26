import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getActive1to1ChatCount,
  getCityRatioStats,
  loadStoreAsync,
} from "@/lib/store/localStore";
import { toSelfProfile } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const store = await loadStoreAsync();
  const consents = store.user_consents.filter((c) => c.user_id === user.id);
  const quiz = store.quiz_responses.find((q) => q.user_id === user.id) ?? null;
  const activeChats = getActive1to1ChatCount(store, user.id);
  const ratio = getCityRatioStats(store);
  const notifications = store.notifications
    .filter((n) => n.user_id === user.id)
    .slice(0, 12);
  const unreadCount = store.notifications.filter(
    (n) => n.user_id === user.id && !n.read
  ).length;

  const upcomingDateRaw = store.date_bookings.find(
    (b) =>
      (b.user_a_id === user.id || b.user_b_id === user.id) &&
      (b.status === "confirmed" || b.status === "awaiting_payment" || b.status === "slot_selection")
  );
  const upcomingDate = upcomingDateRaw
    ? {
        id: upcomingDateRaw.id,
        status: upcomingDateRaw.status,
        confirmed_slot: upcomingDateRaw.confirmed_slot,
        venue_name: store.venues.find((v) => v.id === upcomingDateRaw.venue_id)?.name ?? "Partner Café",
        other_name:
          store.profiles
            .find(
              (p) =>
                p.id ===
                (upcomingDateRaw.user_a_id === user.id
                  ? upcomingDateRaw.user_b_id
                  : upcomingDateRaw.user_a_id)
            )
            ?.full_name.split(" ")[0] ?? "Match",
      }
    : null;

  return NextResponse.json({
    user: toSelfProfile(user),
    consents,
    quiz,
    activeChats,
    maxActiveChats: 3,
    ratio,
    notifications,
    unreadCount,
    upcomingDate,
  });
}
