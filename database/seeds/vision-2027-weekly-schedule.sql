-- ============================================================================
-- Vision 2027 — Weekly Schedule & Concrete Day Assignment Script
-- ============================================================================
-- Safe, idempotent, transaction-wrapped update that converts floating
-- `times_per_week` Vision 2027 habits into concrete `selected_days` schedules
-- and adds matching recurring Planner time blocks (Mon–Sun) aligned around
-- the existing workout schedule (`task:wk-*`).
--
-- Does NOT fabricate habit_occurrences, activity_logs, or completed tasks.
-- Does NOT disable Row Level Security.
-- Safe to re-run multiple times (updates only the deterministic Vision 2027
-- habit IDs and inserts recurring templates with ON CONFLICT (id) DO NOTHING).
--
-- Weekday convention (matches JS Date.getUTCDay / app cadence.ts):
--   0 = Sun, 1 = Mon, 2 = Tue, 3 = Wed, 4 = Thu, 5 = Fri, 6 = Sat
--
-- How to run in Supabase SQL Editor:
--   1. Ensure `database/seeds/vision-2027.sql` has already been executed.
--   2. If multiple profiles exist, set `v_owner_email` below.
--   3. Execute the entire script.
-- ============================================================================

begin;

do $$
declare
  v_owner_email text := 'REPLACE_WITH_YOUR_EMAIL';
  v_user_id uuid;
  v_profile_count integer;
  v_seed_prefix text;

  v_goal_spiritual  uuid;
  v_goal_reading    uuid;
  v_goal_general    uuid;
  v_goal_mandarin   uuid;
  v_goal_go         uuid;
  v_goal_speaking   uuid;
  v_goal_discipline uuid;
begin
  -- 1. Resolve target user safely
  v_user_id := auth.uid();

  if v_user_id is null and v_owner_email <> 'REPLACE_WITH_YOUR_EMAIL' then
    select id into v_user_id
    from auth.users
    where lower(email) = lower(trim(v_owner_email))
    limit 1;
  end if;

  if v_user_id is null and v_owner_email = 'REPLACE_WITH_YOUR_EMAIL' then
    select count(*) into v_profile_count from public.profiles;
    if v_profile_count = 1 then
      select id into v_user_id from public.profiles limit 1;
    elsif v_profile_count = 0 then
      raise exception 'No profiles found in public.profiles. Run vision-2027.sql after creating your user.';
    else
      raise exception 'Multiple profiles exist (%). Set v_owner_email before running.', v_profile_count;
    end if;
  end if;

  if v_user_id is null then
    raise exception 'Could not resolve user for email "%".', v_owner_email;
  end if;

  v_seed_prefix     := v_user_id::text || ':vision-2027:';
  v_goal_spiritual  := md5(v_seed_prefix || 'goal:01-quran')::uuid;
  v_goal_reading    := md5(v_seed_prefix || 'goal:02-books')::uuid;
  v_goal_general    := md5(v_seed_prefix || 'goal:03-knowledge')::uuid;
  v_goal_mandarin   := md5(v_seed_prefix || 'goal:04-mandarin')::uuid;
  v_goal_go         := md5(v_seed_prefix || 'goal:05-go')::uuid;
  v_goal_speaking   := md5(v_seed_prefix || 'goal:06-speaking')::uuid;
  v_goal_discipline := md5(v_seed_prefix || 'goal:10-discipline')::uuid;

  -- ==========================================================================
  -- 2. Assign concrete weekdays to Vision 2027 weekly habits
  -- ==========================================================================

  -- Dedicated Quran revision -> Friday (45 min)
  update public.habits
  set
    title = 'Dedicated Quran revision session (45m)',
    description = 'Revise all ayahs memorised Mon–Thu plus prior surahs. Move to another day anytime in Plan.',
    cadence_type = 'selected_days',
    cadence_config = '{"weekdays":[5]}'::jsonb,
    target_per_period = 1
  where id = md5(v_seed_prefix || 'hab:03')::uuid
    and user_id = v_user_id;

  -- General Knowledge -> Tuesday & Thursday (60 min each; pick a weekly topic on Sunday)
  update public.habits
  set
    title = 'Weekly subject deep-dive (60m · pick topic Sunday)',
    description = 'Tue: learn core concepts of this week''s chosen topic. Thu: write 5 key takeaways & explain one concept aloud.',
    cadence_type = 'selected_days',
    cadence_config = '{"weekdays":[2,4]}'::jsonb,
    target_per_period = 1
  where id = md5(v_seed_prefix || 'hab:06')::uuid
    and user_id = v_user_id;

  -- Mandarin -> Monday through Friday (30 min each)
  update public.habits
  set
    title = 'Mandarin lesson & vocab review (30m)',
    description = 'Focused beginner course lesson and vocabulary drill Mon–Fri.',
    cadence_type = 'selected_days',
    cadence_config = '{"weekdays":[1,2,3,4,5]}'::jsonb,
    target_per_period = 1
  where id = md5(v_seed_prefix || 'hab:08')::uuid
    and user_id = v_user_id;

  -- Go Programming -> Wednesday (90m), Thursday (60m), Saturday (90m build)
  update public.habits
  set
    title = 'Go study & project coding (60–90m)',
    description = 'Wed/Thu: fundamentals & exercises. Sat: hands-on REST API / backend project build.',
    cadence_type = 'selected_days',
    cadence_config = '{"weekdays":[3,4,6]}'::jsonb,
    target_per_period = 1
  where id = md5(v_seed_prefix || 'hab:09')::uuid
    and user_id = v_user_id;

  -- Public Speaking drills -> Monday, Wednesday, Saturday
  update public.habits
  set
    title = 'Public speaking practice drill (15–20m)',
    description = 'Structured vocal, pacing, and impromptu speaking practice.',
    cadence_type = 'selected_days',
    cadence_config = '{"weekdays":[1,3,6]}'::jsonb,
    target_per_period = 1
  where id = md5(v_seed_prefix || 'hab:10')::uuid
    and user_id = v_user_id;

  -- Record one speaking exercise -> Saturday
  update public.habits
  set
    title = 'Record & review 1 speaking exercise',
    description = 'Record a short talk every Saturday and note one thing to improve.',
    cadence_type = 'selected_days',
    cadence_config = '{"weekdays":[6]}'::jsonb,
    target_per_period = 1
  where id = md5(v_seed_prefix || 'hab:11')::uuid
    and user_id = v_user_id;

  -- Home workout habit -> matches existing task:wk-* schedule (Mon, Wed, Fri, Sat)
  update public.habits
  set
    title = 'Home workout session (strength / cardio / mobility)',
    description = 'Mon/Fri: full-body strength. Wed: cardio & core. Sat: optional conditioning or mobility.',
    cadence_type = 'selected_days',
    cadence_config = '{"weekdays":[1,3,5,6]}'::jsonb,
    target_per_period = 1
  where id = md5(v_seed_prefix || 'hab:29')::uuid
    and user_id = v_user_id;

  -- ==========================================================================
  -- 3. Recurring Planner Time Blocks (zero overlaps with task:wk-* workouts)
  --    Existing workout times:
  --      Mon 18:30–19:15 · Tue 18:30–19:00 · Wed 18:30–19:10
  --      Fri 18:30–19:15 · Sat 09:00–09:30
  -- ==========================================================================
  insert into public.tasks (
    id, user_id, goal_id, title, description, status, priority, estimated_minutes, recurrence_rule
  )
  values
    -- Daily Morning Anchor (Mon–Fri Quran + Everyday Reading)
    (md5(v_seed_prefix || 'task:sch-quran-mon')::uuid, v_user_id, v_goal_spiritual, 'Quran memorisation (25m)', 'Daily 5 new ayahs memorisation block.', 'planned', 'high', 25, '{"frequency":"weekdays","startTime":"06:00","durationMinutes":25}'::jsonb),
    (md5(v_seed_prefix || 'task:sch-reading-daily')::uuid, v_user_id, v_goal_reading, 'Daily reading (~20 pages)', 'Steady progress toward 20 books.', 'planned', 'medium', 30, '{"frequency":"daily","startTime":"06:30","durationMinutes":30}'::jsonb),

    -- Dedicated Quran revision (Friday afternoon)
    (md5(v_seed_prefix || 'task:sch-quran-rev-fri')::uuid, v_user_id, v_goal_spiritual, 'Dedicated Quran revision (45m)', 'Consolidate Mon–Thu memorisation.', 'planned', 'high', 45, '{"frequency":"weekly","startTime":"14:00","durationMinutes":45,"anchorWeekday":5}'::jsonb),

    -- Mandarin (Mon–Fri evening)
    (md5(v_seed_prefix || 'task:sch-mandarin-wkdays')::uuid, v_user_id, v_goal_mandarin, 'Mandarin lesson & vocab (30m)', 'Course lesson & spaced repetition review.', 'planned', 'medium', 30, '{"frequency":"weekdays","startTime":"19:30","durationMinutes":30}'::jsonb),

    -- General Knowledge (Tue & Thu — pick topic during Sunday review)
    (md5(v_seed_prefix || 'task:sch-gk-tue')::uuid, v_user_id, v_goal_general, 'General Knowledge #1: Study weekly topic (60m)', 'Set this week''s topic on Sunday (e.g. Philosophy, Economics, History).', 'planned', 'medium', 60, '{"frequency":"weekly","startTime":"20:05","durationMinutes":60,"anchorWeekday":2}'::jsonb),
    (md5(v_seed_prefix || 'task:sch-gk-thu')::uuid, v_user_id, v_goal_general, 'General Knowledge #2: Notes & explain aloud (60m)', 'Write 5 takeaways & explain one idea in your own words.', 'planned', 'medium', 60, '{"frequency":"weekly","startTime":"20:05","durationMinutes":60,"anchorWeekday":4}'::jsonb),

    -- Public Speaking (Mon, Wed, Sat)
    (md5(v_seed_prefix || 'task:sch-speak-mon')::uuid, v_user_id, v_goal_speaking, 'Public speaking drill (15m)', 'Voice, pacing, and structured impromptu talk.', 'planned', 'medium', 15, '{"frequency":"weekly","startTime":"20:05","durationMinutes":15,"anchorWeekday":1}'::jsonb),
    (md5(v_seed_prefix || 'task:sch-speak-wed')::uuid, v_user_id, v_goal_speaking, 'Public speaking drill (15m)', 'Storytelling and clarity exercise.', 'planned', 'medium', 15, '{"frequency":"weekly","startTime":"20:05","durationMinutes":15,"anchorWeekday":3}'::jsonb),
    (md5(v_seed_prefix || 'task:sch-speak-sat')::uuid, v_user_id, v_goal_speaking, 'Speaking drill + Record 1 talk (20m)', 'Record a 2–3 minute talk and review one improvement.', 'planned', 'medium', 20, '{"frequency":"weekly","startTime":"19:00","durationMinutes":20,"anchorWeekday":6}'::jsonb),

    -- Go Programming (Wed 90m, Thu 60m, Sat 90m)
    (md5(v_seed_prefix || 'task:sch-go-wed')::uuid, v_user_id, v_goal_go, 'Go fundamentals & coding (90m)', 'Focused Go practice session.', 'planned', 'high', 90, '{"frequency":"weekly","startTime":"20:25","durationMinutes":90,"anchorWeekday":3}'::jsonb),
    (md5(v_seed_prefix || 'task:sch-go-thu')::uuid, v_user_id, v_goal_go, 'Go practice & testing (60m)', 'Exercises, error handling, and tests.', 'planned', 'high', 60, '{"frequency":"weekly","startTime":"21:10","durationMinutes":60,"anchorWeekday":4}'::jsonb),
    (md5(v_seed_prefix || 'task:sch-go-sat')::uuid, v_user_id, v_goal_go, 'Go project build (90m)', 'Hands-on work on REST API / backend project.', 'planned', 'high', 90, '{"frequency":"weekly","startTime":"10:00","durationMinutes":90,"anchorWeekday":6}'::jsonb),

    -- Sunday Weekly Planning & Topic Reset
    (md5(v_seed_prefix || 'task:sch-plan-sun')::uuid, v_user_id, v_goal_discipline, 'Weekly planning & pick next week''s topics (30m)', 'Choose next week''s General Knowledge topic, review goals, and adjust days.', 'planned', 'high', 30, '{"frequency":"weekly","startTime":"19:00","durationMinutes":30,"anchorWeekday":0}'::jsonb)
  on conflict (id) do nothing;

end $$;

commit;
