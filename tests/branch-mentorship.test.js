import test from 'node:test';
import assert from 'node:assert/strict';
import { employeeRecords, sameBranch, findAssignedMentor, findAssignedMentees, setMentorAssignment } from '../src/data/employeeDirectory.js';
import { visibleEmployees, ROLE } from '../src/data/workspaces.js';

test('all demo mentees have mentors from the same branch', () => {
  for (const person of employeeRecords.filter(p => p.mentorshipStatus === 'mentee')) {
    const mentor = findAssignedMentor(employeeRecords, person.id);
    assert.ok(mentor, person.id);
    assert.ok(sameBranch(person, mentor), person.id);
    assert.ok(findAssignedMentees(employeeRecords, mentor.id).some(p => p.id === person.id));
  }
});

test('assignment rejects missing or different branches and scopes existing invalid links', () => {
  const records = [
    { id: 'center', branch: 'Center', mentorshipStatus: 'mentor' },
    { id: 'osh', branch: 'Osh', mentorshipStatus: 'mentor' },
    { id: 'student', branch: ' center ', mentorshipStatus: 'mentee', mentorId: null },
    { id: 'unknown', branch: null, mentorshipStatus: 'mentee', mentorId: null },
  ];
  const assigned = setMentorAssignment(records, 'student', 'center');
  assert.equal(findAssignedMentor(assigned, 'student').id, 'center');
  assert.throws(() => setMentorAssignment(records, 'student', 'osh'), /same branch/);
  assert.throws(() => setMentorAssignment(records, 'unknown', 'center'), /same branch/);
  const invalid = records.map(p => p.id === 'student' ? { ...p, mentorId: 'osh' } : p);
  assert.equal(findAssignedMentor(invalid, 'student'), null);
  assert.deepEqual(findAssignedMentees(invalid, 'osh'), []);
  const custom = employeeRecords.map(p => p.id === 'demo-mentee-daniyar' ? { ...p, branch: 'Other branch' } : p);
  assert.ok(!visibleEmployees({ employeeId: 'demo-current-employee', role: ROLE.MENTOR }, custom).some(p => p.id === 'demo-mentee-daniyar'));
});
