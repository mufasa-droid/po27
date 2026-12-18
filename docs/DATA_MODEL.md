# Initial Data Model

This is a conceptual starting schema. Review and refine it before writing production migrations. All user-owned records include `user_id` and must have RLS.

## Core entities

### profiles
- id UUID PK, references auth.users
- display_name
- timezone (IANA name; initial default may be Africa/Lagos but must be editable)
- locale
- week_starts_on
- created_at, updated_at

### user_preferences
- user_id PK/FK
- planning_day_start
- planning_day_end
- quiet_hours_start / quiet_hours_end
- preferred_reminder_channels JSONB
- ai_enabled
- ai_context_preferences JSONB
- created_at, updated_at

### life_domains
- id UUID PK
- user_id
- name
- description
- colour_token (semantic token, not arbitrary UI styling)
- sort_order
- archived_at
- created_at, updated_at

### visions
- id UUID PK
- user_id
- title
- statement
- start_date
- target_date
- status
- created_at, updated_at

### goals
- id UUID PK
- user_id
- domain_id FK
- vision_id FK nullable
- title, description, motivation
- specific_outcome
- metric_type (boolean, count, duration, quantity, milestone, qualitative)
- target_value numeric nullable
- current_value numeric nullable
- unit nullable
- baseline_value numeric nullable
- start_date, target_date
- status (draft, active, paused, completed, archived)
- review_cadence
- created_at, updated_at

### milestones
- id UUID PK
- user_id
- goal_id FK
- title, description
- due_date
- status
- sort_order
- completed_at
- created_at, updated_at

### tasks
- id UUID PK
- user_id
- goal_id FK nullable
- milestone_id FK nullable
- title, description
- status (inbox, planned, in_progress, completed, cancelled)
- priority
- estimated_minutes
- scheduled_start_at / scheduled_end_at nullable
- due_at nullable
- recurrence_rule nullable
- completed_at nullable
- created_at, updated_at

### habits
- id UUID PK
- user_id
- goal_id FK nullable
- title, description
- cadence_type (daily, selected_days, times_per_week, custom)
- cadence_config JSONB
- target_per_period
- unit
- active_from, active_until
- created_at, updated_at

### habit_occurrences
- id UUID PK
- user_id
- habit_id FK
- scheduled_for (local date or occurrence identifier)
- status (completed, partial, skipped, not_applicable)
- value numeric nullable
- note nullable
- completed_at nullable
- unique(habit_id, scheduled_for)

### activity_logs
- id UUID PK
- user_id
- goal_id FK nullable
- task_id FK nullable
- activity_type
- started_at nullable
- ended_at nullable
- duration_minutes nullable
- quantity numeric nullable
- unit nullable
- notes nullable
- created_at

### reflections
- id UUID PK
- user_id
- reflection_type (daily, weekly, monthly, quarterly, freeform)
- period_start, period_end
- content
- mood nullable
- energy nullable
- ai_context_allowed boolean default false
- created_at, updated_at

### recommendations
- id UUID PK
- user_id
- category
- title, explanation
- evidence JSONB
- assumptions JSONB
- confidence_label
- proposed_action JSONB
- status (pending, accepted, dismissed, expired)
- model_provider, model_name, prompt_version
- created_at, decided_at

### recommendation_events
- id UUID PK
- user_id
- recommendation_id FK
- event_type
- event_payload JSONB
- created_at

### notification_preferences
- id UUID PK
- user_id
- channel (in_app, web_push, email, whatsapp)
- enabled
- destination_reference nullable
- quiet_hours_config JSONB
- consented_at nullable
- created_at, updated_at

### push_subscriptions
- id UUID PK
- user_id
- endpoint encrypted or securely stored
- p256dh_key
- auth_key
- user_agent nullable
- created_at, last_used_at
- revoked_at nullable

### notifications
- id UUID PK
- user_id
- type
- title, body
- payload JSONB
- scheduled_at
- sent_at nullable
- read_at nullable
- status (pending, queued, sent, failed, cancelled)
- deduplication_key unique
- created_at

### notification_deliveries
- id UUID PK
- user_id
- notification_id FK
- channel
- provider_message_id nullable
- status
- attempt_count
- last_error_code nullable (no secrets or message content)
- sent_at nullable
- created_at, updated_at

### audit_events
- id UUID PK
- user_id
- actor_type (user, system, ai_approved_action)
- action
- entity_type
- entity_id
- metadata JSONB (redacted)
- created_at

## Design constraints

- Add foreign keys and indexes based on access patterns.
- Use `ON DELETE` behaviour deliberately; avoid accidental cascading loss.
- Add check constraints for valid statuses and date ranges.
- Add unique constraints for recurring habit occurrences and notification deduplication.
- RLS must be enabled on every user-owned table.
- Avoid storing sensitive provider tokens in plain text.
- Do not store full LLM prompts or private journal content in generic logs.
- Consider a separate append-only audit model for sensitive operations.
- Add migrations incrementally and test RLS with at least two distinct users before public launch.
