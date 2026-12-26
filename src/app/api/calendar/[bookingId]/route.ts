import { NextResponse } from "next/server";
import { buildIcsInvite } from "@/lib/qrAndCalendar";
import { loadStoreAsync } from "@/lib/store/localStore";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ bookingId: string }> }
) {
  const { bookingId } = await context.params;
  const store = await loadStoreAsync();

  const dateBooking = store.date_bookings.find((b) => b.id === bookingId);
  if (dateBooking && dateBooking.confirmed_slot) {
    const venue = store.venues.find((v) => v.id === dateBooking.venue_id);
    const ics = buildIcsInvite({
      uid: dateBooking.id,
      title: `Common Table Coffee Date — ${venue?.name ?? "Bengaluru Café"}`,
      description: `Voucher: ${dateBooking.voucher_code}. ${venue?.date_pass_perk ?? "₹100 bill credit included."}`,
      location: venue ? `${venue.name}, ${venue.address}` : "Bengaluru",
      startIso: dateBooking.confirmed_slot,
      durationMinutes: 75,
    });
    return new NextResponse(ics, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="common-table-date-${dateBooking.voucher_code}.ics"`,
      },
    });
  }

  const table = store.group_tables.find((t) => t.id === bookingId);
  if (table) {
    const venue = store.venues.find((v) => v.id === table.venue_id);
    const ics = buildIcsInvite({
      uid: table.id,
      title: `Common Table Group Table: ${table.title}`,
      description: `${table.description} (${table.host_name})`,
      location: venue ? `${venue.name}, ${venue.address}` : table.neighbourhood,
      startIso: table.scheduled_at,
      durationMinutes: 105,
    });
    return new NextResponse(ics, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="common-table-${table.id}.ics"`,
      },
    });
  }

  return NextResponse.json({ error: "Event not found" }, { status: 404 });
}
