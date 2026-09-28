# Loksewa Plus — Complete Project Guide

> Bilingual (Nepali / English) exam-preparation platform for Nepal's **Loksewa** (public service commission) exams —
> a website (**loksewaplus.com**), a student app, an admin CMS, and an Android app, all from **one codebase**.

This document explains the whole system from zero: what it is, the technology and *why* it was chosen, every folder,
how the database works, how each feature works, the data structures and algorithms used (with time complexity),
and the real problems that came up while building it and how they were solved.
Read it top to bottom once and you can confidently explain and defend every decision.

---

## Table of contents

1. [What the product is](#1-what-the-product-is)
2. [Tech stack — and why each piece](#2-tech-stack--and-why-each-piece)
3. [Architecture at a glance](#3-architecture-at-a-glance)
4. [Repository layout — folder by folder](#4-repository-layout--folder-by-folder)
5. [How a request works (auth, routing, rendering, caching)](#5-how-a-request-works)
6. [The database](#6-the-database)
7. [Security model](#7-security-model)
8. [Features — how each one works](#8-features--how-each-one-works)
9. [Data structures & algorithms (with complexity)](#9-data-structures--algorithms-with-complexity)
10. [Problems we hit and how we solved them](#10-problems-we-hit-and-how-we-solved-them)
11. [Testing & tooling](#11-testing--tooling)
12. [Configuration, deployment & running it](#12-configuration-deployment--running-it)
13. [How to explain this project (pitch + Q&A)](#13-how-to-explain-this-project)
14. [Known limitations & roadmap](#14-known-limitations--roadmap)

---

## 1. What the product is

Students preparing for Loksewa exams need three things: **a large, trustworthy question bank**, **the official syllabus
structure**, and **tools that make practice stick** (streaks, mistake review, rankings, offline use). Loksewa Plus provides:

| Audience | What they get |
|---|---|
| **Students** | Practise by exam → level → subject → topic → *set*; timed quizzes; instant scoring; review with explanations; mistake bank with spaced repetition; bookmarks; XP, streaks and leaderboards; a typing test (Nepali & English, graded on the official Kharidar slab); an official-syllabus library; Nepal map facts; past papers; study materials; a community "Ask Question" board; offline sets; Nepali ⇄ English toggle |
| **Admins / staff** | A CMS to author, import (CSV/Excel), review and publish questions and sets; manage taxonomy; moderate reports and community posts; grade subjective answers (with AI assist); notices; user management with MFA; **analytics** (logins, retention, funnel, content health) |
| **Public visitors / Google** | SEO-friendly, fast, cacheable pages: landing, exam categories, syllabus pages, about, contact, privacy, terms |

The **Android app** is not a separate codebase: it is a native shell (Capacitor) that loads the live website.

---

## 2. Tech stack — and why each piece

| Layer | Technology | Why it was chosen |
|---|---|---|
| Language | **TypeScript 5** | One language front-to-back; the compiler catches whole classes of bugs (we run `tsc --noEmit` before every push). |
| Framework | **Next.js 16 (App Router) + React 19** | File-based routing, server components, ISR caching for public/SEO pages, API routes, one deploy for site + app. *Note: Next 16 renamed `middleware.ts` → `proxy.ts`.* |
| Styling | **Tailwind CSS v4** + CSS variables (design tokens in `globals.css`) | Fast UI iteration; tokens give light/dark themes and consistent brand colours. |
| UI primitives | **Radix UI** (dialog, select, tabs, dropdown…) wrapped in `components/ui` + **class-variance-authority** + **tailwind-merge** | Accessible, unstyled building blocks; we style them ourselves. |
| Icons / charts | **lucide-react**, **Recharts** | Light icon set; declarative SVG charts for the dashboard and admin analytics. |
| Backend / DB | **Supabase** = **PostgreSQL** + Auth + Realtime + Storage + Row Level Security | Gives a real relational DB, auth (email, Google, Facebook, TOTP MFA), websockets and file storage without running servers. Business logic lives **in the database** as SQL functions, so it cannot be bypassed from the browser. |
| Data fetching | **TanStack Query v5** | Client-side cache, dedupe, background refresh, `keepPreviousData` pagination. Every screen's data goes through a hook in `src/lib/queries`. |
| Client state | React state + **zustand** (small stores) + `localStorage` for preferences | Minimal global state; the server is the source of truth. |
| Forms / validation | **react-hook-form** + **zod** | Typed forms with schema validation (`lib/schemas/auth.ts`). |
| Import/export | **papaparse** (CSV), **xlsx** (Excel), **jspdf** (PDF export), **qrcode** | Admin bulk import; result PDFs; QR login. |
| Mobile | **Capacitor 8** (Android) | Wraps the live site in a WebView with native back-button, OAuth deep links, splash and icons. |
| Offline | **Service worker** (`public/sw.js`) + **IndexedDB** (hand-written wrapper) | Cached pages and downloadable question sets; attempts made offline are queued and graded when back online. |
| Monitoring | **Sentry**, **Google Analytics (gtag)** | Error tracking; traffic stats. |
| Ads | **Google AdSense** (public pages only) | Monetisation without slowing the logged-in app. |
| AI | **Groq API** (in `api/admin/grade-assist`) | Suggests marks/feedback for subjective answers; a human always confirms. |
| Hosting | **Vercel** (web) + **Supabase cloud** (data) | Zero-ops, global CDN, preview deploys, automatic deploy on `git push`. |
| Testing | **Playwright** (smoke), **Vitest** (unit), custom **RLS audit** script | See §11. |

---

## 3. Architecture at a glance

```
 ┌───────────────┐   ┌────────────────────────┐
 │ Web browser   │   │ Android app (Capacitor)│  ← WebView loading https://www.loksewaplus.com/signin
 └──────┬────────┘   └───────────┬────────────┘
        │  HTTPS                 │
        ▼                        ▼
 ┌─────────────────────────────────────────────┐
 │ Vercel  —  Next.js 16 (App Router)          │
 │  • proxy.ts  → refresh Supabase session,    │
 │                gate /app (login) & /admin   │
 │                (staff role + MFA)           │
 │  • Public pages: server-rendered + ISR      │
 │    (cookie-free client, cached 1h)          │
 │  • /app/** and /admin/**: client components │
 │    + TanStack Query → Supabase JS           │
 │  • /api/**: server routes (contact, QR      │
 │    login, MFA reset, AI grading, delete acct)│
 └───────────────┬─────────────────────────────┘
                 │ supabase-js (anon key + user JWT)   /   service-role key (server only)
                 ▼
 ┌─────────────────────────────────────────────┐
 │ Supabase                                    │
 │  • Postgres: tables + Row Level Security    │
 │  • SQL functions (RPC): submit_attempt,     │
 │    get_leaderboard, admin_insights, …       │
 │  • Auth (email/Google/Facebook/TOTP MFA)    │
 │  • Realtime (group chat, live rooms)        │
 │  • Storage (avatars, group files)           │
 └─────────────────────────────────────────────┘
   Side services: Sentry (errors) · Google Analytics · AdSense
```

**Key architectural ideas**

1. **The database is the security boundary.** The browser talks to Postgres directly through Supabase. RLS policies and
   `SECURITY DEFINER` functions decide who can read/write — not React code.
2. **Grading happens server-side only.** The client never receives which option is correct until it submits (`submit_attempt`).
3. **One codebase, three surfaces.** Public site, authenticated student app (`/app`), admin CMS (`/admin`) — and Android reuses the site.
4. **Public pages are cacheable, private pages are dynamic.** Public pages use a cookie-free Supabase client so Next can ISR-cache them.

---

## 4. Repository layout — folder by folder

The Git root is `loksewaplus/`; the actual project is in **`web/`**.

```
web/
├─ src/                    ← all application code
├─ supabase/               ← database migrations (source of truth for the schema)
├─ public/                 ← static files served as-is
├─ android/                ← generated native Android project (Capacitor)
├─ scripts/                ← one-off tooling
├─ tests/                  ← Playwright smoke tests
├─ email-templates/        ← Supabase auth emails (HTML)
├─ docs/                   ← OAuth setup notes
├─ resources/              ← app icon / splash source images
└─ config files            ← package.json, next.config.ts, capacitor.config.ts, tsconfig, eslint, vitest, playwright, vercel.json
```

### 4.1 Config files (root of `web/`)

| File | Purpose |
|---|---|
| `package.json` | Dependencies and scripts: `dev`, `build`, `start`, `lint`, `test:smoke`, `test:unit`, `test:rls`. |
| `next.config.ts` | **Security headers** (CSP, HSTS, X-Frame-Options…), permanent **redirects** (old `/exams/...` URLs → new root-level ones), Sentry wrapper. CSP/HSTS are production-only (dev needs `eval`, HSTS would poison localhost). |
| `capacitor.config.ts` | Android app id `com.loksewaplus.app`; loads the **live site** (`/signin`) instead of a bundled build because the app needs server features (auth middleware, API routes, SSR). |
| `tsconfig.json` | TypeScript settings; `@/*` import alias → `src/*`. |
| `eslint.config.mjs`, `postcss.config.mjs` | Lint rules; Tailwind v4 PostCSS plugin. |
| `vitest.config.ts`, `playwright.config.ts` | Unit and end-to-end test runners. |
| `vercel.json` | Vercel settings (cron list is empty). |
| `AGENTS.md` / `CLAUDE.md` | Notes for AI coding assistants ("this Next.js has breaking changes — read the docs in `node_modules/next/dist/docs`"). |
| `.env.local` (not committed) | Secrets — see §12. |

### 4.2 `src/app` — pages and API routes (Next.js App Router)

In the App Router, **a folder = a URL segment**, and `page.tsx` inside it is the page. `layout.tsx` wraps children.
`[param]` = dynamic segment, `[...topic]` = catch-all (any depth), `(group)` = folder that doesn't appear in the URL.

**Root files**

| File | What it does |
|---|---|
| `layout.tsx` | Root layout: fonts (Poppins, Mukta for Devanagari, IBM Plex Mono), **theme-init script** (prevents light→dark flash), providers (Language, React-Query, Theme), Google Analytics, service-worker registration, splash, native Android helpers, SEO metadata. |
| `page.tsx` | Public **landing page** (ISR, revalidate 1h). |
| `globals.css` | Design tokens (`--ink`, `--paper`, `--sindoor`, …), light/dark themes, motion utilities. |
| `manifest.ts`, `robots.ts`, `sitemap.ts` | PWA manifest, robots.txt, dynamic sitemap (built from categories/levels/subjects that actually have content). |
| `error.tsx`, `global-error.tsx`, `not-found.tsx` | Error boundaries and 404. |

**Public routes (SEO)**

| Route folder | Purpose |
|---|---|
| `categories/`, `[category]/`, `[category]/[level]/[subject]/` | Public exam browsing pages, ISR-cached 1h, cookie-free Supabase client. |
| `syllabus/`, `syllabus/[slug]/` | Public official-syllabus pages. |
| `about/`, `contact/`, `privacy/`, `terms/` | Static/marketing pages (AdSense-friendly content). |

**Auth routes — `(auth)/`** (parentheses = not in URL)

| Route | Purpose |
|---|---|
| `signin`, `signup`, `forgot`, `reset` | Email/password + Google + Facebook auth flows. |
| `mfa` | TOTP two-factor challenge/enrolment (required for staff). |
| `qr-login`, `qr-approve` | WhatsApp-Web style login: laptop shows a QR, a signed-in phone approves it. |
| `auth/callback` | OAuth/PKCE code exchange endpoint. |

**Student app — `app/`** (requires login)

| Route | Feature |
|---|---|
| `dashboard` | Home: streak, XP, continue-where-you-left-off, daily quiz, performance chart, exam countdown. |
| `categories`, `[category]/[level]/[subject]/[...topic]` | Browse the taxonomy. The **catch-all** page supports topics nested to any depth. |
| `play/[setId]` (`page.tsx`, `offline-player.tsx`) | The quiz player (online and offline versions). |
| `result/[attemptId]`, `review/[attemptId]` | Score screen and answer-by-answer review. |
| `mistakes`, `bookmarks`, `progress` | Mistake bank (spaced repetition), saved questions, statistics. |
| `leaderboard` | Ranks by today / week / month / all-time, per category. |
| `typing` | Typing test with the official marks slab. |
| `community`, `community/[id]`, `community/ask` | "Ask Question" board (Q&A). |
| `syllabus`, `syllabus/[slug]`, `…/summary` | Official syllabus library inside the app. |
| `study-materials`, `past-papers`, `notices`, `nepal-map` | Content libraries. |
| `groups`, `rooms` | Study groups (realtime chat) and live quiz rooms (modules exist; de-emphasised in marketing copy). |
| `settings`, `settings/devices` | Profile, theme, font size, language, linked devices (revoke sessions). |

**Admin CMS — `admin/`** (staff/reviewer/admin + MFA)

`page.tsx` (overview) · `analytics` · `questions` (`new`, `[id]/edit`, `import`, `review`) · `sets` (`new`, `[setId]`) ·
`taxonomy` · `users` · `evaluation` (grade subjective) · `question-reports` · `community` · `notices` · `study-materials` ·
`nepal-facts` · `content-health` · `contact` · `audit` · `rooms` · `settings` · `help`.
`layout.tsx` forces `data-theme="light"` so the admin panel is always light.

**API routes — `api/`** (server code; can use the service-role key)

| Route | Purpose |
|---|---|
| `contact` | Public contact form → `contact_messages` (rate-limited). |
| `qr-login/create · status · approve · deny` | QR login handshake (§8.10). |
| `admin/reset-mfa` | Admin removes a user's TOTP factors (audit-logged). |
| `admin/grade-assist` | Calls Groq to suggest marks for subjective answers. |
| `account/delete` | User deletes their own account. |

### 4.3 `src/components` — reusable UI

| Folder | Contents |
|---|---|
| `ui/` | Design-system primitives: `button`, `card`, `dialog`, `sheet`, `select`, `tabs`, `input`, `badge`, `progress`, `skeleton`, `table`, `empty-state`, `count-up`, … |
| `app-shell/` | The logged-in frame: `desktop-sidebar`, `mobile-bottom-nav`, `top-bar`, `global-search`, `notification-bell`, `language-toggle`, offline banners, **`login-recorder`** (records one login per session for analytics), `nav-items.ts` (single source for sidebar/bottom-nav links). |
| `admin/` | `admin-shell` (sidebar + header), `admin-nav-items`, `admin-search`. |
| `quiz/` | `omr-bubble` (option), `question-palette` (jump grid), `progress-ring`, and three **question renderers**: `match-question` (match-the-pairs table), `passage-question` (reading passage), `lettered-question` ((A)(B)(C) candidates). |
| `exams/` | `set-card`, `back-link`. |
| `dashboard/`, `progress/`, `landing/`, `public/`, `auth/`, `community/`, `contact/`, `settings/`, `typing/`, `rooms/`, `syllabus/`, `nepal-map/` | Feature-specific components. |
| root files | `app-splash` (animated launch screen), `native-back-button` + `native-oauth-listener` (Android), `service-worker-register`, `report-question-button`, `brand-mark`. |

### 4.4 `src/lib` — logic, data access, utilities

| Path | Purpose |
|---|---|
| `supabase/` | `client.ts` (browser), `server.ts` (server, cookie-aware), `public.ts` (**cookie-free** anon client for cacheable pages), `admin.ts` (service-role, server-only), `middleware.ts` (session refresh + route gating), `oauth.ts`, `database.types.ts` (typed schema). |
| `queries/` | **One hook per data need** (TanStack Query): `quiz`, `taxonomy`, `dashboard`, `leaderboard`, `mistakes`, `bookmarks`, `progress`, `typing`, `community`, `search`, `notices`, `study-materials`, `past-papers`, `groups`, `rooms`, `devices`, `mfa`, `profile`, … |
| `queries/admin/` | Admin hooks: `analytics`, `users`, `questions`, `sets`, `taxonomy`, `import` (CSV/Excel wizard logic), `grading`, `audit`, `content-health`, `question-reports`, … |
| `offline/` | `db.ts` (IndexedDB wrapper), `downloads.ts` (save sets for offline), `sync.ts` (replay offline attempts), `types.ts`. |
| `i18n/` | `en.json`, `ne.json`, `language-context.tsx` (`useT()` hook, EN⇄NE toggle stored in localStorage). |
| `calendar/` | **Bikram Sambat ⇄ Gregorian** converter (`julian-day.ts`, `bikram-sambat.ts`, month-length table `bikram-sambat-data.ts`, `convert.ts`) with unit tests. |
| `nepal-map/` | Generated district geometry + physiographic regions for the map feature. |
| `parse-match-question.ts`, `parse-passage-question.ts`, `parse-lettered-question.ts` | Detect special question text shapes so they render nicely (§8.4). |
| `seeded-shuffle.ts` | Deterministic shuffle for question/option order (§9). |
| `typing-utils.ts`, `typing-passages.ts` | Grapheme-safe typing comparison, practice texts. |
| `syllabus-data.ts`, `syllabus-library.ts`, `pretest-syllabus.ts`, `psc-syllabus-index.json` | Static syllabus content and index. |
| `rate-limit.ts` | Serverless-safe API rate limiter (backed by the DB). |
| `pdf-export.ts`, `share-score.ts`, `haptics.ts`, `badges.ts`, `anon-name.ts`, `utils.ts` | Result PDFs, share image, vibration, XP badges, anonymous display names, `cn()` class merger. |
| `theme-context.tsx`, `query-client-provider.tsx` | Providers. |
| `auth/staff-roles.ts` | The single list of staff roles used by middleware and API routes. |
| `schemas/auth.ts` | zod schemas for auth forms. |

### 4.5 `supabase/` — the database as code

`migrations/0001 … 0070_*.sql` — numbered SQL files applied in order (`npx supabase db push --linked`). They are the
**only** way the schema changes, so the database can be rebuilt from scratch. `seed.sql` holds seed data. Migration
history (grouped) is in §6.6.

### 4.6 Other folders

| Folder | Purpose |
|---|---|
| `public/` | `sw.js` (service worker), `offline.html`, icons, `og-image.png`, `ads.txt` (AdSense), `question-import-template.csv`, `syllabus/` (official PDFs/pages). |
| `android/` | Capacitor-generated Gradle project (`keystore.properties` = release signing — **never commit secrets**). |
| `scripts/` | `rls-audit.js` (security test), `prep-nepal-map.mjs`, `gen-nepal-facts-migration.mjs` (data generators), `data/`. |
| `tests/smoke.spec.ts` | Playwright end-to-end smoke test. |
| `email-templates/` | Branded HTML for sign-up confirmation and password reset. |

---

## 5. How a request works

### 5.1 Session refresh & route protection (`src/proxy.ts` → `lib/supabase/middleware.ts`)

Runs on nearly every request (static assets excluded):

1. Skip `/auth/callback` (it is mid-OAuth; touching cookies there breaks the code exchange — see §10).
2. If the request has **no Supabase auth cookie** (anonymous / search-engine bot) → skip the network round-trip. This keeps public pages fast.
3. Otherwise `supabase.auth.getUser()` validates and refreshes the session cookie.
4. **Redirects for signed-in users:** visiting `/`, `/signin` or `/signup` while logged in goes straight to `/app/dashboard` *before any HTML renders* (no flash).
5. **Gates:** `/app/*` needs a session; `/admin/*` needs a staff role (`student` is rejected); a session whose next
   assurance level is `aal2` is redirected to `/mfa`; staff without an enrolled TOTP factor are sent to `/mfa?enroll=required`.

### 5.2 Rendering strategy

| Page type | Rendering | Data client |
|---|---|---|
| Landing, categories, subject pages, syllabus, sitemap | Server-rendered + **ISR** (`revalidate = 3600`) | `createPublicClient()` (no cookies ⇒ cacheable) |
| `/app/**`, `/admin/**` | Client components ("use client") | `createClient()` (browser) + TanStack Query |
| API routes | Server | `createClient()` (server) or `createAdminClient()` (service role) |

### 5.3 Data flow on a typical student screen

```
Component  →  useXxx() hook (src/lib/queries/xxx.ts)
           →  TanStack Query cache (5-minute staleTime for taxonomy)
           →  supabase-js  →  PostgREST  →  Postgres (RLS filters rows)
           →  or  supabase.rpc('function_name')  →  SQL function (business logic)
```

---

## 6. The database

PostgreSQL on Supabase. **~48 tables**, dozens of SQL functions, all created by migrations. Every table has RLS enabled.

### 6.1 Content taxonomy (how exams are organised)

```
categories        e.g. "Loksewa", "Agriculture and Veterinary Special GK", "Sangathit Sanstha Pretest"
  └─ levels       e.g. "Practice Set", "Mixed", "Topic Wise"
       └─ subjects   e.g. "Kharidar", "NASU", "Section Officer"
            └─ topics   (self-referencing tree: parent_topic_id → unlimited depth)
                 └─ question_sets   (a quiz: "Model Set 3")  ← always attached to a LEAF topic
                      └─ set_questions ↔ questions
```

* `topics.parent_topic_id` (migration `0067`) lets syllabus units nest as deep as the real syllabus
  (e.g. *General Awareness → History, Culture & Social System → Major Historical Events*).
* A parent topic has **no sets of its own**; its card shows the **sum of its whole subtree**.
* Views `categories_with_content`, `levels_with_content`, `subjects_with_content` (`0037`) hide empty branches — used
  for the sitemap so search engines don't index empty pages.
* Slugs are unique per parent, which is what the URLs use: `/app/loksewa/practice-set/section-officer-practice/english-language-competence-test/topic-wise-mcq/model-set-1`.

### 6.2 Questions

| Table | Meaning |
|---|---|
| `questions` | `question_en`, `question_ne`, `type` (`mcq_single`, `mcq_multi`, `true_false`, `subjective`, `fill_blank`, `numeric`), `difficulty`, `marks`, `negative_marks`, `status` (`draft → in_review → published → retired`), source, year. |
| `question_options` | Options with `text_en/text_ne` and `is_correct` (**staff-only table**). |
| `question_options_public` (view) | Same options **without** `is_correct` — what students read. |
| `question_answer_key` | Correct text / numeric value+tolerance for `fill_blank` and `numeric` (staff-only). |
| `question_rubrics`, `question_model_answers` | Marking guidance for subjective questions. |
| `question_topics` | Many-to-many question ↔ topic tagging. |

**Bilingual publish gate** — trigger `check_publish_parity()` refuses `status = 'published'` unless both the English and
Nepali question (and every option) are non-empty. For English-proficiency content we duplicate the English text into
the Nepali field on purpose (translating an English test defeats its purpose).

### 6.3 Sets and attempts

* `question_sets` — title (EN/NE), slug, category/level/subject/`topic_id`, `set_number` (text), `duration_seconds`,
  `total_marks`, `mode` (practice/mock/daily/room), `access` (free/premium), shuffle flags, `status` (draft/published/archived).
* `set_questions` — join table with `sort_order`; **one question can sit in many sets** (that is how "Mixed MCQ 1"
  reuses Model Set 1's 20 questions without copying rows).
* `attempts` — one row per quiz run: user, set, timestamps, score, percentage, counts, `status`
  (`in_progress → submitted/evaluated/abandoned`), `xp_awarded`, `is_first_attempt`.
* `attempt_answers` — selected options / typed answer, `is_correct`, `marks_awarded`, `time_spent_seconds`.
* A **unique partial index** guarantees only one `in_progress` attempt per (user, set) — fixes a race (§10).

### 6.4 Everything else, by domain

| Domain | Tables / functions |
|---|---|
| **Identity** | `profiles` (role, xp, streak, prefs), `institutions`; trigger `handle_new_user()` creates a profile on sign-up; view `public_profiles` exposes only safe columns (display name, avatar, xp). |
| **Practice aids** | `user_mistakes` (with `interval_days`, `next_review_at`, `mastered`), `user_bookmarks`, RPC `start_mistake_practice()`. |
| **Gamification** | `xp_events`, `leaderboard_snapshots`, RPC `get_leaderboard()`, `bump_streak()`. |
| **Social** | `study_groups`, `group_members`, `group_messages`, `group_resources`, `group_shared_questions`; `rooms`, `room_participants`, `room_events`; RPC `join_group_by_code`, `submit_room_answer`. |
| **Community Q&A** | `community_questions`, `community_answers`; triggers enforce daily caps (10 questions / 40 answers per user), recount answers, mark "official answered"; RPC `accept_community_answer`. |
| **Content ops** | `notices`, `notice_reads`, `current_affairs`, `study_materials`, `nepal_facts`, `past exam papers`, `live_classes`, `import_jobs`, `feature_flags`. |
| **Feedback** | `question_reports` (students flag bad questions), `contact_messages`, `notifications`, `push_tokens`. |
| **Security / infra** | `audit_logs`, `rate_limits` + `check_rate_limit()`, `qr_login_requests`, linked-devices RPCs `list_my_sessions()` / `revoke_my_session()`. |
| **Typing** | `typing_results`, view `typing_best`, `typing_slab_marks()`, `submit_typing_result()`. |
| **Analytics** | `login_events`, RPCs `record_login`, `admin_users_list`, `admin_user_activity`, `admin_analytics`, `admin_insights`, helper `_activity()`. |
| **Automation** | `send_daily_study_reminders()` (in-app reminder once a day, Nepal time). |

### 6.5 Important SQL functions (business logic in the database)

* **`submit_attempt(attempt_id)`** — the heart of the app. `SECURITY DEFINER`. Verifies the attempt belongs to
  `auth.uid()` and is `in_progress`; loops over answers and grades each by type (MCQ vs correct option set, fill-blank
  against `|`-separated alternatives case-insensitively, numeric within tolerance, subjective left pending); applies
  negative marking; upserts wrong answers into `user_mistakes`; advances **spaced repetition** on correct re-answers;
  computes **XP**; writes the attempt result; calls `bump_streak`. Returns a JSON summary.
  * XP = `round( (score/max × 100) × difficultyFactor × min(1, questions/50) )`, capped at 200 per set, **only on the
    first attempt of a set**, **0 if answered impossibly fast** (`duration < 2 s × questions`), and limited to **1000 XP/day**.
    Difficulty factor: easy 0.8 · medium 1.0 · hard 1.3.
* **`get_leaderboard(since, category, limit)`** — `rank() OVER (ORDER BY points DESC)` on summed `xp_events`, returning the
  top N **plus the caller's own row**, resolving a set's category through set → topic → subject → level → category.
* **`bump_streak(user)`** — same day: unchanged; yesterday: +1; otherwise reset to 1; tracks `longest_streak_days`.
* **`start_mistake_practice(limit)`** — builds a practice set from unmastered mistakes ordered by `next_review_at ASC,
  wrong_count DESC` (most overdue first).
* **`admin_insights(from,to)`** — one function returns totals with previous-period deltas, daily series, retention
  cohorts, funnel, hardest questions, set health, platform split, at-risk users, popularity, feature usage (Nepal-time day buckets).

### 6.6 Migration history (grouped)

| Range | What was built |
|---|---|
| 0001–0012 | Extensions, identity, taxonomy, questions, sets, attempts, mistakes/bookmarks, XP/leaderboard, social, rooms, content ops, **RLS baseline** |
| 0013–0034 | Answer-leak fix, submit_attempt + streaks, realtime, storage buckets, subjective grading, rate limits, new question types, mistake practice, group codes, duplicate-attempt guard, public stats |
| 0035–0050 | Contact, hidden empty taxonomy, question reports, set→topic link, study materials, images, Nepal facts, past papers, QR login, linked devices, category preferences |
| 0051–0064 | Report notifications, performance indexes, **security hardening**, profile privacy, period leaderboards, **spaced repetition**, daily reminders, exam target, typing (marks slab, Unicode normalisation) |
| 0065–0067 | **Community Q&A**, report deletion, **nested topics** |
| 0068–0070 | **Admin analytics**, login tracking, deep insights |

---

## 7. Security model

Security was tested, not assumed (`scripts/rls-audit.js` creates two throw-away users and tries to attack each other).

1. **Row Level Security everywhere.** Students read/write only their own attempts, bookmarks, mistakes, notifications.
2. **Answers never reach the browser early.** RLS filters *rows*, not *columns*, so `is_correct` cannot live in a
   student-readable table. Options are exposed through `question_options_public` (no `is_correct`); fill-in/numeric keys
   live in a staff-only table; grading is inside `submit_attempt`.
3. **No self-grading.** Triggers `guard_attempt_writes` / `guard_attempt_answer_writes` reject client attempts to set
   score, percentage, XP or marks.
4. **Profile privacy.** Other users can only see `public_profiles` (name, avatar, XP), never email/phone/DOB.
5. **Roles** (`student`, `staff`, `reviewer`, `admin`) checked by `is_staff_or_above()` etc. (`SECURITY DEFINER` helpers).
   Staff **must** use TOTP MFA; admin can reset it (audit-logged).
6. **Rate limiting** (`check_rate_limit`) — fixed-window counters in Postgres, so it works across serverless instances; **fails open** on DB errors so an outage can't lock everyone out.
7. **HTTP hardening** — CSP, HSTS (prod), `X-Frame-Options: DENY`, `nosniff`, restrictive Permissions-Policy.
8. **Service-role key** only in server code (`lib/supabase/admin.ts`, marked `server-only`).
9. **Audit log** for role changes, publishing, suspensions, MFA resets.
10. **Anonymous analytics RPCs are gated** — every `admin_*` function starts with `if not is_staff_or_above() then raise exception`.

---

## 8. Features — how each one works

### 8.1 Browsing exams (taxonomy)
Hooks in `queries/taxonomy.ts` load categories/levels/subjects. Topics are loaded **once per subject** and turned into a
tree in memory (`useSubjectTopicTree`), so counts of sets under any node are computed without extra queries. The route
`app/[category]/[level]/[subject]/[...topic]/page.tsx` is a **catch-all**: it resolves the URL slugs level by level
(`useTopicChainBySlugs`), shows child topics if any, otherwise lists sets. If a leaf topic holds **exactly one set**
(e.g. *Model Set 1*) it **redirects straight into the quiz**.

### 8.2 The quiz player (`app/play/[setId]`)
1. `useOrCreateAttempt` resumes the user's `in_progress` attempt or inserts one (protected by the unique index).
2. Questions come from `set_questions` filtered to **published** questions, options from `question_options_public`.
3. Order is shuffled with a **seeded shuffle** keyed by attempt id, so Previous/Next and page reloads keep the same order
   but every attempt/student differs.
4. Each answer is saved to `attempt_answers` immediately (a refresh never loses progress). Swipe navigation, bookmarking,
   a question palette, timer, EN⇄NE toggle (local to the quiz), and "Report an issue".
5. **Submit** → `submit_attempt` RPC → result page with score, XP, comparison to others.
6. Exit (✕) uses `router.back()` to return to the set list you came from.

### 8.3 Result & review
`result/[attemptId]` shows score/XP/streak, share image and PDF export. `review/[attemptId]` calls `get_attempt_review`
(the only place correct answers are revealed, after submission) with filters: all / wrong / bookmarked / unattempted.

### 8.4 Special question layouts
Some imported questions embed structure in plain text. Three parsers detect it and three components render it:

| Shape | Parser → component |
|---|---|
| "Match the following" with `a) X — 1. Y` lines | `parse-match-question` → `MatchQuestionTable` |
| "Read the passage … PASSAGE: … QUESTION: …" **or** instruction line + passage + blank line + question | `parse-passage-question` → `PassageQuestionBlock` |
| "Which is correct? (A) … (B) … (C) … (D) …" | `parse-lettered-question` → `LetteredQuestionBlock` |

Anything that doesn't match falls back to plain bold text — the parsers return `null` rather than guessing.

### 8.5 Mistake bank & spaced repetition
A wrong answer inserts/updates `user_mistakes` with `interval_days = 1`. A later correct answer doubles the interval
(1→2→4→8→16→32 days); a correct answer at 32 days marks it **mastered**. Practice sets are ordered by what is most overdue.

### 8.6 XP, streaks, leaderboard
Described in §6.5. The leaderboard page offers today / week / month / all-time and per-category views; only display names come from `public_profiles`.

### 8.7 Typing test
Nepali (Devanagari) and English, 1/3/5-minute runs. Text is compared by **grapheme clusters** (`Intl.Segmenter`) because a
Devanagari "character" can be several Unicode code points. The 5-minute run maps *correct words per minute* to the official
**Kharidar marks slab** (0–2.5 marks) in `typing_slab_marks()`. `submit_typing_result` validates server-side (`0062–0064`).

### 8.8 Offline mode
* `public/sw.js` — network-first for pages (falls back to that page's last cached copy, then `offline.html`); never caches `/api` or `/auth`.
* `lib/offline/` — IndexedDB with stores `sets` (questions + options, **no answers**) and `pendingAttempts`.
* Attempts made offline are queued; when the connection returns `syncPendingAttempts()` replays the **same writes** the
  online quiz makes and calls `submit_attempt`, so grading is identical and still server-side.

### 8.9 Bilingual system
`i18n/en.json` + `ne.json`, accessed through `useT()`; the choice is stored in `localStorage`. Content tables store both
languages (`*_en`, `*_ne`). The admin panel is always English. Syllabus topic names stay Nepali-primary regardless of the toggle.

### 8.10 QR login (WhatsApp-Web style)
Laptop calls `qr-login/create` → gets a random 32-byte token (only its **SHA-256 hash** is stored) and shows a QR encoding an
approve URL. The signed-in phone opens it, taps **Approve**; the server refreshes the phone's session and stores the new tokens.
The laptop polls `status`; the row is **deleted on first read** (single use), tokens expire in 2 minutes.

### 8.11 Community "Ask Question"
Students ask, anyone answers, askers can accept an answer, staff replies get a **Team** badge, staff moderate in
`/admin/community`. Abuse control by DB triggers: 10 questions/day, 40 answers/day per non-staff user.

### 8.12 Admin CMS
* **Questions** — create/edit with parity checker; statuses draft → in review → published → retired.
* **Bulk import wizard** (`admin/questions/import`, `queries/admin/import.ts`): upload CSV/Excel → map columns → validate
  (shape + taxonomy exists) → commit. Rows go into sets by `topic_path` + `set_number`, auto-filling sets of 20 when blank. Imports
  can be saved as **drafts** for review (this is why imported questions appear unpublished until an admin publishes them).
* **Sets, Taxonomy, Notices, Study materials, Nepal facts, Users, Audit log, Contact messages, Question reports, Evaluation
  (grade subjective with Groq AI suggestions), Content health.**
* **Analytics** (`/admin/analytics`): KPI tiles with previous-period deltas; Overview, Retention & funnel, Content health,
  Users & activity tabs; 7/30/90-day and custom ranges; at-risk-user CSV export.
* **Users** — server-side pagination up to 500 rows, search, role filter, last login, quizzes played, per-user activity drawer, export all as CSV.

### 8.13 Other modules
Global search (sets, study materials, Nepal facts — parallel `ILIKE` queries), notices with read-tracking, Nepal map with
district facts (generated geometry + `d3-geo` prep scripts), Bikram Sambat date converter, exam-countdown target, study-plan stats,
daily reminders, linked devices (list/revoke sessions), theme (light/dark/system) and font-size preferences, Sentry error reporting.

---

## 9. Data structures & algorithms (with complexity)

*n* = number of items in the operation described.

| Where | Structure / algorithm | Why | Complexity |
|---|---|---|---|
| Quiz order (`seeded-shuffle.ts`) | **Fisher–Yates shuffle** driven by a **seeded PRNG (mulberry32)**, seed from a **djb2 string hash** of the attempt id | Random-looking but *reproducible* order per attempt | Time **O(n)**, space O(n) copy |
| Topic tree (`taxonomy.ts`) | **Adjacency list** `Map<parentId, children[]>` + **memoised DFS** for subtree set counts | Any nesting depth; each node visited once | Build **O(T)**, each count O(1) after memo, T = topics in the subject |
| Resolving a URL path | Iterative walk down the tree, one indexed lookup per slug | Slugs unique per parent | **O(d)** queries, d = depth (usually ≤ 4) |
| Set ordering (`bySetNumber`) | Numeric-aware comparator | `set_number` is text, so plain sort gives "1, 10, 2" | **O(n log n)** |
| Question grading (`submit_attempt`) | Single pass over answers; correct-option arrays via indexed lookups | One round trip, atomic | **O(q)** answers × small option count |
| Leaderboard | `SUM … GROUP BY` + **window function `rank()`** | Ties share rank; caller's row always included | **O(E log E)** over xp events in window (index on `created_at`) |
| Streak | Compare `last_active_date` with `current_date` | Constant-time state machine | **O(1)** |
| Spaced repetition | Doubling interval capped at 32 days; ordered by `next_review_at` (partial index) | Classic Leitner-style scheduling | **O(1)** update, O(m log m) to pick m due items |
| XP | Closed-form formula with caps | Anti-abuse (daily cap, speed check, first-attempt only) | **O(1)** |
| Rate limiter | Fixed-window counter keyed by name+IP | Works across stateless serverless instances | **O(1)** per call (single-row upsert) |
| Offline store | **IndexedDB** key-value object stores, promise wrapper | Larger and more durable than localStorage | Get/put **O(log n)** in the browser's B-tree |
| Bikram Sambat converter | **Julian Day Number** as the pivot: BS→JDN→Gregorian. A **verified lookup table** of each BS year's start JDN and month lengths; outside the verified range it **extrapolates** using the measured mean year length and flags the result `extrapolated` | BS month lengths are irregular (no closed formula) | **O(1)** table lookup + summing at most 12 month lengths ⇒ effectively **O(1)** |
| Typing comparison | `Intl.Segmenter` grapheme split then per-index compare / word diff | Devanagari conjuncts are multi-code-point | **O(n)** |
| CSV import validation | Single pass per row + `Set`/`Map` lookups for taxonomy | Validate before writing | **O(r)** rows (+ one taxonomy fetch) |
| Global search | Three parallel `ILIKE '%q%'` queries | Simple; fine at current size | **O(N)** table scan per query — *upgrade path: `pg_trgm` GIN index → ~O(log N)* |
| Question palette / navigation | Array index math | — | **O(1)** jump, **O(n)** render |
| Admin retention | Correlated `EXISTS` on a materialised (user, day) activity set | Cohort day-1/7/30 return | ≈ **O(U × D)** per request; fine at thousands of users, materialise nightly if it grows |
| Users list pagination | `LIMIT/OFFSET` + `count(*)` | Simple, supports "jump to page" | **O(offset + limit)** — *upgrade path: keyset pagination for very deep pages* |
| Question shuffling of options | Same seeded shuffle, seed = attempt + question | Stable per question | **O(k)**, k = options |

Data structures you can name confidently: **array, Map/Set, tree (adjacency list), queue** (offline pending attempts),
**hash function**, **priority ordering** (mistakes by due date), **B-tree indexes** (Postgres/IndexedDB), **window functions**.

---

## 10. Problems we hit and how we solved them

| # | Problem | Root cause | Fix |
|---|---|---|---|
| 1 | Students could read correct answers by querying the API | RLS filters rows, not columns; `is_correct` was in a readable table | Staff-only `question_options`, public view without `is_correct`, separate `question_answer_key`, server-side grading (`0013`, `0027`) |
| 2 | Users could read everyone's email/phone/DOB and award themselves scores | `profiles_select using (true)`; no write guards on attempts | `public_profiles` view, own-row-only policies, guard triggers (`0053`) — found by the two-user RLS audit |
| 3 | Duplicate/phantom attempts after submit | Client read-then-write race + an in-flight refetch created a new attempt | Unique partial index: one `in_progress` attempt per (user, set) (`0031`) |
| 4 | OAuth login failed the first time, worked on retry | Session-refresh middleware cleared the PKCE code-verifier cookie before the callback used it | Middleware skips `/auth/callback` |
| 5 | CSP blocked Next.js inline scripts / AdSense | Strict `script-src` vs App Router RSC streaming; ad domains missing | `'unsafe-inline'` (nonces would force every page dynamic) + explicit AdSense/GA domains |
| 6 | HSTS/CSP broke `localhost` | HSTS pins HTTPS for 2 years; dev needs `eval` | CSP/HSTS production-only |
| 7 | Pages slow and uncacheable for Google | Cookie-aware client on public pages | `createPublicClient()` + ISR (`revalidate 3600`), skip session lookup for anonymous requests |
| 8 | "Set 10" listed after "Set 1" | `set_number` is text | Numeric-aware comparator |
| 9 | Topics reshuffled on every load | `sort_order` ties | Secondary sort by name |
| 10 | Flat topics couldn't mirror real syllabi (1.1, 1.1.1…) | Only one level | `parent_topic_id` + recursive queries + catch-all route (`0067`) |
| 11 | Empty exam pages in Google/menus | Taxonomy rows with no content | `*_with_content` views (`0037`) |
| 12 | Fake stats (a "21-day streak" on day one) | Hard-coded/pseudo-random UI | Real `longest_streak_days` and heatmap from data (`0029`) |
| 13 | Bilingual data inconsistency | Half-translated questions published | `check_publish_parity()` trigger |
| 14 | Realtime chat silent | Table not in the Realtime publication | Explicit `alter publication` migrations (`0021`, `0023`) |
| 15 | PostgREST returns max 1000 rows | Default API limit broke counts/exports | Aggregate in SQL functions; paginate exports in 1000-row chunks |
| 16 | Theme flash & splash flash | Theme applied after hydration | Inline theme-init script runs before paint; splash-coloured first paint |
| 17 | Dark theme read as "bluish" | Blue-tinted greys | Neutral charcoal palette (commit `ce12557`) |
| 18 | Android launch stutter | Client-side redirect from the landing page | Capacitor loads `/signin` directly |
| 19 | Reading-comprehension questions were one bold wall of text | Passage and question stored as one string | Passage/lettered parsers + dedicated components (§8.4) |
| 20 | Admin CSV import filed sets under the wrong subject, as drafts | Importer takes only `Category > Subject > Topic`, "save as draft" ticked by default | Documented; sets are re-homed/published by script; importer improvement is on the roadmap |
| 21 | Deep-nested topic type inference error (TS "circular") | Ternary joining two different query-builder types | Explicit `if/else` with typed variable |
| 22 | Next 16 `middleware` not found | File renamed to `proxy.ts` | Adopted the new convention |
| 23 | Outliers wrecked analytics averages | Attempts left open overnight (381-minute "averages") | Exclude attempts outside 30 s–3 h from time averages |
| 24 | Analytics need login history but Supabase keeps only `last_sign_in_at` | No history table | `login_events` + `record_login` RPC with 30-minute server dedupe |

---

## 11. Testing & tooling

* `npm run test:smoke` — Playwright end-to-end (`tests/smoke.spec.ts`).
* `npm run test:unit` — Vitest (e.g. Bikram Sambat conversion in `lib/calendar/__tests__`).
* `npm run test:rls` — `scripts/rls-audit.js`: creates two users, checks cross-user reads/writes, anonymous access, that the normal quiz flow still works, then cleans up.
* Before each push: `npx tsc --noEmit -p .` (type-check) and, for UI work, a Playwright screenshot pass against a local dev server.
* Data fixes are done with throw-away Node scripts using the service-role key, then deleted (never committed).

---

## 12. Configuration, deployment & running it

**Environment variables** (`.env.local` locally, Vercel project settings in production)

| Variable | Used for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (also used to build the CSP) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Anon/publishable key (safe in the browser; RLS protects data) |
| `SUPABASE_SECRET_KEY` | **Service-role key — server only, never expose** |
| `GROQ_API_KEY` | AI grading assistant |
| `CRON_SECRET` | Authenticating scheduled jobs |

**Run locally**

```bash
cd web
npm install
npm run dev            # http://localhost:3000
npx tsc --noEmit -p .  # type-check
```

**Database changes** — add `supabase/migrations/00NN_name.sql`, then `npx supabase db push --linked`.
Regenerate/hand-edit `lib/supabase/database.types.ts` so new tables/RPCs are typed.

**Deploy web** — `git push origin main` → Vercel builds and deploys automatically.

**Android** — `npx cap sync android`, open `android/` in Android Studio, build a signed release with the keystore.
Because the app loads the live site, **web deploys update the app instantly**; only native changes (icons, plugins) need a new APK/AAB.

---

## 13. How to explain this project

**30-second pitch**

> "Loksewa Plus is a bilingual exam-prep platform for Nepal's civil-service exams. I built it as a single **Next.js 16 / React 19 /
> TypeScript** codebase on **Supabase (PostgreSQL)** that serves the public SEO site, a student app, an admin CMS and — through
> **Capacitor** — an Android app. Security and grading live in the database (Row Level Security and SQL functions), so answers are
> never exposed to the browser. It has offline quizzes, spaced-repetition mistake review, XP/streak leaderboards, a typing test
> graded on the official marks slab, CSV bulk import, and an analytics dashboard with retention and funnel reports."

**Questions you should be ready for**

* *Why Supabase instead of a custom backend?* Postgres + auth + realtime + storage with RLS; I put invariants in SQL so they can't be bypassed, and I avoid running servers.
* *How do you stop cheating?* Answers never leave the DB before submission; grading is a `SECURITY DEFINER` function; triggers block client-set scores; XP has first-attempt-only, speed and daily caps.
* *How does it work offline?* Service worker for pages + IndexedDB for sets; offline attempts are queued and replayed through the same server grading when online.
* *How do you keep pages fast/SEO-friendly?* ISR with a cookie-free client for public pages, skip auth lookups for anonymous traffic, indexed queries, sitemap of only non-empty branches.
* *How did you model the syllabus?* A self-referencing `topics` table (unlimited depth) with sets on leaf topics and subtree roll-ups computed in memory with a memoised DFS.
* *What was the hardest bug?* The answer-leak: RLS is row-level, so a "readable" table leaks every column — fixed with a public view and server-side grading.
* *Complexity of the important pieces?* Shuffle O(n); tree build O(T); grading O(q); leaderboard O(E log E) with an index; streak/XP O(1).

---

## 14. Known limitations & roadmap

* **Group chat / live rooms** exist in code and schema but are de-emphasised; verify before marketing them.
* **Admin importer** should support deep topic paths and default to *published* for trusted files (today uploads can land as drafts under the wrong subject).
* **Global search** is a table scan; add `pg_trgm` indexes as content grows.
* **Login history** exists only from the analytics rollout onward (older users have one backfilled entry). Time-spent-per-question is not recorded yet.
* **Traffic-source analytics** (referrers, landing-page conversion) and a scheduled **email digest** are not built.
* **Users list** uses offset pagination; switch to keyset pagination for very large user counts.
* Some CSV-imported content is bilingual by duplication (English tests) — intentional.

---

*Generated from the live codebase (Next.js 16.3, React 19.2, Supabase, 70 migrations, ~31k lines of TypeScript).*
