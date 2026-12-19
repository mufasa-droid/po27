# Vision 2027 Seed Validation Report

## Schema & Constraint Verification

Checked against `supabase/migrations/202612170001_initial_auth_and_profiles.sql`, `202612170003_goals_milestones_tasks.sql`, and `202612180001_planner_habits_notifications.sql`:

| Table | Constraints Verified | Status |
| :--- | :--- | :--- |
| `visions` | `title` length ≤ 120 (64 chars used), `status = 'active'`, `target_date >= start_date` | Verified |
| `life_domains` | `name` length ≤ 80, `colour_token` ∈ `('slate','teal','sage','amber','stone','indigo')` | Verified |
| `goals` | `domain_id` FK, `vision_id` FK, `title` ≤ 140, `metric_type` ∈ enum, `review_cadence` ∈ enum, `target_date >= start_date` | Verified |
| `milestones` | `goal_id` FK, `title` ≤ 140, `status = 'pending'`, `completed_at = null` | Verified |
| `habits` | `goal_id` FK, `title` ≤ 140, `cadence_type` ∈ `('daily','selected_days','times_per_week','custom')`, `target_per_period >= 1`, `active_until >= active_from` | Verified |
| `tasks` | `goal_id` FK, `title` ≤ 160, `status` ∈ `('inbox','planned')`, `priority` ∈ `('low','medium','high')`, `estimated_minutes > 0` | Verified |

## Data Integrity Checks

- **Schema changes required**: None. Monthly habits map cleanly to `cadence_type = 'custom'` with `cadence_config = '{"intervalDays": 30}'`.
- **Duplicate risk**: Eliminated via deterministic `md5(user_id || ':vision-2027:...')` UUIDs and `ON CONFLICT (id) DO NOTHING`.
- **Existing user data**: Never overwritten (`DO NOTHING` on conflict; `auth.users` / `profiles` untouched).
- **No fabricated progress**: `0` `habit_occurrences`, `0` `activity_logs`, `0` completed milestones, `current_value` is `0` or `NULL`.
- **No invented specifics**: Zero invented book titles; zero invented income or savings amounts.

## Execution Status

- Static validation against all migrations: **Passed**
- Live database execution: **Not yet executed** — run `database/seeds/vision-2027.sql` in the Supabase SQL Editor to populate your database.
