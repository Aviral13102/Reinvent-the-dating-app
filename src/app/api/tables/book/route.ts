import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { bookGroupTableSeat, loadStoreAsync, saveStoreAsync } from "@/lib/store/localStore";

const Schema = z.object({
  tableId: z.string().min(1),
  useCredit: z.boolean().default(false),
  dietaryPref: z.string().max(60).default("No preference"),
  upiVpa: z.string().max(80).optional(),
  provider: z.enum(["upi_intent", "demo_upi", "razorpay_test"]).default("upi_intent"),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();

    const table = store.group_tables.find((t) => t.id === body.tableId);
    if (!table) return NextResponse.json({ error: "Table not found" }, { status: 404 });

    const profile = store.profiles.find((p) => p.id === user.id)!;
    const creditUsed = body.useCredit
      ? Math.min(profile.commitment_credit_inr, table.ticket_price_inr)
      : 0;
    const payable = table.ticket_price_inr - creditUsed;

    const paymentId = `pay-${crypto.randomBytes(4).toString("hex")}`;
    const result = bookGroupTableSeat(store, body.tableId, user.id, paymentId, body.dietaryPref);

    profile.commitment_credit_inr -= creditUsed;
    store.payments.push({
      id: paymentId,
      user_id: user.id,
      kind: "table_ticket",
      reference_id: body.tableId,
      amount_inr: payable,
      credit_used_inr: creditUsed,
      provider: payable === 0 ? "commitment_credit" : body.provider,
      upi_vpa: body.upiVpa,
      provider_order_id: `order_tbl_${crypto.randomBytes(4).toString("hex")}`,
      provider_payment_id: `upi_tbl_${crypto.randomBytes(4).toString("hex")}`,
      status: "paid",
      created_at: new Date().toISOString(),
    });
    await saveStoreAsync(store);

    return NextResponse.json({ ok: true, ...result, paymentId, payable, creditUsed });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not book table seat" },
      { status: 400 }
    );
  }
}
