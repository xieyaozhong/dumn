/* 金色通道 · 沙丘全編年互動冒險 — 遊戲引擎 */
(function () {
  'use strict';

  /* ---------------- 資料 ---------------- */
  const BOOKS = window.DUNE_BOOKS || [];
  BOOKS.forEach((b, i) => { b.idx = i; });
  const ERA_ORDER = ['legends', 'schools', 'prelude', 'eve', 'muaddib', 'god', 'scatter'];
  const ERAS = {
    legends: { name: '巴特蘭聖戰紀元', en: 'The Butlerian Jihad', accent: '#7fc4d6', blurb: '人類與會思考的機器之間，長達百年的戰爭。' },
    schools: { name: '大學院紀元', en: 'The Great Schools', accent: '#b9a3ea', blurb: '姊妹會、門泰特、領航員——塑造一萬年秩序的組織誕生。' },
    prelude: { name: '沙丘前奏', en: 'Prelude to Dune', accent: '#5fc0aa', blurb: '一萬年後。雷托公爵、潔西卡與哈肯能男爵的年輕歲月。' },
    eve:     { name: '阿拉吉斯前夜', en: 'Before Arrakis', accent: '#e3a66a', blurb: '亞崔迪家族前往沙丘之前的最後兩年。' },
    muaddib: { name: '穆阿迪布紀元', en: 'The Age of Muad’Dib', accent: '#f2bd52', blurb: '保羅·亞崔迪的崛起、統治與消失。' },
    god:     { name: '神帝紀元', en: 'The God Emperor', accent: '#e8674c', blurb: '雷托二世三千五百年的金色通道。' },
    scatter: { name: '大離散之後', en: 'After the Scattering', accent: '#86a2f5', blurb: '尊母、新姊妹會，以及一萬五千年前的宿敵。' }
  };
  const CHRONO = BOOKS.slice();
  const PUBLIST = BOOKS.slice().sort((a, b) => a.pub - b.pub || a.idx - b.idx);
  const byId = id => BOOKS.find(b => b.id === id);
  const TOTAL_SCENES = BOOKS.reduce((n, b) => n + b.scenes.length, 0);

  const GLYPH = {
    legends: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M24 4 41 14v20L24 44 7 34V14Z"/><circle cx="24" cy="24" r="6"/><path d="M24 4v14M24 30v14M7 14l12 7M29 27l12 7M41 14l-12 7M19 27 7 34"/></svg>',
    schools: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 24C10 13 17 9 24 9s14 4 20 15c-6 11-13 15-20 15S10 35 4 24Z"/><circle cx="24" cy="24" r="7"/><circle cx="24" cy="24" r="2.4" fill="currentColor"/></svg>',
    prelude: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 18c5-5 9-5 13 0s9 5 14 0 9-5 13 0"/><path d="M4 27c5-5 9-5 13 0s9 5 14 0 9-5 13 0"/><path d="M4 36c5-5 9-5 13 0s9 5 14 0 9-5 13 0"/><circle cx="35" cy="9" r="3"/></svg>',
    eve:     '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M30 6a16 16 0 1 0 12 26A14 14 0 0 1 30 6Z"/><circle cx="12" cy="11" r="3.2"/></svg>',
    muaddib: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="24" cy="20" r="9"/><path d="M24 4v4M24 32v0M8 20h4M36 20h4M12.7 8.7l2.8 2.8M32.5 11.5l2.8-2.8"/><path d="M3 38c8-7 15-7 21-2s13 5 21-2"/><path d="M3 44c8-5 15-5 21-1s13 4 21-1" opacity=".6"/></svg>',
    god:     '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="24" cy="24" r="19"/><circle cx="24" cy="24" r="13"/><circle cx="24" cy="24" r="7"/><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M37.4 10.6l-4.2 4.2M14.8 33.2l-4.2 4.2"/></svg>',
    scatter: '<svg viewBox="0 0 48 48" fill="currentColor" stroke="none"><circle cx="24" cy="24" r="3"/><circle cx="10" cy="12" r="1.8"/><circle cx="38" cy="9" r="1.4"/><circle cx="41" cy="30" r="2.1"/><circle cx="8" cy="36" r="1.6"/><circle cx="20" cy="42" r="1.2"/><circle cx="31" cy="40" r="1.6"/><circle cx="16" cy="22" r="1.1"/><circle cx="33" cy="20" r="1.2"/><circle cx="25" cy="7" r="1.1"/></svg>'
  };
  const glyph = era => `<span class="glyph" aria-hidden="true">${GLYPH[era] || ''}</span>`;

  /* ---------------- 存檔 ---------------- */
  const KEY = 'golden-path-dune-v1';
  const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DEF = { done: {}, spice: 3, sort: 'chrono', free: false, sound: false, started: false, anim: !RM };
  let S = load();
  function load() {
    let v = null;
    try { v = JSON.parse(localStorage.getItem(KEY)); } catch (e) { v = null; }
    v = v && typeof v === 'object' ? v : {};
    return Object.assign({}, DEF, v, { done: Object.assign({}, v.done || {}) });
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 無痕模式等 */ } }

  /* ---------------- 工具 ---------------- */
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const order = () => (S.sort === 'pub' ? PUBLIST : CHRONO);
  const isDone = b => !!S.done[b.id];
  const doneCount = () => BOOKS.filter(isDone).length;
  function isUnlocked(b) {
    if (S.free || isDone(b)) return true;
    const L = order(); const i = L.indexOf(b);
    return i === 0 || isDone(L[i - 1]);
  }
  const app = $('#app');
  const ov = $('#overlay');

  function setEra(era) {
    const a = (ERAS[era] && ERAS[era].accent) || '#f2bd52';
    document.documentElement.style.setProperty('--accent', a);
  }
  function show(html, era, focusSel) {
    if (window.PixelStage) PixelStage.stop();
    clearTimeout(replayT);
    app.classList.remove('in');
    app.innerHTML = html;
    setEra(era);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => requestAnimationFrame(() => app.classList.add('in')));
    const f = focusSel && $(focusSel, app);
    if (f) setTimeout(() => f.focus({ preventScroll: true }), 60);
  }
  const spiceHud = () => `<span class="spice" title="香料：用來預視，排除一個錯誤選項"><span class="dot"></span>香料 <b id="spiceN">${S.spice}</b></span>`;
  function updateSpice() { const n = $('#spiceN'); if (n) n.textContent = S.spice; }

  /* ---------------- 像素舞台 ---------------- */
  const PS = () => window.PixelStage;
  const SCN = () => window.PIXEL_SCENES || {};
  let replayT = 0;
  function stageBlock(play, label, cls) {
    const hud = play ? `<div class="stage-hud">
        <span class="stage-tip" id="stageTip"><span class="kbd">← → 移動人物，走到光柱下按空白鍵選擇</span><span class="touch">點畫面移動人物，走到光柱下按「選擇」</span></span>
        <span class="stage-btns"><button class="sbtn touch-only" data-mv="-1" aria-label="向左走">◀</button><button class="sbtn touch-only" data-mv="1" aria-label="向右走">▶</button>
        <button class="sbtn" data-act="replay" id="replayBtn" hidden>↻ 重播</button><button class="sbtn" data-act="anim" aria-pressed="${S.anim}">演出：${S.anim ? '開' : '關'}</button></span></div>` : '';
    return `<div class="stage-wrap ${play ? 'sticky' : ''} ${cls || ''}" id="stageWrap"><div class="stage"><canvas id="stage" width="192" height="80" role="img" aria-label="${esc(label || '像素演出畫面')}"></canvas>${hud}</div>${play ? '<div class="stage-prompt" id="stagePrompt" hidden></div>' : ''}</div>`;
  }
  function mountStage(spec, key, opts) {
    const cv = $('#stage', app);
    if (!cv || !spec || !PS()) { const w = $('#stageWrap', app); if (w && !spec) w.remove(); return; }
    PS().setEnabled(S.anim);
    PS().mount(cv, spec, key, opts || {});
  }
  function onNear(i) {
    const pr = $('#stagePrompt', app), tip = $('#stageTip', app);
    if (!pr) return;
    if (i == null || !R || R.locked) { pr.hidden = true; if (tip) tip.style.visibility = ''; return; }
    pr.innerHTML = `<span class="pt"><b>${i + 1}</b>${esc(R.opts[i].t)}</span><button class="btn small primary" data-act="opt" data-i="${i}">選擇這條路</button>`;
    pr.hidden = false; if (tip) tip.style.visibility = 'hidden';
    sfx.tick();
  }
  function showReplayLater() {
    clearTimeout(replayT);
    const b = $('#replayBtn', app); if (b) b.hidden = true;
    const ms = (PS() && S.anim ? PS().remaining() * 1000 : 0) + 300;
    replayT = setTimeout(() => { const bb = $('#replayBtn', app); if (bb) bb.hidden = false; }, ms);
  }

  /* ---------------- 音效 ---------------- */
  let AC = null, wind = null;
  function ac() {
    if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { AC = new C(); } catch (e) { return null; } }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }
  function startWind() {
    const a = ac(); if (!a || wind) return;
    const len = a.sampleRate * 4, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    const src = a.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    const g = a.createGain(); g.gain.value = 0;
    const lfo = a.createOscillator(); lfo.frequency.value = 0.07;
    const lg = a.createGain(); lg.gain.value = 240;
    lfo.connect(lg); lg.connect(f.frequency);
    src.connect(f); f.connect(g); g.connect(a.destination);
    src.start(); lfo.start();
    g.gain.linearRampToValueAtTime(0.2, a.currentTime + 2.5);
    wind = { src, g, lfo };
  }
  function stopWind() {
    if (!wind || !AC) return;
    const w = wind; wind = null;
    w.g.gain.cancelScheduledValues(AC.currentTime);
    w.g.gain.setValueAtTime(w.g.gain.value, AC.currentTime);
    w.g.gain.linearRampToValueAtTime(0, AC.currentTime + 0.6);
    setTimeout(() => { try { w.src.stop(); w.lfo.stop(); } catch (e) { /* noop */ } }, 700);
  }
  function tone(freqs, dur, type, vol) {
    if (!S.sound) return;
    const a = ac(); if (!a) return;
    const t = a.currentTime;
    freqs.forEach((fq, i) => {
      const o = a.createOscillator(), g = a.createGain(), st = t + i * 0.09;
      o.type = type || 'sine'; o.frequency.value = fq;
      g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(vol || 0.07, st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, st + (dur || 0.9));
      o.connect(g); g.connect(a.destination); o.start(st); o.stop(st + (dur || 0.9) + 0.05);
    });
  }
  const sfx = {
    good: () => tone([523.25, 659.25, 783.99], 1.3, 'sine', 0.07),
    bad: () => tone([220, 207.65], 1.0, 'triangle', 0.06),
    tick: () => tone([880], 0.12, 'sine', 0.03),
    hit: () => tone([392, 587.33], 0.5, 'sine', 0.06),
    clank: () => tone([150], 0.25, 'square', 0.03)
  };

  /* ---------------- 標題 ---------------- */
  function renderTitle() {
    const n = doneCount();
    const cont = S.started && n > 0;
    show(`
      <section class="title-screen">
        <h1 class="title-v">金色通道</h1>
        <div class="title-side">
          ${stageBlock(false, '沙漠夜色中的像素演出', 'title-stage')}
          <span class="kicker">A Dune Chronicle Game</span>
          <h2>沙丘全編年 · 互動冒險</h2>
          <span class="en">Twenty-three novels. Fifteen thousand years. One path.</span>
          <p>從人類對抗會思考的機器，到最後一條沙蟲重返沙丘——走過全部 ${BOOKS.length} 部《沙丘》小說的劇情。在每一個歷史岔路口，選出真正發生過的那條路。</p>
          <div class="title-menu">
            <button class="btn primary" data-act="${cont ? 'chronicle' : 'prologue'}">${cont ? `繼續旅程（${n}/${BOOKS.length}）` : '開始旅程'}</button>
            ${cont ? '<button class="btn" data-act="prologue">重看序章</button>' : '<button class="btn" data-act="chronicle">直接查看編年史</button>'}
            <button class="btn" data-act="codex">另一記憶 · 圖鑑</button>
            <button class="btn" data-act="about">說明與書目</button>
            <button class="btn ghost" data-act="sound" aria-pressed="${S.sound}">${S.sound ? '🔊 沙漠之風：開' : '🔈 沙漠之風：關'}</button>
          </div>
          <p class="title-foot">非官方粉絲作品 · 劇情敘述皆為原創改寫</p>
        </div>
      </section>`, 'muaddib');
    mountStage(SCN()._title, 'title', { play: false });
  }

  function renderPrologue() {
    S.started = true; save();
    show(`
      <div class="topbar"><button class="btn ghost" data-act="title">← 標題</button>${spiceHud()}</div>
      ${stageBlock(false, '另一記憶中的祖先行列')}
      <section class="prologue prose">
        <span class="kicker">序章 · 香料之苦</span>
        <h2>你剛喝下生命之水。</h2>
        <p>毒液在血管裡燃燒。要活下去，你必須在自己體內改變它——而在那之前，另一記憶的大門已經打開。</p>
        <p>成千上萬的祖先在你身後排成一列：從會思考的機器統治宇宙的年代，到沙丘化為焦土之後的漫長流亡。</p>
        <p>沿著她們的記憶走下去。在每一個岔路口，選出真正發生過的那一條。走錯的路只是幻象，會在你眼前消散；走對的路，叫做「金色通道」。</p>
        <p>你身上帶著一點香料。必要時，燃燒它來「預視」——它會替你熄滅一條錯誤的路。</p>
        <p style="text-indent:0;margin-top:2em"><button class="btn primary" data-act="chronicle">打開編年史 →</button></p>
      </section>`, 'eve');
    mountStage(SCN()._prologue, 'prologue', { play: false });
  }

  /* ---------------- 編年史 ---------------- */
  function nodeHTML(b, num) {
    const unlocked = isUnlocked(b), done = isDone(b), d = S.done[b.id];
    const ea = ERAS[b.era].accent;
    const st = done ? `<b>${d.c}/${d.t}</b>已收錄` : unlocked ? '<b>◆</b>可進入' : '<b>🔒</b>未解鎖';
    return `<button class="node ${done ? 'done' : ''} ${unlocked ? '' : 'locked'}" style="--ea:${ea}" data-act="book" data-id="${b.id}" ${unlocked ? '' : 'aria-disabled="true"'}>
      <span class="no">${num}</span>
      <span><span class="t">${esc(b.title)}${b.fh ? '<span class="badge-fh">原著</span>' : ''}</span>
        <span class="m">${esc(b.en)} · ${b.pub} · ${esc(b.when)}</span></span>
      <span class="st">${st}</span></button>`;
  }
  function renderChronicle() {
    S.started = true; save();
    const L = order(), n = doneCount();
    let body = '';
    if (S.sort === 'chrono') {
      ERA_ORDER.forEach(era => {
        const items = L.filter(b => b.era === era);
        if (!items.length) return;
        const E = ERAS[era];
        body += `<section class="era" style="--ea:${E.accent}">
          <div class="era-head">${glyph(era)}<div><h2>${E.name}</h2><span class="en">${E.en}</span></div></div>
          <p class="era-blurb">${E.blurb}</p>
          <div class="nodes">${items.map(b => nodeHTML(b, L.indexOf(b) + 1)).join('')}</div></section>`;
      });
    } else {
      const groups = [
        { name: '法蘭克·赫伯特原著六部曲', en: 'Frank Herbert · 1965–1985', items: L.filter(b => b.fh), era: 'muaddib' },
        { name: '布萊恩·赫伯特與凱文·J·安德森', en: 'Brian Herbert & Kevin J. Anderson · 1999–2023', items: L.filter(b => !b.fh), era: 'prelude' }
      ];
      groups.forEach(g => {
        body += `<section class="era" style="--ea:${ERAS[g.era].accent}">
          <div class="era-head">${glyph(g.era)}<div><h2>${g.name}</h2><span class="en">${g.en}</span></div></div>
          <div class="nodes">${g.items.map(b => nodeHTML(b, L.indexOf(b) + 1)).join('')}</div></section>`;
      });
    }
    const allDone = n === BOOKS.length;
    show(`
      <div class="topbar"><button class="btn ghost" data-act="title">← 標題</button>${spiceHud()}</div>
      <header class="chron-head">
        <span class="kicker">編年史 · The Chronicle</span>
        <h1>一萬五千年的記憶</h1>
        <span class="en">From the Butlerian Jihad to the return of the sandworms</span>
        <div class="progress" aria-hidden="true"><i style="width:${(n / BOOKS.length * 100).toFixed(1)}%"></i></div>
        <div class="prog-label">已收錄 ${n} / ${BOOKS.length} 部小說的記憶</div>
      </header>
      <div class="controls">
        <div class="seg" role="group" aria-label="排序方式">
          <button data-act="sort" data-v="chrono" aria-pressed="${S.sort === 'chrono'}">宇宙年代</button>
          <button data-act="sort" data-v="pub" aria-pressed="${S.sort === 'pub'}">出版順序</button>
        </div>
        <button class="toggle" data-act="free" aria-pressed="${S.free}"><span class="sw"></span>自由閱讀（解鎖全部）</button>
      </div>
      ${body}
      ${allDone ? '<div class="finale"><button class="btn primary" data-act="ending">終章：甦醒 →</button></div>' : ''}
    `, 'muaddib');
  }

  /* ---------------- 書本介紹 ---------------- */
  function renderBook(id) {
    const b = byId(id); if (!b) return renderChronicle();
    if (!isUnlocked(b)) {
      const L = order(); const prev = L[L.indexOf(b) - 1];
      const node = $(`[data-id="${b.id}"]`, app);
      if (node) { node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake'); }
      flash(`先完成《${prev ? prev.title : ''}》，或開啟「自由閱讀」。`);
      return;
    }
    const L = order(), num = L.indexOf(b) + 1, E = ERAS[b.era], d = S.done[b.id];
    show(`
      <div class="topbar"><button class="btn ghost" data-act="chronicle">← 編年史</button>${spiceHud()}</div>
      ${stageBlock(false, b.title)}
      <section class="book-hero">
        ${glyph(b.era)}
        <span class="kicker">第 ${num} 部 · ${E.name}</span>
        <h1>${esc(b.title)}</h1>
        <span class="en">${esc(b.en)}</span>
        <div class="meta">
          <div><small>作者</small><span>${esc(b.author)}</span></div>
          <div><small>出版</small><span>${b.pub} 年${b.fh ? ' · 原著' : ''}</span></div>
          <div><small>故事時間</small><span>${esc(b.when)}</span></div>
          <div><small>記憶片段</small><span>${b.scenes.length} 個岔路口</span></div>
        </div>
        <div class="prose"><p>${esc(b.intro)}</p></div>
        <div class="row" style="margin-top:26px">
          <button class="btn primary" data-act="enter" data-id="${b.id}">${d ? '重新進入記憶' : '進入記憶'} →</button>
          ${d ? `<button class="btn" data-act="summary" data-id="${b.id}">閱讀劇情摘要</button>` : ''}
        </div>
      </section>`, b.era, '.btn.primary');
    mountStage((SCN()[b.id] || [])[0], 'book:' + b.id, { play: false });
  }

  /* ---------------- 場景 ---------------- */
  let R = null;
  function enterBook(id) {
    const b = byId(id); if (!b) return;
    R = { b, si: 0, c: 0, marks: [] };
    renderScene();
  }
  function renderScene() {
    const { b, si } = R, sc = b.scenes[si];
    R.locked = false; R.hinted = false;
    R.opts = shuffle(sc.o.map((o, k) => Object.assign({ k }, o)));
    const dots = b.scenes.map((_, i) => `<i class="${i < si ? (R.marks[i] ? 'ok' : 'no') : i === si ? 'cur' : ''}"></i>`).join('');
    show(`
      <div class="chap-bar">
        <button class="btn ghost small" data-act="leave" aria-label="離開這段記憶">✕</button>
        ${glyph(b.era)}
        <div class="ct"><b>${esc(b.title)}</b>${esc(b.en)}</div>
        <div class="dots" aria-label="第 ${si + 1} / ${b.scenes.length} 個岔路口">${dots}</div>
      </div>
      ${stageBlock(true, sc.title)}
      <article class="scene">
        <div class="place">${esc(sc.place || '')}</div>
        <h2 tabindex="-1">${esc(sc.title)}</h2>
        <p class="narr">${esc(sc.text)}</p>
        <p class="q">${esc(sc.q)}</p>
        <div class="opts" role="group" aria-label="選擇">
          ${R.opts.map((o, j) => `<button class="opt" data-act="opt" data-i="${j}"><span class="k">${j + 1}</span><span>${esc(o.t)}</span></button>`).join('')}
        </div>
        <div class="hud">
          ${spiceHud()}
          <button class="btn small hint-btn" data-act="hint" ${S.spice < 1 ? 'disabled' : ''}>預視 · 燃燒 1 香料</button>
        </div>
        <div id="result" aria-live="polite"></div>
      </article>`, b.era, '.scene h2');
    const spec = (SCN()[b.id] || [])[si];
    mountStage(spec, b.id + ':' + si, { play: true, choices: R.opts.length, onNear, onPick: i => choose(i) });
  }

  function choose(j) {
    if (!R || R.locked) return;
    const btns = $$('.opt', app); const o = R.opts[j];
    if (!o || (btns[j] && btns[j].disabled)) return;
    R.locked = true;
    onNear(null); const tip = $('#stageTip', app); if (tip) tip.textContent = '演出中……';
    btns.forEach((bt, i) => { bt.disabled = true; if (i === j) bt.classList.add('picked', o.ok ? 'right' : 'wrong'); else bt.classList.add('faded'); });
    $('.hint-btn', app) && ($('.hint-btn', app).disabled = true);
    const sc = R.b.scenes[R.si];
    if (o.ok && sc.g) {
      playGame(sc.g).then(res => {
        if (res.ok) { S.spice += 1; save(); updateSpice(); }
        settle(o, true, !res.ok);
      });
    } else {
      settle(o, !!o.ok, false);
    }
  }
  function settle(o, right, skipped) {
    const sc = R.b.scenes[R.si];
    if (PS() && PS().current()) { PS().beat(right ? 'canon' : 'vision'); showReplayLater(); }
    setTimeout(() => { const tip = $('#stageTip', app); if (tip) tip.textContent = right ? '金色通道' : '分歧幻象 → 真實的歷史'; }, 50);
    const counts = right && !skipped;
    R.marks[R.si] = counts; if (counts) R.c++;
    const last = R.si === R.b.scenes.length - 1;
    let html = '';
    if (right) {
      html = `<div class="res gold"><div class="tag">${skipped ? '金色通道 · 試煉略過' : '金色通道'}</div><p>${esc(o.r)}</p></div>`;
      sfx.good();
    } else {
      const canon = sc.o.find(x => x.ok);
      html = `<div class="res vision"><div class="tag">分歧幻象</div><p>${esc(o.r)}</p></div>
        <div class="res gold"><div class="tag">真實的歷史</div><p class="canon-choice">「${esc(canon.t)}」</p><p>${esc(canon.r)}</p></div>`;
      sfx.bad();
    }
    html += `<div class="cont"><button class="btn primary" data-act="next">${last ? '收錄這段記憶' : '繼續'} →</button></div>`;
    const box = $('#result', app);
    box.innerHTML = html;
    const sw = $('#stageWrap.sticky', app);
    box.style.scrollMarginTop = (sw && getComputedStyle(sw).position === 'sticky' ? sw.offsetHeight + 12 : 12) + 'px';
    const nb = $('[data-act="next"]', box);
    setTimeout(() => { nb.focus({ preventScroll: true }); box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }, 120);
  }
  function hint() {
    if (!R || R.locked || R.hinted) return;
    const hb = $('.hint-btn', app);
    if (S.spice < 1) { if (hb) { hb.classList.remove('shake'); void hb.offsetWidth; hb.classList.add('shake'); } return; }
    const btns = $$('.opt', app);
    const cand = R.opts.map((o, i) => (!o.ok && !btns[i].disabled ? i : -1)).filter(i => i >= 0);
    if (!cand.length) return;
    const k = cand[Math.floor(Math.random() * cand.length)];
    btns[k].disabled = true; btns[k].classList.add('dim'); if (PS()) PS().dimMark(k);
    S.spice -= 1; R.hinted = true; save(); updateSpice();
    if (hb) { hb.disabled = true; hb.textContent = '預視已用'; }
    sfx.tick();
  }
  function nextScene() {
    if (!R) return;
    R.si++;
    if (R.si < R.b.scenes.length) renderScene(); else completeBook();
  }
  function completeBook() {
    const b = R.b, t = b.scenes.length, prev = S.done[b.id], first = !prev;
    S.done[b.id] = { c: Math.max(prev ? prev.c : 0, R.c), t, last: R.c };
    let gained = 0;
    if (first && R.c === t) gained = 1;
    S.spice += gained; save();
    renderRecap(b, { c: R.c, t, gained, first });
    R = null;
  }

  /* ---------------- 章節回顧 ---------------- */
  function renderRecap(b, info) {
    const L = order(), i = L.indexOf(b), next = L.slice(i + 1).find(x => !isDone(x)) || L[i + 1];
    const allDone = doneCount() === BOOKS.length;
    const scoreHTML = info ? `<div class="score">
        <div><b>${info.c}/${info.t}</b><small>金色通道</small></div>
        ${info.gained ? `<div><b>+${info.gained}</b><small>香料</small></div>` : ''}
        <div><b>${doneCount()}/${BOOKS.length}</b><small>已收錄</small></div></div>` : '';
    show(`
      <div class="topbar"><button class="btn ghost" data-act="chronicle">← 編年史</button>${spiceHud()}</div>
      <header class="recap-head">
        ${glyph(b.era)}
        <span class="kicker" style="display:block;margin-top:10px">${info ? '記憶已收錄' : '劇情摘要'}</span>
        <h1>${esc(b.title)}</h1>
        <span class="en">${esc(b.en)} · ${esc(b.author)} · ${b.pub}</span>
        ${scoreHTML}
      </header>
      <hr class="hair">
      <h3 style="font-size:19px">這部小說發生了什麼</h3>
      <ol class="timeline">${b.recap.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
      <h3 style="font-size:19px">解鎖的另一記憶</h3>
      <div class="cards">${b.cards.map(c => cardHTML(c, b, true)).join('')}</div>
      <div class="row" style="justify-content:center;margin-top:30px">
        ${allDone && info ? '<button class="btn primary" data-act="ending">終章：甦醒 →</button>'
          : next ? `<button class="btn primary" data-act="book" data-id="${next.id}">下一部：《${esc(next.title)}》 →</button>` : ''}
        <button class="btn" data-act="chronicle">返回編年史</button>
      </div>`, b.era, '.btn.primary');
  }
  function cardHTML(c, b, open) {
    const ea = ERAS[b.era].accent;
    if (!open) return `<div class="card locked" style="--ea:${ea}"><h3>？？？</h3><span class="en">&nbsp;</span><p>收錄《${esc(b.title)}》後解鎖。</p></div>`;
    return `<div class="card" style="--ea:${ea}"><h3>${esc(c.n)}</h3><span class="en">${esc(c.e)}</span><p>${esc(c.d)}</p><div class="from">出自《${esc(b.title)}》</div></div>`;
  }

  /* ---------------- 圖鑑 ---------------- */
  let codexEra = 'all';
  function renderCodex() {
    const all = [];
    BOOKS.forEach(b => b.cards.forEach(c => all.push({ c, b })));
    const list = all.filter(x => codexEra === 'all' || x.b.era === codexEra);
    const open = all.filter(x => isDone(x.b)).length;
    show(`
      <div class="topbar"><button class="btn ghost" data-act="back-from-codex">← 返回</button>${spiceHud()}</div>
      <header class="chron-head">
        <span class="kicker">另一記憶 · Other Memory</span>
        <h1>圖鑑</h1>
        <div class="prog-label">已解鎖 ${open} / ${all.length} 段記憶</div>
      </header>
      <div class="chips" role="group" aria-label="依紀元篩選">
        <button class="chip" data-act="codex-era" data-v="all" aria-pressed="${codexEra === 'all'}">全部</button>
        ${ERA_ORDER.map(e => `<button class="chip" data-act="codex-era" data-v="${e}" aria-pressed="${codexEra === e}">${ERAS[e].name}</button>`).join('')}
      </div>
      <div class="cards">${list.map(x => cardHTML(x.c, x.b, isDone(x.b))).join('')}</div>`,
      codexEra === 'all' ? 'muaddib' : codexEra);
  }

  /* ---------------- 終章 ---------------- */
  function renderEnding() {
    let c = 0, t = 0;
    BOOKS.forEach(b => { const d = S.done[b.id]; if (d) { c += d.c; t += d.t; } });
    const r = t ? c / t : 0;
    const tiers = [
      [0.9, '魁薩茨·哈德拉赫', '你看見了每一條路，也選中了唯一的那一條。'],
      [0.75, '聖母', '另一記憶在你身後安靜地排成一列。你活了下來。'],
      [0.55, '門泰特', '你的推算大多正確，剩下的，交給了直覺。'],
      [0.35, '弗瑞曼戰士', '你憑著本能，在沙漠裡走出了一條路。'],
      [0, '侍僧', '歷史比你想像的更曲折——再走一次吧。']
    ];
    const tier = tiers.find(x => r >= x[0]);
    show(`
      ${stageBlock(false, '沙丘的黎明')}
      <section class="ending">
        ${glyph('scatter')}
        <span class="kicker" style="display:block;margin-top:12px">終章 · 甦醒</span>
        <div class="rank">${tier[1]}</div>
        <p class="en" style="font-size:18px">${tier[2]}</p>
        <div class="score">
          <div><b>${c}/${t}</b><small>金色通道</small></div>
          <div><b>${Math.round(r * 100)}%</b><small>準確</small></div>
          <div><b>${S.spice}</b><small>剩餘香料</small></div>
        </div>
        <div class="prose">
          <p>毒液在你體內轉化了。你睜開眼睛，聖殿的穹頂在晨光裡發白。</p>
          <p>一萬五千年的記憶安靜地躺在你身後：被拋下陽台的嬰兒、在科林軌道上拒絕開火的軍官、把手留在黑盒子裡的男孩、讓沙鱒覆蓋全身的孩子、炸斷橋的少女，以及最後那個選擇讓人與機器一同療傷的劍客。</p>
          <p>你終於明白，金色通道從來不是一條路，而是無數人在岔路口做出的選擇。現在，輪到你了。</p>
        </div>
        <div class="row" style="justify-content:center">
          <button class="btn primary" data-act="chronicle">回到編年史</button>
          <button class="btn" data-act="codex">查看圖鑑</button>
          <button class="btn ghost" data-act="reset">清除進度，重新開始</button>
        </div>
      </section>`, 'scatter');
    mountStage(SCN()._ending, 'ending', { play: false });
    sfx.good();
  }

  /* ---------------- 說明 ---------------- */
  function renderAbout() {
    const rows = PUBLIST.map(b => `<tr><td>${b.pub}</td><td>${esc(b.title)}</td><td class="en">${esc(b.en)}</td><td>${b.fh ? 'Frank Herbert' : 'B. Herbert & K. J. Anderson'}</td></tr>`).join('');
    show(`
      <div class="topbar"><button class="btn ghost" data-act="title">← 標題</button>${spiceHud()}</div>
      <header class="chron-head"><span class="kicker">說明 · About</span><h1>怎麼玩</h1></header>
      <div class="prose" style="margin-top:18px">
        <p>《金色通道》把《沙丘》宇宙的 ${BOOKS.length} 部長篇小說，依故事發生的年代排成一條長達一萬五千年的編年史。每一部小說都有幾個關鍵的岔路口，請選出「真正發生過」的那一條路。</p>
        <p>選對了，就是金色通道；選錯了，你會先看見一段「分歧幻象」，然後歷史仍會回到它原本的形狀。每部小說結束後，都會整理出完整的劇情摘要與解鎖的人物圖鑑。</p>
        <p>「香料」可以用來預視，熄滅一個錯誤選項。第一次收錄一部小說時若全數選對，可得 1 份香料；通過試煉小遊戲（戈姆刺、吉奈斯持盾決鬥、騎乘沙蟲）也能得到香料。</p>
        <p>每個岔路口上方都有一個像素舞台：用 ← → 鍵（手機可點畫面或按 ◀ ▶）走動人物，走到標著 1、2 的光柱下按空白鍵，就能做出選擇；直接點下方的文字選項也可以。選擇後會播放像素演出，可隨時按「重播」，或用「演出」按鈕關閉動畫。</p>
        <p>想照出版順序閱讀，或直接跳到某一部，可以在編年史切換「出版順序」或開啟「自由閱讀」。進度會自動存在這台裝置的瀏覽器裡。</p>
      </div>
      <h3 style="font-size:19px;margin-top:26px">收錄書目（依出版年份）</h3>
      <table class="biblio"><thead><tr><th>年份</th><th>本遊戲譯名</th><th>原書名</th><th>作者</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="note">本遊戲收錄全部《沙丘》長篇小說；短篇與中篇合集（The Road to Dune、Tales of Dune、Sands of Dune）、漫畫與影視作品未列入。部分書名為本遊戲自譯。</p>
      <p class="note">這是非官方的粉絲作品，與版權方及出版社無關。所有劇情敘述皆為原創中文改寫的摘要，並非原著文字；《沙丘》系列著作權屬 Herbert Properties LLC 及各出版社所有。內容含全系列劇透。</p>
      <div class="row" style="margin-top:22px"><button class="btn primary" data-act="chronicle">打開編年史</button><button class="btn ghost" data-act="reset">清除進度</button></div>
    `, 'schools');
  }

  /* ---------------- 提示訊息 ---------------- */
  let flashT = 0;
  function flash(msg) {
    let el = $('#flash');
    if (!el) { el = document.createElement('div'); el.id = 'flash'; el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:30;padding:10px 18px;border-radius:999px;background:rgba(20,14,9,.95);border:1px solid rgba(230,196,138,.35);color:#f1e4cc;font:500 14px system-ui,sans-serif;max-width:90vw;text-align:center;transition:opacity .3s';
      document.body.appendChild(el); }
    el.textContent = msg; el.style.opacity = '1';
    clearTimeout(flashT); flashT = setTimeout(() => { el.style.opacity = '0'; }, 2600);
  }

  /* ---------------- 試煉小遊戲 ---------------- */
  let G = null; // 目前的小遊戲 {onAction, onKey, cleanup}
  function openOverlay(html) {
    ov.innerHTML = `<div class="ov-card" role="dialog" aria-modal="true" aria-labelledby="gTitle">${html}</div>`;
    ov.hidden = false; document.body.classList.add('ov-open');
  }
  function closeOverlay() {
    if (G && G.cleanup) G.cleanup();
    G = null; ov.hidden = true; ov.innerHTML = ''; document.body.classList.remove('ov-open');
    ov.style.removeProperty('--shake'); ov.style.removeProperty('--vig');
  }
  function playGame(kind) {
    return new Promise(resolve => {
      const done = r => { closeOverlay(); resolve(r); };
      ({ gom: gameGom, shield: gameShield, worm: gameWorm }[kind] || (() => done({ ok: true })))(done);
    });
  }
  ov.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b && G) G.onAction(b.dataset.g); });

  function gameGom(done) {
    const DUR = 8000, C = 2 * Math.PI * 70;
    const lines = [[0, '皮膚像被點燃了。'], [1600, '火沿著手腕往上爬。'], [3200, '你聞到焦味——那只是神經在說謊。'], [4800, '骨頭在燃燒。別動。'], [6400, '再一下。只要再一下。']];
    let holding = false, t0 = 0, raf = 0, finished = false;
    function build() {
      openOverlay(`<div class="kicker">試煉 · 第一個</div><h3 id="gTitle">戈姆刺</h3>
        <p class="g-desc">按住盒子<span class="kbd">（或按住空白鍵）</span>不放，撐過 8 秒。疼痛會越來越強，一旦放手便是失敗。</p>
        <div class="g-stage gom-stage" id="gs"><div class="gom-box" id="gb" tabindex="0" role="button" aria-label="按住盒子">
          <svg viewBox="0 0 170 170"><circle class="ring-bg" cx="85" cy="85" r="70"/><circle class="ring-fg" id="gr" cx="85" cy="85" r="70" style="stroke-dasharray:${C};stroke-dashoffset:${C}"/></svg>
          <span class="gom-label">按住</span></div>
          <div class="pain"><i id="gp"></i></div></div>
        <div class="g-status" id="gst">把手伸進黑盒子。毒針抵著你的頸側。</div>
        <div class="g-actions" id="gact"></div>`);
      const box = $('#gb');
      box.addEventListener('pointerdown', start);
      box.addEventListener('contextmenu', e => e.preventDefault());
      setTimeout(() => box.focus(), 50);
    }
    function start(e) {
      if (finished || holding) return;
      if (e) e.preventDefault();
      holding = true; t0 = performance.now();
      $('#gb').classList.add('hold');
      loop();
    }
    function loop() {
      const t = performance.now() - t0, p = Math.min(1, t / DUR);
      const pain = Math.min(1, p * 1.12 + Math.sin(t / 85) * 0.05 + Math.random() * 0.03);
      const gr = $('#gr'), gp = $('#gp'), gs = $('#gs'), st = $('#gst');
      if (!gr) return;
      gr.style.strokeDashoffset = C * (1 - p);
      gp.style.width = (pain * 100).toFixed(1) + '%';
      ov.style.setProperty('--shake', (pain * 3.5).toFixed(2) + 'px');
      ov.style.setProperty('--vig', (pain * 0.55).toFixed(2));
      gs.style.setProperty('--sx', (Math.random() * 2 - 1).toFixed(2));
      gs.style.setProperty('--sy', (Math.random() * 2 - 1).toFixed(2));
      $('#gb').style.setProperty('--pain', pain.toFixed(2));
      let msg = lines[0][1]; lines.forEach(([ms, m]) => { if (t >= ms) msg = m; });
      if (st.textContent !== msg) st.textContent = msg;
      if (t >= DUR) return win();
      raf = requestAnimationFrame(loop);
    }
    function calm() { ov.style.setProperty('--shake', '0px'); ov.style.setProperty('--vig', '0'); }
    function win() {
      finished = true; holding = false; cancelAnimationFrame(raf); calm();
      const box = $('#gb'); box.classList.remove('hold'); box.classList.add('win');
      $('#gst').textContent = '疼痛退去。老聖母收回了毒針，第一次認真地看著你。';
      $('#gact').innerHTML = '<button class="btn primary" data-g="ok">你是人 →</button>';
      $('[data-g="ok"]').focus(); sfx.good();
    }
    function lose() {
      finished = true; holding = false; cancelAnimationFrame(raf); calm();
      $('#gb').classList.remove('hold');
      $('#gst').textContent = '你抽出了手。毒針就在頸邊……幸好，這只是記憶。';
      $('#gact').innerHTML = '<button class="btn primary" data-g="retry">再試一次</button><button class="btn" data-g="skip">略過試煉</button>';
      $('[data-g="retry"]').focus(); sfx.bad();
    }
    function release() { if (holding && !finished) lose(); }
    function reset() { finished = false; holding = false; build(); }
    const up = () => release();
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('blur', up);
    G = {
      onAction: a => { if (a === 'ok') done({ ok: true }); else if (a === 'retry') reset(); else if (a === 'skip') done({ ok: false }); },
      onKey: (e, type) => {
        if (e.code !== 'Space') return false;
        if (finished) return false;
        e.preventDefault();
        if (type === 'down' && !e.repeat) start(); else if (type === 'up') release();
        return true;
      },
      cleanup: () => { cancelAnimationFrame(raf); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('blur', up); }
    };
    build();
  }

  function gameShield(done) {
    const NEED = 3, MAXMISS = 4;
    let hits = 0, miss = 0, p = 0, dir = 1, raf = 0, last = 0, cool = 0, finished = false;
    const speed = () => 1.05 + hits * 0.38;   // 每秒來回的比例
    const zoneW = () => 0.2 - hits * 0.035;
    function build() {
      hits = 0; miss = 0; p = 0.5; dir = 1; finished = false; cool = 0;
      openOverlay(`<div class="kicker">試煉 · 吉奈斯</div><h3 id="gTitle">持盾決鬥</h3>
        <p class="g-desc">霍爾茲曼護盾會彈開高速的刀。當指針落在左側綠色的「慢」區時出刀，命中 ${NEED} 次即過關；失手 ${MAXMISS} 次則失敗。</p>
        <div class="g-stage"><div class="sh-arena"><div class="bubble" id="bub"></div></div>
          <div class="gauge"><div class="zone" id="zone"></div><div class="needle" id="ndl"></div></div>
          <div class="gauge-l"><span>慢</span><span>快</span></div>
          <div class="pips" id="pips"></div></div>
        <div class="g-status" id="gst">對手舉起短刀，護盾嗡嗡作響。</div>
        <div class="g-actions" id="gact"><button class="btn primary" data-g="strike">出刀<span class="kbd">（空白鍵）</span></button></div>`);
      pips(); last = performance.now(); raf = requestAnimationFrame(loop);
      setTimeout(() => { const b = $('[data-g="strike"]'); b && b.focus(); }, 50);
    }
    function pips() {
      let h = '';
      for (let i = 0; i < NEED; i++) h += `<i class="${i < hits ? 'on' : ''}"></i>`;
      h += '<span style="width:14px"></span>';
      for (let i = 0; i < MAXMISS; i++) h += `<i class="${i < miss ? 'x' : ''}"></i>`;
      $('#pips').innerHTML = h;
    }
    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      p += dir * speed() * dt * 2;
      if (p >= 1) { p = 1; dir = -1; } else if (p <= 0) { p = 0; dir = 1; }
      const n = $('#ndl'), z = $('#zone');
      if (!n) return;
      n.style.left = (p * 100).toFixed(2) + '%';
      z.style.width = (zoneW() * 100).toFixed(1) + '%';
      raf = requestAnimationFrame(loop);
    }
    function strike() {
      if (finished) return;
      const now = performance.now(); if (now < cool) return; cool = now + 380;
      const bub = $('#bub'); bub.classList.remove('hit', 'deflect'); void bub.offsetWidth;
      if (p <= zoneW()) {
        hits++; bub.classList.add('hit'); sfx.hit();
        $('#gst').textContent = ['刀鋒緩緩滑入護盾，像穿過一層濃稠的水。', '又一次。你的刀比呼吸還慢。', ''][hits - 1] || '';
        if (hits >= NEED) return win();
      } else {
        miss++; bub.classList.add('deflect'); sfx.clank();
        $('#gst').textContent = p > 0.6 ? '刀撞上護盾，被硬生生彈開——太快了。' : '還是太快。護盾只放過緩慢的東西。';
        if (miss >= MAXMISS) return lose();
      }
      pips();
    }
    function win() {
      finished = true; pips(); cancelAnimationFrame(raf);
      $('#gst').textContent = '刀尖停在對手心口前一寸。考官點頭：你是劍術大師了。';
      $('#gact').innerHTML = '<button class="btn primary" data-g="ok">成為劍術大師 →</button>';
      $('[data-g="ok"]').focus(); sfx.good();
    }
    function lose() {
      finished = true; pips(); cancelAnimationFrame(raf);
      $('#gst').textContent = '你的刀一次又一次被彈開。考官搖頭——明天再來。';
      $('#gact').innerHTML = '<button class="btn primary" data-g="retry">再試一次</button><button class="btn" data-g="skip">略過試煉</button>';
      $('[data-g="retry"]').focus(); sfx.bad();
    }
    G = {
      onAction: a => { if (a === 'strike') strike(); else if (a === 'ok') done({ ok: true }); else if (a === 'retry') { cancelAnimationFrame(raf); build(); } else if (a === 'skip') done({ ok: false }); },
      onKey: (e, type) => { if (e.code === 'Space' && !finished) { e.preventDefault(); if (type === 'down' && !e.repeat) strike(); return true; } return false; },
      cleanup: () => cancelAnimationFrame(raf)
    };
    build();
  }

  function gameWorm(done) {
    const YOU = 28, Z1 = [21, 35], Z2W = 7, GAP = 20, MAXTRY = 3, MAXSLIP = 3;
    let phase = 1, x = 115, off = 0, raf = 0, last = 0, tries = 0, slips = 0, finished = false, wait = 0;
    function build() {
      phase = 1; x = 115; tries = 0; slips = 0; finished = false; wait = 0;
      openOverlay(`<div class="kicker">試煉 · 沙騎士</div><h3 id="gTitle">召喚造物主</h3>
        <p class="g-desc">第一鉤：當沙丘下的隆起來到金色區域時下鉤。第二鉤：沙蟲翻身後，等亮色的環節縫隙經過你腳下時再下鉤。</p>
        <div class="g-stage"><div class="sand" id="sand">
          <div class="wz" id="wz" style="left:${Z1[0]}%;width:${Z1[1] - Z1[0]}%"></div>
          <div class="mound" id="mound" style="left:115%"></div>
          <div class="dust"></div>
          <div class="you" style="left:${YOU}%"></div></div></div>
        <div class="g-status" id="gst">敲沙器咚咚作響。遠方的沙丘開始翻湧……</div>
        <div class="g-actions" id="gact"><button class="btn primary" data-g="hook">下鉤<span class="kbd">（空白鍵）</span></button></div>`);
      last = performance.now(); raf = requestAnimationFrame(loop);
      setTimeout(() => { const b = $('[data-g="hook"]'); b && b.focus(); }, 50);
    }
    function toPhase2() {
      phase = 2; off = 0;
      const sand = $('#sand'); $('#mound').remove();
      const back = document.createElement('div'); back.className = 'back'; back.id = 'back';
      back.style.setProperty('--gap', (GAP / 4) + '%');
      sand.insertBefore(back, sand.querySelector('.dust'));
      const wz = $('#wz'); wz.style.left = (YOU - Z2W / 2) + '%'; wz.style.width = Z2W + '%';
    }
    function ringNear() {
      // 環節縫隙位於 (k*GAP - off) 的位置（以舞台寬度百分比計）
      const pos = ((YOU + off) % GAP + GAP) % GAP; // 你腳下距離上一個縫隙的距離
      const d = Math.min(pos, GAP - pos);
      return d <= Z2W / 2;
    }
    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!$('#sand')) return;
      if (phase === 1) {
        if (wait > 0) { wait -= dt; } else {
          x -= dt * (26 + tries * 5);
          const m = $('#mound'); if (m) m.style.left = x + '%';
          if (x < Z1[0] - 8) { missWorm('沙蟲從你身邊掠過，鑽回了沙丘深處。'); }
        }
      } else {
        off += dt * 34;
        const b = $('#back'); if (b) b.style.transform = `translateX(${-(off % GAP) / 4}%)`;
      }
      raf = requestAnimationFrame(loop);
    }
    function missWorm(msg) {
      tries++; sfx.bad();
      if (tries >= MAXTRY) return lose(msg + ' 敲沙器沉默了。');
      $('#gst').textContent = msg + ' 再敲一次敲沙器……';
      x = 115; wait = 0.8; const m = $('#mound'); if (m) m.style.left = x + '%';
    }
    function hook() {
      if (finished) return;
      if (phase === 1) {
        if (wait > 0 || x > 110) return;
        if (x >= Z1[0] && x <= Z1[1]) {
          sfx.hit(); $('#gst').textContent = '第一鉤！環節被撐開，沙蟲為了保護嫩肉翻身向上——現在是第二鉤。';
          toPhase2();
        } else if (x > Z1[1]) {
          missWorm('太早了，鉤子插進了沙裡。');
        } else {
          missWorm('太晚了，沙蟲已經越過你的腳下。');
        }
      } else {
        if (ringNear()) {
          sfx.good(); win();
        } else {
          slips++; sfx.clank();
          if (slips >= MAXSLIP) return lose('鉤子一次次從堅硬的環節上滑脫，你被甩進了沙裡。');
          $('#gst').textContent = `鉤子滑脫了！等縫隙對準你的腳下（剩 ${MAXSLIP - slips} 次機會）。`;
        }
      }
    }
    function win() {
      finished = true; cancelAnimationFrame(raf);
      $('#gst').textContent = '你站上了沙蟲的背。風在耳邊呼嘯——你是沙騎士了。';
      $('#gact').innerHTML = '<button class="btn primary" data-g="ok">乘著夏胡魯前進 →</button>';
      $('[data-g="ok"]').focus();
    }
    function lose(msg) {
      finished = true; cancelAnimationFrame(raf);
      $('#gst').textContent = msg;
      $('#gact').innerHTML = '<button class="btn primary" data-g="retry">再試一次</button><button class="btn" data-g="skip">略過試煉</button>';
      $('[data-g="retry"]').focus();
    }
    G = {
      onAction: a => { if (a === 'hook') hook(); else if (a === 'ok') done({ ok: true }); else if (a === 'retry') { cancelAnimationFrame(raf); build(); } else if (a === 'skip') done({ ok: false }); },
      onKey: (e, type) => { if (e.code === 'Space' && !finished) { e.preventDefault(); if (type === 'down' && !e.repeat) hook(); return true; } return false; },
      cleanup: () => cancelAnimationFrame(raf)
    };
    build();
  }

  /* ---------------- 事件 ---------------- */
  const ACT = {
    title: renderTitle,
    prologue: renderPrologue,
    chronicle: renderChronicle,
    codex: () => { ACT._codexBack = R ? null : (app.querySelector('.title-screen') ? 'title' : 'chronicle'); renderCodex(); },
    'back-from-codex': () => (ACT._codexBack === 'title' ? renderTitle() : renderChronicle()),
    'codex-era': d => { codexEra = d.v; renderCodex(); },
    about: renderAbout,
    ending: renderEnding,
    book: d => renderBook(d.id),
    enter: d => enterBook(d.id),
    summary: d => renderRecap(byId(d.id), null),
    opt: d => choose(+d.i),
    hint: hint,
    next: nextScene,
    leave: () => { const id = R && R.b.id; R = null; id ? renderBook(id) : renderChronicle(); },
    sort: d => { S.sort = d.v; save(); renderChronicle(); },
    free: () => { S.free = !S.free; save(); renderChronicle(); },
    sound: (d, el) => {
      S.sound = !S.sound; save();
      if (S.sound) startWind(); else stopWind();
      el.setAttribute('aria-pressed', S.sound);
      el.textContent = S.sound ? '🔊 沙漠之風：開' : '🔈 沙漠之風：關';
    },
    replay: () => { if (PS()) { PS().replay(); showReplayLater(); } },
    anim: (d, el) => {
      S.anim = !S.anim; save();
      if (PS()) PS().setEnabled(S.anim);
      el.setAttribute('aria-pressed', S.anim); el.textContent = '演出：' + (S.anim ? '開' : '關');
    },
    reset: () => {
      if (!window.confirm('確定要清除所有進度與香料嗎？這個動作無法復原。')) return;
      S = Object.assign({}, DEF, { done: {} }); save(); renderTitle();
    }
  };
  app.addEventListener('click', e => {
    const t = e.target.closest('[data-act]');
    if (!t || !app.contains(t)) return;
    const fn = ACT[t.dataset.act];
    if (fn) fn(t.dataset, t);
  });
  window.addEventListener('keydown', e => {
    if (!ov.hidden) { if (G && G.onKey && G.onKey(e, 'down')) return; return; }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (R && !R.locked && PS() && PS().current()) {
      const k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); PS().input(-1); return; }
      if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); PS().input(1); return; }
      const ae = document.activeElement, onCtl = ae && /^(BUTTON|A|INPUT|TEXTAREA)$/.test(ae.tagName);
      if ((k === ' ' || k === 'Enter') && !onCtl && PS().current().near != null) { e.preventDefault(); PS().interact(); return; }
    }
    if (R && !R.locked && /^[1-4]$/.test(e.key)) {
      const i = +e.key - 1; if (R.opts && R.opts[i]) { e.preventDefault(); choose(i); }
    } else if (R && !R.locked && (e.key === 'h' || e.key === 'H')) {
      hint();
    }
  });
  window.addEventListener('keyup', e => {
    if (!ov.hidden && G && G.onKey) { G.onKey(e, 'up'); return; }
    if (PS() && /^(ArrowLeft|ArrowRight|a|A|d|D)$/.test(e.key)) PS().input(0);
  });
  // 點畫面走動、按住方向鍵按鈕
  app.addEventListener('click', e => {
    if (e.target.id !== 'stage' || !R || R.locked || !PS() || !PS().current()) return;
    const r = e.target.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * PS().W;
    const m = PS().pickAt(x); PS().walkTo(m ? m.x : x);
  });
  app.addEventListener('pointerdown', e => { const b = e.target.closest('[data-mv]'); if (b && PS()) { e.preventDefault(); PS().input(+b.dataset.mv); } });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => app.addEventListener(ev, e => { const b = e.target.closest && e.target.closest('[data-mv]'); if (b && PS()) PS().input(0); }, true));
  window.addEventListener('blur', () => { if (PS()) PS().input(0); });
  // 第一次互動後才能啟動音訊
  window.addEventListener('pointerdown', function once() { if (S.sound) startWind(); window.removeEventListener('pointerdown', once); }, { passive: true });

  /* ---------------- 背景沙塵 ---------------- */
  (function sandfall() {
    const cv = $('#bg'); if (!cv || !cv.getContext) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    const N = innerWidth < 700 ? 55 : 100;
    const P = [];
    function resize() { dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; }
    function spawn(p, any) {
      p.x = any ? Math.random() * W : -10 * dpr; p.y = Math.random() * H;
      p.r = (Math.random() * 1.3 + 0.35) * dpr; p.vx = (Math.random() * 0.45 + 0.2) * dpr; p.vy = (Math.random() * 0.16 + 0.03) * dpr;
      p.a = Math.random() * 0.45 + 0.12; p.ph = Math.random() * 6.28; return p;
    }
    resize(); window.addEventListener('resize', resize);
    for (let i = 0; i < N; i++) P.push(spawn({}, true));
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(3, (now - last) / 16.67); last = now;
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = 'rgb(232,200,146)';
      for (const p of P) {
        p.ph += 0.012 * dt;
        p.x += (p.vx + Math.sin(p.ph) * 0.18 * dpr) * dt; p.y += (p.vy + Math.cos(p.ph * 0.7) * 0.06 * dpr) * dt;
        if (p.x > W + 12 || p.y > H + 12) spawn(p, false);
        ctx.globalAlpha = p.a; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  /* ---------------- 啟動 ---------------- */
  if (!BOOKS.length) { app.innerHTML = '<p>劇情資料載入失敗，請重新整理頁面。</p>'; app.classList.add('in'); return; }
  renderTitle();
  window.__GP = { S: () => S, BOOKS, TOTAL_SCENES }; // 除錯用
})();
