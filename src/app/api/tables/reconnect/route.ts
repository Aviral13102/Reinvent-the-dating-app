import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { castTableReconnectVote, loadStoreAsync, saveStoreAsync } from "@/lib/store/localStore";

const Schema = z.object({
  tableId: z.string().min(1),
  targetUserId: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();
    const res = castTableReconnectVote(store, body.tableId, user.id, body.targetUserId);
    await saveStoreAsync(store);
    return NextResponse.json({ ok: true, ...res });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not reconnect" },
      { status: 400 }
    );
  }
}
