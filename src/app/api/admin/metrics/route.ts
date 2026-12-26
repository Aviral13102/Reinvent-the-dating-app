import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { computeAdminMetrics, loadStoreAsync } from "@/lib/store/localStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const store = await loadStoreAsync();
  const metrics = computeAdminMetrics(store);
  const reports = store.safety_reports.map((r) => ({
    ...r,
    reporterName: store.profiles.find((p) => p.id === r.reporter_id)?.full_name ?? "Deleted User",
    reportedName: store.profiles.find((p) => p.id === r.reported_user_id)?.full_name ?? "Deleted User",
  }));
  const recentDrops = store.drops.slice(0, 6);

  return NextResponse.json({
    metrics,
    reports,
    recentDrops,
    settings: store.settings,
  });
}
