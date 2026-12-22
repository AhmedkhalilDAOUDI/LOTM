import test from 'node:test'; import assert from 'node:assert/strict'; import { createPurse, COUNTERS } from '../src/case/shop.js';
test('a purse pays once per order, one order at a time, and never goes below nothing', () => {
  const p = createPurse(); assert.equal(p.buy('cafe', 0), 'The server sets down Desi pie. Warm pastry with spiced filling.'); assert.equal(p.pence, 18); assert.match(p.buy('bakery', 0), /^Finish what/); assert.equal(p.pence, 18); assert.match(p.finish(), /crumbs/); assert.equal(p.finish(), '');
  p.buy('cafe', 1); assert.match(p.finish(), /sip/); assert.match(p.buy('bakery', 1), /^The baker wraps Cinnamon bun/); p.finish(); while (p.pence >= 6) { p.buy('cafe', 0); p.finish(); } assert.equal(p.pence, 1); assert.match(p.buy('bakery', 2), /enough pennies/); assert.equal(p.order, null); assert.equal(p.pence, 1);
  for (const c of Object.values(COUNTERS)) for (const [n, d] of c.items) assert.ok(n && d > 0);
});
