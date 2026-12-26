import { NextResponse } from "next/server";
import { z } from "zod";
import { generateIcebreakers } from "@/lib/ai/icebreaker";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStoreAsync } from "@/lib/store/localStore";

const Schema = z.object({
  chatId: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();

    const chat = store.chats.find((c) => c.id === body.chatId);
    if (!chat || chat.type !== "match") {
      return NextResponse.json({ error: "Match chat not found" }, { status: 404 });
    }
    const otherId = chat.participant_ids.find((id) => id !== user.id);
    const other = otherId ? store.profiles.find((p) => p.id === otherId) : null;
    if (!other) return NextResponse.json({ error: "Match profile not found" }, { status: 404 });

    const match = store.matches.find((m) => m.id === chat.match_id);
    const result = await generateIcebreakers(user, other, match?.match_reasons ?? []);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not generate openers" },
      { status: 400 }
    );
  }
}
