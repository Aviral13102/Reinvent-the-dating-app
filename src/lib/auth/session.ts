import { cookies } from "next/headers";
import { loadStoreAsync } from "@/lib/store/localStore";
import type { Profile } from "@/types/domain";
import { verifySessionToken } from "./password";

export const SESSION_COOKIE = "ct_session";

export async function getSessionUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  return verifySessionToken(raw);
}

export async function getCurrentUser(): Promise<Profile | null> {
  const uid = await getSessionUserId();
  if (!uid) return null;
  const store = await loadStoreAsync();
  return store.profiles.find((p) => p.id === uid) ?? null;
}

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: Boolean(process.env.VERCEL || process.env.FORCE_SECURE_COOKIE === "true"),
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
};
