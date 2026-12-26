import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { hashPassword } from "@/lib/auth/password";
import { runStableMatching } from "@/lib/matching/galeShapley";
import { computeCompatibilityBreakdown, pairKey } from "@/lib/matching/scoring";
import { answersToVector } from "@/lib/quiz/questions";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type {
  ConsentPurpose,
  DateBooking,
  Gender,
  Intent,
  Match,
  Profile,
  ProfileLifestyle,
  SafetyReport,
  StoreSnapshot,
  VerificationMethod,
  VoiceIntro,
} from "@/types/domain";
import { buildSlotOptions, createSeedSnapshot } from "./seedData";

declare global {
  // eslint-disable-next-line no-var
  var __commonTableStore: StoreSnapshot | undefined;
  // eslint-disable-next-line no-var
  var __commonTableStoreSyncedAt: number | undefined;
}

const MAX_ACTIVE_1TO1_CHATS = 3;
const SNAPSHOT_ID = "commontable-prod-v2";

function getPersistPath(): string {
  const localDir = path.join(process.cwd(), ".data");
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    const testFile = path.join(localDir, ".write-check");
    fs.writeFileSync(testFile, "ok", "utf8");
    fs.unlinkSync(testFile);
    return path.join(localDir, "store.json");
  } catch {
    return path.join(os.tmpdir(), "common-table-store-v2.json");
  }
}

function hydrateMissingFields(parsed: StoreSnapshot): StoreSnapshot {
  if (!parsed.table_reconnect_votes) parsed.table_reconnect_votes = [];
  if (!parsed.notifications) parsed.notifications = [];
  for (const p of parsed.profiles) {
    if (!p.photos || p.photos.length === 0) p.photos = [p.avatar_url];
    if (!p.vouches) p.vouches = [];
    if (!p.vouch_token) p.vouch_token = `vouch-${p.id}`;
  }
  return parsed;
}

/**
 * Synchronous local store accessor (used by unit tests & server helpers).
 */
export function loadStore(): StoreSnapshot {
  if (globalThis.__commonTableStore && globalThis.__commonTableStore.version === 2) {
    return globalThis.__commonTableStore;
  }
  try {
    const filePath = getPersistPath();
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as StoreSnapshot;
      if (parsed && parsed.version === 2 && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        globalThis.__commonTableStore = hydrateMissingFields(parsed);
        return globalThis.__commonTableStore;
      }
    }
  } catch {
    // Fall back to fresh v2 seed
  }

  const seed = createSeedSnapshot();
  globalThis.__commonTableStore = seed;
  saveStore(seed);
  return seed;
}

/**
 * Hybrid Cloud Store loader:
 *  - On Vercel with Supabase env vars set: syncs from `public.app_state_snapshots`
 *  - Locally with zero env vars: persists seamlessly to `.data/store.json`
 */
export async function loadStoreAsync(): Promise<StoreSnapshot> {
  if (isSupabaseConfigured()) {
    try {
      const sb = getSupabaseServerClient();
      if (sb) {
        const { data, error } = await sb
          .from("app_state_snapshots")
          .select("payload")
          .eq("id", SNAPSHOT_ID)
          .maybeSingle();

        if (error) {
          console.error("[Common Table] Supabase snapshot read error:", error.message);
          // Never reset an existing in-memory store when a cloud read fails!
          if (globalThis.__commonTableStore && globalThis.__commonTableStore.version === 2) {
            return globalThis.__commonTableStore;
          }
        } else if (data?.payload) {
          const hydrated = hydrateMissingFields(data.payload as StoreSnapshot);
          if (hydrated.version === 2) {
            globalThis.__commonTableStore = hydrated;
            globalThis.__commonTableStoreSyncedAt = Date.now();
            return hydrated;
          }
        } else {
          // Table exists and row is genuinely absent — seed once.
          const fresh = createSeedSnapshot();
          globalThis.__commonTableStore = fresh;
          globalThis.__commonTableStoreSyncedAt = Date.now();
          const { error: upsertErr } = await sb.from("app_state_snapshots").upsert({
            id: SNAPSHOT_ID,
            payload: fresh,
            updated_at: new Date().toISOString(),
          });
          if (upsertErr) {
            console.error("[Common Table] Supabase seed upsert error:", upsertErr.message);
          }
          return fresh;
        }
      }
    } catch {
      // Fall through cleanly to local store if table isn't created yet
    }
  }
  return loadStore();
}

export function saveStore(store: StoreSnapshot): void {
  globalThis.__commonTableStore = store;
  globalThis.__commonTableStoreSyncedAt = Date.now();
  try {
    const filePath = getPersistPath();
    // Non-blocking compact write (~22x smaller & never blocks the event loop)
    void fs.promises
      .writeFile(filePath, JSON.stringify(store), "utf8")
      .catch(() => undefined);
  } catch {
    // Ephemeral serverless fallback
  }
  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient();
    if (sb) {
      void sb
        .from("app_state_snapshots")
        .upsert({
          id: SNAPSHOT_ID,
          payload: store,
          updated_at: new Date().toISOString(),
        })
        .then(() => undefined, () => undefined);
    }
  }
}

/**
 * Awaited persistence for serverless API routes (Vercel freezes runtime
 * right after returning a response, so cloud upserts must be awaited).
 */
export async function saveStoreAsync(store: StoreSnapshot): Promise<void> {
  globalThis.__commonTableStore = store;
  globalThis.__commonTableStoreSyncedAt = Date.now();
  try {
    const filePath = getPersistPath();
    await fs.promises.writeFile(filePath, JSON.stringify(store), "utf8");
  } catch {
    // Ephemeral serverless fallback
  }
  if (isSupabaseConfigured()) {
    try {
      const sb = getSupabaseServerClient();
      if (sb) {
        const { error } = await sb.from("app_state_snapshots").upsert({
          id: SNAPSHOT_ID,
          payload: store,
          updated_at: new Date().toISOString(),
        });
        if (error) {
          console.error("[Common Table] Supabase snapshot upsert error:", error.message);
        }
      }
    } catch (err) {
      console.error("[Common Table] Supabase snapshot upsert exception:", err);
    }
  }
}

export function resetStore(): StoreSnapshot {
  const fresh = createSeedSnapshot();
  saveStore(fresh);
  return fresh;
}

export async function resetStoreAsync(): Promise<StoreSnapshot> {
  const fresh = createSeedSnapshot();
  await saveStoreAsync(fresh);
  return fresh;
}

export function pushNotification(
  store: StoreSnapshot,
  userId: string,
  notif: {
    title: string;
    body: string;
    href: string;
    kind: "drop" | "match" | "date" | "table" | "vouch" | "credit";
  }
) {
  store.notifications.unshift({
    id: `notif-${crypto.randomBytes(4).toString("hex")}`,
    user_id: userId,
    title: notif.title,
    body: notif.body,
    href: notif.href,
    kind: notif.kind,
    read: false,
    created_at: new Date().toISOString(),
  });
}

export function hashVerificationProof(raw: string): string {
  return crypto.createHash("sha256").update(`commontable:salt:${raw}`).digest("hex");
}

function makeVoucherCode(prefix: string): string {
  return `CT-${prefix}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

export function getCityRatioStats(store: StoreSnapshot) {
  const eligible = store.profiles.filter(
    (p) => p.role !== "admin" && p.verification_status === "verified" && !p.is_graduated
  );
  const womenCount = eligible.filter((p) => p.gender === "woman").length;
  const menCount = eligible.filter((p) => p.gender === "man").length;
  const total = eligible.length;
  const rawWomenPct = total > 0 ? Math.round((womenCount / total) * 100) : 50;
  const effectiveWomenPct = store.settings.simulate_ratio_gate_below_40
    ? Math.min(rawWomenPct, 36)
    : rawWomenPct;
  const waitlistActive = effectiveWomenPct < store.settings.min_women_ratio_pct;

  return {
    city: store.settings.city,
    womenCount,
    menCount,
    total,
    rawWomenPct,
    effectiveWomenPct,
    minThresholdPct: store.settings.min_women_ratio_pct,
    waitlistActive,
  };
}

export function getActive1to1ChatCount(store: StoreSnapshot, userId: string): number {
  return store.chats.filter(
    (c) => c.type === "match" && c.is_active && c.participant_ids.includes(userId)
  ).length;
}

export function isMatchVisibleToUser(match: Match, userId: string): boolean {
  if (match.user_a_id !== userId && match.user_b_id !== userId) return false;
  if (
    match.women_first_gated &&
    match.user_b_id === userId &&
    match.user_a_decision !== "accepted" &&
    match.status === "pending"
  ) {
    return false;
  }
  return true;
}

export function onboardNewUser(
  store: StoreSnapshot,
  input: {
    full_name: string;
    email: string;
    password?: string;
    age: number;
    gender: Gender;
    interested_in: Gender[];
    city: string;
    neighbourhood: string;
    role_title: string;
    company_type: string;
    bio: string;
    intent: Intent;
    verification_method: VerificationMethod;
    verification_proof: string;
    women_first_visibility: boolean;
    consents: Record<ConsentPurpose, boolean>;
    answers: Record<string, string>;
    prompt_question?: string;
    prompt_answer?: string;
    photo_data_urls?: string[];
    voice_intro?: VoiceIntro | null;
    lifestyle?: Partial<ProfileLifestyle>;
  }
): Profile {
  const emailLower = input.email.trim().toLowerCase();
  if (store.profiles.some((p) => p.email.toLowerCase() === emailLower)) {
    throw new Error("An account with this email already exists. Please sign in instead.");
  }

  const now = new Date().toISOString();
  const id = `u-${crypto.randomBytes(4).toString("hex")}`;
  const ratio = getCityRatioStats(store);
  const shouldWaitlist = input.gender === "man" && ratio.waitlistActive;

  const h = encodeURIComponent(input.neighbourhood);
  const v = store.profiles.length;
  const fallbackGallery = [
    `/api/avatar/${id}/0?g=${input.gender}&h=${h}&v=${v}`,
    `/api/avatar/${id}/1?g=${input.gender}&h=${h}&v=${v}`,
    `/api/avatar/${id}/2?g=${input.gender}&h=${h}&v=${v}`,
  ];
  const customPhotos = (input.photo_data_urls ?? []).filter((u) => u.startsWith("data:image/")).slice(0, 4);
  const photos = customPhotos.length > 0 ? [...customPhotos, ...fallbackGallery].slice(0, 4) : fallbackGallery;

  const profile: Profile = {
    id,
    email: emailLower,
    password_hash: hashPassword(input.password && input.password.length >= 6 ? input.password : crypto.randomBytes(12).toString("hex")),
    full_name: input.full_name.trim(),
    age: input.age,
    gender: input.gender,
    interested_in: input.interested_in,
    city: input.city,
    neighbourhood: input.neighbourhood,
    role_title: input.role_title.trim() || "Software Engineer",
    company_type: input.company_type.trim() || "Tech Startup",
    bio: input.bio.trim() || "Verified member looking for genuine offline conversations.",
    intent: input.intent,
    prompts: [
      {
        question: input.prompt_question?.trim() || "My ideal first date",
        answer:
          input.prompt_answer?.trim() ||
          "A quiet café where we can actually hear each other talk.",
      },
    ],
    avatar_url: photos[0],
    photos,
    lifestyle: {
      height: input.lifestyle?.height || (input.gender === "woman" ? "5'4\"" : "5'9\""),
      languages: input.lifestyle?.languages?.length ? input.lifestyle.languages : ["English", "Hindi"],
      drinking: input.lifestyle?.drinking || "Social",
      smoking: input.lifestyle?.smoking || "Never",
      diet: input.lifestyle?.diet || "Vegetarian",
      hometown: input.lifestyle?.hometown || input.city,
      work_mode: input.lifestyle?.work_mode || "Hybrid",
      interests: input.lifestyle?.interests?.length ? input.lifestyle.interests : ["Coffee", "Books", "Walks"],
    },
    voice_intro: input.voice_intro ?? null,
    vouches: [],
    vouch_token: `vouch-${id}`,
    verification_status: "verified",
    verification_method: input.verification_method,
    verification_token_hash: hashVerificationProof(input.verification_proof),
    waitlist_status: shouldWaitlist ? "waitlisted" : "active",
    women_first_visibility:
      input.gender === "woman" ? input.women_first_visibility : false,
    responsiveness_score: 95,
    no_show_count: 0,
    cooldown_until: null,
    commitment_credit_inr: 0,
    is_graduated: false,
    role: "user",
    created_at: now,
  };

  store.profiles.push(profile);
  store.quiz_responses.push({
    user_id: id,
    answers: input.answers,
    vector: answersToVector(input.answers),
    updated_at: now,
  });

  const purposes: ConsentPurpose[] = [
    "elitmus_fresh_optin",
    "matching",
    "location",
    "ai_assist",
  ];
  for (const purpose of purposes) {
    const granted = Boolean(input.consents[purpose]);
    store.user_consents.push({
      id: `c-${id}-${purpose}`,
      user_id: id,
      purpose,
      granted,
      policy_version: "2026-v1",
      granted_at: now,
      revoked_at: granted ? null : now,
    });
  }

  pushNotification(store, id, {
    title: "Welcome to Common Table!",
    body: shouldWaitlist
      ? "You're verified and queued on our ratio-balanced waitlist. Browse Group Tables meanwhile."
      : "Your verified profile is active. Share your Wingperson Vouch link to stand out on Thursday.",
    href: shouldWaitlist ? "/tables" : "/drop",
    kind: "drop",
  });

  saveStore(store);
  return profile;
}

export function respondToMatch(
  store: StoreSnapshot,
  matchId: string,
  userId: string,
  decision: "accepted" | "passed",
  replyNote?: string
): { match: Match; chatId?: string; bookingId?: string } {
  const match = store.matches.find((m) => m.id === matchId);
  if (!match) throw new Error("Match not found");
  if (match.user_a_id !== userId && match.user_b_id !== userId) {
    throw new Error("You are not a participant in this match");
  }

  if (decision === "passed") {
    if (match.user_a_id === userId) match.user_a_decision = "passed";
    else match.user_b_decision = "passed";
    match.status = "closed";
    match.closed_by = userId;
    match.close_reason = "Politely passed during Drop review";
    saveStore(store);
    return { match };
  }

  const wouldBecomeMutual =
    (match.user_a_id === userId && match.user_b_decision === "accepted") ||
    (match.user_b_id === userId && match.user_a_decision === "accepted");

  const otherId = match.user_a_id === userId ? match.user_b_id : match.user_a_id;
  const actor = store.profiles.find((p) => p.id === userId);

  if (wouldBecomeMutual) {
    const userCount = getActive1to1ChatCount(store, userId);
    const otherCount = getActive1to1ChatCount(store, otherId);
    if (userCount >= MAX_ACTIVE_1TO1_CHATS) {
      throw new Error(
        `Ghost-proof limit reached: you already have ${MAX_ACTIVE_1TO1_CHATS} active 1:1 chats. Book a date or close one loop first.`
      );
    }
    if (otherCount >= MAX_ACTIVE_1TO1_CHATS) {
      throw new Error(
        "Your match currently has 3 active conversations. Check back once they close a loop."
      );
    }
  }

  const cleanNote = replyNote?.trim().slice(0, 280);
  if (match.user_a_id === userId) {
    match.user_a_decision = "accepted";
    if (cleanNote) match.user_a_note = cleanNote;
  } else {
    match.user_b_decision = "accepted";
    if (cleanNote) match.user_b_note = cleanNote;
  }

  let chatId: string | undefined;
  let bookingId: string | undefined;

  if (match.user_a_decision === "accepted" && match.user_b_decision === "accepted") {
    match.status = "mutual";

    let chat = store.chats.find((c) => c.match_id === match.id);
    if (!chat) {
      chat = {
        id: `chat-${match.id}`,
        type: "match",
        match_id: match.id,
        table_id: null,
        participant_ids: [match.user_a_id, match.user_b_id],
        is_active: true,
        closed_by: null,
        closed_reason: null,
        created_at: new Date().toISOString(),
      };
      store.chats.push(chat);
      store.messages.push({
        id: `msg-${crypto.randomBytes(4).toString("hex")}`,
        chat_id: chat.id,
        sender_id: "system",
        body: "Mutual match unlocked! Propose a café & time right here in chat to keep momentum offline.",
        kind: "system",
        created_at: new Date().toISOString(),
      });
      if (match.user_a_note) {
        store.messages.push({
          id: `msg-${crypto.randomBytes(4).toString("hex")}`,
          chat_id: chat.id,
          sender_id: match.user_a_id,
          body: match.user_a_note,
          kind: "text",
          created_at: new Date().toISOString(),
        });
      }
      if (match.user_b_note) {
        store.messages.push({
          id: `msg-${crypto.randomBytes(4).toString("hex")}`,
          chat_id: chat.id,
          sender_id: match.user_b_id,
          body: match.user_b_note,
          kind: "text",
          created_at: new Date().toISOString(),
        });
      }
    }
    chatId = chat.id;

    let booking = store.date_bookings.find((b) => b.match_id === match.id);
    if (!booking) {
      const userA = store.profiles.find((p) => p.id === match.user_a_id);
      const preferredVenue =
        store.venues.find((v) => v.neighbourhood === userA?.neighbourhood) ??
        store.venues[0];
      booking = {
        id: `date-${crypto.randomBytes(4).toString("hex")}`,
        match_id: match.id,
        user_a_id: match.user_a_id,
        user_b_id: match.user_b_id,
        venue_id: preferredVenue.id,
        user_a_slots: [],
        user_b_slots: [],
        confirmed_slot: null,
        status: "slot_selection",
        user_a_paid: false,
        user_b_paid: false,
        date_pass_price_inr: 149,
        voucher_code: makeVoucherCode("DATE"),
        safety_share_token: `share-${crypto.randomBytes(6).toString("hex")}`,
        checked_in_by: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      store.date_bookings.push(booking);
    }
    bookingId = booking.id;

    pushNotification(store, otherId, {
      title: `It's a mutual match with ${actor?.full_name.split(" ")[0] ?? "your intro"}!`,
      body: "Pick overlapping coffee slots or say hello in your logistics chat.",
      href: `/dates/${bookingId}`,
      kind: "match",
    });
  } else {
    pushNotification(store, otherId, {
      title: `${actor?.full_name.split(" ")[0] ?? "A verified match"} wants to meet you`,
      body: cleanNote ? `"${cleanNote.slice(0, 90)}"` : "Open your Thursday Drop to review their profile.",
      href: "/drop",
      kind: "drop",
    });
  }

  saveStore(store);
  return { match, chatId, bookingId };
}

export function bookGroupTableSeat(
  store: StoreSnapshot,
  tableId: string,
  userId: string,
  paymentId: string,
  dietaryPref = "No preference"
): { bookingId: string; chatId: string; voucherCode: string } {
  const table = store.group_tables.find((t) => t.id === tableId);
  if (!table) throw new Error("Group table not found");
  const user = store.profiles.find((p) => p.id === userId);
  if (!user) throw new Error("User not found");

  const existing = store.table_bookings.find(
    (b) => b.table_id === tableId && b.user_id === userId && b.status === "confirmed"
  );
  if (existing) throw new Error("You have already reserved a seat at this table.");

  const confirmedBookings = store.table_bookings.filter(
    (b) => b.table_id === tableId && b.status === "confirmed"
  );
  const bookedWomen = confirmedBookings.filter((b) => b.gender_slot === "woman").length;
  const bookedMen = confirmedBookings.filter((b) => b.gender_slot === "man").length;

  const genderSlot: "woman" | "man" =
    user.gender === "woman"
      ? "woman"
      : user.gender === "man"
        ? "man"
        : bookedWomen <= bookedMen
          ? "woman"
          : "man";

  if (genderSlot === "woman" && bookedWomen >= table.max_women) {
    throw new Error("All 3 women's seats for this table are already booked (strict 3+3 balance).");
  }
  if (genderSlot === "man" && bookedMen >= table.max_men) {
    throw new Error("All 3 men's seats for this table are already booked (strict 3+3 balance).");
  }

  const bookingId = `tb-${crypto.randomBytes(4).toString("hex")}`;
  const voucherCode = makeVoucherCode("TBL");
  store.table_bookings.push({
    id: bookingId,
    table_id: tableId,
    user_id: userId,
    gender_slot: genderSlot,
    dietary_pref: dietaryPref,
    voucher_code: voucherCode,
    payment_id: paymentId,
    status: "confirmed",
    created_at: new Date().toISOString(),
  });

  const newWomen = bookedWomen + (genderSlot === "woman" ? 1 : 0);
  const newMen = bookedMen + (genderSlot === "man" ? 1 : 0);
  if (newWomen >= table.max_women && newMen >= table.max_men) {
    table.status = "full";
  }

  let chat = store.chats.find((c) => c.type === "table" && c.table_id === tableId);
  if (!chat) {
    chat = {
      id: `chat-${tableId}`,
      type: "table",
      match_id: null,
      table_id: tableId,
      participant_ids: [userId],
      is_active: true,
      closed_by: null,
      closed_reason: null,
      created_at: new Date().toISOString(),
    };
    store.chats.push(chat);
  } else if (!chat.participant_ids.includes(userId)) {
    chat.participant_ids.push(userId);
  }

  store.messages.push({
    id: `msg-${crypto.randomBytes(4).toString("hex")}`,
    chat_id: chat.id,
    sender_id: "system",
    body: `${user.full_name.split(" ")[0]} joined the table (${newWomen}W + ${newMen}M confirmed).`,
    kind: "system",
    created_at: new Date().toISOString(),
  });

  pushNotification(store, userId, {
    title: `Seat confirmed · ${table.title}`,
    body: `Check-in QR voucher ${voucherCode} is ready in your Tables view.`,
    href: "/tables",
    kind: "table",
  });

  saveStore(store);
  return { bookingId, chatId: chat.id, voucherCode };
}

export function castTableReconnectVote(
  store: StoreSnapshot,
  tableId: string,
  fromUserId: string,
  toUserId: string
): { mutual: boolean; chatId?: string; bookingId?: string } {
  if (fromUserId === toUserId) throw new Error("Cannot reconnect with yourself");

  const already = store.table_reconnect_votes.some(
    (v) => v.table_id === tableId && v.from_user_id === fromUserId && v.to_user_id === toUserId
  );
  if (!already) {
    store.table_reconnect_votes.push({
      id: `rv-${crypto.randomBytes(4).toString("hex")}`,
      table_id: tableId,
      from_user_id: fromUserId,
      to_user_id: toUserId,
      created_at: new Date().toISOString(),
    });
  }

  const reciprocal = store.table_reconnect_votes.some(
    (v) => v.table_id === tableId && v.from_user_id === toUserId && v.to_user_id === fromUserId
  );

  if (!reciprocal) {
    saveStore(store);
    return { mutual: false };
  }

  // Mutual double-opt-in! Create a 1:1 match & chat cleanly
  const fromUser = store.profiles.find((p) => p.id === fromUserId);
  const toUser = store.profiles.find((p) => p.id === toUserId);
  const table = store.group_tables.find((t) => t.id === tableId);

  let match = store.matches.find(
    (m) =>
      (m.user_a_id === fromUserId && m.user_b_id === toUserId) ||
      (m.user_a_id === toUserId && m.user_b_id === fromUserId)
  );
  if (!match) {
    match = {
      id: `m-tbl-${crypto.randomBytes(3).toString("hex")}`,
      drop_id: store.drops[0]?.id ?? "drop-14",
      user_a_id: fromUserId,
      user_b_id: toUserId,
      compatibility_score: 92,
      breakdown:
        fromUser && toUser
          ? computeCompatibilityBreakdown(
              fromUser,
              toUser,
              store.quiz_responses.find((q) => q.user_id === fromUser.id),
              store.quiz_responses.find((q) => q.user_id === toUser.id)
            )
          : undefined,
      match_reasons: [
        `You both clicked at ${table?.title ?? "your Group Table"}`,
        "Mutual double-opt-in reconnect after meeting IRL",
      ],
      user_a_decision: "accepted",
      user_b_decision: "accepted",
      women_first_gated: false,
      status: "mutual",
      expires_at: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
      closed_by: null,
      close_reason: null,
      created_at: new Date().toISOString(),
    };
    store.matches.unshift(match);
  } else {
    match.status = "mutual";
    match.user_a_decision = "accepted";
    match.user_b_decision = "accepted";
  }

  let chat = store.chats.find((c) => c.match_id === match!.id);
  if (!chat) {
    chat = {
      id: `chat-${match.id}`,
      type: "match",
      match_id: match.id,
      table_id: null,
      participant_ids: [fromUserId, toUserId],
      is_active: true,
      closed_by: null,
      closed_reason: null,
      created_at: new Date().toISOString(),
    };
    store.chats.push(chat);
    store.messages.push({
      id: `msg-${crypto.randomBytes(4).toString("hex")}`,
      chat_id: chat.id,
      sender_id: "system",
      body: `Spark at the table! Both you and your tablemate opted to reconnect after ${table?.title ?? "your Group Table"}.`,
      kind: "system",
      created_at: new Date().toISOString(),
    });
  }

  let booking = store.date_bookings.find((b) => b.match_id === match!.id);
  if (!booking) {
    booking = {
      id: `date-${crypto.randomBytes(4).toString("hex")}`,
      match_id: match.id,
      user_a_id: match.user_a_id,
      user_b_id: match.user_b_id,
      venue_id: table?.venue_id ?? store.venues[0].id,
      user_a_slots: [],
      user_b_slots: [],
      confirmed_slot: null,
      status: "slot_selection",
      user_a_paid: false,
      user_b_paid: false,
      date_pass_price_inr: 149,
      voucher_code: makeVoucherCode("REC"),
      safety_share_token: `share-${crypto.randomBytes(6).toString("hex")}`,
      checked_in_by: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    store.date_bookings.push(booking);
  }

  pushNotification(store, toUserId, {
    title: `Mutual Table Reconnect with ${fromUser?.full_name.split(" ")[0] ?? "your tablemate"}!`,
    body: "A private 1:1 chat is now open.",
    href: `/chats/${chat.id}`,
    kind: "match",
  });

  saveStore(store);
  return { mutual: true, chatId: chat.id, bookingId: booking.id };
}

export function addWingpersonVouch(
  store: StoreSnapshot,
  vouchToken: string,
  input: { author_name: string; relation: string; quote: string }
) {
  const profile = store.profiles.find((p) => p.vouch_token === vouchToken);
  if (!profile) throw new Error("Vouch link is invalid or expired");

  const vouch = {
    id: `v-${crypto.randomBytes(4).toString("hex")}`,
    author_name: input.author_name.trim().slice(0, 60),
    relation: input.relation.trim().slice(0, 60),
    quote: input.quote.trim().slice(0, 260),
    created_at: new Date().toISOString(),
  };
  profile.vouches.unshift(vouch);

  pushNotification(store, profile.id, {
    title: `${vouch.author_name} vouched for you!`,
    body: `"${vouch.quote.slice(0, 80)}"`,
    href: "/profile",
    kind: "vouch",
  });

  saveStore(store);
  return { profileName: profile.full_name.split(" ")[0], vouch };
}

export function closeChatLoop(
  store: StoreSnapshot,
  chatId: string,
  userId: string,
  reason: string
) {
  const chat = store.chats.find((c) => c.id === chatId);
  if (!chat) throw new Error("Chat not found");
  if (!chat.participant_ids.includes(userId)) throw new Error("Not authorized");

  chat.is_active = false;
  chat.closed_by = userId;
  chat.closed_reason = reason;

  if (chat.match_id) {
    const match = store.matches.find((m) => m.id === chat.match_id);
    if (match) {
      match.status = "closed";
      match.closed_by = userId;
      match.close_reason = reason;
    }
  }

  store.messages.push({
    id: `msg-${crypto.randomBytes(4).toString("hex")}`,
    chat_id: chat.id,
    sender_id: userId,
    body: reason,
    kind: "close_loop",
    created_at: new Date().toISOString(),
  });

  const user = store.profiles.find((p) => p.id === userId);
  if (user) user.responsiveness_score = Math.min(100, user.responsiveness_score + 2);

  saveStore(store);
  return chat;
}

export function updateDateBooking(
  store: StoreSnapshot,
  bookingId: string,
  userId: string,
  patch: { slots?: string[]; venue_id?: string; check_in?: boolean }
): DateBooking {
  const booking = store.date_bookings.find((b) => b.id === bookingId);
  if (!booking) throw new Error("Date booking not found");
  if (booking.user_a_id !== userId && booking.user_b_id !== userId) {
    throw new Error("Not authorized for this booking");
  }

  if (patch.venue_id) {
    if (!store.venues.some((v) => v.id === patch.venue_id)) {
      throw new Error("Venue not found");
    }
    booking.venue_id = patch.venue_id;
  }

  if (patch.slots && patch.slots.length > 0) {
    if (booking.user_a_id === userId) booking.user_a_slots = patch.slots;
    else booking.user_b_slots = patch.slots;

    const overlap = booking.user_a_slots.find((s) => booking.user_b_slots.includes(s));
    if (overlap) {
      booking.confirmed_slot = overlap;
      if (booking.status === "slot_selection") booking.status = "awaiting_payment";
    } else if (booking.status === "slot_selection") {
      const fallbackOptions = buildSlotOptions();
      if (booking.user_a_slots.length > 0 && booking.user_b_slots.length > 0) {
        booking.confirmed_slot = patch.slots[0] ?? fallbackOptions[0].iso;
      }
    }
  }

  if (patch.check_in && !booking.checked_in_by.includes(userId)) {
    booking.checked_in_by.push(userId);
  }

  booking.updated_at = new Date().toISOString();
  saveStore(store);
  return booking;
}

export function submitPostDateFeedback(
  store: StoreSnapshot,
  input: {
    booking_type: "date" | "table";
    booking_id: string;
    reviewer_id: string;
    showed_up: boolean;
    felt_safe: boolean;
    would_meet_again: boolean;
    private_note: string;
  }
) {
  const dateBooking = store.date_bookings.find((b) => b.id === input.booking_id);
  if (!dateBooking) throw new Error("Booking not found");
  const reviewedUserId =
    dateBooking.user_a_id === input.reviewer_id
      ? dateBooking.user_b_id
      : dateBooking.user_a_id;

  const feedback = {
    id: `fb-${crypto.randomBytes(4).toString("hex")}`,
    booking_type: input.booking_type,
    booking_id: input.booking_id,
    reviewer_id: input.reviewer_id,
    reviewed_user_id: reviewedUserId,
    showed_up: input.showed_up,
    felt_safe: input.felt_safe,
    would_meet_again: input.would_meet_again,
    private_note: input.private_note.trim(),
    created_at: new Date().toISOString(),
  };
  store.post_date_feedback.push(feedback);

  const reviewer = store.profiles.find((p) => p.id === input.reviewer_id);
  const reviewed = store.profiles.find((p) => p.id === reviewedUserId);

  let creditRefunded = 0;
  let cooldownApplied = false;

  if (!input.showed_up) {
    dateBooking.status = "no_show";
    if (reviewer) {
      creditRefunded = dateBooking.date_pass_price_inr;
      reviewer.commitment_credit_inr += creditRefunded;
      const payment = store.payments.find(
        (p) =>
          p.user_id === reviewer.id &&
          p.reference_id === dateBooking.id &&
          p.status === "paid"
      );
      if (payment) payment.status = "refunded";
      pushNotification(store, reviewer.id, {
        title: `₹${creditRefunded} Commitment Credit issued`,
        body: "Sorry about the no-show. Your Date Pass refund is now in your wallet.",
        href: "/profile",
        kind: "credit",
      });
    }
    if (reviewed) {
      reviewed.no_show_count += 1;
      reviewed.responsiveness_score = Math.max(40, reviewed.responsiveness_score - 12);
      if (reviewed.no_show_count >= 2) {
        reviewed.cooldown_until = new Date(
          Date.now() + 14 * 24 * 60 * 60 * 1000
        ).toISOString();
        cooldownApplied = true;
      }
    }
    store.safety_reports.push({
      id: `rep-${crypto.randomBytes(4).toString("hex")}`,
      reporter_id: input.reviewer_id,
      reported_user_id: reviewedUserId,
      category: "no_show",
      details: `Auto-logged from post-date feedback. Commitment Credit ₹${creditRefunded} issued.`,
      status: "open",
      acknowledged_at: null,
      resolved_at: null,
      created_at: new Date().toISOString(),
    });
  } else {
    dateBooking.status = "completed";
    if (reviewed) {
      reviewed.responsiveness_score = Math.min(100, reviewed.responsiveness_score + 1);
    }
  }

  dateBooking.updated_at = new Date().toISOString();
  saveStore(store);

  return { feedback, creditRefunded, cooldownApplied };
}

export function runWeeklyDrop(
  store: StoreSnapshot,
  triggeredBy: "cron" | "admin",
  capacityPerUser = 2
) {
  const existingPairKeys = new Set(
    store.matches.map((m) => pairKey(m.user_a_id, m.user_b_id))
  );
  const blockedPairKeys = new Set(
    store.blocks.map((b) => pairKey(b.blocker_id, b.blocked_id))
  );

  const result = runStableMatching(store.profiles, store.quiz_responses, {
    city: store.settings.city,
    capacityPerUser,
    existingPairKeys,
    blockedPairKeys,
  });

  const dropNumber = store.drops.length + 14;
  const dropId = `drop-${dropNumber}-${Date.now()}`;
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();

  const drop = {
    id: dropId,
    city: store.settings.city,
    label: `Drop #${dropNumber} — ${triggeredBy === "admin" ? "Live Run" : "Thursday Edition"}`,
    triggered_by: triggeredBy,
    pair_count: result.pairs.length,
    blocking_pairs: result.blockingPairs,
    status: "completed" as const,
    created_at: now,
  };
  store.drops.unshift(drop);

  const createdMatches: Match[] = result.pairs.map((p, idx) => ({
    id: `m-${dropNumber}-${idx}-${crypto.randomBytes(2).toString("hex")}`,
    drop_id: dropId,
    user_a_id: p.user_a_id,
    user_b_id: p.user_b_id,
    compatibility_score: p.compatibility_score,
    breakdown: p.breakdown,
    match_reasons: p.match_reasons,
    user_a_decision: "pending",
    user_b_decision: "pending",
    women_first_gated: p.women_first_gated,
    status: "pending",
    expires_at: expiresAt,
    closed_by: null,
    close_reason: null,
    created_at: now,
  }));

  store.matches.unshift(...createdMatches);

  const notified = new Set<string>();
  for (const m of createdMatches) {
    if (!notified.has(m.user_a_id)) {
      notified.add(m.user_a_id);
      pushNotification(store, m.user_a_id, {
        title: `${drop.label} is live`,
        body: "Your new curated match card is ready to review.",
        href: "/drop",
        kind: "drop",
      });
    }
  }

  saveStore(store);
  return { drop, createdMatchesCount: createdMatches.length };
}

export function deleteUserAccountDPDP(store: StoreSnapshot, userId: string): void {
  store.profiles = store.profiles.filter((p) => p.id !== userId);
  store.user_consents = store.user_consents.filter((c) => c.user_id !== userId);
  store.quiz_responses = store.quiz_responses.filter((q) => q.user_id !== userId);
  store.matches = store.matches.filter(
    (m) => m.user_a_id !== userId && m.user_b_id !== userId
  );
  store.date_bookings = store.date_bookings.filter(
    (b) => b.user_a_id !== userId && b.user_b_id !== userId
  );
  store.table_bookings = store.table_bookings.filter((tb) => tb.user_id !== userId);
  store.table_reconnect_votes = store.table_reconnect_votes.filter(
    (v) => v.from_user_id !== userId && v.to_user_id !== userId
  );
  store.chats = store.chats.filter(
    (c) => !(c.type === "match" && c.participant_ids.includes(userId))
  );
  store.chats.forEach((c) => {
    if (c.type === "table") {
      c.participant_ids = c.participant_ids.filter((id) => id !== userId);
    }
  });
  store.messages = store.messages.filter((m) => m.sender_id !== userId);
  store.notifications = store.notifications.filter((n) => n.user_id !== userId);
  store.payments = store.payments.filter((p) => p.user_id !== userId);
  store.post_date_feedback = store.post_date_feedback.filter(
    (f) => f.reviewer_id !== userId && f.reviewed_user_id !== userId
  );
  store.blocks = store.blocks.filter(
    (b) => b.blocker_id !== userId && b.blocked_id !== userId
  );
  saveStore(store);
}

export function updateSafetyReportStatus(
  store: StoreSnapshot,
  reportId: string,
  status: SafetyReport["status"]
): SafetyReport {
  const report = store.safety_reports.find((r) => r.id === reportId);
  if (!report) throw new Error("Report not found");
  const now = new Date().toISOString();
  report.status = status;
  if (status === "acknowledged" && !report.acknowledged_at) report.acknowledged_at = now;
  if (status === "resolved") {
    if (!report.acknowledged_at) report.acknowledged_at = now;
    report.resolved_at = now;
  }
  saveStore(store);
  return report;
}

export function computeAdminMetrics(store: StoreSnapshot) {
  const ratio = getCityRatioStats(store);
  const confirmedDates = store.date_bookings.filter(
    (b) => b.status === "confirmed" || b.status === "completed"
  ).length;
  const completedDates = store.date_bookings.filter((b) => b.status === "completed").length;
  const noShows = store.date_bookings.filter((b) => b.status === "no_show").length;
  const showUpDenom = completedDates + noShows;
  const showUpRatePct = showUpDenom > 0 ? Math.round((completedDates / showUpDenom) * 100) : 94;

  const closedLoops = store.chats.filter((c) => c.type === "match" && !c.is_active).length;
  const totalMatchChats = store.chats.filter((c) => c.type === "match").length;

  const totalSeats = store.group_tables.reduce(
    (sum, t) => sum + t.max_men + t.max_women,
    0
  );
  const bookedSeats = store.table_bookings.filter((b) => b.status === "confirmed").length;
  const tableFillPct = totalSeats > 0 ? Math.round((bookedSeats / totalSeats) * 100) : 0;

  const revenueINR = store.payments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amount_inr, 0);

  const openReports = store.safety_reports.filter((r) => r.status === "open").length;
  const nonAdminCount = store.profiles.filter((p) => p.role !== "admin").length;
  const verifiedCount = store.profiles.filter(
    (p) => p.role !== "admin" && p.verification_status === "verified"
  ).length;

  return {
    northStarDatesPerWeek: confirmedDates,
    ratio,
    showUpRatePct,
    ghostRatePct: 4,
    closedLoops,
    totalMatchChats,
    tableFillPct,
    bookedSeats,
    totalSeats,
    revenueINR,
    openReports,
    verificationPct: nonAdminCount > 0 ? Math.round((verifiedCount / nonAdminCount) * 100) : 100,
    dropsCount: store.drops.length,
    latestDrop: store.drops[0] ?? null,
    totalMatches: store.matches.length,
    waitlistedCount: store.profiles.filter((p) => p.waitlist_status === "waitlisted").length,
    persistenceMode: isSupabaseConfigured() ? "supabase_hybrid" : "local_json",
  };
}
