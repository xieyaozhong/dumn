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
  const DEF = { done: {}, started: false, anim: !RM, music: true, sfxOn: true, vol: 0.7, run: null, endings: {}, runs: 0, seenPrologue: false, last: null, ach: {}, best: {}, won: {}, tutRts: false };
  let S = load();
  function load() {
    let v = null;
    try { v = JSON.parse(localStorage.getItem(KEY)); } catch (e) { v = null; }
    v = v && typeof v === 'object' ? v : {};
    const o = Object.assign({}, DEF, v, { done: Object.assign({}, v.done || {}), endings: Object.assign({}, v.endings || {}), ach: Object.assign({}, v.ach || {}), best: Object.assign({}, v.best || {}), won: Object.assign({}, v.won || {}) });
    if (o.run && (typeof o.run !== 'object' || !o.run.party || !o.run.route)) o.run = null;
    delete o.spice; delete o.sort; delete o.free;
    return o;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 無痕模式等 */ } }

  /* ---------------- 工具 ---------------- */
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const isDone = b => !!S.done[b.id];
  const app = $('#app');
  const ov = $('#overlay');

  function setEra(era) {
    const a = (ERAS[era] && ERAS[era].accent) || '#f2bd52';
    document.documentElement.style.setProperty('--accent', a);
  }
  let shownAt = 0; // 換畫面的時間：剛換畫面時的第二下點擊不算數，避免連點兩下一次跳過兩個畫面
  const tooSoon = () => performance.now() - shownAt < 320;
  function show(html, era, focusSel) {
    shownAt = performance.now();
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
  const spiceHud = () => `<span class="spice ${S.run && S.run.spice <= 2 ? 'low' : ''}" title="香料就是生命：走錯會流失，歸零時旅程結束"><span class="dot"></span>香料 <b id="spiceN">${S.run ? Math.max(0, S.run.spice) : 0}</b></span>`;
  let lastSpice = null;
  function updateSpice() {
    const v = S.run ? Math.max(0, S.run.spice) : 0, dir = lastSpice == null || v === lastSpice ? '' : v > lastSpice ? 'up' : 'down';
    lastSpice = v;
    $$('#spiceN', app).forEach(n => {
      n.textContent = v; const sp = n.parentNode; sp.classList.toggle('low', !!S.run && S.run.spice <= 2);
      if (dir) { sp.classList.remove('up', 'down'); void sp.offsetWidth; sp.classList.add(dir); }
    });
  }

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

  /* ---------------- 配樂與音效 ---------------- */
  const MU = () => window.Music;
  let installEvt = null;
  const sfx = {};
  ['good', 'bad', 'tick', 'hit', 'clank', 'heart'].forEach(k => { sfx[k] = a => { if (MU()) MU().sfx(k, a); }; });
  function theme(name) { if (MU()) MU().setTheme(name); }
  function initSound() {
    const M = MU(); if (!M) return;
    M.setMusic(S.music); M.setSfx(S.sfxOn); M.setVolume(S.vol);
    const unlock = () => { M.unlock(); updateSnd(); };
    ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, unlock, { passive: true }));
    if (window.PixelStage) PixelStage.onStep = (n, a) => M.sceneStep(n, a);
    const box = document.createElement('div'); box.className = 'snd'; box.id = 'snd';
    box.innerHTML = `<button class="snd-btn" id="sndBtn" aria-label="聲音設定" aria-expanded="false" aria-controls="sndPop"><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></button>
      <div class="snd-pop" id="sndPop" hidden role="group" aria-label="聲音設定">
        <div class="snd-now" id="sndNow">配樂</div>
        <div class="snd-row"><span>配樂</span><button class="toggle" data-snd="music" aria-pressed="${S.music}"><span class="sw"></span></button></div>
        <div class="snd-row"><span>音量</span><input type="range" id="sndVol" min="0" max="100" value="${Math.round(S.vol * 100)}" aria-label="音量"></div>
        <div class="snd-row"><span>音效</span><button class="toggle" data-snd="sfx" aria-pressed="${S.sfxOn}"><span class="sw"></span></button></div>
        <p class="snd-note">所有配樂皆由瀏覽器即時合成</p>
      </div>`;
    document.body.appendChild(box);
    const pop = $('#sndPop'), btn = $('#sndBtn');
    btn.addEventListener('click', e => { e.stopPropagation(); pop.hidden = !pop.hidden; btn.setAttribute('aria-expanded', !pop.hidden); M.unlock(); updateSnd(); });
    document.addEventListener('click', e => { if (!pop.hidden && !box.contains(e.target)) { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
    box.addEventListener('click', e => {
      const t = e.target.closest('[data-snd]'); if (!t) return;
      if (t.dataset.snd === 'music') { S.music = !S.music; M.setMusic(S.music); } else { S.sfxOn = !S.sfxOn; M.setSfx(S.sfxOn); if (S.sfxOn) sfx.tick(); }
      save(); updateSnd();
    });
    $('#sndVol').addEventListener('input', e => { S.vol = e.target.value / 100; M.setVolume(S.vol); save(); });
    M.onChange(updateSnd);
    setInterval(updateSnd, 1500);
  }
  function updateSnd() {
    const M = MU(); if (!M) return;
    const box = $('#snd'); if (!box) return;
    box.classList.toggle('on', M.playing());
    const now = M.nowPlaying(); $('#sndNow').textContent = S.music ? (now ? '♪ 正在播放：' + now : '♪ 點一下畫面開始播放') : '配樂已關閉';
    $$('[data-snd]').forEach(b => b.setAttribute('aria-pressed', b.dataset.snd === 'music' ? S.music : S.sfxOn));
    const tb = $('[data-act="music"]', app); if (tb) { tb.setAttribute('aria-pressed', S.music); tb.textContent = S.music ? '♪ 配樂：開' : '♪ 配樂：關'; }
  }


  /* ---------------- 旅程 ---------------- */
  const J = window.JOURNEY;
  const ROUTE = id => J.ROUTES.find(r => r.id === id) || J.ROUTES[0];
  const routeBooks = rt => (rt.books ? rt.books.map(byId).filter(Boolean) : (rt.order === 'pub' ? PUBLIST : CHRONO));
  const alive = id => !!(S.run && S.run.party[id] && S.run.party[id].alive);
  const CN = id => (J.COMPANIONS[id] || {}).n || id;
  const IN = id => (J.ITEMS[id] || {}).n || id;
  const battleAt = key => Object.keys(J.BATTLES).find(k => J.BATTLES[k].at === key) || null;
  const bookBattles = b => Object.keys(J.BATTLES).filter(k => J.BATTLES[k].at.split(':')[0] === b.id);
  const TAG_ERA = { machine: 'legends', tyrant: 'god', sister: 'schools', void: 'scatter', dancer: 'eve' };
  function jlog(t, k) { if (!S.run) return; S.run.log.push({ t, k: k || '' }); if (S.run.log.length > 80) S.run.log.shift(); }
  function addSpice(n) { if (!S.run) return; S.run.spice += n; if (S.run.spice >= 20) unlock('rich'); updateSpice(); }
  const EV = window.JOURNEY_EVENTS;
  const lvOf = p => { let l = 1; EV.LEVELS.forEach((t, i) => { if ((p && p.xp || 0) >= t) l = i + 1; }); return l; };
  const nextXP = p => EV.LEVELS[lvOf(p)] != null ? EV.LEVELS[lvOf(p)] : null;
  function giveXP(id, n, out) {
    const p = S.run && S.run.party[id]; if (!p || !p.alive || !n) return;
    const b = lvOf(p); p.xp = (p.xp || 0) + n; const a = lvOf(p);
    if (a > b) { const t = CN(id) + '升到了 ' + a + ' 級！'; jlog(t, 'good'); if (out) out.push({ t: '▲ ' + t, k: 'recruit', c: J.COMPANIONS[id].c }); if (a >= 5) unlock('hero_lv5'); }
  }
  const aliveIds = () => (S.run ? Object.keys(S.run.party).filter(alive) : []);
  function unlock(id) {
    if (!S.ach || S.ach[id]) return;
    const A = EV.ACHIEVEMENTS.find(a => a.id === id); if (!A) return;
    S.ach[id] = Date.now(); save(); toast('🏆 成就解鎖：' + A.n, A.d);
    if (MU()) MU().sfx('chime');
  }
  const toastQ = []; let toastOn = false;
  function toast(title, sub) {
    toastQ.push([title, sub]); if (toastOn) return;
    const nextT = () => {
      const m = toastQ.shift(); if (!m) { toastOn = false; return; }
      toastOn = true;
      let el = document.getElementById('toast');
      if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
      el.innerHTML = `<b>${esc(m[0])}</b>${m[1] ? `<small>${esc(m[1])}</small>` : ''}`;
      el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
      setTimeout(() => { el.classList.remove('show'); setTimeout(nextT, 350); }, 3200);
    };
    nextT();
  }
  function addItem(id, n) { const I = S.run.items; I[id] = (I[id] || 0) + (n || 1); }
  function recruit(id, where) {
    if (!J.COMPANIONS[id] || S.run.party[id]) return false;
    S.run.party[id] = { alive: true, at: where, xp: 0 }; jlog(CN(id) + '在' + where + '加入了隊伍。', 'good');
    if (aliveIds().length >= 6) unlock('full_party');
    return true;
  }
  function fall(id, why) { const p = S.run.party[id]; if (!p || !p.alive) return false; p.alive = false; p.died = why; jlog(CN(id) + '：' + why, 'bad'); return true; }
  function newRun(rid) {
    const rt = ROUTE(rid);
    S.run = { route: rt.id, pos: 0, spice: rt.spice, tags: {}, lastTag: null, party: {}, items: Object.assign({}, rt.items || {}),
      canon: 0, wrong: 0, deaths: 0, battles: {}, log: [], cur: null, over: null, t0: Date.now(),
      streak: 0, bestStreak: 0, sight: 0, merc: 0, seen: [], sinceShop: 0, event: null, score: 0 };
    (rt.party || []).forEach(id => { S.run.party[id] = { alive: true, at: '旅程之初', xp: 2 }; });
    lastSpice = null;
    jlog('踏上「' + rt.name + '」，身上帶著 ' + rt.spice + ' 份香料。', '');
    S.runs = (S.runs || 0) + 1; save();
  }

  /* ---------------- 標示列 ---------------- */
  function hudHTML() {
    if (!S.run) return '';
    const ids = Object.keys(S.run.party);
    const chips = ids.map(id => { const p = S.run.party[id], c = J.COMPANIONS[id]; return `<i class="pc ${p.alive ? '' : 'dead'}" style="--pc:${c.c}" title="${esc(c.n)}${p.alive ? '' : '（陣亡）'}"></i>`; }).join('');
    const nItems = Object.keys(S.run.items).reduce((a, k) => a + (S.run.items[k] > 0 ? S.run.items[k] : 0), 0);
    const sk = S.run.streak >= 2 ? `<span class="streak" title="連續選對的次數：每 3 次得到一次預知">連擊 ×${S.run.streak}</span>` : '';
    const sg = S.run.sight > 0 ? `<span class="sight" title="預知次數：可免費排除一個錯誤選項">◉ ${S.run.sight}</span>` : '';
    return `<span class="hudbox">${spiceHud()}${sk}${sg}<button class="bag-btn" data-act="bag" aria-label="行囊：人手 ${ids.filter(alive).length} 位、道具 ${nItems} 件">
      <span class="pcs" aria-hidden="true">${chips || '<i class="pc none"></i>'}</span><span class="bag-n">行囊 ${nItems}</span></button></span>`;
  }
  function updateHud() { $$('.hudbox', app).forEach(h => { h.outerHTML = hudHTML(); }); }

  /* ---------------- 標題 ---------------- */
  function renderTitle() {
    const r = S.run, rt = r && ROUTE(r.route), L = rt ? routeBooks(rt) : [];
    const nEnd = Object.keys(S.endings).filter(k => J.ENDINGS[k]).length, tEnd = Object.keys(J.ENDINGS).length;
    show(`
      <section class="title-screen">
        <h1 class="title-v">金色通道</h1>
        <div class="title-side">
          ${stageBlock(false, '沙漠夜色中的像素演出', 'title-stage')}
          <span class="kicker">A Dune Chronicle Game</span>
          <h2>沙丘全編年 · 互動冒險</h2>
          <span class="en">Twenty-three novels. Fifteen thousand years. One path.</span>
          <p>走過全部 ${BOOKS.length} 部《沙丘》小說的劇情。在每一個歷史岔路口選出真正發生過的路——香料就是你的生命，走錯會流失，某些錯誤會直接讓你死去。途中招募同伴、收集道具，並在六場即時戰略戰役中奪取香料。</p>
          <div class="title-menu">
            ${r ? `<button class="btn primary" data-act="continue">繼續旅程 · ${esc(rt.name)}（${Math.min(r.pos + 1, L.length)}/${L.length} · 香料 ${Math.max(0, r.spice)}）</button>
              <button class="btn" data-act="routes">開始新的旅程</button>`
              : '<button class="btn primary" data-act="routes">開始旅程</button>'}
            <button class="btn" data-act="endings">結局與成就（${nEnd}/${tEnd} · 🏆 ${EV.ACHIEVEMENTS.filter(a => S.ach[a.id]).length}）</button>
            <button class="btn" data-act="codex">另一記憶 · 人物圖鑑</button>
            <button class="btn" data-act="about">玩法與書目</button>
            <button class="btn" data-act="install" ${installEvt ? '' : 'hidden'}>⬇ 安裝成 App</button>
            <button class="btn ghost" data-act="music" aria-pressed="${S.music}">${S.music ? '♪ 配樂：開' : '♪ 配樂：關'}</button>
          </div>
          <p class="title-foot">非官方粉絲作品 · 劇情敘述皆為原創改寫</p>
        </div>
      </section>`, 'muaddib');
    mountStage(SCN()._title, 'title', { play: false });
    theme('title');
  }

  /* ---------------- 選擇路線 ---------------- */
  function renderRoutes() {
    const cards = J.ROUTES.map(rt => {
      const L = routeBooks(rt), nb = L.reduce((n, b) => n + bookBattles(b).length, 0);
      const E = J.ENDINGS[rt.ending], got = S.endings[rt.ending];
      const party = (rt.party || []).map(CN).join('、') || '孤身一人';
      return `<article class="route" style="--ea:${ERAS[L[0].era].accent}">
        <div class="era-head">${glyph(L[0].era)}<div><h2>${esc(rt.name)}</h2><span class="en">${esc(rt.en)}</span></div></div>
        <p>${esc(rt.desc)}</p>
        <dl class="rmeta"><div><dt>篇幅</dt><dd>${L.length} 部 · ${nb} 場戰役</dd></div><div><dt>起始香料</dt><dd>${rt.spice}</dd></div>
          <div><dt>同行</dt><dd>${esc(party)}</dd></div><div><dt>終點</dt><dd>${got ? '「' + esc(E.n) + '」' + (got.perfect ? ' ★' : '') : '？？？'}</dd></div>
          ${S.best[rt.id] ? `<div><dt>最佳分數</dt><dd>${S.best[rt.id].toLocaleString()}</dd></div>` : ''}</dl>
        <button class="btn primary" data-act="go-route" data-id="${rt.id}">踏上這條路 →</button></article>`;
    }).join('');
    show(`
      <div class="topbar"><button class="btn ghost" data-act="title">← 標題</button></div>
      <header class="chron-head">
        <span class="kicker">選擇路線 · Choose Your Path</span>
        <h1>你要走哪一條路？</h1>
        <p class="sub">香料就是你的生命。走錯一步扣 1 香料，有些錯誤會直接讓你死去；香料歸零，旅程就此結束。走完一條路線，會依你一路的偏離抵達不同的結局。</p>
        ${S.run && !S.run.over ? `<p class="warnline">你還有一趟「${esc(ROUTE(S.run.route).name)}」旅程進行中——出發新的旅程會放棄它。</p>` : ''}
      </header>
      <div class="routes">${cards}</div>`, 'muaddib', '.route .btn');
    theme('chronicle');
  }
  function startRoute(id) {
    newRun(id);
    if (!S.seenPrologue) renderPrologue(); else renderMap();
  }

  function renderPrologue() {
    S.seenPrologue = true; save();
    show(`
      <div class="topbar"><button class="btn ghost" data-act="title">← 標題</button>${hudHTML()}</div>
      ${stageBlock(false, '另一記憶中的祖先行列')}
      <section class="prologue prose">
        <span class="kicker">序章 · 香料之苦</span>
        <h2>你剛喝下生命之水。</h2>
        <p>毒液在血管裡燃燒。要活下去，你必須在自己體內改變它——而在那之前，另一記憶的大門已經打開。</p>
        <p>成千上萬的祖先在你身後排成一列。沿著她們的記憶走下去，在每一個岔路口選出真正發生過的那一條。</p>
        <p>你身上帶著一點香料，那是你唯一的生命線。走錯的路會燒掉它；有些錯誤，會讓你在記憶裡死去。香料燒盡的那一刻，毒液就贏了。</p>
        <p>記憶裡的人會跟隨你，也會死去。有些戰爭，你必須親自指揮。</p>
        <p style="text-indent:0;margin-top:2em"><button class="btn primary" data-act="map">打開旅程地圖 →</button></p>
      </section>`, 'eve');
    mountStage(SCN()._prologue, 'prologue', { play: false });
    theme('schools');
  }

  /* ---------------- 旅程地圖 ---------------- */
  function tagBar(r) {
    const ks = Object.keys(r.tags).filter(k => r.tags[k] > 0);
    if (!ks.length) return '';
    return `<div class="tags" aria-label="歷史的偏移">歷史的偏移${ks.map(k => `<span style="--tc:${J.TAGS[k].c}">${J.TAGS[k].n} ${r.tags[k]}</span>`).join('')}</div>`;
  }
  function nodeHTML(b, i, pos) {
    const r = S.run, done = i < pos, curr = i === pos, ea = ERAS[b.era].accent;
    const st = done ? '<b>✓</b>已走過' : curr ? (r.event ? '<b>◆</b>旅途中' : r.cur && r.cur.id === b.id ? '<b>◆</b>進行中' : '<b>◆</b>下一站') : '<b>·</b>未至';
    const war = bookBattles(b).length ? '<span class="badge-war" title="這部有戰役">⚔ 戰役</span>' : '';
    return `<button class="node ${done ? 'done' : ''} ${curr ? 'cur' : ''} ${done || curr ? '' : 'locked'}" style="--ea:${ea}" data-act="book" data-id="${b.id}" ${done || curr ? '' : 'aria-disabled="true"'}>
      <span class="no">${i + 1}</span>
      <span><span class="t">${esc(b.title)}${b.fh ? '<span class="badge-fh">原著</span>' : ''}${war}</span>
        <span class="m">${esc(b.en)} · ${b.pub} · ${esc(b.when)}</span></span>
      <span class="st">${st}</span></button>`;
  }
  function renderMap() {
    const r = S.run; if (!r) return renderRoutes();
    if (r.over) return endRun(r.over);
    const rt = ROUTE(r.route), L = routeBooks(rt);
    let body = '', open = '', last = null;
    L.forEach((b, i) => {
      if (b.era !== last) {
        if (open) body += open + '</div></section>';
        const E = ERAS[b.era];
        open = `<section class="era" style="--ea:${E.accent}"><div class="era-head">${glyph(b.era)}<div><h2>${E.name}</h2><span class="en">${E.en}</span></div></div><div class="nodes">`;
        last = b.era;
      }
      open += nodeHTML(b, i, r.pos);
    });
    body += open + '</div></section>';
    show(`
      <div class="topbar"><button class="btn ghost" data-act="title">← 標題</button>${hudHTML()}</div>
      <header class="chron-head">
        <span class="kicker">旅程地圖 · ${esc(rt.en)}</span>
        <h1>${esc(rt.name)}</h1>
        <div class="progress" aria-hidden="true"><i style="width:${(r.pos / L.length * 100).toFixed(1)}%"></i></div>
        <div class="prog-label">第 ${Math.min(r.pos + 1, L.length)} / ${L.length} 部 · 金色通道 ${r.canon} · 偏離 ${r.wrong} · 死而復返 ${r.deaths}</div>
        ${tagBar(r)}
      </header>
      ${body}
      <div class="row center" style="margin-top:30px"><button class="btn" data-act="endings">結局圖鑑</button><button class="btn ghost" data-act="abandon">放棄這趟旅程</button></div>`, 'muaddib', '.node.cur');
    theme('chronicle');
  }

  /* ---------------- 書本介紹 ---------------- */
  function renderBook(id) {
    const b = byId(id), r = S.run; if (!b || !r) return renderMap();
    const L = routeBooks(ROUTE(r.route)), i = L.indexOf(b);
    if (i < 0) return renderMap();
    if (i < r.pos) return renderRecap(b, null);
    if (i === r.pos && r.event) return renderEvent();
    if (i > r.pos) {
      const node = $(`[data-id="${b.id}"]`, app);
      if (node) { node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake'); }
      flash('先走完眼前的記憶。'); return;
    }
    const E = ERAS[b.era], inside = r.cur && r.cur.id === b.id;
    const wars = bookBattles(b).map(k => J.BATTLES[k].name);
    show(`
      <div class="topbar"><button class="btn ghost" data-act="map">← 旅程地圖</button>${hudHTML()}</div>
      ${stageBlock(false, b.title)}
      <section class="book-hero">
        ${glyph(b.era)}
        <span class="kicker">第 ${i + 1} 部 · ${E.name}</span>
        <h1>${esc(b.title)}</h1>
        <span class="en">${esc(b.en)}</span>
        <div class="meta">
          <div><small>作者</small><span>${esc(b.author)}</span></div>
          <div><small>出版</small><span>${b.pub} 年${b.fh ? ' · 原著' : ''}</span></div>
          <div><small>故事時間</small><span>${esc(b.when)}</span></div>
          <div><small>記憶片段</small><span>${b.scenes.length} 個岔路口</span></div>
          ${wars.length ? `<div><small>戰役</small><span>⚔ ${wars.map(esc).join('、')}</span></div>` : ''}
        </div>
        <div class="prose"><p>${esc(b.intro)}</p></div>
        <div class="row" style="margin-top:26px">
          <button class="btn primary" data-act="enter" data-id="${b.id}">${inside ? `繼續這段記憶（第 ${Math.min(r.cur.si + 1, b.scenes.length)} 個岔路口）` : '進入記憶'} →</button>
        </div>
      </section>`, b.era, '.btn.primary');
    mountStage((SCN()[b.id] || [])[0], 'book:' + b.id, { play: false });
    theme(b.era);
  }

  /* ---------------- 場景 ---------------- */
  let R = null;
  function enterBook(id) {
    const b = byId(id), r = S.run; if (!b || !r) return;
    if (!r.cur || r.cur.id !== id) { r.cur = { id, si: 0, c: 0, marks: [], free: alive('thufir') ? 1 : 0 }; save(); }
    const c = r.cur;
    R = { b, si: c.si, c: c.c, marks: c.marks.slice() };
    if (c.battle) return openBattle(c.battle);
    if (c.si >= b.scenes.length) return completeBook();
    renderScene();
  }
  function renderScene() {
    const { b, si } = R, sc = b.scenes[si], c = S.run.cur;
    R.locked = false; R.hinted = false;
    R.opts = shuffle(sc.o.map((o, k) => Object.assign({ k }, o)));
    const dots = b.scenes.map((_, i) => `<i class="${i < si ? (R.marks[i] ? 'ok' : 'no') : i === si ? 'cur' : ''}"></i>`).join('');
    const free = c.free > 0, sight = S.run.sight > 0;
    show(`
      <div class="chap-bar">
        <button class="btn ghost small" data-act="leave" aria-label="離開這段記憶（進度會保留）">✕</button>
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
          ${hudHTML()}
          <button class="btn small hint-btn" data-act="hint" ${!free && !sight && S.run.spice < 2 ? 'disabled' : ''}>${free ? '預視 · 哈瓦特推算（免費）' : sight ? `預視 · 用掉一次預知（剩 ${S.run.sight}）` : '預視 · 燃燒 1 香料'}</button>
        </div>
        <div id="result" aria-live="polite"></div>
      </article>`, b.era, '.scene h2');
    const spec = (SCN()[b.id] || [])[si];
    mountStage(spec, b.id + ':' + si, { play: true, choices: R.opts.length, onNear, onPick: i => choose(i) });
    theme(b.era);
    // 回溯後：致命的那條路被封住
    if (c.ban && c.ban.si === si) {
      const j = R.opts.findIndex(o => o.k === c.ban.k), bt = $$('.opt', app)[j];
      if (bt) { bt.disabled = true; bt.classList.add('dead-opt'); bt.insertAdjacentHTML('beforeend', '<span class="deadmark">☠ 死路</span>'); }
      if (PS()) PS().dimMark(j);
      const hb = $('.hint-btn', app); if (hb) hb.disabled = true;
    }
    // 重新載入時仍停在死亡的那一刻
    if (c.death && c.death.si === si) {
      const j = R.opts.findIndex(o => o.k === c.death.k);
      lockForResult(j, false);
      settle('death', R.opts[j], { resume: true });
    }
  }
  function lockForResult(j, ok) {
    R.locked = true;
    onNear(null); const tip = $('#stageTip', app); if (tip) tip.textContent = '演出中……';
    $$('.opt', app).forEach((bt, i) => { bt.disabled = true; if (i === j) bt.classList.add('picked', ok ? 'right' : 'wrong'); else bt.classList.add('faded'); });
    const hb = $('.hint-btn', app); if (hb) hb.disabled = true;
  }
  function guardItem(kind) {
    const I = S.run.items;
    return ['stillsuit', 'shield', 'snooper'].find(id => I[id] > 0 && J.ITEMS[id].guard === kind) || null;
  }
  function choose(j) {
    if (!R || R.locked) return;
    const btns = $$('.opt', app), o = R.opts[j];
    if (!o || (btns[j] && btns[j].disabled)) return;
    lockForResult(j, !!o.ok);
    const sc = R.b.scenes[R.si], key = R.b.id + ':' + R.si;
    if (o.ok) {
      if (sc.g) { playGame(sc.g).then(res => { if (res.ok) addSpice(1); settle('canon', o, { game: res.ok ? 'ok' : 'skip' }); }); return; }
      settle('canon', o); return;
    }
    const D = J.DEATHS[key];
    if (D) {
      const guard = guardItem(D.kind);
      if (guard) { S.run.items[guard]--; jlog(IN(guard) + '在《' + R.b.title + '》救了你一命。', 'item'); settle('saved', o, { item: guard, D }); return; }
      S.run.cur.death = { si: R.si, k: o.k }; save();
      settle('death', o, { D }); return;
    }
    settle('wrong', o);
  }
  function putResult(html) {
    const box = $('#result', app); if (!box) return;
    box.innerHTML = html;
    const sw = $('#stageWrap.sticky', app);
    box.style.scrollMarginTop = (sw && getComputedStyle(sw).position === 'sticky' ? sw.offsetHeight + 12 : 12) + 'px';
    const nb = $('.btn.primary', box) || $('.btn', box);
    setTimeout(() => { if (nb) nb.focus({ preventScroll: true }); box.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); }, 120);
  }
  function deathCard(D) {
    const r = S.run, cost = alive('jessica') ? 1 : 2, water = r.items.water > 0, can = r.spice > cost;
    return `<div class="res death"><div class="tag">☠ 死亡 · ${esc(D.n)}</div><p>${esc(D.d)}</p>
      <p class="dd">另一記憶仍在你身後。你可以燃燒香料倒轉這段記憶，重新選擇——或者，接受這個結局。</p>
      <div class="row death-acts">
        ${water ? '<button class="btn primary" data-act="rewind" data-w="1">⚱ 飲下生命之水，回溯（免費）</button>' : ''}
        <button class="btn ${water ? '' : 'primary'}" data-act="rewind" ${can ? '' : 'disabled'}>回溯記憶 · 燃燒 ${cost} 香料${alive('jessica') ? '（潔西卡）' : ''}</button>
        <button class="btn ghost danger" data-act="die">接受死亡</button>
      </div>${can ? '' : '<p class="dd">剩下的香料已不足以回溯。</p>'}</div>`;
  }
  function settle(kind, o, x) {
    x = x || {};
    const r = S.run, c = r.cur, b = R.b, si = R.si, sc = b.scenes[si], key = b.id + ':' + si;
    const right = kind === 'canon';
    if (PS() && PS().current()) { PS().beat(right ? 'canon' : 'vision'); showReplayLater(); }
    setTimeout(() => { const tip = $('#stageTip', app); if (tip) tip.textContent = right ? '金色通道' : kind === 'death' ? '☠ 死亡' : '分歧幻象 → 真實的歷史'; }, 50);
    if (kind === 'death') {
      const D = x.D || J.DEATHS[key];
      if (!x.resume) { r.streak = 0; save(); unlock('first_death'); }
      putResult(`<div class="res vision"><div class="tag">致命的幻象</div><p>${esc(o.r)}</p></div>${deathCard(D)}`);
      if (!x.resume) sfx.bad();
      if (MU() && !x.resume) MU().sfx('glitch');
      return;
    }
    const canon = sc.o.find(z => z.ok), gains = [];
    let html;
    if (right) {
      const counts = x.game !== 'skip' && !(c.ban && c.ban.si === si);
      R.marks[si] = counts; if (counts) R.c++;
      r.canon++; r.streak = (r.streak || 0) + 1; r.bestStreak = Math.max(r.bestStreak || 0, r.streak);
      r.score = (r.score || 0) + 100 + r.streak * 10;
      if (x.game === 'ok') gains.push({ t: '通過試煉：+1 香料', k: 'spice' });
      if (r.streak % 3 === 0) { if ((r.sight || 0) < 3) { r.sight = (r.sight || 0) + 1; gains.push({ t: `金色連擊 ×${r.streak}：得到一次預知（◉ ${r.sight}）`, k: 'streak' }); } else gains.push({ t: `金色連擊 ×${r.streak}`, k: 'streak' }); }
      if (r.streak >= 10) unlock('streak10'); if (r.streak >= 25) unlock('streak25');
      applyRewards(key).forEach(g => gains.push(g));
      html = `<div class="res gold"><div class="tag">${x.game === 'skip' ? '金色通道 · 試煉略過' : '金色通道'}</div><p>${esc(o.r)}</p></div>`;
      sfx.good();
    } else {
      R.marks[si] = false; r.wrong++; addSpice(-1);
      if (r.streak >= 3) gains.push({ t: `連擊在 ×${r.streak} 中斷了`, k: 'loss' });
      r.streak = 0;
      if (kind === 'saved') gains.push({ t: `${J.ITEMS[x.item].i} 你的${IN(x.item)}在最後一刻救了你——它也因此毀損了。`, k: 'item' });
      const tg = kind === 'wrong' ? J.DIVERGE[key] : null;
      if (tg) { r.tags[tg] = (r.tags[tg] || 0) + 1; r.lastTag = tg; gains.push({ t: `歷史向「${J.TAGS[tg].n}」偏移了一步（${r.tags[tg]}）`, k: 'tag', c: J.TAGS[tg].c }); }
      gains.push({ t: `−1 香料（剩 ${Math.max(0, r.spice)}）`, k: 'loss' });
      html = (kind === 'saved'
        ? `<div class="res vision"><div class="tag">致命的幻象</div><p>${esc(o.r)}</p><p class="dd">${esc(x.D.d)}</p></div>`
        : `<div class="res vision"><div class="tag">分歧幻象</div><p>${esc(o.r)}</p></div>`)
        + `<div class="res gold"><div class="tag">真實的歷史</div><p class="canon-choice">「${esc(canon.t)}」</p><p>${esc(canon.r)}</p></div>`;
      sfx.bad();
    }
    const bat = battleAt(key), F = J.FATE[key];
    if (F && alive(F.who)) { if (bat && !r.battles[bat]) c.fate = key; else { fall(F.who, F.d); gains.push({ t: F.d, k: 'fate' }); } }
    c.si = si + 1; c.c = R.c; c.marks = R.marks.slice(); c.death = null; c.ban = null;
    if (bat && !r.battles[bat]) c.battle = bat;
    if (r.spice <= 0) r.over = 'depleted';
    save(); updateHud();
    const last = si === b.scenes.length - 1;
    html += gains.map(g => `<div class="gain ${g.k}"${g.c ? ` style="--tc:${g.c}"` : ''}>${esc(g.t)}</div>`).join('');
    const label = r.over ? '香料燒盡了…… →' : c.battle ? `⚔ 戰役：${J.BATTLES[c.battle].name} →` : last ? '收錄這段記憶 →' : '繼續 →';
    html += `<div class="cont"><button class="btn primary ${r.over ? 'danger' : ''}" data-act="next">${label}</button></div>`;
    putResult(html);
  }
  function applyRewards(key) {
    const W = J.REWARDS[key], out = [], where = '《' + R.b.title + '》';
    if (!W) return out;
    [].concat(W.recruit || []).forEach(id => { if (recruit(id, where)) out.push({ t: `＋ ${CN(id)}（${J.COMPANIONS[id].role}）加入了你的隊伍`, k: 'recruit', c: J.COMPANIONS[id].c }); });
    if (W.item) {
      const it = J.ITEMS[W.item];
      if (it.cons || !(S.run.items[W.item] > 0)) { addItem(W.item); out.push({ t: `＋ 得到 ${it.i} ${it.n}`, k: 'item' }); jlog('在' + where + '得到' + it.n + '。', 'item'); }
    }
    if (W.revive) {
      const p = S.run.party[W.revive];
      if (p && !p.alive) { p.alive = true; p.ghola = true; p.died = ''; unlock('ghola'); out.push({ t: `✦ ${CN(W.revive)}以死靈之身歸來了`, k: 'recruit', c: J.COMPANIONS[W.revive].c }); jlog(CN(W.revive) + '以死靈之身歸來。', 'good'); }
    }
    return out;
  }
  function hint() {
    if (!R || R.locked || R.hinted) return;
    const c = S.run.cur, hb = $('.hint-btn', app), free = c.free > 0, sight = !free && S.run.sight > 0;
    if (!free && !sight && S.run.spice < 2) { if (hb) { hb.classList.remove('shake'); void hb.offsetWidth; hb.classList.add('shake'); } flash('最後一份香料不能拿來預視。'); return; }
    const btns = $$('.opt', app);
    const cand = R.opts.map((o, i) => (!o.ok && !btns[i].disabled ? i : -1)).filter(i => i >= 0);
    if (!cand.length) return;
    const k = cand[Math.floor(Math.random() * cand.length)];
    btns[k].disabled = true; btns[k].classList.add('dim'); if (PS()) PS().dimMark(k);
    if (free) c.free--; else if (sight) S.run.sight--; else addSpice(-1);
    R.hinted = true; save(); updateHud();
    if (hb) { hb.disabled = true; hb.textContent = free ? '哈瓦特已推算' : sight ? '預知已用' : '預視已用'; }
    sfx.tick();
  }
  function rewind(d) {
    const r = S.run, c = r && r.cur; if (!c || !c.death || !R) return;
    if (d.w) { if (!(r.items.water > 0)) return; r.items.water--; jlog('在《' + R.b.title + '》飲下生命之水，從死亡中回溯。', 'item'); }
    else { const cost = alive('jessica') ? 1 : 2; if (r.spice <= cost) return; addSpice(-cost); jlog('在《' + R.b.title + '》燃燒 ' + cost + ' 香料，從死亡中回溯。', 'bad'); }
    r.deaths++; c.ban = { si: c.death.si, k: c.death.k }; c.death = null; save();
    if (r.deaths >= 3) unlock('rewind3');
    renderScene();
    flash('記憶倒轉了。這一次，換一條路。');
    if (MU()) MU().sfx('shimmer');
  }
  function nextScene() {
    const r = S.run; if (!r || !R) return;
    if (r.over) return endRun(r.over);
    const c = r.cur;
    if (c.battle) return openBattle(c.battle);
    if (c.fate) { const F = J.FATE[c.fate]; if (alive(F.who)) { fall(F.who, F.d); flash(F.d, 5200); } c.fate = null; save(); }
    R.si = c.si;
    if (R.si < R.b.scenes.length) renderScene(); else completeBook();
  }
  function completeBook() {
    const r = S.run, b = R.b, t = b.scenes.length, c = R.c, prev = S.done[b.id];
    S.done[b.id] = { c: Math.max(prev ? prev.c : 0, c), t, last: c };
    const gains = [];
    if (c === t) { addSpice(1); gains.push('全數走在金色通道上：+1 香料'); }
    if (b.era === 'muaddib' && alive('kynes')) { addSpice(1); gains.push('列特·凱恩斯的沙漠智慧：+1 香料'); }
    r.pos++; r.cur = null;
    r.score = (r.score || 0) + 50 + (c === t ? 100 : 0);
    jlog('收錄《' + b.title + '》（' + c + '/' + t + '）。', '');
    if (r.spice === 1) unlock('thread');
    const L = routeBooks(ROUTE(r.route));
    r.event = r.pos < L.length ? rollEvent(L[r.pos]) : null;
    save();
    renderRecap(b, { c, t, gains });
    R = null;
  }

  /* ---------------- 旅途事件與商隊 ---------------- */
  const shuffle2 = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ownedNC = k => J.ITEMS[k] && !J.ITEMS[k].cons && S.run.items[k] > 0;
  function rollEvent(nextBook) {
    const r = S.run; r.seen = r.seen || []; r.sinceShop = (r.sinceShop || 0) + 1;
    if (r.sinceShop >= 4 || (r.sinceShop >= 2 && Math.random() < 0.3)) {
      r.sinceShop = 0;
      const offers = shuffle2(EV.SHOP.goods.filter(g => !ownedNC(g.k))).slice(0, 5).map(g => g.k);
      return { id: '_shop', offers, sold: [] };
    }
    if (Math.random() < 0.25) return null;
    let pool = EV.EVENTS.filter(e => (e.when === 'any' || e.when.indexOf(nextBook.era) >= 0) && r.seen.indexOf(e.id) < 0);
    if (!pool.length) pool = EV.EVENTS.filter(e => e.when === 'any' || e.when.indexOf(nextBook.era) >= 0);
    if (!pool.length) return null;
    const e = pool[Math.floor(Math.random() * pool.length)]; r.seen.push(e.id);
    return { id: e.id, roll: Math.random() };
  }
  function needOK(o) {
    const r = S.run, n = o.need || {};
    if (o.cost && r.spice <= o.cost) return '香料不足（需保留至少 1 份）';
    if (n.item && !(r.items[n.item] > 0)) return '需要' + IN(n.item);
    if (n.comp && !n.comp.some(alive)) return '需要' + n.comp.map(CN).join('、') + '其中一人同行';
    if (n.party && aliveIds().length < n.party) return '需要至少一位同伴';
    return '';
  }
  function eventHead(kicker, title, text, nextB) {
    return `<div class="topbar"><button class="btn ghost" data-act="map">← 旅程地圖</button>${hudHTML()}</div>
      ${stageBlock(false, title)}
      <section class="event">
        <span class="kicker">${kicker}${nextB ? ' · 前往《' + esc(nextB.title) + '》的路上' : ''}</span>
        <h1>${esc(title)}</h1>
        <div class="prose"><p>${esc(text)}</p></div>`;
  }
  function renderEvent() {
    const r = S.run, ev = r && r.event; if (!ev) return renderMap();
    const next = routeBooks(ROUTE(r.route))[r.pos];
    if (ev.id === '_shop') return renderShop();
    const E = EV.EVENTS.find(e => e.id === ev.id); if (!E) { r.event = null; save(); return renderBook(next.id); }
    const opts = E.o.map((o, i) => {
      const why = needOK(o);
      const tags = (o.cost ? `<span class="evtag cost">−${o.cost} 香料</span>` : '') + (o.p ? `<span class="evtag odds">成功率 ${Math.round(o.p * 100)}%</span>` : '') + (why ? `<span class="evtag need">${esc(why)}</span>` : '');
      return `<button class="opt ev-opt" data-act="ev" data-i="${i}" ${why ? 'disabled' : ''}><span class="k">${i + 1}</span><span>${esc(o.t)}<span class="evtags">${tags}</span></span></button>`;
    }).join('');
    show(eventHead('旅途事件', E.n, E.d, next) + `<div class="opts" role="group" aria-label="怎麼做">${opts}</div><div id="result" aria-live="polite"></div></section>`, next.era, '.event h1');
    mountStage(E.st, 'event:' + E.id, { play: false });
    theme(next.era);
  }
  function applyFx(fx, out) {
    const r = S.run; if (!fx) return;
    if (fx.spice) { addSpice(fx.spice); out.push({ t: (fx.spice > 0 ? '+' : '−') + Math.abs(fx.spice) + ' 香料（剩 ' + Math.max(0, r.spice) + '）', k: fx.spice > 0 ? 'spice' : 'loss' }); }
    if (fx.item) {
      const it = J.ITEMS[fx.item];
      if (it.cons || !(r.items[fx.item] > 0)) { addItem(fx.item); out.push({ t: '＋ 得到 ' + it.i + ' ' + it.n, k: 'item' }); jlog('在旅途中得到' + it.n + '。', 'item'); }
      else if (fx.alt) applyFx(fx.alt, out);
    }
    if (fx.itemRandom) {
      const pool = ['stillsuit', 'shield', 'snooper', 'water', 'atomics'].concat(['crysknife', 'carryall', 'thumper'].filter(k => !(r.items[k] > 0)));
      applyFx({ item: pool[Math.floor(Math.random() * pool.length)] }, out);
    }
    if (fx.xp) { const ids = aliveIds(); ids.forEach(id => giveXP(id, fx.xp, out)); if (ids.length) out.push({ t: '全隊同伴 +' + fx.xp + ' 經驗', k: 'recruit' }); }
    if (fx.sight) { r.sight = Math.min(5, (r.sight || 0) + fx.sight); out.push({ t: '◉ 得到 ' + fx.sight + ' 次預知（共 ' + r.sight + '）', k: 'streak' }); }
    if (fx.tag) { r.tags[fx.tag] = (r.tags[fx.tag] || 0) + 1; r.lastTag = fx.tag; out.push({ t: '歷史向「' + J.TAGS[fx.tag].n + '」偏移了一步（' + r.tags[fx.tag] + '）', k: 'tag', c: J.TAGS[fx.tag].c }); }
    if (fx.merc) { r.merc = (r.merc || 0) + fx.merc; out.push({ t: '下一場戰役多 ' + fx.merc + ' 名戰士（共 ' + r.merc + '）', k: 'recruit' }); }
    if (fx.recruitAny) {
      const pool = Object.keys(J.COMPANIONS).filter(id => !r.party[id]);
      if (pool.length) { const id = pool[Math.floor(Math.random() * pool.length)]; recruit(id, '旅途中'); out.push({ t: '＋ ' + CN(id) + '（' + J.COMPANIONS[id].role + '）加入了你的隊伍', k: 'recruit', c: J.COMPANIONS[id].c }); }
      else applyFx({ spice: 2 }, out);
    }
    if (fx.killRandom) {
      const ids = aliveIds();
      if (ids.length) { const id = ids[Math.floor(Math.random() * ids.length)]; fall(id, '在旅途中倒下了。'); out.push({ t: '† ' + CN(id) + '沒能回來', k: 'loss' }); }
      else applyFx({ spice: -1 }, out);
    }
    if (fx.poison) {
      if (r.items.snooper > 0) { r.items.snooper--; out.push({ t: '☍ 毒物探測器亮起紅燈，你及時放下了杯子——它也燒壞了。', k: 'item' }); }
      else { const ids = aliveIds(); if (ids.length) { const id = ids[Math.floor(Math.random() * ids.length)]; fall(id, '在宴會上替你嚐了那道菜。'); out.push({ t: '† ' + CN(id) + '替你嚐了那道菜，再也沒有醒來', k: 'loss' }); } else applyFx({ spice: -2 }, out); }
    }
    if (r.spice <= 0) r.over = 'depleted';
  }
  function evChoose(i) {
    const r = S.run, ev = r && r.event; if (!ev || ev.id === '_shop') return;
    const E = EV.EVENTS.find(e => e.id === ev.id), o = E && E.o[i]; if (!o || needOK(o)) return;
    $$('.ev-opt', app).forEach((b, j) => { b.disabled = true; b.classList.add(j === i ? 'picked' : 'faded'); });
    const out = [];
    if (o.cost) { addSpice(-o.cost); out.push({ t: '−' + o.cost + ' 香料（剩 ' + r.spice + '）', k: 'loss' }); }
    let fx = o.fx, ok = true;
    if (o.p) { ok = ev.roll < o.p; fx = ok ? o.win : o.lose; }
    applyFx(fx, out);
    r.event = null; save(); updateHud();
    const next = routeBooks(ROUTE(r.route))[r.pos];
    const head = o.p ? `<div class="tag">${ok ? '幸運站在你這邊' : '沙漠沒有眷顧你'}</div>` : '<div class="tag">結果</div>';
    putResult(`<div class="res ${o.p && !ok ? 'vision' : 'gold'}">${head}<p>${esc(fx.r || '')}</p></div>`
      + out.map(g => `<div class="gain ${g.k}"${g.c ? ` style="--tc:${g.c}"` : ''}>${esc(g.t)}</div>`).join('')
      + `<div class="cont"><button class="btn primary ${r.over ? 'danger' : ''}" data-act="${r.over ? 'next-over' : 'book'}" data-id="${next.id}">${r.over ? '香料燒盡了…… →' : '繼續前往《' + esc(next.title) + '》 →'}</button></div>`);
    if (o.p) { if (ok) sfx.good(); else sfx.bad(); } else sfx.tick();
  }
  function goodOf(k) {
    const g = EV.SHOP.goods.find(x => x.k === k), it = J.ITEMS[k];
    return { k, p: g.p, n: g.n || it.n, i: g.i || it.i, d: g.d || it.d };
  }
  function renderShop() {
    const r = S.run, ev = r.event, next = routeBooks(ROUTE(r.route))[r.pos];
    const cards = ev.offers.map(k => {
      const g = goodOf(k), sold = ev.sold.indexOf(k) >= 0, owned = ownedNC(k), poor = r.spice <= g.p;
      return `<div class="good ${sold ? 'sold' : ''}"><b>${g.i} ${esc(g.n)}</b><p>${esc(g.d)}</p>
        <button class="btn small ${sold || owned || poor ? '' : 'primary'}" data-act="buy" data-k="${k}" ${sold || owned || poor ? 'disabled' : ''}>${sold ? '已買下' : owned ? '已擁有' : `${g.p} 香料`}</button></div>`;
    }).join('');
    show(eventHead('走私者商隊', EV.SHOP.n, EV.SHOP.d, next) + `
        <p class="shopnote">你有 <b>${r.spice}</b> 份香料。購買後至少要留下 1 份。</p>
        <div class="goods">${cards}</div>
        <div class="row" style="justify-content:center;margin-top:24px"><button class="btn primary" data-act="leave-shop">離開商隊，前往《${esc(next.title)}》 →</button></div>
        </section>`, next.era, '.event h1');
    mountStage(EV.SHOP.st, 'event:shop', { play: false });
    theme(next.era);
  }
  function buy(k) {
    const r = S.run, ev = r && r.event; if (!ev || ev.id !== '_shop' || ev.sold.indexOf(k) >= 0) return;
    const g = goodOf(k); if (r.spice <= g.p || ownedNC(k)) return;
    addSpice(-g.p); ev.sold.push(k);
    const out = [];
    if (k === '_merc') applyFx({ merc: 4 }, out);
    else if (k === '_sight') applyFx({ sight: 1 }, out);
    else if (k === '_train') applyFx({ xp: 2 }, out);
    else { addItem(k); jlog('向走私者買下' + g.n + '。', 'item'); }
    save(); sfx.tick();
    const y = window.scrollY; renderShop(); window.scrollTo(0, y);
    flash('買下了' + g.n + '。' + (out.length ? out.map(o => o.t).join('；') : ''));
  }

  /* ---------------- 章節回顧 ---------------- */
  function renderRecap(b, info) {
    const r = S.run, L = r ? routeBooks(ROUTE(r.route)) : [], next = r ? L[r.pos] : null, finished = r && r.pos >= L.length;
    const scoreHTML = info ? `<div class="score">
        <div><b>${info.c}/${info.t}</b><small>金色通道</small></div>
        <div><b>${r.spice}</b><small>香料</small></div>
        <div><b>${r.pos}/${L.length}</b><small>旅程</small></div></div>
        ${info.gains.map(g => `<div class="gain spice center">${esc(g)}</div>`).join('')}` : '';
    show(`
      <div class="topbar"><button class="btn ghost" data-act="map">← 旅程地圖</button>${hudHTML()}</div>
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
      <div class="cards">${b.cards.map(cc => cardHTML(cc, b, true)).join('')}</div>
      <div class="row" style="justify-content:center;margin-top:30px">
        ${info && finished ? '<button class="btn primary" data-act="finish">走向終局 →</button>'
          : info && next ? `<button class="btn primary" data-act="onward">${r.event ? (r.event.id === '_shop' ? '路上遇見商隊……' : '踏上旅途……') : `下一部：《${esc(next.title)}》`} →</button>` : ''}
        <button class="btn" data-act="map">返回旅程地圖</button>
      </div>`, b.era, '.btn.primary');
    theme(b.era);
  }
  function cardHTML(c, b, open) {
    const ea = ERAS[b.era].accent;
    if (!open) return `<div class="card locked" style="--ea:${ea}"><h3>？？？</h3><span class="en">&nbsp;</span><p>收錄《${esc(b.title)}》後解鎖。</p></div>`;
    return `<div class="card" style="--ea:${ea}"><h3>${esc(c.n)}</h3><span class="en">${esc(c.e)}</span><p>${esc(c.d)}</p><div class="from">出自《${esc(b.title)}》</div></div>`;
  }

  /* ---------------- 行囊 ---------------- */
  function openBag() {
    const r = S.run; if (!r) return;
    const comp = Object.keys(r.party).map(id => {
      const p = r.party[id], c = J.COMPANIONS[id];
      const lv = lvOf(p), nx = nextXP(p);
      return `<li class="comp ${p.alive ? '' : 'dead'}" style="--pc:${c.c}"><b>${esc(c.n)}${p.ghola ? '（死靈）' : ''} <em class="lv">Lv${lv}</em></b><small>${esc(c.role)} · ${p.alive ? '同行中' : '已陣亡'} · 經驗 ${p.xp || 0}${nx != null ? '/' + nx : '（滿級）'}</small>
        ${nx != null && p.alive ? `<i class="xpbar"><i style="width:${Math.min(100, ((p.xp || 0) - EV.LEVELS[lv - 1]) / (nx - EV.LEVELS[lv - 1]) * 100).toFixed(0)}%"></i></i>` : ''}
        <p>戰場技能「${esc(c.ab.n)}」：${esc(c.ab.d)}${c.pas ? '<br>旅程中：' + esc(c.pas) : ''}</p>${p.alive ? '' : `<p class="dd">${esc(p.died || '')}</p>`}</li>`;
    }).join('') || '<li class="empty">還沒有同伴。沿著真實的歷史走，或在戰場上救出他們。</li>';
    const items = Object.keys(r.items).filter(k => r.items[k] > 0 && J.ITEMS[k]).map(k => { const it = J.ITEMS[k]; return `<li><b>${it.i} ${esc(it.n)}${r.items[k] > 1 ? ' ×' + r.items[k] : ''}</b><p>${esc(it.d)}</p></li>`; }).join('') || '<li class="empty">行囊是空的。</li>';
    openOverlay(`<div class="kicker">行囊 · ${esc(ROUTE(r.route).name)}</div><h3 id="gTitle">人手與道具</h3>
      <div class="bag"><section><h4>人手</h4><ul class="comps">${comp}</ul></section><section><h4>道具</h4><ul class="items">${items}</ul></section></div>
      ${tagBar(r) || '<p class="g-desc">你還沒有偏離歷史。</p>'}
      <p class="g-desc small">香料 ${r.spice} · 預知 ${r.sight || 0} · 連擊 ${r.streak || 0}（最高 ${r.bestStreak || 0}）· 傭兵 ${r.merc || 0} · 金色通道 ${r.canon} · 偏離 ${r.wrong} · 死而復返 ${r.deaths} · 分數 ${r.score || 0}</p>
      <div class="g-actions"><button class="btn primary" data-g="close">關閉</button></div>`, 'wide');
    G = { onAction: a => { if (a === 'close') closeOverlay(); }, onKey: (e, t) => { if (t === 'down' && e.key === 'Escape') { closeOverlay(); return true; } return false; } };
    setTimeout(() => { const b = ov.querySelector('[data-g="close"]'); if (b) b.focus(); }, 30);
  }

  /* ---------------- 戰役 ---------------- */
  function objText(B) {
    return B.type === 'defend' ? `守住${B.hq.n} ${B.time} 秒` : B.type === 'raid' ? `摧毀 ${B.need} 台哈肯能採集車` : `摧毀全部 ${B.foeB.length} 座敵方建築`;
  }
  function battleGain(res, auto) {
    if (res._g) return res._g;
    const r = S.run, stars = auto ? Math.min(2, res.stars) : res.stars, lines = [];
    let spice = stars;
    if (auto && res.stars > 2) lines.push({ t: '副官指揮：評分以 2 星計', k: '' });
    if (res.win && alive('chani') && res.fallen.indexOf('chani') < 0) { spice++; lines.push({ t: '荃妮的祝福：額外 +1 香料', k: 'spice' }); }
    lines.unshift({ t: `+${spice} 香料`, k: 'spice' });
    let loot = null;
    if (stars >= 3) {
      const pool = ['water', 'shield', 'snooper', 'stillsuit', 'atomics'].concat(['crysknife', 'carryall', 'thumper'].filter(k => !(r.items[k] > 0)));
      loot = pool[Math.floor(Math.random() * pool.length)];
      lines.push({ t: `戰利品：${J.ITEMS[loot].i} ${J.ITEMS[loot].n}`, k: 'item' });
    }
    res.fallen.forEach(id => lines.push({ t: `${CN(id)}陣亡，永遠離開了隊伍`, k: 'loss' }));
    res.recruited.forEach(id => lines.push({ t: `${CN(id)}加入了你的隊伍`, k: 'recruit' }));
    const xp = {};
    (res.deployed || []).forEach(id => { if (res.fallen.indexOf(id) >= 0) return; const k = (res.heroKills || {})[id] || 0; xp[id] = (res.recruited.indexOf(id) >= 0 ? 1 : 2) + (res.win ? 1 : 0) + Math.floor(k / 4); });
    const xl = Object.keys(xp).map(id => CN(id).split('·')[0] + ' +' + xp[id]).join('、');
    if (xl) lines.push({ t: '經驗：' + xl, k: 'recruit' });
    res._g = { spice, loot, stars, lines, xp, canRetry: !res.win && r.spice > 1 };
    return res._g;
  }
  function applyBattle(bid, res, auto) {
    const g = battleGain(res, auto), r = S.run, B = J.BATTLES[bid];
    addSpice(g.spice);
    if (g.loot) { addItem(g.loot); jlog('在' + B.name + '繳獲' + IN(g.loot) + '。', 'item'); }
    if (res.used && res.used.atomics) r.items.atomics = Math.max(0, (r.items.atomics || 0) - res.used.atomics);
    res.recruited.forEach(id => recruit(id, B.name));
    res.fallen.forEach(id => { if (r.party[id]) fall(id, '殞落於' + B.name + '。'); else { r.party[id] = { alive: false, at: B.name, died: '在' + B.name + '獲救後戰死。' }; jlog(CN(id) + '在' + B.name + '獲救後戰死。', 'bad'); } });
    const ups = []; Object.keys(g.xp || {}).forEach(id => giveXP(id, g.xp[id], ups));
    ups.forEach(u => flash(u.t, 3600));
    r.merc = 0; S.tutRts = true;
    r.score = (r.score || 0) + g.stars * 150;
    if (res.win) { S.won[bid] = true; unlock('first_win'); if (Object.keys(J.BATTLES).every(k => S.won[k])) unlock('all_battles'); }
    if (g.stars >= 3) unlock('three_star');
    if ((res.wormKills || 0) >= 8) unlock('worm_feast');
    if (res.used && res.used.atomics) unlock('atomics');
    r.battles[bid] = g.stars; if (r.cur) r.cur.battle = null;
    jlog(B.name + '：' + (res.win ? '勝利' : '敗退') + '，' + g.stars + ' 星。', res.win ? 'good' : 'bad');
    save();
  }
  function openBattle(bid) {
    const B = J.BATTLES[bid], r = S.run;
    if (!window.RTS) { r.cur.battle = null; save(); return nextScene(); }
    const avail = Object.keys(r.party).filter(alive);
    let pick = avail.slice(0, 4), ctl = null;
    const third = B.type === 'defend' ? `${B.hq.n}保有七成耐久` : B.type === 'destroy' ? `${B.par} 秒內完成` : `收集 ${B.bonus} 香料`;
    const passives = ['crysknife', 'shield', 'stillsuit', 'carryall'].filter(k => r.items[k] > 0 && (k !== 'carryall' || B.fields) && (k !== 'stillsuit' || B.terrain === 'sand'));
    const actives = (r.items.thumper && B.terrain === 'sand' ? ['thumper'] : []).concat(r.items.atomics > 0 ? ['atomics'] : []);
    function brief() {
      openOverlay(`<div class="kicker">戰役 · ${esc(R ? R.b.title : '')}</div><h3 id="gTitle">${esc(B.name)}</h3><span class="en">${esc(B.en)}</span>
        <p class="g-desc">${esc(B.brief)}</p>
        <div class="brief"><div><small>目標</small><span>${objText(B)}</span></div><div><small>敵軍</small><span>${RTS.FAC[B.foe].n}</span></div><div><small>時限</small><span>${B.time} 秒</span></div></div>
        <h4 class="h4">出戰英雄 <small>（最多 4 位，英雄陣亡就會永遠離隊）</small></h4>
        <div class="deploy">${avail.length ? avail.map(id => { const C = J.COMPANIONS[id]; return `<button class="dep ${pick.indexOf(id) >= 0 ? 'on' : ''}" data-g="dep:${id}" aria-pressed="${pick.indexOf(id) >= 0}" style="--pc:${C.c}"><b>${esc(C.n)} <em class="lv">Lv${lvOf(r.party[id])}</em></b><small>${esc(C.ab.n)}：${esc(C.ab.d)}</small></button>`; }).join('')
          : '<p class="g-desc">沒有能出戰的同伴——只能靠士兵了。戰場上也許有人在等你去救。</p>'}</div>
        ${r.merc ? `<p class="g-desc small">⚔ ${r.merc} 名傭兵會在開戰時加入你的陣中。</p>` : ''}
        ${actives.length || passives.length ? `<p class="g-desc small">帶上戰場的道具：${actives.concat(passives).map(k => J.ITEMS[k].i + ' ' + J.ITEMS[k].n).join('、')}</p>` : ''}
        <p class="g-desc small">評分：達成目標 ★、出戰英雄全數生還 ★、${third} ★——每顆星換 1 香料。拖曳框選或點選部隊，再點地面前進、點敵人攻擊。</p>
        <div class="g-actions"><button class="btn primary" data-g="fight">開戰 →</button><button class="btn" data-g="auto">交給副官指揮（最多 2 星）</button></div>`, 'wide');
      G = {
        onAction: a => {
          if (a.indexOf('dep:') === 0) {
            const id = a.slice(4), i = pick.indexOf(id);
            if (i >= 0) pick.splice(i, 1); else if (pick.length < 4) pick.push(id); else { flash('最多只能帶 4 位英雄。'); return; }
            const bt = ov.querySelector(`[data-g="dep:${id}"]`); if (bt) { bt.classList.toggle('on', pick.indexOf(id) >= 0); bt.setAttribute('aria-pressed', pick.indexOf(id) >= 0); }
          } else if (a === 'fight') fight(false);
          else if (a === 'auto') fight(true);
        },
        onKey: () => false
      };
      setTimeout(() => { const b = ov.querySelector('[data-g="fight"]'); if (b) b.focus(); }, 40);
      if (MU()) { MU().setTension(B.era); }
    }
    function fight(auto) {
      const card = ov.querySelector('.ov-card'); card.classList.add('rts-card');
      if (MU()) MU().push('battle');
      const levels = {}; Object.keys(r.party).forEach(id => { levels[id] = lvOf(r.party[id]); });
      const ctx = { heroes: pick.slice(), items: Object.assign({}, r.items), taken: Object.keys(r.party), auto, seed: (Date.now() & 0xffff) + 1,
        merc: r.merc || 0, levels, tutorial: !S.tutRts && !auto,
        sfx: k => { if (MU()) MU().sfx(k === 'thump' ? 'hit' : k); }, preview: res => battleGain(res, auto) };
      ctl = RTS.start(card, B, ctx, out => {
        if (MU()) MU().pop();
        if (out.action === 'retry') { addSpice(-1); jlog('在' + B.name + '燃燒 1 香料重新部署。', 'bad'); save(); fight(auto); return; }
        applyBattle(bid, out.result, auto);
        closeOverlay();
        nextScene();
      });
      G = { onAction: () => {}, onKey: (e, t) => ctl.key(e, t), cleanup: () => { if (ctl) ctl.destroy(); } };
    }
    brief();
  }

  /* ---------------- 結局 ---------------- */
  function decideEnding(r, rt) {
    if (r.wrong === 0 && r.deaths === 0) return { id: rt.ending, perfect: true };
    let best = null, bv = 0;
    Object.keys(r.tags).forEach(k => { const v = r.tags[k]; if (v > bv || (v === bv && k === r.lastTag)) { bv = v; best = k; } });
    if (best && bv >= 2 && bv * 2 >= r.wrong) return { id: best, perfect: false };
    return { id: rt.ending, perfect: false };
  }
  function endRun(id) {
    const r = S.run; if (!r) return renderTitle();
    const rt = ROUTE(r.route), L = routeBooks(rt);
    let perfect = false, at = null;
    if (!id) { const d = decideEnding(r, rt); id = d.id; perfect = d.perfect; }
    if (id.indexOf('death-') === 0 && r.cur && r.cur.death) at = r.cur.id + ':' + r.cur.death.si;
    const E = J.ENDINGS[id]; if (!E) return renderTitle();
    if (E.kind === 'death') { const book = at ? byId(at.split(':')[0]) : null; jlog('死於《' + (book ? book.title : '') + '》：' + E.n + '。', 'bad'); }
    if (id === 'depleted') jlog('最後一份香料燒盡了。', 'bad');
    const prev = S.endings[id], isNew = !prev;
    const score = Math.max(0, (r.score || 0) + Math.max(0, r.spice) * 20 - r.deaths * 150 + (perfect ? 1000 : 0));
    const bestPrev = S.best[rt.id] || 0; if (score > bestPrev) S.best[rt.id] = score;
    S.endings[id] = { n: (prev ? prev.n : 0) + 1, perfect: !!(perfect || (prev && prev.perfect)), first: prev ? prev.first : Date.now() };
    const sum = { id, perfect, at: at || E.at || null, route: rt.id, routeName: rt.name, pos: r.pos, len: L.length, canon: r.canon, wrong: r.wrong, deaths: r.deaths,
      spice: Math.max(0, r.spice), party: JSON.parse(JSON.stringify(r.party)), battles: Object.assign({}, r.battles), log: r.log.slice(-16),
      score, best: score > bestPrev, bestStreak: r.bestStreak || 0 };
    S.last = sum; S.run = null; save();
    if (perfect) unlock('perfect');
    const got = k => !!S.endings[k];
    if (Object.keys(J.ENDINGS).filter(k => J.ENDINGS[k].kind === 'death' && got(k)).length >= 5) unlock('deaths5');
    if (Object.keys(J.ENDINGS).filter(k => J.ENDINGS[k].kind === 'diverge').every(got)) unlock('diverge_all');
    if (Object.keys(J.ENDINGS).every(got)) unlock('all_endings');
    renderEnding(sum, isNew);
  }
  function renderEnding(sum, isNew) {
    const E = J.ENDINGS[sum.id];
    const kindName = { route: '路線結局', diverge: '分歧結局', death: '死亡結局', depleted: '旅程終結' }[E.kind];
    let tier = '', where = '', era = 'scatter';
    if (E.kind === 'route') {
      const tot = sum.canon + sum.wrong, ratio = tot ? sum.canon / tot : 0;
      tier = sum.perfect ? '★ 完美 · 你一步也沒有走錯' : ratio >= 0.85 ? '聖母 · 另一記憶在你身後安靜地排成一列' : ratio >= 0.65 ? '門泰特 · 推算大多正確，其餘交給了直覺' : '弗瑞曼戰士 · 你憑著本能，在沙漠裡走出了一條路';
      era = sum.id === 'peace' ? 'god' : sum.id === 'reconcile' ? 'legends' : 'muaddib';
    } else if (E.kind === 'diverge') era = TAG_ERA[E.tag];
    else if (E.kind === 'death' && sum.at) { const [bid, si] = sum.at.split(':'), b = byId(bid); if (b) { where = `死於《${b.title}》·「${b.scenes[+si].title}」`; era = b.era; } }
    else if (E.kind === 'depleted') era = 'god';
    const ids = Object.keys(sum.party);
    const party = ids.length ? ids.map(id => { const p = sum.party[id], c = J.COMPANIONS[id]; return `<span class="pchip ${p.alive ? '' : 'dead'}" style="--pc:${c.c}">${esc(c.n)}${p.ghola ? '（死靈）' : ''}${p.alive ? '' : ' †'}</span>`; }).join('') : '<span class="pchip none">孤身一人</span>';
    const stars = Object.keys(sum.battles).reduce((a, k) => a + sum.battles[k], 0), nb = Object.keys(sum.battles).length;
    show(`
      ${stageBlock(false, E.n)}
      <section class="ending k-${E.kind}">
        ${glyph(era)}
        <span class="kicker" style="display:block;margin-top:12px">${kindName}${isNew ? ' · 新解鎖' : ''}</span>
        <div class="rank">${esc(E.n)}</div>
        <p class="en" style="font-size:18px">${esc(E.e)}</p>
        ${tier ? `<p class="tier">${esc(tier)}</p>` : ''}${where ? `<p class="tier">${esc(where)}</p>` : ''}
        <div class="score">
          <div><b>${sum.pos}/${sum.len}</b><small>${esc(sum.routeName)}</small></div>
          <div><b>${sum.canon}</b><small>金色通道</small></div>
          <div><b>${sum.wrong}</b><small>偏離</small></div>
          <div><b>${sum.spice}</b><small>剩餘香料</small></div>
          ${nb ? `<div><b>${stars}★</b><small>${nb} 場戰役</small></div>` : ''}
          <div><b>${sum.bestStreak || 0}</b><small>最高連擊</small></div>
        </div>
        <p class="final-score">分數 <b>${(sum.score || 0).toLocaleString()}</b>${sum.best ? '<span class="newbest">新紀錄</span>' : ''}<small>「${esc(sum.routeName)}」最佳 ${(S.best[sum.route] || 0).toLocaleString()}</small></p>
        <div class="prose">${E.p.map(p => `<p>${esc(p)}</p>`).join('')}</div>
        <div class="party-sum"><small>同行者</small>${party}</div>
        <details class="jlog"><summary>旅程紀錄</summary><ol>${sum.log.map(l => `<li class="${l.k}">${esc(l.t)}</li>`).join('')}</ol></details>
        <div class="row" style="justify-content:center">
          <button class="btn primary" data-act="go-route" data-id="${sum.route}">再走一次「${esc(sum.routeName)}」</button>
          <button class="btn" data-act="routes">選擇其他路線</button>
          <button class="btn" data-act="endings">結局圖鑑</button>
          <button class="btn ghost" data-act="title">回到標題</button>
        </div>
      </section>`, era, '.ending .btn.primary');
    mountStage(SCN()[E.stage] || SCN()._ending, 'ending:' + sum.id, { play: false });
    theme(E.theme);
    if (E.kind === 'route' || E.kind === 'diverge') sfx.good(); else sfx.bad();
  }
  function renderEndings() {
    const groups = [['route', '路線結局', '走完一整條路線，且沒有偏得太遠。'], ['diverge', '分歧結局', '同一種偏離累積得太多，歷史會換一條路。'],
      ['depleted', '香料枯竭', '香料歸零的那一刻。'], ['death', '死亡結局', '有些選擇會直接讓你死去。']];
    const ids = Object.keys(J.ENDINGS), got = ids.filter(k => S.endings[k]).length;
    const body = groups.map(([kind, name, blurb]) => {
      const list = ids.filter(k => J.ENDINGS[k].kind === kind).map(k => {
        const E = J.ENDINGS[k], g = S.endings[k];
        let hint = '';
        if (kind === 'route') hint = '路線：' + J.ROUTES.filter(rt => rt.ending === k).map(rt => rt.name).join('、');
        else if (kind === 'diverge') hint = '偏向「' + J.TAGS[E.tag].n + '」';
        else if (kind === 'death') { const b = byId(E.at.split(':')[0]); hint = '《' + (b ? b.title : '') + '》'; }
        else hint = '香料歸零';
        const ea = kind === 'death' ? ERAS[byId(E.at.split(':')[0]).era].accent : kind === 'diverge' ? J.TAGS[E.tag].c : '#f2c25a';
        return g ? `<div class="card end-card" style="--ea:${ea}"><h3>${esc(E.n)}${g.perfect ? ' ★' : ''}</h3><span class="en">${esc(E.e)}</span><p>${esc(E.p[0])}</p><div class="from">${esc(hint)} · 達成 ${g.n} 次</div></div>`
          : `<div class="card locked end-card" style="--ea:${ea}"><h3>？？？</h3><span class="en">&nbsp;</span><p>${esc(hint)}</p></div>`;
      }).join('');
      return `<section class="era"><div class="era-head"><div><h2>${name}</h2><span class="en">${blurb}</span></div></div><div class="cards">${list}</div></section>`;
    }).join('');
    show(`
      <div class="topbar"><button class="btn ghost" data-act="back">← 返回</button>${hudHTML()}</div>
      <header class="chron-head"><span class="kicker">結局與成就 · Endings & Feats</span><h1>二十五種結局</h1>
        <div class="progress" aria-hidden="true"><i style="width:${(got / ids.length * 100).toFixed(1)}%"></i></div>
        <div class="prog-label">已見證 ${got} / ${ids.length} 種結局 · 成就 ${EV.ACHIEVEMENTS.filter(a => S.ach[a.id]).length} / ${EV.ACHIEVEMENTS.length}</div></header>
      <section class="era"><div class="era-head"><div><h2>成就</h2><span class="en">旅程之外的挑戰</span></div></div>
        <div class="achs">${EV.ACHIEVEMENTS.map(a => `<div class="ach ${S.ach[a.id] ? 'on' : ''}"><b>${S.ach[a.id] ? '🏆' : '·'} ${esc(a.n)}</b><small>${esc(a.d)}</small></div>`).join('')}</div></section>
      ${body}`, 'scatter');
    theme('chronicle');
  }

  /* ---------------- 圖鑑 ---------------- */
  let codexEra = 'all';
  function renderCodex() {
    const all = [];
    BOOKS.forEach(b => b.cards.forEach(c => all.push({ c, b })));
    const list = all.filter(x => codexEra === 'all' || x.b.era === codexEra);
    const open = all.filter(x => isDone(x.b)).length;
    show(`
      <div class="topbar"><button class="btn ghost" data-act="back">← 返回</button>${hudHTML()}</div>
      <header class="chron-head">
        <span class="kicker">另一記憶 · Other Memory</span>
        <h1>人物圖鑑</h1>
        <div class="prog-label">已解鎖 ${open} / ${all.length} 段記憶（在任何一趟旅程中收錄小說即可解鎖）</div>
      </header>
      <div class="chips" role="group" aria-label="依紀元篩選">
        <button class="chip" data-act="codex-era" data-v="all" aria-pressed="${codexEra === 'all'}">全部</button>
        ${ERA_ORDER.map(e => `<button class="chip" data-act="codex-era" data-v="${e}" aria-pressed="${codexEra === e}">${ERAS[e].name}</button>`).join('')}
      </div>
      <div class="cards">${list.map(x => cardHTML(x.c, x.b, isDone(x.b))).join('')}</div>`,
      codexEra === 'all' ? 'muaddib' : codexEra);
    theme('chronicle');
  }

  /* ---------------- 說明 ---------------- */
  function renderAbout() {
    const rows = PUBLIST.map(b => `<tr><td>${b.pub}</td><td>${esc(b.title)}</td><td class="en">${esc(b.en)}</td><td>${b.fh ? 'Frank Herbert' : 'B. Herbert & K. J. Anderson'}</td></tr>`).join('');
    show(`
      <div class="topbar"><button class="btn ghost" data-act="back">← 返回</button>${hudHTML()}</div>
      <header class="chron-head"><span class="kicker">說明 · About</span><h1>怎麼玩</h1></header>
      <div class="prose" style="margin-top:18px">
        <p>《金色通道》把《沙丘》宇宙的 ${BOOKS.length} 部長篇小說排成五條路線：萬年編年、出版順序、原典六部曲、亞崔迪血脈，以及機器與人。每部小說有幾個關鍵的岔路口，請選出「真正發生過」的那一條路。</p>
        <p><b>香料就是生命。</b>走錯一步扣 1 香料；用來預視（排除一個錯誤選項）也要 1 香料，但最後一份不能拿來預視。整部小說全部選對、通過試煉小遊戲，都能得到香料。香料歸零，旅程就以「香料枯竭」結束。</p>
        <p><b>死亡選擇。</b>有 ${Object.keys(J.DEATHS).length} 個錯誤選項會直接讓你死去。死亡時可以燃燒 2 香料（有潔西卡同行只要 1）倒轉記憶重選，或飲下生命之水免費回溯；也可以接受死亡，收下這個死亡結局。保水服、護盾腰帶、毒物探測器能各自替你擋下一種死法。</p>
        <p><b>人手與道具。</b>照著真實的歷史走，鄧肯、哈瓦特、史帝加、荃妮等人會加入你的隊伍，各有旅程中的被動效果與戰場技能；有些人會在歷史注定的時刻離開，也可能在戰場上陣亡。打開「行囊」可以查看他們與身上的道具。</p>
        <p><b>即時戰略戰役。</b>六個章節會展開戰役：拖曳框選或點選部隊，點地面前進、點敵人攻擊；用資源訓練士兵，沙漠中派採集車收香料、躲開蟲跡；英雄技能鍵 Q W E R，空白鍵暫停。依表現得到 0–3 星，每顆星換 1 香料；三星還有戰利品。也可以交給副官自動指揮（最多 2 星）。</p>
        <p><b>金色連擊與預知。</b>連續選對會累積連擊，每 3 連擊得到一次「預知」，可以免費排除一個錯誤選項；選錯或死亡會讓連擊歸零。</p>
        <p><b>旅途事件與商隊。</b>每收錄一部小說，前往下一部的路上可能遇到隨機事件：沙暴、香料噴發、面舞者的禮物、公會領航員……每個選項都標明代價與成功率，有些會把歷史推向某種偏移。走私者商隊會定期出現，可以花香料買道具、雇傭兵、請人指導同伴——但香料也是你的命。</p>
        <p><b>同伴成長。</b>同伴從戰役與事件中累積經驗，最高 5 級；等級越高，戰場上越耐打、技能冷卻越短。戰場上還能訓練第三種兵種「重裝兵」。</p>
        <p><b>分數與成就。</b>結局會依選擇、連擊、戰役星數與剩餘香料計分，並記錄各路線的最高分；另外有 ${EV.ACHIEVEMENTS.length} 個成就等你解鎖。</p>
        <p><b>多重結局。</b>每次走錯都會讓歷史朝「機器、暴政、姊妹會、虛無、面舞者」其中之一偏移。走完路線時，若同一種偏移累積得太多，就會抵達那條分歧結局；否則抵達路線自己的結局，一步不錯就是完美結局。加上死亡與枯竭，共有 ${Object.keys(J.ENDINGS).length} 種結局。</p>
        <p>每個岔路口上方都有一個像素舞台：用 ← → 鍵（手機可點畫面或按 ◀ ▶）走動人物，走到光柱下按空白鍵做出選擇；直接點下方的文字選項也可以。進度會自動存在這台裝置的瀏覽器裡，也可以把遊戲安裝成 App 離線遊玩。</p>
      </div>
      <h3 style="font-size:19px;margin-top:26px">收錄書目（依出版年份）</h3>
      <table class="biblio"><thead><tr><th>年份</th><th>本遊戲譯名</th><th>原書名</th><th>作者</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="note">本遊戲收錄全部《沙丘》長篇小說；短篇與中篇合集（The Road to Dune、Tales of Dune、Sands of Dune）、漫畫與影視作品未列入。部分書名為本遊戲自譯。</p>
      <p class="note">這是非官方的粉絲作品，與版權方及出版社無關。所有劇情敘述皆為原創中文改寫的摘要，並非原著文字；《沙丘》系列著作權屬 Herbert Properties LLC 及各出版社所有。內容含全系列劇透。</p>
      <div class="row" style="margin-top:22px"><button class="btn primary" data-act="routes">選擇路線</button><button class="btn ghost" data-act="reset">清除所有進度</button></div>
    `, 'schools');
    theme('chronicle');
  }


  /* ---------------- 提示訊息 ---------------- */
  let flashT = 0;
  function flash(msg, ms) {
    let el = $('#flash');
    if (!el) { el = document.createElement('div'); el.id = 'flash'; el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:30;pointer-events:none;padding:10px 18px;border-radius:999px;background:rgba(20,14,9,.95);border:1px solid rgba(230,196,138,.35);color:#f1e4cc;font:500 14px system-ui,sans-serif;max-width:90vw;text-align:center;transition:opacity .3s';
      document.body.appendChild(el); }
    el.textContent = msg; el.style.opacity = '1';
    clearTimeout(flashT); flashT = setTimeout(() => { el.style.opacity = '0'; }, ms || 2600);
  }

  /* ---------------- 試煉小遊戲 ---------------- */
  let G = null; // 目前的小遊戲 {onAction, onKey, cleanup}
  function openOverlay(html, cls) {
    shownAt = performance.now();
    ov.innerHTML = `<div class="ov-card ${cls || ''}" role="dialog" aria-modal="true" aria-labelledby="gTitle">${html}</div>`;
    ov.scrollTop = 0;
    ov.hidden = false; document.body.classList.add('ov-open');
  }
  function closeOverlay() {
    if (G && G.cleanup) G.cleanup();
    G = null; ov.hidden = true; ov.innerHTML = ''; document.body.classList.remove('ov-open');
    ov.style.removeProperty('--shake'); ov.style.removeProperty('--vig');
  }
  function playGame(kind) {
    if (MU() && R) { MU().setTension(R.b.era); MU().push('tension'); }
    return new Promise(resolve => {
      const done = r => { closeOverlay(); if (MU()) MU().pop(); resolve(r); };
      ({ gom: gameGom, shield: gameShield, worm: gameWorm }[kind] || (() => done({ ok: true })))(done);
    });
  }
  ov.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b && G && !tooSoon()) G.onAction(b.dataset.g); });

  function gameGom(done) {
    const DUR = 8000, C = 2 * Math.PI * 70;
    const lines = [[0, '皮膚像被點燃了。'], [1600, '火沿著手腕往上爬。'], [3200, '你聞到焦味——那只是神經在說謊。'], [4800, '骨頭在燃燒。別動。'], [6400, '再一下。只要再一下。']];
    let holding = false, t0 = 0, raf = 0, finished = false, lastBeat = -9999;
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
      holding = true; t0 = performance.now(); lastBeat = -9999;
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
      if (t - lastBeat > 900 - pain * 520) { lastBeat = t; sfx.heart(); }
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
  function arm(el, label) {
    if (el.dataset.armed) return performance.now() - (+el.dataset.armed) > 450; // 太快的第二下不算確認
    el.dataset.armed = String(performance.now()); const t = el.textContent; el.textContent = label;
    setTimeout(() => { if (el.isConnected && el.dataset.armed) { delete el.dataset.armed; el.textContent = t; } }, 3200);
    return false;
  }
  const ACT = {
    title: renderTitle,
    routes: renderRoutes,
    'go-route': (d, el) => { if (S.run && !S.run.over && !arm(el, '放棄目前的旅程並出發？')) return; startRoute(d.id); },
    continue: () => { const r = S.run; if (!r) return renderRoutes(); if (r.over) return endRun(r.over); if (r.event) return renderEvent(); if (r.cur) return renderBook(r.cur.id); renderMap(); },
    map: renderMap,
    prologue: renderPrologue,
    endings: renderEndings,
    codex: renderCodex,
    back: () => (S.run ? renderMap() : renderTitle()),
    'codex-era': d => { codexEra = d.v; renderCodex(); },
    about: renderAbout,
    book: d => renderBook(d.id),
    enter: d => enterBook(d.id),
    opt: d => choose(+d.i),
    hint: hint,
    next: nextScene,
    rewind: d => rewind(d),
    die: (d, el) => { const r = S.run; if (!r || !r.cur || !r.cur.death || !arm(el, '確定接受死亡？')) return; endRun('death-' + J.DEATHS[r.cur.id + ':' + r.cur.death.si].id); },
    finish: () => endRun(null),
    onward: () => { const r = S.run; if (!r) return renderTitle(); if (r.event) return renderEvent(); const n = routeBooks(ROUTE(r.route))[r.pos]; n ? renderBook(n.id) : endRun(null); },
    ev: d => evChoose(+d.i),
    buy: d => buy(d.k),
    'leave-shop': () => { const r = S.run; if (!r) return; r.event = null; save(); const n = routeBooks(ROUTE(r.route))[r.pos]; renderBook(n.id); },
    'next-over': () => { if (S.run && S.run.over) endRun(S.run.over); },
    bag: openBag,
    leave: () => { const id = R && R.b.id; R = null; id ? renderBook(id) : renderMap(); },
    abandon: (d, el) => { if (!arm(el, '確定放棄？再按一次')) return; S.run = null; save(); renderTitle(); flash('這趟旅程已經放棄了。'); },
    install: () => { if (!installEvt) return; installEvt.prompt(); installEvt.userChoice.finally(() => { installEvt = null; const b = $('[data-act="install"]', app); if (b) b.hidden = true; }); },
    music: () => { S.music = !S.music; save(); if (MU()) { MU().unlock(); MU().setMusic(S.music); } updateSnd(); },
    replay: () => { if (PS()) { PS().replay(); showReplayLater(); } },
    anim: (d, el) => {
      S.anim = !S.anim; save();
      if (PS()) PS().setEnabled(S.anim);
      el.setAttribute('aria-pressed', S.anim); el.textContent = '演出：' + (S.anim ? '開' : '關');
    },
    reset: (d, el) => { if (!arm(el, '確定清除所有進度？再按一次')) return; S = Object.assign({}, DEF, { done: {}, endings: {} }); save(); renderTitle(); }
  };
  app.addEventListener('click', e => {
    const t = e.target.closest('[data-act]');
    if (!t || !app.contains(t) || t.disabled) return;
    if (tooSoon()) return;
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
    } else if (!R && /^[1-4]$/.test(e.key)) {
      const bt = $$('.ev-opt', app)[+e.key - 1];
      if (bt && !bt.disabled) { e.preventDefault(); evChoose(+e.key - 1); }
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
  // 手機上連點兩下不放大：同一個控制項 350ms 內的第二下，攔下瀏覽器的放大手勢，改由程式送出點擊
  let tapT = 0, tapEl = null;
  document.addEventListener('touchend', e => {
    if (e.touches && e.touches.length) return;
    const el = e.target.closest && e.target.closest('button, [data-act], [data-r], [data-g], .opt, .node, .rts-view, .stage, .gom-box');
    const now = e.timeStamp || Date.now();
    if (el && el === tapEl && now - tapT < 350) {
      if (e.cancelable) e.preventDefault();
      if (el.tagName === 'BUTTON' && !el.disabled) el.click();
      tapT = 0; tapEl = null; return;
    }
    tapT = now; tapEl = el;
  }, { passive: false });
  document.addEventListener('dblclick', e => { if (e.target.closest && e.target.closest('button, .rts, .stage, .opt, .node')) e.preventDefault(); });
  initSound();
  // PWA：離線快取與安裝
  if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; const b = $('[data-act="install"]', app); if (b) b.hidden = false; });
  window.addEventListener('appinstalled', () => { installEvt = null; const b = $('[data-act="install"]', app); if (b) b.hidden = true; flash('已安裝《金色通道》。'); });
  renderTitle();
  window.__GP = { S: () => S, BOOKS, TOTAL_SCENES, J, save: () => save(), R: () => R }; // 除錯與測試用
})();
