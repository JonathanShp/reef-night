// Animated "How to play" demos: a few auto-advancing scenes, then the written steps.
import { h, icon, S, save, sheet, inkOn } from './core.js';

// tiny visual vocabulary for scenes
const ph = (text, style) => h('div', { class: 'ph', style }, text);
const avs = (names, hl = -1) => h('div', { class: 'row' }, names.map((n, i) => h('div', { class: 'av' + (i === hl || (Array.isArray(hl) && hl.includes(i)) ? ' hl' : '') }, n)));
const bub = (...t) => h('div', { class: 'row' }, t.map((x, i) => h('div', { class: 'pop', style: { background: '#fff', color: '#14130F', padding: '8px 12px', borderRadius: '16px 16px 16px 4px', fontWeight: 800, fontSize: '14px', animationDelay: i * 0.35 + 's' } }, x)));
const big = (t, style) => h('b', { class: 'pop', style: { fontSize: '54px', ...style } }, t);
const ic = (n, cls = '') => h('div', { class: cls, style: { width: '72px', height: '72px', borderRadius: '22px', background: 'rgba(255,255,255,.2)', display: 'grid', placeItems: 'center' } }, icon(n, 'x'));
// text color follows the background so every tag passes 4.5:1
const tag = (t, bg = '#fff') => h('span', { style: { background: bg, color: inkOn(bg), padding: '6px 12px', borderRadius: '99px', fontWeight: 900, fontSize: '14px' } }, t);

export const DEMOS = {
  rewind: [
    [() => bub('spaghetti'), 'Say the secret word', 'Record it. The phone plays it backwards.'],
    [() => bub('ittehgaps'), 'Copy the backwards sound', 'Your friend hears only that and records a copy.'],
    [() => bub('spa…getty?'), 'Flip it and guess', 'The phone flips their copy. Guess it and you both score.'],
  ],
  sing: [
    [() => big('rain'), 'One word', 'Sing a line from any song with it in.'],
    [() => big('10'), 'Ten seconds', 'Sang it? One point.'],
    [() => avs(['A', 'B', 'C', 'D'], [1, 2, 3]), 'Missed? Steal it', 'First one else to sing it takes the point.'],
  ],
  giveaway: [
    [() => ph('YOU\'RE ALWAYS LATE', { fontSize: '14px' }), 'One trait', 'Prove it without saying it.'],
    [() => bub('my alarm has a snooze for my snooze'), 'Go around the room', 'Everyone gives one answer out loud.'],
    [() => avs(['A', 'B', 'C', 'D'], 2), 'Reader picks the best', 'One point. Next person reads.'],
  ],
  hotmic: [
    [() => avs(['A', 'B', 'C', 'D'], 0), 'One speaker at a time', 'Pass the phone. Tap to see your round.'],
    [() => h('div', { class: 'row' }, tag('One Minute'), tag('Expert', '#FF5A3C'), tag('Pitch', '#14130F'), tag('Twist', '#266BFF')), 'A random round', 'Talk nonstop, be an expert, pitch, or survive twists.'],
    [() => big('60'), 'Beat the clock', 'Twists pop up mid-speech. Work them in.'],
    [() => big('14'), 'Fingers up', 'Everyone else shows 1 to 5. Most points wins.'],
  ],
  quips: [
    [() => avs(['A', 'B', 'C', 'D'], [0, 1]), 'Two players, one prompt', 'Each types an answer in secret.'],
    [() => bub('a ship called Floaty', 'the SS Maybe'), 'Read them out', 'The phone reads both answers aloud.'],
    [() => avs(['A', 'B', 'C', 'D'], [2, 3]), 'The room votes', 'Hands up. Tap the winner for a point.'],
  ],
  puffer: [
    [() => ph('NAME A COUNTRY', { fontSize: '14px' }), 'Type it, pass it', 'Type an answer. The phone checks it and passes the puffer on.'],
    [() => big('?'), 'Hidden fuse', '10 to 30 seconds. It keeps burning while the puffer is passed.'],
    [() => h('div', { class: 'row' }, tag('Common +10'), tag('Rare +60', '#F2B705')), 'Rare answers pay more', 'Fill your meter to 100 for an extra heart.'],
    [() => big('1'), 'Last one floating wins', 'Pops on you? Lose a heart.'],
  ],
  trivia: [
    [() => h('div', { class: 'row' }, tag('Team 1'), tag('Team 2', '#266BFF', '#fff')), 'Teams', 'Two to four teams.'],
    [() => bub('the Pacific!'), 'Answer out loud', 'Agree on one answer per team.'],
    [() => big('10'), 'First to 10', 'Tap Reveal, then tap who got it.'],
  ],
  nhie: [
    [() => big('5'), 'Five fingers up', 'Everyone starts with five.'],
    [() => bub('…I have'), 'Done it? Finger down', 'Share the story if you want.'],
    [() => h('div', { class: 'row' }, tag('Light'), tag('Closer', '#FF5A3C', '#fff'), tag('Deep', '#14130F', '#fff')), 'Pick the depth', 'Anyone can pass.'],
  ],
  paranoia: [
    [() => avs(['A', 'B', 'C', 'D'], 0), 'Read it silently', 'Answer with just a name.'],
    [() => big('?'), 'Flip', 'Heads: everyone hears the question. Tails: secret forever.'],
  ],
  twotruths: [
    [() => h('div', { class: 'row' }, tag('True'), tag('True'), tag('Lie', '#FF5A3C', '#fff')), 'Three statements', 'Two true, one made up.'],
    [() => avs(['A', 'B', 'C', 'D'], [1, 2, 3]), 'Find the lie', 'One point for everyone you fool.'],
  ],
  hot: [
    [() => avs(['A', 'B', 'C', 'D'], 0), 'One person in the Hot Seat', 'Whoever holds the phone reads the question out loud.'],
    [() => bub('honestly…'), 'Answer for real', 'Everyone else listens. No judging, one follow-up allowed.'],
    [() => h('div', { class: 'row' }, tag('Light'), tag('Closer', '#FF5A3C', '#fff'), tag('Deep', '#14130F', '#fff')), 'Pick the depth', 'Light for strangers, Deep for real talk. Anyone can pass.'],
  ],
  race: [
    [() => ph('SUNBURN', { fontSize: '16px' }), 'Explain the word', 'Don\'t say it, or any part of it.'],
    [() => h('div', { class: 'row' }, tag('Got it +1', '#1FCB6E', '#fff'), tag('Skip −1', '#FF5A3C', '#fff')), '60 seconds', 'Every word your team gets moves you one step.'],
    [() => bub('ME!', 'no, me!'), 'Last word is open', 'When time runs out, any team can steal it.'],
    [() => big('Finish'), 'First to the finish wins', 'Choose a short, normal or long board.'],
  ],
  opoly: [
    [() => h('div', { class: 'row' }, tag('2'), tag('+'), tag('4'), tag('= 6', '#1FCB6E', '#fff')), 'Roll and move', 'Go around the seaside town. Passing Town Dock pays $150.'],
    [() => h('div', { class: 'row' }, tag('Buy $120', '#14130F', '#fff'), tag('Pass')), 'Buy what you land on', 'Or pass. Owners collect rent from everyone else.'],
    [() => h('div', { class: 'row' }, tag('Full set', '#E0569B', '#fff'), tag('+ cabins', '#1FA85A', '#fff')), 'Own a whole group', 'Rent goes up by half, and you can build up to 3 cabins, then a resort.'],
    [() => big('$0'), 'Last one standing wins', 'Trade, mortgage and bankrupt your friends.'],
  ],
  over: [
    [() => big('6'), 'Roll a 6 to get out', 'Your four pawns start in your cabin. A 6 also rolls again.'],
    [() => h('div', { class: 'row' }, tag('Land on a friend', '#14130F', '#fff'), tag('Overboard!', '#FF5A3C', '#fff')), 'Knock them overboard', 'They go back to their cabin.'],
    [() => tag('Waterslide', '#0FB5BA', '#fff'), 'Ride the waterslides', 'Land at the top of a slide that is not yours and zoom down it.'],
    [() => big('4/4'), 'All four home wins', 'You need the exact roll to get into the home lane spots.'],
  ],
  mayday: [
    [() => h('div', { class: 'row' }, tag('Wave 7', '#0072B2', '#fff'), tag('Wave 2', '#0072B2', '#fff')), 'Match suit or number', 'Play one card on the pile. No match? Draw one.'],
    [() => h('div', { class: 'row' }, tag('Becalmed'), tag('Undertow'), tag('Big Wave +2'), tag('Tsunami +4', '#14130F', '#fff')), 'Action cards', 'Skip a friend, flip direction, or make them draw.'],
    [() => tag('RIP CURRENT', '#D55E00', '#fff'), 'Call Rip Current', 'Tap it before you play your second-to-last card, or draw 2.'],
    [() => big('0'), 'Empty your hand to win', 'Pass the phone between turns so nobody sees your cards.'],
  ],
  isle: [
    [() => h('div', { class: 'row' }, tag('Timber', '#2E8B57', '#fff'), tag('Clay', '#D0623F', '#fff'), tag('Wool', '#9AD16B'), tag('Grain', '#F2C14E'), tag('Stone', '#8C96A3', '#fff')), 'Five resources', 'Each island hex produces one.'],
    [() => big('8'), 'Roll the dice', 'Hexes with that number pay everyone with a town touching them.'],
    [() => h('div', { class: 'row' }, tag('Pier'), tag('Town'), tag('City')), 'Build and expand', 'Spend resources. Trade with friends or the bank.'],
    [() => big('10'), 'First to 10 points', 'Towns 1, cities 2, plus Longest Pier, Biggest Crew and treasure.'],
  ],
  imposter: [
    [() => avs(['A', 'B', 'C', 'D'], [0, 1, 3]), 'Everyone sees the word', 'Except one person: the Imposter. They only see the category.'],
    [() => ph('PIZZA', { fontSize: '18px' }), 'Pass, peek, hide', 'Each person looks at the phone alone, then passes it on.'],
    [() => bub('cheesy', 'round', 'um… hot?'), 'One clue each', 'Not too obvious, not too vague. Go around 2–3 times.'],
    [() => avs(['A', 'B', 'C', 'D'], 2), 'Vote out the faker', 'Caught? The Imposter gets one guess at the word to steal the win.'],
  ],
  forehead: [
    [() => h('div', { class: 'tilt' }, ph('PENGUIN', { fontSize: '16px' })), 'Phone on your forehead', 'Screen facing your friends. You can\'t see the word.'],
    [() => bub('black & white!', 'can\'t fly!', 'waddles'), 'Friends shout clues', 'Or act it out. Anything goes except saying the word.'],
    [() => h('div', { class: 'row' }, tag('Tilt down = Got it', '#1FCB6E', '#fff'), tag('Tilt up = Pass', '#FF5A3C', '#fff')), 'Tilt to answer', 'No tilt sensor? Tap the right side for got it, left side to pass.'],
    [() => big('60s'), 'Beat the high score', 'Most words in 60 seconds wins. Pass the phone.'],
  ],
  wave: [
    [() => h('div', { class: 'row' }, tag('COLD'), h('div', { style: { width: '80px', height: '6px', borderRadius: '9px', background: '#fff' } }), tag('HOT')), 'A scale between two extremes', 'A hidden target sits somewhere on it.'],
    [() => ph('Target: ¾ of the way to HOT', { fontSize: '12px' }), 'The Psychic peeks', 'Only they see where the target is.'],
    [() => bub('"Soup"'), 'One clue', 'They say one thing that sits at that spot on the scale.'],
    [() => big('+4'), 'Move the needle', 'Their team drags the needle. Bullseye 4, close 3, near 2. First to 10.'],
  ],
  taboo: [
    [() => ph(h('div', null, h('div', { style: { fontSize: '17px' } }, 'PIZZA'), h('div', { style: { fontSize: '11px', color: '#FF5A3C', marginTop: '6px', lineHeight: 1.3 } }, 'cheese · slice · Italy · pepperoni'))), 'Describe the word', 'Get your team to say the big word.'],
    [() => ic('x'), 'Never say the red words', 'Or any part of them. No rhymes, no "sounds like".'],
    [() => tag('BUZZ!', '#FF5A3C', '#fff'), 'The other team watches', 'They tap Buzz if a forbidden word slips out.'],
    [() => h('div', { class: 'row' }, tag('Correct +1', '#1FCB6E', '#fff'), tag('Buzz −1', '#FF5A3C', '#fff'), tag('Skip 0')), 'Score as many as you can', 'Teams take turns against the clock.'],
  ],
  fishbowl: [
    [() => h('div', { class: 'row' }, ['Beyoncé', 'Shrek', 'Mr. Cohen'].map((x) => tag(x))), 'Everyone writes 3 names', 'Famous people, characters, people you all know.'],
    [() => h('div', null, big('1'), h('div', { class: 'cap' }, 'Describe with any words')), 'Round 1', ''],
    [() => h('div', null, big('2'), h('div', { class: 'cap' }, 'ONE word only')), 'Round 2', ''],
    [() => h('div', null, big('3'), h('div', { class: 'cap' }, 'Act it out, no sounds')), 'Round 3', 'Same names all game, so remember the clues from earlier rounds.'],
  ],
  spymaster: [
    [() => h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(5,18px)', gap: '4px' } }, [...Array(25)].map((_, i) => h('i', { style: { width: '18px', height: '18px', borderRadius: '4px', background: [3, 7, 11, 18].includes(i) ? '#FF5A3C' : [1, 9, 15].includes(i) ? '#266BFF' : i === 22 ? '#14130F' : '#fff' } }))), '25 words, two teams', 'Each team has a Spymaster.'],
    [() => ph('THE KEY'), 'Spymasters see the key', 'Which words belong to which team, and where the bomb is.'],
    [() => bub('"Ocean, 2"'), 'One word + a number', 'The number says how many words it links.'],
    [() => tag('BOMB = instant loss', '#14130F', '#fff'), 'Guess carefully', 'Wrong color ends your turn. The bomb ends the game.'],
  ],
  draw: [
    [() => ph('a cat surfing'), 'Get a prompt and draw it', ''],
    [() => ph(icon('pen')), 'Next player sees only the drawing', 'They write what they think it is.'],
    [() => ph('a dog skiing?'), 'Next player draws the guess', 'And so on around the group.'],
    [() => big('?!'), 'Watch it fall apart', 'At the end you see how the prompt changed. Bad drawers are the best.'],
  ],
  bluff: [
    [() => ph('SNOLLY­GOSTER', { fontSize: '12px' }), 'A real weird word', 'Nobody knows what it means. Probably.'],
    [() => bub('"a small snow lizard"'), 'Write a fake meaning', 'Make it sound like a real dictionary.'],
    [() => h('div', { class: 'row' }, tag('A'), tag('B'), tag('C'), tag('D')), 'Mixed with the real one', 'Someone reads them all out loud.'],
    [() => h('div', { class: 'row' }, tag('Pick real +2', '#1FCB6E', '#fff'), tag('Fool someone +1', '#266BFF', '#fff')), 'Vote secretly', ''],
  ],
  herd: [
    [() => ph('Name a pizza topping', { fontSize: '13px' }), 'One question', ''],
    [() => avs(['Ham', 'Chz', 'Chz', 'Egg']), 'Everyone answers secretly', ''],
    [() => avs(['Ham', 'Chz', 'Chz', 'Egg'], [1, 2]), 'Match the majority', 'You only score if you said the most popular answer. First to 8.'],
  ],
  mafia: [
    [() => ic('moon'), 'Secret roles', 'Mafia, Doctor, Detective and Villagers.'],
    [() => bub('Mafia, wake up…'), 'The phone runs the night', 'Eyes closed. When your role is called, take the phone and tap your target.'],
    [() => avs(['A', 'B', 'C', 'D', 'E'], 3), 'Day: argue and vote', 'Vote someone out. Village wins when the Mafia is gone.'],
  ],
  cats: [
    [() => big('B'), 'A random letter', ''],
    [() => h('div', { class: 'row' }, ['Food', 'Animal', 'Country', 'Movie'].map((x) => tag(x))), '10 categories, 2 minutes', 'Write an answer for each that starts with the letter.'],
    [() => h('div', { class: 'row' }, tag('Banana', '#1FCB6E', '#fff'), tag('Bear', '#FF5A3C', '#fff')), 'Only unique answers score', 'If someone else wrote it too, nobody gets the point.'],
  ],
  mlt: [
    [() => ph('Most likely to miss the boat', { fontSize: '12px' }), 'Read the prompt', ''],
    [() => big('3·2·1'), 'Count down', ''],
    [() => avs(['A', 'B', 'C', 'D'], 1), 'Everyone points', 'Most fingers explains themselves.'],
  ],
  wyr: [
    [() => h('div', { class: 'row' }, tag('Fly', '#266BFF', '#fff'), tag('or'), tag('Be invisible', '#FF5A3C', '#fff')), 'Two options', ''],
    [() => avs(['A', 'B', 'C', 'D'], [0, 1]), 'Pick a side', ''],
    [() => big('20s'), 'Defend it', 'One person per side argues. The other side can switch.'],
  ],
  tod: [
    [() => h('div', { class: 'row' }, tag('Truth', '#266BFF', '#fff'), tag('Dare', '#FF5A3C', '#fff')), 'Pick one', ''],
    [() => ph('Show your last photo', { fontSize: '12px' }), 'Do it', ''],
    [() => tag('1 pass per game'), 'Pass once', 'Nobody has to do anything they\'re not comfortable with.'],
  ],
};

export function howTo(id, { color = '#14130F', title, rules, onDone } = {}) {
  const scenes = DEMOS[id] || [];
  const ink = inkOn(color);
  // The demo is a button: tap for the next step. It plays through once, and not at all with Reduce Motion.
  const stage = h('button', { class: 'stage-demo', 'aria-label': 'Next step', style: { '--c': color, '--c-ink': ink } });
  const dots = h('div', { class: 'dots', 'aria-hidden': 'true' }, scenes.map(() => h('i')));
  let i = -1, iv;
  const els = scenes.map(([v, t, c]) => h('div', { class: 'scene', 'aria-hidden': 'true' }, v(), h('b', { style: { fontSize: '22px' } }, t), c ? h('div', { class: 'cap' }, c) : null));
  const live = h('div', { class: 'sr', 'aria-live': 'polite' });
  stage.append(...els);
  const show = (n) => { els.forEach((e, k) => { e.classList.toggle('on', k === n); e.classList.toggle('out', k < n); e.setAttribute('aria-hidden', String(k !== n)); }); [...dots.children].forEach((d, k) => d.classList.toggle('on', k === n)); const [, t, c] = scenes[n] || []; live.textContent = (t || '') + (c ? '. ' + c : ''); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const next = () => { i = (i + 1) % els.length; show(i); if (i === els.length - 1) clearInterval(iv); };
  const auto = () => { clearInterval(iv); if (!still && i < els.length - 1) iv = setInterval(next, 3200); };
  stage.onclick = () => { clearInterval(iv); next(); };
  if (els.length) { next(); auto(); }
  const steps = String(rules || '').split(/\n\n+/).filter(Boolean);
  const body = h('div', { class: 'howto', style: { '--c': color, '--c-ink': ink } }, els.length ? [stage, dots, live] : null,
    h('div', { class: 'card stack' }, steps.map((s, k) => h('div', { class: 'step' }, h('div', { class: 'no', 'aria-hidden': 'true' }, String(k + 1)), h('p', { style: { whiteSpace: 'pre-line' } }, s)))),
    h('button', { class: 'btn primary block', onclick: () => close() }, 'Got it, let\'s play'));
  const close = sheet(title || 'How to play', body, { onClose: () => { clearInterval(iv); onDone?.(); } });
  S.seen = S.seen || {}; if (!S.seen[id]) { S.seen[id] = 1; save(); }
}
export const firstTime = (id) => !(S.seen && S.seen[id]);
