// Dresses a person from a short description: body, face, hair, garments, hats and things they carry.
import { V, C, KIND, TAU, Builder, clamp, lerp, smooth, table, mix, rng, spline } from './build.js';
import { FEMALE, MALE, buildHead, buildNeck } from './head.js';
import { hair, beard, fineLocks } from './hair.js';
import { STRANDS } from './strands.js';
import { FEMALE_FRAME, MALE_FRAME, skeleton, buildHand, buildBoot, shell, sleeve, stud, bow, cord, skirtBones, hairChain } from './body.js';

const SEX = {
  m: { F: MALE_FRAME, head: MALE, square: 2.35, waist: 1.10, top: 1.50, collar: 1.535, neckR: 0.0425, neckY: 1.47, split: 1.50, span: [0.234, 0.150],
    torso: [[0.96, 0.150, 0.104, 0.112], [1.06, 0.139, 0.098, 0.096], [1.14, 0.134, 0.098, 0.088], [1.24, 0.140, 0.108, 0.094], [1.34, 0.153, 0.114, 0.102], [1.40, 0.158, 0.106, 0.100], [1.445, 0.148, 0.085, 0.088], [1.475, 0.108, 0.064, 0.074], [1.495, 0.068, 0.054, 0.062], [1.512, 0.054, 0.050, 0.056], [1.545, 0.050, 0.047, 0.052]],
    grow: [[0, 0, 0, 0], [0.10, 0.0115, 0.0055, 0.021], [0.20, 0.032, 0.028, 0.053], [0.34, 0.060, 0.060, 0.097], [0.50, 0.088, 0.092, 0.137], [0.66, 0.116, 0.122, 0.173], [1.05, 0.160, 0.165, 0.215]],
    arm: [[0, 0.014], [0.03, 0.042], [0.10, 0.057], [0.25, 0.058], [0.5, 0.052], [0.62, 0.050], [0.82, 0.046], [1, 0.045]], leg: 1 },
  f: { F: FEMALE_FRAME, head: FEMALE, square: 2.2, waist: 1.205, top: 1.436, collar: 1.480, neckR: 0.0345, neckY: 1.44, split: 1.452, span: [0.196, 0.126],
    torso: [[0.96, 0.150, 0.102, 0.134], [1.05, 0.138, 0.096, 0.122], [1.14, 0.108, 0.082, 0.092], [1.195, 0.092, 0.074, 0.070], [1.225, 0.088, 0.072, 0.068], [1.265, 0.096, 0.088, 0.068], [1.305, 0.107, 0.107, 0.071], [1.340, 0.114, 0.108, 0.075], [1.375, 0.121, 0.090, 0.077], [1.402, 0.114, 0.068, 0.070], [1.424, 0.078, 0.050, 0.058], [1.440, 0.049, 0.042, 0.052], [1.455, 0.040, 0.038, 0.045], [1.482, 0.0375, 0.037, 0.042]],
    grow: [[0, 0, 0, 0], [0.06, 0.020, 0.011, 0.024], [0.15, 0.052, 0.030, 0.060], [0.25, 0.076, 0.050, 0.088], [0.50, 0.112, 0.095, 0.138], [0.72, 0.145, 0.130, 0.175], [1.15, 0.190, 0.185, 0.225]],
    arm: [[0, 0.012], [0.03, 0.036], [0.10, 0.050], [0.25, 0.049], [0.5, 0.043], [0.62, 0.041], [0.82, 0.038], [1, 0.037]], leg: 0.92 },
};
export const SKIN = { fair: ['#f6ddce', '#bd8374'], pale: ['#f3e2da', '#b08a88'], rosy: ['#f6d6c4', '#c27a68'], tan: ['#dcae8c', '#96604a'], brown: ['#a9785a', '#6b4232'], dark: ['#76503d', '#432a22'] };
const EYES = { brown: ['#3a2414', '#b27c42'], green: ['#12382c', '#4fa07c'], blue: ['#1b3354', '#5f95cf'], grey: ['#2c333c', '#8896a4'], red: ['#4a0d14', '#d63a44'], gold: ['#4a3010', '#d9a93c'], black: ['#141114', '#4c4148'], violet: ['#2c1766', '#7a55d2'] };
const wrapPhi = (u) => (u - 0.5) * TAU, norm = (a) => a - TAU * Math.round(a / TAU);

function face(s) {
  const f = s.sex === 'f', [skin, shade] = SKIN[s.skin ?? 'fair'], [dark, light] = EYES[s.eyes ?? 'brown'], big = s.eyeSize ?? 1, hair = s.hair ?? ['#3b2d26', '#241b17', '#5a4538'], deep = s.skin === 'brown' || s.skin === 'dark';
  const line = s.hairline ?? 0, open = s.lids ?? 1, dy = s.browY ?? 0, mw = s.mouthW ?? 1;
  return {
    skin, skinShade: shade, scalp: s.bald ? skin : hair[1], cap: s.bald ? 0 : 0.0075, age: s.age ?? 0, stubble: s.stubble ?? 0,
    hairline: s.bald ? () => 99 : (a) => line + (a < 50 ? lerp(f ? 32 : 34, f ? 27 : 30, a / 50) : a < 82 ? lerp(f ? 27 : 30, f ? 2 : -4, smooth(50, 80, a)) : a < 105 ? (f ? 2 : 4) : lerp(f ? 2 : 4, f ? -52 : -46, smooth(105, 138, a))),
    eye: f ? [0.0312, -0.0010, 0.0163 * big, 0] : [0.0310, -0.0010, 0.0157 * big, 0], lid: f ? [0.0088 * big * open, 0.0075 * big * open, 0.0016 + (s.tilt ?? 0), 0.55] : [0.0073 * big * open, 0.0063 * big * open, 0.0013 + (s.tilt ?? 0), 0.42],
    iris: f ? [0.0099 * big, 0.0113 * big, 0.30, s.lashes ?? 1.7] : [0.0088 * big, 0.0100 * big, 0.32, s.lashes ?? 0.85], irisDark: dark, irisLight: light, lash: '#1a1315',
    brow: f ? [0.0315, 0.0172 + dy, 0.0158, 0.0027 * (s.brows ?? 1)] : [0.0310, 0.0138 + dy, 0.0172, 0.0040 * (s.brows ?? 1)], browColor: s.browColor ?? hair[1],
    mouth: f ? [0, -0.0540, 0.0160 * mw, -0.0335] : [0, -0.0562, 0.0165 * mw, -0.0335], lip: s.lip ?? (deep ? '#8f4f47' : f ? '#d3807f' : '#c68c7e'), blush: [0.0365, -0.0215, deep ? 0.2 : f ? 0.5 : 0.26],
  };
}

export function person(s) {
  const look = face(s);
  return (q = 1, fine = false) => {
    const P = SEX[s.sex], F = P.F, b = Object.assign(new Builder(q), { fine }), rig = skeleton(b, F), H = V(...F.H), tt = table(P.torso), top = P.top, belly = s.belly ?? 0;
    const T0 = shell((y) => { const r = tt(y), k = belly * Math.exp(-(((y - P.waist - 0.03) / 0.13) ** 2)); return [r[0] + k * 0.6, r[1] + k * 1.5, r[2] + k * 0.15, lerp(0, -0.011, smooth(top - 0.07, top + 0.01, y))]; }, P.square);
    const bust = (p, y) => { const a = Math.abs(p); return s.sex === 'm' ? 0 : 0.010 * Math.exp(-(((a - 0.52) / 0.36) ** 2) - (((y - 1.318) / 0.034) ** 2)) - 0.006 * Math.exp(-((a / 0.22) ** 2) - (((y - 1.322) / 0.03) ** 2)); };
    const c = { s, P, F, b, rig, H, look, R: rng(s.seed ?? 7), I: b.index, HEAD: b.index.head, wT: rig.shoulder, line: s.hairline ?? 0, T: (p, y, off = 0) => T0(p, y, off + bust(norm(p), y)), y: (t) => lerp(P.waist, top, t), f: s.sex === 'f', hold: null, grip: [], strands: fine ? STRANDS[s.id] : null };
    if (!s.headless) {
      buildNeck(b, H, H.y - 0.002, P.neckY, P.neckR, look, rig.torso); c.hair0 = b.pos.length / 3;
      c.head = buildHead(b, H, { ...P.head, ...s.face }, look); if (s.bald) dome(b, c.hair0, H); c.at = c.head.S; c.h = (x, y, z) => V(x, y, z).add(H);
      c.hair = { color: look.scalp, ...(s.hair && { color: s.hair[0], root: s.hair[1], tip: s.hair[2] }), center: c.head.center, weight: c.HEAD };
    }
    for (const [part, o] of s.wear) PARTS[part](c, o ?? {});
    const frame = resize(c);
    if (c.strands) { b.overlay = b.pos.length / 3; const h = V(...frame.H), k = s.hair ?? [look.scalp, look.scalp, look.scalp]; fineLocks(b, h, h.clone().add(V(0, 0.018, -0.006)), [[k[0], k[1], k[2]], [tint(k[0], 0.10), k[0], k[2]], [k[0], k[0], k[0]]], c.strands); }
    return { builder: b, frame, look };
  };
}
// A bare skull needs a rounder top than the sculpt has under hair.
function dome(b, from, H) {
  for (let i = from; i < b.pos.length / 3; i++) { const p = V(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]).sub(H), t = smooth(0.074, 0.098, p.y); if (!t || b.mat[i * 4] !== KIND.skin) continue; const d = p.clone().sub(V(0, 0.072, -0.018)), k = 1 / Math.hypot(d.x / 0.0665, d.y / 0.0590, d.z / 0.0850), q = d.clone().multiplyScalar(k).add(V(0, 0.072, -0.018)), n = V(d.x / 0.0665 ** 2, d.y / 0.0590 ** 2, d.z / 0.0850 ** 2).normalize(); p.lerp(q, t).add(H); b.pos[i * 3] = p.x; b.pos[i * 3 + 1] = p.y; b.pos[i * 3 + 2] = p.z; b.nor[i * 3] = lerp(b.nor[i * 3], n.x, t); b.nor[i * 3 + 1] = lerp(b.nor[i * 3 + 1], n.y, t); b.nor[i * 3 + 2] = lerp(b.nor[i * 3 + 2], n.z, t); }
}
// Height, build and head size vary per person; the head keeps its own scale so nobody looks like a shrunken copy.
function resize({ b, P, s, H, hold, grip }) {
  const tall = s.tall ?? 1, wide = s.wide ?? tall, hs = s.headScale ?? lerp(1, tall, 0.4), [fw, fl] = s.shape ?? [1, 1], H2 = V(0, H.y * tall + 0.075 * (hs - tall), H.z * wide);
  const map = (p) => {
    const w = smooth(P.split - 0.01, P.split + 0.05, p.y), y = p.y - H.y, low = y < 0 ? Math.max(y, -0.09) * (fl - 1) : 0; // face length only stretches below the eyes
    const hx = H2.x + (p.x - H.x) * hs * lerp(1, fw, smooth(-0.13, -0.06, y)), hy = H2.y + (y + low) * hs, hz = H2.z + (p.z - H.z) * hs; return p.set(lerp(p.x * wide, hx, w), lerp(p.y * tall, hy, w), lerp(p.z * wide, hz, w));
  }, t = V(), n = V();
  for (let i = 0; i < b.pos.length; i += 3) {
    const y = b.pos[i + 1], w = smooth(P.split - 0.01, P.split + 0.05, y); map(t.set(b.pos[i], y, b.pos[i + 2])); b.pos[i] = t.x; b.pos[i + 1] = t.y; b.pos[i + 2] = t.z;
    n.set(b.nor[i] / lerp(wide, fw, w), b.nor[i + 1] / lerp(tall, 1, w), b.nor[i + 2] / lerp(wide, 1, w)).normalize(); b.nor[i] = n.x; b.nor[i + 1] = n.y; b.nor[i + 2] = n.z;
  }
  for (const x of b.bones) map(x.p); for (const x of b.springs) x.end = map(x.end.clone()); if (hold) map(hold.at);
  return { ...P.F, H: H2.toArray(), girth: wide, carry: hold, grip };
}

const gold = { color: '#c09a55', kind: KIND.hard, rough: 0.34, metal: 0.85 };
const shade = (c, k = 0.45) => '#' + mix(c, '#0b0a0d', k).getHexString(), tint = (c, k = 0.25) => '#' + mix(c, '#ffffff', k).getHexString();
const button = (c, p, q, r, o) => stud(c.b, p, q.clone().sub(p), r, { ...gold, ...o });

// Hip-to-hem cloth below the waist, shared by coats, tunics, cassocks and aprons.
function drape(c, hem, flare = 1, name = 'ct', folds = 1) {
  const { P, b, F } = c, g = table(P.grow), w0 = P.waist, base = c.T(0, w0).z, side = c.T(Math.PI / 2, w0).x, back = -c.T(Math.PI, w0).z;
  const K0 = (phi, y, off = 0) => { const [gx, gf, gb] = g(Math.max(w0 - y, 0)), sq = lerp(P.square, 2.1, smooth(0, 0.15, w0 - y)), S = Math.sin(phi), Q = Math.cos(phi), k = Math.pow(Math.abs(S) ** sq + Math.abs(Q) ** sq, -1 / sq), o = off + 0.016; return V((side + gx * flare + o) * S * k, y, ((Q > 0 ? base + gf * flare : back + gb * flare) + o) * Q * k); };
  const fold = (phi, y) => { const k = Math.pow(clamp((w0 - 0.02 - y) / 0.64), 1.2) * folds; return k * (0.016 * Math.cos(6 * phi + Math.PI) + 0.008 * Math.cos(11 * phi + 1.2) + 0.004 * Math.cos(19 * phi)); };
  const n = w0 - hem > 0.75 ? 4 : w0 - hem > 0.42 ? 3 : 2, y0 = w0 - 0.10, ys = Array.from({ length: n + 1 }, (_, i) => lerp(y0, hem, i / n));
  return { K: (phi, y, off = 0) => K0(phi, y, off + fold(phi, y)), w: skirtBones(b, K0, ys, 12, F, { name, stiffness: 1.3, gravity: 0.5, drag: 0.28 }) };
}
const legsPart = (c) => ({ hip: V(...c.F.thigh), kn: V(...c.F.shin), an: V(...c.F.foot) });

// A flat strap that crosses the chest and back from one shoulder to the opposite hip.
function strap(c, { from, to, w, off = 0.024, ...k }) {
  const f = c.body ?? ((p, y, o = 0) => c.T(p, y, 0.013 + o)), [a, y0] = from, [z, y1] = to;
  for (const [s, e] of [[a, z], [Math.sign(a) * Math.PI - a, Math.sign(z) * (Math.PI - TAU) - z]]) c.b.grid(5, 40, (u, v) => { const t = lerp(s, e, v), y = lerp(y0, y1, v); return f(t, y + (u - 0.5) * w, off - 0.013); }, { center: V(0, (y0 + y1) / 2, 0), weight: c.wT, rough: 0.5, ...k });
}

export const PARTS = {
  hair, beard,
  sash(c, o) { const t = c.P.top - 0.012, y = c.P.waist + 0.02; strap(c, { from: [(o.side ?? -1) * 0.62, t], to: [(o.side ?? -1) * -1.45, y], w: o.w ?? 0.075, off: o.off ?? 0.034, color: (u, v) => mix(o.color, shade(o.color), 0.25 + 0.3 * Math.sin(u * 15 + v * 6)), kind: o.leather ? KIND.hard : KIND.cloth, rough: o.leather ? 0.45 : 0.7 }); },
  epaulettes(c, o) {
    const { b, F, rig } = c, p = V(F.arm[0] + 0.006, F.arm[1] + 0.046, F.arm[2]), k = { ...gold, ...(o.color && { color: o.color }), weight: rig.shoulder };
    b.mirror(() => { b.ellipsoid(p, V(0.046, 0.0105, 0.040), { nu: 24, nv: 10, ...k }); for (let i = 0; i < 15; i++) { const a = lerp(-1.7, 1.7, i / 14), q = p.clone().add(V(Math.cos(a) * 0.044, -0.002, Math.sin(a) * 0.038)); b.tube([q, q.clone().add(V(Math.cos(a) * 0.009, -0.010, Math.sin(a) * 0.008)), q.clone().add(V(Math.cos(a) * 0.011, -0.030, Math.sin(a) * 0.009))], 0.0042, { n: 6, sides: 6, ...k }); } });
  },
  hood(c, o) { // draped back from the crown onto the shoulders
    const { b, H, HEAD, rig } = c, col = o.color, dk = shade(col), e0 = o.edge ?? 62;
    b.grid(56, 36, (u, v) => {
      const az = lerp(-(360 - e0 * 2) / 2, (360 - e0 * 2) / 2, u), a = Math.PI + (az * Math.PI) / 180, f = Math.sin(a * 9) * 0.006 * smooth(0.45, 1, v), t = v / 0.6; if (v < 0.6) { const q = c.at(180 + az * lerp(0.55, 1, smooth(0, 0.35, t)), lerp(72, -22, t), 0.034 + 0.006 * Math.sin(Math.PI * u) + f); return q; }
      const k = (v - 0.6) / 0.4, q = c.at(180 + az, -22, 0.034 + f), e = V(Math.sin(a) * 0.150, H.y - 0.200, Math.cos(a) * 0.125 - 0.012); return V(lerp(q.x, e.x, k * k), lerp(q.y, e.y, k), lerp(q.z, e.z, k * k)).add(V(Math.sin(a) * f, 0, Math.cos(a) * f));
    }, { center: V(0, H.y, 0), color: (u, v) => mix(col, dk, 0.35 + 0.3 * Math.sin(u * 50) * v), rough: 0.8, weight: (p) => Builder.blend([[HEAD, 1]], rig.torso(p), smooth(H.y - 0.07, H.y - 0.18, p.y)) });
  },
  ribbon(c, o) { bow(c.b, c.ribbon, V(0, 0.25, -1), V(1, 0, 0), o.size ?? 0.060, { color: o.color, dark: shade(o.color, 0.3), knot: o.color, weight: c.HEAD }); for (const m of [-1, 1]) c.b.grid(4, 14, (u, v) => c.ribbon.clone().add(V(m * (0.012 + 0.030 * v) + (u - 0.5) * 0.026, -0.010 - 0.150 * v, -0.014 - 0.020 * Math.sin(v * 3) + 0.004 * Math.sin(v * 9 + u * 3))), { facing: V(0, 0, -1), color: (u, v) => mix(o.color, shade(o.color, 0.3), 0.3 + 0.3 * Math.sin(v * 9)), rough: 0.55, weight: c.HEAD }); },
  brooch(c, o) { const p = (c.body ?? c.T)(o.at?.[0] ?? 0.62, o.at?.[1] ?? c.y(0.72), 0.020); button(c, p, p.clone().add(V(p.x * 0.6, 0, 0.1)), o.r ?? 0.011, { weight: c.wT, tall: 1.2 }); if (o.gem) c.b.ellipsoid(p.clone().add(V(0.001, 0, 0.006)), V(0.0065, 0.008, 0.004), { nu: 12, nv: 8, kind: KIND.hard, rough: 0.12, color: o.gem, weight: c.wT }); },
  necklace(c, o) { const { b, T, wT } = c; for (let i = 0; i < 34; i++) { const a = lerp(-1.15, 1.15, i / 33), y = 1.418 - 0.052 * Math.pow(Math.cos((a / 1.15) * Math.PI / 2), 1.3); b.ellipsoid(T(a, y, 0.012), V(0.0050, 0.0050, 0.0050), { nu: 8, nv: 6, kind: KIND.hard, rough: 0.18, color: o.color ?? '#f3ece2', weight: wT }); } },

  hands(c, o) { c.b.mirror(() => buildHand(c.b, c.F, o.glove ? { glove: true, color: o.glove } : { color: c.look.skin, nail: o.nail ?? (c.f ? '#d9a09a' : undefined) })); },

  shirt(c, o) {
    const { b, T, wT, rig, P } = c, col = o.color ?? '#ddd4c4', yT = P.collar, open = o.open ?? 0;
    if (open) b.grid(56, 34, (u, v) => { const phi = wrapPhi(u), dip = 0.13 * open * Math.exp(-((phi / 0.42) ** 2)); return T(phi, lerp(yT - 0.022 - dip, P.waist - 0.03, v), 0.004); }, { wrap: true, color: (u, v) => mix(col, shade(col, 0.3), 0.25 + 0.25 * Math.cos(wrapPhi(u) * 9) * v), rough: 0.85, weight: wT });
    if (open) b.grid(44, 20, (u, v) => T(wrapPhi(u), lerp(yT, c.y(0.45), v), -0.003), { wrap: true, kind: KIND.skin, rough: 0.6, color: c.look.skin, weight: wT, ext: () => V(0, 0, -1) });
    else b.grid(56, 26, (u, v) => T(wrapPhi(u), lerp(yT, P.waist - 0.02, v), 0.002), { wrap: true, color: col, rough: 0.85, weight: wT });
    b.mirror(() => { // collar wings
      const a0 = open ? 0.42 : 0.06, len = open ? 0.95 : 0.80, yc = yT - (open ? 0.024 : 0.004), drop = open ? 0.070 : 0.034, W = (u, v) => T(lerp(a0, a0 + len, u), lerp(yc, yc - 0.026 - drop * Math.pow(1 - u, 1.3), v), 0.004 + 0.011 * v);
      b.grid(12, 8, W, { center: V(0, yT - 0.08, 0), color: (u, v) => mix(tint(col, 0.15), shade(col, 0.3), 0.35 * (1 - v)), rough: 0.8, weight: open ? wT : rig.torso });
      cord(b, (k) => (k < 0.75 ? W(1 - k / 0.75, 1) : W(0, 1 - (k - 0.75) / 0.25)), () => true, 0.0016, { color: shade(col, 0.35), weight: open ? wT : rig.torso });
    });
    if (!open) cord(b, (k) => T(0.0, lerp(yT - 0.05, P.waist, k), 0.0032), () => true, 0.0014, { color: shade(col, 0.3), weight: wT });
    if (o.lace) for (let i = 0; i < 4; i++) { const y = yT - 0.075 - i * 0.022; for (const m of [-1, 1]) cord(b, (k) => T(lerp(-0.24, 0.24, k) * (1 - i * 0.16), y - m * lerp(-0.011, 0.011, k), 0.005), () => true, 0.0013, { color: '#7a5a3a', weight: wT }); }
  },
  neckwear(c, o) {
    const { b, T, wT, rig, P } = c, col = o.color ?? '#2a2a33', dk = shade(col, 0.45), yk = P.collar - (c.f ? 0.040 : 0.038), k = c.f ? 0.82 : 1;
    if (o.kind === 'bow') bow(b, T(0, yk, 0.010), V(0, 0, 1), V(1, 0, 0), 0.036 * k, { color: col, dark: dk, knot: col, weight: rig.torso });
    else {
      b.ellipsoid(T(0, yk, 0.012), V(0.0140 * k, 0.0150 * k, 0.0075), { nu: 14, nv: 10, color: col, rough: 0.5, weight: rig.torso });
      if (o.kind === 'cravat') b.grid(22, 14, (u, v) => { const a = u * TAU, w = lerp(0.012, 0.044 * k, smooth(0, 0.8, v)), p = T(0, lerp(yk - 0.004, yk - 0.105 * k, v), 0.012 + 0.012 * Math.sin(Math.PI * v)); return p.add(V(Math.cos(a) * w, 0.004 * Math.cos(a * 2), Math.sin(a) * 0.008 + 0.0035 * Math.sin(Math.cos(a) * 9) * v)); }, { wrap: true, color: (u) => mix(col, dk, 0.4 + 0.35 * Math.sin(Math.cos(u * TAU) * 9)), rough: 0.55, weight: wT });
      else b.grid(16, 16, (u, v) => { const a = u * TAU, w = lerp(0.011, 0.025, v) * k * (v > 0.94 ? 0.5 : 1); return T(0, lerp(yk - 0.006, c.y(0.12), v), 0.010).add(V(Math.cos(a) * w, 0, Math.sin(a) * 0.005)); }, { wrap: true, color: (u, v) => mix(col, dk, 0.25 + 0.25 * v), rough: 0.5, weight: wT });
    }
    if (o.gem) { const p = T(0, yk - 0.002, 0.024); b.ellipsoid(p, V(0.0085, 0.0100, 0.0055), { nu: 14, nv: 10, kind: KIND.hard, rough: 0.12, metal: 0.1, color: o.gem, weight: rig.torso }); b.tube((t) => p.clone().add(V(Math.cos(t * TAU) * 0.0098, Math.sin(t * TAU) * 0.0115, -0.001)), 0.0015, { n: 24, sides: 5, ...gold, weight: rig.torso }); }
  },
  clerical(c, o) { c.b.grid(48, 5, (u, v) => c.T(wrapPhi(u), lerp(c.P.collar, c.P.collar - 0.036, v), 0.0045 + 0.001 * Math.sin(Math.PI * v)), { wrap: true, color: '#efe9dc', rough: 0.6, weight: c.rig.torso }); },
  waistcoat(c, o) {
    const { b, T, wT, P } = c, col = o.color ?? '#4d3a2c', yT = c.y(0.80), v0 = (p) => yT - 0.115 * Math.exp(-((Math.abs(p) / 0.34) ** 1.6));
    b.grid(64, 30, (u, v) => { const p = wrapPhi(u); return T(p, lerp(v0(p), P.waist - 0.075 - 0.03 * Math.exp(-(((Math.abs(p) - 0.16) / 0.16) ** 2)), v), 0.0065); }, { wrap: true, color: (u, v) => mix(col, shade(col), 0.3 + 0.25 * Math.cos(wrapPhi(u) * 3) + (o.stripe ? 0.25 * Math.sign(Math.sin(wrapPhi(u) * 60)) : 0)), rough: o.rough ?? 0.7, weight: wT });
    for (let i = 0; i < 5; i++) { const y = lerp(yT - 0.135, P.waist - 0.05, i / 4); button(c, T(0, y, 0.0065), T(0, y, 0.0165), 0.0056, { weight: wT }); }
    if (o.chain) cord(b, (k) => { const a = lerp(0.0, 0.75, k), y = P.waist + 0.03 - 0.028 * Math.sin(Math.PI * k); return T(a, y, 0.010); }, () => true, 0.0017, { ...gold, weight: wT });
  },

  coat(c, o) {
    const { b, T, wT, P, rig } = c, col = o.color, dk = shade(col, 0.42), lin = o.lining ?? dk, hem = o.hem ?? 0.44, closed = o.closed, wd = P.waist, cy = c.y;
    const sc = o.open ?? 1, open = table(closed ? [[hem, o.slit ?? 0.20], [wd - 0.22, 0.05], [wd, 0.012], [cy(0.62), 0.012], [cy(0.82), o.stand ? 0.02 : 0.20], [cy(1), o.stand ? 0.05 : 0.72]] : [[hem, 0.40 * sc], [wd - 0.15, 0.30 * sc], [wd, 0.26 * sc], [cy(0.375), 0.34 * sc], [cy(0.65), 0.36 * sc], [cy(0.875), 0.50], [cy(1), 0.80]]);
    const body = (p, y, off = 0) => T(p, y, 0.013 + 0.003 * smooth(wd + 0.08, wd, y) + off), side = (u, y) => { const a = open(y)[0]; return lerp(a, TAU - a, u); }, { K, w } = drape(c, hem, o.flare ?? 1, 'ct', o.folds ?? 1), lip = (u) => 0.004 * Math.exp(-Math.min(u, 1 - u) / 0.02), rough = o.rough ?? 0.82;
    c.body = body; c.K = K; c.wK = w;
    b.grid(96, 34, (u, v) => { const y = lerp(cy(1), wd - 0.012, v); return body(side(u, y), y, lip(u)); }, { center: V(0, cy(0.5), 0), weight: wT, rough, color: (u, v) => mix(col, dk, 0.3 + 0.25 * Math.cos(side(u, wd) * 2)) });
    const cloth = (p, d) => { const base = mix(col, dk, 0.35 + 0.35 * Math.cos(6 * p) + 0.15 * d); return base; };
    b.grid(112, 36, (u, v) => { const y = lerp(wd, hem, v), p = side(u, y); return K(p, y, lip(u)); }, { center: V(0, 0.8, 0), weight: w, rough, color: (u, v, p) => (o.border && p.y < hem + o.border[1] ? C(o.border[0]) : cloth(side(u, p.y), v)) });
    b.grid(112, 30, (u, v) => { const y = lerp(wd - 0.02, hem + 0.003, v), p = side(u, y); return K(p, y, -0.006); }, { center: V(0, 0.8, 0), weight: w, rough: 0.6, color: (u, v) => mix(lin, shade(lin), 0.4 + 0.3 * Math.cos(6 * side(u, hem))) });
    cord(b, (k) => K(side(k, hem), hem, -0.0005), () => true, 0.0033, { color: o.trim ?? dk, weight: w });
    for (const e of [0, 1]) { cord(b, (k) => { const y = lerp(wd - 0.004, hem, k); return K(side(e, y), y, 0.002); }, () => true, 0.0034, { color: o.trim ?? dk, weight: w }); cord(b, (k) => { const y = lerp(cy(o.stand ? 1 : 0.70), wd - 0.01, k); return body(side(e, y), y, 0.003); }, () => true, 0.0032, { color: o.trim ?? dk, weight: wT }); }
    if (o.buttons !== 0) {
      const rows = o.buttons ?? 3, bk = { ...(o.metal && { color: o.metal }), weight: wT }, single = o.single;
      if (single) for (let i = 0; i < rows; i++) { const y = lerp(cy(o.stand ? 0.95 : 0.60), o.toHem ? hem + 0.12 : wd + 0.01, i / (rows - 1)); const B = y > wd ? body : K; button(c, B(0.03, y, 0.004), B(0.03, y, 0.014), o.toHem ? 0.0048 : 0.0066, { ...bk, weight: y > wd ? wT : w }); }
      else b.mirror(() => { for (let i = 0; i < rows; i++) { const y = lerp(cy(0.50), wd + 0.03, i / Math.max(rows - 1, 1)), a = open(y)[0] + (closed ? 0.36 : 0.22); button(c, body(a, y), body(a, y, 0.01), c.f ? 0.0074 : 0.0090, bk); } });
    }
    if (!o.stand) b.mirror(() => b.grid(16, 26, (u, v) => { const y = lerp(cy(0.94), cy(closed ? 0.60 : 0.26), v), a = open(y)[0], W = lerp(o.lapel ?? 0.36, 0, Math.pow(v, 1.4)) * (v < 0.22 ? lerp(0.72, 1, v / 0.22) : 1) + 0.02; return body(a + W * u, y, 0.006 + 0.012 * Math.sin(Math.PI * Math.min(u + 0.12, 1)) * (1 - v * 0.5)); }, { center: V(0, cy(0.6), -0.02), weight: wT, rough: 0.7, color: (u) => mix(o.lapelColor ?? tint(col, 0.10), dk, u * 0.6) }));
    if (o.collar !== 0) { // standing collar
      const h = o.collar ?? (o.stand ? 0.034 : 0.026), a0 = o.stand ? 0.12 : open(cy(0.985))[0] - 0.10, row = o.stand ? [[-0.016, 0.014], [h * 0.5, 0.012], [h, 0.012]] : [[-0.030, 0.010], [h * 0.6, 0.008], [h, 0.012], [h * 0.95, 0.018], [h * 0.2, 0.025], [-0.022, 0.031]], n = row.length - 1;
      b.grid(48, n * 2, (u, v) => { const k = v * n, i = Math.min(Math.floor(k), n - 1), a = lerp(a0, TAU - a0, u), dy = lerp(row[i][0], row[i + 1][0], k - i), off = lerp(row[i][1], row[i + 1][1], k - i), y = cy(1) + dy * (o.stand ? 1 : 1 - 0.35 * Math.exp(-Math.min(u, 1 - u) / 0.08)); return T(a, Math.min(y, P.collar + 0.01), off).setY(y); }, { exact: true, center: V(0, cy(1) - 0.02, 0), weight: rig.torso, rough: 0.7, color: (u, v) => mix(o.collarColor ?? (o.stand ? col : o.lapelColor ?? tint(col, 0.08)), dk, 0.10 + 0.3 * (1 - v)) });
    }
    if (!o.stand) b.mirror(() => b.grid(14, 12, (u, v) => { const y = lerp(Math.min(cy(1) + 0.022, P.collar), cy(0.74), v), e = open(Math.min(y, cy(1)))[0]; return T(lerp(e - 0.16 * (1 - v), lerp(e + 0.45, e + 0.12, v), u), y, lerp(0.0125, 0.0150, v)); }, { center: V(0, cy(0.8), 0), weight: wT, rough: 0.75, color: mix(col, dk, 0.35) })); // facing under the collar
    PARTS.sleeves(c, { color: col, cuff: o.cuff, buttons: o.cuffButtons ?? 2, metal: o.metal, rough });
  },
  sleeves(c, o) {
    const { b, F, P, rig } = c, col = o.color, dk = shade(col, 0.42), arm = table(P.arm), k = P.arm.at(-1)[1] / 0.045;
    b.mirror(() => {
      if (o.kind === 'puff') {
        const z = o.size ?? 1, puff = table([[0, 0.004], [0.03, 0.028], [0.09, 0.044 * z], [0.22, 0.054 * z], [0.45, 0.058 * z], [0.68, 0.058 * z], [0.84, 0.052], [0.95, 0.043], [1, 0.036]]);
        sleeve(b, F, (v, a) => puff(v)[0] + 0.0042 * Math.sin(a * 9 + v * 2) * (smooth(0.55, 1, v) + 0.6 * smooth(0.35, 0, v)) + 0.0025 * Math.sin(a * 5 + v * 7) + 0.006 * Math.max(Math.sin(a), 0) * Math.sin(Math.PI * v), { t0: 0, t1: o.end ?? 0.47, shift: [-0.010, 0.034, 0.004], nu: 60, nv: 34, rough: 0.66, weight: rig.sleeve, color: (u, v) => mix(col, dk, 0.35 - 0.35 * Math.sin(u * TAU * 9 + v * 2) * smooth(0.4, 1, v)) });
        const lower = o.lower ?? col, fit = table([[0, 0.0375], [0.3, 0.0375], [0.7, 0.0305], [0.94, 0.0268], [1, 0.0285]]);
        if (o.lower !== null) sleeve(b, F, (v, a) => fit(v)[0] + 0.0010 * Math.sin(v * 46 + 2.2 * Math.cos(a)) * (smooth(0.35, 0, v) + smooth(0.75, 1, v)), { t0: (o.end ?? 0.47) - 0.03, t1: 0.985, nu: 34, nv: 36, rough: 0.72, weight: rig.armOnly, color: (u) => mix(lower, shade(lower), 0.3 - 0.2 * Math.sin(u * TAU)) });
      } else if (o.kind === 'shirt') {
        sleeve(b, F, (v, a) => (arm(v * 0.98)[0] * 0.92 + 0.010 * smooth(0.45, 0.88, v) * smooth(1, 0.90, v)) * lerp(1, 0.66, smooth(0.90, 1, v)) + 0.0032 * Math.sin(a * 7 + v * 9) * smooth(0.1, 0.8, v), { t0: -0.005, t1: o.rolled ? 0.60 : 0.955, shift: [-0.010, 0.006, 0], nu: 44, nv: 46, rough: 0.85, weight: rig.sleeve, color: (u, v) => mix(col, shade(col, 0.35), 0.25 - 0.25 * Math.sin(u * TAU * 7 + v * 9) * smooth(0.1, 0.8, v)) });
        if (o.rolled) sleeve(b, F, (v) => lerp(0.036, 0.0265, v) * (c.f ? 0.9 : 1.12), { t0: 0.42, t1: 1.0, nu: 26, nv: 22, kind: KIND.skin, rough: 0.6, ext: () => V(0, 0, -1), weight: rig.armOnly, color: c.look.skin });
      } else sleeve(b, F, (v, a) => arm(v)[0] + 0.0022 * Math.sin(v * 40 + 2.6 * Math.cos(a)) * Math.exp(-(((v - 0.52) / 0.12) ** 2)) + 0.0014 * Math.sin(v * 58 + 2 * Math.cos(a + 1)) * smooth(0.7, 1, v), { t0: -0.005, t1: 0.955, shift: [-0.014, 0.006, 0], nu: 36, nv: 48, rough: o.rough ?? 0.82, weight: rig.sleeve, color: (u, v) => mix(col, dk, 0.32 + 0.22 * Math.sin(v * 40 + 2.6 * Math.cos(u * TAU)) * Math.exp(-(((v - 0.52) / 0.15) ** 2)) - 0.15 * Math.sin(u * TAU)) });
      if (o.cuff !== null) {
        const small = o.kind, cr = small ? [0.029, 0.034, 0.0355, 0.0350, 0.0330] : [0.040, 0.049, 0.053, 0.0545, 0.0530, 0.0515, 0.0480], n = cr.length - 1, cuff = sleeve(b, F, (v) => cr[Math.round(v * n)] * (small ? (c.f ? 0.92 : 1.05) : k), { t0: small ? 0.985 : 0.975, t1: o.kind === 'shirt' && o.rolled ? 0.90 : small ? 0.925 : 0.835, nu: 32, nv: n, exact: true, rough: 0.7, weight: rig.armOnly, color: o.cuff ?? tint(col, 0.10), ...(o.rolled && { t0: 0.61, t1: 0.52 }) });
        if (o.rolled) return; for (let i = 0; i < (o.buttons ?? 0); i++) { const v = 0.35 + i * 0.32; button(c, cuff(v, 1.9), cuff(v, 1.9, 0.01), 0.0058, { ...(o.metal && { color: o.metal }), weight: rig.armOnly }); }
      }
    });
  },
  belt(c, o) {
    const { b, T, rig } = c, y = o.y ?? c.P.waist, h = o.h ?? 0.020, off = o.off ?? 0.021;
    b.grid(80, 6, (u, v) => T(wrapPhi(u), lerp(y + h, y - h, v), off + 0.003 * Math.sin(Math.PI * v)), { wrap: true, kind: o.cloth ? KIND.cloth : KIND.hard, rough: 0.5, color: o.color ?? '#5b3722', weight: rig.torso });
    if (o.cloth) return; const bk = (a) => { const k = a * TAU, x = Math.cos(k), z = Math.sin(k), m = Math.max(Math.abs(x), Math.abs(z)); return T(0, y, off + 0.006).add(V((x / m) * (h + 0.004), (z / m) * (h + 0.001), 0)); };
    b.tube(bk, 0.0028, { n: 40, sides: 6, ...gold, weight: rig.torso }); b.tube([bk(0.75).setX(0), bk(0.25).setX(0)], 0.0018, { n: 4, sides: 5, ...gold, weight: rig.torso });
  },
  mantle(c, o) { // shoulder cape; `full` closes it over the chest
    const { b, P, rig, wT } = c, body = c.body ?? ((p, y, off = 0) => c.T(p, y, 0.013 + off)), col = o.color, dk = shade(col, 0.42), a0 = o.full ? o.open ?? 0.015 : 0.70, drop = o.drop ?? 0.165, [sx, sz] = P.span, off = o.off ?? 0, y1 = P.top - 0.006;
    b.mirror(() => {
      const f = (u, v, d = 0) => {
        const a = lerp(a0, Math.PI, u), fall = o.full ? 1 : Math.pow(smooth(0.25, 1.05, a), 0.6), y0 = y1 - 0.046 * fall * smooth(0, 0.55, v) - (drop - 0.040 - 0.030 * Math.cos(a)) * fall * (1 - Math.cos((Math.PI / 2) * clamp((v - 0.22) / 0.78))), w = Math.sin((Math.PI / 2) * clamp(v / 0.62)), p = body(a, Math.max(y0, P.top - 0.06), 0.012 + off), S = Math.sin(a), Q = Math.cos(a), r = (0.022 + 0.13 * Math.max(drop - 0.165, 0) + 0.016 * Math.cos(a * 7)) * Math.pow(v, 1.5) + off + d, hold = body(a, c.f && o.full ? Math.max(y0, 1.332) : y0, 0.020 + off + d); // hangs plumb from the fullest point of the chest
        if (c.f && o.full && a < 0.6) hold.z = Math.max(hold.z, body(0.6, Math.max(y0, 1.332), 0.022 + off + d).z);
        const q = p.lerp(V(S * (sx + r), y0, -0.010 + Q * (sz + r)), w); q.x = Math.max(q.x, hold.x); q.z = Q > 0 ? Math.max(q.z, hold.z) : Math.min(q.z, hold.z); return q.setY(y0);
      };
      b.grid(48, 24, (u, v) => f(u, v), { center: V(0, P.top - 0.2, 0), rough: 0.82, color: (u, v) => (o.border && v > 0.90 ? C(o.border) : mix(col, dk, 0.30 + 0.35 * Math.cos(lerp(a0, Math.PI, u) * 7) * v)), weight: (p) => Builder.blend(wT(p), rig.torso(p), 0.35) });
      cord(b, (k) => f(k, 1), () => true, 0.0024, { color: o.border ?? dk, weight: (p) => Builder.blend(wT(p), rig.torso(p), 0.35) });
    });
    if (o.clasp) { const p = body(0, P.top - 0.045, 0.026 + off); button(c, p, p.clone().add(V(0, 0, 0.01)), 0.012, { color: o.clasp, weight: rig.torso }); }
  },
  scarf(c, o) {
    const { b, rig, P } = c, col = o.color, dk = shade(col, 0.4), k = c.f ? 0.84 : 1, y = P.top, knit = (u, v) => mix(col, dk, 0.35 + 0.35 * Math.sin(u * TAU * 3 + v * 60));
    for (const [dy, rx, rz, r, t] of [[0, 0.074, 0.070, 0.024, 0.04], [0.030, 0.064, 0.062, 0.021, -0.05]]) b.tube((j) => { const a = Math.PI + lerp(-0.03, 1.03, j) * TAU; return V(Math.sin(a) * rx * k, y + dy * k + t * 0.1 * Math.sin(a) - 0.016 * Math.cos(a), -0.012 + Math.cos(a) * rz * k); }, (j) => r * k * (1 + 0.14 * Math.sin(lerp(-0.03, 1.03, j) * TAU * 5)), { n: 60, sides: 12, color: knit, rough: 0.95, weight: rig.torso });
    if (o.tail === 0) return; const z = (yy) => c.T(0, yy, 0.040).z, pts = [V(0.026, y + 0.004, 0.050 * k), V(0.050, y - 0.10, z(y - 0.10)), V(0.058, y - 0.20, z(y - 0.18)), V(0.062, y - 0.30, z(y - 0.2)), V(0.066, y - 0.40, z(y - 0.2))].slice(0, o.short ? 4 : 5);
    const w = hairChain(b, 'scarf', pts, { parent: 'chest', stiffness: 0.9, gravity: 0.7, drag: 0.22, radius: 0.045 }), sp = spline(pts);
    b.grid(18, 40, (u, v) => { const p = sp(v), a = u * TAU, W = 0.034 * k * lerp(0.55, 1, smooth(0, 0.2, v)); return p.add(V(Math.cos(a) * W, 0, Math.sin(a) * 0.0065 + 0.0045 * Math.sin(Math.cos(a) * 5 + v * 9))); }, { wrap: true, color: knit, rough: 0.95, weight: w });
  },

  trousers(c, o) {
    const { b, P, F, rig, I } = c, { hip, kn, an } = legsPart(c), col = o.color ?? '#2a2927', dk = shade(col, 0.4), g = P.leg, tall = o.boots?.top ?? 0.13, end = tall > 0.2 ? tall - 0.03 : 0.075, y0 = F.hips[1] + 0.005;
    const leg = table([[0.05, 0.052, 0.062], [0.30, 0.056, 0.061], [0.46, 0.060, 0.064], [0.56, 0.063, 0.068], [0.78, 0.072, 0.080], [0.95, 0.070, 0.086], [1.02, 0.062, 0.080]]);
    b.mirror(() => {
      b.grid(30, 34, (u, v) => { const y = lerp(y0, end, v), [rx, rz] = leg(y), a = u * TAU, p = y > kn.y ? hip.clone().lerp(kn, clamp((hip.y - y) / (hip.y - kn.y))) : kn.clone().lerp(an, (kn.y - y) / (kn.y - an.y)); return V(p.x + Math.cos(a) * rx * g, y, p.z + Math.sin(a) * rz * g + 0.002 * Math.sin(y * 90 + Math.cos(a) * 2) + (tall < 0.2 ? 0.010 * smooth(0.16, 0.05, y) : 0)); }, { wrap: true, color: (u, v, p) => mix(col, dk, 0.32 + 0.10 * Math.sin(p.y * 90)), rough: 0.88, weight: (p) => Builder.blend(rig.leg(p), [[I.hips, 1]], smooth(hip.y - 0.035, hip.y + 0.055, p.y)) });
      const bt = o.boots ?? {}; buildBoot(b, F, { color: bt.color ?? '#1d1715', heel: 0.028, top: tall, rough: bt.rough, weight: (p) => rig.leg(p) });
      if (bt.fold) b.grid(26, 5, (u, v) => { const a = u * TAU, r = (0.0665 + 0.004 * Math.sin(Math.PI * v)) * (F.footScale / 1.1); return V(kn.x + Math.cos(a) * r, lerp(tall + 0.005, tall - 0.045, v), 0.002 + Math.sin(a) * r); }, { wrap: true, kind: KIND.hard, rough: 0.5, color: bt.fold, weight: (p) => rig.leg(p) });
    });
    b.grid(56, 12, (u, v) => c.T(wrapPhi(u), lerp(P.waist + 0.03, 0.965, v), 0.0035), { wrap: true, color: col, rough: 0.88, weight: rig.torso });
    b.grid(36, 8, (u, v) => { const a = wrapPhi(u), y = lerp(0.975, 0.865 * (F.hips[1] / 1.005), v), k = Math.sqrt(Math.max(1 - (v * 0.93) ** 2, 0)); return V(Math.sin(a) * 0.146 * k, y, Math.cos(a) * 0.100 * Math.pow(k, 0.5) - 0.004); }, { wrap: true, color: col, weight: I.hips });
  },

  skirt(c, o) {
    const { b, F, rig } = c, col = o.color, dk = shade(col, 0.42), hem = o.hem ?? 0.055, full = o.full ?? 1, w0 = [0.092, 0.075, 0.072];
    const prof = table([[0.055, 0.284, 0.262, 0.312], [0.30, 0.258, 0.226, 0.276], [0.50, 0.234, 0.194, 0.240], [0.70, 0.210, 0.164, 0.204], [0.85, 0.190, 0.142, 0.176], [0.95, 0.170, 0.122, 0.154], [1.05, 0.146, 0.104, 0.130], [1.14, 0.112, 0.086, 0.096], [1.20, 0.092, 0.075, 0.072], [1.235, 0.088, 0.072, 0.068]]);
    const S0 = shell((y) => prof(y).map((r, i) => w0[i] + (r - w0[i]) * lerp(1, full, smooth(1.0, 0.5, y))), 2.05), n = o.folds ?? 9, fold = (p, y) => Math.pow(clamp((1.16 - y) / 1.1), 1.25) * (0.0125 * Math.cos(n * p + 0.6) + 0.0075 * Math.cos((n + 5) * p + 2.1 - y) + 0.004 * Math.cos(23 * p)), S = (p, y, off = 0) => S0(p, y, off + fold(p, y));
    const w = skirtBones(b, S0, [1.02, lerp(1.02, hem, 0.25), lerp(1.02, hem, 0.5), lerp(1.02, hem, 0.75), hem], 12, F); c.S = S; c.wS = w; const crease = (p, y) => 0.35 + 0.4 * Math.cos(n * p + 3.7) * smooth(1.0, 0.3, y);
    b.grid(132, 52, (u, v) => S(wrapPhi(u), lerp(1.232, hem, v)), { wrap: true, rough: o.rough ?? 0.8, weight: w, color: (u, v, p) => { for (const [y, h, k] of o.bands ?? []) if (Math.abs(p.y - y) < h) return C(k); return mix(col, dk, crease(wrapPhi(u), p.y)); } });
    b.grid(132, 3, (u, v) => S(wrapPhi(u), lerp(hem, hem + 0.02, v), -0.006 * Math.sin(Math.PI * v) - 0.004 * v), { wrap: true, color: dk, weight: w });
    for (const [y, h, k] of o.ruffles ?? []) b.grid(168, 6, (u, v) => { const p = wrapPhi(u); return S(p, y - h * v, 0.004 + 0.012 * v + (0.0045 * Math.sin(p * 44) + 0.002 * Math.sin(p * 71)) * smooth(0, 0.6, v)); }, { wrap: true, rough: 0.8, weight: w, color: (u, v) => mix(k, shade(k, 0.4), 0.45 - 0.4 * Math.sin(wrapPhi(u) * 44) * v) });
    if (o.over) { // open-fronted overskirt with a swagged hem
      const v0 = o.over, ck = shade(v0.color, 0.4), a0 = (y) => lerp(v0.open ?? 0.85, 0.12, smooth(0.3, 1.2, y)), hy = (p) => v0.hem + 0.045 * Math.abs(Math.cos(p * 2.5)), lift = (p, y) => 0.010 + 0.012 * Math.exp(-(y - hy(p)) / 0.05), pt = (u, v) => { const g = lerp(1.2, v0.hem, v), a = lerp(a0(g), TAU - a0(g), u), y = lerp(1.226, hy(a), v); return [a, y]; };
      b.grid(150, 48, (u, v) => { const [a, y] = pt(u, v); return S(a, y, lift(a, y)); }, { center: V(0, 0.6, 0), weight: w, rough: 0.72, color: (u, v) => { const [a, y] = pt(u, v); return v0.trim && (y - hy(a) < 0.028 || u < 0.012 || u > 0.988) ? C(v0.trim) : mix(v0.color, ck, crease(a, y)); } });
      for (const e of [0, 1]) cord(b, (k) => { const [a, y] = pt(e, k); return S(a, y, lift(a, y)); }, () => true, 0.0032, { color: v0.trim ?? ck, weight: w }); cord(b, (k) => { const [a, y] = pt(k, 1); return S(a, y, lift(a, y)); }, () => true, 0.0032, { color: v0.trim ?? ck, weight: w });
    }
    b.mirror(() => buildBoot(b, F, { color: o.shoes ?? '#1b1718', heel: 0.030, top: 0.30 }));
  },
  bodice(c, o) {
    const { b, T, wT, rig, P } = c, col = o.color, dk = shade(col, 0.42), under = o.under ?? '#e9e2d6', y1 = o.neck === 'open' ? 1.425 : P.collar, vee = o.vee ?? 0;
    b.grid(72, 40, (u, v) => { const p = wrapPhi(u); return T(p, lerp(y1, 1.215, v), 0.001); }, { wrap: true, color: vee ? under : col, rough: 0.78, weight: wT });
    const e = (y) => vee * lerp(0.06, 0.62, smooth(1.235, 1.41, y));
    b.grid(84, 36, (u, v) => { const y = lerp(vee ? 1.418 : y1 - 0.030, 1.205, v), a = lerp(e(y), TAU - e(y), u); return T(a, y, 0.0065 + 0.003 * (vee ? Math.exp(-Math.min(u, 1 - u) / 0.02) : 0) + 0.0012 * Math.cos(a * 12) * smooth(1.32, 1.22, y)); }, { center: V(0, 1.3, 0), rough: o.rough ?? 0.68, weight: wT, color: (u, v, p) => mix(col, dk, 0.3 + 0.28 * Math.cos(Math.atan2(p.x, p.z) * 12) * smooth(1.34, 1.23, p.y)) });
    if (vee) b.mirror(() => cord(b, (k) => { const y = lerp(1.418, 1.215, k); return T(e(y), y, 0.0095); }, () => true, 0.0030, { color: o.trim ?? dk, weight: wT }));
    if (o.buttons) for (let i = 0; i < o.buttons; i++) { const y = lerp(1.405, 1.235, i / (o.buttons - 1)); button(c, T(0, y, vee ? 0.002 : 0.0075), T(0, y, 0.02), 0.0046, { ...(o.metal && { color: o.metal }), weight: wT }); }
    if (o.lace) { const k = o.lace; for (const [y, r, h] of [[P.collar - 0.002, 0.0035, 0.030], [1.428, 0.022, 0.026]]) b.grid(110, 5, (u, v) => { const p = wrapPhi(u); return T(p, y - h * v * (h > 0.02 ? 1 : -0.4), 0.004 + r * v + 0.0030 * Math.sin(p * 26) * v); }, { wrap: true, rough: 0.85, color: (u, v) => mix(k, shade(k, 0.3), 0.35 - 0.35 * Math.sin(wrapPhi(u) * 26) * v), weight: (p) => Builder.blend(wT(p), rig.torso(p), 0.6) }); }
    else b.grid(40, 6, (u, v) => T(wrapPhi(u), lerp(P.collar + 0.004, P.collar - 0.034, v), 0.0026 + 0.001 * Math.sin(Math.PI * v)), { wrap: true, color: o.collar ?? (vee ? under : tint(col, 0.08)), rough: 0.7, weight: rig.torso });
    b.grid(64, 10, (u, v) => { const p = wrapPhi(u); return T(p, lerp(1.244, 1.203, v) - 0.004 * Math.cos(p), 0.0105 + 0.0028 * Math.sin(v * Math.PI) + 0.0014 * Math.sin(v * 15 + p * 2)); }, { wrap: true, color: (u, v) => mix(o.sash ?? dk, shade(o.sash ?? dk, 0.3), 0.35 + 0.3 * Math.sin(v * 15 + wrapPhi(u) * 2)), rough: 0.6, weight: rig.torso });
    if (o.bow) bow(b, T(Math.PI, 1.224, 0.016), V(0, 0, -1), V(1, 0, 0), 0.085, { color: o.bow, dark: shade(o.bow, 0.35), knot: o.bow, weight: rig.torso });
    if (o.gem) { const p = T(0, P.collar - 0.030, 0.008); b.ellipsoid(p, V(0.008, 0.0095, 0.005), { nu: 14, nv: 10, kind: KIND.hard, rough: 0.12, color: o.gem, weight: rig.torso }); b.tube((t) => p.clone().add(V(Math.cos(t * TAU) * 0.0094, Math.sin(t * TAU) * 0.0110, -0.001)), 0.0014, { n: 24, sides: 5, ...gold, weight: rig.torso }); }
  },
  apron(c, o) {
    const { b, wT, P } = c, col = o.color ?? '#d9d0bd', dk = shade(col, 0.32); let f, w;
    if (c.S) { f = c.S; w = c.wS; } else { const d = c.K ? { K: c.K, w: c.wK } : drape(c, o.hem ?? 0.52, 0.55, 'ap', 0.5); f = d.K; w = d.w; }
    const hem = o.hem ?? 0.30, y0 = P.waist + 0.005, A = (y) => lerp(0.85, 0.72, smooth(1.1, 0.4, y));
    b.grid(56, 36, (u, v) => { const y = lerp(y0, hem, v), a = lerp(-1, 1, u) * A(y); return f(a, y, 0.013 + 0.0022 * Math.cos(a * 22) * smooth(1.1, 0.6, y)); }, { facing: V(0, 0, 1), color: (u, v) => mix(col, dk, 0.3 - 0.25 * Math.cos(lerp(-1, 1, u) * 17)), rough: 0.85, weight: w });
    if (o.bib) b.grid(24, 16, (u, v) => { const y = lerp(c.y(0.62), y0 - 0.004, v); return c.T(lerp(-1, 1, u) * lerp(0.42, 0.62, v), y, 0.021); }, { facing: V(0, 0, 1), color: col, rough: 0.85, weight: wT });
    if (o.bib) b.mirror(() => cord(b, (k) => { const a = lerp(0.42, 0.95, k); return c.T(a, lerp(c.y(0.62), P.top - 0.012, k), 0.020); }, () => true, 0.0055, { color: col, flat: 0.4, weight: wT }));
    PARTS.belt(c, { color: dk, cloth: true, h: 0.012, off: 0.0225 });
  },
  shawl(c, o) { PARTS.mantle(c, { full: true, open: 0.14, drop: 0.20, off: 0.003, ...o }); },

  hat(c, o) {
    const { b, H, HEAD } = c, col = o.color ?? '#1a1a1d', kind = o.kind ?? 'top', tilt = o.tilt ?? [-0.07, -0.13], up = V(tilt[0], 1, tilt[1]).normalize(), rx = V().crossVectors(up, V(0, 0, 1)).normalize(), rz = V().crossVectors(rx, up), hc = V(0, o.y ?? 0.066, -0.014).add(H);
    const [crown, rim, curl, band] = {
      top: [[[0.001, 0.146], [0.050, 0.1465], [0.088, 0.1455], [0.0945, 0.143], [0.0960, 0.138], [0.0935, 0.110], [0.0905, 0.075], [0.0890, 0.045], [0.0895, 0.020], [0.0910, 0.007]], 0.137, 0.55, 0.044],
      half: [[[0.001, 0.104], [0.050, 0.1045], [0.086, 0.1035], [0.0925, 0.101], [0.0940, 0.096], [0.0920, 0.075], [0.0900, 0.050], [0.0893, 0.025], [0.0910, 0.007]], 0.136, 0.55, 0.036],
      bowler: [[[0.001, 0.104], [0.030, 0.1025], [0.056, 0.095], [0.075, 0.080], [0.0865, 0.058], [0.0905, 0.034], [0.0905, 0.016], [0.0910, 0.007]], 0.126, 0.75, 0.024],
      wide: [[[0.001, 0.088], [0.035, 0.086], [0.066, 0.089], [0.080, 0.080], [0.0870, 0.060], [0.0895, 0.034], [0.0905, 0.016], [0.0910, 0.007]], 0.168, 0.12, 0.030],
      boater: [[[0.001, 0.060], [0.050, 0.0605], [0.086, 0.060], [0.0905, 0.057], [0.0905, 0.040], [0.0905, 0.020], [0.0910, 0.007]], 0.150, 0.0, 0.034],
      kepi: [[[0.001, 0.064], [0.045, 0.065], [0.080, 0.066], [0.0880, 0.062], [0.0890, 0.045], [0.0900, 0.025], [0.0915, 0.010], [0.0920, 0.002]], 0.0935, 0, 0.026],
      pointed: [[[0.001, 0.205], [0.012, 0.196], [0.026, 0.168], [0.042, 0.130], [0.059, 0.092], [0.076, 0.056], [0.0870, 0.030], [0.0910, 0.007]], 0.185, -0.10, 0.030],
    }[kind];
    for (let i = c.hair0; i < b.pos.length / 3; i++) { // hair above the brim is pressed inside the crown
      if (b.mat[i * 4] !== KIND.hair && b.mat[i * 4] !== KIND.skin) continue;
      const p = V(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]).sub(hc), y = p.dot(up), x = p.dot(rx), z = p.dot(rz), r = Math.hypot(x / 0.93, z / 1.09), top = kind === 'boater' || kind === 'kepi' ? 0.045 : 0.075, k = lerp(1, Math.min(1, 0.082 / r), smooth(-0.014, -0.004, y)), dy = Math.max(y - top, 0) * -0.9;
      if (k < 1 || dy) { p.addScaledVector(rx, x * (k - 1)).addScaledVector(rz, z * (k - 1)).addScaledVector(up, dy).add(hc); b.pos[i * 3] = p.x; b.pos[i * 3 + 1] = p.y; b.pos[i * 3 + 2] = p.z; }
    }
    const lathe = (prof, k) => b.grid(56, prof.length - 1, (u, v) => { const [r, y] = prof[Math.round(v * (prof.length - 1))], a = u * TAU, br = Math.max(r - 0.092, 0), x = Math.cos(a), bend = kind === 'pointed' ? Math.max(y - 0.07, 0) : 0; return hc.clone().addScaledVector(rx, x * r * 0.93 + bend * bend * 0.9).addScaledVector(rz, Math.sin(a) * r * 1.09 - bend * bend * 1.6).addScaledVector(up, y + br * (curl * x * x - 0.16) + (kind === 'wide' || kind === 'pointed' ? 0.05 * br * Math.sin(a * 3 + 1) : 0)); }, { wrap: true, exact: true, center: hc.clone().addScaledVector(up, 0.05), weight: HEAD, rough: 0.66, ...k });
    lathe([...crown, [0.0960, 0.0030], [lerp(0.096, rim, 0.4), 0.0025], [lerp(0.096, rim, 0.8), 0.0035], [rim, 0.0055], [rim + 0.0022, 0.0030], [rim, 0.0005], [lerp(0.09, rim, 0.6), -0.0015], [0.095, -0.0020], [0.088, -0.0020], [0.060, -0.0015], [0.030, -0.0010], [0.001, -0.0010]], { color: col });
    if (o.band !== null) lathe([[0.0905, band], [0.0928, band - 0.001], [0.0922, band * 0.6], [0.0930, 0.012], [0.0915, 0.010]], { color: o.band ?? shade(col, 0.5), rough: 0.5 });
    if (kind === 'kepi') { b.grid(28, 8, (u, v) => { const a = lerp(-1.15, 1.15, u), r = lerp(0.090, 0.128, v * Math.pow(Math.cos(a * 1.3), 0.35) || 0); return hc.clone().addScaledVector(rx, -Math.sin(a) * r * 0.93).addScaledVector(rz, Math.cos(a) * r * 1.09 * Math.sign(rz.z)).addScaledVector(up, 0.004 - 0.022 * v); }, { facing: up, color: '#141318', kind: KIND.hard, rough: 0.28, weight: HEAD }); const p = hc.clone().addScaledVector(up, 0.040).addScaledVector(rz, 0.098 * Math.sign(rz.z)); b.ellipsoid(p, V(0.012, 0.014, 0.004), { ...gold, weight: HEAD, nu: 14, nv: 8 }); }
    if (o.flower) for (let i = 0; i < 3; i++) PARTS.rose(c, { p: hc.clone().addScaledVector(rx, 0.082 - i * 0.012).addScaledVector(rz, (0.045 - i * 0.034) * Math.sign(rz.z)).addScaledVector(up, 0.028), n: V(-0.8, 0.5, 0.3), r: 0.019 - i * 0.002, color: o.flower, weight: HEAD });
  },
  cap(c, o) { // soft flat cap
    const { b, H, HEAD } = c, col = o.color ?? '#4b4238', hc = V(0, 0.062, -0.012).add(H);
    press(c, hc);
    b.grid(56, 14, (u, v) => { const a = u * TAU, r = table([[0, 0.001, 0.060], [0.3, 0.060, 0.058], [0.55, 0.100, 0.044], [0.72, 0.112, 0.028], [0.85, 0.105, 0.012], [1, 0.090, -0.002]])(v), z = Math.cos(a); return hc.clone().add(V(Math.sin(a) * r[0] * 0.92, r[1] * (z > 0 ? 1 - 0.35 * z : 1 + 0.12 * -z) + 0.0025 * Math.sin(a * 8) * v, z * r[0] * 1.06 + 0.006)); }, { wrap: true, color: (u, v) => mix(col, shade(col), 0.3 + 0.25 * Math.cos(u * TAU * 8)), rough: 0.9, weight: HEAD });
    b.grid(28, 8, (u, v) => { const a = lerp(-1.1, 1.1, u), r = 0.090 + 0.040 * v * Math.pow(Math.max(Math.cos(a * 1.35), 0), 0.4); return hc.clone().add(V(Math.sin(a) * r * 0.92, 0.000 - 0.016 * v, Math.cos(a) * r * 1.06 + 0.006)); }, { facing: V(0, 1, 0.2), color: shade(col, 0.3), rough: 0.85, weight: HEAD });
  },
  spectacles(c, o) {
    const { b, H, HEAD, h } = c, wire = { kind: KIND.hard, rough: 0.28, metal: 0.9, color: o.color ?? '#b8924e', weight: HEAD }, zG = 0.0855, rim = (a, k = 1) => V(0.0318 + 0.0205 * k * Math.cos(a), -0.0020 + 0.0185 * k * Math.sin(a), zG - 0.010 * Math.pow(Math.max(Math.cos(a), 0), 2)).add(H), r = o.r ?? 0.0009;
    if (o.monocle) { const m = (p) => p.setX(-p.x); b.tube((k) => m(rim(k * TAU, 1.08)), 0.0016, { n: 44, sides: 6, ...wire }); cord(b, (k) => m(rim(-0.6, 1.08).lerp(h(0.078, -0.075, 0.030), k)).add(V(-0.010 * Math.sin(Math.PI * k), -0.018 * Math.sin(Math.PI * k), 0)), () => true, 0.0007, wire); return; }
    b.mirror(() => { b.tube((k) => rim(k * TAU), r, { n: 44, sides: 5, ...wire }); b.tube([rim(Math.PI), h(0.0060, 0.0040, zG + 0.002), h(0, 0.0050, zG + 0.0028)], r, { n: 8, sides: 5, ...wire }); b.tube([rim(0.1), h(0.0585, 0.0030, 0.062), h(0.0715, 0.0025, 0.020), h(0.0745, -0.001, -0.014), h(0.0710, -0.018, -0.026)], r * 0.85, { n: 20, sides: 5, ...wire }); });
  },
  earrings(c, o) { c.b.mirror(() => { const p = c.h(0.0700, -0.044, -0.014); c.b.ellipsoid(p, V(0.0045, 0.0075, 0.0045), { nu: 10, nv: 8, kind: KIND.hard, rough: 0.12, color: o.color, weight: c.HEAD }); c.b.ellipsoid(p.clone().add(V(-0.001, 0.0095, 0)), V(0.0024, 0.0024, 0.0024), { nu: 8, nv: 6, ...gold, weight: c.HEAD }); }); },
  rose(c, o) { // o: position, facing normal, radius
    const { b } = c, z = o.n.clone().normalize(), x = V().crossVectors(Math.abs(z.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), z).normalize(), y = V().crossVectors(z, x), dk = shade(o.color, 0.35);
    for (const [n, R, lift, open] of [[5, 1, 0, 0.55], [4, 0.68, 0.28, 0.25], [3, 0.38, 0.45, 0.05]]) for (let i = 0; i < n; i++) { const a0 = (i / n) * TAU + R * 3; b.grid(6, 4, (u, v) => { const a = a0 + (u - 0.5) * (TAU / n) * 1.35, r = o.r * R * lerp(0.25, 1, v) * (1 + open * 0.3 * v); return o.p.clone().addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r).addScaledVector(z, o.r * (lift + 0.55 * v * (1 - open) - 0.15 * open * v * v * (1 + Math.cos((u - 0.5) * TAU)))); }, { facing: z, rough: 0.7, weight: o.weight, color: (u, v) => mix(dk, o.color, 0.2 + 0.8 * v) }); }
  },

  // --- carried things. `hold` keeps the left hand on a prop fixed in front of the chest.
  satchel(c, o) {
    const { b, wT, I, P } = c, L = o.color ?? '#5b3722', f = c.body ?? ((p, y, off = 0) => c.T(p, y, 0.013 + off)), y0 = P.top - 0.010, y1 = P.waist - 0.025, x = c.f ? 0.188 : 0.212;
    for (const [a, z] of [[-0.62, 1.50], [Math.PI + 0.62, 1.64]]) cord(b, (k) => f(lerp(a, z, k), lerp(y0, y1, Math.pow(k, 0.92)), 0.011), () => true, 0.0080, { color: L, kind: KIND.hard, rough: 0.5, flat: 0.45, weight: wT });
    const bag = V(x, P.waist - 0.115, -0.012), box = (p, sx, sy, sz, k) => block(c, p, sx, sy, sz, { rough: 0.48, weight: I.hips, ...k });
    box(bag, 0.034, 0.078, 0.104, { color: L }); box(bag.clone().add(V(0.012, 0.034, 0)), 0.028, 0.050, 0.108, { color: tint(L, 0.1) });
    for (const z of [-0.055, 0.055]) { box(bag.clone().add(V(0.040, 0.004, z)), 0.0035, 0.060, 0.0085, { color: shade(L) }); box(bag.clone().add(V(0.044, -0.022, z)), 0.0035, 0.010, 0.012, gold); }
    if (o.papers) for (let i = 0; i < 5; i++) box(bag.clone().add(V(-0.012 + i * 0.006, 0.080 + 0.006 * (i % 3), -0.03 + i * 0.015)), 0.0014, 0.030, 0.055, { color: i % 2 ? '#e6dcc4' : '#cfc3a6', kind: KIND.cloth, rough: 0.9 });
  },
  hung(c, o) { // lantern, cane or case hanging true from a hand
    const { b, F } = c, sg = o.side ?? 1, w = V(...F.hand), D = w.clone().sub(V(...F.fore)).normalize(), g = w.clone().addScaledVector(D, 0.075 * F.handScale).add(V(0, 0, 0.004)); if (sg < 0) g.x *= -1;
    const id = `hung${sg > 0 ? 'L' : 'R'}`, len = { lantern: 0.30, cane: g.y - 0.035, case: 0.26 }[o.kind], bone = b.bone(id, (sg > 0 ? 'L_' : 'R_') + 'hand', g); c.grip.push(sg > 0 ? 'L_' : 'R_'); b.springs.push({ bones: [bone], end: g.clone().add(V(0, -len, 0)), stiffness: 0.02, gravity: 0.40, drag: 0.05, radius: 0.02, body: false, hang: true });
    const at = (x, y, z) => g.clone().add(V(x, y, z)), k = { weight: bone };
    if (o.kind === 'cane') { b.tube([at(0, 0.02, 0), at(0, -len, 0)], (t) => lerp(0.0085, 0.0062, t), { n: 8, sides: 10, kind: KIND.hard, rough: 0.28, color: o.color ?? '#241c21', ...k }); b.tube([at(0, 0.014, -0.045), at(0, 0.026, -0.012), at(0, 0.026, 0.020), at(0, 0.014, 0.048)], 0.0105, { n: 14, sides: 10, ...gold, ...k }); b.tube([at(0, -len + 0.05, 0), at(0, -len, 0)], 0.0085, { n: 3, sides: 10, ...gold, ...k }); }
    else if (o.kind === 'case') { b.tube((t) => at(0, -0.030 + 0.030 * Math.sin(Math.PI * t), lerp(-0.045, 0.045, t)), 0.0055, { n: 14, sides: 8, kind: KIND.hard, rough: 0.5, color: shade(o.color), ...k }); block(c, at(0, -0.135, 0), 0.040, 0.100, 0.150, { color: o.color, rough: 0.5, ...k }); for (const z of [-0.09, 0.09]) block(c, at(0, -0.135, z), 0.0415, 0.102, 0.008, { color: shade(o.color), ...k }); block(c, at(0.040, -0.075, 0), 0.004, 0.011, 0.014, { ...gold, ...k }); }
    else { const y = -0.185; b.tube((t) => at(0.045 * Math.cos(Math.PI * t), y + 0.075 + 0.105 * Math.sin(Math.PI * t), 0), 0.0024, { n: 20, sides: 6, ...gold, ...k });
      for (const [yy, r, h] of [[0.078, 0.030, 0.020], [0.060, 0.052, 0.010], [-0.070, 0.050, 0.014]]) b.grid(24, 6, (u, v) => { const a = u * TAU, R = v < 0.1 || v > 0.9 ? 0 : r * (v < 0.5 && yy > 0.07 ? 0.6 : 1); return at(Math.cos(a) * R, y + yy + h * (0.5 - v), Math.sin(a) * R); }, { wrap: true, exact: true, kind: KIND.hard, rough: 0.4, metal: 0.8, color: '#7a6238', ...k });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.tube([at(Math.cos(a) * 0.045, y + 0.060, Math.sin(a) * 0.045), at(Math.cos(a) * 0.045, y - 0.066, Math.sin(a) * 0.045)], 0.0022, { n: 3, sides: 5, ...gold, ...k }); }
      b.ellipsoid(at(0, y - 0.012, 0), V(0.026, 0.044, 0.026), { nu: 16, nv: 12, kind: KIND.hard, rough: 0.9, metal: 0, color: '#ffe3a0', ext: () => V(0, 0, 9), ...k }); }
  },
  heads(c, o) { // Reinette carries her heads by the hair, two to a hand
    const { b, F, P, look, s } = c, q = b.q, own = b.index.head, y = P.collar - 0.004; b.q = q * 0.62;
    b.ellipsoid(V(0, y, -0.012), V(0.036, 0.004, 0.035), { nu: 24, nv: 6, color: '#2a1018', rough: 0.5, weight: c.rig.torso });
    for (const sg of [1, -1]) for (const k of [0, 1]) {
      const w = V(...F.hand), g = w.clone().addScaledVector(w.clone().sub(V(...F.fore)).normalize(), 0.075 * F.handScale); g.x *= sg;
      const H2 = g.clone().add(V(sg * (k ? 0.135 : -0.005), k ? -0.235 : -0.330, k ? -0.045 : 0.075)), bone = b.bone(`head_${sg > 0 ? 'L' : 'R'}${k}`, (sg > 0 ? 'L_' : 'R_') + 'hand', g); c.grip.push(sg > 0 ? 'L_' : 'R_');
      b.springs.push({ bones: [bone], end: H2.clone(), stiffness: 0.5, gravity: 0.40, drag: 0.10, radius: 0.02, body: false });
      b.index.head = bone; const head = buildHead(b, H2, { ...P.head, ...s.face }, { ...look, cap: 0.0075, ears: false }), d = { ...c, H: H2, HEAD: bone, head, at: head.S, h: (x, yy, z) => V(x, yy, z).add(H2) }; d.hair = { color: s.hair[0], root: s.hair[1], tip: s.hair[2], center: head.center, weight: bone };
      hair(d, { style: 'bob', front: k ? 'curtain' : 'sweep', part: sg, frame: 0.06, mess: 0.25 });
      for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 0.034; b.lock([head.S(a * 57, 62, 0.012), H2.clone().add(V(Math.sin(a) * r * 0.5, 0.165, Math.cos(a) * r * 0.5)), g.clone().add(V(Math.sin(a) * 0.006, -0.02, Math.cos(a) * 0.006)), g.clone().add(V(Math.sin(a) * 0.012, 0.030, Math.cos(a) * 0.012))], { ...d.hair, width: 0.030, thick: 0.5, n: 16, hug: 0.05, seed: i * 7 }); }
    }
    b.index.head = own; b.q = q;
  },
  basket(c, o) {
    const { b, I } = c, p = V(0.150, 1.045, 0.215), k = { weight: I.chest }; c.hold = { at: V(0.150, 1.150, 0.150), hand: [-0.2, -0.5, -0.9] };
    b.grid(48, 16, (u, v) => { const a = u * TAU, r = lerp(0.092, 0.068, v) + 0.0022 * Math.sin(a * 24 + (Math.round(v * 16) % 2) * Math.PI); return p.clone().add(V(Math.sin(a) * r * 1.25, lerp(0.040, -0.050, v), Math.cos(a) * r)); }, { wrap: true, color: (u, v) => mix('#a88455', '#5f4527', 0.35 + 0.35 * Math.sin(u * TAU * 24 + (Math.round(v * 16) % 2) * Math.PI)), rough: 0.85, ...k });
    b.ellipsoid(p.clone().add(V(0, -0.048, 0)), V(0.084, 0.004, 0.067), { nu: 24, nv: 5, color: '#5f4527', ...k }); b.tube((t) => p.clone().add(V(Math.cos(t * TAU) * 0.118, 0.042, Math.sin(t * TAU) * 0.095)), 0.0065, { n: 60, sides: 7, color: '#94703f', ...k });
    b.tube((t) => p.clone().add(V(0, 0.040 + 0.120 * Math.sin(Math.PI * t), -Math.cos(Math.PI * t) * 0.092)), 0.0060, { n: 26, sides: 7, color: '#94703f', ...k });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt(i) * 0.030, n = V(Math.sin(a) * r * 9, 1, Math.cos(a) * r * 9); PARTS.rose(c, { p: p.clone().add(V(Math.sin(a) * r * 1.15, 0.050 + 0.012 * (i % 3), Math.cos(a) * r * 0.9)), n, r: 0.027, color: (o.colors ?? ['#f6f0e4', '#efe4d2', '#fbf7ee'])[i % 3], ...k }); }
    for (let i = 0; i < 10; i++) { const a = i * 0.63, d = V(Math.sin(a), 0, Math.cos(a)); b.grid(5, 6, (u, v) => p.clone().addScaledVector(d, 0.070 + 0.052 * v).add(V(d.z * (u - 0.5) * 0.030 * Math.sin(Math.PI * v), 0.050 + 0.016 * Math.sin(Math.PI * v), -d.x * (u - 0.5) * 0.030 * Math.sin(Math.PI * v))), { facing: V(0, 1, 0), color: '#40684a', rough: 0.7, ...k }); }
  },
  book(c, o) {
    const { b, I, P } = c, y = P.waist + (c.f ? 0.040 : 0.075), z = 0.235, k = { weight: I.chest }, col = o.color ?? '#3d2a22', tl = 0.75; c.hold = { at: V(0.075, y - 0.045, z - 0.065), hand: [-1.0, -0.5, -0.9] };
    const pt = (x, n, d) => V(x + 0.045, y + Math.cos(tl) * n + Math.sin(tl) * d - 0.02, z - Math.sin(tl) * n + Math.cos(tl) * d);
    for (const m of [-1, 1]) { b.grid(8, 10, (u, v) => pt(m * lerp(0.002, 0.096, u), lerp(-0.068, 0.068, v), -0.004 + 0.012 * u), { facing: V(0, -1, -0.4), color: col, rough: 0.6, ...k }); b.grid(14, 10, (u, v) => pt(m * lerp(0.001, 0.090, u), lerp(-0.063, 0.063, v), 0.004 + 0.012 * u + 0.012 * Math.sin(Math.PI * Math.pow(u, 0.5))), { facing: V(0, 1, 0.6), color: (u, v) => (o.blank || u < 0.12 || u > 0.9 || v < 0.1 || v > 0.9 || Math.floor(v * 10) % 2 ? C('#e9dfc8') : C('#b9ab8e')), rough: 0.9, ...k }); }
  },
  doll(c, o) {
    const { b, I } = c, p = V(0.105, 1.145, 0.170), k = { weight: I.chest }, at = (x, y, z) => p.clone().add(V(x, y, z)); c.hold = { at: V(0.150, 1.105, 0.165), hand: [-0.6, -0.8, -1.0] };
    b.grid(40, 14, (u, v) => { const a = u * TAU, r = table([[0, 0.012], [0.3, 0.022], [0.42, 0.018], [1, 0.062]])(v)[0] + 0.004 * Math.sin(a * 9) * smooth(0.5, 1, v); return at(Math.sin(a) * r, lerp(0.085, -0.075, v), Math.cos(a) * r); }, { wrap: true, color: (u, v) => mix(v > 0.93 ? '#efe6da' : '#a03545', '#5a1822', 0.3 - 0.3 * Math.sin(u * TAU * 9) * v), rough: 0.7, ...k });
    b.ellipsoid(at(0, 0.122, 0), V(0.030, 0.036, 0.030), { nu: 20, nv: 14, color: '#f5ece4', kind: KIND.hard, rough: 0.3, ...k });
    b.grid(28, 12, (u, v) => { const a = lerp(0.75, TAU - 0.75, u), e = lerp(0.05, 2.0, v); return at(Math.sin(a) * Math.sin(e) * 0.035, 0.126 + Math.cos(e) * 0.041, Math.cos(a) * Math.sin(e) * 0.035 - 0.003); }, { center: at(0, 0.12, 0), color: '#8a5a2e', rough: 0.6, ...k });
    for (const m of [-1, 1]) { b.ellipsoid(at(m * 0.0115, 0.121, 0.0278), V(0.0040, 0.0052, 0.0020), { nu: 8, nv: 6, color: '#2a3a5c', kind: KIND.hard, rough: 0.15, ...k }); b.tube([at(m * 0.018, 0.070, 0), at(m * 0.040, 0.045, 0.012), at(m * 0.045, 0.022, 0.030)], 0.0085, { n: 10, sides: 8, color: '#a03545', ...k }); b.ellipsoid(at(m * 0.045, 0.016, 0.033), V(0.007, 0.008, 0.007), { nu: 8, nv: 6, color: '#f5ece4', ...k }); }
    b.ellipsoid(at(0, 0.107, 0.0285), V(0.0040, 0.0018, 0.0015), { nu: 8, nv: 6, color: '#b8444c', ...k }); bow(b, at(0.012, 0.158, 0.012), V(0.3, 0.8, 0.5), V(1, 0, 0), 0.017, { color: '#a03545', dark: '#5a1822', ...k });
  },
};
// Rounded box.
function block(c, p, sx, sy, sz, o) { const f = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e); c.b.grid(32, 18, (u, v) => { const a = u * TAU, e = v * Math.PI, s = Math.sin(e); return p.clone().add(V(f(Math.cos(a), 0.35) * f(s, 0.35) * sx, f(Math.cos(e), 0.35) * sy, f(Math.sin(a), 0.35) * f(s, 0.35) * sz)); }, { wrap: true, center: p, kind: KIND.hard, ...o }); }
function press(c, hc) { const { b } = c; for (let i = c.hair0; i < b.pos.length / 3; i++) { if (b.mat[i * 4] !== KIND.hair && b.mat[i * 4] !== KIND.skin) continue; const x = b.pos[i * 3] - hc.x, y = b.pos[i * 3 + 1] - hc.y, z = b.pos[i * 3 + 2] - hc.z, r = Math.hypot(x / 0.92, z / 1.06), k = lerp(1, Math.min(1, 0.080 / r), smooth(-0.012, 0, y)); if (k < 1) { b.pos[i * 3] = hc.x + x * k; b.pos[i * 3 + 2] = hc.z + z * k; } if (y > 0.024) b.pos[i * 3 + 1] = hc.y + 0.024 + (y - 0.024) * 0.15; } }
