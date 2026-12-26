export type Gender = "woman" | "man" | "non_binary";
export type Intent = "serious" | "open" | "friends_first";
export type VerificationStatus = "unverified" | "pending" | "verified";
export type VerificationMethod = "elitmus_id" | "work_email" | "digilocker";
export type WaitlistStatus = "active" | "waitlisted";
export type UserRole = "user" | "admin";

export type ConsentPurpose =
  | "elitmus_fresh_optin"
  | "matching"
  | "location"
  | "ai_assist";

export interface ProfilePrompt {
  question: string;
  answer: string;
}

export interface ProfileLifestyle {
  height: string;
  languages: string[];
  drinking: string;
  smoking: string;
  diet: string;
  hometown: string;
  work_mode: "Hybrid" | "On-site" | "Remote";
  interests: string[];
}

export interface VoiceIntro {
  transcript: string;
  duration_sec: number;
  audio_data_url?: string;
}

export interface WingpersonVouch {
  id: string;
  author_name: string;
  relation: string;
  quote: string;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  /** PBKDF2-SHA256 hash ("salt:hex") — never exposed in PublicProfile */
  password_hash: string;
  full_name: string;
  age: number;
  gender: Gender;
  interested_in: Gender[];
  city: string;
  neighbourhood: string;
  role_title: string;
  company_type: string;
  bio: string;
  intent: Intent;
  prompts: ProfilePrompt[];
  avatar_url: string;
  photos: string[];
  lifestyle: ProfileLifestyle;
  voice_intro: VoiceIntro | null;
  vouches: WingpersonVouch[];
  vouch_token: string;
  verification_status: VerificationStatus;
  verification_method: VerificationMethod;
  /** Non-reversible SHA-256 hash of verification proof — never raw ID or pH score */
  verification_token_hash: string;
  waitlist_status: WaitlistStatus;
  women_first_visibility: boolean;
  responsiveness_score: number; // 0-100
  no_show_count: number;
  cooldown_until: string | null;
  commitment_credit_inr: number;
  is_graduated: boolean;
  role: UserRole;
  created_at: string;
}

export interface UserConsent {
  id: string;
  user_id: string;
  purpose: ConsentPurpose;
  granted: boolean;
  policy_version: string;
  granted_at: string;
  revoked_at: string | null;
}

export interface QuizResponse {
  user_id: string;
  answers: Record<string, string>; // questionId -> optionId
  vector: number[]; // normalized length 10 [0..1]
  updated_at: string;
}

export interface Drop {
  id: string;
  city: string;
  label: string;
  triggered_by: "cron" | "admin";
  pair_count: number;
  blocking_pairs: number;
  status: "completed";
  created_at: string;
}

export type MatchDecision = "pending" | "accepted" | "passed";
export type MatchStatus = "pending" | "mutual" | "date_booked" | "closed" | "expired";

export interface CompatibilityBreakdown {
  overall: number;
  values: number;
  rhythm: number;
  proximity: number;
  communication: number;
  reliability: number;
}

export interface Match {
  id: string;
  drop_id: string;
  user_a_id: string;
  user_b_id: string;
  compatibility_score: number; // 0-100
  breakdown?: CompatibilityBreakdown;
  match_reasons: string[];
  user_a_decision: MatchDecision;
  user_b_decision: MatchDecision;
  user_a_note?: string;
  user_b_note?: string;
  /** If true, user_a (woman) sees the card first; user_b sees it only after she accepts */
  women_first_gated: boolean;
  status: MatchStatus;
  expires_at: string;
  closed_by: string | null;
  close_reason: string | null;
  created_at: string;
}

export interface Venue {
  id: string;
  name: string;
  neighbourhood: string;
  city: string;
  address: string;
  vibe_tags: string[];
  date_pass_perk: string;
  maps_url: string;
  accent_color: string;
  is_active: boolean;
}

export type DateBookingStatus =
  | "slot_selection"
  | "awaiting_payment"
  | "confirmed"
  | "completed"
  | "no_show"
  | "cancelled";

export interface DateBooking {
  id: string;
  match_id: string;
  user_a_id: string;
  user_b_id: string;
  venue_id: string;
  user_a_slots: string[]; // ISO strings
  user_b_slots: string[]; // ISO strings
  confirmed_slot: string | null;
  status: DateBookingStatus;
  user_a_paid: boolean;
  user_b_paid: boolean;
  date_pass_price_inr: number;
  voucher_code: string;
  safety_share_token: string;
  checked_in_by: string[];
  created_at: string;
  updated_at: string;
}

export interface GroupTable {
  id: string;
  venue_id: string;
  title: string;
  description: string;
  host_name: string;
  icebreaker_menu: string[];
  neighbourhood: string;
  scheduled_at: string;
  max_men: number;
  max_women: number;
  ticket_price_inr: number;
  mode: "dating" | "friends";
  status: "open" | "full" | "completed";
}

export interface TableBooking {
  id: string;
  table_id: string;
  user_id: string;
  gender_slot: "woman" | "man";
  dietary_pref: string;
  voucher_code: string;
  payment_id: string | null;
  status: "confirmed" | "cancelled";
  created_at: string;
}

export interface TableReconnectVote {
  id: string;
  table_id: string;
  from_user_id: string;
  to_user_id: string;
  created_at: string;
}

export interface Chat {
  id: string;
  type: "match" | "table";
  match_id: string | null;
  table_id: string | null;
  participant_ids: string[];
  is_active: boolean;
  closed_by: string | null;
  closed_reason: string | null;
  created_at: string;
}

export type MessageKind =
  | "text"
  | "system"
  | "close_loop"
  | "date_card"
  | "date_proposal"
  | "voice_note";

export interface MessageProposalPayload {
  venue_id: string;
  venue_name: string;
  slot_iso: string;
  accepted_by?: string[];
}

export interface Message {
  id: string;
  chat_id: string;
  sender_id: string; // "system" for system notices
  body: string;
  kind: MessageKind;
  audio_data_url?: string;
  audio_duration_sec?: number;
  proposal?: MessageProposalPayload;
  reactions?: Record<string, string[]>; // emoji -> userIds
  read_by?: string[];
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  href: string;
  kind: "drop" | "match" | "date" | "table" | "vouch" | "credit";
  read: boolean;
  created_at: string;
}

export interface Payment {
  id: string;
  user_id: string;
  kind: "date_pass" | "table_ticket" | "plus";
  reference_id: string;
  amount_inr: number;
  credit_used_inr: number;
  provider: "razorpay_test" | "upi_intent" | "demo_upi" | "commitment_credit";
  upi_vpa?: string;
  provider_order_id: string;
  provider_payment_id: string | null;
  status: "created" | "paid" | "refunded";
  created_at: string;
}

export interface PostDateFeedback {
  id: string;
  booking_type: "date" | "table";
  booking_id: string;
  reviewer_id: string;
  reviewed_user_id: string;
  showed_up: boolean;
  felt_safe: boolean;
  would_meet_again: boolean;
  private_note: string;
  created_at: string;
}

export interface SafetyReport {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  category: "harassment" | "fake_profile" | "no_show" | "off_platform_safety" | "other";
  details: string;
  status: "open" | "acknowledged" | "resolved";
  acknowledged_at: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface BlockRecord {
  id: string;
  blocker_id: string;
  blocked_id: string;
  created_at: string;
}

export interface StoreSettings {
  simulate_ratio_gate_below_40: boolean;
  city: string;
  min_women_ratio_pct: number;
}

export interface StoreSnapshot {
  version: number;
  profiles: Profile[];
  user_consents: UserConsent[];
  quiz_responses: QuizResponse[];
  drops: Drop[];
  matches: Match[];
  venues: Venue[];
  date_bookings: DateBooking[];
  group_tables: GroupTable[];
  table_bookings: TableBooking[];
  table_reconnect_votes: TableReconnectVote[];
  chats: Chat[];
  messages: Message[];
  notifications: AppNotification[];
  payments: Payment[];
  post_date_feedback: PostDateFeedback[];
  safety_reports: SafetyReport[];
  blocks: BlockRecord[];
  settings: StoreSettings;
}

/** Public-safe view of another user (never exposes email, password_hash, or verification hash) */
export type PublicProfile = Pick<
  Profile,
  | "id"
  | "full_name"
  | "age"
  | "gender"
  | "city"
  | "neighbourhood"
  | "role_title"
  | "company_type"
  | "bio"
  | "intent"
  | "prompts"
  | "avatar_url"
  | "photos"
  | "lifestyle"
  | "voice_intro"
  | "vouches"
  | "verification_status"
  | "verification_method"
  | "responsiveness_score"
>;

export function toPublicProfile(p: Profile): PublicProfile {
  return {
    id: p.id,
    full_name: p.full_name,
    age: p.age,
    gender: p.gender,
    city: p.city,
    neighbourhood: p.neighbourhood,
    role_title: p.role_title,
    company_type: p.company_type,
    bio: p.bio,
    intent: p.intent,
    prompts: p.prompts,
    avatar_url: p.avatar_url,
    photos: p.photos?.length ? p.photos : [p.avatar_url],
    lifestyle: p.lifestyle,
    voice_intro: p.voice_intro,
    vouches: p.vouches ?? [],
    verification_status: p.verification_status,
    verification_method: p.verification_method,
    responsiveness_score: p.responsiveness_score,
  };
}

/** Safe view of current logged-in user (omits password_hash) */
export type SelfProfile = Omit<Profile, "password_hash">;

export function toSelfProfile(p: Profile): SelfProfile {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password_hash, ...rest } = p;
  return rest;
}
