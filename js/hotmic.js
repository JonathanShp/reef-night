import { h, S, save, route, seg, shuffle, haptic, beep, keepAwake, onLeave, timeUp, sfx, fresh } from './core.js';
import { gpage, playersSetup, RULES, setLive } from './play.js';
import * as HM from './data-hotmic.js';

// Hot Mic: a speaking party game. Each turn deals the speaker a random kind of round; the room scores with fingers.
// Formats borrow from known speaking games (BBC Radio 4's Just a Minute, improv "expert" scenes, PowerPoint Karaoke,
// Snake Oil style pitching), with our own name, rules and prompts.
const f = (a) => a.filter((x) => S.adult === true || !x.startsWith('!')).map((x) => x.replace(/^!/, ''));
const deck = {}; const take = (k) => { if (!deck[k]?.length) deck[k] = fresh('hotmic.' + k, f(HM[k])); return deck[k].pop(); };

const KINDS = {
  minute: { name: 'One Minute', secs: 60, how: 'Talk the whole minute. No long pauses, no repeating yourself, no wandering off. Anyone can tap Buzz.', deal: () => ({ big: take('MINUTE') }) },
  expert: { name: 'The Expert', secs: 45, how: 'Explain it with total confidence. After, the room asks you two questions.', deal: () => ({ pre: 'You are the world\'s leading expert on', big: take('EXPERT') }) },
  pitch: { name: 'The Pitch', secs: 30, how: 'Invent a product from the two words, name it, and sell it to the customer.', deal: () => { const a = take('PITCH_WORDS'), b = take('PITCH_WORDS'); return { pre: 'Sell it to ' + take('PITCH_BUYERS').replace(/^A /, 'a ').replace(/^An /, 'an '), big: a + ' + ' + b }; } },
  speech: { name: 'Plot Twist', secs: 40, how: 'Give the speech. Every 10 seconds a twist pops up. Work it in right away.', deal: () => ({ big: take('SPEECH'), twists: [take('TWISTS'), take('TWISTS'), take('TWISTS')] }) },
};
const ORDER = Object.keys(KINDS);

Object.assign(RULES, {
  hotmic: 'Pass the phone to the speaker. They get a random round:\n\nOne Minute: talk 60 seconds without stopping, repeating or going off topic. Anyone can tap Buzz.\nThe Expert: you are the world\'s top expert on something ridiculous. 45 seconds, then two questions from the room.\nThe Pitch: two random words become a product. Sell it in 30 seconds.\nPlot Twist: give a speech while the phone throws twists at you every 10 seconds.\n\nAfter each turn everyone else holds up 1 to 5 fingers. Add them up on the phone. Most points wins.',
});

route(/^play\/party\/hotmic$/, () => {
  const body = h('div'); let turns = S.party.hmTurns || 2, rec = S.party.hmRec === true;
  let P = [], queue = [], at = 0, score = {}, lastKind = '', timer = null, clips = [], stream = null, mr = null;
  const stopTimer = () => { clearInterval(timer); timer = null; keepAwake(false); };
  const stopRec = () => new Promise((done) => { if (!mr || mr.state === 'inactive') return done(null); mr.onstop = () => done(new Blob(mr.chunks, { type: mr.mimeType || 'audio/mp4' })); mr.stop(); });
  onLeave(() => { stopTimer(); try { mr?.stop(); } catch { } stream?.getTracks().forEach((t) => t.stop()); clips.forEach((c) => URL.revokeObjectURL(c.url)); });

  const settings = () => h('div', { class: 'card stack', style: { marginBottom: 16, padding: 14 } },
    h('b', null, 'Turns each'), seg([[1, '1'], [2, '2'], [3, '3']], turns, (v) => { turns = v; S.party.hmTurns = v; save(); }, 'Turns each'),
    h('b', null, 'Record for replay'), seg([[false, 'Off'], [true, 'On']], rec, (v) => { rec = v; S.party.hmRec = v; save(); }, 'Record for replay'),
    h('p', { class: 'small muted', style: { margin: 0 } }, 'Recording stays on this phone and is gone when you leave the game.'));
  const setup = () => { setLive(false); playersSetup(body, { min: 3, onStart: start }); body.prepend(settings()); };

  async function start(players) {
    P = players; score = Object.fromEntries(P.map((p) => [p, 0])); at = 0; clips = [];
    queue = Array.from({ length: turns }, () => shuffle(P)).flat();
    if (rec && !stream) { try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { rec = false; } }
    next();
  }
  function next() {
    if (at >= queue.length) return final();
    const who = queue[at]; let kind = ORDER[Math.floor(Math.random() * ORDER.length)];
    if (kind === lastKind) kind = ORDER[(ORDER.indexOf(kind) + 1 + Math.floor(Math.random() * (ORDER.length - 1))) % ORDER.length];
    lastKind = kind; const K = KINDS[kind], card = K.deal();
    body.replaceChildren(h('div', { class: 'stack fade-in' },
      h('button', { class: 'reveal light', onclick: () => reveal(who, K, card) }, h('div', { class: 'k' }, 'Pass the phone to'), h('div', { class: 'w' }, who), h('div', { class: 'muted' }, 'Turn ' + (at + 1) + ' of ' + queue.length + ' · tap to see your round'))));
  }
  function reveal(who, K, card) {
    haptic(10); sfx.card();
    body.replaceChildren(h('div', { class: 'stack fade-in' },
      h('div', { class: 'reveal' }, h('div', { class: 'k' }, K.name), card.pre ? h('div', { class: 'sub' }, card.pre) : null, h('div', { class: 'w', style: { fontSize: 'clamp(24px,7vw,38px)' } }, card.big), h('div', { class: 'sub' }, K.how)),
      h('button', { class: 'btn accent block', onclick: () => talk(who, K, card) }, 'Start ' + K.secs + ' seconds')));
  }
  function talk(who, K, card) {
    const end = Date.now() + K.secs * 1000; let buzz = 0, shown = 0;
    const clock = h('div', { class: 'timer-big', role: 'timer' }, String(K.secs));
    const twist = h('div', { class: 'w', 'aria-live': 'assertive', style: { fontSize: 'clamp(22px,6vw,32px)' } });
    const twistBox = card.twists ? h('div', { class: 'reveal coral', style: { minHeight: 'auto', padding: 20 } }, h('div', { class: 'k' }, 'Twist'), twist) : null;
    if (twistBox) twist.textContent = 'First twist in 10 seconds';
    const bz = h('span', null, '0');
    if (rec && stream) { try { mr = new MediaRecorder(stream); mr.chunks = []; mr.ondataavailable = (e) => e.data.size && mr.chunks.push(e.data); mr.start(); } catch { mr = null; } }
    keepAwake(true);
    const finish = async () => { if (!timer) return; stopTimer(); timeUp();
      const blob = await stopRec(); if (blob && blob.size) clips.push({ who, title: K.name + ': ' + card.big, url: URL.createObjectURL(blob) });
      if (K === KINDS.expert) return questions(who, buzz); scoreIt(who, buzz); };
    timer = setInterval(() => { const left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); clock.textContent = String(left);
      const el = K.secs - left; if (card.twists && shown < 3 && el >= (shown + 1) * 10) { twist.textContent = card.twists[shown++]; beep(660, .12); haptic([30, 40, 30]); }
      if (left <= 0) finish(); }, 200);
    body.replaceChildren(h('div', { class: 'stack fade-in' },
      h('div', { class: 'card center', style: { padding: 14 } }, h('div', { class: 'small dim' }, who + ' · ' + K.name), h('b', null, card.big)),
      clock, twistBox,
      h('div', { class: 'btnrow' }, K === KINDS.minute ? h('button', { class: 'btn', onclick: () => { buzz++; bz.textContent = String(buzz); haptic(40); beep(300, .12); } }, 'Buzz (', bz, ')') : null,
        h('button', { class: 'btn primary', onclick: finish }, 'Done'))));
  }
  function questions(who, buzz) {
    body.replaceChildren(h('div', { class: 'stack fade-in' }, h('div', { class: 'reveal light' }, h('div', { class: 'k' }, 'Press conference'), h('div', { class: 'w' }, 'Two questions for ' + who), h('div', { class: 'muted' }, 'Anyone can ask. The expert has to answer with a straight face.')),
      h('button', { class: 'btn accent block', onclick: () => scoreIt(who, buzz) }, 'Questions done')));
  }
  function scoreIt(who, buzz) {
    const voters = P.length - 1, max = voters * 5; let v = voters * 3;
    const num = h('div', { class: 'big-num center', 'aria-live': 'polite' }, String(v));
    const set = (d) => { v = Math.max(0, Math.min(max, v + d)); num.textContent = String(v); haptic(6); };
    body.replaceChildren(h('div', { class: 'stack fade-in' },
      h('div', { class: 'card center stack', style: { padding: 18 } }, h('b', null, 'How was ' + who + '?'), h('p', { class: 'small muted', style: { margin: 0 } }, 'Everyone else holds up 1 to 5 fingers. Add them up.' + (buzz ? ' ' + buzz + ' fair buzz' + (buzz > 1 ? 'es' : '') + ' cost a point each.' : '')),
        h('div', { class: 'flex', style: { justifyContent: 'center', gap: 16, alignItems: 'center' } }, h('button', { class: 'btn', 'aria-label': 'Minus one', onclick: () => set(-1) }, '−'), num, h('button', { class: 'btn', 'aria-label': 'Plus one', onclick: () => set(1) }, '+')),
        h('p', { class: 'small dim', style: { margin: 0 } }, 'Out of ' + max)),
      h('button', { class: 'btn accent block', onclick: () => { score[who] += Math.max(0, v - buzz); at++; sfx.ok(); board(); } }, 'Save score')));
  }
  const table = () => h('div', { class: 'card stack', style: { padding: 14 } }, Object.entries(score).sort((a, b) => b[1] - a[1]).map(([p, n], i) => h('div', { class: 'flex', style: { justifyContent: 'space-between' } }, h('span', null, (i + 1) + '. ' + p), h('b', null, String(n)))));
  function board() {
    if (at >= queue.length) return final();
    body.replaceChildren(h('div', { class: 'stack fade-in' }, table(), h('button', { class: 'btn accent block', onclick: next }, 'Next: ' + queue[at])));
  }
  function final() {
    setLive(false); sfx.win();
    const top = Object.entries(score).sort((a, b) => b[1] - a[1]); const best = top.filter(([, n]) => n === top[0][1]).map(([p]) => p);
    body.replaceChildren(h('div', { class: 'stack fade-in' },
      h('div', { class: 'reveal coral' }, h('div', { class: 'k' }, best.length > 1 ? 'Tie' : 'Winner'), h('div', { class: 'w' }, best.join(' and ')), h('div', { class: 'sub' }, top[0][1] + ' points')),
      table(),
      clips.length ? h('div', { class: 'card stack', style: { padding: 14 } }, h('b', null, 'Replays'), clips.map((c) => h('div', { class: 'stack', style: { gap: 6 } }, h('span', { class: 'small' }, c.who + ' · ' + c.title), h('audio', { controls: true, src: c.url, style: { width: '100%' } })))) : null,
      h('button', { class: 'btn accent block', onclick: () => start(P) }, 'Play again'), h('button', { class: 'btn ghost block', onclick: setup }, 'Change players')));
  }
  setup();
  return gpage('hotmic', body);
});
