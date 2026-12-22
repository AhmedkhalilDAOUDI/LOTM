// The mason's yard: every wall, moulding, window and spire in the city is laid with these few tools. No DOM, so tests can run it.
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t;
export const SHEET = 4096; // height of the lettering sheet, 4096 wide
export const M = { brick: 0, ashlar: 1, setts: 2, flags: 3, slate: 4, wood: 5, trim: 6, iron: 7, plaster: 8, gothic: 9, boards: 11, joinery: 12, tile: 13, paper: 14, cloth: 15 };
export const K = { surface: 0, window: 1, sign: 2, stained: 3, glow: 4, rose: 5, shop: 6, cloth: 7, night: 8 };
const col = new THREE.Color(), p = V(), n = V(), e1 = V(), e2 = V();
export const S = (m, t = '#ffffff', o = {}) => { col.set(t); return { m: M[m], t: [col.r, col.g, col.b].map((v) => Math.round(Math.sqrt(v) * 255)), ao: 1, k: 0, seed: 0, g: 0, ...o }; };
export function rng(seed) { let a = seed * 7919 + 17; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Height of an opening's head above its springing, across t in [-1, 1].
export const HEAD = { flat: () => 0, seg: (t, w) => { const r = w * 0.9, h = w / 2; return Math.sqrt(r * r - h * h * t * t) - Math.sqrt(r * r - h * h); }, round: (t, w) => (w / 2) * Math.sqrt(Math.max(0, 1 - t * t)), point: (t, w) => { const a = w / 2 + (Math.abs(t) * w) / 2; return Math.sqrt(Math.max(0, w * w - a * a)); } };

export class Kit {
  constructor() { this.chunks = new Map(); this.m = new THREE.Matrix4(); this.solids = []; this.blocks = []; this.lamps = []; this.doors = []; this.signs = []; this.pack = { y: 0 }; this.use('city'); }
  use(name) { if (!this.chunks.has(name)) this.chunks.set(name, { pos: [], nor: [], uv: [], tint: [], mat: [], idx: [] }); this.c = this.chunks.get(name); return this; }
  at(x, y, z, ry, fn) { const keep = this.m.clone(); this.m.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); fn(); this.m.copy(keep); }
  world(x, y, z) { return V(x, y, z).applyMatrix4(this.m); }
  // What light and sight cannot pass (solid) and what feet cannot pass (block), both given in the local frame.
  bounds(x0, y0, z0, x1, y1, z1) { const a = this.world(x0, y0, z0), b = this.world(x1, y1, z1); return [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.y, b.y), Math.max(a.z, b.z)]; }
  solid(...a) { this.solids.push(this.bounds(...a)); }
  block(x0, z0, x1, z1) { const b = this.bounds(x0, 0, z0, x1, 1, z1); this.blocks.push([b[0], b[2], b[3], b[5]]); }
  lamp(x, y, z, power, color = [1, 0.56, 0.23], range = 11) { const w = this.world(x, y, z); this.lamps.push({ x: w.x, y: w.y, z: w.z, power, color, range }); }

  poly(pts, s, uvs, aos) {
    const c = this.c, base = c.pos.length / 3; e1.subVectors(pts[1], pts[0]); n.set(0, 0, 0);
    for (let i = 2; i < pts.length; i++) { e2.subVectors(pts[i], pts[0]); n.add(p.crossVectors(e1, e2)); e1.copy(e2); } n.normalize();
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z), wn = n.clone().transformDirection(this.m);
    pts.forEach((q, i) => {
      p.copy(q).applyMatrix4(this.m); c.pos.push(p.x, p.y, p.z); c.nor.push(wn.x, wn.y, wn.z);
      if (uvs) c.uv.push(uvs[i][0], uvs[i][1]); else if (ay > 0.8) c.uv.push(q.x, q.z); else if (ax > az) c.uv.push(-q.z * Math.sign(n.x), s.along ? q.y : q.y); else c.uv.push(q.x * Math.sign(n.z || 1), q.y);
      c.tint.push(...s.t, Math.round(255 * (aos ? aos[i] : s.ao))); c.mat.push(s.m, s.k, s.seed, Math.round(Math.min(1, s.g) * 255));
    });
    for (let i = 2; i < pts.length; i++) c.idx.push(base, base + i - 1, base + i);
  }
  // Gives the last corners laid the normals of the curve they stand for, so round things are shaded round.
  soften(ns) { const c = this.c, o = c.nor.length - ns.length * 3; ns.forEach((q, i) => { p.copy(q).transformDirection(this.m); c.nor[o + i * 3] = p.x; c.nor[o + i * 3 + 1] = p.y; c.nor[o + i * 3 + 2] = p.z; }); }
  quad(a, b, c, d, s, uvs, aos) { this.poly([a, b, c, d], s, uvs, aos); }

  // Box from its base centre. A chamfer (b) lets every edge catch the lamplight.
  box(x, y, z, w, h, d, s, b = 0) {
    const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2]; b = Math.min(b, w / 2.5, h / 2.5, d / 2.5);
    const c = (i, j, k, a) => V(X[i] + (a === 0 ? 0 : (i ? -b : b)), Y[j] + (a === 1 ? 0 : (j ? -b : b)), Z[k] + (a === 2 ? 0 : (k ? -b : b)));
    this.quad(c(0, 0, 1, 2), c(1, 0, 1, 2), c(1, 1, 1, 2), c(0, 1, 1, 2), s); this.quad(c(1, 0, 0, 2), c(0, 0, 0, 2), c(0, 1, 0, 2), c(1, 1, 0, 2), s);
    this.quad(c(1, 0, 1, 0), c(1, 0, 0, 0), c(1, 1, 0, 0), c(1, 1, 1, 0), s); this.quad(c(0, 0, 0, 0), c(0, 0, 1, 0), c(0, 1, 1, 0), c(0, 1, 0, 0), s);
    this.quad(c(0, 1, 1, 1), c(1, 1, 1, 1), c(1, 1, 0, 1), c(0, 1, 0, 1), s); if (y > 0.3) this.quad(c(0, 0, 0, 1), c(1, 0, 0, 1), c(1, 0, 1, 1), c(0, 0, 1, 1), s);
    if (!b) return;
    this.quad(c(0, 1, 1, 2), c(1, 1, 1, 2), c(1, 1, 1, 1), c(0, 1, 1, 1), s); this.quad(c(1, 1, 0, 2), c(0, 1, 0, 2), c(0, 1, 0, 1), c(1, 1, 0, 1), s);
    this.quad(c(1, 1, 1, 0), c(1, 1, 0, 0), c(1, 1, 0, 1), c(1, 1, 1, 1), s); this.quad(c(0, 1, 0, 0), c(0, 1, 1, 0), c(0, 1, 1, 1), c(0, 1, 0, 1), s);
    this.quad(c(1, 0, 1, 2), c(1, 0, 1, 0), c(1, 1, 1, 0), c(1, 1, 1, 2), s); this.quad(c(0, 0, 1, 0), c(0, 0, 1, 2), c(0, 1, 1, 2), c(0, 1, 1, 0), s);
    this.quad(c(1, 0, 0, 0), c(1, 0, 0, 2), c(1, 1, 0, 2), c(1, 1, 0, 0), s); this.quad(c(0, 0, 0, 2), c(0, 0, 0, 0), c(0, 1, 0, 0), c(0, 1, 0, 2), s);
    this.poly([c(0, 1, 1, 0), c(0, 1, 1, 2), c(0, 1, 1, 1)], s); this.poly([c(1, 1, 1, 2), c(1, 1, 1, 0), c(1, 1, 1, 1)], s); this.poly([c(1, 1, 0, 0), c(1, 1, 0, 2), c(1, 1, 0, 1)], s); this.poly([c(0, 1, 0, 2), c(0, 1, 0, 0), c(0, 1, 0, 1)], s);
  }
  // A box whose top falls towards the front: buttress weatherings, sills, hoods.
  wedge(x, y, z, w, h0, h1, d, s) {
    const x0 = x - w / 2, x1 = x + w / 2, b = z - d / 2, f = z + d / 2;
    this.quad(V(x0, y, f), V(x1, y, f), V(x1, y + h1, f), V(x0, y + h1, f), s); this.quad(V(x0, y + h1, f), V(x1, y + h1, f), V(x1, y + h0, b), V(x0, y + h0, b), s);
    this.quad(V(x1, y, f), V(x1, y, b), V(x1, y + h0, b), V(x1, y + h1, f), s); this.quad(V(x0, y, b), V(x0, y, f), V(x0, y + h1, f), V(x0, y + h0, b), s);
  }
  // A moulding run along x on a wall face at z; profile is [out, up] from the bottom. Mitred ends meet round corners.
  mould(x0, x1, y, z, profile, s, m0 = 1, m1 = 1) {
    let len = 0;
    for (let i = 1; i < profile.length; i++) { const [a, ya] = profile[i - 1], [b, yb] = profile[i], l = Math.hypot(b - a, yb - ya); this.quad(V(x0 - a * m0, y + ya, z + a), V(x1 + a * m1, y + ya, z + a), V(x1 + b * m1, y + yb, z + b), V(x0 - b * m0, y + yb, z + b), s, [[x0, len], [x1, len], [x1, len + l], [x0, len + l]]); len += l; }
    for (const [x, m, sg] of [[x0, m0, -1], [x1, m1, 1]]) if (!m) { const pts = profile.map(([a, b]) => V(x, y + b, z + a)); pts.push(V(x, y + profile.at(-1)[1], z), V(x, y, z)); this.poly(sg > 0 ? pts.reverse() : pts, s); this.poly(sg > 0 ? pts.slice().reverse() : pts, s); }
  }
  lathe(x, y, z, prof, seg, s, a0 = 0, a1 = TAU) {
    for (let j = 1; j < prof.length; j++) { const [r0, y0] = prof[j - 1], [r1, y1] = prof[j]; if (Math.abs(r0 - r1) + Math.abs(y0 - y1) < 1e-5) continue;
      for (let i = 0; i < seg; i++) { const a = lerp(a0, a1, i / seg), b = lerp(a0, a1, (i + 1) / seg), q = (r, h, t) => V(x + Math.sin(t) * r, y + h, z + Math.cos(t) * r);
        const uv = [[a * r0, y0], [b * r0, y0], [b * r1, y1], [a * r1, y1]];
        if (r1 < 1e-4) this.poly([q(r0, y0, a), q(r0, y0, b), q(r1, y1, a)], s, uv.slice(0, 3)); else if (r0 < 1e-4) this.poly([q(r0, y0, a), q(r1, y1, b), q(r1, y1, a)], s, [uv[0], uv[2], uv[3]]); else this.quad(q(r0, y0, a), q(r0, y0, b), q(r1, y1, b), q(r1, y1, a), s, uv);
        if (seg < 10) continue; const N = (t) => V(Math.sin(t) * (y1 - y0), r0 - r1, Math.cos(t) * (y1 - y0)).normalize(), A = N(a), B = N(b); this.soften(r1 < 1e-4 ? [A, B, A] : r0 < 1e-4 ? [A, B, A] : [A, B, B, A]); } }
  }
  tube(pts, r, seg, s) {
    let prev; const up = V(0, 1, 0);
    pts.forEach((q, i) => { const d = V().subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize(), side = V().crossVectors(Math.abs(d.y) > 0.95 ? V(1, 0, 0) : up, d).normalize(), top = V().crossVectors(d, side);
      const ring = Array.from({ length: seg }, (_, k) => q.clone().addScaledVector(side, Math.cos((k / seg) * TAU) * r).addScaledVector(top, Math.sin((k / seg) * TAU) * r));
      if (prev) for (let k = 0; k < seg; k++) { const l = (k + 1) % seg; this.quad(prev[k], prev[l], ring[l], ring[k], s); if (seg > 4) { const c0 = pts[i - 1], n0 = V().subVectors(prev[k], c0), n1 = V().subVectors(prev[l], c0); this.soften([n0.normalize(), n1.normalize(), V().subVectors(ring[l], q).normalize(), V().subVectors(ring[k], q).normalize()]); } } prev = ring; });
  }
  // A tube bent smoothly through a few points.
  bend(pts, r, seg, s, n = 14) { this.tube(new THREE.CatmullRomCurve3(pts).getPoints(n), r, seg, s); }
  // A round moulding lying in the wall plane: rose windows, clock faces, arch hoods.
  ring(cx, cy, z, r, t, seg, s, a0 = 0, a1 = TAU, side = 6) {
    const q = (a, k) => { const b = (k / side) * TAU, rr = r + Math.cos(b) * t; return V(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, z + Math.sin(b) * t); };
    for (let i = 0; i < seg; i++) for (let k = 0; k < side; k++) { const a = lerp(a0, a1, i / seg), b = lerp(a0, a1, (i + 1) / seg); this.quad(q(a, k), q(b, k), q(b, k + 1), q(a, k + 1), s); const N = (t, j) => { const u = (j / side) * TAU; return V(Math.cos(t) * Math.cos(u), Math.sin(t) * Math.cos(u), Math.sin(u)); }; this.soften([N(a, k), N(b, k), N(b, k + 1), N(a, k + 1)]); }
  }
  // One bay of wall with an opening cut through it, reveals included. Returns the head curve so frames can follow it.
  bay(x0, x1, y0, y1, o, s, depth = 0.22, rs = s) {
    const { cx = (x0 + x1) / 2, w, sill, h, head = 'flat' } = o, a = cx - w / 2, b = cx + w / 2, f = HEAD[head], N = head === 'flat' ? 1 : 10, top = (i) => sill + h + f((i / N) * 2 - 1, w), X = (i) => lerp(a, b, i / N);
    this.quad(V(x0, y0, 0), V(a, y0, 0), V(a, y1, 0), V(x0, y1, 0), s); this.quad(V(b, y0, 0), V(x1, y0, 0), V(x1, y1, 0), V(b, y1, 0), s);
    if (sill > y0) this.quad(V(a, y0, 0), V(b, y0, 0), V(b, sill, 0), V(a, sill, 0), s);
    const d = -depth, A = [1, 1, 0.55, 0.55];
    for (let i = 0; i < N; i++) { this.quad(V(X(i), top(i), 0), V(X(i + 1), top(i + 1), 0), V(X(i + 1), y1, 0), V(X(i), y1, 0), s); this.quad(V(X(i + 1), top(i + 1), 0), V(X(i), top(i), 0), V(X(i), top(i), d), V(X(i + 1), top(i + 1), d), rs, null, A); }
    this.quad(V(a, sill, 0), V(a, sill, d), V(a, sill + h, d), V(a, sill + h, 0), rs, null, [1, 0.55, 0.55, 1]); this.quad(V(b, sill, d), V(b, sill, 0), V(b, sill + h, 0), V(b, sill + h, d), rs, null, [0.55, 1, 1, 0.55]);
    this.quad(V(a, sill, 0), V(b, sill, 0), V(b, sill, d), V(a, sill, d), rs, null, A); return { a, b, X, top, N, d };
  }
  // Glass filling an opening, with uv in metres from its lower left so rooms behind the pane can be traced.
  pane(o, z, s) { const { a, b, X, top, N } = o, y = o.sill; for (let i = 0; i < N; i++) this.quad(V(X(i), y, z), V(X(i + 1), y, z), V(X(i + 1), top(i + 1), z), V(X(i), top(i), z), s, [[X(i) - a, 0], [X(i + 1) - a, 0], [X(i + 1) - a, top(i + 1) - y], [X(i) - a, top(i) - y]]); }
  // Voussoirs round an opening's head.
  arch(cx, y, w, head, z, t, d, s, count = 9, key = 0) {
    const f = HEAD[head], P = (u) => V(cx + (u * w) / 2, y + f(u, w), 0), un = (i) => -Math.cos((i / count) * Math.PI);
    for (let i = 0; i < count; i++) { const g = 0.012, p0 = P(un(i)), p1 = P(un(i + 1)), mid = i === (count - 1) / 2, T = t + (mid ? key : 0), D = d + (mid ? key * 0.35 : 0);
      const o0 = this.outward(f, w, un(i), head), o1 = this.outward(f, w, un(i + 1), head), dir = V().subVectors(p1, p0).normalize().multiplyScalar(g / 2);
      const a = p0.clone().add(dir), b = p1.clone().sub(dir), c = p1.clone().addScaledVector(o1, T).sub(dir), e = p0.clone().addScaledVector(o0, T).add(dir), F = (q) => V(q.x, q.y, z + D), B = (q) => V(q.x, q.y, z);
      this.quad(F(a), F(b), F(c), F(e), s); this.quad(B(b), B(a), F(a), F(b), s); this.quad(F(e), F(c), B(c), B(e), s); this.quad(B(a), B(e), F(e), F(a), s); this.quad(F(b), F(c), B(c), B(b), s); }
  }
  outward(f, w, u, head) { const e = 0.02, a = Math.max(-1, u - e), b = Math.min(1, u + e); if (head === 'point' && Math.abs(u) < 0.03) return V(0, 1, 0); const v = V(-(f(b, w) - f(a, w)), ((b - a) * w) / 2, 0).normalize(); return v; }
  // A lettered board. Slots are packed here; the lettering is painted by signs.js in the browser.
  sign(x, y, z, w, h, o) {
    const H = o.px ?? 104, W = Math.min(1024, Math.round((H * w) / h)), k = this.pack, id = JSON.stringify([W, H, o]), old = this.signs.find((q) => q.id === id); let u = old?.u, v = old?.v; if (!old) { let row = k[H]; if (!row || row.x + W > 4096) { row = k[H] = { x: 0, y: k.y }; k.y += H + 4; } u = row.x; v = row.y; row.x += W + 4; } // a shelf per board height
    if (!old) this.signs.push({ ...o, id, u, v, W, H }); const A = SHEET, U = [(u + 1) / 4096, 1 - (v + H - 1) / A, (u + W - 1) / 4096, 1 - (v + 1) / A];
    if (o.round) { const at = (i) => (i / 48) * TAU, cx = (U[0] + U[2]) / 2, cy = (U[1] + U[3]) / 2, pts = [V(x, y + h / 2, z)], uv = [[cx, cy]]; for (let i = 0; i <= 48; i++) { pts.push(V(x + (Math.cos(at(i)) * w) / 2, y + h / 2 + (Math.sin(at(i)) * h) / 2, z)); uv.push([cx + (Math.cos(at(i)) * (U[2] - U[0])) / 2, cy + (Math.sin(at(i)) * (U[3] - U[1])) / 2]); } this.poly(pts, S('wood', '#ffffff', { k: K.sign, g: o.glow ?? 0 }), uv); return; }
    this.quad(V(x - w / 2, y, z), V(x + w / 2, y, z), V(x + w / 2, y + h, z), V(x - w / 2, y + h, z), S('wood', '#ffffff', { k: K.sign, g: o.glow ?? 0 }), [[U[0], U[1]], [U[2], U[1]], [U[2], U[3]], [U[0], U[3]]]);
  }
  geometry(c) {
    const g = new THREE.BufferGeometry(), nor = new Int8Array(c.nor.length); for (let i = 0; i < nor.length; i++) nor[i] = Math.round(c.nor[i] * 127);
    g.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(c.uv, 2));
    g.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(c.tint), 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(new Uint8Array(c.mat), 4)); g.setIndex(new THREE.Uint32BufferAttribute(c.idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
