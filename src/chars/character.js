// A living character: skinned mesh, procedural locomotion with planted feet, gestures, face, and spring-driven cloth and hair.
import * as THREE from 'three';
import { V, clamp, lerp, smooth, TAU } from './build.js';
import { characterMaterial } from './material.js';
import { handFrame } from './body.js';
import { FINGERS, RATE, JOINTS } from './fingers.js';

const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v0 = V(), v1 = V(), v2 = V(), v3 = V(), v4 = V();
const cache = new Map(), DIGITS = ['index', 'middle', 'ring', 'pinky', 'thumb'];

export class Character {
  constructor(def, quality = 1, fine = true) {
    const key = def.build.name + def.id + quality + (fine ? 'fine' : '');
    if (!cache.has(key)) { const r = def.build(quality, fine); r.builder.bakeAO(); cache.set(key, { ...r, geometry: r.builder.geometry() }); }
    const { builder, geometry, frame, look } = cache.get(key), list = builder.bones;
    this.frame = frame; this.girth = frame.girth ?? 1; this.carry = frame.carry; this.grip = frame.grip ?? []; this.style = { stride: 1, sway: 1, arms: 1, ...def.style };
    this.bones = list.map((b) => { const o = new THREE.Bone(); o.name = b.name; o.position.copy(b.p); if (b.parent >= 0) o.position.sub(list[b.parent].p); return o; });
    list.forEach((b, i) => { if (b.parent >= 0) this.bones[b.parent].add(this.bones[i]); });
    this.b = Object.fromEntries(this.bones.map((o) => [o.name, o])); this.rest = Object.fromEntries(list.map((b) => [b.name, b.p]));
    this.material = characterMaterial(look, fine, [frame.H[0], frame.H[1] + 0.018, frame.H[2] - 0.006]); this.u = this.material.userData.uniforms;
    this.mesh = new THREE.SkinnedMesh(geometry, this.material); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.root = new THREE.Group(); this.root.add(this.mesh); this.mesh.add(this.bones[0]); this.mesh.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(this.bones));
    this.headOffset = this.rest.head.clone().sub(V(...frame.H));
    this.springs = builder.springs.map((s) => ({ ...s, out: V(s.end.x, 0, s.end.z).normalize(), joints: s.bones.map((i, k) => {
      const next = k + 1 < s.bones.length ? list[s.bones[k + 1]].p : s.end, rest = next.clone().sub(list[i].p);
      const aim = rest.clone().normalize(); if (!s.hang) aim.y += s.gravity / s.stiffness; // aim is pre-compensated so cloth hangs in its sculpted shape at rest
      return { bone: this.bones[i], rest, aim, len: rest.length(), tail: V(), prev: V(), q: new THREE.Quaternion() };
    }) }));
    if (fine) { const h = handFrame({ hand: this.rest.L_hand.toArray(), fore: this.rest.L_fore.toArray(), handScale: 1 }); this.palm = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(h.D, h.T, h.N.clone().negate())); this.fidget = { name: 'Fidget', side: 'L_', t: -4 - Math.random() * 6 }; }
    this.time = Math.random() * 20; this.phase = 0; this.speed = 0; this.run = 0; this.blinkAt = 1; this.blink = 0; this.gaze = V(); this.gazeTo = V(); this.gazeAt = 0; this.lookYaw = 0; this.lookPitch = 0;
    this.gesture = { name: 'idle', w: { talk: 0, think: 0, greet: 0 }, t: 0, greetT: 9 }; this.mood = { smile: 0.35, squint: 0, anger: 0, raise: 0 }; this.moodNow = { ...this.mood }; this.talk = 0; this.acc = 0; this.warm = false;
  }
  play(name) { const g = this.gesture; g.name = name; g.t = 0; if (name === 'greet' && g.greetT > 2.7) g.greetT = 0; } // greet keeps its own clock so an interruption fades instead of snapping

  rot(name, x = 0, y = 0, z = 0) { const b = this.b[name]; if (b) b.quaternion.setFromEuler(new THREE.Euler(x, y, z, 'YXZ')); }

  // Two-bone IK in the space of `space` (a bone): bends `a`,`c` so the end joint reaches target, knee/elbow toward pole.
  reach(a, c, end, target, pole, w = 1) {
    const A = this.b[a], M = this.b[c], u0 = v0.copy(this.b[c].position), l0 = v1.copy(this.b[end].position), L1 = u0.length(), L2 = l0.length();
    const d = v2.copy(target).sub(A.position), D = clamp(d.length(), Math.abs(L1 - L2) + 1e-3, (L1 + L2) * 0.9995); d.normalize();
    const k = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), side = v3.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
    const up = v4.copy(d).multiplyScalar(k).addScaledVector(side, Math.sqrt(1 - k * k)), knee = up.clone().multiplyScalar(L1), low = d.multiplyScalar(D).sub(knee).normalize();
    q0.setFromUnitVectors(u0.normalize(), up); q1.copy(q0).invert(); q2.setFromUnitVectors(l0.normalize(), low.applyQuaternion(q1));
    A.quaternion.slerp(q0, w); M.quaternion.slerp(q2, w);
  }

  pose(dt) {
    const { b, rest, style: st } = this, t = this.time, s = this.speed, move = smooth(0.02, 0.5, s), run = this.run, still = 1 - move;
    // --- gait clock: cadence rises with speed, stride makes up the rest, so feet do not slide
    const cad = lerp(0.55, 0.92, smooth(0.4, 1.9, s)) + run * 0.58, duty = lerp(0.62, 0.34, run);
    const leg = rest.L_thigh.y - rest.L_foot.y, S = Math.min((s * duty) / cad, leg * 1.02) * st.stride; this.phase = (this.phase + dt * move * (S > 1e-3 ? (s * duty) / S : cad)) % 1; // step rate follows the stride actually taken
    const ph = this.phase, two = ph * TAU * 2;
    const bob = move * (lerp(0.014, 0.024, run) * Math.cos(two + (run > 0.5 ? 2.4 : 0.4)) - lerp(0.018, 0.020, run)), shift = Math.sin(t * 0.42) * still, breathe = Math.sin(t * 1.55);
    const hips = b.hips; hips.position.copy(rest.hips); hips.position.y += bob - 0.006 * Math.abs(shift) * still - 0.004; hips.position.x += move * 0.018 * st.sway * Math.sin(ph * TAU) * (1 - run * 0.6) + shift * 0.018;
    // --- seated: hips on the seat, shins upright in front of it
    const sit = this.sit = damp(this.sit ?? 0, this.seat ? 1 : 0, 5, dt); if (this.seat) this.seatY = this.seat; if (sit > 0.001) hips.position.y = lerp(hips.position.y, this.seatY + 0.10, sit);
    this.rot('hips', move * lerp(0.03, 0.12, run), move * 0.10 * Math.cos(ph * TAU), move * 0.045 * st.sway * Math.sin(ph * TAU) - shift * 0.030);
    hips.updateMatrix(); const inv = new THREE.Matrix4().copy(hips.matrix).invert(), hi = hips.quaternion.clone().invert();
    // --- legs
    for (const [side, off] of [['L_', 0], ['R_', 0.5]]) {
      const p = (ph + off) % 1, A = rest[side + 'foot'], tgt = v0.clone().copy(A), sg = side === 'L_' ? 1 : -1; let pitch = 0, toe = 0;
      if (move > 0.001) {
        let z, y = 0;
        if (p < duty) { const k = p / duty; z = lerp(S / 2, -S / 2, k); pitch = -lerp(0.32, 0.12, run) * smooth(0.18, 0, k) + lerp(0.62, 0.8, run) * Math.pow(smooth(0.58, 1, k), 1.3); toe = -pitch * smooth(0.5, 0.8, k) * 0.85; }
        else { const k = (p - duty) / (1 - duty), e = k * k * (3 - 2 * k); z = lerp(-S / 2, S / 2, e); y = Math.sin(Math.PI * Math.pow(k, 0.8)) * lerp(0.045, 0.17, run) * Math.min(1, s); pitch = lerp(lerp(0.62, 0.8, run), -lerp(0.32, 0.12, run), smooth(0, 0.85, k)); }
        z -= run * 0.07;
        // Rolling over heel and ball lifts the ankle.
        const len = pitch > 0 ? rest.L_toe.z - rest.L_foot.z : 0.045; y += Math.sin(Math.abs(pitch)) * len * 0.92; z += pitch > 0 ? (1 - Math.cos(pitch)) * len + Math.sin(pitch) * 0.05 : 0;
        tgt.z += z * move; tgt.y += y * move; tgt.x -= sg * 0.026 * move; pitch *= move; toe *= move;
      }
      if (sit > 0.001) { tgt.z += sit * (0.40 + sg * 0.035); tgt.x += sg * 0.025 * sit; }
      tgt.applyMatrix4(inv);
      this.b[side + 'thigh'].quaternion.identity(); this.b[side + 'shin'].quaternion.identity();
      this.reach(side + 'thigh', side + 'shin', side + 'foot', tgt, V(sg * 0.10, 0, 1).applyQuaternion(hi));
      q0.copy(this.b[side + 'thigh'].quaternion).multiply(this.b[side + 'shin'].quaternion).invert().multiply(hi).multiply(q1.setFromAxisAngle(X, pitch)); this.b[side + 'foot'].quaternion.copy(q0); this.rot(side + 'toe', toe);
    }
    // --- spine counters the hips; breathing lifts ribs and shoulders
    const g = this.gesture.w, talkBeat = Math.sin(t * 2.1) * 0.5 + Math.sin(t * 3.7 + 1) * 0.5, bow = g.greet * Math.sin(Math.PI * clamp(this.gesture.greetT / 2.6));
    this.rot('spine', move * lerp(0.0, 0.05, run) + bow * 0.16, -move * 0.10 * Math.cos(ph * TAU), -move * 0.035 * st.sway * Math.sin(ph * TAU) + shift * 0.028);
    this.rot('chest', -0.012 * breathe + bow * 0.14 + g.talk * 0.02 * talkBeat, -move * lerp(0.09, 0.16, run) * Math.cos(ph * TAU) + g.talk * 0.05 * Math.sin(t * 0.9), shift * 0.012);
    const ly = this.lookYaw, lp = this.lookPitch;
    this.rot('neck', lp * 0.4 + bow * 0.10, ly * 0.42 + move * 0.05 * Math.cos(ph * TAU), 0.02 * Math.sin(t * 0.6)); this.rot('head', lp * 0.6 - move * 0.02 + bow * 0.12 + 0.02 * Math.sin(t * 0.83) + g.talk * 0.045 * talkBeat - g.think * 0.05, ly * 0.58 + move * 0.04 * Math.cos(ph * TAU), 0.025 * Math.sin(t * 0.51) + g.talk * 0.03 * Math.sin(t * 1.3) + g.think * 0.09);
    // --- arms: relaxed hang plus opposite swing
    for (const [side, sg] of [['L_', 1], ['R_', -1]]) {
      const sw = -Math.cos(ph * TAU) * sg, swing = sw * move * lerp(0.36, 0.80, run) * st.arms;
      this.rot(side + 'clavicle', 0, -swing * 0.10 * sg, sg * (0.012 * breathe + 0.01));
      this.rot(side + 'arm', -swing - move * run * 0.05 + 0.03 * Math.sin(t * 0.7 + sg), 0, sg * ((this.style.hang ?? -0.02) + run * 0.10));
      this.rot(side + 'fore', -0.14 - move * lerp(0.12 + 0.16 * Math.max(sw, 0), 1.35, run), -sg * run * 0.35, -sg * run * 0.12); this.rot(side + 'hand', -0.04, 0, -sg * 0.04);
      const curl = this.grip.includes(side) ? 1.15 : this.carry && sg > 0 ? 0.55 : 0.10 + run * 0.75; for (const [i, f] of ['index', 'middle', 'ring', 'pinky'].entries()) for (const k of ['1', '2']) this.rot(side + f + k, 0, 0, -sg * (curl * (1 + i * 0.16) + 0.02 * Math.sin(t * 0.9 + i)));
      this.rot(side + 'thumb1', 0, 0, -sg * run * 0.3); this.rot(side + 'thumb2', 0, 0, -sg * run * 0.4); if (this.palm) this.fingers(side, dt);
    }
    // --- gestures blend over the base pose through arm IK (targets in chest space, clavicle removed)
    const arm = (sg, target, elbow, w, hand) => {
      if (w < 0.002) return; const side = sg > 0 ? 'L_' : 'R_', c = b[side + 'clavicle'], tg = target.clone().sub(c.position).applyQuaternion(c.quaternion.clone().invert()), arms = rest.arm;
      this.reach(side + 'arm', side + 'fore', side + 'hand', tg, elbow, w); q0.setFromEuler(new THREE.Euler(hand[0], hand[1] * sg, hand[2] * sg, 'YXZ')); b[side + 'hand'].quaternion.slerp(q0, w);
    };
    const ch = rest.chest, at = (x, y, z) => V(x, y, z).sub(ch), sh = rest.L_arm, k = (sh.y - rest.hips.y) / 0.42;
    const held = !!this.carry, busy = held || this.grip.includes('L_'); // a carried thing keeps the left hand; gestures use the right
    if (sit > 0.001) for (const sg of busy ? [-1] : [1, -1]) arm(sg, at(sg * 0.135, rest.hips.y + 0.05, 0.27), V(sg * 0.9, -0.25, -0.7), sit, [0.05, -0.15, -0.1]);
    if (g.talk > 0) for (const sg of busy ? [-1] : [1, -1]) {
      const o = Math.sin(t * 1.9 + (sg > 0 ? 0 : 1.9)), o2 = Math.sin(t * 1.17 + sg);
      arm(sg, at(sg * (0.185 + 0.035 * o2), sh.y - (0.235 - 0.045 * o) * k, 0.235 + 0.03 * o2), V(sg * 0.9, -0.55, -0.7), g.talk * (sg > 0 ? 1 : 0.92), [-0.25 + 0.15 * o, -0.35, -0.55]);
    }
    if (g.think > 0) {
      arm(-1, at(-0.030, rest.head.y - 0.075, 0.118), V(-0.8, -1, 0.1), g.think, [-0.2, 0.3, -0.5]);
      if (!busy) arm(1, at(-0.055, sh.y - 0.235 * k, 0.165), V(0.9, -0.7, -0.4), g.think, [0, -0.1, -0.5]);
      if (!this.palm) for (const f of ['middle', 'ring', 'pinky']) for (const n of ['1', '2']) { const bb = b['R_' + f + n]; q0.setFromAxisAngle(Z, 0.9); bb.quaternion.slerp(q0, g.think); }
    }
    if (g.greet > 0) { const e = this.style.greet ?? 'skirt', w = g.greet * smooth(0, 0.5, this.gesture.greetT) * smooth(2.7, 2.1, this.gesture.greetT);
      if (e === 'hat') { const up = Math.sin(Math.PI * clamp((this.gesture.greetT - 0.4) / 1.8)); arm(-1, at(-0.140, rest.head.y + 0.165 + 0.02 * up, 0.105), V(-1, -0.25, 0.1), w, [-0.3, 0.2, -0.3]); }
      else if (e === 'chest') arm(-1, at(0.030, sh.y - 0.095, 0.165 * this.girth), V(-0.9, -0.8, -0.1), w, [0, 0, -0.5]);
      else { arm(-1, at(-0.055, sh.y - 0.10, 0.150), V(-0.9, -0.8, -0.1), w, [0, 0, -0.5]); if (!busy) arm(1, at(0.26, rest.hips.y - 0.02, 0.09), V(0.9, 0, -0.6), w, [0, 0, 0.2]); } }
    if (held) arm(1, this.carry.at.clone().sub(ch), V(0.8, -0.9, -0.5), 1, this.carry.hand);
  }

  // Recorded finger motion, layered: breathing rest, a stray fidget, then whatever the hand is doing.
  fingers(side, dt) {
    const g = this.gesture.w, t = this.time, f = this.fidget, right = side === 'R_', still = clamp(1 - this.speed * 2) * (1 - g.talk) * (1 - g.think) * (1 - g.greet), layers = [['Rest', t + (right ? 1.7 : 0), 1]];
    const hold = this.grip.includes(side) ? 1 : this.carry && !right ? 0.4 : 0;
    if (side === f.side) { f.t += dt; const end = FINGERS[f.name].frames / RATE; if (f.t > end) { f.name = ['Fidget', 'Stretch', 'Ripple'][Math.floor(Math.random() * 3)]; f.side = Math.random() < 0.5 ? 'L_' : 'R_'; f.t = -5 - Math.random() * 11; } else if (f.t > 0) layers.push([f.name, f.t, still * smooth(0, 0.4, f.t) * smooth(end, end - 0.4, f.t)]); }
    if (g.talk > 0.01) layers.push([right ? 'Gather' : 'Easy', t * 0.9 + (right ? 0.8 : 0), g.talk]);
    if (g.greet > 0.01) layers.push([right && this.style.greet !== 'chest' ? 'Pinch' : 'Rest', t, g.greet * 0.8]);
    if (g.think > 0.01 && right) layers.push(['Point', 0, g.think * 0.85]);
    if (this.run > 0.01) layers.push(['Resolve', 0, this.run * 0.8]); if (hold) layers.push(['Handle', 0, hold]);
    for (let j = 0; j < JOINTS; j++) {
      layers.forEach(([name, at, w], i) => { const c = FINGERS[name], x = (((at * RATE) % c.frames) + c.frames) % c.frames, k = Math.floor(x); q0.fromArray(c.data, (k * JOINTS + j) * 4); q1.fromArray(c.data, (((k + 1) % c.frames) * JOINTS + j) * 4); q0.slerp(q1, x - k); if (i) q2.slerp(q0, w); else q2.copy(q0); });
      q0.copy(this.palm).multiply(q2).multiply(q1.copy(this.palm).invert()).normalize(); if (right) q0.set(q0.x, -q0.y, -q0.z, q0.w); const n = side + DIGITS[j >> 1] + ((j & 1) + 1), was = (this.was ??= {})[n] ??= q0.clone(); // a new gesture starts at full speed, so the fingers ease after it
      this.b[n].quaternion.copy(was.slerp(q0, 1 - Math.exp(-14 * dt)));
    }
  }

  face(dt, look, camera) {
    this.root.updateMatrixWorld(true); const head = this.b.head, chest = this.b.chest;
    if (look) {
      const p = chest.worldToLocal(look.clone()).sub(this.rest.head).add(this.rest.chest), yaw = Math.atan2(p.x, p.z), pitch = -Math.atan2(p.y - 0.07, Math.hypot(p.x, p.z)), see = Math.abs(yaw) < 1.75;
      this.lookYaw = damp(this.lookYaw, see ? clamp(yaw, -0.95, 0.95) * 0.85 : 0, 4.5, dt); this.lookPitch = damp(this.lookPitch, see ? clamp(pitch, -0.45, 0.4) * 0.8 : 0, 4.5, dt);
      const e = head.worldToLocal(look.clone()).add(this.headOffset), d = Math.max(e.z, 0.3); this.gazeTo.set(clamp((e.x / d) * 0.009, -0.0042, 0.0042), clamp((e.y / d) * 0.007, -0.0026, 0.0026), 0); if (!see) this.gazeTo.set(0, 0, 0);
    } else { this.lookYaw = damp(this.lookYaw, 0.12 * Math.sin(this.time * 0.31), 2, dt); this.lookPitch = damp(this.lookPitch, 0, 2, dt); this.gazeTo.set(0, 0, 0); }
    this.gazeAt -= dt; if (this.gazeAt < 0) { this.gazeAt = 0.5 + Math.random() * 2.2; this.dart = V((Math.random() - 0.5) * 0.0011, (Math.random() - 0.5) * 0.0007, 0); }
    this.gaze.lerp(v0.copy(this.gazeTo).add(this.dart ?? v1.set(0, 0, 0)), 1 - Math.exp(-28 * dt)); this.u.uGaze.value.set(this.gaze.x, this.gaze.y);
    this.blinkAt -= dt; if (this.blinkAt < 0) { this.blink = 1; this.blinkAt = Math.random() < 0.18 ? 0.28 : 2 + Math.random() * 3.8; } this.blink = Math.max(0, this.blink - dt / 0.17);
    const lid = this.blink > 0 ? Math.pow(Math.sin(Math.PI * this.blink), 0.7) : 0, speaking = this.gesture.name === 'talk';
    const t = this.time, mouth = speaking ? clamp(0.34 + 0.4 * Math.sin(t * 11) + 0.32 * Math.sin(t * 17.3 + 1) + 0.2 * Math.sin(t * 6.1)) * (Math.sin(t * 1.3) > -0.72 ? 1 : 0) : 0; this.talk = damp(this.talk, mouth, 24, dt);
    for (const k in this.mood) this.moodNow[k] = damp(this.moodNow[k], this.mood[k], 7, dt);
    const m = this.moodNow; this.u.uLive.value.set(Math.max(lid, this.hold ?? 0), this.talk, 0, 0); this.u.uMood.value.set(m.smile, m.squint, m.anger + (this.style.brow ?? 0), m.raise);
    if (camera) { v0.setFromMatrixPosition(camera.matrixWorld); head.worldToLocal(v0).add(this.headOffset); this.u.uCam.value.copy(v0); }
  }

  capsules() {
    const p = (n) => this.b[n].getWorldPosition(V()), c = [];
    for (const s of ['L_', 'R_']) c.push([p(s + 'arm'), p(s + 'fore'), 0.052]);
    const G = this.girth, sp = p('spine'), ck = p('chest'), nk = p('neck'); c.push([sp, ck, 0.095], [ck, nk, 0.088]); if (G !== 1) for (const x of c) x[2] *= G; return c;
  }
  // Skirts rest on the outline of both legs together, so cloth spans between them and a knee can never pierce it.
  legOutline() {
    const p = (n) => this.b[n].getWorldPosition(V()), out = [];
    for (const s of ['L_', 'R_']) {
      const h = p(s + 'thigh'), k = p(s + 'shin'), f = p(s + 'foot'), t = p(s + 'toe'), add = (a, b, ra, rb, n) => { for (let i = 0; i < n; i++) out.push([a.clone().lerp(b, i / n), lerp(ra, rb, i / n)]); };
      add(h, k, 0.090, 0.070, 5); add(k, f, 0.070, 0.056, 5); out.push([f, 0.056], [t, 0.050], [t.clone().lerp(f, -0.55), 0.040]);
    }
    if (this.girth !== 1) for (const x of out) x[1] *= this.girth;
    return out;
  }
  simulate(dt) {
    const n = this.warm ? Math.min(4, Math.floor((this.acc += dt) * 60)) : 1; if (this.warm) this.acc = Math.min(this.acc - n / 60, 0.05); if (!n) { this.apply(); return; }
    const caps = this.capsules(), legs = this.legOutline(), mid = this.b.hips.getWorldPosition(V()), h = 1 / 60, scale = this.root.getWorldScale(V()).x, wq = new THREE.Quaternion(), wp = V(), rd = V(), nx = V(), ab = V(), cp = V();
    for (const s of this.springs) for (let it = 0; it < n; it++) {
      const slack = s.legs ? this.sit : 0, stiff = s.stiffness * (1 - 0.9 * slack), fall = s.gravity * (1 + 2.5 * slack); // cloth over a lap folds at the knee instead of standing out from it
      const parent = s.joints[0].bone.parent; parent.getWorldQuaternion(wq); parent.getWorldPosition(wp);
      for (const j of s.joints) {
        wp.add(rd.copy(j.bone.position).multiplyScalar(scale).applyQuaternion(wq)); rd.copy(j.rest).applyQuaternion(wq).normalize(); const len = j.len * scale;
        if (!this.warm) { j.tail.copy(wp).addScaledVector(rd, len); j.prev.copy(j.tail); }
        nx.copy(j.tail).addScaledVector(v0.subVectors(j.tail, j.prev), 1 - s.drag).addScaledVector(v1.copy(j.aim).applyQuaternion(wq), stiff * h * 0.55); nx.y -= fall * h * 0.55;
        const hold = () => nx.sub(wp).setLength(len).add(wp); hold();
        if (s.legs) {
          const dir = v1.copy(s.out).applyQuaternion(this.root.quaternion); let need = -9;
          for (const [q, r] of legs) if (Math.abs(q.y - nx.y) < 0.15 * scale) need = Math.max(need, (q.x - mid.x) * dir.x + (q.z - mid.z) * dir.z + (r + s.radius) * scale);
          const cur = (nx.x - mid.x) * dir.x + (nx.z - mid.z) * dir.z; if (cur < need) { nx.addScaledVector(dir, need - cur); hold(); }
        } else if (s.body !== false) for (const [a, b, r] of caps) {
          ab.subVectors(b, a); const t = clamp(v0.subVectors(nx, a).dot(ab) / ab.lengthSq()); cp.copy(a).addScaledVector(ab, t); v0.subVectors(nx, cp); const d = v0.length(), R = (r + s.radius) * scale;
          if (d < R && d > 1e-6) { nx.addScaledVector(v0, (R - d) / d); hold(); }
        }
        if (s.legs && nx.y < this.root.position.y + 0.02) { nx.y = this.root.position.y + 0.02; hold(); }
        j.prev.copy(j.tail); j.tail.copy(nx); v0.subVectors(nx, wp).normalize(); q0.setFromUnitVectors(rd, v0); q1.copy(wq).invert(); wq.premultiply(q0); j.q.copy(q1).multiply(wq);
      }
    }
    this.warm = true; this.apply();
  }
  apply() { for (const s of this.springs) for (const j of s.joints) j.bone.quaternion.copy(j.q); }

  update(dt, { speed = 0, look = null, camera = null } = {}) {
    dt = Math.min(dt, 0.05); this.time += dt; this.speed = damp(this.speed, speed, 7, dt); this.run = damp(this.run, speed > 2.3 ? 1 : 0, 6, dt); this.gesture.t += dt; this.gesture.greetT += dt;
    const g = this.gesture; if (g.name === 'greet' && g.greetT > 2.7) g.name = 'idle';
    for (const k in g.w) g.w[k] = damp(g.w[k], g.name === k ? 1 : 0, 6, dt);
    this.pose(dt); this.face(dt, look, camera); this.simulate(dt); this.root.updateMatrixWorld(true);
  }
  reset() { this.warm = false; }
}
