import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Character } from './chars/character.js';
import { CAST } from './chars/cast.js';
import { MAIN, STORY, TOWN, CROWD } from './chars/people.js';

const q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s);
const renderer = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(14, 1, 0.1, 60), controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.minDistance = 0.9; controls.maxDistance = 14;

// Backdrop: the cool grey sweep from the reference.
const sky = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'varying vec3 p; void main(){ float h = normalize(p).y; vec3 c = mix(vec3(.046,.054,.060), vec3(.060,.073,.082), smoothstep(-.02,.16,h)); c = mix(c, vec3(.20,.22,.23), smoothstep(.02,-.06,h)); gl_FragColor = vec4(c,1.);\n#include <colorspace_fragment>\n }' })); scene.add(sky);
const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#767d80', roughness: 0.75, transparent: true })); floor.receiveShadow = true; floor.material.color.multiplyScalar(0.42);
floor.material.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = smoothstep(8.5, 2.5, length(vR));'); };
scene.add(floor);
const env = new THREE.Scene(); env.background = new THREE.Color('#30363b');
for (const [x, y, z, w, h, c, i] of [[0, 6, 1, 7, 7, '#dfe6ee', 2.6], [-6, 2.5, 3, 4, 6, '#f1e9e2', 1.7], [6, 2, -4, 3, 6, '#c8d4ff', 3], [-6, 2, -4, 3, 6, '#ffffff', 3], [0, -4, 0, 9, 9, '#8d9396', 0.5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 1, 0); env.add(m); }
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, 0.03).texture; scene.environmentIntensity = 0.62;
const light = (c, i, p, shadow) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); l.target.position.set(0, 0.9, 0); scene.add(l, l.target); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(4096, 4096); Object.assign(l.shadow.camera, { left: -1.4, right: 1.4, top: 1.4, bottom: -1.4, near: 1, far: 14 }); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.022; l.shadow.radius = 5; } return l; };
light('#fff1e4', 2.1, [-2.2, 3.6, 4.6], true); light('#e8edf5', 0.55, [3.2, 1.6, 5.0]); light('#ffffff', 2.3, [-3.4, 3.2, -4.0]); light('#dfe6ff', 2.5, [3.6, 3.4, -3.8]);

const VIEWS = { full: [[0, 1.02, 8.5], [0, 0.93, 0]], face: [[0, 1.56, 1.75], [0, 1.545, 0]], bust: [[0.25, 1.45, 3.2], [0, 1.36, 0]], three: [[1.05, 1.60, 1.45], [0, 1.545, 0]], side: [[1.9, 1.56, 0], [0, 1.54, 0]], back: [[0, 1.3, -8.5], [0, 0.93, 0]], dress: [[-1.2, 0.9, 5], [0, 0.55, 0]], hand: [[1.5, 1.0, 1.6], [0.24, 0.85, 0.02]], feet: [[1.2, 0.5, 2.4], [0, 0.16, 0]], quarter: [[4.6, 1.2, 7.1], [0, 0.93, 0]] };
let hero, name, speed = 0, spin = false, frozen = null;
export function show(id, quality = 1, fine) { if (hero) { scene.remove(hero.root); hero.material.dispose(); } name = id; hero = new Character(CAST[id], quality, fine); scene.add(hero.root); if (window.studio) window.studio.hero = hero; mark(); }
let shown = 'full';
export function view(v) { shown = v; const [p, t] = VIEWS[v], y = (hero.frame.H[1] - 1.566) * (['full', 'back', 'quarter', 'dress', 'feet'].includes(v) ? 0 : 1); camera.position.set(p[0], p[1] + y, p[2]); controls.target.set(t[0], t[1] + y, t[2]); controls.update(); }
const MOODS = { calm: { smile: 0.35 }, smile: { smile: 1, squint: 0.55, raise: 0.3 }, stern: { smile: -0.5, anger: 1, squint: 0.25 }, surprised: { smile: 0, raise: 1.1 }, worried: { smile: -0.6, anger: -1.2, raise: 0.4 } };
const ACTS = { idle: [0, 'idle'], walk: [1.25, 'idle'], run: [3.6, 'idle'], talk: [0, 'talk'], think: [0, 'think'], greet: [0, 'greet'] };
let act = 'idle', mood = 'calm';
export function perform(a) { act = a; speed = ACTS[a][0]; hero.play(ACTS[a][1]); mark(); }
export function feel(m) { mood = m; hero.mood = { smile: 0, squint: 0, anger: 0, raise: 0, ...MOODS[m] }; mark(); }
function row(el, items, fn, label = (x) => x) { el.replaceChildren(...items.map((i) => { const b = document.createElement('button'); b.textContent = label(i); b.dataset.k = i; b.onclick = () => fn(i); return b; })); }
function mark() { $('#who').value = name; for (const [id, v] of [['#acts', act], ['#moods', mood]]) for (const b of document.querySelectorAll(id + ' button')) b.setAttribute('aria-pressed', b.dataset.k === v); $('#name').textContent = CAST[name].name; $('#role').textContent = CAST[name].role; }
const meet = (i) => { show(i); perform(act); feel(mood); view(shown); }, ids = Object.keys(CAST), turn = (d) => meet(ids[(ids.indexOf(name) + d + ids.length) % ids.length]);
$('#who').replaceChildren(...[['Main cast', [CAST.investigator, CAST.cattleya, ...MAIN]], ['Story', STORY], ['Townspeople', TOWN], ['Crowd', CROWD]].map(([label, list]) => { const g = document.createElement('optgroup'); g.label = label; g.append(...list.map((d) => new Option(d.name, d.id))); return g; }));
$('#who').onchange = (e) => meet(e.target.value); $('#prev').onclick = () => turn(-1); $('#next').onclick = () => turn(1);
row($('#acts'), Object.keys(ACTS), perform); row($('#moods'), Object.keys(MOODS), feel); row($('#views'), ['full', 'bust', 'face', 'side', 'back'], view); $('#spin').onclick = () => { spin = !spin; $('#spin').setAttribute('aria-pressed', spin); };

show(q.get('c') ?? Object.keys(CAST)[0]); perform(q.get('a') ?? 'idle'); feel(q.get('m') ?? 'calm'); view(q.get('v') ?? 'full'); if (q.has('bare')) $('#ui').hidden = true;
function size() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } addEventListener('resize', size); size();
const clock = new THREE.Timer();
function step(dt) { controls.update(); camera.updateMatrixWorld(); if (spin) hero.root.rotation.y += dt * 0.6; hero.update(dt, { speed, look: camera.position, camera }); renderer.render(scene, camera); }
renderer.setAnimationLoop(() => { clock.update(); const dt = clock.getDelta(); if (frozen === null) step(dt); });
// Deterministic stills for side-by-side comparison: studio.shot('face', 'walk', 1.3)
window.studio = { hero, renderer, scene, camera, show, view, perform, feel, step, freeze(v) { frozen = v ? 1 : null; }, shot(v, a = 'idle', t = 1, yaw = 0) { frozen = 1; hero.root.rotation.y = yaw; view(v); perform(a); hero.blinkAt = 99; hero.blink = 0; for (let i = 0; i < t * 60; i++) { controls.update(); hero.update(1 / 60, { speed, look: camera.position, camera }); } step(1e-4); return renderer.info.render; } };
// Contact sheet for reviewing many poses at once: studio.sheet([[view, action, seconds, yaw, mood], ...], columns)
// Several people side by side: studio.line(['klein', 'xio'], 'face')
window.studio.line = (ids, v = 'full', a = 'idle', t = 1, yaw = 0, cols = ids.length, m = 'calm') => window.studio.sheet(ids.map((id) => [v, a, t, yaw, m, () => { show(id); hero = window.studio.hero; }]), cols);
window.studio.sheet = (list, cols = 4, crop = [0, 0, 1, 1]) => {
  document.querySelector('#sheet')?.remove(); const src = renderer.domElement, c = document.createElement('canvas'), rows = Math.ceil(list.length / cols), w = innerWidth / cols, h = innerHeight / rows, r = Math.min(devicePixelRatio, 2);
  c.id = 'sheet'; c.width = innerWidth * r; c.height = innerHeight * r; c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9'; const g = c.getContext('2d');
  list.forEach(([v, a, t, yaw = 0, m = 'calm', extra], i) => { extra?.(hero); feel(m); window.studio.shot(v, a, t, yaw); const W = src.width * crop[2], H = src.height * crop[3], k = Math.max((w * r) / W, (h * r) / H), sw = (w * r) / k, sh = (h * r) / k; g.drawImage(src, src.width * crop[0] + (W - sw) / 2, src.height * crop[1] + (H - sh) / 2, sw, sh, (i % cols) * w * r, Math.floor(i / cols) * h * r, w * r, h * r); });
  document.body.append(c);
};
