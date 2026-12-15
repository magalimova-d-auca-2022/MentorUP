import test from 'node:test';
import assert from 'node:assert/strict';
import { mentorAttention } from '../src/data/mentorWorkspace.js';

test('attention includes only flagged assessments and journal revisits without duplicates', () => {
  const person = { id: 'a' };
  const items = mentorAttention([{ person, modules: [
    { title: 'Service', status: 'needs-review' },
    { title: 'Security', status: 'in-progress' },
    { title: 'Products', status: 'passed' },
  ], entries: [
    { topic: 'service', stage: 'revisit' },
    { topic: 'CBS', stage: 'revisit', isDemo: true },
    { topic: 'Products', stage: 'guided' },
  ] }]);
  assert.deepEqual(items.map(i => [i.title, i.reason]), [['Service', 'assessment'], ['CBS', 'journal']]);
  assert.equal(items[1].isDemo, true);
});

test('attention keeps separate mentees and limits the dashboard to four items', () => {
  const people = ['a', 'b', 'c', 'd', 'e'].map(id => ({
    person: { id }, modules: [{ title: 'Service', status: 'needs-review' }], entries: [],
  }));
  assert.equal(mentorAttention(people).length, 4);
  assert.deepEqual(mentorAttention(people).map(i => i.person.id), ['a', 'b', 'c', 'd']);
});
