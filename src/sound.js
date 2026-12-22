// Everything heard is made here: rain, the bell, the hum of spirit vision, a heartbeat when hunted. Browsers allow sound only after the first press.
let ac, out, hum, heart = 0, muted = false; try { muted = localStorage.lundbackMute === '1'; } catch {}
export const isMuted = () => muted;
export function mute(v) { muted = v; try { localStorage.lundbackMute = v ? '1' : '0'; } catch {} if (out) out.gain.setTargetAtTime(v ? 0 : 0.8, ac.currentTime, 0.08); }
export function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const AC = window.AudioContext; if (!AC) return; ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(ac.destination);
  const n = ac.sampleRate * 4, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; l = l * 0.96 + w * 0.04; d[i] = l * 1.6 + (Math.random() < 0.0006 ? w * 0.5 : 0); } for (let i = 0; i < 2000; i++) d[n - 2000 + i] = d[n - 2000 + i] * (1 - i / 2000) + d[i] * (i / 2000); }
  const rain = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); rain.buffer = b; rain.loop = true; rain.loopStart = 2000 / ac.sampleRate; f.type = 'highpass'; f.frequency.value = 380; g.gain.value = 0.30; rain.connect(f).connect(g).connect(out); rain.start();
  hum = ac.createGain(); hum.gain.value = 0; hum.connect(out); for (const [q, v] of [[73.4, 0.5], [110.4, 0.3], [147.9, 0.22], [220.9, 0.1]]) { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = q; o.type = 'sine'; a.gain.value = v; o.connect(a).connect(hum); o.start(); }
}
const ring = (partials, power) => { if (!ac) return; const t = ac.currentTime; for (const [q, v, len] of partials) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * power, t + 0.006); g.gain.exponentialRampToValueAtTime(1e-4, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len); } };
// A church bell: hum, prime, tierce, quint, nominal. The ninth stroke is a shade flat, as though something else had struck it.
export const bell = (n = 1) => { const f = n === 9 ? 0.944 : 1; ring([[98 * f, 0.30, 6], [196 * f, 0.26, 4.5], [233 * f, 0.20, 3.6], [294 * f, 0.12, 2.6], [392 * f, 0.22, 2.2], [589 * f, 0.08, 1.1], [792 * f, 0.05, 0.7]], n === 9 ? 0.75 : 0.5); };
export const chime = () => ring([[660, 0.16, 2.2], [1320, 0.08, 1.4], [1790, 0.05, 0.8]], 0.7);
export const tick = () => ring([[1500, 0.05, 0.05], [2300, 0.03, 0.03]], 1);
export const grind = () => ring([[41, 0.5, 2.4], [55, 0.35, 2.2], [62, 0.25, 1.8]], 0.7);
// Called every frame: how open spirit vision is, and how close the hunt has come.
export function mood(dt, sense, dread) { if (!ac) return; hum.gain.setTargetAtTime(sense * 0.16, ac.currentTime, 0.15); if (dread <= 0.02) { heart = 0; return; } heart -= dt; if (heart <= 0) { heart = 1.05 - dread * 0.55; ring([[52, 0.6, 0.16], [38, 0.5, 0.2]], 0.35 + dread * 0.6); } }
