// Reads the body and the hand from MediaPipe points. Pure: no DOM. Points are {x, y, z} as 0 to 1 fractions of the camera frame, NOT mirrored;
// everything here mirrors x so that "right" is the side of the player's right hand as seen on screen.
import { cellAt } from './zones.js';

const NOSE = 0; const LS = 11; const RS = 12; const LW = 15; const RW = 16;

const mx = (p) => 1 - p.x;
const seen = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.y) && (p.visibility === undefined || p.visibility > 0.35);

/**
 * What the keeper's body says: sw (shoulder width), cx (shoulder middle), high (an arm is up over the shoulders), reach (how far the
 * active hand is to the side, in shoulder widths, + is the player's right), lean (set by the caller). null when no body.
 */
export function readBody(lm) {
  if (!Array.isArray(lm) || lm.length < 17) return null;
  const ls = lm[LS]; const rs = lm[RS];
  if (!seen(ls) || !seen(rs)) return null;
  const sw = Math.hypot(ls.x - rs.x, ls.y - rs.y);
  if (sw < 0.04) return null;
  const cx = (mx(ls) + mx(rs)) / 2; const cy = (ls.y + rs.y) / 2;
  const wr = [lm[LW], lm[RW]].filter(seen).map((p) => ({ x: mx(p), y: p.y }));
  let high = false; let reach = 0;
  if (wr.length) {
    wr.sort((a, b) => a.y - b.y);
    const top = wr[0];
    high = top.y < cy - 0.5 * sw;
    const both = wr.length === 2 && Math.abs(wr[0].y - wr[1].y) < 0.35 * sw;
    reach = ((both ? (wr[0].x + wr[1].x) / 2 : top.x) - cx) / sw;
  }
  const nose = seen(lm[NOSE]) ? lm[NOSE] : null;
  return { sw, cx, cy, high, reach, noseX: nose ? mx(nose) : cx };
}

/** Keeps the keeper's zone steady: a short vote over the last frames, and a start position to measure leaning from. */
export function createKeeper(lay) {
  let baseline = null; const calib = []; let col = null; let row = 1; const votes = [];
  let liveAt = -1e9;
  return {
    setLayout(l) { lay = l; col = null; votes.length = 0; },
    /** Forget where the player stands; the next frames measure it again. */
    recalibrate() { baseline = null; calib.length = 0; votes.length = 0; col = null; },
    /** Feed one frame of 33 points at time `now` (ms). Returns {zone, col, row, live} (zone is a cell index, or -1 when no body). */
    update(lm, now) {
      const b = readBody(lm);
      if (!b) { if (now - liveAt > 800) { votes.length = 0; col = null; } return this.state(now); }
      liveAt = now;
      if (baseline === null) {
        if (!b.high) calib.push(b.cx);
        if (calib.length >= 8) { calib.sort((a, c) => a - c); baseline = calib[calib.length >> 1]; }
      }
      const lean = baseline === null ? 0 : (b.cx - baseline) / b.sw;
      const score = b.reach * 0.8 + lean * 1.4;
      let c;
      if (lay.cols === 2) {
        c = score > 0.12 ? 1 : score < -0.12 ? 0 : col === null ? (score >= 0 ? 1 : 0) : col;
      } else {
        const prevMid = col === 1; const t = prevMid ? 0.8 : 0.55;
        c = score > t ? 2 : score < -t ? 0 : 1;
      }
      const r = lay.rows === 1 ? 0 : b.high ? 0 : 1;
      votes.push(cellAt(lay, c, r)); if (votes.length > 5) votes.shift();
      const tally = new Map(); for (const v of votes) tally.set(v, (tally.get(v) || 0) + 1);
      let best = -1; let bn = 0; for (const [k, n] of tally) if (n > bn) { bn = n; best = k; }
      this.zoneNow = best; col = lay.cells[best].col; row = lay.cells[best].row;
      return this.state(now);
    },
    state(now) { return { zone: now - liveAt > 800 || !votes.length ? -1 : this.zoneNow, col, row, live: now - liveAt <= 800, calibrated: baseline !== null }; },
    zoneNow: -1,
  };
}

/** One hand's 21 points → where the palm is (mirrored, 0..1) and whether it is open or a fist. */
export function readHand(lm) {
  if (!Array.isArray(lm) || lm.length < 21) return null;
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const w = lm[0]; const palm = d(w, lm[9]);
  if (palm < 0.015) return null;
  const tips = [8, 12, 16, 20].map((i) => d(w, lm[i]) / palm);
  const ratio = (tips[0] + tips[1] + tips[2] + tips[3]) / 4;
  const cx = [0, 5, 9, 13, 17].reduce((s, i) => s + lm[i].x, 0) / 5; const cy = [0, 5, 9, 13, 17].reduce((s, i) => s + lm[i].y, 0) / 5;
  return { x: 1 - cx, y: cy, ratio, open: ratio > 1.55, fist: ratio < 1.3 };
}

/**
 * The view angle a hand asks for. An open hand steers (left/right turns the camera round the goal, up/down tilts it), a fist holds the
 * view where it is, no hand lets it drift back to the start after a pause. Returns {yaw, pitch} in -1..1.
 */
export function createOrbit() {
  let yaw = 0; let pitch = 0; let lastHand = -1e9; let fist = false; let open = false;
  return {
    update(hands, now) {
      const h = hands && hands.length ? readHand(hands[0]) : null;
      if (h) {
        lastHand = now;
        if (h.fist && (fist || h.ratio < 1.3)) fist = true; else if (h.open) fist = false;
        open = h.open;
        if (!fist && h.open) {
          const tx = Math.max(-1, Math.min(1, (h.x - 0.5) * 2.4)); const ty = Math.max(-1, Math.min(1, (0.5 - h.y) * 2.0));
          yaw += (tx - yaw) * 0.35; pitch += (ty - pitch) * 0.35;
        }
      } else if (now - lastHand > 2500) { yaw *= 0.97; pitch *= 0.97; open = false; fist = false; }
      return this.state(now);
    },
    state(now) { return { yaw, pitch, hand: now - lastHand < 600, fist, open }; },
  };
}
