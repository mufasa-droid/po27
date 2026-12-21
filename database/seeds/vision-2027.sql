-- ============================================================================
-- Vision 2027 — Complete Personal Growth OS Seed Script
-- ============================================================================
-- Safe, idempotent, transaction-wrapped seed for Supabase PostgreSQL.
--
-- Features:
--   - Uses deterministic per-user UUIDs derived from md5(user_id || key)
--     with ON CONFLICT (id) DO NOTHING so re-running never creates duplicates
--     and never overwrites user edits.
--   - Respects Row Level Security (does not disable RLS).
--   - Inserts ZERO fabricated completion history (0 habit_occurrences,
--     0 activity_logs, 0 completed milestones, current_value = 0 or NULL).
--   - Leaves book titles and financial income/savings targets undefined.
--
-- How to run in Supabase SQL Editor:
--   1. If you have multiple users in public.profiles, set v_owner_email below
--      to your account email from Authentication -> Users.
--      If you have exactly 1 user in public.profiles, leaving it as
--      'REPLACE_WITH_YOUR_EMAIL' will automatically select that single profile.
--   2. Execute the entire script in the Supabase SQL Editor.
-- ============================================================================

begin;

do $$
declare
  -- Optional: replace with your Supabase Auth email if multiple profiles exist
  v_owner_email text := 'REPLACE_WITH_YOUR_EMAIL';
  v_user_id uuid;
  v_profile_count integer;
  v_vision_id uuid;

  -- Domain IDs
  v_dom_spiritual uuid;
  v_dom_intellectual uuid;
  v_dom_general uuid;
  v_dom_language uuid;
  v_dom_professional uuid;
  v_dom_speaking uuid;
  v_dom_financial uuid;
  v_dom_confidence uuid;
  v_dom_character uuid;
  v_dom_discipline uuid;
  v_dom_physical uuid;
  v_dom_selfcare uuid;

  -- Goal IDs
  v_goal_spiritual uuid;
  v_goal_reading uuid;
  v_goal_general uuid;
  v_goal_mandarin uuid;
  v_goal_go uuid;
  v_goal_speaking uuid;
  v_goal_financial uuid;
  v_goal_confidence uuid;
  v_goal_character uuid;
  v_goal_discipline uuid;
  v_goal_physical uuid;
  v_goal_selfcare uuid;

  -- Helper to derive a deterministic UUID per user + seed key
  -- (PostgreSQL inline md5 -> uuid cast)
  v_seed_prefix text;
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
      raise exception 'No profiles found in public.profiles. Create your user in Supabase Auth first.';
    else
      raise exception 'Multiple profiles exist (%). Set v_owner_email at the top of this script before running.', v_profile_count;
    end if;
  end if;

  if v_user_id is null then
    raise exception 'Could not resolve user for email "%". Verify the user exists in auth.users.', v_owner_email;
  end if;

  v_seed_prefix := v_user_id::text || ':vision-2027:';

  -- Deterministic IDs
  v_vision_id        := md5(v_seed_prefix || 'vision:main')::uuid;

  v_dom_spiritual    := md5(v_seed_prefix || 'domain:01-spiritual')::uuid;
  v_dom_intellectual := md5(v_seed_prefix || 'domain:02-intellectual')::uuid;
  v_dom_general      := md5(v_seed_prefix || 'domain:03-general')::uuid;
  v_dom_language     := md5(v_seed_prefix || 'domain:04-language')::uuid;
  v_dom_professional := md5(v_seed_prefix || 'domain:05-professional')::uuid;
  v_dom_speaking     := md5(v_seed_prefix || 'domain:06-speaking')::uuid;
  v_dom_financial    := md5(v_seed_prefix || 'domain:07-financial')::uuid;
  v_dom_confidence   := md5(v_seed_prefix || 'domain:08-confidence')::uuid;
  v_dom_character    := md5(v_seed_prefix || 'domain:09-character')::uuid;
  v_dom_discipline   := md5(v_seed_prefix || 'domain:10-discipline')::uuid;
  v_dom_physical     := md5(v_seed_prefix || 'domain:11-physical')::uuid;
  v_dom_selfcare     := md5(v_seed_prefix || 'domain:12-selfcare')::uuid;

  v_goal_spiritual   := md5(v_seed_prefix || 'goal:01-quran')::uuid;
  v_goal_reading     := md5(v_seed_prefix || 'goal:02-books')::uuid;
  v_goal_general     := md5(v_seed_prefix || 'goal:03-knowledge')::uuid;
  v_goal_mandarin    := md5(v_seed_prefix || 'goal:04-mandarin')::uuid;
  v_goal_go          := md5(v_seed_prefix || 'goal:05-go')::uuid;
  v_goal_speaking    := md5(v_seed_prefix || 'goal:06-speaking')::uuid;
  v_goal_financial   := md5(v_seed_prefix || 'goal:07-financial')::uuid;
  v_goal_confidence  := md5(v_seed_prefix || 'goal:08-confidence')::uuid;
  v_goal_character   := md5(v_seed_prefix || 'goal:09-character')::uuid;
  v_goal_discipline  := md5(v_seed_prefix || 'goal:10-discipline')::uuid;
  v_goal_physical    := md5(v_seed_prefix || 'goal:11-physical')::uuid;
  v_goal_selfcare    := md5(v_seed_prefix || 'goal:12-selfcare')::uuid;

  -- ==========================================================================
  -- 2. Vision / Programme
  -- ==========================================================================
  insert into public.visions (id, user_id, title, statement, start_date, target_date, status)
  values (
    v_vision_id,
    v_user_id,
    'Vision 2027 — A Year of Growth, Discipline, Knowledge & Becoming',
    'A deliberate 12-month personal development programme spanning spiritual memorisation, intellectual depth, Mandarin, Go engineering, public speaking, home fitness, financial stability, and character.',
    date '2027-01-01',
    date '2027-12-31',
    'active'
  )
  on conflict (id) do nothing;

  -- ==========================================================================
  -- 3. Life Domains (12 Development Areas)
  -- ==========================================================================
  insert into public.life_domains (id, user_id, name, description, colour_token, sort_order)
  values
    (v_dom_spiritual,    v_user_id, 'Spiritual Development',             'Quran memorisation, daily revision, and spiritual consistency.', 'sage',   1),
    (v_dom_intellectual, v_user_id, 'Intellectual Development',          'Deep reading, summaries, and applied lessons from 20 books.',  'indigo', 2),
    (v_dom_general,      v_user_id, 'General Knowledge',                 'Exploring unfamiliar subjects monthly with structured notes.', 'slate',  3),
    (v_dom_language,     v_user_id, 'Language Development',              'Beginner Mandarin Chinese vocabulary and conversation.',       'teal',   4),
    (v_dom_professional, v_user_id, 'Professional Development',          'Go programming fundamentals and practical backend projects.',  'teal',   5),
    (v_dom_speaking,     v_user_id, 'Communication and Public Speaking', 'Speaking drills, formal talks, and stage opportunities.',    'amber',  6),
    (v_dom_financial,    v_user_id, 'Financial Development',             'Income stability, budgeting, emergency fund, and literacy.',   'stone',  7),
    (v_dom_confidence,   v_user_id, 'Confidence and Self-Belief',        'Stepping outside comfort zones and constructive expression.',  'amber',  8),
    (v_dom_character,    v_user_id, 'Character and Emotional Intelligence','Active listening, patience, care, and self-reflection.',   'sage',   9),
    (v_dom_discipline,   v_user_id, 'Intentional Living and Discipline', 'Daily/weekly planning, reflection, and focus hygiene.',      'slate', 10),
    (v_dom_physical,     v_user_id, 'Physical Development',              'Home-based strength, cardio, core, and mobility.',           'teal',  11),
    (v_dom_selfcare,     v_user_id, 'Personal Presentation and Self-Care','Hygiene, grooming, posture, sleep, and nutrition habits.',  'stone', 12)
  on conflict (id) do nothing;

  -- ==========================================================================
  -- 4. SMART Goals (12 Goals — zero fabricated progress)
  -- ==========================================================================
  insert into public.goals (
    id, user_id, domain_id, vision_id, title, description, motivation,
    specific_outcome, metric_type, target_value, current_value, baseline_value,
    unit, start_date, target_date, status, review_cadence
  )
  values
    (
      v_goal_spiritual, v_user_id, v_dom_spiritual, v_vision_id,
      'Memorise five Quranic Surahs',
      'Memorise Al-Mulk, Yasin, Al-Waqi''ah, Ar-Rahman, and Al-Kahf with structured daily revision.',
      'Deepen spiritual grounding and consistent daily engagement with the Quran.',
      'All five Surahs memorised completely with weekly revision retained.',
      'milestone', 5, 0, 0, 'surahs',
      date '2027-01-01', date '2027-12-31', 'active', 'weekly'
    ),
    (
      v_goal_reading, v_user_id, v_dom_intellectual, v_vision_id,
      'Read 20 books during 2027',
      'Complete 5 books per quarter (~20 pages daily), writing a summary and 3 key lessons per book.',
      'Build sustained intellectual breadth and retention.',
      '20 books completed with written summaries and 3 recorded lessons each.',
      'count', 20, 0, 0, 'books',
      date '2027-01-01', date '2027-12-31', 'active', 'weekly'
    ),
    (
      v_goal_general, v_user_id, v_dom_general, v_vision_id,
      'Explore at least 24 unfamiliar subjects during 2027',
      'Study 2 new subjects monthly (2 hours weekly), recording notes and practising explanations.',
      'Cultivate curiosity and clear synthesis across disciplines.',
      '24 documented subject explorations with notes and explanation practice.',
      'count', 24, 0, 0, 'subjects',
      date '2027-01-01', date '2027-12-31', 'active', 'monthly'
    ),
    (
      v_goal_mandarin, v_user_id, v_dom_language, v_vision_id,
      'Learn Mandarin Chinese',
      'Study 30 minutes 5 days/week to build ~500 useful words, finish a beginner course, hold a 5-minute conversation, and pass a beginner assessment.',
      'Develop practical foundational fluency in Mandarin.',
      '~500 useful words, completed beginner course, 5-minute conversation, and beginner assessment.',
      'count', 500, 0, 0, 'words',
      date '2027-01-01', date '2027-12-31', 'active', 'weekly'
    ),
    (
      v_goal_go, v_user_id, v_dom_professional, v_vision_id,
      'Learn Go programming',
      'Study 3–5 hours weekly covering fundamentals, structs, interfaces, error handling, concurrency, testing, and 2 functional projects (REST API + substantial backend app).',
      'Build strong backend engineering fluency in Go.',
      'Go fundamentals mastered and two functional projects completed.',
      'milestone', 2, 0, 0, 'projects',
      date '2027-01-01', date '2027-12-31', 'active', 'weekly'
    ),
    (
      v_goal_speaking, v_user_id, v_dom_speaking, v_vision_id,
      'Become an excellent public speaker',
      'Practise 3 times weekly, record 1 exercise weekly, deliver 4 formal presentations, join 2+ workshops/events, and submit 3+ speaking proposals.',
      'Communicate ideas clearly and confidently to larger audiences.',
      '4 formal presentations delivered, 2+ workshops attended, and 3+ speaking applications submitted.',
      'count', 4, 0, 0, 'presentations',
      date '2027-01-01', date '2027-12-31', 'active', 'weekly'
    ),
    (
      v_goal_financial, v_user_id, v_dom_financial, v_vision_id,
      'Establish financial stability',
      'Develop a reliable primary income source, explore additional income, track income/expenses monthly, maintain a budget, build an emergency fund, and grow financial literacy. Targets remain user-configurable.',
      'Create calm financial margin and informed money habits without arbitrary targets.',
      'Consistent monthly tracking, active budget, emergency fund habit, and primary income stability.',
      'qualitative', null, null, null, null,
      date '2027-01-01', date '2027-12-31', 'active', 'monthly'
    ),
    (
      v_goal_confidence, v_user_id, v_dom_confidence, v_vision_id,
      'Become more confident and comfortable expressing myself',
      'Complete 1 constructive comfort-zone stretch weekly, initiate conversations, express opinions, reflect on achievements, and welcome constructive criticism.',
      'Build grounded self-belief through steady real-world practice.',
      'Consistent weekly comfort-zone actions and reflections.',
      'qualitative', null, null, null, null,
      date '2027-01-01', date '2027-12-31', 'active', 'weekly'
    ),
    (
      v_goal_character, v_user_id, v_dom_character, v_vision_id,
      'Become a caring, patient and emotionally intelligent individual',
      'Practise active listening, intentionally check on family and friends, express appreciation, practise patience, and reflect on interactions.',
      'Live with kindness, composure, and relational presence.',
      'Daily relational care and reflective self-awareness.',
      'qualitative', null, null, null, null,
      date '2027-01-01', date '2027-12-31', 'active', 'weekly'
    ),
    (
      v_goal_discipline, v_user_id, v_dom_discipline, v_vision_id,
      'Become more intentional and disciplined',
      'Daily priority planning, Sunday weekly planning, evening reflection, reduced social media, monthly goal reviews, and deliberate prioritisation.',
      'Align daily time and attention with long-term priorities.',
      'Consistent daily/weekly planning and monthly review cadence.',
      'qualitative', null, null, null, null,
      date '2027-01-01', date '2027-12-31', 'active', 'weekly'
    ),
    (
      v_goal_physical, v_user_id, v_dom_physical, v_vision_id,
      'Become generally fit, strong and healthy',
      'Home-based training starting with 3 structured workouts weekly and progressing toward 4 (strength, cardio, core, mobility/flexibility) with gradual intensity progression.',
      'Sustain energy, strength, and long-term physical health.',
      'Consistent 3–4 weekly home workouts with progressive strength and conditioning.',
      'milestone', null, null, null, null,
      date '2027-01-01', date '2027-12-31', 'active', 'weekly'
    ),
    (
      v_goal_selfcare, v_user_id, v_dom_selfcare, v_vision_id,
      'Improve personal presentation and maintain healthy self-care habits',
      'Maintain personal hygiene, grooming routines, consistent personal style, good posture, and healthy sleep and eating habits.',
      'Show up with self-respect, energy, and physical care.',
      'Consistent daily self-care, posture, sleep, and presentation habits.',
      'qualitative', null, null, null, null,
      date '2027-01-01', date '2027-12-31', 'active', 'weekly'
    )
  on conflict (id) do nothing;

  -- ==========================================================================
  -- 5. Milestones (Surahs, Go Projects, and Q1–Q4 Quarterly Milestones)
  -- ==========================================================================
  insert into public.milestones (id, user_id, goal_id, title, description, due_date, status, sort_order)
  values
    -- Spiritual: 5 Surah completion targets
    (md5(v_seed_prefix || 'ms:surah-1')::uuid, v_user_id, v_goal_spiritual, 'Memorise Surah Al-Mulk completely',    'Target surah 1 of 5 with revision.', date '2027-12-31', 'pending', 1),
    (md5(v_seed_prefix || 'ms:surah-2')::uuid, v_user_id, v_goal_spiritual, 'Memorise Surah Yasin completely',      'Target surah 2 of 5 with revision.', date '2027-12-31', 'pending', 2),
    (md5(v_seed_prefix || 'ms:surah-3')::uuid, v_user_id, v_goal_spiritual, 'Memorise Surah Al-Waqi''ah completely','Target surah 3 of 5 with revision.', date '2027-12-31', 'pending', 3),
    (md5(v_seed_prefix || 'ms:surah-4')::uuid, v_user_id, v_goal_spiritual, 'Memorise Surah Ar-Rahman completely',  'Target surah 4 of 5 with revision.', date '2027-12-31', 'pending', 4),
    (md5(v_seed_prefix || 'ms:surah-5')::uuid, v_user_id, v_goal_spiritual, 'Memorise Surah Al-Kahf completely',    'Target surah 5 of 5 with revision.', date '2027-12-31', 'pending', 5),

    -- Go Projects (no invented dates beyond programme deadline)
    (md5(v_seed_prefix || 'ms:go-proj-1')::uuid, v_user_id, v_goal_go, 'Project 1: Functional Go REST API',                'Design, test, and complete a practical REST API in Go.',             date '2027-12-31', 'pending', 1),
    (md5(v_seed_prefix || 'ms:go-proj-2')::uuid, v_user_id, v_goal_go, 'Project 2: Substantial Go backend application',    'Build a larger backend application applying concurrency & testing.', date '2027-12-31', 'pending', 2),

    -- Q1 — Foundation (2027-03-31)
    (md5(v_seed_prefix || 'ms:q1-1')::uuid, v_user_id, v_goal_reading,   'Q1: Five books completed',                      'Foundation quarter target (books 1–5 with summaries & lessons).', date '2027-03-31', 'pending', 10),
    (md5(v_seed_prefix || 'ms:q1-2')::uuid, v_user_id, v_goal_spiritual, 'Q1: Quran memorisation routine established',      'Foundation quarter target.',                                     date '2027-03-31', 'pending', 11),
    (md5(v_seed_prefix || 'ms:q1-3')::uuid, v_user_id, v_goal_mandarin,  'Q1: Mandarin learning started',                 'Foundation quarter target.',                                     date '2027-03-31', 'pending', 12),
    (md5(v_seed_prefix || 'ms:q1-4')::uuid, v_user_id, v_goal_go,        'Q1: Go learning started',                       'Foundation quarter target.',                                     date '2027-03-31', 'pending', 13),
    (md5(v_seed_prefix || 'ms:q1-5')::uuid, v_user_id, v_goal_physical,  'Q1: Three weekly workouts established',         'Foundation quarter target.',                                     date '2027-03-31', 'pending', 14),
    (md5(v_seed_prefix || 'ms:q1-6')::uuid, v_user_id, v_goal_speaking,  'Q1: Public speaking practice established',      'Foundation quarter target.',                                     date '2027-03-31', 'pending', 15),
    (md5(v_seed_prefix || 'ms:q1-7')::uuid, v_user_id, v_goal_financial, 'Q1: Financial tracking established',            'Foundation quarter target.',                                     date '2027-03-31', 'pending', 16),

    -- Q2 — Consistency (2027-06-30)
    (md5(v_seed_prefix || 'ms:q2-1')::uuid, v_user_id, v_goal_reading,  'Q2: Ten books completed',                       'Consistency quarter target (cumulative 10 books).',              date '2027-06-30', 'pending', 20),
    (md5(v_seed_prefix || 'ms:q2-2')::uuid, v_user_id, v_goal_mandarin, 'Q2: Mandarin beginner progress',                'Consistency quarter target.',                                    date '2027-06-30', 'pending', 21),
    (md5(v_seed_prefix || 'ms:q2-3')::uuid, v_user_id, v_goal_go,       'Q2: Go fundamentals completed',                 'Structs, interfaces, error handling, concurrency, and testing.', date '2027-06-30', 'pending', 22),
    (md5(v_seed_prefix || 'ms:q2-4')::uuid, v_user_id, v_goal_go,       'Q2: First programming project',                 'Consistency quarter target.',                                    date '2027-06-30', 'pending', 23),
    (md5(v_seed_prefix || 'ms:q2-5')::uuid, v_user_id, v_goal_physical, 'Q2: Progress towards four weekly workouts',     'Consistency quarter target.',                                    date '2027-06-30', 'pending', 24),
    (md5(v_seed_prefix || 'ms:q2-6')::uuid, v_user_id, v_goal_speaking, 'Q2: First formal presentation',                 'Consistency quarter target.',                                    date '2027-06-30', 'pending', 25),

    -- Q3 — Growth (2027-09-30)
    (md5(v_seed_prefix || 'ms:q3-1')::uuid, v_user_id, v_goal_reading,   'Q3: Fifteen books completed',                  'Growth quarter target (cumulative 15 books).',                   date '2027-09-30', 'pending', 30),
    (md5(v_seed_prefix || 'ms:q3-2')::uuid, v_user_id, v_goal_spiritual, 'Q3: Quran memorisation strengthened',          'Growth quarter target.',                                         date '2027-09-30', 'pending', 31),
    (md5(v_seed_prefix || 'ms:q3-3')::uuid, v_user_id, v_goal_mandarin,  'Q3: Mandarin vocabulary expanded',             'Growth quarter target.',                                         date '2027-09-30', 'pending', 32),
    (md5(v_seed_prefix || 'ms:q3-4')::uuid, v_user_id, v_goal_go,        'Q3: Second programming project underway',      'Growth quarter target.',                                         date '2027-09-30', 'pending', 33),
    (md5(v_seed_prefix || 'ms:q3-5')::uuid, v_user_id, v_goal_physical,  'Q3: Improved fitness performance',             'Growth quarter target.',                                         date '2027-09-30', 'pending', 34),
    (md5(v_seed_prefix || 'ms:q3-6')::uuid, v_user_id, v_goal_speaking,  'Q3: More speaking opportunities',              'Growth quarter target.',                                         date '2027-09-30', 'pending', 35),

    -- Q4 — Completion (2027-12-31)
    (md5(v_seed_prefix || 'ms:q4-1')::uuid, v_user_id, v_goal_reading,    'Q4: Twenty books completed',                  'Completion quarter target (all 20 books).',                      date '2027-12-31', 'pending', 40),
    (md5(v_seed_prefix || 'ms:q4-2')::uuid, v_user_id, v_goal_spiritual,  'Q4: Five Surahs memorised',                   'Completion quarter target.',                                     date '2027-12-31', 'pending', 41),
    (md5(v_seed_prefix || 'ms:q4-3')::uuid, v_user_id, v_goal_mandarin,   'Q4: Mandarin progress evaluated',             '5-minute conversation and beginner proficiency assessment.',     date '2027-12-31', 'pending', 42),
    (md5(v_seed_prefix || 'ms:q4-4')::uuid, v_user_id, v_goal_go,         'Q4: Two Go projects completed',               'Completion quarter target.',                                     date '2027-12-31', 'pending', 43),
    (md5(v_seed_prefix || 'ms:q4-5')::uuid, v_user_id, v_goal_physical,   'Q4: Fitness progress evaluated',              'Completion quarter target.',                                     date '2027-12-31', 'pending', 44),
    (md5(v_seed_prefix || 'ms:q4-6')::uuid, v_user_id, v_goal_financial,  'Q4: Financial progress reviewed',             'Completion quarter target.',                                     date '2027-12-31', 'pending', 45),
    (md5(v_seed_prefix || 'ms:q4-7')::uuid, v_user_id, v_goal_discipline, 'Q4: Year-end personal assessment completed',  'Completion quarter target.',                                     date '2027-12-31', 'pending', 46)
  on conflict (id) do nothing;

  -- ==========================================================================
  -- 6. Habits (Daily, Weekly, Monthly via custom interval, Selected Days)
  --    Zero habit_occurrences inserted.
  -- ==========================================================================
  insert into public.habits (
    id, user_id, goal_id, title, description, cadence_type, cadence_config,
    target_per_period, unit, active_from, active_until
  )
  values
    -- Spiritual Development (4 habits)
    (md5(v_seed_prefix || 'hab:01')::uuid, v_user_id, v_goal_spiritual, 'Memorise 5 new ayahs (20–30 minutes)',      'Focused daily new verse memorisation.',          'daily',          '{}'::jsonb,             1, 'ayahs',   date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:02')::uuid, v_user_id, v_goal_spiritual, 'Revise yesterday''s ayahs & prior surahs',   'Daily retention and consolidation.',             'daily',          '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:03')::uuid, v_user_id, v_goal_spiritual, 'Weekly dedicated Quran revision session',  'Longer consolidated revision block.',            'times_per_week', '{}'::jsonb,             1, 'session', date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:04')::uuid, v_user_id, v_goal_spiritual, 'Record Quran memorisation progress',       'Log verses/surah progress in Journal/Goals.',    'times_per_week', '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),

    -- Intellectual Development (1 daily habit)
    (md5(v_seed_prefix || 'hab:05')::uuid, v_user_id, v_goal_reading,   'Read approximately 20 pages daily',        'Steady daily reading toward 20 books in 2027.',  'daily',          '{}'::jsonb,             1, 'pages',   date '2027-01-01', date '2027-12-31'),

    -- General Knowledge (2 habits: weekly study + monthly new subjects)
    (md5(v_seed_prefix || 'hab:06')::uuid, v_user_id, v_goal_general,   'Structured general knowledge learning (2h/week)', 'Explore unfamiliar topics and practise explaining concepts.', 'times_per_week', '{}'::jsonb, 1, 'hours', date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:07')::uuid, v_user_id, v_goal_general,   'Study two new subjects monthly',           'Monthly target of 2 documented subjects.',       'custom',         '{"intervalDays":30}'::jsonb, 1, 'subjects', date '2027-01-01', date '2027-12-31'),

    -- Language Development (1 habit: 5 days/week, 30 min)
    (md5(v_seed_prefix || 'hab:08')::uuid, v_user_id, v_goal_mandarin,  'Mandarin study session (30 minutes)',      '5 days weekly vocabulary and beginner course.',  'times_per_week', '{}'::jsonb,             5, 'minutes', date '2027-01-01', date '2027-12-31'),

    -- Professional Development (1 habit: 3–5h/week)
    (md5(v_seed_prefix || 'hab:09')::uuid, v_user_id, v_goal_go,        'Go programming study & coding (3–5h/week)', 'Fundamentals, concurrency, testing, & projects.', 'times_per_week', '{}'::jsonb,            3, 'hours',   date '2027-01-01', date '2027-12-31'),

    -- Communication and Public Speaking (2 habits)
    (md5(v_seed_prefix || 'hab:10')::uuid, v_user_id, v_goal_speaking,  'Public speaking practice session',         'Three speaking practice sessions weekly.',       'times_per_week', '{}'::jsonb,             3, 'sessions',date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:11')::uuid, v_user_id, v_goal_speaking,  'Record one speaking exercise weekly',      'Record and review delivery and pacing.',         'times_per_week', '{}'::jsonb,             1, 'recording',date '2027-01-01', date '2027-12-31'),

    -- Financial Development (2 monthly habits)
    (md5(v_seed_prefix || 'hab:12')::uuid, v_user_id, v_goal_financial, 'Track income and expenses monthly',        'Monthly financial baseline review.',             'custom',         '{"intervalDays":30}'::jsonb, 1, null, date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:13')::uuid, v_user_id, v_goal_financial, 'Review monthly budget & savings consistency', 'Check budget adherence and emergency fund.',  'custom',         '{"intervalDays":30}'::jsonb, 1, null, date '2027-01-01', date '2027-12-31'),

    -- Confidence and Self-Belief (4 habits)
    (md5(v_seed_prefix || 'hab:14')::uuid, v_user_id, v_goal_confidence,'Complete one comfort-zone activity weekly', 'Constructive step outside comfort zone.',        'times_per_week', '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:15')::uuid, v_user_id, v_goal_confidence,'Initiate conversations & express opinions', 'Practise clear, grounded self-expression.',      'times_per_week', '{}'::jsonb,             2, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:16')::uuid, v_user_id, v_goal_confidence,'Reflect on personal achievements',          'Record wins and growth in Journal.',             'times_per_week', '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:17')::uuid, v_user_id, v_goal_confidence,'Practise receiving constructive criticism', 'Listen openly and extract actionable feedback.', 'times_per_week', '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),

    -- Character and Emotional Intelligence (5 habits)
    (md5(v_seed_prefix || 'hab:18')::uuid, v_user_id, v_goal_character, 'Practise active listening',                 'Be fully present in conversations.',             'daily',          '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:19')::uuid, v_user_id, v_goal_character, 'Intentionally check on family and friends', 'Reach out with genuine care.',                   'times_per_week', '{}'::jsonb,             3, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:20')::uuid, v_user_id, v_goal_character, 'Express appreciation',                     'Thank or acknowledge someone intentionally.',    'daily',          '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:21')::uuid, v_user_id, v_goal_character, 'Practise patience',                        'Pause before reacting under pressure.',          'daily',          '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:22')::uuid, v_user_id, v_goal_character, 'Reflect on personal interactions & behaviour','Evening check on kindness and composure.',      'daily',          '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),

    -- Intentional Living and Discipline (6 habits)
    (md5(v_seed_prefix || 'hab:23')::uuid, v_user_id, v_goal_discipline,'Daily priority planning',                  'Identify top priorities before starting the day.', 'daily',        '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:24')::uuid, v_user_id, v_goal_discipline,'Weekly planning every Sunday',             'Review week and set realistic blocks.',          'selected_days',  '{"weekdays":[0]}'::jsonb,1, null,     date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:25')::uuid, v_user_id, v_goal_discipline,'Daily evening reflection',                 'Short evening review in Journal.',               'daily',          '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:26')::uuid, v_user_id, v_goal_discipline,'Reduce unnecessary social media consumption','Keep social media intentional and bounded.',   'daily',          '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:27')::uuid, v_user_id, v_goal_discipline,'Review goals monthly',                     'Monthly check-in on Vision 2027 progress.',      'custom',         '{"intervalDays":30}'::jsonb, 1, null, date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:28')::uuid, v_user_id, v_goal_discipline,'Practise deliberate prioritisation',        'Say no to low-value distractions.',              'daily',          '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),

    -- Physical Development (1 flexible weekly habit; Mon/Wed/Fri/Sat template in tasks)
    (md5(v_seed_prefix || 'hab:29')::uuid, v_user_id, v_goal_physical,  'Structured home workout (3–4x/week)',       'Strength, cardio, core, and mobility.',          'times_per_week', '{}'::jsonb,             3, 'sessions',date '2027-01-01', date '2027-12-31'),

    -- Personal Presentation and Self-Care (5 daily habits)
    (md5(v_seed_prefix || 'hab:30')::uuid, v_user_id, v_goal_selfcare,  'Maintain personal hygiene',                'Consistent morning and evening hygiene.',        'daily',          '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:31')::uuid, v_user_id, v_goal_selfcare,  'Maintain grooming routines',               'Clean, well-kept daily appearance.',             'daily',          '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:32')::uuid, v_user_id, v_goal_selfcare,  'Maintain consistent personal style',       'Intentional, neat outfit choices.',              'daily',          '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:33')::uuid, v_user_id, v_goal_selfcare,  'Practise good posture',                    'Mindful upright posture while working/standing.','daily',          '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31'),
    (md5(v_seed_prefix || 'hab:34')::uuid, v_user_id, v_goal_selfcare,  'Healthy sleep and eating habits',          'Consistent sleep window and balanced meals.',    'daily',          '{}'::jsonb,             1, null,      date '2027-01-01', date '2027-12-31')
  on conflict (id) do nothing;

  -- ==========================================================================
  -- 7. Supporting Tasks & Configurable Weekly Workout Templates
  -- ==========================================================================
  insert into public.tasks (
    id, user_id, goal_id, title, description, status, priority, estimated_minutes, recurrence_rule
  )
  values
    -- Configurable weekly workout template (Planner materializes weekly occurrences)
    (md5(v_seed_prefix || 'task:wk-mon')::uuid, v_user_id, v_goal_physical, 'Monday: Full-body strength (Home)',            'Configurable weekly workout template.', 'planned', 'medium', 45, '{"frequency":"weekly","startTime":"18:30","durationMinutes":45,"anchorWeekday":1}'::jsonb),
    (md5(v_seed_prefix || 'task:wk-tue')::uuid, v_user_id, v_goal_physical, 'Tuesday: Active recovery and walking',         'Configurable weekly workout template.', 'planned', 'low',    30, '{"frequency":"weekly","startTime":"18:30","durationMinutes":30,"anchorWeekday":2}'::jsonb),
    (md5(v_seed_prefix || 'task:wk-wed')::uuid, v_user_id, v_goal_physical, 'Wednesday: Cardio and core (Home)',            'Configurable weekly workout template.', 'planned', 'medium', 40, '{"frequency":"weekly","startTime":"18:30","durationMinutes":40,"anchorWeekday":3}'::jsonb),
    (md5(v_seed_prefix || 'task:wk-fri')::uuid, v_user_id, v_goal_physical, 'Friday: Full-body strength (Home)',            'Configurable weekly workout template.', 'planned', 'medium', 45, '{"frequency":"weekly","startTime":"18:30","durationMinutes":45,"anchorWeekday":5}'::jsonb),
    (md5(v_seed_prefix || 'task:wk-sat')::uuid, v_user_id, v_goal_physical, 'Saturday: Optional conditioning or mobility',  'Configurable weekly workout template.', 'planned', 'low',    30, '{"frequency":"weekly","startTime":"09:00","durationMinutes":30,"anchorWeekday":6}'::jsonb),

    -- Supporting actionable inbox tasks (no invented book titles or completion dates)
    (md5(v_seed_prefix || 'task:sup-1')::uuid, v_user_id, v_goal_reading,  'Select first 5 books for Q1 and add summaries as completed', 'No pre-invented book titles; choose your own reading list.', 'inbox', 'medium', 20, null),
    (md5(v_seed_prefix || 'task:sup-2')::uuid, v_user_id, v_goal_mandarin, 'Enrol in beginner Mandarin Chinese course',                  'Foundation step for 500-word and 5-minute conversation goal.', 'inbox', 'medium', 30, null),
    (md5(v_seed_prefix || 'task:sup-3')::uuid, v_user_id, v_goal_go,       'Complete Go fundamentals (structs, interfaces, errors, concurrency, testing)', 'Core curriculum before Project 1 REST API.', 'inbox', 'high', 60, null),
    (md5(v_seed_prefix || 'task:sup-4')::uuid, v_user_id, v_goal_speaking, 'Identify 2 speaking workshops/events and 3 speaking proposals', 'Supports 2027 formal presentations target.', 'inbox', 'medium', 30, null),
    (md5(v_seed_prefix || 'task:sup-5')::uuid, v_user_id, v_goal_financial,'Set personal monthly budget & emergency fund baseline',         'Configure your own income/savings numbers.', 'inbox', 'high', 45, null)
  on conflict (id) do nothing;

end $$;

commit;
