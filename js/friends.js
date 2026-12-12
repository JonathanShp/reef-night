// Friends mode cards live in data-friends.js, keyed by the deck they belong to. They are added to those decks
// here, marked "~", so every game's own filter (okCard in core.js) shows them in Friends and 18+ mode only.
import * as F from './data-friends.js';
import * as TALK from './data-talk.js';
import * as P2 from './data-party2.js';
import * as PARTY from './data-party.js';
import * as HM from './data-hotmic.js';

const decks = { ...TALK, ...P2, ...PARTY, ...HM };
const add = (to, from) => {
  if (Array.isArray(from)) to.push(...from.map((x) => Array.isArray(x) ? ['~' + x[0], x[1]] : '~' + x));
  else for (const k in from) add(to[k], from[k]);
};
for (const k in F) add(decks[k], F[k]);
