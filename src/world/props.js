// Street furniture used by more than one district.
import { V, S, K, TAU, rng } from './kit.js';
const IRON = S('iron', '#17181a'), OAK = S('wood', '#5b3c26');
export function bill(k, x, y, z, w, h, lines, bg = '#d8c79c', ink = '#2a1f14') { k.sign(x, y, z, w, h, { lines, bg, ink, px: 320 }); }
export const crate = (k, x, y, z, s, a) => k.at(x, y, z, a, () => { k.box(0, 0, 0, s * 0.94, s * 0.94, s * 0.94, S('wood', '#8a6a45')); for (const f of [-1, 1]) for (const e of [0.03, 0.80]) { k.box(0, s * e, f * s * 0.47, s, s * 0.13, 0.03, OAK, 0.006); k.box(f * s * 0.47, s * e, 0, 0.03, s * 0.13, s, OAK, 0.006); } for (const a2 of [-1, 1]) for (const b of [-1, 1]) k.box(a2 * s * 0.46, 0, b * s * 0.46, s * 0.1, s * 0.96, s * 0.1, OAK, 0.006); k.block(-s / 2, -s / 2, s / 2, s / 2); });
export const barrel = (k, x, y, z) => k.at(x, y, z, x * 7 + z, () => { k.lathe(0, 0, 0, [[0.25, 0], [0.30, 0.2], [0.32, 0.42], [0.30, 0.64], [0.25, 0.84], [0.23, 0.84], [0.23, 0.80], [0, 0.80]], 18, S('wood', '#7d5a38')); for (const [q, rr] of [[0.08, 0.275], [0.26, 0.315], [0.56, 0.315], [0.74, 0.28]]) k.lathe(0, q, 0, [[rr, 0], [rr + 0.012, 0.01], [rr + 0.012, 0.05], [rr, 0.06]], 18, IRON); k.block(-0.3, -0.3, 0.3, 0.3); });
export const bench = (k, x, y, z, a) => k.at(x, y, z, a, () => { for (let i = 0; i < 4; i++) k.box(0, 0.44, -0.18 + i * 0.12, 1.7, 0.04, 0.10, OAK, 0.012); for (let i = 0; i < 3; i++) k.box(0, 0.60 + i * 0.14, -0.27 - i * 0.02, 1.7, 0.11, 0.035, OAK, 0.012); for (const s of [-1, 1]) { k.box(s * 0.72, 0, -0.02, 0.05, 0.44, 0.44, IRON, 0.01); k.box(s * 0.72, 0.44, -0.27, 0.05, 0.56, 0.05, IRON, 0.01); k.ring(s * 0.72, 0.62, 0.0, 0.01, 0.01, 4, IRON); } k.block(-0.85, -0.3, 0.85, 0.25); });
// Iron railing from one point to another along an axis.
export function railing(k, x0, z0, x1, z1, y = 0, h = 1.0, paint = '#17181a') {
  const L = Math.hypot(x1 - x0, z1 - z0), I = S('iron', paint), n = Math.max(1, Math.round(L / 0.14)); k.at(x0, y, z0, Math.atan2(z0 - z1, x1 - x0), () => {
    for (let i = 0; i <= n; i++) { const x = (L * i) / n, post = i % 12 === 0 || i === n; k.box(x, 0, 0, post ? 0.05 : 0.018, post ? h + 0.08 : h, post ? 0.05 : 0.018, I); k.lathe(x, post ? h + 0.08 : h, 0, post ? [[0.02, 0], [0.045, 0.04], [0.02, 0.09], [0, 0.1]] : [[0.018, 0], [0.024, 0.03], [0, 0.1]], 4, I); }
    for (const q of [0.12, h - 0.1]) k.box(L / 2, q, 0, L, 0.03, 0.035, I); k.block(0, -0.06, L, 0.06);
  });
}
// A plane tree in winter, grown from a seed, with an iron guard round its foot.
export function tree(k, x, y, z, seed, size = 1) {
  const r = rng(seed), B = S('wood', '#5d5348'); k.at(x, y, z, r() * 6, () => {
    const grow = (a, d, len, w, depth) => { const b = a.clone().addScaledVector(d, len), m = a.clone().lerp(b, 0.5).add(V((r() - 0.5) * len * 0.14, 0, (r() - 0.5) * len * 0.14)); k.tube([a, m, b], w, depth > 2 ? 7 : depth > 1 ? 5 : 3, B); if (!depth) return; const n = depth > 2 ? 4 : 3; for (let i = 0; i < n; i++) { const t = (i / n) * TAU + r() * 1.3, e = 0.45 + r() * 0.4; grow(b, V(d.x + Math.cos(t) * e, d.y * 0.8 + 0.22, d.z + Math.sin(t) * e).normalize(), len * (0.62 + r() * 0.16), w * 0.58, depth - 1); } };
    grow(V(0, 0, 0), V((r() - 0.5) * 0.08, 1, (r() - 0.5) * 0.08).normalize(), 2.7 * size, 0.15 * size, 4);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; k.tube([V(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34), V(Math.cos(a) * 0.30, 1.15, Math.sin(a) * 0.30), V(Math.cos(a) * 0.40, 1.32, Math.sin(a) * 0.40)], 0.01, 4, IRON); } for (const q of [0.12, 0.62, 1.1]) k.lathe(0, q, 0, [[0.33, 0], [0.345, 0.0], [0.345, 0.035], [0.33, 0.035]], 14, IRON); k.lathe(0, 0, 0, [[0.62, 0.004], [0.62, 0.016], [0.2, 0.016]], 16, S('iron', '#4a4d50')); k.block(-0.36, -0.36, 0.36, 0.36);
  });
}
// Cast fingers on a post: [text, heading], heading 0 pointing to +x.
export function fingerpost(k, x, y, z, arms) {
  k.at(x, y, z, 0, () => { k.lathe(0, 0, 0, [[0.16, 0], [0.16, 0.16], [0.08, 0.26], [0.05, 0.4], [0.045, 2.9], [0.09, 2.95], [0.05, 3.05], [0.09, 3.16], [0, 3.3]], 12, IRON); arms.forEach(([text, a], i) => k.at(0, 2.62 - i * 0.36, 0, a, () => { k.box(0.82, 0, 0, 1.5, 0.27, 0.035, IRON, 0.01); for (const s of [0, Math.PI]) k.at(0.82, 0, 0, s, () => k.sign(0, 0.015, 0.021, 1.46, 0.24, { text, bg: '#ded2b4', ink: '#1c1712', px: 80 })); })); k.block(-0.14, -0.14, 0.14, 0.14); });
}
// A cart-load of anything: boxes scattered in a heap.
export function heap(k, x, y, z, w, d, h, n, seed, s, size = 0.3) { const r = rng(seed); for (let i = 0; i < n; i++) { const a = r() * TAU, q = Math.sqrt(r()), e = size * (0.6 + r() * 0.8); k.at(x + Math.cos(a) * q * w / 2, y + Math.max(0, h * (1 - q) - e * 0.3) * r() ** 0.3, z + Math.sin(a) * q * d / 2, r() * 6, () => k.box(0, 0, 0, e, e * 0.7, e * 0.9, s, e * 0.2)); } }
