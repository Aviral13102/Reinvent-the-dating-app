import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStoreAsync, respondToMatch, saveStoreAsync } from "@/lib/store/localStore";

const Schema = z.object({
  matchId: z.string().min(1),
  decision: z.enum(["accepted", "passed"]),
  replyNote: z.string().max(280).optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();
    const result = respondToMatch(store, body.matchId, user.id, body.decision, body.replyNote);
    await saveStoreAsync(store);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to respond" },
      { status: 400 }
    );
  }
}
