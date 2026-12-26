import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createPaymentOrder } from "@/lib/payments/razorpay";
import { loadStoreAsync, saveStoreAsync } from "@/lib/store/localStore";

const Schema = z.object({
  kind: z.enum(["date_pass", "table_ticket"]),
  referenceId: z.string().min(1),
  useCredit: z.boolean().default(true),
  upiVpa: z.string().max(80).optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();
    const profile = store.profiles.find((p) => p.id === user.id)!;

    let basePrice = 149;
    if (body.kind === "date_pass") {
      const booking = store.date_bookings.find((b) => b.id === body.referenceId);
      if (!booking) return NextResponse.json({ error: "Date booking not found" }, { status: 404 });
      basePrice = booking.date_pass_price_inr;
    } else {
      const table = store.group_tables.find((t) => t.id === body.referenceId);
      if (!table) return NextResponse.json({ error: "Group table not found" }, { status: 404 });
      basePrice = table.ticket_price_inr;
    }

    const creditUsed = body.useCredit
      ? Math.min(profile.commitment_credit_inr, basePrice)
      : 0;
    const payable = basePrice - creditUsed;

    const order = await createPaymentOrder(payable, `ct_${body.kind}_${Date.now()}`);
    const paymentId = `pay-${crypto.randomBytes(4).toString("hex")}`;

    store.payments.push({
      id: paymentId,
      user_id: user.id,
      kind: body.kind,
      reference_id: body.referenceId,
      amount_inr: payable,
      credit_used_inr: creditUsed,
      provider: payable === 0 ? "commitment_credit" : order.provider === "razorpay_test" ? "razorpay_test" : "upi_intent",
      upi_vpa: body.upiVpa,
      provider_order_id: order.orderId,
      provider_payment_id: null,
      status: "created",
      created_at: new Date().toISOString(),
    });
    await saveStoreAsync(store);

    return NextResponse.json({
      ok: true,
      paymentId,
      orderId: order.orderId,
      provider: payable === 0 ? "commitment_credit" : order.provider,
      basePrice,
      creditUsed,
      payableINR: payable,
      keyId: order.keyId,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create order" },
      { status: 400 }
    );
  }
}
