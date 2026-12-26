import { NextResponse } from "next/server";
import { z } from "zod";
import { signSessionToken, verifySeedOrPbkdf2Password } from "@/lib/auth/password";
import { SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from "@/lib/auth/session";
import { loadStoreAsync } from "@/lib/store/localStore";
import { toSelfProfile } from "@/types/domain";

const Schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();
    const user = store.profiles.find(
      (p) => p.email.toLowerCase() === body.email.trim().toLowerCase()
    );
    if (!user || !verifySeedOrPbkdf2Password(body.password, user.password_hash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = signSessionToken(user.id);
    const res = NextResponse.json({ ok: true, user: toSelfProfile(user) });
    res.cookies.set(SESSION_COOKIE, token, SESSION_COOKIE_OPTIONS);
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid login request" },
      { status: 400 }
    );
  }
}
