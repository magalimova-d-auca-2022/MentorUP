# AI Mentor Specification

## Current state

The original bundle has an AI tab with an `asked` flag and a fixed demonstration response. Current React shows a prompt/suggestion UI and reveals a static demo response after submit. No model, API, retrieval store, prompt policy, persistence, or lesson context is configured. The present UI is not an operational AI assistant.

## Purpose and limits

AI Mentor is a learning companion for explaining lesson concepts, bank terminology, examples, incorrect answers, recommended materials, and assessment preparation. It is not an authoritative policy source, customer-service decision engine, or substitute for an employee's manager/SME. It must not access CBS or customer records.

## Interface and interactions

- Persistent entry from navigation; contextual entry from each lesson.
- Lesson-specific button exactly labeled **Summarize this Lesson with AI**.
- Chat view shows current course/module/lesson context, suggested prompts, message history for the session, source references, helpfulness feedback, and link to relevant lesson section.
- Summary format: Main idea; Key concepts; Important terminology; Important points to remember; Practical takeaways. Provide copy/close and link back to lesson.
- For incorrect answers, explain the underlying concept and point to remediation. Do not reveal restricted answer keys before attempt rules allow.
- Provide a safe unavailable state, report issue/escalate action, and clear AI-generated label. AI output never changes completion, score, or course rating.

## Request flow

1. Authenticated client sends prompt plus course/module/lesson/version identifiers and permitted role context.
2. Backend authorizes identifiers and retrieves only approved, current course/policy chunks visible to that employee.
3. AI gateway applies system constraints, redacts/blocks sensitive values, invokes bank-approved model, and requires grounded citations where possible.
4. Response is checked for policy/format, returned with sources, uncertainty/fallback, and request ID.
5. Log minimal metadata and approved retention data; do not store full prompts by default until privacy/security approval.

## Technical and safety requirements

- RAG corpus is versioned and sourced from approved learning content; stale/withdrawn content is excluded.
- Retrieval respects course role, division/branch scope, language, and content classification.
- Do not include names, account numbers, card data, customer transactions, credentials, or unneeded employment data. Add prompt injection and data exfiltration defenses.
- Use bank-approved model/vendor, region, no-training/data-retention settings, and security review; define latency/rate limits, cost monitoring, outage behavior, and audit.
- Show citations/title/version/date; if no grounded source is found, say so and direct to approved human support.
- Evaluate answer accuracy, harmful hallucinations, multilingual coverage, access-control leaks, prompt-injection resistance, fairness, and user usefulness before rollout and continuously after.
- Keep AI conversations separate from grades, ratings, and manager performance reports. Define privacy notice, opt-out, retention/deletion, and admin access.

## Summary acceptance criteria

For a published lesson, clicking the summary action returns a concise structured response containing all five required parts, cites the lesson/source version, reflects the current lesson, contains no invented procedure, handles missing content safely, and does not change learning progress. Logging and retention match approved policy.
