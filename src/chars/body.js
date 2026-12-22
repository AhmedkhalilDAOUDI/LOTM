// Shared anatomy and tailoring: skeleton, hands, boots, torso/skirt profiles, bows, studs and cords.
import { V, C, KIND, TAU, Builder, clamp, lerp, smooth, table, mix, smin, sdCap, project, spline } from './build.js';

export const FEMALE_FRAME = {
  hips: [0, 0.98, 0], spine: [0, 1.08, -0.004], chest: [0, 1.21, -0.008], neck: [0, 1.430, -0.014], head: [0, 1.492, -0.004],
  clavicle: [0.025, 1.402, 0.004], arm: [0.130, 1.398, -0.010], fore: [0.176, 1.155, -0.014], hand: [0.234, 0.925, 0.008],
  thigh: [0.082, 0.945, 0], shin: [0.082, 0.510, 0.008], foot: [0.080, 0.085, -0.014], toe: [0.086, 0.022, 0.092], H: [0, 1.566, 0.012], handScale: 0.94, footScale: 0.94,
};
export const MALE_FRAME = {
  hips: [0, 1.005, 0], spine: [0, 1.11, -0.004], chest: [0, 1.25, -0.010], neck: [0, 1.488, -0.016], head: [0, 1.560, -0.006],
  clavicle: [0.028, 1.458, 0.002], arm: [0.166, 1.448, -0.012], fore: [0.216, 1.180, -0.018], hand: [0.276, 0.930, 0.010],
  thigh: [0.092, 0.965, 0], shin: [0.094, 0.520, 0.008], foot: [0.094, 0.090, -0.014], toe: [0.106, 0.024, 0.102], H: [0, 1.638, 0.010], handScale: 1.1, footScale: 1.1,
};
const FINGERS = [['index', 0.0235, 0.066, 0.0070], ['middle', 0.0078, 0.073, 0.0072], ['ring', -0.0080, 0.068, 0.0068], ['pinky', -0.0225, 0.053, 0.0059]];

export function handFrame(F) {
  const w = V(...F.hand), D = V().subVectors(w, V(...F.fore)).normalize(); D.lerp(V(0.03, -1, 0.05), 0.5).normalize();
  const N = V(1, 0, -0.18); N.addScaledVector(D, -N.dot(D)).normalize(); const T = V().crossVectors(N, D).normalize(); if (T.z < 0) T.negate();
  const s = F.handScale; return { w, D, N, T, s, at: (l, f, n) => w.clone().addScaledVector(D, l * s).addScaledVector(T, f * s).addScaledVector(N, n * s) };
}
function fingerPath(h, f, len) {
  const p = [h.at(0.078 - Math.abs(f) * 0.16, f, 0.0015)], d = h.D.clone(), steps = [0.44, 0.31, 0.25];
  d.addScaledVector(h.T, f * 2.2).normalize();
  steps.forEach((k, i) => { d.addScaledVector(h.N, -[0.16, 0.24, 0.22][i]).normalize(); p.push(p.at(-1).clone().addScaledVector(d, len * k * h.s)); });
  return p;
}

export function skeleton(b, F) {
  const p = (k) => V(...F[k]);
  b.bone('hips', null, p('hips')); b.bone('spine', 'hips', p('spine')); b.bone('chest', 'spine', p('chest')); b.bone('neck', 'chest', p('neck')); b.bone('head', 'neck', p('head'));
  const h = handFrame(F);
  for (const s of ['L_', 'R_']) {
    const m = (v) => (s === 'R_' ? v.clone().setX(-v.x) : v.clone());
    b.bone(s + 'clavicle', 'chest', m(p('clavicle'))); b.bone(s + 'arm', s + 'clavicle', m(p('arm'))); b.bone(s + 'fore', s + 'arm', m(p('fore'))); b.bone(s + 'hand', s + 'fore', m(p('hand')));
    for (const [n, f, len] of FINGERS) { const q = fingerPath(h, f, len); b.bone(s + n + '1', s + 'hand', m(q[0])); b.bone(s + n + '2', s + n + '1', m(q[1])); }
    b.bone(s + 'thumb1', s + 'hand', m(h.at(0.016, 0.022, -0.004))); b.bone(s + 'thumb2', s + 'thumb1', m(h.at(0.050, 0.041, -0.010)));
    b.bone(s + 'thigh', 'hips', m(p('thigh'))); b.bone(s + 'shin', s + 'thigh', m(p('shin'))); b.bone(s + 'foot', s + 'shin', m(p('foot'))); b.bone(s + 'toe', s + 'foot', m(p('toe')));
  }
  const torso = b.chain(['hips', 'spine', 'chest', 'neck', 'head'], p('head').add(V(0, 0.2, 0)), 1.6);
  const arm = b.chain(['L_clavicle', 'L_arm', 'L_fore', 'L_hand'], h.at(0.1, 0, 0), 2.6), armOnly = b.chain(['L_arm', 'L_fore', 'L_hand'], h.at(0.1, 0, 0), 2.6);
  const leg = b.chain(['L_thigh', 'L_shin', 'L_foot'], p('foot').add(V(0, -0.08, 0)), 2.6);
  const A = p('arm'), upper = V().subVectors(p('fore'), A).normalize();
  // Cloth around the shoulder blends from ribcage to arm across the joint.
  const swap = (w) => w.map(([i, x]) => [b.index[b.bones[i].name.replace('L_', 'R_')], x]);
  const shoulder = (q) => {
    const r = q.x < 0, m = r ? V(-q.x, q.y, q.z) : q, t = smooth(-0.045, 0.040, m.clone().sub(A).dot(upper) * 0.35 + (m.x - A.x));
    const w = armOnly(m); return Builder.blend(torso(q), r ? swap(w) : w, t * smooth(F.arm[1] - 0.13, F.arm[1] - 0.05, q.y));
  };
  // Sleeves follow the arm everywhere except the first few centimetres at the shoulder seam.
  const sleeveW = (q) => Builder.blend(torso(q), armOnly(q), smooth(-0.045, 0.045, q.clone().sub(A).dot(upper) + 0.6 * (q.x - A.x)));
  return { torso, arm, armOnly, leg, shoulder, sleeve: sleeveW, hand: h };
}

export function buildHand(b, F, o) {
  const h = handFrame(F), s = h.s, I = b.index, hand = I.L_hand, fore = I.L_fore, kind = o.glove ? KIND.hard : KIND.skin, rough = o.glove ? 0.55 : 0.52, ext = () => V(0, 0, -1);
  const local = (p) => { const q = p.clone().sub(h.w).divideScalar(s); return { x: q.dot(h.D), y: q.dot(h.T), z: q.dot(h.N) }; };
  const sdf = (p) => {
    const q = local(p); let d = 1;
    for (const [, f] of FINGERS) d = smin(d, sdCap(q, 0.010, f * 0.62, 0, 0.078 - Math.abs(f) * 0.16, f, 0.001, 0.0125, 0.0082), 0.012);
    d = smin(d, sdCap(q, 0.014, 0.012, -0.004, 0.046, 0.036, -0.009, 0.0135, 0.0092), 0.014);
    d = smin(d, sdCap(q, -0.03, 0, 0, 0.012, 0, 0, 0.0185, 0.0170), 0.016);
    return d * s;
  };
  const c = h.at(0.038, 0.002, 0), dir = V();
  b.grid(34, 26, (u, v) => { const a = u * TAU, e = v * Math.PI; dir.set(0, 0, 0).addScaledVector(h.D, -Math.cos(e)).addScaledVector(h.T, Math.cos(a) * Math.sin(e)).addScaledVector(h.N, Math.sin(a) * Math.sin(e)); return project(sdf, c, dir, 0.12 * s); },
    { wrap: true, center: c, kind, rough, ext, color: o.color, weight: (p) => { const l = local(p).x; return Builder.blend([[fore, 1]], [[hand, 1]], smooth(-0.03, 0.008, l)); } });
  const digit = (path, r, a, z) => {
    const f = spline(path), w = b.chain([a, z], path.at(-1), 2.6);
    b.tube(f, (t) => r * s * lerp(1.06, 0.80, t) * (1 + 0.07 * Math.exp(-(((t - 0.42) / 0.07) ** 2))) * Math.sqrt(clamp(1 - Math.pow(Math.max(t - 0.80, 0) / 0.202, 2), 0.0009)), {
      n: 20, sides: 10, kind, ext, weight: (p) => Builder.blend([[hand, 1]], w(p), smooth(0, 0.012, p.distanceTo(path[0]))),
      rough: (u, v) => (!o.glove && o.nail && v > 0.80 ? 0.25 : rough),
      color: (u, v, p, n) => (o.nail && !o.glove && v > 0.79 && n.dot(h.N) > 0.45 ? C(o.nail) : typeof o.color === 'string' ? C(o.color) : o.color(u, v, p)),
    });
  };
  for (const [n, f, len, r] of FINGERS) digit(fingerPath(h, f, len), r, 'L_' + n + '1', 'L_' + n + '2');
  digit([h.at(0.030, 0.026, -0.006), h.at(0.050, 0.041, -0.010), h.at(0.068, 0.049, -0.013), h.at(0.086, 0.052, -0.017)], 0.0082, 'L_thumb1', 'L_thumb2');
}

export function buildBoot(b, F, o) {
  const s = F.footScale, a = V(...F.foot), I = b.index, w = (p) => Builder.blend([[I.L_foot, 1]], [[I.L_toe, 1]], smooth(F.toe[2] - 0.025, F.toe[2] + 0.02, p.z));
  const heel = o.heel ?? 0.022, prof = table([[0, 0.018, 0.070], [0.06, 0.030, 0.092], [0.2, 0.0345, 0.105], [0.36, 0.036, 0.094], [0.55, 0.0405, 0.066], [0.72, 0.0430, 0.051], [0.86, 0.0395, 0.043], [0.95, 0.031, 0.036], [0.985, 0.020, 0.029], [1, 0.006, 0.018]]);
  const z0 = -0.062, len = 0.245, x = (t) => a.x + 0.012 * t, floor = (t) => lerp(heel, 0.010, smooth(0.25, 0.6, t));
  b.grid(24, 30, (u, v) => {
    const [wd, tp] = prof(v), g = u * TAU, k = Math.cos(g), q = Math.sin(g), y0 = floor(v) * s, h = Math.max(tp * s - y0, 0.004);
    return V(x(v) + wd * s * Math.sign(k) * Math.pow(Math.abs(k), 0.8), q > 0 ? y0 + h * (0.35 + 0.65 * Math.pow(q, 0.85)) : y0 + h * 0.35 * (1 + q), a.z + (z0 + len * v) * s);
  }, { wrap: true, kind: KIND.hard, rough: o.rough ?? 0.32, color: o.color, weight: w });
  const slab = (z, l, y0, y1, grow) => b.grid(24, 5, (u, v) => {
    const g = u * TAU, r = v < 0.15 ? 0 : v > 0.85 ? 0 : 1, t = Math.sin(g) * 0.5 + 0.5, zz = z + l * t, [wd] = prof(clamp((zz - z0) / len)); 
    return V(x(clamp((zz - z0) / len)) + Math.cos(g) * wd * s * grow * r, lerp(y1, y0, clamp((v - 0.2) / 0.6)) * s, a.z + (r ? zz : z + l / 2) * s);
  }, { wrap: true, exact: true, kind: KIND.hard, rough: 0.7, color: o.sole ?? '#17130f', weight: w });
  slab(0.030, 0.150, 0, 0.013, 1.08); slab(-0.062, 0.062, 0, heel + 0.004, 1.02);
  const top = o.top ?? 0.36, r = table([[0.07, 0.040, 0.050], [0.12, 0.0385, 0.044], [0.22, 0.045, 0.050], [0.34, 0.055, 0.059], [0.48, 0.056, 0.058]]), shin = V(...F.shin);
  b.grid(24, 20, (u, v) => {
    const y = lerp(top, 0.072, v), [rx, rz] = r(y), g = u * TAU, t = clamp((y - a.y) / (shin.y - a.y)), cr = 1 + 0.03 * Math.sin(y * 210 + Math.cos(g) * 2) * smooth(0.22, 0.10, y), cuff = 1 + 0.05 * smooth(0.985, 1, 1 - v);
    return V(lerp(a.x, shin.x, t) + Math.cos(g) * rx * s * cr * cuff, y, lerp(a.z, shin.z, t) - 0.004 + Math.sin(g) * rz * s * cr * cuff);
  }, { wrap: true, kind: KIND.hard, rough: o.rough ?? 0.32, color: o.color, weight: o.weight ?? ((p) => Builder.blend([[I.L_foot, 1]], [[I.L_shin, 1]], smooth(0.07, 0.15, p.y))) });
}

// Superellipse shell around the spine; `t` maps height to [half width, front depth, back depth, centre z].
export const shell = (t, square = 2.25) => (phi, y, off = 0) => {
  const [rx, zf, zb, cz = 0] = t(y), s = Math.sin(phi), c = Math.cos(phi), k = Math.pow(Math.pow(Math.abs(s), square) + Math.pow(Math.abs(c), square), -1 / square);
  const rz = c > 0 ? zf : zb; return V((rx + off) * s * k, y, cz + (rz + off) * c * k);
};

export function sleeve(b, F, rad, o) { // rad(v,a) -> radius, runs from t0 to t1 along shoulder-elbow-wrist
  const f = spline([V(...F.arm).add(V(...(o.shift ?? [0, 0, 0]))), V(...F.arm).lerp(V(...F.fore), 0.5).add(V(0.003, 0, 0)), V(...F.fore), V(...F.fore).lerp(V(...F.hand), 0.5), V(...F.hand)]), Z = V(0, 0, 1), t = V(), x = V(), z = V();
  const at = (v, a, off = 0) => {
    const k = lerp(o.t0, o.t1, v), c = f(k); t.subVectors(f(k + 0.02), f(k - 0.02)).normalize(); x.crossVectors(Z, t).normalize(); if (x.x < 0) x.negate(); z.crossVectors(x, t).normalize(); if (z.z < 0) z.negate();
    const r = rad(v, a) + off; return c.addScaledVector(x, Math.sin(a) * r).addScaledVector(z, Math.cos(a) * r); // a = 0 front, +90° outward
  };
  if (!o.dry) b.grid(o.nu ?? 40, o.nv ?? 30, (u, v) => at(v, u * TAU), { wrap: true, ...o });
  return at;
}

export function stud(b, p, n, r, o) {
  const z = n.clone().normalize(), y = V(0, 1, 0).addScaledVector(z, -z.y).normalize(), x = V().crossVectors(y, z);
  b.ellipsoid(p.clone().addScaledVector(z, r * 0.25), { x: r, y: r * (o.tall ?? 1), z: r * 0.6 }, { nu: 10, nv: 6, x, y, z, kind: KIND.hard, rough: 0.38, metal: 0.75, ...o });
}
// Pinched ribbon bow with two flared loops, lying on a surface with normal n.
export function bow(b, p, n, along, size, o) {
  const z = n.clone().normalize(), x = along.clone().addScaledVector(z, -along.dot(z)).normalize(), y = V().crossVectors(z, x);
  for (const s of [-1, 1]) b.grid(14, 12, (u, v) => {
    const g = u * TAU, w = size * lerp(0.13, 0.46, Math.pow(v, 0.8)), puff = size * (0.05 + 0.16 * Math.sin(Math.PI * Math.min(v * 0.95 + 0.04, 1))) * (v > 0.98 ? 0.4 : 1), pleat = 0.02 * size * Math.sin(Math.cos(g) * 7) * (1 - v);
    return p.clone().addScaledVector(x, s * size * (0.06 + 0.94 * v)).addScaledVector(y, Math.cos(g) * w).addScaledVector(z, size * 0.12 + Math.sin(g) * puff + pleat - size * 0.16 * v * v);
  }, { wrap: true, exact: true, rough: 0.55, kind: KIND.cloth, ...o, color: (u, v) => mix(o.dark ?? o.color, o.color, smooth(0, 0.35, v)) });
  b.ellipsoid(p.clone().addScaledVector(z, size * 0.18), { x: size * 0.17, y: size * 0.24, z: size * 0.16 }, { nu: 12, nv: 8, x, y, z, kind: KIND.hard, rough: 0.4, metal: 0.55, weight: o.weight, color: o.knot ?? o.color });
}
// Cord draped over a surface function, clipped wherever `keep` fails.
export function cord(b, P, keep, r, o) {
  const N = 160; let run = [];
  const flush = () => { if (run.length > 3) { const pts = run; b.tube((t) => { const k = t * (pts.length - 1), i = Math.min(Math.floor(k), pts.length - 2); return pts[i].clone().lerp(pts[i + 1], k - i); }, r, { n: Math.max(4, Math.round(pts.length * 0.6)), sides: 5, rough: 0.6, ...o }); } run = []; };
  for (let i = 0; i <= N; i++) { const k = i / N; if (keep(k)) run.push(P(k)); else flush(); } flush();
}

// Ring of spring-driven bone chains that carries a skirt or coat tail. Returns the matching weight function.
export function skirtBones(b, S, ys, count, F, o = {}) {
  const ids = [], name = o.name ?? 'sk', phi = (k) => (k / count) * TAU;
  for (let k = 0; k < count; k++) {
    const row = []; ys.slice(0, -1).forEach((y, j) => row.push(b.bone(`${name}${k}_${j}`, j ? `${name}${k}_${j - 1}` : 'hips', S(phi(k), y))));
    ids.push(row); b.springs.push({ bones: row, end: S(phi(k), ys.at(-1)), stiffness: o.stiffness ?? 1.5, gravity: o.gravity ?? 0.35, drag: o.drag ?? 0.32, radius: 0.012, legs: true });
  }
  const n = ys.length - 1, hips = b.index.hips, spine = b.index.spine;
  return (p) => {
    const a = ((Math.atan2(p.x, p.z) / TAU) * count + count) % count, k0 = Math.floor(a) % count, k1 = (k0 + 1) % count, fk = a - Math.floor(a);
    let s = 0; for (let j = 0; j < n; j++) if (p.y <= ys[j]) s = j + clamp((ys[j] - p.y) / (ys[j] - ys[j + 1]));
    const f = clamp(s - 0.5, 0, n - 1), j0 = Math.min(Math.floor(f), n - 1), j1 = Math.min(j0 + 1, n - 1), fj = f - j0;
    const w = [[ids[k0][j0], (1 - fk) * (1 - fj)], [ids[k1][j0], fk * (1 - fj)], [ids[k0][j1], (1 - fk) * fj], [ids[k1][j1], fk * fj]];
    const top = Builder.blend([[hips, 1]], [[spine, 1]], smooth(F.hips[1], F.spine[1] + 0.05, p.y));
    return Builder.blend(w, top, smooth(ys[0] - 0.10, ys[0] + 0.03, p.y));
  };
}
export function hairChain(b, name, pts, o = {}) {
  const names = pts.slice(0, -1).map((p, i) => { b.bone(`${name}${i}`, i ? `${name}${i - 1}` : o.parent ?? 'head', p); return `${name}${i}`; });
  b.springs.push({ bones: names.map((n) => b.index[n]), end: pts.at(-1), stiffness: o.stiffness ?? 1.2, gravity: o.gravity ?? 0.25, drag: o.drag ?? 0.35, radius: o.radius ?? 0.02, body: o.body ?? true });
  return b.chain(names, pts.at(-1), 1.2);
}
