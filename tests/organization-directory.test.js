import test from 'node:test';
import assert from 'node:assert/strict';
import { bankStructure, directoryEmployees, organizationStructure } from '../src/data/organizationDirectory.js';
import { demoAccounts, ROLE, visibleEmployees } from '../src/data/workspaces.js';
import { signInDemo } from '../src/data/auth.js';

test('organization structure remains available and directors see only their branch records', () => {
  const sessions = demoAccounts.map(a => signInDemo(a.employeeId));
  const expected = Object.keys(bankStructure);
  for (const session of sessions) {
    const people = directoryEmployees(session);
    const structure = organizationStructure(people);
    assert.deepEqual(Object.keys(structure), expected);
    assert.ok(structure['Head Office'].includes('Treasury'));
    assert.ok(structure.Liverpool.includes('HR'));
    if (session.role === ROLE.DIRECTOR) {
      assert.ok(people.length > 0);
      assert.ok(people.every(p => p.branch === 'DemirBank-Manas Branch'));
    } else {
      assert.ok(people.some(p => p.department === 'HR'));
    }
    assert.ok(people.some(p => p.department === 'Marketing'));
    assert.ok(people.every(p => !('learningProgress' in p) && !('mentorId' in p) && !('testResults' in p)));
  }
  assert.deepEqual(directoryEmployees(null), []);
  assert.deepEqual(directoryEmployees({ ...sessions[0], role: ROLE.HR }), []);
  assert.ok(visibleEmployees(sessions[0]).length < directoryEmployees(sessions[0]).length);
});

test('new divisions and departments extend the structure without duplicates', () => {
  const structure = organizationStructure([
    { division: 'New division', department: 'New team' },
    { division: 'New division', department: 'New team' },
    { division: 'Head Office', department: 'New department' },
  ]);
  assert.deepEqual(structure['New division'], ['New team']);
  assert.ok(structure['Head Office'].includes('New department'));
  assert.ok(!bankStructure['Head Office'].includes('New department'));
});
