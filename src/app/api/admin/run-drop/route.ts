import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStoreAsync, runWeeklyDrop, saveStoreAsync } from "@/lib/store/localStore";

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    const store = await loadStoreAsync();
    const result = runWeeklyDrop(store, "admin", 2);
    await saveStoreAsync(store);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Drop run failed" },
      { status: 400 }
    );
  }
}
