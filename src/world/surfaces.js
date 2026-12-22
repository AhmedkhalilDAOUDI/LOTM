// Every surface is computed, not photographed: masonry patterns are baked once on the GPU into texture arrays, then one material draws the whole city.
import * as THREE from 'three';
import { VOL } from './light.js';

const NOISE = /* glsl */`
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h2(vec2 p){ return vec2(h1(p), h1(p + 71.7)); }
float vn(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(mod(i,per)), h1(mod(i+vec2(1,0),per)), f.x), mix(h1(mod(i+vec2(0,1),per)), h1(mod(i+vec2(1,1),per)), f.x), f.y); }
float fbm(vec2 uv, float per){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(uv * per, per); per *= 2.; a *= .5; uv += .37; } return s; }`;

const SURF = /* glsl */`
struct Surf { vec3 c; float h; float r; float m; };
// Rounded block: x = inside mask, y = dome height
vec2 block(vec2 f, vec2 size, float gap, float round_){ vec2 q = abs(f - .5) * size - size * .5 + gap + round_; float d = length(max(q, 0.)) - round_ + min(max(q.x, q.y), 0.); return vec2(smoothstep(.0025, -.0025, d), smoothstep(0., -.022, d)); }
Surf surf(int id, vec2 uv){
  Surf s; float g = fbm(uv, 24.), big = fbm(uv + .3, 5.), fine = vn(uv * 256., 256.);
  if (id == 0) { // brick, 1.8 m tile
    vec2 n = vec2(8., 24.), p = uv * n; p.x += mod(floor(p.y), 2.) * .5; vec2 c = mod(floor(p), n), f = fract(p); float k = h1(c + 3.), k2 = h1(c + 19.); vec2 b = block(f + (fbm(uv, 60.) - .5) * vec2(.02, .045), vec2(.225, .075), .0045, .005);
    vec3 br = mix(vec3(.300,.140,.098), vec3(.205,.098,.076), k); br = mix(br, vec3(.355,.215,.140), step(.84, k2)); br = mix(br, vec3(.095,.070,.066), step(.88, k)); br *= .70 + .55 * g + .12 * (fine - .5);
    s.c = mix(vec3(.23,.205,.175) * (.6 + .7 * g), br, b.x); s.h = b.y * (.55 + .25 * k2) + b.x * .15 * g; s.r = mix(.95, .80 - .12 * k, b.x); s.m = 0.; return s; }
  if (id == 1 || id == 9) { // dressed ashlar (3.2 m) / cathedral stone (3 m)
    vec2 n = id == 1 ? vec2(4., 8.) : vec2(5., 10.); float row = floor(uv.y * n.y); vec2 p = vec2(uv.x * n.x + mod(row, 2.) * .5 + (id == 9 ? floor(h1(vec2(mod(row, n.y), 5.)) * 3.) * .333 : 0.), uv.y * n.y); vec2 c = mod(floor(p), n), f = fract(p); float k = h1(c + 11.), k2 = h1(c + 29.);
    vec2 b = block(f, id == 1 ? vec2(.8, .4) : vec2(.6, .3), .004, .006); float pit = smoothstep(.62, .78, vn(uv * 90., 90.)) * smoothstep(.4, .7, big);
    vec3 st = id == 1 ? mix(vec3(.44,.385,.30), vec3(.34,.30,.245), k) : mix(vec3(.315,.30,.285), vec3(.215,.21,.21), k); st *= .80 + .40 * g; st = mix(st, st * vec3(.84,.88,.80), smoothstep(.5, .75, big) * .4);
    s.c = mix(vec3(.12,.11,.10), st, b.x) * (1. - pit * .35); s.h = b.y * .6 + g * .28 + k2 * .10 * b.x - pit * .30; s.r = .86 - .12 * k2; s.m = 0.; return s; }
  if (id == 2) { // granite setts, 2.4 m
    vec2 n = vec2(12., 20.), p = uv * n; p.x += mod(floor(p.y), 2.) * .5; p += (vec2(vn(uv * 10., 10.), vn(uv * 10. + 4., 10.)) - .5) * .34; vec2 c = mod(floor(p), n), f = fract(p); float k = h1(c + 7.); vec2 j = h2(c + 40.) - .5; vec2 q = (f - .5) * vec2(.2, .12); float d = length(max(abs(q) - vec2(.2,.12) * .5 + .034 + j.x * .006, 0.)) - .026;
    float in_ = smoothstep(.004, -.004, d), dome = smoothstep(.002, -.030, d); vec3 st = mix(vec3(.17,.175,.185), vec3(.27,.255,.24), k); st = mix(st, vec3(.15,.13,.13), step(.86, h1(c + 90.))); st *= .7 + .6 * g + .2 * (fine - .5);
    s.c = mix(vec3(.055,.050,.044), st, in_); s.h = dome * .70 + dot(q, j) * 3.2 * in_ + in_ * (k * .16 + .10 * g); s.r = mix(.92, .55, in_); s.m = 0.; return s; }
  if (id == 3) { // york flags, 3 m
    vec2 n = vec2(3., 4.); float row = floor(uv.y * n.y); vec2 p = vec2(uv.x * n.x + mod(row, 2.) * .5, uv.y * n.y), c = mod(floor(p), n), f = fract(p); float k = h1(c + 5.); vec2 j = h2(c) - .5, b = block(f, vec2(1., .75), .006, .012); float crack = smoothstep(.012, .0, abs(vn(uv * 9. + 3., 9.) - .5)) * step(.62, k);
    s.c = mix(vec3(.06,.055,.05), mix(vec3(.30,.275,.235), vec3(.22,.215,.205), k) * (.62 + .72 * g), b.x) * (1. - crack * .5); s.h = b.y * .5 + g * .22 + dot(f - .5, j) * .22 * b.x - crack * .3; s.r = .72; s.m = 0.; return s; }
  if (id == 4) { // slates, 2.4 m
    vec2 n = vec2(8., 14.), p = uv * n; float row = floor(p.y); p.x += mod(row, 2.) * .5; vec2 c = mod(floor(p), n), f = fract(p); float k = h1(c + 2.), lip = .04 * h1(c + 60.); float edge = smoothstep(0., .035, f.x) * smoothstep(1., .965, f.x);
    s.c = mix(vec3(.105,.12,.145), vec3(.165,.16,.175), k) * (.65 + .7 * g); s.c = mix(s.c, vec3(.10,.115,.07), smoothstep(.55, .8, big) * .55); s.c *= mix(.35, 1., edge) * mix(.4, 1., smoothstep(0., .07 + lip, f.y)); s.h = (1. - f.y) * .75 * edge + g * .14 + k * .1; s.r = .74; s.m = 0.; return s; }
  if (id == 5) { // painted joinery, 1.6 m
    float gr = vn(vec2(uv.x * 160., uv.y * 7.), 0. + 224.), w = vn(vec2(uv.x * 48., uv.y * 3.), 144.); float chip = smoothstep(.71, .76, vn(uv * 40., 40.) * .6 + big * .5); s.c = vec3(.80) * (.72 + .34 * w) * mix(1., .82, gr); s.c = mix(s.c, vec3(.30,.24,.18), chip * .7); s.h = gr * .22 + w * .16 - chip * .3; s.r = .50 + .2 * w; s.m = 0.; return s; }
  if (id == 6) { // carved trim, 2 m
    s.c = mix(vec3(.47,.43,.36), vec3(.38,.35,.30), big) * (.78 + .44 * g); float pit = smoothstep(.66, .8, vn(uv * 70., 70.)); s.c *= 1. - pit * .25; s.h = g * .34 - pit * .25; s.r = .80; s.m = 0.; return s; }
  if (id == 7) { // cast iron, 1 m
    s.c = mix(vec3(.62), vec3(.80,.55,.38), smoothstep(.58, .78, big) * .5) * (.75 + .5 * g); s.h = vn(uv * 60., 60.) * .18 + g * .1; s.r = .46 + .25 * g; s.m = .55; return s; }
  if (id == 8) { // stucco, 2.6 m
    float crack = smoothstep(.010, .0, abs(vn(uv * 6. + 2., 6.) - .5)) * smoothstep(.45, .6, big); s.c = vec3(.56,.52,.44) * (.62 + .7 * g) * (1. - .4 * crack); s.h = g * .4 - crack * .3; s.r = .9; s.m = 0.; return s; }
  if (id == 11) { // polished floorboards, 1.92 m
    float col = floor(uv.x * 12.), fx = fract(uv.x * 12.), k = h1(vec2(col, 3.)), y = uv.y + k, end = min(fract(y), 1. - fract(y)); k = h1(vec2(col, floor(y) + 7.)); float gr = vn(vec2(uv.x * 210., uv.y * 6. + k * 40.), 1024.), w = vn(vec2(uv.x * 46., uv.y * 2.4 + k * 17.), 1024.); float gap = smoothstep(.0, .045, min(fx, 1. - fx)) * smoothstep(0., .003, end);
    s.c = vec3(.86, .80, .74) * (.62 + .30 * k) * (.74 + .36 * w) * mix(1., .84, gr) * mix(.22, 1., gap); s.h = gap * .5 + gr * .06; s.r = .40 + .18 * w + .2 * big * big; s.m = 0.; return s; }
  if (id == 12) { // French-polished joinery, 1.6 m
    float gr = vn(vec2(uv.x * 170., uv.y * 5.), 1024.), w = vn(vec2(uv.x * 30. + 2. * vn(uv * 4., 4.), uv.y * 2.), 1024.); s.c = vec3(.84) * (.74 + .34 * w) * mix(1., .86, gr); s.h = gr * .10 + w * .05; s.r = .36 + .14 * w; s.m = 0.; return s; }
  if (id == 13) { // glazed wall tile, 1.2 m
    vec2 n = vec2(8., 16.), p = uv * n; p.x += mod(floor(p.y), 2.) * .5; vec2 c = mod(floor(p), n), f = fract(p); float k = h1(c + 13.); vec2 b = block(f, vec2(.15, .075), .0018, .004); s.c = mix(vec3(.34,.32,.28), vec3(.80) * (.90 + .14 * k), b.x); s.h = b.y * .5; s.r = mix(.9, .16 + .1 * k, b.x); s.m = 0.; return s; }
  if (id == 14) { // block-printed wallpaper, 1.06 m: a leafy lozenge on a fine stripe
    vec2 p = uv * 4.; p.y += mod(floor(p.x), 2.) * .5; vec2 q = fract(p) - .5; float r = length(q * vec2(1.25, 1.)), a = atan(q.x, q.y); float fl = smoothstep(.016, -.016, r - .17 - .11 * abs(cos(a * 2.)) * cos(a * 2.)) * smoothstep(-.012, .012, abs(r - .10 - .03 * cos(a * 6.)) - .012); vec2 e = abs(q); float vine = smoothstep(.014, .0, abs(e.x + e.y * .82 - .43 - .02 * sin(q.y * 38.))); float st = .96 + .04 * step(.5, fract(uv.x * 32.)); s.c = vec3(.80) * st * (1. - .30 * max(fl, vine)) * (.90 + .18 * g); s.h = max(fl, vine) * .1; s.r = .82; s.m = 0.; return s; }
  if (id == 15) { // woven stuff, 0.6 m
    vec2 t = uv * 96.; float wv = mod(floor(t.x) + floor(t.y), 2.); vec2 f = abs(fract(t) - .5); s.c = vec3(.78) * (.80 + .22 * wv) * (.80 + .36 * g); s.h = (1. - f.x - f.y) * .5 + wv * .2; s.r = .94; s.m = 0.; return s; }
  s.c = vec3(fbm(uv, 4.), fbm(uv + .5, 8.), fbm(uv + .21, 16.)); s.h = fbm(uv + .77, 32.); s.r = 1.; s.m = 0.; return s; // 10: plain noise for weathering and fog
}`;
const LAYERS = 16, TILE = [1.8, 3.2, 2.4, 3, 2.4, 1.6, 2, 1, 2.6, 3, 1, 1.92, 1.6, 1.2, 1.06, 0.6], BUMP = [5.0, 5.0, 9.0, 4.5, 6.5, 2.2, 2.4, 1.2, 2.0, 6.5, 0, 2.2, 1.2, 2.4, 0.6, 1.0];

export function bakeSurfaces(renderer, size = 1024) {
  const make = () => { const t = new THREE.WebGLArrayRenderTarget(size, size, LAYERS, { depthBuffer: false }); Object.assign(t.texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8 }); return t; };
  const A = make(), N = make(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), u = { id: { value: 0 }, pass: { value: 0 }, bump: { value: 1 }, px: { value: 1 / size } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 vU; uniform int id, pass; uniform float bump, px;${NOISE}${SURF}
    void main(){ Surf s = surf(id, vU); if (pass == 0) { gl_FragColor = vec4(sqrt(clamp(s.c, 0., 1.)), s.h); return; }
    float e = px * 1.0, x = surf(id, fract(vU + vec2(e, 0.))).h - surf(id, fract(vU - vec2(e, 0.) + 1.)).h, y = surf(id, fract(vU + vec2(0., e))).h - surf(id, fract(vU - vec2(0., e) + 1.)).h;
    vec3 n = normalize(vec3(-x * bump, -y * bump, 1.)); gl_FragColor = vec4(n.xy * .5 + .5, s.r, s.m); }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; scene.add(quad); const keep = renderer.getRenderTarget();
  for (const [p, t] of [[0, A], [1, N]]) for (let i = 0; i < LAYERS; i++) { t.texture.generateMipmaps = i === LAYERS - 1; u.id.value = i; u.pass.value = p; u.bump.value = BUMP[i] * 0.5; renderer.setRenderTarget(t, i); renderer.render(scene, cam); }
  renderer.setRenderTarget(keep); mat.dispose(); return { A: A.texture, N: N.texture };
}

// Shared by city, people and rain. `night` holds the light grid and the weather.
export const night = { tLamp: { value: null }, tDir: { value: null }, uO: { value: new THREE.Vector3(...VOL.o) }, uS: { value: new THREE.Vector3(...VOL.n).multiplyScalar(VOL.s) }, uTime: { value: 0 }, uMirror: { value: 0 }, uWet: { value: 1 }, uLampGain: { value: 1 }, uFogCol: { value: new THREE.Color(0.030, 0.043, 0.064) }, tA: { value: null }, tN: { value: null }, tSign: { value: null }, tMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() } };
const GRID = 'varying vec3 vWP; uniform mediump sampler3D tLamp, tDir; uniform vec3 uO, uS, uFogCol; uniform float uTime, uMirror, uWet, uLampGain;';
const LIT = (floor, soft) => /* glsl */`
  { vec3 wn = inverseTransformDirection(normal, viewMatrix), g = (vWP + wn * .38 - uO) / uS; vec4 lc = textureLod(tLamp, g, 0.), ld = textureLod(tDir, g, 0.); float inside = step(0., min(g.x, g.z)) * step(max(max(g.x, g.z), g.y), 1.); lc = mix(vec4(0., 0., 0., 1.), lc, inside); lc.rgb *= uLampGain * 3.4; ${soft ? 'lc.rgb = lc.rgb * 1.5 / (1. + 1.35 * max(lc.r, max(lc.g, lc.b))); lc.rgb = mix(vec3(dot(lc.rgb, vec3(.33))), lc.rgb, .72);' : ''}
    float open = max(lc.a, ${floor}); reflectedLight.indirectDiffuse *= open; reflectedLight.indirectSpecular *= open;
    vec3 ldv = ld.xyz * 2. - 1.; IncidentLight lamp; lamp.visible = true; lamp.color = lc.rgb * ld.a * PI; lamp.direction = normalize((viewMatrix * vec4(ldv + vec3(0., .001, 0.), 0.)).xyz); RE_Direct(lamp, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    reflectedLight.indirectDiffuse += lc.rgb * (1.15 - ld.a) * .8 * material.diffuseColor; }`;
const FADE = 'gl_FragColor.rgb = clamp(gl_FragColor.rgb, 0., 40.); if (uMirror > .5) { float fd = length(vWP - cameraPosition); gl_FragColor.rgb = mix(uFogCol, gl_FragColor.rgb, exp(-fd * .022)); }\n';

// Adds the light grid to any standard material (characters use this with their own shader left intact).
export function lit(m, floor = 0.0) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => { before?.call(m, s, r); wire(s, floor, true); }; m.customProgramCacheKey = () => (key ? key() : '') + 'night7' + floor; return m;
}
function wire(s, floor, soft = false) {
  Object.assign(s.uniforms, night); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GRID}`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${LIT(floor.toFixed(2), soft)}`).replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${FADE}`);
  // The lens takes locks of hair for creases and speckles them, so skin and hair, which carry baked shading, opt out through alpha.
  if (s.fragmentShader.includes('gKind')) s.fragmentShader = s.fragmentShader.replace(FADE, `${FADE}if (gKind > .5 && gKind < 2.5) gl_FragColor.a = 0.;\n`);
}

const CITY_PARS = /* glsl */`
varying vec4 vTint, vMat; varying vec2 vUv2; uniform mediump sampler2DArray tA, tN; uniform sampler2D tSign, tMirror; uniform mat4 uMirrorM;
float hh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
const float TILE[${LAYERS}] = float[${LAYERS}](${TILE.map((t) => t.toFixed(2)).join(',')});
vec4 cloudy(vec2 p){ return texture(tA, vec3(p, 10.)); }
float wave(vec2 p, float T){ return cloudy(p * .045 + T * vec2(.006, .010)).r * 1.3 + cloudy(p.yx * .13 - T * vec2(.016, .009)).g * .8 + cloudy(p * .37 + T * vec2(-.030, .034)).r * .34; }
vec3 tangentRay(vec3 V, mat3 T){ return vec3(dot(V, T[0]), dot(V, T[1]), dot(V, T[2])); }
// A lamplit room traced behind the pane: no geometry, just walls, a table lamp, curtains.
vec3 room(vec2 uv, vec3 rd, float seed, float lit_, bool shop){
  vec3 size = shop ? vec3(3.2, 2.7, 2.4) : vec3(2.2, 2.6, 2.6), ro = vec3(uv.x + (size.x - 1.) * .5, uv.y + .75, 0.); vec3 d = vec3(rd.xy, max(.05, -rd.z)); vec3 t3 = vec3((d.x > 0. ? size.x - ro.x : -ro.x) / (abs(d.x) < 1e-3 ? 1e-3 : d.x), (d.y > 0. ? size.y - ro.y : -ro.y) / (abs(d.y) < 1e-3 ? 1e-3 : d.y), size.z / d.z); float t = min(t3.x, min(t3.y, t3.z)); vec3 q = ro + d * t;
  vec3 wall = mix(vec3(.55,.36,.22), mix(vec3(.30,.38,.30), vec3(.52,.22,.17), step(.5, fract(seed * 7.3))), step(.4, fract(seed * 3.7))); vec3 c; float trade = shop ? floor((seed - .013) * 255. / 32. + .01) : -1.; if (shop) wall = trade == 3. ? mix(vec3(.16,.27,.20), vec3(.38,.15,.13), step(.5, fract(seed * 17.3))) : vec3(.30,.18,.10);
  if (t == t3.y) c = d.y > 0. ? (shop ? vec3(.26,.20,.14) : vec3(.62,.52,.40)) : vec3(.22,.13,.08); else { c = wall * (.82 + .18 * step(.5, fract((q.x + q.z) * 4.))); c = mix(c, vec3(.18,.10,.06), step(q.y, .9)); if (t == t3.z) { vec2 f = abs(q.xy - vec2(size.x * (.3 + .4 * fract(seed * 5.1)), 1.75)); c = mix(c, vec3(.10,.07,.05), step(max(f.x / .34, f.y / .26), 1.)); c = mix(c, vec3(.42,.38,.26) * (.6 + .5 * hh(floor(q.xy * 14.))), step(max(f.x / .28, f.y / .20), 1.)); } }
  if (trade == 1.) { vec2 g = q.xy / vec2(.24, .19), id = floor(g), f = fract(g); float k = hh(id + seed); if (t == t3.z) c = q.y < 1.1 ? mix(vec3(.20,.11,.06), vec3(.27,.16,.09), step(.12, fract(q.x * 1.6)) * step(.2, q.y)) : mix(vec3(.24,.14,.075), mix(vec3(.035,.022,.014), vec3(.50,.43,.31) * (.7 + .3 * hh(id + 5.)), step(.45, k) * step(f.y, .22 + .5 * k)), step(.10, f.x) * step(.12, f.y)); }
  if (trade == 2.) { vec2 g = vec2(q.x / .135, q.y / .46), id = floor(g), f = fract(g); float k = hh(id + seed), hgt = .42 + .30 * k, w = f.y < hgt * .68 ? .36 : .13; vec3 jar = k < .35 ? vec3(.13,.26,.15) : k < .62 ? vec3(.46,.25,.08) : k < .85 ? vec3(.50,.46,.38) : vec3(.20,.24,.34); if (t == t3.z) c = f.y > .90 ? vec3(.24,.14,.075) : mix(vec3(.10,.058,.034), jar * (.55 + .75 * smoothstep(.36, .0, abs(f.x - .42))), step(abs(f.x - .5), w) * step(f.y, hgt) * step(.10, hh(id + 7.))); }
  if (trade == 0.) { float sh = step(.35, abs(fract(q.y * 2.1) - .5)); if (t == t3.z) c = mix(mix(vec3(.10,.055,.03), mix(vec3(.34,.13,.08), mix(vec3(.12,.20,.15), vec3(.42,.33,.18), hh(floor(vec2(q.x * 9., q.y * 2.1)) + 3.)), hh(floor(vec2(q.x * 9., q.y * 2.1)) + seed)), step(.18, fract(q.x * 9.)) * step(.2, fract(q.y * 2.1)) * step(fract(q.y * 2.1), .5 + .4 * hh(floor(vec2(q.x * 9., q.y * 2.1))))), vec3(.20,.11,.06), sh * .8); }
  vec3 lampP = vec3(size.x * (.35 + .3 * fract(seed * 9.7)), shop ? 2.25 : 1.75, size.z * .5); vec3 l = q - lampP; float fall = 1.7 / (.55 + dot(l, l)); float along = dot(lampP - ro, d) / dot(d, d); vec3 near_ = ro + d * clamp(along, 0., t) - lampP; float halo = shop ? .030 / (dot(near_, near_) + .10) : .020 / (dot(near_, near_) + .016);
  if (shop) c = c * c * 3.4;
  return (c * fall + vec3(1., .72, .38) * halo * 1.6) * vec3(1., .66, .33) * lit_;
}
float puddle;`;

export function cityMaterial(ground = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  m.customProgramCacheKey = () => 'city-16' + ground;
  m.onBeforeCompile = (s) => {
    wire(s, 0.02);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aTint, aMat; varying vec4 vTint, vMat; varying vec2 vUv2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint = aTint; vMat = aMat; vUv2 = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${CITY_PARS}`)
      .replace('#include <map_fragment>', /* glsl */`
        int L = int(vMat.x + .5), kind = int(vMat.y + .5); float seed = vMat.z / 255. + .013, glow = vMat.w / 255.; vec3 suv = vec3(vUv2 / TILE[L], float(L)); vec4 tx = texture(tA, suv), tn = texture(tN, suv); vec3 emit = vec3(0.);
        vec4 w1 = cloudy(vWP.xz * .031 + vWP.y * vec2(.017, .043)), w2 = cloudy(vec2(vWP.x + vWP.z, vWP.y * .14) * .19); vec3 tint = vTint.rgb * vTint.rgb; diffuseColor.rgb = tx.rgb * tx.rgb * tint;
        if (kind == 7) { float st = step(.5, fract(vUv2.x * 2.2)); diffuseColor.rgb = mix(tint, vec3(.62,.57,.46), st * glow) * (.7 + .4 * w1.g); }
        diffuseColor.rgb *= mix(mix(.84, 1.08, w1.r), mix(.62, 1.22, w1.r) * mix(1., .55, smoothstep(.45, .75, w2.g) * .8), uWet); // soot and rain streaks
        puddle = 0.;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tn.b;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = tn.a;')
      .replace('#include <normal_fragment_maps>', /* glsl */`
        vec3 wgeo = inverseTransformDirection(normal, viewMatrix); float up = smoothstep(.55, .95, wgeo.y);
        vec3 dp1 = dFdx(vWP), dp2 = dFdy(vWP); vec2 du1 = dFdx(vUv2), du2 = dFdy(vUv2); vec3 p2 = cross(dp2, wgeo), p1 = cross(wgeo, dp1), T = p2 * du1.x + p1 * du2.x, B = p2 * du1.y + p1 * du2.y; float im = inversesqrt(max(dot(T, T), dot(B, B)) + 1e-20); T *= im; B *= im;
        vec3 vdir = normalize(vWP - cameraPosition); vec3 tnrm = vec3(tn.xy * 2. - 1., 0.); tnrm.z = sqrt(max(.05, 1. - dot(tnrm.xy, tnrm.xy)));
        if (kind == 0 || kind == 7) {
          puddle = 0.;
          #ifdef GROUND
          float pn = cloudy(vWP.xz * .043).r * .62 + cloudy(vWP.zx * .11 + .3).g * .38; puddle = smoothstep(.485, .60, pn - tx.a * .055 + (L == 3 ? -.035 : 0.)) * uWet; tnrm.xy *= 1. - puddle * .97;
          if (L == 6) { puddle = 1.; vec2 a = vWP.xz * .16, b2 = vWP.xz * .43; tnrm.xy = (cloudy(a + uTime * vec2(.010, .014)).rg + cloudy(b2 - uTime * vec2(.021, .012)).gb - .96) * .16; }
          vec2 rp = vWP.xz * 3.2; for (int i = 0; i < 2; i++) { vec2 c = floor(rp), f = fract(rp) - .5; float r = hh(c + float(i) * 17.), t = fract(uTime * (.9 + r * .5) + r * 7.); vec2 o = f - (vec2(r, hh(c + 5.)) - .5) * .5; float d = length(o), w = sin((d - t * .42) * 62.) * smoothstep(.09, 0., abs(d - t * .42)) * (1. - t); tnrm.xy += o / (d + .01) * w * .22 * puddle * smoothstep(16., 5., length(vWP - cameraPosition)); rp = rp * 1.31 + 7.3; }
          #endif
          vec3 nw = normalize(T * tnrm.x + B * tnrm.y + wgeo * tnrm.z); normal = normalize((viewMatrix * vec4(nw, 0.)).xyz);
          float soak = uWet * mix(.42 * smoothstep(.35, .7, w1.g), .95, up); diffuseColor.rgb *= mix(1., .52, soak); roughnessFactor = mix(roughnessFactor, roughnessFactor * .42 + .06, soak); roughnessFactor = mix(roughnessFactor, .045, puddle); diffuseColor.rgb *= 1. - .55 * puddle;
        } else {
          vec3 rd = vec3(dot(vdir, T), dot(vdir, B), dot(vdir, wgeo)); vec2 q = vUv2; metalnessFactor = 0.;
          if (kind == 1 || kind == 6) { roughnessFactor = .10; vec2 wob = (cloudy(vUv2 * .21 + seed).rg - .5) * .05; normal = normalize(normal + (viewMatrix * vec4(T * wob.x + B * wob.y, 0.)).xyz); diffuseColor.rgb = vec3(.012,.015,.018);
            if (glow > .01) { emit = room(q, rd, seed, glow * 1.9, kind == 6); if (kind == 1) { float cw = tint.r * 1.2, side = min(q.x, cw - q.x), fold = .5 + .5 * sin(q.x * 58. + sin(q.y * 3.) * .8); vec3 cur = mix(vec3(.50,.17,.10), vec3(.55,.42,.24), step(.5, fract(seed * 4.7))) * (.45 + .55 * fold) * vec3(1.,.66,.36) * glow * .95; float draw = cw * (.12 + .24 * fract(seed * 13.7)); emit = mix(emit, cur, smoothstep(draw + .015, draw, side)); if (fract(seed * 23.1) > .55) emit = mix(emit, vec3(1.,.62,.30) * glow * (.40 + .20 * fold), step(tint.g * 2.4 * (.35 + .4 * fract(seed * 31.)), q.y)); } } }
          else if (kind == 2) { vec4 sg = texture(tSign, vUv2); diffuseColor.rgb = sg.rgb * sg.rgb; float gold = smoothstep(.28, .5, sg.r - sg.b) * step(.45, sg.r); roughnessFactor = mix(.42, .30, gold); emit = diffuseColor.rgb * glow; }
          else if (kind == 4) { diffuseColor.rgb = tint * .3; emit = tint * glow * 9.; roughnessFactor = .4; }
          else if (kind == 8) { // the street at night, seen from a warm room: fog, far lamps out of focus, rain running down the pane
            vec2 way = rd.xy / max(.25, -rd.z); float drip = 0.; for (int i = 0; i < 2; i++) { vec2 c = vec2(q.x * (17. + float(i) * 14.), q.y * (1.1 + float(i) * .7)); float id = hh(vec2(floor(c.x), seed * 40. + float(i))); c.y += uTime * (.05 + .16 * id) + id * 9.; float f = fract(c.y), w = abs(fract(c.x) - .5 + .16 * sin(c.y * 5. + id * 9.)); drip = max(drip, smoothstep(.20, .02, w) * smoothstep(.72, 1., 1. - f) * step(.35, hh(vec2(floor(c.y), id * 50.)))); }
            vec2 bend = vec2(drip * .5, -drip * .9); emit = mix(vec3(.034,.044,.062), vec3(.016,.024,.042), smoothstep(.2, 2.6, q.y + way.y * 1.5)) * 2.1;
            for (int i = 0; i < 3; i++) { float D = 5. + float(i) * 6.; vec2 g = (q + bend + way * D + seed * 31.) / vec2(2.6 + float(i) * .8, 60.), id = floor(g); float x = (fract(g.x) - .5) * (2.6 + float(i) * .8) + (hh(id + float(i) * 7.) - .5) * 1.4, y = q.y + bend.y + way.y * D - .55 - .7 * hh(id + 3.); float r = length(vec2(x, y)), k = step(.40, hh(id + float(i) * 13. + 1.)); emit += k * vec3(1.,.56,.22) * (smoothstep(.40 + .06 * float(i), .16, r) * .30 + .20 / (r * r * 1.6 + .30)) / (1. + float(i) * .7); }
            emit *= 1. + drip * .6; emit *= .6 + .4 * cloudy(q * .5 + seed).g; diffuseColor.rgb = vec3(.012,.015,.018); roughnessFactor = .55; }
          else { vec3 gc; float lead; // leaded glass
            if (kind == 5) { float r = length(q), a = atan(q.y, q.x) / 6.28318; float ring_ = r < .30 ? 0. : r < .66 ? 1. : 2., n = ring_ == 0. ? 6. : ring_ == 1. ? 12. : 24.; float s_ = fract(a * n + (ring_ == 1. ? .5 : 0.)), id = floor(a * n + (ring_ == 1. ? .5 : 0.)); lead = min(min(abs(r - .30), abs(r - .66)) * 14., min(s_, 1. - s_) * r * 26. / n * 6.); float k = hh(vec2(mod(id, n), ring_)); gc = ring_ == 0. ? vec3(1.,.62,.16) : ring_ == 1. ? (mod(id, 2.) < 1. ? vec3(.12,.26,1.) : vec3(.95,.11,.10)) : (k > .6 ? vec3(1.,.66,.20) : k > .3 ? vec3(.10,.30,.95) : vec3(.08,.60,.55)); }
            else { vec2 g = vec2(q.x * 7.2, q.y * 5.4); vec2 c = floor(g); float best = 9., sec = 9.; vec2 id; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = c + vec2(x, y), pt = o + .2 + .6 * vec2(hh(o + seed * 91.), hh(o + 9.)); float d = length(g - pt); if (d < best) { sec = best; best = d; id = o; } else sec = min(sec, d); } lead = (sec - best) * 4.2; float k = hh(id + seed * 37.); gc = k < .46 ? mix(vec3(.05,.12,.62), vec3(.12,.34,.80), hh(id + 3.)) : k < .62 ? vec3(.70,.06,.05) : k < .84 ? vec3(1.,.60,.22) : vec3(.07,.34,.26); float fig = smoothstep(.34, .10, abs(q.x - .6)) * step(.5, fract(q.y * .42 + seed)); gc = mix(gc, vec3(1.,.70,.34), fig * .55); }
            float body = .55 + .75 * cloudy(q * .35 + seed).g; emit = gc * smoothstep(.25, .9, lead) * glow * body * .85; diffuseColor.rgb = vec3(.02); roughnessFactor = mix(.75, .22, uWet); }
        }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = emit;')
      .replace('#include <aomap_fragment>', /* glsl */`
        if (kind == 1 || kind == 6) reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(.16)); if (kind == 0 && L != 7) reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(.55));
        float ao = vTint.a * vTint.a; reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; reflectedLight.directDiffuse *= mix(1., ao, .5);
        #ifdef GROUND
        if (uMirror < .5) { vec4 mp = uMirrorM * vec4(vWP, 1.); vec2 mu = mp.xy / mp.w; vec3 nw2 = inverseTransformDirection(normal, viewMatrix); float dist = length(vWP - cameraPosition), rough = mix(.62, .10, puddle); mu += nw2.xz * vec2(.075, .11) * mix(1., .55, puddle) * smoothstep(0., 4., dist);
          float lod = mix(4.2, .4, puddle); vec3 rf = vec3(0.); float hgt = 1. / 512.; for (int i = 0; i < 4; i++) rf += textureLod(tMirror, clamp(mu + vec2(0., (float(i) - 1.5) * hgt * (L == 6 ? 34. : mix(3., 26., 1. - puddle))), .002, .998), lod).rgb * .25;
          reflectedLight.directDiffuse *= 1.35; float fr = pow(1. - max(0., dot(normalize(cameraPosition - vWP), mix(vec3(0., 1., 0.), nw2, .35))), 5.); fr = mix(.035, 1., fr) * mix(.62, 1., puddle) * mix(.55, 1., tx.a); reflectedLight.indirectSpecular = reflectedLight.indirectSpecular * .12 + rf * min(1., fr * 1.5);
          if (L == 6) { vec2 wp = vWP.xz; float w0 = wave(wp, uTime); vec2 gr = vec2(wave(wp + vec2(.22, 0.), uTime) - w0, wave(wp + vec2(0., .22), uTime) - w0) * 3.2 / (1. + dist * .018); vec3 wn = normalize(vec3(-gr.x, 1., -gr.y)), wv = normalize(cameraPosition - vWP); float wf = .03 + .97 * pow(1. - max(0., dot(wv, wn)), 4.); vec2 m0 = mp.xy / mp.w; vec3 rr = vec3(0.); for (int i = 0; i < 9; i++) { float o = (float(i) - 4.) / 4.; rr += textureLod(tMirror, clamp(m0 + vec2(gr.x * .10 + o * gr.y * .03, gr.y * .16 + o * .085), .002, .998), 1.).rgb / 9.; } reflectedLight.directDiffuse *= .3; reflectedLight.indirectSpecular = rr * (.10 + 1.5 * wf) + vec3(.030, .046, .066) * wf * (.7 + max(0., gr.x + gr.y) * 1.6); } }
        #endif`);
    if (ground) s.fragmentShader = '#define GROUND\n' + s.fragmentShader;
  };
  return m;
}
export function gridTextures({ rgb, dir, vol }) {
  const half = new Uint16Array(rgb.length); for (let i = 0; i < rgb.length; i++) half[i] = THREE.DataUtils.toHalfFloat(rgb[i]);
  const mk = (d, t) => { const x = new THREE.Data3DTexture(d, ...vol.n); Object.assign(x, { format: THREE.RGBAFormat, type: t, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true }); return x; }; return { lamp: mk(half, THREE.HalfFloatType), dir: mk(dir, THREE.UnsignedByteType), o: new THREE.Vector3(...vol.o), s: new THREE.Vector3(...vol.n).multiplyScalar(vol.s) };
}
export function lightWith(g) { night.tLamp.value = g.lamp; night.tDir.value = g.dir; night.uO.value.copy(g.o); night.uS.value.copy(g.s); }
