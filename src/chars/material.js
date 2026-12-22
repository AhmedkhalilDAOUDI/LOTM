// One shader for skin, hair, cloth and metal, so a whole character is a single draw call.
// Facial features are drawn analytically in head space: crisp at any distance, and blink/gaze/speech are just uniforms.
import * as THREE from 'three';

const VERT_HEAD = /* glsl */`
attribute vec4 aMat; attribute vec3 aExt;
centroid varying vec4 vM; centroid varying vec3 vE; centroid varying vec2 vU; centroid varying vec3 vT; centroid varying vec3 vB;
#include <common>`;

const FRAG_HEAD = /* glsl */`
centroid varying vec4 vM; centroid varying vec3 vE; centroid varying vec2 vU; centroid varying vec3 vT; centroid varying vec3 vB;
uniform vec3 uCam; uniform vec4 uEye; uniform vec4 uLid; uniform vec4 uIris; uniform vec4 uBrow; uniform vec4 uMouth;
uniform vec3 uIrisA, uIrisB, uLashC, uBrowC, uLipC, uSkinShade; uniform vec4 uLive; uniform vec4 uMood; uniform vec2 uGaze; uniform vec3 uBlush; uniform vec2 uAged;
uniform vec3 uSkull; float gKind; vec3 gT; float gHairShift;
// Illustrated hair: tapered highlight blades on a ring round the crown (after Humanoit, MIT).
float blade(float x, float arc, float c, float w, float h){ float d = abs(x - c + .52 * arc) / w + pow(abs(arc / h), 1.75), a = max(.10, .55 * fwidth(d)); return 1. - smoothstep(1. - a, 1. + a, d); }
#include <common>
float bandS(float d, float h, float a){ return smoothstep(-a, a, d) * smoothstep(-a, a, h - d); }
void paintFace(vec3 p, inout vec3 col, inout float rough, inout vec3 glow){
  float aa = max(fwidth(p.y), fwidth(p.x)) * 0.8 + 1e-5, sd = p.x < 0. ? -1. : 1.;
  // blush and soft nose modelling
  vec2 bq = (vec2(abs(p.x), p.y) - uBlush.xy) / vec2(.017, .011);
  col = mix(col, col * vec3(1.04, .70, .68), exp(-dot(bq, bq)) * uBlush.z);
  vec2 nq = (p.xy - vec2(0., uMouth.w)) / vec2(.0052, .0042);
  col = mix(col, col * vec3(1.02, .84, .80), exp(-dot(nq, nq)) * .40);
  vec2 ns = vec2(p.x, p.y - uMouth.w + .0040 + 60. * p.x * p.x) / vec2(.0029, .0010);
  col = mix(col, uSkinShade * vec3(.62, .42, .42), exp(-dot(ns, ns)) * .95);
  vec2 nh = vec2(p.x + .0006, p.y - uMouth.w - .0016) / vec2(.0010, .0013); col = mix(col, min(col * 1.25, vec3(1.)), exp(-dot(nh, nh)) * .8);

  // stubble, and the folds that come with age
  if (uAged.y > 0.) { float lipz = 1. - smoothstep(.55, 1., length(vec2(p.x / (uMouth.z * 1.05), (p.y - uMouth.y + .001) / .0065))), jawz = smoothstep(-.034, -.047, p.y - .30 * max(abs(p.x) - .030, 0.) ) * smoothstep(.0, .02, p.z); col = mix(col, col * vec3(.60, .58, .60), jawz * (1. - lipz) * uAged.y); }
  if (uAged.x > 0.) {
    float ax = abs(p.x), t = clamp((p.y + .036) / -.020, 0., 1.), fx = .0135 + .0095 * t + .0020 * sin(t * 3.14), nf = exp(-pow((ax - fx) / .0011, 2.)) * smoothstep(-.033, -.038, p.y) * smoothstep(-.062, -.052, p.y);
    vec2 bg = vec2((ax - uEye.x + .003) / (uEye.z * .85), 0.); float by0 = uEye.y - uLid.y - .0050 - .0030 * (1. - bg.x * bg.x), bag = exp(-pow((p.y - by0) / .0009, 2.)) * smoothstep(1., .5, abs(bg.x));
    float crow = 0.; for (int i = 0; i < 3; i++) { float k = float(i) - 1., cx = (ax - uEye.x - uEye.z * 1.12) / .008; crow += exp(-pow((p.y - uEye.y - k * (.0022 + .003 * cx)) / .0006, 2.)) * smoothstep(0., .2, cx) * smoothstep(1., .5, cx); }
    float fore = 0.; for (int i = 0; i < 2; i++) fore += exp(-pow((p.y - .034 - float(i) * .0075 - .0012 * cos(p.x * 90.)) / .0006, 2.)) * smoothstep(.034, .018, ax);
    col = mix(col, uSkinShade * vec3(.86, .76, .76), clamp(nf * .75 + bag * .6 + crow * .5 + fore * .45, 0., 1.) * uAged.x);
  }

  // eye opening: q is mirrored so +x always points outward
  vec2 q = vec2(abs(p.x) - uEye.x, p.y - uEye.y); float x = q.x / uEye.z, c = clamp(x, -1., 1.);
  q.y -= uLid.z * x;
  float U0 = uLid.x * pow(max(1. - pow(abs(c - .10 * (1. - c * c)), 2.5), 0.), .72);
  float L0 = -uLid.y * pow(max(1. - pow(abs(c - .16 * (1. - c * c)), 2.3), 0.), .85);
  float U = U0 * (1. - .22 * uMood.y + .12 * uMood.w), L = L0 * (1. - .55 * uMood.y);
  float shut = mix(L0 * .62, U0 * .25, uMood.y); U = mix(U, shut, uLive.x); L = mix(L, shut, uLive.x);
  // lid shadow and warm shading around the socket
  float lidD = max(q.y - U, L - q.y); float near = exp(-max(lidD, 0.) / .0042) * smoothstep(1.55, .7, abs(x));
  col = mix(col, uSkinShade, near * uLid.w);
  vec2 sh = vec2((x - .45) / .85, (q.y - U0 - .0022) / .0052); col = mix(col, uSkinShade * vec3(.95, .80, .82), exp(-dot(sh, sh)) * uLid.w * .55 * step(0., q.y - U)); // eyeshadow, outer half
  float open = smoothstep(-aa, aa, U - q.y) * smoothstep(-aa, aa, q.y - L) * step(abs(x), 1.);
  if (open > 0.) {
    vec3 vd = normalize(uCam - p); vec2 par = vd.xy / max(vd.z, .35) * .0022; par.x *= sd;
    vec2 iq = q - par - vec2(-.0009 + uGaze.x * sd, .0002 + uGaze.y);
    vec2 n = iq / uIris.xy; float r = length(n), ang = atan(n.y, n.x), ia = aa / uIris.x;
    vec3 white = mix(vec3(.74, .72, .78), vec3(.30, .26, .38), smoothstep(.0070, .0, U - q.y));
    white = mix(white, vec3(.72, .52, .52), smoothstep(.72, 1., abs(x)) * .5);
    vec3 ir = mix(uIrisB, uIrisA, smoothstep(-.75, .55, n.y));
    ir *= .82 + .18 * sin(ang * 23. + sin(ang * 7.) * 2.) * smoothstep(.35, .8, r);
    ir += uIrisB * .55 * exp(-dot(n - vec2(0., -.62), n - vec2(0., -.62)) * 5.);
    ir = mix(ir, uIrisA * .22, smoothstep(.70, .98, r));
    ir = mix(ir, vec3(.012, .008, .016), smoothstep(uIris.z + .07, uIris.z - .03, length(n * vec2(1.08, 1.))));
    ir *= mix(.22, 1., smoothstep(.0, .0075, U - q.y));
    vec3 e = mix(white, ir, smoothstep(1. + ia, 1. - ia, r));
    vec2 s = vec2(iq.x * sd, iq.y); float ca = aa;
    vec2 h1 = (s - vec2(-.0031, .0036)) / vec2(1., 1.25); float k1 = smoothstep(.0019 + ca, .0019 - ca, length(h1));
    float k2 = smoothstep(.0010 + ca, .0010 - ca, length(s - vec2(.0033, -.0040))) * .75; float tiny = min(1., 2. * pow(.0019 / ca, 2.)); k1 *= tiny; k2 *= tiny; /* a highlight smaller than a pixel fades instead of whitening the eye */
    #ifdef FINE
    { float v = (q.y - L) / max(U - L, 1e-5), lidS = clamp(smoothstep(.32, .92, v) * .88 + pow(abs(x), 1.8) * .65, 0., 1.); e *= mix(vec3(1.), vec3(.42, .33, .38), lidS * .42); } // soft shade under the lid and in the corners (after Charbaby, MIT)
    #endif
    e = mix(e, vec3(1.), clamp(k1 + k2, 0., 1.));
    col = mix(col, e, open); rough = mix(rough, .55, open); // reflections are painted, so real ones must not wash out the iris
    glow += open * (e * .05 + vec3(.55) * (k1 + k2 * .5));
  }
  // lashes: one tapered stroke running into a wing, with tips on the outer half
  float wing = max(x - 1., 0.), top = U + wing * uEye.z * .34 * (1. - .7 * uLive.x);
  float th = mix(.0009, .0024, smoothstep(-1., .55, x)) * uIris.w * smoothstep(mix(1.08, 1.30, smoothstep(.8, 1.4, uIris.w)), .95, x) * smoothstep(-1.06, -.85, x);
  float lx = x - max(q.y - top, 0.) / uEye.z * 1.5; // tips lean outward
  float tips = pow(1. - abs(fract(lx * 3.6 + .30) * 2. - 1.), 1.3) * .0019 * smoothstep(.25, .85, lx) * smoothstep(1.25, 1.0, lx) * max(uIris.w - .6, 0.) * 1.67;
  float lash = bandS(q.y - top + .0005, th + tips * (1. - .6 * uLive.x) + .0005, aa) * step(-1.06, x) * step(x, 1.3);
  col = mix(col, uLashC, lash * .96); rough = mix(rough, .7, lash);
  float low = bandS(L - q.y + .0002, .0006 + .0004 * uIris.w, aa) * smoothstep(-.35, .75, x) * step(x, 1.02);
  col = mix(col, uLashC, low * .55);
  float fold = bandS(q.y - (U0 * .86 + .0043 + uMood.w * .001 - uLive.x * .0015), .0006, aa) * smoothstep(-.95, -.4, x) * smoothstep(1.22, .8, x);
  col = mix(col, uSkinShade * .62, fold * .6);
  // brows
  float bx = (abs(p.x) - uBrow.x) / uBrow.z;
  float by = p.y - (uBrow.y + uMood.w * .004 + uMood.z * .0035 * bx + .0034 * (1. - bx * bx) - .0012 * bx);
  float bt = uBrow.w * mix(1., .10, smoothstep(-.35, 1., bx)) * smoothstep(-1.02, -.70, bx);
  float brow = bandS(by + bt * .5, bt, aa * 1.2) * step(abs(bx), 1.);
  col = mix(col, uBrowC, brow * .88);
  // mouth
  if (p.z > .02) {
    float m = p.x / (uMouth.z * (1. - .18 * uLive.y + .10 * uMood.x)), mm = 1. - min(m * m, 1.);
    float base = uMouth.y + uMood.x * .0042 * m * m - .0004 * mm + .0005 * exp(-m * m * 40.);
    float o = uLive.y * .0105 * pow(mm, .62), y = p.y - base;
    vec2 lo = vec2(m / .50, (y + o + .0027) / .0017), up = vec2(m / .62, (y - .0013) / .0012);
    col = mix(col, uLipC, clamp(exp(-dot(lo, lo)) * .80 + exp(-dot(up, up)) * .55, 0., 1.) * step(abs(m), 1.2));
    rough = mix(rough, .42, exp(-dot(lo, lo)));
    float inside = smoothstep(-aa, aa, -y) * smoothstep(-aa, aa, y + o) * step(abs(m), 1.) * smoothstep(.02, .12, uLive.y);
    vec3 cav = mix(vec3(.16, .025, .03), vec3(.52, .15, .16), smoothstep(.0045, .0, y + o));
    cav = mix(cav, vec3(.78, .75, .73), smoothstep(-.0024 - aa, -.0024 + aa, y) * smoothstep(.95, .7, abs(m)));
    col = mix(col, cav, inside);
    float lw = max(.00085, aa * 1.2) * mix(.55, 1., mm), line = bandS(y + lw * .5, lw, aa * .8) * smoothstep(1.02, .80, abs(m));
    col = mix(col, uSkinShade * vec3(.42, .20, .22), line * .8);
  }
}
vec3 wrapLight(float nl){
  if (gKind < .5) return vec3(clamp((nl + .10) / 1.10, 0., 1.));
  #ifdef FINE
  if (gKind > .5 && gKind < 1.5) { float d = clamp((nl + .32) / 1.32, 0., 1.); d = mix(d, smoothstep(.06, .62, d), .55); float w = clamp((nl + .55) / 1.55, 0., 1.) * (1. - clamp(nl, 0., 1.) * .55); return mix(uSkinTerm * d, vec3(d), smoothstep(.05, .7, d)) + vec3(.85, .34, .28) * w * .15; } // red light travels furthest under skin (after Charbaby, MIT)
  if (gKind > 1.5 && gKind < 2.5) { float d = clamp((nl + .22) / 1.22, 0., 1.), k = mix(d, .38 * smoothstep(.04, .26, d) + .62 * smoothstep(.34, .66, d), .5); return mix(vec3(1.12, .92, .86) * k, vec3(k), smoothstep(.1, .8, k)); }
  #endif
  if (gKind < 1.5) { float d = clamp((nl + .32) / 1.32, 0., 1.); d = mix(d, smoothstep(.06, .62, d), .55); return mix(uSkinTerm * d, vec3(d), smoothstep(.05, .7, d)); }
  if (gKind < 2.5) return vec3(clamp((nl + .18) / 1.18, 0., 1.));
  return vec3(clamp(nl, 0., 1.));
}`.replace('uniform vec3 uCam;', 'uniform vec3 uCam; const vec3 uSkinTerm = vec3(1.18, .74, .68);');

export function characterMaterial(look, fine = false, skull = [0, 1.58, 0]) {
  const c = (h) => new THREE.Color(h), v4 = (a) => new THREE.Vector4(...a);
  const u = {
    uCam: { value: new THREE.Vector3(0, 0, 2) }, uGaze: { value: new THREE.Vector2() },
    uLive: { value: new THREE.Vector4() },  // blink, mouth open
    uMood: { value: new THREE.Vector4() },  // smile, squint, brow angle, brow raise
    uEye: { value: v4(look.eye) }, uLid: { value: v4(look.lid) }, uIris: { value: v4(look.iris) }, uBrow: { value: v4(look.brow) }, uMouth: { value: v4(look.mouth) },
    uIrisA: { value: c(look.irisDark) }, uIrisB: { value: c(look.irisLight) }, uLashC: { value: c(look.lash) }, uBrowC: { value: c(look.browColor) },
    uSkull: { value: new THREE.Vector3(...skull) }, uLipC: { value: c(look.lip) }, uSkinShade: { value: c(look.skinShade) }, uBlush: { value: new THREE.Vector3(...look.blush) }, uAged: { value: new THREE.Vector2(look.age ?? 0, look.stubble ?? 0) },
  };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, metalness: 1 });
  m.userData.uniforms = u;
  m.customProgramCacheKey = () => 'character-v14' + (fine ? 'fine' : '');
  if (fine) m.defines = { ...m.defines, FINE: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', VERT_HEAD).replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
      vM = aMat; vE = aExt; vU = uv; vB = position; vT = aExt;
      #ifdef USE_SKINNING
        vT = (skinMatrix * vec4(aExt, 0.)).xyz;
      #endif
      vT = normalMatrix * vT;`);
    const physical = THREE.ShaderChunk.lights_physical_pars_fragment
      .replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float ndl = dot( geometryNormal, directLight.direction ); float dotNL = saturate( ndl );')
      .replace('vec3 irradiance = dotNL * directLight.color;', 'vec3 irradiance = wrapLight( ndl ) * directLight.color;')
      .replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', `reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
        float edge = pow( 1. - saturate( dot( geometryNormal, geometryViewDir ) ), 3. );
        if ( gKind < .5 ) reflectedLight.directDiffuse += irradiance * diffuseBRDF * edge * 1.4;
        if ( gKind > 1.5 && gKind < 2.5 ) {
          float th1 = dot( normalize( gT + geometryNormal * ( gHairShift - .10 ) ), halfDir ), th2 = dot( normalize( gT + geometryNormal * ( gHairShift + .16 ) ), halfDir );
          float s1 = pow( max( 1. - th1 * th1, 0. ), 60. ), s2 = pow( max( 1. - th2 * th2, 0. ), 14. );
          reflectedLight.directSpecular += irradiance * ( s1 * .030 * ( .35 + material.diffuseColor * 4. ) + s2 * material.diffuseColor * .26 );
        }`);
    if (!physical.includes('wrapLight') || !physical.includes('gHairShift')) throw new Error('Three.js lighting chunk changed; character shading needs updating');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', FRAG_HEAD)
      .replace('#include <lights_physical_pars_fragment>', physical)
      .replace('#include <color_fragment>', `#include <color_fragment>
        gKind = floor( vM.x + .5 ); gT = normalize( vT + vec3( 1e-5 ) ); gHairShift = 0.;
        float fRough = vM.y; float fMetal = vM.z;
        #ifdef FINE
        if ( gKind == 2. ) { fRough = .58; fMetal = 0.; }
        #endif
        vec3 fGlow = vec3( 0. );
        if ( gKind == 1. && vE.z > 0. ) paintFace( vE, diffuseColor.rgb, fRough, fGlow );
        if ( gKind == 3. && vE.z > 5. ) fGlow = diffuseColor.rgb * 2.6; // lamp flame
        float strand = 0.;
        if ( gKind == 2. ) {
          float a = vU.x * 7.; float fade = 1. - smoothstep( .5, 2.2, fwidth( a ) );
          strand = ( sin( a ) * .5 + sin( a * 2.37 + 1.3 ) * .3 + sin( a * 5.1 + 4. ) * .2 ) * fade;
          
          #ifdef FINE
            strand = mix( strand, sin( a * 9.3 + 2. ) * ( 1. - smoothstep( .5, 2.2, fwidth( a * 9.3 ) ) ), .45 ); diffuseColor.rgb *= 1. + strand * .15; gHairShift = strand * .07;
          #else
            diffuseColor.rgb *= 1. + strand * .16; gHairShift = strand * .07;
          #endif
        }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fMetal; totalEmissiveRadiance += fGlow;')
      .replace('#include <normal_fragment_maps>', `
        #ifdef FINE
        if ( gKind == 2. ) normal = normalize( normal + normalize( cross( normal, gT ) ) * strand * .06 ); // more than this speckles where lamplight fades out
        #else
        if ( gKind == 2. ) normal = normalize( normal + normalize( cross( normal, gT ) ) * strand * .22 );
        #endif
        if ( gKind == 0. ) {
          float w1 = ( vB.x + vB.z + vB.y ) * 2600., w2 = ( vB.x + vB.z - vB.y ) * 2600., wf = 1. - smoothstep( .5, 1.7, fwidth( w1 ) + fwidth( w2 ) );
          normal = normalize( normal + vec3( cos( w1 ), cos( w2 ), 0. ) * .07 * wf );
        }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        material.specularF90 = gKind == 3. ? 1. : gKind == 2. ? .22 : gKind == 1. ? .35 : .45;`)
      .replace('#include <aomap_fragment>', `
        float ao = vM.w * ( gl_FrontFacing ? 1. : .4 ); vec3 aoc = gKind == 1. ? pow( vec3( ao ), vec3( .62, .95, 1. ) ) : vec3( ao );
        reflectedLight.indirectDiffuse *= gKind == 2. ? vec3( .9 + 1.7 * ao ) : aoc; reflectedLight.indirectSpecular *= ao * ao; reflectedLight.directDiffuse *= mix( vec3( 1. ), aoc, .55 ); reflectedLight.directSpecular *= mix( 1., ao, .7 );
        if ( gKind == 0. ) reflectedLight.directSpecular = min( reflectedLight.directSpecular, vec3( .10 ) ); // cloth never flashes like lacquer
        if ( gKind == 0. && ! gl_FrontFacing ) { reflectedLight.directSpecular *= 0.; reflectedLight.directDiffuse *= .35; } // the inside of a skirt or coat is in the wearer's own shade
        if ( gKind == 1. ) { reflectedLight.directDiffuse = min( reflectedLight.directDiffuse, diffuseColor.rgb * .80 ); reflectedLight.directSpecular = min( reflectedLight.directSpecular, vec3( .06 ) ); } // unshadowed back lights must not burn out skin
        if ( gKind == 2. ) reflectedLight.directSpecular = min( reflectedLight.directSpecular, vec3( .16 ) );
        #ifdef FINE
        if ( gKind == 2. ) reflectedLight.directSpecular *= .45 * mix( vec3( .3 ), diffuseColor.rgb / max( max( diffuseColor.r, diffuseColor.g ), max( diffuseColor.b, .001 ) ), .7 ); // a white sheen greys the crown
        if ( gKind == 2. && vM.z > .015 ) {
          float hx = vM.y * 2. - 1., seed = vM.z - .5, t = vU.y, rise = normalize( vB - uSkull ).y, side = smoothstep( .26, .74, saturate( dot( normal, normalize( vViewPosition ) ) ) );
          float edge = smoothstep( .59, .94, abs( hx ) ), y = t - .42 + .28 * seed, ridge = blade( hx, .16 * y, .64 + .29 * seed, .049, .056 );
          float arc = rise - .60 + .125 * seed - .035 * hx * hx, c0 = .46 * seed;
          float crest = blade( hx, arc, c0, .23, .108 - .09 * seed ) + .92 * blade( hx, arc + .022, c0 + .34, .074, .069 ) + .79 * blade( hx, arc - .02, c0 - .34, .053, .046 ), halo = exp( -54. * arc * arc ) * ( 1. - .63 * hx * hx );
          vec3 dim = vec3( 1. ) - vec3( .30, .36, .40 ) * ( edge * .8 + ridge * side ); // locks part from each other in shade that keeps its colour
          float shine = smoothstep( 0., .09, t ) * ( .35 + .65 * ao ) * ( .48 * crest * side + .34 * halo );
          reflectedLight.directDiffuse *= dim * ( 1. + shine ); reflectedLight.indirectDiffuse *= dim * ( 1. + shine );
        }
        #endif`);
  };
  return m;
}
