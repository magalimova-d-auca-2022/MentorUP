import test from 'node:test';
import assert from 'node:assert/strict';
import { bankCities, bankLocations, bankLocation, canonicalBranchId } from '../src/data/bankLocations.js';
import { employeeRecords, sameBranch, findAssignedMentees, setMentorAssignment } from '../src/data/employeeDirectory.js';
import { signInDemo, permittedPage } from '../src/data/auth.js';
import { availableMentors, saveMentorAssignment, restoreMentorAssignments } from '../src/data/mentorshipAssignments.js';

test('location catalog includes all supplied points and retains existing branch keys', () => {
  assert.equal(bankLocations.length, 23);
  assert.equal(new Set(bankLocations.map(l => l.id)).size, bankLocations.length);
  assert.equal(bankCities.length, 8);
  for (const id of ['DemirBank-Manas Branch', 'DemirBank-Center Branch', 'DemirBank-Osh Branch', 'DemirBank-Gorky Branch']) assert.ok(bankLocation(id));
  assert.match(bankLocation('DemirBank-Yuzhny Branch').address.ru, /299В/);
  assert.match(bankLocation('DemirBank-Naryn Branch').address.ru, /24/);
  assert.ok(bankLocation('DemirBank-Chuy 304').note);
  assert.equal(canonicalBranchId(' Центр '), canonicalBranchId('DemirBank-Center Branch'));
  assert.equal(sameBranch({ branch: 'DemirBank-Center Branch' }, { branch: 'DemirBank-Manas Branch' }), false);
});

test('assignments enforce same location and two mentees, with authorized persistence', () => {
  const records = [
    { id: 'm', branch: 'Center', mentorshipStatus: 'mentor' },
    ...['a', 'b', 'c'].map(id => ({ id, branch: 'Center', mentorshipStatus: 'not-assigned' })),
    { id: 'other', branch: 'Manas', mentorshipStatus: 'not-assigned' },
  ];
  const two = setMentorAssignment(setMentorAssignment(records, 'a', 'm'), 'b', 'm');
  assert.throws(() => setMentorAssignment(two, 'c', 'm'), /at most two/);
  assert.throws(() => setMentorAssignment(two, 'other', 'm'), /same branch/);
  assert.doesNotThrow(() => setMentorAssignment(two, 'a', 'm'));

  const values = new Map();
  const storage = { getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, String(v)) };
  const hr = signInDemo('demo-workspace-people'), quality = signInDemo('demo-workspace-quality');
  const mentor = 'demo-current-employee', first = 'demo-mentee-daniyar', second = 'demo-mentee-amina', extra = 'demo-mentee-ivan';
  try {
    restoreMentorAssignments(storage);
    assert.equal(findAssignedMentees(employeeRecords, mentor).length, 2);
    assert.equal(saveMentorAssignment(quality, first, null, storage), false);
    assert.equal(saveMentorAssignment(hr, extra, mentor, storage), false);
    assert.ok(saveMentorAssignment(hr, first, null, storage));
    assert.ok(saveMentorAssignment(hr, second, mentor, storage));
    assert.ok(availableMentors(hr, first).some(m => m.person.id === mentor));
    restoreMentorAssignments(storage);
    assert.equal(findAssignedMentees(employeeRecords, mentor).length, 1);
    assert.ok(permittedPage(hr, 'mentorship-management'));
    assert.equal(permittedPage(quality, 'mentorship-management'), false);
  } finally {
    values.clear(); restoreMentorAssignments(storage);
  }
});
