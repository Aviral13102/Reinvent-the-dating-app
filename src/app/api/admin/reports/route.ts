import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStoreAsync, saveStoreAsync, updateSafetyReportStatus } from "@/lib/store/localStore";

const Schema = z.object({
  reportId: z.string().min(1),
  status: z.enum(["acknowledged", "resolved"]),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();
    const report = updateSafetyReportStatus(store, body.reportId, body.status);
    await saveStoreAsync(store);
    return NextResponse.json({ ok: true, report });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update report" },
      { status: 400 }
    );
  }
}
