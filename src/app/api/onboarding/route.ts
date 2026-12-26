import { NextResponse } from "next/server";
import { z } from "zod";
import { signSessionToken } from "@/lib/auth/password";
import { SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from "@/lib/auth/session";
import { loadStoreAsync, onboardNewUser, saveStoreAsync } from "@/lib/store/localStore";
import { toSelfProfile } from "@/types/domain";

const Schema = z.object({
  full_name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(120).optional(),
  age: z.number().int().min(18).max(65),
  gender: z.enum(["woman", "man", "non_binary"]),
  interested_in: z.array(z.enum(["woman", "man", "non_binary"])).min(1),
  city: z.string().default("Bengaluru"),
  neighbourhood: z.string().min(2),
  role_title: z.string().max(80).default("Software Engineer"),
  company_type: z.string().max(80).default("Tech Startup"),
  bio: z.string().max(320).default(""),
  intent: z.enum(["serious", "open", "friends_first"]),
  verification_method: z.enum(["elitmus_id", "work_email", "digilocker"]),
  verification_proof: z.string().min(3).max(120),
  women_first_visibility: z.boolean().default(true),
  consents: z.object({
    elitmus_fresh_optin: z.boolean(),
    matching: z.boolean(),
    location: z.boolean(),
    ai_assist: z.boolean(),
  }),
  answers: z.record(z.string(), z.string()),
  prompt_question: z.string().optional(),
  prompt_answer: z.string().optional(),
  photo_data_urls: z.array(z.string()).max(4).optional(),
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
      height: z.string().optional(),
      languages: z.array(z.string()).optional(),
      drinking: z.string().optional(),
      smoking: z.string().optional(),
      diet: z.string().optional(),
      hometown: z.string().optional(),
      work_mode: z.enum(["Hybrid", "On-site", "Remote"]).optional(),
      interests: z.array(z.string()).optional(),
    })
    .optional(),
});

export async function POST(req: Request) {
  try {
    const body = Schema.parse(await req.json());
    if (!body.consents.matching) {
      return NextResponse.json(
        { error: "Matching consent is required under DPDP Act 2023 to compute Drops." },
        { status: 400 }
      );
    }
    const store = await loadStoreAsync();
    const profile = onboardNewUser(store, body);
    await saveStoreAsync(store);
    const res = NextResponse.json({ ok: true, profile: toSelfProfile(profile) });
    res.cookies.set(SESSION_COOKIE, signSessionToken(profile.id), SESSION_COOKIE_OPTIONS);
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Onboarding failed" },
      { status: 400 }
    );
  }
}
