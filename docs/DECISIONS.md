# Architecture and Product Decision Log

## D-001 — Personal-first, multi-user-ready
Decision: Initial deployment is private for one user, but all user-owned records include user ownership and RLS from the beginning.
Reason: Avoid a costly data model rewrite if the product becomes public.

## D-002 — Web-first
Decision: Start with Next.js responsive web app/PWA; native mobile is later.
Reason: Faster iteration and one initial product surface.

## D-003 — Modular monolith
Decision: One application with domain boundaries rather than microservices.
Reason: Lower operational complexity for a solo developer and initial product.

## D-004 — Supabase
Decision: Use Supabase Auth and PostgreSQL, with RLS and migrations.
Reason: Integrated managed backend with a relational data model.

## D-005 — Proactive AI with human approval
Decision: AI can analyse and recommend but cannot silently alter goals or schedules.
Reason: Preserve user agency and avoid unreliable autonomous actions.

## D-006 — Notification channel staging
Decision: In-app first, then Web Push and email, WhatsApp later.
Reason: Different consent, provider and delivery requirements.

## D-007 — Privacy-first journal
Decision: Journal content excluded from AI context by default.
Reason: Reflections may contain highly personal information.

## D-008 — Fitness target
Decision: General fitness, strength and health; home workouts initially.
Reason: User's stated goal and current financial constraints.

## D-009 — Financial target
Decision: No fixed savings target yet.
Reason: Establish a baseline before choosing an arbitrary amount.

## D-010 — Phase 1 foundation defaults
Decision: Use `npm` (`npm.cmd` on Windows), Vitest + React Testing Library for unit/component tests, `Inter` + `JetBrains Mono` typography, and warm-neutral surfaces (`#faf9f6` / `#ffffff`) with a deep-slate/teal-ink accent (`#1e4e55`).
Reason: Fast, reversible foundation aligned with Next.js App Router, Tailwind CSS v4, and the minimalist UX direction.

## Open decisions
- Final product name and domain.
- Hosting provider.
- Supabase project region and plan.
- AI provider and model.
- Email provider.
- Web Push delivery implementation.
- Whether WhatsApp is worth supporting.
- Exact weekly availability and daily schedule.
- Phase 2 schema refinements before migrations: recurring task occurrences, derived vs. manual goal progress, period-keyed `times_per_week` habit occurrences, append-only `audit_events`, and private-only registration enforcement.
