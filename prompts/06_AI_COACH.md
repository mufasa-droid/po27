# Phase 6 Prompt — AI Personal Growth Coach

Read `docs/AI_COACH_SPEC.md` carefully.

Implement:
- Provider-agnostic server-side LLM adapter.
- Runtime-validated structured output.
- Context retrieval with explicit allowlists.
- On-demand coach.
- Weekly analysis.
- Evidence-backed recommendations.
- Accept/edit/dismiss workflow.
- Prompt version and usage metadata.
- Cost/rate limits and graceful failure.

The AI must not have direct arbitrary database write access. All accepted changes go through normal application services after explicit user approval. Journal content is excluded unless explicitly permitted. Add safety tests for faith, fitness, finance, privacy and unapproved actions.

Do not select a paid provider or create API credentials without user approval. Use a mock provider for development until credentials are approved.
