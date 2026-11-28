// A footballer with real proportions (about 1.8 m), built from a few shapes (no model files, nobody's photo). Faces local +z; the scene turns it.
// Joints: shoulder, elbow, hip, knee, waist and neck. Poses are plain numbers applied by applyPose.
import * as THREE from 'three';
import { outfit } from './characters.js';

const C = (h) => new THREE.Color(h);
const lum = (hex) => { const c = C(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function shirtTexture(o, name) {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = o.main; g.fillRect(0, 0, w, h);
    if (o.pattern === 'stripes') { g.fillStyle = o.stripe; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 32, h); }
    // fabric: a faint diagonal weave and a darker bottom for depth
    g.globalAlpha = 0.07; g.fillStyle = '#000'; for (let i = -h; i < w; i += 6) { g.fillRect(i, 0, 1, h); } g.globalAlpha = 1;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.10)'); gr.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = o.trim; g.fillRect(0, 0, w, 20); g.fillRect(0, h - 14, w, 14);
    const ink = o.pattern === 'stripes' ? o.trim : lum(o.main) > 0.55 ? o.trim : '#ffffff';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink;
    if (o.number !== '') { g.font = '900 150px "Be Vietnam Pro", system-ui, sans-serif'; g.fillText(String(o.number), 256, 150); }
    if (name) { g.font = '800 34px "Be Vietnam Pro", system-ui, sans-serif'; g.fillText(name, 256, 62); }
    // a small sponsor print on the chest (the front is at the texture's two edges)
    g.font = '900 30px "Be Vietnam Pro", system-ui, sans-serif'; g.fillStyle = lum(o.main) > 0.55 ? '#111' : '#fff'; g.fillText('JULY', 0, 120); g.fillText('JULY', w, 120);
  });
}

const std = (color, rough = 0.75, extra) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02, ...extra });
const sh = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
const cyl = (rt, rb, h, mat, seg = 16) => sh(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat));
const sph = (r, mat, sx = 1, sy = 1, sz = 1) => { const m = sh(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat)); m.scale.set(sx, sy, sz); return m; };
const cap = (r, len, mat) => sh(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 12), mat));
const box = (w, h, d, mat) => sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat));

function hairOf(style, color) {
  const g = new THREE.Group(); const mat = std(color, 0.55);
  const dome = (r, theta, rx, sy = 1) => { const m = sh(new THREE.Mesh(new THREE.SphereGeometry(r, 28, 16, 0, Math.PI * 2, 0, theta), mat)); m.rotation.x = rx; m.scale.y = sy; return m; };
  const R = 0.118;
  if (style === 'quiff') { // swept up and back, short sides
    g.add(dome(R, 1.45, -0.2));
    const q = sph(0.07, mat, 1.5, 0.8, 1.9); q.position.set(0, 0.105, 0.05); q.rotation.x = -0.45; g.add(q);
  } else if (style === 'short') { // neat, side part
    g.add(dome(R, 1.55, -0.12)); const s = sph(0.05, mat, 1.7, 0.7, 1.2); s.position.set(-0.04, 0.1, 0.07); s.rotation.z = 0.3; g.add(s);
  } else if (style === 'buzz') {
    g.add(dome(R * 0.99, 1.3, -0.1));
  } else if (style === 'mohawk') { // faded sides, bleached top
    g.add(dome(R * 0.99, 1.15, -0.06, 1)); const t = box(0.07, 0.07, 0.2, mat); t.position.set(0, 0.115, 0.01); t.rotation.x = -0.1; g.add(t);
    const f = sph(0.05, mat, 1.1, 0.8, 1.4); f.position.set(0, 0.11, 0.08); g.add(f);
  } else if (style === 'bun') { // long tied back
    g.add(dome(R * 1.01, 1.55, -0.22)); const bun = sph(0.055, mat); bun.position.set(0, 0.115, -0.09); g.add(bun);
    const back = sph(0.11, mat, 1, 1.1, 0.7); back.position.set(0, 0.01, -0.06); g.add(back);
    for (const s of [-1, 1]) { const st = cap(0.022, 0.12, mat); st.position.set(s * 0.115, -0.02, 0.0); g.add(st); }
  }
  return g;
}

/** Builds one figure. Returns the rig; root is what the scene moves. */
export function buildFigure(char, role, kitId) {
  const o = outfit(char, role, kitId);
  const S = char.size * (role === 'keeper' ? 1.03 : 1);
  const root = new THREE.Group(); const model = new THREE.Group(); model.scale.setScalar(S); root.add(model);
  const skin = std(char.skin, 0.62); const skinDark = std(new THREE.Color(char.skin).multiplyScalar(0.8), 0.7);
  const main = std(o.main, 0.8); const shorts = std(o.shorts, 0.8); const socks = std(o.socks, 0.85); const boots = std(o.boots, 0.4);
  const trim = std(o.trim, 0.8);

  // legs: hip → thigh → knee → shin → foot
  const hips = new THREE.Group(); hips.position.y = 0.93; model.add(hips);
  const pelvis = cyl(0.17, 0.19, 0.24, shorts, 20); pelvis.scale.z = 0.7; pelvis.position.y = 0.02; hips.add(pelvis);
  const leg = (x) => {
    const g = new THREE.Group(); g.position.set(x, -0.02, 0);
    const thighShort = cyl(0.092, 0.082, 0.26, shorts); thighShort.position.y = -0.13; g.add(thighShort);
    const thigh = cyl(0.08, 0.062, 0.2, skin); thigh.position.y = -0.31; g.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -0.43; g.add(knee);
    const kn = sph(0.062, skin); knn(kn); knee.add(kn);
    const calf = cyl(0.062, 0.047, 0.2, socks); calf.position.y = -0.1; knee.add(calf);
    const shin = cyl(0.05, 0.043, 0.24, socks); shin.position.y = -0.31; knee.add(shin);
    const band = cyl(0.052, 0.052, 0.025, trim); band.position.y = -0.2; knee.add(band);
    const boot = box(0.09, 0.065, 0.27, boots); boot.position.set(0, -0.455, 0.06); knee.add(boot);
    const toe = sph(0.045, boots, 1, 0.8, 1.2); toe.position.set(0, -0.45, 0.17); knee.add(toe);
    hips.add(g); return { g, knee };
  };
  function knn() {}
  const lL = leg(0.095); const lR = leg(-0.095);

  // torso with the kit, shoulders, neck
  const torso = new THREE.Group(); torso.position.y = 0.97; model.add(torso);
  const shirt = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.165, 0.52, 32, 1, false, 0, Math.PI * 2), std(0xffffff, 0.8, { map: shirtTexture(o, o.number === '' ? '' : char.name.toUpperCase()) })));
  shirt.scale.z = 0.62; shirt.position.y = 0.26; torso.add(shirt);
  const collar = sh(new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 8, 20), trim)); collar.rotation.x = Math.PI / 2; collar.position.set(0, 0.53, 0.0); torso.add(collar);
  const neck = cyl(0.05, 0.055, 0.1, skin); neck.position.y = 0.58; torso.add(neck);

  const arm = (x) => {
    const g = new THREE.Group(); g.position.set(x, 0.46, 0);
    const pad = sph(0.062, main); g.add(pad);
    const upper = cyl(0.056, 0.045, 0.29, main); upper.position.y = -0.15; g.add(upper);
    const cuff = cyl(0.058, 0.058, 0.025, trim); cuff.position.y = -0.27; g.add(cuff);
    const elbow = new THREE.Group(); elbow.position.y = -0.29; g.add(elbow);
    const fore = cyl(0.043, 0.034, 0.27, o.glove ? main : skin); fore.position.y = -0.135; elbow.add(fore);
    const hand = o.glove ? sph(0.075, std(o.glove, 0.6), 1.1, 1.3, 0.8) : sph(0.04, skin, 1, 1.4, 0.7); hand.position.y = o.glove ? -0.3 : -0.29; elbow.add(hand);
    const finger = cap(0.014, 0.1, skin); finger.position.set(0, -0.37, 0); finger.visible = false; elbow.add(finger);
    torso.add(g); return { g, elbow, finger };
  };
  const aL = arm(0.225); const aR = arm(-0.225);

  // head
  const head = new THREE.Group(); head.position.y = 0.66; torso.add(head);
  const skull = sph(0.112, skin, 0.92, 1.12, 1.0); skull.position.y = 0.04; head.add(skull);
  const jaw = sph(0.085, skin, 0.95, 0.9, 0.95); jaw.position.set(0, -0.035, 0.02); head.add(jaw);
  for (const s of [-1, 1]) { const ear = sph(0.03, skinDark, 0.5, 1, 0.9); ear.position.set(s * 0.105, 0.02, -0.005); head.add(ear); }
  const white = new THREE.MeshBasicMaterial({ color: 0xf4f1ec }); const iris = new THREE.MeshBasicMaterial({ color: 0x2a1a10 });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 8), white); eye.scale.set(1.25, 0.8, 0.55); eye.position.set(s * 0.04, 0.05, 0.1); head.add(eye);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 10, 8), iris); ir.position.set(s * 0.04, 0.05, 0.108); head.add(ir);
    const strong = char.brow === 'strong';
    const brow = box(strong ? 0.052 : 0.046, strong ? 0.011 : 0.008, 0.01, std(char.hair.color, 0.6)); brow.position.set(s * 0.042, strong ? 0.077 : 0.074, 0.104); brow.rotation.z = s * (strong ? -0.16 : -0.06); head.add(brow);
  }
  const nose = sph(0.016, skinDark, 0.8, 1.3, 1.1); nose.position.set(0, 0.02, 0.112); head.add(nose);
  const lipMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(char.skin).multiplyScalar(0.55).lerp(C('#8a3b3b'), 0.5) });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.004, 6, 14, Math.PI * 0.8), lipMat); smile.position.set(0, -0.02, 0.1); smile.rotation.z = Math.PI + Math.PI * 0.1; head.add(smile);
  const open = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: 0x3a0e0e })); open.scale.set(1.3, 1.0, 0.45); open.position.set(0, -0.04, 0.098); open.visible = false; head.add(open);
  const hair = hairOf(char.hair.style, char.hair.color); hair.position.y = 0.04; head.add(hair);
  if (char.beard) {
    const bm = sh(new THREE.Mesh(new THREE.SphereGeometry(0.117, 24, 14, Math.PI * 0.08, Math.PI * 0.84, 1.75, 0.95), std(char.beard, 0.9))); bm.scale.set(0.93, 1.12, 1.0); bm.position.y = 0.04; head.add(bm);
    smile.position.y = -0.017;
  }

  const hold = new THREE.Object3D(); hold.position.set(0, 0.2, 0.2); torso.add(hold);
  return { root, model, hips, torso, head, legL: lL.g, legR: lR.g, kneeL: lL.knee, kneeR: lR.knee, armL: aL.g, armR: aR.g, elbowL: aL.elbow, elbowR: aR.elbow, fingers: [aL.finger, aR.finger], smile, open, hold, char, role, S };
}

/** Applies a pose: angles in radians. f forward, o outward, b bend (knee or elbow); lean/twist/tilt bend the waist; head*, y lifts the figure. */
export function applyPose(f, p) {
  const d = (v, a = 0) => (v === undefined ? a : v);
  f.legL.rotation.set(-d(p.legLf), 0, d(p.legLo)); f.legR.rotation.set(-d(p.legRf), 0, -d(p.legRo));
  f.kneeL.rotation.x = d(p.legLb); f.kneeR.rotation.x = d(p.legRb);
  f.armL.rotation.set(-d(p.armLf), 0, d(p.armLo)); f.armR.rotation.set(-d(p.armRf), 0, -d(p.armRo));
  f.elbowL.rotation.x = -d(p.armLb, 0.12); f.elbowR.rotation.x = -d(p.armRb, 0.12);
  f.torso.rotation.set(d(p.lean), d(p.twist), d(p.tilt));
  f.head.rotation.set(d(p.headX), d(p.headY), d(p.headZ));
  f.model.position.y = d(p.y);
  f.open.visible = !!p.open; f.smile.visible = !p.open;
  const fin = !!p.finger; f.fingers[0].visible = fin; f.fingers[1].visible = fin;
}

const ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;
const sin = Math.sin;

export const POSES = {
  stand(n) { return { armLo: 0.1 + sin(n * 1.6) * 0.015, armRo: 0.1 + sin(n * 1.6 + 1) * 0.015, y: sin(n * 1.9) * 0.004, headX: 0.03 }; },
  walk(n) { const s = sin(n * 7); return { legLf: s * 0.5, legRf: -s * 0.5, legLb: Math.max(0, -s) * 0.7, legRb: Math.max(0, s) * 0.7, armLf: -s * 0.4, armRf: s * 0.4, armLb: 0.2, armRb: 0.2, armLo: 0.1, armRo: 0.1, y: Math.abs(s) * 0.012, lean: 0.05 }; },
  /** A penalty taker over the ball: hands on hips, looking at the keeper. */
  focus(n) { return { armLo: 0.55, armRo: 0.55, armLb: 1.3, armRb: 1.3, armLf: -0.1, armRf: -0.1, headX: 0.02, lean: 0.03, y: sin(n * 1.6) * 0.004 }; },
  /** Keeper on his line: knees bent, arms out, weight on the toes. */
  ready(n) { const b = sin(n * 4); return { y: -0.12 + b * 0.012, legLf: 0.45, legRf: 0.45, legLb: 0.9, legRb: 0.9, legLo: 0.12, legRo: 0.12, armLo: 0.75, armRo: 0.75, armLf: 0.5, armRf: 0.5, armLb: 0.5, armRb: 0.5, lean: 0.18, headX: -0.12 }; },
  run(n) {
    const s = sin(n * 15);
    return { legLf: s * 0.8, legRf: -s * 0.8, legLb: Math.max(0, -s) * 1.5, legRb: Math.max(0, s) * 1.5, armLf: -s * 0.7, armRf: s * 0.7, armLb: 1.1, armRb: 1.1, armLo: 0.12, armRo: 0.12, lean: 0.2, y: Math.abs(sin(n * 15)) * 0.03 };
  },
  /** t 0..1: plant the left foot, wind the right leg back, then whip it through the ball. */
  kick(t) {
    const back = ease(t / 0.4); const through = ease((t - 0.4) / 0.18); const follow = ease((t - 0.58) / 0.4);
    return { legLf: 0.12, legLb: 0.25, legRf: lerp(-0.1, -0.7, back) + through * 1.7 - follow * 0.35, legRb: lerp(0.3, 1.5, back) * (1 - through) + 0.2, armLo: 0.95, armRo: 0.95, armRf: -0.25, armLf: 0.3, armLb: 0.25, armRb: 0.25, lean: lerp(0.08, -0.12, through), twist: lerp(-0.15, 0.15, through), headX: 0.2, y: through * 0.03 };
  },
  /** The keeper in the air, arms stretched along the body. */
  dive(s) { return { armLo: 3.0, armRo: 3.0, armLf: 0.3, armRf: 0.3, armLb: 0, armRb: 0, legLo: 0.3, legRo: 0.12, legLf: 0.4, legRf: -0.2, legLb: 0.3, legRb: 0.5, headX: -0.1, open: s > 0.3 }; },
  /** Standing up with the ball held to the chest. */
  hug() { return { armLf: 1.0, armRf: 1.0, armLo: -0.2, armRo: -0.2, armLb: 1.2, armRb: 1.2, lean: 0.05, headX: 0.12 }; },
  sad(n) { return { lean: 0.28, headX: 0.6, armLo: 0.04, armRo: 0.04, armLf: 0.12, armRf: 0.12, armLb: 0.15, armRb: 0.15, y: -0.04, legLb: 0.15, legRb: 0.15, headZ: sin(n * 1.5) * 0.04 }; },
  handsOnHead() { return { armLf: 2.5, armRf: 2.5, armLo: 0.5, armRo: 0.5, armLb: 1.9, armRb: 1.9, headX: 0.35, lean: 0.1 }; },
  shrug(n) { return { armLo: 0.8, armRo: 0.8, armLf: 0.5, armRf: 0.5, armLb: 1.3, armRb: 1.3, headZ: sin(n * 3) * 0.1 }; },
  /** The referee: a hand to the whistle, then pointing back to the centre. */
  whistle(t) { const k = ease(t / 0.2); return { armRf: lerp(0, 1.5, k), armRo: 0.05, armRb: lerp(0.12, 2.3, k), armLo: 0.12, headX: 0.05 }; },
  point(t) { const k = ease(t / 0.3); return { armRf: lerp(0, 1.55, k), armRo: lerp(0.05, 0.1, k), armRb: 0.1, armLo: 0.12, headY: 0.0 }; },
  /** One celebration per star: t seconds since the goal. Returns a pose with an extra ry (turn) for the root. */
  celebrate(kind, t) {
    if (kind === 'siu') { // sprint, jump, spin in the air, land with arms wide: SIUUU
      if (t < 0.55) return { ...POSES.run(t * 1.2), ry: 0 };
      const s = (t - 0.55) / 0.75;
      if (s < 1) return { armLo: lerp(0.3, 1.9, ease(s)), armRo: lerp(0.3, 1.9, ease(s)), armLb: 0.1, armRb: 0.1, legLb: 0.9, legRb: 0.9, legLf: 0.4, legRf: 0.4, y: sin(s * Math.PI) * 0.75, open: true, ry: ease(s) * Math.PI, headX: -0.15 };
      return { armLo: 0.95, armRo: 0.95, armLf: -0.1, armRf: -0.1, armLb: 0.05, armRb: 0.05, legLo: 0.3, legRo: 0.3, headX: -0.3, lean: -0.05, open: true, ry: Math.PI, y: -0.02 };
    }
    if (kind === 'sky') { // both index fingers to the sky
      const k = ease(t / 0.45);
      return { armLo: lerp(0.2, 2.7, k), armRo: lerp(0.2, 2.7, k), armLf: lerp(0, 0.25, k), armRf: lerp(0, 0.25, k), armLb: lerp(0.12, 0.35, k), armRb: lerp(0.12, 0.35, k), headX: lerp(0, -0.5, k), finger: true, y: Math.abs(sin(t * 4)) * 0.03, ry: Math.min(1, t / 0.5) * Math.PI };
    }
    if (kind === 'cross') { // arms folded over the chest
      const k = ease(t / 0.35);
      return { armLf: lerp(0, 0.55, k), armRf: lerp(0, 0.55, k), armLo: lerp(0.1, -0.5, k), armRo: lerp(0.1, -0.5, k), armLb: lerp(0.12, 2.2, k), armRb: lerp(0.12, 2.2, k), headX: lerp(0, -0.25, k), lean: lerp(0, -0.06, k), legLo: 0.2, legRo: 0.2, ry: Math.min(1, t / 0.5) * Math.PI };
    }
    if (kind === 'dance') { // samba
      const b = sin(t * 11); return { armLo: 1.4 + b * 0.35, armRo: 1.4 - b * 0.35, armLf: 0.5, armRf: 0.5, armLb: 0.9, armRb: 0.9, tilt: b * 0.14, legLf: b * 0.35, legRf: -b * 0.35, legLb: 0.4, legRb: 0.4, legLo: 0.12, legRo: 0.12, y: Math.abs(b) * 0.06 - 0.03, headZ: -b * 0.1, open: true, ry: Math.min(1, t / 0.5) * Math.PI + b * 0.2 };
    }
    const k = ease(t / 0.5); // zen: sits cross-legged, hands up
    return { y: lerp(0, -0.8, k), legLf: lerp(0, 1.5, k), legRf: lerp(0, 1.5, k), legLo: lerp(0, 0.6, k), legRo: lerp(0, 0.6, k), legLb: lerp(0, 2.0, k), legRb: lerp(0, 2.0, k), armLo: lerp(0.1, 1.0, k), armRo: lerp(0.1, 1.0, k), armLf: lerp(0, 0.2, k), armRf: lerp(0, 0.2, k), armLb: lerp(0.12, 1.0, k), armRb: lerp(0.12, 1.0, k), lean: lerp(0, 0.05, k), headX: lerp(0, -0.15, k), ry: Math.min(1, t / 0.5) * Math.PI };
  },
};
