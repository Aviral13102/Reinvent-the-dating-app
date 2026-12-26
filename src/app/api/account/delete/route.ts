import { NextResponse } from "next/server";
import { getCurrentUser, SESSION_COOKIE } from "@/lib/auth/session";
import { deleteUserAccountDPDP, loadStoreAsync, saveStoreAsync } from "@/lib/store/localStore";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const store = await loadStoreAsync();
  deleteUserAccountDPDP(store, user.id);
  await saveStoreAsync(store);

  const res = NextResponse.json({
    ok: true,
    message: "All personal data, consents, chats, and bookings permanently erased under DPDP Act 2023.",
  });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
