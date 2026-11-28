const TF = [{ key: 'T', html: 'Đúng', text: 'Đúng' }, { key: 'F', html: 'Sai', text: 'Sai' }];

/** The questions this game can ask: single choice and true/false, 2 to 6 answers. Anything else is skipped. */
export function playable(questions) {
  const out = [];
  for (const q of Array.isArray(questions) ? questions : []) {
    if (!q || (q.type !== 'single' && q.type !== 'truefalse')) continue;
    const choices = Array.isArray(q.choices) && q.choices.length ? q.choices : q.type === 'truefalse' ? TF : [];
    if (choices.length < 2 || choices.length > 6) continue;
    if (!choices.some((c) => c.key === q.answer)) continue;
    out.push({
      id: q.id, type: q.type, html: q.html || '', figure: q.figure || '', answer: q.answer,
      choices: choices.map((c) => ({ key: c.key, html: c.html || c.text || c.key, text: c.text || '' })),
    });
  }
  return out;
}

/**
 * Talks to the JULY page as a camera player: the app's pose model is mapped onto our inputs A to F, one per goal zone. The camera is the only input.
 * In: camera.init (inputs, questions), camera.result / empty / frame / status (the model).
 * Out: ready, options.change, finish. Only the parent window counts.
 */
export function connect(win, hooks) {
  let finished = false;
  win.addEventListener('message', (e) => {
    const d = e && e.data;
    if (!d || typeof d !== 'object' || e.source !== win.parent) return;
    if (d.type === 'camera.init') {
      finished = false;
      const raw = Array.isArray(d.questions) ? d.questions : Array.isArray(d.content) ? d.content : [];
      const qs = playable(raw);
      const sv = d.services && typeof d.services === 'object' ? d.services : {};
      hooks.onInit({ locale: d.locale === 'en' ? 'en' : 'vi', mode: d.mode === 'setup' ? 'setup' : 'play', options: d.options, questions: qs, skipped: raw.length - qs.length, camera: sv.camera !== false, inputs: Array.isArray(d.inputs) ? d.inputs : [] });
    } else if (d.type === 'camera.result') {
      hooks.onResult(String(d.input || ''), Number(d.confidence) || 0);
    } else if (d.type === 'camera.empty') {
      hooks.onEmpty();
    } else if (d.type === 'camera.frame') {
      hooks.onFrame(d.scores && typeof d.scores === 'object' ? d.scores : {});
    } else if (d.type === 'camera.status') {
      hooks.onStatus(String(d.state || ''));
    }
  });
  win.parent.postMessage({ type: 'ready' }, '*');
  return {
    saveOptions(options) { win.parent.postMessage({ type: 'options.change', options }, '*'); },
    finish(summary) { if (finished) return; finished = true; win.parent.postMessage({ type: 'finish', correct: summary.correct, total: summary.total }, '*'); },
    again() { finished = false; },
  };
}
