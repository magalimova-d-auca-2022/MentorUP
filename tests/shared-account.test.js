import test from 'node:test';
import assert from 'node:assert/strict';
import { ROLE, demoAccounts } from '../src/data/workspaces.js';
import { signInDemo, permittedPage, activateRole } from '../src/data/auth.js';
import { feedbackSchedule, mentorFeedbackSchedules, submitFeedback, qualityInbox, reviewFeedback } from '../src/data/feedback.js';
import { rewardSummary, redeemCart, readRewardOrders, storeProducts } from '../src/data/rewards.js';
import { personalStatistics } from '../src/data/statistics.js';
import { readPreferences, saveLanguagePreference } from '../src/data/preferences.js';

function storage() {
  const map = new Map();
  return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, String(value)), removeItem: key => map.delete(key) };
}
const sessionFor = role => signInDemo(demoAccounts.find(a => a.defaultRole === role).employeeId);

test('shared pages are available to every role and feedback inbox is restricted', () => {
  for (const role of Object.values(ROLE)) {
    const session = sessionFor(role);
    for (const page of ['profile', 'statistics', 'help', 'store', 'cbs']) assert.ok(permittedPage(session, page));
    assert.equal(permittedPage(session, 'feedback-inbox'), role === ROLE.QUALITY);
  }
  assert.equal(permittedPage(null, 'statistics'), false);
  assert.equal(permittedPage(null, 'cbs'), false);
});

test('scheduled mentorship feedback routes only to Quality Control', () => {
  const store = storage(), mentor = sessionFor(ROLE.MENTOR), hr = sessionFor(ROLE.HR), quality = sessionFor(ROLE.QUALITY);
  const now = new Date('2026-12-15T10:00:00Z');
  const schedule = feedbackSchedule(mentor, store, now, true);
  assert.equal(schedule.isDue, false);
  const due = new Date(schedule.due);
  assert.equal(feedbackSchedule(mentor, store, due).isDue, true);
  assert.equal(feedbackSchedule(hr, store, due, true), null);
  assert.equal(submitFeedback(hr, { type: 'mentorship', rating: 5, clarity: 4, support: 5 }, store, due), false);
  assert.equal(submitFeedback(mentor, { type: 'mentorship', rating: 0 }, store, due), false);
  assert.ok(submitFeedback(mentor, { type: 'mentorship', menteeId: schedule.menteeId, rating: 4, clarity: 5, support: 4, message: 'Helpful' }, store, due));
  assert.ok(submitFeedback(hr, { type: 'platform', message: 'Suggestion' }, store, due));
  assert.equal(qualityInbox(hr, store).length, 0);
  const messages = qualityInbox(quality, store);
  assert.equal(messages.length, 2);
  assert.ok(messages.every(m => m.recipient === ROLE.QUALITY));
  assert.equal(reviewFeedback(hr, messages[0].id, store), false);
  assert.ok(reviewFeedback(quality, messages[0].id, store));
  assert.equal(qualityInbox(quality, store)[0].reviewed, true);
  assert.equal(feedbackSchedule(mentor, store, due).isDue, true); // Other assignments remain due.
  assert.equal(mentorFeedbackSchedules(mentor, store, due).find(s => s.menteeId === schedule.menteeId).isDue, false);
});

test('rewards and preferences remain personal across assigned roles', () => {
  const store = storage(), mentor = sessionFor(ROLE.MENTOR), learner = activateRole(mentor, ROLE.MENTEE);
  const state = { [mentor.employeeId]: { completed: [0, 1, 2, 3], courseProgress: {} } };
  assert.equal(rewardSummary(mentor.employeeId, state, []).balance, 270);
  assert.equal(redeemCart(mentor, [storeProducts[0]], state, store), null);
  const orders = redeemCart(learner, [storeProducts[2]], state, store, new Date('2026-12-15T10:00:00Z'));
  assert.equal(orders.length, 1);
  assert.equal(rewardSummary(mentor.employeeId, state, readRewardOrders(store)).balance, 20);
  assert.equal(rewardSummary(sessionFor(ROLE.HR).employeeId, state, orders).balance, 120);
  assert.ok(saveLanguagePreference(mentor, 'en', store));
  assert.equal(readPreferences(learner, store).language, 'en');
  assert.equal(readPreferences(sessionFor(ROLE.HR), store).language, undefined);
});

test('statistics expose role-specific aggregates and personal rewards', () => {
  const store = storage(), state = {};
  for (const role of Object.values(ROLE)) {
    const stats = personalStatistics(sessionFor(role), state, [], store);
    assert.equal(stats.role, role);
    assert.equal(stats.rewards.balance, 120);
    if (role === ROLE.QUALITY) assert.ok(Array.isArray(stats.branches));
    if (role === ROLE.DIRECTOR) assert.ok(stats.people.every(p => p.person.branch === 'DemirBank-Manas Branch'));
    if (role === ROLE.HR) assert.ok(stats.published.length > 0);
    if (role === ROLE.MENTOR) assert.ok(stats.mentees.length > 0);
  }
  assert.equal(personalStatistics(null, state, [], store), null);
});
