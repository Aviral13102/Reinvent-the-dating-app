import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStoreAsync, saveStoreAsync } from "@/lib/store/localStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const store = await loadStoreAsync();
  const notifications = store.notifications.filter((n) => n.user_id === user.id).slice(0, 20);
  return NextResponse.json({
    notifications,
    unreadCount: notifications.filter((n) => !n.read).length,
  });
}

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const store = await loadStoreAsync();
  for (const n of store.notifications) {
    if (n.user_id === user.id) n.read = true;
  }
  await saveStoreAsync(store);
  return NextResponse.json({ ok: true });
}
