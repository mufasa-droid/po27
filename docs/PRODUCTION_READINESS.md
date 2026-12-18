# Production Readiness Checklist

- [x] **Row Level Security**: `FORCE ROW LEVEL SECURITY` and `auth.uid()` isolation policies verified across all user-owned tables via `npm.cmd run test:rls`.
- [x] **Private-only registration**: Public sign-in only on `/login`, gated by `ALLOWED_USER_EMAILS` and Supabase Auth signup disablement.
- [x] **Server-only secrets**: `SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `AI_API_KEY`, and `VAPID`/`EMAIL` keys guarded behind `server-only` modules.
- [x] **HTTP Security Headers**: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy` configured in `next.config.ts`.
- [x] **Structured, redacted logging**: `src/lib/logging/logger.ts` redacts tokens, keys, endpoints, and journal content.
- [x] **PWA & Offline**: `src/app/manifest.ts`, `public/icon.svg`, `public/sw.js`, and `public/offline.html` configured.
- [x] **Accessibility**: Semantic landmarks, skip-to-content link, visible `:focus-visible` rings, keyboard-dismissible drawers/panels, and `prefers-reduced-motion` support.
- [x] **Data Export & Deletion**: Full JSON export (`/api/export`) and confirmation-gated account deletion (`deleteAccountAction`) implemented.
- [ ] **External Hosting & Providers**: Deferred until explicit user approval to deploy publicly or enable paid/external notification & AI credentials.
