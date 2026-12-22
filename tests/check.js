import test from 'node:test';
import assert from 'node:assert/strict';
import { CAST } from '../src/chars/cast.js';

// The cast is split over several files (part 0..of-1) because node runs test files side by side.
export function checkCast(part, of) {
  for (const def of Object.values(CAST).filter((_, i) => i % of === part)) for (const quality of [1, 0.45]) test(`${def.id} at quality ${quality} is a sound skinned mesh`, () => {
    const { builder: b } = def.build(quality), n = b.pos.length / 3;
    for (const k of ['pos', 'nor', 'col', 'mat', 'ext', 'uv', 'sw']) assert.ok(b[k].every(Number.isFinite), `${k} has bad numbers`);
    assert.ok(b.si.every((i) => i >= 0 && i < b.bones.length), 'weights point at real bones');
    assert.ok(b.idx.every((i) => i < n), 'indices in range');
    for (let i = 0; i < n; i++) { const s = b.sw[i * 4] + b.sw[i * 4 + 1] + b.sw[i * 4 + 2] + b.sw[i * 4 + 3]; assert.ok(Math.abs(s - 1) < 1e-6, `vertex ${i} weights sum to ${s}`); }
    let y0 = 9, y1 = -9; for (let i = 0; i < n; i++) { y0 = Math.min(y0, b.pos[i * 3 + 1]); y1 = Math.max(y1, b.pos[i * 3 + 1]); }
    assert.ok(y0 > -0.01 && y0 < 0.02, `stands on the floor (${y0})`); assert.ok(y1 > 1.4 && y1 < 2.3, `human height (${y1})`);
    console.log(`  ${def.id} q${quality}: ${n} vertices, ${b.idx.length / 3} triangles`);
  });
}
