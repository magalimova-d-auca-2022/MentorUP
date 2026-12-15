import test from 'node:test';
import assert from 'node:assert/strict';
import { signInDemo, permittedPage } from '../src/data/auth.js';
import { employeeRecords, findAssignedMentor } from '../src/data/employeeDirectory.js';
import { directorEmployees, directorWorkspace, syncFabricaBranch } from '../src/data/branchDirectorWorkspace.js';
import { availableMentors, saveMentorAssignment, restoreMentorAssignments, assignmentHistory, eligiblePlans } from '../src/data/mentorshipAssignments.js';
import { readOnboardingRecords } from '../src/data/menteeWorkspace.js';
import { directorOrders, fulfillDirectorOrder, directorStock, setDirectorStock } from '../src/data/branchStore.js';
import { redeemCart } from '../src/data/rewards.js';
import { directoryEmployees } from '../src/data/organizationDirectory.js';

function memory() {
  const data = new Map();
  return { getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,String(v)), removeItem: k => data.delete(k) };
}
const director = signInDemo('demo-workspace-director');
const quality = signInDemo('demo-workspace-quality');
const newcomer = 'demo-fabrica-manas-01';
const mentor = 'demo-mentor-madina';

test('director sees branch employees, scoped map, and demo sync once', () => {
  const storage = memory();
  assert.ok(permittedPage(director, 'director-assignment'));
  assert.equal(permittedPage(quality, 'director-assignment'), false);
  assert.ok(directorEmployees(director).every(p => p.branch === 'DemirBank-Manas Branch'));
  assert.ok(directoryEmployees(director).every(p => p.branch === 'DemirBank-Manas Branch'));
  assert.deepEqual(directorEmployees(quality), []);
  assert.ok(syncFabricaBranch(director, storage));
  assert.equal(syncFabricaBranch(director, storage), false);
  assert.equal(directorWorkspace(director, {}, storage).notifications.length, 1);
});

test('assignment activates plan and schedules, restricts branch and preserves history on reassignment', () => {
  const storage = memory();
  try {
    restoreMentorAssignments(storage);
    assert.deepEqual(eligiblePlans(employeeRecords.find(p => p.id === newcomer)), ['marketing', 'general']);
    assert.equal(saveMentorAssignment(director, 'demo-mentee-anna', 'demo-mentor-elmira', storage, {reason:'x'}), false);
    assert.equal(availableMentors(director, 'demo-mentee-anna').length, 0);
    assert.equal(saveMentorAssignment(director, newcomer, mentor, storage, { startDate:'2026-12-15', programId:'invalid' }), false);
    assert.ok(saveMentorAssignment(director, newcomer, mentor, storage, { startDate:'2026-12-15', programId:'marketing' }));
    assert.equal(findAssignedMentor(employeeRecords, newcomer).id, mentor);
    assert.equal(readOnboardingRecords(storage)[newcomer].startDate, '2026-12-15');
    assert.ok(storage.getItem('mentorup-demo-quality-feedback-v1').includes(newcomer));
    const learning = '{"x":{"completed":[0]}}';
    storage.setItem('mentorup-learning-state-v1', learning);
    assert.equal(saveMentorAssignment(director, newcomer, 'demo-current-employee', storage), false);
    // The current mentor is already at capacity.
    assert.equal(saveMentorAssignment(director, newcomer, 'demo-current-employee', storage, {reason:'Coverage'}), false);
    assert.equal(storage.getItem('mentorup-learning-state-v1'), learning);
    assert.equal(assignmentHistory(director, storage).length, 1);
    assert.deepEqual(assignmentHistory(quality, storage), []);
    restoreMentorAssignments(storage);
    assert.equal(findAssignedMentor(employeeRecords, newcomer).id, mentor);
  } finally { restoreMentorAssignments(memory()); }
});

test('branch inventory and fulfillment are scoped and affect redemption', () => {
  const storage = memory();
  assert.ok(setDirectorStock(director, 'book', 1, storage));
  assert.equal(setDirectorStock(quality, 'mug', 2, storage), false);
  const cart = [['Фирменный блокнот', 250, 'book']];
  const learner = signInDemo('demo-mentee-daniyar');
  const progress = { [learner.employeeId]: { completed: [0, 1, 2, 3] } };
  const orders = redeemCart(learner, cart, progress, storage);
  assert.equal(orders.length, 1);
  assert.equal(directorStock(director, 'book', storage), 0);
  assert.equal(redeemCart(learner, cart, progress, storage), null);
  assert.equal(directorOrders(director, storage).length, 1);
  assert.equal(fulfillDirectorOrder(quality, orders[0].id, storage), false);
  assert.ok(fulfillDirectorOrder(director, orders[0].id, storage));
  assert.equal(fulfillDirectorOrder(director, orders[0].id, storage), false);
});

test('reassignment requires a reason and retains original onboarding and learning', () => {
  const storage = memory();
  try {
    restoreMentorAssignments(storage);
    assert.ok(saveMentorAssignment(director, newcomer, mentor, storage, { startDate: '2026-12-15', programId: 'marketing' }));
    const hr = signInDemo('demo-workspace-people');
    assert.ok(saveMentorAssignment(hr, 'demo-mentee-amina', null, storage));
    assert.equal(saveMentorAssignment(director, newcomer, 'demo-current-employee', storage), false);
    assert.ok(saveMentorAssignment(director, newcomer, 'demo-current-employee', storage, { reason: 'Coverage change' }));
    assert.equal(readOnboardingRecords(storage)[newcomer].startDate, '2026-12-15');
    assert.equal(readOnboardingRecords(storage)[newcomer].programId, 'marketing');
    const event = assignmentHistory(director, storage)[0];
    assert.equal(event.previousMentorId, mentor);
    assert.equal(event.reason, 'Coverage change');
    assert.equal(findAssignedMentor(employeeRecords, newcomer).id, 'demo-current-employee');
  } finally { restoreMentorAssignments(memory()); }
});

test('director screens render in Russian and English', async () => {
  const { createServer } = await import('vite');
  const { default: React } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const cacheDir = await mkdtemp(join(tmpdir(), 'mentorup-director-test-'));
  const server = await createServer({ configFile: false, cacheDir, optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false, hmr: false }, appType: 'custom', logLevel: 'error' });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: memory() });
  try {
    const ui = await server.ssrLoadModule('/src/components/BranchDirectorWorkspace.jsx');
    for (const language of ['ru', 'en']) for (const component of ['DirectorDashboard', 'DirectorEmployees', 'DirectorMentorship', 'DirectorAssignment']) {
      const html = renderToStaticMarkup(React.createElement(ui[component], { session: director, language,
        actor: { firstName: 'Демо', branch: 'DemirBank-Manas Branch' }, learningState: {}, onNavigate() {}, onChanged() {} }));
      assert.ok(html.length > 100, component);
      if (language === 'en') assert.doesNotMatch(html.replace(/ value="[^"]*"/g, ''), /[А-Яа-яЁё]/, component);
    }
  } finally { await server.close(); await rm(cacheDir, { recursive: true, force: true }); }
});
