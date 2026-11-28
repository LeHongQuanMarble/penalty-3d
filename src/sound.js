// Small synthesized sounds (Web Audio, nothing loaded). The browser lets sound start only after a click inside the frame.

export function createSound(win) {
  let ctx = null; let on = true; let noise = null;
  const Ctx = win.AudioContext || win.webkitAudioContext;
  function tone(freq, at, len, type, vol, slideTo) {
    if (!ctx || !on) return;
    const o = ctx.createOscillator(); const g = ctx.createGain(); const t = ctx.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
  }
  function hiss(at, len, vol, freq) {
    if (!ctx || !on) return;
    if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.7;
    const g = ctx.createGain(); const t = ctx.currentTime + at;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + len + 0.05);
  }
  return {
    unlock() { try { if (!ctx && Ctx) ctx = new Ctx(); if (ctx && ctx.state === 'suspended') ctx.resume(); } catch (e) { ctx = null; } },
    get on() { return on; },
    toggle() { on = !on; return on; },
    whistle() { tone(2400, 0, 0.18, 'sine', 0.12); tone(2650, 0.2, 0.3, 'sine', 0.12); },
    kick() { tone(150, 0, 0.12, 'sine', 0.35, 60); hiss(0, 0.1, 0.12, 1200); },
    goal() { hiss(0, 1.8, 0.35, 700); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.15 + i * 0.09, 0.22, 'square', 0.07)); },
    save() { tone(110, 0, 0.18, 'triangle', 0.4, 60); hiss(0, 0.5, 0.18, 400); tone(330, 0.2, 0.25, 'square', 0.06, 220); },
    miss() { hiss(0, 0.9, 0.15, 500); tone(300, 0.1, 0.4, 'sawtooth', 0.06, 120); },
    whoosh() { hiss(0, 0.6, 0.22, 1800); tone(220, 0, 0.5, 'sine', 0.08, 900); },
    tick() { tone(880, 0, 0.05, 'square', 0.05); },
    ping() { tone(988, 0, 0.1, 'sine', 0.1); tone(1318, 0.08, 0.14, 'sine', 0.1); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.28, 'triangle', 0.12)); hiss(0, 2.2, 0.3, 900); },
  };
}
