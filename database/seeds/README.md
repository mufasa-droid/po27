# Vision 2027 Seed Script

This directory contains the production-ready, idempotent SQL seed for **Vision 2027 — A Year of Growth, Discipline, Knowledge & Becoming**.

> **Weekly Schedule Upgrade (`vision-2027-weekly-schedule.sql`)**
> After running `vision-2027.sql`, run `database/seeds/vision-2027-weekly-schedule.sql` in the Supabase SQL Editor to convert the 7 floating `times_per_week` habits into concrete Mon–Sun `selected_days` assignments and insert non-overlapping recurring Planner time blocks (Quran revision on Fri, General Knowledge on Tue & Thu, Mandarin Mon–Fri, Go Wed/Thu/Sat, Speaking Mon/Wed/Sat, Sunday weekly planning). It is safe to re-run and inserts zero fabricated completion history.

## 1. What the Seed Script Inserts

- **1 Vision** (`visions`): `Vision 2027 — A Year of Growth, Discipline, Knowledge & Becoming` (`2027-01-01` → `2027-12-31`, `active`)
- **12 Life Domains** (`life_domains`): Spiritual Development, Intellectual Development, General Knowledge, Language Development, Professional Development, Communication and Public Speaking, Financial Development, Confidence and Self-Belief, Character and Emotional Intelligence, Intentional Living and Discipline, Physical Development, Personal Presentation and Self-Care
- **12 SMART Goals** (`goals`): 1 active goal per domain (`current_value = 0` or `NULL`, zero fabricated progress)
- **33 Milestones** (`milestones`): 5 Surah milestones + 2 Go project milestones + 26 Q1–Q4 quarterly milestones (`status = 'pending'`, `completed_at = null`)
- **34 Habits** (`habits`): daily, weekly (`times_per_week`), Sunday planning (`selected_days`), and monthly (`custom` with `intervalDays: 30`), with **0** `habit_occurrences` rows
- **10 Tasks** (`tasks`): 5 configurable weekly workout template tasks (`recurrence_rule`) + 5 actionable inbox tasks (no invented book titles or financial targets)

## 2. Tables Affected

- `public.visions`
- `public.life_domains`
- `public.goals`
- `public.milestones`
- `public.habits`
- `public.tasks`

**Untouched tables**: `habit_occurrences`, `activity_logs`, `reflections`, `recommendations`, `notifications`, `audit_events`.

## 3. How to Configure the User ID

The script resolves `v_user_id` safely without disabling Row Level Security:
- If you have **1 user** in `public.profiles`, leave `v_owner_email := 'REPLACE_WITH_YOUR_EMAIL'` as-is—it automatically selects that single profile.
- If you have **multiple users** in `public.profiles`, edit line 26 of `vision-2027.sql` and set:
  ```sql
  v_owner_email text := 'your-email@example.com';
  ```

## 4. How to Execute in Supabase SQL Editor

1. Ensure all migrations (`202612170001` through `202612180004`) have already been applied.
2. Open your Supabase Dashboard → **SQL Editor → New query**.
3. Paste the full contents of `database/seeds/vision-2027.sql`.
4. Click **Run**.

## 5. Safe Re-execution (Idempotency)

Every record uses a deterministic per-user UUID derived from `md5(user_id || ':vision-2027:...')` and `ON CONFLICT (id) DO NOTHING`. Re-running the script will:
- Insert zero duplicate rows.
- Never overwrite any edits, completions, or notes you made in the application.

## 6. How to Verify Insertion

Run this query in the Supabase SQL Editor after seeding:

```sql
select
  (select count(*) from public.visions where title like 'Vision 2027%') as visions,
  (select count(*) from public.life_domains) as domains,
  (select count(*) from public.goals) as goals,
  (select count(*) from public.milestones) as milestones,
  (select count(*) from public.habits) as habits,
  (select count(*) from public.tasks) as tasks,
  (select count(*) from public.habit_occurrences) as habit_occurrences;
```

Expected seeded counts (for a fresh account): `1` vision, `12` domains, `12` goals, `33` milestones, `34` habits, `10` tasks, `0` habit_occurrences.

## 7. How to Reverse Seeded Records Safely

To remove **only** the seeded Vision 2027 records for your account without touching unrelated user data:

```sql
begin;
do $$
declare
  v_user_id uuid;
  v_prefix text;
begin
  select id into v_user_id from public.profiles limit 1;
  v_prefix := v_user_id::text || ':vision-2027:';

  delete from public.tasks
  where user_id = v_user_id
    and id in (
      md5(v_prefix || 'task:wk-mon')::uuid, md5(v_prefix || 'task:wk-tue')::uuid,
      md5(v_prefix || 'task:wk-wed')::uuid, md5(v_prefix || 'task:wk-fri')::uuid,
      md5(v_prefix || 'task:wk-sat')::uuid, md5(v_prefix || 'task:sup-1')::uuid,
      md5(v_prefix || 'task:sup-2')::uuid, md5(v_prefix || 'task:sup-3')::uuid,
      md5(v_prefix || 'task:sup-4')::uuid, md5(v_prefix || 'task:sup-5')::uuid
    );

  delete from public.habits
  where user_id = v_user_id
    and id in (
      select md5(v_prefix || 'hab:' || lpad(i::text, 2, '0'))::uuid
      from generate_series(1, 34) as i
    );

  delete from public.goals
  where user_id = v_user_id
    and vision_id = md5(v_prefix || 'vision:main')::uuid;

  delete from public.life_domains
  where user_id = v_user_id
    and id in (
      md5(v_prefix || 'domain:01-spiritual')::uuid, md5(v_prefix || 'domain:02-intellectual')::uuid,
      md5(v_prefix || 'domain:03-general')::uuid, md5(v_prefix || 'domain:04-language')::uuid,
      md5(v_prefix || 'domain:05-professional')::uuid, md5(v_prefix || 'domain:06-speaking')::uuid,
      md5(v_prefix || 'domain:07-financial')::uuid, md5(v_prefix || 'domain:08-confidence')::uuid,
      md5(v_prefix || 'domain:09-character')::uuid, md5(v_prefix || 'domain:10-discipline')::uuid,
      md5(v_prefix || 'domain:11-physical')::uuid, md5(v_prefix || 'domain:12-selfcare')::uuid
    );

  delete from public.visions
  where user_id = v_user_id
    and id = md5(v_prefix || 'vision:main')::uuid;
end $$;
commit;
```
