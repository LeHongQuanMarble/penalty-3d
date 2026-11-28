// The rules of the penalty game, with no DOM and no 3D. One kick = one question; the goal is cut into one zone per answer.
//   keeper:  the computer kicks at the RIGHT answer's zone; the student works out which one and strikes the pose to dive there. Same zone = saved.
//   shooter: the student says an answer to aim. The right zone is a goal; any other zone the (computer) keeper saves.
//   duel:    two teams share the camera and the microphone, taking turns: one says an answer, the other dives. A goal needs the right answer AND a keeper who is elsewhere.
import { byId, KIT_IDS } from './characters.js';

export const MODES = ['keeper', 'shooter', 'duel'];
export const LANGS = ['auto', 'vi-VN', 'en-US'];
export const DEFAULTS = { mode: 'keeper', rounds: 5, seconds: 15, lang: 'auto', striker: 'cr', keeper: 'ms', kit: 'green', orbit: true, intro: true, replay: true, nameA: 'Đội A', nameB: 'Đội B' };
export const T = { REPLAY: 5.3, INTRO: 3.4, INTRO_FIRST: 5.4, OPEN: 1.8, MIN_ASK: 1.6, HOLD: 0.9, FLIGHT: 1.1, GOAL: 3.4, SAVE: 3.2, MISS: 2.6 };

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/** The settings the player keeps: whatever was saved, or a default for a value it cannot use. */
export function readOptions(o) {
  const x = o && typeof o === 'object' ? o : {};
  const num = (v, d, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? clamp(Math.round(v), lo, hi) : d);
  const name = (v, d) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 16) : d);
  return {
    mode: MODES.includes(x.mode) ? x.mode : DEFAULTS.mode,
    rounds: num(x.rounds, DEFAULTS.rounds, 1, 20),
    seconds: num(x.seconds, DEFAULTS.seconds, 6, 40),
    lang: LANGS.includes(x.lang) ? x.lang : DEFAULTS.lang,
    striker: byId(x.striker, 0).id, keeper: byId(x.keeper, 1).id,
    kit: KIT_IDS.includes(x.kit) ? x.kit : DEFAULTS.kit,
    orbit: typeof x.orbit === 'boolean' ? x.orbit : DEFAULTS.orbit,
    intro: typeof x.intro === 'boolean' ? x.intro : DEFAULTS.intro,
    replay: typeof x.replay === 'boolean' ? x.replay : DEFAULTS.replay,
    nameA: name(x.nameA, DEFAULTS.nameA), nameB: name(x.nameB, DEFAULTS.nameB),
  };
}

export function createGame(questions, options) {
  const opts = readOptions(options);
  const kicks = opts.mode === 'duel' ? opts.rounds * 2 : opts.rounds;
  return { opts, mode: opts.mode, qs: questions, kicks, k: 0, phase: 'ready', t: 0, kick: null, live: -1, hold: { zone: -1, t: 0 },
    scores: [0, 0], good: 0, right: 0, log: [], winner: -1 };
}

export function current(g) { return g.kick; }

function openKick(g) {
  const q = g.qs[g.k % g.qs.length];
  const correct = Math.max(0, q.choices.findIndex((c) => c.key === q.answer));
  const shooter = g.mode === 'shooter' ? 0 : g.mode === 'keeper' ? 1 : g.k % 2;
  const first = g.k === 0;
  g.kick = { q, n: q.choices.length, correct, shooter, keeper: 1 - shooter, shotZone: null, keeperZone: null, outcome: null, reason: '', right: false, introLen: first ? T.INTRO_FIRST : T.INTRO, open: first ? T.OPEN : 0 };
  g.phase = g.opts.intro ? 'intro' : 'ask'; g.t = 0; g.live = -1; g.hold = { zone: -1, t: 0 };
}

export function start(g) {
  g.k = 0; g.scores = [0, 0]; g.good = 0; g.right = 0; g.log = []; g.winner = -1;
  if (!g.qs.length) { g.phase = 'over'; return; }
  openKick(g);
}

/** The keeper's zone now, from the body (-1: no body seen). Only matters while a question is open. */
export function setKeeper(g, zone) { g.live = Number.isInteger(zone) ? zone : -1; }

/** The student (or the shooting team) said answer `idx`. Only while a question is open, only in the modes that shoot, only a zone that exists. */
export function choose(g, idx) {
  const k = g.kick;
  if (g.phase !== 'ask' || !k || g.mode === 'keeper' || !Number.isInteger(idx) || idx < 0 || idx >= k.n) return false;
  fire(g, idx, 'answer');
  return true;
}

function fire(g, shot, why) {
  const k = g.kick;
  if (g.mode === 'keeper') {
    const z = shot; // the zone the keeper dived to, or null
    k.shotZone = k.correct; k.keeperZone = z;
    k.right = z === k.correct; k.outcome = k.right ? 'saved' : 'goal'; k.reason = z === null ? 'timeout' : why;
  } else {
    k.shotZone = shot;
    k.keeperZone = g.mode === 'duel' ? (g.live >= 0 && g.live < k.n ? g.live : null) : shot;
    if (shot === null) { k.outcome = 'miss'; k.reason = 'timeout'; }
    else if (shot !== k.correct) { k.outcome = 'saved'; k.reason = 'wrong'; if (g.mode === 'duel') k.keeperZone = shot; }
    else {
      k.right = true; k.outcome = g.mode === 'duel' && k.keeperZone === k.correct ? 'saved' : 'goal'; k.reason = k.outcome === 'saved' ? 'blocked' : why;
      if (g.mode === 'shooter') k.keeperZone = (shot + 1 + (g.k % Math.max(1, k.n - 1))) % k.n; // the computer keeper guesses another zone
    }
  }
  g.phase = 'flight'; g.t = 0;
}

function land(g) {
  const k = g.kick;
  if (k.right) g.right++;
  if (g.mode === 'keeper') { if (k.outcome === 'saved') g.good++; }
  else if (k.outcome === 'goal') { g.scores[k.shooter]++; if (g.mode === 'shooter') g.good++; }
  g.log.push({ team: g.mode === 'keeper' ? 0 : k.shooter, outcome: k.outcome });
  g.phase = 'result'; g.t = 0;
}

export function resultTime(g) { const o = g.kick && g.kick.outcome; return o === 'goal' ? T.GOAL : o === 'saved' ? T.SAVE : T.MISS; }

/** Skips the scene before the kick (a tap or a key): the question opens at once. */
/** Skips whatever scene is on (the one before the kick, or the highlight after it). */
export function skipScene(g) {
  if (g.phase === 'replay') { advance(g); return true; }
  return skipIntro(g);
}

/** Is this kick worth a replay: a goal for the one who shoots, a save for the one who keeps. */
export function highlight(g) {
  const k = g.kick; if (!g.opts.replay || !k) return false;
  return g.mode === 'keeper' ? k.outcome === 'saved' : k.outcome === 'goal';
}

function advance(g) {
  g.k++;
  if (g.k >= g.kicks) {
    g.phase = 'over'; g.t = 0;
    g.winner = g.mode === 'duel' ? (g.scores[0] > g.scores[1] ? 0 : g.scores[1] > g.scores[0] ? 1 : -1) : -1;
  } else openKick(g);
}

export function skipIntro(g) { if (g.phase === 'intro') { g.phase = 'ask'; g.t = 0; g.live = -1; g.hold = { zone: -1, t: 0 }; return true; } return false; }

export function step(g, dt) {
  if (g.phase === 'intro') {
    g.t += dt;
    if (g.t >= g.kick.introLen) skipIntro(g);
  } else if (g.phase === 'ask') {
    g.t += dt;
    if (g.mode === 'keeper') {
      if (g.live >= 0 && g.live === g.hold.zone) g.hold.t += dt; else g.hold = { zone: g.live, t: 0 };
      if (g.t >= T.MIN_ASK && g.hold.zone >= 0 && g.hold.t >= T.HOLD) fire(g, g.hold.zone, 'hold');
      else if (g.t >= g.opts.seconds) fire(g, g.live >= 0 && g.live < g.kick.n ? g.live : null, 'timeout');
    } else if (g.t >= g.opts.seconds) fire(g, null, 'timeout');
  } else if (g.phase === 'flight') {
    g.t += dt; if (g.t >= T.FLIGHT) land(g);
  } else if (g.phase === 'result') {
    g.t += dt;
    if (g.t >= resultTime(g)) { if (highlight(g)) { g.phase = 'replay'; g.t = 0; } else advance(g); }
  } else if (g.phase === 'replay') {
    g.t += dt;
    if (g.t >= T.REPLAY) advance(g);
  }
}

/** How much of the keeper's hold has filled, 0 to 1 (the ring on the zone). */
export function holdFill(g) { return g.phase === 'ask' && g.mode === 'keeper' && g.hold.zone >= 0 ? clamp(g.hold.t / T.HOLD, 0, 1) : 0; }

export function summary(g) { return { correct: g.right, total: g.kicks }; }

/** 0 to 3 stars from how many answers were right. */
export function stars(g) { return g.kicks ? Math.round((g.right / g.kicks) * 3) : 0; }
