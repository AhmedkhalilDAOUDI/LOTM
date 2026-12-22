// Night lighting, solved once at load: a coarse 3D grid holding how much lamplight and open sky reaches every half metre of the city.
// Stone, people, rain and fog all read the same grid, so a lamp lights them alike however many lamps there are.
// VOL covers the city; Low Veil lies under it and is lit by a grid of its own.
export const VOL = { o: [-84, 0, -34], n: [252, 48, 160], s: 0.5 }, VEIL = { o: [164.125, 0, -36], n: [64, 32, 90], s: 0.5 };
// The rooms are small and hold many lamps, so they get a finer grid; they are all under a roof, so no sky is sought.
export const ROOMV = { o: [239, 0, -20], n: [340, 40, 84], s: 0.25, roofed: true };
// The night shelter by itself, solved a second time with its stove alight.
export const STOVE = { o: [286, 0, -11], n: [44, 24, 48], s: 0.25, roofed: true };
const indexer = ({ n }) => (i, j, k) => i + n[0] * (j + n[1] * k);

export function occupancy(solids, carve = () => false, vol = VOL) {
  const { o, n, s } = vol, idx = indexer(vol), g = new Uint8Array(n[0] * n[1] * n[2]);
  for (const [x0, y0, z0, x1, y1, z1] of solids) {
    const r = (a, b, ax) => [Math.max(0, Math.ceil((a - o[ax]) / s - 0.5)), Math.min(n[ax] - 1, Math.floor((b - o[ax]) / s - 0.5))], [i0, i1] = r(x0, x1, 0), [j0, j1] = r(y0, y1, 1), [k0, k1] = r(z0, z1, 2);
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (!carve(o[0] + (i + 0.5) * s, o[1] + (j + 0.5) * s, o[2] + (k + 0.5) * s)) g[idx(i, j, k)] = 1;
  }
  return g;
}

export function bake(solids, lamps, carve, vol = VOL) {
  const { o, n, s } = vol, idx = indexer(vol), N = n[0] * n[1] * n[2], occ = occupancy(solids, carve, vol), rgb = new Float32Array(N * 4), dir = new Float32Array(N * 3);
  const clear = (x, y, z, X, Y, Z) => { const d = Math.hypot(X - x, Y - y, Z - z), m = Math.max(1, Math.ceil(d / (s * 0.8))); for (let q = 1; q < m; q++) { const t = q / m, i = Math.floor((x + (X - x) * t - o[0]) / s), j = Math.floor((y + (Y - y) * t - o[1]) / s), k = Math.floor((z + (Z - z) * t - o[2]) / s); if (i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2]) continue; if (occ[idx(i, j, k)]) return false; } return true; };
  for (const L of lamps) {
    const R = L.range, lo = [L.x, L.y, L.z].map((v, a) => Math.max(0, Math.floor((v - R - o[a]) / s))), hi = [L.x, L.y, L.z].map((v, a) => Math.min(n[a] - 1, Math.ceil((v + R - o[a]) / s)));
    for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) {
      const c = idx(i, j, k); if (occ[c]) continue; const x = o[0] + (i + 0.5) * s, y = o[1] + (j + 0.5) * s, z = o[2] + (k + 0.5) * s, dx = L.x - x, dy = L.y - y, dz = L.z - z, d2 = dx * dx + dy * dy + dz * dz, q = d2 / (R * R); if (q > 1) continue;
      const w = (1 - q * q) ** 2, e = (L.power * w) / (d2 + 0.55); if (e < 0.002 || !clear(x, y, z, L.x, L.y, L.z)) continue;
      const l = Math.sqrt(d2) + 1e-4, m = e * (L.color[0] + L.color[1] + L.color[2]) / 3; for (let a = 0; a < 3; a++) rgb[c * 4 + a] += e * L.color[a]; dir[c * 3] += (dx / l) * m; dir[c * 3 + 1] += (dy / l) * m; dir[c * 3 + 2] += (dz / l) * m;
    }
  }
  // Open sky: short marches towards the upper hemisphere.
  const rays = []; for (let a = 0; a < 8; a++) rays.push([Math.cos(a * 0.785), 0.55, Math.sin(a * 0.785)]); for (let a = 0; a < 4; a++) rays.push([Math.cos(a * 1.571 + 0.4) * 0.45, 1, Math.sin(a * 1.571 + 0.4) * 0.45]); rays.push([0, 1, 0]);
  if (!vol.roofed) for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    const c = idx(i, j, k); if (occ[c]) continue; let open = 0, all = 0;
    for (const [rx, ry, rz] of rays) { all += ry; let x = i, y = j, z = k, ok = true; for (let q = 0; q < 26; q++) { x += rx * 1.3; y += ry * 1.3; z += rz * 1.3; const I = Math.round(x), J = Math.round(y), H = Math.round(z); if (I < 0 || J < 0 || H < 0 || I >= n[0] || J >= n[1] || H >= n[2]) break; if (occ[idx(I, J, H)]) { ok = false; break; } } if (ok) open += ry; }
    rgb[c * 4 + 3] = open / all;
  }
  // Bleed light a cell or two into the masonry so filtered lookups at a wall never read black.
  for (let pass = 0; pass < 2; pass++) { const add = []; for (let k = 1; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const c = idx(i, j, k); if (occ[c] !== 1) continue; const near = [c - 1, c + 1, c - n[0] * n[1], c + n[0] * n[1], c + n[0]].filter((q) => occ[q] !== 1); if (near.length) add.push([c, near]); }
    for (const [c, near] of add) { for (let a = 0; a < 4; a++) rgb[c * 4 + a] = near.reduce((t, q) => t + rgb[q * 4 + a], 0) / near.length; for (let a = 0; a < 3; a++) dir[c * 3 + a] = near.reduce((t, q) => t + dir[q * 3 + a], 0) / near.length; } for (const [c] of add) occ[c] = 2; }
  const d8 = new Uint8Array(N * 4); for (let c = 0; c < N; c++) { const x = dir[c * 3], y = dir[c * 3 + 1], z = dir[c * 3 + 2], l = Math.hypot(x, y, z), m = (rgb[c * 4] + rgb[c * 4 + 1] + rgb[c * 4 + 2]) / 3; d8[c * 4] = l ? 127.5 + (x / l) * 127 : 128; d8[c * 4 + 1] = l ? 127.5 + (y / l) * 127 : 255; d8[c * 4 + 2] = l ? 127.5 + (z / l) * 127 : 128; d8[c * 4 + 3] = m ? Math.min(255, (l / m) * 255) : 0; }
  return { rgb, dir: d8, vol };
}
