// Rip Current: a suit-matching shedding card game with its own sea deck, pass-and-play. Hands stay hidden behind a "pass the phone" screen.
import { h, inkOn, S, save, route, sheet, toast, shuffle, haptic, confirmSheet, onLeave, sfx, nameInput, nameChip } from './core.js';
import { bg, bpage } from './boardgames.js';

// Four suits: each has its own colour AND its own symbol, so they read apart without colour.
const SY = {
  s: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.6 2.8 9.8C3 7 4.6 5.6 6.4 5.4 7.6 3.6 9.4 3.2 10.8 3.8c.8-.6 1.6-.6 2.4 0 1.4-.6 3.2-.2 4.4 1.6 1.8.2 3.4 1.6 3.6 4.4z"/><path d="M12 19.5V7M12 19.5 7.2 8.2M12 19.5l4.8-11.3" fill="none" style="stroke:var(--cc)" stroke-width="1.5"/><path d="M9.6 20.5h4.8l-1 2h-2.8z"/></svg>',
  v: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M2 9.5c2.5-3 5-3 7.5 0s5 3 7.5 0 3.6-2.2 5-1.2M2 16c2.5-3 5-3 7.5 0s5 3 7.5 0 3.6-2.2 5-1.2"/></svg>',
  f: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 12c3.2-5.6 11-5.6 14.4 0C13 17.6 5.2 17.6 2 12zM15.6 12l6.2-4.8v9.6z"/><circle cx="6.6" cy="11" r="1.4" style="fill:var(--cc)"/></svg>',
  t: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.2l2.9 6.2 6.8.8-5 4.6 1.4 6.7L12 17.1l-6.1 3.4 1.4-6.7-5-4.6 6.8-.8z"/></svg>',
};
const C = { s: ['Shell', '#D55E00', SY.s], v: ['Wave', '#0072B2', SY.v], f: ['Fish', '#009E73', SY.f], t: ['Star', '#CC79A7', SY.t] };
const WILD_BG = '#0B2540';
const VER = 2; // saved-game format; older saves (other suits) start fresh
const RULES = 'Everyone gets 7 cards. On your turn, play one card that matches the top card\'s suit, number or action. Can\'t play? Draw one. If it fits, you can play it right away.\n\nFour suits, each with its own color and symbol: Shell (coral), Wave (blue), Fish (green) and Star (pink). Each suit has 1 to 9 twice, two Big Wave +2 cards, one Becalmed and one Undertow. Add 3 Whirlpools and 2 Tsunamis: 93 cards.\n\nBecalmed: the next player misses a turn. Undertow: play goes the other way (with 2 players it works like Becalmed). Big Wave +2: the next player draws 2 and misses a turn.\n\nWhirlpool: pick the new suit. Tsunami +4: pick the suit, and the next player draws 4 and misses a turn. You can only play a Tsunami when you have no card of the current suit.\n\nDown to your last card? Tap RIP CURRENT before you play your second-to-last card. Forget, and you draw 2.\n\nFirst to empty their hand wins the round.';
// per suit: 1-9 twice, Big Wave +2 twice, Becalmed once, Undertow once (22); plus 3 Whirlpools and 2 Tsunamis = 93
const newDeck = () => { const d = []; for (const c of 'svft') { for (let n = 1; n <= 9; n++) d.push(c + n, c + n); d.push(c + 'D', c + 'D', c + 'S', c + 'R'); } d.push('wW', 'wW', 'wW', 'wF', 'wF'); return shuffle(d); };
const col = (c) => c[0], val = (c) => c.slice(1);
const ICON = {
  S: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="4.8" r="2.2"/><path d="M12 7v14M7.5 10.6h9M4 14.2c.4 3.9 3.8 6.8 8 6.8s7.6-2.9 8-6.8"/></svg>',
  R: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19.2 12.4A7.2 7.2 0 1 1 16.6 6.6"/><path d="M17.6 2.4v4.8h-4.8"/></svg>',
  D: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 20c3 0 4.2-2.2 5.2-5.4C8.8 9.4 12.2 5 17 5c2.6 0 4.6 1.5 5 3.6-1.6-1-4-1-5.3.6-1.4 1.7-.7 4.5 1.4 5.5-2.6.8-3.6 2.4-4.1 5.3z"/></svg>',
  W: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 12c0-1 1.6-1.2 2.2-.2.9 1.4-.6 3.2-2.4 3-2.6-.3-3.6-3.4-2-5.4 2-2.6 6.2-2 7.4 1 1.4 3.6-1.4 7.4-5.2 7.4-4.6 0-7.4-4.4-6-8.6 1.4-3.8 6.6-5.8 10.8-3.8"/></svg>',
};
ICON.F = ICON.D;
const NAME = { S: 'Becalmed', R: 'Undertow', D: 'Big Wave +2', W: 'Whirlpool', F: 'Tsunami +4' };
const label = (c) => NAME[val(c)] || val(c);
const cardEl = (c, { color, onclick, dim, sm } = {}) => { const v = val(c), wild = col(c) === 'w', suit = wild ? color : col(c); const bgc = suit ? C[suit][1] : WILD_BG;
  const mid = ICON[v] ? h('i', { class: 'md-ic', html: ICON[v] }) : h('b', { class: 'md-n' + (v === '6' || v === '9' ? ' u' : '') }, v);
  const corner = v === 'D' ? '+2' : v === 'F' ? '+4' : /\d/.test(v) ? v : '';
  return h(onclick ? 'button' : 'div', { class: 'md-card' + (sm ? ' sm' : '') + (dim ? ' dim' : '') + (wild ? ' wild' : ''), style: { '--cc': bgc, color: inkOn(bgc) }, onclick, 'aria-label': (wild ? '' : C[col(c)][0] + ' ') + label(c) + (wild && suit ? ', ' + C[suit][0] + ' picked' : '') },
    h('span', { class: 'md-tl' }, corner), suit ? h('i', { class: 'md-sy', html: C[suit][2] }) : null, mid, h('span', { class: 'md-lb' }, ICON[v] ? NAME[v].replace(/ \+\d$/, '') : C[suit][0])); };

route(/^play\/board\/mayday$/, () => {
  const st = bg(); const body = h('div'); let G = st.mayday;
  if (G && G.v !== VER) { G = null; st.mayday = null; save(); }
  const persist = () => { st.mayday = G; save(); };
  const deal = (names) => { st.mdNames = names; let deck = newDeck(); const hands = names.map(() => deck.splice(0, 7)); let top; while (true) { top = deck.shift(); if (/\d/.test(val(top))) break; deck.push(top); }
    G = { v: VER, names, hands, deck, pile: [top], color: col(top), turn: 0, dir: 1, called: false, drew: null, note: names[0] + ' starts.', wins: G?.wins || {}, shown: false }; persist(); render(); };
  const setup = () => { const names = [...(st.mdNames || S.party.players || []).slice(0, 6)];
    const inp = nameInput('Add name'); inp.id = 'bg-add'; const many = !st.mdNames && (S.party.players || []).length > 6;
    const add = () => { const v = inp.value.trim(); if (v && names.length < 6 && !names.includes(v)) names.push(v); inp.value = ''; draw(); };
    inp.onkeydown = (e) => { if (e.key === 'Enter') add(); };
    const draw = () => body.replaceChildren(h('div', { class: 'stack fade-in' }, h('label', { class: 'flabel', htmlFor: 'bg-add' }, 'Who\'s playing? (2–6)'), many ? h('p', { class: 'small muted', style: { margin: '0 4px' } }, 'Up to 6 players, so the first 6 from your group are in. Remove a name to swap someone in.') : null, h('div', { class: 'flex' }, inp, h('button', { class: 'btn primary sm', onclick: add }, 'Add')),
      h('div', { class: 'flex wrap' }, names.map((v, i) => nameChip(v, () => { names.splice(i, 1); draw(); }))),
      names.length >= 2 ? h('button', { class: 'btn accent block', onclick: () => deal(names) }, 'Start') : h('p', { class: 'small muted center' }, 'Need at least 2 players')));
    draw(); };
  const n = () => G.names.length;
  const nextIdx = (k = 1) => (G.turn + G.dir * k + n() * 4) % n();
  const top = () => G.pile.at(-1);
  // Returns how many cards were actually drawn: with every card in someone's hand there may be nothing left.
  const draw1 = (pi, k) => { let got = 0; for (let i = 0; i < k; i++) { if (!G.deck.length && G.pile.length > 1) { const t = G.pile.pop(); G.deck = shuffle(G.pile); G.pile = [t]; } if (!G.deck.length) break; G.hands[pi].push(G.deck.shift()); got++; } return got; };
  const fits = (c) => col(c) === 'w' ? (val(c) === 'W' || !G.hands[G.turn].some((x) => col(x) === G.color)) : col(c) === G.color || val(c) === val(top());
  const pickColor = () => new Promise((res) => { let done = false; const close = sheet('Pick the new suit', h('div', { class: 'md-colors' }, Object.entries(C).map(([k, [nm, hex, sy]]) => h('button', { style: { background: hex, '--cc': hex, color: inkOn(hex) }, onclick: () => { done = true; close(); res(k); } }, h('i', { html: sy }), nm))), { onClose: () => !done && res(G.color) }); });
  const play = async (i) => { const pi = G.turn, hand = G.hands[pi], c = hand[i]; if (!fits(c)) return toast(col(c) === 'w' && val(c) === 'F' ? 'Tsunami only when you have no ' + C[G.color][0] + ' card' : 'That card doesn\'t match');
    let color = col(c); if (color === 'w') color = await pickColor();
    hand.splice(i, 1); G.pile.push(c); G.color = color; sfx.card(); haptic(10); const me = G.names[pi]; let note = col(c) === 'w' ? `${me} played ${label(c)} and picked ${C[color][0]}.` : `${me} played ${C[col(c)][0]} ${label(c)}.`;
    if (!hand.length) { G.wins[me] = (G.wins[me] || 0) + 1; G.over = me; persist(); sfx.win(); return render(); }
    if (hand.length === 1) { if (!G.called) { draw1(pi, 2); note += ` Forgot to call Rip Current: +2 cards!`; sfx.bad(); } else note += ' Rip Current! One card left.'; }
    const v = val(c); let skip = 0;
    if (v === 'R') { if (n() === 2) skip = 1; else G.dir *= -1; }
    if (v === 'S') skip = 1;
    if (v === 'D') { draw1(nextIdx(), 2); note += ` ${G.names[nextIdx()]} draws 2 and misses a turn.`; skip = 1; }
    if (v === 'F') { draw1(nextIdx(), 4); note += ` ${G.names[nextIdx()]} draws 4 and misses a turn.`; skip = 1; }
    if (v === 'S') note += ` ${G.names[nextIdx()]} misses a turn.`;
    if (v === 'R' && n() > 2) note += ' Play goes the other way.';
    G.turn = nextIdx(1 + skip); G.called = false; G.drew = null; G.note = note; G.shown = false; persist(); render(); };
  const drawCard = () => { if (G.drew != null) return;
    if (!draw1(G.turn, 1)) { G.note = `No cards left to draw. ${G.names[G.turn]} passed.`; G.turn = nextIdx(); G.called = false; G.shown = false; toast('No cards left to draw. Turn over.'); persist(); return render(); }
    G.drew = G.hands[G.turn].length - 1; sfx.card(); const c = G.hands[G.turn][G.drew];
    if (!fits(c)) { G.note = `${G.names[G.turn]} drew a card and passed.`; G.turn = nextIdx(); G.drew = null; G.called = false; G.shown = false; toast('No match. Turn over.'); }
    persist(); render(); };
  const keep = () => { G.note = `${G.names[G.turn]} drew a card and kept it.`; G.turn = nextIdx(); G.drew = null; G.called = false; G.shown = false; persist(); render(); };
  const restart = async () => { if (await confirmSheet('Restart?', 'New deal, same players. The round in progress is lost.', 'Restart', false)) deal(G.names); };
  function render() {
    if (!G) return setup();
    const counts = h('div', { class: 'md-counts' }, G.names.map((nm, i) => h('div', { class: 'md-who' + (i === G.turn ? ' on' : '') }, h('b', null, nm), h('span', null, G.hands[i].length + (G.hands[i].length === 1 ? ' card' : ' cards')))));
    if (G.over) { body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal coral', style: { minHeight: 'auto', padding: 28 } }, h('div', { class: 'k' }, 'Out of cards'), h('div', { class: 'w' }, G.over + ' wins')),
      h('div', { class: 'group' }, G.names.map((nm) => h('div', { class: 'rowi' }, h('div', { class: 't' }, h('b', null, nm)), h('b', null, (G.wins[nm] || 0) + ((G.wins[nm] || 0) === 1 ? ' win' : ' wins'))))),
      h('button', { class: 'btn accent block', onclick: () => { G.over = null; deal(G.names); } }, 'Next round'), h('button', { class: 'btn block', onclick: () => { G = null; st.mayday = null; save(); setup(); } }, 'Change players'))); return; }
    const me = G.names[G.turn];
    if (!G.shown) { body.replaceChildren(h('div', { class: 'stack fade-in' }, counts, G.note ? h('div', { class: 'card small', style: { padding: 12 } }, G.note) : null,
      h('button', { class: 'reveal light', style: { minHeight: '40dvh' }, onclick: () => { G.shown = true; haptic(10); persist(); render(); } }, h('div', { class: 'k' }, 'Pass the phone to'), h('div', { class: 'w' }, me), h('div', { class: 'muted' }, 'Tap when only ' + me + ' can see')),
      h('button', { class: 'btn ghost block', onclick: restart }, 'Restart round'))); return; }
    const hand = G.hands[G.turn];
    const may = h('button', { class: 'md-may' + (G.called ? ' on' : ''), disabled: hand.length !== 2, onclick: () => { G.called = !G.called; if (G.called) { sfx.ok(); haptic([20, 30, 20]); } persist(); render(); } }, G.called ? 'Rip Current called' : 'RIP CURRENT');
    body.replaceChildren(h('div', { class: 'stack fade-in' }, counts,
      h('div', { class: 'md-table' }, h('button', { class: 'md-deck', disabled: G.drew != null, onclick: drawCard, 'aria-label': 'Draw a card' }, h('b', null, 'Draw'), h('span', null, G.deck.length + ' left')),
        cardEl(top(), { color: G.color }), h('div', { class: 'md-now' }, h('span', null, 'Suit'), h('i', { style: { background: C[G.color][1], '--cc': C[G.color][1], color: inkOn(C[G.color][1]) }, html: C[G.color][2] }), h('b', null, C[G.color][0]))),
      h('div', { class: 'flex', style: { justifyContent: 'space-between', alignItems: 'center' } }, h('b', null, me + '’s hand'), may),
      h('div', { class: 'md-hand' }, hand.map((c, i) => cardEl(c, { onclick: () => (G.drew != null && i !== G.drew ? toast('Play the card you drew, or keep it') : play(i)), dim: !fits(c) || (G.drew != null && i !== G.drew) }))),
      G.drew != null ? h('button', { class: 'btn block', onclick: keep }, 'Keep it and pass') : h('p', { class: 'small dim center', style: { margin: 0 } }, 'No card fits? Tap Draw.'),
      h('button', { class: 'btn ghost block', onclick: () => { G.shown = false; persist(); render(); } }, 'Hide my cards'))); }
  onLeave(() => { if (G) { G.shown = false; persist(); } });
  if (G) G.shown = false; G ? render() : setup();
  return bpage('mayday', RULES, body);
});
