// About and legal: safety notes, privacy policy, terms, credits and licenses.
// Wording follows the research in the owner's notes (legal-research.md, 2026-12-11). Not legal advice:
// have a lawyer review this before charging money or submitting to an app store.
import { h, route, page, sec, group, row } from './core.js';
import { APP } from './brand.js';

const UPDATED = 'December 11, 2026';
const p = (...t) => h('p', null, ...t);
const card = (...kids) => h('div', { class: 'card legal' }, ...kids);

export const SAFETY = [
  'Everything is optional. Anyone can skip any prompt, dare or question, no reason needed.',
  'Play safe: don\'t do anything that could hurt you, someone else or anything that isn\'t yours, and respect people who aren\'t playing.',
  '18+ mode is for adults only. If you drink, drink responsibly, only if you are of legal drinking age, and never drive after drinking. Nothing in this app asks you to drink.',
];

route(/^about$/, () => page({ title: 'About and legal', back: 'settings' },
  card(h('b', null, APP.name), p('Party games for one phone. Free, works offline, no account.'), p(h('span', { class: 'small muted' }, '© 2026 ' + APP.name + '. All rights reserved.'))),
  sec('Read'),
  group(
    row({ icon: 'heart', tone: 'c', title: 'Play safe', sub: 'Everything is optional', onclick: () => location.hash = '#/about/safety' }),
    row({ icon: 'eye', tone: 'b', title: 'Privacy policy', sub: 'Nothing leaves your phone', onclick: () => location.hash = '#/about/privacy' }),
    row({ icon: 'book', tone: 'k', title: 'Terms of use', sub: 'The short version of the rules', onclick: () => location.hash = '#/about/terms' }),
    row({ icon: 'note', tone: 'g', title: 'Credits and licenses', sub: 'Fonts, sounds and voice', onclick: () => location.hash = '#/about/credits' }),
  ),
));

route(/^about\/safety$/, () => page({ title: 'Play safe', back: 'about' },
  card(...SAFETY.map((t) => p(t)), p('You play at your own risk. ' + APP.name + ' is provided as is.'))));

route(/^about\/privacy$/, () => page({ title: 'Privacy policy', back: 'about' },
  card(
    p(h('b', null, 'Short version: '), APP.name + ' does not collect, store or share any personal information.'),
    p('Everything you type, like player names, friend groups, favorites and settings, is saved only on this device, in your browser\'s local storage. It is never sent to us or anyone else. You can delete it any time with Settings, Reset everything, or by clearing this site\'s data in your browser.'),
    p('There are no accounts, no analytics, no ads, no cookies and no tracking.'),
    p('The app is hosted on a web host (currently GitHub Pages). Like any website host, it may log technical data such as IP addresses for security, under its own privacy policy. We do not receive or use that data.'),
    p(APP.name + ' is not directed to children under 13, and it does not collect information from anyone, of any age.'),
    p('If this policy changes, the new version will appear here with a new date.'),
    p(h('span', { class: 'small muted' }, 'Last updated ' + UPDATED + '.')))));

route(/^about\/terms$/, () => page({ title: 'Terms of use', back: 'about' },
  card(
    p('By using ' + APP.name + ' you agree to these terms.'),
    p(h('b', null, 'Use. '), 'You may use the app for free, for personal, non-commercial fun. Please don\'t copy, resell or republish its content.'),
    p(h('b', null, 'Entertainment only. '), 'The games, prompts and trivia are for fun. Trivia answers are checked with care but may contain mistakes.'),
    p(h('b', null, 'Your choices. '), 'Everything in the app is optional. Skip anything you don\'t want to do. Don\'t do anything unsafe, illegal or unkind, and respect people who aren\'t playing.'),
    p(h('b', null, '18+ mode. '), 'Off by default and for adults only. Turn it on only when everyone playing is 18 or older. It adds sexual and flirty content. Every dare involving another person is only if they agree, and anyone can pass. If you drink, drink responsibly and only if you are of legal drinking age.'),
    p(h('b', null, 'No warranty. '), 'The app is provided as is, without warranties of any kind. To the fullest extent the law allows, we are not liable for any loss, injury or damage that comes from using it.'),
    p(h('b', null, 'Names. '), APP.name + ' is an independent app. It is not affiliated with, sponsored or endorsed by any other game publisher. Names of real people, characters, brands and other games that appear as words to guess or trivia answers belong to their owners and are used only to describe them. Our games use classic party-game ideas with original names, rules text, cards and artwork.'),
    p(h('b', null, 'Law. '), 'These terms are governed by the laws of the State of Florida, USA.'),
    p(h('span', { class: 'small muted' }, 'Last updated ' + UPDATED + '.')))));

route(/^about\/credits$/, () => {
  const ofl = h('pre', { class: 'ofl' }, 'Loading…');
  fetch('fonts/OFL.txt').then((r) => r.text()).then((t) => { ofl.textContent = t; }).catch(() => { ofl.textContent = 'Inter Tight is licensed under the SIL Open Font License 1.1: https://openfontlicense.org'; });
  return page({ title: 'Credits and licenses', back: 'about' },
    card(
      p(h('b', null, 'Font: '), 'Inter Tight, Copyright 2022 The Inter Project Authors (github.com/rsms/inter-tight), SIL Open Font License 1.1. Full license below.'),
      p(h('b', null, 'Sound effects: '), 'Interface Sounds by Kenney (kenney.nl), CC0 1.0 public domain.'),
      p(h('b', null, 'Mafia narrator: '), 'recorded with the Kokoro-82M text-to-speech model by hexgrad, Apache License 2.0.'),
      p(h('b', null, 'Everything else: '), 'games, cards, prompts, icons and code by ' + APP.name + '.')),
    sec('SIL Open Font License 1.1'), h('div', { class: 'card' }, ofl));
});
