// Paints the lettering for every board and bill the kit has asked for onto one shared sheet.
import * as THREE from 'three';
import { SHEET } from './kit.js';
export function paintSigns(list) {
  const c = document.createElement('canvas'); c.width = 4096; c.height = SHEET; const g = c.getContext('2d');
  for (const s of list) {
    const { u, v, W, H } = s; g.save(); g.beginPath(); g.rect(u, v, W, H); g.clip(); g.translate(u, v);
    const bg = s.bg ?? '#16241f', ink = s.ink ?? '#e2b45e'; g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < W * H / 90; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,240,210'},${Math.random() * 0.06})`; g.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 14, 1); }
    if (s.clock) {
      const r = W / 2; g.translate(r, r); const f = g.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, '#fff1c8'); f.addColorStop(0.85, '#f0cf8c'); f.addColorStop(1, '#b98b48'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#1b1712'; g.lineWidth = r * 0.025; for (const k of [0.95, 0.70]) { g.beginPath(); g.arc(0, 0, r * k, 0, 7); g.stroke(); }
      const N = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${r * 0.19}px Georgia`;
      N.forEach((t, i) => { g.save(); g.rotate((i * Math.PI) / 6); g.fillText(t, 0, -r * 0.82); g.restore(); }); for (let i = 0; i < 60; i++) { g.save(); g.rotate((i * Math.PI) / 30); g.fillRect(-r * 0.006, -r * 0.70, r * 0.012, r * (i % 5 ? 0.03 : 0.07)); g.restore(); }
      for (const [a, l, w] of [[s.clock[0], 0.44, 0.05], [s.clock[1], 0.66, 0.032]]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-r * w, r * 0.12); g.lineTo(-r * w * 0.7, -r * l * 0.6); g.lineTo(0, -r * l); g.lineTo(r * w * 0.7, -r * l * 0.6); g.lineTo(r * w, r * 0.12); g.fill(); g.restore(); } g.beginPath(); g.arc(0, 0, r * 0.06, 0, 7); g.fill();
    } else if (s.lines) { // a printed bill
      g.strokeStyle = ink; g.lineWidth = H * 0.008; g.strokeRect(W * 0.05, H * 0.035, W * 0.9, H * 0.93); g.strokeRect(W * 0.075, H * 0.055, W * 0.85, H * 0.89); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const [t, y, size, font = '700'] of s.lines) { g.font = `${font} ${H * size}px Georgia`; const k = Math.min(1, (W * 0.80) / g.measureText(t).width); g.save(); g.translate(W / 2, H * y); g.scale(k, 1); g.fillText(t, 0, 0); g.restore(); }
      for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(60,38,14,${0.05 + Math.random() * 0.08})`; g.beginPath(); g.ellipse(Math.random() * W, Math.random() * H, W * 0.3 * Math.random(), H * 0.14 * Math.random(), 1, 0, 7); g.fill(); }
    } else {
      g.strokeStyle = ink; g.globalAlpha = 0.8; g.lineWidth = H * 0.028; g.strokeRect(H * 0.09, H * 0.09, W - H * 0.18, H * 0.82); g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${H * 0.52}px Georgia`; g.letterSpacing = `${H * 0.05}px`;
      const k = Math.min(1, (W - H * 0.55) / g.measureText(s.text).width); g.translate(W / 2, H * 0.53); g.scale(k, 1); g.fillStyle = 'rgba(0,0,0,.75)'; g.fillText(s.text, H * 0.03, H * 0.035); g.fillStyle = ink; g.fillText(s.text, 0, 0);
    }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.onUpdate = () => { c.width = c.height = 0; }; return t; // the canvas is let go once the graphics card has it
}
