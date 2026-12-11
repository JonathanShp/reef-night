// Home screen ("Crew" layout): the group's names are the top of the screen, then the games that fit them.
import { h, icon, S, route, go, sheet, activeGroup, haptic, sfx, toast } from './core.js';
import { shown, game, players, playersLabel, fits, isFav, toggleFav, randomGame } from './games.js';
import { APP } from './brand.js';
import { groupsSheet } from './app.js';

const n = () => activeGroup()?.players.length || 0;

// ---- pieces ----
const top = () => h('div', { class: 'top' }, h('h1', { class: 'mark' }, h('img', { src: 'icons/icon-192.png', alt: '', class: 'logo' }), APP.name),
  h('div', { class: 'acts' }, h('button', { onclick: openSearch, 'aria-label': 'Search games' }, icon('search')), h('a', { href: '#/settings', 'aria-label': 'Settings' }, icon('gear'))));
// A game tile: the whole tile is the link; the star on top of it is its own button (a favorite sorts first).
const star = (g) => { const b = h('button', { class: 'star', 'aria-label': 'Favorite ' + g.name, 'aria-pressed': String(isFav(g.id)), onclick: () => { const on = toggleFav(g.id); haptic(8); b.setAttribute('aria-pressed', String(on)); b.replaceChildren(icon(on ? 'starOn' : 'star')); toast(on ? g.name + ' added to favorites' : g.name + ' removed from favorites'); } }, icon(isFav(g.id) ? 'starOn' : 'star')); return b; };
const tile = (g, other) => h('div', { class: 't c-' + g.color },
  h('div', { class: 'ic' }, icon(g.icon)),
  h('a', { class: 'tl', href: '#/' + g.href }, h('b', null, g.name), h('span', { class: 'gd' }, g.short), h('span', { class: 'gp' }, other ? playersLabel(g) : players(g))),
  star(g));
const mini = (g) => h('a', { class: 'mt', href: '#/' + g.href }, h('div', { class: 'gi c-' + g.color }, icon(g.icon)), h('b', null, g.name));
const shelf = (ids) => h('div', { class: 'shelf', 'data-noswipe': '' }, ids.map(game).filter((g) => g && (!g.adult || S.adult === true)).map(mini));
const randomBtn = (cls = 'btn primary') => h('button', { class: cls, onclick: () => spin() }, icon('shuffle'), n() ? 'Random for ' + n() : 'Random game');
// Only picks a game that fits the group; with too few (or too many) players there is nothing to pick.
function spin() {
  const k = n(), g = randomGame(k);
  if (!g) { haptic(20); return toast(k < 2 ? 'Add more players: most games need 3+' : 'No game fits ' + k + ' players'); }
  haptic(12); sfx.select(); go(g.href);
}

function home() {
  const g = activeGroup(); const k = n();
  const crew = h('div', { class: 'crew' },
    h('div', { class: 'k' }, 'Playing tonight'),
    g ? h('div', { class: 'names' }, g.players.map((p) => h('span', null, p))) : h('div', { class: 'big' }, 'Who is playing?'),
    h('div', { class: 'flex', style: { gap: 8, marginTop: 14 } },
      h('button', { class: 'btn sm', 'aria-label': g ? 'Edit group ' + g.name : null, onclick: () => groupsSheet() }, icon(g ? 'edit' : 'plus'), g ? g.name : 'Add names'),
      randomBtn('btn sm accent')));
  const all = shown(), grown = all.filter((x) => x.adult), fit = all.filter((x) => !x.adult && fits(x, k)), rest = all.filter((x) => !x.adult && !fits(x, k));
  const rec = S.recent.filter((id) => all.some((g) => g.id === id));
  const favFirst = (a) => [...a.filter((x) => isFav(x.id)), ...a.filter((x) => !isFav(x.id))];
  return h('div', { class: 'fade-in' }, top(), crew,
    rec.length ? [h('div', { class: 'sec' }, h('span', null, 'Play again')), shelf(rec.slice(0, 6))] : null,
    grown.length ? [h('div', { class: 'sec' }, h('span', null, '18+ games')), h('div', { class: 'bento even' }, favFirst(grown).map((x) => tile(x, k && !fits(x, k))))] : null,
    h('div', { class: 'sec' }, h('span', null, k ? fit.length + ' games for ' + k + ' players' : 'All games')),
    fit.length ? h('div', { class: 'bento even' }, favFirst(fit).map((x) => tile(x))) : null,
    rest.length ? [h('div', { class: 'sec' }, h('span', null, 'Not for ' + k + ' players')), h('div', { class: 'bento even dimmed' }, rest.map((x) => tile(x, true)))] : null,
  );
}

route(/^home$/, home);

// ---- search ----
// Numbers filter by player count, words by name, description and tags; "2 teams" needs both.
export function openSearch() {
  const inp = h('input', { placeholder: 'Search games', 'aria-label': 'Search games', type: 'search' });
  const res = h('div', { class: 'group plain' });
  const draw = () => {
    const parts = inp.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const nums = parts.filter((w) => /^\d+$/.test(w)).map(Number);
    const words = parts.filter((w) => !/^\d+$/.test(w) && !/^(players?|people|persons?)$/.test(w));
    const items = shown().filter((g) => {
      const text = (g.name + ' ' + g.desc + ' ' + g.tags + (g.teams ? ' teams' : '') + (g.board ? ' board' : '')).toLowerCase();
      return nums.every((k) => fits(g, k)) && words.every((w) => text.includes(w));
    });
    res.replaceChildren(items.length ? items.map((g) => h('a', { class: 'rowi', href: '#/' + g.href, onclick: () => close() }, h('div', { class: 'tile c-' + g.color }, icon(g.icon)), h('div', { class: 't' }, h('b', null, g.name), h('span', null, playersLabel(g)))))
      : h('div', { class: 'empty' }, 'No game matches'));
  };
  inp.oninput = draw; draw();
  const close = sheet('Search', h('div', { class: 'stack' }, inp, h('p', { class: 'small muted', style: { margin: '0 4px' } }, 'Type a name, a kind of game (drawing, teams, cards) or a number of players.'), res));
  setTimeout(() => inp.focus(), 280);
}
