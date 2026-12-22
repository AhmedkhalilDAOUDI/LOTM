// The case on screen: one dialog for what is said and found, one for the casebook and its evidence board.
import { EVIDENCE as E, LEADS, CARBONS, CHATS } from './text.js';
const $ = (s) => document.querySelector(s), el = (tag, cls = '', text = '', o = {}) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return Object.assign(e, o); };
const TILT = [-1.6, 1.1, -0.7, 1.8, -1.2, 0.6];

export function createUI({ onOpen, onTick }) {
  const D = $('#say'), B = $('#book'), ui = {}; let c, f, notes, tab = 'overview', held = null, message = null;
  const raise = (d) => { onOpen(); if (!d.open) d.showModal(); };
  ui.bind = (o) => ({ c, f, notes } = o); ui.busy = () => D.open || B.open;
  ui.show = (kind, title, text, choices = [], o = {}) => {
    if (B.open) B.close(); const was = document.activeElement?.dataset?.n; $('#say-kind').textContent = kind; $('#say-title').textContent = title; $('#say-text').textContent = text; const box = $('#say-choices'); box.className = o.layout ?? '';
    box.replaceChildren(...choices.map(([label, go, x], i) => { const b = el('button', '', '', { type: 'button', onclick: () => { onTick(); go(); } }); b.dataset.n = i; b.append(el('kbd', '', String(i + 1)), el('span', '', label)); if (x?.teeth) { b.append(el('i', 'teeth', '▮'.repeat(x.teeth))); b.setAttribute('aria-label', x.label); } return b; }));
    $('#say-close').textContent = choices.length ? 'Step away' : 'Close'; raise(D); D.scrollTop = 0; (box.children[o.layout === 'drums' && was ? was : 0] ?? $('#say-close')).focus({ preventScroll: true });
  };
  ui.close = () => { if (D.open) D.close(); if (B.open) B.close(); };
  $('#say-close').onclick = () => D.close(); D.onkeydown = (e) => { const n = Number(e.key); if (!e.repeat && n >= 1 && n <= $('#say-choices').children.length) { e.preventDefault(); $('#say-choices').children[n - 1].click(); } };

  // ---- the casebook
  const page = (id) => {
    const out = [], p = c.pages().find((x) => x.id === id);
    if (id === 'overview') { const [h, t] = c.next(); out.push(el('small', '', 'Lundback · 1349'), el('h3', '', 'Case overview'), el('p', '', 'A passenger stepped off the last train with a green case. A moment later she was gone. The roster says she was never there.')); const s = el('section', 'next'); s.append(el('h4', '', h), el('p', '', t)); out.push(s); if (c.reported) out.push(el('button', 'act', 'Read the morning edition', { onclick: () => f.edition() })); const again = el('button', 'quiet', 'Start the case again', { onclick: () => { if (again.dataset.sure) ui.restart(); else { again.dataset.sure = 1; again.textContent = 'Press again to erase this case and begin anew'; } } }); if (c.active) out.push(again); }
    else if (id === 'notes') { const l = Object.entries(notes.all()).filter(([k, i]) => CHATS[k]?.[3 + i]); out.push(el('small', '', 'Lundback'), el('h3', '', 'Notebook')); if (!l.length) out.push(el('p', 'empty', 'Your notebook is empty.')); for (const [k, i] of l) { const a = el('article'); a.append(el('h5', '', CHATS[k][0]), el('p', '', CHATS[k][3 + i][2])); out.push(a); } }
    else { out.push(el('small', '', p.source), el('h3', '', p.title), el('p', '', p.text)); if (!p.ids.length) out.push(el('p', 'empty', 'Nothing recorded on this lead yet.')); for (const k of p.ids) { const a = el('article'); a.append(el('h5', '', E[k][0]), el('p', '', E[k][1])); out.push(a); } if (p.hint && !/Corroborated|Filed/.test(p.status)) { const d = el('details'); d.append(el('summary', '', 'Where to look'), el('p', '', p.hint)); out.push(d); } }
    return out;
  };
  // The evidence board: pick two cards to run a string between them.
  const board = () => {
    const s = c.snapshot(), ids = s.known.filter((k) => k !== 'resolved' && !['pin', 'order'].includes(k)), cards = ids.map((k) => [k, E[k][0], E[k][1]]); if (c.known('trace') && c.known('pin') && !c.known('order') && !c.ending) CARBONS.forEach((x, i) => cards.push(['carbon' + i, `Carbon copy ${x.wire}`, x.at.join(' / ')]));
    const wrap = el('div', 'board'), grid = el('div', 'cards'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('aria-hidden', 'true'); const at = {};
    cards.forEach(([k, t, d], i) => { const b = el('button', 'card' + (held === k ? ' held' : '') + (k.startsWith('carbon') ? ' carbon' : ''), '', { type: 'button', onclick: () => { onTick(); message = null; if (!held) held = k; else if (held === k) held = null; else { const r = f.link(held, k); held = null; message = r.found ? { good: r.title, title: E[r.found][0], text: E[r.found][1] } : { title: 'The string will not hold', text: r.bad }; } ui.book('board'); } }); b.setAttribute('aria-pressed', String(held === k)); b.style.setProperty('--t', TILT[i % 6] + 'deg'); b.append(el('b', '', t), el('span', '', d)); at[k] = b; grid.append(b); });
    const note = el('div', 'finding' + (message?.good ? ' good' : '')); note.setAttribute('role', 'status'); if (message) { if (message.good) note.append(el('small', '', message.good)); note.append(el('h4', '', message.title), el('p', '', message.text)); } else note.append(el('p', '', held ? `${cards.find(([k]) => k === held)?.[1]} is in your hand. Choose what it belongs with.` : c.completeFile() && !c.known('pin') && !c.ending ? 'Rill’s mark is genuine. Which two exhibits, taken together, make the handwheel entry impossible?' : c.known('trace') && c.known('pin') && !c.known('order') && !c.ending ? 'Three entries under the square seal. Match both the wire and every time before sending a name to print.' : cards.length ? 'Choose a card, then choose another to run a string between them.' : 'Nothing is pinned here yet.'));
    if (c.completeFile() && !c.known('trace') && !c.ending) note.append(el('button', 'act', 'Reconstruct the pen trace', { onclick: () => f.drums() }));
    wrap.append(svg, grid); const tie = () => { if (!wrap.isConnected) return; const o = wrap.getBoundingClientRect(); svg.setAttribute('width', wrap.scrollWidth); svg.setAttribute('height', wrap.scrollHeight); svg.replaceChildren(); svg.style.zIndex = grid.clientWidth < 370 ? 0 : 2; /* one card wide: strings pass behind the text */ const strings = [...Object.entries(LEADS).filter(([id]) => c.qualified(id)).map(([, l]) => l.ids), c.known('pin') && ['ticket', 'station']].filter(Boolean); for (const [a, b] of strings) { if (!at[a] || !at[b]) continue; const [p, q] = [at[a], at[b]].map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2 - o.x, r.y + 9 - o.y]; }), w = document.createElementNS(svg.namespaceURI, 'path'); w.setAttribute('d', `M${p} Q${(p[0] + q[0]) / 2} ${Math.max(p[1], q[1]) + 26} ${q}`); svg.append(w); } }; requestAnimationFrame(tie);
    return [el('small', '', 'Casebook'), el('h3', '', 'Evidence board'), note, wrap];
  };
  ui.book = (id = tab) => {
    if (D.open) D.close(); tab = id; const tabs = [['overview', 'Case overview', ''], ...c.pages().map((p) => [p.id, p.title, p.status]), ['board', 'Evidence board', ''], ['notes', 'Notebook', '']]; if (!tabs.some(([k]) => k === tab)) tab = 'overview';
    $('#book-tabs').replaceChildren(...tabs.map(([k, t, s]) => { const b = el('button', '', t, { type: 'button', onclick: () => { onTick(); held = message = null; ui.book(k); } }); b.setAttribute('aria-pressed', String(k === tab)); if (s) b.append(el('em', '', s)); return b; }));
    const top = $('#book-page').scrollTop, same = $('#book-page').dataset.id === tab; $('#book-page').dataset.id = tab; $('#book-page').replaceChildren(...(tab === 'board' ? board() : page(tab))); $('#book-page').scrollTop = same && !message ? top : 0; raise(B); if (tab === 'board' && held) $('#book-page .held')?.focus({ preventScroll: true });
  };
  ui.board = () => { held = message = null; ui.book('board'); };
  $('#book-close').onclick = () => B.close(); B.onkeydown = (e) => { if (e.code === 'KeyJ' && !e.repeat) { e.preventDefault(); e.stopPropagation(); B.close(); } };
  return ui;
}
