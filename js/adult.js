import { h, S, route, shuffle, haptic, fresh } from './core.js';
import { gpage, depth, depthCard, playersSetup, RULES } from './play.js';
import * as A from './data-adult.js';

// The four 18+ only games. They are hidden from home, search and the random pick while 18+ mode is off
// (see `adult` in js/games.js), and their routes send you home if 18+ is off.
const on = () => S.adult === true;
const guard = (fn) => () => { if (!on()) { location.replace('#/home'); return h('div'); } return fn(); };
// One shuffled deck per level, refilled when it runs out.
const decks = (src, name) => { const d = {}; return () => { const k = depth(); if (!d[k]?.length) d[k] = fresh(name + '.' + k, src[k] || []); return d[k].pop(); }; };
const big = (t) => h('div', { class: 'w', style: { fontSize: 'clamp(22px,6vw,34px)' } }, t);

Object.assign(RULES, {
  dirtyminds: 'Read the clue out loud. It sounds dirty. The answer never is.\n\nEveryone shouts guesses. First to say the clean answer wins the card.\n\nTap to see the answer, tap again for the next one.',
  dmg: 'Three names. You date one, marry one, ghost one. Out loud, and you have to defend it.\n\nNo skipping. Then the next person gets a new three.',
  spin: 'Tap Spin. The phone picks two people and what they have to do.\n\nEither of you can pass, no questions asked. Only do what you are both down for.',
  hottakes: 'Read the take out loud. On three, everyone goes thumbs up or thumbs down.\n\nWhoever is outnumbered has to explain themselves.',
});

// ---------- Dirty Minds ----------
route(/^play\/party\/dirtyminds$/, guard(() => {
  const body = h('div'); const next = decks(A.DIRTY_MINDS, 'dirtyminds');
  const draw = () => { const [clue, ans] = next(); haptic(8);
    const show = () => { haptic(10); body.replaceChildren(h('div', { class: 'stack fade-in' }, h('button', { class: 'reveal', onclick: draw }, h('div', { class: 'k' }, 'The answer'), big(ans), h('div', { class: 'sub' }, clue), h('div', { class: 'sub' }, 'Tap for the next clue')))); };
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('button', { class: 'reveal', onclick: show }, h('div', { class: 'k' }, 'Dirty Minds'), big(clue), h('div', { class: 'sub' }, 'Tap to see the answer')))); };
  draw();
  return gpage('dirtyminds', body, depthCard(draw));
}));

// ---------- Date, Marry, Ghost ----------
route(/^play\/party\/dmg$/, guard(() => {
  const body = h('div'); const next = decks(A.DMG, 'dmg'); let turn = 0;
  const draw = () => { const P = S.party.players || []; const who = P.length ? P[turn++ % P.length] : null; haptic(8);
    const three = [next(), next(), next()];
    body.replaceChildren(h('div', { class: 'stack fade-in' },
      h('div', { class: 'reveal' }, h('div', { class: 'k' }, who ? who + ', pick one of each' : 'Pick one of each'), h('div', { class: 'stack', style: { gap: '10px', width: '100%' } }, three.map((n) => h('div', { class: 'w', style: { fontSize: 'clamp(19px,5vw,26px)' } }, n))), h('div', { class: 'sub' }, A.DMG_VERBS.join(', '))),
      h('button', { class: 'btn primary block', onclick: draw }, 'Next three'))); };
  draw();
  return gpage('dmg', body, depthCard(draw));
}));

// ---------- Spin the Bottle ----------
route(/^play\/party\/spin$/, guard(() => {
  const body = h('div'); const next = decks(A.SPIN, 'spin'); let players = [], timer;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fill = (t, a, b) => t.replaceAll('{a}', a).replaceAll('{b}', b);
  const result = (a, b) => { haptic(20); body.replaceChildren(h('div', { class: 'stack fade-in' },
    h('div', { class: 'reveal' }, h('div', { class: 'k' }, a + ' and ' + b), big(fill(next(), a, b)), h('div', { class: 'sub' }, A.SPIN_NOTE)),
    h('div', { class: 'row2' }, h('button', { class: 'btn block', onclick: spin }, 'Pass'), h('button', { class: 'btn accent block', onclick: spin }, 'Spin again')))); };
  function spin() { clearInterval(timer); const [a, b] = shuffle(players); const name = h('div', { class: 'w' }, '');
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal', 'aria-live': 'polite' }, h('div', { class: 'k' }, 'Spinning'), name)));
    if (still) return result(a, b);
    let n = 0; timer = setInterval(() => { name.textContent = players[n++ % players.length]; haptic(4); if (n > 14) { clearInterval(timer); result(a, b); } }, 90); }
  playersSetup(body, { min: 3, startLabel: 'Spin', onStart: (P) => { players = P; spin(); } });
  return gpage('spin', body, depthCard(() => { if (players.length) spin(); }));
}));

// ---------- Hot Takes After Dark ----------
route(/^play\/party\/hottakes$/, guard(() => {
  const body = h('div'); const next = decks(A.HOT_TAKES, 'hottakes');
  const draw = () => { haptic(8); body.replaceChildren(h('div', { class: 'stack fade-in' },
    h('button', { class: 'reveal', onclick: draw }, h('div', { class: 'k' }, 'Hot take'), big(next()), h('div', { class: 'sub' }, 'Thumbs up or down on three. Outnumbered side explains.'), h('div', { class: 'sub' }, 'Tap for the next one')))); };
  draw();
  return gpage('hottakes', body, depthCard(draw));
}));
