// The game's screens as DOM over the 3D canvas: score, question, answer tiles on the goal, verdict, start and end cards, teacher settings.
import { CHARACTERS, KIT_IDS, KEEPER_KITS, byId } from './characters.js';
import { MODES, LANGS, T } from './sim.js';

export const STR = {
  vi: {
    title: 'Sút Penalty 3D', sub: 'Trả lời đúng để ghi bàn và cản phá!',
    keeper: 'Thủ môn', shooter: 'Người sút', duel: 'Đối đầu',
    keeperHow: 'Tạo dáng bằng cơ thể để bay người vào đúng ô đáp án. Giơ tay cao: hàng trên · hạ tay: hàng dưới · nghiêng người: trái / phải. Giữ yên một chút để chốt.',
    shooterHow: 'Đọc to đáp án để chọn hướng sút. Đúng ô thì vào lưới, sai ô thì thủ môn bắt được. Xòe bàn tay để xoay góc nhìn, nắm tay để giữ lại.',
    duelHow: 'Hai đội thay phiên: một bên đọc đáp án để sút, bên kia tạo dáng để cản. Sút đúng đáp án mà thủ môn không bay vào ô đó thì mới vào!',
    striker: 'Cầu thủ sút', keeperPick: 'Thủ môn', kit: 'Áo thủ môn', start: 'Vào sân', again: 'Chơi lại', q: 'Câu', round: 'Lượt',
    save: 'CẢN PHÁ!', goal: 'VÀO!', conceded: 'BÀN THUA', miss: 'HẾT GIỜ', blocked: 'BỊ CHẶN!', saved: 'BỊ BẮT!', rightWas: 'Đáp án đúng',
    saves: 'Cản phá', goals: 'Bàn thắng', score: 'Đúng', win: 'Chiến thắng!', draw: 'Hòa nhau!', done: 'Hết trận!',
    noq: 'Chưa có câu hỏi để chơi.', skipped: 'câu bị bỏ qua (chưa chơi được)',
    listening: 'Đang nghe… hãy đọc đáp án', heard: 'Nghe được', micOff: 'Micro không dùng được: bấm vào ô đáp án',
    camOn: 'Camera đang theo dõi bạn', camWait: 'Đang bật camera…', camOff: 'Không có camera: dùng phím mũi tên hoặc rê chuột',
    standBack: 'Đứng lùi ra để thấy nửa người trên', hold: 'Giữ yên để chốt',
    teamA: 'Đội A', teamB: 'Đội B', settings: 'Cài đặt', mode: 'Chế độ', rounds: 'Số lượt', time: 'Thời gian mỗi câu', lang: 'Giọng nói', auto: 'Theo lớp',
    orbit: 'Xoay góc nhìn bằng tay', on: 'Bật', off: 'Tắt', names: 'Tên đội', sound: 'Âm thanh', kitName: { green: 'Xanh', orange: 'Cam', purple: 'Tím', pink: 'Hồng' },
    replay: 'HIGHLIGHT', replayTag: 'PHÁT LẠI', slowmo: 'Quay chậm', goalOf: 'Bàn thắng của', saveOf: 'Pha cứu thua của', replayOpt: 'Phát lại bàn thắng',
    intro: 'Cảnh dẫn trước khi sút', welcome: 'Chào mừng đến sân vận động JULY', shootout: 'Loạt sút luân lưu', keeperSet: 'Thủ môn sẵn sàng trên vạch gôn', takerSet: 'Đặt bóng lên chấm phạt đền, cách khung thành 11 m', refSet: 'Trọng tài chuẩn bị thổi còi', skip: 'Bấm để bỏ qua ▸', gk: 'Thủ môn',
    tipTap: 'Mẹo: có thể đọc cả đáp án, hoặc chỉ đọc chữ cái A, B, C, D.', turn: 'Lượt của', shoots: 'sút', keeps: 'giữ gôn',
  },
  en: {
    title: '3D Penalty Shootout', sub: 'Answer right to score and to save!',
    keeper: 'Goalkeeper', shooter: 'Shooter', duel: 'Face-off',
    keeperHow: 'Strike a pose with your body to dive into the right answer zone. Arms up: top row · arms down: bottom row · lean: left / right. Hold still to lock in.',
    shooterHow: 'Say the answer out loud to aim your shot. The right zone is a goal, any other the keeper saves. Open your hand to turn the view, make a fist to hold it.',
    duelHow: 'Two teams take turns: one says an answer to shoot, the other poses to block. A goal needs the right answer and a keeper who dives elsewhere!',
    striker: 'Shooter', keeperPick: 'Goalkeeper', kit: 'Keeper kit', start: 'Kick off', again: 'Play again', q: 'Q', round: 'Kick',
    save: 'SAVED!', goal: 'GOAL!', conceded: 'CONCEDED', miss: "TIME'S UP", blocked: 'BLOCKED!', saved: 'SAVED!', rightWas: 'Right answer',
    saves: 'Saves', goals: 'Goals', score: 'Correct', win: 'Winner!', draw: "It's a draw!", done: 'Full time!',
    noq: 'There are no questions to play yet.', skipped: 'questions skipped (not playable here)',
    listening: 'Listening… say your answer', heard: 'Heard', micOff: 'No microphone: tap an answer zone',
    camOn: 'The camera is watching you', camWait: 'Starting the camera…', camOff: 'No camera: use arrow keys or the mouse',
    standBack: 'Step back so your upper body shows', hold: 'Hold still to lock in',
    teamA: 'Team A', teamB: 'Team B', settings: 'Settings', mode: 'Mode', rounds: 'Kicks', time: 'Time per question', lang: 'Speech language', auto: 'Match the class',
    orbit: 'Turn the view with your hand', on: 'On', off: 'Off', names: 'Team names', sound: 'Sound', kitName: { green: 'Green', orange: 'Orange', purple: 'Purple', pink: 'Pink' },
    replay: 'HIGHLIGHT', replayTag: 'REPLAY', slowmo: 'Slow motion', goalOf: 'Goal by', saveOf: 'Great save by', replayOpt: 'Replay the goals',
    intro: 'Scene before each kick', welcome: 'Welcome to the JULY stadium', shootout: 'Penalty shootout', keeperSet: 'The keeper is set on his line', takerSet: 'The ball goes on the penalty spot, 11 m from goal', refSet: 'The referee raises the whistle', skip: 'Tap to skip ▸', gk: 'Goalkeeper',
    tipTap: 'Tip: say the whole answer, or just its letter: A, B, C, D.', turn: 'Turn:', shoots: 'shoots', keeps: 'keeps goal',
  },
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** A little portrait made of CSS: the star's skin, hair, kit and number. */
export function avatar(c, role, kit) {
  const k = role === 'keeper' ? KEEPER_KITS[kit] || KEEPER_KITS.green : null;
  const main = k ? k.main : c.kit.main;
  const body = c.kit.pattern === 'stripes' && !k ? `repeating-linear-gradient(90deg,${main} 0 8px,${c.kit.stripe} 8px 16px)` : main;
  return `<span class="av2" style="--body:${body};--trim:${k ? k.trim : c.kit.trim}"><b>${k ? 1 : c.number}</b></span>`;
}

export function createView(root, hooks) {
  root.insertAdjacentHTML('beforeend', `
<div class="hud"></div>
<div class="qcard"><div class="qtag"></div><div class="qbody"></div></div>
<div class="fuse"><i></i></div>
<div class="tiles"></div>
<div class="verdict"></div>
<div class="who"></div>
<div class="intro"></div>
<div class="replay"></div>
<div class="pip" data-jl-camera><canvas class="skel" width="160" height="120"></canvas></div>
<div class="chips"></div>
<button class="mute" type="button"></button>
<div class="settings"></div>
<div class="overlay"></div>`);
  const $ = (c) => root.querySelector('.' + c);
  const el = { hud: $('hud'), qcard: $('qcard'), qtag: $('qtag'), qbody: $('qbody'), fuse: $('fuse').firstElementChild, fuseBox: $('fuse'), tiles: $('tiles'), verdict: $('verdict'), who: $('who'), intro: $('intro'), replay: $('replay'), pip: $('pip'), skel: $('skel'), chips: $('chips'), mute: $('mute'), settings: $('settings'), overlay: $('overlay') };
  const sk = el.skel.getContext('2d');
  let S = STR.vi; let kickKey = ''; let tiles = []; let hudKey = ''; let overlayKey = ''; let settingsKey = ''; let chipsKey = ''; let verdictKey = ''; let whoKey = '';
  let introKey = ''; let replayKey = ''; let sel = null; // what the start card has chosen (mode, striker, keeper, kit)

  el.mute.addEventListener('click', () => hooks.onMute());
  el.tiles.addEventListener('click', (e) => { const c = e.target.closest && e.target.closest('.tile'); if (c) hooks.onTap(Number(c.dataset.i)); });
  el.tiles.addEventListener('pointermove', (e) => { const c = e.target.closest && e.target.closest('.tile'); hooks.onHover(c ? Number(c.dataset.i) : -1); });
  el.tiles.addEventListener('pointerleave', () => hooks.onHover(-1));

  const modeName = (m) => S[m];
  const teamName = (g, i) => (i === 0 ? g.opts.nameA : g.opts.nameB);

  function hud(g) {
    const log = g.log.map((l) => (l.team ? 'b' : 'a') + l.outcome).join(',');
    const key = [g.mode, g.k, g.phase === 'over' ? 'o' : '', g.good, g.scores.join('-'), log, g.opts.nameA, g.opts.nameB, g.kicks, S.round].join('|');
    if (key === hudKey) return; hudKey = key;
    const dots = (team) => {
      const mine = g.log.filter((l) => (g.mode === 'duel' ? l.team === team : true));
      const total = g.mode === 'duel' ? g.opts.rounds : g.kicks;
      let h = ''; for (let i = 0; i < total; i++) { const l = mine[i]; h += `<i class="dot ${l ? (l.outcome === 'goal' ? (g.mode === 'keeper' ? 'lose' : 'win') : l.outcome === 'saved' ? (g.mode === 'keeper' ? 'win' : 'lose') : 'lose') : ''}"></i>`; } return h;
    };
    if (g.mode === 'duel') {
      el.hud.innerHTML = `<div class="team a"><b>${esc(g.opts.nameA)}</b><span class="sc">${g.scores[0]}</span><span class="dots">${dots(0)}</span></div>
<div class="mid">${S.round} ${Math.min(g.k + 1, g.kicks)}/${g.kicks}</div>
<div class="team b"><span class="dots">${dots(1)}</span><span class="sc">${g.scores[1]}</span><b>${esc(g.opts.nameB)}</b></div>`;
    } else {
      const label = g.mode === 'keeper' ? S.saves : S.goals;
      el.hud.innerHTML = `<div class="team a solo"><b>${label}</b><span class="sc">${g.good}</span><span class="dots">${dots(0)}</span></div><div class="mid">${S.round} ${Math.min(g.k + 1, g.kicks)}/${g.kicks}</div>`;
    }
  }

  function buildKick(g, rects) {
    const k = g.kick; const q = k.q;
    el.qtag.textContent = `${S.q} ${g.k + 1}`;
    el.qbody.innerHTML = (q.html || '') + (q.figure ? `<img alt="" src="${q.figure.replace(/"/g, '')}">` : '');
    const len = el.qbody.textContent.length; el.qcard.style.setProperty('--qs', (len > 160 ? 19 : len > 90 ? 23 : 28) + 'px');
    el.tiles.innerHTML = q.choices.map((c, i) => `<div class="tile" data-i="${i}"><b>${c.key === 'T' ? '✔' : c.key === 'F' ? '✘' : esc(c.key)}</b><span>${c.html}</span></div>`).join('');
    tiles = [...el.tiles.children]; tiles.forEach((t) => { t.dataset.cls = ''; t.dataset.pos = ''; });
  }

  function intro(g, ui) {
    const k = g.kick; let key = ''; let stage = 0;
    if (g.phase === 'intro' && k) { const open = k.open || 0; const tt = g.t - open; stage = g.t < open ? 0 : tt < 1.1 ? 1 : tt < 2.2 ? 2 : 3; key = g.k + ':' + stage + ':' + S.round; }
    if (key === introKey) return; introKey = key;
    if (!key) { el.intro.className = 'intro'; el.intro.innerHTML = ''; return; }
    const c = ui.cast; if (!c) return;
    let no; let name; let sub; let color;
    if (stage === 0) { no = '⚽'; name = S.welcome; sub = S.shootout; color = '#e8c547'; }
    else if (stage === 1) { no = 1; name = c.keeper.name; sub = S.keeperSet; color = c.keeperColor; }
    else if (stage === 2) { no = c.shooter.number; name = c.shooter.name; sub = (c.team ? c.team + ' · ' : '') + S.takerSet; color = c.shooter.kit.main; }
    else { no = '🔔'; name = S.refSet; sub = S.round + ' ' + (g.k + 1) + '/' + g.kicks; color = '#e8c547'; }
    el.intro.className = 'intro on';
    el.intro.innerHTML = `<div class="cap" style="--c:${color}"><span class="no">${no}</span><div><b>${esc(name)}</b><small>${esc(sub)}</small></div></div><div class="skip">${S.skip}</div>`;
  }

  function who(g) {
    const k = g.kick; let key = '';
    if (g.phase === 'ask' && g.mode === 'duel' && k) key = k.shooter + ':' + g.k;
    if (key === whoKey) return; whoKey = key;
    el.who.className = 'who' + (key ? ' on' : '');
    if (key) { const sh = teamName(g, k.shooter); const kp = teamName(g, k.keeper); el.who.innerHTML = `<b class="t${k.shooter}">${esc(sh)}</b> ${S.shoots} · <b class="t${k.keeper}">${esc(kp)}</b> ${S.keeps}`; } else el.who.innerHTML = '';
  }

  function replay(g, ui) {
    const k = g.kick; let key = '';
    if (g.phase === 'replay' && k && ui.cast) key = g.k + ':' + (g.t > 2.6 ? 'c' : 's') + ':' + S.replay;
    if (key === replayKey) return; replayKey = key;
    if (!key) { el.replay.className = 'replay'; el.replay.innerHTML = ''; return; }
    const c = ui.cast; const star = g.mode === 'keeper' ? c.keeper : c.shooter; const word = star.cheer[ui.locale === 'en' ? 'en' : 'vi'];
    const who = g.mode === 'keeper' ? S.saveOf : S.goalOf;
    el.replay.className = 'replay on';
    el.replay.innerHTML = `<div class="wipe"></div><div class="badge"><i></i>${S.replayTag}</div><div class="hl"><b>${S.replay}</b><span>${who} <em>${esc(star.name)}</em> · ${S.slowmo} ×0.4</span></div>` + (g.t > 2.6 ? `<div class="cheer" style="--a:${star.cheer.a};--b:${star.cheer.b}">${esc(word)}</div>` : '') + `<div class="skip">${S.skip}</div>`;
  }

  function verdict(g, ui) {
    const k = g.kick; let key = '';
    if (g.phase === 'result' && k && g.t > 0.15) key = g.k + ':' + k.outcome + ':' + k.reason + ':' + (ui.cast ? ui.cast.shooter.id + ui.cast.keeper.id : '');
    if (key === verdictKey) return; verdictKey = key;
    if (!key) { el.verdict.className = 'verdict'; el.verdict.innerHTML = ''; return; }
    const right = k.q.choices[k.correct];
    let big; let cls;
    if (k.outcome === 'goal') { big = g.mode === 'keeper' ? S.conceded : S.goal; cls = g.mode === 'keeper' ? 'no' : 'ok'; }
    else if (k.outcome === 'saved') { big = g.mode === 'keeper' ? S.save : k.reason === 'blocked' ? S.blocked : S.saved; cls = g.mode === 'keeper' ? 'ok' : 'no'; }
    else { big = S.miss; cls = 'no'; }
    const showRight = !k.right;
    el.verdict.className = 'verdict on ' + cls;
    const star = ui.cast && (k.outcome === 'goal' && g.mode !== 'keeper' ? ui.cast.shooter : k.outcome === 'saved' ? ui.cast.keeper : null);
    const cheer = star ? `<em class="cheer" style="--a:${star.cheer.a};--b:${star.cheer.b}">${esc(star.cheer[ui.locale === 'en' ? 'en' : 'vi'])}</em>` : '';
    el.verdict.innerHTML = `${big}${cheer}${showRight ? `<small>${S.rightWas}: <b>${esc(right.key === 'T' ? '✔' : right.key === 'F' ? '✘' : right.key)}</b> ${right.html}</small>` : ''}`;
  }

  function chips(g, ui) {
    const parts = [];
    const needMic = g.mode !== 'keeper'; const needCam = g.mode !== 'shooter' || ui.orbitOn;
    if (g.phase === 'ask' && needMic) parts.push(ui.mic.state === 'off' ? `<span class="chip warn">🎤 ${S.micOff}</span>` : `<span class="chip on">🎤 ${ui.mic.heard ? S.heard + ': <b>' + esc(ui.mic.heard) + '</b>' : S.listening}</span>`);
    if (g.phase === 'ask' && g.mode !== 'shooter') parts.push(ui.cam === 'on' ? (ui.zone >= 0 ? '<span class="chip on">📷 ' + (g.hold.zone >= 0 && g.hold.t > 0 ? S.hold : S.camOn) + '</span>' : `<span class="chip warn">📷 ${S.standBack}</span>`) : ui.cam === 'loading' ? `<span class="chip">📷 ${S.camWait}</span>` : `<span class="chip warn">📷 ${S.camOff}</span>`);
    const key = parts.join('');
    if (key !== chipsKey) { chipsKey = key; el.chips.innerHTML = key; }
  }

  function skeleton(ui) {
    sk.clearRect(0, 0, 160, 120);
    const lm = ui.pose; if (!lm) return;
    sk.strokeStyle = '#ffd166'; sk.lineWidth = 3; sk.fillStyle = '#ffffff';
    const P = (i) => ({ x: (1 - lm[i].x) * 160, y: lm[i].y * 120 });
    const link = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24]];
    sk.beginPath(); for (const [a, b] of link) { if (!lm[a] || !lm[b]) continue; const p = P(a); const q = P(b); sk.moveTo(p.x, p.y); sk.lineTo(q.x, q.y); } sk.stroke();
    for (const i of [0, 11, 12, 13, 14, 15, 16]) { if (!lm[i]) continue; const p = P(i); sk.beginPath(); sk.arc(p.x, p.y, 3, 0, 6.3); sk.fill(); }
  }

  function overlay(g, ui) {
    const key = g.phase === 'ready' ? ['r', ui.nq, ui.skipped, ui.locale, JSON.stringify(ui.sel), ui.mode].join(':') : g.phase === 'over' ? ['o', g.right, g.kicks, g.scores.join('-'), g.winner, g.mode].join(':') : '';
    if (key === overlayKey) return; overlayKey = key;
    if (!key) { el.overlay.className = 'overlay'; el.overlay.innerHTML = ''; return; }
    el.overlay.className = g.phase === 'ready' ? 'overlay on ready' : 'overlay on';
    if (g.phase === 'ready') {
      const s = ui.sel; const how = S[s.mode + 'How'];
      const chars = (role, cur) => CHARACTERS.map((c) => `<button type="button" class="pick${c.id === cur ? ' sel' : ''}" data-role="${role}" data-id="${c.id}" title="${esc(c.hint)}">${avatar(c, role, s.kit)}<em>${esc(c.name)}</em></button>`).join('');
      const kits = KIT_IDS.map((k) => `<button type="button" class="kit${k === s.kit ? ' sel' : ''}" data-kit="${k}" style="--c:${KEEPER_KITS[k].main}" title="${S.kitName[k]}"></button>`).join('');
      el.overlay.innerHTML = `<div class="card start">` + (ui.nq ? `
<div class="col"><h1>⚽ ${S.title}</h1><div class="seg modes">${MODES.map((m) => `<button type="button" data-mode="${m}" class="${m === s.mode ? 'sel' : ''}">${modeName(m)}</button>`).join('')}</div><p class="how">${how}</p></div>
<div class="col"><h3>${S.striker}</h3><div class="picks">${chars('striker', s.striker)}</div></div>
<div class="col"><h3>${S.keeperPick}</h3><div class="picks">${chars('keeper', s.keeper)}</div><div class="kits"><span>${S.kit}</span>${kits}</div></div>
<div class="col"><button class="go" type="button">${S.start}</button><p class="hint">${ui.skipped ? ui.skipped + ' ' + S.skipped : ''}</p></div>` : `<div class="col"><h1>⚽ ${S.title}</h1><p>${S.noq}</p></div>`) + '</div>';
      const c = el.overlay.querySelector('.card');
      c.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.classList.contains('go')) return hooks.onStart();
        if (b.dataset.mode) return hooks.onSelect({ mode: b.dataset.mode });
        if (b.dataset.kit) return hooks.onSelect({ kit: b.dataset.kit });
        if (b.dataset.role) return hooks.onSelect({ [b.dataset.role]: b.dataset.id });
      });
    } else {
      const stars = g.kicks ? Math.round((g.right / g.kicks) * 3) : 0;
      let head = S.done; let line = '';
      if (g.mode === 'duel') { head = g.winner < 0 ? S.draw : `${esc(teamName(g, g.winner))} · ${S.win}`; line = `${esc(g.opts.nameA)} ${g.scores[0]} – ${g.scores[1]} ${esc(g.opts.nameB)}`; }
      else line = (g.mode === 'keeper' ? S.saves : S.goals) + ' ' + g.good + '/' + g.kicks;
      el.overlay.innerHTML = `<div class="card"><h1>${head}</h1><div class="stars">${'★'.repeat(stars)}<s>${'★'.repeat(3 - stars)}</s></div><p class="big">${line}</p><p>${S.score} ${g.right}/${g.kicks}</p><button class="go" type="button">${S.again}</button></div>`;
      el.overlay.querySelector('.go').addEventListener('click', () => hooks.onReplay());
    }
  }

  function settings(g, ui) {
    if (ui.mode !== 'setup') { if (settingsKey !== 'off') { settingsKey = 'off'; el.settings.className = 'settings'; } return; }
    const o = ui.opts; const key = JSON.stringify(o) + ui.locale + ui.sound; if (key === settingsKey) return; settingsKey = key;
    const seg = (name, vals, cur, label, title) => `<div class="row"><label>${title || name}</label>${vals.map((v) => `<button type="button" data-k="${name}" data-v="${v}" class="${String(v) === String(cur) ? 'sel' : ''}">${label(v)}</button>`).join('')}</div>`;
    el.settings.className = 'settings on';
    el.settings.innerHTML = `<h3>⚙ ${S.settings}</h3>
${seg('mode', MODES, o.mode, (v) => modeName(v), S.mode)}
${seg('rounds', [3, 5, 8, 10], o.rounds, (v) => v, S.rounds)}
${seg('seconds', [10, 15, 25], o.seconds, (v) => v + 's', S.time)}
${seg('lang', LANGS, o.lang, (v) => (v === 'auto' ? S.auto : v === 'vi-VN' ? 'Tiếng Việt' : 'English'), S.lang)}
${seg('orbit', [true, false], o.orbit, (v) => (v ? S.on : S.off), S.orbit)}
${seg('intro', [true, false], o.intro, (v) => (v ? S.on : S.off), S.intro)}
${seg('replay', [true, false], o.replay, (v) => (v ? S.on : S.off), S.replayOpt)}
<div class="row"><label>${S.striker}</label>${CHARACTERS.map((c) => `<button type="button" class="mini${c.id === o.striker ? ' sel' : ''}" data-k="striker" data-v="${c.id}" title="${esc(c.name)}">${avatar(c, 'striker')}</button>`).join('')}</div>
<div class="row"><label>${S.keeperPick}</label>${CHARACTERS.map((c) => `<button type="button" class="mini${c.id === o.keeper ? ' sel' : ''}" data-k="keeper" data-v="${c.id}" title="${esc(c.name)}">${avatar(c, 'keeper', o.kit)}</button>`).join('')}</div>
<div class="row"><label>${S.kit}</label>${KIT_IDS.map((k) => `<button type="button" class="kit${k === o.kit ? ' sel' : ''}" data-k="kit" data-v="${k}" style="--c:${KEEPER_KITS[k].main}" title="${S.kitName[k]}"></button>`).join('')}</div>
<div class="row"><label>${S.names}</label><input data-name="nameA" maxlength="16" value="${esc(o.nameA)}"><input data-name="nameB" maxlength="16" value="${esc(o.nameB)}"></div>`;
    el.settings.querySelectorAll('button[data-k]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.k; let v = b.dataset.v; if (k === 'rounds' || k === 'seconds') v = Number(v); if (k === 'orbit' || k === 'intro' || k === 'replay') v = v === 'true'; hooks.onOptions({ ...o, [k]: v }); }));
    el.settings.querySelectorAll('input[data-name]').forEach((i) => i.addEventListener('change', () => hooks.onOptions({ ...o, [i.dataset.name]: i.value })));
  }

  function tilesFrame(g, ui, rects) {
    const k = g.kick; if (!k || g.phase === 'ready' || g.phase === 'over' || g.phase === 'intro' || g.phase === 'replay') { if (el.tiles.innerHTML) { el.tiles.innerHTML = ''; tiles = []; kickKey = ''; } el.qcard.classList.remove('on'); el.fuseBox.classList.remove('on'); return; }
    const kk = g.k + ':' + g.mode + ':' + S.q; if (kk !== kickKey) { kickKey = kk; buildKick(g, rects); }
    el.qcard.classList.add('on'); el.fuseBox.classList.add('on');
    const left = Math.max(0, 1 - g.t / g.opts.seconds); el.fuse.style.width = (g.phase === 'ask' ? left * 100 : 0) + '%'; el.fuse.className = left < 0.25 ? 'low' : '';
    const n = tiles.length;
    tiles.forEach((t, i) => {
      const r = rects[i]; if (!r) return;
      const w = Math.max(100, Math.min(250, r.w * 0.94)); const h = r.h < 74 ? 38 : 44; const cy = r.y;
      const pos = (r.x - w / 2).toFixed(0) + ',' + (cy - h / 2).toFixed(0) + ',' + w.toFixed(0) + ',' + h.toFixed(0);
      if (pos !== t.dataset.pos) { t.dataset.pos = pos; t.style.cssText = `transform:translate(${r.x - w / 2}px,${cy - h / 2}px);width:${w}px;height:${h}px;font-size:${n >= 5 ? 15 : 17}px`; }
      let cls = 'tile';
      if (g.phase === 'ask') { if (ui.hot === i) cls += ' hot'; if (g.mode !== 'shooter' && ui.zone === i) cls += ' mine'; if (g.mode === 'keeper' && g.hold.zone === i && g.hold.t > 0) cls += ' locking'; }
      else { cls += ' dim'; if (i === k.correct && (g.phase === 'result' || g.t > T.FLIGHT - 0.2)) cls += ' good'; else if (i === k.shotZone && k.shotZone !== k.correct && g.phase === 'result') cls += ' bad'; }
      if (cls !== t.dataset.cls) { t.dataset.cls = cls; t.className = cls; }
      if (g.mode === 'keeper' && g.phase === 'ask') { const f = g.hold.zone === i ? Math.min(1, g.hold.t / T.HOLD) : 0; t.style.setProperty('--fill', (f * 360).toFixed(0) + 'deg'); }
    });
  }

  return {
    setLocale(l) { S = STR[l] || STR.vi; hudKey = overlayKey = settingsKey = chipsKey = verdictKey = whoKey = introKey = replayKey = ''; kickKey = ''; el.mute.textContent = ''; },
    /** One frame of UI. ui: {mic, cam, zone, hot, pose, sel, opts, mode, locale, nq, skipped, orbitOn, sound}. */
    frame(g, ui, rects) {
      root.classList.toggle('setup', ui.mode === 'setup');
      hud(g); tilesFrame(g, ui, rects); verdict(g, ui); who(g); intro(g, ui); replay(g, ui); chips(g, ui); overlay(g, ui); settings(g, ui);
      el.mute.textContent = ui.sound ? '🔊' : '🔇';
      const showPip = g.phase !== 'ready' && ui.cam !== 'off' && g.mode !== 'shooter' || ui.cam === 'on';
      el.pip.className = 'pip' + (showPip ? ' on' : ''); skeleton(ui);
    },
    avatar,
  };
}
