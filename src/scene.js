// The 3D stadium at real scale (goal 7.32 × 2.44 m, spot 11 m, ball 22 cm): pitch with its lines, goal and net, stands and crowd, floodlights,
// a referee, the ball, two footballers and a broadcast-style camera the hand can steer. It draws what the game state says (phase + time).
import * as THREE from 'three';
import { canvasTex, buildFigure, applyPose, POSES } from './figure.js';
import { byId } from './characters.js';
import { GOAL_W, GOAL_H, cellWorld } from './zones.js';
import { T } from './sim.js';

const SPOT_Z = 11; const BALL_R = 0.11; const LAUNCH = 0.5; const GOAL_DEPTH = 1.8; const KEEP_Z = 0.3;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
const easeOut = (x) => 1 - (1 - clamp(x, 0, 1)) ** 3;
const rnd = (() => { let s = 12345; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();

const REF = { id: 'ref', name: '', number: '', size: 1.0, skin: '#d6a07a', hair: { style: 'short', color: '#1c1410' }, beard: null, brow: 'soft', celebrate: 'siu',
  kit: { main: '#f0d83a', pattern: 'plain', stripe: '#f0d83a', trim: '#111111', shorts: '#111111', socks: '#111111', boots: '#111111' } };

function pitchTexture() {
  const SPAN = 60; const Z0 = -6; const px = 2048 / SPAN; // 60 × 60 m
  return canvasTex(2048, 2048, (g) => {
    for (let i = 0; i < 11; i++) { g.fillStyle = i % 2 ? '#3c8f3f' : '#46a047'; g.fillRect(0, i * (2048 / 11), 2048, 2048 / 11 + 1); }
    // mown grain
    g.globalAlpha = 0.05; for (let i = 0; i < 1800; i++) { g.fillStyle = i % 2 ? '#fff' : '#000'; g.fillRect(Math.random() * 2048, Math.random() * 2048, 1, 8 + Math.random() * 10); } g.globalAlpha = 1;
    g.strokeStyle = '#f4f7f2'; g.lineWidth = 7; g.lineJoin = 'miter';
    const X = (x) => (x + SPAN / 2) * px; const Z = (z) => (z - Z0) * px;
    g.beginPath(); g.moveTo(X(-30), Z(0)); g.lineTo(X(30), Z(0)); g.stroke(); // goal line
    g.strokeRect(X(-9.16), Z(0), 18.32 * px, 5.5 * px); // six-yard box
    g.strokeRect(X(-20.16), Z(0), 40.32 * px, 16.5 * px); // penalty area
    const a0 = Math.acos((16.5 - SPOT_Z) / 9.15); // the D: the part of the 9.15 m circle outside the area
    g.beginPath(); g.arc(X(0), Z(SPOT_Z), 9.15 * px, Math.PI / 2 - a0, Math.PI / 2 + a0); g.stroke();
    g.fillStyle = '#f4f7f2'; g.beginPath(); g.arc(X(0), Z(SPOT_Z), 0.11 * px * 1.2, 0, 7); g.fill();
  });
}
function netTexture() {
  return canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
}
function boardTexture() {
  return canvasTex(2048, 128, (g, w, h) => {
    const cols = ['#d62839', '#0b3c5d', '#f4a259', '#1d2d44', '#6a4c93', '#1982c4', '#2a9d8f', '#e63946']; const words = ['JULY', 'BOOKS', 'SLIDES', 'LIVE', 'JULY', 'AI LAB', 'STUDIO', 'PICKS'];
    for (let i = 0; i < 8; i++) { g.fillStyle = cols[i]; g.fillRect(i * 256, 0, 256, h); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.25)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(i * 256, 0, 256, h); g.fillStyle = '#fff'; g.font = '900 54px "Be Vietnam Pro", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(words[i], i * 256 + 128, 66); }
  });
}
function skyTexture() {
  return canvasTex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#050b1c'); gr.addColorStop(0.6, '#10234a'); gr.addColorStop(1, '#27487d'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
}
function ballTexture() {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#fbfbfb'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b2230';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const x = c * 86 + (r % 2) * 43; const y = 40 + r * 88; g.beginPath(); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); } g.closePath(); g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(i * 43, 128, 60, 0, 6.3); g.stroke(); }
  });
}

export function createStage(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(1280, 720, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.domElement.className = 'stage3d'; host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = skyTexture(); scene.fog = new THREE.Fog(0x142a52, 70, 170);
  const camera = new THREE.PerspectiveCamera(22, 16 / 9, 0.1, 300);

  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x3a6a38, 1.25));
  const sun = new THREE.DirectionalLight(0xfff4de, 2.6); sun.position.set(-14, 26, 22); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 22, bottom: -8, near: 1, far: 80 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun); scene.add(sun.target); sun.target.position.set(0, 0, 6);
  const fill = new THREE.DirectionalLight(0xbcd4ff, 0.7); fill.position.set(18, 14, 10); scene.add(fill);

  // pitch + grass beyond
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x2c6a31, roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.set(0, -0.02, 0); grass.receiveShadow = true; scene.add(grass);
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 0.95 })); pitch.rotation.x = -Math.PI / 2; pitch.position.set(0, 0, 24); pitch.receiveShadow = true; scene.add(pitch);

  // goal: round posts and bar (12 cm), a box of net
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const goal = new THREE.Group(); scene.add(goal);
  const post = (x) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, GOAL_H + 0.06, 16), white); m.position.set(x, GOAL_H / 2, 0); m.castShadow = true; goal.add(m); };
  post(-GOAL_W / 2); post(GOAL_W / 2);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, GOAL_W + 0.12, 16), white); bar.rotation.z = Math.PI / 2; bar.position.set(0, GOAL_H, 0); bar.castShadow = true; goal.add(bar);
  const stay = new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.5 });
  for (const s of [-1, 1]) {
    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, GOAL_H, 8), stay); back.position.set(s * GOAL_W / 2, GOAL_H / 2, -GOAL_DEPTH); goal.add(back);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, GOAL_DEPTH, 8), stay); top.rotation.x = Math.PI / 2; top.position.set(s * GOAL_W / 2, GOAL_H, -GOAL_DEPTH / 2); goal.add(top);
  }
  const bottomBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, GOAL_W, 8), stay); bottomBar.rotation.z = Math.PI / 2; bottomBar.position.set(0, 0.02, -GOAL_DEPTH); goal.add(bottomBar);
  const nt = netTexture();
  const netMat = (rx, ry) => { const t = nt.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, opacity: 0.5, depthWrite: false }); };
  const backNet = new THREE.Group(); goal.add(backNet);
  const bn = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_W, GOAL_H), netMat(GOAL_W * 9, GOAL_H * 9)); bn.position.set(0, GOAL_H / 2, -GOAL_DEPTH); backNet.add(bn);
  const tn = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_W, GOAL_DEPTH), netMat(GOAL_W * 9, GOAL_DEPTH * 9)); tn.rotation.x = Math.PI / 2; tn.position.set(0, GOAL_H, -GOAL_DEPTH / 2); goal.add(tn);
  for (const s of [-1, 1]) { const sn = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_H), netMat(GOAL_DEPTH * 9, GOAL_H * 9)); sn.rotation.y = Math.PI / 2; sn.position.set(s * GOAL_W / 2, GOAL_H / 2, -GOAL_DEPTH / 2); goal.add(sn); }

  // zone highlights on the goal mouth
  const zoneGroup = new THREE.Group(); zoneGroup.position.z = 0.04; scene.add(zoneGroup); let zones = [];
  const ui = { lay: null };
  function setLayout(lay) {
    zones.forEach((zz) => zoneGroup.remove(zz.mesh)); zones = [];
    for (const c of lay.cells) {
      const w = cellWorld(lay, c.i); const m = new THREE.Mesh(new THREE.PlaneGeometry(w.w - 0.06, w.h - 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.position.set(w.x, w.y, 0); zoneGroup.add(m); zones.push({ mesh: m, w });
    }
    ui.lay = lay;
  }

  // LED boards, stands, crowd, floodlights
  const boardMat = (len) => { const t = boardTexture(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(len / (0.9 * 16), 1); return new THREE.MeshBasicMaterial({ map: t }); };
  const boards = new THREE.Mesh(new THREE.BoxGeometry(70, 0.9, 0.15), boardMat(70)); boards.position.set(0, 0.45, -7); scene.add(boards);
  for (const x of [-34, 34]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 70), boardMat(70)); b.position.set(x, 0.45, 25); scene.add(b); }
  const concrete = new THREE.MeshStandardMaterial({ color: 0x59627a, roughness: 0.9 });
  const TIERS = 9; const TH = 0.8; const TD = 1.0;
  const stand = (len, x, z, ry) => { const g = new THREE.Group(); for (let i = 0; i < TIERS; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(len, TH, TD), concrete); s.position.set(0, TH / 2 + i * TH, -i * TD); g.add(s); } g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); };
  stand(70, 0, -8.5, 0); stand(70, -35.5, 25, Math.PI / 2); stand(70, 35.5, 25, -Math.PI / 2);
  const crowdN = 2600; const crowd = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.17, 0.3, 3, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), crowdN); const seeds = [];
  const dummy = new THREE.Object3D(); const pal = ['#f4d35e', '#ee6055', '#60d394', '#4cc9f0', '#f8f9fa', '#ff9b71', '#b388eb', '#c8102e', '#1d3a8a'];
  for (let i = 0; i < crowdN; i++) {
    const side = i % 3; const row = Math.floor(rnd() * TIERS); let x; const y = 1.15 + row * TH; let zz;
    if (side === 0) { x = (rnd() - 0.5) * 68; zz = -8.5 - row * TD - 0.1; } else if (side === 1) { x = -35.5 - row * TD - 0.1; zz = rnd() * 68 - 9; } else { x = 35.5 + row * TD + 0.1; zz = rnd() * 68 - 9; }
    seeds.push({ x, y, z: zz, ph: rnd() * 6.28, sp: 3 + rnd() * 4 }); crowd.setColorAt(i, new THREE.Color(pal[Math.floor(rnd() * pal.length)]));
  }
  scene.add(crowd);
  for (const [x, zz] of [[-40, -14], [40, -14], [-40, 62], [40, 62]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 30, 10), new THREE.MeshStandardMaterial({ color: 0x8c96a8, roughness: 0.6 })); p.position.set(x, 15, zz); scene.add(p);
    const rig = new THREE.Group(); rig.position.set(x, 31, zz); rig.lookAt(0, 0, 20);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.2), new THREE.MeshBasicMaterial({ color: 0xfffbe8 })); l.position.set((i - 1.5) * 1.3, (j - 1) * 1.1, 0); rig.add(l); }
    scene.add(rig);
  }

  // confetti for a goal: a pure function of the time since the goal
  const conN = 140; const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.1, 0.06), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), conN); const cs = [];
  for (let i = 0; i < conN; i++) { cs.push({ x: (rnd() - 0.5) * 7, vx: (rnd() - 0.5) * 2.4, vy: 2.2 + rnd() * 3, vz: 0.5 + rnd() * 2, ph: rnd() * 6, sp: 4 + rnd() * 6 }); confetti.setColorAt(i, new THREE.Color(pal[i % pal.length])); }
  confetti.visible = false; confetti.frustumCulled = false; scene.add(confetti);

  // ball
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 32, 20), new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.45 })); ball.castShadow = true; scene.add(ball);
  const spot = new THREE.Vector3(0, BALL_R, SPOT_Z);

  // figures, cached by who and in which kit; the referee is always there
  const figs = new Map();
  function figure(id, role, kit) {
    const key = id + ':' + role + ':' + (role === 'keeper' ? kit : '');
    if (!figs.has(key)) { const f = buildFigure(id === 'ref' ? REF : byId(id), role, kit); f.root.visible = false; scene.add(f.root); figs.set(key, f); }
    return figs.get(key);
  }
  const ref = figure('ref', 'striker', 'green'); ref.root.visible = true; ref.root.position.set(4.2, 0, 6);
  let striker = null; let keeper = null;
  function cast(shooterId, keeperId, kit) {
    for (const [k, f] of figs) if (k.indexOf('ref:') !== 0) f.root.visible = false;
    striker = figure(shooterId, 'striker', kit); keeper = figure(keeperId, 'keeper', kit);
    striker.root.visible = keeper.root.visible = true;
  }
  const face = (root, x, zz) => Math.atan2(x - root.position.x, zz - root.position.z);

  // celebration effects: a pure function of the time since the goal, one look per star
  const sprite = (draw) => canvasTex(64, 64, (g) => draw(g));
  const glowTex = sprite((g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const starTex = sprite((g) => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2; const rr = i % 2 ? 11 : 29; g.lineTo(32 + Math.cos(a) * rr, 32 + Math.sin(a) * rr); } g.closePath(); g.fill(); });
  const boltTex = sprite((g) => { g.fillStyle = '#fff'; g.beginPath(); [[38, 2], [14, 36], [29, 36], [22, 62], [50, 24], [33, 24], [44, 2]].forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); });
  const noteTex = sprite((g) => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(22, 48, 11, 8, -0.4, 0, 7); g.fill(); g.fillRect(30, 10, 5, 38); g.beginPath(); g.moveTo(35, 10); g.quadraticCurveTo(52, 16, 48, 34); g.quadraticCurveTo(44, 24, 35, 24); g.fill(); });
  const FXN = 150; const fxSeeds = Array.from({ length: FXN }, () => [rnd(), rnd(), rnd(), rnd()]);
  const mkPoints = (size) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FXN * 3), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(FXN * 3), 3)); const mat = new THREE.PointsMaterial({ size, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }); const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.visible = false; scene.add(p); return p; };
  const fxGlow = mkPoints(1.0); const fxShape = mkPoints(0.5);
  const fxRings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.visible = false; scene.add(m); return m; });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.1, 14, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0xcfe9ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); beam.visible = false; scene.add(beam);
  const FX = {
    siu: { shape: starTex, glow: [{ b0: 0.55, span: 0.35, life: 0.9, sp: [0.8, 2.3], up: [3, 6], g: 6, y0: 0.8, pal: ['#ff6a00', '#ffb703', '#ff3b30'] }, { b0: 1.3, span: 0.12, life: 0.9, sp: [2.5, 6.5], up: [0.5, 2.5], g: 6, y0: 0.3, pal: ['#ff6a00', '#ffb703', '#fff1a8'] }], sh: [{ b0: 1.3, span: 0.3, life: 1.2, sp: [1.5, 4], up: [2, 5], g: 5, y0: 0.6, pal: ['#ffd60a', '#fff1a8', '#ff3b30'] }], rings: [[1.3, '#ffb703'], [1.45, '#ff3b30']] },
    sky: { shape: starTex, glow: [{ b0: 0.4, span: 1.8, life: 1.6, sp: [0, 0.4], up: [0.6, 1.4], g: -0.2, y0: 0.2, rad: 0.7, pal: ['#bfe3ff', '#ffffff', '#ffe9a8'] }], sh: [{ b0: 0.4, span: 1.9, life: 1.5, sp: [0, 0.3], up: [0.8, 1.8], g: -0.2, y0: 0.3, rad: 0.6, pal: ['#ffffff', '#8fd3ff', '#ffe9a8'] }], rings: [[0.5, '#8fd3ff'], [1.0, '#ffffff']], beam: true },
    cross: { shape: boltTex, glow: [{ b0: 0.55, span: 0.2, life: 0.6, sp: [3, 8], up: [-1, 3], g: 0, y0: 1.1, pal: ['#3b82f6', '#ffffff', '#ff3b30'] }, { b0: 1.1, span: 0.2, life: 0.6, sp: [3, 8], up: [-1, 3], g: 0, y0: 1.1, pal: ['#3b82f6', '#ffffff', '#ff3b30'] }], sh: [{ b0: 0.55, span: 0.25, life: 0.6, sp: [3, 9], up: [-1, 3.5], g: 0, y0: 1.1, pal: ['#bcd7ff', '#ff6b6b', '#ffffff'] }, { b0: 1.1, span: 0.25, life: 0.6, sp: [3, 9], up: [-1, 3.5], g: 0, y0: 1.1, pal: ['#bcd7ff', '#ff6b6b', '#ffffff'] }], rings: [[0.55, '#3b82f6'], [1.1, '#ff3b30']], flash: [0.55, 1.1] },
    dance: { shape: noteTex, glow: [{ b0: 0.3, span: 2.2, life: 1.7, sp: [0, 0.5], up: [1, 2], g: 0, y0: 0.4, rad: 0.5, sway: 0.6, pal: ['#ffd60a', '#16a34a', '#38bdf8', '#ffffff'] }], sh: [{ b0: 0.3, span: 2.2, life: 1.9, sp: [0, 0.6], up: [1, 2], g: 0, y0: 0.4, rad: 0.5, sway: 0.6, pal: ['#ffd60a', '#22c55e', '#38bdf8', '#ff6b9d'] }], rings: [[0.4, '#ffd60a'], [0.9, '#16a34a'], [1.4, '#38bdf8']] },
    zen: { shape: glowTex, glow: [{ b0: 0.5, span: 1.5, life: 2.0, orbit: true, y0: 0.5, pal: ['#a78bfa', '#67e8f9', '#ffffff'] }], sh: [{ b0: 0.5, span: 1.5, life: 2.0, orbit: true, y0: 0.6, pal: ['#c4b5fd', '#a5f3fc', '#ffffff'] }], rings: [[0.6, '#a78bfa'], [1.1, '#67e8f9'], [1.6, '#a78bfa']] },
  };
  const fxCol = new THREE.Color();
  function fxParticle(spec, sd, r, ox, oz) {
    const age = r - (spec.b0 + sd[0] * spec.span); if (age < 0 || age > spec.life) return null;
    const ang = sd[1] * 6.2832; let x; let y; let z;
    if (spec.orbit) { const a2 = ang + age * 2.6; const rad = 0.85 + sd[2] * 0.35; x = ox + Math.cos(a2) * rad; z = oz + Math.sin(a2) * rad; y = spec.y0 + age * 0.45 + sd[3] * 0.6; }
    else { const sp = lerp(spec.sp[0], spec.sp[1], sd[2]); const up = lerp(spec.up[0], spec.up[1], sd[3]); const rad = (spec.rad || 0) * sd[2]; x = ox + Math.cos(ang) * (rad + sp * age) + (spec.sway ? Math.sin(age * 4 + sd[0] * 6) * spec.sway * 0.3 : 0); z = oz + Math.sin(ang) * (rad + sp * age); y = spec.y0 + up * age - 0.5 * spec.g * age * age; }
    return { x, y: Math.max(0.03, y), z, a: Math.min(1, age / 0.12) * (1 - age / spec.life), c: spec.pal[Math.floor(sd[3] * 97) % spec.pal.length] };
  }
  function fxFill(points, specs, r, ox, oz) {
    const pos = points.geometry.attributes.position.array; const col = points.geometry.attributes.color.array;
    for (let i = 0; i < FXN; i++) {
      const spec = specs[i % specs.length]; const p = i < FXN * (points === fxGlow ? 1 : 0.6) ? fxParticle(spec, fxSeeds[i], r, ox, oz) : null;
      if (p) { pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; fxCol.set(p.c); col[i * 3] = fxCol.r * p.a * 0.7; col[i * 3 + 1] = fxCol.g * p.a * 0.7; col[i * 3 + 2] = fxCol.b * p.a * 0.7; }
      else { col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0; }
    }
    points.geometry.attributes.position.needsUpdate = true; points.geometry.attributes.color.needsUpdate = true; points.visible = true;
  }
  /** The star's own celebration effect, r seconds after it began, at (ox, oz). Returns the screen flash (0..1). */
  function celebrateFx(kind, r, ox, oz) {
    const cfg = FX[kind] || FX.siu; let flash = 0;
    fxGlow.material.map = glowTex; fxShape.material.map = cfg.shape;
    fxFill(fxGlow, cfg.glow, r, ox, oz); fxFill(fxShape, cfg.sh, r, ox, oz);
    fxRings.forEach((m, i) => { const spec = cfg.rings[i]; if (!spec) { m.visible = false; return; } const age = r - spec[0]; if (age < 0 || age > 1.0) { m.visible = false; return; } m.visible = true; m.position.set(ox, 0.04, oz); m.scale.setScalar(0.4 + age * 4.5); m.material.color.set(spec[1]); m.material.opacity = (1 - age) * 0.85; });
    beam.visible = !!cfg.beam && r > 0.3 && r < 2.8; if (beam.visible) { beam.position.set(ox, 7, oz); beam.material.opacity = Math.min(1, (r - 0.3) / 0.4) * Math.min(1, (2.8 - r) / 0.5) * 0.2; }
    if (cfg.flash) for (const f of cfg.flash) { const a = r - f; if (a >= 0 && a < 0.25) flash = Math.max(flash, 1 - a / 0.25); }
    return flash;
  }
  function fxOff() { fxGlow.visible = fxShape.visible = false; fxRings.forEach((m) => { m.visible = false; }); beam.visible = false; }
  // a short bright trail behind the ball in flight
  const trail = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.075 * (1 - i * 0.07), 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff2c4, transparent: true, opacity: 0.55 * (1 - i / 10), depthWrite: false })); m.visible = false; scene.add(m); return m; });

  const view = { yaw: 0, pitch: 0 };
  const keepLive = { x: 0, a: 0, lift: 0 };
  const tmp = new THREE.Vector3();
  const start = { x: -1.6, z: SPOT_Z + 1.8 }; const hit = { x: -0.32, z: SPOT_Z + 0.5 };

  function targetOf(k, lay) {
    if (k.outcome === 'miss') { const s = k.shooterSide || 1; return { x: s * (GOAL_W / 2 + 1.2), y: GOAL_H + 0.7, z: -1.0, h: 0.4 }; }
    const c = cellWorld(lay, k.shotZone === null ? 0 : k.shotZone);
    if (k.outcome === 'goal') return { x: c.x, y: clamp(c.y, 0.3, GOAL_H - 0.2), z: -1.2, h: 0.2 };
    return { x: c.x, y: clamp(c.y, 0.3, GOAL_H - 0.2), z: KEEP_Z + 0.1, h: 0.2 };
  }
  function diveTarget(zone, lay, S) {
    const c = cellWorld(lay, zone); const L = 2.0 * S; const base = lay.rows === 1 ? 1.15 : c.y > GOAL_H / 2 ? 0.85 : 1.35;
    const a = lerp(0.12, base, clamp(Math.abs(c.x) / (GOAL_W * 0.4), 0, 1)); const dir = c.x >= 0 ? 1 : -1;
    return { x: c.x - dir * L * Math.sin(a), y: Math.max(0, c.y - L * Math.cos(a)), rz: -dir * a };
  }

  function showcase(st, dt) {
    const now = st.now;
    if (!striker || !keeper) { renderer.render(scene, camera); return; }
    ball.visible = false; confetti.visible = false;
    applyPose(striker, POSES.stand(now)); striker.root.position.set(-0.95, 0, 6); striker.root.rotation.y = 0.35;
    applyPose(keeper, { ...POSES.stand(now), armLo: 0.35, armRo: 0.35 }); keeper.root.position.set(0.95, 0, 6); keeper.root.rotation.y = -0.35;
    applyPose(ref, POSES.stand(now)); ref.root.position.set(4.2, 0, 6); ref.root.rotation.y = face(ref.root, 0, SPOT_Z);
    for (let i = 0; i < crowdN; i++) { const s = seeds[i]; dummy.position.set(s.x, s.y + Math.abs(Math.sin(now * s.sp + s.ph)) * 0.1, s.z); dummy.updateMatrix(); crowd.setMatrixAt(i, dummy.matrix); }
    crowd.instanceMatrix.needsUpdate = true;
    zones.forEach((zz) => { zz.mesh.material.opacity = 0; });
    const a = Math.sin(now * 0.4) * 0.4; const R = 8.2;
    camera.position.set(Math.sin(a) * R, 1.3, 6 + Math.cos(a) * R); camera.lookAt(0, 0.62, 6);
    camera.updateMatrixWorld(); renderer.render(scene, camera);
  }

  /** Draws the world for this moment. st: {phase, t, now, kick, layout, live, hot, orbit, mode, fill}. */
  function update(st, dt) {
    if (st.phase === 'ready') return showcase(st, dt);
    ball.visible = true;
    const now = st.now; const k = st.kick; const lay = st.layout || ui.lay;
    if (!striker || !keeper || !k || !lay) { renderer.render(scene, camera); return; }
    let phase = st.phase; let t = st.t; const replay = st.phase === 'replay';
    // the highlight plays the same moment again, slow: the shot at 0.4×, then the celebration at 0.7×
    if (replay) { const g0 = t < 2.4 ? 0.15 + t * 0.4 : 1.1 + (t - 2.4) * 0.7; if (g0 < T.FLIGHT) { phase = 'flight'; t = g0; } else { phase = 'result'; t = g0 - T.FLIGHT; } }
    let trailFt = -1; let celeb = null;
    let sp = POSES.focus(now); let sx = start.x; let sz = start.z; let sry = face({ position: { x: start.x, z: start.z } }, 0, 0); const sy = 0;
    let kp = POSES.ready(now); let kx = 0; let kz = KEEP_Z; let ky = 0; let krz = 0; let kry = 0; let rx = 4.2; let rz = 6; let carry = false; let place = null;
    let rp = POSES.stand(now); let rry = face(ref.root, 0, SPOT_Z);
    const wantLive = st.mode !== 'shooter' && st.live >= 0 && phase === 'ask';
    const tz = wantLive ? cellWorld(lay, st.live) : null;
    keepLive.x = lerp(keepLive.x, tz ? clamp(tz.x / (GOAL_W / 2), -1, 1) : 0, 1 - Math.exp(-dt * 10));
    keepLive.lift = lerp(keepLive.lift, tz && lay.rows === 2 && tz.y > GOAL_H / 2 ? 1 : 0, 1 - Math.exp(-dt * 10));
    keepLive.a = lerp(keepLive.a, tz ? 1 : 0, 1 - Math.exp(-dt * 8));
    if (phase === 'ask') {
      kp.armLo = lerp(0.75, 2.2, keepLive.lift * keepLive.a); kp.armRo = kp.armLo; kp.tilt = -keepLive.x * 0.3 * keepLive.a; kx = keepLive.x * 0.9 * keepLive.a; krz = -keepLive.x * 0.16 * keepLive.a;
      if (t < 0.8) rp = POSES.whistle(t);
    }
    const ballPos = tmp.copy(spot); let ballSpin = 0; let showConfetti = false; let netKick = 0;
    const tgt = targetOf(k, lay); const dv = k.keeperZone !== null && k.keeperZone !== undefined ? diveTarget(k.keeperZone, lay, keeper.S) : null;

    if (phase === 'intro') {
      const open = k.open || 0; const u = t; const tt = t - open; const len = k.introLen;
      const walk = (a, b, k0, k1) => { const p = clamp((u - k0) / (k1 - k0), 0, 1); const e = ease(p); return { x: lerp(a.x, b.x, e), z: lerp(a.z, b.z, e), p, ry: Math.atan2(b.x - a.x, b.z - a.z) }; };
      const sw = walk({ x: -6, z: 20 }, start, 0, open + 1.5);
      sx = sw.x; sz = sw.z; if (sw.p < 1) { sp = POSES.walk(u); sry = sw.ry; } else { sp = { ...POSES.focus(now), headX: 0.12 + Math.sin(now * 1.3) * 0.04 }; sry = face({ position: { x: sx, z: sz } }, 0, SPOT_Z); }
      const kw = walk({ x: 3.6, z: 5 }, { x: 0, z: KEEP_Z }, 0, open + 1.0);
      kx = kw.x; kz = kw.z;
      if (kw.p < 1) { kp = POSES.walk(u + 1); kry = kw.ry; } else {
        const pace = Math.sin(tt * 2.4) * 0.75; kx = pace; kry = pace > 0 ? -0.25 : 0.25;
        kp = { ...POSES.ready(now), armLo: 0.3, armRo: 0.3, armLf: 0.95 + Math.sin(tt * 13) * 0.25, armRf: 0.95 + Math.sin(tt * 13) * 0.25, armLb: 1.3, armRb: 1.3, headX: 0.0 };
      }
      const a1 = open + 1.0; const a2 = open + 1.35; const a3 = open + 2.5;
      if (u < a1) { const w = walk({ x: 4.2, z: 6 }, { x: 1.1, z: SPOT_Z + 0.3 }, 0, a1); rx = w.x; rz = w.z; rp = POSES.walk(u + 2); rry = w.ry; carry = true; }
      else if (u < a2) { rx = 1.1; rz = SPOT_Z + 0.3; rp = { ...POSES.stand(now), lean: 0.45, armRf: 0.9, armRb: 0.3 }; rry = face({ position: { x: 1.1, z: rz } }, 0, SPOT_Z); place = ease((u - a1) / (a2 - a1)); }
      else if (u < a3) { const w = walk({ x: 1.1, z: SPOT_Z + 0.3 }, { x: 4.2, z: 6 }, a2, a3); rx = w.x; rz = w.z; rp = POSES.walk(u + 2); rry = w.ry; }
      else { rp = POSES.stand(now); rry = face(ref.root, 0, SPOT_Z); }
      if (t > len - 0.6) rp = POSES.whistle(t - (len - 0.6));
    }
    if (phase === 'flight' || phase === 'result') {
      const ft = phase === 'flight' ? t : T.FLIGHT + t;
      const runT = clamp(ft / (LAUNCH - 0.06), 0, 1);
      if (ft < LAUNCH + 0.08) {
        sx = lerp(start.x, hit.x, easeOut(runT)); sz = lerp(start.z, hit.z, easeOut(runT));
        sp = ft < LAUNCH - 0.2 ? POSES.run(ft) : POSES.kick((ft - (LAUNCH - 0.2)) / 0.36);
        sry = face({ position: { x: sx, z: sz } }, 0, SPOT_Z - 3);
      } else { sx = hit.x; sz = hit.z; sp = POSES.kick(1); sry = face({ position: { x: sx, z: sz } }, 0, 0); }
      const fs = clamp((ft - LAUNCH) / (T.FLIGHT - LAUNCH), 0, 1);
      if (ft >= LAUNCH + 0.04 && ft < T.FLIGHT) trailFt = ft;
      if (ft >= LAUNCH) { ballPos.set(lerp(spot.x, tgt.x, fs), lerp(spot.y, tgt.y, fs) + Math.sin(Math.PI * fs) * tgt.h, lerp(spot.z, tgt.z, fs)); ballSpin = ft * 22; }
      if (dv && ft > LAUNCH - 0.02) {
        const ds = clamp((ft - (LAUNCH - 0.02)) / 0.5, 0, 1); const e = easeOut(ds);
        kx = lerp(0, dv.x, e); ky = lerp(0, dv.y, e) + Math.sin(Math.PI * ds) * 0.15; krz = dv.rz * e; kp = POSES.dive(ds);
      }
      if (phase === 'flight' && t < 0.6) rp = POSES.whistle(t + 0.4);
      if (phase === 'result') {
        const r = t; sx = hit.x; sz = hit.z;
        if (k.outcome === 'goal') {
          ballPos.set(tgt.x, lerp(tgt.y, BALL_R, easeOut(r / 0.9)) + Math.abs(Math.sin(r * 7)) * 0.08 * Math.exp(-r * 2.4), lerp(-1.2, -GOAL_DEPTH + 0.2, easeOut(r / 0.5)));
          netKick = r; showConfetti = true;
          const c = POSES.celebrate(striker.char.celebrate, r); sp = c; sry = Math.PI + (c.ry || 0) * 0 + 0;
          sry = face({ position: { x: hit.x, z: hit.z } }, 0, 0) + (c.ry || 0);
          const run = Math.min(r, 1.3); sx = hit.x + run * 1.6; sz = hit.z - run * 1.6; if (r > 0.55) { sx = hit.x + 0.7 * 1.6 * Math.min(1, (0.55) / 1.3) * 0 + run * 0.4; }
          kp = { ...POSES.sad(now), armLo: 0.5 };
          if (dv) { kx = dv.x; ky = lerp(dv.y, 0, ease(r / 0.7)); krz = dv.rz * (1 - ease(r / 0.9) * 0.6); }
          rry = lerp(face(ref.root, 0, SPOT_Z), 0, ease(r / 0.4)); rp = POSES.point(r);
        } else if (k.outcome === 'saved') {
          const up = ease((r - 0.15) / 0.7);
          if (dv) { kx = dv.x; ky = lerp(dv.y, 0, up); krz = dv.rz * (1 - up); }
          kp = r > 1.1 ? POSES.celebrate(keeper.char.celebrate, r - 1.1) : { ...POSES.hug(), y: lerp(-0.04, 0, up) };
          const hp = keeper.hold.getWorldPosition(new THREE.Vector3());
          if (r < 0.25) ballPos.set(tgt.x, tgt.y, tgt.z); else ballPos.lerp(hp, easeOut((r - 0.25) / 0.35));
          if (r >= 0.6) ballPos.copy(hp);
          sp = POSES.handsOnHead();
        } else {
          ballPos.set(tgt.x + (tgt.x >= 0 ? 1 : -1) * r * 1.2, Math.max(BALL_R, tgt.y - r * r * 2.6), tgt.z - r * 3);
          sp = POSES.handsOnHead(); kp = POSES.shrug(now);
        }
      }
    }

    // who celebrates: the scorer on a goal, the keeper on a save (after he has stood up with the ball)
    let flash = 0;
    if (phase === 'result') {
      if (k.outcome === 'goal') celeb = { kind: striker.char.celebrate, r: t, x: sx, z: sz };
      else if (k.outcome === 'saved' && t > 1.1) celeb = { kind: keeper.char.celebrate, r: t - 1.1, x: kx, z: kz };
    }
    if (celeb) flash = celebrateFx(celeb.kind, celeb.r, celeb.x, celeb.z); else fxOff();
    renderer.toneMappingExposure = 1.05 + flash * 1.6;
    trail.forEach((m, i) => { if (trailFt < 0) { m.visible = false; return; } const ff = trailFt - i * 0.028; if (ff < LAUNCH) { m.visible = false; return; } const q = clamp((ff - LAUNCH) / (T.FLIGHT - LAUNCH), 0, 1); m.visible = true; m.position.set(lerp(spot.x, tgt.x, q), lerp(spot.y, tgt.y, q) + Math.sin(Math.PI * q) * tgt.h, lerp(spot.z, tgt.z, q)); });
    applyPose(striker, sp); striker.root.position.set(sx, sy, sz); striker.root.rotation.y = sry;
    applyPose(keeper, kp); keeper.root.position.set(kx, ky, kz); keeper.root.rotation.set(0, kry, krz);
    applyPose(ref, rp); ref.root.position.set(rx, 0, rz); ref.root.rotation.y = rry;
    ball.position.copy(ballPos);
    if (carry || place) { ref.root.updateMatrixWorld(true); const hp = ref.hold.getWorldPosition(new THREE.Vector3()); if (carry) ball.position.copy(hp); else ball.position.lerpVectors(hp, spot, place); } ball.rotation.set(ballSpin * 0.7, ballSpin * 0.3, 0);
    backNet.position.z = netKick > 0 ? -Math.sin(netKick * 22) * 0.18 * Math.exp(-netKick * 3.2) : 0;
    confetti.visible = showConfetti;
    if (showConfetti) {
      for (let i = 0; i < conN; i++) { const c = cs[i]; const r = st.t; dummy.position.set(c.x + c.vx * r, 2.6 + c.vy * r - 4.9 * r * r, 0.5 + c.vz * r * 0.3); dummy.rotation.set(c.ph + r * c.sp, r * c.sp * 0.7, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); confetti.setMatrixAt(i, dummy.matrix); }
      confetti.instanceMatrix.needsUpdate = true;
    }
    const resultShow = phase === 'result' || (phase === 'flight' && st.t > T.FLIGHT - 0.25);
    zones.forEach((zz, i) => {
      let c = 0xffffff; let o = 0.0;
      if (phase === 'intro') o = 0;
      else if (phase === 'ask') {
        if (st.hot === i) { c = 0xffd166; o = 0.5; }
        else if (st.mode !== 'shooter' && st.live === i) { c = 0x4dabf7; o = 0.28 + st.fill * 0.35; }
        else o = 0.06;
      } else if (resultShow) {
        if (i === k.correct) { c = 0x2ecc71; o = 0.42; }
        else if (i === k.shotZone && k.shotZone !== k.correct) { c = 0xef476f; o = 0.42; }
        else if (i === k.keeperZone && st.mode !== 'shooter') { c = 0x4dabf7; o = 0.3; }
        else o = 0.04;
      } else o = 0.06;
      zz.mesh.material.color.setHex(c); zz.mesh.material.opacity = o;
    });
    const cheer = phase === 'intro' ? 0.35 : phase === 'result' && k.outcome === 'goal' ? 1 : phase === 'result' && k.outcome === 'saved' ? 0.6 : 0.1;
    for (let i = 0; i < crowdN; i++) { const s = seeds[i]; dummy.position.set(s.x, s.y + Math.abs(Math.sin(now * s.sp + s.ph)) * 0.3 * cheer, s.z); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); crowd.setMatrixAt(i, dummy.matrix); }
    crowd.instanceMatrix.needsUpdate = true;

    // broadcast camera: behind and above the penalty taker, eased toward what the hand asks
    const o = st.orbit || { yaw: 0, pitch: 0 };
    view.yaw = lerp(view.yaw, o.yaw, 1 - Math.exp(-dt * 6)); view.pitch = lerp(view.pitch, o.pitch, 1 - Math.exp(-dt * 6));
    const yaw = 0.2 + view.yaw * 0.85; const pitch = 0.2 + view.pitch * 0.25; const R = 22 - (phase === 'result' && k.outcome !== 'miss' ? ease(t / 0.9) * 3.5 : 0);
    const shake = phase === 'result' && k.outcome === 'goal' ? Math.exp(-t * 4) * 0.05 : 0;
    let cam = { pos: [Math.sin(yaw) * Math.cos(pitch) * R + Math.sin(now * 50) * shake, 0.8 + Math.sin(pitch) * R, 3 + Math.cos(yaw) * Math.cos(pitch) * R], look: [0, 0.8, 3], fov: 22 };
    if (phase === 'intro') cam = introCam(t, k.open || 0, cam);
    if (replay) cam = replayCam(st.t, k, tgt, celeb, cam, { x: hit.x, z: hit.z }, kx, kz);
    camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]); camera.lookAt(cam.look[0], cam.look[1], cam.look[2]);
    if (Math.abs(camera.fov - cam.fov) > 0.01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld(); renderer.render(scene, camera);
  }

  /** The highlight: a camera inside the net for the shot, then a close view of whoever celebrates. */
  function replayCam(rt, k, tgt, celeb, def, taker, kx, kz) {
    const side = k.shooterSide || 1;
    const mixv = (a, b, w) => a.map((v, i) => lerp(v, b[i], w));
    const cs = Math.abs(tgt.x) > 0.3 ? -Math.sign(tgt.x) : -side; // from behind the goal line, at the post opposite the shot: the keeper stays off the lens axis
    const net = { pos: [cs * 8.5, 1.6, -4.2], look: [tgt.x * 0.2, 0.9, 3.8], fov: 34 };
    const cx = celeb ? celeb.x : (k.outcome === 'goal' ? taker.x : kx); const cz = celeb ? celeb.z : (k.outcome === 'goal' ? taker.z : kz);
    const close = { pos: [cx - 2.0, 1.5, cz + 7.2], look: [cx, 1.1, cz], fov: 27 };
    const w = ease((rt - 2.0) / 0.55);
    return { pos: mixv(net.pos, close.pos, w), look: mixv(net.look, close.look, w), fov: lerp(net.fov, close.fov, w) };
  }

  /** The scene before a kick: a sweep over the stadium (first kick only), the keeper on his line, the taker over the ball, then the broadcast view. */
  function introCam(t, open, def) {
    const mixv = (a, b, w) => a.map((v, i) => lerp(v, b[i], w));
    const mix = (a, b, w) => ({ pos: mixv(a.pos, b.pos, w), look: mixv(a.look, b.look, w), fov: lerp(a.fov, b.fov, w) });
    const tt = t - open;
    const O = (() => { const p = ease(t / Math.max(0.01, open)); return { pos: [lerp(-22, -7, p), lerp(16, 6, p), lerp(36, 29, p)], look: [0, 2, 3], fov: 34 }; })();
    const A = { pos: [2.4 + tt * 0.25, 1.6, 3.8], look: [0, 1.15, 0.3], fov: 36 };
    const B = { pos: [-0.4 - tt * 0.2, 1.45, 8.4], look: [-1.6, 1.3, 12.9], fov: 36 };
    if (open > 0 && t < open) return mix(O, A, ease((t - (open - 0.4)) / 0.4));
    if (tt < 1.1) return A;
    if (tt < 1.35) return mix(A, B, ease((tt - 1.1) / 0.25));
    if (tt < 2.2) return B;
    return mix(B, def, ease((tt - 2.2) / 0.7));
  }

  /** Screen rectangles (in the 1280×720 scene) of each zone, for the answer tags. */
  function zoneScreen() {
    if (!ui.lay) return [];
    return ui.lay.cells.map((c) => {
      const w = cellWorld(ui.lay, c.i); const p = (x, y) => { tmp.set(x, y, 0.04).project(camera); return { x: (tmp.x * 0.5 + 0.5) * 1280, y: (-tmp.y * 0.5 + 0.5) * 720 }; };
      const a = p(w.x - w.w / 2, w.y + w.h / 2); const b = p(w.x + w.w / 2, w.y - w.h / 2); const m = p(w.x, w.y);
      return { x: m.x, y: m.y, w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
    });
  }

  return { setLayout, cast, update, zoneScreen, renderer, camera, scene };
}
