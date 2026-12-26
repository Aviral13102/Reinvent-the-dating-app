import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { getCityRatioStats, loadStoreAsync, saveStoreAsync } from "@/lib/store/localStore";

const Schema = z.object({
  simulate_ratio_gate_below_40: z.boolean(),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();
    store.settings.simulate_ratio_gate_below_40 = body.simulate_ratio_gate_below_40;
    await saveStoreAsync(store);
    return NextResponse.json({
      ok: true,
      settings: store.settings,
      ratio: getCityRatioStats(store),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update settings" },
      { status: 400 }
    );
  }
}
