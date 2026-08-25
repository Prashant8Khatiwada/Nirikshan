# Kaksha (Nirikshan)

A single-teacher tool to digitize attendance, track academic performance and
classroom behavior, and produce a fair ranking of students across sections.
See [Overview.md](./Overview.md) for the full architecture, data model, and
the build decisions made while implementing it (§10).

## Prerequisites

- Node.js 20+
- Docker (for local Postgres)

## Setup

```bash
npm install
cp .env.example .env   # already done for this checkout — see note below
docker compose up -d   # starts Postgres on localhost:5434
npm run db:migrate
npm run db:seed        # seeds sections A/B/C (Class 9) + default composite weights
npm run dev
```

Visit http://localhost:3000 — it redirects to `/login`.

### Login

This build already has a working `.env` with a dev login pre-configured:

- **Username:** `teacher`
- **Password:** `changeme123`

**Change this before any real use.** Generate a new hash and update
`TEACHER_PASSWORD_HASH` in `.env`:

```bash
npx tsx src/scripts/hash-password.ts "your-new-password"
```

`SESSION_SECRET` in `.env` was also auto-generated for this checkout; rotate
it (`openssl rand -base64 32`) if you want to invalidate all sessions.

### Port note

`docker-compose.yml` maps Postgres to `5434` on the host, not the standard
`5432` — other Postgres containers were already using `5432` on this machine.
Adjust `docker-compose.yml` and `DATABASE_URL` in `.env` if that's not the
case for you.

## Everyday commands

```bash
npm run dev          # dev server
npm run build         # production build
npm run typecheck     # tsc --noEmit
npm run lint           # eslint
npm run db:generate   # generate a new migration after editing src/db/schema.ts
npm run db:migrate    # apply migrations
npm run db:seed       # re-run seed (idempotent)
npm run db:studio     # Drizzle Studio — browse the DB in a UI
```

## CSV import format

`/students/import` expects a header row with (at minimum):

```
name,roll_no,section_name
```

The section must already exist (create it by adding a student individually
first, or via `db:seed` for the defaults). Any additional columns are stored
as-is on the student's optional info.

## What's built (MVP, per Overview.md §7)

- Students: individual add + CSV import (shared validation), section filter,
  profile page (overall/per-subject rank, chapter breakdown)
- Subjects/Chapters: created dynamically by the teacher
- Sessions/Assessments: written (marks) and verbal (checklist) assessments,
  score entry
- Attendance: mark present/absent per section per day, running % + chronic
  flag
- Rankings: overall + per-subject, with "On track / Needs attention / Needs
  urgent support" status

## What's intentionally not built yet (Phase 2, per Overview.md §8)

- Behavior/SEL observation logging UI (schema exists, composite score
  already treats it as optional data)
- Weights editing screen (weights live in `settings_weights`, edit the row
  directly via SQL/Drizzle Studio until then)
- Performance/growth quadrant view as its own page (the label is already
  computed and shown on the student profile)
- Any export, notifications, or multi-user/parent-facing features
