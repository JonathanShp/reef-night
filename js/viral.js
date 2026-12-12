import { h, S, save, okCard, unmark, route, seg, shuffle, haptic, beep, keepAwake, onLeave, timeUp, sfx, fresh, toast } from './core.js';
import { gpage, playersSetup, RULES, setLive } from './play.js';
import { REWIND } from './data-rewind.js';
import { SING_EASY, SING_HARD, GIVEAWAY } from './data-viral.js';

// Three games from social-media trends, with our own names and rules:
// Rewind (the reverse-audio challenge), Sing a Line (sing a song with the word) and Dead Giveaway
// (prove a trait without saying it). Cards marked "~" are Friends mode, "!" are 18+ (okCard in core.js).
const f = (a) => a.filter(okCard).map(unmark);
const decks = {}; const draw = (key, list) => { if (!decks[key]?.length) decks[key] = fresh(key, f(list)); return decks[key].pop(); };
const resetDecks = () => { for (const k in decks) delete decks[k]; };

Object.assign(RULES, {
  rewind: 'Pass the phone. The speaker sees a secret word and records themselves saying it. The phone plays it backwards.\n\nThe guesser hears only the backwards clip, records themselves copying that backwards sound as closely as they can, and the phone flips their recording. It comes out as a garbled version of the word.\n\nGuess it and you both get a point.',
  sing: 'The phone shows a word. You have 10 seconds to sing a line from any real song with that word in it.\n\nSang it? One point. Missed? Anyone else can steal it by singing first.\n\nMost points wins.',
  giveaway: 'The reader shows everyone a trait, like "You\'re always late". Going around the room, everyone answers out loud with something that proves it without saying it.\n\nThe reader picks the best answer for a point, then the phone goes to the next reader.',
});

// ---------- shared bits ----------
const scoreTable = (score) => h('div', { class: 'card stack', style: { padding: 14 } }, Object.entries(score).sort((a, b) => b[1] - a[1]).map(([p, n], i) => h('div', { class: 'flex', style: { justifyContent: 'space-between' } }, h('span', null, (i + 1) + '. ' + p), h('b', null, String(n)))));
const passTo = (name, sub, onclick) => h('div', { class: 'stack fade-in' }, h('button', { class: 'reveal light', onclick }, h('div', { class: 'k' }, 'Pass the phone to'), h('div', { class: 'w' }, name), h('div', { class: 'muted' }, sub)));
function finalScreen(body, score, again, setup) {
  setLive(false); sfx.win();
  const top = Object.entries(score).sort((a, b) => b[1] - a[1]); const best = top.filter(([, n]) => n === top[0][1]).map(([p]) => p);
  body.replaceChildren(h('div', { class: 'stack fade-in' },
    h('div', { class: 'reveal coral' }, h('div', { class: 'k' }, best.length > 1 ? 'Tie' : 'Winner'), h('div', { class: 'w' }, best.join(' and ')), h('div', { class: 'sub' }, top[0][1] + ' points')),
    scoreTable(score), h('button', { class: 'btn accent block', onclick: again }, 'Play again'), h('button', { class: 'btn ghost block', onclick: setup }, 'Change players')));
}
const turnsCard = (key, def, opts) => { const v = S.party[key] || def; return h('div', { class: 'card stack', style: { marginBottom: 16, padding: 14 } }, h('b', null, 'Turns each'), seg(opts.map((n) => [n, String(n)]), v, (x) => { S.party[key] = x; save(); }, 'Turns each')); };

// ---------- audio: record, trim, reverse, play ----------
const AC = window.AudioContext || window.webkitAudioContext;
let ac = null, src = null;
const actx = () => { ac ||= new AC(); if (ac.state === 'suspended') ac.resume(); return ac; };
const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && AC);
// iOS plays sound through the quiet earpiece while the mic is open, so the mic is opened only while recording.
const session = (t) => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch { } };
async function startRec() {
  session('play-and-record');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
  const mr = new MediaRecorder(stream); const chunks = [];
  mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise((res) => { mr.onstop = async () => {
    stream.getTracks().forEach((t) => t.stop()); session('playback');
    try { const buf = await actx().decodeAudioData(await new Blob(chunks, { type: mr.mimeType || 'audio/mp4' }).arrayBuffer()); res(trim(buf)); } catch { res(null); }
  }; });
  mr.start(); return { stop: () => { if (mr.state !== 'inactive') mr.stop(); }, done };
}
// Cut the silence before and after the voice, so the reversed clip starts with the sound, not with a pause.
function trim(buf) {
  const d = buf.getChannelData(0); let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  if (peak < 0.005) return null;
  const th = Math.max(0.01, peak * 0.08); let a = 0, b = d.length - 1;
  while (a < b && Math.abs(d[a]) < th) a++; while (b > a && Math.abs(d[b]) < th) b--;
  const pad = Math.round(buf.sampleRate * 0.08); a = Math.max(0, a - pad); b = Math.min(d.length - 1, b + pad);
  const out = actx().createBuffer(buf.numberOfChannels, b - a + 1, buf.sampleRate);
  for (let c = 0; c < buf.numberOfChannels; c++) out.copyToChannel(buf.getChannelData(c).slice(a, b + 1), c);
  return out;
}
function reverse(buf) {
  const out = actx().createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
  for (let c = 0; c < buf.numberOfChannels; c++) out.copyToChannel(buf.getChannelData(c).slice().reverse(), c);
  return out;
}
const stopPlay = () => { try { src?.stop(); } catch { } src = null; };
function play(buf) {
  stopPlay(); session('playback');
  const s = actx().createBufferSource(); s.buffer = buf; s.connect(actx().destination); src = s;
  return new Promise((res) => { s.onended = res; s.start(); });
}

// A record button: tap to start, tap to stop, stops itself after 5 seconds. Calls back with the trimmed clip.
function recorder(label, onClip) {
  const btn = h('button', { class: 'btn primary block' }, label); let rec = null, t = null;
  const reset = () => { clearInterval(t); rec = null; btn.textContent = label; btn.classList.remove('accent'); };
  btn.onclick = async () => {
    if (rec) { rec.stop(); return; }
    stopPlay(); actx();
    try { rec = await startRec(); } catch { reset(); toast('Allow the microphone to play Rewind'); return; }
    haptic(15); const end = Date.now() + 5000; btn.classList.add('accent');
    const tick = () => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); btn.textContent = 'Recording ' + s + ' · tap to stop'; if (s <= 0) rec?.stop(); };
    tick(); t = setInterval(tick, 200);
    const r = rec; const clip = await r.done; reset();
    if (!clip) { toast('Didn\'t catch that. Try again, a bit louder.'); return; }
    onClip(clip);
  };
  return btn;
}

// ---------- Rewind ----------
route(/^play\/party\/rewind$/, () => {
  const body = h('div'); let P = [], order = [], at = 0, score = {};
  onLeave(() => { stopPlay(); });
  const setup = () => {
    setLive(false); playersSetup(body, { min: 2, onStart: start });
    body.prepend(turnsCard('rwTurns', 2, [1, 2, 3]));
    if (!canRecord()) body.prepend(h('div', { class: 'card', style: { marginBottom: 16, padding: 14 } }, h('b', null, 'Needs a microphone'), h('p', { class: 'small muted', style: { margin: '6px 0 0' } }, 'This browser can\'t record sound. Try Safari or Chrome on a phone.')));
  };
  function start(players) { resetDecks(); P = players; score = Object.fromEntries(P.map((p) => [p, 0])); at = 0; order = Array.from({ length: S.party.rwTurns || 2 }, () => shuffle(P)).flat(); next(); }
  function next() {
    stopPlay(); if (at >= order.length) return finalScreen(body, score, () => start(P), setup);
    const speaker = order[at], guesser = P[(P.indexOf(speaker) + 1) % P.length], word = draw('rewind', REWIND);
    body.replaceChildren(passTo(speaker, 'Turn ' + (at + 1) + ' of ' + order.length + ' · only ' + speaker + ' looks', () => say(speaker, guesser, word)));
  }
  function say(speaker, guesser, word) {
    haptic(10); sfx.card(); let clip = null;
    const after = h('div', { class: 'stack' });
    const rec = recorder('Record yourself saying it', async (c) => { clip = c; rec.textContent = 'Record again'; showAfter(); await play(reverse(clip)); });
    const showAfter = () => after.replaceChildren(
      h('button', { class: 'btn block', onclick: () => play(reverse(clip)) }, 'Play it backwards'),
      h('button', { class: 'btn accent block', onclick: () => { stopPlay(); body.replaceChildren(passTo(guesser, 'Don\'t tell them the word. Tap when you have the phone.', () => copy(speaker, guesser, word, reverse(clip)))); } }, 'Pass to ' + guesser));
    body.replaceChildren(h('div', { class: 'stack fade-in' },
      h('div', { class: 'reveal', style: { minHeight: '30dvh' } }, h('div', { class: 'k' }, 'Say this'), h('div', { class: 'w', style: { fontSize: 'clamp(28px,8vw,44px)' } }, word), h('div', { class: 'sub' }, 'Say it clearly. You\'ll hear it backwards.')),
      rec, after,
      h('button', { class: 'btn ghost block', onclick: () => say(speaker, guesser, draw('rewind', REWIND)) }, 'Skip this word')));
  }
  function copy(speaker, guesser, word, backwards) {
    haptic(10); let mine = null;
    const after = h('div', { class: 'stack' });
    const rec = recorder('Record your copy', async (c) => { mine = c; rec.textContent = 'Record your copy again'; showAfter(); await play(reverse(mine)); });
    const showAfter = () => after.replaceChildren(
      h('button', { class: 'btn block', onclick: () => play(reverse(mine)) }, 'Hear yours flipped'),
      h('button', { class: 'btn accent block', onclick: () => reveal(speaker, guesser, word) }, 'Guess out loud, then reveal'));
    body.replaceChildren(h('div', { class: 'stack fade-in' },
      h('div', { class: 'reveal light', style: { minHeight: '30dvh' } }, h('div', { class: 'k' }, guesser + ', listen'), h('div', { class: 'w', style: { fontSize: 'clamp(28px,8vw,44px)' } }, 'Copy the backwards sound'), h('div', { class: 'muted' }, 'Copy every weird syllable. The phone flips your copy so it sounds like the real word.')),
      h('button', { class: 'btn primary block', onclick: () => play(backwards) }, 'Play the backwards clip'),
      rec, after));
  }
  function reveal(speaker, guesser, word) {
    stopPlay(); sfx.pop();
    const done = (got) => { if (got) { score[speaker]++; score[guesser]++; sfx.ok(); } at++; board(); };
    body.replaceChildren(h('div', { class: 'stack fade-in' },
      h('div', { class: 'reveal coral' }, h('div', { class: 'k' }, 'The word was'), h('div', { class: 'w' }, word)),
      h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: () => done(false) }, 'Missed'), h('button', { class: 'btn primary', onclick: () => done(true) }, 'Got it'))));
  }
  function board() {
    if (at >= order.length) return finalScreen(body, score, () => start(P), setup);
    body.replaceChildren(h('div', { class: 'stack fade-in' }, scoreTable(score), h('button', { class: 'btn accent block', onclick: next }, 'Next: ' + order[at])));
  }
  setup();
  return gpage('rewind', body);
});

// ---------- Sing a Line ----------
const singWord = () => { const lv = S.party.singLevel || 'easy'; const hard = lv === 'hard' || (lv === 'mixed' && Math.random() < 0.5); return hard ? draw('sing.hard', SING_HARD) : draw('sing.easy', SING_EASY); };
route(/^play\/party\/sing$/, () => {
  const body = h('div'); let P = [], order = [], at = 0, score = {}, timer = null;
  const stopT = () => { clearInterval(timer); timer = null; keepAwake(false); };
  onLeave(stopT);
  const setup = () => {
    setLive(false); stopT(); playersSetup(body, { min: 2, onStart: start });
    body.prepend(h('div', { class: 'card stack', style: { marginBottom: 16, padding: 14 } },
      h('b', null, 'Words'), seg([['easy', 'Easy'], ['mixed', 'Mixed'], ['hard', 'Hard']], S.party.singLevel || 'easy', (v) => { S.party.singLevel = v; save(); }, 'Words'),
      h('b', null, 'Turns each'), seg([[3, '3'], [5, '5'], [8, '8']], S.party.singTurns || 3, (v) => { S.party.singTurns = v; save(); }, 'Turns each')));
  };
  function start(players) { resetDecks(); P = players; score = Object.fromEntries(P.map((p) => [p, 0])); at = 0; order = Array.from({ length: S.party.singTurns || 3 }, () => P).flat(); next(); }
  function next() {
    stopT(); if (at >= order.length) return finalScreen(body, score, () => start(P), setup);
    const who = order[at], word = singWord(); keepAwake(true);
    const end = Date.now() + 10000; const clock = h('div', { class: 'timer-big', role: 'timer' }, '10');
    const done = (got) => { stopT(); if (got) { score[who]++; sfx.ok(); at++; next(); } else steal(who, word); };
    timer = setInterval(() => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); clock.textContent = String(s); if (s <= 3 && s > 0) sfx.tick(true); if (s <= 0) { stopT(); timeUp(); } }, 250);
    sfx.card();
    body.replaceChildren(h('div', { class: 'stack fade-in' },
      h('div', { class: 'card center', style: { padding: 12 } }, h('div', { class: 'small dim' }, who + ' sings · ' + (at + 1) + ' of ' + order.length)),
      h('div', { class: 'reveal', style: { minHeight: '40dvh' } }, h('div', { class: 'k' }, 'Sing a line with'), h('div', { class: 'w', style: { fontSize: 'clamp(36px,11vw,56px)' } }, word.charAt(0).toUpperCase() + word.slice(1))),
      clock,
      h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: () => done(false) }, 'Missed'), h('button', { class: 'btn primary', onclick: () => done(true) }, 'Sang it'))));
  }
  function steal(who, word) {
    sfx.pop();
    body.replaceChildren(h('div', { class: 'stack fade-in' },
      h('div', { class: 'reveal coral', style: { minHeight: '30dvh' } }, h('div', { class: 'k' }, 'Steal it'), h('div', { class: 'w' }, word.charAt(0).toUpperCase() + word.slice(1)), h('div', { class: 'sub' }, 'Anyone can sing it now. First one wins the point.')),
      h('div', { class: 'card stack', style: { padding: 14 } }, h('b', null, 'Who stole it?'),
        h('div', { class: 'flex', style: { flexWrap: 'wrap', gap: 8 } }, P.filter((p) => p !== who).map((p) => h('button', { class: 'chip', onclick: () => { score[p]++; sfx.ok(); at++; next(); } }, p)))),
      h('button', { class: 'btn ghost block', onclick: () => { at++; next(); } }, 'Nobody got it')));
  }
  setup();
  return gpage('sing', body);
});

// ---------- Dead Giveaway ----------
route(/^play\/party\/giveaway$/, () => {
  const body = h('div'); let P = [], order = [], at = 0, score = {};
  const setup = () => { setLive(false); playersSetup(body, { min: 3, onStart: start }); body.prepend(turnsCard('gaTurns', 2, [1, 2, 3])); };
  function start(players) { resetDecks(); P = players; score = Object.fromEntries(P.map((p) => [p, 0])); at = 0; order = Array.from({ length: S.party.gaTurns || 2 }, () => P).flat(); next(); }
  function next() {
    if (at >= order.length) return finalScreen(body, score, () => start(P), setup);
    const reader = order[at], trait = draw('giveaway', GIVEAWAY); sfx.card();
    body.replaceChildren(h('div', { class: 'stack fade-in' },
      h('div', { class: 'card center', style: { padding: 12 } }, h('div', { class: 'small dim' }, reader + ' reads and judges · ' + (at + 1) + ' of ' + order.length)),
      h('div', { class: 'reveal', style: { minHeight: '34dvh' } }, h('div', { class: 'k' }, 'Prove it without saying it'), h('div', { class: 'w', style: { fontSize: 'clamp(26px,7.5vw,40px)' } }, trait), h('div', { class: 'sub' }, 'Go around the room. Everyone gives one answer out loud.')),
      h('div', { class: 'card stack', style: { padding: 14 } }, h('b', null, reader + ', who nailed it?'),
        h('div', { class: 'flex', style: { flexWrap: 'wrap', gap: 8 } }, P.filter((p) => p !== reader).map((p) => h('button', { class: 'chip', onclick: () => { score[p]++; sfx.ok(); at++; board(); } }, p)))),
      h('button', { class: 'btn ghost block', onclick: () => next() }, 'New card')));
  }
  function board() {
    if (at >= order.length) return finalScreen(body, score, () => start(P), setup);
    body.replaceChildren(h('div', { class: 'stack fade-in' }, scoreTable(score), h('button', { class: 'btn accent block', onclick: next }, 'Next reader: ' + order[at])));
  }
  setup();
  return gpage('giveaway', body);
});
