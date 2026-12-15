# Phase 7 — Quality Control

The Quality Control workspace includes a nationwide dashboard, filtered mentorship monitoring, branch links, feedback administration, bonus allocations, store management and CSV reports. Statistics use the existing employee, onboarding, learning and feedback records.

## Privacy and permissions

- Quality Control sees professional journal entries only when the author explicitly selects the sharing option. Existing entries remain private by default. Personal notes, drafts and supplementary private notes are excluded.
- Feedback responses and follow-up notes are available to Quality Control. Reports omit response text and confidential notes.
- Bonus allocations record the administrator, recipient, amount, reason, timestamp and transaction ID. Self-awards and conflicting retries are rejected.
- Store management is shared with HR and branch directors. Directors can change availability for their branch. HR and Quality Control can manage global prices and availability.
- Quality Control cannot edit training content, learning plans, official results or learning progress.

## Prototype limits

The application uses demo identities and browser storage. Authorization checks, audit records and retry protection are implemented in the client for demonstration. Production deployment requires authenticated server-side authorization, private data isolation, durable transactional storage with unique idempotency keys, audit logging and a real scheduling service. Synthetic onboarding dates and questionnaire schedules are initialized only when missing.
