import { validateSession } from './auth.js';
import { ROLE, visibleEmployees } from './workspaces.js';
import { accountLearningState, effectiveLearningModules } from './learningState.js';
import { trainingModules } from './learningModules.js';
import { addDays, assignedOnboardingRecords, onboardingPrograms, programForEmployee } from './menteeWorkspace.js';
import { mentorJournalEntries, requiresPractice } from './personalDiary.js';

export function assignedMentee(session, id) {
  const valid = validateSession(session);
  if (valid?.role !== ROLE.MENTOR) return null;
  return visibleEmployees(valid).find(p => p.id === id && p.mentorId === valid.employeeId) || null;
}
export function canPreviewTraining(session, menteeId, index, storage = globalThis.localStorage) {
  const person = assignedMentee(session, menteeId);
  if (!person || !Number.isInteger(index) || !trainingModules[index]) return false;
  const record = assignedOnboardingRecords(session, storage)[menteeId];
  const program = onboardingPrograms[record?.programId || programForEmployee(person)];
  return !!program?.moduleIds.includes(trainingModules[index].id);
}

export function mentorAttention(mentees) {
  const items = [];
  const seen = new Set();
  function add(person, title, reason, isDemo = false) {
    if (!title) return;
    const key = `${person.id}:${title.trim().toLocaleLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    items.push({ person, title, reason, isDemo });
  }
  for (const mentee of mentees) {
    for (const module of mentee.modules.filter(m => m.status === 'needs-review')) {
      add(mentee.person, module.title, 'assessment');
    }
    for (const entry of mentee.entries.filter(requiresPractice)) {
      add(mentee.person, entry.topic, 'journal', entry.isDemo);
    }
  }
  return items.slice(0, 4);
}

export function mentorWorkspace(session, state, storage, now = new Date()) {
  const valid = validateSession(session);
  if (valid?.role !== ROLE.MENTOR) return null;
  const records = assignedOnboardingRecords(valid, storage, now);
  const people = visibleEmployees(valid).filter(p => p.mentorId === valid.employeeId);
  const mentees = people.map(person => {
    const record = records[person.id];
    const account = accountLearningState(state, person.id);
    const modules = effectiveLearningModules(person, state, trainingModules).map((module, index) => ({
      ...module, index, results: Array.isArray(account.testResults[index]) ? account.testResults[index] :
        !Object.hasOwn(state, person.id) && person.isPlaceholder && module.score != null ? [{ percent: module.score, isDemo: true }] : [],
    }));
    const completed = modules.filter(m => m.status === 'passed').length;
    let entries = [];
    try { entries = mentorJournalEntries(valid.employeeId, person.id, ROLE.MENTOR, storage); } catch { /* Storage unavailable */ }
    entries.sort((a, b) => (b.activityDate || '').localeCompare(a.activityDate || ''));
    const program = record && onboardingPrograms[record.programId];
    return { person, modules, completed, total: modules.length, percent: modules.length ? Math.round(completed / modules.length * 100) : 0,
      start: record?.startDate || null, expected: program ? addDays(record.startDate, program.deadlines.at(-1)) : null,
      isDemo: !!record?.isDemo, entries,
      activities: program ? program.moduleIds.map((id, i) => {
        const index = trainingModules.findIndex(m => m.id === id);
        return index < 0 ? null : { index, date: addDays(record.startDate, program.deadlines[i]) };
      }).filter(Boolean) : [] };
  });
  return { mentees, recent: mentees.flatMap(m => m.entries.map(entry => ({ ...entry, person: m.person }))).sort((a, b) => (b.activityDate || '').localeCompare(a.activityDate || '')).slice(0, 4) };
}
