// Traces fine locks over a person's sculpted hair with mesh-2-hair and writes them into src/chars/strands.js.
//   node tools/strands.mjs <mesh-2-hair checkout> audrey:head server:lip rill:beard
// Offline only: the game ships the result. About a minute per person.
import fs from 'node:fs';
import * as THREE from 'three';
import { rolldown } from 'rolldown';
import { CAST } from '../src/chars/cast.js';

const [repo, ...jobs] = process.argv.slice(2), OUT = new URL('../src/chars/strands.js', import.meta.url), CACHE = new URL('../node_modules/.cache/mesh2hair.mjs', import.meta.url).pathname;
if (!repo || !jobs.length) { console.error('usage: node tools/strands.mjs <mesh-2-hair checkout> <id>:<head|lip|beard> ...'); process.exit(1); }
if (!fs.existsSync(CACHE)) { const b = await rolldown({ input: `${repo}/packages/plugin-mesh2hair/src/mesh2hair/Mesh2HairPipeline.ts`, platform: 'node', external: /^three/, logLevel: 'silent' }); await b.write({ file: CACHE, format: 'esm' }); }
const { convertMeshToHair } = await import(CACHE);
const GROUP = { head: 0, lip: 1, beard: 2 }, KEEP = { head: 150, lip: 56, beard: 90 }, POINTS = { head: 12, lip: 8, beard: 8 };
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a);
let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Head and shoulders, skin painted key green so the tracer can tell it from hair.
function bust(b, H) {
  const group = new THREE.Group(), lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const [kind, color, drop] of [[1, '#00ff00', 0.12], [2, '#5a3a22', 0.6]]) {
    const pos = [], nor = [], idx = [], map = new Map();
    for (let t = 0; t < b.idx.length; t += 3) { const v = b.idx.slice(t, t + 3); if (!v.every((i) => b.mat[i * 4] === kind && b.pos[i * 3 + 1] > H[1] - drop)) continue; for (const i of v) { if (!map.has(i)) { map.set(i, pos.length / 3); for (let a = 0; a < 3; a++) { const x = b.pos[i * 3 + a]; pos.push(x); nor.push(b.nor[i * 3 + a]); lo[a] = Math.min(lo[a], x); hi[a] = Math.max(hi[a], x); } } idx.push(map.get(i)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color })));
  }
  return { group, scale: 1.8 / Math.max(...hi.map((x, a) => x - lo[a])), off: [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2] }; // the tracer rescales to 1.8 tall; undone below
}
// Points on the sculpted hair in a 6 mm grid, at studio and at game detail, so strands clear both.
function surface(def, H) {
  const C = 0.006, grid = new Map(), cell = (p) => p.map((x) => Math.floor(x / C));
  for (const q of [1, 0.62]) { const b = def.build(q, false).builder, P = (i) => [0, 1, 2].map((a) => b.pos[i * 3 + a] - H[a]);
    for (let t = 0; t < b.idx.length; t += 3) { const [i, j, k] = [b.idx[t], b.idx[t + 1], b.idx[t + 2]]; if (b.mat[i * 4] !== 2) continue; const A = P(i), u = sub(P(j), A), v = sub(P(k), A), area = len([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]) / 2;
      for (let n = Math.ceil(area / 5e-6); n--;) { let r = rnd(), s = rnd(); if (r + s > 1) { r = 1 - r; s = 1 - s; } const p = A.map((x, a) => x + u[a] * r + v[a] * s), K = cell(p).join(); (grid.get(K) ?? grid.set(K, []).get(K)).push([...p, b.ext[i * 3], b.ext[i * 3 + 1], b.ext[i * 3 + 2]]); } } }
  return (p) => { // push a point out to just above the outermost hair, noting which way that hair runs
    const c = [0, Math.min(p[1], 0.018), -0.006 - 0.03 * Math.min(1, Math.max(0, -p[1] / 0.1))], o0 = sub(p, c), L = len(o0), o = o0.map((x) => x / L), g = cell(p); let best = -9, way = null;
    for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) for (const s of grid.get(`${g[0] + x},${g[1] + y},${g[2] + z}`) ?? []) { const e = [s[0] - p[0], s[1] - p[1], s[2] - p[2]], h = dot(e, o); if (h > best && len(e.map((v, a) => v - o[a] * h)) < 0.0022) { best = h; way = s.slice(3); } }
    return best < -0.008 ? null : Object.assign(p.map((x, a) => x + o[a] * (best + 0.0012)), { way });
  };
}
const spread = (pool, n) => { // farthest-point pick over whole paths
  const flat = pool.map((s) => s.pts.flat()), dist = pool.map(() => 1e9), pick = pool.length ? [0] : []; while (pick.length < Math.min(n, pool.length)) { const k = flat[pick.at(-1)]; let bi = 0, bv = -1; flat.forEach((f, i) => { dist[i] = Math.min(dist[i], f.reduce((t, x, j) => t + (x - k[j]) ** 2, 0)); if (dist[i] > bv) { bv = dist[i]; bi = i; } }); pick.push(bi); } return pick.map((i) => pool[i]);
};

for (const job of jobs) {
  const [id, part] = job.split(':'), def = CAST[id], M = POINTS[part]; if (!def || !M) throw new Error(`unknown job ${job}`);
  const t0 = performance.now(), r = def.build(1, false), H = [...r.frame.H], { group, scale, off } = bust(r.builder, H);
  const n = part === 'head' ? 4000 : 1200, s = convertMeshToHair(group, { segmentation: { enableEyebrows: 'off', enableStubble: 'off' }, trace: { strandCount: part === 'head' ? n : 600, mustacheStrandCount: part === 'lip' ? n : 0, beardStrandCount: part === 'beard' ? n * 2 : 0, stubbleStrandCount: 0, eyebrowStrandCount: 0 } }, id).strands;
  const all = []; for (let i = 0; i < s.strandCount; i++) { if (s.strandGroupIds[i] !== GROUP[part]) continue; const pts = Array.from({ length: M }, (_, k) => { const at = (i * s.pointsPerStrand + Math.round((k / (M - 1)) * (s.pointsPerStrand - 1))) * 3; return [0, 1, 2].map((a) => s.positions[at + a] / scale - off[a] - H[a]); }); if (pts.flat().every(Number.isFinite)) { const L = pts.slice(1).reduce((t, p, j) => t + len(sub(p, pts[j])), 0); all.push({ pts, L, straight: len(sub(pts[M - 1], pts[0])) / L, fall: pts[M - 1][1] - pts[0][1] }); } }
  const sorted = all.map((x) => x.L).sort((a, b) => a - b), q = (t) => sorted[Math.floor(t * (sorted.length - 1))], min = part === 'head' ? Math.max(0.05, q(0.98) * 0.35) : q(0.6), press = part === 'lip' ? null : surface(def, H), pool = [];
  for (const x of all) {
    if (x.L < min || x.straight < (part === 'head' ? 0.8 : 0.6) || (part === 'head' && (x.fall > -0.3 * x.L || x.pts[0][1] > 0.085))) continue;
    if (press) { const p = x.pts.map(press); if (p.some((y) => !y)) continue; let along = 0; for (let k = 0; k < M - 1; k++) { const t = sub(p[k + 1], p[k]); along += Math.abs(dot(t, p[k].way)) / (len(t) * (len(p[k].way) || 1)); }
      if (along / (M - 1) < (part === 'head' ? 0.955 : 0.8)) continue; for (let r = 0; r < 2; r++) for (let k = 1; k < M - 1; k++) p[k] = p[k].map((y, a) => y * 0.5 + (p[k - 1][a] + p[k + 1][a]) * 0.25); x.pts = p; }
    pool.push(x);
  }
  const kept = spread(pool, KEEP[part]).map((x) => x.pts.flat().map((y) => Math.round(y * 1e4)));
  console.log(`${job}: traced ${all.length}, usable ${pool.length}, kept ${kept.length}, ${Math.round((performance.now() - t0) / 1000)} s`); if (kept.length < 20) { console.log(`${job}: too few to help, left out`); continue; }
  const src = fs.readFileSync(OUT, 'utf8'), STRANDS = new Function(src.replace(/export const STRANDS =/, 'return'))(); (STRANDS[id] ??= {})[part] = kept;
  fs.writeFileSync(OUT, src.split('export')[0] + 'export const STRANDS = {\n' + Object.entries(STRANDS).map(([k, o]) => `  ${k}: { ${Object.entries(o).map(([p, v]) => `${p}: ${JSON.stringify(v)}`).join(', ')} },`).join('\n') + '\n};\n');
}
