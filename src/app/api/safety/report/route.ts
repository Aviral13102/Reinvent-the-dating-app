import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStoreAsync, saveStoreAsync } from "@/lib/store/localStore";

const Schema = z.object({
  reportedUserId: z.string().min(1),
  category: z.enum([
    "harassment",
    "fake_profile",
    "no_show",
    "off_platform_safety",
    "other",
  ]),
  details: z.string().min(5).max(500),
  alsoBlock: z.boolean().default(true),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();

    const report = {
      id: `rep-${crypto.randomBytes(4).toString("hex")}`,
      reporter_id: user.id,
      reported_user_id: body.reportedUserId,
      category: body.category,
      details: body.details.trim(),
      status: "open" as const,
      acknowledged_at: null,
      resolved_at: null,
      created_at: new Date().toISOString(),
    };
    store.safety_reports.unshift(report);

    if (body.alsoBlock) {
      const exists = store.blocks.some(
        (b) => b.blocker_id === user.id && b.blocked_id === body.reportedUserId
      );
      if (!exists) {
        store.blocks.push({
          id: `blk-${crypto.randomBytes(4).toString("hex")}`,
          blocker_id: user.id,
          blocked_id: body.reportedUserId,
          created_at: new Date().toISOString(),
        });
      }
      // Close any active match/chat between them
      for (const m of store.matches) {
        const pair =
          (m.user_a_id === user.id && m.user_b_id === body.reportedUserId) ||
          (m.user_b_id === user.id && m.user_a_id === body.reportedUserId);
        if (pair) {
          m.status = "closed";
          m.close_reason = "Closed via safety report";
        }
      }
      for (const c of store.chats) {
        if (
          c.type === "match" &&
          c.participant_ids.includes(user.id) &&
          c.participant_ids.includes(body.reportedUserId)
        ) {
          c.is_active = false;
          c.closed_reason = "Closed via safety report";
        }
      }
    }

    await saveStoreAsync(store);
    return NextResponse.json({ ok: true, report });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not file safety report" },
      { status: 400 }
    );
  }
}
