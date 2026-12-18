# Technical Architecture

## 1. Architectural approach

Start with a modular monolith: one Next.js application with clear domain modules, server-side application services and Supabase as the managed data platform. Avoid microservices until measured scale or operational needs justify them.

The architecture is multi-user-ready from the first migration, while product access remains private during the initial release.

## 2. System context

```mermaid
flowchart TD
    User[User] --> Web[Next.js Web App / PWA]
    Web --> App[Server-side Application Layer]
    App --> Auth[Supabase Auth]
    App --> DB[(Supabase PostgreSQL)]
    App --> AI[AI Provider Adapter]
    App --> Jobs[Job / Queue Layer]
    Jobs --> Notify[Notification Adapters]
    Notify --> Push[Web Push]
    Notify --> Email[Email Provider]
    Notify --> WA[WhatsApp Provider - Later]
    Jobs --> Analysis[Analytics / Review Jobs]
    Analysis --> DB
    Analysis --> AI
```

## 3. Proposed stack

### Web
- Next.js App Router
- TypeScript strict mode
- React
- Tailwind CSS
- shadcn/ui, with components adapted to the product design system
- Recharts for data visualisation
- PWA manifest and service worker for installability and Web Push

Use Server Components for read-heavy pages where appropriate. Use Client Components only for interactive state and browser APIs. Use Route Handlers for API endpoints and webhooks; use Server Actions selectively for user-initiated mutations.

### Backend and persistence
- Supabase PostgreSQL
- Supabase Auth
- Row Level Security on every user-owned table
- Supabase Storage only when file uploads are introduced
- SQL migrations committed to source control
- Supabase Cron and Queues, or an equivalent durable scheduler/worker, for scheduled work

### AI
- Server-side provider adapter interface.
- Structured output validated with a schema library.
- Context assembly service with explicit data allowlist.
- Prompt templates versioned in source control.
- Usage limits, cost tracking and timeouts.
- Persist recommendation metadata and user decisions, not hidden chain-of-thought.

### Notifications
- In-app notification records in PostgreSQL.
- Web Push using service worker and VAPID-compatible server delivery.
- Email adapter.
- WhatsApp adapter only in a later phase after approved provider selection, user opt-in and template/policy review.
- A queue/outbox pattern to avoid losing notifications between database writes and provider sends.

### Future mobile
- React Native + Expo.
- Reuse backend, domain contracts and validation schemas where practical.
- Do not share UI components across web and native unless a real cross-platform design system is deliberately adopted.
- Expo Notifications for native push in the mobile phase.

## 4. Suggested project structure

```text
personal-growth-os/
├── AGENTS.md
├── README.md
├── docs/
├── prompts/
├── public/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   ├── (app)/
│   │   └── api/
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   └── charts/
│   ├── features/
│   │   ├── goals/
│   │   ├── planning/
│   │   ├── habits/
│   │   ├── reviews/
│   │   ├── analytics/
│   │   ├── notifications/
│   │   └── ai-coach/
│   ├── lib/
│   │   ├── auth/
│   │   ├── supabase/
│   │   ├── ai/
│   │   ├── notifications/
│   │   ├── validation/
│   │   └── time/
│   └── styles/
├── supabase/
│   ├── migrations/
│   └── seed/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .env.example
└── package.json
```

## 5. Domain boundaries

- Identity: user profile, preferences, timezone and consent.
- Vision: life domains, visions and goals.
- Execution: milestones, tasks, schedules and time blocks.
- Habits: cadence, occurrences and logs.
- Reflection: daily journal and periodic reviews.
- Insights: metrics, trends and generated summaries.
- AI Coach: context retrieval, analysis, recommendations and approval.
- Notifications: preferences, subscriptions, queue and delivery records.

Each domain owns its validation and application services. Cross-domain operations should go through application services rather than reaching into another domain's internals.

## 6. Data flow rules

### User mutation
UI -> authenticated server endpoint/action -> schema validation -> authorization -> domain service -> database transaction -> audit event -> response.

### AI analysis
Scheduler or user request -> collect permitted metrics -> redact/minimise context -> LLM provider adapter -> validate structured response -> persist insight/recommendation -> notify user if enabled.

### Recommendation acceptance
User approval -> revalidate recommendation and current data -> apply through normal domain service -> persist audit event -> mark recommendation accepted.

AI must never write directly to arbitrary database tables or execute arbitrary SQL.

## 7. Security

- RLS on all user-owned tables.
- Policies verify `auth.uid()` against `user_id`.
- Service-role key only in trusted server environments.
- Validate ownership server-side even when RLS exists.
- Protect webhook endpoints with signature verification.
- Rate-limit authentication, AI and notification endpoints.
- Encrypt transport; rely on managed encryption at rest and consider field-level encryption for particularly sensitive data if threat modelling requires it.
- Do not log journal text, Quran notes, financial details, access tokens or full AI context.
- Store consent and notification opt-in timestamps.
- Implement account export and deletion workflows.
- Keep public registration disabled until launch readiness.

## 8. Time and scheduling

- Store instants as UTC timestamps.
- Store the user's IANA timezone, e.g. `Africa/Lagos`.
- Store recurring schedule rules with local time and timezone, not only a fixed UTC offset.
- Compute next occurrences server-side.
- Handle daylight-saving changes for future users in other timezones.
- Make scheduled job execution idempotent using stable occurrence keys.

## 9. Reliability and observability

- Structured logs with correlation IDs.
- Error monitoring without sensitive payloads.
- Queue retries with exponential backoff and dead-letter handling.
- Provider timeouts and circuit-breaking where justified.
- Notification delivery status tracking.
- AI request usage and cost tracking.
- Health checks and database backup verification.

## 10. Deployment

Initial recommendation: deploy the Next.js app to a supported managed host and use a managed Supabase project. Keep staging and production separate. Use environment-specific secrets. Do not deploy or create paid services without explicit approval.
