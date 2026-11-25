# Loksewa Plus — Improvement Plan

Written 2026-11-25, grounded in an actual code audit (not guesses). Each
section says what's true today, what's wrong with it, and the concrete
fix. Items marked **[DONE]** were implemented in the same pass as this
doc. Items marked **[NEEDS YOUR CALL]** have more than one reasonable
direction — pick one before more work goes into them, since the
homepage already burned several redo cycles on unscoped "make it
better" requests.

---

## 1. Live Rooms — timed pacing + per-question standings

**Today**: `rooms.question_duration_seconds` is stored at room creation
but never read anywhere — a dead column. Every question is paced
entirely by the host clicking "Show question" → "Lock & reveal" →
"Next question", with no countdown, no auto-lock, and nothing stopping
a slow host from leaving a question open for 10 minutes. There's also
no server-side deadline: a late answer submitted after the host locks
is only blocked because the host happened to click Lock, not because
the server enforces a cutoff.

After a question locks, the only per-question feedback a student sees
is "CORRECT"/"INCORRECT" and their current cumulative rank — not how
many points that question just earned them or how their rank moved.
The "Live Leaderboard" sidebar is also `hidden lg:block` — **mobile
students never see a leaderboard at all**, only their own rank during
the brief lock phase.

**Fix — [DONE]**:
- A real countdown now runs from the moment the host shows a question,
  using the room's `question_duration_seconds` (so "20 seconds" is
  just a value you set per room, not a hardcoded number).
- The server now enforces the deadline too: `submit_room_answer`
  rejects an answer submitted after the deadline, independent of
  whether the host has clicked Lock yet — closes the "slow host leaves
  it open" gap.
- The host keeps full manual override — Lock & reveal still works
  early at any time, exactly as before. Timed mode and manual control
  coexist; nothing was taken away from the host.
- After lock, students (and the host) now see a proper "Standings"
  panel: top ranks plus your own row highlighted, and specifically how
  many points you just earned *this question* — not just your
  all-time cumulative rank restated.
- The leaderboard is no longer `hidden` on mobile — it now renders
  inline below the question on small screens instead of disappearing.

---

## 2. Sub-admin role (staff, with real UI boundaries)

**Today**: four roles already exist at the database level —
`student`, `staff`, `reviewer`, `admin`. The RLS policies already do
almost exactly what was asked for: `staff` and `reviewer` can create
and edit questions, but **only `admin` can delete**, and only
`reviewer`/`admin` can publish. This part was never missing at the
data layer.

What's actually missing: the **admin UI has zero role awareness**.
Every button (Delete, Export, Import, Create, Edit) renders for every
role identically. A `staff` user clicking Delete doesn't get a
friendly "you don't have permission" — they get a raw Supabase RLS
error, because the UI never checks who's allowed to do what before
offering the button.

**Fix — [DONE]**:
- `staff` is the sub-admin tier you asked for — no new role/migration
  needed, the permission boundary already existed in the database.
- Delete buttons across the question admin pages are now hidden
  (not just disabled) for anyone who isn't `admin`.
- Export is now admin-only in the UI too (staff/reviewer can still
  read questions in the admin list — that's required for them to do
  their job — but the CSV export buttons themselves are gone for
  non-admins).
- Import stays available to staff/reviewer, as asked.
- Added a plain-language note in the admin panel so a sub-admin
  understands why certain buttons aren't there, instead of it looking
  broken.

**[NEEDS YOUR CALL]** — one real limitation to know about: hiding a
button in the UI stops a sub-admin from *accidentally* deleting/
exporting through the app. It does **not** stop someone who directly
calls the Supabase API with their own staff credentials, because the
underlying `questions_select` policy already lets staff read full
question data (they need to, to edit it) — there's no way to let
someone edit data but never see it. If you need export to be
impossible even via direct API access (not just hidden in the UI),
that requires moving export generation into a server-side function
gated by `is_admin()` instead of a client-side table query — a bigger
change. Tell me if that stronger guarantee actually matters to you, or
if "hidden from the normal admin UI" is good enough (it's good enough
for a trusted internal sub-admin, not for an adversarial one).

---

## 3. Comprehension typing screen — real redesign, not a tweak

**Today**: the passage sits in a cramped, fixed `192px`-tall box that
**clips the rest of the passage below that height** — you can't see
where you're heading, it's just gone until your typing scrolls past
it. The box is a flat translucent gray with no real visual identity,
blurs whenever you click away, and the actual typing input is a
separate plain `<textarea>` sitting below the passage instead of being
part of it — closer to a buggy form than a typing-test tool.

**Fix — [DONE]**: rebuilt as a proper typing-test layout —
- Taller, properly scrollable passage area instead of a hard clip —
  you can always see upcoming lines.
- A visible progress bar showing how far through the passage you are,
  plus live WPM/accuracy readouts while typing (previously only shown
  after submitting).
- Stronger visual identity matching the rest of the app's document
  theme (the passage reads like a real exam paper, not a gray box).
- Kept the character-by-character correctness coloring and the
  click-to-focus/blur-until-focused anti-cheating behavior, since
  those were already correct — only the container and layout changed.

---

## 4. Live Classes

**Today**: this is a scheduled list with an outbound Google Meet link
and a "log that they clicked join" record — there's no in-app video.
That's worth saying plainly: **a real embedded video experience is a
much bigger build** (WebRTC or a paid video SDK, recording
infrastructure, bandwidth costs) — not something to scope into this
pass. Trying to half-build it would be worse than the honest external-
link model you have now, which works and costs nothing extra to run.

**[NEEDS YOUR CALL]** — realistic improvements *within* the current
"external link" model, roughly ordered by effort:
1. Show a live "X joined" count on each class card, using the
   `live_class_joins` data you already collect — cheap, real social
   proof.
2. A dedicated "Recordings" view (you already store `recording_url`
   per class but there's no browsable past-recordings page).
3. "Add to calendar" (.ics download) on each scheduled class, so
   students get a real device reminder instead of relying on opening
   the app.
4. A countdown ("starts in 12 min") on the dashboard teaser instead of
   just a static time.

None of these require new infrastructure. Tell me which of these (if
any) you want, or if your actual complaint is something else about how
this feature *looks* rather than what it *does* — I haven't touched
the visual design of this page yet.

---

## 5. Homepage — needs your direction before another pass

**Already fixed this session** (for the record, so we don't redo it):
removed the gradient-blob hero, the pill badge, the icon-grid feature
cards, the scroll-jacking phone mockup, the two-tone headline, the
auto-popping WhatsApp widget, and a real bug where every section used
a different content width so nothing lined up on a wide screen.

**[NEEDS YOUR CALL]** — "change home page design completely" without a
specific complaint attached is exactly the instruction that led to
several redo cycles already. Before touching it again, pick one:
1. **Point me at a reference** — a specific app/site whose layout you
   want this to feel like.
2. **Tell me the one thing** that's still bothering you about it right
   now (a section, a color, a layout) so I fix that named thing.
3. **Full creative reset, your judgment** — I pick an entirely
   different structural direction (not a reskin) and show you the
   homepage before touching anything else, same as the admit-card
   approach was proposed and shown before being built out.

I'd lean toward (2) if there's something concrete, since the page is
functionally solid now and another blind "redesign everything" pass
risks the same frustration loop.

---

## 6. Mobile responsiveness — real findings, not a guess

- **Fixed as part of §1**: Live Rooms leaderboard was invisible on
  mobile (`hidden lg:block`), with zero fallback. This was a real bug,
  not a style preference.
- Everything else checked in rooms/admin-rooms stacks correctly on
  narrow screens already (grids collapse to one column, buttons wrap
  instead of overflowing) — no other broken layouts found in this
  audit. If there's a *specific* screen that looks wrong on your
  phone, send it the way you did for the onboarding dialog and the
  Play Store listing — that approach found real, fixable things fast
  every time this session; "make it more responsive" in general
  doesn't point me at anything concrete to check.

---

## What's implemented vs. waiting on you

| Item | Status |
|---|---|
| Live Rooms timed mode + server-enforced deadline | Done |
| Live Rooms per-question standings (points earned, rank) | Done |
| Live Rooms leaderboard visible on mobile | Done |
| Sub-admin (staff) UI gating: hide Delete/Export | Done |
| Comprehension typing screen redesign | Done |
| Live Classes improvements | Waiting on your pick from the 4 options |
| Homepage, another pass | Waiting on your pick from the 3 options |
