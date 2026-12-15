import { validateSession } from './auth.js';
import { ROLE, employeeForId, visibleEmployees } from './workspaces.js';
import { employeeRecords, findAssignedMentor, findAssignedMentees } from './employeeDirectory.js';
import { assignmentHistory } from './mentorshipAssignments.js';
import { readOnboardingRecords, onboardingPrograms, addDays } from './menteeWorkspace.js';
import { effectiveLearningModules } from './learningState.js';
import { trainingModules } from './learningModules.js';

const SYNC_KEY = 'mentorup-demo-fabrica-sync-v1';
export function directorEmployees(session) {
  const valid = validateSession(session);
  if (valid?.role !== ROLE.DIRECTOR) return [];
  return visibleEmployees(valid).filter(p => !p.workspaceRole).map(p => ({
    id: p.id, firstName: p.firstName, lastName: p.lastName, position: p.position,
    department: p.department, branch: p.branch, region: p.region, avatar: p.avatar,
    employmentStartDate: p.employmentStartDate || null, mentorshipStatus: p.mentorshipStatus,
    mentorId: p.mentorId, isPlaceholder: p.isPlaceholder,
  }));
}
function readSync(storage) {
  try { return JSON.parse(storage.getItem(SYNC_KEY) || '{}') || {}; } catch { return {}; }
}
// The feed is already represented in the shared directory. Record first-seen
// notifications without creating duplicate employee profiles.
export function syncFabricaBranch(session, storage, now = new Date()) {
  const valid = validateSession(session);
  if (valid?.role !== ROLE.DIRECTOR) return false;
  const data = readSync(storage);
  const incoming = visibleEmployees(valid).filter(p => p.source === 'fabrica-demo');
  let changed = false;
  for (const p of incoming) if (!data[p.id]) {
    data[p.id] = { employeeId: p.id, branch: p.branch, date: now.toISOString() }; changed = true;
  }
  if (!changed) return false;
  try { storage.setItem(SYNC_KEY, JSON.stringify(data)); return true; } catch { return false; }
}
export function directorWorkspace(session, state, storage) {
  const valid = validateSession(session);
  if (valid?.role !== ROLE.DIRECTOR) return null;
  const people = directorEmployees(valid);
  const ids = new Set(people.map(p => p.id));
  const onboarding = readOnboardingRecords(storage);
  const mentors = people.filter(p => p.mentorshipStatus === 'mentor').map(p => ({
    ...p, count: findAssignedMentees(employeeRecords, p.id).length
  }));
  const relationships = people.filter(p => p.mentorshipStatus === 'mentee').flatMap(person => {
    const mentor = findAssignedMentor(employeeRecords, person.id);
    if (!mentor || !ids.has(mentor.id)) return [];
    const record = onboarding[person.id], program = onboardingPrograms[record?.programId];
    const modules = effectiveLearningModules(employeeForId(person.id), state, trainingModules);
    const completed = modules.filter(m => m.status === 'passed').length;
    return [{ person, mentor: people.find(p => p.id === mentor.id), completed, total: modules.length,
      percent: modules.length ? Math.round(completed / modules.length * 100) : 0,
      start: record?.startDate || null, end: record && program ? addDays(record.startDate, program.deadlines.at(-1)) : null }];
  });
  const completed = relationships.filter(r => r.total && r.completed === r.total).length;
  const notifications = Object.values(readSync(storage)).filter(n => ids.has(n.employeeId)).sort((a,b) => b.date.localeCompare(a.date));
  return { people, mentors, relationships, completed, active: relationships.length - completed,
    awaiting: people.filter(p => p.mentorshipStatus === 'not-assigned'),
    available: mentors.filter(p => p.count < 2),
    average: relationships.length ? Math.round(relationships.reduce((n,r) => n + r.percent, 0) / relationships.length) : 0,
    notifications, history: assignmentHistory(valid, storage) };
}
