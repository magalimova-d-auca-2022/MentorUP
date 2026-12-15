import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { diaryAssignments, getDiary, saveEntry, deleteEntry, saveNote, deleteNote, pinNote, readDraft, writeDraft } from '../src/data/personalDiary.js';
import { employeeRecords } from '../src/data/employeeDirectory.js';

const storage = new Map();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key),
} });
const mentor = 'demo-current-employee';
const mentee = 'demo-mentee-daniyar';
const otherMentee = 'demo-mentee-amina';
const otherMentor = 'demo-mentor-madina';
const fields = { activityDate: '2026-12-15', topic: 'Practice topic', description: 'Training activity', stage: 'guided' };

test('shared entries are scoped to the current assignment and editable only by their author', () => {
  storage.clear();
  assert.equal(diaryAssignments(mentor).length, 2);
  assert.equal(diaryAssignments(mentee)[0].mentor.id, mentor);
  assert.equal(getDiary(otherMentor, mentee).entries.length, 0);
  saveEntry(mentor, mentee, fields);
  const entry = getDiary(mentee, mentee).entries.find(e => e.topic === fields.topic);
  assert.equal(entry.authorId, mentor);
  assert.equal(entry.authorRole, 'mentor');
  assert.ok(entry.assignmentId && entry.createdAt && entry.updatedAt);
  assert.throws(() => saveEntry(mentee, mentee, { ...fields, topic: 'Changed' }, entry.id), /access/);
  assert.throws(() => deleteEntry(mentee, mentee, entry.id), /access/);
  assert.throws(() => saveEntry(mentor, otherMentee, fields, entry.id), /access/);
  assert.throws(() => saveEntry(otherMentor, mentee, fields), /access/);
  assert.throws(() => saveEntry(mentor, mentee, { ...fields, topic: '  ' }), /required/);
  saveEntry(mentor, mentee, { ...fields, topic: 'Updated topic' }, entry.id);
  assert.equal(getDiary(mentee, mentee).entries.find(e => e.id === entry.id).topic, 'Updated topic');
  deleteEntry(mentor, mentee, entry.id);
  assert.ok(!getDiary(mentee, mentee).entries.some(e => e.id === entry.id));
  saveEntry(mentee, mentee, fields);
  const menteeEntry = getDiary(mentor, mentee).entries.find(e => e.topic === fields.topic);
  assert.equal(menteeEntry.authorRole, 'mentee');
  assert.throws(() => deleteEntry(mentor, mentee, menteeEntry.id), /access/);
});

test('notes, pinning and drafts remain scoped to their owner', () => {
  storage.clear();
  saveNote(mentee, { title: 'Private', content: 'Only mine', category: 'questions' });
  const note = getDiary(mentee, mentee).notes[0];
  assert.equal(getDiary(mentor, mentee).notes.length, 0);
  assert.throws(() => saveNote(mentor, { content: 'Changed' }, note.id), /access/);
  assert.throws(() => pinNote(mentor, note.id), /access/);
  assert.throws(() => deleteNote(mentor, note.id), /access/);
  pinNote(mentee, note.id);
  assert.equal(getDiary(mentee, mentee).notes[0].pinned, true);
  saveNote(mentee, { ...note, content: 'Edited' }, note.id);
  assert.equal(getDiary(mentee, mentee).notes[0].content, 'Edited');
  writeDraft('note:' + mentee + ':new', { content: 'Draft' });
  assert.equal(readDraft('note:' + mentee + ':new').content, 'Draft');
  assert.equal(readDraft('note:' + mentor + ':new'), null);
  deleteNote(mentee, note.id);
  assert.equal(getDiary(mentee, mentee).notes.length, 0);
});

test('mentor and mentee views render in both languages with translated demonstration content', async () => {
  storage.clear();
  const cacheDir = await mkdtemp(join(tmpdir(), 'mentorup-diary-test-'));
  const server = await createServer({ configFile: false, cacheDir, optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false, hmr: false }, appType: 'custom', logLevel: 'error' });
  try {
    const { PersonalDiary } = await server.ssrLoadModule('/src/components/PersonalDiary.jsx');
    for (const [actorId, language, action, topic] of [
      [mentor, 'ru', 'Добавить запись о наставничестве', 'Работа с CBS'],
      [mentor, 'en', 'Add mentoring entry', 'Working with CBS'],
      [mentee, 'ru', 'Добавить запись об обучении', 'Работа с CBS'],
      [mentee, 'en', 'Add learning entry', 'Working with CBS'],
    ]) {
      const html = renderToStaticMarkup(React.createElement(PersonalDiary, { actorId, language, onAccountChange() {} }));
      assert.ok(html.includes(action), action);
      assert.ok(html.includes(topic), topic);
      assert.ok(html.includes(language === 'ru' ? 'Личные заметки' : 'Personal Notes'));
      if (language === 'en') assert.doesNotMatch(html, /[А-Яа-яЁё]/);
      else assert.doesNotMatch(html, /Working with CBS|Add learning entry|Add mentoring entry/);
    }
    for (const person of employeeRecords.filter(p => ['mentor', 'mentee'].includes(p.mentorshipStatus))) {
      const html = renderToStaticMarkup(React.createElement(PersonalDiary, { actorId: person.id, language: 'en', onAccountChange() {} }));
      assert.doesNotMatch(html, /[А-Яа-яЁё]/, person.id);
    }
    saveEntry(mentee, mentee, { ...fields, topic: 'Моя запись', description: 'Текст пользователя' });
    const html = renderToStaticMarkup(React.createElement(PersonalDiary, { actorId: mentor, language: 'en', onAccountChange() {} }));
    assert.ok(html.includes('Моя запись') && html.includes('Текст пользователя'));
  } finally { await server.close(); await rm(cacheDir, { recursive: true, force: true }); }
});
