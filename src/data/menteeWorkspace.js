import { readAssignmentState } from './assignmentStore.js';
import { validateSession } from './auth.js';
import { ROLE, visibleEmployees } from './workspaces.js';
import { employeeForId } from './workspaces.js';
import { findAssignedMentor, employeeRecords } from './employeeDirectory.js';
import { accountLearningState } from './learningState.js';
import { trainingModules } from './learningModules.js';

const KEY = 'mentorup-demo-onboarding-v1';
export const BANK_TIMEZONE = 'Asia/Bishkek';

// Programs reference the existing catalog and preserve its unlocking order.
export const onboardingPrograms = {
  marketing: { published: true, title: 'Адаптация маркетинговых специалистов', moduleIds: ['products', 'service', 'security', 'crm'], deadlines: [5, 12, 19, 26] },
  general: { published: true, title: 'Общая программа адаптации', moduleIds: ['products', 'service', 'security', 'crm'], deadlines: [7, 14, 21, 28] },
};
export const onboardingStages = [
  { title: 'Знакомство с продуктами', modules: [0] },
  { title: 'Работа с клиентами', modules: [1] },
  { title: 'Безопасность и рабочие системы', modules: [2, 3] },
];
export function bankDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: BANK_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const part = type => parts.find(p => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function addDays(date, days) {
  const value = new Date(date + 'T12:00:00Z');
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
export function programForEmployee(person) {
  return /marketing|маркетинг/i.test([person?.position, person?.department].join(' ')) ? 'marketing' : 'general';
}
function read(storage) {
  try { return JSON.parse(storage.getItem(KEY) || '{}') || {}; } catch { return {}; }
}
export function readOnboardingRecords(storage) {
  const records = { ...read(storage) };
  for (const [id, assignment] of Object.entries(readAssignmentState(storage).overrides)) {
    if (assignment?.programId && assignment?.startDate) records[id] = {
      programId: assignment.programId, startDate: assignment.startDate, isDemo: !!assignment.isDemo
    };
  }
  return records;
}
export function onboardingRecord(session, storage, now = new Date(), initialize = false) {
  const valid = validateSession(session);
  if (valid?.role !== ROLE.MENTEE) return null;
  const actor = employeeForId(valid.employeeId);
  if (!actor) return null;
  const records = readOnboardingRecords(storage);
  let record = records[actor.id];
  if (!record && initialize && actor.isPlaceholder) {
    record = { programId: programForEmployee(actor), startDate: bankDate(now), isDemo: true };
    try { storage.setItem(KEY, JSON.stringify({ ...records, [actor.id]: record })); } catch { return null; }
  }
  return record && onboardingPrograms[record.programId] ? record : null;
}
export function menteeWorkspace(session, learningState, record, now = new Date()) {
  const valid = validateSession(session);
  if (valid?.role !== ROLE.MENTEE) return null;
  const actor = employeeForId(valid.employeeId);
  const mentor = findAssignedMentor(employeeRecords, actor.id);
  const account = accountLearningState(learningState, actor.id);
  const program = record && onboardingPrograms[record.programId];
  const modules = trainingModules.map((module, index) => {
    const done = account.completed.includes(index);
    const progress = account.courseProgress[index] || [];
    const unlocked = index === 0 || account.completed.includes(index - 1);
    const materialsReady = (index === 0 ? ['video', 'cards', 'theory', 'cbs'] : ['video', 'theory', 'cbs']).every(item => progress.includes(item));
    return { ...module, index, done, unlocked, deadline: program ? addDays(record.startDate, program.deadlines[index]) : null,
      activities: [
        { kind: 'learning', complete: done || ['video', 'theory', ...(index === 0 ? ['cards'] : [])].every(item => progress.includes(item)), available: unlocked },
        { kind: 'practice', complete: done || progress.includes('cbs'), available: unlocked },
        { kind: 'test', complete: done, available: unlocked && (done || materialsReady) },
      ], started: progress.length > 0 };
  });
  const stage = onboardingStages.find(item => item.modules.some(index => !modules[index].done)) || null;
  const planModuleIndices = (program?.moduleIds || trainingModules.map(module => module.id))
    .map(id => trainingModules.findIndex(module => module.id === id)).filter(index => index >= 0);
  return { mentor, planModuleIndices, program: program?.title || null, stage: stage?.title || null, finished: !stage,
    modules, completed: modules.filter(m => m.done).length, isDemo: !!record?.isDemo };
}
export function formatBankDate(value, language, withTime = false) {
  if (!value) return '—';
  const date = new Date(value.length === 10 ? value + 'T12:00:00+06:00' : value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(language === 'ru' ? 'ru-RU' : 'en-GB', {
    timeZone: BANK_TIMEZONE, dateStyle: 'medium', ...(withTime ? { timeStyle: 'short' } : {})
  }).format(date);
}

// Only the current mentor's assigned employees may be read in this workspace.
export function assignedOnboardingRecords(session, storage, now = new Date(), initialize = false) {
  const valid = validateSession(session);
  if (valid?.role !== ROLE.MENTOR) return {};
  const people = visibleEmployees(valid).filter(p => p.mentorId === valid.employeeId);
  const records = readOnboardingRecords(storage);
  let changed = false;
  for (const person of people) {
    if (!records[person.id] && initialize && person.isPlaceholder) {
      records[person.id] = { programId: programForEmployee(person), startDate: bankDate(now), isDemo: true };
      changed = true;
    }
  }
  if (changed) {
    try { storage.setItem(KEY, JSON.stringify(records)); } catch { return {}; }
  }
  return Object.fromEntries(people.filter(p => records[p.id] && onboardingPrograms[records[p.id].programId])
    .map(p => [p.id, records[p.id]]));
}

export function qualityOnboardingRecords(session, storage) {
  if (validateSession(session)?.role !== ROLE.QUALITY) return {};
  const records = readOnboardingRecords(storage);
  return Object.fromEntries(Object.entries(records).filter(([id, record]) =>
    employeeRecords.some(p => p.id === id && p.mentorshipStatus === 'mentee') && onboardingPrograms[record?.programId] && record.startDate));
}

// Initialize missing prototype records without changing existing onboarding dates.
export function initializeQualityDemoOnboarding(session, storage, now = new Date()) {
  if (validateSession(session)?.role !== ROLE.QUALITY) return false;
  const records = readOnboardingRecords(storage);
  let changed = false;
  for (const person of employeeRecords) {
    if (person.isPlaceholder && person.mentorshipStatus === 'mentee' &&
        findAssignedMentor(employeeRecords, person.id) && !records[person.id]) {
      records[person.id] = { programId: programForEmployee(person), startDate: bankDate(now), isDemo: true };
      changed = true;
    }
  }
  if (!changed) return false;
  try { storage.setItem(KEY, JSON.stringify(records)); return true; } catch { return false; }
}
