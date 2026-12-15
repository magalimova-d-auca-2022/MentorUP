import { employeeRecords, findAssignedMentor, findAssignedMentees } from './employeeDirectory.js';
import { trainingModules } from './learningModules.js';
import { validateSession } from './auth.js';
import { ROLE } from './workspaces.js';
export { trainingModules } from './learningModules.js';

// This browser store is for the prototype only. Production access must be
// enforced by an authenticated server, including ownership of private notes.
const STORE_KEY = 'mentorup-personal-diary-v1';
const DRAFT_PREFIX = 'mentorup-diary-draft-v1:';
export const diaryAccountKey = 'mentorup-demo-account';
export const categories = ['products', 'practice', 'systems', 'processes', 'service', 'other'];
export const stages = ['intro', 'guided', 'independent', 'revisit'];
export const activityTypes = ['explained', 'demonstration', 'guided', 'independent', 'additional'];
export const activityTypeLabels = {
  explained: 'Объяснение темы', demonstration: 'Практическая демонстрация', guided: 'Практика с наставником',
  independent: 'Самостоятельная практика', additional: 'Требуется дополнительная практика',
};
export const entryActivityType = entry => activityTypes.includes(entry.activityType) ? entry.activityType :
  ({ intro: 'explained', guided: 'guided', independent: 'independent', revisit: 'additional' })[entry.stage] ||
  (entry.authorRole === 'mentor' || entry.role === 'mentor' ? 'explained' : 'guided');
export const requiresPractice = entry => !!entry.practiceRequired || entry.stage === 'revisit' || entry.activityType === 'additional';
export const noteCategories = {
  mentor: ['mentoring', 'materials', 'ideas', 'personal'],
  mentee: ['learning', 'questions', 'information', 'personal'],
};

const examples = [
  { topic: 'Работа с CBS', description: 'Отработал поиск учебной операции в симуляторе CBS вместе с наставником.', category: 'systems', stage: 'guided', role: 'mentee' },
  { topic: 'Депозитные продукты', description: 'Объяснил различия между учебными примерами депозитных продуктов.', category: 'products', stage: 'intro', role: 'mentor', trainingId: 'products' },
  { topic: 'Обслуживание клиентов', description: 'Самостоятельно отработала начало консультации в учебном сценарии.', category: 'service', stage: 'independent', role: 'mentee', trainingId: 'service' },
  { topic: 'Идентификация клиента', description: 'Показал порядок проверки учебных документов. Стоит повторить последовательность шагов.', category: 'processes', stage: 'revisit', role: 'mentor' },
];

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function assignmentId(mentorId, menteeId) { return `${mentorId}:${menteeId}`; }
function id() { return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`; }
function initialStore() {
  const entries = employeeRecords.filter(p => p.mentorId).flatMap(mentee => {
    const mentor = findAssignedMentor(employeeRecords, mentee.id);
    if (!mentor) return [];
    return examples.map((example, index) => {
      const date = `2026-12-${String(14 - index).padStart(2, '0')}`;
      return { ...example, id: `demo-${mentee.id}-${index}`, assignmentId: assignmentId(mentor.id, mentee.id),
        menteeId: mentee.id, authorId: example.role === 'mentor' ? mentor.id : mentee.id,
        authorRole: example.role, activityDate: date, createdAt: `${date}T12:00:00.000Z`,
        updatedAt: `${date}T12:00:00.000Z`, isDemo: true };
    });
  });
  return { entries, notes: [] };
}
function read(storage = localStorage) {
  const raw = storage.getItem(STORE_KEY);
  if (raw === null) return initialStore();
  const data = JSON.parse(raw);
  if (!Array.isArray(data.entries) || !Array.isArray(data.notes)) throw new Error('invalid-store');
  // Preserve older private notes while replacing the retired category label.
  data.notes = data.notes.map(note => note.category === 'meetings' ? { ...note, category: 'mentoring' } : note);
  return data;
}
function write(data) { localStorage.setItem(STORE_KEY, JSON.stringify(data)); }
export function diaryAssignments(actorId, records = employeeRecords, activeRole = null) {
  const actor = records.find(p => p.id === actorId);
  if (!actor) return [];
  if (activeRole && !['MENTOR', 'MENTEE'].includes(activeRole)) return [];
  if (activeRole === 'MENTOR' && actor.mentorshipStatus !== 'mentor') return [];
  if (activeRole !== 'MENTEE' && actor.mentorshipStatus === 'mentor') return findAssignedMentees(records, actorId).map(mentee => ({
    id: assignmentId(actorId, mentee.id), mentor: actor, mentee, role: 'mentor',
  }));
  const mentor = findAssignedMentor(records, actorId);
  return mentor ? [{ id: assignmentId(mentor.id, actorId), mentor, mentee: actor, role: 'mentee' }] : activeRole === 'MENTEE' ? [{ id: 'self:' + actorId, mentor: null, mentee: actor, role: 'mentee' }] : [];
}
export function getDiary(actorId, menteeId, activeRole = null, storage = localStorage) {
  const assignment = diaryAssignments(actorId, employeeRecords, activeRole).find(a => a.mentee.id === menteeId);
  const data = read(storage);
  // Each role sees only its own entries for the selected assignment.
  const entries = assignment ? data.entries.filter(e => e.assignmentId === assignment.id && e.menteeId === menteeId &&
    e.authorId === actorId && e.authorRole === assignment.role) : [];
  return { assignment, entries, notes: (!activeRole || ['MENTOR', 'MENTEE'].includes(activeRole)) ? data.notes.filter(n => n.ownerId === actorId) : [] };
}
// Mentor workspace previews contain only the mentor's own entries.
export function mentorJournalEntries(mentorId, menteeId, activeRole, storage = localStorage) {
  if (activeRole !== 'MENTOR' || !diaryAssignments(mentorId, employeeRecords, activeRole).some(a => a.mentee.id === menteeId)) return [];
  return read(storage).entries.filter(entry => entry.menteeId === menteeId && entry.assignmentId === assignmentId(mentorId, menteeId) &&
    entry.authorId === mentorId && entry.authorRole === 'mentor')
    .map(({ id, topic, description, activityDate, authorId, authorRole, isDemo, stage, trainingId, activityType, practiceRequired }) =>
      ({ id, topic, description, activityDate, authorId, authorRole, isDemo, stage, trainingId, activityType, practiceRequired }));
}

export function saveEntry(actorId, menteeId, fields, entryId, activeRole = null) {
  const data = read();
  const assignment = diaryAssignments(actorId, employeeRecords, activeRole).find(a => a.mentee.id === menteeId);
  if (!assignment) throw new Error('access');
  const existing = entryId && data.entries.find(e => e.id === entryId);
  if (entryId && (!existing || existing.authorId !== actorId || existing.menteeId !== menteeId ||
    existing.assignmentId !== assignment.id || existing.authorRole !== assignment.role)) throw new Error('access');
  if (!fields.topic?.trim() || !fields.description?.trim()) throw new Error('required');
  const now = new Date().toISOString();
  const content = { topic: fields.topic.trim(), description: fields.description.trim(), activityDate: fields.activityDate || localDate(),
    category: categories.includes(fields.category) ? fields.category : '', stage: stages.includes(fields.stage) ? fields.stage : '',
    activityType: activityTypes.includes(fields.activityType) ? fields.activityType : (assignment.role === 'mentor' ? 'explained' : 'guided'),
    practiceRequired: !!fields.practiceRequired,
    shareWithQuality: fields.shareWithQuality === true,
    notes: fields.notes?.trim() || '', trainingId: trainingModules.some(m => m.id === fields.trainingId) ? fields.trainingId : '',
    updatedAt: now, isDemo: false };
  const entry = existing ? { ...existing, ...content } : { ...content, id: id(), assignmentId: assignment.id,
    menteeId, authorId: actorId, authorRole: assignment.role, createdAt: now };
  data.entries = existing ? data.entries.map(e => e.id === entryId ? entry : e) : [...data.entries, entry];
  write(data);
}

// Only explicitly shared professional content is returned to Quality Control.
// Private notes, supplementary notes and drafts are never included.
export function qualitySharedActivities(session, storage = localStorage) {
  if (validateSession(session)?.role !== ROLE.QUALITY) return [];
  return read(storage).entries.filter(e => {
    const mentor = findAssignedMentor(employeeRecords, e.menteeId);
    return e.shareWithQuality === true && mentor && e.assignmentId === assignmentId(mentor.id, e.menteeId) &&
      ((e.authorRole === 'mentor' && e.authorId === mentor.id) || (e.authorRole === 'mentee' && e.authorId === e.menteeId));
  }).map(({ id, menteeId, authorId, authorRole, topic, description, activityDate, activityType, stage, practiceRequired, isDemo }) =>
    ({ id, menteeId, authorId, authorRole, topic, description, activityDate, activityType, stage, practiceRequired, isDemo }));
}
export function deleteEntry(actorId, menteeId, entryId, activeRole = null) {
  const data = read();
  const entry = data.entries.find(e => e.id === entryId);
  const assignment = diaryAssignments(actorId, employeeRecords, activeRole).find(a => a.mentee.id === menteeId);
  if (!assignment || !entry || entry.authorId !== actorId || entry.menteeId !== menteeId ||
    entry.assignmentId !== assignment.id || entry.authorRole !== assignment.role) throw new Error('access');
  data.entries = data.entries.filter(e => e.id !== entryId);
  write(data);
}
export function saveNote(actorId, fields, noteId) {
  const data = read();
  const existing = noteId && data.notes.find(n => n.id === noteId);
  if (!employeeRecords.some(p => p.id === actorId) || (noteId && (!existing || existing.ownerId !== actorId))) throw new Error('access');
  if (!fields.content?.trim()) throw new Error('required');
  const now = new Date().toISOString();
  const content = { title: fields.title?.trim() || '', content: fields.content.trim(), category: fields.category || '', pinned: !!fields.pinned, updatedAt: now };
  const note = existing ? { ...existing, ...content } : { ...content, id: id(), ownerId: actorId, createdAt: now };
  data.notes = existing ? data.notes.map(n => n.id === noteId ? note : n) : [...data.notes, note];
  write(data);
}
export function deleteNote(actorId, noteId) {
  const data = read();
  if (!data.notes.some(n => n.id === noteId && n.ownerId === actorId)) throw new Error('access');
  data.notes = data.notes.filter(n => n.id !== noteId);
  write(data);
}
export function pinNote(actorId, noteId) {
  const data = read();
  const note = data.notes.find(n => n.id === noteId && n.ownerId === actorId);
  if (!note) throw new Error('access');
  note.pinned = !note.pinned;
  note.updatedAt = new Date().toISOString();
  write(data);
}
export function readDraft(key) {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_PREFIX + key) || 'null');
    return draft?.category === 'meetings' ? { ...draft, category: 'mentoring' } : draft;
  } catch { return null; }
}
export function writeDraft(key, value) {
  if (value) localStorage.setItem(DRAFT_PREFIX + key, JSON.stringify(value));
  else localStorage.removeItem(DRAFT_PREFIX + key);
}
export function isDiaryStorageEvent(event) { return event.key === STORE_KEY || event.key === null; }
