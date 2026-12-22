// Beyond the night: walking the city.
import * as THREE from 'three';
import { Character } from './chars/character.js';
import { CAST } from './chars/cast.js';
import { buildCity, nightMail, sidestep, stepApart, ROOM, WALKS, walker, groundY, SPAWN } from './world/city.js';
import { bake } from './world/light.js';
import { bakeSurfaces, cityMaterial, gridTextures, lit, night } from './world/surfaces.js';
import { paintSigns } from './world/signs.js';
import { Kit } from './world/kit.js';
import { Lens, sky, rain, steam } from './world/weather.js';

const $ = (s) => document.querySelector(s), q = new URLSearchParams(location.search), pause = () => new Promise((r) => setTimeout(r)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp;
const renderer = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('bare') }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.setClearColor(0x05070b, 1);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(48, 1, 0.1, 400), MOON = V(-0.30, 0.62, -0.72).normalize();
const load = async (t, f) => { $('#load p').textContent = t; $('#load i').style.width = f * 100 + '%'; await pause(); };

let lens, hero, free, solids, people = [], moonLight, train, ready = false; const blobs = [];
const at = { x: SPAWN[0], z: SPAWN[1], y: 0, yaw: Math.PI, speed: 0 }, look = { yaw: 0, pitch: -0.02, dist: 3.6, d: 3.6 }, keys = new Set(), PLACES = [[(x, z) => z > 16.6 && z < 24, 'Railway Arch'], [(x) => x > 21, 'Cinderwater Quay'], [(x, z) => z > 6.2, 'The Crossing'], [(x, z) => x < -15.5 && z < -7, 'St Orla’s Chapel'], [(x) => x < -15.5, 'Lantern Row'], [(x, z) => z < -9, 'Saint Vey’s Cathedral'], [() => true, 'Brassmarket']];

async function build() {
  await load('Laying the stone', 0.05); night.tA.value = null; const s = bakeSurfaces(renderer); night.tA.value = s.A; night.tN.value = s.N;
  await load('Raising the streets', 0.15); const { kit, carve } = buildCity(); solids = kit.solids; free = walker(kit.blocks); const tk = new Kit(); tk.signs = kit.signs; tk.pack = kit.pack; nightMail(tk); night.tSign.value = paintSigns(kit.signs);
  await load('Lighting the lamps', 0.35); gridTextures(bake(kit.solids, kit.lamps, carve));
  await load('Letting the fog in', 0.55); const stone = cityMaterial(), floor = cityMaterial(true), ground = [];
  for (const [n, c] of kit.chunks) { if (!c.idx.length) continue; const m = new THREE.Mesh(kit.geometry(c), n === 'ground' ? floor : stone); m.name = n; m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = n !== 'ground' && n !== 'skyline'; if (n === 'ground') ground.push(m); scene.add(m); } kit.chunks.clear();
  // Ambient: moonlit cloud above, warm street haze at the horizon.
  const env = new THREE.Scene(); env.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; void main(){ vec3 d = normalize(p); vec3 c = mix(vec3(.105,.120,.150), vec3(.115,.160,.240), smoothstep(-.05, .8, d.y)); c += vec3(.75,.92,1.25) * pow(max(0., dot(d, normalize(vec3(-.30,.62,-.72)))), 10.) * .9; c += vec3(.26,.135,.055) * exp(-abs(d.y) * 5.); c = mix(vec3(.050,.046,.042), c, smoothstep(-.35, .02, d.y)); gl_FragColor = vec4(c, 1.); }' }))); scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, 0.02).texture; scene.environmentIntensity = 1.15;
  moonLight = new THREE.DirectionalLight('#9fbdf0', 1.7); moonLight.castShadow = true; moonLight.shadow.mapSize.set(2048, 2048); Object.assign(moonLight.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 }); moonLight.shadow.normalBias = 0.06; moonLight.shadow.bias = -0.0006; moonLight.shadow.radius = 3; scene.add(moonLight, moonLight.target, sky(MOON));
  const drops = rain(), puffs = steam([[-6.9, 0.05, 8.9, 1.1], [5.6, 0.05, 8.9, 0.9], [2.6, 0.05, 21.2, 0.8], [5.15, 1.6, 1.4, 0.42], [-20.6, 0.05, 3.4, 1]]); scene.add(drops, puffs);
  train = new THREE.Group(); for (const c of tk.chunks.values()) if (c.idx.length) { const m = new THREE.Mesh(tk.geometry(c), stone); m.receiveShadow = true; train.add(m); } const smoke = steam([[1.4, 4.2, 0, 2.6], [1.0, 4.0, 0, 2.2], [-1, 1.2, 1.2, 1.2]], -9); train.add(smoke); train.position.set(-90, 9.9, 19); scene.add(train); lens = new Lens(renderer, scene, ground); lens.skip = [drops]; lens.mFog.uniforms.uMoon.value.copy(MOON); fit();
  await load('Waking the city', 0.7); hero = person('investigator', 1);
  const cast = [['audrey', -7.0, -2.6, -0.9, 'idle'], ['klein', -4.0, -7.6, -0.6, 'think'], ['xio', 6.0, -7.4, 0.2, 'talk'], ['fors', 8.1, 0.95, 0.4, 'idle'], ['leonard', -2.7, 17.9, 0.5, 'think'], ['alger', 24.2, 6.4, -0.7, 'idle'], ['derrick', -21.7, 2.8, -0.6, 'idle']];
  const total = cast.length + WALKS.length; let done = 0; for (const [id, x, z, yaw, act] of cast) { const p = person(id, 0.62); put(p, x, z, yaw); p.act = act; p.play(act); people.push(p); await load('Waking the city', 0.7 + (0.28 * ++done) / total); }
  for (const [i, path] of WALKS) { const p = person('passer' + i, 0.45); p.path = path; p.leg = 1; p.wait = 0; put(p, ...path[0], Math.atan2(path[1][0] - path[0][0], path[1][1] - path[0][1])); p.pace = 0.95 + (i % 5) * 0.07; people.push(p); await load('Waking the city', 0.7 + (0.28 * ++done) / total); }
  place(0); for (let i = 0; i < 30; i++) for (const p of [hero, ...people]) p.update(1 / 60, { speed: p.path ? p.pace : 0 }); await load('Ready', 1); ready = true; $('#load').classList.add('gone'); setTimeout(() => $('#load').remove(), 900);
}
function person(id, quality) { const c = new Character(CAST[id], quality); lit(c.material, 0.34); c.id = id; scene.add(c.root); const b = new THREE.Mesh(BLOB, BLOBM); b.renderOrder = 1; scene.add(b); c.blob = b; lens.skip.push(b); return c; }
const BLOB = new THREE.PlaneGeometry(1.3, 1.3).rotateX(-Math.PI / 2), BLOBM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; void main(){ gl_FragColor = vec4(0., 0., 0., smoothstep(1., .1, length(u)) * .62); }' });
function put(p, x, z, yaw) { const y = groundY(x, z); p.root.position.set(x, y, z); p.root.rotation.y = yaw; p.blob.position.set(x, y + 0.012, z); }
const turn = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

function step(dt) {
  night.uTime.value += dt; let mx = 0, mz = 0; if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1; if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1; mx += stick.x; mz += stick.y;
  const m = Math.hypot(mx, mz), run = keys.has('ShiftLeft') || keys.has('ShiftRight') || m > 1.6, want = m > 0.12 ? (run ? 3.6 : 1.45) : 0; at.speed = damp(at.speed, want, want ? 7 : 11, dt);
  if (m > 0.12) at.yaw += turn(at.yaw, look.yaw + Math.PI + Math.atan2(-mx, mz)) * (1 - Math.exp(-9 * dt));
  if (at.speed > 0.02) { const dx = Math.sin(at.yaw) * at.speed * dt, dz = Math.cos(at.yaw) * at.speed * dt, ok = (x, z) => free(x, z) && !people.some((p) => Math.hypot(p.root.position.x - x, p.root.position.z - z) < ROOM && Math.hypot(p.root.position.x - x, p.root.position.z - z) < Math.hypot(p.root.position.x - at.x, p.root.position.z - at.z)); if (ok(at.x + dx, at.z + dz)) { at.x += dx; at.z += dz; } else if (ok(at.x + dx, at.z)) at.x += dx; else if (ok(at.x, at.z + dz)) at.z += dz; else at.speed *= 0.5; }
  at.y = damp(at.y, groundY(at.x, at.z), 14, dt); hero.root.position.set(at.x, at.y, at.z); hero.root.rotation.y = at.yaw; hero.blob.position.set(at.x, at.y + 0.012, at.z); hero.update(dt, { speed: at.speed, camera });
  for (const p of people) {
    const o = p.root.position, far = Math.hypot(o.x - at.x, o.z - at.z); let speed = 0; p.mesh.castShadow = far < 11;
    if (p.path) { const [tx, tz] = p.path[p.leg], dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz); if (d < 0.9) p.leg = (p.leg + 1) % p.path.length; const others = [hero, ...people].filter((q) => q !== p).map((q) => q.root.position); speed = p.pace; const s = damp(p.v ?? 0, speed, 5, dt); p.v = s; p.root.rotation.y += turn(p.root.rotation.y, sidestep(o, Math.atan2(dx, dz), others)) * (1 - Math.exp(-3.5 * dt)); [o.x, o.z] = stepApart(o, Math.sin(p.root.rotation.y) * s * dt, Math.cos(p.root.rotation.y) * s * dt, others, free); p.held = Math.hypot(tx - o.x, tz - o.z) > d - 0.2 * s * dt ? (p.held ?? 0) + dt : 0; if (p.held > 2) { p.leg = (p.leg + 1) % p.path.length; p.held = 0; } // boxed in: head for the next corner
      o.y = damp(o.y, groundY(o.x, o.z), 14, dt); p.blob.position.set(o.x, groundY(o.x, o.z) + 0.012, o.z); speed = s; }
    p.skip = (p.skip ?? 0) + dt; if (far > 16 && p.skip < 1 / 22) continue; p.update(p.skip, { speed, look: !p.path && far < 4.5 ? hero.b.head.getWorldPosition(V()) : null, camera }); p.skip = 0;
  }
  // The Night Mail crosses every minute or so.
  const tt = (night.uTime.value + 62) % 70; train.position.x = -190 + tt * 10.5; train.visible = tt < 34;
  view.setFromProjectionMatrix(sight.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); lens.far = people.filter((p) => Math.hypot(p.root.position.x - camera.position.x, p.root.position.z - camera.position.z) > 13).map((p) => p.root);
  for (const p of people) { const near = p.root.position.distanceTo(V(camera.position.x, p.root.position.y, camera.position.z)) < 0.75; ball.center.copy(p.root.position).y += 0.95; p.root.visible = p.blob.visible = !near && view.intersectsSphere(ball); } hero.root.visible = look.d > 0.95;
  place(dt);
}
const view = new THREE.Frustum(), sight = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 1.6), ray = new THREE.Ray(), box = new THREE.Box3(), hit = V();
function place(dt) {
  const eye = V(at.x, at.y + 1.52, at.z), dir = V(Math.sin(look.yaw) * Math.cos(look.pitch), Math.sin(look.pitch), Math.cos(look.yaw) * Math.cos(look.pitch)), side = V(Math.cos(look.yaw), 0, -Math.sin(look.yaw)); eye.addScaledVector(side, 0.42); let d = look.dist; ray.set(eye, dir);
  for (const s of solids) { box.min.set(s[0], s[1], s[2]); box.max.set(s[3], s[4], s[5]); box.expandByScalar(0.16); if (box.containsPoint(eye)) continue; if (ray.intersectBox(box, hit)) d = Math.min(d, Math.max(0.7, hit.distanceTo(eye) - 0.05)); } look.d = dt ? damp(look.d, d, d < look.d ? 24 : 4, dt) : d;
  camera.position.copy(eye).addScaledVector(dir, look.d); camera.position.y = Math.max(0.25, camera.position.y); camera.lookAt(eye.x - dir.x * 4, eye.y - dir.y * 4 + 0.10, eye.z - dir.z * 4); camera.updateMatrixWorld(); const f = 2; moonLight.target.position.set(Math.round((at.x - Math.sin(look.yaw) * 10) / f) * f, 0, Math.round((at.z - Math.cos(look.yaw) * 10) / f) * f); moonLight.position.copy(moonLight.target.position).addScaledVector(MOON, 80); moonLight.target.updateMatrixWorld();
  const name = PLACES.find(([t]) => t(at.x, at.z))[1]; if ($('#place').textContent !== name) $('#place').textContent = name;
}

// ---- controls
const stick = { x: 0, y: 0 }; let drag = null;
addEventListener('keydown', (e) => { if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); keys.add(e.code); $('#help').classList.add('gone'); }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); });
const c = $('canvas'); c.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.4) { stick.id = e.pointerId; stick.o = [e.clientX, e.clientY]; } else drag = e.pointerId; c.setPointerCapture(e.pointerId); });
c.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) { stick.x = clamp((e.clientX - stick.o[0]) / 45, -2, 2); stick.y = clamp(-(e.clientY - stick.o[1]) / 45, -2, 2); } else if (e.pointerId === drag) { look.yaw -= e.movementX * 0.0042; look.pitch = clamp(look.pitch + e.movementY * 0.003, -0.55, 0.85); } });
const up = (e) => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; } if (e.pointerId === drag) drag = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', (e) => { e.preventDefault(); look.dist = clamp(look.dist * (1 + e.deltaY * 0.001), 1.5, 7); }, { passive: false });

// Sharpness follows the machine: lowered while that makes frames quicker, put back if it does not (a capped display).
let ratio = Math.min(devicePixelRatio, 1.25), slow = 16, since = -3, tried = null, settled = false; function fit() { camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 60 : 48; camera.updateProjectionMatrix(); lens?.size(innerWidth, innerHeight, ratio); } addEventListener('resize', () => { ratio = Math.min(devicePixelRatio, 1.25); slow = 16; since = 0; tried = null; settled = false; fit(); });
let frozen = q.has('bare'), lastT = 0; renderer.setAnimationLoop((t) => { const gap = t - lastT, dt = Math.min(0.1, gap / 1000 || 0.016); lastT = t; if (!ready || frozen) return; if (gap < 250) { slow += (gap - slow) * 0.05; since += dt; } // longer gaps are a hidden window, not a slow machine
  if (since > 2.5 && !document.hidden && !settled) { since = 0; if (tried && slow > tried.slow * 0.93) { ratio = tried.ratio; settled = true; fit(); } else if (slow > 19 && ratio > 0.8) { tried = { slow, ratio }; ratio = Math.max(0.8, ratio - 0.15); fit(); } else settled = true; } step(Math.min(dt, 0.05)); lens.render(camera); });
// Stills and timing for checking: game.shot([x, z], yaw, pitch, dist)
window.game = { at, look, night, people, scene, camera, renderer, step, get lens() { return lens; }, get hero() { return hero; }, get ready() { return ready; }, freeze(v) { frozen = v; }, shot(p, yaw, pitch = -0.02, dist = 3.6, face = yaw + Math.PI, fov = 48) { frozen = true; at.x = p[0]; at.z = p[1]; at.y = groundY(...p); at.yaw = face; at.speed = 0; Object.assign(look, { yaw, pitch, dist, d: dist }); hero.reset(); camera.fov = fov; camera.updateProjectionMatrix(); for (let i = 0; i < 20; i++) step(1 / 60); place(0); lens.render(camera); }, fly(p, t, fov = 42) { frozen = true; camera.fov = fov; camera.updateProjectionMatrix(); camera.position.set(...p); camera.lookAt(...t); camera.updateMatrixWorld(); lens.render(camera); }, sheet(list, cols = 2) { document.querySelector('#sheet')?.remove(); const src = renderer.domElement, c = document.createElement('canvas'), rows = Math.ceil(list.length / cols); c.id = 'sheet'; c.width = innerWidth * 2; c.height = innerHeight * 2; c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9'; const g = c.getContext('2d'), w = c.width / cols, h = c.height / rows; list.forEach((f, i) => { f(); const k = Math.max(w / src.width, h / src.height), sw = w / k, sh = h / k; g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, (i % cols) * w, Math.floor(i / cols) * h, w, h); }); document.body.append(c); }, cost(n = 24) { const g = renderer.getContext(), b = new Uint8Array(4), f = () => { lens.render(camera); renderer.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); }; f(); f(); const t = performance.now(); for (let i = 0; i < n; i++) f(); return +((performance.now() - t) / n).toFixed(2); } };
build().catch((e) => { console.error(e); $('#load p').textContent = 'The city could not be built: ' + e.message; });
