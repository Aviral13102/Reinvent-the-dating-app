import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStoreAsync, pushNotification, saveStoreAsync } from "@/lib/store/localStore";

const Schema = z.object({
  action: z
    .enum(["send", "propose_date", "accept_proposal", "react"])
    .default("send"),
  body: z.string().max(800).optional(),
  kind: z.enum(["text", "voice_note"]).default("text"),
  audio_data_url: z.string().optional(),
  audio_duration_sec: z.number().min(1).max(60).optional(),
  proposal: z
    .object({
      venue_id: z.string().min(1),
      slot_iso: z.string().min(1),
    })
    .optional(),
  messageId: z.string().optional(),
  emoji: z.string().max(8).optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();

    const chat = store.chats.find((c) => c.id === id);
    if (!chat) return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    if (!chat.participant_ids.includes(user.id)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (body.action === "react" && body.messageId && body.emoji) {
      const target = store.messages.find((m) => m.id === body.messageId && m.chat_id === chat.id);
      if (!target) return NextResponse.json({ error: "Message not found" }, { status: 404 });
      if (!target.reactions) target.reactions = {};
      const list = target.reactions[body.emoji] ?? [];
      if (list.includes(user.id)) {
        target.reactions[body.emoji] = list.filter((u) => u !== user.id);
        if (target.reactions[body.emoji].length === 0) delete target.reactions[body.emoji];
      } else {
        target.reactions[body.emoji] = [...list, user.id];
      }
      await saveStoreAsync(store);
      return NextResponse.json({ ok: true, message: target });
    }

    if (!chat.is_active) {
      return NextResponse.json({ error: "This loop has been politely closed." }, { status: 400 });
    }

    if (body.action === "accept_proposal" && body.messageId) {
      const target = store.messages.find((m) => m.id === body.messageId && m.chat_id === chat.id);
      if (!target || !target.proposal) {
        return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
      }
      const acceptedBy = target.proposal.accepted_by ?? [];
      if (!acceptedBy.includes(user.id)) {
        target.proposal.accepted_by = [...acceptedBy, user.id];
      }

      if (chat.match_id) {
        const booking = store.date_bookings.find((b) => b.match_id === chat.match_id);
        if (booking) {
          booking.venue_id = target.proposal.venue_id;
          booking.confirmed_slot = target.proposal.slot_iso;
          if (!booking.user_a_slots.includes(target.proposal.slot_iso)) {
            booking.user_a_slots.push(target.proposal.slot_iso);
          }
          if (!booking.user_b_slots.includes(target.proposal.slot_iso)) {
            booking.user_b_slots.push(target.proposal.slot_iso);
          }
          if (booking.status === "slot_selection") {
            booking.status = "awaiting_payment";
          }
          booking.updated_at = new Date().toISOString();
          store.messages.push({
            id: `msg-${crypto.randomBytes(4).toString("hex")}`,
            chat_id: chat.id,
            sender_id: "system",
            body: `Proposal accepted! ${target.proposal.venue_name} is locked — complete your Date Pass in the Date Card to generate the QR voucher.`,
            kind: "date_card",
            created_at: new Date().toISOString(),
          });
        }
      }
      await saveStoreAsync(store);
      return NextResponse.json({ ok: true, message: target });
    }

    if (body.action === "propose_date" && body.proposal) {
      const venue = store.venues.find((v) => v.id === body.proposal!.venue_id);
      if (!venue) return NextResponse.json({ error: "Venue not found" }, { status: 404 });
      const msg = {
        id: `msg-${crypto.randomBytes(4).toString("hex")}`,
        chat_id: chat.id,
        sender_id: user.id,
        body: `Proposed coffee at ${venue.name}`,
        kind: "date_proposal" as const,
        proposal: {
          venue_id: venue.id,
          venue_name: venue.name,
          slot_iso: body.proposal.slot_iso,
          accepted_by: [user.id],
        },
        read_by: [user.id],
        created_at: new Date().toISOString(),
      };
      store.messages.push(msg);

      const otherId = chat.participant_ids.find((p) => p !== user.id);
      if (otherId) {
        pushNotification(store, otherId, {
          title: `${user.full_name.split(" ")[0]} proposed a café date`,
          body: `${venue.name} — tap to accept right in chat.`,
          href: `/chats/${chat.id}`,
          kind: "date",
        });
      }
      await saveStoreAsync(store);
      return NextResponse.json({ ok: true, message: msg });
    }

    if (!body.body || !body.body.trim()) {
      return NextResponse.json({ error: "Message body required" }, { status: 400 });
    }

    const msg = {
      id: `msg-${crypto.randomBytes(4).toString("hex")}`,
      chat_id: chat.id,
      sender_id: user.id,
      body: body.body.trim(),
      kind: body.kind,
      audio_data_url: body.audio_data_url,
      audio_duration_sec: body.audio_duration_sec,
      read_by: [user.id],
      created_at: new Date().toISOString(),
    };
    store.messages.push(msg);
    await saveStoreAsync(store);

    return NextResponse.json({ ok: true, message: msg });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send message" },
      { status: 400 }
    );
  }
}
