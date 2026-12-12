import { S, save } from './core.js';

// Game registry: the one list the home screen, search, random pick, favorites and recents read from.
//
// `short` is the one-line tile text (fits two lines on a phone, never cut); `desc` is the longer one for search.
// Each game says how it can be played in `modes`:
//   'pass'   = one phone passed around (everything today)
//   'online' = everyone on their own phone (reserved for later; needs a server, see js/online.js)
// and which content pack it belongs to in `pack` ('free' today; a paid pack later would add its own id and
// be checked through js/store.js before the game opens).
// min/max are player counts used by the random button; teams games count people, not teams.
export const GAMES = [
  { id: 'imposter', name: 'Imposter', short: "One person doesn't know the word.", desc: 'Everyone gets the secret word except one. Find the faker.', min: 3, max: 12, icon: 'eye', color: 'coral', href: 'play/party/imposter', tags: 'spy word bluff' },
  { id: 'forehead', name: 'Forehead', short: "Phone on your head. Friends give clues.", desc: 'Phone on your head, friends shout clues. Tilt or tap.', min: 2, max: 99, icon: 'bolt', color: 'blue', href: 'play/party/forehead', tags: 'charades guess act' },
  { id: 'wave', name: 'On the Wave', short: "Clue a hidden spot between two ends.", desc: 'Give a clue that lands on a hidden spot between two extremes.', min: 4, max: 99, teams: true, icon: 'wave', color: 'teal', href: 'play/party/wave', tags: 'teams clue dial' },
  { id: 'taboo', name: 'Clam Up', short: "Describe it without the banned words.", desc: 'Describe the word without the 4 banned ones.', min: 4, max: 99, teams: true, icon: 'x', color: 'pink', href: 'play/party/taboo', tags: 'teams describe words' },
  { id: 'fishbowl', name: 'Fishbowl', short: "Describe, one word, act it out.", desc: 'Same names, three rounds: describe, one word, act it out.', min: 4, max: 99, teams: true, icon: 'users', color: 'purple', href: 'play/party/fishbowl', tags: 'teams charades act' },
  { id: 'spymaster', name: 'Spymaster', short: "Two teams, 25 words, one bomb.", desc: 'Two teams, 25 words, one-word clues. Avoid the bomb.', min: 4, max: 99, teams: true, icon: 'grid', color: 'black', href: 'play/party/spymaster', tags: 'teams words clue' },
  { id: 'draw', name: 'Scribble Telephone', short: "Draw, guess, draw the guess.", desc: 'Draw, guess, draw the guess. Watch it fall apart.', min: 3, max: 10, icon: 'pen', color: 'yellow', href: 'play/party/draw', tags: 'drawing draw guess' },
  { id: 'bluff', name: 'Bluff', short: "Fake definitions for real odd words.", desc: 'Invent fake definitions for real weird words. Fool your friends.', min: 3, max: 8, icon: 'book', color: 'green', href: 'play/party/bluff', tags: 'words definitions vote' },
  { id: 'herd', name: 'School of Fish', short: "Score by matching the majority.", desc: 'Answer secretly. Score only if you match the majority.', min: 3, max: 10, icon: 'users', color: 'blue', href: 'play/party/herd', tags: 'think alike answers' },
  { id: 'mafia', name: 'Mafia', short: "Secret roles. The phone narrates.", desc: 'Secret roles, night moves, day accusations. Narrator built in.', min: 5, max: 15, icon: 'moon', color: 'black', href: 'play/party/mafia', tags: 'werewolf roles narrator social deduction' },
  { id: 'cats', name: 'Categories', short: "One letter, 10 categories, 2 minutes.", desc: 'Random letter, 10 categories, 2 minutes. Unique answers score.', min: 2, max: 99, icon: 'list', color: 'teal', href: 'play/party/cats', tags: 'letter words timer' },
  { id: 'mlt', name: 'Most Likely To', short: "Read it, count to 3, everyone points.", desc: 'Read it, count to 3, everyone points.', min: 3, max: 99, icon: 'target', color: 'coral', href: 'play/party/mlt', tags: 'cards point vote' },
  { id: 'wyr', name: 'Would You Rather', short: "Pick a side and defend it.", desc: 'Pick a side and defend it.', min: 2, max: 99, icon: 'flip', color: 'purple', href: 'play/party/wyr', tags: 'cards choose debate' },
  { id: 'tod', name: 'Truth or Dare', short: "The classic, from light to deep.", desc: 'Classic. Closer and Deep make it real.', min: 3, max: 99, icon: 'sparkle', color: 'pink', href: 'play/party/tod', tags: 'cards truth dare' },
  { id: 'hot', name: 'Hot Seat', short: "One person answers, everyone listens.", desc: 'One person answers, everyone listens. Icebreakers to deep talk.', min: 2, max: 99, icon: 'heart', color: 'coral', href: 'play/party/hot', tags: 'questions talk icebreaker' },
  { id: 'quips', name: 'Punchlines', short: "Two answers, one prompt. Room votes.", desc: 'Two players answer the same prompt. The room votes for the funnier one.', min: 3, max: 10, icon: 'mic', color: 'yellow', href: 'play/party/quips', tags: 'funny answers vote' },
  { id: 'puffer', name: 'Puffer Party', short: "Type an answer, pass the puffer.", desc: 'Type an answer, the phone grades it, pass the puffer. Rare answers earn hearts.', min: 2, max: 99, icon: 'timer', color: 'yellow', href: 'play/party/puffer', tags: 'bomb timer answers pass' },
  { id: 'trivia', name: 'Trivia Night', short: "Teams answer, the phone keeps score.", desc: 'Teams answer out loud, the phone keeps score. Over 500 questions.', min: 2, max: 99, teams: true, icon: 'bulb', color: 'blue', href: 'play/party/trivia', tags: 'quiz questions teams' },
  { id: 'nhie', name: 'Never Have I Ever', short: "Fingers up. One down if you have.", desc: 'Fingers up. Put one down if you have.', min: 3, max: 99, icon: 'flag', color: 'green', href: 'play/party/nhie', tags: 'cards confess' },
  { id: 'paranoia', name: 'Paranoia', short: "Answer with a name. A flip may reveal it.", desc: 'Read a secret question, answer with a name. A flip decides whether it gets revealed.', min: 4, max: 99, icon: 'eye', color: 'purple', href: 'play/party/paranoia', tags: 'secret questions whisper' },
  { id: 'twotruths', name: 'Two Truths, One Lie', short: "Three stories. Find the lie.", desc: 'Tell three stories. The group finds the lie.', min: 3, max: 99, icon: 'cards', color: 'teal', href: 'play/party/twotruths', tags: 'stories lie guess' },
  { id: 'hotmic', name: 'Hot Mic', short: "Random speeches. The room scores you.", desc: 'Talk a minute nonstop, be a fake expert, pitch a product or survive plot twists. The room scores with fingers.', min: 3, max: 12, icon: 'mic', color: 'pink', href: 'play/party/hotmic', tags: 'speaking speech talk improv pitch public speaking' },
  { id: 'rewind', name: 'Rewind', short: "Copy a word backwards. Guess what it was.", desc: 'Say a word, hear it backwards. Your friend copies the backwards sound, the phone flips it, and they guess the word.', min: 2, max: 12, icon: 'flip', color: 'blue', href: 'play/party/rewind', tags: 'reverse backwards audio record voice tiktok trend' },
  { id: 'sing', name: 'Sing a Line', short: "One word, ten seconds, sing it.", desc: 'Sing a line from any song with the word in it before the 10 seconds run out. Miss it and anyone can steal.', min: 2, max: 20, icon: 'vol', color: 'coral', href: 'play/party/sing', tags: 'song music sing lyrics association karaoke tiktok trend' },
  { id: 'giveaway', name: 'Dead Giveaway', short: "Prove it without saying it.", desc: 'The card says something like "You\'re always late". Everyone answers with proof, without saying it. The reader picks the best.', min: 3, max: 20, icon: 'search', color: 'yellow', href: 'play/party/giveaway', tags: 'tell me without telling me trend tiktok answer funny' },
  { id: 'race', name: 'Word Race', short: "Explain words, race around the board.", desc: 'Explain words without saying them. Race your team around the board.', min: 4, max: 99, teams: true, icon: 'bolt', color: 'blue', href: 'play/board/race', board: true, tags: 'board teams describe words' },
  { id: 'opoly', name: 'Estate Simulator', short: "Roll, buy seaside lots, charge rent.", desc: 'Roll, buy seaside lots, build and charge rent.', min: 2, max: 6, icon: 'wallet', color: 'green', href: 'play/board/opoly', board: true, tags: 'board property money dice' },
  { id: 'isle', name: 'Isle Builders', short: "Trade, build, first to 10 wins.", desc: 'Collect resources, trade, build piers and towns. First to 10 wins.', min: 2, max: 4, icon: 'globe', color: 'coral', href: 'play/board/isle', board: true, tags: 'board trade build dice' },
  { id: 'over', name: 'Overboard!', short: "Roll a 6, knock friends overboard.", desc: 'Roll a 6 to get out, knock friends overboard, ride the waterslides home.', min: 2, max: 4, icon: 'flag', color: 'teal', href: 'play/board/over', board: true, tags: 'board race dice pawns' },
  { id: 'mayday', name: 'Rip Current', short: "Match suits or numbers. Empty your hand.", desc: 'Match suits or numbers, slam +4s, and call it on your last card.', min: 2, max: 6, icon: 'cards', color: 'purple', href: 'play/board/mayday', board: true, tags: 'cards card game match' },
  // 18+ only: hidden everywhere while 18+ mode is off.
  { id: 'dirtyminds', adult: true, name: 'Dirty Minds', short: "Sounds dirty. The answer never is.", desc: 'Clues that sound filthy but have an innocent answer. First to guess it wins.', min: 2, max: 99, icon: 'bulb', color: 'purple', href: 'play/party/dirtyminds', tags: '18+ adult riddle guess clue' },
  { id: 'dmg', adult: true, name: 'Date, Marry, Ghost', short: "Three names. Pick one of each.", desc: 'Three names, one each: date, marry, ghost. Defend your picks.', min: 2, max: 99, icon: 'heart', color: 'pink', href: 'play/party/dmg', tags: '18+ adult choose debate dating' },
  { id: 'spin', adult: true, name: 'Spin the Bottle', short: "Two names, one flirty challenge.", desc: 'The phone picks two players and a flirty challenge. Either can pass.', min: 3, max: 99, icon: 'sparkle', color: 'coral', href: 'play/party/spin', tags: '18+ adult flirt kiss dare' },
  { id: 'hottakes', adult: true, name: 'Hot Takes After Dark', short: "Agree or disagree. Minority explains.", desc: 'Spicy opinions. Everyone votes at once, the smaller side explains.', min: 3, max: 99, icon: 'target', color: 'black', href: 'play/party/hottakes', tags: '18+ adult opinions vote debate' },
].map((g) => ({ modes: ['pass'], pack: 'free', ...g }));
// The games the user can see right now: 18+ games only while 18+ mode is on.
export const shown = () => GAMES.filter((g) => !g.adult || S.adult === true);

export const game = (id) => GAMES.find((g) => g.id === id);
// Short form for the tile pill: '4+ · teams', '3–12'.
export const players = (g) => (g.max >= 99 ? g.min + '+' : g.min + '–' + g.max) + (g.teams ? ' · teams' : '');
// Long form for labels: '4+ players · teams', '3–12 players'.
export const playersLabel = (g) => (g.max >= 99 ? g.min + '+' : g.min + '–' + g.max) + ' players' + (g.teams ? ' · teams' : '');
export const fits = (g, n) => !n || (n >= g.min && n <= g.max);

// Recently played: newest first, max 8. Called when a game screen opens.
export function played(id) { S.recent = [id, ...S.recent.filter((x) => x !== id)].slice(0, 8); save(); }
export const isFav = (id) => S.favs.includes(id);
export function toggleFav(id) { S.favs = isFav(id) ? S.favs.filter((x) => x !== id) : [...S.favs, id]; save(); return isFav(id); }
// Random game that fits the active group's size (any game if no group is set). null when no game fits.
export function randomGame(n) { const pool = shown().filter((g) => fits(g, n)); return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null; }
