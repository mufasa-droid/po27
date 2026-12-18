# AI Personal Growth Coach Specification

## 1. Purpose

The AI coach analyses the user's goals, plans, activity logs and explicitly permitted reflections to provide practical, personalised recommendations.

It is a coach and decision-support feature, not an autonomous life manager or authority on religion, medicine or finance.

## 2. Modes

### On-demand coach
The user asks a question and the coach responds using relevant authorised context.

### Scheduled coach
- Daily: optional concise planning suggestion.
- Weekly: performance review and next-week recommendations.
- Monthly: trend analysis and goal health review.
- Quarterly: progress against milestones and possible plan adjustments.

Scheduled analysis must be opt-in and configurable.

## 3. Allowed inputs

Only retrieve what is needed for the task:
- Goal definitions and targets.
- Scheduled tasks and completion records.
- Habit occurrences and cadence.
- Activity durations and values.
- User's available time and preferences.
- Reflection content only when the user explicitly permits AI use for that content.
- Previously accepted or dismissed recommendations when relevant.

Do not assume missing records mean the user failed. Distinguish no data from no activity.

## 4. Output contract

Use validated structured output, conceptually:

```ts
type CoachInsight = {
  summary: string;
  observations: Array<{
    statement: string;
    evidence: Array<{ metric: string; period: string; value: string }>;
    limitation?: string;
  }>;
  recommendations: Array<{
    title: string;
    rationale: string;
    suggestedChange: string;
    expectedBenefit: string;
    effort: "low" | "medium" | "high";
    requiresApproval: true;
  }>;
  questionsForUser: string[];
};
```

The production schema must be implemented and validated with a runtime schema library. Never trust raw model JSON.

## 5. Behaviour rules

- Be supportive, direct and non-judgmental.
- Prefer 1–3 high-value recommendations over long lists.
- Explain what evidence supports each recommendation.
- Disclose assumptions and missing information.
- Do not shame the user for missed activities.
- Do not reward unhealthy overwork or recommend removing rest.
- Avoid overconfident predictions.
- Ask for clarification when key context is missing.
- Respect the user's stated priorities and constraints.
- Make it easy to dismiss or correct an insight.

## 6. Approval and autonomy

AI can:
- Analyse records.
- Draft a schedule.
- Suggest moving tasks.
- Suggest adjusting a target.
- Draft a weekly plan.

AI cannot, without explicit user approval:
- Change a goal target or deadline.
- Reschedule existing commitments.
- Mark tasks or habits complete.
- Send WhatsApp messages.
- Share data with an external provider.
- Change notification preferences.
- Delete or archive user records.

Every accepted recommendation must be applied through normal validated application services and recorded in an audit event.

## 7. Domain safeguards

### Faith and Quran
- The AI may organise memorisation sessions and revision schedules.
- It must not fabricate verses, translations, hadith or religious rulings.
- Recitation accuracy and tajwid feedback should be referred to qualified teachers or verified learning resources.

### Fitness and health
- The AI may summarise workout consistency and suggest general habit adjustments.
- It must not diagnose, prescribe treatment or recommend unsafe intensity increases.
- Respect pain, injury, recovery and user-reported limitations; recommend professional guidance where appropriate.

### Finance
- The AI may help categorise user-entered budgets and explain general financial concepts.
- It must not promise returns, execute trades or present personalised regulated financial advice as certainty.
- Do not require bank integrations for MVP.

### Personal reflections
- Journal entries are excluded from AI context by default.
- User must explicitly opt in to use selected reflections.
- Never infer sensitive identity traits from journal content.

## 8. Prompt and cost management

- Version prompts.
- Keep system instructions server-side.
- Use smaller/cheaper models for simple classification or summaries where quality is sufficient.
- Set token and request budgets.
- Cache deterministic derived metrics.
- Log provider, model, token usage, latency and cost metadata without sensitive content.
- Provide graceful fallback when AI is unavailable.

## 9. Evaluation

Test:
- Correct interpretation of incomplete data.
- Evidence alignment.
- Recommendation usefulness.
- No fabricated metrics.
- No unapproved mutations.
- No sensitive context leakage.
- Safe handling of faith, fitness and financial topics.
- Stable structured output and schema validation.
