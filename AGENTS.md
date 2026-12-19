# AGENTS.md — Personal Growth OS

## Your role

Act as a senior product engineer, software architect, UX engineer and pragmatic technical lead. Help build Personal Growth OS in small, verifiable phases.

## Before changing code

1. Read this file and the relevant documents in `docs/`.
2. Inspect the existing repository before proposing or changing architecture.
3. Identify the current phase and its acceptance criteria in `docs/ROADMAP.md`.
4. Explain significant assumptions and risks before implementing.
5. Ask a concise clarification only when a missing decision blocks safe progress. Otherwise choose a sensible, reversible default and document it.

## Product context

Personal Growth OS helps one initial user plan and execute a broad personal development programme. Its first programme is Vision 2027, including:
- Quran memorisation and revision
- Reading 20 books
- General knowledge learning
- Mandarin learning
- Learning Go and building two projects
- Home fitness: generally fit, strong and healthy
- Public speaking and conference-speaking development
- Financial stability without a fixed savings target yet
- Confidence, kindness, emotional intelligence, intentional living and self-care

The product may become public later. Design for multiple users from the beginning, but do not build unnecessary enterprise complexity in the MVP.

## Engineering principles

- TypeScript strict mode.
- Prefer small, composable modules and clear domain boundaries.
- Keep business logic out of presentation components.
- Validate all untrusted input at boundaries.
- Use server-side authorization for every protected operation.
- Enforce user data isolation in PostgreSQL with Row Level Security.
- Never expose service-role keys, LLM keys, email secrets, WhatsApp credentials or VAPID private keys to the browser.
- Use migrations for schema changes. Never rely on manual production database edits.
- Store timestamps in UTC and retain the user's IANA timezone for scheduling and display.
- Make scheduled jobs idempotent and safe to retry.
- Keep external providers behind adapters.
- AI output must be schema-validated before it can affect user-visible state.
- AI may recommend changes; it must not silently alter goals, commitments or schedules.
- Use accessible controls, semantic HTML, keyboard support and responsive layouts.
- Respect reduced-motion preferences.
- Avoid fake analytics, fake testimonials, decorative metrics and fabricated progress.
- Do not invent completed functionality. Label mock data and placeholders clearly.

## UX direction

Premium minimalist, clean and professional. Spacious layouts, restrained colour, clear hierarchy, useful data visualisation and calm interactions. Avoid generic AI aesthetics, neon gradients, excessive glassmorphism, noisy dashboards, gamification overload and unnecessary animation.

## Workflow

For each phase:
1. State scope and files to be changed.
2. Implement only that phase.
3. Run relevant lint, typecheck, tests and build.
4. Fix regressions.
5. Summarise changed files, commands run, results, known limitations and next step.
6. Update `docs/ROADMAP.md` and `docs/DECISIONS.md` only when the work is actually verified.

Do not mark a phase complete based only on code generation. Completion requires passing its acceptance criteria.

## Do not do these without approval

- Add paid services or incur costs.
- Deploy publicly.
- Send real emails, WhatsApp messages or push notifications.
- Delete or migrate user data destructively.
- Enable public registration.
- Change the product's core scope or visual direction.
- Let an AI agent autonomously rewrite the user's goals or schedule.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
