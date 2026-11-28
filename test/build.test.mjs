import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseHTML } from 'linkedom';
import { connect, playable } from '../src/bridge.js';

const html = readFileSync(new URL('../dist/penalty-3d.html', import.meta.url), 'utf8');

test('one valid jl-camera block: a camera player with a Bộ đề and one model input per goal zone', () => {
  const { document } = parseHTML(html);
  const blocks = document.querySelectorAll('script#jl-camera');
  assert.equal(blocks.length, 1);
  const m = JSON.parse(blocks[0].textContent);
  assert.ok(m.name.length >= 1 && m.name.length <= 60); assert.ok(m.description.length <= 300);
  assert.ok(m.inputs.length >= 2 && m.inputs.length <= 20, 'the model needs inputs to map onto');
  assert.deepEqual(m.inputs.map((i) => i.key), ['A', 'B', 'C', 'D', 'E', 'F']); assert.ok(m.inputs.every((i) => i.label.length >= 1 && i.label.length <= 40));
  assert.deepEqual(m.inputs.filter((i) => i.required).map((i) => i.key), ['A', 'B']);
  assert.deepEqual(m.kinds, ['pose', 'image', 'audio', 'hands']); assert.equal(m.questions, 'exam');
  assert.equal(m.content, undefined); assert.equal(m.camera, undefined, 'not a game player');
  assert.ok(m.questionTypes.every((k) => ['single', 'truefalse'].includes(k)));
  assert.ok(html.length < 2 * 1024 * 1024, 'under the 2 MB limit');
});

test('nothing in the file reaches the network, evaluates text or opens windows (the three.js library keeps a few harmless flags)', () => {
  const body = html.replace(/<script type="application\/json"[\s\S]*?<\/script>/, '');
  const bad = [/fetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /sendBeacon/, /EventSource/, /import\s*\(/, /(?<![.\w])eval\s*\(/, /(?<![.\w])Function\b/, /(?<![.\w])open\s*\(/, /(?<![.\w])Worker\s*\(/, /localStorage|sessionStorage|indexedDB/, /<script[^>]+src=/, /getUserMedia|SpeechRecognition/, /MediaRecorder|captureStream|createImageBitmap/];
  for (const re of bad) assert.ok(!re.test(body), 'found ' + re);
  // our own code only talks to the parent with postMessage
  assert.ok(!/\bparent\.(?!postMessage)/.test(readFileSync(new URL('../src/bridge.js', import.meta.url), 'utf8')));
  assert.ok(!/\btop\b\./.test(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8')));
});

function fakeWin() {
  const sent = []; const parent = { postMessage: (m) => sent.push(m) }; const ls = [];
  const win = { parent, addEventListener: (t, f) => { if (t === 'message') ls.push(f); } };
  return { win, sent, emit: (data, source = parent) => ls.forEach((f) => f({ source, data })) };
}
const q = (answer, n) => ({ id: 'q', type: 'single', html: 'x', answer, choices: ['A', 'B', 'C', 'D', 'E', 'F', 'G'].slice(0, n).map((k) => ({ key: k, html: k })) });

test('playable: single and true/false with 2 to 6 answers and a real answer key', () => {
  assert.equal(playable([q('A', 2), q('A', 6)]).length, 2);
  assert.equal(playable([q('A', 1), q('A', 7), q('Z', 4), { id: 'm', type: 'multi', choices: [], answer: 'A' }, null]).length, 0);
  const tf = playable([{ id: 't', type: 'truefalse', html: 'x', answer: 'T', choices: [] }]);
  assert.deepEqual(tf[0].choices.map((c) => c.key), ['T', 'F']);
});

test('bridge: ready, init with questions and inputs, the model, hands and speech in; the commands out; strangers ignored', () => {
  const f = fakeWin(); const got = { init: [], sp: [], r: [], e: 0, fr: [], st: [], h: [] };
  const b = connect(f.win, { onInit: (i) => got.init.push(i), onSpeech: (s) => got.sp.push(s), onResult: (k, c) => got.r.push([k, c]), onEmpty: () => got.e++, onFrame: (s) => got.fr.push(s), onStatus: (s) => got.st.push(s), onHand: (h, a) => got.h.push([h, a]) });
  assert.deepEqual(f.sent, [{ type: 'ready' }]);
  f.emit({ type: 'camera.init', locale: 'en', inputs: [{ key: 'A' }], questions: [q('B', 4), { id: 'x', type: 'text' }] });
  assert.equal(got.init[0].locale, 'en'); assert.equal(got.init[0].questions.length, 1); assert.equal(got.init[0].skipped, 1); assert.equal(got.init[0].inputs.length, 1); assert.equal(got.init[0].mode, 'play');
  f.emit({ type: 'camera.speech', text: 'hello', final: false, available: true }); assert.deepEqual(got.sp[0], { text: 'hello', final: false, available: true, error: '' });
  f.emit({ type: 'camera.result', input: 'C', confidence: 0.9 }); assert.deepEqual(got.r, [['C', 0.9]]);
  f.emit({ type: 'camera.empty' }); assert.equal(got.e, 1);
  f.emit({ type: 'camera.frame', scores: { A: 0.2, B: 0.8 } }); assert.deepEqual(got.fr[0], { A: 0.2, B: 0.8 });
  f.emit({ type: 'camera.status', state: 'ready' }); assert.deepEqual(got.st, ['ready']);
  f.emit({ type: 'camera.hand', hands: [[{ x: 0.1, y: 0.2 }]], available: true }); assert.equal(got.h[0][0].length, 1); assert.equal(got.h[0][1], true);
  f.emit({ type: 'camera.hand', hands: [], available: false }); assert.equal(got.h[1][1], false);
  f.emit({ type: 'camera.speech', text: 'spoof' }, {}); f.emit({ type: 'camera.result', input: 'A' }, {});
  assert.equal(got.sp.length, 1); assert.equal(got.r.length, 1);
  b.listen(true, 'vi-VN'); b.listen(false); b.askHands(true); b.askHands(false); b.saveOptions({ a: 1 }); b.finish({ correct: 1, total: 2 }); b.finish({ correct: 9, total: 9 });
  assert.deepEqual(f.sent.slice(1), [{ type: 'speech', on: true, lang: 'vi-VN' }, { type: 'speech', on: false }, { type: 'hands', on: true }, { type: 'hands', on: false }, { type: 'options.change', options: { a: 1 } }, { type: 'finish', correct: 1, total: 2 }]);
  b.again(); b.finish({ correct: 2, total: 2 }); assert.equal(f.sent.at(-1).correct, 2);
});
