import test from 'node:test';
import assert from 'node:assert/strict';
import { moonPhase, planBombs, renderBombs, renderTree, skyOf, sunAt } from './art.mjs';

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
      for (const season of ['winter', 'spring', 'summer', 'autumn'])
        for (const sky of ['night', 'dawn', 'day', 'dusk']) assert.doesNotMatch(renderTree({ days: make(f), theme, season, sky }), /NaN|undefined|Infinity/);
      assert.doesNotMatch(renderBombs({ days: make(f), theme }), /NaN|undefined|Infinity/);
    }
});
test('only valid GitHub names land on the fence', () => {
  const svg = renderTree({ days: make(() => 1), guests: ['<script>', 'a"b', 'octo-fan'] });
  assert.ok(svg.includes('octo-fan') && !svg.includes('&lt;script') && !svg.includes('a"b'));
});
test('moon matches known new and full moons', () => {
  const off = (iso, want) => { const d = Math.abs(moonPhase(new Date(iso)) - want); return Math.min(d, 1 - d) * 29.53 * 24; };
  assert.ok(off('2026-08-12T17:37Z', 0) < 2); // solar eclipse
  assert.ok(off('2026-03-03T11:38Z', 0.5) < 2); // lunar eclipse
  assert.ok(off('2026-12-24T01:28Z', 0.5) < 2);
});
test('sun rises and sets when it should in Eindhoven', () => {
  // The horizon is -0.83 degrees; a quarter of an hour moves the sun about 2 degrees.
  for (const [iso, rising] of [['2026-12-22T07:46Z', true], ['2026-12-22T15:31Z', false], ['2026-06-21T03:22Z', true], ['2026-06-21T20:01Z', false]]) {
    const sun = sunAt(new Date(iso));
    assert.ok(Math.abs(sun.height + 0.83) < 1.2, `${iso} ${sun.height}`);
    assert.equal(sun.rising, rising);
  }
  assert.deepEqual(['T02:00Z', 'T07:45Z', 'T12:00Z', 'T15:45Z'].map((t) => skyOf(new Date('2026-12-22' + t))), ['night', 'dawn', 'day', 'dusk']);
});
test('a new push leaves the other weeks alone', () => {
  const a = make((i) => i % 7), b = a.map((d, i) => (i === 366 ? { ...d, count: d.count + 3 } : d));
  const [x, y] = [a, b].map((days) => renderTree({ days }).split('\n'));
  assert.ok(x.filter((l, i) => l !== y[i]).length < 15);
});
