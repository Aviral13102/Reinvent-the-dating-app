import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStoreAsync } from "@/lib/store/localStore";
import { toPublicProfile } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const store = await loadStoreAsync();

  const dates = store.date_bookings
    .filter((b) => b.user_a_id === user.id || b.user_b_id === user.id)
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .map((b) => {
      const otherId = b.user_a_id === user.id ? b.user_b_id : b.user_a_id;
      const other = store.profiles.find((p) => p.id === otherId);
      const venue = store.venues.find((v) => v.id === b.venue_id) ?? null;
      const myPaid = b.user_a_id === user.id ? b.user_a_paid : b.user_b_paid;
      const otherPaid = b.user_a_id === user.id ? b.user_b_paid : b.user_a_paid;
      const myFeedback = store.post_date_feedback.find(
        (f) => f.booking_id === b.id && f.reviewer_id === user.id
      );
      const chat = store.chats.find((c) => c.match_id === b.match_id) ?? null;
      return {
        ...b,
        myPaid,
        otherPaid,
        otherProfile: other ? toPublicProfile(other) : null,
        venue,
        hasSubmittedFeedback: Boolean(myFeedback),
        chatId: chat?.id ?? null,
      };
    });

  return NextResponse.json({ user, dates, venues: store.venues });
}
