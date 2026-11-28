import { connect } from './bridge.js';
import { createGame, readOptions, start, step, setKeeper, summary, holdFill } from './sim.js';
import { byId, KEEPER_KITS } from './characters.js';
import { layout } from './zones.js';
import { createStage } from './scene.js';
import { createView } from './ui.js';
import { createSound } from './sound.js';

const root = document.getElementById('scene');

let locale = 'vi'; let mode = 'play'; let options = readOptions({}); let questions = []; let skipped = 0;
let sel = { mode: options.mode, striker: options.striker, keeper: options.keeper, kit: options.kit };
let g = createGame([], options);
let cam = 'off'; let started = false;
let lastKick = null; let lastPhase = 'ready'; let finishedSent = false;
let modelZone = -1; let modelAt = -1e9;
/** The model's input keys are A to F, one per goal zone (the same order as the answers). */
const zoneOfKey = (key) => { const i = 'ABCDEF'.indexOf(String(key).toUpperCase()); return i >= 0 && i < lay.n ? i : -1; };
const MODEL_MS = 900; // a model reading counts this long without a fresh one
let lay = layout(4); let castInfo = null;

const sound = createSound(window);
const effective = () => readOptions({ ...options, ...sel });

const bridge = connect(window, {
  onInit(info) {
    locale = info.locale; mode = info.mode; options = readOptions(info.options); questions = info.questions; skipped = info.skipped;
    sel = { mode: options.mode, striker: options.striker, keeper: options.keeper, kit: options.kit };
    view.setLocale(locale); reset(false);
  },
  onStatus(state) { cam = state === 'ready' ? 'on' : state === 'loading' ? 'loading' : 'off'; if (cam !== 'on') modelZone = -1; },
  onResult(key) { const z = zoneOfKey(key); if (z >= 0) { modelZone = z; modelAt = performance.now(); } },
  onEmpty() { modelZone = -1; },
  onFrame(scores) {
    let best = -1; let bs = 0.5;
    for (const k of Object.keys(scores)) { const z = zoneOfKey(k); if (z >= 0 && scores[k] > bs) { bs = scores[k]; best = z; } }
    modelZone = best; if (best >= 0) modelAt = performance.now();
  },
});

const view = createView(root, {
  onStart: begin,
  onReplay() { sound.unlock(); bridge.again(); finishedSent = false; reset(true); },
  onSelect(p) { sel = { ...sel, ...p }; if (mode === 'setup') { options = readOptions({ ...options, ...sel }); bridge.saveOptions(options); } reset(false); },
  onMute() { sound.toggle(); },
  onOptions(o) { options = readOptions(o); sel = { mode: options.mode, striker: options.striker, keeper: options.keeper, kit: options.kit }; bridge.saveOptions(options); reset(false); },
});

let stage = null; let noGL = false;
try { stage = createStage(root); root.insertBefore(stage.renderer.domElement, root.firstChild); } catch (e) { noGL = true; root.insertAdjacentHTML('afterbegin', '<div class="nogl">Thiết bị này không vẽ được 3D (WebGL).<br>This device cannot draw 3D (WebGL).</div>'); }

function castSel() { if (stage) { const o = effective(); stage.cast(o.striker, o.keeper, o.kit); } }
function reset(autoStart) {
  g = createGame(questions, effective()); castSel(); lastKick = null; lastPhase = 'ready'; verdictReset();
  if (autoStart) { start(g); afterStart(); }
}
function verdictReset() { /* the view re-reads the game each frame */ }

function begin() { sound.unlock(); started = true; finishedSent = false; reset(false); start(g); afterStart(); }
function afterStart() { started = true; }

function onNewKick() {
  const k = g.kick; lay = layout(k.n); k.shooterSide = g.k % 2 ? 1 : -1;
  modelZone = -1;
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
  // the camera is the only input: with nobody to wait for, a play session starts by itself once the camera sees
  if (mode === 'play' && g.phase === 'ready' && cam === 'on' && questions.length) begin();
  // the zone the body points at (the pose model's answer), for every mode
  const live = modelZone >= 0 && now - modelAt <= MODEL_MS;
  const zone = live ? modelZone : -1;
  setKeeper(g, g.phase === 'ask' ? zone : -1);
  if (g.phase !== 'ready' && g.phase !== 'over') step(g, dt);
  if (g.kick !== lastKick && g.kick) { lastKick = g.kick; onNewKick(); }
  if (g.phase !== lastPhase) {
    if (g.phase === 'ask') sound.whistle();
    else if (g.phase === 'replay') sound.whoosh();
    else if (g.phase === 'flight') sound.kick();
    else if (g.phase === 'result') { const o = g.kick.outcome; if (o === 'goal') (g.mode === 'keeper' ? sound.miss() : sound.goal()); else if (o === 'saved') (g.mode === 'keeper' ? sound.goal() : sound.save()); else sound.miss(); }
    else if (g.phase === 'over') { sound.win(); if (!finishedSent) { finishedSent = true; bridge.finish(summary(g)); } started = false; }
    lastPhase = g.phase;
  }
  const rects = stage && !noGL ? stage.zoneScreen() : [];
  const ui = { cam, zone, pose: null, sel: sel, opts: effective(), cast: castInfo, mode, locale, nq: questions.length, skipped, sound: sound.on };
  ui.opts = options;
  if (stage) stage.update({ phase: g.phase === 'over' ? 'ask' : g.phase, t: g.t, now: now / 1000, kick: g.kick || idleKick, layout: lay, live: zone, hot: null, fill: holdFill(g), orbit: { yaw: 0, pitch: 0 }, mode: g.mode }, dt);
  view.frame(g, ui, rects);
  requestAnimationFrame(frame);
}

// a stage with nothing to play yet still shows the pitch: a throwaway kick lets the scene draw
let idleKick = null;
function prime() { if (!stage) return; const fake = { q: { choices: [1, 2, 3, 4], answer: 'A' }, n: 4, correct: 0, shooter: 0, keeper: 1, shotZone: null, keeperZone: null, outcome: null }; g.kick = fake; onNewKick(); lastKick = fake; g.kick = null; idleKick = fake; }
prime();

let fitW = 0; let fitH = 0;
function fit() { fitW = window.innerWidth; fitH = window.innerHeight; if (!fitW || !fitH) return; const s = Math.min(fitW / 1280, fitH / 720); root.style.transform = 'translate(-50%,-50%) scale(' + s + ')'; }
window.addEventListener('resize', fit); fit();
requestAnimationFrame(frame);
