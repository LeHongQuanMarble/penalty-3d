import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame as makeGame, readOptions, start, step, choose, setKeeper, summary, stars, holdFill, skipIntro, skipScene, highlight, T, DEFAULTS } from '../src/sim.js';
const createGame = (qs, o) => makeGame(qs, { intro: false, replay: false, ...o }); // the scene before each kick has its own test below

const q = (id, answer, n = 4) => ({ id, type: 'single', html: id, answer, choices: ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, n).map((k) => ({ key: k, html: k, text: k })) });
const run = (g, secs) => { for (let i = 0; i < secs * 20; i++) step(g, 0.05); };
const qs = [q('1', 'B'), q('2', 'C'), q('3', 'A')];

test('options: defaults for anything unusable', () => {
  const o = readOptions({ mode: 'x', rounds: 99, seconds: 1, lang: 'fr', striker: 'zz', orbit: 'yes', nameA: '  ' });
  assert.equal(o.mode, DEFAULTS.mode); assert.equal(o.rounds, 20); assert.equal(o.seconds, 6);
  assert.equal(o.striker, 'cr'); assert.equal(o.nameA, DEFAULTS.nameA);
  assert.equal('lang' in o, false, 'no voice'); assert.equal('orbit' in o, false, 'no hand steering');
  assert.equal(readOptions(null).rounds, 5);
  assert.equal(readOptions({ nameB: 'x'.repeat(40) }).nameB.length, 16);
});

test('shooter: the right zone is a goal, any other is saved, saying nothing is a miss', () => {
  const g = createGame(qs, { mode: 'shooter', rounds: 3, seconds: 8 }); start(g);
  assert.equal(g.phase, 'ask'); assert.equal(g.kick.correct, 1);
  assert.equal(choose(g, 9), false); assert.equal(choose(g, -1), false);
  assert.equal(choose(g, 1), true); assert.equal(g.phase, 'flight'); assert.equal(g.kick.outcome, 'goal'); assert.notEqual(g.kick.keeperZone, 1, 'the keeper dives somewhere else');
  assert.equal(choose(g, 0), false, 'one answer a kick');
  run(g, T.FLIGHT + 0.1); assert.equal(g.phase, 'result'); assert.equal(g.good, 1); assert.equal(g.right, 1);
  run(g, T.GOAL + 0.1); assert.equal(g.phase, 'ask'); assert.equal(g.k, 1);
  choose(g, 0); assert.equal(g.kick.outcome, 'saved'); assert.equal(g.kick.keeperZone, 0); assert.equal(g.kick.reason, 'wrong');
  run(g, T.FLIGHT + T.SAVE + 0.2); assert.equal(g.good, 1);
  run(g, 8.1); assert.equal(g.kick.outcome, 'miss'); assert.equal(g.kick.reason, 'timeout');
  run(g, T.FLIGHT + T.MISS + 0.2); assert.equal(g.phase, 'over'); assert.deepEqual(summary(g), { correct: 1, total: 3 });
});

test('keeper: the ball goes to the right answer; the same zone is a save', () => {
  const g = createGame(qs, { mode: 'keeper', rounds: 2, seconds: 10 }); start(g);
  assert.equal(choose(g, 1), false, 'the keeper does not shoot');
  setKeeper(g, 1); run(g, 0.5); assert.equal(g.phase, 'ask');
  assert.ok(holdFill(g) > 0);
  run(g, 2); assert.equal(g.phase, 'flight'); assert.equal(g.kick.outcome, 'saved'); assert.equal(g.kick.shotZone, 1);
  run(g, T.FLIGHT + 0.1); assert.equal(g.good, 1);
  run(g, T.SAVE + 0.1);
  setKeeper(g, 0); run(g, 3); assert.equal(g.kick.outcome, 'goal'); assert.equal(g.kick.right, false);
  run(g, T.FLIGHT + T.GOAL + 0.3); assert.equal(g.phase, 'over'); assert.equal(g.good, 1);
});

test('keeper: moving the pose resets the hold; no body at the end of the time is a goal', () => {
  const g = createGame(qs, { mode: 'keeper', rounds: 1, seconds: 6 }); start(g);
  setKeeper(g, 0); run(g, 0.6); setKeeper(g, 2); run(g, 0.6); setKeeper(g, 0); run(g, 0.6);
  assert.equal(g.phase, 'ask', 'a wandering pose never locks');
  setKeeper(g, -1); run(g, 4.4);
  assert.equal(g.phase, 'flight'); assert.equal(g.kick.keeperZone, null); assert.equal(g.kick.outcome, 'goal'); assert.equal(g.kick.reason, 'timeout');
});

test('keeper: a lock needs the minimum time first', () => {
  const g = createGame(qs, { mode: 'keeper', rounds: 1, seconds: 20 }); start(g);
  setKeeper(g, 1); run(g, T.HOLD + 0.05);
  assert.equal(g.phase, 'ask'); run(g, T.MIN_ASK); assert.equal(g.phase, 'flight');
});

test('duel: teams alternate; the computer keeper never covers the right answer, a wrong answer is saved', () => {
  const g = createGame(qs, { mode: 'duel', rounds: 2 }); start(g);
  assert.equal(g.kicks, 4); assert.equal(g.kick.shooter, 0); assert.equal(g.kick.keeper, 1);
  setKeeper(g, 3); choose(g, 1); assert.equal(g.kick.outcome, 'goal'); assert.notEqual(g.kick.keeperZone, 1, 'the body does not move the keeper'); run(g, T.FLIGHT + T.GOAL + 0.2);
  assert.deepEqual(g.scores, [1, 0]); assert.equal(g.kick.shooter, 1);
  choose(g, 3); assert.equal(g.kick.outcome, 'saved'); assert.equal(g.kick.reason, 'wrong'); assert.equal(g.kick.right, false);
  run(g, T.FLIGHT + T.SAVE + 0.2); assert.deepEqual(g.scores, [1, 0]);
  choose(g, 1); assert.equal(g.kick.reason, 'wrong');
  run(g, T.FLIGHT + T.SAVE + 0.2);
  choose(g, 1); run(g, T.FLIGHT + T.GOAL + 3);
  assert.equal(g.phase, 'over'); assert.deepEqual(g.scores, [1, 1]); assert.equal(g.winner, -1);
});

test('duel: a winner', () => {
  const g = createGame([q('1', 'A')], { mode: 'duel', rounds: 1 }); start(g);
  choose(g, 0); run(g, T.FLIGHT + T.GOAL + 0.2); choose(g, 2); run(g, T.FLIGHT + T.SAVE + 4);
  assert.equal(g.phase, 'over'); assert.equal(g.winner, 0);
});

test('shooter: holding a pose over a zone picks that answer; wandering never picks; no body at the end is a miss', () => {
  const g = createGame(qs, { mode: 'shooter', rounds: 2, seconds: 8 }); start(g);
  setKeeper(g, 0); run(g, 0.6); setKeeper(g, 2); run(g, 0.6); setKeeper(g, 0); run(g, 0.6);
  assert.equal(g.phase, 'ask', 'a wandering pose never locks'); assert.equal(holdFill(g) > 0, true);
  setKeeper(g, 1); run(g, T.HOLD + 0.1);
  assert.equal(g.phase, 'flight'); assert.equal(g.kick.shotZone, 1); assert.equal(g.kick.outcome, 'goal'); assert.equal(g.kick.reason, 'hold');
  run(g, T.FLIGHT + T.GOAL + 0.2);
  setKeeper(g, -1); run(g, 8.1); assert.equal(g.kick.outcome, 'miss'); assert.equal(g.kick.reason, 'timeout');
});
test('shooter: a held pose on a zone that does not exist picks nothing', () => {
  const g = createGame([q('1', 'A', 2)], { mode: 'shooter', rounds: 1, seconds: 8 }); start(g);
  setKeeper(g, 5); run(g, 3); assert.equal(g.phase, 'ask');
});
test('duel: the shooting team picks by pose too', () => {
  const g = createGame(qs, { mode: 'duel', rounds: 1 }); start(g);
  setKeeper(g, 1); run(g, T.MIN_ASK + 0.1); assert.equal(g.phase, 'flight'); assert.equal(g.kick.outcome, 'goal');
});

test('few questions repeat; none ends at once; 2 answers (true/false) work', () => {
  const g = createGame([q('1', 'A', 2)], { mode: 'shooter', rounds: 3 }); start(g);
  for (let i = 0; i < 3; i++) { assert.equal(g.kick.q.id, '1'); choose(g, 0); run(g, 9); }
  assert.equal(g.phase, 'over'); assert.equal(stars(g), 3);
  const e = createGame([], {}); start(e); assert.equal(e.phase, 'over');
});

test('intro: every kick opens with a scene before the question; the timer starts after it; it can be skipped', () => {
  const g = makeGame(qs, { mode: 'shooter', rounds: 2, seconds: 8, replay: false }); start(g);
  assert.equal(g.phase, 'intro'); assert.equal(g.kick.introLen, T.INTRO_FIRST); assert.equal(g.kick.open, T.OPEN);
  assert.equal(choose(g, 1), false, 'nothing can be answered in the scene');
  setKeeper(g, 1); run(g, T.INTRO_FIRST - 0.2); assert.equal(g.phase, 'intro');
  run(g, 0.3); assert.equal(g.phase, 'ask'); assert.equal(g.t < 0.15, true, 'the question timer starts at zero');
  choose(g, 1); run(g, T.FLIGHT + T.GOAL + 0.2);
  assert.equal(g.phase, 'intro'); assert.equal(g.kick.introLen, T.INTRO, 'a shorter scene after the first kick'); assert.equal(g.kick.open, 0);
  assert.equal(skipIntro(g), true); assert.equal(g.phase, 'ask'); assert.equal(skipIntro(g), false);
});
test('intro: a teacher can turn the scenes off', () => {
  assert.equal(readOptions({ intro: false }).intro, false); assert.equal(readOptions({}).intro, true);
  const g = makeGame(qs, { intro: false, mode: 'shooter' }); start(g); assert.equal(g.phase, 'ask');
});

test('replay: a goal (or a save in keeper mode) gets a slow highlight before the next kick; a miss does not; it can be skipped or turned off', () => {
  const g = makeGame(qs, { mode: 'shooter', rounds: 3, intro: false }); start(g);
  choose(g, 1); run(g, T.FLIGHT + 0.1); assert.equal(highlight(g), true);
  run(g, T.GOAL + 0.1); assert.equal(g.phase, 'replay'); assert.equal(g.k, 0, 'still the same kick');
  assert.equal(choose(g, 0), false); run(g, T.REPLAY - 0.2); assert.equal(g.phase, 'replay'); run(g, 0.3); assert.equal(g.phase, 'ask'); assert.equal(g.k, 1);
  choose(g, 0); run(g, T.FLIGHT + 0.1); assert.equal(highlight(g), false, 'a saved shot is no highlight for the shooter');
  run(g, T.SAVE + 0.2); assert.equal(g.phase, 'ask');
  run(g, 15.1); run(g, T.FLIGHT + T.MISS + 0.2); assert.equal(g.phase, 'over');
  const h = makeGame(qs, { mode: 'shooter', rounds: 2, intro: false }); start(h); choose(h, 1); run(h, T.FLIGHT + T.GOAL + 0.2);
  assert.equal(h.phase, 'replay'); assert.equal(skipScene(h), true); assert.equal(h.phase, 'ask'); assert.equal(h.k, 1);
  const k = makeGame(qs, { mode: 'keeper', rounds: 2, intro: false }); start(k); setKeeper(k, 1); run(k, 3); run(k, T.FLIGHT + T.SAVE + 0.2);
  assert.equal(k.phase, 'replay', 'the keeper mode replays the save');
  const off = makeGame(qs, { mode: 'shooter', rounds: 2, intro: false, replay: false }); start(off); choose(off, 1); run(off, T.FLIGHT + T.GOAL + 0.2); assert.equal(off.phase, 'ask');
  assert.equal(readOptions({ replay: false }).replay, false); assert.equal(readOptions({}).replay, true);
});
test('replay: the last kick replays too, then the game ends', () => {
  const g = makeGame(qs, { mode: 'shooter', rounds: 1, intro: false }); start(g); choose(g, 1); run(g, T.FLIGHT + T.GOAL + 0.2);
  assert.equal(g.phase, 'replay'); run(g, T.REPLAY + 0.2); assert.equal(g.phase, 'over');
});
