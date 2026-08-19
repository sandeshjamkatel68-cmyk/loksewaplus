# Loksewa Plus — Master Development Plan

**Version** 1.0 · **Status** Pre-build specification
**Product** Bilingual (नेपाली / English) Loksewa exam preparation platform — web + Android + iOS from one codebase.

---

## 0. How to read this document

This is the single source of truth handed to Claude Code (or any engineer) before the first line of application code is written. It is ordered so that decisions cascade: platform → data → security → features → screens → build order. Do not skip ahead to screens; the screen list only makes sense after the data model.

Anything marked **[LOCKED]** is a decision that should not be re-litigated during the build. Anything marked **[OPEN]** needs a call from you before the phase that depends on it starts.

---

## 1. Product thesis

Nepali aspirants preparing for Loksewa (Public Service Commission) exams currently juggle photocopied guide books, Facebook groups, random YouTube playlists, and a handful of half-maintained MCQ apps. There is no product that does all four of these well at once:

1. A **trustworthy, reviewed question bank** with Nepali + English parity.
2. **Practice that adapts to your own mistakes** rather than reshuffling the same 50 questions.
3. **Social pressure** — leaderboards, study groups, and live admin-hosted quiz rooms.
4. **Real exam simulation**, including subjective/written answers, which nobody handles.

Loksewa Plus is that product. The moat is not the app shell — it is the curated, taxonomy-tagged, dual-language question bank plus the review workflow that keeps it clean.

**Primary user:** 20–30 year old Nepali aspirant, mid-range Android phone, intermittent 4G, studying 1–3 hours a day, often at night.
**Secondary user:** institute/coaching centre owner who wants to run their batch inside the platform.
**Internal user:** content staff (writes questions), reviewer (approves), admin (everything).

Design consequence of that primary user: **mobile-first, offline-tolerant, low data**. Every decision below bends toward that.

---

## 2. Platform architecture

### 2.1 "One codebase for web and app" — the decision **[LOCKED]**

**Next.js 15 (App Router) + TypeScript + Tailwind, wrapped with Capacitor 7 for Android and iOS.**

The web build is the product. Capacitor packages the same build into native shells and gives native push notifications, secure token storage, haptics, status-bar control, and app-store presence. You write one React codebase.

Why not the alternatives:

| Option | Verdict |
| --- | --- |
| Expo / React Native + react-native-web | Genuinely one codebase, best native feel — but your admin panel is a dense data-table CMS, which is miserable in RN, and you lose Next.js server actions, SSR, and SEO. SEO matters enormously here (free-question landing pages are your acquisition channel). **Rejected.** |
| Next.js web + separate Kotlin/Compose app | Best native app, two codebases, double the feature work forever. Your team is small. **Rejected.** |
| PWA only, no store presence | Nepali users trust and search the Play Store. Push notifications on iOS PWA are unreliable. **Rejected as the only channel** — but the PWA still ships, as the low-end-device fallback. |
| **Next.js + Capacitor** | One codebase, SSR/SEO for marketing + free content, real push, store presence, Tailwind everywhere, admin panel is just a web route. **Chosen.** |

**The one architectural rule this imposes:** the app-facing routes must work as a client-side SPA. Concretely:

- Marketing, SEO, and public free-question pages: server-rendered, live on `www.loksewaplus.com` (Vercel).
- The authenticated product (`/app/*`) and admin (`/admin/*`): client components fetching Supabase directly, so Capacitor can load them from a static export or from a remote URL without server-action round trips.
- Server Actions are used **only** in `/admin/*` and in web-only contexts. Anything the mobile shell needs goes through Supabase client SDK + Postgres RPC + Edge Functions.

**Capacitor plugins required:** `@capacitor/push-notifications` (FCM + APNs), `@capacitor/preferences` (session persistence), `@capacitor/network` (offline banner), `@capacitor/haptics`, `@capacitor/status-bar`, `@capacitor/splash-screen`, `@capacitor/app` (deep links for OAuth + email confirm), `@capacitor/browser` (in-app OAuth tab).

### 2.2 Stack **[LOCKED]**

```
Framework      Next.js 15 App Router, React 19, TypeScript strict
Styling        Tailwind CSS v4 + CSS variables for theming (light/dark)
UI primitives  shadcn/ui (Radix) — copied in, not a dependency
State          TanStack Query v5 (server cache) + Zustand (quiz runner only)
Forms          react-hook-form + zod (one zod schema per entity, shared client+server)
Database       Supabase Postgres 15 + RLS on every table
Auth           Supabase Auth — email/password, Google, Facebook, TOTP MFA
Realtime       Supabase Realtime (live rooms, leaderboard ticks, group chat)
Storage        Supabase Storage (question images, notes, avatars, CSV archives)
Edge logic     Supabase Edge Functions (Deno) for scoring, XP, push fan-out
Push           Firebase Cloud Messaging → Capacitor
AI             Anthropic API (Claude) — subjective grading only, server-side
Charts         Recharts
CSV / XLSX     PapaParse + SheetJS
Email          Resend (transactional) — confirm, reset, room invites
Payments       eSewa + Khalti (Phase 4), Stripe for diaspora users
Hosting        Vercel (web) · Supabase Cloud (Singapore region — lowest RTT to NP)
Errors         Sentry
Analytics      PostHog (self-host later if cost matters)
Mobile         Capacitor 7 → Android (Play) + iOS (App Store)
```

### 2.3 Repository layout

```
loksewa-plus/
├─ app/
│  ├─ (marketing)/            # SSR, public, SEO — /, /pricing, /about, /blog
│  ├─ (public-content)/       # SSR — /quiz/[slug], /syllabus/[exam], free MCQs (SEO engine)
│  ├─ (auth)/                 # /signin, /signup, /verify, /reset, /mfa
│  ├─ app/                    # CLIENT PRODUCT — must be SPA-safe
│  │  ├─ dashboard/
│  │  ├─ exams/               # category → level → subject → set browser
│  │  ├─ play/[setId]/        # quiz runner
│  │  ├─ result/[attemptId]/
│  │  ├─ mistakes/            # auto-generated mistake bank
│  │  ├─ bookmarks/
│  │  ├─ leaderboard/
│  │  ├─ groups/[groupId]/
│  │  ├─ rooms/[roomId]/      # live admin-hosted quiz
│  │  ├─ notices/
│  │  ├─ current-affairs/
│  │  ├─ live-classes/
│  │  └─ settings/
│  └─ admin/                  # staff only
├─ components/
│  ├─ ui/                     # shadcn primitives
│  ├─ quiz/                   # QuestionCard, OptionBubble, Timer, Palette
│  ├─ charts/
│  └─ admin/                  # DataTable, ImportWizard, RichEditor
├─ lib/
│  ├─ supabase/               # browser client, server client, admin (service-role) client
│  ├─ actions/                # server actions — ADMIN ONLY
│  ├─ queries/                # TanStack query hooks — client product
│  ├─ schemas/                # zod, shared
│  ├─ i18n/                   # en.json, ne.json + useT() hook
│  ├─ scoring.ts              # pure functions, unit-tested
│  └─ audit.ts
├─ supabase/
│  ├─ migrations/             # every schema change, in order, checked in
│  ├─ functions/              # edge functions
│  └─ seed.sql
├─ android/  ios/             # Capacitor native projects (generated, committed)
└─ docs/                      # this file, design system, conventions
```

---

## 3. Data model

Convention: `snake_case` tables and columns, `uuid` primary keys with `gen_random_uuid()`, `created_at`/`updated_at` on everything, soft delete via `status` enums rather than `deleted_at` where history matters.

### 3.1 Identity

```
profiles                  -- 1:1 with auth.users, created by trigger on signup
  id uuid PK REFERENCES auth.users
  first_name, last_name text
  dob date
  phone text
  avatar_url text
  preferred_language text default 'ne'      -- 'ne' | 'en'
  role text default 'student'               -- student | staff | reviewer | admin
  institution_id uuid null
  xp int default 0
  streak_days int default 0
  last_active_date date
  onboarding_complete bool default false
  status text default 'active'              -- active | suspended | deleted
```

`role` lives on `profiles` **and** is mirrored into the JWT via a Supabase Auth Hook (custom access token claim) so RLS policies can read it without a table join on every request. This matters — a role lookup per row is a performance killer.

```
institutions              -- coaching centres (Phase 4)
  id, name, slug, owner_id, logo_url, seat_limit, status
```

### 3.2 Taxonomy — four levels **[LOCKED]**

The CSV importer auto-creates missing rows in this chain, so the shape must be fixed before import is written.

```
categories    id, name_en, name_ne, slug, icon, sort_order, is_active
              -- e.g. "Loksewa", "Nepal Police", "Teacher Service", "Banking"

levels        id, category_id FK, name_en, name_ne, slug, sort_order
              -- e.g. "Kharidar", "Subba (Nayab Subba)", "Section Officer"

subjects      id, level_id FK, name_en, name_ne, slug, sort_order
              -- e.g. "General Knowledge", "Nepali", "English", "Aptitude"

topics        id, subject_id FK, name_en, name_ne, slug, sort_order
              -- e.g. "Nepali History", "Constitution & Law", "Geography"
```

A question is tagged to one or many **topics** (join table). Everything above the topic is derived by walking up. Never denormalise category onto questions — you will regret it the first time you reorganise.

```
question_topics   question_id, topic_id, PK(question_id, topic_id)
```

### 3.3 Question bank

```
questions
  id uuid PK
  type text                       -- mcq_single | mcq_multi | true_false | subjective
  question_en text
  question_ne text
  explanation_en, explanation_ne text
  image_url text null
  difficulty text                 -- easy | medium | hard
  marks numeric default 1
  negative_marks numeric default 0
  source text null                -- "Loksewa 2078 Kharidar, Set B" — provenance matters
  status text default 'draft'     -- draft | in_review | published | retired
  created_by, reviewed_by uuid
  reviewed_at timestamptz
  review_comment text
  language_parity bool generated  -- true when both _en and _ne are non-empty
  version int default 1

question_options
  id, question_id FK, label ('A'|'B'|'C'|'D'|'E')
  text_en, text_ne
  is_correct bool
  sort_order int

-- subjective questions only
question_rubrics
  id, question_id FK, criterion_en, criterion_ne, points numeric, sort_order
question_model_answers
  question_id FK, answer_en, answer_ne
```

**Bilingual rule:** a question cannot be `published` unless `question_ne`, `question_en`, and every option in both languages are non-empty. Enforced by a `CHECK`-backed trigger, not by app code. This is the single most important data-quality guard in the product — the EN/NE toggle is worthless if half the bank is monolingual.

**Deletion protection:** `attempt_answers.question_id` is `ON DELETE RESTRICT`. Once a question has been served in a real attempt, the database physically refuses deletion; the UI offers "Retire" instead. Past results can never be silently rewritten.

### 3.4 Sets

```
question_sets
  id, title_en, title_ne, slug
  category_id, level_id, subject_id (nullable — a set can be mixed)
  set_number text                 -- "1.1", "1.2", "Model Set 3"
  description_en, description_ne
  duration_seconds int            -- 0 = untimed practice
  total_marks numeric
  pass_percentage numeric default 40
  mode text                       -- practice | mock | daily | room
  access text                     -- free | premium
  shuffle_questions bool default true
  shuffle_options bool default true
  show_answer_mode text           -- immediate | after_submit
  status text                     -- draft | published | archived
  published_at, created_by

set_questions                     -- join; the question is never "in" a set
  set_id, question_id, sort_order, marks_override numeric null
  PK(set_id, question_id)
```

### 3.5 Attempts and scoring

```
attempts
  id, user_id, set_id, room_id null
  started_at, submitted_at
  duration_taken_seconds int
  score numeric, max_score numeric, percentage numeric
  correct_count, wrong_count, skipped_count int
  status text                     -- in_progress | submitted | evaluated | abandoned
  xp_awarded int default 0
  is_first_attempt bool           -- drives XP; repeats give reduced XP

attempt_answers
  id, attempt_id FK, question_id FK (RESTRICT)
  selected_option_ids uuid[]      -- array supports multi-select
  subjective_answer text null
  is_correct bool null            -- null until graded
  marks_awarded numeric
  is_bookmarked bool default false
  time_spent_seconds int
  graded_by uuid null             -- human reviewer for subjective
  ai_suggested_marks numeric null
  ai_feedback text null
  reviewer_feedback text null
```

`attempt_answers.time_spent_seconds` is what powers "you're slow on Aptitude" insights later. Capture it from day one even if nothing reads it yet — you cannot backfill behaviour.

### 3.6 Mistake bank and bookmarks

```
user_mistakes                     -- maintained by trigger on attempt submit
  user_id, question_id
  wrong_count int
  last_wrong_at timestamptz
  mastered bool default false     -- flips true after 2 consecutive corrects
  PK(user_id, question_id)

user_bookmarks
  user_id, question_id, note text null, created_at
  PK(user_id, question_id)
```

The mistake bank is a **materialised state table, not a query over attempts**. Computing it live across a year of attempts on a phone-grade connection will be slow. The trigger writes on submit; a nightly job re-checks `mastered`.

Generating a practice set from mistakes is an RPC: `generate_mistake_set(user_id, topic_id?, limit)` returns a virtual set — an attempt with `set_id = null` and an explicit question list stored in `attempt_answers`.

### 3.7 XP, streaks, leaderboards

```
xp_events
  id, user_id, source, source_id, points int, created_at
  -- source: attempt | streak | room_win | group_contribution | daily_bonus

leaderboard_snapshots             -- materialised, refreshed every 5 min
  scope text                      -- global | category | level | institution | group
  scope_id uuid null
  period text                     -- daily | weekly | monthly | all_time
  user_id, xp int, rank int, computed_at
  PK(scope, scope_id, period, user_id)
```

**Anti-farming rules — these are product-critical [LOCKED]:**

- XP is awarded from `attempts` only when `is_first_attempt = true` for that `(user_id, set_id)` pair.
- Repeat attempts award **0 XP** but still update accuracy stats and the mistake bank.
- XP per attempt = `round(percentage × difficulty_weight × set_size_factor)`, capped at 200 per attempt.
- Daily XP cap of 1,000 per user, enforced in the Edge Function that writes `xp_events`.
- Suspicious-speed guard: an attempt completed in under `question_count × 2 seconds` awards 0 XP and flags the attempt for review.

Without these, the leaderboard is decoration within a week. You asked for XP from *different* sets, not the same one repeated — the `is_first_attempt` flag is exactly that rule, made structural.

### 3.8 Social

```
study_groups
  id, name, slug, description, avatar_url
  owner_id, join_code text unique, visibility (private|public)
  member_limit int default 50, status

group_members      group_id, user_id, role (owner|moderator|member), joined_at
group_messages     id, group_id, user_id, body, attachment_url, reply_to_id, created_at
group_resources    id, group_id, uploaded_by, title, file_url, file_type, size_bytes
group_shared_questions  group_id, question_id, shared_by, note
```

### 3.9 Live rooms

```
rooms
  id, title_en, title_ne, set_id FK, host_id
  scheduled_at, started_at, ended_at
  status                          -- scheduled | live | ended | cancelled
  question_duration_seconds int   -- host-paced reveal
  max_participants int null
  access (public|invite|institution), join_code

room_participants  room_id, user_id, joined_at, score, rank, finished_at
room_events        id, room_id, type (question_shown|answers_locked|leaderboard_update|ended), payload jsonb, created_at
```

Rooms run on Supabase Realtime broadcast. `room_events` is the durable log so a user who reconnects mid-round catches up rather than being stranded.

### 3.10 Content and ops

```
notices            id, title_en/ne, body_en/ne, priority, audience (all|level|institution), publish_at, expires_at, status
notice_reads       notice_id, user_id, read_at
current_affairs    id, title_en/ne, body_en/ne, event_date, tags text[], source_url, status
live_classes       id, title, description, instructor, starts_at, duration_minutes, join_url, level_id, access, status
notifications      id, user_id, type, title, body, deep_link, is_read, created_at
push_tokens        user_id, token, platform (android|ios|web), last_seen_at
audit_logs         id, actor_id, action, entity_type, entity_id, before jsonb, after jsonb, comment, ip, created_at
import_jobs        id, uploaded_by, filename, file_url, row_count, success_count, error_count,
                   created_taxonomy jsonb, status, error_report_url, created_at
feature_flags      key, enabled, rollout_percent, description
```

---

## 4. Security model

### 4.1 Authentication flows

**Sign up (email):** first name, last name, DOB, email, password, confirm password, accept terms → Supabase `signUp` → `profiles` row created by trigger → confirmation email via Resend → user clicks link → `/verify` → onboarding (choose exam category + level + language) → dashboard.

Password rules: minimum 8 characters, at least one number, checked against a common-password list client-side. Do not require symbols — it drives users to write passwords down without measurably helping.

DOB is collected for age-gating (13+) and for the certificate/profile, and is validated as a real date at least 13 years past. Store as `date`, never as a string.

**Sign up (Google / Facebook):** OAuth → Supabase creates the user → `profiles` trigger fills what it can from the provider → user lands on a **completion step** asking only for what OAuth didn't give (DOB, exam preference). Do not block them behind a full form; that is where OAuth signups die.

On Capacitor, OAuth must open in an in-app browser tab (`@capacitor/browser`) and return via a deep link (`loksewaplus://auth/callback`) registered in `AndroidManifest.xml` and `Info.plist`. Configure the redirect allowlist in Supabase for: `https://loksewaplus.com/auth/callback`, `http://localhost:3000/auth/callback`, `loksewaplus://auth/callback`.

**Facebook specifically:** Facebook Login now requires a Business verification and a published privacy policy URL before it leaves dev mode. Start that review in week 1 — it can take two weeks and it is a classic launch blocker. Ship Google first; Facebook is a fast-follow.

**Persistent session — your "don't sign in each time" requirement:**
Supabase's default is a refresh token valid for 30 days with sliding renewal. Set JWT expiry to 3600s, refresh token rotation on, and:
- On web: session in `localStorage` via the default storage adapter.
- On Capacitor: override the storage adapter to `@capacitor/preferences` (backed by Android EncryptedSharedPreferences / iOS Keychain). Never leave native session tokens in WebView localStorage.
With rotation on and a 30-day window, a user who opens the app weekly effectively never signs in again.

**Two-factor authentication:** Supabase Auth MFA with TOTP (Google Authenticator / Authy).
- Optional for students, **mandatory for `staff`, `reviewer`, and `admin`** — enforced by a middleware check on `/admin/*` that rejects any JWT with `aal < aal2`.
- Enrollment: QR + manual key, verify one code, then issue 10 single-use recovery codes shown exactly once with a "I've saved these" confirm.
- On login for an MFA-enrolled user: password step → `/mfa` challenge → `aal2` session.
- SMS 2FA is deliberately excluded — Nepali SMS delivery is unreliable and expensive, and TOTP is strictly more secure.

### 4.2 Row Level Security

RLS is **enabled on every table with no exceptions**, including lookup tables. Policy shape:

| Table | Read | Write |
| --- | --- | --- |
| `categories/levels/subjects/topics` | anyone (`is_active`) | staff+ |
| `questions` | `status='published'` for students; all for staff+ | staff+ |
| `question_options` | follows parent question; **`is_correct` never exposed to students pre-submit** | staff+ |
| `question_sets` | `status='published'` and access tier satisfied | staff+ |
| `attempts` | `user_id = auth.uid()` | own row, insert/update only while `in_progress` |
| `attempt_answers` | own attempt | own, only while parent `in_progress` |
| `user_mistakes`, `user_bookmarks` | own | own |
| `group_messages` | member of group | member of group |
| `room_participants` | participants of room | own row |
| `audit_logs` | admin only | insert-only, by service role |
| `profiles` | own row + public subset (name, avatar, xp) for leaderboards | own row, but **`role`, `xp`, `status` are not user-updatable** |

**The correct-answer leak is the #1 cheating vector.** A student can open DevTools or proxy the app. Therefore:

- Students never receive `is_correct` before submission. The list-options policy uses a view (`question_options_public`) that omits the column.
- Grading happens in a Postgres function `submit_attempt(attempt_id)` running `SECURITY DEFINER`, which reads the real options table, computes the score, writes `attempt_answers.is_correct`, updates `user_mistakes`, and calls the XP logic. The client only sends selections.
- After submission, the review screen is served the full explanation and correctness. That is the only moment correctness crosses the wire.

Set `search_path = ''` explicitly in every `SECURITY DEFINER` function and schema-qualify all references — otherwise it is a privilege-escalation hole.

### 4.3 Other hardening

- Service-role key exists only in Vercel/Edge Function env. It is never imported into any file under `app/` that could be bundled client-side. Add an ESLint rule banning `SUPABASE_SERVICE_ROLE_KEY` outside `lib/supabase/admin.ts` and `supabase/functions/`.
- Rate limits: sign-in 5/15min per IP, signup 3/hour per IP, CSV import 10/hour per admin, room join 20/min. Upstash Redis or Supabase's built-in limits.
- All admin mutations write `audit_logs` with before/after JSON. Non-negotiable — it is what lets you answer "who changed this answer key".
- CSP headers, `X-Frame-Options: DENY` on `/admin`, HSTS.
- Play Integrity / App Attest for the mobile builds before you monetise (Phase 4) — stops the modded-APK XP farming that will absolutely happen once there is a prize.

---

## 5. Internationalisation

Two languages, one toggle, everywhere. **[LOCKED]**

- **UI chrome:** JSON dictionaries `lib/i18n/en.json` / `ne.json`, accessed via a `useT()` hook. Language is read from `profiles.preferred_language`, falls back to device locale, defaults to `ne`.
- **Content:** stored in paired columns (`*_en`, `*_ne`) rather than a translations table. Fewer joins, simpler imports, and there will only ever be two languages. This is the whole reason the schema looks the way it does above.
- **Toggle placement:** persistent in the top bar on every product screen, and available mid-quiz without losing state (it is a render switch, not a refetch).
- **Fallback rule:** if a `_ne` field is empty (only possible for `draft` content), render `_en` with a small "translation pending" marker. Students never see this because publish requires parity.
- **Typography:** Devanagari needs more line-height than Latin. Set `line-height: 1.75` for `.lang-ne` blocks vs `1.6` for Latin, and pick faces with real Devanagari coverage (see §8).
- Numbers: render Arabic numerals (१२३ vs 123) — **[OPEN]** decide with a real user; most aspirants read both, but exam papers use Devanagari digits. Recommendation: Devanagari digits in Nepali mode for question text only, Latin digits for scores and timers.

---

## 6. Client-side (student) surface

### 6.1 Screen inventory

**Public / unauthenticated**

| Route | Purpose |
| --- | --- |
| `/` | Landing — hero, live stats, exam categories, testimonials, CTA |
| `/exams/[category]` | SEO page per exam (Kharidar, Subba, …) — syllabus, free sets |
| `/quiz/[slug]` | Free playable set, no login, results gated behind signup — acquisition engine |
| `/syllabus/[level]` | Full official syllabus, bilingual — high-intent search traffic |
| `/current-affairs` | Public feed, last 7 days free |
| `/pricing`, `/about`, `/contact`, `/privacy`, `/terms` | Standard |
| `/signin` `/signup` `/verify` `/forgot` `/reset` `/mfa` | Auth |

**Authenticated product (`/app/*`)**

| Route | Contents |
| --- | --- |
| `/app/dashboard` | The home. See §6.2. |
| `/app/exams` | Category grid → level list → subject list → **set list (1.1, 1.2, …)** with per-set status (not attempted / best score / locked) |
| `/app/play/[setId]` | Quiz runner. See §6.3. |
| `/app/result/[attemptId]` | Result screen. See §6.4. |
| `/app/review/[attemptId]` | Question-by-question review with explanations, both languages |
| `/app/mistakes` | Mistake bank — grouped by subject/topic, with "Practice 20 mistakes" CTA |
| `/app/bookmarks` | Saved questions with personal notes |
| `/app/leaderboard` | Tabs: Global · Category · Level · My Institution · My Groups; period toggle D/W/M/All |
| `/app/groups` | My groups + join by code + discover public |
| `/app/groups/[id]` | Chat, shared notes/files, shared questions, group leaderboard, members |
| `/app/rooms` | Upcoming + live rooms |
| `/app/rooms/[id]` | Lobby → live quiz → live leaderboard → final standings |
| `/app/notices` | Admin announcements, unread badge |
| `/app/current-affairs` | Dated feed, tag filter, "add to my quiz" |
| `/app/live-classes` | Schedule + join links |
| `/app/progress` | Deep analytics: accuracy by subject, time-per-question, streak calendar, percentile |
| `/app/settings` | Profile, language, notifications, 2FA, sessions, subscription, delete account |

### 6.2 Dashboard composition (in visual order)

1. **Greeting strip** — name, streak count, today's XP, and a single next-action button ("Continue Kharidar Set 2.3").
2. **Stats row** — four compact cards: questions attempted, accuracy %, current rank, days to next scheduled exam.
3. **Performance graph** — accuracy over last 30 days (line) with a subject breakdown (bar). Recharts.
4. **Mistake bank card** — "You have 47 unmastered mistakes" → Practice now. This is the feature that makes people come back; give it prominence, not a nav-menu burial.
5. **Admin messages / notices** — unread notices, newest first, dismissible.
6. **Live rooms banner** — only rendered when a room is live or starting within 30 minutes. Loud when present, absent otherwise.
7. **Quick actions** — Go to Exams · Daily Quiz · Bookmarks · Leaderboard.
8. **Group activity** — recent messages/shares from your study groups.
9. **Current affairs strip** — last 5 items.

Empty states matter more than the populated ones here — a brand new user sees this screen first. Every card needs a real first-run version that invites an action, not a spinner or a "no data" shrug.

### 6.3 Quiz runner behaviour

- Loads the full set into memory on start (so a dropped connection mid-quiz doesn't lose the session), persists answers to `localStorage`/Preferences on every selection, and syncs to Supabase every 10 questions or 30 seconds.
- Header: set name, timer (counts down for `mock`, up for `practice`), language toggle, pause (practice only), exit-with-confirm.
- Body: question number, marks, difficulty chip, question text, image if any, options as selectable rows.
- Footer: Previous · Bookmark · Clear · Next; a **question palette** grid (answered / unanswered / bookmarked / current) in a bottom sheet.
- `show_answer_mode = immediate` (practice): reveal correct/incorrect and the explanation right after selection.
- `show_answer_mode = after_submit` (mock): no feedback until submit.
- Submit → confirmation sheet listing unanswered/bookmarked counts → calls `submit_attempt()` RPC.
- Auto-submit on timer zero, with a 60-second and 10-second warning.
- Subjective questions render a textarea with a word counter and are excluded from the instant score.

### 6.4 Result screen — exactly what you specified

- Big score: marks obtained / total, percentage, pass/fail against `pass_percentage`.
- Four counters: **Correct · Wrong · Unattempted · Bookmarked**.
- XP earned, with an explicit note when 0 ("Repeat attempt — no XP, but your mistakes were updated").
- Time taken vs allotted; accuracy vs your own average; percentile among all attempts of this set.
- Subject-wise breakdown bar.
- If the set contained subjective questions: "N answers pending evaluation" with the score marked provisional.
- Actions: **Review answers · Play again · Practice my mistakes from this set · Back to categories · Go to dashboard**.

### 6.5 Notifications

| Trigger | Channel |
| --- | --- |
| Room starting | Push + in-app banner (highest priority) |
| New notice from admin | Push + dashboard card |
| Group message / shared note | Push (batched, max 1 per 15 min per group) |
| Streak about to break (8pm local) | Push |
| Daily quiz available (7am local) | Push |
| Subjective answer evaluated | Push + in-app |
| Someone passed you on the leaderboard | In-app only — pushing this is annoying |

Every push carries a `deep_link` that resolves in both web and Capacitor.

### 6.6 Offline behaviour

Not full offline mode in v1, but: cached last-viewed sets, in-progress attempt survives a disconnect, a clear offline banner, and queued submissions that flush on reconnect. Full downloadable-set offline mode is Phase 5.

---

## 7. Admin surface

Every admin mutation follows one skeleton, without exception:

```
re-check staff role (server-side, from JWT claim)
  → zod validate input
  → mutate (transaction)
  → write audit_logs row
  → revalidatePath / invalidate query cache
```

### 7.1 Screen inventory

| Route | Purpose |
| --- | --- |
| `/admin` | Ops dashboard — DAU, attempts today, questions by status, pending reviews, pending evaluations, failed imports, live rooms |
| `/admin/questions` | Data table: filter by status, type, difficulty, taxonomy, language-parity, creator. Bulk select → assign topic / publish / retire / export |
| `/admin/questions/new` | Bilingual editor — side-by-side EN/NE panes, options, correct answer(s), explanation, image upload, difficulty, marks, source, topic picker |
| `/admin/questions/[id]` | Edit + version history + "used in N sets" + "served in N attempts" |
| `/admin/questions/review` | **Review queue** — one question at a time, EN/NE side by side, Approve / Reject / Request changes, mandatory comment on anything but approve |
| `/admin/questions/import` | 4-step CSV/XLSX wizard. See §7.2 |
| `/admin/questions/assign-topics` | Bulk additive tagging ("sweep this batch into Constitution & Law") |
| `/admin/sets` | Set list with status, question count, attempt count |
| `/admin/sets/new` · `/admin/sets/[id]` | Set builder — metadata + question picker (search/filter the published pool, drag to order, live total-marks readout) |
| `/admin/taxonomy` | Tree editor for category → level → subject → topic; drag to reorder; rename; merge; deactivate |
| `/admin/evaluation` | Subjective grading queue. See §7.3 |
| `/admin/rooms` | Schedule a room, pick set, set pacing, start/advance/end controls, live participant board |
| `/admin/notices` | CRUD + audience targeting + schedule + expiry |
| `/admin/current-affairs` | CRUD + tagging + "convert to question" shortcut |
| `/admin/live-classes` | CRUD schedule |
| `/admin/users` | Search, view profile + attempt history, change role, suspend, reset MFA, impersonate (logged loudly) |
| `/admin/institutions` | CRUD, seat management, batch assignment |
| `/admin/groups` | Read-only oversight + moderation (delete message, disband group) |
| `/admin/reports` | Content performance: hardest questions, most-skipped, questions with anomalous correct-rates (a 95%+ or 15%- correct rate usually means a wrong answer key) |
| `/admin/audit` | Filterable audit log |
| `/admin/settings` | Feature flags, XP weights, maintenance mode, API keys status |

### 7.2 CSV / Excel import wizard

Four steps, all client-side until commit.

1. **Upload** — `.csv` via PapaParse, `.xlsx`/`.xls` via SheetJS, chosen by extension. Show detected row count and a 10-row preview. Max 5,000 rows per file.
2. **Map columns** — auto-match headers by fuzzy name, then let the admin correct each mapping via dropdowns. Save mappings as a reusable named template ("Kharidar book format").
3. **Validate** — every row checked before anything touches the database. Errors are per-row and per-field, listed with row numbers, and downloadable as an annotated CSV. Rules: required fields present; correct-answer letter exists among provided options; both languages present if `status=published`; no duplicate question text (fuzzy, against existing bank); marks numeric; taxonomy path has all four segments.
4. **Commit** — inserts in a transaction, in batches of 100. If a row references a taxonomy path that does not exist (`Loksewa > Kharidar > General Knowledge > Nepali History`), the missing `category` / `level` / `subject` / `topic` rows are **created on the fly** rather than the row being rejected. The wizard reports back: `X categories, Y levels, Z subjects, W topics created · N questions imported · M failed`. Writes an `import_jobs` row and an `audit_logs` entry.

**Import default:** everything lands as `status: draft` and flows through the review queue. There is a "publish directly" checkbox available to `admin` only, off by default. Bulk-publishing unreviewed content is how question banks rot.

**The canonical CSV format — hand this to your content team:**

```csv
question_en,question_ne,type,option_a_en,option_a_ne,option_b_en,option_b_ne,option_c_en,option_c_ne,option_d_en,option_d_ne,correct_answer,explanation_en,explanation_ne,difficulty,marks,negative_marks,category,level,subject,topic,source
```

- `type`: `mcq_single` | `mcq_multi` | `true_false` | `subjective`
- `correct_answer`: `A`, or `A|C` for multi-select. Blank for subjective.
- `difficulty`: `easy` | `medium` | `hard`
- `category|level|subject|topic`: exact names; auto-created if new. Use the Nepali name in a separate optional column set (`category_ne` etc.) when creating new taxonomy.
- Subjective rows additionally use: `model_answer_en`, `model_answer_ne`, `rubric` (format: `Criterion text:2; Another criterion:3`).
- Every field bilingual-paired. A row missing `_ne` imports fine but cannot be published.

Ship a downloadable template `.xlsx` with the headers, three example rows, data-validation dropdowns on `type`/`difficulty`, and a locked header row. Your content team's throughput depends more on this file than on any code you write.

### 7.3 Subjective grading with AI assist

Located in `lib/actions/ai-grading.ts`. This is the only place an LLM runs in the system.

Flow: reviewer opens a written-answer submission in `/admin/evaluation` → clicks "Suggest marks" → server action sends Claude the question, the model answer, the rubric (criterion + points per line), and the student's answer → the prompt demands **only** a strict JSON object `{marks: number, feedback: string}` with feedback capped at two sentences → the response is zod-parsed; anything that fails the schema is discarded and reported as unavailable.

**Guardrails [LOCKED]:**
- The AI number is a **suggestion rendered in the UI only**. It never writes to the database.
- The reviewer's click is what calls `gradeSubjectiveAnswer()`; that function is the sole write path for marks.
- `ai_suggested_marks` and `ai_feedback` are stored on `attempt_answers` for audit and for later measurement of agreement rate — but `marks_awarded` comes from the human.
- Missing `ANTHROPIC_API_KEY` → the button reports "AI grading unavailable" and everything else works. Fails soft, never fails closed.
- Student answers are sent to the API without names or user IDs.

Grading a subjective answer also folds the awarded marks back into the parent attempt's `score` / `max_score` and flips `attempts.status` to `evaluated` once no ungraded answers remain — because subjective questions are excluded from the automatic score at submit time and only counted once a person has actually read the answer. The student gets a push when this happens.

### 7.4 Roles

| | student | staff | reviewer | admin |
| --- | --- | --- | --- | --- |
| Play, groups, rooms | ✓ | ✓ | ✓ | ✓ |
| Create/edit draft questions | | ✓ | ✓ | ✓ |
| Approve / publish questions | | | ✓ | ✓ |
| Import CSV | | ✓ | ✓ | ✓ |
| Publish directly on import | | | | ✓ |
| Build sets | | ✓ | ✓ | ✓ |
| Grade subjective | | | ✓ | ✓ |
| Host rooms | | ✓ | ✓ | ✓ |
| Notices / current affairs | | ✓ | ✓ | ✓ |
| Taxonomy edit | | | ✓ | ✓ |
| Users, roles, suspension | | | | ✓ |
| Audit log, settings, flags | | | | ✓ |

MFA mandatory for staff, reviewer, admin.

---

## 8. Design system

Full brief lives in the companion Stitch prompt pack. Summary of the locked tokens:

**Direction:** the visual world of the Nepali examination hall — official gazette paper, admit cards, rubber-stamped seals, and above all the **OMR answer sheet**. Restrained, credible, institutional; this is a product people trust with their career, so it should feel closer to a well-designed government form than to a gamified trivia app. The gamification lives in motion and colour accents, not in the underlying structure.

**Signature element:** the OMR bubble. Quiz options are bubble rows (circle + label + text), the question palette is an OMR-style grid, and the result screen reads as a marked answer sheet. It is instantly legible to every single user because they have filled in hundreds of them.

**Colour**

```
--ink        #101B2D   deep ink navy — headings, nav, dark surfaces
--paper      #F4F6F8   cool paper — app background
--surface    #FFFFFF   cards
--sindoor    #C8102E   primary action (Nepal crimson) — used sparingly
--correct    #0F8A5F
--wrong      #C8102E   (shares sindoor; correctness never relies on colour alone)
--skipped    #94A3B8
--flag       #E0A800   bookmark / pending
--slate      #5A6B84   secondary text
--rule       #DDE3EA   hairlines
```

Dark mode: `--ink` becomes the background, `--paper` inverts to `#0A1220`, surfaces to `#16233A`, sindoor lightens to `#E8455F` for contrast on dark.

**Type**

| Role | Face | Notes |
| --- | --- | --- |
| Display | Tiro Devanagari Hindi | Serif with genuine Devanagari authority; used only for page titles and score numerals |
| Body / UI | Mukta | Covers Devanagari + Latin with matching metrics — critical for a toggle that must not reflow the layout |
| Data / mono | IBM Plex Mono | Timers, scores, set numbers, XP |

Scale: 12 / 14 / 16 / 20 / 24 / 32 / 44. Devanagari line-height 1.75, Latin 1.6.

**Layout:** 8px spacing grid, 12px card radius, single hairline borders rather than shadows (shadows read as generic SaaS), max content width 1200px on web, 4pt safe-area padding on mobile. Bottom tab bar on mobile (Home · Exams · Rooms · Leaderboard · Profile); left sidebar on web.

**Motion:** restrained. One orchestrated moment — the result screen, where the OMR sheet fills in and the score counts up. Everything else is 150ms ease-out. Respect `prefers-reduced-motion`.

**Accessibility floor:** 4.5:1 contrast, visible focus rings, 44px minimum touch targets, correctness communicated by icon + label as well as colour, full keyboard navigation of the quiz runner.

---

## 9. Build order

Each phase is shippable. Do not start a phase before its predecessor is deployed and used by a real person.

**Phase 0 — Foundation (week 1)**
Repo, Next.js + TS + Tailwind + shadcn, Supabase project (Singapore), migrations for identity + taxonomy, RLS on everything, design tokens, i18n scaffolding, CI (typecheck, lint, migration check), Vercel deploy, Sentry.

**Phase 1 — Auth and shell (week 2)**
Email signup with the full form, confirmation, sign in, forgot/reset, Google OAuth, session persistence, onboarding, profile, settings, app shell with nav and language toggle. Facebook app review submitted in parallel. *Ship: people can make accounts.*

**Phase 2 — Content engine, admin first (weeks 3–5)**
Question schema, bilingual editor, review queue, taxonomy tree, **CSV import wizard**, set builder, audit logging. Build admin before student — you need content in the database before a student screen is worth anything, and the import wizard is what unblocks your content team.
*Ship: your team can load 2,000 questions.*

**Phase 3 — Core student loop (weeks 6–8)**
Exam browser, quiz runner, `submit_attempt` RPC, result screen, review screen, bookmarks, mistake bank + mistake practice, dashboard with charts, notices.
*Ship: this is the minimum lovable product. Launch to a closed beta of 50 aspirants here.*

**Phase 4 — Social and live (weeks 9–11)**
XP + anti-farming, leaderboard snapshots, study groups (chat, notes, shared questions), live rooms with Realtime, push notifications, Capacitor Android build → Play Store internal testing.
*Ship: Play Store closed beta.*

**Phase 5 — Depth and money (weeks 12–15)**
Subjective questions + AI-assisted grading, current affairs, live classes, deep analytics/progress, institutions, premium tiers with eSewa + Khalti, iOS build.
*Ship: public launch + monetisation.*

**Phase 6 — Compounding**
Offline downloadable sets, spaced repetition on the mistake bank, adaptive difficulty, exam-day countdown mode, referral loop, SEO content engine at scale.

---

## 10. Open decisions **[OPEN]**

1. **Domain confirmation** — `loksewaplus.com` plus `.com.np`. Buy both now, plus the `loksewaplus` handle on Facebook/Instagram/TikTok before anything is public.
2. **Free vs premium line.** Recommendation: all practice sets free, mock/model sets and the mistake bank beyond 50 questions premium, live rooms free (they are the growth loop), subjective grading premium. Pricing around NPR 499/month or NPR 2,999/year — validate with 20 real aspirants before writing payment code.
3. **Devanagari vs Latin numerals** in Nepali mode (§5).
4. **Room prize mechanics** — real prizes attract cheating; decide before Phase 4 whether rooms are purely for glory in v1. Recommendation: yes, glory only, until Play Integrity is in.
5. **Institution model** — per-seat or flat? Affects the `institutions` schema. Can slip to Phase 5.
6. **Question provenance policy.** Verbatim reproduction of copyrighted guide books is a legal and reputational risk. Set an explicit house rule now: past *official* exam papers are public record and fine to reproduce with the year cited; commercial guide-book questions must be rewritten, not copied. Put this in the content team's onboarding, not just in your head.

---

## 11. What decides whether this succeeds

Not the feature list — you have specified more than enough. Three things:

1. **Question bank quality.** One wrong answer key that a student catches will do more damage to trust than three missing features. The review queue, the bilingual publish gate, and the anomalous-correct-rate report in `/admin/reports` are the machinery that protects this. Treat them as core features, not admin plumbing.
2. **Time to first quiz.** From opening the site to answering question one should be under 60 seconds for a signed-out user via `/quiz/[slug]`. Everything about the auth flow should bend to protect that number.
3. **The mistake bank.** It is the only feature here that competitors cannot copy in a weekend, because it needs both the taxonomy and the attempt history to be right. Make it the most visible thing on the dashboard.

Build in the order above, ship each phase to real users, and let the beta cohort tell you which of the Phase 5 items actually matter.