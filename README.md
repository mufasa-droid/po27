# Personal Growth OS

An AI-assisted personal development platform. The initial release is a private, single-owner experience for executing Vision 2027, designed with a clean path to multi-user support and native mobile apps later.

## Product principle

The product should help the user **plan, execute, understand, and improve**. It is not merely a habit tracker or chatbot.

## Current status

- Product requirements and architecture: planned
- Implementation: not started
- Product name: working title, not final
- Initial user: one private account
- Initial platform: responsive web application / PWA
- Future: public multi-user product and React Native / Expo apps

## Read first

1. `AGENTS.md` — non-negotiable instructions for AI coding agents.
2. `docs/PRODUCT_REQUIREMENTS.md` — product scope and acceptance criteria.
3. `docs/ARCHITECTURE.md` — technical architecture and boundaries.
4. `docs/DATA_MODEL.md` — initial database model.
5. `docs/ROADMAP.md` — phased delivery plan.
6. `docs/UX_DESIGN_SYSTEM.md` — visual direction and UX principles.
7. `docs/AI_COACH_SPEC.md` — AI coach behaviour, safety and approval rules.
8. `docs/NOTIFICATIONS_SPEC.md` — reminder channels and delivery model.
9. `docs/TESTING_AND_QUALITY.md` — quality gates.
10. `prompts/` — implementation prompts for Antigravity.

## Proposed stack

- Next.js App Router + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase Auth + PostgreSQL + Row Level Security
- Supabase Cron / Queues or equivalent durable scheduler/worker
- Provider-agnostic LLM adapter
- Web Push for the PWA
- Email provider adapter
- WhatsApp Business Platform integration only after provider, opt-in and policy review
- React Native + Expo in a later mobile phase

Verify current package versions and provider documentation at implementation time. Do not hardcode versions from this planning document.

## Initial setup direction

The first implementation phase should create the application shell, design tokens, navigation and responsive dashboard using mock data. Do not connect real AI, notification providers or production credentials until the relevant phase.

## Important

This folder is a planning and agent-instruction package, not a finished application. No cloud services, accounts, credentials or integrations have been configured.
