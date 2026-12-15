import { validateSession } from './auth.js';
import { ROLE, canPerform, employeeForId } from './workspaces.js';
import { employeeRecords, setMentorAssignment, sameBranch, findAssignedMentees } from './employeeDirectory.js';
import { bankLocation } from './bankLocations.js';
import { ASSIGNMENT_KEY, readAssignmentState, assignmentMentor } from './assignmentStore.js';
import { onboardingPrograms, programForEmployee, bankDate, readOnboardingRecords } from './menteeWorkspace.js';
import { activateAssignmentFeedback } from './feedback.js';

const originalRecords = employeeRecords.map(person => ({ ...person }));
function applyOverrides(overrides) {
  let records = originalRecords.map(person => ({ ...person }));
  const entries = Object.entries(overrides);
  try {
    for (const [menteeId] of entries) records = setMentorAssignment(records, menteeId, null);
    for (const [menteeId, value] of entries) {
      const mentorId = assignmentMentor(value);
      if (mentorId) records = setMentorAssignment(records, menteeId, mentorId);
    }
    return records;
  } catch { return null; }
}
export function restoreMentorAssignments(storage) {
  const records = applyOverrides(readAssignmentState(storage).overrides) || originalRecords;
  employeeRecords.splice(0, employeeRecords.length, ...records);
}
function canManagePerson(session, person) {
  return !!person && !person.workspaceRole && !!bankLocation(person.branch) &&
    (session.role === ROLE.HR || (session.role === ROLE.DIRECTOR && sameBranch(employeeForId(session.employeeId), person)));
}
export function availableMentors(session, menteeId) {
  const valid = validateSession(session);
  if (!valid || !canPerform(valid.role, 'mentorship.manage')) return [];
  const person = employeeForId(menteeId);
  if (!canManagePerson(valid, person) || person.mentorshipStatus === 'mentor') return [];
  return employeeRecords.filter(p => p.mentorshipStatus === 'mentor' && sameBranch(person, p))
    .map(p => ({ person: p, count: findAssignedMentees(employeeRecords, p.id).filter(m => m.id !== menteeId).length }))
    .filter(item => item.count < 2);
}
export function eligiblePlans(person) {
  return Object.keys(onboardingPrograms).filter(id => onboardingPrograms[id].published && (id === 'general' || id === programForEmployee(person)));
}
function validDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value || '') && !Number.isNaN(Date.parse(value)) &&
    new Date(value + 'T12:00:00Z').toISOString().slice(0, 10) === value;
}
export function assignmentHistory(session, storage) {
  const valid = validateSession(session);
  if (!valid || !canPerform(valid.role, 'mentorship.manage')) return [];
  return readAssignmentState(storage).audit.filter(event => canManagePerson(valid, employeeForId(event.menteeId))).slice().reverse();
}
export function saveMentorAssignment(session, menteeId, mentorId, storage, options = {}) {
  const valid = validateSession(session);
  if (!valid || !canPerform(valid.role, 'mentorship.manage')) return false;
  const mentee = employeeForId(menteeId);
  if (!canManagePerson(valid, mentee) || mentee.mentorshipStatus === 'mentor') return false;
  if (mentorId && !availableMentors(valid, menteeId).some(item => item.person.id === mentorId)) return false;
  if ((mentee.mentorId || null) === (mentorId || null)) return valid.role === ROLE.HR;
  const previous = readOnboardingRecords(storage)[menteeId];
  let onboarding = previous || null;
  if (valid.role === ROLE.DIRECTOR) {
    if (!mentorId || (mentee.mentorId && !String(options.reason || '').trim())) return false;
    if (!mentee.mentorId && (!validDate(options.startDate) || !eligiblePlans(mentee).includes(options.programId))) return false;
  }
  if (!onboarding && mentorId) {
    const startDate = options.startDate || bankDate();
    const programId = options.programId || programForEmployee(mentee);
    if (!validDate(startDate) || !eligiblePlans(mentee).includes(programId)) return false;
    onboarding = { startDate, programId, isDemo: true };
  }
  const state = readAssignmentState(storage);
  const overrides = { ...state.overrides, [menteeId]: { mentorId: mentorId || null, ...(onboarding || {}) } };
  const records = applyOverrides(overrides);
  if (!records) return false;
  const now = new Date();
  const event = { id: globalThis.crypto?.randomUUID?.() || String(now.getTime()), menteeId,
    previousMentorId: mentee.mentorId || null, mentorId: mentorId || null, actorId: valid.employeeId,
    date: now.toISOString(), reason: String(options.reason || '').trim().slice(0, 1000),
    ...(onboarding || {}) };
  try { storage.setItem(ASSIGNMENT_KEY, JSON.stringify({ overrides, audit: [...state.audit, event] })); } catch { return false; }
  employeeRecords.splice(0, employeeRecords.length, ...records);
  if (mentorId) activateAssignmentFeedback(valid, mentorId, menteeId, storage, now);
  return true;
}
