# Testing and Quality Strategy

## Required checks
- ESLint
- TypeScript typecheck
- Unit tests
- Integration tests
- End-to-end tests for critical flows
- Production build
- Accessibility checks on core screens

## Critical test areas

### Authorization and privacy
- User A cannot read, update or delete User B's data.
- Anonymous requests cannot access private records.
- Service-role credentials never enter client bundles.
- Journal content is not sent to AI unless explicitly permitted.

### Goals and planning
- Goal dates and values validate correctly.
- Completed milestones affect progress consistently.
- Rescheduling creates correct audit history.
- Timezone and daylight-saving boundaries are handled.

### Habits
- Only scheduled occurrences count in adherence denominator.
- Skipped/rest/non-applicable states are handled correctly.
- Duplicate scheduled job execution does not duplicate occurrences.

### AI
- Invalid structured output is rejected.
- Missing records are not interpreted as failure.
- Recommendations cite actual evidence.
- AI cannot perform unapproved mutations.
- Sensitive context is excluded unless allowed.
- Domain safety tests cover religion, fitness and finance.

### Notifications
- Quiet hours are respected.
- Opted-out channels are not used.
- Duplicate delivery is prevented.
- Transient failures retry safely.
- Expired push subscriptions are handled.

## Definition of done

A feature is done only when:
- Acceptance criteria pass.
- Loading, empty, error and success states exist.
- Responsive and accessible behaviour is checked.
- Authorization and validation are implemented.
- Tests are added at the appropriate level.
- Documentation is updated.
- No placeholder is represented as working functionality.
