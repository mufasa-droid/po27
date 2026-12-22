# Production Readiness Checklist

- [x] **Row Level Security**: `FORCE ROW LEVEL SECURITY` and `auth.uid()` isolation policies verified across all user-owned tables via `npm.cmd run test:rls`.
- [x] **Private-only registration**: Public sign-in only on `/login`, gated by `ALLOWED_USER_EMAILS` and Supabase Auth signup disablement.
- [x] **Server-only secrets**: `SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `AI_API_KEY`, and `VAPID`/`EMAIL` keys guarded behind `server-only` modules.
- [x] **HTTP Security Headers**: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy` configured in `next.config.ts`.
- [ ] **CSP & HSTS Headers**: Add `Content-Security-Policy` and `Strict-Transport-Security` before public deployment.
- [x] **Structured, redacted logging**: `src/lib/logging/logger.ts` redacts tokens, keys, endpoints, and journal content (external error-monitoring sink deferred).
- [x] **PWA & Offline**: `src/app/manifest.ts`, `public/icon.svg`, `public/sw.js` (same-origin click validation + cache cleanup), `public/offline.html`, and production registration in `src/app/layout.tsx` configured.
- [x] **Accessibility**: Semantic landmarks, skip-to-content link, visible `:focus-visible` rings, keyboard-dismissible drawers/panels, and `prefers-reduced-motion` support.
- [x] **Account Deletion**: Confirmation-gated account deletion (`deleteAccountAction`) deletes the auth user before signing out.
- [x] **Full JSON Export**: `/api/export` exports Phase 2–7 tables (omitting push keys/endpoints) and fails fast on query errors instead of returning silently truncated data.
- [ ] **Live Notification Delivery & Scheduler**: Web Push and Email currently use dry-run adapters (`src/features/notifications/delivery.ts`), and no cron/worker is running to dispatch due reminders automatically.
- [ ] **External Hosting & Providers**: Deferred until explicit user approval to deploy publicly or enable paid/external notification & AI credentials.
