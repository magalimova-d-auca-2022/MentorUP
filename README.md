# MentorUp — React prototype

A responsive React website prototype for the DemirBank leadership presentation. It contains sample learning, mentor, team, calendar, rewards, and profile screens. The information and AI replies are demo content; no bank systems or real AI service are connected.

## Run in VS Code

1. Open this `MentorUP` folder in VS Code.
2. Open **Terminal → New Terminal**.
3. Run `npm install` once to install React and Vite.
4. Run `npm run dev`.
5. Open the local address printed in the terminal (usually http://localhost:5173).

Use `npm run build` to create an optimized website bundle in `dist/` when you are ready to share or deploy it.


## Demo notes

- The branch map loads OpenStreetMap tiles and needs an internet connection. Use the official DemirBank locator to confirm branch details before relying on them.
- Video lessons are clearly marked demo previews; replace them with approved training videos.
- The CBS screen is a local simulation and is not connected to a bank system.
- The organization chart contains divisions and departments only; employee names and roles were not invented.

### Personal Diary prototype

Open Personal Diary from the sidebar. Sign out to choose another demonstration account. Assigned roles can be switched from the account menu without changing the employee identity. The diary shows only the current employee’s own entries. Assigned mentors can view shared professional descriptions in the mentee profile. Only the author can edit or delete an entry. Personal notes and drafts are scoped to the selected account. Entries, notes, and drafts persist in this browser's local storage and do not change learning progress or rewards.

This prototype has no authenticated backend. Anyone with access to the browser storage or demo accounts can access the stored data. Before using real employee information, replace local storage and demo switching with server-side authentication, assignment checks, ownership checks, and private storage. Do not enter confidential banking information.

Run the diary checks with `npm test`. They cover shared entry and note permissions, persistence through the storage adapter, and Russian and English rendering for both roles.

### Authentication and workspaces

See [Phase 2 authentication and RBAC](docs/PHASE_2_AUTH_RBAC.md) for demo sign-in, permissions, and production integration requirements.

### Shared account and feedback

See [Phase 3](docs/PHASE_3_SHARED_ACCOUNT.md) for behavior and limitations.

### Mentee workspace

See [Phase 4](docs/PHASE_4_MENTEE_WORKSPACE.md) for the workspace and privacy behavior.

### Mentor workspace

See [Phase 5](docs/PHASE_5_MENTOR_WORKSPACE.md) for preview, assignments and privacy limitations.
