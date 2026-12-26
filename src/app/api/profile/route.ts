import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { answersToVector } from "@/lib/quiz/questions";
import { loadStoreAsync, saveStoreAsync } from "@/lib/store/localStore";
import { toSelfProfile, type ConsentPurpose } from "@/types/domain";

const Schema = z.object({
  women_first_visibility: z.boolean().optional(),
  is_graduated: z.boolean().optional(),
  intent: z.enum(["serious", "open", "friends_first"]).optional(),
  neighbourhood: z.string().optional(),
  role_title: z.string().max(80).optional(),
  company_type: z.string().max(80).optional(),
  bio: z.string().max(320).optional(),
  prompts: z
    .array(z.object({ question: z.string().min(2).max(120), answer: z.string().min(2).max(260) }))
    .max(3)
    .optional(),
  photos: z.array(z.string()).min(1).max(4).optional(),
  voice_intro: z
    .object({
      transcript: z.string().max(300),
      duration_sec: z.number().min(1).max(45),
      audio_data_url: z.string().optional(),
    })
    .nullable()
    .optional(),
  lifestyle: z
    .object({
      height: z.string(),
      languages: z.array(z.string()),
      drinking: z.string(),
      smoking: z.string(),
      diet: z.string(),
      hometown: z.string(),
      work_mode: z.enum(["Hybrid", "On-site", "Remote"]),
      interests: z.array(z.string()),
    })
    .optional(),
  quiz_answers: z.record(z.string(), z.string()).optional(),
  consent_update: z
    .object({
      purpose: z.enum(["elitmus_fresh_optin", "matching", "location", "ai_assist"]),
      granted: z.boolean(),
    })
    .optional(),
});

export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = Schema.parse(await req.json());
    const store = await loadStoreAsync();
    const profile = store.profiles.find((p) => p.id === user.id);
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    if (typeof body.women_first_visibility === "boolean") {
      profile.women_first_visibility = body.women_first_visibility;
    }
    if (typeof body.is_graduated === "boolean") profile.is_graduated = body.is_graduated;
    if (body.intent) profile.intent = body.intent;
    if (body.neighbourhood) profile.neighbourhood = body.neighbourhood;
    if (body.role_title !== undefined) profile.role_title = body.role_title.trim();
    if (body.company_type !== undefined) profile.company_type = body.company_type.trim();
    if (typeof body.bio === "string") profile.bio = body.bio;
    if (body.prompts) profile.prompts = body.prompts;
    if (body.photos) {
      profile.photos = body.photos;
      profile.avatar_url = body.photos[0];
    }
    if (body.voice_intro !== undefined) profile.voice_intro = body.voice_intro;
    if (body.lifestyle) profile.lifestyle = body.lifestyle;

    if (body.quiz_answers) {
      const existingQ = store.quiz_responses.find((q) => q.user_id === user.id);
      const vector = answersToVector(body.quiz_answers);
      if (existingQ) {
        existingQ.answers = body.quiz_answers;
        existingQ.vector = vector;
        existingQ.updated_at = new Date().toISOString();
      } else {
        store.quiz_responses.push({
          user_id: user.id,
          answers: body.quiz_answers,
          vector,
          updated_at: new Date().toISOString(),
        });
      }
    }

    if (body.consent_update) {
      const { purpose, granted } = body.consent_update;
      const now = new Date().toISOString();
      const existing = store.user_consents.find(
        (c) => c.user_id === user.id && c.purpose === (purpose as ConsentPurpose)
      );
      if (existing) {
        existing.granted = granted;
        existing.revoked_at = granted ? null : now;
      } else {
        store.user_consents.push({
          id: `c-${user.id}-${purpose}`,
          user_id: user.id,
          purpose,
          granted,
          policy_version: "2026-v1",
          granted_at: now,
          revoked_at: granted ? null : now,
        });
      }
    }

    await saveStoreAsync(store);
    return NextResponse.json({
      ok: true,
      profile: toSelfProfile(profile),
      consents: store.user_consents.filter((c) => c.user_id === user.id),
      quiz: store.quiz_responses.find((q) => q.user_id === user.id) ?? null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 400 }
    );
  }
}
