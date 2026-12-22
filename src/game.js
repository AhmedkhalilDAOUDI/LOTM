// Beyond the night: walking the city.
import * as THREE from 'three';
import { Character } from './chars/character.js';
import { CAST } from './chars/cast.js';
import { buildCity, nightMail, sidestep, stepApart, clearOf, WALKS, walker, groundY, zoneOf, SPAWN } from './world/city.js';
import { SEATS, RESIDENTS, VISITS, ROOM_POINTS, roomAt, inside, outside } from './world/rooms.js';
import { bake, VOL, VEIL, ROOMV, STOVE } from './world/light.js';
import { bakeSurfaces, cityMaterial, gridTextures, lightWith, lit, night } from './world/surfaces.js';
import { paintSigns } from './world/signs.js';
import { Kit } from './world/kit.js';
import { Lens, sky, rain, steam } from './world/weather.js';
import { POINTS as STREET, STANDING, SCREENS, MARA, MARK } from './world/story.js';
import { createCase } from './case/case.js';
import { createFlow, talks } from './case/flow.js';
import { createUI } from './case/ui.js';
import { createHunt, sightline } from './case/hunt.js';
import { CHATS, FILMS } from './case/text.js';
import * as sound from './sound.js';

const POINTS = [...STREET, ...ROOM_POINTS], $ = (s) => document.querySelector(s), q = new URLSearchParams(location.search), pause = () => new Promise((r) => setTimeout(r)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp;
const renderer = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('bare') }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.setClearColor(0x05070b, 1);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(48, 1, 0.1, 400), MOON = V(-0.30, 0.62, -0.72).normalize();
const load = async (t, f) => { $('#load p').textContent = t; $('#load i').style.width = f * 100 + '%'; await pause(); };

let lens, hero, free, solids, walls, people = [], moonLight, train, ready = false; const chunks = [], grids = {}; let zone = 'city', trip = 0, drops, came = 0;
const at = { x: SPAWN[0], z: SPAWN[1], y: 0, yaw: Math.PI, speed: 0 }, look = { yaw: 0, pitch: -0.02, dist: 3.6, d: 3.6, s: 0.42 }, keys = new Set(), PLACES = [[(x, z) => x > 160 && z > -4.2, 'Low Veil Stairs'], [(x) => x > 160 && x < 177.9, 'Transfer Office'], [(x, z) => x > 182.1 && z > -14, 'Flood Station'], [(x, z) => x > 160 && z < -21.6, 'The Counter Bell'], [(x, z) => x > 160 && z < -15.3, 'Municipal Archive'], [(x) => x > 160, 'Low Veil'],
  [(x) => x > 25.9, 'Cinderwater Dock'], [(x, z) => x < -35 && z > 20, 'Rook & Vale'], [(x, z) => x < -35 && z > 7, 'West Crossing'], [(x, z) => x < -64.8 && z > -5.2, 'St Hilda’s Infirmary'], [(x, z) => x < -35 && z < -5.2, 'Morrow Terrace'], [(x) => x < -35, 'Sable Exchange'],
  [(x, z) => z > 16.6 && z < 24, 'Railway Arch'], [(x) => x > 21, 'Cinderwater Quay'], [(x, z) => z > 6.2, 'The Crossing'], [(x, z) => x < -15.5 && z < -7, 'St Orla’s Chapel'], [(x) => x < -15.5, 'Lantern Row'], [(x, z) => z < -9, 'Saint Vey’s Cathedral'], [() => true, 'Brassmarket']];

async function build() {
  await load('Laying the stone', 0.05); night.tA.value = null; const s = bakeSurfaces(renderer); night.tA.value = s.A; night.tN.value = s.N;
  await load('Raising the streets', 0.15); const stone = cityMaterial(), floor = cityMaterial(true), ground = [];
  const flush = (k) => { for (const [n, c] of k.chunks) { if (!c.idx.length) continue; const wet = n.startsWith('ground'), m = new THREE.Mesh(k.geometry(c), wet ? floor : stone); m.name = n; m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = !wet && n !== 'skyline' && !n.endsWith(' ceiling'); m.room = n.startsWith('room ') ? n.split(' ')[1] : undefined; if (wet) ground.push(m); m.zone = zoneOf(m.geometry.boundingBox.min.x); m.tall = /^(skyline|far|tower|west front|nave|chimneys|water tower|toll gate|ground)/.test(n); chunks.push(m); scene.add(m); } k.chunks.clear(); };
  const { kit, carve } = buildCity(flush); solids = kit.solids; walls = [...solids, ...SCREENS]; free = walker(kit.blocks); const tk = new Kit(); tk.signs = kit.signs; tk.pack = kit.pack; nightMail(tk); night.tSign.value = paintSigns(kit.signs);
  await load('Lighting the lamps', 0.35); for (const [z, vol] of [['city', VOL], ['veil', VEIL], ['rooms', ROOMV]]) { grids[z] = gridTextures(bake(kit.solids, kit.lamps, carve, vol)); await pause(); } grids.stove = gridTextures(bake(kit.solids, [...kit.lamps, kit.fire], carve, STOVE)); lightWith(grids.city);
  await load('Letting the fog in', 0.55);
  // Ambient: moonlit cloud above, warm street haze at the horizon.
  const env = new THREE.Scene(); env.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; void main(){ vec3 d = normalize(p); vec3 c = mix(vec3(.105,.120,.150), vec3(.115,.160,.240), smoothstep(-.05, .8, d.y)); c += vec3(.75,.92,1.25) * pow(max(0., dot(d, normalize(vec3(-.30,.62,-.72)))), 10.) * .9; c += vec3(.26,.135,.055) * exp(-abs(d.y) * 5.); c = mix(vec3(.050,.046,.042), c, smoothstep(-.35, .02, d.y)); gl_FragColor = vec4(c, 1.); }' }))); scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, 0.02).texture; scene.environmentIntensity = 1.15;
  moonLight = new THREE.DirectionalLight('#9fbdf0', 1.7); moonLight.castShadow = true; moonLight.shadow.mapSize.set(2048, 2048); Object.assign(moonLight.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 }); moonLight.shadow.normalBias = 0.06; moonLight.shadow.bias = -0.0006; moonLight.shadow.radius = 3; scene.add(moonLight, moonLight.target, sky(MOON));
  drops = rain();
  const puffs = steam([[-6.9, 0.05, 8.9, 1.1], [5.6, 0.05, 8.9, 0.9], [2.6, 0.05, 21.2, 0.8], [5.15, 1.6, 1.4, 0.42], [-20.6, 0.05, 3.4, 1]]); scene.add(drops, puffs);
  train = new THREE.Group(); for (const c of tk.chunks.values()) if (c.idx.length) { const m = new THREE.Mesh(tk.geometry(c), stone); m.receiveShadow = true; train.add(m); } const smoke = steam([[1.4, 4.2, 0, 2.6], [1.0, 4.0, 0, 2.2], [-1, 1.2, 1.2, 1.2]], -9); train.add(smoke); train.position.set(-90, 9.9, 19); scene.add(train); lens = new Lens(renderer, scene, ground); lens.skip = [drops]; lens.mFog.uniforms.uMoon.value.copy(MOON); fit();
  await load('Waking the city', 0.7); hero = person('investigator', 1);
  const cast = [...STANDING, ...RESIDENTS, ['mara', ...MARA, 'idle'], ['passer10', 1.4, 22.58, -1.18, 'idle'], ['passer4', 180, 0.9, Math.PI, 'idle']];
  const total = cast.length + WALKS.length; let done = 0; for (const [id, x, z, yaw, act, y, seat] of cast) { const p = person(id, 0.62); put(p, x, z, yaw, y); p.seat = seat; p.act = act; p.play(act); people.push(p); await load('Waking the city', 0.7 + (0.28 * ++done) / total); }
  for (const [i, path] of WALKS) { const p = person('passer' + i, 0.45); p.path = path; p.leg = 1; p.wait = 0; put(p, ...path[0], Math.atan2(path[1][0] - path[0][0], path[1][1] - path[0][1])); p.pace = 0.95 + (i % 5) * 0.07; people.push(p); await load('Waking the city', 0.7 + (0.28 * ++done) / total); }
  bag = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.32, 0.44), lit(new THREE.MeshStandardMaterial({ color: '#1f5a42', roughness: 0.7 }), 0.34)); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.33, 0.05), lit(new THREE.MeshStandardMaterial({ color: '#966744', roughness: 0.6 }), 0.34)); e.position.z = s * 0.19; bag.add(e); } bag.castShadow = true; scene.add(bag);
  clear = sightline(solids); begin(); staging(); place(0); for (let i = 0; i < 30; i++) for (const p of [hero, ...people]) p.update(1 / 60, { speed: p.path ? p.pace : 0 }); await load('Ready', 1); ready = true; $('#load').classList.add('gone'); setTimeout(() => $('#load').remove(), 900);
}
function person(id, quality) { const c = new Character(CAST[id], quality); lit(c.material, 0.34); c.id = id; scene.add(c.root); const b = new THREE.Mesh(BLOB, BLOBM); b.renderOrder = 1; scene.add(b); c.blob = b; lens.skip.push(b); return c; }
const BLOB = new THREE.PlaneGeometry(1.3, 1.3).rotateX(-Math.PI / 2), BLOBM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; void main(){ gl_FragColor = vec4(0., 0., 0., smoothstep(1., .1, length(u)) * .62); }' });
function put(p, x, z, yaw, y = groundY(x, z)) { p.root.position.set(x, y, z); p.root.rotation.y = yaw; p.blob.position.set(x, y + 0.012, z); }
const turn = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

function step(dt) {
  night.uTime.value += dt; let mx = 0, mz = 0; if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1; if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1; mx += stick.x; mz += stick.y; if (trip || film || ui.busy()) mx = mz = 0;
  if (at.seat && Math.hypot(mx, mz) > 0.12) rise(); const m = at.seat || at.up ? 0 : Math.hypot(mx, mz), run = keys.has('ShiftLeft') || keys.has('ShiftRight') || m > 1.6, want = m > 0.12 ? (run ? 3.6 : 1.45) : 0; at.speed = damp(at.speed, want, want ? 7 : 11, dt);
  if (m > 0.12) at.yaw += turn(at.yaw, look.yaw + Math.PI + Math.atan2(-mx, mz)) * (1 - Math.exp(-9 * dt));
  const folk = people.filter((p) => !p.off).map((p) => p.root.position); if (at.speed > 0.02) { const dx = Math.sin(at.yaw) * at.speed * dt, dz = Math.cos(at.yaw) * at.speed * dt, ok = (x, z) => free(x, z) && (z > -4.05 || tale.open() || Math.abs(x - 31.18) > 1 || z < -6) && clearOf(at, x, z, folk); if (ok(at.x + dx, at.z + dz)) { at.x += dx; at.z += dz; } else if (ok(at.x + dx, at.z)) at.x += dx; else if (ok(at.x, at.z + dz)) at.z += dz; else at.speed *= 0.5; }
  if (at.seat) { at.x = damp(at.x, at.seat.x, 6, dt); at.z = damp(at.z, at.seat.z, 6, dt); at.yaw += turn(at.yaw, at.seat.yaw) * (1 - Math.exp(-7 * dt)); } else if (at.up) { at.x = damp(at.x, at.up[0], 9, dt); at.z = damp(at.z, at.up[1], 9, dt); if (Math.hypot(at.x - at.up[0], at.z - at.up[1]) < 0.05) [at.x, at.z] = at.up, at.up = null; }
  at.y = damp(at.y, groundY(at.x, at.z), 14, dt); hero.root.position.set(at.x, at.y, at.z); hero.root.rotation.y = at.yaw; hero.blob.position.set(at.x, at.y + 0.012, at.z); hero.update(dt, { speed: at.speed, camera });
  const here = roomAt(at.x); for (const p of people) {
    p.away = zoneOf(p.root.position.x) !== zone || roomAt(p.root.position.x) !== here; if (p.off || p.away) continue; const o = p.root.position, far = Math.hypot(o.x - at.x, o.z - at.z); let speed = 0; p.mesh.castShadow = far < 11;
    if (p.path) { const [tx, tz] = p.path[p.leg], dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz); if (d < 0.9) p.leg = (p.leg + 1) % p.path.length; const others = [hero, ...people].filter((q) => q !== p && !q.off).map((q) => q.root.position); speed = p.pace; const s = damp(p.v ?? 0, speed, 5, dt); p.v = s; p.root.rotation.y += turn(p.root.rotation.y, sidestep(o, Math.atan2(dx, dz), others)) * (1 - Math.exp(-3.5 * dt)); [o.x, o.z] = stepApart(o, Math.sin(p.root.rotation.y) * s * dt, Math.cos(p.root.rotation.y) * s * dt, others, free); p.held = Math.hypot(tx - o.x, tz - o.z) > d - 0.2 * s * dt ? (p.held ?? 0) + dt : 0; if (p.held > 2) { p.leg = (p.leg + 1) % p.path.length; p.held = 0; } // boxed in: head for the next corner
      o.y = damp(o.y, groundY(o.x, o.z), 14, dt); p.blob.position.set(o.x, groundY(o.x, o.z) + 0.012, o.z); speed = s; }
    p.skip = (p.skip ?? 0) + dt; if (far > 48) continue; if (far > 16 && p.skip < 1 / 22) continue; p.update(Math.min(p.skip, 0.1), { speed: p.pacing ?? speed, look: !p.path && far < 4.5 ? hero.b.head.getWorldPosition(V()) : null, camera }); p.skip = 0;
  }
  // The Night Mail crosses every minute or so.
  const tt = (night.uTime.value + 62) % 70; train.position.x = -190 + tt * 10.5; train.visible = tt < 34;
  view.setFromProjectionMatrix(sight.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  for (const p of people) { const near = p.root.position.distanceTo(V(camera.position.x, p.root.position.y, camera.position.z)) < 0.75; ball.center.copy(p.root.position).y += 0.95; p.root.visible = p.blob.visible = !p.off && !p.away && !near && ball.center.distanceTo(camera.position) < 40 && view.intersectsSphere(ball); } hero.root.visible = hero.blob.visible = look.d > 0.95 && !film;
  tell(dt); place(dt); if (film) shoot(); show();
  if (!trip && at.speed > 0.1) { if (zone === 'city' && Math.abs(at.x - 31.18) < 0.7 && at.z < -3.8 && tale.enter()) travel([180, -1.0], Math.PI); else if (zone === 'veil' && at.z > 2.45) travel([31.18, -2.7], 0); }
}
// The fog hides what is far off, so it is not drawn; the mirror in the wet ground needs less still.
function show() { const c = camera.position, here = roomAt(c.x)?.id; lens.far = people.filter((p) => Math.hypot(p.root.position.x - c.x, p.root.position.z - c.z) > 13).map((p) => p.root); for (const m of chunks) { const s = m.geometry.boundingSphere, d = m.tall ? 0 : Math.hypot(s.center.x - c.x, s.center.z - c.z) - s.radius; m.visible = !m.off && m.zone === zone && m.room === here && d < 62 && (m.tall || !hidden(s.center, c)); if (d > 26 && m.visible) lens.far.push(m); } }
// Whole streets the houses stand in front of: Morrow Terrace and the ironworks seen from the market side, and the ironworks from Morrow Terrace.
const hidden = (m, c) => m.x < -36 && ((c.x > -15 && m.z < -5) || (c.x > -8 && c.z < 16.5 && m.z > 22) || (c.x < -36 && c.z < -5.2 && m.z > 22));
// Down the stairs under the pier, or back up them: the screen dims while the other place is lit.
// Indoors the moon's light is lent to the ceiling lamps, so that people and furniture cast a shadow.
const AIR = { city: { thick: 1, fog: [0.030, 0.043, 0.064], key: MOON, tint: '#9fbdf0', moon: 1.7, sky: 1.15, wet: 1 }, veil: { thick: 0.8, fog: [0.022, 0.036, 0.040], key: MOON, tint: '#9fbdf0', moon: 0.7, sky: 0.8, wet: 1 }, rooms: { thick: 0.4, fog: [0.020, 0.018, 0.016], key: V(0.20, 0.95, 0.24).normalize(), tint: '#ffd2a0', moon: 0.7, sky: 0.8, wet: 0 } };
const at0 = (id) => STANDING.find((s) => s[0] === id);
function enter(x) {
  const z = zone = zoneOf(x), hall = roomAt(x)?.id; lens.tick = 0; lightWith(hall === 'shelter' && lit4.vent ? grids.stove : grids[z]); for (const [r, [id, ...spot]] of Object.entries(VISITS)) { const p = who(id), [X, Z, yaw] = r === hall ? spot : at0(id).slice(1); if (p.root.position.x !== X) { put(p, X, Z, yaw); p.reset(); } }
  const a = AIR[z]; lens.mFog.uniforms.uThick.value = a.thick; night.uFogCol.value.setRGB(...a.fog); night.uWet.value = a.wet; moonLight.intensity = a.moon; moonLight.color.set(a.tint); scene.environmentIntensity = a.sky; drops.material.visible = z !== 'rooms';
}
// What moves when it is used: the stove draws, the press comes down, the hatch rolls up. And what has been bought stands on the counter.
const lit4 = {}, HATCH_TOP = 1.77;
function work(id, on) { lit4[id] = on; part('room shelter fire').off = !lit4.vent; if (id === 'vent' && roomAt(at.x)?.id === 'shelter') lightWith(on ? grids.stove : grids.rooms); if (id === 'hatch' && on) sound.chime(); if (id === 'press') sound.grind(); }
function served(o) { for (const m of chunks) if (m.name.startsWith('room cafe tray ')) m.off = m.name !== 'room cafe tray ' + o?.name; part('parcel').off = o?.id !== 'bakery'; }
function machines(dt) { for (const [id, name] of [['press', 'room bindery platen'], ['hatch', 'hatch shutter']]) { const m = part(name), want = lit4[id] ? 1 : 0, u = m.u ?? 0; if (Math.abs(u - want) < 1e-3) continue; m.u = damp(u, want, 5, dt); if (id === 'press') m.position.y = -0.26 * m.u; else { m.scale.y = 1 - 0.96 * m.u; m.position.y = HATCH_TOP * 0.96 * m.u; } m.updateMatrix(); m.updateMatrixWorld(true); } }
function sit(s) { at.seat = s; at.speed = 0; hero.seat = s.h; }
function rise() { at.up = at.seat.up; at.seat = null; hero.seat = 0; }
function travel([x, y, face = 0], yaw = face) { trip = 1; hunt = null; keys.clear(); $('#dim').classList.add('on'); setTimeout(() => { enter(x); hero.seat = hero.sit = 0; Object.assign(at, { seat: null, up: null, x, z: y, y: groundY(x, y), yaw, speed: 0 }); look.yaw = yaw + Math.PI; look.pitch = -0.02; hero.reset(); place(0); setTimeout(() => { $('#dim').classList.remove('on'); trip = 0; }, 250); }, 650); }
const view = new THREE.Frustum(), sight = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 1.6), ray = new THREE.Ray(), box = new THREE.Box3(), hit = V();
function place(dt) {
  const eye = V(at.x, at.y + 1.52 - 0.40 * (hero?.sit ?? 0), at.z), hall = roomAt(at.x), most = Math.min(look.dist, hall ? (hall.h > 4.5 ? 3.3 : 2.7) : 9), dir = V(Math.sin(look.yaw) * Math.cos(look.pitch), Math.sin(look.pitch), Math.cos(look.yaw) * Math.cos(look.pitch)), side = V(Math.cos(look.yaw), 0, -Math.sin(look.yaw));
  const reach = (from, way, max) => { ray.set(from, way); let d = max; for (const s of walls) { box.min.set(s[0], s[1], s[2]); box.max.set(s[3], s[4], s[5]); box.expandByScalar(0.16); if (box.containsPoint(from)) continue; if (ray.intersectBox(box, hit)) d = Math.min(d, hit.distanceTo(from)); } return d; };
  // The camera looks over the right shoulder, and moves in behind the head where a wall or door jamb would fill that side of the picture.
  const back = reach(eye, dir, most); let room = 1.8; for (let t = 0; t <= back; t += 0.45) room = Math.min(room, reach(eye.clone().addScaledVector(dir, t), side, 1.8)); const shoulder = 0.42 * clamp((room - 0.95) / 0.7, 0, 1); look.s = dt ? damp(look.s, shoulder, 7, dt) : shoulder;
  eye.addScaledVector(side, look.s); const far = reach(eye, dir, most + 0.05), d = Math.max(0.7, far - 0.05); look.d = dt ? damp(look.d, d, d < look.d ? 24 : 4, dt) : d;
  camera.position.copy(eye).addScaledVector(dir, look.d); camera.position.y = Math.max(0.25, camera.position.y); camera.lookAt(eye.x - dir.x * 4, eye.y - dir.y * 4 + 0.10, eye.z - dir.z * 4); camera.updateMatrixWorld(); const f = 2; moonLight.target.position.set(Math.round((at.x - Math.sin(look.yaw) * 10) / f) * f, 0, Math.round((at.z - Math.cos(look.yaw) * 10) / f) * f); moonLight.position.copy(moonLight.target.position).addScaledVector(AIR[zone].key, 80); moonLight.target.updateMatrixWorld();
  const name = hall?.name ?? PLACES.find(([t]) => t(at.x, at.z))[1]; if ($('#place').textContent !== name) $('#place').textContent = name;
}

// ---- the case
const disk = { get(k) { try { return q.has('bare') ? null : JSON.parse(localStorage[k] ?? 'null'); } catch { return null; } }, put(k, v) { try { if (!q.has('bare')) localStorage[k] = JSON.stringify(v); } catch {} } };
const ui = createUI({ onOpen() { keys.clear(); stick.x = stick.y = 0; peer = false; }, onTick: sound.tick }), said = disk.get('lundbackNotes') ?? {}, notes = { all: () => said, keep(k, i) { said[k] = i; disk.put('lundbackNotes', said); } };
let bag, tale, flow, film = null, hunt = null, clear, peer = false, sense = 0, strain = 0, spent = false, wall = 1, target = null, look4 = 0, chat = null, note = 0;
const who = (id) => people.find((p) => p.id === id), part = (n) => chunks.find((m) => m.name === n), say = (t, s = 5) => { $('#caption span').textContent = t; $('#caption').classList.toggle('on', !!t); note = s; };
const pulls = (n) => { for (let i = 0; i < n; i++) setTimeout(sound.chime, i * 650); };
function begin(saved = disk.get('lundbackCase')) {
  tale = createCase(saved, (s) => { disk.put('lundbackCase', s); staging(); goal(); }); flow = createFlow(tale, { show: ui.show, close: ui.close, book: () => ui.book(), board: ui.board, notes, on: { arrival: () => roll('arrival'), descend() { tale.enter(); travel([180, -1], Math.PI); }, pull: pulls, sealed: (end) => roll(end, begone), filed() { staging(); }, work, served } }); served(null); for (const id of ['vent', 'press', 'hatch']) if (lit4[id]) work(id, false); part('room shelter fire').off = true;
  ui.bind({ c: tale, f: flow, notes }); goal();
}
ui.restart = () => { begin({}); disk.put('lundbackCase', null); ui.close(); film = hunt = null; staging(); if (zone !== 'city') travel(SPAWN, Math.PI); else Object.assign(at, { x: SPAWN[0], z: SPAWN[1], yaw: Math.PI, speed: 0 }), look.yaw = 0; };
function goal() { $('#goal').textContent = hunt ? 'Carry the proof up the stairs, unseen' : tale.next()[0]; $('#casebook').hidden = !tale.active; }
// Who and what is out, given how far the case has come.
function staging() {
  const f = film?.kind, end = tale.ending, mara = who('mara'); mara.off = f !== 'arrival' && !tale.bellReady; who('passer10').off = f !== 'arrival'; bag.visible = f === 'arrival'; who('reinette').off = !!f && f !== 'arrival'; who('passer4').off = !hunt; if (f !== 'arrival') { mara.pacing = undefined; put(mara, ...(f ? MARK : MARA)); }
  part('story sign').off = !tale.open(); part('story names').off = !(tale.reported && end === 'public'); part('story lantern').off = !(tale.reported && end === 'protected'); for (let i = 0; i < 9; i++) part('story light ' + i).off = !end || (end === 'public' ? !!f && film.t < 1 + i * 0.32 : i !== 4 || (!!f && film.t < 2));
}
function roll(kind, done) { film = { kind, t: 0, done, line: null }; keys.clear(); staging(); $('#hud').hidden = true; }
function cut() { const f = film; film = null; camera.fov = lens4(); camera.updateProjectionMatrix(); $('#dim').classList.remove('on'); $('#hud').hidden = false; say(''); staging(); place(0); f?.done?.(); }
function shoot() { // the two short scenes, on the marks they always had
  if (bag.visible) { const m = who('mara'), h = m.b.R_hand.getWorldPosition(bag.position); h.y -= 0.24; bag.rotation.y = m.root.rotation.y; }
  const tall = camera.aspect < 0.85, arr = film.kind === 'arrival', T = arr ? 8.75 : 6.8, u = Math.min(1, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.29 : film.t / T), s = u * u * (3 - 2 * u); camera.fov = arr ? (tall ? 84 : 44) : tall ? 79 : 55;
  if (arr) { camera.position.set(1.16 - 1.72 * s, 1.38 + 0.12 * s, 18.53 - 1.36 * s - (tall ? 0.77 : 0)); camera.lookAt(-0.1 - 1.76 * s, 1.04, 23.55 - 2.55 * s); } else { camera.position.set(178.65 + 2.28 * s, 1.83 - 0.26 * s, -21.99 - (tall ? 0.42 : 2.14) * s); camera.lookAt(180.96 + 1.02 * s, 2.26 - 0.79 * s, -26.04); } camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}
// The agent of the Estates comes for the sealed edition.
function begone() { hunt = createHunt(clear); staging(); goal(); say('A door opens on the landing. Someone has come for the proof.', 7); }
function act() { if (!target || trip || film || ui.busy()) return; sound.tick(); const [k, id, i] = (target.id ?? '').split(':'); if (k === 'in') { came = Number(i); travel(inside(id)); } else if (k === 'out') travel(outside(id, came)); else if (k === 'seat') sit(SEATS[id]); else if (k === 'up') rise(); else if (target.person) { chat = target.person; if (!at.seat) at.yaw = Math.atan2(chat.root.position.x - at.x, chat.root.position.z - at.z); chat.play('talk'); if (chat.id === 'mara') flow.bell(); else { const r = roomAt(at.x); flow.talk(chat.id, r?.id, r?.name); } } else flow.use(target.id); }
function hush() { sound.mute(!sound.isMuted()); $('#sound').textContent = sound.isMuted() ? 'Sound off' : 'Sound on'; }
function seek() { // the nearest thing worth a word, favouring what is ahead
  let best = null, low = 1e9; const fx = -Math.sin(look.yaw), fz = -Math.cos(look.yaw), weigh = (x, z, r, o, first = 0) => { const dx = x - at.x, dz = z - at.z, d = Math.hypot(dx, dz); if (d > r) return; const s = d - (0.9 * (dx * fx + dz * fz)) / (d || 1) - first; if (s < low) { low = s; best = o; } };
  for (const [id, x, z, r, label] of POINTS) if (!((at.seat && /^(seat|out)/.test(id)) || (id === 'printer' && !tale.ending) || (id === 'gate' && tale.entered) || (id === 'atlas' && tale.ending && !tale.known('consent')))) weigh(x, z, r, { id, label }, id === 'printer' && !tale.reported ? 3 : 0); // two people stand beside the press counter; the account comes first
  if (!hunt) for (const p of people) if (!p.off && !p.away && !p.path && Math.abs(p.root.position.y - at.y) < 2 && (p.id === 'mara' || talks(p.id))) weigh(p.root.position.x, p.root.position.z, 2, { id: p.id, person: p, label: p.id === 'mara' ? 'Speak to Mara' : 'Talk to ' + (CHATS[p.id]?.[0] ?? 'Reinette').match(/^((Father|Brother|Canon) )?\S+/)[0] }); return best ?? (at.seat ? { id: 'up', label: 'Stand up' } : null);
}
function tell(dt) {
  if (film) {
    film.t += dt; const line = FILMS[film.kind].findLast(([s]) => film.t >= s)?.[1]; if (line !== film.line) say((film.line = line), 99); staging();
    if (film.kind === 'arrival') { const m = who('mara'), y = film.t * 1.4, a = Math.min(y * 0.62, 3.1), b = Math.min(Math.max(0, y - 5) * 0.52, 2.5); m.off = film.t < 0.05; put(m, -0.38 - b, 24.1 - a, Math.PI * (1 + 0.5 * THREE.MathUtils.smoothstep(y, 4.6, 5.4))); m.pacing = y < 9.8 ? 0.8 : 0; $('#dim').classList.toggle('on', film.t > 7.9); }
    if (film.t > (film.kind === 'arrival' ? 8.75 : 6.8)) cut();
  } else if (note > 0 && (note -= dt) <= 0) say('');
  if (chat && !ui.busy()) { chat.play(chat.act); chat = null; }
  const stroke = tale.tick(ui.busy() ? 0 : dt); if (stroke) { sound.bell(stroke); $('#stroke').textContent = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][stroke]; $('#stroke').classList.remove('on'); void $('#stroke').offsetWidth; $('#stroke').classList.add('on'); if (stroke === 9) { sound.grind(); say('The ninth stroke. The wall opens.', 6); } }
  machines(dt); const open = tale.open(), was = wall; wall = damp(wall, open ? 0 : 1, 1.6, dt); if (Math.abs(wall - was) > 1e-5) { const m = part('story door'); m.position.y = -3.3 * (1 - wall); m.updateMatrix(); m.updateMatrixWorld(true); m.off = wall < 0.02; part('story sign').off = !open; }
  // Spirit vision: it strains, and shuts of itself when held too long.
  const on = (peer || keys.has('KeyQ')) && !spent && !film && !ui.busy(); strain = clamp(strain + dt * (on ? 1 / 9 : -1 / 5), 0, 1); if (strain >= 1) spent = true; else if (strain < 0.35) spent = false; sense = damp(sense, on ? 1 : 0, 6, dt); $('#strain').style.setProperty('--s', strain.toFixed(3)); $('#eye').classList.toggle('spent', spent); $('#eye').classList.toggle('on', on);
  if (hunt && !trip && !ui.busy()) { const a = who('passer4'); hunt.step(dt, { x: at.x, z: at.z, speed: at.speed, sense: sense > 0.4 }); put(a, hunt.x, hunt.z, hunt.yaw); a.pacing = hunt.speed; if (hunt.caught) { travel([180, -23.2], Math.PI); setTimeout(() => { hunt = createHunt(clear); staging(); goal(); }, 700); say('The agent turns you back to the bell. The proof is still folded inside your coat.', 7); } }
  if (!hunt && !who('passer4').off && !trip) { staging(); goal(); say(zone === 'city' ? 'The rain again. No one follows you up.' : ''); } const dread = hunt ? hunt.alert : 0; $('#dread').style.opacity = dread.toFixed(2); $('#watch').textContent = !hunt ? '' : hunt.mode === 'chase' ? 'Seen' : hunt.alert > 0.05 ? 'They are looking' : 'Unseen'; sound.mood(dt, sense, dread);
  if ((look4 = (look4 + 1) % 5) === 0) { target = trip || film || ui.busy() ? null : seek(); $('#prompt').hidden = !target; if (target) $('#prompt span').textContent = target.label; }
}
// Where spirit vision burns: unread evidence, the way to it, and anyone who hunts.
function marks() {
  const U = lens.mFinal.uniforms, m = U.uMark.value; U.uSense.value = sense; for (const v of m) v.w = 0; if (sense < 0.01) return; let n = 0; const put3 = (x, y, z, s) => { const v = V(x, y, z).applyMatrix4(camera.matrixWorldInverse); if (v.z > -0.3 || n > 6) return; const d = -v.z; v.applyMatrix4(camera.projectionMatrix); m[n++].set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, clamp(0.62 / d, 0.035, 0.3), s); };
  if (hunt) put3(hunt.x, 1.5, hunt.z, -1); const here = new Set(), room = roomAt(at.x), spot = (id) => POINTS.find((p) => p[0] === id); for (const id of tale.traces()) { const p = spot(id), z = zoneOf(p[1]), r = roomAt(p[1]); here.add(z === zone && r === room ? p : room ? spot('out:' + room.id) : zone === 'veil' ? ['up', 180, 2.3] : r ? spot(`in:${r.id}:0`) : ['down', 31.18, -4.4]); }
  for (const p of here) put3(p[1], groundY(p[1], p[2]) + 1.05, p[2], 1);
}

// ---- controls
const stick = { x: 0, y: 0 }; let drag = null;
addEventListener('pointerdown', sound.wake, true); addEventListener('keydown', sound.wake, true);
addEventListener('keydown', (e) => { if (!ready || ui.busy() || e.metaKey || e.ctrlKey) return; if (film) { if (/^(Space|Enter|Escape)$/.test(e.code) && !e.repeat) { e.preventDefault(); cut(); } return; } if (!e.repeat) { if (e.code === 'KeyE') act(); else if (e.code === 'KeyJ' && tale.active) ui.book(); else if (e.code === 'KeyM') hush(); } if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); keys.add(e.code); $('#help').classList.add('gone'); }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); peer = false; });
const c = $('canvas'); c.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.4) { stick.id = e.pointerId; stick.o = [e.clientX, e.clientY]; } else drag = e.pointerId; c.setPointerCapture(e.pointerId); });
c.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) { stick.x = clamp((e.clientX - stick.o[0]) / 45, -2, 2); stick.y = clamp(-(e.clientY - stick.o[1]) / 45, -2, 2); } else if (e.pointerId === drag) { look.yaw -= e.movementX * 0.0042; look.pitch = clamp(look.pitch + e.movementY * 0.003, -0.55, 0.85); } });
const up = (e) => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; } if (e.pointerId === drag) drag = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', (e) => { e.preventDefault(); look.dist = clamp(look.dist * (1 + e.deltaY * 0.001), 1.5, 7); }, { passive: false });

$('#prompt').onclick = act; $('#casebook').onclick = () => ui.book(); $('#sound').onclick = hush; $('#sound').textContent = sound.isMuted() ? 'Sound off' : 'Sound on'; $('#skip').onclick = cut; $('#eye').onpointerdown = (e) => { peer = true; $('#eye').setPointerCapture(e.pointerId); }; $('#eye').onpointerup = $('#eye').onpointercancel = () => { peer = false; };

// Sharpness follows the machine: lowered while that makes frames quicker, put back if it does not (a capped display).
let ratio = Math.min(devicePixelRatio, 1.25), slow = 16, since = -3, tried = null, settled = false; const lens4 = () => (camera.aspect < 1 ? 60 : 48); function fit() { camera.aspect = innerWidth / innerHeight; camera.fov = lens4(); camera.updateProjectionMatrix(); lens?.size(innerWidth, innerHeight, ratio); } addEventListener('resize', () => { ratio = Math.min(devicePixelRatio, 1.25); slow = 16; since = 0; tried = null; settled = false; fit(); });
let frozen = q.has('bare'), lastT = 0; renderer.setAnimationLoop((t) => { const gap = t - lastT, dt = Math.min(0.1, gap / 1000 || 0.016); lastT = t; if (!ready || frozen) return; if (gap < 250) { slow += (gap - slow) * 0.05; since += dt; } // longer gaps are a hidden window, not a slow machine
  if (since > 2.5 && !document.hidden && !settled) { since = 0; if (tried && slow > tried.slow * 0.93) { ratio = tried.ratio; settled = true; fit(); } else if (slow > 19 && ratio > 0.8) { tried = { slow, ratio }; ratio = Math.max(0.8, ratio - 0.15); fit(); } else settled = true; } step(Math.min(dt, 0.05)); marks(); lens.render(camera); });
// Stills and timing for checking: game.shot([x, z], yaw, pitch, dist)
window.game = { marks, get tale() { return tale; }, get flow() { return flow; }, get hunt() { return hunt; }, get film() { return film; }, ui, act, begin, begone, cut, sense(v) { peer = v; }, at, look, night, people, scene, camera, renderer, step, get lens() { return lens; }, get hero() { return hero; }, get ready() { return ready; }, freeze(v) { frozen = v; }, shot(p, yaw, pitch = -0.02, dist = 3.6, face = yaw + Math.PI, fov = 48) { frozen = true; enter(p[0]); at.seat = at.up = null; hero.seat = hero.sit = 0; at.x = p[0]; at.z = p[1]; at.y = groundY(...p); at.yaw = face; at.speed = 0; Object.assign(look, { yaw, pitch, dist, d: dist }); hero.reset(); camera.fov = fov; camera.updateProjectionMatrix(); for (let i = 0; i < 20; i++) step(1 / 60); place(0); lens.render(camera); }, fly(p, t, fov = 42) { frozen = true; camera.fov = fov; camera.updateProjectionMatrix(); camera.position.set(...p); camera.lookAt(...t); camera.updateMatrixWorld(); enter(p[0]); show(); lens.render(camera); }, sheet(list, cols = 2) { document.querySelector('#sheet')?.remove(); const src = renderer.domElement, c = document.createElement('canvas'), rows = Math.ceil(list.length / cols); c.id = 'sheet'; c.width = innerWidth * 2; c.height = innerHeight * 2; c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9'; const g = c.getContext('2d'), w = c.width / cols, h = c.height / rows; list.forEach((f, i) => { f(); const k = Math.max(w / src.width, h / src.height), sw = w / k, sh = h / k; g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, (i % cols) * w, Math.floor(i / cols) * h, w, h); }); document.body.append(c); }, cost(n = 24) { const g = renderer.getContext(), b = new Uint8Array(4), f = () => { lens.render(camera); renderer.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); }; f(); f(); const t = performance.now(); for (let i = 0; i < n; i++) f(); return +((performance.now() - t) / n).toFixed(2); } };
build().catch((e) => { console.error(e); $('#load p').textContent = 'The city could not be built: ' + e.message; });
