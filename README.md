<div align="center">

# Common Table

### *Fewer matches. Real dates. A seat at the table.*

A verified, offline-first dating PWA designed for young urban singles (22–30, launching in Bengaluru) to replace swipe fatigue, catfishing, skewed gender ratios, and ghosting with real-world coffee dates and balanced 3+3 Group Tables.

[![Live Demo](https://img.shields.io/badge/Live_App-Vercel-C85A32?style=for-the-badge&logo=vercel&logoColor=white)](https://reinvent-the-dating-app.vercel.app)
[![Interactive Walkthrough](https://img.shields.io/badge/Interactive_Walkthrough-/tour-275840?style=for-the-badge)](https://reinvent-the-dating-app.vercel.app/tour)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-1C1613?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

</div>

---

## Core Product Pillars

| Pillar | Problem Solved | How Common Table Works |
|---|---|---|
| **Thursday Weekly Drop** | Swipe fatigue & choice overload | No swipe deck. Women-optimal **Gale–Shapley** stable matching (`0` blocking pairs) curates 1–3 high-intent intros every Thursday at 6:00 PM IST with a transparent 5-axis compatibility breakdown (`Values`, `Rhythm`, `Proximity`, `Communication`, `Reliability`) and *"You both…"* rationale chips. |
| **Date-First Café Booking** | Endless low-effort texting & no-shows | Mutual matches convert directly into overlapping slot selection, curated Bengaluru partner cafés, a one-time **₹149 UPI Date Pass** (including **₹100 café bill credit** + scannable QR voucher + `.ics` calendar invite), and automatic ₹149 no-show Commitment Credit refunds. |
| **3+3 Group Tables** | Relocation loneliness & first-date anxiety | Weekly hosted café tables atomically locked at **3 women + 3 men**, with dietary preferences, icebreaker menus, QR check-in passes, and private double-opt-in **Post-Table Reconnects**. |
| **Ghost-Proof Chat** | Breadcrumbing & sudden ghosting | Max **3 active 1:1 threads**, inline **Propose Café & Time** cards, voice notes, emoji reactions, **Masked In-App Audio Calls**, contextual icebreakers, and polite **Close-the-Loop** exits (+2 reliability score). |
| **Trust, Safety & Compliance** | Catfishing, harassment & privacy risk | 100% ID + WebRTC live selfie verification (SHA-256 hashed; zero raw IDs or pH scores stored), Women-First Visibility, ≥40% women ratio-gated waitlist, live **Share-My-Date** safety card, **DPDP Act 2023** consent & hard erasure, and **IT Rules 2021** 24-hour Grievance SLA console. |

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Client (Next.js 15 PWA · Sticky Left-Rail UI)"]
        PUB["Public Experience<br/>/ · /tour · /share/[token] · /vouch/[token]"]
        AUTH["Auth & Onboarding<br/>/login · /onboarding (WebRTC Liveness + 10-Q Quiz)"]
        APP["Authenticated Workspace<br/>/drop · /tables · /dates · /chats · /profile"]
        ADM["Operations Console<br/>/admin (RBAC)"]
        CACHE["Client SWR Cache<br/>src/lib/clientCache.ts"]
    end

    subgraph Server["Next.js App Router API Layer"]
        SEC["PBKDF2-SHA256 Auth +<br/>HMAC httpOnly Session (ct_session)"]
        API["Zod-Validated REST Handlers<br/>/api/** (no-store)"]
        CRON["Scheduled Weekly Drop<br/>/api/cron/thursday-drop (Thu 18:00 IST)"]
    end

    subgraph Engines["Domain & Utility Engines (src/lib/)"]
        GS["Gale–Shapley Stable Matching<br/>5-axis scoring + rationale chips"]
        QR["SVG QR Generator +<br/>RFC 5545 .ics Calendar"]
        PAY["Razorpay Test Mode /<br/>Deterministic UPI Fallback"]
        AI["Gemini Icebreakers /<br/>Deterministic Fallback"]
        PORT["Deterministic SVG Portraits<br/>+ Cached /api/avatar"]
    end

    subgraph Data["Hybrid Cloud Persistence"]
        MEM["Local JSON Store<br/>.data/store.json (dev)"]
        SB["Supabase PostgreSQL<br/>app_state_snapshots + 13-table schema.sql"]
    end

    PUB & AUTH & APP & ADM --> CACHE
    CACHE --> API
    API & CRON --> SEC
    API & CRON --> GS & QR & PAY & AI & PORT
    API & CRON -->|"loadStoreAsync() / saveStoreAsync()"| MEM
    API & CRON -->|"no-store read / awaited upsert"| SB
```

---

## 2-Minute Evaluator Walkthrough

| Step | Route | What to Inspect |
|---|---|---|
| **1. Interactive Tour** | [`/tour`](https://reinvent-the-dating-app.vercel.app/tour) | 6-stage twin-screen simulator (`Ananya ↔ Rohan`) with the **Evaluator Reasoning** toggle, Auto-Play, and 1-click live logins — no sign-in required. |
| **2. Member Flow** | [`/login`](https://reinvent-the-dating-app.vercel.app/login) | Sign in as Ananya or Rohan to test `/drop`, split-pane `/chats`, `/dates/demo-date-1` (QR voucher, `.ics`, safety check-in, no-show refund), `/tables` (3+3 lock + dietary selector + reconnect), and `/profile` (Wingperson Vouch, DPDP consents, hard erasure). |
| **3. Public Safety Card** | [`/share/blru-ananya-rohan-4918`](https://reinvent-the-dating-app.vercel.app/share/blru-ananya-rohan-4918) | Read-only live Share-My-Date safety card shared with a trusted friend before meeting. |
| **4. Admin Console** | [`/admin`](https://reinvent-the-dating-app.vercel.app/admin) | Sign in as Admin to inspect North-Star Dates/Week, toggle the `<40%` women waitlist gate, trigger **Run Drop Now**, resolve IT Rules 24h grievance tickets, or reset seeded state. |

---

## Pre-Seeded Member Credentials

> A discreet collapsible **"Evaluator access credentials"** drawer is also available at the bottom of `/login`.

| Account | Email | Password | Role |
|---|---|---|---|
| **Ananya Sharma** | `ananya@commontable.in` | `Coffee@2026` | Member · Woman · Indiranagar · ₹100 Commitment Credit |
| **Rohan Kulkarni** | `rohan@commontable.in` | `Coffee@2026` | Member · Man · Koramangala · Matched with Ananya |
| **Meera Nair** | `meera@commontable.in` | `Coffee@2026` | Member · Woman · Koramangala |
| **Vikram Menon** | `vikram@commontable.in` | `Coffee@2026` | Member · Man · Indiranagar |
| **Priya Kapoor** | `admin@commontable.in` | `Admin@2026` | Operations Admin (`/admin`) |

---

## Project Structure

```text
reinvent-the-dating-app/
├── public/
│   ├── manifest.json                      # Installable PWA manifest + SVG icons
│   └── showcase/                          # AI-generated showcase portraits (Ananya & Rohan)
├── supabase/
│   ├── schema.sql                         # 13 relational tables + RLS + RPCs + app_state_snapshots
│   └── seed.sql                           # SQL seed mirror
├── tests/
│   └── matching.test.ts                   # 10 unit & invariant tests (auth, GS, tables, chat, DPDP)
└── src/
    ├── app/
    │   ├── page.tsx, tour/, admin/        # Landing, 6-stage walkthrough, RBAC admin console
    │   ├── share/[token]/, vouch/[token]/ # Public Share-My-Date & Wingperson Vouch flows
    │   ├── (auth)/                        # Split-screen /login & 3-step /onboarding
    │   ├── (app)/                         # Authenticated /drop, /tables, /dates, /chats, /profile
    │   └── api/                           # 30+ Zod-validated REST, auth, cron & /api/health routes
    ├── components/
    │   ├── layout/AppShell.tsx            # Unified sticky left-rail + scrollable right workspace
    │   ├── shared/                        # StickyRail, PhotoGallery, UpiCheckoutModal, SiteFooter, etc.
    │   ├── showcase/InteractiveWalkthrough.tsx
    │   └── ui/                            # Badge, Button, Card, Input, Modal, Toast
    └── lib/
        ├── auth/                          # PBKDF2-SHA256 password hashing & HMAC session cookies
        ├── matching/                      # Gale–Shapley algorithm, 5-axis scoring, rationale chips
        ├── store/                         # Seed data (36 profiles, 8 cafés, 4 tables) + hybrid store
        ├── payments/ & ai/                # Razorpay Test Mode & Gemini API with zero-config fallbacks
        └── qrAndCalendar.ts               # Pure SVG QR generator + RFC 5545 .ics invite builder
```

---

## Running Locally

```bash
npm install
npm run dev
```

Open **http://localhost:3000** in your browser.

Verify tests, types, and production build:

```bash
npm test
npm run typecheck
npm run build
```

---

## Tech Stack & Open-Source / AI Disclosures

- **Core Stack:** Next.js 15 (App Router, TypeScript), React 19, Tailwind CSS v4, Lucide React, Zod, Supabase (`@supabase/supabase-js`), Vitest.
- **Open-Source Libraries:** `next`, `react`, `react-dom`, `tailwindcss`, `lucide-react`, `zod`, `@supabase/supabase-js`, `clsx`, `tailwind-merge`, `typescript`, `vitest`.
- **AI & Generated Assets Disclosure:**
  - Sample portraits for the two fictional showcase profiles (Ananya & Rohan) in `public/showcase/` are AI-generated photorealistic illustrations — no real people's photographs are used.
  - Remaining seeded profiles use deterministic, locally generated SVG portraits (`src/lib/portraits.ts`).
  - AI coding assistance was used during research synthesis, UI scaffolding, and code verification; all product decisions, matching invariants, data models, and final reviews were directed and verified for this submission.
