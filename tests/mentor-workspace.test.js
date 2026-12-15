import test from 'node:test';
import assert from 'node:assert/strict';
import { signInDemo, activateRole } from '../src/data/auth.js';
import { ROLE, canPerform, canAccessPage, workspaceForRole } from '../src/data/workspaces.js';
import { assignedMentee, canPreviewTraining, mentorWorkspace } from '../src/data/mentorWorkspace.js';
import { assignedOnboardingRecords, onboardingRecord } from '../src/data/menteeWorkspace.js';
import { resolveRoute, routeHash } from '../src/data/routes.js';
import { mentorFeedbackSchedules, submitFeedback, qualityInbox } from '../src/data/feedback.js';
import { personalStatistics } from '../src/data/statistics.js';

function storage() {
  const data = new Map();
  return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
}
const mentor = signInDemo('demo-current-employee');
const mentee = signInDemo('demo-mentee-daniyar');
const quality = signInDemo('demo-workspace-quality');
const now = new Date('2026-12-15T10:00:00Z');

test('mentor navigation and read-only preview are scoped to assigned mentees', () => {
  const workspace = workspaceForRole(ROLE.MENTOR);
  assert.deepEqual(workspace.navigation, ['home', 'ai', 'board', 'plan', 'calendar', 'map', 'mentor', 'diary']);
  assert.equal(canPerform(ROLE.MENTOR, 'learn'), false);
  assert.equal(canPerform(ROLE.MENTOR, 'training.preview'), true);
  assert.equal(canAccessPage(workspace, 'module'), false);
  assert.ok(assignedMentee(mentor, mentee.employeeId));
  assert.equal(assignedMentee(mentor, 'demo-mentee-anna'), null);
  assert.equal(canPreviewTraining(mentee, mentee.employeeId, 0), false);
  assert.equal(canPreviewTraining(mentor, mentee.employeeId, 99), false);
  assert.equal(canPreviewTraining(mentor, 'demo-mentee-anna', 0), false);
  const profile = routeHash('mentor-mentee', 0, mentee.employeeId);
  assert.deepEqual(resolveRoute(profile, mentor), { page: 'mentor-mentee', index: 0, menteeId: mentee.employeeId });
  assert.equal(resolveRoute(profile, mentee).page, 'home');
  assert.equal(resolveRoute('#/mentor-mentee/demo-mentee-anna', mentor).page, 'home');
  const hash = routeHash('mentor-preview', 0, mentee.employeeId);
  assert.deepEqual(resolveRoute(hash, mentor), { page: 'mentor-preview', index: 0, menteeId: mentee.employeeId });
  assert.equal(resolveRoute(hash, mentee).page, 'home');
  assert.equal(resolveRoute('#/module/0', mentor, [0, 1, 2]).page, 'home');
  assert.equal(resolveRoute('#/mentor-cbs', mentor).page, 'mentor-cbs');
  assert.equal(resolveRoute('#/mentor-cbs', mentee).page, 'home');
});

test('mentor view shares onboarding dates, learning state and professional entries without private notes', () => {
  const store = storage();
  const records = assignedOnboardingRecords(mentor, store, now, true);
  assert.ok(records[mentee.employeeId]);
  assert.deepEqual(onboardingRecord(mentee, store, now, true), records[mentee.employeeId]);
  assert.deepEqual(assignedOnboardingRecords(mentee, store, now, true), {});
  const state = { [mentee.employeeId]: { completed: [0], courseProgress: {}, testResults: { 0: [{ percent: 85, passed: true }] } } };
  store.setItem('mentorup-personal-diary-v1', JSON.stringify({
    entries: [
      { id: 'entry', assignmentId: `${mentor.employeeId}:${mentee.employeeId}`, authorId: mentor.employeeId, authorRole: 'mentor', menteeId: mentee.employeeId, topic: 'Mentor topic', description: 'Professional description', notes: 'Supplementary secret', activityDate: '2026-12-15' },
      { id: 'mentee-entry', assignmentId: `${mentor.employeeId}:${mentee.employeeId}`, authorId: mentee.employeeId, authorRole: 'mentee', menteeId: mentee.employeeId, topic: 'Mentee private entry', description: 'Mentee description', activityDate: '2026-12-15' },
    ],
    notes: [{ ownerId: mentee.employeeId, content: 'Private personal note' }],
  }));
  const before = JSON.stringify(state);
  const model = mentorWorkspace(mentor, state, store, now);
  assert.ok(model.mentees.every(m => m.person.mentorId === mentor.employeeId));
  const m = model.mentees.find(m => m.person.id === mentee.employeeId);
  assert.equal(m.percent, 25);
  assert.equal(m.modules[0].results[0].percent, 85);
  assert.equal(m.entries[0].topic, 'Mentor topic');
  assert.doesNotMatch(JSON.stringify(model), /Supplementary secret|Private personal note|Mentee private entry|Mentee description/);
  assert.ok(m.start && m.expected);
  assert.equal('meetings' in model, false);
  assert.equal('meetings' in m, false);
  assert.equal(JSON.stringify(state), before);
  assert.equal(mentorWorkspace(mentee, state, store, now), null);
  assert.equal(mentorWorkspace(activateRole(mentor, ROLE.MENTEE), state, store, now), null);
  assert.ok(Array.isArray(personalStatistics(mentor, state, [], store).completedAssignments));
});

test('feedback schedules are independent and cannot target unrelated employees', () => {
  const store = storage();
  const schedules = mentorFeedbackSchedules(mentor, store, now, true);
  assert.equal(schedules.length, 2);
  const fields = { type: 'mentorship', rating: 5, clarity: 4, support: 5 };
  assert.equal(submitFeedback(mentor, { ...fields, menteeId: 'demo-mentee-anna' }, store, now), false);
  assert.ok(submitFeedback(mentor, { ...fields, menteeId: schedules[0].menteeId }, store, new Date(schedules[0].due)));
  const updated = mentorFeedbackSchedules(mentor, store, new Date(schedules[0].due));
  assert.equal(updated.find(s => s.menteeId === schedules[0].menteeId).isDue, false);
  assert.equal(updated.find(s => s.menteeId !== schedules[0].menteeId).isDue, true);
  assert.equal(qualityInbox(mentor, store).length, 0);
  assert.equal(qualityInbox(quality, store).length, 1);
});

test('mentor views render in Russian and English without learner assessment controls', async () => {
  const { createServer } = await import('vite');
  const { default: React } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const cacheDir = await mkdtemp(join(tmpdir(), 'mentorup-mentor-test-'));
  const server = await createServer({ configFile: false, cacheDir, optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false, hmr: false }, appType: 'custom', logLevel: 'error' });
  try {
    const ui = await server.ssrLoadModule('/src/components/MentorWorkspace.jsx');
    const store = storage(); assignedOnboardingRecords(mentor, store, now, true);
    const model = mentorWorkspace(mentor, {}, store, now);
    const actor = { firstName: 'Айдана' };
    for (const language of ['ru', 'en']) {
      for (const [component, props] of [
        ['MentorDashboard', { model, actor, points: 120, schedules: [] }],
        ['MentorPlans', { model }], ['MentorCalendar', { model }],
        ['MentorAssistant', {}], ['TrainingPreview', { index: 0 }],
        ['TrainingPreview', { index: 0, cbs: true }],
      ]) {
        const html = renderToStaticMarkup(React.createElement(ui[component], { ...props, language }));
        assert.ok(html.length > 100);
        if (language === 'en') assert.doesNotMatch(html, /[А-Яа-яЁё]/, component);
        if (component === 'TrainingPreview') assert.doesNotMatch(html, /Отметить материал изученным|Итоговый экзамен|Mark material complete/);
      }
    }
  } finally { await server.close(); await rm(cacheDir, { recursive: true, force: true }); }
});
