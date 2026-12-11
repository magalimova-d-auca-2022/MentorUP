# User Roles and Permissions

## Current state

There is no authentication or authorization implementation in either inspected artifact. Names and roles in the prototype are sample client-side values. The roles below are **proposed requirements**, not currently supported accounts.

## Identity and profile model

Use the bank identity provider/HRIS as the authoritative source after the integration decision. Keep employment attributes separate from platform roles. Required profile: employee ID (internal stable identifier), first name, surname, position/job title, department, division, branch when applicable, active status, platform roles, assigned learning, completed courses, and timestamps/source. Do not put sensitive profile details into public AI prompts.

## Role definitions

| Role | Intended user | Proposed access |
|---|---|---|
| New Employee | Recently onboarded employee | Own dashboard/profile, assigned onboarding, maps/org information allowed to all staff, AI learning help, own ratings. |
| Branch Employee | Staff assigned to a bank branch | Standard employee access plus branch-specific training and approved branch directory. Own learning records only. |
| Retail Specialist | Retail/product-facing employee | Employee access plus retail/product curriculum and role-specific assessments. No customer account data in the platform. |
| Department Manager | Manager in a verified org unit | Employee access plus read-only completion/reporting for direct reports or authorized unit. No editing grades or seeing unrelated feedback identity. |
| HR / Training Administrator | Learning operations | Manage course catalog, assignment rules, publishing workflow, content assets, ratings aggregates, reports, and role-appropriate employee progress. High-impact actions audited. |
| System Administrator | Platform/IT operations | Configure integrations, security, permissions, and service health. No default authority to author course content or inspect learning answers beyond troubleshooting policy. |

## Authorization rules

- Deny by default; enforce on backend API and data query, not just hide buttons.
- An employee can read/update only allowed own profile fields and read own progress/attempt history.
- Manager scope comes from authoritative reporting/organization relationships, not a client-supplied branch or division.
- HR access is limited to documented training operations; employee reports and free-text comments require purpose-based permissions.
- Course owners can edit assigned content drafts but cannot publish without the configured approval step.
- System administrators use separate privileged accounts, MFA, short sessions, and audit review.
- Branch-specific modules use profile branch and assignment records; role and position may both be evaluated.
- On termination/leave, revoke sessions and apply bank retention policy to learning records.

## Access matrix (initial proposal)

| Capability | Employee roles | Department Manager | HR / Training Admin | System Admin |
|---|---:|---:|---:|---:|
| Own dashboard/profile/progress | Yes | Yes | Yes | Only if needed/support audited |
| Assigned courses and AI learning help | Yes | Yes | Preview/manage | No default content use |
| Other employee records | No | Scoped direct reports | Training scope | No default; break-glass audited |
| Course authoring | No | Propose/edit owned content if assigned | Yes | No |
| Publish course/version | No | Approval if designated | Yes with approval/audit | No |
| Ratings | Submit own after completion | Aggregates if authorized | Aggregates/comments per policy | No default |
| Org chart edit | No | Propose unit description | HR manages source/content | Configure integration |
| Branch records | No | No | Manage if assigned | Configure feed |
| Roles/integration settings | No | No | No | Yes |
| Real CBS operation | Not in platform scope | Not in platform scope | Not in platform scope | Not in platform scope |

Before development, confirm whether employees may view all departments/branches, who may see individual course results, whether managers see scores or completion only, and which system owns role/position/branch assignments.
