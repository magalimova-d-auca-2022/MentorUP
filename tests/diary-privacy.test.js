import test from 'node:test';
import assert from 'node:assert/strict';
import { getDiary, saveEntry, saveNote, mentorJournalEntries, deleteEntry } from '../src/data/personalDiary.js';

test('journals stay separate by role and assignment, and notes stay owner-only', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  const mentor = 'demo-current-employee', mentee = 'demo-mentee-daniyar';
  saveEntry(mentor, mentee, { topic: 'Mentor entry', description: 'Explained a workflow' }, null, 'MENTOR');
  saveEntry(mentee, mentee, { topic: 'Mentee entry', description: 'Practiced a workflow' }, null, 'MENTEE');
  saveNote(mentee, { content: 'Mentee private note' });
  saveNote(mentor, { content: 'Mentor private note' });
  const mentorView = getDiary(mentor, mentee, 'MENTOR', storage);
  const menteeView = getDiary(mentee, mentee, 'MENTEE', storage);
  const mentorEntry = mentorView.entries.find(e => e.topic === 'Mentor entry');
  const menteeEntry = menteeView.entries.find(e => e.topic === 'Mentee entry');
  assert.ok(mentorEntry && menteeEntry);
  assert.doesNotMatch(JSON.stringify(mentorView), /Mentee entry|Mentee private note/);
  assert.doesNotMatch(JSON.stringify(menteeView), /Mentor entry|Mentor private note/);
  assert.deepEqual(getDiary(mentor, mentee, 'QUALITY_CONTROL', storage).entries, []);
  assert.deepEqual(getDiary(mentor, mentee, 'QUALITY_CONTROL', storage).notes, []);
  assert.deepEqual(mentorJournalEntries('demo-mentor-madina', mentee, 'MENTOR', storage), []);
  assert.doesNotMatch(JSON.stringify(mentorJournalEntries(mentor, mentee, 'MENTOR', storage)), /Mentee entry|private note/);
  assert.throws(() => saveEntry(mentor, mentee, { topic: 'Changed', description: 'Changed' }, menteeEntry.id, 'MENTOR'), /access/);
  assert.throws(() => deleteEntry(mentee, mentee, mentorEntry.id, 'MENTEE'), /access/);
});
