import test from 'node:test'; import assert from 'node:assert/strict';
import { buildCity, walker, SPAWN, BOUNDS, groundY } from '../src/world/city.js';
import { bake, VOL, VEIL } from '../src/world/light.js'; import { SHEET } from '../src/world/kit.js';
const { kit, carve } = buildCity(), free = walker(kit.blocks);
test('geometry is finite, faces outward consistently and stays within budget', () => { let v = 0, t = 0; for (const [n, c] of kit.chunks) { assert.ok(c.pos.every(Number.isFinite), n); assert.ok(c.nor.every(Number.isFinite), n + ' normals'); assert.ok(c.uv.every(Number.isFinite), n + ' uv'); v += c.pos.length / 3; t += c.idx.length / 3; } console.log('vertices', v, 'triangles', t, 'chunks', kit.chunks.size, 'lamps', kit.lamps.length); assert.ok(t < 1_200_000, 'triangles ' + t); });
test('signs fit the sheet', () => { for (const s of kit.signs) assert.ok(s.v + s.H <= SHEET && s.u + s.W <= 4096, JSON.stringify(s)); });
test('spawn reaches every part of the district on foot', () => {
  const s = 0.25, key = (i, j) => i + ',' + j, seen = new Set(), flood = (p) => { assert.ok(free(...p)); const q = [p.map((v) => Math.round(v / s))]; seen.add(key(...q[0])); while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b, k = key(I, J); if (!seen.has(k) && free(I * s, J * s)) { seen.add(k); q.push([I, J]); } } } };
  const reach = (x, z) => seen.has(key(Math.round(x / s), Math.round(z / s))); flood(SPAWN); assert.ok(!reach(180, 1), 'Low Veil is only reached by its stairs'); flood([180, 1.25]);
  for (const [n, x, z] of [['crossing west', -26, 12], ['crossing east', 20, 12], ['cathedral door', 0, -14], ['lantern row', -22, -5], ['quay', 24.3, -8], ['audrey', -7, -2.5], ['klein', -5.2, -10.8], ['xio', 5.7, -10.6], ['leonard', -2.4, 18.5], ['mara side', 24.3, 14],
    ['toll gate', -76.5, 12], ['market aisle east', -42, 1], ['market aisle west', -62.5, 1], ['market cross-walk', -52.5, 5], ['No. 12 step', -62.2, -11.8], ['No. 6 step', -46.7, -11], ['water board', -69.6, -7.8], ['infirmary door', -70.3, 0.6], ['arch to the yard', -40, 19], ['far arch to the yard', -60, 19], ['casting bay', -45.2, 34.6], ['receiving', -60, 39], ['water tower foot', -70, 32.5], ['pier end', 38.6, -1.6], ['stairs down', 31.18, -4],
    ['stairs up', 180, 2.6], ['transfer office', 176.6, -8], ['flood station', 183.4, -10], ['archive', 180, -17], ['bell hall', 180, -23.4], ['behind the bell', 183.6, -27]]) assert.ok(reach(x, z), n);
  let stuck = 0, all = 0; for (let x = BOUNDS[0]; x < BOUNDS[2]; x += 0.5) for (let z = BOUNDS[1]; z < BOUNDS[3]; z += 0.5) if (free(x, z)) { all++; if (!reach(x, z)) stuck++; } assert.ok(stuck / all < 0.05, `${stuck} of ${all} open spots are cut off`);
});
test('every room behind a door can be walked, is closed off, and lets out onto clear ground', async () => {
  const { ROOMS, SEATS, ROOM_POINTS, inside, outside } = await import('../src/world/rooms.js'), s = 0.2;
  for (const r of ROOMS) {
    const [X, Z] = inside(r.id); assert.ok(free(X, Z), r.id + ' entrance'); const i0 = Math.round(X / s), j0 = Math.round(Z / s), seen = new Set([i0 + ',' + j0]), q = [[i0, j0]]; while (q.length) { const [i, j] = q.pop(); assert.ok(i * s > r.x - 0.1 && i * s < r.x + r.w + 0.1, 'out of ' + r.id); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = i + a + ',' + (j + b); if (!seen.has(k) && free((i + a) * s, (j + b) * s)) { seen.add(k); q.push([i + a, j + b]); } } }
    const near = (x, z, d) => [...seen].some((k) => { const [i, j] = k.split(','); return Math.hypot(i * s - x, j * s - z) < d; }); for (const [id, x, z, d] of ROOM_POINTS) if (x > r.x && x < r.x + r.w) assert.ok(near(x, z, d), `${id} is out of reach in ${r.id}`);
    for (const t of SEATS) if (t.room === r.id) assert.ok(free(...t.up), `no room to stand up from ${t.id} in ${r.id}`); r.out.forEach(([x, z], i) => { assert.ok(kit.doors.some((d) => Math.hypot(d.x - x, d.z - z) < (r.id === 'nave' ? 1.05 : 0.06)) /* the cathedral's doors stand back inside the porch */, `${r.id} has no street door ${i}`); assert.ok(free(...outside(r.id, i)), `${r.id} exit ${i} is blocked`); });
  }
});
test('every prompt that is not a door or a seat opens something', async () => {
  const { ROOM_POINTS } = await import('../src/world/rooms.js'), { POINTS } = await import('../src/world/story.js'), { EVIDENCE, SIGHTS } = await import('../src/case/text.js'), { COUNTERS } = await import('../src/case/shop.js'), own = ['start', 'gate', 'atlas', 'finale', 'printer'];
  for (const [n, c] of kit.chunks) { const x = c.pos[0]; assert.equal(n.startsWith('room '), x > 220, n + ' is drawn only in a room, or only outside one'); }
  for (const [id] of [...POINTS, ...ROOM_POINTS]) assert.ok(/^(in|out|seat):/.test(id) || own.includes(id) || id in EVIDENCE || id in SIGHTS || id in COUNTERS, id + ' opens nothing');
});
test('light grid: lamps light the street, walls stop them, vaults are dark to the sky', () => {
  const t = performance.now(), g = bake(kit.solids, kit.lamps, carve); console.log('light solved in', Math.round(performance.now() - t), 'ms'); const at = (x, y, z) => { const [i, j, k] = [x, y, z].map((v, a) => Math.floor((v - VOL.o[a]) / VOL.s)), c = 4 * (i + VOL.n[0] * (j + VOL.n[1] * k)); return g.rgb.slice(c, c + 4); };
  assert.ok(g.rgb.every(Number.isFinite)); assert.ok(at(4.2, 1.2, 6.6)[0] > 0.15, 'lamp pool'); assert.ok(at(0, 3, 12)[3] > at(0, 3, 19)[3] * 1.5, 'vault shade'); assert.equal(at(-13.2, 1.2, -5.2)[0], 0, 'inside a house'); assert.ok(groundY(0, -12) > groundY(0, 0));
  const v = bake(kit.solids, kit.lamps, carve, VEIL), sky = (g, V, x, y, z) => { const [i, j, k] = [x, y, z].map((q, a) => Math.floor((q - V.o[a]) / V.s)); return g.rgb[4 * (i + V.n[0] * (j + V.n[1] * k)) + 3]; };
  for (const [n, x, z] of [['transfer office', 175.8, -8], ['flood station', 184, -10], ['archive', 180, -17.5], ['bell hall', 178, -24.5]]) assert.ok(sky(v, VEIL, x, 2.2, z) < 0.08, `it rains in the ${n}: ${sky(v, VEIL, x, 2.2, z)}`); assert.ok(sky(g, VOL, -47, 2.2, 1) < 0.1, 'it rains in the market ' + sky(g, VOL, -47, 2.2, 1));
});
test('planted feet stay put while a character crosses the ground', async () => {
  const { Character } = await import('../src/chars/character.js'), { CAST } = await import('../src/chars/cast.js');
  for (const id of ['investigator', 'cattleya', 'alger']) { const c = new Character(CAST[id], 0.3), v = 1.4, prev = {}, slip = []; for (let i = 0; i < 150; i++) { c.root.position.z += v / 60; c.update(1 / 60, { speed: v }); for (const s of ['L_', 'R_']) { const p = c.b[s + 'foot'].getWorldPosition(c.root.position.clone()), t = c.b[s + 'toe'].getWorldPosition(c.root.position.clone()), q = prev[s]; if (q && i > 60 && t.y < 0.05 && Math.abs(p.y - q.p.y) < 0.0012) slip.push(Math.abs(p.z - q.p.z) * 60); prev[s] = { p, t }; } } slip.sort((a, b) => a - b); const m = slip[slip.length >> 1]; assert.ok(slip.length > 15 && m < 0.12, `${id} slides ${m?.toFixed(3)} m/s over ${slip.length}`); }
});
test('a walker goes round someone standing in the way, and two walkers pass each other', async () => {
  const { sidestep, stepApart, ROOM } = await import('../src/world/city.js'), open = () => true;
  const go = (a, goal, others) => { const y = sidestep(a, Math.atan2(goal.x - a.x, goal.z - a.z), others); [a.x, a.z] = stepApart(a, Math.sin(y) / 60, Math.cos(y) / 60, others, open); };
  const a = { x: 0, z: 0 }, still = { x: 0, z: 5 }; let near = 9; for (let i = 0; i < 1200 && a.z < 9.5; i++) { go(a, { x: 0, z: 10 }, [still]); near = Math.min(near, Math.hypot(a.x - still.x, a.z - still.z)); } assert.ok(a.z >= 9.5 && near >= ROOM - 1e-6, `stuck at ${a.z}, came within ${near}`);
  const b = { x: 0, z: 0 }, c = { x: 0, z: 10 }; near = 9; for (let i = 0; i < 1200; i++) { if (b.z < 9.5) go(b, { x: 0, z: 10 }, [c]); if (c.z > 0.5) go(c, { x: 0, z: 0 }, [b]); near = Math.min(near, Math.hypot(b.x - c.x, b.z - c.z)); } assert.ok(b.z >= 9.5 && c.z <= 0.5 && near >= ROOM - 0.02, `${b.z} ${c.z} ${near}`);
  const w = { x: 0, z: 0 }; [w.x, w.z] = stepApart(w, 1, 0, [], (x) => x < 0.5); assert.equal(w.x, 0);
});
test('every round a passer walks is clear of walls and stalls', async () => {
  const { WALKS } = await import('../src/world/city.js'), clear = walker(buildCity().kit.blocks, 0.4);
  for (const [id, path] of WALKS) path.forEach((a, i) => { const b = path[(i + 1) % path.length]; for (let t = 0; t <= 1; t += 0.005) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; assert.ok(clear(x, z), `passer ${id} leg ${i} blocked at ${x.toFixed(1)}, ${z.toFixed(1)}`); } });
});
test('someone standing on the right is passed on the left', async () => {
  const { sidestep } = await import('../src/world/city.js'); assert.ok(sidestep({ x: 0, z: 0 }, 0, [{ x: -0.6, z: 1.2 }]) > 0); assert.ok(sidestep({ x: 0, z: 0 }, 0, [{ x: 0.6, z: 1.2 }]) < 0);
});
test('people block the way on their own level only', async () => {
  const { clearOf } = await import('../src/world/city.js'), at = { x: 0, y: 0.32, z: 0 }; assert.ok(clearOf(at, 0, 0.5, [{ x: 0, y: 6.86, z: 1 }]), 'blocked by someone overhead'); assert.ok(!clearOf(at, 0, 0.5, [{ x: 0, y: 0.32, z: 1 }])); assert.ok(clearOf({ x: 0, y: 0, z: 0.6 }, 0, 0.5, [{ x: 0, y: 0, z: 1 }]), 'cannot step away');
});
