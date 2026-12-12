import { h, icon, inkOn, S, mode, okCard, unmark, save, fresh, freshPick, seen, route, page, row, group, ftile, sec, seg, sheet, toast, go, pick, shuffle, rand, fmtTime, haptic, beep, keepAwake, onLeave, confirmSheet, $ , sfx, say, stopSay, activeGroup, newGroup, nameInput, nameChip, timeUp } from './core.js';
import * as RAW_D from './data-party.js';
import { howTo, firstTime } from './howto.js';
import * as RAW_TALK from './data-talk.js';
import * as RAW_FACTS from './data-facts.js';
import * as RAW_P2 from './data-party2.js';
import { PUF } from './data-puffer.js';
export const depth = () => S.party.depth || 'light';
// Light = the regular list; Closer/Deep = their own sets
const byDepth = (key, light) => depth() === 'light' ? light : DEEP.DEPTH[key][depth()];
// With 18+ on, each level gets its own 18+ intensity, so the note says what to expect.
const ADULT_NOTE = { light: '18+: crushes, dating apps, the ick. Mixed in with the regular cards.', closer: '18+: hookups, body counts, bad decisions. Anyone can pass.', deep: '18+: the honest late-night stuff. Anyone can pass.' };
const FRIENDS_NOTE = { light: 'Friends: roasts, dumb dares and embarrassing stories, mixed in.', closer: 'Friends: more exposing, still clean. Anyone can pass.', deep: 'Friends: the most exposing ones. Anyone can pass.' };
const levelNote = (v) => ({ adult: ADULT_NOTE, friends: FRIENDS_NOTE, family: DEPTH_NOTE }[mode()])[v];
export const depthCard = (redraw) => { const note = h('p', { class: 'small muted', style: { margin: '8px 4px 0' } }, levelNote(depth())); return h('div', { class: 'card', style: { padding: 14 } }, seg(DEPTHS, depth(), (v) => { S.party.depth = v; save(); note.textContent = levelNote(v); redraw?.(); }, 'Depth'), note); };

// Items starting with "!" are 18+, "~" are Friends mode (see mode() in core.js).
export const adult = () => S.adult === true;
const filt = (arr) => arr.filter((s) => okCard(Array.isArray(s) ? s[0] : s)).map((s) => Array.isArray(s) ? s.map(unmark) : unmark(s));
// Every deck the games read goes through view(): arrays are filtered with filt(), objects of arrays
// (IMPOSTER, HEADSUP, NHIE, DEPTH...) are filtered per key and keys left empty are dropped. Read live, so
// flipping the switch in Settings applies on the next card.
const clean = (v) => Array.isArray(v) ? filt(v) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)]).filter(([, x]) => !Array.isArray(x) || x.length)) : v;
const view = (mod) => new Proxy(mod, { get: (t, k) => clean(t[k]) });
// Shrinks a long word until it fits its tile on one line, so words never break mid-word.
const fitWords = (grid) => { requestAnimationFrame(() => grid.querySelectorAll('button > span').forEach((sp) => { const b = sp.parentElement; let f = parseFloat(getComputedStyle(b).fontSize); const room = b.clientWidth - 8; while (sp.offsetWidth > room && f > 7) { f -= 0.5; sp.style.fontSize = f + 'px'; } })); return grid; };
const D = view({ ...RAW_D, ...RAW_TALK, ...RAW_FACTS }), P2 = view({ ...RAW_P2, ...RAW_FACTS }), DEEP = view(RAW_TALK);
const { DEPTHS, DEPTH_NOTE } = RAW_TALK;

import { GAMES as REG, playersLabel, played } from './games.js';

// ---------- shared helpers ----------
export function playersSetup(body, { min = 3, title = 'Who\'s playing?', onStart, startLabel = 'Start' }) {
  const P = S.party.players; live = false;
  const inp = nameInput('Add name'); inp.id = 'pl-add';
  const add = () => { const n = inp.value.trim(); if (n && !P.includes(n)) { P.push(n); if (!activeGroup()) newGroup('My group', P); save(); } inp.value = ''; draw(); setTimeout(() => body.querySelector('input')?.focus(), 0); };
  inp.onkeydown = (e) => { if (e.key === 'Enter') add(); };
  // Removing a name also removes it from the saved group, so offer Undo.
  const remove = (p) => { const at = P.indexOf(p); if (at < 0) return; P.splice(at, 1); save(); draw(); toast(p + ' removed', { action: 'Undo', onAction: () => { if (!P.includes(p)) { P.splice(Math.min(at, P.length), 0, p); save(); draw(); } } }); };
  const draw = () => body.replaceChildren(h('div', { class: 'stack fade-in' }, h('label', { class: 'flabel', htmlFor: 'pl-add' }, title), h('div', { class: 'flex' }, inp, h('button', { class: 'btn primary sm', onclick: add }, 'Add')),
    h('div', { class: 'flex wrap' }, P.map((p) => nameChip(p, () => remove(p)))),
    P.length >= min ? h('button', { class: 'btn accent block', onclick: () => { live = true; onStart([...P]); } }, startLabel) : h('p', { class: 'small muted center' }, `Need at least ${min} players`)));
  draw();
}
// "Pass to X" → tap to reveal → tap to hide
function passReveal(body, name, content, onNext, { kicker = 'Secret', light = false, noNext = false } = {}) {
  body.replaceChildren(h('div', { class: 'stack fade-in' }, h('button', { class: 'reveal light', onclick: show }, h('div', { class: 'k' }, 'Pass the phone to'), h('div', { class: 'w' }, name), h('div', { class: 'muted' }, 'Tap when only ' + name + ' can see'))));
  function show() { haptic(10); body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal' + (light ? ' light' : '') }, h('div', { class: 'k' }, kicker), content), noNext ? null : h('button', { class: 'btn primary block', onclick: onNext }, 'Hide & pass'))); }
}
function countdown(sec, el, onEnd, onTick) {
  let t = sec; el.textContent = fmtTime(t); keepAwake(true);
  const iv = setInterval(() => { t--; el.textContent = fmtTime(t); onTick?.(t); if (t <= 5 && t > 0) beep(600, .06, .12); if (t <= 0) { clearInterval(iv); el.textContent = 'Time!'; el.classList.add('over'); timeUp(); keepAwake(false); onEnd(); } }, 1000);
  onLeave(() => { clearInterval(iv); keepAwake(false); });
  return { stop: () => { clearInterval(iv); keepAwake(false); }, add: (s) => t += s, get left() { return t; } };
}
export const GCOL = { coral: '#FF5A3C', blue: '#266BFF', teal: '#0FB5BA', pink: '#FF4F8B', purple: '#8251FF', black: '#14130F', yellow: '#E0A800', green: '#1FCB6E' };
// Text on a game's color: dark ink on the light colors, white on blue, purple and black (WCAG AA, 4.5:1).
export const gcVars = (color) => { const ink = inkOn(color); return { '--gc': color, '--gc-ink': ink, '--gc-ink2': ink === '#fff' ? '#fff' : 'rgba(20,19,15,.85)' }; };
// true once a game has started and leaving would lose names or scores; the Back button then asks first.
let live = false;
export const setLive = (v) => { live = v; };
export const leaveGuard = async () => !live || (await confirmSheet('Leave the game?', 'Scores and names for this game are lost.', 'Leave'));
export const gpage = (id, body, extra) => {
  const g = REG.find((x) => x.id === id); const color = GCOL[g.color] || '#14130F';
  const help = () => howTo(id, { color, title: g.name, rules: RULES[id] });
  played(id); live = false;
  if (firstTime(id)) setTimeout(help, 350);
  return page({ title: g.name, back: 'home', large: false, solo: true, guard: leaveGuard, right: h('button', { class: 'btn sm', onclick: help }, 'How to play') },
    h('div', { class: 'gamehead' }, h('div', { class: 'gi c-' + g.color }, icon(g.icon)), h('div', null, h('h1', null, g.name), h('p', null, playersLabel(g)))),
    extra || null, h('div', { class: 'gbody', style: gcVars(color) }, body));
};
const teamsUI = (teams) => h('div', { class: 'row2' }, teams.map((t, i) => h('div', { class: 'card center', style: { padding: 14 } }, h('div', { class: 'small dim' }, t.name), h('div', { class: 'big-num', style: { fontSize: '40px' } }, t.score))));
export const RULES = {
  imposter: 'Everyone secretly sees the same word except the Imposter, who only sees the category.\n\nGo around: each person says ONE word or short clue related to the secret word. Not too obvious (the Imposter will guess it), not too vague (you\'ll look suspicious).\n\nAfter 2–3 rounds, vote. If you catch the Imposter, they get one chance to guess the word to steal the win.',
  forehead: 'Hold the phone on your forehead, screen facing out. Friends give clues or act it out.\n\nTilt DOWN (or tap right side) = got it. Tilt UP (or tap left side) = pass.\n\n60 seconds. Pass the phone and beat the high score.',
  wave: 'Two teams. The Psychic sees where the hidden target is between two extremes (like Cold ↔ Hot), then gives ONE clue (e.g. "Soup").\n\nTheir team drags the needle to where they think it is. Bullseye = 4, close = 3, near = 2. Then the other team guesses left or right of the needle for 1 point.\n\nFirst to 10 wins.',
  taboo: 'Describe the big word so your team guesses it — without saying any of the forbidden words (or parts of them). No rhymes, no "sounds like".\n\nThe other team watches for cheaters: tap Buzz if a forbidden word slips.\n\nCorrect +1 · Buzz −1 · Skip 0.',
  fishbowl: 'Everyone secretly writes 3 names (famous people, characters, people you all know, things).\n\nRound 1: describe with any words.\nRound 2: ONE word only.\nRound 3: act it out, no sounds.\n\nSame names every round — your memory of earlier rounds is the trick. 45 seconds per turn, teams alternate.',
  spymaster: 'Two teams (Coral and Blue), each with a Spymaster. Spymasters secretly look at the key (tap "Spymaster view").\n\nSpymaster gives ONE word + a number ("Ocean 2") linking their team\'s words. Team taps guesses. Wrong color ends the turn. The black BOMB = instant loss.\n\nCoral starts and has 9 words, Blue has 8.',
  draw: 'Player 1 gets a prompt and draws it. Pass. Player 2 sees ONLY the drawing and writes a guess. Pass. Player 3 sees ONLY that guess and draws it… and so on.\n\nAt the end, watch how the prompt changed. The worse you draw, the funnier it gets.',
  bluff: 'One real weird word appears. Everyone secretly writes a FAKE definition that sounds real.\n\nThe phone mixes the fakes with the real one. Someone reads them all aloud, then everyone secretly votes for the one they think is real.\n\n+2 for picking the real one · +1 for every vote your fake gets.',
  herd: 'A question like "Name a pizza topping." Everyone answers secretly.\n\nYou score only if your answer matches the MOST popular answer. Think like the herd, not like a genius.\n\nFirst to 8 wins.',
  mafia: 'Secret roles: Mafia (kill at night), Doctor (save one person), Detective (check one person), Villagers.\n\nTwo ways to run the night. The phone: put it in the middle; when it calls your role, open your eyes, pick it up and tap who you choose (the Detective sees if that person is Mafia). Everyone plays. Or a narrator: one person holds the phone, reads the script and watches who points at whom.\n\nIn the morning the phone says who was eliminated, unless the Doctor saved them.\n\nDay: discuss and vote someone out. Village wins by eliminating all Mafia. Mafia wins when they equal the villagers.',
  cats: 'A random letter + a list of categories. Two minutes to write an answer for each that starts with the letter (on paper or Notes).\n\nRead answers out. You score only for answers nobody else wrote.',
  mlt: 'Read the prompt. Count 3-2-1 and everyone points at someone. Whoever gets the most points has to explain themselves.',
  wyr: 'Read it, everyone picks a side, and one person from each side has 20 seconds to defend it. The other side can switch if convinced.',
  hot: 'Pass the phone around. Whoever holds it is in the Hot Seat: read the question out loud and answer it honestly.\n\nEveryone else just listens. No interrupting, no judging. Ask one follow-up if you want.\n\nPick Light, Closer or Deep at the top. Anyone can pass on any question.',
  quips: 'Each round, two players get the same prompt and secretly type the funniest answer they can.\n\nThe phone reads both answers aloud. Everyone else votes with a show of hands, and you tap the winner.\n\nEveryone gets a turn. Most points after all rounds wins.',
  puffer: 'Sit in a circle with one phone. Everyone gets the same question, like Name a country.\n\nWhoever holds the puffer types an answer and taps Go. The phone checks it against its answer list. A right answer passes the puffer to the next person. Not on the list, or already said? Try again, fast.\n\nThe fuse is hidden, 10 to 30 seconds, and keeps burning while the puffer is passed. Get it with under 8 seconds left and it goes back up to 8. If it pops on you, you lose a heart.\n\nRarer answers fill your meter faster: common 10, uncommon 30, rare 60. Fill it to 100 for an extra heart.\n\nThe phone missed a fair answer? Tap Count it if the group agrees.\n\nLast one floating wins.',
  trivia: 'Split into teams. Read the question out loud. Teams agree on one answer and say it.\n\nTap Reveal, then tap every team that got it right. First to 10 wins, or play until you run out.',
  nhie: 'Everyone holds up five fingers. Read the statement out loud.\n\nIf you HAVE done it, put a finger down. Share the story if you want to.\n\nLast person with fingers up wins. Pick Light, Closer or Deep at the top.',
  paranoia: 'Pass the phone to one person. They read the question silently and say a name from the group out loud. Only the name.\n\nThen tap Flip. Heads: the question is read out to everyone. Tails: it stays a secret forever.\n\nThe named person reads the next one.',
  twotruths: 'The phone gives you a topic. Tell three short statements about it: two true, one made up.\n\nEveryone asks one question, then votes for the lie. You get a point for each person you fooled.',
  tod: 'Pick truth or dare. You can pass once per game. Keep it fun: nobody has to do anything they\'re uncomfortable with.',
};

// ---------- 1. Imposter ----------
route(/^play\/party\/imposter$/, () => {
  const body = h('div'); let cat = 'Random', imps = 1, cd = null;
  const start = (P) => {
    cd?.stop(); cd = null;
    const c = cat === 'Random' ? pick(Object.keys(D.IMPOSTER)) : cat; const word = freshPick('imposter.' + c, D.IMPOSTER[c]);
    const order = shuffle(P), impSet = new Set(shuffle(P).slice(0, Math.min(imps, P.length - 2)));
    let i = 0;
    const nextP = () => { if (i >= P.length) return discuss(); const p = P[i++]; passReveal(body, p, impSet.has(p) ? h('div', null, h('div', { class: 'w' }, 'You\'re the Imposter'), h('p', null, 'Category: ' + c + '. Blend in.')) : h('div', null, h('div', { class: 'w' }, word), h('p', { class: 'sub' }, c)), nextP); };
    const discuss = () => {
      const clock = h('div', { class: 'timer-big' });
      body.replaceChildren(h('div', { class: 'stack fade-in center' }, h('div', { class: 'card' }, h('div', { class: 'small dim' }, 'Goes first'), h('div', { class: 'serif', style: { fontSize: '32px' } }, order[0]), h('div', { class: 'small muted' }, 'Then go around clockwise. One word each.')), clock,
        h('button', { class: 'btn primary block', onclick: reveal }, 'Reveal the Imposter')));
      cd = countdown(240, clock, () => toast('Time to vote!'));
    };
    const reveal = () => { cd?.stop(); cd = null; body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal coral' }, h('div', { class: 'k' }, impSet.size > 1 ? 'Imposters' : 'Imposter'), h('div', { class: 'w' }, [...impSet].join(' & ')), h('div', null, 'The word was: ' + word)), h('button', { class: 'btn primary block', onclick: () => start(P) }, 'Play again'), h('button', { class: 'btn block', onclick: setup }, 'Change players'))); };
    nextP();
  };
  const setup = () => { cd?.stop(); cd = null; playersSetup(body, { min: 3, onStart: start }); body.prepend(h('div', { class: 'stack', style: { marginBottom: 16 } }, h('div', { class: 'chips' }, ['Random', ...Object.keys(D.IMPOSTER)].map((c) => h('button', { class: 'chip' + (c === cat ? ' on' : ''), 'aria-pressed': String(c === cat), onclick: (e) => { cat = c; [...e.currentTarget.parentNode.children].forEach((x) => { x.classList.toggle('on', x === e.currentTarget); x.setAttribute('aria-pressed', String(x === e.currentTarget)); }); } }, c))), seg([[1, '1 imposter'], [2, '2 imposters']], imps, (v) => imps = v, 'Imposters'))); };
  setup();
  return gpage('imposter', body);
});

// ---------- 2. Forehead ----------
route(/^play\/party\/forehead$/, () => {
  const body = h('div');
  const decks = Object.keys(D.HEADSUP);
  body.append(h('div', { class: 'stack' }, h('p', { class: 'muted', style: { margin: '0 4px' } }, 'Pick a deck. Hold the phone sideways on your forehead.'), group(...decks.map((d) => row({ icon: 'bolt', title: d, detail: filt(D.HEADSUP[d]).length, onclick: () => playDeck(d) })))));
  const playDeck = async (dname) => {
    // iOS 13+ only fires deviceorientation after this is asked inside the tap; tapping the screen halves still works if it is refused.
    try { if (typeof DeviceOrientationEvent?.requestPermission === 'function') await DeviceOrientationEvent.requestPermission(); } catch { }
    try { await document.documentElement.requestFullscreen?.(); await screen.orientation?.lock?.('landscape'); } catch { }
    const words = fresh('forehead.' + dname, filt(D.HEADSUP[dname])); let i = 0; const got = [], passed = [];
    const ov = h('div', { class: 'fullgame' }); const inner = h('div', { class: 'fgin' }); let done = false, timer = null, cd = 0;
    const xb = h('button', { class: 'fgx', 'aria-label': 'Stop game', onclick: (e) => { e.stopPropagation(); end(); } }, icon('x'));
    ov.append(inner, xb); document.body.append(ov);
    const fsx = () => { if (!document.fullscreenElement) end(); }; setTimeout(() => document.addEventListener('fullscreenchange', fsx), 800);
    const end = () => { if (done) return; done = true; timer?.stop(); clearInterval(cd); document.removeEventListener('fullscreenchange', fsx); removeEventListener('deviceorientation', ori); try { screen.orientation?.unlock?.(); document.fullscreenElement && document.exitFullscreen(); } catch { } ov.remove(); keepAwake(false); const best = S.party['fh_' + dname] || 0; if (got.length > best) { S.party['fh_' + dname] = got.length; save(); }
      body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'card center' }, h('div', { class: 'big-num' }, got.length), h('div', { class: 'muted' }, 'correct · best ' + Math.max(best, got.length))), group(...[...got.map((w) => [w, 1]), ...passed.map((w) => [w, 0])].map(([w, ok]) => h('div', { class: 'rowi' }, h('div', { class: 'check' + (ok ? ' on' : '') }, ok ? icon('check') : null), h('div', { class: 't' }, h('b', { class: ok ? '' : 'dim' }, w))))), h('button', { class: 'btn accent block', onclick: () => playDeck(dname) }, 'Next player'), h('a', { class: 'btn block', href: '#/home' }, 'Done'))); };
    onLeave(() => ov.isConnected && end());
    let base = null, armed = true, locked = false;
    const show = () => { ov.className = 'fullgame'; inner.replaceChildren(h('div', { class: 'fgclock' }, clockEl), h('div', { class: 'w' }, words[i % words.length]), h('button', { class: 'fghalf l', onclick: () => mark(false), 'aria-label': 'Pass' }, h('span', null, 'Pass')), h('button', { class: 'fghalf r', onclick: () => mark(true), 'aria-label': 'Correct' }, h('span', null, 'Correct'))); };
    const mark = (ok) => { if (locked) return; locked = true; haptic(ok ? 30 : [20, 30, 20]); (ok ? got : passed).push(words[i % words.length]); seen('forehead.' + dname, words[i % words.length]); i++; ov.className = 'fullgame ' + (ok ? 'ok' : 'pass'); inner.replaceChildren(h('div', { class: 'w' }, ok ? 'Correct!' : 'Pass')); beep(ok ? 990 : 330, .15); setTimeout(() => { locked = false; show(); }, 700); };
    const ori = (e) => { const v = Math.abs(screen.orientation?.angle || 0) === 90 ? e.gamma : e.beta; if (v == null) return; if (base == null) { base = v; return; } const d = v - base; if (armed && Math.abs(d) > 40) { armed = false; mark(d < 0 === (screen.orientation?.angle === 90)); } else if (Math.abs(d) < 15) armed = true; };
    const clockEl = h('span');
    const count = () => { if (done) return; portraitQ.removeEventListener?.('change', onTurn); let n = 3; inner.replaceChildren(h('div', { class: 'fgnote' }, 'Put it on your forehead'), h('div', { class: 'w' }, n));
      cd = setInterval(() => { n--; if (n > 0) { inner.lastChild.textContent = n; beep(500, .08); } else { clearInterval(cd); addEventListener('deviceorientation', ori); show(); timer = countdown(60, clockEl, end); } }, 1000); };
    const portraitQ = matchMedia('(orientation: portrait)'); const onTurn = () => { if (!portraitQ.matches) count(); };
    if (portraitQ.matches) { inner.replaceChildren(h('div', { class: 'w', style: { fontSize: 'clamp(30px, 9vw, 44px)' } }, 'Turn your phone sideways'), h('div', { class: 'fgnote' }, 'Screen facing out, then hold it on your forehead.'), h('button', { class: 'btn', style: { marginTop: 24 }, onclick: count }, 'Start anyway')); portraitQ.addEventListener?.('change', onTurn); }
    else count();
    keepAwake(true);
  };
  return gpage('forehead', body);
});

// ---------- 3. On the Wave ----------
route(/^play\/party\/wave$/, () => {
  const body = h('div'); const T = [{ name: 'Coral', score: 0 }, { name: 'Blue', score: 0 }]; let turn = 0; let deck = fresh('wave', filt(D.SPECTRA));
  const dial = (target, needle, showTarget, onMove) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 200 112');
    const pol = (a, r) => [100 + r * Math.cos(Math.PI - a * Math.PI / 180), 104 - r * Math.sin(Math.PI - a * Math.PI / 180)];
    const wedge = (a0, a1, col) => { const [x0, y0] = pol(a0, 96), [x1, y1] = pol(a1, 96); return `<path d="M100 104 L${x0} ${y0} A96 96 0 0 1 ${x1} ${y1}Z" fill="${col}"/>`; };
    const draw = () => { const [nx, ny] = pol(needle, 90); svg.innerHTML = `<path d="M4 104 A96 96 0 0 1 196 104Z" fill="#E3F3F6"/>` + (showTarget ? wedge(target - 14, target - 8.5, '#FFE08A') + wedge(target - 8.5, target - 3, '#FFC21A') + wedge(target - 3, target + 3, '#FF5A3C') + wedge(target + 3, target + 8.5, '#FFC21A') + wedge(target + 8.5, target + 14, '#FFE08A') : '') + (needle != null ? `<line x1="100" y1="104" x2="${nx}" y2="${ny}" stroke="#14130F" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="104" r="8" fill="#14130F"/>` : ''); };
    if (onMove) { const mv = (e) => { const r = svg.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * 200 - 100, y = 104 - (e.clientY - r.top) / r.height * 112; needle = Math.max(2, Math.min(178, 180 - Math.atan2(y, x) * 180 / Math.PI)); onMove(needle); draw(); }; svg.onpointerdown = (e) => { svg.setPointerCapture(e.pointerId); mv(e); svg.onpointermove = mv; }; svg.onpointerup = () => svg.onpointermove = null; }
    draw(); return h('div', { class: 'dial' }, svg);
  };
  const round = () => {
    if (!deck.length) deck = fresh('wave', filt(D.SPECTRA)); const [l, r] = deck.pop(); const target = 14 + Math.random() * 152; const team = T[turn % 2];
    const ends = h('div', { class: 'flex', style: { justifyContent: 'space-between', fontWeight: 700 } }, h('span', null, '← ' + l), h('span', null, r + ' →'));
    body.replaceChildren(h('div', { class: 'stack fade-in' }, teamsUI(T), h('div', { class: 'reveal light', style: { minHeight: 'auto' } }, h('div', { class: 'k' }, team.name + ' team'), h('div', null, 'Pick a Psychic. Only they look at the next screen.')), h('button', { class: 'btn primary block', onclick: psychic }, 'I\'m the Psychic')));
    function psychic() { body.replaceChildren(h('div', { class: 'stack fade-in' }, ends, dial(target, null, true), h('p', { class: 'center muted' }, 'Think of ONE clue that sits right on the red spot. Say it out loud, then hide.'), h('button', { class: 'btn primary block', onclick: guess }, 'Hide target'))); }
    function guess() { let nd = 90; body.replaceChildren(h('div', { class: 'stack fade-in' }, ends, dial(target, nd, false, (v) => nd = v), h('p', { class: 'center muted' }, team.name + ': drag the needle to the clue.'), h('button', { class: 'btn primary block', onclick: () => reveal(nd) }, 'Lock it in'))); }
    function reveal(nd) { const d = Math.abs(nd - target); const pts = d <= 3 ? 4 : d <= 8.5 ? 3 : d <= 14 ? 2 : 0; team.score += pts; live = !T.some((t) => t.score >= 10); haptic(pts ? [30, 40, 30] : 60);
      body.replaceChildren(h('div', { class: 'stack fade-in' }, ends, dial(target, nd, true), h('div', { class: 'card center' }, h('div', { class: 'big-num' }, '+' + pts), h('div', { class: 'muted' }, pts === 4 ? 'Bullseye!' : pts ? 'Close!' : 'Missed')), T.some((t) => t.score >= 10) ? h('div', { class: 'reveal coral', style: { minHeight: 'auto' } }, h('div', { class: 'w' }, T.find((t) => t.score >= 10).name + ' wins')) : null, h('button', { class: 'btn primary block', onclick: () => { if (T.some((t) => t.score >= 10)) T.forEach((t) => t.score = 0); turn++; round(); } }, 'Next team'))); }
  };
  round();
  return gpage('wave', body);
});

// ---------- 4. Clam Up ----------
route(/^play\/party\/taboo$/, () => {
  const body = h('div'); const T = [{ name: 'Team A', score: 0 }, { name: 'Team B', score: 0 }]; let turn = 0; let deck = fresh('taboo', D.TABOO);
  const ready = () => body.replaceChildren(h('div', { class: 'stack fade-in' }, teamsUI(T), h('div', { class: 'reveal light', style: { minHeight: 'auto' } }, h('div', { class: 'k' }, 'Up next'), h('div', { class: 'w' }, T[turn % 2].name), h('div', { class: 'muted' }, 'One describer · 60 seconds')), h('button', { class: 'btn accent block', onclick: go1 }, 'Start round')));
  const go1 = () => {
    live = true; const team = T[turn % 2]; let card; const clock = h('span', { class: 'num' }); const cardEl = h('div');
    const nextCard = () => { if (!deck.length) deck = fresh('taboo', D.TABOO); card = deck.pop(); cardEl.replaceChildren(h('div', { class: 'reveal dark', style: { minHeight: '40dvh' } }, h('div', { class: 'w' }, card[0]), h('div', { 'aria-label': 'Forbidden words', style: { borderTop: '1px solid rgba(255,255,255,.2)', paddingTop: 12, marginTop: 6, color: '#FFB4A6', fontWeight: 600, lineHeight: 1.7 } }, card.slice(1).map((w) => h('div', null, w))))); };
    const sc = h('b', null, '0'); let pts = 0;
    const act = (d, msg) => { pts += d; team.score += d; sc.textContent = pts; haptic(d > 0 ? 20 : [20, 30, 20]); if (d < 0) beep(220, .25); nextCard(); };
    nextCard();
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'flex', style: { justifyContent: 'space-between' } }, h('b', null, team.name, ' · ', sc), h('span', { class: 'serif', style: { fontSize: '26px' } }, clock)), cardEl,
      h('div', { class: 'row3' }, h('button', { class: 'btn', onclick: () => act(-1) }, 'Buzz'), h('button', { class: 'btn', onclick: () => act(0) }, 'Skip'), h('button', { class: 'btn accent', onclick: () => act(1) }, 'Got it'))));
    countdown(60, clock, () => { turn++; ready(); toast('Time! Next team.'); });
  };
  ready();
  return gpage('taboo', body);
});

// ---------- 5. Fishbowl ----------
route(/^play\/party\/fishbowl$/, () => {
  const body = h('div'); let bowl = [], P = [], T, roundN = 0, turn = 0, remaining = [];
  const RN = ['Describe it', 'One word only', 'Act it out'];
  const collect = (players) => { P = players; bowl = []; let i = 0;
    const ask = () => { if (i >= P.length) return startGame(); const p = P[i]; const ins = [0, 1, 2].map((k) => h('input', { placeholder: 'A name or thing', 'aria-label': 'Name ' + (k + 1) + ' of 3', autocapitalize: 'words' }));
      body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal light', style: { minHeight: 'auto' } }, h('div', { class: 'k' }, 'Pass to'), h('div', { class: 'w' }, p), h('div', { class: 'muted' }, 'Write 3 names secretly: celebrities, characters, people you all know, things.')), ...ins, h('button', { class: 'btn primary block', onclick: () => { const v = ins.map((x) => x.value.trim()).filter(Boolean); if (v.length < 3) return toast('Write all 3'); bowl.push(...v); i++; ask(); } }, 'Into the bowl'))); };
    ask(); };
  const startGame = () => { const sh = shuffle(P); T = [{ name: 'Team A', score: 0, p: sh.filter((_, i) => i % 2 === 0) }, { name: 'Team B', score: 0, p: sh.filter((_, i) => i % 2) }]; roundN = 0; remaining = shuffle(bowl); ready(); };
  const ready = () => { const team = T[turn % 2]; const giver = team.p[Math.floor(turn / 2) % team.p.length];
    body.replaceChildren(h('div', { class: 'stack fade-in' }, teamsUI(T), h('div', { class: 'small muted center' }, 'Team A: ' + T[0].p.join(', ') + ' · Team B: ' + T[1].p.join(', ')), h('div', { class: 'reveal light', style: { minHeight: 'auto' } }, h('div', { class: 'k' }, 'Round ' + (roundN + 1) + ': ' + RN[roundN]), h('div', { class: 'w' }, giver), h('div', { class: 'muted' }, team.name + ' · ' + remaining.length + ' left in the bowl')), h('button', { class: 'btn accent block', onclick: () => play(team) }, 'Start 45s'))); };
  const play = (team) => { const clock = h('span'); const w = h('div', { class: 'w' }); let cur;
    const draw = () => { if (!remaining.length) { tm.stop(); return roundOver(); } cur = remaining.pop(); w.textContent = cur; };
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'flex', style: { justifyContent: 'space-between' } }, h('b', null, RN[roundN]), h('span', { class: 'serif', style: { fontSize: '26px' } }, clock)), h('div', { class: 'reveal' }, w),
      h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: () => { remaining.unshift(cur); draw(); } }, 'Skip'), h('button', { class: 'btn accent', onclick: () => { team.score++; haptic(20); draw(); } }, 'Got it'))));
    const tm = countdown(45, clock, () => { remaining.push(cur); remaining = shuffle(remaining); turn++; ready(); toast('Time! Next team.'); }); draw(); };
  const roundOver = () => { roundN++; turn++; if (roundN >= 3) live = false; if (roundN >= 3) return body.replaceChildren(h('div', { class: 'stack fade-in' }, teamsUI(T), h('div', { class: 'reveal coral' }, h('div', { class: 'w' }, T[0].score === T[1].score ? 'Tie!' : (T[0].score > T[1].score ? T[0] : T[1]).name + ' wins')), h('button', { class: 'btn primary block', onclick: () => playersSetup(body, { min: 4, onStart: collect }) }, 'New game')));
    remaining = shuffle(bowl); body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal light' }, h('div', { class: 'k' }, 'Bowl refilled'), h('div', { class: 'w' }, 'Round ' + (roundN + 1)), h('div', null, RN[roundN])), h('button', { class: 'btn primary block', onclick: ready }, 'Continue'))); };
  playersSetup(body, { min: 4, onStart: collect });
  return gpage('fishbowl', body);
});

// ---------- 6. Spymaster ----------
// Card color is never the only cue: each revealed (or key) card also carries a corner letter and a spoken name.
const KMARK = { red: 'C', blue: 'B', neu: '–', bomb: 'X' }, KNAME = { red: 'coral team', blue: 'blue team', neu: 'neutral', bomb: 'bomb' };
route(/^play\/party\/spymaster$/, () => {
  const body = h('div');
  const newGame = () => {
    const sw = fresh('spymaster', D.SPY_WORDS), words = []; while (words.length < 25) words.push(sw.length ? sw.pop() : pick(D.SPY_WORDS.filter((w) => !words.includes(w)))); const key = shuffle([...Array(9).fill('red'), ...Array(8).fill('blue'), ...Array(7).fill('neu'), 'bomb']);
    const shown = Array(25).fill(false); let spy = false, turn = 'red', over = null;
    const left = (c) => key.filter((k, i) => k === c && !shown[i]).length;
    const draw = () => body.replaceChildren(h('div', { class: 'stack' },
      h('div', { class: 'flex', style: { justifyContent: 'space-between' } }, h('span', { class: 'pill', style: { background: '#FF5A3C', color: '#14130F' } }, 'Coral ' + left('red')), h('b', null, over || (turn === 'red' ? 'Coral\'s turn' : 'Blue\'s turn')), h('span', { class: 'pill', style: { background: '#266BFF', color: '#fff' } }, 'Blue ' + left('blue'))),
      fitWords(h('div', { class: 'grid5' }, words.map((w, i) => h('button', { class: (shown[i] ? key[i] + ' revealed' : '') + (spy && !shown[i] ? ' k-' + key[i] : ''), 'data-k': shown[i] || spy ? KMARK[key[i]] : null, 'aria-label': w + (shown[i] || spy ? ', ' + KNAME[key[i]] + (shown[i] ? '' : ' (key)') : ''), onclick: () => tap(i) }, h('span', null, w))))),
      h('div', { class: 'btnrow' }, h('button', { class: 'btn' + (spy ? ' primary' : ''), onclick: async () => { if (!spy && !(await confirmSheet('Spymaster view', 'Only Spymasters should look. Show the key?', 'Show key', false))) return; spy = !spy; draw(); } }, spy ? 'Hide key' : 'Spymaster view'), h('button', { class: 'btn', onclick: () => { turn = turn === 'red' ? 'blue' : 'red'; draw(); } }, 'End turn')),
      over ? h('button', { class: 'btn accent block', onclick: newGame }, 'New game') : null));
    const tap = (i) => { if (shown[i] || over || spy) return; shown[i] = true; live = true; haptic(15); const k = key[i];
      if (k === 'bomb') over = (turn === 'red' ? 'Blue' : 'Coral') + ' wins (bomb!)'; else if (!left('red')) over = 'Coral wins!'; else if (!left('blue')) over = 'Blue wins!'; else if (k !== turn) turn = turn === 'red' ? 'blue' : 'red';
      if (over) { spy = true; live = false; beep(880, .3); } draw(); };
    draw();
  };
  newGame();
  return gpage('spymaster', body);
});

// ---------- 7. Scribble Telephone ----------
function drawPad() {
  const cv = h('canvas', { class: 'draw', width: 800, height: 800 }); const ctx = cv.getContext('2d'); ctx.lineCap = ctx.lineJoin = 'round'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 800, 800);
  let color = '#14130F', size = 8, drawing = false, last, hist = [];
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 800 / r.width, (e.clientY - r.top) * 800 / r.height]; };
  cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); hist.push(ctx.getImageData(0, 0, 800, 800)); if (hist.length > 20) hist.shift(); drawing = true; last = pos(e); ctx.beginPath(); ctx.arc(...last, size / 2, 0, 7); ctx.fillStyle = color; ctx.fill(); };
  cv.onpointermove = (e) => { if (!drawing) return; const p = pos(e); ctx.strokeStyle = color; ctx.lineWidth = size; ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke(); last = p; };
  cv.onpointerup = cv.onpointercancel = () => drawing = false;
  const SW = [['#14130F', 'Black'], ['#FF5A3C', 'Coral'], ['#1FCB6E', 'Green'], ['#266BFF', 'Blue'], ['#FFC21A', 'Yellow'], ['#ffffff', 'Eraser']];
  const sws = SW.map(([c, nm]) => h('button', { class: 'swatch' + (c === color ? ' on' : ''), 'aria-label': nm, 'aria-pressed': String(c === color), style: { background: c }, onclick: () => { color = c; size = c === '#ffffff' ? 30 : 8; sws.forEach((b, k) => { const on = SW[k][0] === c; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); } }));
  const tools = h('div', { class: 'flex wrap', style: { justifyContent: 'center', gap: 6 } }, sws, h('button', { class: 'btn sm', onclick: () => hist.length && ctx.putImageData(hist.pop(), 0, 0) }, 'Undo'));
  return { el: h('div', { class: 'stack' }, cv, tools), url: () => cv.toDataURL('image/jpeg', .7) };
}
route(/^play\/party\/draw$/, () => {
  const body = h('div');
  const start = (P) => { const chain = [{ t: 'text', v: freshPick('draw', D.DRAW_PROMPTS), by: 'Prompt' }]; let i = 0;
    const step = () => { if (i >= P.length) return show(); const p = P[i]; const prev = chain[chain.length - 1]; const drawTurn = prev.t === 'text';
      body.replaceChildren(h('div', { class: 'stack fade-in' }, h('button', { class: 'reveal light', onclick: go1 }, h('div', { class: 'k' }, 'Pass to'), h('div', { class: 'w' }, p), h('div', { class: 'muted' }, drawTurn ? 'You\'ll draw' : 'You\'ll guess the drawing'))));
      function go1() { if (drawTurn) { const pad = drawPad(); body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'card center' }, h('div', { class: 'small dim' }, 'Draw this'), h('div', { class: 'serif', style: { fontSize: '24px' } }, prev.v)), pad.el, h('button', { class: 'btn primary block', onclick: () => { chain.push({ t: 'img', v: pad.url(), by: p }); i++; step(); } }, 'Done drawing'))); }
        else { const inp = h('input', { placeholder: 'What is this?', 'aria-label': 'Your guess' }); body.replaceChildren(h('div', { class: 'stack fade-in' }, h('img', { src: prev.v, class: 'draw', alt: 'Drawing to guess' }), inp, h('button', { class: 'btn primary block', onclick: () => { if (!inp.value.trim()) return toast('Write a guess'); chain.push({ t: 'text', v: inp.value.trim(), by: p }); i++; step(); } }, 'Submit guess'))); setTimeout(() => inp.focus(), 100); } }
    };
    const show = () => body.replaceChildren(h('div', { class: 'stack fade-in' }, h('h2', { class: 'serif', style: { fontWeight: 500, margin: '0 4px' } }, 'The chain'), chain.map((c) => h('div', { class: 'card' }, h('div', { class: 'small dim' }, c.by), c.t === 'text' ? h('div', { class: 'serif', style: { fontSize: '24px' } }, c.v) : h('img', { src: c.v, style: { width: '100%', borderRadius: 12 }, alt: 'Drawing' }))), h('button', { class: 'btn accent block', onclick: () => start(shuffle(P)) }, 'Play again')));
    step(); };
  playersSetup(body, { min: 3, onStart: start });
  return gpage('draw', body);
});

// ---------- 8. Bluff ----------
route(/^play\/party\/bluff$/, () => {
  const body = h('div'); const score = {}; let used = [];
  const start = (P) => { P.forEach((p) => score[p] ??= 0); const pool = D.BLUFF.filter((b) => !used.includes(b[0])); const [word, real] = freshPick('bluff', pool.length ? pool : D.BLUFF); used.push(word); const fakes = {}; let i = 0;
    const ask = () => { if (i >= P.length) return reading(); const p = P[i]; passReveal(body, p, h('div', { class: 'stack', style: { width: '100%' } }, h('div', { class: 'w' }, word), (() => { const ta = h('textarea', { placeholder: 'Write a believable fake definition', 'aria-label': 'Your fake definition', style: { minHeight: '90px', color: 'var(--ink)' } }); ta.id = 'fk'; return ta; })(), h('p', { class: 'sub', style: { margin: 0 } }, 'Tip: sound like a dictionary.')), () => { const v = $('#fk')?.value.trim(); if (!v) return toast('Write something'); fakes[p] = v; i++; ask(); }, { kicker: 'Fake definition for' }); };
    const reading = () => { const opts = shuffle([...Object.entries(fakes).map(([p, v]) => ({ p, v })), { p: null, v: real }]);
      body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'card' }, h('div', { class: 'small dim' }, 'Read these aloud'), h('div', { class: 'serif', style: { fontSize: '28px' } }, word), h('ol', { style: { paddingLeft: 20, margin: '8px 0 0' } }, opts.map((o) => h('li', { style: { marginBottom: 8 } }, o.v)))), h('button', { class: 'btn primary block', onclick: () => vote(opts) }, 'Everyone vote secretly'))); };
    const vote = (opts) => { const votes = {}; let j = 0; const nx = () => { if (j >= P.length) return result(opts, votes); const p = P[j];
      passReveal(body, p, h('div', { class: 'mc', style: { width: '100%' } }, opts.map((o, k) => h('button', { style: { color: 'var(--ink)' }, disabled: o.p === p, onclick: () => { votes[p] = k; j++; nx(); } }, (k + 1) + '. ' + o.v + (o.p === p ? ' (yours)' : '')))), null, { kicker: 'Which is real?', noNext: true }); }; nx(); };
    const result = (opts, votes) => { Object.entries(votes).forEach(([p, k]) => { const o = opts[k]; if (o.p === null) score[p] += 2; else score[o.p] += 1; });
      body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal coral', style: { minHeight: 'auto' } }, h('div', { class: 'k' }, 'Real definition'), h('div', { class: 'w', style: { fontSize: '24px' } }, real)),
        group(...opts.filter((o) => o.p).map((o) => h('div', { class: 'rowi' }, h('div', { class: 't' }, h('b', null, o.p + '\'s fake'), h('span', { style: { whiteSpace: 'normal' } }, o.v)), h('div', { class: 'd' }, Object.values(votes).filter((k) => opts[k] === o).length + ' votes')))),
        sec('Scores'), group(...Object.entries(score).sort((a, b) => b[1] - a[1]).map(([p, s]) => h('div', { class: 'rowi' }, h('div', { class: 't' }, h('b', null, p)), h('b', { class: 'serif', style: { fontSize: '22px' } }, s)))), h('button', { class: 'btn accent block', onclick: () => start(P) }, 'Next word'))); };
    ask(); };
  playersSetup(body, { min: 3, onStart: start });
  return gpage('bluff', body);
});

// ---------- 9. School of Fish ----------
route(/^play\/party\/herd$/, () => {
  const body = h('div'); const score = {}; let qs = fresh('herd', D.HERD);
  // Unicode-aware: keeps letters, digits, emoji and other symbols; drops accents, punctuation and spacing differences.
  const norm = (s) => { const t = String(s).normalize('NFKD').replace(/\p{M}/gu, '').toLocaleLowerCase().replace(/[\p{P}\p{Z}\s]+/gu, ' ').trim().replace(/^(the|a|an) /, '').replace(/([a-z]{2})s$/, '$1').replace(/ /g, ''); return t; };
  const start = (P) => { P.forEach((p) => score[p] ??= 0); if (!qs.length) qs = fresh('herd', D.HERD); const q = qs.pop(); const ans = {}; let i = 0;
    const ask = () => { if (i >= P.length) return reveal(); const p = P[i]; passReveal(body, p, h('div', { class: 'stack', style: { width: '100%' } }, h('div', { class: 'w', style: { fontSize: '28px' } }, q), (() => { const x = h('input', { id: 'hm', placeholder: 'Your answer', 'aria-label': 'Your answer', style: { color: 'var(--ink)' } }); return x; })()), () => { const v = $('#hm')?.value.trim(); if (!v || !norm(v)) return toast('Answer first'); ans[p] = v; i++; ask(); }, { kicker: 'Answer secretly' }); };
    const reveal = () => { const groups = {}; Object.entries(ans).forEach(([p, a]) => (groups[norm(a)] ||= { label: a, ps: [] }).ps.push(p)); const sorted = Object.values(groups).sort((a, b) => b.ps.length - a.ps.length); const top = sorted[0].ps.length; const tie = sorted.filter((g) => g.ps.length === top).length > 1;
      if (!tie && top > 1) sorted[0].ps.forEach((p) => score[p]++);
      const hi = Math.max(...Object.values(score)); const lead = Object.entries(score).filter(([, s]) => s === hi); const winner = hi >= 8 ? [lead.map(([p]) => p).join(' & ')] : null;
      body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'card' }, h('div', { class: 'small dim' }, q), h('div', { class: 'serif', style: { fontSize: '24px' } }, tie || top === 1 ? 'No herd this time' : 'The herd says: ' + sorted[0].label)),
        group(...sorted.map((g, k) => h('div', { class: 'rowi' }, h('div', { class: 't' }, h('b', null, g.label), h('span', null, g.ps.join(', '))), h('div', { class: 'd' }, k === 0 && !tie && top > 1 ? '+1' : '')))),
        sec('Scores (first to 8)'), group(...Object.entries(score).sort((a, b) => b[1] - a[1]).map(([p, s]) => h('div', { class: 'rowi' }, h('div', { class: 't' }, h('b', null, p)), h('b', { class: 'serif', style: { fontSize: '22px' } }, s)))),
        winner ? h('div', { class: 'reveal coral', style: { minHeight: 'auto' } }, h('div', { class: 'w' }, winner[0] + ' wins')) : null,
        h('button', { class: 'btn accent block', onclick: () => { if (winner) Object.keys(score).forEach((k) => score[k] = 0); start(P); } }, winner ? 'New game' : 'Next question'))); };
    ask(); };
  playersSetup(body, { min: 3, onStart: start });
  return gpage('herd', body);
});

// ---------- 10. Mafia ----------
// Two ways to play: the phone runs the night (each role picks up the phone and taps their target), or a human narrator reads the script.
const MAFIA_LINES = {
  intro: 'Night falls on the ship. Everyone, close your eyes.',
  mafia: 'Mafia, open your eyes. Pick up the phone and choose someone to eliminate.',
  mafiaC: 'Mafia, put the phone down and close your eyes.',
  doctor: 'Doctor, open your eyes. Pick up the phone and choose someone to save.',
  doctorC: 'Doctor, put the phone down and close your eyes.',
  detective: 'Detective, open your eyes. Pick up the phone and choose someone to check.',
  detectiveC: 'Detective, put the phone down and close your eyes.',
  morning: 'Morning arrives. Everyone, open your eyes.',
  died: 'A player has been eliminated.',
  saved: 'Nobody was eliminated tonight.',
  voted: 'The village has voted. A player has been eliminated.',
};
route(/^play\/party\/mafia$/, () => {
  const body = h('div'); let mode = S.party.mafiaMode || 'app';
  const start = (P) => { const n = P.length, m = n >= 10 ? 3 : n >= 7 ? 2 : 1; const roles = shuffle([...Array(m).fill('mafia'), 'doctor', 'detective', ...Array(Math.max(0, n - m - 2)).fill('villager')]); const asg = Object.fromEntries(shuffle(P).map((p, i) => [p, roles[i]])); let i = 0;
    const DESC = { mafia: 'Each night, wake with the other Mafia and pick someone to eliminate.' + (m > 1 ? ' Your team: ' : ''), doctor: 'Each night, pick one person to save (can be yourself).', detective: mode === 'app' ? 'Each night, pick one person. The phone tells you if they\'re Mafia.' : 'Each night, point at one person. The narrator nods if they\'re Mafia.', villager: 'Find the Mafia. Vote them out during the day.' };
    const nx = () => { if (i >= P.length) return mode === 'app' ? nightApp() : narrator(); const p = P[i++]; const r = asg[p]; passReveal(body, p, h('div', null, h('div', { class: 'w', style: { color: r === 'mafia' ? '#FFB4A6' : '#fff' } }, D.MAFIA_ROLES[r]), h('p', { style: { color: 'rgba(255,255,255,.8)' } }, DESC[r] + (r === 'mafia' && m > 1 ? P.filter((x) => asg[x] === 'mafia' && x !== p).join(', ') : ''))), nx, { kicker: 'Your role' }); };
    const alive = new Set(P);
    let nightNo = 0, playing = false; onLeave(() => { playing = false; stopSay(); keepAwake(false); closeNight(); });
    // The night runs on a dark full-screen layer: no bright page, no title, and no Back button next to the names.
    let layer = null;
    const nightEl = () => { if (!layer) {
        const stopB = h('button', { class: 'fgx', 'aria-label': 'Stop the game', onclick: async () => { if (await confirmSheet('Stop the game?', 'The night ends and this game is over.', 'Stop')) { playing = false; stopSay(); keepAwake(false); closeNight(); live = false; setup(); } } }, icon('x'));
        layer = h('div', { class: 'mf-night', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Night' }, h('div', { class: 'mf-in' }), stopB); document.body.append(layer); $('#app').inert = true; }
      return layer.firstChild; };
    const closeNight = () => { if (!layer) return; layer.remove(); layer = null; $('#app').inert = false; };
    const wait = async (ms) => { for (let t = 0; t < ms && playing; t += 100) await new Promise((r) => setTimeout(r, 100)); };
    const mafiaLeft = () => [...alive].filter((p) => asg[p] === 'mafia').length;
    const winner = () => { const mf = mafiaLeft(); return !mf ? 'village' : mf >= alive.size - mf ? 'mafia' : null; };
    const endScreen = (w) => { playing = false; live = false; closeNight(); keepAwake(false); say(w === 'village' ? 'The village wins! All the Mafia are gone.' : 'The Mafia wins!'); sfx.win();
      body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal' + (w === 'village' ? '' : ' coral'), style: { minHeight: 'auto', padding: 28 } }, h('div', { class: 'k' }, 'Game over'), h('div', { class: 'w' }, w === 'village' ? 'Village wins' : 'Mafia wins')),
        sec('Who was who'), group(...P.map((p) => h('div', { class: 'rowi' }, h('div', { class: 't' }, h('b', { class: alive.has(p) ? '' : 'done-t' }, p)), h('div', { class: 'd' }, D.MAFIA_ROLES[asg[p]])))),
        h('button', { class: 'btn accent block', onclick: () => start(P) }, 'Play again (new roles)'))); };

    // ----- the phone runs the night -----
    const dark = (big, small) => nightEl().replaceChildren(h('div', { class: 'mf-dark fade-in' }, h('div', { class: 'k' }, 'Night ' + nightNo), h('div', { class: 'w' }, big), small ? h('p', null, small) : null));
    const picker = (role, title, choices) => new Promise((res) => { let sel = null; const box = h('div', { class: 'mf-dark mf-pick fade-in' });
      const draw = () => box.replaceChildren(h('div', { class: 'k' }, D.MAFIA_ROLES[role] + ' only'), h('div', { class: 'w' }, title),
        h('div', { class: 'mf-names' }, choices.map((p) => h('button', { class: p === sel ? 'on' : '', 'aria-pressed': String(p === sel), onclick: () => { sel = p; haptic(8); draw(); } }, p))),
        h('button', { class: 'btn accent block', disabled: !sel, onclick: () => { haptic(12); res(sel); } }, sel ? 'Choose ' + sel : 'Tap a name'));
      draw(); nightEl().replaceChildren(box); });
    const step = async (role, title, choices) => {
      if (!playing) return null; dark('Eyes closed', D.MAFIA_ROLES[role] + ', it\'s your turn.');
      await say(MAFIA_LINES[role], 0.9); if (!playing) return null;
      let choice = null;
      // a dead role still gets a pause, so nobody can tell who is gone
      if (![...alive].some((p) => asg[p] === role)) { dark('Eyes closed', 'Waiting…'); await wait(7000 + rand(4000)); }
      else { choice = await picker(role, title, choices); if (!playing) return null;
        if (role === 'detective') await new Promise((res) => { const bad = asg[choice] === 'mafia';
          nightEl().replaceChildren(h('div', { class: 'mf-dark fade-in' }, h('div', { class: 'k' }, choice + ' is'), h('div', { class: 'w', style: { color: bad ? '#FF8A7A' : '#7FE0A8' } }, bad ? 'Mafia' : 'Not Mafia'), h('button', { class: 'btn block', onclick: res }, 'Got it. Hide'))); }); }
      dark('Eyes closed'); await say(MAFIA_LINES[role + 'C'], 0.9); await wait(1500);
      return choice; };
    const nightApp = async () => {
      nightNo++; playing = true; keepAwake(true); const A = [...alive];
      dark('Close your eyes', 'Put the phone in the middle of the circle.');
      await say(`Night ${nightNo}.`, 0.9); await say(MAFIA_LINES.intro, 0.9); await wait(2500);
      const kill = await step('mafia', 'Who should be eliminated?', A.filter((p) => asg[p] !== 'mafia'));
      const save_ = await step('doctor', 'Who do you save?', A);
      await step('detective', 'Who do you check?', A.filter((p) => asg[p] !== 'detective'));
      if (!playing) return closeNight();
      const victim = kill && kill !== save_ ? kill : null;
      await say(MAFIA_LINES.morning, 0.9); if (victim) alive.delete(victim); closeNight();
      body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal' + (victim ? ' coral' : ''), style: { minHeight: 'auto', padding: 28 } }, h('div', { class: 'k' }, 'Morning ' + nightNo), h('div', { class: 'w' }, victim ? victim : 'Nobody'), h('div', null, victim ? 'was eliminated in the night.' : 'was eliminated. Someone was saved.')),
        h('button', { class: 'btn accent block', onclick: () => { const w = winner(); w ? endScreen(w) : dayApp(); } }, 'Continue')));
      await say(victim ? MAFIA_LINES.died : MAFIA_LINES.saved); keepAwake(false); };
    const dayApp = () => { say('Good morning. Discuss what happened and vote someone out. You have three minutes.'); const clock = h('div', { class: 'timer-big' }); let sel = null; const names = h('div', { class: 'mf-vote' });
      const draw = () => names.replaceChildren(...[...alive, null].map((p) => h('button', { class: 'chip' + (p === sel ? ' on' : ''), 'aria-pressed': String(p === sel), onclick: () => { sel = p; draw(); } }, p ?? 'No one')));
      draw(); const cd = countdown(180, clock, () => { toast('Vote now!'); say('Time is up. Vote now.'); });
      body.replaceChildren(h('div', { class: 'stack fade-in' }, h('p', { class: 'muted center', style: { margin: 0 } }, 'Discuss, then vote. Tap who the village voted out.'), clock, sec('Alive: ' + alive.size), names,
        h('button', { class: 'btn primary block', onclick: () => { cd.stop(); if (sel) { alive.delete(sel); say(MAFIA_LINES.voted); toast(sel + ' was voted out'); } const w = winner(); w ? endScreen(w) : nightApp(); } }, 'Done voting: start night ' + (nightNo + 1)))); };

    // ----- a person narrates -----
    const NIGHT = [['Night falls on the ship. Everyone, close your eyes.', 3], ['Mafia, open your eyes. Silently agree on someone to eliminate.', 12], ['Mafia, close your eyes.', 3], ['Doctor, open your eyes. Point to someone to save. You may choose yourself.', 9], ['Doctor, close your eyes.', 3], ['Detective, open your eyes. Point to someone. The narrator will nod if they are Mafia.', 10], ['Detective, close your eyes.', 3], ['Morning arrives. Everyone, open your eyes.', 1]];
    const narrator = () => { const night = NIGHT.map((x) => x[0]); const lis = night.map((t) => h('li', null, t));
      const runVoice = async (btn) => { if (playing) { playing = false; stopSay(); btn.textContent = 'Narrate the night'; lis.forEach((l) => l.classList.remove('on')); return; } playing = true; nightNo++; btn.textContent = 'Stop narrating'; keepAwake(true);
        for (let k = 0; k < NIGHT.length && playing; k++) { lis.forEach((l, j) => l.classList.toggle('on', j === k)); if (k === 0 && playing) await say(`Night ${nightNo}.`, 0.9); if (playing) await say(NIGHT[k][0], 0.9); for (let s = 0; s < NIGHT[k][1] * 10 && playing; s++) await new Promise((r) => setTimeout(r, 100)); }
        if (playing) { playing = false; btn.textContent = 'Narrate the night'; sfx.pop(); } keepAwake(false); };
      body.replaceChildren(h('div', { class: 'stack fade-in' }, h('button', { class: 'btn accent block', onclick: (e) => runVoice(e.currentTarget) }, icon('vol'), 'Narrate the night'), h('div', { class: 'card' }, h('div', { class: 'small dim' }, 'The phone reads this aloud with pauses. Or read it yourself.'), h('ol', { class: 'narr', style: { paddingLeft: 20, margin: '8px 0 0', lineHeight: 1.6 } }, lis)),
        sec('Narrator only: who did what?'), h('button', { class: 'btn block', onclick: async () => { if (await confirmSheet('Show roles?', 'Only the narrator should look.', 'Show', false)) sheet('Roles', group(...P.map((p) => h('div', { class: 'rowi' }, h('div', { class: 't' }, h('b', { class: alive.has(p) ? '' : 'done-t' }, p)), h('div', { class: 'd' }, D.MAFIA_ROLES[asg[p]]))))); } }, 'Peek at roles'),
        sec('Tap a name to mark them out'), h('div', { class: 'flex wrap' }, P.map((p) => h('button', { class: 'chip' + (alive.has(p) ? '' : ' out'), 'aria-pressed': String(!alive.has(p)), onclick: () => { const was = alive.has(p); was ? alive.delete(p) : alive.add(p); if (was) say('A player has been eliminated.'); check(); narrator(); } }, p))),
        h('div', { class: 'gap8' }), h('button', { class: 'btn primary block', onclick: day }, 'Start day discussion (3 min)')));
    };
    const day = () => { say('Good morning. Discuss what happened and vote someone out. You have three minutes.'); const clock = h('div', { class: 'timer-big' }); let cd = null; body.replaceChildren(h('div', { class: 'stack fade-in center' }, h('p', { class: 'muted' }, 'Announce who was eliminated (if anyone). Discuss, then vote.'), clock, h('button', { class: 'btn primary block', onclick: () => { cd?.stop(); stopSay(); narrator(); } }, 'Back to night'))); cd = countdown(180, clock, () => { toast('Vote now!'); say('Time is up. Vote now.'); }); };
    const check = () => { const w = winner(); if (w) endScreen(w); };
    nx(); };
  const setup = () => { playersSetup(body, { min: 5, title: mode === 'app' ? 'Players (everyone plays, the phone runs the night)' : 'Players (not counting the narrator holding the phone)', onStart: start });
    body.prepend(h('div', { class: 'card stack', style: { marginBottom: 16, padding: 14 } }, h('b', null, 'Who runs the night?'), seg([['app', 'The phone'], ['person', 'A narrator']], mode, (v) => { mode = S.party.mafiaMode = v; save(); setup(); }),
      h('p', { class: 'small dim', style: { margin: 0 } }, mode === 'app' ? 'The phone sits in the middle. When it calls your role, pick it up and tap who you choose. Nobody has to sit out.' : 'One person holds the phone, reads the script and watches who points at whom.'))); };
  setup();
  return gpage('mafia', body);
});

// ---------- 11. Categories ----------
route(/^play\/party\/cats$/, () => {
  const body = h('div'); let cd = null;
  const round = () => { cd?.stop(); const L = pick('ABCDEFGHIJKLMNOPRSTW'.split('')); const cd2 = fresh('cats', D.CATEGORIES), cats = []; while (cats.length < 10 && cd2.length) cats.push(cd2.pop()); const clock = h('div', { class: 'serif num center', style: { fontSize: '40px' } });
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal', style: { minHeight: 'auto', padding: 20 } }, h('div', { class: 'k' }, 'Letter'), h('div', { class: 'w', style: { fontSize: '72px' } }, L)), clock, h('div', { class: 'group plain' }, cats.map((c, i) => h('div', { class: 'rowi' }, h('b', { class: 'dim', style: { width: 20 } }, i + 1), h('div', { class: 't' }, h('b', { style: { fontWeight: 500 } }, c))))), h('button', { class: 'btn accent block', onclick: round }, 'New round')));
    cd = countdown(120, clock, () => toast('Pens down!')); };
  body.append(h('div', { class: 'stack' }, h('p', { class: 'muted', style: { margin: '0 4px' } }, 'Everyone needs paper or their own Notes app.'), h('button', { class: 'btn accent block', onclick: round }, 'Roll the letter')));
  return gpage('cats', body);
});

// ---------- 12–14. Card games ----------
function cardGame(id, list, kicker, extra, key) {
  const body = h('div'); const src = () => key ? byDepth(key, list) : filt(list); const mk = () => id + '.' + (key ? depth() : 'all'); let deck = fresh(mk(), src());
  const draw = () => { if (!deck.length) deck = fresh(mk(), src()); const t = deck.pop(); haptic(8);
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('button', { class: 'reveal', onclick: draw }, h('div', { class: 'k' }, kicker), h('div', { class: 'w', style: { fontSize: 'clamp(24px,6.5vw,36px)' } }, t), h('div', { class: 'sub' }, 'Tap for next')), extra?.() || null)); };
  draw(); return gpage(id, body, key ? depthCard(() => { deck = shuffle(src()); draw(); }) : null);
}
route(/^play\/party\/mlt$/, () => cardGame('mlt', D.MOST_LIKELY, 'Who\'s most likely…', () => h('p', { class: 'center muted' }, '3… 2… 1… point!'), 'mlt'));
route(/^play\/party\/wyr$/, () => cardGame('wyr', D.WYR, 'Would you rather', null, 'wyr'));
route(/^play\/party\/tod$/, () => {
  const body = h('div');
  // Each kind draws from its own shuffled deck, so nothing repeats until the deck runs out (reset when the level changes).
  const decks = {}; let lvl = '';
  const next = (kind) => { const k = depth() + mode(); if (k !== lvl) { lvl = k; decks.Truth = []; decks.Dare = []; } if (!decks[kind].length) decks[kind] = fresh('tod.' + kind + '.' + depth(), kind === 'Truth' ? byDepth('truth', D.TRUTH) : byDepth('dare', D.DARE)); return decks[kind].pop(); };
  const show = (kind) => { const t = next(kind); haptic(10); body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal' + (kind === 'Dare' ? ' coral' : '') }, h('div', { class: 'k' }, kind), h('div', { class: 'w', style: { fontSize: 'clamp(22px,6vw,34px)' } }, t)), pickUI())); };
  const pickUI = () => h('div', { class: 'btnrow' }, h('button', { class: 'btn primary', onclick: () => show('Truth') }, 'Truth'), h('button', { class: 'btn accent', onclick: () => show('Dare') }, 'Dare'));
  body.append(h('div', { class: 'stack' }, h('div', { class: 'reveal light' }, h('div', { class: 'k' }, 'Your turn'), h('div', { class: 'w' }, 'Truth or Dare?')), pickUI(), h('p', { class: 'small muted center', style: { margin: '4px 8px 0' } }, 'Anyone can skip anything, no reason needed. Play safe and keep it kind.')));
  return gpage('tod', body, depthCard());
});
route(/^play\/party\/hot$/, () => {
  const body = h('div'); let deck = [];
  const draw = () => { if (!deck.length) deck = fresh('hot.' + depth(), DEEP.HOTSEAT[depth()]); const t = deck.pop(); haptic(8);
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('button', { class: 'reveal', onclick: draw }, h('div', { class: 'k' }, 'Hot Seat'), h('div', { class: 'w', style: { fontSize: 'clamp(22px,6vw,34px)' } }, t), h('div', { class: 'sub' }, 'Answer, then pass the phone and tap')), h('p', { class: 'center muted small' }, 'Listen, don\'t judge. Anyone can pass.'))); };
  draw();
  return gpage('hot', body, depthCard(() => { deck = []; draw(); }));
});

// ---------- Punchlines ----------
route(/^play\/party\/quips$/, () => {
  const body = h('div'); let score = {}, prompts = []; onLeave(stopSay);
  const start = (P) => { score = Object.fromEntries(P.map((p) => [p, 0])); prompts = fresh('quips', P2.QUIPS); const order = shuffle(P); let r = 0;
    const round = () => { if (r >= order.length) return final(); const a = order[r], b = order[(r + 1) % order.length]; if (!prompts.length) prompts = fresh('quips', P2.QUIPS); const q = prompts.pop(); r++; const ans = {};
      const ask = (who, next) => passReveal(body, who, (() => { const inp = h('textarea', { rows: 2, placeholder: 'Your answer', 'aria-label': 'Your answer', maxlength: 80, style: { marginTop: 12 } }); setTimeout(() => inp.focus(), 50); inp.oninput = () => { ans[who] = inp.value.trim(); }; return h('div', null, h('div', { class: 'w', style: { fontSize: 'clamp(20px,5.5vw,28px)' } }, q), inp); })(), () => { if (!ans[who]) { toast('Write an answer first'); return; } next(); }, { kicker: 'Write something funny' });
      const vote = () => { const sides = shuffle([a, b]); const cards = sides.map((p, i) => h('button', { class: 'reveal light', style: { minHeight: 0, padding: 20 }, onclick: () => win(p) }, h('div', { class: 'k' }, 'Answer ' + (i + 1)), h('div', { class: 'w', style: { fontSize: 'clamp(20px,5.5vw,28px)' } }, ans[p])));
        body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'card center' }, h('div', { class: 'small dim' }, 'Prompt'), h('b', { style: { fontSize: 18 } }, q)), ...cards, h('p', { class: 'small dim center' }, 'Hands up for your favorite, then tap the winner.'), h('button', { class: 'btn block', onclick: () => say(q + '. Answer one: ' + ans[sides[0]] + '. Answer two: ' + ans[sides[1]]) }, icon('vol'), 'Read aloud')));
        say(q + '. Answer one: ' + ans[sides[0]] + '. Answer two: ' + ans[sides[1]]); };
      const win = (p) => { stopSay(); score[p]++; sfx.ok(); haptic(10); body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal' }, h('div', { class: 'k' }, 'Point to'), h('div', { class: 'w' }, p), h('p', { class: 'sub' }, ans[p])), board(), h('button', { class: 'btn accent block', onclick: round }, r >= order.length ? 'Final scores' : 'Next round'))); };
      ask(a, () => ask(b, vote)); };
    const board = () => group(...Object.entries(score).sort((x, y) => y[1] - x[1]).map(([p, s]) => h('div', { class: 'rowi' }, h('div', { class: 't' }, h('b', null, p)), h('b', null, s))));
    const final = () => { stopSay(); live = false; const best = Math.max(...Object.values(score)); const tops = Object.keys(score).filter((p) => score[p] === best); sfx.win(); body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal coral' }, h('div', { class: 'k' }, tops.length > 1 ? 'Tie for funniest' : 'Funniest person here'), h('div', { class: 'w' }, tops.join(' & '))), board(), h('button', { class: 'btn primary block', onclick: () => start(P) }, 'Play again'))); };
    round(); };
  playersSetup(body, { min: 3, onStart: start });
  return gpage('quips', body);
});

// ---------- Puffer Party (type an answer, the phone grades it, pass the puffer) ----------
// One phone, passed around the circle. Same question for everyone, hidden shared fuse (10–30 s, topped up to 8 s on a pass),
// answers checked against a built-in answer set, rarer answers fill a meter toward an extra heart, no repeats per question.
const pufferSVG = () => { const sp = []; for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; const x1 = 50 + Math.cos(a) * 34, y1 = 50 + Math.sin(a) * 30, x2 = 50 + Math.cos(a) * 44, y2 = 50 + Math.sin(a) * 39; sp.push('<path d="M' + (x1 - Math.sin(a) * 3).toFixed(1) + ' ' + (y1 + Math.cos(a) * 3).toFixed(1) + ' L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' L' + (x1 + Math.sin(a) * 3).toFixed(1) + ' ' + (y1 - Math.cos(a) * 3).toFixed(1) + 'Z" fill="#E0A800"/>'); }
  return '<svg viewBox="0 0 120 100" width="100%" height="100%">' + '<path d="M86 50 L112 34 L106 50 L112 66 Z" fill="#E0A800" stroke="#14130F" stroke-width="2.5" stroke-linejoin="round"/>' + sp.join('') + '<ellipse cx="50" cy="50" rx="36" ry="32" fill="#FFD21A" stroke="#14130F" stroke-width="2.5"/><path d="M22 60 Q50 80 78 60 Q66 78 50 79 Q34 78 22 60Z" fill="#FFF4CC"/>' + '<circle cx="34" cy="42" r="8" fill="#fff" stroke="#14130F" stroke-width="2"/><circle class="pupil" cx="32" cy="43" r="4" fill="#14130F"/><path d="M14 52 q-4 3 0 6" stroke="#14130F" stroke-width="2.5" fill="none" stroke-linecap="round"/>' + '<path d="M54 30 q8 -10 16 -2" stroke="#14130F" stroke-width="2" fill="#F2B705"/></svg>'; };
const pufNorm = (s) => { let t = String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  t = t.replace(/\bst\b/g, 'saint').replace(/\bmt\b/g, 'mount').replace(/^the /, '').replace(/ /g, ''); if (t.length > 3 && t.endsWith('s') && !t.endsWith('ss')) t = t.slice(0, -1); return t; };
const pufLev = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; };
let PUF_SETS = null;
const pufSets = () => PUF_SETS || (PUF_SETS = PUF.map(([q, ...tiers]) => ({ q, ents: tiers.flatMap((t, tier) => t.split(',').map((x) => x.trim()).filter(Boolean).map((x) => { const names = x.split('='); return { name: names[0], tier, keys: names.map(pufNorm) }; })) })));
// exact match on any alias first; otherwise the closest typo (none for 4 letters or fewer, 1 up to 8, 2 beyond), never across different numbers
const pufGrade = (set, txt) => { const k = pufNorm(txt); if (!k) return null;
  for (const e of set.ents) if (e.keys.includes(k)) return { e, exact: true };
  const lim = k.length <= 4 ? 0 : k.length <= 8 ? 1 : 2; if (!lim) return null; const dg = k.replace(/\D/g, ''); let best = null, bd = 99;
  for (const e of set.ents) for (const kk of e.keys) { if (Math.abs(kk.length - k.length) > lim || kk.replace(/\D/g, '') !== dg) continue; const d = pufLev(k, kk); if (d < bd) { bd = d; best = e; } }
  return bd <= lim ? { e: best, exact: false } : null; };
const PUF_PTS = [10, 30, 60], PUF_TIER = ['Common', 'Uncommon', 'Rare'];
route(/^play\/party\/puffer$/, () => {
  const body = h('div'); let tk = null, raf = 0; const stop = () => { clearTimeout(tk); cancelAnimationFrame(raf); keepAwake(false); }; onLeave(stop);
  let hearts = S.party.pufHearts || 3, P = [], hp = {}, meter = {}, cur = 0;
  const alive = () => P.filter((p) => hp[p] > 0);
  const heartRow = (n, max) => h('span', { class: 'hearts', role: 'img', 'aria-label': n + (n === 1 ? ' heart' : ' hearts') }, Array.from({ length: Math.max(n, max) }, (_, i) => h('i', { class: i < n ? 'on' : '' })));
  const bar = (p) => h('span', { class: 'pufmeter', title: 'Rare meter' }, h('i', { style: { width: Math.min(100, meter[p] || 0) + '%' } }));
  const table = () => group(...P.map((p) => h('div', { class: 'rowi' + (hp[p] ? '' : ' out') }, h('div', { class: 't' }, h('b', null, p), hp[p] ? h('span', null, 'Rare meter ' + Math.min(100, meter[p] || 0) + '/100') : null), hp[p] ? heartRow(hp[p], hearts) : h('span', { class: 'small dim' }, 'popped out'))));
  const fresh = () => { hp = Object.fromEntries(P.map((p) => [p, hearts])); meter = Object.fromEntries(P.map((p) => [p, 0])); };
  const setup = () => { stop(); playersSetup(body, { min: 2, onStart: (pl) => { P = shuffle(pl); fresh(); cur = 0; round(); }, });
    body.prepend(h('div', { class: 'card stack', style: { marginBottom: 16, padding: 14 } }, h('b', null, 'Hearts each'), seg([[2, '2'], [3, '3'], [4, '4']], hearts, (v) => { hearts = v; S.party.pufHearts = v; save(); }))); };
  const nextAlive = (i) => { for (let k = 1; k <= P.length; k++) { const j = (i + k) % P.length; if (hp[P[j]] > 0) return j; } return i; };
  const round = () => { const sets = pufSets(); const q0 = freshPick('puffer', sets.map((s) => s.q)); const set = sets.find((s) => s.q === q0); if (!hp[P[cur]]) cur = nextAlive(cur);
    body.replaceChildren(h('div', { class: 'stack fade-in center' }, h('div', { class: 'card' }, h('div', { class: 'small dim' }, 'Next question'), h('div', { class: 'serif', style: { fontSize: '30px', lineHeight: 1.1, margin: '6px 0' } }, set.q), h('div', { class: 'small muted' }, P[cur] + ' starts. Type an answer, the phone checks it, then pass.')), table(),
      h('button', { class: 'btn accent block', onclick: () => play(set) }, 'Start the fuse'), h('button', { class: 'btn ghost block', onclick: round }, 'Different question'))); };
  const play = (set) => { const t0 = Date.now(); let fuseEnd = t0 + 10000 + Math.random() * 20000; const saidKeys = new Set(); let miss = null; keepAwake(true);
    const fish = h('div', { class: 'puffer' }); fish.innerHTML = pufferSVG();
    const who = h('div', { class: 'w' }); const stats = h('div', { class: 'pufstats' });
    const showWho = () => { who.textContent = P[cur]; stats.replaceChildren(heartRow(hp[P[cur]], hearts), bar(P[cur])); };
    const inp = h('input', { class: 'pufin', placeholder: 'Type an answer', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'words', enterkeyhint: 'send', 'aria-label': 'Your answer' }); inp.spellcheck = false;
    const keepFocus = (e) => e.preventDefault(); // tapping a button must not drop the phone keyboard
    const fb = h('div', { class: 'puffb', 'aria-live': 'polite' }); const chips = h('div', { class: 'pufsaid' });
    const shake = () => { inp.classList.remove('bad'); void inp.offsetWidth; inp.classList.add('bad'); sfx.bad(); haptic([30, 40, 30]); if (!matchMedia('(pointer: coarse)').matches) inp.select(); };
    const accept = (name, tier, keys, typed) => { keys.forEach((k) => saidKeys.add(k)); const p = P[cur], pts = PUF_PTS[tier]; meter[p] = (meter[p] || 0) + pts; let extra = '';
      if (meter[p] >= 100) { if (hp[p] < hearts) { hp[p]++; meter[p] -= 100; extra = ' Extra heart!'; } else meter[p] = 100; }
      fb.className = 'puffb ok t' + tier; fb.replaceChildren(h('b', null, typed ? '"' + typed + '" counted as ' + name : name), h('span', null, PUF_TIER[tier] + ' +' + pts + extra));
      chips.prepend(h('span', { class: 't' + tier }, name)); sfx.pop(); haptic(12); if (extra) sfx.ok();
      const now = Date.now(); if (fuseEnd - now < 8000) fuseEnd = now + 8000;
      cur = nextAlive(cur); showWho(); inp.value = ''; miss = null; fish.classList.remove('wob'); void fish.offsetWidth; fish.classList.add('wob'); inp.focus(); };
    const submit = () => { const v = inp.value.trim(); if (!v) return inp.focus(); const k = pufNorm(v);
      if (saidKeys.has(k)) { fb.className = 'puffb no'; fb.replaceChildren(h('b', null, 'Already said'), h('span', null, 'Try another one')); return shake(); }
      const r = pufGrade(set, v);
      if (r && r.e.keys.some((x) => saidKeys.has(x))) { fb.className = 'puffb no'; fb.replaceChildren(h('b', null, 'Already said: ' + r.e.name), h('span', null, 'Try another one')); return shake(); }
      if (!r) { miss = v; fb.className = 'puffb no'; fb.replaceChildren(h('b', null, '"' + v + '" is not on the list'), h('button', { class: 'btn sm', onpointerdown: keepFocus, onclick: () => { if (miss) accept(miss, 0, [pufNorm(miss)], null); } }, 'Count it')); return shake(); }
      accept(r.e.name, r.e.tier, r.e.keys, r.exact ? null : v); };
    inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }; inp.oninput = () => inp.classList.remove('bad');
    showWho();
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'pufstage compact' }, h('div', { class: 'k' }, set.q), fish, who, stats),
      h('div', { class: 'pufrow' }, inp, h('button', { class: 'btn accent', onpointerdown: keepFocus, onclick: submit }, 'Go')), fb, chips,
      h('button', { class: 'btn ghost block', onclick: () => { stop(); round(); } }, 'Skip question')));
    inp.focus();
    // the fish swells toward 30 s, never toward the real fuse, so its size gives nothing away
    const grow = () => { const k = Math.min(1, (Date.now() - t0) / 30000); fish.style.setProperty('--s', (0.72 + k * 0.5).toFixed(3)); raf = requestAnimationFrame(grow); }; grow();
    const tick = () => { const now = Date.now(); if (now >= fuseEnd) return pop(set, saidKeys); const k = Math.min(1, (now - t0) / 30000); sfx.tick(k > .55); tk = setTimeout(tick, Math.max(170, 760 - k * 560)); }; tick();
  };
  const pop = (set, saidKeys) => { stop(); document.activeElement?.blur(); const p = P[cur]; hp[p]--; sfx.boom(); haptic([250, 80, 250]);
    const missed = shuffle(set.ents.filter((e) => e.tier === 2 && !e.keys.some((k) => saidKeys.has(k)))).slice(0, 4).map((e) => e.name);
    const deep = missed.length ? h('div', { class: 'card small', style: { padding: 12 } }, h('b', null, 'Rare ones nobody said: '), missed.join(', ')) : null;
    const left = alive();
    if (left.length <= 1) { sfx.win(); live = false; return body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal coral' }, h('div', { class: 'k' }, 'Last one floating'), h('div', { class: 'w' }, left[0] || p)), deep, table(), h('button', { class: 'btn primary block', onclick: () => { fresh(); usedQ.clear(); round(); } }, 'Play again'), h('button', { class: 'btn block', onclick: setup }, 'Change players'))); }
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal dark', style: { minHeight: 200 } }, h('div', { class: 'k' }, 'Pop!'), h('div', { class: 'w' }, p), h('div', { style: { color: 'rgba(255,255,255,.75)' } }, hp[p] ? 'loses a heart. ' + hp[p] + ' left.' : 'is out of hearts.')), deep, table(), h('button', { class: 'btn accent block', onclick: () => { if (!hp[p]) cur = nextAlive(cur); round(); } }, 'Next question')));
  };
  setup();
  return gpage('puffer', body);
});

// ---------- Trivia Night ----------
route(/^play\/party\/trivia$/, () => {
  const body = h('div'); let teams = [], deck = [], nTeams = 2;
  const setup = () => { live = false; body.replaceChildren(h('div', { class: 'stack fade-in' }, h('b', { style: { margin: '0 4px' } }, 'Teams'), seg([[2, '2'], [3, '3'], [4, '4']], nTeams, (v) => nTeams = v, 'Teams'), h('button', { class: 'btn accent block', onclick: () => { live = true; teams = Array.from({ length: nTeams }, (_, i) => ({ name: 'Team ' + (i + 1), score: 0 })); deck = fresh('trivia', P2.TRIVIA); next(); } }, 'Start'))); };
  const next = () => { if (!deck.length) return over(); const [q, a, cat] = deck.pop(); const got = new Set();
    const ans = h('div', { class: 'card center', style: { display: 'none' } }, h('div', { class: 'small dim' }, 'Answer'), h('div', { class: 'serif', style: { fontSize: 28 } }, a));
    const picks = h('div', { class: 'stack', style: { display: 'none' } }, h('p', { class: 'small dim center', style: { margin: 0 } }, 'Tap every team that got it'), h('div', { class: 'row2' }, teams.map((t) => h('button', { class: 'btn', 'aria-pressed': 'false', onclick: (e) => { got.has(t) ? got.delete(t) : got.add(t); e.currentTarget.classList.toggle('primary', got.has(t)); e.currentTarget.setAttribute('aria-pressed', String(got.has(t))); } }, t.name))), h('button', { class: 'btn accent block', onclick: () => { got.forEach((t) => t.score++); got.size ? sfx.ok() : sfx.bad(); teams.some((t) => t.score >= 10) ? over() : next(); } }, 'Next question'));
    const rv = h('button', { class: 'btn primary block', onclick: () => { ans.style.display = ''; picks.style.display = ''; rv.remove(); sfx.pop(); } }, 'Reveal answer');
    body.replaceChildren(h('div', { class: 'stack fade-in' }, teamsUI(teams), h('div', { class: 'reveal light', style: { minHeight: 0, padding: 24 } }, h('div', { class: 'k' }, cat + ' · ' + (P2.TRIVIA.length - deck.length) + '/' + P2.TRIVIA.length), h('div', { class: 'w', style: { fontSize: 'clamp(20px,5.5vw,28px)' } }, q)), rv, ans, picks)); };
  const over = () => { live = false; const hi = Math.max(...teams.map((t) => t.score)); const tops = teams.filter((t) => t.score === hi); const tie = tops.length > 1; sfx.win(); body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal coral' }, h('div', { class: 'k' }, tie ? 'Tie' : 'Winner'), h('div', { class: 'w' }, tie ? tops.map((t) => t.name).join(' & ') : tops[0].name)), teamsUI(teams), h('button', { class: 'btn primary block', onclick: setup }, 'Play again'))); };
  setup();
  return gpage('trivia', body);
});

// ---------- Never Have I Ever ----------
route(/^play\/party\/nhie$/, () => {
  const body = h('div'); let deck = [];
  const src = () => depth() === 'light' ? P2.NHIE.light : P2.NHIE[depth()];
  const draw = () => { if (!deck.length) deck = fresh('nhie.' + depth(), src()); const t = deck.pop(); haptic(8);
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('button', { class: 'reveal', onclick: draw }, h('div', { class: 'k' }, 'Read it out loud'), h('div', { class: 'w', style: { fontSize: 'clamp(22px,6vw,34px)' } }, t), h('div', { class: 'sub' }, 'Tap for next')), h('p', { class: 'center muted small' }, 'Done it? Put a finger down.'))); };
  draw();
  return gpage('nhie', body, depthCard(() => { deck = []; draw(); }));
});

// ---------- Paranoia ----------
route(/^play\/party\/paranoia$/, () => {
  const body = h('div'); let deck = [];
  const src = () => P2.PARANOIA[depth()];
  const turn = () => { if (!deck.length) deck = fresh('paranoia.' + depth(), src()); const q = deck.pop();
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('button', { class: 'reveal light', onclick: () => {
      body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal' }, h('div', { class: 'k' }, 'Read silently'), h('div', { class: 'w', style: { fontSize: 'clamp(22px,6vw,32px)' } }, q), h('div', { class: 'sub' }, 'Say only a name out loud')), h('button', { class: 'btn accent block', onclick: () => flip(q) }, 'I said a name. Flip.')));
    } }, h('div', { class: 'k' }, 'Secret question'), h('div', { class: 'w' }, 'Only the reader looks'), h('div', { class: 'muted' }, 'Tap when nobody else can see')))); };
  const flip = (q) => { const heads = Math.random() < .5; haptic(20); heads ? sfx.ok() : sfx.pop();
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal' + (heads ? ' coral' : '') }, h('div', { class: 'k' }, heads ? 'Heads: revealed' : 'Tails: stays secret'), h('div', { class: 'w', style: { fontSize: 'clamp(22px,6vw,32px)' } }, heads ? q : 'Nobody will ever know')), h('button', { class: 'btn primary block', onclick: turn }, 'Named person goes next'))); };
  turn();
  return gpage('paranoia', body, depthCard(() => { deck = []; turn(); }));
});

// ---------- Two Truths, One Lie ----------
route(/^play\/party\/twotruths$/, () => {
  const body = h('div'); let deck = [];
  const draw = () => { if (!deck.length) deck = fresh('twotruths', P2.TWO_TRUTHS); const t = deck.pop(); const clock = h('div', { class: 'timer-big' }); let cd = null;
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal' }, h('div', { class: 'k' }, 'Your topic'), h('div', { class: 'w', style: { fontSize: 'clamp(22px,6vw,34px)' } }, t), h('div', { class: 'sub' }, 'Two true, one made up')), clock, h('div', { class: 'btnrow' }, h('button', { class: 'btn primary', onclick: () => { cd?.stop(); cd = countdown(30, clock, () => toast('Time to vote')); } }, 'Thinking time'), h('button', { class: 'btn', onclick: () => { cd?.stop(); draw(); } }, 'Next person'))));
    clock.textContent = '0:30'; };
  draw();
  return gpage('twotruths', body);
});
