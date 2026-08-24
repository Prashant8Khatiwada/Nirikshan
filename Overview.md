# Kaksha — Student Tracking & Ranking System
### Project Overview & Architecture (for build handoff)

Rename freely — "Kaksha" is a placeholder.

## 1. Purpose

A single-teacher tool to digitize attendance, track academic performance and classroom behavior, and produce a fair, non-biased ranking of students — surfacing who needs extra attention and who is excelling — across three sections of Class 9 (scoped generally up to Class 10). No multi-faculty, no parent portal, no notifications. Keep it minimal.

## 2. Tech Stack

- **Framework:** Next.js (App Router), full-stack — API routes / server actions for backend logic
- **Database:** PostgreSQL
- **ORM:** Drizzle ORM
- **Auth:** Single-user (teacher) auth — simple session-based login, no roles/permissions system needed
- **UI:** Keep plain and functional — no jargon-heavy labels in the interface (see Section 6)

## 3. Data Model

```
sections
  id, name (e.g. "A"), class (fixed: 9)

students
  id, name, roll_no, section_id (FK), 
  optional_fields (jsonb — flexible extra info, all optional)

subjects
  id, name                          -- created dynamically by teacher

chapters
  id, subject_id (FK), name         -- created dynamically by teacher

sessions
  id, subject_id (FK), chapter_id (FK), section_id (FK), date

assessments
  id, session_id (FK), type (enum: 'verbal' | 'written'), max_marks

assessment_criteria                 -- only used for verbal type
  id, assessment_id (FK), label, max_points   -- simple checklist, not exposed as "rubric" in UI

scores
  id, student_id (FK), assessment_id (FK), 
  raw_score (for written), 
  criteria_scores (jsonb, for verbal — sum of checklist points)

attendance_records
  id, student_id (FK), section_id (FK), date, present (boolean)

behavior_observations
  id, student_id (FK), date, 
  competency (enum: self_awareness | self_management | social_awareness | 
              relationship_skills | responsible_decision_making),
  rating (1-4), note (text, optional)
```

Notes:
- `chapters` and `subjects` are both teacher-creatable, not seeded/hardcoded.
- `criteria_scores` keeps verbal assessment simple — 3-4 plain checklist items summed, no separate scoring theory needed in the UI.
- `behavior_observations.competency` implements the CASEL SEL framework (5 competencies) — internal only, never shown as "SEL" or "CASEL" in the UI; just plain labels like "Focus," "Teamwork," "Responsibility" etc. (map these to the 5 enum values in the UI layer).

## 4. Core Computation Layer (internal logic — not UI-facing terms)

All of this lives in a `lib/scoring/` module, called on read (computed, not stored as final truth):

1. **Normalize per assessment** — for each assessment, compute each student's z-score relative to that assessment's own section+session cohort: `z = (score - mean) / stddev`. This makes scores from different tests/sections comparable.
2. **Chapter-level aggregate** — average z-scores of all assessments tied to a chapter, per student → shows chapter-level strength/weakness.
3. **Subject-level trend** — z-scores across all sessions in a subject, ordered by date → progress-over-time per subject.
4. **Attendance rate + flag** — attendance % per student; flag if missed ≥10% of session days (standard chronic-absenteeism threshold).
5. **Behavior composite** — average of the 5 competency ratings, recent-weighted if simple to do, else flat average.
6. **Overall composite score** — weighted sum of (academic z avg, growth trend, behavior composite, attendance rate). Weights live in a single-row `settings_weights` table (never hardcoded in `lib/scoring/`), seeded with sane defaults on migration. The **editing UI** for weights is Phase 2 (see §8) — MVP reads weights from the DB row but does not expose a screen to change them.
7. **Classification** (derived, computed, not stored):
   - **Attention groups** (3 tiers) — based on composite score + trend: no flag / needs support / needs urgent support.
   - **Performance groups** (a 2x2 split) — performance level x growth trend → surfaces "likely top performer," "plateauing," "improving," "at risk."

## 5. Core Modules / Pages (Next.js App Router)

```
/students
  /students                → list, filter by section
  /students/new             → individual add form
  /students/import          → CSV upload flow
  /students/[id]            → student profile: overall rank, per-subject rank, 
                               attendance %, behavior trend, chapter breakdown

/subjects
  /subjects                 → manage subjects (dynamic create)
  /subjects/[id]/chapters   → manage chapters under a subject

/sessions
  /sessions/new              → create a session (subject + chapter + section + date)
  /sessions/[id]             → run assessment(s) for that session (verbal/written), 
                               enter scores

/attendance
  /attendance/[section]/[date]   → mark present/absent per student, per section

/behavior
  /behavior/[section]        → log quick behavior observations for a section

/rankings
  /rankings/[section]        → overall + per-subject ranking view, attention groups, 
                               performance groups

/settings
  /settings/weights          → adjust composite score weights
```

## 6. UX Principles (important — explicitly requested)

- No exposed jargon: never show "z-score," "rubric," "tier," "quadrant," "CASEL," "mastery," "composite" etc. in the UI. Internal code/variable names can use these; user-facing labels must be plain:
  - "z-score" → just "Rank" / "Score"
  - "rubric"/"criteria" → simple checklist, unlabeled as such
  - "tier" → "Needs attention" / "On track"
  - "quadrant" → "Top performer" / "Improving" / "Steady" / "Needs support"
- CSV import and individual add should share the same underlying `addStudent()` validation — one code path, two entry points.
- Section-first navigation: teacher picks a section first, everything (attendance, sessions, rankings) filters from there.

## 7. MVP Scope (build this first)

- Students: CSV import + individual add, section assignment
- Attendance: mark per section per day, basic % view
- Subjects/Chapters: create dynamically
- Sessions + Assessments: create session, add written/verbal assessment, enter scores
- Ranking: overall + per-subject, using the normalization logic above
- Attention groups (3-tier flag) shown per student

## 8. Phase 2 (explicitly deferred, do not build now)

- Behavior/SEL observation logging (can launch after core academic + attendance loop is solid) — schema exists from day one, no UI/logic yet
- Configurable weights **UI** (the `settings_weights` row and DB read already exist per §4.6; only the edit screen is deferred — until then, edit the row directly via a migration/seed value)
- Performance/growth quadrant view
- Any export, notification, or multi-user/parent-facing features

## 9. Non-functional

- Single teacher user — no roles or permissions system needed for now
- Student data is sensitive — no public routes, everything behind auth
- Keep the schema flat and simple; avoid premature abstraction (no generic "events" table, no polymorphic associations) — model exactly the entities above

## 10. Revisions & Build Decisions (overnight-build addendum)

Gaps and mistakes found in the original plan, and how the build resolves them. Treat this as binding — it supersedes §3/§4 where they conflict.

**Contradiction resolved:** §4.6 said weights "must be configurable" while §8 deferred the weights *feature* entirely. Resolved as: the `settings_weights` table and DB-backed read always exist (never hardcoded), only the *edit screen* is Phase 2. See inline edits above.

**Schema fixes**
- `class` on `sections` is a plain integer (not a fixed constant) — §1 already says "scoped generally up to Class 10," so hardcoding 9 in the type would contradict that.
- Add `created_at`/`updated_at` timestamps to every table — needed for basic auditing and "recent-weighted" behavior averaging (§4.5).
- Uniqueness constraints missing from the original model, now added: `students(section_id, roll_no)`, `scores(student_id, assessment_id)`, `attendance_records(student_id, date)`, `subjects(name)`, `chapters(subject_id, name)`.
- Indexes added on FK columns and on `(section_id, date)` for `sessions` and `attendance_records` — these are the hot filter paths (§6 section-first navigation hits them constantly).
- `assessments.max_marks` is nullable — required for `written`, ignored/derived-from-criteria for `verbal` (sum of `assessment_criteria.max_points`). The original model implied one field serving two meanings; app-layer validation now enforces which is required per `type`.
- Delete behavior: students/assessments are **soft-deleted** (`deleted_at` timestamp) rather than hard-deleted, so historical scores/attendance/rankings aren't silently corrupted by a roster correction. Queries filter `deleted_at IS NULL` by default.
- `behavior_observations` gets a `section_id` denormalized column (matching `attendance_records`'s pattern) so Phase 2 can filter by section without a join through `students`.

**Computation gaps (lib/scoring)**
- **Division-by-zero / degenerate cohorts**: if an assessment's cohort has stddev = 0 (everyone scored the same, or cohort size = 1), z-score is defined as `0` for all students in that cohort rather than `NaN`/`Infinity`.
- **Missing scores**: a student with no `scores` row for a given assessment is excluded from that assessment's mean/stddev computation and from its contribution to their composite — *not* treated as a 0. (An absence is already captured separately via `attendance_records`; double-penalizing would bias the ranking.)
- **Performance approach**: normalization runs as a JS pass over per-section/per-session query results rather than hand-rolled SQL window functions — appropriate at this scale (single school, few hundred students) and keeps the logic testable/readable. Documented here so it isn't mistaken for an oversight if traffic ever grows.
- Attention-group and performance-quadrant thresholds are defined as named constants in `lib/scoring/thresholds.ts` (not magic numbers inline), so a teacher-facing tuning pass later doesn't require touching computation logic.

**Auth (§2 said "simple session-based login" with no further detail)**
- Single teacher credential lives in environment variables (`TEACHER_USERNAME`, `TEACHER_PASSWORD_HASH` — bcrypt), not a `users` table — there's exactly one user and no self-service signup/reset flow, so a table adds ceremony without benefit.
- Session = signed, httpOnly, `Secure` (in production) JWT cookie (`jose`), verified in Next.js middleware guarding every route except `/login`.

**CSV import (§7 mentioned it with no format)**
- Columns: `name, roll_no, section_name` required; any additional columns are collected into `optional_fields` jsonb as-is. Import and the individual add form both call the same `addStudent()` (per §6), so validation errors (duplicate roll_no in section, missing name) surface identically in both flows.

**Left as explicit non-goals for this build** (consistent with §9, calling them out so they aren't mistaken for missed work): no pagination (dataset is small enough not to need it), no automated test suite beyond a build/typecheck/smoke pass, no deployment/hosting config — local Docker Postgres only, connection via `DATABASE_URL`.