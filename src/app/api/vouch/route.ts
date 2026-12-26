import { NextResponse } from "next/server";
import { z } from "zod";
import { addWingpersonVouch, loadStoreAsync, saveStoreAsync } from "@/lib/store/localStore";

const Schema = z.object({
  token: z.string().min(3),
  author_name: z.string().min(2).max(60),
  relation: z.string().min(2).max(60),
  quote: z.string().min(10).max(260),
});

export async function POST(req: Request) {
  try {
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();
    const res = addWingpersonVouch(store, body.token, body);
    await saveStoreAsync(store);
    return NextResponse.json({ ok: true, ...res });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not submit vouch" },
      { status: 400 }
    );
  }
}
