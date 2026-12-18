# Phase 2 Prompt — Authentication and Data Foundation

Read `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/TESTING_AND_QUALITY.md` and current roadmap status.

Implement Phase 2 only.

- Integrate Supabase Auth.
- Add environment variable validation.
- Create profile and preference migrations.
- Add RLS to every user-owned table.
- Add server-side auth helpers and protected routes.
- Add development seed strategy that cannot run accidentally in production.
- Test access isolation using two separate users.
- Document local Supabase setup and migration commands.

Do not add goal/planner features yet. Do not commit secrets. Do not deploy or create a paid project without approval.

Run lint, typecheck, tests and build. Mark phase complete only when two-user isolation and migration acceptance criteria pass.
