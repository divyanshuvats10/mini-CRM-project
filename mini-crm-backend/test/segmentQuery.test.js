const test = require('node:test');
const assert = require('node:assert');
const { buildQuery, normalizeRules } = require('../lib/segmentQuery');

const DAY = 24 * 60 * 60 * 1000;

test('numeric rules become typed MongoDB conditions', () => {
  const q = buildQuery([{ field: 'totalSpend', operator: '>', value: '5000' }, { field: 'visits', operator: '<=', value: 3 }]);
  assert.deepStrictEqual(q, { $and: [{ totalSpend: { $gt: 5000 } }, { visits: { $lte: 3 } }] });
});

test('"lastActive > N" means inactive for more than N days', () => {
  const before = Date.now();
  const q = buildQuery([{ field: 'lastActive', operator: '>', value: 90 }]);
  const cutoff = q.$and[0].lastActive.$lt;
  assert.ok(cutoff instanceof Date);
  assert.ok(Math.abs(cutoff.getTime() - (before - 90 * DAY)) < 1000);
});

test('"lastActive < N" means active within the last N days', () => {
  const q = buildQuery([{ field: 'lastActive', operator: '<', value: 30 }]);
  assert.ok(q.$and[0].lastActive.$gt instanceof Date);
});

test('empty rules match everyone', () => {
  assert.deepStrictEqual(buildQuery([]), {});
});

test('unknown fields, operators and bad values are rejected', () => {
  assert.throws(() => normalizeRules([{ field: 'password', operator: '>', value: 1 }]), /unknown field/);
  assert.throws(() => normalizeRules([{ field: 'visits', operator: '$where', value: 1 }]), /unknown operator/);
  assert.throws(() => normalizeRules([{ field: 'visits', operator: '>', value: 'abc' }]), /non-negative number/);
  assert.throws(() => normalizeRules({}), /array/);
});
