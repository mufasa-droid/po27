# Product Requirements Document

## 1. Product summary

**Working name:** Personal Growth OS  
**Category:** Personal development planning and accountability platform  
**Initial audience:** One private user  
**Future audience:** Potential public multi-user product  
**Primary platform:** Responsive web app / installable PWA  
**Future platform:** iOS and Android

### Product mission

Help a person translate long-term ambitions into realistic daily actions, follow through consistently, understand their progress and make evidence-informed adjustments.

### Core promise

Plan deliberately. Act consistently. Understand progress. Improve intelligently.

## 2. Problem statement

Personal goals are scattered across notes, calendars, habit trackers and separate learning tools. Users often struggle to translate long-term goals into practical schedules, sustain consistency, recognise patterns and know what to change when they fall behind.

Personal Growth OS provides one coherent system for goals, tasks, habits, schedules, reviews, analytics and AI-assisted recommendations.

## 3. Product principles

1. Evidence over assumptions: analysis must use recorded data and disclose gaps.
2. Consistency over perfection: missed days are information, not moral failure.
3. Human agency: the user owns goals and approves meaningful changes.
4. Calm productivity: avoid shame, manipulative streaks and notification overload.
5. Progressive complexity: start useful and simple; reveal advanced capabilities when needed.
6. Privacy by design: personal, financial, faith-related and journal data are private.
7. Sustainable planning: the system must respect rest, capacity and competing commitments.

## 4. Initial user and programme

The first account is private and used to manage Vision 2027.

### Vision 2027 goal domains

- Spiritual: memorise Al-Mulk, Yasin, Al-Waqi'ah, Ar-Rahman and Al-Kahf; revision is part of the goal.
- Reading: complete 20 books and record notes/lessons.
- General knowledge: explore at least two subjects monthly and document learning.
- Language: learn beginner Mandarin, aiming for approximately 500 useful words and a simple conversation.
- Technical: learn Go, study 3–5 hours weekly and complete two practical projects.
- Fitness: home-based training, begin with three sessions weekly and progress toward four; target generally fit, strong and healthy.
- Communication: practise public speaking three times weekly, deliver four formal presentations and pursue speaking opportunities.
- Financial: improve income stability, spending awareness, savings habits and financial literacy. No fixed savings target until a baseline is known.
- Character: confidence, care, emotional intelligence, intentional living, discipline and self-care.

These are initial programme records, not hardcoded product rules. Users must be able to create, edit, archive and replace goals.

## 5. Primary user journeys

### Journey A — Onboarding
1. Create account / sign in.
2. Set name or preferred display name, timezone and week-start preference.
3. Choose or create a life vision.
4. Add life domains and goals.
5. Convert goals into milestones and recurring actions.
6. Set realistic weekly capacity and preferred planning times.
7. Configure notification preferences and grant permissions voluntarily.

### Journey B — Daily planning
1. Open Today dashboard.
2. Review calendar, due tasks, habits and available time.
3. See AI-suggested plan with rationale and confidence/limitations.
4. Accept, edit or dismiss suggestions.
5. Complete tasks and record actual duration or notes.
6. Complete an evening reflection.

### Journey C — Goal management
1. Create a goal with outcome, reason, target date and measurable criteria.
2. Break it into milestones.
3. Add tasks/habits linked to milestones.
4. Track progress using the correct metric.
5. Review and adjust with an audit trail.

### Journey D — Weekly review
1. Review planned vs completed activities.
2. See trends, blockers and missed commitments.
3. Add a reflection.
4. Receive a small number of actionable recommendations.
5. Approve any changes to next week's plan.

### Journey E — AI coach
1. User asks a question or opens a scheduled insight.
2. System retrieves only relevant, permission-appropriate context.
3. AI returns validated structured analysis and recommendations.
4. UI shows supporting evidence, assumptions and confidence/limitations.
5. User accepts, edits or dismisses recommendations.
6. Accepted changes are applied through normal validated application services.

## 6. MVP scope

### Must have
- Authentication and private account
- Responsive application shell
- Life domains and SMART goals
- Milestones and tasks
- Recurring habits and routines
- Daily and weekly planner
- Manual completion and notes
- Basic dashboard and progress analytics
- Daily/weekly reflection
- Reminder preferences and in-app notification centre
- Timezone-aware scheduling
- Export of user data

### Should have after core MVP
- Web Push
- Email reminders
- AI weekly analysis
- AI recommendations with approval workflow
- Book log and reading notes
- Learning session log
- Workout log
- Public speaking practice/presentation log
- Financial overview with optional private records

### Later
- WhatsApp notifications
- Native iOS and Android apps
- Multi-user public onboarding
- Shared accountability or coaching features
- Integrations with calendar, health/fitness or learning providers
- Advanced AI planning and adaptive recommendations

## 7. Explicit non-goals for MVP

- Social network or public community
- Financial advice, investment execution or bank account aggregation
- Medical diagnosis, nutrition prescriptions or injury rehabilitation
- Quranic or religious authority; AI must not invent religious rulings or replace qualified teachers
- Fully autonomous AI scheduling
- Complex gamification, leaderboards or public streak comparisons
- Public launch before privacy, security and operational readiness

## 8. Functional requirements

### Goals
- Create, view, edit, pause, complete and archive goals.
- Store goal title, description, domain, start/end dates, status, metric type, target, unit and review cadence.
- Support SMART-specificity prompts without forcing every goal into a rigid template.
- Link milestones, habits and tasks to goals.
- Record baseline and target values where appropriate.

### Tasks and planning
- Create one-off and recurring tasks.
- Set due date, start time, estimated duration, priority and linked goal.
- Support unscheduled tasks and a backlog.
- Support rescheduling with an audit event.
- Avoid double-booking time blocks.
- Provide a realistic daily capacity view.

### Habits
- Support daily, selected weekdays, weekly target and custom cadence.
- Track complete, partial, skipped and not applicable.
- Do not treat skipped/rest days as failure when cadence allows rest.
- Calculate consistency using eligible scheduled occurrences, not all calendar days.

### Reviews and journal
- Daily reflection, weekly review and monthly review.
- Journal entries private by default.
- Allow user to exclude journal content from AI context.
- Provide export and deletion controls.

### Analytics
- Show actual vs planned activity.
- Show goal milestone progress.
- Show habit consistency with transparent denominator.
- Show trends over time.
- Distinguish user-entered values from calculated values.
- Never manufacture missing data.

### AI
- Analyse only relevant, authorised data.
- Explain the evidence behind observations.
- State uncertainty and missing data.
- Offer a small number of practical recommendations.
- Require explicit approval for schedule or goal changes.
- Record accepted/dismissed recommendations and outcomes.

### Notifications
- In-app notification centre first.
- User-configurable reminders and quiet hours.
- Web Push and email as optional channels.
- WhatsApp is optional and deferred until opt-in, provider and policy requirements are confirmed.
- Respect timezone and daylight-saving transitions.
- Prevent duplicate sends.

## 9. Non-functional requirements

- Secure by default and private by default.
- Responsive from mobile-width screens upward.
- Accessible keyboard and screen-reader interactions.
- Fast perceived performance; paginate or lazy-load long histories.
- Reliable background processing with retries and idempotency.
- Observability without logging sensitive content.
- Database migrations and automated tests.
- Provider-agnostic integrations.
- Clear data export and account deletion process.

## 10. MVP acceptance criteria

MVP is acceptable when:
1. A user can securely sign in and only access their own records.
2. A user can create a goal, milestone, task and habit.
3. A user can plan a day and record completion.
4. A user can review weekly progress using real persisted data.
5. Habit metrics correctly account for scheduled frequency.
6. All date/time behaviour respects the user's timezone.
7. User can configure and disable reminders.
8. No AI or notification secret is exposed client-side.
9. Core workflows have automated tests.
10. User data can be exported.
