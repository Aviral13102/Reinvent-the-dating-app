import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { computeAdminMetrics, resetStoreAsync } from "@/lib/store/localStore";

export async function POST() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const fresh = await resetStoreAsync();
  return NextResponse.json({
    ok: true,
    metrics: computeAdminMetrics(fresh),
  });
}
