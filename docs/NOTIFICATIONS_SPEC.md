# Notifications and Reminders Specification

## 1. Channels

### MVP
- In-app notification centre.
- Reminder scheduling and delivery records.

### Next
- Web Push for installed/eligible web browsers.
- Email reminders.

### Later
- WhatsApp Business messaging, only after provider choice, opt-in, template and policy requirements are reviewed.

## 2. User control

- Each channel is opt-in and independently configurable.
- Ask permission at the moment it provides value; do not request push permission immediately on first page load.
- User can set quiet hours and timezone.
- User can pause reminders globally or by category.
- Provide unsubscribe/disable controls.
- Avoid repeated reminders for the same event.

## 3. Reminder types

- Scheduled task.
- Habit occurrence.
- Goal or milestone deadline.
- Daily planning prompt.
- Evening reflection prompt.
- Weekly review.
- Monthly review.
- AI insight available.

## 4. Delivery architecture

1. Domain event or schedule creates a notification intent.
2. Persist intent and deduplication key.
3. Queue a delivery job.
4. Worker checks user preference, consent, timezone and quiet hours.
5. Send through channel adapter.
6. Persist delivery result and provider reference.
7. Retry transient errors with backoff.
8. Move exhausted jobs to a dead-letter state for inspection.

Use an outbox/queue pattern so a successful database transaction cannot silently lose its notification.

## 5. Channel-specific notes

### Web Push
- Requires HTTPS in production and a service worker.
- Store subscription endpoint and keys securely.
- Treat endpoint as a secret capability URL.
- Handle expired/revoked subscriptions.
- Request permission only after a clear user action.

### Email
- Use a provider adapter.
- Verify sender domain and configure SPF/DKIM/DMARC before production.
- Respect unsubscribe and transactional-message rules.
- Keep message content minimal and avoid sensitive journal or financial details.

### WhatsApp
- Not part of MVP.
- Use an approved WhatsApp Business provider/API.
- Obtain explicit opt-in and follow current template, session and messaging policies.
- Never use personal WhatsApp automation or unofficial scraping tools.
- Keep phone number optional and protected.

## 6. Reliability requirements

- Idempotency key for each user + reminder occurrence + channel.
- Retry transient provider errors.
- Do not retry permanent invalid-recipient errors indefinitely.
- Track queued, sent, delivered if provider supports it, failed and cancelled separately.
- Never claim a notification was delivered when only queued.
