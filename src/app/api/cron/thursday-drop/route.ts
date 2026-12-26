import { NextResponse } from "next/server";
import { loadStoreAsync, runWeeklyDrop, saveStoreAsync } from "@/lib/store/localStore";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const requireAuth = Boolean(cronSecret || process.env.VERCEL);
  if (requireAuth) {
    if (!cronSecret) {
      return NextResponse.json(
        { error: "CRON_SECRET is not configured in production." },
        { status: 503 }
      );
    }
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }
  const store = await loadStoreAsync();
  const result = runWeeklyDrop(store, "cron", 2);
  await saveStoreAsync(store);
  return NextResponse.json({ ok: true, ...result });
}
