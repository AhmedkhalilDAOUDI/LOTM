// Head sculpt. Head space: origin midway between the eyes' height and the skull axis, +z is the face, metres.
import * as THREE from 'three';
import { V, C, KIND, TAU, clamp, lerp, smooth, smin, smax, sdEll, sdCap, project, table, mix } from './build.js';

export const FEMALE = { jaw: 0, chin: 0, cheek: 1, nose: 0, brow: 0, skull: 1 };
export const MALE = { jaw: 1, chin: 1, cheek: 0.35, nose: 1, brow: 1, skull: 1.02 };

// The head is defined by its front contour (half width) and side contour (front and back depth) at each height.
const CONTOUR = {
  f: [[-0.0850, 0.0030, 0.0540, 0.0420, 0.048], [-0.0820, 0.0120, 0.0605, 0.0310, 0.046], [-0.0760, 0.0212, 0.0650, 0.0180, 0.040], [-0.0665, 0.0318, 0.0676, 0.0020, 0.032], [-0.0550, 0.0420, 0.0692, -0.0180, 0.022], [-0.0420, 0.0512, 0.0706, -0.0420, 0.012],
    [-0.0280, 0.0578, 0.0722, -0.0680, 0.004], [-0.0120, 0.0618, 0.0730, -0.0880, -0.002], [0.0050, 0.0652, 0.0738, -0.1000, -0.008], [0.0250, 0.0680, 0.0758, -0.1070, -0.013], [0.0480, 0.0690, 0.0745, -0.1080, -0.017], [0.0720, 0.0655, 0.0670, -0.1020, -0.018], [0.0950, 0.0565, 0.0530, -0.0890, -0.018], [0.1140, 0.0420, 0.0330, -0.0690, -0.018], [0.1270, 0.0240, 0.0100, -0.0450, -0.018], [0.1330, 0.0040, -0.0130, -0.0230, -0.018]],
  m: [[-0.0885, 0.0040, 0.0560, 0.0420, 0.048], [-0.0848, 0.0150, 0.0635, 0.0300, 0.046], [-0.0775, 0.0245, 0.0678, 0.0160, 0.038], [-0.0680, 0.0345, 0.0696, 0.0000, 0.028], [-0.0560, 0.0455, 0.0706, -0.0200, 0.016], [-0.0425, 0.0540, 0.0718, -0.0440, 0.008],
    [-0.0280, 0.0600, 0.0730, -0.0700, 0.002], [-0.0120, 0.0640, 0.0736, -0.0900, -0.002], [0.0050, 0.0665, 0.0742, -0.1020, -0.008], [0.0250, 0.0690, 0.0768, -0.1090, -0.013], [0.0480, 0.0700, 0.0750, -0.1100, -0.017], [0.0720, 0.0665, 0.0675, -0.1040, -0.018], [0.0950, 0.0575, 0.0535, -0.0905, -0.018], [0.1140, 0.0430, 0.0335, -0.0700, -0.018], [0.1270, 0.0245, 0.0100, -0.0455, -0.018], [0.1330, 0.0040, -0.0130, -0.0230, -0.018]],
};
export function headSDF(f) {
  const cf = table(CONTOUR.f), cm = table(CONTOUR.m), j = f.jaw, lipY = -0.0545 - 0.0020 * j;
  const at = (y) => { const a = cf(y), b = cm(y); return a.map((x, i) => lerp(x, b[i], j)); };
  return (p0) => {
    const p = { x: Math.abs(p0.x), y: p0.y, z: p0.z }, y = clamp(p.y, -0.0850 - 0.0035 * j, 0.133), [w, zf, zb, zc] = at(y);
    const dz = p.z > zc ? zf - zc : zc - zb, n = p.z > zc ? lerp(2.05, 2.25, smooth(-0.05, 0.03, y)) : 2.1, r = Math.min(w, dz);
    let d = (Math.pow(Math.pow(p.x / w, n) + Math.pow(Math.abs(p.z - zc) / dz, n), 1 / n) - 1) * r;
    d = Math.max(d, Math.abs(p.y - y) > 0 ? Math.hypot(Math.max(d, 0), p.y - y) : d);
    d = smax(d, -sdEll(p, 0.032, 0.000, 0.0905, 0.024, 0.0125, 0.0175), 0.018);                 // eye sockets
    if (f.brow) d = smin(d, sdCap(p, 0.008, 0.019, 0.0700, 0.038, 0.021, 0.0540, 0.0045), 0.018);
    d = smin(d, sdCap(p, 0, lerp(-0.004, 0.010, f.nose), 0.0695, 0, -0.0315, 0.0785 + 0.0035 * f.nose, 0.0010 + 0.0012 * f.nose, 0.0018 + 0.0018 * f.nose), 0.0120);
    d = smin(d, sdEll(p, 0, -0.0328, 0.0800 + 0.0040 * f.nose, 0.0020 + 0.0016 * f.nose, 0.0024, 0.0030), 0.011);
    d = smin(d, sdEll(p, 0, lipY, 0.0625, 0.0150, 0.0085, 0.0062), 0.018);
    // Profile relief: two lips, the hollow beneath them, and the chin. Colour is painted on top.
    d = smin(d, sdEll(p, 0, lipY + 0.0034, 0.0704, 0.0115, 0.0032, 0.0030), 0.0055);
    d = smin(d, sdEll(p, 0, lipY - 0.0046, 0.0692, 0.0100, 0.0034, 0.0030), 0.0055);
    d = smax(d, -sdEll(p, 0, lipY - 0.0125, 0.0752, 0.0160, 0.0042, 0.0080), 0.0070);
    d = smin(d, sdEll(p, 0, lipY - 0.0225, 0.0560, 0.0130, 0.0080, 0.0105), 0.0120);
    return d;
  };
}

// Point on the scalp or face by azimuth (0 = front, + = character's left) and elevation, in degrees.
export function surface(sdf) {
  const c = V(0, 0.018, -0.006), cache = new Map();
  return (az, el, off = 0) => {
    const key = `${az.toFixed(2)},${el.toFixed(2)}`; let e = cache.get(key);
    if (!e) {
      const a = (az * Math.PI) / 180, b = (el * Math.PI) / 180, d = V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
      e = [project(sdf, c, d, 0.17), d]; cache.set(key, e);
    }
    return e[0].clone().addScaledVector(e[1], off);
  };
}

export function buildHead(b, H, f, look) {
  const sdf = headSDF(f), S = surface(sdf), head = b.index.head, c = V(0, -0.004, -0.004), dir = V();
  const line = look.hairline ?? (() => 52), warp = (t) => { const x = t * 2 - 1; return Math.PI * (0.52 * x + 0.48 * x * x * x); };
  b.grid(120, 100, (u, v) => {
    // Rows and columns bunch toward the face, where the detail is.
    const a = warp(u) , e = Math.PI * (v + 0.055 * Math.sin(TAU * v)); dir.set(Math.sin(a) * Math.sin(e), Math.cos(e), Math.cos(a) * Math.sin(e));
    return project(sdf, c, dir, 0.17).add(H);
  }, {
    wrap: true, center: c.clone().add(H), kind: KIND.skin, rough: 0.68, weight: head,
    // Face normals follow a simple egg shape, so light falls in one clean sweep instead of modelling every bump.
    softFrom: V(0, -0.006, -0.034).add(H), soft: (v, p) => (b.fine ? 0.64 : 0.86) * smooth(-0.012, 0.030, p.z - H.z) * smooth(-0.086 - 0.0035 * f.jaw, -0.068, p.y - H.y),
    color: (u, v, p) => {
      const q = p.clone().sub(H), az = (Math.atan2(q.x, q.z) * 180) / Math.PI, el = (Math.atan2(q.y - 0.018, Math.hypot(q.x, q.z + 0.006)) * 180) / Math.PI;
      const t = smooth(-2.5, 2.5, el - line(Math.abs(az), az)); return C(look.skin).clone().lerp(C(look.scalp), t);
    },
    ext: (u, v, p) => p.clone().sub(H),
  });
  if (look.ears !== false) b.mirror(() => {
    const o = V(0.0610 * f.skull, -0.010, -0.012), up = V(0.10, 1, -0.16).normalize(), back = V(0.26, 0.06, -0.96).normalize(), out = V().crossVectors(up, back).normalize();
    if (out.x < 0) out.negate();
    const prof = [[0, 0.0005], [0.3, 0.0012], [0.58, 0.0052], [0.72, 0.0040], [0.86, 0.0088], [0.97, 0.0082], [1, 0.0050], [0.90, 0.0010], [0.55, -0.006], [0.40, -0.014]];
    b.grid(26, prof.length - 1, (u, v) => {
      const [r, h] = prof[Math.round(v * (prof.length - 1))], a = u * TAU, s = Math.sin(a), k = Math.cos(a);
      return o.clone().add(H).addScaledVector(up, 0.0225 * r * s * (s > 0 ? 1 : 1.05)).addScaledVector(back, r * k * (k > 0 ? 0.0145 + 0.003 * s : 0.0105) + 0.006 * (1 - r) * -1 + 0.010).addScaledVector(out, h + 0.003);
    }, { wrap: true, exact: true, center: o.clone().add(H).addScaledVector(out, -0.004), kind: KIND.skin, rough: 0.55, weight: head, ext: () => V(0, 0, -1), color: (u, v) => mix(look.skin, look.skinShade, v < 0.45 ? 0.55 * (1 - v) : 0.15) });
  });
  if (look.cap) b.grid(72, 40, (u, v) => { // tinted under-layer so no gap between locks reads as a hole
    const az = u * 360 - 180, lim = line(Math.abs(az), az) + 5, el = lerp(90, lim, v); return S(az, el, look.cap * smooth(1, 0.72, v)).add(H);
  }, { wrap: true, center: c.clone().add(H), kind: KIND.hair, rough: 0.7, weight: head, color: look.scalp, ext: (u, v, p, n) => V(0, -1, 0).addScaledVector(n, n.y).normalize(), uv: (u, v) => [u * 40, v] });
  return { sdf, S: (az, el, off) => S(az, el, off).add(H), center: V(0, 0.018, -0.006).add(H) };
}

export function buildNeck(b, H, yTop, yBase, r, look, weight) {
  b.grid(28, 12, (u, v) => {
    const a = u * TAU, y = lerp(yTop, yBase, v), k = r * (1 + 0.22 * Math.pow(v, 3)) * lerp(0.7, 1, smooth(0, 0.3, v)); return V(Math.sin(a) * k, y, H.z - 0.018 - 0.010 * v + Math.cos(a) * k * 0.98);
  }, { wrap: true, kind: KIND.skin, rough: 0.55, weight, color: look.skin, ext: () => V(0, 0, -1) });
}
