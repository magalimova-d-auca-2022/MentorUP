# Phase 3 — Shared account and feedback

The header is shared across all five roles. Its Personal Account dropdown opens My Profile, My Statistics, Help and Feedback, and Log Out. The sidebar identity is informational. Assigned-role switching remains in My Profile.

## Data and behavior

- Employment fields are read-only demo directory data. Fabrica is the planned source and is not connected. Interface language is an editable, per-employee preference.
- Statistics use available local learning, diary, review and reward data. Fields without a tracked source, including completed mentorship assignment status, separate onboarding status, draft courses and published-material update dates, are shown as unavailable.
- Demo rewards retain the existing 120-point opening balance and 50 points per completion after the first. DemirStore demo checkout deducts points and records the order. The ledger is shared across an employee’s assigned roles.
- Platform feedback and mentorship questionnaires go to the Quality Control inbox. Only Quality Control can review that inbox. Mentorship questionnaires recur seven days after first activation or submission. Reminders appear while the app is open.

## Limitations

This is a frontend-only prototype. Feedback, preferences, rewards, and learning data are stored in the browser. There is no Fabrica integration, server delivery, background notification service, or production authorization. Production requires bank-managed identity, server-side access controls, durable storage and scheduling, and an approved feedback handling process. Do not enter confidential information.
