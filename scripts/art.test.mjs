import test from 'node:test';
import assert from 'node:assert/strict';
import { planBombs, renderBombs, renderTree } from './art.mjs';

const make = (count) => Array.from({ length: 367 }, (_, i) => ({ date: new Date(Date.UTC(2025, 11, 21 + i)).toISOString().slice(0, 10), count: count(i) }));

test('every contribution gets blown up, also for an empty or packed year', () => {
  for (const f of [() => 0, () => 9, (i) => i % 5]) {
    const { cells } = planBombs(make(f));
    assert.ok(cells.every((c) => (c.level > 0) === c.bomb >= 0));
  }
});
test('output has no broken values in any season', () => {
  for (const f of [() => 0, (i) => i % 90])
    for (const theme of ['dark', 'light']) {
      for (const season of ['winter', 'spring', 'summer', 'autumn']) assert.doesNotMatch(renderTree({ days: make(f), theme, season }), /NaN|undefined|Infinity/);
      assert.doesNotMatch(renderBombs({ days: make(f), theme }), /NaN|undefined|Infinity/);
    }
});
test('only valid GitHub names land on the fence', () => {
  const svg = renderTree({ days: make(() => 1), guests: ['<script>', 'a"b', 'octo-fan'] });
  assert.ok(svg.includes('octo-fan') && !svg.includes('&lt;script') && !svg.includes('a"b'));
});
