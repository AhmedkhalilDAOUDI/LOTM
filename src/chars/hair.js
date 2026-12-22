// Hair and beards. Azimuth 0 = front, + = the character's left; elevation and offset are measured from the skull.
import { V, KIND, TAU, Builder, lerp, smooth, spline, clamp, C } from './build.js';
import { hairChain } from './body.js';
import { STRANDS } from './strands.js';

const taper = (a, b) => (v) => lerp(0.10, 1, smooth(0, 0.18, v)) * lerp(1, b, smooth(a, 1, v));
const blade = (v) => lerp(0.10, 1, smooth(0, 0.18, v)) * Math.pow(1 - Math.pow(v, 7), 0.9); // stays full until the very end
const point = (v) => lerp(0.10, 1, smooth(0, 0.18, v)) * Math.pow(1 - Math.pow(v, 3), 0.85);

export function hair(c, o) {
  const { b, R, HEAD, H } = c, s = c.at, h = c.h, base = { ...c.hair, soft: (v) => 0.5 * smooth(1, 0.4, v) }, comb = (g, n, w, k = {}) => b.comb(g, n, { ...base, width: w, thick: 0.28, n: 20, jitter: 0.004, profile: point, ...k }, R);
  const both = (fn) => { fn(1); fn(-1); }, lift = o.lift ?? 0, mess = o.mess ?? 0, long = o.length ?? 0.30, style = o.style ?? 'short';

  if (style === 'short' || style === 'collar') { // cropped or collar-length back and sides
    const d = style === 'collar' ? 1 : 0, j = 0.005 + mess * 0.01, end = (a, x, z) => (d ? [h(x, -0.088, z), h(x * 1.12, -0.125 - long * 0.12, z - 0.012)] : []);
    comb([
      [s(-92, 32, 0.004), s(-99, 14, 0.013), s(-104, -6, 0.014), s(-110, -24, 0.016), ...end(-110, -0.070, -0.030)],
      [s(-138, 40, 0.006), s(-141, 14, 0.018), s(-143, -10, 0.018), s(-146, -34, 0.018), ...end(-146, -0.054, -0.062)],
      [s(180, 42, 0.006), s(180, 14, 0.020), s(180, -14, 0.019), s(180, -41, 0.019), ...end(180, 0, -0.080)],
      [s(138, 40, 0.006), s(141, 14, 0.018), s(143, -10, 0.018), s(146, -34, 0.018), ...end(146, 0.054, -0.062)],
      [s(92, 32, 0.004), s(99, 14, 0.013), s(104, -6, 0.014), s(110, -24, 0.016), ...end(110, 0.070, -0.030)]], 34, 0.028, { jitter: j });
    comb([[s(-94, 42, 0.004), s(-104, 26, 0.017), s(-114, 8, 0.022), s(-122, -12, 0.024)], [s(180, 46, 0.004), s(177, 26, 0.022), s(174, 4, 0.025), s(177, -22, 0.026)], [s(94, 42, 0.004), s(104, 26, 0.017), s(114, 8, 0.022), s(122, -12, 0.024)]], 22, 0.026, { jitter: j });
    if (!o.bald) comb([[s(-88, 82, 0.012), s(-96, 60, 0.020 + lift), s(-104, 40, 0.022 + lift), s(-108, 22, 0.018)], [s(180, 84, 0.012), s(180, 62, 0.023 + lift), s(180, 42, 0.025 + lift), s(180, 24, 0.021)], [s(88, 82, 0.012), s(96, 60, 0.020 + lift), s(104, 40, 0.022 + lift), s(108, 22, 0.018)]], 24, 0.034, { jitter: j });
    if (!o.bald) b.ellipsoid(s(0, 90, 0.009), V(0.013, 0.006, 0.013), { nu: 14, nv: 8, kind: KIND.hair, rough: 0.6, color: c.hair.root, weight: HEAD, ext: () => V(0, 0, 1) }); // closes the ring the crown locks leave
    both((m) => comb([[s(m * 60, 38, 0.004), s(m * 70, 25, 0.013), s(m * 79, 9, 0.012), s(m * 84, d ? -26 : -12, 0.010)], [s(m * 80, 36, 0.004), s(m * 86, 24, 0.014), s(m * 90, 12, 0.015), s(m * 97, d ? -28 : 0, 0.016)]], 6, 0.022));
  } else { // long hair: combed from the crown to the nape, then loose, bobbed or pinned up
    const up = style === 'bun', bob = style === 'bob', y1 = up ? 0 : bob ? -0.092 : -0.110, flick = bob ? 0.012 + mess * 0.012 : 0;
    const chains = [], fall = [];
    if (!up && !bob) for (const [i, x] of [-0.052, 0, 0.052].entries()) { const pts = [h(x, -0.075, -0.070), h(x * 1.15, -0.150, -0.104), h(x * 1.35, -0.110 - long * 0.42, -0.120), h(x * 1.45, -0.110 - long * 0.72, -0.120), h(x * 1.4, -0.110 - long, -0.112)]; chains.push(hairChain(b, `hair${i}`, pts, { stiffness: 1.0, gravity: 0.35, radius: 0.012, drag: 0.3 })); fall.push(x); }
    const wt = !chains.length ? HEAD : (p) => { const t = clamp((p.x / 0.066 + 1), 0, 2), i = Math.min(Math.floor(t), 1); return Builder.blend([[HEAD, 1]], Builder.blend(chains[i](p), chains[i + 1](p), t - i), smooth(-0.070, -0.135, p.y - H.y)); };
    const tail = (az) => { // where a lock leaving the skull at this azimuth ends up
      const a = (az * Math.PI) / 180, x = Math.sin(a), z = Math.cos(a);
      if (up) return [s(180 + (az - 180) * 0.35, 4, 0.016), s(180 + (az - 180) * 0.12, 6, 0.014)];
      if (bob) return [h(x * 0.082, -0.070, z * 0.086 - 0.012), h(x * (0.086 + flick * 0.6), y1, z * (0.092 + flick * 0.6) - 0.012), h(x * (0.082 + flick * 2), y1 - 0.020 - 0.014 * R(), z * (0.088 + flick * 2) - 0.012)];
      return [h(x * 0.075, -0.080, z * 0.076 - 0.014), h(x * 0.082, -0.150, Math.min(z * 0.085, -0.02) - 0.040), h(x * 0.088, -0.110 - long * 0.45, -0.118), h(x * 0.080, -0.110 - long * 0.75, -0.120), h(x * 0.064 + 0.012 * Math.sin(az), -0.110 - long * (0.94 + 0.12 * R()), -0.112)];
    };
    const ring = [72, 96, 118, 140, 160, 180, 200, 220, 242, 264, 288], low = (az) => (up ? [] : [s(az, -12, 0.017), s(az, -30, 0.015)]);
    const root = s((o.front === 'sweep' ? (o.part ?? 1) * 20 : 0), 60, 0.006), over = (az) => { const e = s(az, 60, 0.021 + lift), p = root.clone().lerp(e, 0.5).sub(c.head.center); return p.setLength((root.distanceTo(c.head.center) + e.distanceTo(c.head.center)) / 2 + 0.008).add(c.head.center); };
    comb(ring.map((az) => [root, over(az), s(az, 60, 0.021 + lift), s(az, 36, 0.024 + lift * 0.7), s(az, 12, 0.021), ...low(az), ...tail(az)]), up ? 34 : 46, up ? 0.046 : 0.044, { n: up ? 22 : 34, thick: 0.22, jitter: 0.004 + mess * 0.007, vary: 0.25 + mess * 0.5, profile: up ? taper(0.6, 0.35) : blade, weight: wt });
    if (up) { // low hair swept up into the knot
      comb([[s(96, 8, 0.006), s(122, 2, 0.013), s(150, 0, 0.015), s(174, 4, 0.014)], [s(118, -22, 0.004), s(136, -16, 0.012), s(158, -8, 0.015), s(176, 0, 0.014)], [s(172, -40, 0.004), s(176, -28, 0.013), s(178, -12, 0.015), s(180, 2, 0.014)], [s(242, -22, 0.004), s(224, -16, 0.012), s(202, -8, 0.015), s(184, 0, 0.014)], [s(264, 8, 0.006), s(238, 2, 0.013), s(210, 0, 0.015), s(186, 4, 0.014)]], 22, 0.036, { profile: taper(0.6, 0.5) });
      const p = s(180, o.knot ?? 8, 0.036), r = o.size ?? 0.030; b.ellipsoid(p, V(r * 0.95, r * 0.92, r * 0.8), { nu: 18, nv: 12, kind: KIND.hair, rough: 0.6, color: c.hair.root, weight: HEAD, ext: () => V(0, 1, 0) });
      for (let i = 0; i < 9; i++) { const t0 = i * 0.7, k = i % 3; b.lock((t) => { const a = t0 + t * 4.2, q = r * (0.98 - 0.22 * k * (1 - 0.3 * t)); return p.clone().add(V(Math.cos(a) * q, Math.sin(a) * q, -r * (0.10 + 0.30 * k) - 0.004 * Math.sin(a * 2))); }, { ...base, center: p, width: 0.022, thick: 0.45, n: 26, hug: 0.05, seed: i * 9, profile: (v) => Math.pow(Math.sin(Math.PI * clamp(v, 0.03, 0.97)), 0.4) }); }
    }
    if (o.ribbon) c.ribbon = s(180, 30, 0.036);
  }

  const f = o.front ?? 'uneven', fw = o.frontLift ?? 0;
  if (f === 'uneven' || f === 'side') { // short fringe falling across the brow
    const m = o.part ?? 1, drop = o.drop ?? 0, T = 0.023 + lift; // every lock starts at the crown, so the top reads as one mass
    if (o.bald) return;
    comb([[s(-88, 72, 0.012), s(-84, 56, T), s(-80, 36, 0.020), s(-81, 14, 0.013)], [s(-60, 80, 0.012), s(-52, 62, T + fw * 0.5), s(-56, 40, 0.021), s(-62, 14, 0.015)], [s(0, 84, 0.012), s(m * -8, 66, T + fw), s(m * -16, 44, 0.023), s(m * -24, 18, 0.018)], [s(60, 80, 0.012), s(52, 62, T + fw * 0.5), s(56, 40, 0.021), s(62, 14, 0.015)], [s(88, 72, 0.012), s(84, 56, T), s(80, 36, 0.020), s(81, 14, 0.013)]], 24, 0.036, { n: 22, thick: 0.24, jitter: 0.004 + mess * 0.006 });
    comb([[s(m * 10, 80, 0.012), s(m * 0, 62, T + fw), s(m * -14, 38, 0.024), s(m * -26, 9 - drop, 0.016)], [s(m * 4, 80, 0.012), s(m * -20, 60, T + fw), s(m * -38, 36, 0.023), s(m * -49, 2 - drop, 0.015)], [s(m * -30, 78, 0.012), s(m * -46, 56, T), s(m * -58, 32, 0.020), s(m * -67, -6, 0.014)]], 13, 0.030, { n: 22, jitter: 0.004 + mess * 0.008 });
    comb([[s(m * 12, 80, 0.012), s(m * 20, 62, T + fw), s(m * 28, 38, 0.023), s(m * 35, 11 - drop, 0.017)], [s(m * 30, 78, 0.012), s(m * 42, 56, T), s(m * 54, 32, 0.020), s(m * 61, -3, 0.014)]], 8, 0.029, { n: 22, jitter: 0.004 + mess * 0.008 });
    if (f === 'uneven') for (const [a, tip, e, w] of [[5, -5, 13, 0.024], [13, 5, 18, 0.017], [-15, -28, 5, 0.026], [21, 13, 9, 0.028], [29, 33, 14, 0.018]]) b.lock([s(m * a * 0.6, 74, 0.014), s(m * a * 0.9, 54, T + fw + 0.001), s(m * a, 31, 0.0245), s(m * tip, e - drop, 0.018)], { ...base, width: w, thick: 0.34, n: 20, seed: a, profile: point });
  } else if (f === 'back') { // brushed straight back from the hairline
    const az = [-78, -56, -34, -14, 0, 14, 34, 56, 78]; comb(az.map((a) => { const e = lerp(29, 14, Math.abs(a) / 90) + (c.line ?? 0) * Math.cos((a * Math.PI) / 180); return [s(a, e - 2, -0.002), s(a, e + 8, 0.009 + fw), s(a * 1.02, Math.min(e + 26, 72), 0.015 + fw + lift * 0.5), s(a * 1.05, 80, 0.019 + lift), s(180 - a * 0.9, 72, 0.020 + lift), s(180 - a * 0.8, 40, 0.022 + lift)]; }), 30, 0.036, { n: 26, jitter: 0.003 + mess * 0.012, thick: 0.2, profile: (v) => lerp(0.75, 1, smooth(0, 0.2, v)) * taper(0.7, 0.5)(Math.max(v, 0.2)) });
    both((m) => comb([[s(m * 74, 12, -0.001), s(m * 84, 14, 0.012), s(m * 100, 8, 0.017), s(m * 122, -8, 0.018)], [s(m * 76, 28, -0.001), s(m * 88, 30, 0.016), s(m * 106, 24, 0.021), s(m * 128, 8, 0.021)]], 5, 0.026));
  } else if (f === 'curtain' || f === 'sweep') { // parted, framing the face; `sweep` puts the part to one side
    const p = f === 'sweep' ? (o.part ?? 1) * 20 : 3, len = o.frame ?? 0.10, end = (m) => [h(m * 0.079, -0.072, 0.026), h(m * (0.084 + mess * 0.02), -0.072 - len, 0.022 + len * 0.15)], tuck = o.tuck;
    both((m) => {
      const a = (x) => p + (m * x - p) * 1, wide = m * p > 0 ? 0.8 : 1.12;
      const guides = tuck || o.style === 'bun'
        ? [[s(p, 42, 0.004), s(a(m * m * 15), 36, 0.014 + fw), s(m * 34 * wide, 24, 0.017), s(m * 56, 9, 0.015), s(m * 84, 8, 0.015), s(m * 118, 0, 0.016), s(m * 150, 2, 0.016)], [s(p, 50, 0.004), s(m * 24 * wide, 50, 0.018 + fw), s(m * 52, 40, 0.021), s(m * 76, 25, 0.019), s(m * 100, 14, 0.019), s(m * 130, 6, 0.018), s(m * 156, 5, 0.017)], [s(p, 62, 0.004), s(m * 40, 66, 0.021 + lift), s(m * 74, 52, 0.024 + lift), s(m * 100, 34, 0.022), s(m * 122, 20, 0.020), s(m * 144, 10, 0.018), s(m * 162, 7, 0.017)]]
        : [[s(p, 41, 0.004), s(m * 15 * wide, 34, 0.014 + fw), s(m * 31, 20, 0.017), s(m * 42, 3, 0.017), s(m * 50, -16, 0.016), s(m * 60, -34, 0.015), ...end(m)], [s(p, 49, 0.004), s(m * 26 * wide, 47, 0.019 + fw), s(m * 48, 34, 0.021), s(m * 62, 12, 0.020), s(m * 72, -10, 0.018), s(m * 80, -32, 0.016), ...end(m)], [s(p, 62, 0.004), s(m * 40, 64, 0.022 + lift), s(m * 70, 46, 0.024 + lift), s(m * 88, 20, 0.021), s(m * 96, -8, 0.018), s(m * 100, -30, 0.016), h(m * 0.080, -0.078, 0.002), h(m * (0.084 + mess * 0.02), -0.076 - len, 0.004)]];
      comb(guides, 12, 0.036, { n: 30, jitter: 0.003 + mess * 0.012, profile: tuck || o.style === 'bun' ? taper(0.6, 0.5) : blade });
      if (tuck || o.loose) b.lock([s(p + m * 2, 41, 0.005), s(m * 24, 29, 0.018), s(m * 38, 10, 0.020), s(m * 47, -8, 0.018), s(m * 56, -26, 0.014), h(m * 0.072, -0.072, 0.028), h(m * 0.066, -0.104, 0.030)], { ...base, width: 0.018, thick: 0.35, n: 26, profile: point, seed: 5 + m });
    });
  } else if (f === 'blunt') { // straight fringe above the eyes
    comb([-66, -44, -22, 0, 22, 44, 66].map((a) => [s(a * 0.4, 66, 0.004), s(a * 0.75, 50, 0.021 + fw), s(a, 29, 0.022), s(a, 9 - Math.abs(a) * 0.12, 0.016)]), 19, 0.030, { jitter: 0.003 + mess * 0.012, vary: 0.4, profile: taper(0.75, 0.45) });
    both((m) => comb([[s(m * 58, 40, 0.004), s(m * 66, 20, 0.019), s(m * 70, -10, 0.017), s(m * 74, -34, 0.015), h(m * 0.076, -0.078, 0.030), h(m * (0.080 + mess * 0.02), -0.078 - (o.frame ?? 0.02), 0.030)], [s(m * 70, 62, 0.004), s(m * 82, 34, 0.022), s(m * 90, 0, 0.019), s(m * 96, -30, 0.016), h(m * 0.080, -0.078, 0.004), h(m * (0.084 + mess * 0.02), -0.080 - (o.frame ?? 0.02), 0.002)]], 7, 0.030, { n: 26 }));
  }
}

// Fine locks lie over the sculpted hair and move with whatever part of it is nearest. Call last, once the figure has its final size.
export function fineLocks(b, id, head, [color, root, tip]) {
  const strands = STRANDS[id]; if (!strands) return; b.overlay = b.pos.length / 3;
  const H = V(...head), center = H.clone().add(V(0, 0.018, -0.006)), tones = [[color, root, tip], ['#' + C(color).clone().multiplyScalar(1.3).getHexString(), color, tip], [color, color, color]];
  const near = []; for (let i = 0; i < b.pos.length / 3; i += 3) if (b.mat[i * 4] === KIND.hair) near.push(i); const P = b.pos.slice(), si = b.si.slice(), sw = b.sw.slice();
  const follow = () => { const seen = new Map(); return (p, u, v) => { if (!seen.has(v)) { let best = 0, low = 1e9; for (const i of near) { const d = (P[i * 3] - p.x) ** 2 + (P[i * 3 + 1] - p.y) ** 2 + (P[i * 3 + 2] - p.z) ** 2; if (d < low) { low = d; best = i; } } seen.set(v, [0, 1, 2, 3].map((k) => [si[best * 4 + k], sw[best * 4 + k]]).filter((x) => x[1] > 0)); } return seen.get(v); }; };
  for (const [part, w, thick, n, out] of [['head', 0.0034, 0.5, 14, 0], ['lip', 0.0015, 0.7, 8, 0.0004], ['beard', 0.0020, 0.6, 8, 0]]) (strands[part] ?? []).forEach((a, i) => {
    const pts = []; for (let k = 0; k < a.length; k += 3) { const p = V(a[k], a[k + 1], a[k + 2]).multiplyScalar(1e-4).add(H); p.addScaledVector(p.clone().sub(center).normalize(), out); pts.push(p); }
    const tone = part !== 'head' ? [tones[0][0], tones[0][1], tones[0][0]] : tones[i % tones.length]; b.lock(pts, { center, color: tone[0], root: tone[1], tip: tone[2], width: w * (0.75 + ((i * 0.618) % 1) * 0.5), thick, n, seed: i * 3.7, profile: point, weight: follow() });
  });
}

export function beard(c, o) {
  const { b, R } = c, s = c.at, base = { ...c.hair, ...(o.color && { color: o.color, root: o.color, tip: o.color }), thick: 0.34, n: 14, jitter: 0.003, profile: point }, kind = o.kind ?? 'full', L = o.length ?? 0.012, comb = (g, n, w) => b.comb(g, n, { ...base, width: w }, R);
  if (kind === 'full') for (const m of [-1, 1]) {
    comb([[s(m * 1, -50, 0.001), s(m * 2, -56, 0.008), s(m * 3, -64, 0.011 + L)], [s(m * 24, -50, 0.001), s(m * 24, -56, 0.009), s(m * 20, -66, 0.010 + L)], [s(m * 44, -38, 0.001), s(m * 42, -50, 0.009), s(m * 36, -62, 0.010 + L * 0.8)], [s(m * 66, -18, 0.001), s(m * 62, -34, 0.009), s(m * 56, -52, 0.010 + L * 0.5)], [s(m * 80, 6, 0.002), s(m * 77, -14, 0.009), s(m * 72, -36, 0.010)]], 20, 0.020);
    comb([[s(m * 14, -49, 0.001), s(m * 16, -57, 0.012), s(m * 14, -68, 0.014 + L)], [s(m * 58, -30, 0.001), s(m * 52, -46, 0.012), s(m * 46, -60, 0.012 + L * 0.6)]], 8, 0.018);
  }
  if (kind === 'full' || kind === 'moustache' || kind === 'handlebar') for (const m of [-1, 1]) comb(kind === 'handlebar' ? [[s(m * 1, -38.5, 0.003), s(m * 10, -40, 0.009), s(m * 22, -43, 0.009), s(m * 33, -38, 0.013)], [s(m * 1, -41, 0.003), s(m * 10, -42.5, 0.009), s(m * 21, -44.5, 0.009), s(m * 30, -41, 0.012)]] : [[s(m * 1, -38.5, 0.002), s(m * 9, -40, 0.008), s(m * 18, -43.5, 0.008), s(m * 25, -48, 0.005)], [s(m * 1, -41, 0.002), s(m * 8, -42.5, 0.008), s(m * 15, -45, 0.008), s(m * 20, -48, 0.005)]], 4, 0.011);
  if (kind === 'sideburns' || o.sideburns) for (const m of [-1, 1]) comb([[s(m * 70, 10, 0.002), s(m * 72, -8, 0.010), s(m * 66, -28, 0.010)], [s(m * 80, 10, 0.002), s(m * 80, -10, 0.012), s(m * 74, -32, 0.012)]], 6, 0.019);
}
