import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStoreAsync } from "@/lib/store/localStore";
import { toPublicProfile } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  const store = await loadStoreAsync();

  const tables = store.group_tables.map((t) => {
    const venue = store.venues.find((v) => v.id === t.venue_id) ?? null;
    const confirmed = store.table_bookings.filter(
      (b) => b.table_id === t.id && b.status === "confirmed"
    );
    const bookedWomen = confirmed.filter((b) => b.gender_slot === "woman").length;
    const bookedMen = confirmed.filter((b) => b.gender_slot === "man").length;
    const myBooking = user
      ? confirmed.find((b) => b.user_id === user.id) ?? null
      : null;

    const myVotes = user
      ? store.table_reconnect_votes
          .filter((v) => v.table_id === t.id && v.from_user_id === user.id)
          .map((v) => v.to_user_id)
      : [];

    const attendees = confirmed
      .map((b) => store.profiles.find((p) => p.id === b.user_id))
      .filter(Boolean)
      .map((p) => {
        const mutual = user
          ? store.table_reconnect_votes.some(
              (v) => v.table_id === t.id && v.from_user_id === user.id && v.to_user_id === p!.id
            ) &&
            store.table_reconnect_votes.some(
              (v) => v.table_id === t.id && v.from_user_id === p!.id && v.to_user_id === user.id
            )
          : false;
        const mutualChat = mutual && user
          ? store.chats.find(
              (c) =>
                c.type === "match" &&
                c.participant_ids.includes(user.id) &&
                c.participant_ids.includes(p!.id)
            )
          : null;
        return {
          id: p!.id,
          first_name: p!.full_name.split(" ")[0],
          full_name: p!.full_name,
          role_title: p!.role_title,
          avatar_url: p!.avatar_url,
          gender: p!.gender,
          neighbourhood: p!.neighbourhood,
          verification_method: p!.verification_method,
          votedByMe: myVotes.includes(p!.id),
          mutualReconnect: mutual,
          mutualChatId: mutualChat?.id ?? null,
        };
      });

    const chat = store.chats.find((c) => c.type === "table" && c.table_id === t.id) ?? null;
    return {
      ...t,
      venue,
      bookedWomen,
      bookedMen,
      isBookedByMe: Boolean(myBooking),
      myVoucherCode: myBooking?.voucher_code ?? null,
      myDietaryPref: myBooking?.dietary_pref ?? null,
      myChatId: myBooking && chat ? chat.id : null,
      attendees,
    };
  });

  return NextResponse.json({
    user: user ? toPublicProfile(user) : null,
    userCommitmentCredit: user?.commitment_credit_inr ?? 0,
    tables,
  });
}
