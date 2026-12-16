const test = require('node:test');
const assert = require('node:assert');
const { tierOf } = require('../lib/tiers');
const { buildDemoData } = require('../lib/demoData');

const DAY = 24 * 60 * 60 * 1000;
const now = Date.parse('2026-12-16T12:00:00Z');
const ago = (d) => new Date(now - d * DAY);

test('tiers follow recency first, then spend, visits and age', () => {
  assert.strictEqual(tierOf({ lastActive: ago(150), totalSpend: 90000, visits: 20, createdAt: ago(300) }, now), 'lost');
  assert.strictEqual(tierOf({ lastActive: ago(80), totalSpend: 90000, visits: 20, createdAt: ago(300) }, now), 'atRisk');
  assert.strictEqual(tierOf({ lastActive: ago(5), totalSpend: 30000, visits: 3, createdAt: ago(300) }, now), 'champion');
  assert.strictEqual(tierOf({ lastActive: ago(45), totalSpend: 30000, visits: 6, createdAt: ago(300) }, now), 'loyal');
  assert.strictEqual(tierOf({ lastActive: ago(2), totalSpend: 500, visits: 1, createdAt: ago(10) }, now), 'new');
  assert.strictEqual(tierOf({ lastActive: ago(20), totalSpend: 500, visits: 2, createdAt: ago(100) }, now), 'active');
  assert.strictEqual(tierOf({ totalSpend: 0, visits: 0 }, now), 'lost');
});

test('demo data is deterministic and internally consistent', () => {
  const a = buildDemoData(now);
  const b = buildDemoData(now);
  assert.deepStrictEqual(a.customers.map((c) => c.email), b.customers.map((c) => c.email));
  assert.strictEqual(new Set(a.customers.map((c) => c.email)).size, a.customers.length);
  for (const c of a.customers) {
    const mine = a.orders.filter((o) => o.customerEmail === c.email);
    assert.strictEqual(mine.length, c.visits);
    assert.strictEqual(mine.reduce((s, o) => s + o.amount, 0), c.totalSpend);
    assert.ok(mine.every((o) => o.date <= c.lastActive && o.date.getTime() <= now));
  }
  const tiers = new Set(a.customers.map((c) => tierOf(c, now)));
  for (const t of ['champion', 'loyal', 'new', 'atRisk', 'lost']) assert.ok(tiers.has(t), `has ${t}`);
});
