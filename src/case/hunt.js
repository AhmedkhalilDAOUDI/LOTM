// The Estates' agent: comes down the landing once the edition is sealed, and walks the lane looking for whoever carries it.
const R = 9.5, WIDE = 0.95, CATCH = 0.85;
// Where they go, which way they turn when they get there, and for how long.
const ROUND = [[180, -7.9, -Math.PI / 2, 1.7], [180, -10, Math.PI / 2, 1.7], [180, -17.4, Math.PI, 2.4], [180, -10, Math.PI / 2, 1.2], [180, -7.9, -Math.PI / 2, 1.2], [180, 0.9, Math.PI, 2.0]];
const bend = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
// Whether anything taller than a counter stands between two people.
export function sightline(solids) { const w = solids.filter((s) => s[0] > 160 && s[1] < 1.7 && s[4] > 1.7); return (ax, az, bx, bz) => !w.some((s) => { let t0 = 0, t1 = 1; for (const [a, d, lo, hi] of [[ax, bx - ax, s[0], s[3]], [az, bz - az, s[2], s[5]]]) { if (Math.abs(d) < 1e-9) { if (a < lo || a > hi) return false; } else { const p = (lo - a) / d, q = (hi - a) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } } return t0 < t1; }); }
export function createHunt(clear) {
  const h = { x: 180, z: 0.9, yaw: Math.PI, speed: 0, alert: 0, mode: 'wait', caught: false, leg: 0, wait: 7, lost: 0, trail: [] };
  const go = (x, z, v, dt) => { const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz); h.yaw += bend(h.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 7); h.speed = v; const m = Math.min(d, v * dt); if (d > 1e-6) { h.x += (dx / d) * m; h.z += (dz / d) * m; } return d - m < 0.05; };
  // `you` is { x, z, speed, sense }: where the carrier is, how fast they move, and whether spirit vision is open.
  h.step = (dt, you) => {
    const dx = you.x - h.x, dz = you.z - h.z, d = Math.hypot(dx, dz), open = clear(h.x, h.z, you.x, you.z), seen = open && d < R && (d < 1.5 || Math.abs(bend(h.yaw, Math.atan2(dx, dz))) < WIDE), heard = you.speed > 2.4 && d < 5.5; h.speed = 0;
    if (h.mode === 'chase') {
      const t = h.trail; if (!t.length || Math.hypot(t.at(-1)[0] - you.x, t.at(-1)[1] - you.z) > 0.3) t.push([you.x, you.z]); if (t.length > 200) t.shift(); h.lost = seen ? 0 : h.lost + dt;
      if (open) { go(you.x, you.z, 3.2, dt); t.length = 0; } else if (h.lost < 2.6) { while (t.length > 1 && clear(h.x, h.z, ...t[1])) t.shift(); if (t.length && go(...t[0], 3.2, dt)) t.shift(); } else { h.mode = 'return'; h.alert = 0.45; }
      if (open && Math.hypot(you.x - h.x, you.z - h.z) < CATCH) h.caught = true; return h;
    }
    h.alert = Math.max(0, Math.min(1, h.alert + dt * (seen ? 0.55 + 1.3 * (1 - d / R) : heard ? 0.3 : you.sense && d < 8 ? 0.2 : -0.16))); if (h.alert >= 1) { h.mode = 'chase'; h.lost = 0; h.trail = [[you.x, you.z]]; return h; }
    if (h.mode === 'return') { // back to the lane the way they left it, through the nearest doorway
      const door = h.x < 178.2 ? [180, -8] : h.x > 181.8 && h.z > -14 ? [180, -10] : [180, h.z], at = h.x < 178.2 || h.x > 181.8 ? go(h.x < 178.2 ? 177.2 : 182.9, door[1], 1.4, dt) || (Math.abs(h.z - door[1]) < 0.1 && go(...door, 1.4, dt)) : go(180, h.z, 1.4, dt); if (at && Math.abs(h.x - 180) < 0.1) { h.mode = 'walk'; let best = 0; ROUND.forEach((p, i) => { if (Math.abs(p[1] - h.z) < Math.abs(ROUND[best][1] - h.z)) best = i; }); h.leg = best; h.wait = 0; } return h;
    }
    if (h.wait > 0) { h.wait -= dt; const p = ROUND[(h.leg + ROUND.length - 1) % ROUND.length]; h.yaw += bend(h.yaw, heard ? Math.atan2(dx, dz) : h.mode === 'wait' ? Math.PI : p[2]) * Math.min(1, dt * 4); return h; }
    h.mode = 'walk'; const p = ROUND[h.leg]; if (go(p[0], p[1], 1.3, dt)) { h.wait = p[3]; h.leg = (h.leg + 1) % ROUND.length; } return h;
  };
  return h;
}
