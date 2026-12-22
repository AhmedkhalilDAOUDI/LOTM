import { V, C, KIND, TAU, Builder, clamp, lerp, smooth, table, mix, rng, spline } from './build.js';
import { MALE, buildHead, buildNeck } from './head.js';
import { MALE_FRAME as F, skeleton, buildHand, buildBoot, shell, sleeve, stud, cord, skirtBones, hairChain } from './body.js';

const COAT = '#2f4a44', COAT_DK = '#1c2f2c', LINING = '#6b2a26', WAIST = '#4d3a2c', SHIRT = '#d9d0bf', SCARF = '#a83a2e', SCARF_DK = '#6d211c', LEATHER = '#5b3722', BRASS = '#c09a55', TROUSER = '#2a2927', HATC = '#1a1a1d';

export const look = {
  skin: '#f6ddcd', skinShade: '#ba7f70', scalp: '#46301f', cap: 0.007, hairline: (a) => (a < 50 ? lerp(34, 30, a / 50) : a < 84 ? lerp(30, -4, smooth(50, 78, a)) : a < 105 ? 4 : lerp(4, -46, smooth(105, 135, a))),
  eye: [0.0310, -0.0010, 0.0158, 0], lid: [0.0074, 0.0064, 0.0014, 0.42], iris: [0.0088, 0.0100, 0.32, 0.88], irisDark: '#3a2414', irisLight: '#c08a4a', lash: '#1d1410',
  brow: [0.0310, 0.0135, 0.0175, 0.0040], browColor: '#3a281f', mouth: [0, -0.0562, 0.0165, -0.0335], lip: '#c98f80', blush: [0.037, -0.0215, 0.30],
};
const HAIR = { color: '#6a4a34', root: '#3d2a1f', tip: '#8d6647' };

export function build(q = 1, fine = true) {
  const b = Object.assign(new Builder(q), { fine }), R = rng(5), rig = skeleton(b, F), H = V(...F.H), HEAD = b.index.head, I = b.index, wrapPhi = (u) => (u - 0.5) * TAU;
  const wT = rig.shoulder, gold = { color: BRASS, kind: KIND.hard, rough: 0.34, metal: 0.85 };
  // Torso: broad shoulders, fitted waist
  const torsoT = table([[0.96, 0.150, 0.104, 0.112], [1.06, 0.139, 0.098, 0.096], [1.14, 0.134, 0.098, 0.088], [1.24, 0.140, 0.108, 0.094], [1.34, 0.153, 0.114, 0.102], [1.40, 0.158, 0.106, 0.100], [1.445, 0.148, 0.085, 0.088], [1.475, 0.108, 0.064, 0.074], [1.495, 0.068, 0.054, 0.062], [1.512, 0.054, 0.050, 0.056], [1.545, 0.050, 0.047, 0.052]]);
  const T = shell((y) => { const r = torsoT(y); return [r[0], r[1], r[2], lerp(0, -0.010, smooth(1.42, 1.5, y))]; }, 2.35);

  // --- shirt, waistcoat, neck
  buildNeck(b, H, H.y - 0.002, 1.47, 0.0425, look, rig.torso);
  b.grid(56, 26, (u, v) => T(wrapPhi(u), lerp(1.535, 1.18, v), -0.004), { wrap: true, color: SHIRT, rough: 0.85, weight: wT });
  b.mirror(() => { // shirt collar points and a knotted cravat
    b.grid(8, 8, (u, v) => { const p = T(lerp(0.12, 0.85, u), lerp(1.515, 1.478 - 0.030 * (1 - u), v), 0.004 + 0.007 * v); return p; }, { center: V(0, 1.45, 0), color: '#e6decf', rough: 0.8, weight: rig.torso });
    b.grid(14, 12, (u, v) => { const a = u * TAU, w = lerp(0.010, 0.026, v), c = T(0.10 + 0.05 * v, lerp(1.462, 1.375, v), 0.012 + 0.008 * Math.sin(Math.PI * v)); return c.add(V(Math.cos(a) * w, 0, Math.sin(a) * 0.007 + 0.002 * Math.sin(Math.cos(a) * 6))); }, { wrap: true, color: (u, v) => mix('#2f5a52', '#17302c', 0.5 * v + 0.2 * Math.sin(u * 20)), rough: 0.45, weight: wT });
  });
  b.ellipsoid(T(0, 1.466, 0.012), V(0.014, 0.012, 0.010), { nu: 14, nv: 10, color: '#2f5a52', rough: 0.45, weight: rig.torso });
  b.grid(56, 30, (u, v) => { const phi = wrapPhi(u), y = lerp(1.40, 1.02 - 0.03 * Math.exp(-((phi / 0.35) ** 2)), v); return T(phi, y, 0.004); }, { wrap: true, color: (u) => mix(WAIST, '#2f231b', 0.4 + 0.3 * Math.cos(wrapPhi(u) * 3)), rough: 0.7, weight: wT });
  for (let i = 0; i < 5; i++) { const y = 1.33 - i * 0.062; stud(b, T(0, y, 0.004), V(0, 0, 1), 0.0062, { ...gold, weight: wT }); }

  // --- long coat: fitted body, then a full skirt open down the front
  const open = table([[0.40, 0.40], [0.95, 0.30], [1.10, 0.26], [1.25, 0.34], [1.36, 0.36], [1.45, 0.50], [1.50, 0.80]]);
  const coatBody = (phi, y, off = 0) => T(phi, y, 0.013 + 0.004 * smooth(1.18, 1.05, y) + off);
  const coatT = table([[0.44, 0.268, 0.236, 0.280], [0.60, 0.240, 0.206, 0.244], [0.76, 0.212, 0.174, 0.204], [0.90, 0.184, 0.142, 0.160], [1.00, 0.164, 0.120, 0.128], [1.06, 0.156, 0.115, 0.113], [1.10, 0.1525, 0.1145, 0.107]]);
  const fold = (phi, y) => { const k = Math.pow(clamp((1.08 - y) / 0.64), 1.2); return k * (0.016 * Math.cos(6 * phi + Math.PI) + 0.008 * Math.cos(11 * phi + 1.2) + 0.004 * Math.cos(19 * phi)); };
  const K0 = shell(coatT, 2.15), K = (phi, y, off = 0) => K0(phi, y, off + fold(phi, y)), wC = skirtBones(b, K0, [1.00, 0.82, 0.63, 0.44], 12, F, { name: 'ct', stiffness: 1.3, gravity: 0.5, drag: 0.28 });
  const side = (u, y) => { const o = open(y)[0]; return lerp(o, TAU - o, u); }, cloth = (phi, d = 0) => mix(COAT, COAT_DK, 0.35 + 0.35 * Math.cos(6 * phi) + d);
  b.grid(96, 34, (u, v) => { const y = lerp(1.500, 1.085, v); return coatBody(side(u, y), y, 0.004 * Math.exp(-Math.min(u, 1 - u) / 0.02)); }, { center: V(0, 1.3, 0), weight: wT, rough: 0.82, color: (u, v) => mix(COAT, COAT_DK, 0.3 + 0.25 * Math.cos(side(u, 1.2) * 2)) });
  b.grid(112, 36, (u, v) => { const y = lerp(1.095, 0.44, v), p = side(u, y); return K(p, y, 0.005 * Math.exp(-Math.min(u, 1 - u) / 0.02)); }, { center: V(0, 0.8, 0), weight: wC, rough: 0.82, color: (u, v, p) => cloth(side(u, p.y), 0.15 * v) });
  b.grid(112, 36, (u, v) => { const y = lerp(1.08, 0.443, v), p = side(u, y); return K(p, y, -0.006); }, { center: V(0, 0.8, 0), weight: wC, rough: 0.6, color: (u, v) => mix(LINING, '#3a1614', 0.4 + 0.3 * Math.cos(6 * side(u, 0.8))) });
  cord(b, (k) => { const y = 0.44; return K(side(k, y), y, -0.0005); }, () => true, 0.0035, { color: COAT_DK, weight: wC });
  for (const s of [0, 1]) { cord(b, (k) => { const y = lerp(1.09, 0.44, k); return K(side(s, y), y, 0.002); }, () => true, 0.0036, { color: COAT_DK, weight: wC }); cord(b, (k) => { const y = lerp(1.38, 1.085, k); return coatBody(side(s, y), y, 0.003); }, () => true, 0.0034, { color: COAT_DK, weight: wT }); }
  cord(b, (k) => { const y = lerp(1.05, 0.62, k); return K(Math.PI, y, 0.002); }, () => true, 0.0016, { color: '#15211f', weight: wC });
  // belt, buckle, double row of brass buttons
  b.grid(80, 6, (u, v) => coatBody(wrapPhi(u), lerp(1.128, 1.088, v), 0.006 + 0.003 * Math.sin(Math.PI * v)), { wrap: true, kind: KIND.hard, rough: 0.45, color: LEATHER, weight: rig.torso });
  const bk = (a) => { const k = a * TAU, c = Math.cos(k), s = Math.sin(k), m = Math.max(Math.abs(c), Math.abs(s)); return T(0, 1.108, 0.0265).add(V((c / m) * 0.024, (s / m) * 0.021, 0)); };
  b.tube(bk, 0.0030, { n: 40, sides: 6, ...gold, weight: rig.torso }); b.tube([bk(0.75).setX(0), bk(0.25).setX(0)], 0.0020, { n: 4, sides: 5, ...gold, weight: rig.torso });
  b.mirror(() => {
    for (let i = 0; i < 3; i++) { const y = 1.300 - i * 0.068, a = open(y)[0] + 0.22; stud(b, coatBody(a, y), coatBody(a, y, 0.01).sub(coatBody(a, y)), 0.0095, { ...gold, weight: wT }); }
    // turned-back lapel and stand collar
    b.grid(16, 26, (u, v) => { const y = lerp(1.475, 1.205, v), o = open(y)[0], w = lerp(0.36, 0.0, Math.pow(v, 1.4)) * (v < 0.22 ? lerp(0.72, 1, v / 0.22) : 1) + 0.02; return coatBody(o + w * u, y, 0.006 + 0.012 * Math.sin(Math.PI * Math.min(u + 0.12, 1)) * (1 - v * 0.5)); }, { center: V(0, 1.35, -0.02), weight: wT, rough: 0.7, color: (u) => mix('#3c5b53', COAT_DK, u * 0.6) });
    // shoulder cape
    b.grid(44, 18, (u, v) => {
      const a = lerp(0.62, Math.PI, u), y0 = 1.494 - 0.020 * smooth(0, 0.45, v) - (0.165 - 0.030 * Math.cos(a)) * Math.pow(smooth(0.45, 1.35, a), 0.6) * Math.pow(Math.max(v - 0.32, 0) / 0.68, 1.25), w = smooth(0, 0.45, v), p = coatBody(a, Math.max(y0, 1.44), 0.012), s = Math.sin(a), c = Math.cos(a);
      const r = lerp(0, 0.030 + 0.016 * Math.cos(a * 7), Math.pow(v, 1.5)), hold = coatBody(a, y0, 0.018); const q = p.lerp(V(s * (0.234 + r), y0, -0.010 + c * (0.150 + r)), w); if (Math.hypot(hold.x, hold.z) > Math.hypot(q.x, q.z)) q.copy(hold); return q.setY(y0);
    }, { center: V(0, 1.3, 0), rough: 0.82, color: (u, v) => mix(COAT, COAT_DK, 0.30 + 0.35 * Math.cos(lerp(0.62, Math.PI, u) * 7) * v), weight: (p) => Builder.blend(wT(p), rig.torso(p), 0.35) });
    // sleeves with turned cuffs
    const arm = table([[0, 0.014], [0.03, 0.046], [0.10, 0.064], [0.25, 0.063], [0.5, 0.052], [0.62, 0.050], [0.82, 0.046], [1, 0.045]]);
    sleeve(b, F, (v, a) => arm(v)[0] + 0.0022 * Math.sin(v * 40 + 2.6 * Math.cos(a)) * Math.exp(-(((v - 0.52) / 0.12) ** 2)) + 0.0014 * Math.sin(v * 58 + 2 * Math.cos(a + 1)) * smooth(0.7, 1, v), { t0: -0.005, t1: 0.955, shift: [-0.010, 0.008, 0], nu: 36, nv: 48, rough: 0.82, weight: rig.sleeve, color: (u, v) => mix(COAT, COAT_DK, 0.32 + 0.22 * Math.sin(v * 40 + 2.6 * Math.cos(u * TAU)) * Math.exp(-(((v - 0.52) / 0.15) ** 2)) - 0.15 * Math.sin(u * TAU)) });
    const cr = [0.040, 0.049, 0.053, 0.0545, 0.0530, 0.0515, 0.0480], cuff = sleeve(b, F, (v) => cr[Math.round(v * 6)], { t0: 0.975, t1: 0.815, nu: 32, nv: 6, exact: true, rough: 0.7, weight: rig.armOnly, color: '#3c5b53' });
    for (const v of [0.35, 0.68]) stud(b, cuff(v, 1.9), cuff(v, 1.9, 0.01).sub(cuff(v, 1.9)), 0.0066, { ...gold, weight: rig.armOnly });
    buildHand(b, F, { glove: true, color: '#3a2a20' });
    // trousers and boots
    const leg = table([[0.30, 0.055, 0.060], [0.46, 0.060, 0.064], [0.56, 0.063, 0.068], [0.78, 0.072, 0.080], [0.95, 0.070, 0.086], [1.02, 0.062, 0.080]]), hipJ = V(...F.thigh), kn = V(...F.shin), an = V(...F.foot);
    b.grid(30, 26, (u, v) => { const y = lerp(1.01, 0.41, v), [rx, rz] = leg(y), a = u * TAU, t = y > kn.y ? (hipJ.y - y) / (hipJ.y - kn.y) : 0, c = y > kn.y ? hipJ.clone().lerp(kn, t) : kn.clone().lerp(an, (kn.y - y) / (kn.y - an.y)); return V(c.x + Math.cos(a) * rx, y, c.z + Math.sin(a) * rz + 0.002 * Math.sin(y * 90 + Math.cos(a) * 2)); },
      { wrap: true, color: (u, v, p) => mix(TROUSER, '#1b1a19', 0.4 + 0.3 * Math.sin(p.y * 90)), rough: 0.88, weight: (p) => Builder.blend(rig.leg(p), [[I.hips, 1]], smooth(0.93, 1.02, p.y)) });
    buildBoot(b, F, { color: '#33211a', heel: 0.028, top: 0.44, weight: (p) => rig.leg(p) });
    b.grid(26, 5, (u, v) => { const a = u * TAU, r = 0.0665 + 0.004 * Math.sin(Math.PI * v); return V(0.0945 + Math.cos(a) * r, lerp(0.445, 0.395, v), 0.002 + Math.sin(a) * r); }, { wrap: true, kind: KIND.hard, rough: 0.5, color: '#6b4630', weight: (p) => rig.leg(p) });
  });
  b.grid(36, 8, (u, v) => { const a = wrapPhi(u), y = lerp(1.05, 0.90, v), k = lerp(1, 0.55, v * v); return V(Math.sin(a) * 0.134 * k, y, Math.cos(a) * 0.092); }, { wrap: true, color: TROUSER, weight: I.hips });

  // --- scarf: two soft coils and a trailing end carried by springs
  const knit = (u, v) => mix(SCARF, SCARF_DK, 0.35 + 0.35 * Math.sin(u * TAU * 3 + v * 60));
  for (const [y, rx, rz, r, t] of [[1.500, 0.074, 0.070, 0.024, 0.04], [1.530, 0.064, 0.062, 0.022, -0.05]]) b.tube((k) => { const a = Math.PI + lerp(-0.03, 1.03, k) * TAU; return V(Math.sin(a) * rx, y + t * 0.10 * Math.sin(a) - 0.016 * Math.cos(a), -0.012 + Math.cos(a) * rz); }, (k) => r * (1 + 0.14 * Math.sin(lerp(-0.03, 1.03, k) * TAU * 5) + 0.08 * Math.sin(lerp(-0.03, 1.03, k) * TAU * 11)), { n: 60, sides: 12, flat: 1, color: knit, rough: 0.95, weight: rig.torso });
  const tailP = [V(0.030, 1.505, 0.050), V(0.056, 1.400, 0.142), V(0.066, 1.290, 0.150), V(0.074, 1.180, 0.146), V(0.080, 1.070, 0.148)];
  const wS = hairChain(b, 'scarf', tailP, { parent: 'chest', stiffness: 0.9, gravity: 0.7, drag: 0.22, radius: 0.045 }), sp = spline(tailP);
  b.grid(18, 40, (u, v) => { const c = sp(v), a = u * TAU, w = 0.036 * lerp(0.55, 1, smooth(0, 0.2, v)), t = 0.0070 * (1 - 0.4 * v); return c.add(V(Math.cos(a) * w, 0, Math.sin(a) * t + 0.0045 * Math.sin(Math.cos(a) * 5 + v * 9))); }, { wrap: true, color: (u, v) => (v > 0.80 && Math.floor(v * 40) % 4 < 2 ? C('#d9b98a') : knit(u, v)), rough: 0.95, weight: wS });
  for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.5) * 0.066, e = sp(1); b.tube([e.clone().add(V(x, 0, 0)), e.clone().add(V(x * 1.05, -0.018, 0.003 * Math.sin(i * 3))), e.clone().add(V(x * 1.1, -0.038, 0.004 * Math.cos(i * 2)))], (k) => 0.0030 * (1 - 0.5 * k), { n: 5, sides: 5, color: SCARF_DK, rough: 0.95, weight: wS }); }

  // --- satchel on a cross strap
  cord(b, (k) => { return coatBody(lerp(-0.62, 1.50, k), lerp(1.490, 1.075, Math.pow(k, 0.92)), 0.011); }, () => true, 0.0085, { color: LEATHER, kind: KIND.hard, rough: 0.5, flat: 0.45, weight: wT });
  cord(b, (k) => { return coatBody(lerp(Math.PI + 0.62, 1.64, k), lerp(1.490, 1.075, Math.pow(k, 0.92)), 0.011); }, () => true, 0.0085, { color: LEATHER, kind: KIND.hard, rough: 0.5, flat: 0.45, weight: wT });
  const bag = V(0.212, 0.985, -0.012), box = (c, sx, sy, sz, o) => b.grid(32, 18, (u, v) => { const a = u * TAU, e = v * Math.PI, f = (x, p) => Math.sign(x) * Math.pow(Math.abs(x), p), s = Math.sin(e); return c.clone().add(V(f(Math.cos(a), 0.35) * f(s, 0.35) * sx, f(Math.cos(e), 0.35) * sy, f(Math.sin(a), 0.35) * f(s, 0.35) * sz)); }, { wrap: true, center: c, kind: KIND.hard, rough: 0.48, weight: I.hips, ...o });
  box(bag, 0.034, 0.078, 0.104, { color: (u, v) => mix(LEATHER, '#3a2215', smooth(0.5, 1, v)) }); box(bag.clone().add(V(0.012, 0.034, 0)), 0.028, 0.050, 0.108, { color: '#6d452b' });
  for (const z of [-0.055, 0.055]) { box(bag.clone().add(V(0.040, 0.004, z)), 0.0035, 0.060, 0.0085, { color: '#3a2215' }); box(bag.clone().add(V(0.044, -0.022, z)), 0.0035, 0.010, 0.012, { ...gold }); }
  b.tube([bag.clone().add(V(-0.010, 0.104, -0.112)), bag.clone().add(V(-0.010, 0.104, 0)), bag.clone().add(V(-0.010, 0.104, 0.112))], (k) => 0.021 * Math.sqrt(clamp(1 - Math.pow(Math.abs(k * 2 - 1), 24), 0.0004)), { n: 40, sides: 12, color: '#c9b48c', rough: 0.85, weight: I.hips });

  // --- head, hair, hat
  const hair0 = b.pos.length / 3;
  const head = buildHead(b, H, MALE, look), s = head.S, h = (x, y, z) => V(x, y, z).add(H), hair = { ...HAIR, center: head.center, weight: HEAD, soft: (v) => 0.35 * smooth(0.8, 0.2, v) };
  const tuft = (list, n, w, o = {}) => b.comb(list, n, { ...hair, width: w, thick: 0.34, n: 14, jitter: 0.006, vary: 0.5, ...o }, R);
  tuft([[s(-95, 30, 0.004), s(-101, 14, 0.013), s(-106, -6, 0.014), s(-112, -24, 0.018)], [s(-140, 38, 0.006), s(-142, 14, 0.019), s(-144, -10, 0.018), s(-146, -34, 0.020)], [s(180, 40, 0.006), s(180, 14, 0.021), s(180, -14, 0.019), s(180, -41, 0.021)], [s(140, 38, 0.006), s(142, 14, 0.019), s(144, -10, 0.018), s(146, -34, 0.020)], [s(95, 30, 0.004), s(101, 14, 0.013), s(106, -6, 0.014), s(112, -24, 0.018)]], 34, 0.026);
  tuft([[s(-100, 32, 0.004), s(-108, 22, 0.016), s(-116, 6, 0.023), s(-124, -12, 0.030)], [s(180, 34, 0.004), s(176, 22, 0.022), s(172, 2, 0.027), s(176, -24, 0.033)], [s(100, 32, 0.004), s(108, 22, 0.016), s(116, 6, 0.023), s(124, -12, 0.030)]], 24, 0.022);
  for (const m of [-1, 1]) tuft([[s(m * 60, 36, 0.004), s(m * 70, 24, 0.013), s(m * 79, 8, 0.012), s(m * 84, -12, 0.009)], [s(m * 80, 34, 0.004), s(m * 86, 23, 0.013), s(m * 90, 14, 0.015), s(m * 96, 2, 0.017)]], 5, 0.020);
  tuft([[s(10, 42, 0.004), s(-6, 37, 0.015), s(-20, 25, 0.019), s(-27, 7, 0.015)], [s(4, 42, 0.004), s(-24, 35, 0.012), s(-42, 23, 0.019), s(-50, -1, 0.014)], [s(-20, 42, 0.004), s(-48, 33, 0.010), s(-60, 22, 0.017), s(-66, -8, 0.013)]], 9, 0.024, { n: 18 });
  tuft([[s(12, 42, 0.004), s(22, 37, 0.015), s(32, 26, 0.019), s(35, 9, 0.016)], [s(20, 42, 0.004), s(42, 33, 0.010), s(54, 23, 0.018), s(60, -4, 0.013)]], 6, 0.023, { n: 18 });
  b.lock([s(8, 42, 0.004), s(5, 37, 0.016), s(-3, 26, 0.021), s(-10, 9, 0.017)], { ...hair, width: 0.019, thick: 0.4, n: 16 });
  for (const [a, tip, e, w] of [[5, -5, 13, 0.022], [13, 5, 18, 0.014], [-15, -28, 4, 0.024], [21, 13, 7, 0.027], [29, 33, 14, 0.015]]) b.lock([s(a * 0.4 + 6, 42, 0.004), s(a * 0.6 + 4, 37, 0.016), s(a, 26, 0.020), s(tip, e, 0.0165)], { ...hair, width: w, thick: 0.38, n: 16, seed: a });
  // top hat, tipped slightly
  const up = V(-0.07, 1, -0.13).normalize(), rx = V().crossVectors(up, V(0, 0, 1)).normalize(), rz = V().crossVectors(rx, up), hc = h(0, 0.066, -0.014);
  for (let i = hair0; i < b.pos.length / 3; i++) { // hair above the brim is pressed inside the crown
    const p = V(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]).sub(hc), y = p.dot(up), x = p.dot(rx), z = p.dot(rz), r = Math.hypot(x / 0.93, z / 1.09), k = lerp(1, Math.min(1, 0.082 / r), smooth(-0.014, -0.004, y));
    if (k < 1) { p.addScaledVector(rx, x * (k - 1)).addScaledVector(rz, z * (k - 1)).add(hc); b.pos[i * 3] = p.x; b.pos[i * 3 + 1] = p.y; b.pos[i * 3 + 2] = p.z; }
  }
  const lathe = (prof, o) => b.grid(56, prof.length - 1, (u, v) => { const [r, y] = prof[Math.round(v * (prof.length - 1))], a = u * TAU, br = Math.max(r - 0.092, 0), c = Math.cos(a), w = 1 + (r < 0.12 ? 0 : 0); return hc.clone().addScaledVector(rx, c * r * 0.93 * w).addScaledVector(rz, Math.sin(a) * r * 1.09).addScaledVector(up, y + br * (0.55 * c * c - 0.16)); }, { wrap: true, exact: true, center: hc.clone().addScaledVector(up, 0.06), weight: HEAD, ...o });
  lathe([[0.001, 0.146], [0.050, 0.1465], [0.088, 0.1455], [0.0945, 0.143], [0.0960, 0.138], [0.0935, 0.110], [0.0905, 0.075], [0.0890, 0.045], [0.0895, 0.020], [0.0910, 0.007], [0.0960, 0.0030], [0.110, 0.0025], [0.126, 0.0035], [0.137, 0.0055], [0.1395, 0.0030], [0.137, 0.0005], [0.120, -0.0015], [0.100, -0.0020], [0.088, -0.0020], [0.060, -0.0015], [0.030, -0.0010], [0.001, -0.0010]], { color: HATC, rough: 0.62, kind: KIND.cloth });
  lathe([[0.0905, 0.044], [0.0922, 0.043], [0.0918, 0.028], [0.0925, 0.012], [0.0912, 0.010]], { color: (u) => mix(SCARF, SCARF_DK, 0.35 + 0.2 * Math.sin(u * 40)), rough: 0.5 });
  const tk = hc.clone().addScaledVector(rx, -0.080).addScaledVector(rz, 0.040); b.grid(4, 6, (u, v) => tk.clone().addScaledVector(rz, (u - 0.5) * 0.024).addScaledVector(rx, -(u - 0.5) * -0.010 - 0.003).addScaledVector(up, lerp(0.022, 0.082, v)), { exact: true, facing: V(-1, 0, 0.4), color: '#dcc9a0', rough: 0.9, weight: HEAD });
  return { builder: b, frame: F, look, height: 1.8 };
}
