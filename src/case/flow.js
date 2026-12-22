// Every screen of the case. `show(kind, title, text, choices, options)` puts one up; `on` carries out what happens in the city.
import { LEADS, CARBONS, EVIDENCE as E, ENDINGS, WITNESS, CHATS, SIGHTS } from './text.js';
import { COUNTERS, createPurse, isDrink } from './shop.js';
import { WITNESS_OF } from './case.js';

const PULL = ['Pull once', 'Pull twice'], DRUM = ['First', 'Middle', 'Last'], NAMES = { archive: 'Pay register', station: 'Station plate', ticket: 'Case seal' };
const SECOND = {
  xio: ['Show her both ticket halves', '“The cut is older than the ink. I can get the clerk to put his thumb to that. His hand shakes if you give him a pen.”'],
  fors: ['Hold the proof under the manuscript', '“There. The same little square on the order for all those copies. Someone has bought my silence in bulk. I shall print a second edition.”'],
  alger: ['Set the chain against his log', '“The river didn’t put that weight aboard. Nine wet people did. If anyone needs a berth tonight, I didn’t see them.”'],
};
export function createFlow(c, { show, close, book, board, on, notes }) {
  const f = {}, purse = createPurse(), working = new Set(), checked = new Set();
  f.examine = (id) => {
    if (!c.inspect(id)) return; const m = [];
    if (id === 'station' && !c.known('trace') && !c.ending) m.push(['Wind the recorder', () => f.drums()]);
    if (id === 'archive' && !c.ending) m.push(['Test the entry', board]); if (id === 'ticket' && c.known('archive') && !c.ending) m.push(['Compare the seal', board]);
    if (!m.length && c.completeFile() && !c.ending) m.push(['Lay out the evidence', board]); show('Case evidence', ...E[id], m);
  };
  f.drums = (note = '') => {
    if (c.known('trace')) return show('Flood station', ...E.trace, [['Lay out the evidence', board]]); const d = c.dials, sum = d[0] + d[1] + d[2];
    const feed = () => { if (c.wind()) return f.drums(); f.drums(!c.completeFile() ? 'Match the missing evidence above before feeding the strip.' : d[0] >= d[1] || d[1] >= d[2] ? 'The pawl jams where the teeth should get longer.' : sum !== 9 ? `The strip runs ${sum < 9 ? 'short of' : 'past'} the last paid lift.` : 'The ends do not match the exercise.'); };
    show('Flood station   /   6B', 'Recover the pen trace', ['Set the drums in increasing order. Each runs from one tooth to five.', c.known('ticket') ? 'Exercise book   /   The last group was twice the first.' : 'The exercise book went to the transfer office.', c.known('archive') ? 'Pay book   /   Nine lifts in all.' : 'The total was posted to the municipal register.', note && '\n' + note].filter(Boolean).join('\n'),
      [...d.map((k, i) => [`${DRUM[i]}   ${k}`, () => { c.rotate(i); f.drums(); }, { teeth: k, label: `${DRUM[i]} drum, ${k} ${k === 1 ? 'tooth' : 'teeth'}. Advance one` }]), [`Feed strip · ${sum} teeth`, feed]], { layout: 'drums' });
  };
  // Two cards tied together on the board. Returns the finding, or why the string will not hold.
  f.link = (a, b) => {
    const pair = [a, b], carbon = pair.find((x) => /^carbon\d$/.test(x));
    if (carbon) { if (!pair.includes('trace')) return { bad: 'Match both the wire and every time before sending a name to print.' }; const i = Number(carbon.slice(6)); return c.develop(i) ? { found: 'order', title: 'Order traced' } : { bad: CARBONS[i].reason ?? '' }; }
    if (c.compare(a, b)) return { found: 'pin', title: 'Objection sustained' };
    return { bad: !c.completeFile() ? 'Nothing below is tied to this yet. Find the case, the plate and the register first.' : pair.includes('archive') ? 'His mark proves he received money. It cannot tell us which machine was working.' : pair.includes('ticket') ? 'The wax fixes the time. We still need to know what that fork fits.' : 'Those records can both be true even if the wheel was in use. Something indispensable would have to be missing.' };
  };
  f.gate = () => {
    if (c.open()) return show('The north wall', 'Low Veil Stairs', 'The stone lintel is wet on the inside. Yellow light falls across the iron steps.', [['Descend to Low Veil', () => { close(); on.descend(); }]]);
    if (c.ringing()) return show('The north wall', 'Listen to the strokes', 'Sound travels under the planks. Let the ninth stroke finish, then watch the wall.');
    const l = Object.entries(LEADS).filter(([id]) => c.qualified(id));
    show('The north wall', 'Three fittings in the stone', l.length ? 'A ticket punch, a strip of printer’s type and a sounding wheel. The stone is waiting for a detail that someone in Lundback has tried to change.' : 'A ticket punch, a line of type and a sounding wheel. Two matching observations from the railway, the bindery or the harbor should tell you what belongs here.',
      l.map(([id, d]) => [d.name, () => show(d.name, 'Set the fitting', d.riddle, d.options.map((o, i) => [o, () => { if (c.tune(id, i)) return close(); show(d.name, 'The fitting resists', 'The mechanism won’t catch on that setting. Check your casebook before trying again.', [['Try another lead', f.gate]]); }]))]));
  };
  const ferry = () => show('Through the speaking tube', '“They paid me by the head.”', E.ferryman[1], [['Return to the bell', f.bell]]);
  f.bell = () => {
    if (c.ending) return c.reported ? f.edition() : show('Low Veil', ENDINGS[c.ending][0], 'The proof is folded inside your coat. Take it up the steps to the Evening Post in Brassmarket.');
    if (!c.bellReady) return show('The bell room', 'Two ropes', 'A luggage tag is tied to one rope. The other is worn where a ferryman’s hand would rest.', [1, 2].map((n) => [PULL[n - 1], () => { on.pull(n); if (c.chime(n)) return f.bell(); if (c.known('ferryman')) return ferry(); show('The bell room', 'A muffled answer', 'Identify the owner of the green case at the transfer office and check the flood station for the bell code.', [['Try the bell again', f.bell]]); }]));
    if (!c.known('archive')) return show('Mara Vale', '“Don’t let them round it down to eight.”', 'Mara sets a finger on the ninth cut in her ticket. “Turn back to the archive. They forgot to cross out the wages.”');
    const m = [c.known('order') ? ['Read the two proofs', f.proofs] : ['Lay out the evidence', board]];
    if (!c.known('ferryman')) m.push(['Pull twice for the ferryman', () => { on.pull(2); c.chime(2); ferry(); }]);
    if (!c.known('consent')) m.push(['Ask what the other tenants want', () => show('Mara Vale', '“You should hear both of them.”', '“In the archive, try the west shelf nearest the entrance. My neighbours wrote on the back of a map. I slid it behind the blue atlas.”', [['Back to Mara', f.bell]])]);
    show('Mara Vale', '“Will there be a place to come back to?”', c.known('order') ? '“I want them to say I lived here. My sister wants to know who will read the paper.”' : '“They paid Rill. That much is true. But he was holding a little girl above his head when the water came in. Both hands.”', m);
  };
  f.proofs = () => show('Evening Post   /   Proofs', 'What goes to press?', 'Both editions expose the Estates order. Nine households can block the sale by signing their names.\n\n' + (c.known('consent') ? 'The atlas letter gives you a third document to file. The night court can seal forwarding addresses or lodge private claims.' : 'The company will receive the forwarding addresses on any signed claim. No names means no claim before the auction.'),
    [['Publish the names · stop the sale', () => sign('public')], ['Withhold the names · hide the tenants', () => sign('protected')], ['Speak to Mara again', f.bell]]);
  const sign = (end) => { const pub = end === 'public', court = c.known('consent'); show('Your signature', 'Seal this edition?', (pub ? (court ? 'File the court letter to seal their addresses. Their names will still be public.' : 'Estates agents can trace the claimants. The auction will stop.') : court ? 'File sealed claims at night court to buy the tenants a week in private.' : 'The first home goes to auction. Their new homes stay secret.') + '\n\nOnce sealed, the choice is final.', [[pub ? 'Sign the named proof' : 'Sign the anonymous proof', () => { if (c.decide(end)) { close(); on.sealed(end); } }], ['Reconsider', f.proofs]]); };
  f.edition = () => { const court = c.known('consent'), tail = c.ending === 'public' ? 'The sale is stopped.' + (court ? '' : ' By lunch the company has sent an agent to each forwarding address.') : 'No agent learns where the families went.' + (court ? '' : ' Without signed claims, the auctioneer sells the first home at dawn.'); show('Evening Post   /   Final edition', ENDINGS[c.ending][0], [ENDINGS[c.ending][1], tail, c.supplement()].filter(Boolean).join('\n\n'), [['Read the file', book]]); };
  // A counter: what is on it, and what has been ordered and not finished.
  f.counter = (id, said) => {
    const o = purse.order, serve = () => on.served(purse.order); show(COUNTERS[id].name, purse.pence + 'd in your pocket', said ?? (o ? o.name + ' is waiting for you.' : 'Pick something from the counter.'),
      [...(o ? [[isDrink(o.name) ? 'Drink it' : 'Eat it', () => { const t = purse.finish(); serve(); f.counter(id, t); }]] : []), ...COUNTERS[id].items.map(([name, price], i) => [`${name} · ${price}d`, () => { const t = purse.buy(id, i); serve(); f.counter(id, t); }])]);
  };
  // Something to look at outside the case; some of it moves when used.
  f.sight = (id) => {
    const [place, title, text, act, then, undo] = SIGHTS[id], done = working.has(id); if (done) checked.add(id);
    show(place, title, done ? then : text, !act || (done && !undo) ? [] : [[done ? undo : act, () => { if (done) working.delete(id); else working.add(id); on.work(id, !done); f.sight(id); }]]);
  };
  // Something in the city the investigator has walked up to.
  f.use = (id) => {
    if (id === 'start') return c.active ? book() : show('Cinderwater Rail', 'The last train notice', 'The roster says everyone got off at the previous station. Someone has written in the margin, “Then whose case did I carry?”', [['Open The Ninth Bell case', () => { c.start(); close(); on.arrival(); }]]);
    if (id === 'atlas') return c.known('consent') ? show('Municipal archive', ...E.consent) : show('Municipal archive', 'The atlas opens by itself', 'The book has a hollow spine. A map wraps two letters and a folded petition. The seal is still soft.', c.ending ? [] : [['Unfold the petition', () => f.examine('consent')]]);
    if (id === 'gate') return f.gate(); if (id === 'finale') return f.bell();
    if (id === 'printer') return c.reported ? f.edition() : show('Evening Post', 'The formes go to press', 'The compositor reads what you brought back and sets a new line of type. Your story will run in the morning edition.', [['Print your account', () => { c.report(); on.filed(); f.edition(); }]]);
    if (Object.hasOwn(COUNTERS, id)) return f.counter(id); if (Object.hasOwn(SIGHTS, id)) return f.sight(id); f.examine(id);
  };
  f.witness = (id) => { const w = WITNESS[id], lead = WITNESS_OF[id]; c.start(); show(w[1], w[0], w[{ arrival: 2, inquiry: 3, aftermath: 4 }[c.phase()]], c.qualified(lead) && !c.ending ? [[SECOND[id][0], () => { c.corroborate(id); show(w[0], E[id][0], SECOND[id][1] + '\n\n' + E[id][1], [['Open the casebook', book]]); }]] : []); };
  // Which conversation someone is ready for: the one that belongs to where they are, or to what has been found out, before the usual one.
  const topic = (id, room) => { const fresh = (k) => notes.all()[k] === undefined; if (id === 'xio') return checked.has('receipts') && checked.has('balance') && fresh('xio:ingots') ? 'xio:ingots' : checked.has('hatch') && fresh('xio:post') ? 'xio:post' : id; if (id === 'audrey' && room === 'shelter') return 'audrey:shelter'; if (id === 'emlyn' && room === 'ward') return 'emlyn:dispensary'; return id === 'dwayne' && fresh('dwayne:nave') ? 'dwayne:nave' : id; };
  f.talk = (id, room, place) => {
    if (id === 'reinette') return show('Messenger', 'Reinette Tinekerr', '“Payment.” “Accepted.” “Give me.” “The letter.”');
    const key = topic(id, room), [name, trade0, line, ...replies] = CHATS[key], trade = place ?? trade0, m = replies.map(([say, answer, kept], i) => [say, () => { notes.keep(key, i); show(trade, name, answer + '\n\nNotebook  ·  ' + kept, []); }]);
    if (WITNESS[id]) m.push(['Ask about the last train', () => f.witness(id)]); show(trade, name, line, m);
  };
  f.names = NAMES; return f;
}
export const talks = (id) => id === 'reinette' || Object.hasOwn(CHATS, id);
