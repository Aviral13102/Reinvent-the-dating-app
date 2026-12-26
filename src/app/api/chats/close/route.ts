import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { closeChatLoop, loadStoreAsync, saveStoreAsync } from "@/lib/store/localStore";

const Schema = z.object({
  chatId: z.string().min(1),
  reason: z.string().min(4).max(300),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();
    const chat = closeChatLoop(store, body.chatId, user.id, body.reason);
    await saveStoreAsync(store);
    return NextResponse.json({ ok: true, chat });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to close loop" },
      { status: 400 }
    );
  }
}
