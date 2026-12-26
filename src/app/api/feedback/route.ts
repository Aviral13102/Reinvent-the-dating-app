import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStoreAsync, saveStoreAsync, submitPostDateFeedback } from "@/lib/store/localStore";

const Schema = z.object({
  booking_type: z.enum(["date", "table"]).default("date"),
  booking_id: z.string().min(1),
  showed_up: z.boolean(),
  felt_safe: z.boolean(),
  would_meet_again: z.boolean(),
  private_note: z.string().max(400).default(""),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();
    const res = submitPostDateFeedback(store, {
      ...body,
      reviewer_id: user.id,
    });
    await saveStoreAsync(store);
    return NextResponse.json({ ok: true, ...res });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not submit feedback" },
      { status: 400 }
    );
  }
}
