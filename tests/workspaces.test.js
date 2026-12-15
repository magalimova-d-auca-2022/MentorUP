import test from 'node:test';
import assert from 'node:assert/strict';
import { employeeRecords } from '../src/data/employeeDirectory.js';
import { ROLE, workspaces, demoAccounts, workspaceForRole, canAccessPage, canPerform, visibleEmployees } from '../src/data/workspaces.js';
import { SESSION_KEY, DEMO_PASSWORD, validateSession, restoreSession, persistSession, signInDemo, signInCredentials, activateRole, signOut, permittedPage } from '../src/data/auth.js';
import { moduleUnlocked, resolveRoute, routeHash } from '../src/data/routes.js';
import { updateReview, readReviews, workspaceStats, readBranchReview, saveBranchReview } from '../src/data/roleWork.js';
import { readLearningState, writeLearningState, accountLearningState, effectiveLearningModules, seedDemoLearningState } from '../src/data/learningState.js';
import { diaryAssignments } from '../src/data/personalDiary.js';

function storage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
}
const sessionFor = role => signInDemo(demoAccounts.find(a => a.defaultRole === role).employeeId);

test('five demo identities resolve to existing records and assigned roles only', () => {
  assert.deepEqual(workspaces.map(w => w.id), [ROLE.MENTEE, ROLE.MENTOR, ROLE.QUALITY, ROLE.DIRECTOR, ROLE.HR]);
  assert.equal(new Set(demoAccounts.map(a => a.employeeId)).size, 5);
  for (const account of demoAccounts) {
    const session = signInDemo(account.employeeId);
    assert.ok(employeeRecords.some(p => p.id === session.employeeId));
    assert.equal(session.role, account.defaultRole);
    assert.deepEqual(signInCredentials(account.username, DEMO_PASSWORD), session);
    assert.equal(signInCredentials(account.username, 'wrong'), null);
    assert.ok(canAccessPage(workspaceForRole(session.role), 'home'));
    assert.equal(permittedPage(session, 'unknown'), false);
  }
  assert.equal(signInCredentials('someone@bank.example', 'password'), null);
  assert.equal(signInDemo('unknown'), null);
  assert.equal(validateSession({ employeeId: demoAccounts[0].employeeId, role: ROLE.HR }), null);
});

test('sessions restore, reject unauthorized roles, and clear on logout', () => {
  const store = storage();
  const mentor = sessionFor(ROLE.MENTOR);
  assert.ok(persistSession(mentor, store));
  assert.deepEqual(restoreSession(store), mentor);
  const learner = activateRole(mentor, ROLE.MENTEE);
  assert.equal(learner.employeeId, mentor.employeeId);
  assert.equal(activateRole(mentor, ROLE.HR), null);
  assert.ok(persistSession(learner, store));
  store.setItem(SESSION_KEY, JSON.stringify({ ...mentor, role: ROLE.HR }));
  assert.equal(restoreSession(store), null);
  signOut(store);
  assert.equal(restoreSession(store), null);
});

test('routes, actions, branch scope and mentorship respect active role', () => {
  const mentee = sessionFor(ROLE.MENTEE), mentor = sessionFor(ROLE.MENTOR);
  const quality = sessionFor(ROLE.QUALITY), director = sessionFor(ROLE.DIRECTOR), hr = sessionFor(ROLE.HR);
  assert.equal(resolveRoute('#/quality-review', null).page, 'login');
  assert.equal(resolveRoute('#/quality-review', mentee).page, 'home');
  assert.equal(resolveRoute('#/diary', quality).page, 'home');
  assert.equal(resolveRoute('#/quality-review', quality).page, 'quality-review');
  assert.equal(resolveRoute('#/module/2', mentee, [0]).page, 'home');
  assert.deepEqual(resolveRoute('#/module/2', mentee, [0, 1]), { page: 'module', index: 2 });
  assert.equal(resolveRoute('#/module/99', mentee, [98]).page, 'home');
  assert.equal(resolveRoute('#/module/0', quality).page, 'home');
  assert.equal(routeHash('module', 2), '#/module/2');
  assert.equal(moduleUnlocked(-1, []), false);
  assert.equal(canPerform(ROLE.MENTEE, 'content.manage'), false);
  assert.equal(canPerform(ROLE.HR, 'content.manage'), true);
  assert.ok(visibleEmployees(director).every(p => p.branch === employeeRecords.find(e => e.id === director.employeeId).branch));
  assert.ok(visibleEmployees(mentor).every(p => p.id === mentor.employeeId || p.mentorId === mentor.employeeId));
  assert.ok(visibleEmployees(mentee).every(p => p.id === mentee.employeeId || p.id === employeeRecords.find(e => e.id === mentee.employeeId).mentorId));
  assert.equal(visibleEmployees(null).length, 0);
  assert.equal(visibleEmployees({ ...mentee, role: ROLE.HR }).length, 0);
  assert.equal(diaryAssignments(mentor.employeeId, employeeRecords, ROLE.MENTOR).length, 2);
  assert.equal(diaryAssignments(mentor.employeeId, employeeRecords, ROLE.MENTEE)[0].mentor, null);
  assert.equal(diaryAssignments(hr.employeeId, employeeRecords, ROLE.HR).length, 0);
});

test('review writes are authorized and learning remains shared across assigned roles', () => {
  const store = storage(), mentor = sessionFor(ROLE.MENTOR), quality = sessionFor(ROLE.QUALITY), hr = sessionFor(ROLE.HR);
  assert.equal(updateReview(mentor, 'products', { reviewed: true }, store), false);
  assert.equal(updateReview(quality, 'unknown', { reviewed: true }, store), false);
  assert.ok(updateReview(quality, 'products', { reviewed: true }, store));
  assert.ok(updateReview(hr, 'products', { draftTitle: 'Draft', draftNote: 'Review' }, store));
  assert.equal(readReviews(store, quality).products.reviewed, true);
  assert.equal(readReviews(store, quality).products.draftNote, undefined);
  assert.equal(readReviews(store, hr).products.draftNote, 'Review');
  assert.deepEqual(readReviews(store, mentor), {});
  const state = { [mentor.employeeId]: { completed: [0, 1], courseProgress: { 0: ['video'] } } };
  assert.ok(writeLearningState(state, store));
  const restored = readLearningState(store), learnerRole = activateRole(mentor, ROLE.MENTEE);
  assert.deepEqual(accountLearningState(restored, learnerRole.employeeId).completed, [0, 1]);
  assert.equal(workspaceStats(mentor, restored).completed, 2);
  assert.equal(workspaceStats(quality, restored, readReviews(store, quality)).reviewed, 1);
  assert.equal(workspaceStats(hr, restored, readReviews(store, hr)).drafts, 1);
});

test('branch reviews are restricted and mentee progress uses the same local learning state', () => {
  const store = storage(), director = sessionFor(ROLE.DIRECTOR), mentor = sessionFor(ROLE.MENTOR);
  assert.equal(saveBranchReview(mentor, 'private', store), false);
  assert.ok(saveBranchReview(director, 'Branch review', store));
  assert.equal(readBranchReview(director, store), 'Branch review');
  assert.equal(readBranchReview(mentor, store), '');
  const person = employeeRecords.find(p => p.id === 'demo-mentee-daniyar');
  const catalog = [{ id: 'a' }, { id: 'b' }];
  const state = { [person.id]: { completed: [0], courseProgress: { 1: ['video'] } } };
  assert.deepEqual(effectiveLearningModules(person, state, catalog).map(m => m.status), ['passed', 'in-progress']);
});

test('demo sign-in seeds existing sample progress without overwriting saved progress', () => {
  const person = employeeRecords.find(p => p.id === 'demo-mentee-daniyar');
  const catalog = [{ id: 'products' }, { id: 'service' }, { id: 'security' }, { id: 'crm' }];
  const seeded = seedDemoLearningState({}, person, catalog);
  assert.deepEqual(seeded[person.id].completed, [0, 1]);
  assert.deepEqual(seeded[person.id].courseProgress[0], ['video', 'cards', 'theory', 'cbs']);
  const existing = { [person.id]: { completed: [], courseProgress: {} } };
  assert.equal(seedDemoLearningState(existing, person, catalog), existing);
});

test('learner sidebar preserves the established visual order', () => {
  const expected = ['home', 'ai', 'board', 'plan', 'calendar', 'courses', 'map', 'mentor', 'diary'];
  assert.deepEqual(workspaceForRole(ROLE.MENTOR).navigation, expected.filter(id => id !== 'courses'));
  assert.equal(canAccessPage(workspaceForRole(ROLE.MENTOR), 'module'), false);
  assert.equal(canPerform(ROLE.MENTOR, 'learn'), false);
  assert.deepEqual(workspaceForRole(ROLE.MENTEE).navigation, expected.filter(id => id !== 'mentor'));
  assert.equal(canAccessPage(workspaceForRole(ROLE.MENTEE), 'mentor'), false);
});
