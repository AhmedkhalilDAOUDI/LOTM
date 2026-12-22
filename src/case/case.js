// The Ninth Bell: what the investigator knows, and what that allows. No screen and no scene in here.
import { LEADS, WIRE, TIMES, CARBONS, EVIDENCE, ENDINGS, PAGES } from './text.js';

export const WITNESS_OF = { xio: 'rail', fors: 'ink', alger: 'tide' };
const ABOVE = Object.values(LEADS).flatMap((l) => l.ids), BELOW = ['ticket', 'station', 'archive', 'consent'];
const has = (o, k) => Object.hasOwn(o, k), RING = 7.2, OPEN = 36, ROUND = 110; // seconds the strokes take, the wall then stays open, and the witnesses' evening goes round in

export function createCase(saved, save = () => {}) {
  const n = saved && typeof saved === 'object' ? saved : {}, known = new Set((Array.isArray(n.known) ? n.known : []).filter((k) => has(EVIDENCE, k)));
  const s = { active: n.active === true, entered: n.entered === true, bellReady: n.bellReady === true, ending: has(ENDINGS, n.ending ?? '') ? n.ending : null, reported: false };
  s.reported = !!s.ending && n.reported === true; const dials = [0, 1, 2].map((i) => (Number.isInteger(n.dials?.[i]) && n.dials[i] >= 1 && n.dials[i] <= 5 ? n.dials[i] : 1)); if (known.has('trace')) dials.splice(0, 3, 2, 3, 4);
  let age = 0, rung = -1, beat = -1; // rung: seconds since the fitting caught, or -1
  const snapshot = () => ({ ...s, known: [...known], dials: [...dials] }), keep = () => save(snapshot()), learn = (id) => { if (!known.has(id)) { known.add(id); keep(); } return true; };
  const c = {
    snapshot, known: (id) => known.has(id), get active() { return s.active; }, get entered() { return s.entered; }, get bellReady() { return s.bellReady; }, get ending() { return s.ending; }, get reported() { return s.reported; }, get dials() { return [...dials]; },
    start() { if (!s.active) { s.active = true; age = 0; keep(); } },
    phase: () => (age % ROUND < 28 ? 'arrival' : age % ROUND < 68 ? 'inquiry' : 'aftermath'),
    open: () => s.entered || (rung >= RING && rung < RING + OPEN), ringing: () => rung >= 0 && rung < RING,
    // Moves the clock on; returns the number of a bell stroke on the frame it falls.
    tick(dt) { if (s.active) age += dt; if (rung < 0) return 0; rung += dt; if (rung >= RING + OPEN) { rung = -1; return 0; } const b = Math.min(9, Math.floor(rung / 0.9 + 1e-6) + 1); if (b === beat) return 0; beat = b; return b; },
    inspect(id) { if (!(ABOVE.includes(id) || (BELOW.includes(id) && s.entered)) || (id === 'consent' && s.ending)) return false; c.start(); return learn(id); },
    qualified: (lead) => has(LEADS, lead) && LEADS[lead].ids.every((id) => known.has(id)),
    corroborate: (who) => has(WITNESS_OF, who) && c.qualified(WITNESS_OF[who]) && !s.ending && learn(who),
    tune(lead, answer) { if (!c.qualified(lead) || LEADS[lead].answer !== answer || s.entered || rung >= 0) return false; rung = 0; beat = -1; return true; },
    enter() { if (!c.open()) return false; if (!s.entered) { s.entered = true; keep(); } return true; },
    completeFile: () => s.entered && ['ticket', 'station', 'archive'].every((id) => known.has(id)),
    compare: (a, b) => c.completeFile() && !s.ending && [a, b].includes('ticket') && [a, b].includes('station') && learn('pin'),
    rotate(i) { if (!s.entered || !known.has('station') || known.has('trace') || s.ending || ![0, 1, 2].includes(i)) return false; dials[i] = (dials[i] % 5) + 1; keep(); return true; },
    wind() { const [a, b, d] = dials; return c.completeFile() && !s.ending && a + b + d === 9 && a < b && b < d && d === a * 2 && learn('trace'); },
    develop(i) { const x = CARBONS[i]; return !!x && !s.ending && s.entered && known.has('pin') && known.has('trace') && x.wire === WIRE && TIMES.every((t, j) => t === x.at[j]) && learn('order'); },
    chime(pulls) { if (s.ending || !s.entered || !known.has('station') || !known.has('ticket')) return false; if (pulls === 2) { learn('ferryman'); return false; } if (pulls !== 1) return false; if (!s.bellReady) { s.bellReady = true; keep(); } return true; },
    decide(end) { if (s.ending || !s.entered || !s.bellReady || !known.has('order') || !known.has('archive') || !has(ENDINGS, end)) return false; s.ending = end; keep(); return true; },
    report() { if (!s.ending) return false; if (!s.reported) { s.reported = true; known.add('resolved'); keep(); } return true; },
    supplement() {
      if (!s.ending) return ''; const o = [];
      if (known.has('consent')) o.push(s.ending === 'public' ? 'The court seals the forwarding addresses before the company can copy them.' : 'The court accepts the sealed claims. The sale is stayed for a week.');
      if (known.has('ferryman')) o.push('Rill rows the duplicate across the river. His fare roll runs beside the correction clearing his name.');
      if (known.has('xio')) o.push('Xio’s sworn cast gets the clerk summoned to give evidence.');
      if (known.has('fors')) o.push('When the formes are impounded, Fors’s second printer keeps the story on the street.');
      if (known.has('alger')) o.push('Two households spend the morning safe aboard Alger’s tender.'); return o.join(' ');
    },
    // Places still worth looking at, for spirit vision: the point ids of game.js.
    traces() {
      if (!s.active) return ['start']; if (s.ending) return s.reported ? [] : ['printer']; const no = (id) => !known.has(id);
      if (!s.entered) { const l = ABOVE.filter(no); return Object.keys(LEADS).some(c.qualified) ? [...l, 'gate'] : l; }
      const l = ['ticket', 'station', 'archive'].filter(no); if (no('consent')) l.push('atlas'); if (c.completeFile() && no('trace')) l.push('station'); if (known.has('order') || (known.has('ticket') && known.has('station') && !s.bellReady)) l.push('finale'); return l;
    },
    next() {
      const no = (id) => !known.has(id), left = [['ticket', 'green case at the Transfer Office'], ['station', 'plate at the Flood Station'], ['archive', 'register in the Municipal Archive']].filter(([id]) => no(id)).map(([, d]) => d);
      if (!s.active) return ['Read the notice by the arch', 'Read the last train notice by the Railway Arch.'];
      if (s.reported) return ['Filed with the Evening Post', ENDINGS[s.ending][1]]; if (s.ending) return ['File your account', 'Take what you found to the Evening Post in Brassmarket.'];
      if (s.entered && known.has('order')) return ['Speak to Mara', 'Take the order to the little bell beyond the archive. Check the plate for the bell code.'];
      if (s.entered && !left.length) return ['Who opened the sluice?', [no('pin') && 'Test the accusation against the ferryman.', no('trace') && 'Recover the flood recorder strip.'].filter(Boolean).join(' ') || 'Match the recorder strip to one of the three carbon copies.'];
      if (s.entered) return ['Find out who went missing', 'Look for the ' + left.join(' and the ') + '.'];
      if (Object.keys(LEADS).some(c.qualified)) return ['Go to the quay wall', 'Follow the north side of the dock and inspect the three fittings in the stone.'];
      return ['Pick a lead', 'Follow whichever lead interests you. One corroborated lead is enough to get started.'];
    },
    // The casebook: one page for each lead, and one for Low Veil once it has been entered.
    pages() {
      const second = Object.fromEntries(Object.entries(WITNESS_OF).map(([w, l]) => [l, w]));
      const out = Object.entries(LEADS).map(([id, l]) => { const q = c.qualified(id), ids = [...l.ids, second[id]].filter((k) => known.has(k)); return { id, ...PAGES[id], text: PAGES[id].text + (q && !s.ending && !known.has(second[id]) ? ' Bring both pieces to the witness for a second opinion.' : ''), ids, status: !ids.length ? 'Not followed' : q ? 'Corroborated' : 'Open' }; });
      if (s.entered) out.push({ id: 'below', ...PAGES.below, ids: [...known].filter((k) => !ABOVE.includes(k) && !has(WITNESS_OF, k)), status: s.reported ? 'Filed' : 'Open' }); return out;
    },
  };
  return c;
}
