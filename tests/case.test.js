import test from 'node:test'; import assert from 'node:assert/strict';
import { createCase } from '../src/case/case.js'; import { createFlow } from '../src/case/flow.js'; import { LEADS, EVIDENCE } from '../src/case/text.js';
// Plays through the screens the way a person does: by pressing the choice with that wording.
function play(saved) {
  const p = { store: saved, log: [] }; p.load = () => {
    p.c = createCase(p.store && JSON.parse(JSON.stringify(p.store)), (s) => (p.store = s)); p.screen = null;
    p.f = createFlow(p.c, { show: (kind, title, text, choices = []) => { assert.ok(kind && title && text, 'an empty screen: ' + title); p.screen = { title, text, choices }; }, close: () => (p.screen = null), book() {}, board() {}, notes: { all: () => ({}), keep() {} }, on: new Proxy({}, { get: (_, k) => (...a) => p.log.push([k, ...a]) }) });
  }; p.load();
  p.press = (word) => { const b = p.screen?.choices.find(([t]) => t.includes(word)); assert.ok(b, `no choice "${word}" on ${p.screen?.title}: ${p.screen?.choices.map(([t]) => t)}`); b[1](); };
  p.can = (word) => !!p.screen?.choices.some(([t]) => t.includes(word)); p.wait = (s) => { const b = []; for (let i = 0; i < s * 30; i++) { const x = p.c.tick(1 / 30); if (x) b.push(x); } return b; }; return p;
}
const start = (p) => { p.f.use('start'); p.press('Open The Ninth Bell'); };
const open = (p, lead) => { for (const id of LEADS[lead].ids) p.f.use(id); p.f.use('gate'); p.press(LEADS[lead].name); p.press(LEADS[lead].options[LEADS[lead].answer]); return p.wait(8); };
const below = (p) => { p.c.enter(); for (const id of ['ticket', 'station', 'archive']) p.f.use(id); assert.equal(p.f.link('ticket', 'station').found, 'pin'); p.f.drums(); p.press('First'); p.press('Middle'); p.press('Middle'); for (let i = 0; i < 3; i++) p.press('Last'); p.press('Feed'); assert.ok(p.c.known('trace')); assert.ok(p.f.link('trace', 'carbon0').bad); assert.ok(p.f.link('trace', 'carbon2').bad); assert.equal(p.f.link('carbon1', 'trace').found, 'order'); };

for (const lead of Object.keys(LEADS)) for (const end of ['public', 'protected']) for (const court of [true, false]) test(`${lead} to ${end}${court ? ' with the letter' : ''}, reloading the save at every stage`, () => {
  const p = play(); start(p); p.load(); assert.deepEqual(open(p, lead), [1, 2, 3, 4, 5, 6, 7, 8, 9]); assert.ok(p.c.open()); p.c.enter(); p.load(); assert.ok(p.c.open(), 'the wall stays open once entered'); below(p); p.load();
  if (court) { p.f.use('atlas'); p.press('Unfold'); } p.f.use('finale'); p.press('Pull once'); p.press('Read the two proofs'); p.press(end === 'public' ? 'Publish' : 'Withhold'); p.press('Reconsider'); assert.equal(p.c.ending, null); p.press(end === 'public' ? 'Publish' : 'Withhold'); p.press('Sign the'); assert.deepEqual(p.log.at(-1), ['sealed', end]);
  p.load(); assert.equal(p.c.ending, end); assert.deepEqual(p.c.traces(), ['printer']); p.f.use('printer'); p.press('Print your account'); assert.ok(p.c.reported); assert.equal(p.screen.text.includes('court'), court); p.load(); assert.ok(p.c.reported && p.c.known('resolved'));
});
test('nothing opens before its time', () => {
  const p = play(), { c } = p; assert.ok(!c.inspect('ticket')); assert.ok(!c.enter()); assert.ok(!c.tune('rail', 1)); assert.ok(!c.chime(1)); assert.ok(!c.decide('public')); assert.ok(!c.report()); assert.equal(c.active, false); start(p);
  p.f.use('counterfoil'); assert.ok(!c.corroborate('xio') && !c.tune('rail', 1), 'half a lead is not enough'); p.f.use('porter'); assert.ok(!c.tune('rail', 0), 'wrong platform'); assert.ok(c.tune('rail', 1)); assert.ok(!c.open(), 'still ringing'); p.wait(7.3); assert.ok(c.open()); p.wait(36); assert.ok(!c.open(), 'the wall closes again'); assert.ok(c.tune('rail', 1), 'and can be tried again'); p.wait(8); c.enter();
  p.f.use('station'); assert.ok(!c.compare('ticket', 'station')); c.rotate(0); c.rotate(1); c.rotate(1); for (let i = 0; i < 3; i++) c.rotate(2); assert.deepEqual(c.dials, [2, 3, 4]); assert.ok(!c.wind(), 'the strip needs the whole file'); p.f.use('ticket'); p.f.use('archive'); assert.ok(p.f.link('archive', 'ticket').bad); assert.ok(!c.develop(1)); assert.ok(c.wind()); assert.ok(!c.develop(1), 'not before the ferryman is cleared'); c.chime(1); assert.ok(!c.decide('public'), 'no order, no edition');
});
test('a damaged save is read as far as it makes sense', () => { for (const bad of [null, 5, 'x', {}, { known: 7, dials: [9, 'a'], ending: 'toString', reported: true }, { known: ['__proto__', 'page'] }]) { const c = createCase(bad); assert.equal(c.ending, null); assert.equal(c.reported, false); assert.deepEqual(c.dials, [1, 1, 1]); assert.ok(c.pages().length === 3 && c.next().length === 2); } assert.ok(createCase({ known: ['page'] }).known('page')); });
test('every witness has a second opinion and every person an answer', async () => {
  const { CHATS } = await import('../src/case/text.js'), p = play(); start(p); for (const id of Object.keys(CHATS)) for (const i of [0, 1]) { p.f.talk(id); p.screen.choices[i][1](); assert.match(p.screen.text, /Notebook/); }
  for (const [w, l] of [['xio', 'rail'], ['fors', 'ink'], ['alger', 'tide']]) { p.f.witness(w); assert.equal(p.screen.choices.length, 0); LEADS[l].ids.forEach((id) => p.f.use(id)); p.f.talk(w); p.press('Ask about'); p.screen.choices[0][1](); assert.ok(p.c.known(w)); } assert.ok(Object.keys(EVIDENCE).length === 18);
});
// Feet on the ground, counting everyone who stands about.
async function city() { const { buildCity, walker, clearOf, groundY, SPAWN } = await import('../src/world/city.js'), { STANDING, MARA, POINTS } = await import('../src/world/story.js'), { kit } = buildCity(), free = walker(kit.blocks); return { kit, free, clearOf, groundY, SPAWN, STANDING, MARA, POINTS }; }
const world = city();
test('every point of the case can be stood at, with everyone in their place', async () => {
  const { free, groundY, SPAWN, STANDING, MARA, POINTS } = await world, folk = [...STANDING.map(([, x, z, , , y]) => ({ x, z, y: y ?? groundY(x, z) })), { x: MARA[0], z: MARA[1], y: 0.32 }], ok = (x, z) => free(x, z) && !folk.some((q) => Math.abs(q.y - groundY(x, z)) < 2 && Math.hypot(q.x - x, q.z - z) < 0.8), s = 0.2, seen = new Set();
  for (const [id, x, z, , , y] of STANDING) assert.ok(y || free(x, z), id + ' stands in something'); assert.ok(free(MARA[0], MARA[1]), 'Mara stands in something');
  for (const p of [SPAWN, [180, -1]]) { const q = [p.map((v) => Math.round(v / s))]; assert.ok(ok(...p)); while (q.length) { const [i, j] = q.pop(), k = i + ',' + j; if (seen.has(k) || !ok(i * s, j * s)) continue; seen.add(k); q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } }
  const near = (x, z, r) => { for (let i = Math.ceil((x - r) / s); i * s < x + r; i++) for (let j = Math.ceil((z - r) / s); j * s < z + r; j++) if (Math.hypot(i * s - x, j * s - z) < r - 0.1 && seen.has(i + ',' + j)) return true; };
  for (const [id, x, z, r] of POINTS) assert.ok(near(x, z, r), id + ' cannot be reached'); for (const [id, x, z, , , y] of STANDING) if (!y) assert.ok(near(x, z, 1.8), id + ' cannot be spoken to');
});
test('the agent catches whoever runs straight for the stairs, and misses whoever hides', async () => {
  const { createHunt, sightline } = await import('../src/case/hunt.js'), { kit, free } = await world, clear = sightline(kit.solids); assert.ok(clear(180, -2, 180, -9)); assert.ok(!clear(180, -10, 183, -11.9), 'the flood station has a blind corner');
  const run = (plan) => { const h = createHunt(clear), you = { x: 180, z: -23.2, speed: 0, sense: false }; let i = 0; for (let t = 0; t < 240; t += 1 / 30) { const p = plan[i]; you.speed = 0; if (!p) return 'home'; if (typeof p === 'function') { if (p(h)) i++; } else { const [x, z, v] = p, d = Math.hypot(x - you.x, z - you.z), m = Math.min(d, v / 30); if (d < 0.05) i++; else { you.x += ((x - you.x) / d) * m; you.z += ((z - you.z) / d) * m; you.speed = v; assert.ok(free(you.x, you.z), `the way out is blocked at ${you.x.toFixed(2)}, ${you.z.toFixed(2)}`); } } h.step(1 / 30, you); if (h.caught) return 'caught'; } return 'stuck'; };
  const wait = (h) => h.z < -15, station = (z) => run([[180, -10, 3.6], [183, -10, 3.6], [183, z, 3.6], wait, [183, -10, 1.45], [180, -10, 1.45], [180, 2.5, 3.6]]);
  assert.equal(run([[180, 2.5, 3.6]]), 'caught'); assert.equal(station(-11.9), 'caught', 'the corner facing the door is in plain sight from the lane'); assert.equal(station(-8.1), 'home'); assert.equal(run([[180, -8, 3.6], [177.2, -8, 3.6], [177.1, -9.9, 3.6], wait, [177.2, -8, 1.45], [180, -8, 1.45], [180, 2.5, 3.6]]), 'home');
});
