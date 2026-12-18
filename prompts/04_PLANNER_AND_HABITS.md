# Phase 4 Prompt — Planner and Habit Engine

Implement the planner and habit system according to `docs/PRODUCT_REQUIREMENTS.md`, `docs/DATA_MODEL.md` and `docs/NOTIFICATIONS_SPEC.md`.

Include:
- Day and week planning views.
- Task time blocks and unscheduled inbox.
- Habit cadence: daily, selected weekdays, times per week and custom.
- Occurrence generation and completion states.
- Partial, skipped and not-applicable states.
- Timezone-aware recurring schedule calculations.
- Basic in-app reminders only.

Ensure scheduled jobs are idempotent. Do not count unscheduled days as failures. Test timezone boundaries, duplicate job execution and habit adherence calculations. No AI or external notification provider in this phase.
