// Board games: hub, shared 3D dice, Word Race (Alias-style), rule guides and a scorekeeper.
import { h, icon, inkOn, S, save, route, page, sec, group, row, seg, sheet, toast, pick, shuffle, fresh, rand, haptic, beep, keepAwake, onLeave, fmtTime, confirmSheet , sfx, timeUp } from './core.js';
import { howTo, firstTime } from './howto.js';
import './bg-opoly.js';
import './bg-isle.js';
import './bg-overboard.js';
import './bg-mayday.js';
import { game, played, playersLabel } from './games.js';
import { RACE_WORDS } from './data-party.js';

export const bg = () => (S.bg ||= {});

// ---------- 3D dice ----------
// A real CSS 3D cube. dice(n) → { el, roll() → Promise<number[]> }
const ROT = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const face = (n, cls) => h('div', { class: 'face ' + cls }, Array.from({ length: 9 }, (_, i) => h('i', { class: PIPS[n].includes(i) ? 'on' : '' })));
export function dice(n = 2, { size = 54, values } = {}) {
  let spins = 0; let vals = values || Array.from({ length: n }, () => 1 + rand(6));
  const cubes = vals.map(() => h('div', { class: 'cube' }, face(1, 'f1'), face(2, 'f2'), face(3, 'f3'), face(4, 'f4'), face(5, 'f5'), face(6, 'f6')));
  const set = (c, v, k, anim) => { const [x, y] = ROT[v]; c.style.transition = anim ? `transform ${0.9 + k * 0.15}s cubic-bezier(.2,.75,.25,1)` : 'none'; c.style.transform = `rotateX(${x + spins * 360 * (k % 2 ? 1 : 2)}deg) rotateY(${y + spins * 360 * (k % 2 ? 2 : 1)}deg)`; };
  cubes.forEach((c, k) => set(c, vals[k], k, false));
  const el = h('div', { class: 'dice', style: { '--s': size + 'px' } }, cubes.map((c) => h('div', { class: 'die' }, c)));
  return {
    el, get values() { return vals; },
    roll() { spins += 2; vals = vals.map(() => 1 + rand(6)); cubes.forEach((c, k) => set(c, vals[k], k, true)); haptic([10, 30, 10, 30, 20]); sfx.dice(cubes.length);
      return new Promise((r) => setTimeout(() => r(vals), 950 + n * 150)); },
  };
}

// ---------- page wrapper ----------
const COLS = { blue: '#266BFF', green: '#1FCB6E', coral: '#FF5A3C', purple: '#8251FF', yellow: '#E0A800', teal: '#0FB5BA' };
// Same header as the party games: one big title (the navbar title shows only once scrolled), the game color and its ink.
export function bpage(id, rules, body, { right, extra, guard } = {}) {
  const g = game(id); const color = COLS[g.color]; const ink = inkOn(color);
  const help = () => howTo(id, { color, title: g.name, rules });
  played(id);
  if (rules && firstTime(id)) setTimeout(help, 350);
  return page({ title: g.name, back: 'home', large: false, solo: true, guard, right: right || (rules ? h('button', { class: 'btn sm', onclick: help }, 'How to play') : null) },
    h('div', { class: 'gamehead' }, h('div', { class: 'gi c-' + g.color }, icon(g.icon)), h('div', null, h('h1', null, g.name), h('p', null, playersLabel(g)))),
    extra || null, h('div', { class: 'gbody', style: { '--gc': color, '--gc-ink': ink, '--gc-ink2': ink === '#fff' ? '#fff' : 'rgba(20,19,15,.85)' } }, body));
}

// ---------- Word Race (Alias-style) ----------
// Word Race words live in data-party.js (RACE_WORDS); "!" items are 18+ only.
const WORDS = () => RACE_WORDS.filter((w) => S.adult === true || !w.startsWith('!')).map((w) => w.replace(/^!/, ''));
const RACE_RULES = 'Split into 2–4 teams. On your turn, one player explains words to their own team for 60 seconds.\n\nYou can say anything EXCEPT the word itself or part of it (for "Sunburn" you can\'t say sun or burn). No "rhymes with", no other languages, no spelling.\n\nGot it = +1 step on the board. Skip = −1 step.\n\nWhen time runs out, the last word is open to EVERY team: whoever shouts it first gets the step.\n\nFirst team to reach the finish wins.';
const TEAMC = ['#266BFF', '#FF5A3C', '#1FCB6E', '#8251FF'];
route(/^play\/board\/race$/, () => {
  const body = h('div'); const st = bg(); let goal = st.raceGoal || 30, secs = st.raceSecs || 60, nT = st.raceTeams || 2;
  let T, turn, deck, live = false;
  const guard = async () => !live || (await confirmSheet('Leave the race?', 'Team positions are lost.', 'Leave'));
  const track = () => { const cells = Array.from({ length: goal + 1 }, (_, i) => h('div', { class: 'rc' + (i === goal ? ' fin' : '') + (i % 5 === 0 ? ' five' : '') }, i === goal ? icon('flag') : T.filter((t) => Math.min(goal, Math.max(0, t.pos)) === i).map((t) => h('i', { style: { background: t.c } })))); return h('div', { class: 'rtrack' }, cells); };
  const setup = () => { live = false; body.replaceChildren(h('div', { class: 'stack fade-in' },
    h('b', null, 'Teams'), seg([[2, '2'], [3, '3'], [4, '4']], nT, (v) => { nT = v; st.raceTeams = v; save(); }, 'Teams'),
    h('b', null, 'Board length'), seg([[20, 'Short'], [30, 'Normal'], [45, 'Long']], goal, (v) => { goal = v; st.raceGoal = v; save(); }, 'Board length'),
    h('b', null, 'Seconds per turn'), seg([[45, '45'], [60, '60'], [90, '90']], secs, (v) => { secs = v; st.raceSecs = v; save(); }, 'Seconds per turn'),
    h('button', { class: 'btn accent block', onclick: () => { live = true; T = Array.from({ length: nT }, (_, i) => ({ name: ['Blue', 'Coral', 'Green', 'Purple'][i] + ' team', c: TEAMC[i], pos: 0 })); turn = 0; deck = fresh('race', WORDS()); ready(); } }, 'Start'))); };
  const ready = () => { const t = T[turn % T.length]; body.replaceChildren(h('div', { class: 'stack fade-in' }, track(),
    h('div', { class: 'reveal light', style: { minHeight: 'auto', padding: 24 } }, h('div', { class: 'k' }, 'Up next'), h('div', { class: 'w teamname' }, h('i', { style: { background: t.c }, 'aria-hidden': 'true' }), t.name), h('div', { class: 'muted' }, 'Pick an explainer. Your team guesses.')),
    h('button', { class: 'btn accent block', onclick: play }, 'Start ' + secs + 's turn'),
    h('button', { class: 'btn ghost block', onclick: async () => { if (await confirmSheet('Restart the race?', 'Every team goes back to the start.', 'Restart', false)) setup(); } }, 'Restart race'))); };
  const play = () => {
    const t = T[turn % T.length]; let pts = 0, ended = false; const clock = h('span', { class: 'num' }); const wordEl = h('div', { class: 'w' }); const sc = h('b', null, '0');
    const next = () => { if (!deck.length) deck = fresh('race', WORDS()); wordEl.textContent = deck.pop(); };
    const act = (d) => { if (ended) return; pts += d; t.pos = Math.max(0, t.pos + d); sc.textContent = (pts > 0 ? '+' : '') + pts; haptic(d > 0 ? 15 : [20, 30, 20]); if (d < 0) beep(220, .15); next(); if (t.pos >= goal) finishTurn(); };
    next(); keepAwake(true);
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'flex', style: { justifyContent: 'space-between' } }, h('b', { style: { color: '#fff' } }, t.name, ' · ', sc), h('span', { class: 'serif', style: { fontSize: '30px', color: '#fff' } }, clock)),
      h('div', { class: 'reveal', style: { minHeight: '36dvh' } }, h('div', { class: 'k' }, 'Explain'), wordEl),
      h('div', { class: 'row2' }, h('button', { class: 'btn', style: { height: 64 }, onclick: () => act(-1) }, 'Skip −1'), h('button', { class: 'btn accent', style: { height: 64 }, onclick: () => act(1) }, 'Got it +1'))));
    let left = secs; clock.textContent = fmtTime(left);
    const iv = setInterval(() => { left--; clock.textContent = fmtTime(left); if (left <= 5 && left > 0) beep(600, .06, .12); if (left <= 0) finishTurn(); }, 1000);
    onLeave(() => { clearInterval(iv); keepAwake(false); });
    function finishTurn() { if (ended) return; ended = true; clearInterval(iv); keepAwake(false); if (t.pos < goal) timeUp(); else { beep(880, .4); haptic([200, 80, 200]); }
      if (t.pos >= goal) return win(t);
      const last = wordEl.textContent;
      body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal coral', style: { minHeight: 'auto', padding: 24 } }, h('div', { class: 'k' }, 'Time! Last word is open to everyone'), h('div', { class: 'w' }, last), h('div', null, 'Who shouted it first?')),
        h('div', { class: 'stack', style: { gap: 8 } }, T.map((x) => h('button', { class: 'btn block', style: { background: x.c, color: inkOn(x.c) }, onclick: () => { x.pos++; if (x.pos >= goal) return win(x); turn++; ready(); } }, x.name)), h('button', { class: 'btn block', onclick: () => { turn++; ready(); } }, 'Nobody'))));
    }
  };
  const win = (t) => { live = false; haptic([60, 40, 60, 40, 120]); beep(990, .3); body.replaceChildren(h('div', { class: 'stack fade-in' }, track(), h('div', { class: 'reveal', style: { background: t.c, color: inkOn(t.c), '--gc-ink2': inkOn(t.c), minHeight: 'auto', padding: 28 } }, h('div', { class: 'k' }, 'Winner'), h('div', { class: 'w' }, t.name)), h('button', { class: 'btn accent block', onclick: setup }, 'Play again'))); };
  setup();
  return bpage('race', RACE_RULES, body, { guard });
});
