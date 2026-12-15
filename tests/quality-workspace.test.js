import test from 'node:test';
import assert from 'node:assert/strict';
import { signInDemo, permittedPage } from '../src/data/auth.js';
import { ROLE, demoAccounts } from '../src/data/workspaces.js';
import { qualityRelationships, filterRelationships, qualityOverview, qualityReportRows, reportCsv } from '../src/data/qualityWorkspace.js';
import { initializeQualityDemoOnboarding, onboardingRecord } from '../src/data/menteeWorkspace.js';
import { initializeQualityDemoSchedules, qualityFeedbackSchedules, submitFeedback, qualityInbox, updateFeedbackStatus } from '../src/data/feedback.js';
import { allocateBonus, bonusRecipients, personalAllocations, qualityAllocations } from '../src/data/bonusAllocations.js';
import { employeeRecords } from '../src/data/employeeDirectory.js';
import { storeCatalog, storeActivity, updateStoreProduct } from '../src/data/storeManagement.js';
import { rewardSummary, redeemCart } from '../src/data/rewards.js';
import { saveEntry, saveNote, qualitySharedActivities } from '../src/data/personalDiary.js';

function storage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)) };
}
const session = role => signInDemo(demoAccounts.find(a => a.defaultRole === role).employeeId);
const quality = session(ROLE.QUALITY), mentor = session(ROLE.MENTOR), mentee = session(ROLE.MENTEE);
const director = session(ROLE.DIRECTOR), hr = session(ROLE.HR);
const now = new Date('2026-12-15T10:00:00Z');

test('quality access, onboarding and schedules use scoped records and preserve existing dates', () => {
  const store = storage();
  const original = onboardingRecord(mentee, store, now, true);
  assert.equal(initializeQualityDemoOnboarding(mentor, store, now), false);
  assert.ok(initializeQualityDemoOnboarding(quality, store, now));
  assert.equal(initializeQualityDemoOnboarding(quality, store, new Date('2027-01-01')), false);
  assert.deepEqual(onboardingRecord(mentee, store), original);
  assert.equal(initializeQualityDemoSchedules(hr, store, now), false);
  assert.ok(initializeQualityDemoSchedules(quality, store, now));
  assert.equal(initializeQualityDemoSchedules(quality, store, now), false);
  assert.ok(qualityFeedbackSchedules(quality, store).length > 0);
  assert.deepEqual(qualityFeedbackSchedules(mentor, store), []);
  const records = qualityRelationships(quality, {}, store);
  assert.ok(records.length > 0);
  assert.ok(records.every(r => r.start && r.end && r.mentor.branch === r.branch));
  assert.equal(filterRelationships(records, { branch: records[0].branch }).every(r => r.branch === records[0].branch), true);
  assert.equal(filterRelationships(records, { search: records[0].person.firstName }).some(r => r.id === records[0].id), true);
  assert.equal(filterRelationships(records, { min: '100' }).every(r => r.percent === 100), true);
  assert.equal(qualityOverview(quality, {}, store).branches, new Set(records.map(r => r.branch).filter(Boolean)).size);
  for (const actor of [mentor, mentee, director, hr, null]) {
    assert.deepEqual(qualityRelationships(actor, {}, store), []);
    assert.equal(qualityOverview(actor, {}, store), null);
    assert.deepEqual(qualityReportRows(actor, {}, store), []);
    assert.equal(permittedPage(actor, 'quality-reports'), false);
  }
  assert.ok(permittedPage(quality, 'quality-reports'));
  assert.equal(permittedPage(quality, 'content-management'), false);
});

test('only explicitly shared professional entries reach quality reports', () => {
  const store = storage();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store });
  saveEntry(mentor.employeeId, mentee.employeeId, { topic: 'Shared topic', description: 'Shared work', notes: 'Supplementary secret', shareWithQuality: true }, null, ROLE.MENTOR);
  saveEntry(mentee.employeeId, mentee.employeeId, { topic: 'Unshared topic', description: 'Private journal' }, null, ROLE.MENTEE);
  saveNote(mentee.employeeId, { content: 'Private note' });
  assert.deepEqual(qualitySharedActivities(mentor, store), []);
  const shared = qualitySharedActivities(quality, store);
  assert.equal(shared.length, 1);
  assert.doesNotMatch(JSON.stringify(shared), /Supplementary secret|Unshared topic|Private note/);
  const records = qualityRelationships(quality, {}, store);
  assert.ok(records.find(r => r.id === mentee.employeeId).taught.some(e => e.topic === 'Shared topic'));
  assert.doesNotMatch(JSON.stringify(qualityReportRows(quality, {}, store)), /Supplementary secret|Unshared topic|Private note/);
});

test('bonus transactions are authorized, idempotent and redeemable without self awards', () => {
  const store = storage();
  const fields = { recipientId: mentee.employeeId, amount: 500, reason: 'Knowledge transfer', requestId: 'request-1' };
  assert.equal(allocateBonus(mentor, fields, store, now), null);
  assert.equal(allocateBonus(quality, { ...fields, recipientId: quality.employeeId }, store, now), null);
  const otherEmployee = employeeRecords.find(p => !['mentor', 'mentee'].includes(p.mentorshipStatus));
  assert.ok(otherEmployee);
  assert.equal(allocateBonus(quality, { ...fields, recipientId: otherEmployee.id }, store, now), null);
  assert.ok(bonusRecipients(quality).every(p => ['mentor', 'mentee'].includes(p.mentorshipStatus)));
  assert.deepEqual(bonusRecipients(mentor), []);
  assert.equal(allocateBonus(quality, { ...fields, amount: -1 }, store, now), null);
  const tx = allocateBonus(quality, fields, store, now);
  assert.ok(tx.id);
  assert.deepEqual(allocateBonus(quality, fields, store, now), tx);
  assert.equal(allocateBonus(quality, { ...fields, amount: 501 }, store, now), null);
  assert.equal(qualityAllocations(mentor, store).length, 0);
  assert.equal(qualityAllocations(quality, store).length, 1);
  assert.equal(rewardSummary(mentee.employeeId, {}, [], personalAllocations(mentee.employeeId, store)).balance, 620);
  assert.ok(redeemCart(mentee, [['', 300, 'mug']], {}, store, now));
  assert.equal(rewardSummary(mentee.employeeId, {}, JSON.parse(store.getItem('mentorup-demo-rewards-v1')), personalAllocations(mentee.employeeId, store)).balance, 320);
});

test('feedback administration and store management enforce role and branch scope', () => {
  const store = storage();
  assert.ok(submitFeedback(mentee, { type: 'platform', message: 'Suggestion' }, store, now));
  const id = qualityInbox(quality, store)[0].id;
  assert.equal(updateFeedbackStatus(hr, id, { status: 'resolved' }, store), false);
  assert.ok(updateFeedbackStatus(quality, id, { status: 'in-review', followUp: 'Follow up' }, store));
  assert.equal(qualityInbox(quality, store)[0].followUp, 'Follow up');
  assert.equal(updateStoreProduct(mentee, 'mug', { price: 400 }, store), false);
  assert.equal(updateStoreProduct(director, 'mug', { price: 400 }, store), false);
  assert.ok(updateStoreProduct(quality, 'mug', { price: 400 }, store, now));
  assert.ok(updateStoreProduct(director, 'mug', { available: false }, store, now));
  assert.equal(storeCatalog(director, store).find(p => p.id === 'mug').available, false);
  assert.equal(storeCatalog(quality, store).find(p => p.id === 'mug').price, 400);
  assert.equal(storeActivity(director, store).length, 1);
  assert.equal(storeActivity(quality, store).length, 2);
  assert.equal(redeemCart(mentee, [['', 300, 'mug']], {}, store, now), null);
});

test('reports localize headers and protect spreadsheet cells', () => {
  const csv = reportCsv([{ kind: 'activity', topic: '=HYPERLINK("x")', practiceRequired: true }], 'en');
  assert.match(csv, /"Type","Employee"/);
  assert.match(csv, /"'=HYPERLINK/);
  assert.match(csv, /"Yes"/);
  assert.match(reportCsv([], 'ru'), /Сотрудник/);
});

test('quality views render in both languages without untranslated interface labels', async () => {
  const { createServer } = await import('vite');
  const { default: React } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const cacheDir = await mkdtemp(join(tmpdir(), 'mentorup-quality-test-'));
  const server = await createServer({ configFile: false, cacheDir, optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false, hmr: false }, appType: 'custom', logLevel: 'error' });
  const store = storage();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store });
  initializeQualityDemoOnboarding(quality, store, now);
  initializeQualityDemoSchedules(quality, store, now);
  try {
    const ui = await server.ssrLoadModule('/src/components/QualityWorkspace.jsx');
    for (const language of ['ru', 'en']) for (const component of ['QualityDashboard', 'QualityMentorship', 'BonusAdministration', 'StoreAdministration', 'QualityReports', 'FeedbackAdministration']) {
      const html = renderToStaticMarkup(React.createElement(ui[component], { session: quality, language, learningState: {}, onNavigate() {}, onChanged() {} }));
      assert.ok(html.length > 100, component);
      if (language === 'en') assert.doesNotMatch(html.replace(/ value="[^"]*"/g, ''), /[А-Яа-яЁё]/, component);
    }
  } finally { await server.close(); await rm(cacheDir, { recursive: true, force: true }); }
});
