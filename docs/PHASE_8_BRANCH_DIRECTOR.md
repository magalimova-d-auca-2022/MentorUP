# Branch Director workspace

The director workspace uses the existing application shell, shared employee directory, learning state, mentorship assignments and DemirStore catalog.

- The dashboard summarizes the authorized branch and shows first-seen Fabrica demo records, mentor capacity and recent assignment changes.
- Employees and the branch map are scoped to the director's branch. Assignment checks also enforce branch scope, same-branch mentors and a maximum of two mentees per mentor.
- New assignments select a published onboarding program and start date. Reassignments require a reason and preserve the existing program, start date and learning records. Assignment changes are recorded in a local audit history.
- Feedback schedules are initialized for the new relationship. Shared journal records and private notes are left untouched.
- Store availability, inventory and fulfillment are scoped to the branch. Personal redemption remains available in the header.

## Prototype boundaries

Fabrica is represented by a synthetic feed in `src/data/fabricaDirectory.js`. No Fabrica API, corporate identity service or server database is connected. The demo's first-seen notifications and all changes are stored in browser localStorage. The demo account picker can open synthetic mentor and mentee profiles after assignment.

Production deployment requires an approved Fabrica synchronization adapter, server-side identity and authorization, durable transactional assignment and audit storage, concurrency protection for mentor capacity and inventory, and protected feedback scheduling. Client-side guards and browser storage are not a security boundary.
