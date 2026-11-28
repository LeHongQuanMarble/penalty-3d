// Compares what a student said with the answers of a question. Pure: no DOM, no browser.

const NUM = { khong: '0', mot: '1', hai: '2', ba: '3', bon: '4', tu: '4', nam: '5', sau: '6', bay: '7', tam: '8', chin: '9', muoi: '10' };
// How a letter is heard: "đáp án bê", "chọn xê", "đê" ... (folded: no accents, đ is d)
const LETTER = { A: ['a'], B: ['b', 'be', 'bi'], C: ['c', 'ce', 'xe', 'si', 'xi'], D: ['d', 'de', 'di'], E: ['e'], F: ['f', 'ef'] };

/** Lower case, no accents (đ too), no punctuation, single spaces. */
export function fold(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

/** Words of a text, number words turned into digits ("bốn" is "4"). */
export function words(s) {
  const f = fold(s);
  return f ? f.split(' ').map((w) => NUM[w] || w) : [];
}

export function plain(html) { return String(html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'); }

function distance(a, b) {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]; prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const up = prev[j];
      prev[j] = Math.min(up + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = up;
    }
  }
  return prev[b.length];
}

/** Close enough: equal, or at most one slip per 5 letters (none for a word of 3 letters or fewer). */
function near(a, b) { return a === b || distance(a, b) <= Math.floor(b.length / 5); }

function textScore(heard, c) {
  const n = c.length;
  if (!n) return 0;
  const cj = c.join(' ');
  let best = 0;
  for (let size = Math.max(1, n - 1); size <= n + 1; size++) {
    for (let i = 0; i + size <= heard.length; i++) {
      const w = heard.slice(i, i + size).join(' ');
      if (w === cj) best = Math.max(best, 4 + n);
      else if (near(w, cj)) best = Math.max(best, 3 + n);
    }
  }
  if (best === 0 && n >= 4) { // a long answer read in part: most of its words are there, in order is not asked
    const have = c.filter((w) => heard.some((h) => near(h, w))).length;
    if (have / n >= 0.7) best = 2 + have / n;
  }
  return best;
}

/**
 * Which choice the student said, or null when it is not clear (nothing matches, or two choices match as well).
 * `choices`: [{key, text|html}]. A letter ("B", "đáp án bê") counts for a single-choice question when it is a short line.
 * Returns {key, score}.
 */
export function pickChoice(said, choices, type = 'single') {
  const heard = words(said).slice(-14);
  if (!heard.length) return null;
  const scored = choices.map((c) => {
    const cw = words(c.text != null ? c.text : plain(c.html));
    let s = textScore(heard, cw);
    if (type === 'single' && heard.length <= 5 && (LETTER[c.key] || []).some((l) => heard.includes(l))) s = Math.max(s, 2.5);
    return { key: c.key, score: s, cw };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
  if (!scored.length) return null;
  // Said more than one answer ("huế hà nội"): not clear. An answer that sits inside a longer one that was also said ("Hà Nội", "Hà Nội mới") does not count twice.
  const said2 = scored.filter((x) => x.score >= 4);
  const inside = (a, b) => a !== b && b.cw.length > a.cw.length && b.cw.join(' ').includes(a.cw.join(' '));
  const firm = said2.filter((x) => !said2.some((y) => inside(x, y)));
  if (firm.length > 1) return null;
  if (scored.length > 1 && scored[1].score === scored[0].score) return null;
  return { key: scored[0].key, score: scored[0].score };
}
