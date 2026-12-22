import { V, C, KIND, TAU, Builder, clamp, lerp, smooth, table, mix, rng, spline } from './build.js';
import { FEMALE, buildHead, buildNeck } from './head.js';
import { FEMALE_FRAME as F, skeleton, buildHand, buildBoot, shell, sleeve, stud, bow, cord, skirtBones, hairChain } from './body.js';
import { fineLocks } from './hair.js';

const INK = '#36353d', PLUM = '#454155', BLOUSE = '#453f55', LILAC = '#7b6a9f', LILAC_DK = '#54457a', LILAC_LT = '#9484bd', CORD = '#8d7cba', GOLD = '#b99a5e';

export const look = {
  skin: '#fae8df', skinShade: '#c8918c', scalp: '#292437', cap: 0.0085, hairline: (a) => (a < 50 ? lerp(32, 27, a / 50) : a < 82 ? lerp(27, 2, smooth(50, 82, a)) : a < 105 ? 2 : lerp(2, -52, smooth(105, 140, a))),
  eye: [0.0312, -0.0010, 0.0165, 0], lid: [0.0088, 0.0076, 0.0016, 0.72], iris: [0.0100, 0.0114, 0.30, 1.9], irisDark: '#2c1766', irisLight: '#7a55d2', lash: '#17111f',
  brow: [0.0315, 0.0172, 0.0158, 0.0027], browColor: '#3f3858', mouth: [0, -0.0540, 0.0165, -0.0335], lip: '#d8898a', blush: [0.036, -0.0215, 0.60],
};

const HAIR = { color: '#3b3450', root: '#292437', tip: '#4d4467' };

export function build(q = 1, fine = true) {
  const b = Object.assign(new Builder(q), { fine }), R = rng(11), rig = skeleton(b, F), H = V(...F.H), HEAD = b.index.head;
  const torsoT = table([[1.195, 0.092, 0.074, 0.070], [1.225, 0.088, 0.072, 0.068], [1.265, 0.096, 0.088, 0.068], [1.305, 0.107, 0.107, 0.071], [1.340, 0.114, 0.108, 0.075], [1.375, 0.121, 0.090, 0.077], [1.402, 0.114, 0.068, 0.070], [1.424, 0.078, 0.050, 0.058], [1.440, 0.049, 0.042, 0.052], [1.455, 0.040, 0.038, 0.045], [1.482, 0.0375, 0.037, 0.042]]);
  const T0 = shell((y) => { const r = torsoT(y); return [r[0], r[1], r[2], lerp(0, -0.012, smooth(1.38, 1.47, y))]; }, 2.2);
  const bust = (phi, y) => { const a = Math.abs(phi); return 0.010 * Math.exp(-(((a - 0.52) / 0.36) ** 2) - (((y - 1.318) / 0.034) ** 2)) - 0.006 * Math.exp(-((a / 0.22) ** 2) - (((y - 1.322) / 0.03) ** 2)); };
  const T = (phi, y, off = 0) => T0(phi, y, off + bust(phi, y));
  const wT = rig.shoulder, wrapPhi = (u) => (u - 0.5) * TAU;

  // Skirt: a smooth bell whose folds deepen toward the hem.
  const skirtT = table([[0.055, 0.284, 0.262, 0.312], [0.30, 0.258, 0.226, 0.276], [0.50, 0.234, 0.194, 0.240], [0.70, 0.210, 0.164, 0.204], [0.85, 0.190, 0.142, 0.176], [0.95, 0.170, 0.122, 0.154], [1.05, 0.146, 0.104, 0.130], [1.14, 0.112, 0.086, 0.096], [1.20, 0.092, 0.075, 0.072], [1.235, 0.088, 0.072, 0.068]]);
  const fold = (phi, y) => { const k = Math.pow(clamp((1.16 - y) / 1.1), 1.25); return k * (0.0125 * Math.cos(9 * phi + 0.6) + 0.0075 * Math.cos(14 * phi + 2.1 - y) + 0.004 * Math.cos(23 * phi)); };
  const S0 = shell(skirtT, 2.05), S = (phi, y, off = 0) => S0(phi, y, off + fold(phi, y));
  const wS = skirtBones(b, S0, [1.02, 0.78, 0.53, 0.28, 0.055], 12, F);

  // --- underskirt with piping
  b.grid(132, 52, (u, v) => S(wrapPhi(u), lerp(1.232, 0.055, v)), { wrap: true, color: (u, v, p) => mix(PLUM, '#353244', 0.5 + 0.5 * Math.cos(9 * wrapPhi(u) + 3.7) * smooth(0.9, 0.2, p.y)), rough: 0.82, weight: wS });
  b.grid(132, 3, (u, v) => S(wrapPhi(u), lerp(0.055, 0.075, v), -0.006 * Math.sin(Math.PI * v) - 0.004 * v), { wrap: true, color: PLUM, weight: wS });
  for (const [y, c] of [[0.142, '#7c6676'], [0.083, '#7c6676']]) cord(b, (k) => S(k * TAU, y + 0.004 * Math.sin(k * TAU * 3), 0.0015), () => true, 0.0011, { color: c, weight: wS });
  for (const a of [-2.7, -1.75, -0.93, 0.62, 1.05, 2.1]) cord(b, (k) => S(a + 0.03 * k, lerp(1.0, 0.058, k), 0.0012), () => true, 0.0009, { color: '#8f8792', weight: wS });

  // --- asymmetric overskirt: diagonal scalloped hem climbing to her right hip
  const A0 = -1.5, A1 = A0 + TAU, ties = [[-1.5, 0.900], [-0.64, 0.650], [-0.08, 0.365], [0.47, 0.182], [1.22, 0.128], [2.2, 0.118], [3.1, 0.150], [3.85, 0.330], [4.35, 0.600], [A1, 0.900]];
  const hemLine = table(ties), seg = (a) => { let i = 0; while (i < ties.length - 2 && a > ties[i + 1][0]) i++; return Math.sin(Math.PI * clamp((a - ties[i][0]) / (ties[i + 1][0] - ties[i][0]))); };
  const hemY = (a) => Math.max(hemLine(a)[0] - 0.050 * Math.pow(seg(a), 0.8), 0.078), O = (a, y, off = 0) => S(a, y, 0.0075 + off);
  const lift = (a, y) => 0.013 * Math.exp(-Math.max(y - hemY(a), 0) / 0.05) * seg(a);
  const band = (a) => 0.010 + 0.105 * Math.pow(seg(a), 0.9);
  const skirtShade = (a, y) => mix(INK, '#45434d', 0.45 + 0.45 * Math.cos(9 * a + 0.6) * smooth(1.1, 0.4, y));
  b.grid(168, 58, (u, v) => { const a = lerp(A0, A1, u), y = lerp(1.232, hemY(a), Math.pow(v, 0.92)); return O(a, y, lift(a, y)); }, {
    center: V(0, 0.6, 0), rough: 0.84, weight: wS,
    color: (u, v, p) => { const a = lerp(A0, A1, u), d = p.y - hemY(a), k = band(a); return d < k ? mix(LILAC, LILAC_DK, d / k) : skirtShade(a, p.y); },
  });
  b.grid(168, 5, (u, v) => { const a = lerp(A0, A1, u), y = hemY(a) + 0.055 * v; return O(a, y, lift(a, y) - 0.0045 - 0.003 * v); }, { center: V(0, 0.6, 0), color: LILAC_DK, weight: wS, rough: 0.7 }); // lining
  cord(b, (k) => { const a = lerp(A0, A1, k); return O(a, hemY(a), lift(a, hemY(a))); }, () => true, 0.0042, { color: LILAC, weight: wS });
  for (let i = 0; i < ties.length - 1; i++) cord(b, (k) => { const a = lerp(ties[i][0], ties[i + 1][0], k), y = hemY(a) + band(a); return O(a, y, lift(a, y) + 0.001); }, () => true, 0.0026, { color: CORD, weight: wS });
  // lattice: two families of cords with an oval stud at each crossing
  const inside = (a, y) => a > A0 + 0.02 && a < A1 - 0.02 && y > hemY(a) + band(a) - 0.004 && y < 1.222;
  const P0 = [-0.27, 0.958], node = (m, n) => [P0[0] + 0.47 * m - 0.13 * n, P0[1] - 0.094 * m - 0.163 * n], unwrap = (a) => a;
  const line = (fn, r) => cord(b, (k) => { const [a, y] = fn(k); return O(a, y, 0.0016); }, (k) => inside(...fn(k)), r, { color: CORD, weight: wS });
  for (let n = -14; n <= 6; n++) line((k) => node(lerp(-5, 14, k), n), 0.0017);
  for (let m = -5; m <= 14; m++) line((k) => node(m, lerp(-14, 7, k)), 0.0017);
  for (let n = -14; n <= 6; n++) for (let m = -5; m <= 14; m++) {
    const [a, y] = node(m, n); if (!inside(a, y)) continue;
    const p = O(a, y), nr = O(a, y, 0.01).sub(p); stud(b, p, nr, lerp(0.0062, 0.0092, smooth(1.2, 0.5, y)), { tall: lerp(1.05, 1.5, smooth(1.1, 0.6, y)), color: GOLD, weight: wS, metal: 0.55, rough: 0.45 });
  }
  for (const [a, y] of ties.slice(0, 9)) {
    const p = O(a, y, 0.006), nr = O(a, y, 0.02).sub(p), al = O(a + 0.1, hemLine(Math.min(a + 0.1, A1))[0]).sub(O(a - 0.1, hemLine(Math.max(a - 0.1, A0))[0]));
    bow(b, p, nr, al, 0.046, { color: '#a08a60', dark: '#6b5a3c', knot: '#c9ad74', weight: wS });
  }

  // --- blouse, collar and lilac bodice
  b.grid(72, 44, (u, v) => T(wrapPhi(u), lerp(1.480, 1.215, v)), { wrap: true, color: (u, v, p) => mix(BLOUSE, '#373246', smooth(1.42, 1.30, p.y) * 0.6), rough: 0.78, weight: wT });
  b.grid(40, 6, (u, v) => T(wrapPhi(u), lerp(1.484, 1.446, v), 0.0022 + 0.001 * Math.sin(Math.PI * v)), { wrap: true, color: '#5b5169', rough: 0.7, weight: rig.torso });
  b.tube((k) => T(k * TAU, 1.4845, 0.0022), 0.0017, { n: 48, sides: 6, kind: KIND.hard, rough: 0.35, metal: 0.8, color: GOLD, weight: rig.torso });
  const vEdge = table([[1.235, 0.13], [1.27, 0.24], [1.31, 0.37], [1.35, 0.52], [1.385, 0.70], [1.405, 0.92]]), topY = (u) => 1.405 - 0.030 * smooth(0.25, 0.75, u) + 0.018 * smooth(0.8, 1, u);
  b.mirror(() => {
    b.grid(52, 40, (u, v) => {
      const y = lerp(topY(u), 1.226, v), e = vEdge(y)[0], phi = lerp(e, Math.PI, u), gather = Math.atan2(y - 1.225, phi - 0.05);
      const pleat = Math.sin(gather * 19) * 0.0032 * smooth(1.36, 1.25, y) * smooth(2.0, 0.6, phi), roll = 0.0065 * Math.exp(-u / 0.035) - 0.004 * Math.exp(-u / 0.008);
      return T(phi, y, 0.0068 + pleat + roll + 0.004 * Math.exp(-(((phi - 0.62) / 0.4) ** 2) - (((y - 1.31) / 0.04) ** 2)));
    }, {
      center: V(0.02, 1.3, 0), rough: 0.62, weight: wT,
      color: (u, v, p) => { const y = p.y, phi = Math.abs(Math.atan2(p.x, p.z)), g = Math.sin(Math.atan2(y - 1.225, phi - 0.05) * 19) * smooth(1.36, 1.25, y); return mix(LILAC, LILAC_DK, 0.25 + 0.30 * -g + 0.5 * smooth(1.33, 1.24, y) * smooth(0.8, 0.2, phi)).lerp(C(LILAC_LT), 0.35 * smooth(1.34, 1.40, y)); },
    });
    // pointed shoulder flare rising off the strap
    const ridge = spline([V(0.060, 1.352, 0.094), V(0.084, 1.394, 0.064), V(0.102, 1.426, 0.032), V(0.118, 1.448, 0.008), V(0.140, 1.460, -0.008)]);
    b.grid(16, 26, (u, v) => {
      const c = ridge(v), a = lerp(-1, 1, u), w = 0.030 * Math.pow(1 - v, 0.6) * smooth(-0.2, 0.25, v);
      return c.add(V(a * w * 0.75, -Math.abs(a) * w * 0.35 - (a > 0 ? a * w * 0.7 : 0), -a * w * 0.9)).add(V(0, 0.004 * (1 - a * a), 0));
    }, { facing: V(0.2, 0.9, 0.5), rough: 0.6, color: (u, v) => mix(LILAC, LILAC_LT, 0.35 + 0.5 * v), weight: wT });
  });
  b.grid(64, 10, (u, v) => { const phi = wrapPhi(u), y = lerp(1.246, 1.205, v) - 0.004 * Math.cos(phi); return T(phi, clamp(y, 1.2, 1.3), 0.0105 + 0.0028 * Math.sin(v * Math.PI) + 0.0014 * Math.sin(v * 15 + phi * 2)); }, { wrap: true, color: (u, v) => mix(LILAC, LILAC_DK, 0.35 + 0.3 * Math.sin(v * 15 + wrapPhi(u) * 2)), rough: 0.6, weight: rig.torso });
  for (const y of [1.284, 1.260, 1.236]) { // three frog clasps
    const p = T(0, y, 0.016), g = { color: GOLD, kind: KIND.hard, rough: 0.36, metal: 0.75, weight: rig.torso };
    for (const s of [-1, 1]) for (const k of [1, 0.62]) b.tube((t) => { const a = t * TAU, r = 0.5 - 0.5 * Math.cos(a); return p.clone().add(V(s * (0.004 + 0.021 * k * r), 0.0072 * k * Math.sin(a) * (0.35 + 0.65 * r), -0.003 * r)); }, 0.0013, { n: 26, sides: 5, ...g });
    b.ellipsoid(p.clone().add(V(0, 0, 0.002)), { x: 0.0048, y: 0.0048, z: 0.0032 }, { nu: 12, nv: 8, ...g });
  }

  // --- sleeves: gathered puff with studs, then a fitted forearm
  b.mirror(() => {
    const puff = table([[0, 0.004], [0.03, 0.030], [0.09, 0.046], [0.22, 0.054], [0.45, 0.058], [0.68, 0.062], [0.84, 0.058], [0.95, 0.045], [1, 0.036]]);
    const at = sleeve(b, F, (v, a) => puff(v)[0] + 0.0042 * Math.sin(a * 9 + v * 2) * (smooth(0.55, 1, v) + 0.6 * smooth(0.35, 0, v)) + 0.0025 * Math.sin(a * 5 + v * 7) + 0.006 * Math.max(Math.sin(a), 0) * Math.sin(Math.PI * v), {
      t0: -0.0, t1: 0.47, shift: [-0.010, 0.034, 0.004], nu: 60, nv: 34, rough: 0.66, weight: rig.sleeve,
      color: (u, v) => mix('#443c5a', '#5b4f7c', 0.4 + 0.4 * Math.sin(u * TAU * 9 + v * 2) * smooth(0.5, 1, v) + 0.25 * Math.sin(u * TAU)),
    });
    const wv = (v, a, r, o) => stud(b, at(v, a), at(v, a, 0.01).sub(at(v, a)), r, o);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) wv(0.16 + i * 0.2, (j + (i % 2) * 0.5) * (TAU / 7), 0.0052, { color: GOLD, metal: 0.55, rough: 0.45, weight: rig.sleeve });
    for (const s of [-1, 1]) for (let j = 0; j < 7; j++) cord(b, (k) => at(lerp(0.06, 0.88, k), (j + 0.2 * s * -1) * (TAU / 7) + s * (lerp(0.06, 0.88, k) - 0.16) * (TAU / 7) * 2.5 + s * 0.2 * (TAU / 7), 0.0004), () => true, 0.0008, { color: '#7b6ca3', weight: rig.sleeve });
    const arm = table([[0, 0.0365], [0.08, 0.0385], [0.30, 0.0375], [0.70, 0.0300], [0.94, 0.0262], [1, 0.0275]]);
    sleeve(b, F, (v, a) => arm(v)[0] + 0.0010 * Math.sin(v * 46 + 2.2 * Math.cos(a)) * (smooth(0.35, 0, v) + smooth(0.75, 1, v)), {
      t0: 0.44, t1: 0.992, nu: 36, nv: 40, rough: 0.72, weight: rig.armOnly,
      color: (u, v) => { const a = u * TAU, d = Math.cos(a - 1.75) - lerp(0.35, 0.80, v) + 0.05 * Math.sin(v * 9); return mix('#35303f', LILAC, smooth(-0.03, 0.03, d) * 0.95); },
    });
    const cuff = sleeve(b, F, () => 0, { dry: true, t0: 0.97, t1: 1.02 });
    b.tube((k) => cuff(0.4, k * TAU, 0.0285), 0.0016, { n: 28, sides: 5, color: LILAC, weight: rig.armOnly });
    buildHand(b, F, { color: look.skin, nail: '#6b2f45' });
    buildBoot(b, F, { color: '#1a171b', heel: 0.030, top: 0.34 });
  });

  // --- head, hair, spectacles
  buildNeck(b, H, H.y - 0.002, 1.44, 0.0345, look, rig.torso);
  const head = buildHead(b, H, FEMALE, look), s = head.S, h = (x, y, z) => V(x, y, z).add(H), hair = { ...HAIR, center: head.center, weight: HEAD };
  const tail = hairChain(b, 'tail', [h(-0.066, -0.085, 0.000), h(-0.092, -0.150, 0.034), h(-0.112, -0.215, 0.066), h(-0.124, -0.285, 0.088), h(-0.134, -0.365, 0.094)], { stiffness: 1.1, gravity: 0.3, radius: 0.02 });
  const fall = (p, u, v) => Builder.blend([[HEAD, 1]], tail(p), smooth(-0.060, -0.135, p.y - H.y));
  const lockL = hairChain(b, 'lockL', [h(0.078, -0.020, 0.014), h(0.082, -0.075, 0.006), h(0.074, -0.135, 0.004)], { stiffness: 1.2, radius: 0.01 });
  // crown and back, swept toward the nape on her right
  b.comb([
    [s(6, 47, 0.004), s(-14, 62, 0.017), s(-48, 56, 0.020), s(-80, 34, 0.018), s(-98, 4, 0.014), s(-108, -26, 0.011), h(-0.066, -0.090, -0.006)],
    [s(8, 62, 0.004), s(-40, 78, 0.019), s(-88, 62, 0.022), s(-112, 34, 0.020), s(-122, 4, 0.016), s(-124, -26, 0.012), h(-0.064, -0.096, -0.014)],
    [s(14, 76, 0.004), s(-130, 82, 0.021), s(-138, 56, 0.025), s(-142, 28, 0.023), s(-142, 0, 0.018), s(-136, -28, 0.013), h(-0.060, -0.102, -0.020)],
    [s(60, 86, 0.004), s(170, 72, 0.022), s(172, 46, 0.026), s(174, 20, 0.024), s(178, -6, 0.018), s(-162, -32, 0.013), h(-0.054, -0.106, -0.026)],
    [s(14, 76, 0.004), s(112, 66, 0.021), s(132, 42, 0.024), s(142, 16, 0.022), s(152, -10, 0.016), s(180, -34, 0.012), h(-0.044, -0.108, -0.032)],
    [s(8, 62, 0.004), s(72, 58, 0.018), s(98, 38, 0.020), s(114, 14, 0.018), s(130, -12, 0.014), s(158, -36, 0.011), h(-0.034, -0.108, -0.034)],
    [s(6, 47, 0.004), s(52, 46, 0.016), s(78, 28, 0.017), s(96, 12, 0.014), s(116, -10, 0.012), s(146, -36, 0.010), h(-0.024, -0.104, -0.034)],
  ], 40, { ...hair, soft: (v) => 0.7 * smooth(1, 0.6, v), width: 0.048, thick: 0.20, n: 26, profile: (v) => lerp(0.10, 1, smooth(0, 0.20, v)) * lerp(1, 0.45, smooth(0.62, 1, v)), hug: 0.085, jitter: 0.004, weight: fall }, R);
  // her right: the big front sweep that frames the face and joins the tail
  b.comb([
    [s(5, 40, 0.004), s(-6, 34, 0.013), s(-20, 22, 0.016), s(-32, 6, 0.017), s(-40, -14, 0.016), s(-52, -35, 0.016), h(-0.066, -0.100, 0.030), h(-0.096, -0.190, 0.066)],
    [s(5.5, 47, 0.004), s(-13, 48, 0.017), s(-40, 42, 0.021), s(-55, 16, 0.021), s(-63, -10, 0.019), s(-68, -34, 0.017), h(-0.076, -0.100, 0.022), h(-0.104, -0.200, 0.062)],
    [s(7, 55, 0.004), s(-28, 64, 0.021), s(-62, 48, 0.024), s(-82, 20, 0.022), s(-90, -8, 0.018), s(-94, -32, 0.015), h(-0.080, -0.100, 0.010), h(-0.108, -0.205, 0.054)],
  ], 10, { ...hair, soft: (v) => 0.55 * smooth(0.9, 0.4, v), width: 0.040, thick: 0.28, n: 32, profile: (v) => lerp(0.10, 1, smooth(0, 0.18, v)) * Math.pow(1 - Math.pow(v, 3.2), 0.9), jitter: 0.003, weight: fall }, R);
  // her left: tucked over the ear, plus one loose lock
  b.comb([
    [s(5, 40, 0.004), s(14, 34, 0.013), s(29, 22, 0.015), s(45, 7, 0.015), s(66, 2, 0.014), s(96, 6, 0.012), s(122, -12, 0.010)],
    [s(5.5, 47, 0.004), s(24, 46, 0.017), s(54, 43, 0.018), s(74, 25, 0.017), s(92, 15, 0.016), s(112, 4, 0.014), s(134, -16, 0.011)],
    [s(7, 55, 0.004), s(40, 60, 0.018), s(70, 46, 0.021), s(94, 28, 0.020), s(112, 14, 0.018), s(130, 0, 0.015), s(148, -20, 0.012)],
  ], 10, { ...hair, soft: (v) => 0.6 * smooth(1, 0.6, v), width: 0.037, thick: 0.26, n: 28, profile: (v) => lerp(0.10, 1, smooth(0, 0.18, v)) * lerp(1, 0.6, smooth(0.6, 1, v)), jitter: 0.003 }, R);
  const wL = (p) => Builder.blend([[HEAD, 1]], lockL(p), smooth(0.010, -0.06, p.y - H.y));
  b.lock([s(6, 40, 0.005), s(22, 29, 0.017), s(35, 11, 0.020), s(43, -7, 0.019), s(58, -25, 0.016), h(0.078, -0.072, 0.012), h(0.070, -0.112, 0.012)], { ...hair, width: 0.030, thick: 0.30, n: 30, weight: wL });
  b.lock([s(16, 46, 0.008), s(40, 40, 0.017), s(60, 18, 0.018), s(74, -8, 0.016), h(0.084, -0.052, 0.004), h(0.080, -0.104, 0.000), h(0.066, -0.150, 0.010)], { ...hair, width: 0.010, thick: 0.4, n: 30, weight: wL });
  // wavy tail over the shoulder
  for (let i = 0; i < 17; i++) {
    const a = R() * TAU, r = 0.024 * Math.sqrt(R()), ph = R() * TAU, amp = 0.007 + R() * 0.008, len = 0.72 + R() * 0.42, dx = Math.cos(a) * r, dz = Math.sin(a) * r;
    const base = spline([h(-0.060, -0.080, -0.004), h(-0.090, -0.142, 0.032), h(-0.110, -0.205, 0.064), h(-0.122, -0.272, 0.086), h(-0.130, -0.350, 0.092)]);
    b.lock((t) => { const c = base(t * len), g = smooth(0, 0.3, t); return c.add(V(dx * (0.5 + g) + Math.sin(t * 9 + ph) * amp * g, 0, dz * (0.5 + g) + Math.cos(t * 9 + ph) * amp * g)).add(V(0, t * len > 1 ? -(t * len - 1) * 0.28 : 0, 0)); },
      { ...hair, center: h(-0.09, -0.2, 0.0), width: 0.020 + R() * 0.012, thick: 0.42, n: 34, hug: 0.05, twist: (R() - 0.5) * 2, seed: R() * 90, weight: tail, profile: (v) => lerp(0.6, 1, smooth(0, 0.3, v)) * Math.pow(1 - Math.pow(v, 3), 0.8) });
  }
  b.tube((k) => { const a = k * TAU; return h(-0.068 + 0.021 * Math.cos(a), -0.094 + 0.010 * Math.cos(a), 0.004 + 0.020 * Math.sin(a)); }, 0.0045, { n: 24, sides: 8, color: LILAC_DK, weight: tail, rough: 0.6 });

  const wire = { kind: KIND.hard, rough: 0.28, metal: 0.9, color: '#4c4654', weight: HEAD }, zG = 0.0845;
  b.mirror(() => {
    const rim = (a) => V(0.0318 + 0.0205 * Math.cos(a), -0.0020 + 0.0180 * Math.sin(a), zG - 0.010 * Math.pow(Math.max(Math.cos(a), 0), 2)).add(H);
    b.tube((k) => rim(lerp(-Math.PI - 0.25, 0.25, k)), 0.00075, { n: 34, sides: 5, ...wire });
    b.tube([rim(-Math.PI - 0.25), h(0.0070, 0.0062, zG + 0.002), h(0, 0.0072, zG + 0.0028)], 0.0007, { n: 8, sides: 5, ...wire });
    b.tube([rim(0.25), h(0.0585, 0.0050, 0.062), h(0.0705, 0.0035, 0.020), h(0.0735, -0.001, -0.014), h(0.0700, -0.018, -0.026)], 0.0007, { n: 20, sides: 5, ...wire });
  });
  if (fine) fineLocks(b, 'cattleya', F.H, [HAIR.color, HAIR.root, HAIR.tip]);
  return { builder: b, frame: F, look, height: 1.72 };
}
