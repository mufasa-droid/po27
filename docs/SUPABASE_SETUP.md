# Supabase Setup & Migration Guide

This guide covers connecting a Supabase project for **Phase 2 — Authentication and Data Foundation**.

## 1. Create a free Supabase project

1. Create a project in the Supabase Dashboard (free tier).
2. Copy `.env.example` to `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...` public key)
   - `SUPABASE_SECRET_KEY` (`sb_secret_...` server-side only; never expose to the browser)
   - `ALLOWED_USER_EMAILS` (comma-separated private allowlist, e.g. `you@example.com`)
   - *(Legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are also supported as fallbacks if using an older project.)*
3. In **Authentication → Providers / Sign Up**, disable public signups so new accounts can only be provisioned privately from the Supabase Dashboard or admin seed script.

## 2. Apply SQL migrations

### Option A: Supabase CLI (if installed + linked)
```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

### Option B: Supabase SQL Editor (without local CLI/Docker)
Run the migration files in `supabase/migrations/` in chronological order:
1. `supabase/migrations/202612170001_initial_auth_and_profiles.sql`
2. `supabase/migrations/202612170002_grant_authenticated_table_privileges.sql`
3. `supabase/migrations/202612170003_goals_milestones_tasks.sql`
4. `supabase/migrations/202612180001_planner_habits_notifications.sql`
5. `supabase/migrations/202612180002_activity_logs_and_reflections.sql`
6. `supabase/migrations/202612180003_ai_coach_recommendations.sql`
7. `supabase/migrations/202612180004_notification_channels.sql`

## 3. Run the development seed (optional, non-production only)

The seed script refuses to run if `NODE_ENV=production` or if `--confirm-dev` is omitted:

```bash
npm run seed:dev
```

On Windows PowerShell, use `npm.cmd run seed:dev` and ensure `.env.local` variables are loaded into your shell session (or via `dotenv`).

## 4. Verify two-user Row Level Security (RLS) isolation

Once `.env.local` has `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY`, run:

```bash
npm run test:rls
```

This creates two temporary users, verifies each user can only read/update their own `profiles` and `user_preferences`, verifies `audit_events` cannot be mutated by clients, and deletes the temporary users afterward.
