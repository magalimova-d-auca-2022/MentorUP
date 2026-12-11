# Development Roadmap

Priorities are proposed. Confirm architecture/security and content owners before committing dates.

## Phase 0 — Discovery and decisions

- Validate the prototype baseline with HR, branch, retail, IT, security, compliance, and representative employees.
- Confirm identity provider/HRIS, role/job-title distinction, org/branch source, data classification, retention, languages, accessibility standard, map provider, content ownership, and AI vendor policy.
- Reconcile the original bundled prototype with current React behavior; approve which demo interactions are retained or replaced.
- Verify branch names/addresses/coordinates with the current official bank directory. Decide whether CBS simulator is sufficient or a separately approved sandbox is needed.
- Produce signed-off scope and data dictionaries; identify approved product images/content.

## Phase 1 — Platform foundation (P0)

- Set up approved environments, CI/build checks, secrets, monitoring, logging, dependency policy, and code ownership.
- Implement SSO/MFA, employee profile sync, role/attribute authorization, audit, and account lifecycle.
- Establish API/database and migration strategy; seed only approved reference data.
- Deliver employee dashboard/profile with server-backed assignments and safe empty/error states.

## Phase 2 — Learning core (P0)

- Build versioned course/module/lesson/content model and HR authoring/publishing workflow.
- Implement lesson navigation, video/transcript, theory/assets, practical demo, formative activity engine, stop checkpoints, final tests, attempts, retries, and server-side completion.
- Display lesson/module/course/overall progress using agreed formula; support resume and reporting.
- Migrate approved initial modules and existing assets; validate legacy completion mapping before import.

## Phase 3 — Bank orientation (P1)

- Implement branch map with verified directory feed, map provider/attribution, branch details, and admin source/date.
- Implement the supplied organization tree and approved department summaries. Add individual employee drill-down only after privacy/permissions approval.
- Add accessible list/search alternatives and mobile behavior.

## Phase 4 — Corporate culture and course feedback (P1)

- Reconcile and migrate approved shop images/products; provide detail and safe request flow.
- Add 1–5 star ratings and optional feedback, distinct storage/reporting from assessments; add privacy thresholds and HR review workflow.

## Phase 5 — AI Mentor pilot (P2)

- Approve model/vendor, data processing terms, corpus, retention, and guardrails.
- Build AI gateway/RAG with source/version citation and access filtering; add contextual chat and lesson summary.
- Pilot with selected courses/users; evaluate quality, risk, latency, and cost. Expand only after sign-off.

## Phase 6 — UAT, hardening, rollout (P0 before launch)

- Execute functional, security, accessibility, performance, recovery, and role-specific UAT plans.
- Train HR content administrators; publish approved materials; communicate demo/AI limits and support paths.
- Pilot by cohort, monitor completion/support issues, then staged rollout. Provide rollback and incident response.

## Dependencies and risks

- **Identity/HRIS unknown:** role/profile assignment and access cannot be production-safe until source and ownership are chosen.
- **Content ownership unclear:** video quality, policy accuracy, and review cadence need named people and capacity.
- **Branch directory/map provider:** stale/inaccurate contact data and external map uptime/privacy/licensing.
- **AI governance:** hallucination, data leakage, retention, and model jurisdiction; defer AI production until security/legal approval.
- **Assessment logic:** reward and completion bugs can misstate employee progress; enforce server-side idempotency.
- **Legacy demo data:** original bundle has sample employee names/roles and local state; never import these as real employee records.
- **Scope/integration:** CBS, fulfillment, notifications, HRIS, and SSO are not implemented or specified.

## Open questions for management and HR

1. Which language(s) and translations are required at launch?
2. Which identity provider and HR system are authoritative for position, division, branch, manager, and status?
3. Are the supplied division names official, and who approves department descriptions?
4. Which roles can view individual completion scores, and what may managers see?
5. What assessment pass thresholds, retake limits, expiry, and retraining rules apply?
6. Which modules are mandatory by role/branch and who owns each module?
7. Who pays for video production, captions, translations, and annual content review?
8. Is the branch finder feed available for authorized integration; which map vendor is approved?
9. Is AI permitted for internal learning content? Which model, region, retention, and vendor terms?
10. Is a CBS training sandbox available? What tasks can it safely simulate?
11. Does DemirStore use points, budget, procurement, or a request-only process? Who fulfills orders?
12. What rollout scale, availability, browser/mobile support, and recovery objectives are required?
