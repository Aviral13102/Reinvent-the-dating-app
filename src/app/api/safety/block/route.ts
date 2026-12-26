import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStoreAsync, saveStoreAsync } from "@/lib/store/localStore";

const Schema = z.object({
  blockedUserId: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();

    if (!store.blocks.some((b) => b.blocker_id === user.id && b.blocked_id === body.blockedUserId)) {
      store.blocks.push({
        id: `blk-${crypto.randomBytes(4).toString("hex")}`,
        blocker_id: user.id,
        blocked_id: body.blockedUserId,
        created_at: new Date().toISOString(),
      });
    }
    await saveStoreAsync(store);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Block failed" },
      { status: 400 }
    );
  }
}
