import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readBody, createKeeper, readHand, createOrbit } from '../src/pose.js';
import { layout } from '../src/zones.js';

// A synthetic body in the camera's (not mirrored) frame. `shift`: the whole body moved right on screen; arms: wrist offsets from the shoulders in shoulder widths, y up is negative.
function body({ shift = 0, left = [0.2, 1.2], right = [-0.2, 1.2] } = {}) {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.9 }));
  const sw = 0.2; const cx = 0.5 - shift; const cy = 0.4; // camera x is mirrored: moving right on screen = smaller camera x
  lm[0] = { x: cx, y: 0.25, z: 0, visibility: 1 };
  lm[11] = { x: cx + sw / 2, y: cy, z: 0, visibility: 1 }; // the player's LEFT shoulder is on the camera's right of the image... mirrored it is on screen left
  lm[12] = { x: cx - sw / 2, y: cy, z: 0, visibility: 1 };
  // left/right here are screen sides after mirroring: [dx, dy] in shoulder widths from the shoulder middle (dx > 0 = screen right)
  lm[15] = { x: cx - left[0] * sw, y: cy + left[1] * sw, z: 0, visibility: 1 };
  lm[16] = { x: cx - right[0] * sw, y: cy + right[1] * sw, z: 0, visibility: 1 };
  return lm;
}
const feed = (k, lm, n = 12, t0 = 0) => { let s; for (let i = 0; i < n; i++) s = k.update(lm, t0 + i * 70); return s; };

test('readBody: needs both shoulders; reads arms up and the side', () => {
  assert.equal(readBody(null), null); assert.equal(readBody([]), null);
  const b = readBody(body({ left: [-1.2, -1.2], right: [-0.4, 1.2] }));
  assert.ok(b.high); assert.ok(b.reach < -0.5, 'the raised arm is on the screen left');
  const c = readBody(body({ left: [0.3, 1.2], right: [-0.3, 1.2] })); assert.equal(c.high, false);
});

test('keeper 2x2: arms up or down picks the row, the raised arm picks the side', () => {
  const lay = layout(4); const k = createKeeper(lay);
  feed(k, body(), 10); // stand still: calibrate
  assert.equal(feed(k, body({ left: [-1.2, -1.3], right: [-0.3, 1.2] }), 8, 2000).zone, 0, 'left arm up: top-left');
  assert.equal(feed(k, body({ left: [0.3, 1.2], right: [1.2, -1.3] }), 8, 4000).zone, 1, 'right arm up: top-right');
  assert.equal(feed(k, body({ shift: -0.12, left: [-1.1, 0.4], right: [-0.4, 1.4] }), 8, 6000).zone, 2, 'lean left, arms low: bottom-left');
  assert.equal(feed(k, body({ shift: 0.12, left: [0.4, 1.4], right: [1.1, 0.4] }), 8, 8000).zone, 3, 'lean right, arms low: bottom-right');
});

test('keeper 3x1: both arms up and no lean is the middle; no body is -1', () => {
  const lay = layout(3); const k = createKeeper(lay);
  feed(k, body(), 10);
  assert.equal(feed(k, body({ left: [-0.4, -1.4], right: [0.4, -1.4] }), 8, 2000).col, 1);
  assert.equal(feed(k, body({ shift: 0.16, left: [0.4, 1.4], right: [1.2, 0.2] }), 8, 4000).col, 2);
  const none = k.update(null, 4900); assert.ok(none.zone >= 0, 'a short gap keeps the last zone');
  assert.equal(k.update(null, 11000).zone, -1);
});

test('keeper: one stray frame does not move the zone (a vote)', () => {
  const k = createKeeper(layout(4)); feed(k, body(), 10);
  feed(k, body({ left: [-1.2, -1.3], right: [-0.3, 1.2] }), 8, 2000);
  const s = k.update(body({ left: [0.3, 1.2], right: [1.2, -1.3] }), 2600); assert.equal(s.zone, 0);
});

function hand({ open, x = 0.5, y = 0.5 }) {
  const lm = Array.from({ length: 21 }, () => ({ x, y, z: 0 }));
  lm[0] = { x, y: y + 0.1, z: 0 }; [5, 9, 13, 17].forEach((i, j) => { lm[i] = { x: x + (j - 1.5) * 0.02, y, z: 0 }; });
  [8, 12, 16, 20].forEach((i, j) => { lm[i] = { x: x + (j - 1.5) * 0.02, y: open ? y - 0.1 : y + 0.04, z: 0 }; });
  return lm;
}
test('readHand: open vs fist and mirrored position', () => {
  const o = readHand(hand({ open: true, x: 0.2 })); assert.ok(o.open && !o.fist); assert.ok(o.x > 0.7, 'mirrored');
  const f = readHand(hand({ open: false })); assert.ok(f.fist && !f.open);
  assert.equal(readHand([]), null);
});
test('orbit: an open hand steers, a fist holds, nothing drifts home', () => {
  const o = createOrbit(); let s;
  for (let i = 0; i < 20; i++) s = o.update([hand({ open: true, x: 0.2 })], i * 60);
  assert.ok(s.yaw > 0.5); const held = s.yaw;
  for (let i = 0; i < 10; i++) s = o.update([hand({ open: false, x: 0.8 })], 2000 + i * 60);
  assert.ok(s.fist); assert.ok(Math.abs(s.yaw - held) < 0.05, 'a fist holds the view');
  for (let i = 0; i < 400; i++) s = o.update([], 4000 + i * 60);
  assert.ok(Math.abs(s.yaw) < held * 0.5, 'drifts back');
});
