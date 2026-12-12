import { sfx, say, enVoices } from './core.js';
import { h, icon, S, mode, seg, save, wipe, cardsSeen, forgetCards, route, render, page, row, group, sec, sheet, toast, go, confirmSheet, activeGroup, useGroup, newGroup, deleteGroup, switchRow, nameInput, nameChip } from './core.js';
import './friends.js';
import './play.js';
import './adult.js';
import './hotmic.js';
import './viral.js';
import './legal.js';
import './boardgames.js';
import './home.js';
import { startWater } from './water.js';
import { APP } from './brand.js';

startWater();
// soft tap sound on anything pressable
document.addEventListener('click', (e) => { const b = e.target.closest?.('button, a[href], [role=button]'); if (b && !b.disabled && !b.closest('.board, .opboard, .isboard')) sfx.tap(); }, true);

// Old Starboard links (#/play, #/play/party, #/play/board) land on the home screen.
// replace, not go(): the old entry must not stay in history or Back would bounce straight back to home.
route(/^(today|play|play\/party|play\/board)$/, () => { setTimeout(() => location.replace('#/home'), 0); return h('div'); });

// ---------- friend groups ----------
export function groupsSheet(onDone) {
  const body = h('div', { class: 'stack' });
  const draw = () => body.replaceChildren(
    S.groups.length ? h('div', { class: 'group' }, S.groups.map((g) => h('div', { class: 'rowi' },
      h('button', { class: 'check' + (g.id === S.group ? ' on' : ''), 'aria-label': 'Use ' + g.name, 'aria-pressed': String(g.id === S.group), onclick: () => { useGroup(g.id); draw(); } }, g.id === S.group ? icon('check') : null),
      h('button', { class: 't', style: { textAlign: 'left' }, onclick: () => { useGroup(g.id); draw(); } }, h('b', null, g.name), h('span', null, g.players.length ? g.players.join(', ') : 'No names yet')),
      h('button', { class: 'iconbtn', 'aria-label': 'Edit ' + g.name, onclick: () => editGroup(g, draw) }, icon('edit'))))) : h('p', { class: 'muted center', style: { margin: '4px 0' } }, 'Save the people you play with. Every game fills in their names.'),
    h('button', { class: 'btn primary block', onclick: () => editGroup(null, draw) }, icon('plus'), 'New group'));
  draw();
  sheet('Friend groups', body, { onClose: onDone || render });
}
function editGroup(g, redraw) {
  const isNew = !g; g = g ? { ...g, players: [...g.players] } : { name: '', players: [] };
  const name = h('input', { id: 'grp-name', placeholder: 'Family, Roommates…', value: g.name, autocapitalize: 'words' });
  const inp = nameInput('Add a name'); inp.id = 'grp-add';
  const chips = h('div', { class: 'flex wrap' });
  // Names only leave the group when Save is tapped, so removing one here needs no undo.
  const drawChips = () => chips.replaceChildren(g.players.map((p) => nameChip(p, () => { g.players = g.players.filter((x) => x !== p); drawChips(); })));
  const add = () => { const n = inp.value.trim(); if (n && !g.players.includes(n)) g.players.push(n); inp.value = ''; drawChips(); inp.focus(); };
  inp.onkeydown = (e) => { if (e.key === 'Enter') add(); };
  drawChips();
  let saved = false;
  const close = sheet(isNew ? 'New group' : 'Edit group', h('div', { class: 'stack' }, h('label', { class: 'flabel', htmlFor: 'grp-name' }, 'Group name'), name, h('label', { class: 'flabel', htmlFor: 'grp-add' }, 'Names'), h('div', { class: 'flex' }, inp, h('button', { class: 'btn primary sm', onclick: add }, 'Add')), chips,
    h('button', { class: 'btn accent block', onclick: () => {
      if (saved) return; saved = true; // a fast double tap must not save the group twice
      if (inp.value.trim()) add();
      const nm = name.value.trim() || 'My group';
      if (isNew) newGroup(nm, g.players); else { const real = S.groups.find((x) => x.id === g.id); if (real) { real.name = nm; real.players.splice(0, Infinity, ...g.players); save(); } }
      close(); redraw?.();
    } }, 'Save'),
    isNew ? null : h('button', { class: 'btn ghost block del', onclick: async () => { close(); if (await confirmSheet('Delete ' + g.name + '?', 'The group and its names are removed from this phone.')) { deleteGroup(g.id); redraw?.(); } } }, 'Delete group')));
  setTimeout(() => (isNew ? name : inp).focus(), 300);
}

// ---------- settings ----------
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
route(/^settings$/, () => page({ title: 'Settings', back: 'home' },
  sec('Content'),
  h('div', { class: 'card stack' },
    (() => {
      const NOTE = { family: 'Clean and warm. Works for any group, kids and grandparents included.', friends: 'Adds funny cards to every game: roasts, dumb dares, embarrassing stories. Still clean: no hookups, no drinking.', adult: 'Adds the Friends cards plus flirty and dirty ones, and four 18+ games. Only when everyone playing is 18 or older.' };
      const note = h('p', { class: 'small muted', style: { margin: 0 } }, NOTE[mode()]);
      const pick = async (v) => {
        if (v === 'adult' && S.adult !== true && !(await confirmSheet('Turn on 18+?', 'Adds flirty and dirty prompts to every game, a spicier side to Light, Closer and Deep, and four 18+ games. Only turn this on when everyone playing is 18 or older. If you drink, drink responsibly and only if you are of legal drinking age. Nothing in the app asks you to drink.', 'Turn on', false))) return render();
        S.adult = v === 'adult'; S.friends = v !== 'family'; save(); note.textContent = NOTE[v]; toast({ family: 'Family mode', friends: 'Friends mode', adult: '18+ mode on' }[v]);
      };
      return h('div', { class: 'stack' }, h('b', null, 'Cards for'), seg([['family', 'Family'], ['friends', 'Friends'], ['adult', '18+']], mode(), pick, 'Cards for'), note);
    })()),
  sec('Cards'),
  (() => { const note = h('p', { class: 'small muted', style: { margin: 0 } }); const draw = () => { note.textContent = 'Reef Night remembers every card you have seen on this phone, ' + cardsSeen().toLocaleString() + ' so far, and saves them for last until a deck has been played through.'; }; draw();
    return h('div', { class: 'card stack' }, note, h('button', { class: 'btn block', onclick: async () => { if (await confirmSheet('Forget seen cards?', 'Every card can come up again, including ones you just played.', 'Forget', false)) { forgetCards(); draw(); toast('Seen cards forgotten'); } } }, 'Forget seen cards')); })(),
  sec('Friend groups'),
  group(row({ icon: 'users', tone: 'b', title: activeGroup()?.name || 'No group yet', sub: activeGroup() ? activeGroup().players.length + ' players' : 'Type your group once, every game uses the names', onclick: () => groupsSheet() })),
  sec('Sound'),
  h('div', { class: 'card stack' }, switchRow('Sound effects', S.sound !== false, (v) => { S.sound = v; save(); if (v) sfx.ok(); }),
    h('label', { class: 'flabel', htmlFor: 'voice-sel', style: { margin: '4px 0 0' } }, 'Voice for typed text'), (() => { const sel = h('select', { id: 'voice-sel', onchange: () => { S.voice = sel.value; save(); say('This is how typed answers will sound.'); } }); const fill = () => { const vs = enVoices(); sel.replaceChildren(h('option', { value: '' }, 'Phone default'), ...vs.map((v) => h('option', { value: v.name, selected: v.name === S.voice }, v.name + (v.localService ? '' : ' (online)')))); }; fill(); speechSynthesis?.addEventListener?.('voiceschanged', fill); return sel; })(),
    h('p', { class: 'small muted', style: { margin: 0 } }, 'The Mafia narrator is pre-recorded and works offline. This voice only reads text you type, like Punchlines answers.')),
  // Install steps only when it is not already on the home screen; iPhone gets only the Safari steps.
  installed() ? null : [sec('Install'),
    h('div', { class: 'card small muted' }, isIOS ? h('p', { style: { marginTop: 0 } }, 'In Safari, tap the Share button, then Add to Home Screen.') : [h('p', { style: { marginTop: 0 } }, h('b', null, 'iPhone: '), 'Safari, Share button, Add to Home Screen.'), h('p', null, h('b', null, 'Android: '), 'Chrome menu, Add to Home screen, Install.')], h('p', { style: { marginBottom: 0 } }, 'Open it once while online and it works offline after that.'))],
  sec('About'),
  group(row({ icon: 'book', tone: 'n', title: 'About and legal', sub: 'Play safe, privacy, terms, credits', onclick: () => go('about') })),
  sec('Data'),
  group(row({ icon: 'trash', tone: 'c', title: 'Reset everything', sub: 'Deletes groups, favorites and settings on this phone', onclick: async () => { if (await confirmSheet('Reset everything?', 'Groups, favorites, recents and settings on this phone will be erased. This cannot be undone.', 'Reset')) { wipe(); location.reload(); } } })),
  h('p', { class: 'small muted center', style: { marginTop: 24 } }, APP.name + ' · Not affiliated with any other game publisher'),
));

render();

if ('serviceWorker' in navigator && location.protocol !== 'file:' && location.hostname !== 'localhost') {
  const had = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => { });
}
