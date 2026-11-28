import { connect } from './bridge.js';
import { createGame, readOptions, start, step, choose, setKeeper, summary, holdFill, skipScene, T } from './sim.js';
import { byId, KEEPER_KITS } from './characters.js';
import { layout, cellAt } from './zones.js';
import { pickChoice, words } from './match.js';
import { createOrbit } from './pose.js';
import { createStage } from './scene.js';
import { createView } from './ui.js';
import { createSound } from './sound.js';

const COMMIT_MS = 550; // an answer that stays the same this long counts (a settled line counts at once)
const root = document.getElementById('scene');

let locale = 'vi'; let mode = 'play'; let options = readOptions({}); let questions = []; let skipped = 0;
let sel = { mode: options.mode, striker: options.striker, keeper: options.keeper, kit: options.kit };
let g = createGame([], options);
let mic = { state: 'wait', heard: '' }; let cam = 'off'; let camAllowed = true;
let line = []; let consumed = 0; let hot = null; let hotSince = 0; let hotFinal = false;
let wantListen = false; let handsOn = false; let started = false;
let lastKick = null; let lastPhase = 'ready'; let finishedSent = false;
let modelZone = -1; let modelAt = -1e9; let manualZone = -1; let manualUntil = 0; let hoverZone = -1;
const orbit = createOrbit();
/** The model's input keys are A to F, one per goal zone (the same order as the answers). */
const zoneOfKey = (key) => { const i = 'ABCDEF'.indexOf(String(key).toUpperCase()); return i >= 0 && i < lay.n ? i : -1; };
const MODEL_MS = 900; // a model reading counts this long without a fresh one
let lay = layout(4); let castInfo = null;

const sound = createSound(window);
const speechLang = () => (options.lang !== 'auto' ? options.lang : locale === 'en' ? 'en-US' : 'vi-VN');
const effective = () => readOptions({ ...options, ...sel });

const bridge = connect(window, {
  onInit(info) {
    locale = info.locale; mode = info.mode; options = readOptions(info.options); questions = info.questions; skipped = info.skipped; camAllowed = info.camera;
    sel = { mode: options.mode, striker: options.striker, keeper: options.keeper, kit: options.kit };
    view.setLocale(locale); reset(false);
  },
  onSpeech(s) {
    if (!s.available || s.error) { mic = { state: 'off', heard: '' }; return; }
    mic = { state: 'on', heard: mic.heard };
    const next = words(s.text);
    const keep = Math.max(0, consumed - 2);
    if (next.length < consumed || line.slice(0, keep).join(' ') !== next.slice(0, keep).join(' ')) consumed = 0;
    line = next;
    const tail = line.slice(consumed);
    const raw = s.text.split(/\s+/).filter(Boolean);
    mic.heard = raw.slice(-Math.min(tail.length, 8)).join(' ');
    hear(tail.join(' '), s.final);
  },
  onStatus(state) { cam = state === 'ready' ? 'on' : state === 'loading' ? 'loading' : 'off'; if (cam !== 'on') modelZone = -1; },
  onResult(key) { if (g.mode === 'shooter') return; const z = zoneOfKey(key); if (z >= 0) { modelZone = z; modelAt = performance.now(); } },
  onEmpty() { modelZone = -1; },
  onFrame(scores) {
    if (g.mode === 'shooter') return;
    let best = -1; let bs = 0.5;
    for (const k of Object.keys(scores)) { const z = zoneOfKey(k); if (z >= 0 && scores[k] > bs) { bs = scores[k]; best = z; } }
    modelZone = best; if (best >= 0) modelAt = performance.now();
  },
  onHand(list, available) {
    if (!available || !handsOn) return;
    // the page's landmarks are already mirrored; pose.js reads the camera's own side, so turn x back
    orbit.update(list.map((h) => h.map((p) => ({ ...p, x: 1 - p.x }))), performance.now());
  },
});

const view = createView(root, {
  onStart: begin,
  onReplay() { sound.unlock(); bridge.again(); finishedSent = false; reset(true); },
  onSelect(p) { sel = { ...sel, ...p }; if (mode === 'setup') { options = readOptions({ ...options, ...sel }); bridge.saveOptions(options); } reset(false); },
  onTap(i) { sound.unlock(); if (g.mode === 'keeper') pointZone(i); else if (g.phase === 'ask') choose(g, i); },
  onHover(i) { hoverZone = i; if (i >= 0 && g.mode !== 'shooter') pointZone(i); },
  onMute() { sound.toggle(); },
  onOptions(o) { options = readOptions(o); sel = { mode: options.mode, striker: options.striker, keeper: options.keeper, kit: options.kit }; bridge.saveOptions(options); reset(false); if (started) syncInputs(); },
});

let stage = null; let noGL = false;
try { stage = createStage(root); root.insertBefore(stage.renderer.domElement, root.firstChild); } catch (e) { noGL = true; root.insertAdjacentHTML('afterbegin', '<div class="nogl">Thiết bị này không vẽ được 3D (WebGL).<br>This device cannot draw 3D (WebGL).</div>'); }

function pointZone(i) { manualZone = i; manualUntil = performance.now() + 2500; }

function castSel() { if (stage) { const o = effective(); stage.cast(o.striker, o.keeper, o.kit); } }
function reset(autoStart) {
  g = createGame(questions, effective()); castSel(); hot = null; consumed = line.length; lastKick = null; lastPhase = 'ready'; verdictReset();
  if (autoStart) { start(g); afterStart(); }
}
function verdictReset() { /* the view re-reads the game each frame */ }

function begin() { sound.unlock(); started = true; finishedSent = false; wantListen = true; reset(false); start(g); afterStart(); syncInputs(); }
function afterStart() { consumed = line.length; hot = null; mic.heard = ''; started = true; syncInputs(); }

/** Asks the page for the right sense: the model's pose answers for the keeper (they just arrive), the hand for the shooter's view, the voice when someone shoots. */
function syncInputs() {
  const m = g.mode; const want = m === 'shooter' && options.orbit && camAllowed;
  if (want !== handsOn) { handsOn = want; bridge.askHands(want); }
  if (m === 'shooter') modelZone = -1;
  const listen = m !== 'keeper'; if (listen !== (wantListen && started)) { wantListen = listen; }
  bridge.listen(listen, speechLang());
}

function hear(text, final) {
  const k = g.kick; if (g.phase !== 'ask' || !k || g.mode === 'keeper' || !text) return;
  const p = pickChoice(text, k.q.choices, k.q.type);
  const idx = p ? k.q.choices.findIndex((c) => c.key === p.key) : -1;
  if (idx < 0) { if (final) hot = null; return; }
  if (hot !== idx) { hot = idx; hotSince = performance.now(); }
  hotFinal = !!final;
}

window.addEventListener('keydown', (e) => {
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  sound.unlock();
  if (g.phase === 'ready' && (e.key === 'Enter' || e.key === ' ')) { if (questions.length) begin(); e.preventDefault(); return; }
  if ((g.phase === 'intro' || g.phase === 'replay') && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { skipScene(g); e.preventDefault(); return; }
  if (g.phase !== 'ask') return;
  const k = e.key;
  const L = lay; const cur = manualZone >= 0 ? L.cells[manualZone] : L.cells[cellAt(L, Math.floor(L.cols / 2), L.rows - 1)];
  const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[k];
  if (move && g.mode !== 'shooter') { pointZone(cellAt(L, cur.col + move[0], cur.row + move[1])); e.preventDefault(); return; }
  if (g.mode !== 'keeper') {
    let i = '123456'.indexOf(k); if (i < 0) i = g.kick.q.choices.findIndex((c) => c.key.toLowerCase() === k.toLowerCase());
    if (i < 0) i = 'abcdef'.indexOf(k.toLowerCase());
    if (i >= 0 && i < g.kick.n) { choose(g, i); e.preventDefault(); }
  }
});

function onNewKick() {
  const k = g.kick; lay = layout(k.n); k.shooterSide = g.k % 2 ? 1 : -1;
  manualZone = -1; modelZone = -1; hot = null; consumed = line.length; mic.heard = '';
  if (stage) {
    stage.setLayout(lay);
    const duel = g.mode === 'duel'; const o = g.opts;
    const shooterId = duel && k.shooter === 1 ? o.keeper : o.striker; const keeperId = duel && k.shooter === 1 ? o.striker : o.keeper;
    stage.cast(shooterId, keeperId, o.kit);
    castInfo = { shooter: byId(shooterId), keeper: byId(keeperId), keeperColor: (KEEPER_KITS[o.kit] || KEEPER_KITS.green).main, team: duel ? (k.shooter === 0 ? o.nameA : o.nameB) : '' };
  }
}

let prev = performance.now();
function frame(ts) {
  if (window.innerWidth !== fitW || window.innerHeight !== fitH) fit();
  const now = performance.now(); const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  // a spoken answer that stayed the same, or a final line
  if (g.phase === 'ask' && g.mode !== 'keeper' && hot !== null && (hotFinal || now - hotSince >= COMMIT_MS)) { const i = hot; hot = null; if (choose(g, i)) mic.heard = ''; }
  // the keeper's zone: the body, or the arrow keys / the mouse for a moment
  const live = modelZone >= 0 && now - modelAt <= MODEL_MS;
  let zone = live ? modelZone : -1; if (now < manualUntil && manualZone >= 0) zone = manualZone; else if (hoverZone >= 0 && g.mode !== 'shooter' && !live) zone = hoverZone;
  if (g.mode !== 'shooter') setKeeper(g, g.phase === 'ask' ? zone : -1);
  if (g.phase !== 'ready' && g.phase !== 'over') step(g, dt);
  if (g.kick !== lastKick && g.kick) { lastKick = g.kick; onNewKick(); }
  if (g.phase !== lastPhase) {
    if (g.phase === 'ask') { sound.whistle(); consumed = line.length; hot = null; mic.heard = ''; }
    else if (g.phase === 'replay') sound.whoosh();
    else if (g.phase === 'flight') sound.kick();
    else if (g.phase === 'result') { const o = g.kick.outcome; if (o === 'goal') (g.mode === 'keeper' ? sound.miss() : sound.goal()); else if (o === 'saved') (g.mode === 'keeper' ? sound.goal() : sound.save()); else sound.miss(); }
    else if (g.phase === 'over') { sound.win(); if (!finishedSent) { finishedSent = true; bridge.finish(summary(g)); } if (handsOn) { handsOn = false; bridge.askHands(false); } bridge.listen(false); started = false; }
    lastPhase = g.phase;
  }
  const o = orbit.state(now); const orbitOn = handsOn;
  const rects = stage && !noGL ? stage.zoneScreen() : [];
  const ui = { mic, cam, zone, hot: g.phase === 'ask' && g.mode !== 'keeper' ? hot : null, pose: null, sel: sel, opts: effective(), cast: castInfo, mode, locale, nq: questions.length, skipped, orbitOn, sound: sound.on };
  ui.opts = options;
  if (stage) stage.update({ phase: g.phase === 'over' ? 'ask' : g.phase, t: g.t, now: now / 1000, kick: g.kick || idleKick, layout: lay, live: zone, hot: ui.hot, fill: holdFill(g), orbit: orbitOn ? { yaw: o.yaw, pitch: o.pitch } : { yaw: 0, pitch: 0 }, mode: g.mode }, dt);
  view.frame(g, ui, rects);
  requestAnimationFrame(frame);
}

// a stage with nothing to play yet still shows the pitch: a throwaway kick lets the scene draw
let idleKick = null;
function prime() { if (!stage) return; const fake = { q: { choices: [1, 2, 3, 4], answer: 'A' }, n: 4, correct: 0, shooter: 0, keeper: 1, shotZone: null, keeperZone: null, outcome: null }; g.kick = fake; onNewKick(); lastKick = fake; g.kick = null; idleKick = fake; }
prime();

let fitW = 0; let fitH = 0;
root.addEventListener('pointerdown', (e) => { if ((g.phase === 'intro' || g.phase === 'replay') && !(e.target.closest && e.target.closest('button'))) { sound.unlock(); skipScene(g); } });
function fit() { fitW = window.innerWidth; fitH = window.innerHeight; if (!fitW || !fitH) return; const s = Math.min(fitW / 1280, fitH / 720); root.style.transform = 'translate(-50%,-50%) scale(' + s + ')'; }
window.addEventListener('resize', fit); fit();
requestAnimationFrame(frame);
