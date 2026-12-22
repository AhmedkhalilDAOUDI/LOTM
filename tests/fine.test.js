import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { CAST } from '../src/chars/cast.js';
import { Character, FINE } from '../src/chars/character.js';
import { FINGERS, JOINTS } from '../src/chars/fingers.js';
import { STRANDS } from '../src/chars/strands.js';

test('finger recordings are whole, and every one a hand asks for exists', () => {
  for (const [name, c] of Object.entries(FINGERS)) {
    assert.ok(Number.isInteger(c.frames) && c.frames > 0, `${name} has ${c.frames} frames`);
    for (let i = 0; i < c.data.length; i += 4) assert.ok(Math.abs(Math.hypot(...c.data.subarray(i, i + 4)) - 1) < 0.001, `${name}: joint ${(i / 4) % JOINTS} is not a rotation`);
  }
  const src = readFileSync(new URL('../src/chars/character.js', import.meta.url), 'utf8'), body = src.slice(src.indexOf('  fingers(side, dt)'), src.indexOf('  face(dt, look'));
  for (const [, n] of body.matchAll(/'([A-Z][a-z]+)'/g)) assert.ok(FINGERS[n], `no recording called ${n}`);
});

test('fingers never jump through any action', () => {
  const look = new Vector3(0, 1.5, 5), last = {};
  for (const id of FINE) { const c = new Character(CAST[id], 0.45); let worst = 0;
    for (const [act, speed] of [['idle', 0], ['talk', 0], ['think', 0], ['greet', 0], ['idle', 1.25], ['idle', 3.6], ['idle', 0]]) { c.play(act); for (let i = 0; i < 400; i++) { c.update(1 / 60, { look, speed }); for (const s of ['L_', 'R_']) for (const f of ['index', 'pinky', 'thumb']) { const q = c.b[s + f + '2'].quaternion, k = s + f; if (last[k]) worst = Math.max(worst, last[k].angleTo(q)); (last[k] ??= q.clone()).copy(q); } } }
    assert.ok(worst < 0.35, `${id}: a finger turned ${(worst * 57.3).toFixed(0)} degrees in one frame`); for (const k in last) delete last[k];
  }
});

test('fine locks belong to real people and stay on their heads', () => {
  for (const [id, o] of Object.entries(STRANDS)) { assert.ok(CAST[id] && FINE.has(id), id); for (const list of Object.values(o)) for (const a of list) { assert.ok(a.length === 24 || a.length === 36); for (let i = 0; i < a.length; i += 3) assert.ok(Math.abs(a[i]) < 1600 && a[i + 1] < 2000 && a[i + 1] > -6000 && Math.abs(a[i + 2]) < 2600, `${id}: point ${a.slice(i, i + 3)}`); } }
});
