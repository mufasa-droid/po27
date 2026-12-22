# Development Roadmap

Status at project creation: **Planning complete; implementation not started.**
Current status: **Phase 8 (Core Web MVP) complete; optional Phases 9–10 deferred until approved.**

## Phase 0 — Product and technical foundation
Deliverables:
- Confirm product requirements.
- Confirm architecture and data model.
- Confirm design principles.
- Create repository and coding standards.
- Decide hosting and provider accounts only when required.

Exit criteria:
- Product scope approved.
- No unresolved architecture blocker.
- Initial acceptance criteria documented.

## Phase 1 — Application foundation and design system ✅ Complete
Deliverables:
- Next.js + TypeScript app.
- Tailwind and component primitives.
- Responsive app shell.
- Navigation and route structure.
- Design tokens and typography.
- Mock dashboard with clearly labelled sample data.
- Basic test/lint/typecheck setup.

Exit criteria:
- Responsive on desktop, tablet and mobile widths.
- Keyboard navigation and visible focus.
- No fake real-user analytics.
- Lint, typecheck and build pass.

## Phase 2 — Authentication and data foundation ✅ Complete
Deliverables:
- Supabase project configuration.
- Auth flows.
- Profiles and preferences.
- SQL migrations.
- RLS policies.
- Seed/development data.
- Protected routes and server-side authorization.

Exit criteria:
- User can sign in/out.
- Two-user isolation tests prove no cross-account access.
- Secrets are server-only.
- Migrations can be applied from a clean database.

## Phase 3 — Goals, milestones and tasks ✅ Complete
Deliverables:
- Life domains.
- Vision/programme.
- SMART goals.
- Milestones.
- Task inbox and CRUD.
- Goal-task relationships.

Exit criteria:
- Full goal lifecycle works.
- Validation and ownership checks are tested.
- Goal progress is based on persisted records.

## Phase 4 — Planner and habit engine ✅ Complete
Deliverables:
- Day/week planner.
- Time blocks and recurring tasks.
- Habit cadence and occurrences.
- Completion/partial/skipped states.
- Timezone-aware recurrence.
- Basic in-app reminders.

Exit criteria:
- No duplicate occurrences on retries.
- Recurrence works in user's timezone.
- Rest days and non-scheduled days are not counted as failures.

## Phase 5 — Analytics and reviews ✅ Complete
Deliverables:
- Daily reflection.
- Weekly/monthly reviews.
- Planned vs completed analytics.
- Goal and habit trends.
- Export user data.

Exit criteria:
- Metrics have documented definitions.
- Missing data is distinguished from zero activity.
- Charts match source records.

## Phase 6 — AI Coach ✅ Complete
Deliverables:
- Provider adapter.
- Context selection and redaction.
- Structured output schemas.
- On-demand coach.
- Weekly analysis.
- Recommendations with approval workflow.
- Usage/cost logging.

Exit criteria:
- AI cannot directly mutate user data.
- Every recommendation includes rationale and evidence.
- Schema validation and safety tests pass.
- User can opt out of AI context use.

## Phase 7 — Notification channels ✅ Complete (Dry-run adapters)
Deliverables:
- Web Push subscription and delivery (dry-run adapter until VAPID keys are approved).
- Email provider adapter interface (dry-run adapter until an email provider is approved).
- Quiet hours and channel preferences.
- Retry and deduplication.
- Delivery status UI.

Note: Live external Web Push/Email sending and a background cron/worker to fire scheduled reminders automatically remain deferred until approved.

Exit criteria:
- Permission and consent are explicit.
- Duplicate notifications are prevented.
- Failure and unsubscribe flows work.
- WhatsApp remains disabled unless separately approved.

## Phase 8 — Polish, PWA and operational readiness ✅ Complete (Local/Core MVP)
Deliverables:
- PWA installability.
- Offline-friendly fallback page (`public/offline.html`).
- Accessibility review.
- Security review.
- Structured, redacted logging (external error monitoring sink deferred).
- JSON export (Phase 2–7 tables, excluding push secrets) and account deletion.
- Performance pass (lazy side-panel loading, bounded dashboard/analytics/planner queries, and batched recurring task materialization).

Exit criteria:
- Production readiness checklist reviewed with deferred items tracked honestly.
- No critical/high security issue outstanding.
- Restore/export process tested.

## Phase 9 — Optional mobile apps
Deliverables:
- React Native + Expo app.
- Shared auth and backend.
- Native push.
- Mobile-specific UX and offline handling.

## Phase 10 — Optional public multi-user launch
Deliverables:
- Public onboarding and registration.
- Terms, privacy policy and support process.
- Abuse controls and rate limits.
- Billing only if product strategy requires it.
- Operational monitoring and incident response.

Do not begin later phases before the preceding phase's exit criteria are verified.
