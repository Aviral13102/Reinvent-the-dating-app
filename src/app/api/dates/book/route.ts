import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStoreAsync, saveStoreAsync, updateDateBooking } from "@/lib/store/localStore";

const Schema = z.object({
  bookingId: z.string().min(1),
  slots: z.array(z.string()).optional(),
  venue_id: z.string().optional(),
  check_in: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();
    const booking = updateDateBooking(store, body.bookingId, user.id, {
      slots: body.slots,
      venue_id: body.venue_id,
      check_in: body.check_in,
    });
    await saveStoreAsync(store);
    return NextResponse.json({ ok: true, booking });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update date booking" },
      { status: 400 }
    );
  }
}
