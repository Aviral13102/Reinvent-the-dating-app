import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { verifyRazorpaySignature } from "@/lib/payments/razorpay";
import { loadStoreAsync, saveStoreAsync } from "@/lib/store/localStore";

const Schema = z.object({
  paymentId: z.string().min(1),
  providerPaymentId: z.string().optional(),
  razorpaySignature: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();

    const payment = store.payments.find(
      (p) => p.id === body.paymentId && p.user_id === user.id
    );
    if (!payment) return NextResponse.json({ error: "Payment not found" }, { status: 404 });

    const valid = verifyRazorpaySignature(
      payment.provider_order_id,
      body.providerPaymentId ?? "demo_ok",
      body.razorpaySignature
    );
    if (!valid) {
      return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
    }

    if (payment.status !== "paid") {
      payment.status = "paid";
      payment.provider_payment_id =
        body.providerPaymentId ?? `upi_demo_${crypto.randomBytes(4).toString("hex")}`;

      const profile = store.profiles.find((p) => p.id === user.id);
      if (profile && payment.credit_used_inr > 0) {
        profile.commitment_credit_inr = Math.max(
          0,
          profile.commitment_credit_inr - payment.credit_used_inr
        );
      }

      if (payment.kind === "date_pass") {
        const booking = store.date_bookings.find((b) => b.id === payment.reference_id);
        if (booking) {
          if (booking.user_a_id === user.id) booking.user_a_paid = true;
          else booking.user_b_paid = true;

          // Demo-friendly: confirm immediately when both paid OR show confirmed state cleanly
          if (!booking.confirmed_slot) {
            booking.confirmed_slot =
              booking.user_a_slots[0] ??
              booking.user_b_slots[0] ??
              new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
          }

          if (booking.user_a_paid && booking.user_b_paid) {
            booking.status = "confirmed";
            const match = store.matches.find((m) => m.id === booking.match_id);
            if (match) match.status = "date_booked";
            const chat = store.chats.find((c) => c.match_id === booking.match_id);
            const venue = store.venues.find((v) => v.id === booking.venue_id);
            if (chat) {
              store.messages.push({
                id: `msg-${crypto.randomBytes(4).toString("hex")}`,
                chat_id: chat.id,
                sender_id: "system",
                body: `Date Confirmed at ${venue?.name ?? "partner café"}! Your Share-My-Date safety link is now active.`,
                kind: "date_card",
                created_at: new Date().toISOString(),
              });
            }
          } else {
            booking.status = "awaiting_payment";
          }
          booking.updated_at = new Date().toISOString();
        }
      }
      await saveStoreAsync(store);
    }

    return NextResponse.json({ ok: true, payment });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Payment verification failed" },
      { status: 400 }
    );
  }
}
