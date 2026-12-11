// Estate Simulator: buy-and-build property game, pass-and-play on one phone.
/* Design notes (original board, economy and cards for this app):
   - Board: a 40-space loop (the renderer needs 40 spaces with corners at 0, 10, 20 and 30) through a made-up seaside town.
     22 lots in 7 color groups of uneven size (3, 3, 4, 3, 4, 3, 2), 3 ferries, 3 utilities, 6 card spaces (3 Tide, 3 Town), 2 dues spaces.
   - Money: everyone starts with $1,600; passing or landing on Town Dock pays $150.
   - Lots: each holds up to 3 cabins, then a resort (4 build steps, not 5). Build cost is set per group.
     Rent comes from a formula tied to price P and build cost B: base = P/12, then base + 0.9B, + 2.2B, + 4.5B, + 7B (rounded to $5).
     A full set with nothing built charges 1.5x base. The bank holds 27 cabins and 9 resorts.
   - Ferries: $30 / $75 / $160 for 1 / 2 / 3 owned. Utilities: 5x / 8x / 14x the dice for 1 / 2 / 3 owned.
   - Mortgage pays 40% of the price; lifting it costs 50%. Taking a mortgaged lot in a trade costs a $15 transfer fee.
   - Sandbar (the "stuck" space): roll doubles, pay $60 or use a free pass. After two missed rolls you pay $60 and move.
   - Tide Cards (13, mostly movement) and Town Cards (14, mostly money).
   Higher rents per build dollar, one fewer build step and a smaller pass bonus aim a 4-player game at about 45 to 75 minutes. */
import { h, icon, inkOn, S, save, route, seg, sheet, toast, shuffle, haptic, beep, confirmSheet, onLeave, go, sfx, nameInput, nameChip } from './core.js';
import { bg, bpage } from './boardgames.js';
import { tableView, act, boardDice, pawnSVG } from './bgtable.js';
import { howTo } from './howto.js';

const VER = 2; // saved-game format; older saves are discarded
const TITLE = 'Estate Simulator';
const START = 1600, PASS = 150, OUT_FEE = 60, OUT_TRIES = 2, TRADE_FEE = 15;
const MAXC = 3, RES = MAXC + 1; // cabins per lot before a resort; h === RES means a resort
const CABINS = 27, RESORTS = 9; // the bank's whole supply
const GC = { sd: '#D9B26F', kp: '#5DBB63', co: '#FF6F61', lg: '#1CB5C9', vi: '#8E5CD9', ss: '#FF9F1C', nv: '#1E3A8A' };
const BC = { sd: 40, kp: 60, co: 90, lg: 110, vi: 130, ss: 160, nv: 190 }; // build cost per cabin or resort
const P_ = (n, s, g, p) => ({ t: 'prop', n, s, g, p });
const TIDE = { t: 'ch', n: 'Tide Card', s: 'Tide' }, TOWN = { t: 'cc', n: 'Town Card', s: 'Town' };
const SP = [
  { t: 'go', n: 'Town Dock', s: 'Dock' }, P_('Driftwood Lane', 'Drift Ln', 'sd', 50), { ...TIDE }, P_('Shell Street', 'Shell St', 'sd', 50), P_('Sandpiper Way', 'Sandpiper', 'sd', 70),
  { t: 'tax', n: 'Harbor Dues', s: 'Dues', amt: 75 }, { t: 'port', n: 'North Ferry', s: 'N Ferry', p: 180 }, P_('Kelp Gardens', 'Kelp Gdn', 'kp', 90), { ...TOWN }, P_('Pebble Cove', 'Pebble', 'kp', 90),
  { t: 'jail', n: 'Sandbar', s: 'Sandbar' }, P_('Gull Hill', 'Gull Hill', 'kp', 110), { t: 'util', n: 'Water Tower', s: 'Water', p: 140, gl: 'drop' }, P_('Coral Row', 'Coral Row', 'co', 130), P_('Reef Market', 'Reef Mkt', 'co', 130),
  { ...TIDE }, P_('Starfish Square', 'Starfish', 'co', 150), P_('Anemone Arcade', 'Anemone', 'co', 160), { t: 'port', n: 'East Ferry', s: 'E Ferry', p: 180 }, P_('Lagoon Walk', 'Lagoon', 'lg', 180),
  { t: 'free', n: 'Beach Day', s: 'Beach' }, P_('Heron Bay', 'Heron Bay', 'lg', 180), { ...TOWN }, P_('Mangrove Pier', 'Mangrove', 'lg', 200), { t: 'util', n: 'Ice House', s: 'Ice House', p: 140, gl: 'ice' },
  P_('Lantern Hill', 'Lantern', 'vi', 220), P_('Twilight Terrace', 'Twilight', 'vi', 220), { ...TIDE }, P_('Orchid Isle', 'Orchid', 'vi', 240), P_('Moonrise Marina', 'Moonrise', 'vi', 250),
  { t: 'gojail', n: 'Run Aground', s: 'Aground' }, { t: 'port', n: 'West Ferry', s: 'W Ferry', p: 180 }, P_('Sunset Strand', 'Sunset', 'ss', 270), { ...TOWN }, P_('Pelican Point', 'Pelican', 'ss', 280),
  P_('Seaglass Bluff', 'Seaglass', 'ss', 300), { t: 'util', n: 'Wind Farm', s: 'Wind Farm', p: 140, gl: 'wind' }, P_('Lighthouse Point', 'Lighthouse', 'nv', 340), { t: 'tax', n: 'Yacht Club Dues', s: 'Club Dues', amt: 125 }, P_('Starlight Island', 'Starlight', 'nv', 400),
];
const r5 = (v) => v < 20 ? Math.round(v) : Math.round(v / 5) * 5;
SP.forEach((x) => { if (x.t !== 'prop') return; const B = BC[x.g], b = Math.round(x.p / 12);
  x.hc = B; x.rent = [b, r5(b + .9 * B), r5(b + 2.2 * B), r5(b + 4.5 * B), r5(b + 7 * B)]; x.set = Math.ceil(b * 1.5); });
const MORT = (i) => Math.round(SP[i].p * .4 / 5) * 5, LIFT = (i) => Math.ceil(SP[i].p * .5 / 5) * 5;
const idxOf = (t) => SP.map((x, i) => x.t === t ? i : -1).filter((i) => i >= 0);
const PORTS = idxOf('port'), UTILS = idxOf('util');
const PRENT = [0, 30, 75, 160], UMUL = [0, 5, 8, 14];
const at = (n) => SP.findIndex((x) => x.n === n);
// Tide Cards (kind 'ch') and Town Cards (kind 'cc')
const CH = [['A fair wind carries you home. Advance to Town Dock and collect $150.', { to: 0 }], ['Sail up to Lantern Hill. If you pass Town Dock, collect $150.', { to: at('Lantern Hill') }],
  ['Moonlight cruise: head straight to Starlight Island.', { to: at('Starlight Island') }], ['Catch the next ferry. If someone owns it, pay them the usual fare.', { near: 'port' }],
  ['The tide turns. Drift back 2 spaces.', { back: 2 }], ['A strong current pushes you forward 4 spaces.', { fwd: 4 }],
  ['You missed the channel markers. You are stuck on the Sandbar.', { jail: 1 }], ['Tow Rope: pulls you off the Sandbar for free. Keep this card until you need it.', { goo: 1 }],
  ['Power cut at the pier! Go to the next utility. If someone owns it, roll and pay them 6 times the roll.', { near: 'util', umul: 6 }], ['The reef festival is on. Visit Coral Row.', { to: at('Coral Row') }],
  ['You found a message in a bottle with $60 inside.', { cash: 60 }], ['A gull stole your sandwich. Buy another for $15.', { cash: -15 }],
  ['Your boats need fresh paint: pay $20 per cabin and $80 per resort.', { repair: [20, 80] }]];
const CC = [['The bakery sold out of your famous muffins. Collect $80.', { cash: 80 }], ['Your sandcastle won first prize. Collect $120.', { cash: 120 }],
  ['Library fine for an overdue sea atlas. Pay $25.', { cash: -25 }], ['Town picnic: you bring snacks for everyone. Pay each player $25.', { each: -25 }],
  ['It is Harbor Day! Every player sends you $15.', { each: 15 }], ['The dentist says floss more. Pay $60.', { cash: -60 }],
  ['Friendly Dolphin: nudges you off the Sandbar for free. Keep this card until you need it.', { goo: 1 }], ['Lost your keys at the beach. The locksmith charges $40.', { cash: -40 }],
  ['Your lemonade stand had a great summer. Collect $45.', { cash: 45 }], ['Town inspection: pay $30 per cabin and $90 per resort.', { repair: [30, 90] }],
  ['The post office owes you a refund. Collect $15.', { cash: 15 }], ['You judged the fishing contest. Collect $50.', { cash: 50 }],
  ['You dozed off in a rowboat and drifted out. You are stuck on the Sandbar.', { jail: 1 }], ['Take the shuttle to Town Dock and collect $150.', { to: 0 }]];
const PCOL = ['#266BFF', '#FF5A3C', '#1FCB6E', '#FFC21A', '#8251FF', '#FF4F8B'];
const RULES = 'Everyone starts with $1,600. Roll the 3D dice and move around the seaside town.\n\nLand on an unowned lot, ferry or utility: buy it at the printed price, or it goes to auction and anyone (you too) can bid from $1. Land on someone else\'s: pay rent. Own a whole color group and rent goes up by half on empty lots, and you can build evenly: up to 3 cabins per lot, then a resort. The bank has only 27 cabins and 9 resorts.\n\nFerries charge $30, $75 or $160 when the owner has 1, 2 or 3. Utilities charge 5, 8 or 14 times the dice.\n\nDoubles = roll again. Three doubles in a row and you run aground: stuck on the Sandbar. Get off by rolling doubles, paying $60, or using a free-pass card. After two missed rolls you pay $60 and move.\n\nPassing or landing on Town Dock pays $150. Tide Cards and Town Cards do what they say.\n\nTrade anything with anyone on your turn. Short on cash? Sell cabins back for half, or mortgage a lot for 40% of its price (lifting the mortgage costs 50%). Taking a mortgaged lot in a trade costs a $15 transfer fee. Can\'t pay = bankrupt: your things go to the player you owe, or to auction if you owe the bank. Last one standing wins, or end the game from the menu and the richest player wins.';

route(/^play\/board\/opoly$/, () => {
  const st = bg(); const body = h('div');
  let G = st.opoly; let busy = false;
  // a game saved by the old board (or a damaged save) can't be read: start fresh
  if (G && (G.v !== VER || !Array.isArray(G.P) || !G.own || !Array.isArray(G.ch) || !Array.isArray(G.cc))) { G = null; st.opoly = null; save(); }
  if (G?.phase === 'auction') G.phase = 'buy';
  const persist = () => { st.opoly = G; save(); };
  // ---------- setup ----------
  const begin = (names) => { st.opNames = names; G = { v: VER, P: names.map((n, i) => ({ n, c: PCOL[i], cash: START, pos: 0, jail: -1, goo: 0, out: false })), own: {}, turn: 0, dbl: 0, phase: 'roll', log: [names[0] + ' goes first.'], ch: shuffle(CH.map((_, i) => i)), cc: shuffle(CC.map((_, i) => i)), last: [1, 1] }; persist(); render(); };
  const restart = async () => {
    const how = await new Promise((res) => { let done = false; const close = sheet('Restart game?', h('div', { class: 'stack' }, h('p', { class: 'muted', style: { margin: '0 4px' } }, 'The current game will be lost.'),
      h('button', { class: 'btn primary block', onclick: () => { done = true; close(); res('same'); } }, 'Restart with the same players'),
      h('button', { class: 'btn block', onclick: () => { done = true; close(); res('new'); } }, 'Change players'),
      h('button', { class: 'btn ghost block', onclick: () => { done = true; close(); res(null); } }, 'Cancel')), { onClose: () => !done && res(null) }); });
    if (!how) return; busy = false; closeTV(); G = null; st.opoly = null; save();
    if (how === 'same') begin(st.opNames); else setup();
  };
  const setup = () => {
    const names = [...(st.opNames || S.party.players || []).slice(0, 6)];
    const inp = nameInput('Add name'); inp.id = 'bg-add'; const many = !st.opNames && (S.party.players || []).length > 6;
    const add = () => { const n = inp.value.trim(); if (n && names.length < 6 && !names.includes(n)) names.push(n); inp.value = ''; draw(); };
    inp.onkeydown = (e) => { if (e.key === 'Enter') add(); };
    const draw = () => body.replaceChildren(h('div', { class: 'stack fade-in' }, h('label', { class: 'flabel', htmlFor: 'bg-add' }, 'Who\'s playing? (2–6)'), many ? h('p', { class: 'small muted', style: { margin: '0 4px' } }, 'Up to 6 players, so the first 6 from your group are in. Remove a name to swap someone in.') : null, h('div', { class: 'flex' }, inp, h('button', { class: 'btn primary sm', onclick: add }, 'Add')),
      h('div', { class: 'flex wrap' }, names.map((n, i) => nameChip(n, () => { names.splice(i, 1); draw(); }, { boxShadow: `inset 0 0 0 3px ${PCOL[i]}` }))),
      names.length >= 2 ? h('button', { class: 'btn accent block', onclick: () => begin(names) }, 'Start') : h('p', { class: 'small muted center' }, 'Need at least 2 players')));
    draw();
  };
  // ---------- rules engine ----------
  const cur = () => G.P[G.turn];
  const log = (m) => { G.log.push(m); G.log = G.log.slice(-30); };
  const inGroup = (g) => SP.map((x, i) => x.g === g ? i : -1).filter((i) => i >= 0);
  const owns = (pi, i) => G.own[i]?.o === pi;
  const hasSet = (pi, g) => inGroup(g).every((i) => owns(pi, i));
  const houses = (i) => G.own[i]?.h || 0;
  const cabinsLeft = () => CABINS - Object.values(G.own).reduce((s, o) => s + (o.h < RES ? o.h || 0 : 0), 0);
  const resortsLeft = () => RESORTS - Object.values(G.own).filter((o) => o.h === RES).length;
  const rentFor = (i, roll) => {
    const x = SP[i], o = G.own[i]; if (!o || o.m) return 0;
    if (x.t === 'prop') return o.h ? x.rent[o.h] : hasSet(o.o, x.g) ? x.set : x.rent[0];
    if (x.t === 'port') return PRENT[PORTS.filter((j) => owns(o.o, j)).length];
    if (x.t === 'util') return roll * UMUL[UTILS.filter((j) => owns(o.o, j)).length];
    return 0;
  };
  const worth = (pi) => G.P[pi].cash + Object.entries(G.own).filter(([, o]) => o.o === pi).reduce((s, [i, o]) => s + (o.m ? 0 : MORT(+i)) + (o.h || 0) * (SP[i].hc || 0) / 2, 0);
  // raise cash automatically: sell cabins, then mortgage
  const raise = (pi, need) => {
    const p = G.P[pi]; const mine = () => Object.keys(G.own).map(Number).filter((i) => owns(pi, i)).sort((a, b) => SP[b].p - SP[a].p);
    for (const i of mine()) while (p.cash < need && houses(i) > 0) { if (houses(i) === RES && cabinsLeft() < MAXC) { p.cash += SP[i].hc * RES / 2; G.own[i].h = 0; log(`${p.n} sold the resort on ${SP[i].n}.`); break; } G.own[i].h--; p.cash += SP[i].hc / 2; log(`${p.n} sold a ${houses(i) === MAXC ? 'resort' : 'cabin'} on ${SP[i].n}.`); }
    for (const i of mine()) if (p.cash < need && !G.own[i].m && !inGroup(SP[i].g || '-').some((j) => houses(j))) { G.own[i].m = true; p.cash += MORT(i); log(`${p.n} mortgaged ${SP[i].n}.`); }
    return p.cash >= need;
  };
  const pay = (pi, amt, to = null) => {
    const p = G.P[pi]; if (amt <= 0) return true;
    if (p.cash < amt && !raise(pi, amt)) { bankrupt(pi, to); return false; }
    p.cash -= amt; if (to != null) G.P[to].cash += amt; sfx.coins(); return true;
  };
  const bankrupt = (pi, to) => {
    const p = G.P[pi]; p.out = true; log(`${p.n} is bankrupt!`); haptic([80, 40, 80]); sfx.bad();
    for (const i of Object.keys(G.own)) if (G.own[i].o === pi) { if (to != null) { G.own[i].o = to; G.own[i].h = 0; } else { delete G.own[i]; (G.aq ||= []).push(+i); } }
    if (to != null) { G.P[to].cash += Math.max(0, p.cash); G.P[to].goo += p.goo; (G.P[to].gooK ||= []).push(...(p.gooK || [])); } else (p.gooK || []).forEach(([k, id]) => (k === 'ch' ? G.ch : G.cc).push(id));
    p.cash = 0; p.goo = 0; p.gooK = [];
  };
  const alive = () => G.P.filter((p) => !p.out);
  const JAIL = idxOf('jail')[0];
  const toJail = (p) => { p.pos = JAIL; p.jail = 0; G.dbl = 0; log(`${p.n} is stuck on the Sandbar.`); sfx.bad(); };
  const walk = async (p, steps) => {
    const dir = Math.sign(steps), N = SP.length;
    for (let k = 0; k < Math.abs(steps); k++) { p.pos = (p.pos + dir + N) % N; if (p.pos === 0 && dir > 0) { p.cash += PASS; log(`${p.n} passed Town Dock: +$${PASS}.`); sfx.coins(); } drawBoard(); sfx.step(); await new Promise((r) => setTimeout(r, 110)); }
  };
  const goTo = async (p, to) => walk(p, ((to - p.pos) + SP.length) % SP.length || SP.length);
  // resolve the square the current player landed on. returns 'buy' when a decision is needed
  // umul: a card sent you to a utility, so roll fresh and pay umul times that roll
  const land = async (roll, mult = 1, umul = 0) => {
    const p = cur(); const pi = G.turn; const x = SP[p.pos];
    if (x.t === 'gojail') { toJail(p); return; }
    if (x.t === 'tax') { log(`${p.n} paid ${x.n}: $${x.amt}.`); pay(pi, x.amt); return; }
    if (x.t === 'cc' || x.t === 'ch') return card(x.t, roll);
    if (x.p) {
      const o = G.own[p.pos];
      if (!o) return p.cash >= x.p ? 'buy' : (log(`${p.n} can't afford ${x.n}: it goes to auction.`), 'auction');
      if (o.o === pi) return;
      if (o.m) { log(`${x.n} is mortgaged: no rent.`); return; }
      let r = rentFor(p.pos, roll) * mult;
      if (umul && x.t === 'util') { const v = await D.roll(); G.last = v; r = (v[0] + v[1]) * umul; log(`${p.n} rolled ${v[0] + v[1]} for the utility: ${umul} × the roll.`); }
      log(`${p.n} paid $${r} rent to ${G.P[o.o].n}.`); pay(pi, r, o.o);
    }
  };
  const card = async (kind, roll) => {
    const deck = kind === 'ch' ? G.ch : G.cc; const list = kind === 'ch' ? CH : CC;
    const id = deck.shift(); const [txt, a] = list[id]; if (!a.goo) deck.push(id);
    await new Promise((r) => { const close = sheet(kind === 'ch' ? 'Tide Card' : 'Town Card', h('div', { class: 'stack' }, h('div', { class: 'opcard ' + kind }, txt), h('button', { class: 'btn primary block', onclick: () => close() }, 'OK')), { onClose: r }); });
    const p = cur(), pi = G.turn; log(`${p.n}: ${txt}`);
    if (a.cash) { if (a.cash > 0) p.cash += a.cash; else pay(pi, -a.cash); }
    if (a.goo) { p.goo++; (p.gooK ||= []).push([kind, id]); }
    if (a.jail) return toJail(p);
    if (a.each) for (let j = 0; j < G.P.length; j++) if (j !== pi && !G.P[j].out) { if (a.each > 0) pay(j, a.each, pi); else pay(pi, -a.each, j); }
    if (a.repair) { const t = Object.entries(G.own).filter(([, o]) => o.o === pi).reduce((s, [, o]) => s + (o.h === RES ? a.repair[1] : (o.h || 0) * a.repair[0]), 0); pay(pi, t); }
    if (p.out) return;
    if (a.to != null) { await goTo(p, a.to); return land(roll); }
    if (a.back) { await walk(p, -a.back); return land(roll); }
    if (a.fwd) { await walk(p, a.fwd); return land(roll); }
    if (a.near) { const ts = a.near === 'port' ? PORTS : UTILS; const to = ts.find((t) => t > p.pos) ?? ts[0]; await goTo(p, to); return land(roll, 1, a.umul || 0); }
  };
  const nextTurn = () => { if (alive().length < 2) return; do G.turn = (G.turn + 1) % G.P.length; while (G.P[G.turn].out); G.dbl = 0; G.phase = 'roll'; log(`${cur().n}'s turn.`); persist(); render(); };
  const afterResolve = (rolledDouble) => {
    if (alive().length < 2) { G.phase = 'over'; persist(); return render(); }
    if (cur().out) { G.phase = 'end'; persist(); return render(); }
    G.phase = rolledDouble && cur().jail < 0 ? 'roll' : 'end'; persist(); render();
  };
  const doRoll = async () => {
    if (busy) return; if (!D) layout(); if (!D) return toast('One moment…'); busy = true; render();
    const v = await D.roll(); G.last = v; const p = cur(); const dbl = v[0] === v[1]; const sum = v[0] + v[1]; log(`${p.n} rolled ${sum}${dbl ? " (doubles)" : ""}.`);
    if (p.jail >= 0) {
      if (dbl) { p.jail = -1; log(`${p.n} rolled doubles and floated off the Sandbar.`); }
      else { p.jail++; if (p.jail >= OUT_TRIES) { log(`${p.n} paid $${OUT_FEE} for a tow off the Sandbar.`); if (!pay(G.turn, OUT_FEE)) { busy = false; return afterResolve(false); } p.jail = -1; } else { log(`${p.n} is still stuck on the Sandbar.`); busy = false; return afterResolve(false); } }
      await walk(p, sum); const r = await land(sum); busy = false; if (r === 'buy') { G.phase = 'buy'; G.again = false; persist(); return render(); } if (r === 'auction') await auction(p.pos); return afterResolve(false);
    }
    if (dbl) { G.dbl++; if (G.dbl >= 3) { toJail(p); busy = false; return afterResolve(false); } }
    await walk(p, sum); const r = await land(sum); busy = false;
    if (r === 'buy') { G.phase = 'buy'; G.again = dbl; persist(); return render(); }
    if (r === 'auction') await auction(p.pos);
    afterResolve(dbl && cur().jail < 0);
  };
  const buy = () => { if (G.phase !== 'buy') return; const p = cur(); const x = SP[p.pos]; p.cash -= x.p; G.own[p.pos] = { o: G.turn, h: 0, m: false }; log(`${p.n} bought ${x.n} for $${x.p}.`); sfx.coins(); haptic(20); afterResolve(G.again && p.jail < 0); };
  const passBuy = async () => { if (G.phase !== 'buy') return; log(`${cur().n} didn't buy ${SP[cur().pos].n}: auction.`); G.phase = 'auction'; render(); await auction(cur().pos); afterResolve(G.again && cur().jail < 0); };
  // open auction around the table: anyone still in can raise; the last high bid wins when you tap Sold
  const auction = (i) => new Promise((res) => {
    const x = SP[i]; let bid = 0, lead = null, fin = false; const outS = new Set(); const box = h('div', { class: 'stack' });
    const bidders = G.P.map((_, k) => k).filter((k) => !G.P[k].out);
    const finish = () => { if (fin) return; fin = true;
      if (lead != null) { G.P[lead].cash -= bid; G.own[i] = { o: lead, h: 0, m: false }; log(`${G.P[lead].n} won ${x.n} at auction for $${bid}.`); sfx.coins(); haptic(20); } else log(`No one bid on ${x.n}. It stays with the bank.`);
      persist(); res(); };
    const draw = () => box.replaceChildren(
      h('p', { class: 'small muted', style: { margin: 0 } }, `Printed price $${x.p}. Everyone can bid, including whoever passed. Bids start at $1.`),
      h('div', { class: 'op-bid' }, h('span', null, lead == null ? 'No bids yet' : 'High bid: ' + G.P[lead].n), h('b', null, '$' + bid)),
      h('div', { class: 'group' }, bidders.map((k) => { const q = G.P[k], o = outS.has(k);
        return h('div', { class: 'rowi op-bidder' + (k === lead ? ' on' : '') + (o ? ' out' : '') }, h('i', { class: 'opdot', style: { background: q.c } }), h('div', { class: 't' }, h('b', null, q.n), h('span', null, o ? 'Out' : '$' + q.cash)),
          o ? null : [1, 10, 50].map((inc) => h('button', { class: 'btn sm', disabled: bid + inc > q.cash, 'aria-label': `${q.n} bids $${bid + inc}`, onclick: () => { bid += inc; lead = k; beep(520 + inc * 6, .05); draw(); } }, '+' + inc)),
          o || k === lead ? null : h('button', { class: 'btn sm ghost', 'aria-label': q.n + ' drops out', onclick: () => { outS.add(k); draw(); } }, 'Out')); })),
      h('button', { class: 'btn primary block', onclick: () => close() }, lead == null ? 'No one wants it' : `Sold to ${G.P[lead].n} for $${bid}`));
    draw(); const close = sheet('Auction: ' + x.n, box, { onClose: finish });
  });
  let auctioning = false;
  const runAuctions = async () => { auctioning = true; while (G.aq?.length && G.phase !== 'over') { const i = G.aq.shift(); persist(); await auction(i); } auctioning = false; render(); };
  // ---------- sheets ----------
  const info = (i) => { const x = SP[i], o = G.own[i];
    const rows = x.t === 'prop' ? [['Rent', '$' + x.rent[0]], ['Full group, nothing built', '$' + x.set], ...Array.from({ length: MAXC }, (_, k) => [k + 1 + ' cabin' + (k ? 's' : ''), '$' + x.rent[k + 1]]), ['Resort', '$' + x.rent[RES]], ['Cabin or resort cost', '$' + x.hc]] : x.t === 'port' ? PORTS.map((_, k) => [k + 1 + ' ferr' + (k ? 'ies' : 'y'), '$' + PRENT[k + 1]]) : x.t === 'util' ? UTILS.map((_, k) => [k + 1 + ' utilit' + (k ? 'ies' : 'y'), UMUL[k + 1] + ' × dice']) : [];
    sheet(x.n, h('div', { class: 'stack' }, h('div', { class: 'opdeed', style: { '--g': GC[x.g] || '#14130F' } }, h('b', null, x.n), x.p ? h('span', null, 'Price $' + x.p + ' · mortgage $' + MORT(i)) : h('span', null, { go: 'Collect $' + PASS + ' every time you pass or land here.', jail: 'Just watching the boats, unless you are stuck here.', free: 'Take a beach day. Nothing happens here.', gojail: 'You run aground: go straight to the Sandbar. No Town Dock money on the way.', tax: 'Pay $' + x.amt + '.', cc: 'Draw a Town Card.', ch: 'Draw a Tide Card.' }[x.t])),
      rows.length ? h('div', { class: 'group' }, rows.map(([a, b]) => h('div', { class: 'rowi' }, h('div', { class: 't' }, h('b', { style: { fontWeight: 600 } }, a)), h('b', null, b)))) : null,
      o ? h('p', { class: 'muted center', style: { margin: 0 } }, 'Owned by ' + G.P[o.o].n + (o.m ? ' (mortgaged)' : '') + (o.h ? ` · ${o.h === RES ? 'resort' : o.h + ' cabin' + (o.h > 1 ? 's' : '')}` : '')) : null)); };
  const buildSheet = () => { const pi = G.turn; const p = cur(); const box = h('div', { class: 'stack' });
    const draw = () => { const sets = Object.keys(GC).filter((g) => hasSet(pi, g) && !inGroup(g).some((i) => G.own[i].m)); const cl = cabinsLeft(), rl = resortsLeft();
      box.replaceChildren(...(sets.length ? [h('p', { class: 'small muted', style: { margin: 0 } }, `Cash $${p.cash}. Build evenly: every lot in a group needs a cabin before any gets a second. After ${MAXC} cabins a lot can take a resort. The bank has ${cl} cabin${cl === 1 ? '' : 's'} and ${rl} resort${rl === 1 ? '' : 's'} left.`), ...sets.map((g) => h('div', { class: 'group' }, inGroup(g).map((i) => { const hs = houses(i), grp = inGroup(g).map(houses);
        return h('div', { class: 'rowi' }, h('i', { style: { width: 10, alignSelf: 'stretch', borderRadius: 4, background: GC[g] } }), h('div', { class: 't' }, h('b', null, SP[i].n), h('span', null, hs === RES ? 'Resort' : hs + ' cabin' + (hs === 1 ? '' : 's') + ' · $' + SP[i].hc + ' each')),
          h('button', { class: 'btn sm', disabled: hs === 0 || hs < Math.max(...grp) || (hs === RES && cl < MAXC), onclick: () => { G.own[i].h--; p.cash += SP[i].hc / 2; log(`${p.n} sold a ${hs === RES ? 'resort' : 'cabin'} on ${SP[i].n}.`); persist(); draw(); render(); } }, '−'),
          h('button', { class: 'btn sm primary', disabled: hs === RES || hs > Math.min(...grp) || p.cash < SP[i].hc || (hs < MAXC ? cl < 1 : rl < 1), onclick: () => { G.own[i].h++; p.cash -= SP[i].hc; beep(700, .06); log(`${p.n} built on ${SP[i].n}.`); persist(); draw(); render(); } }, '+')); })))] : [h('div', { class: 'empty' }, 'Own every lot in a color group (none mortgaged) to build cabins.')])); };
    draw(); sheet('Build cabins', box); };
  const mortSheet = () => { const pi = G.turn; const p = cur(); const box = h('div');
    const draw = () => { const mine = Object.keys(G.own).map(Number).filter((i) => owns(pi, i)).sort((a, b) => a - b);
      box.replaceChildren(mine.length ? h('div', { class: 'group' }, mine.map((i) => { const o = G.own[i]; const blocked = SP[i].g && inGroup(SP[i].g).some((j) => houses(j)); const cost = LIFT(i);
        return h('div', { class: 'rowi' }, h('div', { class: 't' }, h('b', null, SP[i].n), h('span', null, o.m ? `Mortgaged · lift it for $${cost}` : blocked ? 'Sell cabins first' : `Mortgage for $${MORT(i)}`)),
          o.m ? h('button', { class: 'btn sm primary', disabled: p.cash < cost, onclick: () => { o.m = false; p.cash -= cost; log(`${p.n} lifted the mortgage on ${SP[i].n}.`); persist(); draw(); render(); } }, 'Lift') : h('button', { class: 'btn sm', disabled: blocked, onclick: () => { o.m = true; p.cash += MORT(i); log(`${p.n} mortgaged ${SP[i].n}.`); persist(); draw(); render(); } }, 'Mortgage')); })) : h('div', { class: 'empty' }, 'You don\'t own anything yet.')); };
    draw(); sheet('Mortgage', box); };
  const tradeSheet = () => { const pi = G.turn; const others = G.P.map((p, i) => i).filter((i) => i !== pi && !G.P[i].out); if (!others.length) return;
    let pj = others[0]; const give = new Set(), get = new Set(); const box = h('div', { class: 'stack' });
    const cashA = h('input', { type: 'number', inputmode: 'numeric', placeholder: '$ you give', min: 0 }), cashB = h('input', { type: 'number', inputmode: 'numeric', placeholder: '$ you get', min: 0 });
    const list = (who, set) => { const mine = Object.keys(G.own).map(Number).filter((i) => owns(who, i) && !(SP[i].g && inGroup(SP[i].g).some((j) => houses(j)))); return mine.length ? h('div', { class: 'flex wrap' }, mine.map((i) => h('button', { class: 'chip' + (set.has(i) ? ' on' : ''), style: { boxShadow: `inset 4px 0 0 ${GC[SP[i].g] || '#14130F'}` }, onclick: (e) => { set.has(i) ? set.delete(i) : set.add(i); e.currentTarget.classList.toggle('on'); } }, SP[i].s))) : h('p', { class: 'small dim', style: { margin: 0 } }, 'Nothing tradeable'); };
    const draw = () => box.replaceChildren(seg(others.map((i) => [i, G.P[i].n]), pj, (v) => { pj = v; give.clear(); get.clear(); draw(); }), h('b', null, 'You give'), list(pi, give), cashA, h('b', null, G.P[pj].n + ' gives'), list(pj, get), cashB,
      h('button', { class: 'btn primary block', onclick: async () => { const a = Math.max(0, +cashA.value || 0), b = Math.max(0, +cashB.value || 0);
        if (a > G.P[pi].cash || b > G.P[pj].cash) return toast('Not enough cash for that'); if (!give.size && !get.size && !a && !b) return;
        close(); const mf = [...give, ...get].filter((i) => G.own[i].m); const desc = (mf.length ? `Whoever receives a mortgaged lot pays a $${TRADE_FEE} transfer fee. ` : '') + `${G.P[pi].n} gives ${[...[...give].map((i) => SP[i].n), a ? '$' + a : ''].filter(Boolean).join(', ') || 'nothing'}.\n${G.P[pj].n} gives ${[...[...get].map((i) => SP[i].n), b ? '$' + b : ''].filter(Boolean).join(', ') || 'nothing'}.`;
        if (!await confirmSheet(`Pass to ${G.P[pj].n}: accept?`, desc, 'Accept trade', false)) return toast('Trade declined');
        give.forEach((i) => G.own[i].o = pj); get.forEach((i) => G.own[i].o = pi); G.P[pi].cash += b - a; G.P[pj].cash += a - b; log(`Trade: ${G.P[pi].n} ⇄ ${G.P[pj].n}.`);
        const fee = (set, who) => [...set].filter((i) => G.own[i].m).forEach((i) => { log(`${G.P[who].n} paid a $${TRADE_FEE} transfer fee on mortgaged ${SP[i].n}.`); pay(who, TRADE_FEE); });
        fee(give, pj); fee(get, pi); beep(880, .1); persist(); render(); } }, 'Propose trade'));
    draw(); const close = sheet('Trade', box); };
  const endGame = async () => { if (!await confirmSheet('End the game?', 'Richest player (cash + property) wins.', 'End game', false)) return; G.phase = 'over'; persist(); render(); };
  // ---------- view: the whole phone is the board ----------
  const GLY = {
    cc: '<svg class="gl" viewBox="0 0 24 24" fill="none" stroke="#191712" stroke-width="2" stroke-linejoin="round"><path d="M3 10h18v10H3z"/><path d="M3 10c0-4 3-6 9-6s9 2 9 6"/><path d="M10 12h4v3h-4z" fill="#F2B705"/></svg>',
    ch: '<svg class="gl" viewBox="0 0 24 24" fill="none" stroke="#0A5A75" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></svg>',
    port: '<svg class="gl" viewBox="0 0 24 24" fill="none" stroke="#191712" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="5" r="2"/><path d="M12 7v13M7 11h10M4 14c0 4 4 6 8 6s8-2 8-6"/></svg>',
    drop: '<svg class="gl" viewBox="0 0 24 24" fill="none" stroke="#191712" stroke-width="2" stroke-linejoin="round"><path d="M12 3c3 4.5 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 3-6.5 6-11z" fill="#7FD0F0"/></svg>',
    ice: '<svg class="gl" viewBox="0 0 24 24" fill="none" stroke="#191712" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10M9 4l3 2 3-2M9 20l3-2 3 2"/></svg>',
    wind: '<svg class="gl" viewBox="0 0 24 24" fill="none" stroke="#191712" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10v12M9 22h6M12 10L12 2.5M12 10l6.5 3.8M12 10l-6.5 3.8"/><circle cx="12" cy="10" r="1.6" fill="#191712"/></svg>',
    tax: '<svg class="gl" viewBox="0 0 24 24" fill="none" stroke="#191712" stroke-width="2"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg>',
  };
  const CORNER = {
    go: '<svg viewBox="0 0 24 24" fill="none" stroke="#0A5A75" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Town Dock<small>Collect $' + PASS + '</small>',
    jail: '<svg viewBox="0 0 24 24" fill="none" stroke="#191712" stroke-width="2.2"><rect x="4" y="4" width="16" height="16" rx="2" fill="#F2B705"/><path d="M9 4v16M15 4v16"/></svg>Sandbar<small>Stuck here</small>',
    free: '<svg viewBox="0 0 24 24" fill="none" stroke="#191712" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4" fill="#F2B705"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg>Beach Day',
    gojail: '<svg viewBox="0 0 24 24" fill="none" stroke="#191712" stroke-width="2.2" stroke-linecap="round"><path d="M12 3a4 4 0 0 1 4 4v3H8V7a4 4 0 0 1 4-4z"/><rect x="5" y="10" width="14" height="11" rx="2" fill="#7FD0F0"/></svg>Run Aground<small>To the Sandbar</small>',
  };
  // where pawns sit when several share a space
  const OFF = [[], [[0, 0]], [[-5, -4], [5, 4]], [[-6, -5], [6, -5], [0, 6]], [[-6, -6], [6, -6], [-6, 6], [6, 6]], [[-7, -7], [7, -7], [0, 0], [-7, 7], [7, 7]], [[-7, -8], [7, -8], [-7, 0], [7, 0], [-7, 8], [7, 8]]];
  let D, TV, geo, spacesEl, pawnEls = [];
  const tilt = () => (TV?.look === 'print' ? 0 : 24);
  const sideOf = (i) => i < 10 ? 'bot' : i < 20 ? 'lft' : i < 30 ? 'top' : 'rgt';
  const place = (i) => { const { BW, bh, C, sw, sh } = geo;
    if (i === 0) return [BW - C, bh - C, C, C]; if (i < 10) return [BW - C - i * sw, bh - C, sw, C]; if (i === 10) return [0, bh - C, C, C];
    if (i < 20) return [0, bh - C - (i - 10) * sh, C, sh]; if (i === 20) return [0, 0, C, C]; if (i < 30) return [C + (i - 21) * sw, 0, sw, C];
    if (i === 30) return [BW - C, 0, C, C]; return [BW - C, C + (i - 31) * sh, C, sh]; };
  const layout = () => {
    if (!TV || (busy && D)) return; const W0 = TV.stage.clientWidth, H0 = TV.stage.clientHeight; if (!W0 || H0 < 100) return;
    if (geo && geo.W0 === W0 && geo.H0 === H0 && geo.look === TV.look) return;
    const BW = Math.min(W0 - 22, 560), corner = (w) => Math.round(Math.max(56, Math.min(70, w * .18))); let bh = H0 - 16;
    // a tilted board looks shorter: grow it until its on-screen height fills the space under the turn buttons
    for (let pass = 0; pass < 4; pass++) { build(W0, H0, BW, bh, corner(BW)); if (!tilt()) break; const got = TV.stage.firstChild.getBoundingClientRect().height; if (Math.abs(got - (H0 - 12)) < 3) break; bh = bh * (H0 - 12) / got; }
    // Never wider than tall (a short landscape screen squashed the side spaces until their labels overlapped):
    // keep the board square and shrink it until it fits the height.
    if (bh < BW) { let s = Math.min(BW, H0 - 16);
      for (let pass = 0; pass < 5; pass++) { build(W0, H0, s, s, corner(s)); if (!tilt()) break; const got = TV.stage.firstChild.getBoundingClientRect().height; if (got <= H0 - 8 && got >= H0 - 16) break; s = Math.min(BW, s * (H0 - 12) / got); } }
  };
  const build = (W0, H0, BW, bh, C) => {
    geo = { W0, H0, look: TV.look, BW, bh, C, sw: (BW - 2 * C) / 9, sh: (bh - 2 * C) / 9 };
    const plane = h('div', { class: 'tv-plane', style: { left: (W0 - BW) / 2 + 'px', bottom: '6px', width: BW + 'px', height: bh + 'px', transform: `rotateX(${tilt()}deg)` } });
    spacesEl = h('div');
    const centre = h('div', { class: 'op-centre', style: { left: C + 'px', top: C + 'px', width: BW - 2 * C + 'px', height: bh - 2 * C + 'px' } }, h('div', { class: 'op-logo', style: { fontSize: '22px', lineHeight: '1.05' }, html: 'Estate<br>Simulator' }),
      h('div', { class: 'op-pile', style: { left: 'calc(50% - 80px)', bottom: '40px', background: '#FFB547' }, html: 'Tide<br>Cards' }), h('div', { class: 'op-pile', style: { left: 'calc(50% + 6px)', bottom: '40px', background: '#7FD0F0' }, html: 'Town<br>Cards' }));
    plane.append(h('div', { class: 'op-board' }, centre, spacesEl));
    if (tilt()) plane.append(h('div', { class: 'op-edge' }));
    D = boardDice(2, 34, G.last); Object.assign(D.el.style, { left: BW / 2 - 44 + 'px', top: bh * .58 + 'px' }); plane.append(D.el);
    pawnEls = G.P.map((p) => { const sh = h('div', { class: 'tv-sh', style: { width: '18px', height: '8px' } }), up = h('div', { class: 'tv-up', html: pawnSVG(p.c), style: { width: '22px', height: '34px' } }); plane.append(sh, up); return { sh, up }; });
    TV.stage.replaceChildren(plane); drawBoard();
  };
  function drawBoard() {
    if (!G || !geo || !spacesEl) return;
    spacesEl.replaceChildren(...SP.map((x, i) => { const [l, t, w, hh] = place(i); const o = G.own[i]; const box = { left: l + 'px', top: t + 'px', width: w + 'px', height: hh + 'px' };
      if (i % 10 === 0) return h('button', { class: 'op-corner', style: box, html: CORNER[x.t], onclick: () => info(i), 'aria-label': x.n });
      const side = sideOf(i); const s = h('button', { class: 'op-sp ' + side + (o?.m ? ' mort' : ''), style: box, onclick: () => info(i), 'aria-label': x.n + (o ? ', owned by ' + G.P[o.o].n : '') });
      if (x.g) { const bar = h('div', { class: 'op-bar', style: { background: GC[x.g] } }); const n = o?.h || 0; const vert = side === 'bot' || side === 'top';
        if (n === RES) bar.append(h('div', { class: 'op-resort', style: { left: '50%', top: '50%', marginLeft: '-8px', marginTop: '-4px', transform: vert ? '' : 'rotate(90deg)' } }));
        else for (let k = 0; k < n; k++) { const off = (k - (n - 1) / 2) * (vert ? Math.min(11, w / 4.2) : Math.min(11, hh / 4.2)); bar.append(h('div', { class: 'op-cabin', style: vert ? { left: `calc(50% + ${off - 5}px)`, top: 'calc(50% - 4px)' } : { top: `calc(50% + ${off - 4}px)`, left: 'calc(50% - 5px)' } })); }
        s.append(bar); }
      const name = x.s.replace('-', ''); const glyph = x.g ? '' : x.t === 'util' ? GLY[x.gl] || '' : GLY[x.t] || '';
      const price = x.p ? '$' + x.p : x.amt ? '$' + x.amt : '';
      s.append(h('div', { class: 'lab', html: `<div class="nm">${name}</div>${glyph}<div class="pr">${price}</div>` }));
      if (o) s.append(h('i', { class: 'own', style: { background: G.P[o.o].c } }));
      return s; }));
    const T = tilt();
    G.P.forEach((p, k) => { const el = pawnEls[k]; if (!el) return; el.up.hidden = el.sh.hidden = p.out; if (p.out) return;
      const here = G.P.filter((q) => !q.out && q.pos === p.pos); const [dx, dy] = OFF[Math.min(6, here.length)][here.indexOf(p)] || [0, 0];
      const [l, t, w, hh] = place(p.pos); const px = l + w / 2 + dx, py = t + hh / 2 + dy + (T ? 4 : 0);
      Object.assign(el.sh.style, { left: px - 9 + 'px', top: py - 4 + 'px' });
      Object.assign(el.up.style, { left: px - 11 + 'px', top: py - 33 + 'px', transform: `rotateX(${-T}deg) scale(.82)`, filter: k === G.turn ? 'drop-shadow(0 0 3px #FFD21A) drop-shadow(0 0 2px #FFD21A)' : '', zIndex: String(Math.round(py)) }); });
  }
  const playersSheet = () => sheet('Players', h('div', { class: 'group' }, G.P.map((q, i) => h('div', { class: 'rowi' + (i === G.turn ? ' on' : '') }, h('i', { class: 'opdot', style: { background: q.c } }), h('div', { class: 't' }, h('b', null, q.n + (q.jail >= 0 ? ' (on the Sandbar)' : '')), h('span', { class: 'opprops' }, q.out ? 'Bankrupt' : Object.keys(G.own).filter((k) => G.own[k].o === i).map((k) => h('i', { style: { background: GC[SP[k].g] || '#14130F', opacity: G.own[k].m ? .35 : 1 } })))), h('b', null, q.out ? '—' : '$' + q.cash)))));
  const logSheet = () => sheet('Game log', h('div', { class: 'stack', style: { gap: 6 } }, [...G.log].reverse().map((m) => h('div', { class: 'small' }, m))));
  const guard = (fn) => () => (busy ? toast('Wait for the dice') : fn());
  const openTV = () => {
    if (TV) return;
    TV = tableView({ bg: (l) => l === 'print' ? 'paper' : 'teak', look: st.opLook || 'table', onLook: (l) => { st.opLook = l; save(); geo = null; layout(); },
      menu: () => [['Build cabins', 'plus', guard(buildSheet), 'Own a full color group first'], ['Trade', 'flip', guard(tradeSheet)], ['Mortgage', 'wallet', guard(mortSheet)], ['Players and deeds', 'users', playersSheet], ['Game log', 'list', logSheet],
        ['How to play', 'book', () => howTo('opoly', { title: TITLE, rules: RULES, color: '#1FCB6E' })], ['End game', 'flag', guard(endGame), 'Richest player wins'], ['Restart game', 'flip', guard(restart), 'Start over from $' + START.toLocaleString('en-US')], ['Leave table', 'x', () => go('home'), 'Your game is saved']] });
    TV.onResize = layout; layout(); if (!geo) requestAnimationFrame(layout);
  };
  const closeTV = () => { TV?.close(); TV = null; geo = null; D = null; };
  function render() {
    if (!G) { closeTV(); return setup(); }
    if (G.phase === 'over') { closeTV(); const rank = G.P.map((q, i) => [q, worth(i)]).sort((a, b) => b[1] - a[1]);
      body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal', style: { background: rank[0][0].c, color: inkOn(rank[0][0].c), '--gc-ink2': inkOn(rank[0][0].c), minHeight: 'auto', padding: 28 } }, h('div', { class: 'k' }, 'Winner'), h('div', { class: 'w' }, rank[0][0].n)),
        h('div', { class: 'group' }, rank.map(([q, w], k) => h('div', { class: 'rowi' }, h('b', { style: { width: 22 } }, k + 1), h('div', { class: 't' }, h('b', null, q.n), h('span', null, q.out ? 'Bankrupt' : 'Net worth $' + w))))),
        h('button', { class: 'btn accent block', onclick: () => { G = null; st.opoly = null; save(); setup(); } }, 'New game'))); return; }
    body.replaceChildren(h('p', { class: 'muted center' }, 'Game in progress.'), h('button', { class: 'btn accent block', onclick: () => { closeTV(); render(); } }, 'Back to the table'));
    openTV();
    const p = cur(), x = SP[p.pos];
    TV.players(G.P.map((q) => ({ n: q.n, c: q.c, v: q.out ? 'Out' : '$' + q.cash, out: q.out })), G.turn);
    const canBuild = Object.keys(GC).some((g) => hasSet(G.turn, g) && !inGroup(g).some((i) => G.own[i].m));
    TV.acts(busy ? [act('Rolling…', null, { go: 1, dis: 1 })] : G.phase === 'auction' ? [act('Auction running', null, { on: 1, dis: 1 })]
      : G.phase === 'buy' ? [act('Buy ' + x.s.replace('-', ''), buy, { go: 1, sub: '$' + x.p }), act('Auction', passBuy, { sub: 'Don’t buy' })]
      : G.phase === 'roll' ? (p.jail >= 0 ? [act('Roll for doubles', doRoll, { go: 1 }), act('Pay $' + OUT_FEE, () => { pay(G.turn, OUT_FEE); p.jail = -1; log(`${p.n} paid $${OUT_FEE} for a tow off the Sandbar.`); persist(); render(); }, { dis: p.cash < OUT_FEE }), p.goo ? act('Free pass', () => { p.goo--; const k = p.gooK?.pop(); if (k) (k[0] === 'ch' ? G.ch : G.cc).push(k[1]); p.jail = -1; log(`${p.n} used a free pass to leave the Sandbar.`); persist(); render(); }) : null]
        : [act(G.dbl ? 'Roll again' : 'Roll dice', doRoll, { go: 1, sub: p.n + '’s turn' })])
      : [act('End turn', nextTurn, { go: 1 }), canBuild ? act('Build', buildSheet) : null, act('Trade', tradeSheet)]);
    TV.tip(G.log.at(-1));
    layout(); drawBoard();
    if (G.aq?.length && !busy && !auctioning) runAuctions();
  }
  onLeave(() => { if (G) persist(); closeTV(); });
  G ? render() : setup();
  return bpage('opoly', RULES, body, {});
});
