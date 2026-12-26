import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStoreAsync } from "@/lib/store/localStore";
import { buildSlotOptions } from "@/lib/store/seedData";
import { toPublicProfile } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const store = await loadStoreAsync();
  const booking = store.date_bookings.find((b) => b.id === id);
  if (!booking) return NextResponse.json({ error: "Date not found" }, { status: 404 });
  if (booking.user_a_id !== user.id && booking.user_b_id !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const otherId = booking.user_a_id === user.id ? booking.user_b_id : booking.user_a_id;
  const other = store.profiles.find((p) => p.id === otherId);
  const venue = store.venues.find((v) => v.id === booking.venue_id) ?? null;
  const mySlots = booking.user_a_id === user.id ? booking.user_a_slots : booking.user_b_slots;
  const otherSlots = booking.user_a_id === user.id ? booking.user_b_slots : booking.user_a_slots;
  const myPaid = booking.user_a_id === user.id ? booking.user_a_paid : booking.user_b_paid;
  const otherPaid = booking.user_a_id === user.id ? booking.user_b_paid : booking.user_a_paid;
  const myFeedback = store.post_date_feedback.find(
    (f) => f.booking_id === booking.id && f.reviewer_id === user.id
  );
  const chat = store.chats.find((c) => c.match_id === booking.match_id) ?? null;

  return NextResponse.json({
    user,
    booking: {
      ...booking,
      mySlots,
      otherSlots,
      myPaid,
      otherPaid,
      hasCheckedIn: booking.checked_in_by.includes(user.id),
      hasSubmittedFeedback: Boolean(myFeedback),
      chatId: chat?.id ?? null,
    },
    otherProfile: other ? toPublicProfile(other) : null,
    venue,
    venues: store.venues,
    slotOptions: buildSlotOptions(),
  });
}
