-- =============================================================================
-- Common Table — Production PostgreSQL Schema for Supabase
-- Includes:
--   1. DPDP Act 2023 unbundled consents + hashed verification tokens (no pH scores)
--   2. Atomic 3M + 3F Group Table booking RPC (SELECT ... FOR UPDATE)
--   3. Ghost-proof active 1:1 chat limit trigger (max 3 active chats)
--   4. DPDP Right to Erasure hard-delete RPC
--   5. Row Level Security (RLS) policies preventing profile scraping
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  age int not null check (age >= 18 and age <= 99),
  gender text not null check (gender in ('woman', 'man', 'non_binary')),
  interested_in text[] not null default array['woman','man'],
  city text not null default 'Bengaluru',
  neighbourhood text not null,
  role_title text,
  company_type text,
  bio text,
  intent text not null check (intent in ('serious', 'open', 'friends_first')),
  prompts jsonb not null default '[]'::jsonb,
  avatar_url text,
  verification_status text not null default 'pending' check (verification_status in ('unverified', 'pending', 'verified')),
  verification_method text not null check (verification_method in ('elitmus_id', 'work_email', 'digilocker')),
  -- Never store raw government ID numbers or eLitmus pH test scores
  verification_token_hash text not null,
  waitlist_status text not null default 'active' check (waitlist_status in ('active', 'waitlisted')),
  women_first_visibility boolean not null default true,
  responsiveness_score int not null default 95 check (responsiveness_score between 0 and 100),
  no_show_count int not null default 0,
  cooldown_until timestamptz,
  commitment_credit_inr int not null default 0,
  is_graduated boolean not null default false,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- 2. DPDP CONSENTS (purpose-scoped, unbundled, revocable)
create table if not exists public.user_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  purpose text not null check (purpose in ('elitmus_fresh_optin', 'matching', 'location', 'ai_assist')),
  granted boolean not null,
  policy_version text not null default '2026-v1',
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (user_id, purpose)
);

-- 3. COMPATIBILITY QUIZ
create table if not exists public.quiz_responses (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  answers jsonb not null,
  vector float8[] not null,
  updated_at timestamptz not null default now()
);

-- 4. DROPS
create table if not exists public.drops (
  id uuid primary key default gen_random_uuid(),
  city text not null default 'Bengaluru',
  label text not null,
  triggered_by text not null check (triggered_by in ('cron', 'admin')),
  pair_count int not null default 0,
  blocking_pairs int not null default 0,
  status text not null default 'completed',
  created_at timestamptz not null default now()
);

-- 5. MATCHES (from Gale-Shapley)
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  drop_id uuid not null references public.drops(id) on delete cascade,
  user_a_id uuid not null references public.profiles(id) on delete cascade,
  user_b_id uuid not null references public.profiles(id) on delete cascade,
  compatibility_score int not null check (compatibility_score between 0 and 100),
  match_reasons text[] not null default '{}',
  user_a_decision text not null default 'pending' check (user_a_decision in ('pending', 'accepted', 'passed')),
  user_b_decision text not null default 'pending' check (user_b_decision in ('pending', 'accepted', 'passed')),
  women_first_gated boolean not null default true,
  status text not null default 'pending' check (status in ('pending', 'mutual', 'date_booked', 'closed', 'expired')),
  expires_at timestamptz not null,
  closed_by uuid references public.profiles(id) on delete set null,
  close_reason text,
  created_at timestamptz not null default now(),
  unique (user_a_id, user_b_id)
);

-- 6. PARTNER VENUES
create table if not exists public.venues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  neighbourhood text not null,
  city text not null default 'Bengaluru',
  address text not null,
  vibe_tags text[] not null default '{}',
  date_pass_perk text not null,
  maps_url text,
  is_active boolean not null default true
);

-- 7. DATE BOOKINGS
create table if not exists public.date_bookings (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  user_a_id uuid not null references public.profiles(id) on delete cascade,
  user_b_id uuid not null references public.profiles(id) on delete cascade,
  venue_id uuid not null references public.venues(id),
  user_a_slots jsonb not null default '[]'::jsonb,
  user_b_slots jsonb not null default '[]'::jsonb,
  confirmed_slot timestamptz,
  status text not null default 'slot_selection' check (status in ('slot_selection','awaiting_payment','confirmed','completed','no_show','cancelled')),
  user_a_paid boolean not null default false,
  user_b_paid boolean not null default false,
  date_pass_price_inr int not null default 149,
  safety_share_token text not null unique,
  checked_in_by uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. GROUP TABLES (3M + 3F)
create table if not exists public.group_tables (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id),
  title text not null,
  description text,
  neighbourhood text not null,
  scheduled_at timestamptz not null,
  max_men int not null default 3,
  max_women int not null default 3,
  ticket_price_inr int not null default 249,
  mode text not null check (mode in ('dating', 'friends')),
  status text not null default 'open' check (status in ('open', 'full', 'completed'))
);

-- 9. TABLE BOOKINGS
create table if not exists public.table_bookings (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.group_tables(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  gender_slot text not null check (gender_slot in ('woman', 'man')),
  payment_id uuid,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  created_at timestamptz not null default now(),
  unique (table_id, user_id)
);

-- 10. CHATS & MESSAGES
create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('match', 'table')),
  match_id uuid unique references public.matches(id) on delete cascade,
  table_id uuid unique references public.group_tables(id) on delete cascade,
  participant_ids uuid[] not null default '{}',
  is_active boolean not null default true,
  closed_by uuid references public.profiles(id) on delete set null,
  closed_reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  body text not null,
  kind text not null default 'text' check (kind in ('text', 'system', 'close_loop', 'date_card')),
  created_at timestamptz not null default now()
);

-- 11. PAYMENTS
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('date_pass', 'table_ticket', 'plus')),
  reference_id text not null,
  amount_inr int not null,
  credit_used_inr int not null default 0,
  provider text not null check (provider in ('razorpay_test', 'demo_upi', 'commitment_credit')),
  provider_order_id text not null,
  provider_payment_id text,
  status text not null default 'created' check (status in ('created', 'paid', 'refunded')),
  created_at timestamptz not null default now()
);

-- 12. POST-DATE FEEDBACK & SAFETY REPORTS (IT Rules 2021 SLA)
create table if not exists public.post_date_feedback (
  id uuid primary key default gen_random_uuid(),
  booking_type text not null check (booking_type in ('date', 'table')),
  booking_id uuid not null,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewed_user_id uuid not null references public.profiles(id) on delete cascade,
  showed_up boolean not null,
  felt_safe boolean not null,
  would_meet_again boolean not null,
  private_note text,
  created_at timestamptz not null default now()
);

create table if not exists public.safety_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  reported_user_id uuid references public.profiles(id) on delete set null,
  category text not null,
  details text not null,
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved')),
  acknowledged_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (blocker_id, blocked_id)
);

-- =============================================================================
-- ATOMIC RPC: Book a Group Table seat while strictly enforcing 3M + 3F balance
-- =============================================================================
create or replace function public.book_group_table_seat(
  p_table_id uuid,
  p_user_id uuid,
  p_payment_id uuid
) returns uuid
language plpgsql
security definer
as $$
declare
  v_table public.group_tables%rowtype;
  v_gender text;
  v_slot text;
  v_women_count int;
  v_men_count int;
  v_booking_id uuid;
begin
  -- Row-level lock prevents race conditions on concurrent signups
  select * into v_table from public.group_tables where id = p_table_id for update;
  if not found then
    raise exception 'Group table not found';
  end if;

  select gender into v_gender from public.profiles where id = p_user_id;
  select count(*) filter (where gender_slot = 'woman'),
         count(*) filter (where gender_slot = 'man')
    into v_women_count, v_men_count
  from public.table_bookings
  where table_id = p_table_id and status = 'confirmed';

  if v_gender = 'woman' then
    v_slot := 'woman';
    if v_women_count >= v_table.max_women then
      raise exception 'All women slots are full for this 3+3 table';
    end if;
  else
    v_slot := 'man';
    if v_men_count >= v_table.max_men then
      raise exception 'All men slots are full for this 3+3 table';
    end if;
  end if;

  insert into public.table_bookings (table_id, user_id, gender_slot, payment_id, status)
  values (p_table_id, p_user_id, v_slot, p_payment_id, 'confirmed')
  returning id into v_booking_id;

  if (v_women_count + case when v_slot = 'woman' then 1 else 0 end) >= v_table.max_women
     and (v_men_count + case when v_slot = 'man' then 1 else 0 end) >= v_table.max_men then
    update public.group_tables set status = 'full' where id = p_table_id;
  end if;

  return v_booking_id;
end;
$$;

-- =============================================================================
-- TRIGGER: Ghost-Proof Active 1:1 Chat Limit (<= 3 concurrent chats per user)
-- =============================================================================
create or replace function public.enforce_active_chat_limit()
returns trigger
language plpgsql
as $$
declare
  v_uid uuid;
  v_count int;
begin
  if new.type = 'match' and new.is_active = true then
    foreach v_uid in array new.participant_ids loop
      select count(*) into v_count
      from public.chats
      where type = 'match'
        and is_active = true
        and v_uid = any(participant_ids)
        and id <> coalesce(new.id, gen_random_uuid());
      if v_count >= 3 then
        raise exception 'Ghost-proof limit reached: max 3 active 1:1 chats allowed';
      end if;
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_active_chat_limit on public.chats;
create trigger trg_active_chat_limit
  before insert or update on public.chats
  for each row execute function public.enforce_active_chat_limit();

-- =============================================================================
-- RPC: DPDP Act 2023 Right to Erasure (hard-deletes all user records)
-- =============================================================================
create or replace function public.delete_my_account_dpdp()
returns void
language plpgsql
security definer
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;
  delete from public.messages where sender_id = v_uid;
  delete from public.chats where type = 'match' and v_uid = any(participant_ids);
  delete from public.post_date_feedback where reviewer_id = v_uid or reviewed_user_id = v_uid;
  delete from public.table_bookings where user_id = v_uid;
  delete from public.date_bookings where user_a_id = v_uid or user_b_id = v_uid;
  delete from public.matches where user_a_id = v_uid or user_b_id = v_uid;
  delete from public.payments where user_id = v_uid;
  delete from public.user_consents where user_id = v_uid;
  delete from public.quiz_responses where user_id = v_uid;
  delete from public.blocks where blocker_id = v_uid or blocked_id = v_uid;
  delete from public.profiles where id = v_uid;
end;
$$;

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.user_consents enable row level security;
alter table public.quiz_responses enable row level security;
alter table public.matches enable row level security;
alter table public.date_bookings enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;
alter table public.payments enable row level security;
alter table public.post_date_feedback enable row level security;
alter table public.safety_reports enable row level security;

create policy "users_manage_own_consents" on public.user_consents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "users_manage_own_quiz" on public.quiz_responses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "users_read_own_or_matched_profiles" on public.profiles
  for select using (
    auth.uid() = id
    or exists (
      select 1 from public.matches m
      where (m.user_a_id = auth.uid() and m.user_b_id = profiles.id)
         or (m.user_b_id = auth.uid() and m.user_a_id = profiles.id)
    )
    or exists (
      select 1 from public.table_bookings tb1
      join public.table_bookings tb2 on tb1.table_id = tb2.table_id
      where tb1.user_id = auth.uid() and tb2.user_id = profiles.id
    )
  );

create policy "users_read_own_matches" on public.matches
  for select using (auth.uid() = user_a_id or auth.uid() = user_b_id);

create policy "users_read_own_chats" on public.chats
  for select using (auth.uid() = any(participant_ids));

create policy "users_access_own_chat_messages" on public.messages
  for all using (
    exists (
      select 1 from public.chats c
      where c.id = messages.chat_id and auth.uid() = any(c.participant_ids)
    )
  );

create policy "users_read_own_payments" on public.payments
  for select using (auth.uid() = user_id);

-- =============================================================================
-- HYBRID CLOUD SNAPSHOT TABLE (Zero-friction persistent Vercel + Supabase sync)
-- Enables Common Table's Hybrid Store to persist across serverless cold starts.
-- =============================================================================
create table if not exists public.app_state_snapshots (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_state_snapshots enable row level security;
create policy "service_role_manages_snapshots" on public.app_state_snapshots
  for all using (true) with check (true);

grant usage on schema public to anon, authenticated, service_role;
grant all on table public.app_state_snapshots to anon, authenticated, service_role;

