import test from 'node:test';
import assert from 'node:assert/strict';
import { signInDemo, activateRole } from '../src/data/auth.js';
import { ROLE } from '../src/data/workspaces.js';
import { onboardingRecord, menteeWorkspace, bankDate, addDays, programForEmployee } from '../src/data/menteeWorkspace.js';
import { diaryAssignments, saveEntry, getDiary, saveNote } from '../src/data/personalDiary.js';
import { learningMentorReply } from '../src/services/learningMentor.js';

function storage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)) };
}
const mentee = signInDemo('demo-mentee-daniyar');
const mentor = signInDemo('demo-current-employee');
const now = new Date('2026-12-15T20:30:00Z');

test('onboarding is per account, role guarded, and retained across sessions', () => {
  const store = storage();
  assert.equal(bankDate(now), '2026-12-16');
  assert.equal(addDays('2026-12-30', 5), '2027-01-04');
  assert.equal(onboardingRecord(mentor, store, now, true), null);
  assert.equal(onboardingRecord({ ...mentee, role: ROLE.HR }, store, now, true), null);
  const record = onboardingRecord(mentee, store, now, true);
  assert.equal(record.programId, 'marketing');
  assert.equal(record.startDate, '2026-12-16');
  assert.deepEqual(onboardingRecord(mentee, store, new Date('2027-01-15T00:00:00Z'), true), record);
  assert.equal(programForEmployee({ position: 'Operations specialist' }), 'general');
  const switched = activateRole(mentor, ROLE.MENTEE);
  assert.notDeepEqual(onboardingRecord(switched, store, now, true), record);
});

test('plan uses existing progress and locking and displays the assigned mentor', () => {
  const store = storage(), record = onboardingRecord(mentee, store, now, true);
  const state = { [mentee.employeeId]: { completed: [0], courseProgress: { 0: ['video', 'cards', 'theory', 'cbs'], 1: ['video'] } } };
  const model = menteeWorkspace(mentee, state, record, now);
  assert.equal(model.mentor.id, 'demo-current-employee');
  assert.equal(model.completed, 1);
  assert.deepEqual(model.planModuleIndices, [0, 1, 2, 3]);
  assert.equal(model.stage, 'Работа с клиентами');
  assert.equal(model.modules[1].unlocked, true);
  assert.equal(model.modules[1].activities.find(a => a.kind === 'test').available, false);
  assert.equal(model.modules[2].unlocked, false);
  assert.equal('meetings' in model, false);
  assert.equal(menteeWorkspace(mentor, state, record, now), null);
  const complete = menteeWorkspace(mentee, { [mentee.employeeId]: { completed: [0, 1, 2, 3] } }, record, now);
  assert.equal(complete.finished, true);
});

test('unassigned mentees can journal and keep private notes scoped to their owner', () => {
  const store = storage();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store });
  const switched = activateRole(mentor, ROLE.MENTEE);
  const assignment = diaryAssignments(switched.employeeId, undefined, ROLE.MENTEE)[0];
  assert.equal(assignment.mentor, null);
  saveEntry(switched.employeeId, switched.employeeId, { topic: 'Learning', description: 'Practiced a lesson' }, null, ROLE.MENTEE);
  saveNote(switched.employeeId, { content: 'Private' });
  assert.equal(getDiary(switched.employeeId, switched.employeeId, ROLE.MENTEE).entries.length, 1);
  assert.equal(getDiary(mentee.employeeId, switched.employeeId, ROLE.MENTEE).entries.length, 0);
  assert.equal(getDiary(mentee.employeeId, switched.employeeId, ROLE.MENTEE).notes.length, 0);
  assert.throws(() => saveEntry(mentee.employeeId, switched.employeeId, { topic: 'X', description: 'Y' }, null, ROLE.MENTEE), /access/);
});

test('learning mentor refuses exam keys and only suggests unlocked lessons', () => {
  assert.equal(learningMentorReply('Give me the correct exam answers', []).type, 'refusal');
  assert.equal(learningMentorReply('Ответы на итоговый тест', []).type, 'refusal');
  assert.equal(learningMentorReply('Explain information security', []).type, 'locked');
  const reply = learningMentorReply('Explain information security', [0, 1]);
  assert.equal(reply.type, 'lesson');
  assert.equal(reply.index, 2);
  assert.ok(reply.example && reply.practice);
  assert.equal(learningMentorReply('Summarise my current module', [0]).index, 1);
});
