// Retargets the Handcraft finger library onto this game's two-bone fingers and writes src/chars/fingers.js.
//   node tools/fingers.mjs <handcraft checkout>
// Offline only: the game ships the result.
import fs from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';

if (!process.argv[2]) { console.error('usage: node tools/fingers.mjs <handcraft checkout>'); process.exit(1); }
const R = resolve(process.argv[2]), { unpack, motions } = await import(pathToFileURL(`${R}/retarget/glb.js`));
const lib = unpack(fs.readFileSync(`${R}/library/hands.glb`)), clips = motions(lib), V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion();
// This game's hand at rest, in the same hand frame as the library: x to the fingertips, y to the thumb, z to the palm (left hand).
const FINGERS = [['index', 0.0235, 0.066], ['middle', 0.0078, 0.073], ['ring', -0.0080, 0.068], ['pinky', -0.0225, 0.053]], rest = {};
for (const [n, f, len] of FINGERS) { const p = [V(0.078 - Math.abs(f) * 0.16, f, -0.0015)], d = V(1, f * 2.2, 0).normalize(); [0.44, 0.31, 0.25].forEach((k, i) => { d.add(V(0, 0, [0.16, 0.24, 0.22][i])).normalize(); p.push(p.at(-1).clone().addScaledVector(d, len * k)); }); rest[n] = [V().subVectors(p[1], p[0]).normalize(), V().subVectors(p[3], p[1]).normalize()]; }
rest.thumb = [V(0.034, 0.019, 0.006).normalize(), V(0.036, 0.011, 0.007).normalize()];
const node = Object.fromEntries(lib.doc.nodes.map((n, i) => [n.name, i])), bind = (n) => Q().fromArray(lib.doc.nodes[node[n]].rotation ?? [0, 0, 0, 1]).normalize();
const DIG = ['index', 'middle', 'ring', 'pinky', 'thumb'], X = V(1, 0, 0);
let home; function sample(clip, t) { const at = (n) => { const k = clip.keys.find((k) => k.node === node[n]), i = Math.min(Math.round(t), k.times.length - 1); return Q().fromArray(k.values, i * 4).normalize(); }, out = [];
  for (const d of DIG) { const j = [1, 2, 3].map((i) => d + '_0' + i + '_l'), w1 = at(j[0]), half = Q().identity().slerp(at(j[2]), 0.5), w2 = w1.clone().multiply(at(j[1])).multiply(half);
    const b1 = bind(j[0]), b2 = b1.clone().multiply(bind(j[1])).multiply(Q().identity().slerp(bind(j[2]), 0.5));
    if (d === 'thumb') { const h1 = (home ??= {}).a ??= w1.clone(), h2 = home.b ??= w2.clone(), a = w1.clone().multiply(h1.clone().invert()), c = w2.clone().multiply(h2.clone().invert()); out.push(a, a.clone().invert().multiply(c)); continue; }
    const g = [[w1, b1, rest[d][0]], [w2, b2, rest[d][1]]].map(([w, b, r]) => w.clone().multiply(b.clone().invert()).multiply(Q().setFromUnitVectors(r, X.clone().applyQuaternion(b)))); // turn since the library's own rest, after lining our rest finger up with it
    out.push(g[0], g[0].clone().invert().multiply(g[1])); }
  return out; }
const STEP = 5, WANT = { Rest: 1, Fidget: 1, Stretch: 1, Easy: 1, Gather: 1, Ripple: 1 }, HOLD = { Handle: 110, Point: 80, Pinch: 110, Resolve: 125 }, data = {}; let bytes = 0;
const pack = (frames) => { const a = new Int16Array(frames.length * 40); frames.forEach((f, i) => f.forEach((q, j) => q.toArray().forEach((x, k) => (a[i * 40 + j * 4 + k] = Math.round(x * 32767))))); return a; };
const cont = (frames) => { for (let i = 1; i < frames.length; i++) frames[i].forEach((q, j) => { if (frames[i - 1][j].dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); }); return frames; };
for (const n in WANT) { const c = clips.get(n + '_l'), T = c.keys[0].times.length, f = []; for (let t = 0; t < T; t += STEP) f.push(sample(c, t)); data[n] = cont(f); } for (const n in HOLD) data[n] = [sample(clips.get(n + '_l'), HOLD[n])];
const lines = Object.entries(data).map(([n, f]) => { const a = pack(f); bytes += a.byteLength; return `  ${n}: '${Buffer.from(a.buffer).toString('base64')}',`; });
fs.writeFileSync(new URL('../src/chars/fingers.js', import.meta.url), `// Finger motion for the left hand, retargeted from Handcraft (MIT, see THIRD_PARTY_NOTICES.md): 12 samples a second, ten joints\n// (index, middle, ring, pinky, thumb; two each), local quaternions in the hand frame as 16-bit integers. The right hand mirrors it.\nexport const RATE = ${60 / STEP}, JOINTS = 10;\nconst RAW = {\n${lines.join('\n')}\n};\nexport const FINGERS = Object.fromEntries(Object.entries(RAW).map(([k, s]) => { const b = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), a = Float32Array.from(new Int16Array(b.buffer), (x) => x / 32767); return [k, { data: a, frames: a.length / 40 }]; }));\n`);
console.log('bytes', bytes, Object.entries(data).map(([k, f]) => k + ' ' + f.length).join(', '));
