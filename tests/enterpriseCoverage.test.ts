import assert from 'node:assert/strict';
import test from 'node:test';
import { continuity, continuityGroups } from '../src/academic/enterprise/continuity.ts';
import { itgc, itgcGroups } from '../src/academic/enterprise/itgc.ts';
import { trustCriteria, trustGroups } from '../src/academic/enterprise/soc.ts';

test('enterprise references are unique and every published group has substantive entries', () => {
  assert.equal(new Set(continuity.map(row => row[0])).size, continuity.length);
  assert.equal(continuityGroups.length, 7);
  assert.equal(continuity.filter(row => row[0].startsWith('8')).length, 19);
  assert.equal(new Set(itgc.map(row => row.id)).size,108);
  assert.equal(new Set(itgc.map(row => row.activity)).size,108);
  assert.equal(itgcGroups.length,18);
  assert.ok(itgc.every(row => row.operation.length > 70 && row.population.length > 70));
  assert.equal(new Set(trustCriteria.map(row => row.id)).size,61);
  assert.equal(trustCriteria.filter(row => row.group.startsWith('CC')).length,33);
  assert.deepEqual(new Set(trustCriteria.map(row => row.group)),new Set(trustGroups.map(row => row[0])));
});
