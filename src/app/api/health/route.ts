import { NextResponse } from "next/server";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/client";

export const dynamic = "force-dynamic";

const SNAPSHOT_ID = "commontable-prod-v2";

export async function GET() {
  const configured = isSupabaseConfigured();
  let snapshotRowFound: boolean | null = null;
  let supabaseError: string | null = null;

  if (configured) {
    try {
      const sb = getSupabaseServerClient();
      if (sb) {
        const { data, error } = await sb
          .from("app_state_snapshots")
          .select("id, updated_at")
          .eq("id", SNAPSHOT_ID)
          .maybeSingle();

        if (error) {
          supabaseError = error.message;
        } else {
          snapshotRowFound = Boolean(data);
        }
      }
    } catch (err) {
      supabaseError = err instanceof Error ? err.message : "Unknown Supabase error";
    }
  }

  return NextResponse.json(
    {
      ok: true,
      storage: configured ? "supabase_hybrid" : "ephemeral_memory",
      supabaseUrlSet: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
      serviceRoleKeySet: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      anonKeySet: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
      snapshotRowFound,
      supabaseError,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
