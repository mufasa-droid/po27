# Phase 7 Prompt — Notifications

Implement notification delivery according to `docs/NOTIFICATIONS_SPEC.md`.

Start with Web Push and email only after explicit provider and credential approval. Build provider adapters, consent/preferences, quiet hours, deduplication, retries, delivery logs and unsubscribe/revoke flows.

WhatsApp remains out of scope unless the user separately approves a provider and policy review. Never send real messages during development without explicit approval. Test opt-out, duplicate jobs, quiet hours, transient failures and expired subscriptions.
