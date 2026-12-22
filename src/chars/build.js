// Sculpting toolkit: every character is one skinned mesh assembled from smooth parametric surfaces.
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;
export const KIND = { cloth: 0, skin: 1, hair: 2, hard: 3 };

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const colors = new Map();
export const C = (hex) => { if (!colors.has(hex)) colors.set(hex, new THREE.Color(hex)); return colors.get(hex); };
export const mix = (a, b, t) => C(a).clone().lerp(C(b), clamp(t));

// Smooth interpolation through [key, ...values] rows (monotone-safe Catmull-Rom).
export function table(rows) {
  const r = [...rows].sort((a, b) => a[0] - b[0]);
  return (k) => {
    if (k <= r[0][0]) return r[0].slice(1);
    if (k >= r.at(-1)[0]) return r.at(-1).slice(1);
    let i = 1; while (r[i][0] < k) i++;
    const a = r[Math.max(i - 2, 0)], b = r[i - 1], c = r[i], d = r[Math.min(i + 1, r.length - 1)];
    const h = c[0] - b[0], t = (k - b[0]) / h, t2 = t * t, t3 = t2 * t;
    return b.slice(1).map((_, j) => {
      const q = j + 1, s = (c[q] - b[q]) / h;
      const sl = a === b ? s : (b[q] - a[q]) / (b[0] - a[0]), sr = d === c ? s : (d[q] - c[q]) / (d[0] - c[0]);
      const tan = (x, y) => (x * y <= 0 ? 0 : (2 * x * y) / (x + y));
      return b[q] * (2 * t3 - 3 * t2 + 1) + tan(sl, s) * h * (t3 - 2 * t2 + t) + c[q] * (-2 * t3 + 3 * t2) + tan(s, sr) * h * (t3 - t2);
    });
  };
}
export function spline(points) {
  const c = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  return (t) => c.getPoint(clamp(t));
}

// --- signed distance helpers used for heads and palms
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const sdEll = (p, cx, cy, cz, rx, ry, rz) => {
  const x = p.x - cx, y = p.y - cy, z = p.z - cz;
  const k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
export const sdCap = (p, ax, ay, az, bx, by, bz, ra, rb = ra) => {
  const px = p.x - ax, py = p.y - ay, pz = p.z - az, dx = bx - ax, dy = by - ay, dz = bz - az;
  const h = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz));
  return Math.hypot(px - dx * h, py - dy * h, pz - dz * h) - lerp(ra, rb, h);
};
export function project(sdf, center, dir, far) {
  const p = V(); let r = far;
  for (let i = 0; i < 90; i++) { p.copy(dir).multiplyScalar(r).add(center); const d = sdf(p); r -= d * 0.7; if (Math.abs(d) < 2e-5) break; }
  return p.copy(dir).multiplyScalar(r).add(center);
}

export class Builder {
  constructor(quality = 1) {
    this.q = quality; this.bones = []; this.index = {};
    this.pos = []; this.nor = []; this.col = []; this.mat = []; this.ext = []; this.uv = []; this.si = []; this.sw = []; this.idx = [];
    this.springs = [];
  }
  bone(name, parent, p) {
    this.index[name] = this.bones.length;
    this.bones.push({ name, parent: parent == null ? -1 : this.index[parent], p: p.clone() });
    return this.index[name];
  }
  // A chain weights points between consecutive bones; `sharp` tightens the bend zone.
  chain(names, end, sharp = 2.4) {
    const ids = names.map((n) => this.index[n]), pts = [...ids.map((i) => this.bones[i].p), end];
    const ab = V(), ap = V();
    return (p) => {
      let best = 1e9, s = 0;
      for (let i = 0; i < ids.length; i++) {
        ab.subVectors(pts[i + 1], pts[i]); ap.subVectors(p, pts[i]);
        const t = ap.dot(ab) / ab.lengthSq(), h = clamp(t), d = ap.addScaledVector(ab, -h).lengthSq();
        if (d < best) { best = d; s = i + h; }
      }
      const f = clamp(s - 0.5, 0, ids.length - 1), i = Math.min(Math.floor(f), ids.length - 1), w = clamp((f - i - 0.5) * sharp + 0.5);
      return i + 1 < ids.length ? [[ids[i], 1 - w], [ids[i + 1], w]] : [[ids[i], 1]];
    };
  }
  static blend(a, b, t) {
    if (t <= 0) return a; if (t >= 1) return b;
    const m = new Map();
    for (const [i, w] of a) m.set(i, (m.get(i) || 0) + w * (1 - t));
    for (const [i, w] of b) m.set(i, (m.get(i) || 0) + w * t);
    return [...m].sort((x, y) => y[1] - x[1]).slice(0, 4);
  }
  vert(p, n, o, u, v) {
    const c = typeof o.color === 'function' ? o.color(u, v, p, n) : C(o.color ?? '#888');
    const w = typeof o.weight === 'function' ? o.weight(p, u, v) : [[o.weight ?? 0, 1]];
    const e = o.ext ? o.ext(u, v, p, n) : null, t = o.uv ? o.uv(u, v, p) : [u, v];
    let sum = 0; for (const [, x] of w) sum += x;
    this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b);
    this.mat.push(o.kind ?? 0, typeof o.rough === 'function' ? o.rough(u, v, p) : o.rough ?? 0.8, o.metal ?? 0, 1);
    this.ext.push(e ? e.x : 0, e ? e.y : 0, e ? e.z : 0); this.uv.push(t[0], t[1]);
    for (let i = 0; i < 4; i++) { this.si.push(w[i] ? w[i][0] : 0); this.sw.push(w[i] ? w[i][1] / sum : 0); }
  }
  // The core primitive: a structured surface P(u,v). `wrap` closes it in u.
  grid(nu, nv, P, o = {}) {
    if (!o.exact) { nu = Math.max(o.wrap ? 5 : 1, Math.round(nu * this.q)); nv = Math.max(1, Math.round(nv * this.q)); }
    const base = this.pos.length / 3, W = nu + 1, pts = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(o.wrap && i === nu ? pts[j * W].clone() : P(i / nu, j / nv).clone());
    const at = (i, j) => pts[j * W + i], N = [], du = V(), dv = V(), n = V(), mid = V(), rel = V();
    let vote = 0;
    for (let j = 0; j <= nv; j++) {
      if (o.wrap) { mid.set(0, 0, 0); for (let i = 0; i < nu; i++) mid.add(at(i, j)); mid.divideScalar(nu); }
      for (let i = 0; i <= nu; i++) {
        const l = o.wrap ? at((i - 1 + nu) % nu, j) : at(Math.max(i - 1, 0), j), r = o.wrap ? at((i + 1) % nu, j) : at(Math.min(i + 1, nu), j);
        du.subVectors(r, l); dv.subVectors(at(i, Math.min(j + 1, nv)), at(i, Math.max(j - 1, 0)));
        n.crossVectors(du, dv);
        if (n.lengthSq() < 1e-16) { // collapsed row (pole): use the axis direction
          const inner = j === 0 ? 1 : nv - 1; mid.set(0, 0, 0); for (let k = 0; k < nu; k++) mid.add(at(k, clamp(inner, 0, nv))); mid.divideScalar(nu);
          n.subVectors(at(i, j), mid); n.normalize(); N.push(n.clone()); N.at(-1).pole = true; continue;
        }
        n.normalize(); N.push(n.clone());
        if (o.center) rel.subVectors(at(i, j), o.center); else if (o.wrap) rel.subVectors(at(i, j), mid); else if (o.facing) rel.copy(o.facing); else rel.copy(n);
        vote += n.dot(rel);
      }
    }
    const flip = vote < 0;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const k = j * W + i, m = N[k]; if (flip && !m.pole) m.negate(); if (o.soft) m.lerp(rel.subVectors(pts[k], o.softFrom).normalize(), typeof o.soft === 'function' ? o.soft(j / nv, pts[k]) : o.soft).normalize();
      this.vert(pts[k], m, o, i / nu, j / nv);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * W + i, b = a + 1, c = a + W, d = c + 1;
      if (flip) this.idx.push(a, c, b, b, c, d); else this.idx.push(a, b, c, b, d, c);
    }
    return this;
  }
  // Round cord following a curve; radius may vary along it.
  tube(path, r, o = {}) {
    const f = typeof path === 'function' ? path : spline(path), k0 = Math.min(1, this.q), n = Math.max(3, Math.round((o.n ?? 24) * k0)), R = typeof r === 'function' ? r : () => r;
    const ref = V(0, 1, 0), t = V(), s = V(), k = V(), rows = [];
    for (let j = 0; j <= n; j++) {
      const v = j / n, c = f(v), a = f(Math.max(v - 0.01, 0)); t.subVectors(f(Math.min(v + 0.01, 1)), a).normalize();
      if (j === 0) { if (Math.abs(t.y) > 0.9) ref.set(0, 0, 1); s.crossVectors(ref, t).normalize(); } else s.addScaledVector(t, -s.dot(t)).normalize();
      k.crossVectors(t, s); rows.push([c.clone(), s.clone(), k.clone(), R(v)]);
    }
    const flat = o.flat ?? 1;
    return this.grid(Math.max(4, Math.round((o.sides ?? 6) * k0)), n, (u, v) => {
      const [c, a, b, rr] = rows[Math.round(v * n)], g = u * TAU;
      return c.clone().addScaledVector(a, Math.cos(g) * rr).addScaledVector(b, Math.sin(g) * rr * flat);
    }, { ...o, wrap: true, exact: true });
  }
  ellipsoid(c, r, o = {}) {
    const x = o.x ?? V(1, 0, 0), y = o.y ?? V(0, 1, 0), z = o.z ?? V(0, 0, 1);
    const k = Math.min(1, this.q); return this.grid(Math.max(5, Math.round((o.nu ?? 10) * k)), Math.max(3, Math.round((o.nv ?? 6) * k)), (u, v) => {
      const a = u * TAU, b = v * Math.PI, s = Math.sin(b);
      return c.clone().addScaledVector(x, Math.cos(a) * s * r.x).addScaledVector(y, Math.cos(b) * r.y).addScaledVector(z, Math.sin(a) * s * r.z);
    }, { ...o, wrap: true, exact: true, center: c });
  }
  // Tapered lock of hair: a lens-shaped ribbon that hugs the head, with strand direction stored for shading.
  lock(path, o) {
    const f = typeof path === 'function' ? path : spline(path), n = Math.max(6, Math.round((o.n ?? 18) * this.q)), sides = Math.max(6, Math.round(10 * this.q));
    const center = o.center, rows = [], t = V(), out = V(), s = V();
    for (let j = 0; j <= n; j++) {
      const v = j / n, c = f(v); t.subVectors(f(Math.min(v + 0.02, 1)), f(Math.max(v - 0.02, 0))).normalize();
      out.subVectors(c, center); if (o.outward) out.lerp(o.outward, smooth(0.35, 0.8, v)); out.addScaledVector(t, -out.dot(t)).normalize();
      s.crossVectors(t, out).normalize();
      if (o.twist) { const a = o.twist * v; const s2 = s.clone(); s.multiplyScalar(Math.cos(a)).addScaledVector(out, Math.sin(a)); out.multiplyScalar(Math.cos(a)).addScaledVector(s2, -Math.sin(a)); }
      const w = (o.width ?? 0.03) * (o.profile ? o.profile(v) : lerp(0.55, 1, smooth(0, 0.3, v)) * Math.pow(1 - Math.pow(v, 2.6), 0.75));
      rows.push([c, s.clone(), out.clone(), t.clone(), Math.max(w, 0.0004), (o.thick ?? 0.3) * w]);
    }
    const hug = o.hug ?? 0.085, seed = o.seed ?? 0, tipC = C(o.tip ?? o.color), rootC = C(o.root ?? o.color), midC = C(o.color);
    return this.grid(sides, n, (u, v) => {
      const [c, a, b, , w, h] = rows[Math.round(v * n)], g = u * TAU, x = Math.cos(g) * w * 0.5, y = Math.sin(g);
      return c.clone().addScaledVector(a, x).addScaledVector(b, (y > 0 ? y * h * 0.62 : y * h * 0.3) - (x * x) / (2 * hug));
    }, {
      softFrom: center, ...o, center: undefined, wrap: true, exact: true, kind: KIND.hair, // a lock faces out from its own core, not from the head rough: 0.58,
      color: (u, v) => midC.clone().lerp(rootC, 1 - smooth(0, 0.3, v)).lerp(tipC, smooth(0.45, 1, v)),
      ...(this.fine && { rough: (u) => 0.5 + 0.5 * Math.cos(u * TAU), metal: 0.02 + 0.98 * ((seed * 0.61803) % 1) }), // finer hair shading reads the place across a lock and the lock's number from here
      ext: (u, v) => rows[Math.round(v * n)][3], uv: (u, v) => [Math.cos(u * TAU) * 0.5 * (o.width ?? 0.03) * 100 + seed * 7.3, v],
    });
  }
  // Combs `n` locks between guide curves, each guide a list of control points of equal length.
  comb(guides, n, o, rand) {
    for (let i = 0; i < n; i++) {
      const t = (n === 1 ? 0 : i / (n - 1)) * (guides.length - 1), g = Math.min(Math.floor(t), Math.max(guides.length - 2, 0)), k = t - g;
      const j = o.jitter ?? 0.002, pts = guides[g].map((p, q) => p.clone().lerp((guides[g + 1] ?? guides[g])[q], k).add(V((rand() - 0.5) * j * (q + 1) * 0.5, (rand() - 0.5) * j * (q + 1) * 0.5, (rand() - 0.5) * j)));
      const s = 1 + (rand() - 0.5) * (o.vary ?? 0.25);
      this.lock(pts, { ...o, width: (typeof o.width === 'function' ? o.width(i / Math.max(n - 1, 1)) : o.width) * s, seed: rand() * 100 });
    }
  }
  // Copies everything emitted by `fn(+1)` to the other side, swapping L/R bones.
  mirror(fn) {
    const v0 = this.pos.length / 3, i0 = this.idx.length; fn(1);
    const v1 = this.pos.length / 3, i1 = this.idx.length, swap = this.bones.map((b) => { const n = b.name; return /^L_/.test(n) ? this.index[n.replace('L_', 'R_')] : /^R_/.test(n) ? this.index[n.replace('R_', 'L_')] : this.index[n]; });
    for (let i = v0; i < v1; i++) {
      this.pos.push(-this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]); this.nor.push(-this.nor[i * 3], this.nor[i * 3 + 1], this.nor[i * 3 + 2]);
      this.col.push(this.col[i * 3], this.col[i * 3 + 1], this.col[i * 3 + 2]); this.uv.push(this.uv[i * 2], this.uv[i * 2 + 1]);
      this.ext.push(-this.ext[i * 3], this.ext[i * 3 + 1], this.ext[i * 3 + 2]);
      for (let k = 0; k < 4; k++) { this.mat.push(this.mat[i * 4 + k]); this.si.push(swap[this.si[i * 4 + k]]); this.sw.push(this.sw[i * 4 + k]); }
    }
    const d = v1 - v0; for (let i = i0; i < i1; i += 3) this.idx.push(this.idx[i] + d, this.idx[i + 2] + d, this.idx[i + 1] + d);
  }
  // Bakes soft ambient occlusion per vertex from orthographic depth maps rasterised in many directions.
  bakeAO(dirs = 40, res = 150) {
    const n = this.pos.length / 3, P = this.pos, N = this.nor, occ = new Float32Array(n), tot = new Float32Array(n);
    let maxY = 0; for (let i = 0; i < n; i++) maxY = Math.max(maxY, P[i * 3 + 1]);
    const R = maxY * 0.56, cy = maxY * 0.5, cell = (2 * R) / res, depth = new Float32Array(res * res), sx = new Float32Array(n), sy = new Float32Array(n), sz = new Float32Array(n);
    for (let d = 0; d < dirs; d++) {
      const y = 1 - (2 * (d + 0.5)) / dirs, r = Math.sqrt(1 - y * y), a = d * 2.399963, D = V(Math.cos(a) * r, y, Math.sin(a) * r);
      const X = V().crossVectors(Math.abs(D.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), D).normalize(), Y = V().crossVectors(D, X);
      depth.fill(-9);
      for (let i = 0; i < n; i++) {
        const x = P[i * 3], yy = P[i * 3 + 1] - cy, z = P[i * 3 + 2];
        sx[i] = (x * X.x + yy * X.y + z * X.z + R) / cell; sy[i] = (x * Y.x + yy * Y.y + z * Y.z + R) / cell; sz[i] = x * D.x + yy * D.y + z * D.z;
      }
      for (let t = 0; t < this.idx.length; t += 3) {
        const a = this.idx[t], b = this.idx[t + 1], c = this.idx[t + 2];
        const x0 = Math.max(0, Math.ceil(Math.min(sx[a], sx[b], sx[c]) - 0.5)), x1 = Math.min(res - 1, Math.floor(Math.max(sx[a], sx[b], sx[c]) - 0.5));
        const y0 = Math.max(0, Math.ceil(Math.min(sy[a], sy[b], sy[c]) - 0.5)), y1 = Math.min(res - 1, Math.floor(Math.max(sy[a], sy[b], sy[c]) - 0.5));
        if (x1 < x0 || y1 < y0) continue;
        const det = (sy[b] - sy[c]) * (sx[a] - sx[c]) + (sx[c] - sx[b]) * (sy[a] - sy[c]); if (Math.abs(det) < 1e-9) continue;
        for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
          const u = ((sy[b] - sy[c]) * (px + 0.5 - sx[c]) + (sx[c] - sx[b]) * (py + 0.5 - sy[c])) / det, v = ((sy[c] - sy[a]) * (px + 0.5 - sx[c]) + (sx[a] - sx[c]) * (py + 0.5 - sy[c])) / det;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const z = u * sz[a] + v * sz[b] + (1 - u - v) * sz[c], k = py * res + px; if (z > depth[k]) depth[k] = z;
        }
      }
      for (let i = 0; i < n; i++) {
        const w = N[i * 3] * D.x + N[i * 3 + 1] * D.y + N[i * 3 + 2] * D.z; if (w <= 0.05) continue;
        // Offset along the normal so a surface never occludes itself across one depth cell.
        const o = cell * 1.1, qx = sx[i] + ((N[i * 3] * X.x + N[i * 3 + 1] * X.y + N[i * 3 + 2] * X.z) * o) / cell, qy = sy[i] + ((N[i * 3] * Y.x + N[i * 3 + 1] * Y.y + N[i * 3 + 2] * Y.z) * o) / cell;
        const k = clamp(Math.floor(qy), 0, res - 1) * res + clamp(Math.floor(qx), 0, res - 1), gap = depth[k] - (sz[i] + w * o);
        tot[i] += w; if (gap > cell * 0.6) occ[i] += w * (1 - smooth(0.05, 0.45, gap) * 0.75);
      }
    }
    let ao = new Float32Array(n); for (let i = 0; i < n; i++) ao[i] = tot[i] ? 1 - occ[i] / tot[i] : 0.3;
    for (let k = 0; k < 3; k++) { // relax across edges to remove sampling noise
      const sum = ao.slice(), cnt = new Float32Array(n).fill(1);
      for (let t = 0; t < this.idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = this.idx[t + e], c = this.idx[t + ((e + 1) % 3)]; sum[a] += ao[c]; sum[c] += ao[a]; cnt[a]++; cnt[c]++; }
      for (let i = 0; i < n; i++) ao[i] = sum[i] / cnt[i];
    }
    // Faces stay clean: features are drawn, not carved out by occlusion.
    for (let i = 0; i < n; i++) this.mat[i * 4 + 3] = this.mat[i * 4] === KIND.skin && this.ext[i * 3 + 2] > 0.02 ? lerp(ao[i], 1, 0.6) : i >= (this.overlay ?? Infinity) ? lerp(ao[i], 1, 0.7) : ao[i]; // locks laid on the hair are not shaded by the hair they lie on
  }
  geometry() {
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
    g.setAttribute('position', new F(this.pos, 3)); g.setAttribute('normal', new F(this.nor, 3)); g.setAttribute('color', new F(this.col, 3));
    g.setAttribute('uv', new F(this.uv, 2)); g.setAttribute('aMat', new F(this.mat, 4)); g.setAttribute('aExt', new F(this.ext, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new F(this.sw, 4));
    g.setIndex(this.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    return g;
  }
}
