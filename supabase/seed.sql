-- =============================================================================
-- Common Table — Supabase Seed Data (Bengaluru Partner Cafés & Group Tables)
-- Run after schema.sql inside the Supabase SQL Editor.
-- For the zero-config Local Demo Mode, src/lib/store/seedData.ts automatically
-- seeds 36 verified profiles, 8 cafés, 4 Group Tables, and 3 demo logins.
-- =============================================================================

insert into public.venues (name, neighbourhood, city, address, vibe_tags, date_pass_perk, maps_url)
values
  ('Third Wave Coffee — 12th Main', 'Indiranagar', 'Bengaluru', '12th Main Rd, HAL 2nd Stage, Indiranagar', array['Quiet corners','Specialty coffee','Daylight'], '₹100 bill credit + reserved 2-top corner', 'https://maps.google.com/?q=Third+Wave+Coffee+Indiranagar+Bengaluru'),
  ('Araku Coffee', 'Indiranagar', 'Bengaluru', '12th Main Rd, Indiranagar, Bengaluru', array['Design-forward','Slow pour-over','Calm'], '₹100 bill credit + tasting note card', 'https://maps.google.com/?q=Araku+Coffee+Indiranagar+Bengaluru'),
  ('Blue Tokai Coffee Roasters', 'Koramangala', 'Bengaluru', '1st A Cross, 5th Block, Koramangala', array['Warm lighting','Great pastries','Talkable volume'], '₹100 bill credit + priority seating', 'https://maps.google.com/?q=Blue+Tokai+Koramangala+Bengaluru'),
  ('Paper & Pie', 'HSR Layout', 'Bengaluru', '27th Main Rd, Sector 1, HSR Layout', array['Airy','Bookish','Weekend brunch'], '₹100 bill credit + cold brew upgrade', 'https://maps.google.com/?q=Paper+and+Pie+HSR+Layout+Bengaluru'),
  ('Matteo Coffea', 'Church Street', 'Bengaluru', 'Church St, Shanthala Nagar, Bengaluru', array['Walkable','Near Blossom Books','Classic'], '₹100 bill credit + window booth', 'https://maps.google.com/?q=Matteo+Coffea+Church+Street+Bengaluru'),
  ('Subko Specialty Coffee', 'Indiranagar', 'Bengaluru', '100 Feet Rd, Indiranagar, Bengaluru', array['Artisan cacao','Courtyard','Evening vibe'], '₹100 bill credit + cacao sample pairing', 'https://maps.google.com/?q=Subko+Indiranagar+Bengaluru'),
  ('Maverick & Farmer', 'Ulsoor', 'Bengaluru', 'Gangadhar Chetty Rd, Ulsoor', array['Lake walk nearby','Open-air','Friendly'], '₹100 bill credit + group table reservation', 'https://maps.google.com/?q=Maverick+and+Farmer+Ulsoor+Bengaluru'),
  ('HumbleBean Coffee', 'Whitefield', 'Bengaluru', 'ITPL Main Rd, Brookefield, Whitefield', array['Cozy','Easy parking','Calm'], '₹100 bill credit + reserved sofa nook', 'https://maps.google.com/?q=HumbleBean+Whitefield+Bengaluru')
on conflict do nothing;

-- Seed 4 weekly Group Tables (3M + 3F)
insert into public.group_tables (venue_id, title, description, neighbourhood, scheduled_at, max_men, max_women, ticket_price_inr, mode)
select v.id, 'Thursday Espresso & Books', 'Six verified folks, one long table, zero awkward 1:1 pressure.', 'Indiranagar', now() + interval '2 days', 3, 3, 249, 'dating'
from public.venues v where v.name = 'Third Wave Coffee — 12th Main' limit 1;

insert into public.group_tables (venue_id, title, description, neighbourhood, scheduled_at, max_men, max_women, ticket_price_inr, mode)
select v.id, 'Run-Club Recovery Brunch', 'Easy 2.5K around Ulsoor Lake followed by coffee and breakfast.', 'Ulsoor', now() + interval '3 days', 3, 3, 199, 'dating'
from public.venues v where v.name = 'Maverick & Farmer' limit 1;

insert into public.group_tables (venue_id, title, description, neighbourhood, scheduled_at, max_men, max_women, ticket_price_inr, mode)
select v.id, 'New-in-Bengaluru Coffee Table', 'Friends-first table for newcomers to swap recs & hobbies.', 'HSR Layout', now() + interval '4 days', 3, 3, 199, 'friends'
from public.venues v where v.name = 'Paper & Pie' limit 1;

insert into public.group_tables (venue_id, title, description, neighbourhood, scheduled_at, max_men, max_women, ticket_price_inr, mode)
select v.id, 'Koramangala Filter Coffee & Trivia', 'Light trivia table strictly balanced 3 women + 3 men.', 'Koramangala', now() + interval '5 days', 3, 3, 249, 'dating'
from public.venues v where v.name = 'Blue Tokai Coffee Roasters' limit 1;
