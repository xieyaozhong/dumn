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
  const DEF = { done: {}, started: false, anim: !RM, music: true, sfxOn: true, vol: 0.7, run: null, endings: {}, runs: 0, seenPrologue: false, last: null, ach: {}, best: {}, won: {}, met: {} };
  let S = load();
  function load() {
    let v = null;
    try { v = JSON.parse(localStorage.getItem(KEY)); } catch (e) { v = null; }
    v = v && typeof v === 'object' ? v : {};
    const o = Object.assign({}, DEF, v, { done: Object.assign({}, v.done || {}), endings: Object.assign({}, v.endings || {}), ach: Object.assign({}, v.ach || {}), best: Object.assign({}, v.best || {}), won: Object.assign({}, v.won || {}), met: Object.assign({}, v.met || {}) });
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
    S.run.party[id] = { alive: true, at: where, xp: 0 }; meet(id); jlog(CN(id) + '在' + where + '加入了隊伍。', 'good');
    if (aliveIds().length >= 6) unlock('full_party');
    return true;
  }
  function fall(id, why) { const p = S.run.party[id]; if (!p || !p.alive) return false; p.alive = false; p.died = why; jlog(CN(id) + '：' + why, 'bad'); return true; }
  function newRun(rid) {
    const rt = ROUTE(rid);
    S.run = { route: rt.id, pos: 0, spice: rt.spice, tags: {}, lastTag: null, party: {}, items: Object.assign({}, rt.items || {}),
      canon: 0, wrong: 0, deaths: 0, battles: {}, log: [], cur: null, over: null, t0: Date.now(),
      streak: 0, bestStreak: 0, sight: 0, merc: 0, seen: [], sinceShop: 0, event: null, score: 0, m: { e: 50, s: 50, p: 50, g: 50 } };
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
          <p>走過全部 ${BOOKS.length} 部《沙丘》小說的劇情。像《王朝》一樣左滑右滑，在每一個歷史岔路口選出真正發生過的路——香料就是你的生命，走錯會流失，某些錯誤會直接讓你死去。途中招募同伴、收集道具，並在六場卡牌戰役中奪取香料。</p>
          <div class="title-menu">
            ${r ? `<button class="btn primary" data-act="continue">繼續旅程 · ${esc(rt.name)}（${Math.min(r.pos + 1, L.length)}/${L.length} · 香料 ${Math.max(0, r.spice)}）</button>
              <button class="btn" data-act="routes">開始新的旅程</button>`
              : '<button class="btn primary" data-act="routes">開始旅程</button>'}
            <button class="btn" data-act="endings">結局與成就（${nEnd}/${tEnd} · 🏆 ${EV.ACHIEVEMENTS.filter(a => S.ach[a.id]).length}）</button>
            <button class="btn" data-act="people">人物卡冊（${Object.keys(S.met).filter(k => PO() && PO().CHARS[k]).length}/${PO() ? Object.keys(PO().CHARS).length : 0}）</button>
            <button class="btn" data-act="codex">另一記憶 · 圖鑑</button>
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
        ${metersHTML()}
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
    const go = { t: inside ? `繼續這段記憶（第 ${Math.min(r.cur.si + 1, b.scenes.length)} 個岔路口）` : '進入記憶', fn: () => enterBook(b.id) };
    show(`
      <div class="topbar"><button class="btn ghost" data-act="map">← 旅程地圖</button>${hudHTML()}</div>
      ${cardHTMLs({ art: true, cls: 'k-book', who: PO() && PO().who('book:' + b.id),
        text: `<span class="kicker">第 ${i + 1} 部 · ${E.name}</span><p class="narr">${esc(b.intro)}</p>`,
        body: `<div class="c-place">${esc(b.en)}</div><h2>${esc(b.title)}</h2>
          <div class="c-meta"><span>${esc(b.author)}</span><span>${b.pub}${b.fh ? ' · 原著' : ''}</span><span>${esc(b.when)}</span><span>${b.scenes.length} 個岔路口</span>${wars.length ? `<span>⚔ ${wars.map(esc).join('、')}</span>` : ''}</div>` })}`, b.era, '#card');
    mountStage((SCN()[b.id] || [])[0], 'book:' + b.id, { play: false });
    theme(b.era);
    setActs({ l: go, r: go }); bindSwipe();
  }

  /* ---------------- 四大勢力量表 ---------------- */
  const MK = ['e', 's', 'p', 'g'];
  const MICON = {
    e: '<path d="M3 18h18l-1.6-10-4.6 4.2L12 4.5l-2.8 7.7L4.6 8z"/><rect x="3" y="19.5" width="18" height="2.5" rx="1"/>',
    s: '<path d="M14.5 2.5a9.5 9.5 0 1 0 7 15.8A7.6 7.6 0 0 1 14.5 2.5z"/>',
    p: '<circle cx="12" cy="6.6" r="3.6"/><path d="M4 22c0-6 3.4-9.6 8-9.6s8 3.6 8 9.6z"/>',
    g: '<path d="M12 1.5 3.5 12 12 22.5 20.5 12z"/><circle cx="12" cy="12" r="2.6" fill="#120d0a"/>'
  };
  const parseM = str => { const o = {}; String(str || '').split(/\s+/).filter(Boolean).forEach(t => { o[t[0]] = (o[t[0]] || 0) + (+t.slice(1)); }); return o; };
  function ensureM() { if (S.run && !S.run.m) S.run.m = { e: 50, s: 50, p: 50, g: 50 }; return S.run && S.run.m; }
  const mState = v => v <= 20 ? '岌岌可危（過低）' : v >= 80 ? '岌岌可危（過高）' : v < 38 ? '偏低' : v > 62 ? '偏高' : '平穩';
  function metersHTML() {
    const m = ensureM(); if (!m) return '';
    return `<div class="meters" id="meters">${MK.map(k => {
      const M = J.METERS[k], v = Math.max(0, Math.min(100, m[k]));
      return `<div class="mt ${v <= 20 || v >= 80 ? 'warn' : ''}" data-k="${k}" style="--v:${v};--mc:${M.c}" role="img" aria-label="${M.n}：${mState(v)}" title="${M.n} · ${M.d}">
        <i class="pd" aria-hidden="true"></i><span class="ic" aria-hidden="true"><svg class="bg" viewBox="0 0 24 24">${MICON[k]}</svg><span class="fg"><svg viewBox="0 0 24 24">${MICON[k]}</svg></span></span><small>${M.n}</small></div>`;
    }).join('')}</div>`;
  }
  function updateMeters(changed) {
    const m = ensureM(); if (!m) return;
    MK.forEach(k => {
      const el = $(`#meters [data-k="${k}"]`, app); if (!el) return;
      const v = Math.max(0, Math.min(100, m[k]));
      el.style.setProperty('--v', v); el.classList.toggle('warn', v <= 20 || v >= 80);
      el.setAttribute('aria-label', J.METERS[k].n + '：' + mState(v));
      if (changed && changed[k]) { el.classList.remove('up', 'down'); void el.offsetWidth; el.classList.add(changed[k] > 0 ? 'up' : 'down'); }
    });
  }
  function previewMeters(delta) {
    MK.forEach(k => {
      const el = $(`#meters [data-k="${k}"] .pd`, app); if (!el) return;
      const v = delta ? Math.abs(delta[k] || 0) : 0;
      el.className = 'pd' + (v ? (v >= 10 ? ' l' : v >= 6 ? ' m' : ' s') : '');
    });
  }
  // 套用勢力變化；越界時，生命之水可以救一次，否則旅程結束
  function applyM(delta, out) {
    const m = ensureM(), r = S.run; if (!m || !delta) return;
    const ch = {};
    MK.forEach(k => {
      if (!delta[k]) return;
      m[k] = Math.max(0, Math.min(100, m[k] + delta[k])); ch[k] = delta[k];
      if (out) out.push({ t: J.METERS[k].n + ' ' + (delta[k] > 0 ? (delta[k] >= 10 ? '↑↑' : '↑') : (delta[k] <= -10 ? '↓↓' : '↓')), k: 'meter', c: J.METERS[k].c });
    });
    for (const k of MK) {
      if (m[k] > 0 && m[k] < 100) continue;
      if (r.items.water > 0) {
        r.items.water--; m[k] = 50;
        if (out) out.push({ t: `⚱ ${J.METERS[k].n}就要失控——你飲下生命之水，在另一記憶裡找到了平衡（${J.METERS[k].n}回到中間）`, k: 'item' });
        jlog('生命之水平息了' + J.METERS[k].n + '的危機。', 'item');
      } else if (!r.over) { r.over = 'meter-' + k + '-' + (m[k] <= 0 ? 'lo' : 'hi'); }
    }
    updateMeters(ch);
  }
  function driftM() { const m = ensureM(); if (!m) return; MK.forEach(k => { m[k] = Math.round(m[k] + (50 - m[k]) * 0.3); }); }
  const overLabel = () => (S.run.over && S.run.over.indexOf('meter-') === 0 ? J.METERS[S.run.over[6]].n + '失控了……' : '香料燒盡了……');

  /* ---------------- 王朝式滑卡 ---------------- */
  // 目前卡片的左右動作：{ l:{t, fn, dis, why}, r:{...}, x:[{t, fn, dis, why}] }
  let ACTS = null, kbDir = 0;
  const PO = () => window.Portraits;
  function meet(id) { if (id && PO() && PO().CHARS[id] && !S.met[id]) { S.met[id] = Date.now(); save(); } }
  const porImg = (id, cls) => (id && PO() && PO().CHARS[id] ? `<img class="${cls}" src="${PO().url(id)}" alt="${esc(PO().CHARS[id].n)}的立繪">` : '');
  const whoTag = id => { const C = id && PO() && PO().CHARS[id]; return C ? `<div class="c-who"><b>${esc(C.n)}</b><span>${esc(C.r)}</span></div>` : ''; };
  function cardHTMLs(o) {
    if (o.who) meet(o.who);
    // o: { art: bool, body: html, text: html, left/right labels via ACTS, help }
    return `<section class="reign" id="reign">
      ${metersHTML()}
      <div class="r-text" id="rText" aria-live="polite">${o.text || ''}</div>
      <div class="deck"><div class="card3 ${o.cls || ''}" id="card" data-who="${o.who || ''}" tabindex="0" role="group" aria-roledescription="滑動卡片" aria-describedby="rText">
        ${o.art ? `<div class="c-art"><canvas id="stage" width="192" height="80" role="img" aria-label="像素演出畫面"></canvas>${porImg(o.who, 'c-por')}</div>` : (o.who ? `<div class="c-stand"${o.pc ? ` style="--pc:${o.pc}"` : ''}>${porImg(o.who, 'c-por2')}${o.stand || ''}</div>` : (o.glyph || ''))}
        <div class="c-tag c-l" aria-hidden="true"><span id="tagL"></span></div><div class="c-tag c-r" aria-hidden="true"><span id="tagR"></span></div>
        <div class="c-body" id="cBody">${whoTag(o.who)}${o.body || ''}</div>
      </div></div>
      <div class="swipes" id="swipes"></div>
      <div class="r-gains" id="rGains"></div>
      <p class="r-help"><span class="kbd">把卡片往左或往右拖，或按 ← → 方向鍵（再按一次確認）</span><span class="touch">把卡片往左或往右滑</span></p>
      ${o.after || ''}
    </section>`;
  }
  function setActs(a) {
    ACTS = a; kbDir = 0; previewMeters(null);
    const box = $('#swipes', app); if (!box) return;
    const btn = (d, s) => s ? `<button class="swb swb-${d} ${s.dis ? 'dim' : ''}" data-act="sw" data-d="${d}" ${s.dis ? 'aria-disabled="true"' : ''}>${d === 'l' ? '<span class="ar">←</span>' : ''}<span class="st">${esc(s.t)}${s.sub ? `<small>${s.sub}</small>` : ''}</span>${d === 'r' ? '<span class="ar">→</span>' : ''}</button>` : '<span></span>';
    box.onmouseover = e => { const b = e.target.closest('.swb'); const s = b && actOf(b.dataset.d); previewMeters(s && s.m); };
    box.onmouseleave = () => previewMeters(null);
    box.innerHTML = btn('l', a.l) + btn('r', a.r) + (a.x || []).map((s, i) => `<button class="swb swb-x ${s.dis ? 'dim' : ''}" data-act="sw" data-d="x${i}" ${s.dis ? 'aria-disabled="true"' : ''}><span class="st">${esc(s.t)}${s.sub ? `<small>${s.sub}</small>` : ''}</span></button>`).join('');
    const tl = $('#tagL', app), tr = $('#tagR', app);
    if (tl) tl.textContent = a.l ? a.l.t : ''; if (tr) tr.textContent = a.r ? a.r.t : '';
    const card = $('#card', app); if (card) { card.classList.remove('pv-l', 'pv-r'); card.style.setProperty('--p', 0); }
  }
  function actOf(d) { if (!ACTS) return null; if (d === 'l' || d === 'r') return ACTS[d]; const i = +String(d).slice(1); return (ACTS.x || [])[i]; }
  function refuse(d, s) {
    const card = $('#card', app); if (card) { card.classList.remove('nope'); void card.offsetWidth; card.classList.add('nope'); }
    if (s && s.why) flash(s.why);
    sfx.tick();
  }
  function runAct(d, fromSwipe) {
    const s = actOf(d); if (!s || !ACTS || ACTS.busy) return;
    if (s.dis) { snapBack(); return refuse(d, s); }
    ACTS.busy = true;
    const dir = d === 'l' ? -1 : d === 'r' ? 1 : 0;
    flyOut(dir, fromSwipe).then(() => s.fn());
  }
  function snapBack() { previewMeters(null); const card = $('#card', app); if (!card) return; card.style.transition = ''; card.style.transform = ''; card.classList.remove('pv-l', 'pv-r'); card.style.setProperty('--p', 0); kbDir = 0; }
  let flyP = Promise.resolve();
  function flyOut(dir) {
    const card = $('#card', app);
    if (!card) return (flyP = Promise.resolve());
    card.classList.remove('pv-l', 'pv-r');
    if (RM || !dir) { card.classList.add('dip'); flyP = new Promise(r => setTimeout(r, RM ? 60 : 180)); return flyP; }
    card.style.transition = 'transform .28s cubic-bezier(.4,.0,.9,.6), opacity .28s';
    card.style.transform = `translateX(${dir * 140}%) rotate(${dir * 24}deg)`; card.style.opacity = '0';
    flyP = new Promise(r => setTimeout(r, 280));
    return flyP;
  }
  function cardIn() {
    const card = $('#card', app); if (!card) return;
    card.style.transition = 'none'; card.style.transform = RM ? '' : 'translateY(18px) scale(.94)'; card.style.opacity = RM ? '1' : '0';
    card.classList.remove('dip', 'pv-l', 'pv-r'); void card.offsetWidth;
    card.style.transition = 'transform .32s cubic-bezier(.2,.9,.3,1.15), opacity .25s'; card.style.transform = ''; card.style.opacity = '1';
    if (ACTS) ACTS.busy = false;
  }
  function bindSwipe() {
    const card = $('#card', app); if (!card) return;
    let sx = 0, sy = 0, dx = 0, on = false, id = null, horiz = false;
    const W = () => Math.max(220, card.offsetWidth);
    const preview = d => {
      const p = Math.min(1, Math.abs(d) / (W() * 0.32));
      card.style.setProperty('--p', p.toFixed(2));
      card.classList.toggle('pv-l', d < -8); card.classList.toggle('pv-r', d > 8);
      const sa = d < -8 ? actOf('l') : d > 8 ? actOf('r') : null; previewMeters(sa && sa.m);
      $$('.swb-l, .swb-r', app).forEach(b => b.classList.toggle('hot', (d < -8 && b.classList.contains('swb-l')) || (d > 8 && b.classList.contains('swb-r'))));
    };
    card.addEventListener('pointerdown', e => {
      if (e.button > 0 || !ACTS || ACTS.busy) return;
      on = true; horiz = false; id = e.pointerId; sx = e.clientX; sy = e.clientY; dx = 0; card.style.transition = 'none';
    });
    card.addEventListener('pointermove', e => {
      if (!on || e.pointerId !== id) return;
      dx = e.clientX - sx; const dy = e.clientY - sy;
      if (!horiz) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { on = false; snapBack(); return; } if (Math.abs(dx) > 6) { horiz = true; try { card.setPointerCapture(id); } catch (er) { /* noop */ } } }
      if (!horiz) return;
      card.style.transform = `translateX(${dx}px) rotate(${dx / 16}deg)`;
      preview(dx);
    });
    const end = e => {
      if (!on || (e && e.pointerId !== id)) return; on = false;
      $$('.swb.hot', app).forEach(b => b.classList.remove('hot'));
      if (horiz && Math.abs(dx) > W() * 0.3) { const d = dx < 0 ? 'l' : 'r'; const s = actOf(d); if (s && !s.dis) { runAct(d, true); return; } snapBack(); refuse(d, s); return; }
      card.style.transition = 'transform .3s cubic-bezier(.2,.9,.3,1.2)'; snapBack();
    };
    card.addEventListener('pointerup', end); card.addEventListener('pointercancel', () => { on = false; snapBack(); });
    card.addEventListener('keydown', e => { if (e.key === 'Enter' && kbDir) { e.preventDefault(); runAct(kbDir < 0 ? 'l' : 'r'); } });
  }
  function kbSwipe(dir) {
    const card = $('#card', app); if (!card || !ACTS || ACTS.busy) return;
    const d = dir < 0 ? 'l' : 'r', s = actOf(d); if (!s) return;
    if (kbDir === dir) { runAct(d); return; }
    kbDir = dir; card.style.transition = 'transform .2s ease';
    card.style.transform = `translateX(${dir * 22}%) rotate(${dir * 6}deg)`;
    card.style.setProperty('--p', 1); card.classList.toggle('pv-l', dir < 0); card.classList.toggle('pv-r', dir > 0);
    previewMeters(s.m);
  }
  const blocks = list => list.map(g => `<div class="gain ${g.k}"${g.c ? ` style="--tc:${g.c}"` : ''}>${esc(g.t)}</div>`).join('');
  // 選擇後：卡片飛走、再翻回來顯示結果
  function cardOutcome(o) {
    flyP.then(() => {
      const body = $('#cBody', app), txt = $('#rText', app), gb = $('#rGains', app), card = $('#card', app);
      if (!card) return;
      card.className = 'card3 ' + (o.cls || '');
      const curWho = card.dataset.who || null;
      const nw = o.who !== undefined ? o.who : curWho;
      if (o.who !== undefined) {
        card.dataset.who = o.who || ''; meet(o.who);
        const pi = $('.c-por, .c-por2', card);
        if (pi && o.who && PO()) { pi.src = PO().url(o.who); pi.alt = PO().CHARS[o.who].n + '的立繪'; }
      }
      const pi2 = $('.c-por', card); if (pi2) pi2.classList.toggle('gone', !!o.porOut);
      if (body) body.innerHTML = (o.who !== undefined && !o.porOut ? whoTag(nw) : '') + (o.body || '');
      if (txt) txt.innerHTML = o.text || '';
      if (gb) gb.innerHTML = o.gains || '';
      setActs(o.acts); cardIn();
      const top = $('#reign', app);
      setTimeout(() => { if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); card.focus({ preventScroll: true }); }, 60);
    });
  }

  /* ---------------- 場景（滑卡） ---------------- */
  let R = null;
  function enterBook(id) {
    const b = byId(id), r = S.run; if (!b || !r) return;
    if (!r.cur || r.cur.id !== id) { r.cur = { id, si: 0, c: 0, marks: [], free: alive('thufir') ? 1 : 0 }; save(); }
    const c = r.cur;
    R = { b, si: c.si, c: c.c, marks: c.marks.slice() };
    if (c.battle) return openBattle(c.battle);
    if (c.inter) return renderInterlude();
    if (c.si >= b.scenes.length) return completeBook();
    renderScene();
  }
  function hintLabel() {
    const c = S.run.cur, free = c.free > 0, sight = S.run.sight > 0;
    return { free, sight, dis: !free && !sight && S.run.spice < 2, t: free ? '預視 · 哈瓦特推算（免費）' : sight ? `預視 · 用掉一次預知（剩 ${S.run.sight}）` : '預視 · 燃燒 1 香料' };
  }
  function sceneActs() {
    const c = S.run.cur, si = R.si;
    const ban = c.ban && c.ban.si === si ? c.ban.k : null;
    const mk = j => { const o = R.opts[j], dead = o.k === ban, dim = R.dim === j; const fx = J.MFX[R.b.id + ':' + si]; return { t: o.t, m: fx ? parseM(fx[o.ok ? 0 : 1]) : null, fn: () => choose(j), dis: dead || dim, why: dead ? '這條路通往死亡，記憶已經封住了。' : dim ? '預視已經告訴你：這條路是幻象。' : '', sub: dead ? '☠ 死路' : dim ? '✕ 幻象' : '' }; };
    return { l: mk(0), r: mk(1) };
  }
  function renderScene() {
    const { b, si } = R, sc = b.scenes[si], c = S.run.cur;
    R.locked = false; R.hinted = false; R.dim = null;
    R.opts = shuffle(sc.o.map((o, k) => Object.assign({ k }, o)));
    const dots = b.scenes.map((_, i) => `<i class="${i < si ? (R.marks[i] ? 'ok' : 'no') : i === si ? 'cur' : ''}"></i>`).join('');
    const h = hintLabel();
    show(`
      <div class="chap-bar">
        <button class="btn ghost small" data-act="leave" aria-label="離開這段記憶（進度會保留）">✕</button>
        ${glyph(b.era)}
        <div class="ct"><b>${esc(b.title)}</b>${esc(b.en)}</div>
        <div class="dots" aria-label="第 ${si + 1} / ${b.scenes.length} 個岔路口">${dots}</div>
      </div>
      <div class="r-hud">${hudHTML()}<button class="btn small hint-btn" data-act="hint" ${h.dis ? 'disabled' : ''}>${h.t}</button></div>
      ${cardHTMLs({ art: true, who: PO() && PO().who(b.id + ':' + si), text: `<p class="narr">${esc(sc.text)}</p><p class="q">${esc(sc.q)}</p>`,
        body: `<div class="c-place">${esc(sc.place || '')}</div><h2 tabindex="-1">${esc(sc.title)}</h2><div class="c-hint">← 滑動選擇 →</div>` })}`, b.era, '#card');
    const spec = (SCN()[b.id] || [])[si];
    mountStage(spec, b.id + ':' + si, { play: false });
    theme(b.era);
    setActs(sceneActs()); bindSwipe();
    if (c.ban && c.ban.si === si) { const hb = $('.hint-btn', app); if (hb) hb.disabled = true; }
    if (c.death && c.death.si === si) {
      const j = R.opts.findIndex(o => o.k === c.death.k);
      lockForResult(j, false, true);
      settle('death', R.opts[j], { resume: true });
    }
  }
  function lockForResult(j, ok, still) {
    R.locked = true; R.lastDir = j === 0 ? -1 : 1;
    if (ACTS) ACTS.busy = true;
    const hb = $('.hint-btn', app); if (hb) hb.disabled = true;
    if (!still && !$('#card', app).style.opacity) flyOut(R.lastDir);
  }
  function guardItem(kind) {
    const I = S.run.items;
    return ['stillsuit', 'shield', 'snooper'].find(id => I[id] > 0 && J.ITEMS[id].guard === kind) || null;
  }
  function choose(j) {
    if (!R || R.locked) return;
    const o = R.opts[j]; if (!o) return;
    const a = actOf(j === 0 ? 'l' : 'r'); if (a && a.dis && !ACTS.busy) return;
    lockForResult(j, !!o.ok);
    const sc = R.b.scenes[R.si], key = R.b.id + ':' + R.si;
    if (o.ok) {
      if (sc.g) { flyP.then(() => playGame(sc.g)).then(res => { if (res.ok) addSpice(1); settle('canon', o, { game: res.ok ? 'ok' : 'skip' }); }); return; }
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
  function deathActs(D) {
    const r = S.run, cost = alive('jessica') ? 1 : 2, water = r.items.water > 0, can = r.spice > cost;
    return {
      l: { t: '接受死亡', sub: '收下這個死亡結局', fn: () => { const c = S.run.cur; endRun('death-' + J.DEATHS[c.id + ':' + c.death.si].id); } },
      r: water ? { t: '飲下生命之水，回溯', sub: '免費 · 用掉生命之水', fn: () => rewind({ w: 1 }) }
        : { t: '回溯記憶', sub: `燃燒 ${cost} 香料${alive('jessica') ? '（潔西卡）' : ''}`, fn: () => rewind({}), dis: !can, why: '剩下的香料已不足以回溯。' },
      x: water && can ? [{ t: `改為燃燒 ${cost} 香料回溯`, fn: () => rewind({}) }] : []
    };
  }
  function settle(kind, o, x) {
    x = x || {};
    const r = S.run, c = r.cur, b = R.b, si = R.si, sc = b.scenes[si], key = b.id + ':' + si;
    const right = kind === 'canon';
    if (PS() && PS().current()) PS().beat(right ? 'canon' : 'vision');
    const tagBody = (cls, t, sub) => `<div class="c-res ${cls}"><div class="c-place">${esc(sc.title)}</div><h2>${t}</h2>${sub ? `<div class="c-hint">${sub}</div>` : ''}</div>`;
    if (kind === 'death') {
      const D = x.D || J.DEATHS[key];
      if (!x.resume) { r.streak = 0; save(); unlock('first_death'); sfx.bad(); if (MU()) MU().sfx('glitch'); }
      const cost = alive('jessica') ? 1 : 2;
      cardOutcome({ porOut: true, cls: 'k-death', body: `<div class="c-res death"><div class="c-place">死亡</div><h2>☠ ${esc(D.n)}</h2><div class="c-hint">左滑接受死亡 · 右滑回溯</div></div>`,
        text: `<div class="res vision"><div class="tag">致命的幻象</div><p>${esc(o.r)}</p></div><div class="res death"><div class="tag">☠ 死亡 · ${esc(D.n)}</div><p>${esc(D.d)}</p><p class="dd">另一記憶仍在你身後。你可以倒轉這段記憶重新選擇——或者，接受這個結局。${r.spice > cost || r.items.water > 0 ? '' : '剩下的香料已不足以回溯。'}</p></div>`,
        acts: deathActs(D) });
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
    const mfx = J.MFX[key]; if (mfx) applyM(parseM(mfx[right ? 0 : 1]), gains);
    const bat = battleAt(key), F = J.FATE[key];
    if (F && alive(F.who)) { if (bat && !r.battles[bat]) c.fate = key; else { fall(F.who, F.d); gains.push({ t: F.d, k: 'fate' }); } }
    c.si = si + 1; c.c = R.c; c.marks = R.marks.slice(); c.death = null; c.ban = null;
    if (bat && !r.battles[bat]) c.battle = bat;
    if (r.spice <= 0 && !r.over) r.over = 'depleted';
    save(); updateHud();
    const last = si === b.scenes.length - 1;
    const label = r.over ? overLabel() : c.battle ? `⚔ 戰役：${J.BATTLES[c.battle].name}` : last ? '收錄這段記憶' : '繼續';
    const go = { t: label, fn: nextScene };
    cardOutcome({ porOut: true, cls: right ? 'k-gold' : 'k-vision',
      body: tagBody(right ? 'gold' : 'vision', right ? '金色通道' : kind === 'saved' ? '死裡逃生' : '分歧幻象', '左右滑動 · ' + label),
      text: html, gains: blocks(gains), acts: { l: go, r: go } });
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
    const ban = c.ban && c.ban.si === R.si ? c.ban.k : null;
    const cand = R.opts.map((o, i) => (!o.ok && o.k !== ban ? i : -1)).filter(i => i >= 0);
    if (!cand.length) return;
    const k = cand[Math.floor(Math.random() * cand.length)];
    R.dim = k; setActs(sceneActs());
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
    if (c.inter) return renderInterlude();
    if (R.si > 0) { const it = rollInterlude(); if (it) { c.inter = it; save(); return renderInterlude(); } }
    if (R.si < R.b.scenes.length) renderScene(); else completeBook();
  }
  function completeBook() {
    const r = S.run, b = R.b, t = b.scenes.length, c = R.c, prev = S.done[b.id];
    S.done[b.id] = { c: Math.max(prev ? prev.c : 0, c), t, last: c };
    const gains = [];
    if (c === t) { addSpice(1); gains.push('全數走在金色通道上：+1 香料'); }
    if (b.era === 'muaddib' && alive('kynes')) { addSpice(1); gains.push('列特·凱恩斯的沙漠智慧：+1 香料'); }
    r.pos++; r.cur = null; driftM();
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
      const offers = ['_calm'].concat(shuffle2(EV.SHOP.goods.filter(g => !ownedNC(g.k) && g.k !== '_calm')).slice(0, 4).map(g => g.k));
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
        ${kicker === '走私者商隊' ? `<div class="shop-who">${porImg('smuggler', 'shop-por')}${whoTag('smuggler')}</div>` : ''}
        <div class="prose"><p>${esc(text)}</p></div>`;
  }
  function renderEvent() {
    const r = S.run, ev = r && r.event; if (!ev) return renderMap();
    const next = routeBooks(ROUTE(r.route))[r.pos];
    if (ev.id === '_shop') return renderShop();
    const E = EV.EVENTS.find(e => e.id === ev.id); if (!E) { r.event = null; save(); return renderBook(next.id); }
    const mk = (o, i) => {
      const why = needOK(o);
      const sub = [o.cost ? '−' + o.cost + ' 香料' : '', o.p ? '成功率 ' + Math.round(o.p * 100) + '%' : '', why].filter(Boolean).join(' · ');
      return { t: o.t, sub: esc(sub), m: o.m ? parseM(o.m) : null, dis: !!why, why, fn: () => evChoose(i) };
    };
    show(`
      <div class="topbar"><button class="btn ghost" data-act="map">← 旅程地圖</button>${hudHTML()}</div>
      ${cardHTMLs({ art: true, cls: 'k-event', who: PO() && PO().who('ev:' + E.id),
        text: `<span class="kicker">旅途事件 · 前往《${esc(next.title)}》的路上</span><p class="narr">${esc(E.d)}</p>`,
        body: `<div class="c-place">旅途事件</div><h2>${esc(E.n)}</h2><div class="c-hint">← 滑動選擇 →</div>` })}`, next.era, '#card');
    mountStage(E.st, 'event:' + E.id, { play: false });
    theme(next.era);
    setActs({ l: mk(E.o[0], 0), r: mk(E.o[1], 1), x: E.o.slice(2).map((o, i) => mk(o, i + 2)) }); bindSwipe();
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
    if (fx.merc) { r.merc = (r.merc || 0) + fx.merc; out.push({ t: '援軍加入：下一場戰役每個戰術成功率 +10%', k: 'recruit' }); }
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
    if (ACTS) ACTS.busy = true;
    const out = [];
    if (o.cost) { addSpice(-o.cost); out.push({ t: '−' + o.cost + ' 香料（剩 ' + r.spice + '）', k: 'loss' }); }
    let fx = o.fx, ok = true;
    if (o.p) { ok = ev.roll < o.p; fx = ok ? o.win : o.lose; }
    applyFx(fx, out);
    if (o.m) applyM(parseM(o.m), out);
    r.event = null; save(); updateHud();
    const next = routeBooks(ROUTE(r.route))[r.pos];
    const head = o.p ? (ok ? '幸運站在你這邊' : '沙漠沒有眷顧你') : '結果';
    const go = r.over ? { t: overLabel(), fn: () => endRun(r.over) } : { t: '繼續前往《' + next.title + '》', fn: () => renderBook(next.id) };
    cardOutcome({ cls: o.p && !ok ? 'k-vision' : 'k-gold',
      body: `<div class="c-res"><div class="c-place">${esc(E.n)}</div><h2>${head}</h2><div class="c-hint">左右滑動 · 繼續</div></div>`,
      text: `<div class="res ${o.p && !ok ? 'vision' : 'gold'}"><div class="tag">「${esc(o.t)}」</div><p>${esc(fx.r || '')}</p></div>`,
      gains: blocks(out), acts: { l: go, r: go } });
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
    meet('smuggler');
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
    else if (k === '_calm') { const m = ensureM(); const kk = MK.slice().sort((a, b) => Math.abs(m[b] - 50) - Math.abs(m[a] - 50))[0]; const d = Math.round((50 - m[kk]) * 0.6); applyM({ [kk]: d }, out); }
    else { addItem(k); jlog('向走私者買下' + g.n + '。', 'item'); }
    save(); sfx.tick();
    const y = window.scrollY; renderShop(); window.scrollTo(0, y);
    flash('買下了' + g.n + '。' + (out.length ? out.map(o => o.t).join('；') : ''));
  }

  /* ---------------- 章節回顧 ---------------- */
  function renderRecap(b, info) {
    const r = S.run, L = r ? routeBooks(ROUTE(r.route)) : [], next = r ? L[r.pos] : null, finished = r && r.pos >= L.length;
    const story = `<hr class="hair">
      <h3 style="font-size:19px">這部小說發生了什麼</h3>
      <ol class="timeline">${b.recap.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
      <h3 style="font-size:19px">解鎖的另一記憶</h3>
      <div class="cards">${b.cards.map(cc => cardHTML(cc, b, true)).join('')}</div>`;
    if (!info) {
      show(`
        <div class="topbar"><button class="btn ghost" data-act="map">← 旅程地圖</button>${hudHTML()}</div>
        <header class="recap-head">${glyph(b.era)}<span class="kicker" style="display:block;margin-top:10px">劇情摘要</span>
          <h1>${esc(b.title)}</h1><span class="en">${esc(b.en)} · ${esc(b.author)} · ${b.pub}</span></header>
        ${story}
        <div class="row" style="justify-content:center;margin-top:30px"><button class="btn" data-act="map">返回旅程地圖</button></div>`, b.era, '.btn');
      theme(b.era); return;
    }
    const label = finished ? '走向終局' : r.event ? (r.event.id === '_shop' ? '路上遇見商隊……' : '踏上旅途……') : `下一部：《${next.title}》`;
    const go = { t: label, fn: () => (finished ? endRun(null) : ACT.onward()) };
    show(`
      <div class="topbar"><button class="btn ghost" data-act="map">← 旅程地圖</button>${hudHTML()}</div>
      ${cardHTMLs({ cls: 'k-gold k-recap', glyph: `<div class="c-glyph">${glyph(b.era)}</div>`,
        text: `<span class="kicker">記憶已收錄 · 第 ${r.pos} / ${L.length} 部</span><p class="narr">${esc(b.recap[b.recap.length - 1] || '')}</p>`,
        body: `<div class="c-place">${esc(b.en)}</div><h2>${esc(b.title)}</h2>
          <div class="score"><div><b>${info.c}/${info.t}</b><small>金色通道</small></div><div><b>${r.spice}</b><small>香料</small></div><div><b>${r.pos}/${L.length}</b><small>旅程</small></div></div>`,
        after: story })}`, b.era, '#card');
    const gb = $('#rGains', app); if (gb) gb.innerHTML = info.gains.map(g => `<div class="gain spice">${esc(g)}</div>`).join('');
    setActs({ l: go, r: go }); bindSwipe();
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
      return `<li class="comp ${p.alive ? '' : 'dead'}" style="--pc:${c.c}">${porImg(id, 'bag-por')}<b>${esc(c.n)}${p.ghola ? '（死靈）' : ''} <em class="lv">Lv${lv}</em></b><small>${esc(c.role)} · ${p.alive ? '同行中' : '已陣亡'} · 經驗 ${p.xp || 0}${nx != null ? '/' + nx : '（滿級）'}</small>
        ${nx != null && p.alive ? `<i class="xpbar"><i style="width:${Math.min(100, ((p.xp || 0) - EV.LEVELS[lv - 1]) / (nx - EV.LEVELS[lv - 1]) * 100).toFixed(0)}%"></i></i>` : ''}
        <p>戰役中：${esc(JC.HEROIC[id] ? JC.HEROIC[id].t : '')}（等級越高越容易成功）${c.pas ? '<br>旅程中：' + esc(c.pas) : ''}</p>${p.alive ? '' : `<p class="dd">${esc(p.died || '')}</p>`}</li>`;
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

  /* ---------------- 戰役（卡牌） ---------------- */
  const JC = window.JOURNEY_CARDS;
  const lvBonus = id => (lvOf(S.run.party[id]) - 1) * 0.05;
  function openBattle(bid) {
    const r = S.run, c = r.cur, B = J.BATTLES[bid], CD = JC.BATTLE[bid];
    if (!CD) { c.battle = null; save(); return nextScene(); }
    if (!c.bt || c.bt.id !== bid) {
      const heroes = shuffle2(aliveIds()).slice(0, 2);
      const deck = CD.map((_, i) => ({ k: 'b', i }));
      if (heroes[0]) deck.splice(1, 0, { k: 'h', who: heroes[0] });
      if (heroes[1]) deck.splice(deck.length - 1, 0, { k: 'h', who: heroes[1] });
      c.bt = { id: bid, deck, i: 0, pts: 0, used: {}, xp: {}, fallen: [], wins: [], rolls: deck.map(() => Math.random()), merc: r.merc || 0 };
      r.merc = 0; save();
    }
    renderBattleCard(true);
  }
  function battleOpts(card) {
    const r = S.run, bt = r.cur.bt, B = J.BATTLES[bt.id], plus = bt.merc ? 0.1 : 0, pct = p => Math.round(Math.min(0.97, p) * 100) + '%';
    let l, rr;
    if (card.k === 'h') {
      const C = J.COMPANIONS[card.who], H = JC.HEROIC[card.who], name = C.n.split('·')[0];
      const p = 0.78 + lvBonus(card.who) + (r.items.crysknife ? 0.1 : 0);
      l = { t: H.t, p, hero: card.who, sub: '成功率 ' + pct(p) + ' · 失敗可能陣亡' };
      rr = { t: '讓' + name + '留在後方', p: 0.5 + plus, sub: '成功率 ' + pct(0.5 + plus) };
    } else {
      const D = JC.BATTLE[bt.id][card.i];
      l = Object.assign({}, D.l, { p: D.l.p + plus }); rr = Object.assign({}, D.r, { p: D.r.p + plus });
      l.sub = '成功率 ' + pct(l.p); rr.sub = '成功率 ' + pct(rr.p);
    }
    const x = [];
    if (card.k === 'b') {
      if (B.terrain === 'sand' && r.items.thumper > 0 && !bt.used.thumper) x.push({ t: '◎ 插下重擊器，召來沙蟲', p: 2, item: 'thumper', sub: '必定成功 · 每場一次', w: '沙蟲從沙裡竄出，把敵陣整片吞了下去。' });
      if (r.items.atomics > 0) x.push({ t: '☢ 引爆家族原子彈', p: 2, item: 'atomics', sub: '必定成功 · 用後耗盡', w: '天空亮起第二個太陽。等煙塵散去，敵人已經不在了。', m: 'e-5' });
    }
    return { l, r: rr, x };
  }
  function battleHead(bt) {
    const pips = bt.deck.map((d, i) => `<i class="${i < bt.i ? (bt.wins[i] ? 'ok' : 'no') : i === bt.i ? 'cur' : ''}"></i>`).join('');
    return `<div class="bt-pips" aria-label="戰況 ${bt.pts} 勝 / 共 ${bt.deck.length} 張">${pips}</div>`;
  }
  function renderBattleCard(fresh) {
    const r = S.run, bt = r.cur.bt; if (!bt) return nextScene();
    if (bt.i >= bt.deck.length) return finishBattle();
    const B = J.BATTLES[bt.id], card = bt.deck[bt.i];
    const head = card.k === 'h' ? JC.HEROIC[card.who] : JC.BATTLE[bt.id][card.i];
    const title = card.k === 'h' ? J.COMPANIONS[card.who].n + '請戰' : head.n;
    const o = battleOpts(card);
    const mk = (s, d) => s && { t: s.t, sub: s.sub, m: s.m ? parseM(s.m) : null, fn: () => battleChoose(d) };
    if (fresh || !$('.bt-pips', app)) {
      show(`
        <div class="chap-bar"><span class="glyph-x">⚔</span><div class="ct"><b>${esc(B.name)}</b>${esc(B.en)}</div>${battleHead(bt)}</div>
        <div class="r-hud">${hudHTML()}</div>
        ${cardHTMLs({ art: true, cls: 'k-battle', who: card.k === 'h' ? card.who : PO() && PO().who('bt:' + bt.id),
          text: `${bt.i === 0 ? `<p class="narr bt-brief">${esc(B.brief)}</p>` : ''}<p class="narr">${esc(card.k === 'h' ? head.d : head.d)}</p>`,
          body: `<div class="c-place">戰況 ${bt.i + 1} / ${bt.deck.length}</div><h2>${esc(title)}</h2><div class="c-hint">← 滑動選擇戰術 →</div>` })}`, R ? R.b.era : 'muaddib', '#card');
      const spec = R ? (SCN()[R.b.id] || [])[Math.max(0, r.cur.si - 1)] : null;
      mountStage(spec, 'battle:' + bt.id, { play: false });
      if (MU()) { MU().setTension(B.era); MU().setTheme('battle'); }
      setActs({ l: mk(o.l, 'l'), r: mk(o.r, 'r'), x: o.x.map((s, i) => mk(s, 'x' + i)) }); bindSwipe();
      return;
    }
    cardOutcome({ who: card.k === 'h' ? card.who : PO() && PO().who('bt:' + bt.id), cls: 'k-battle', body: `<div class="c-place">戰況 ${bt.i + 1} / ${bt.deck.length}</div><h2>${esc(title)}</h2><div class="c-hint">← 滑動選擇戰術 →</div>`,
      text: `<p class="narr">${esc(head.d)}</p>`, acts: { l: mk(o.l, 'l'), r: mk(o.r, 'r'), x: o.x.map((s, i) => mk(s, 'x' + i)) } });
    const ph = $('.bt-pips', app); if (ph) ph.outerHTML = battleHead(bt);
  }
  function battleChoose(d) {
    const r = S.run, bt = r.cur.bt; if (!bt) return;
    const card = bt.deck[bt.i], o = battleOpts(card);
    const s = d === 'l' ? o.l : d === 'r' ? o.r : o.x[+d.slice(1)];
    if (!s) return;
    const roll = bt.rolls[bt.i];
    let ok = s.p >= 1 || roll < s.p, text, cls = 'gold';
    const out = [];
    if (s.item) { bt.used[s.item] = 1; if (s.item === 'atomics') { r.items.atomics--; unlock('atomics'); } else unlock('worm_feast'); }
    if (card.k === 'h' && s.hero) {
      const name = J.COMPANIONS[s.hero].n;
      if (ok) { text = name + '做到了——戰況一下子扭轉過來。'; bt.xp[s.hero] = (bt.xp[s.hero] || 0) + 2; }
      else if (r.items.shield > 0) { r.items.shield--; text = '敵人的刀鋒刺向' + name + '——護盾腰帶擋下了致命的一擊，也燒毀了。' + name + '撤了回來。'; cls = 'vision'; }
      else { text = name + '衝得太深，倒在了敵陣之中。'; cls = 'vision'; fall(s.hero, '戰死於' + J.BATTLES[bt.id].name + '。'); bt.fallen.push(s.hero); out.push({ t: '† ' + name + '陣亡', k: 'loss' }); }
    } else {
      const D = card.k === 'b' ? JC.BATTLE[bt.id][card.i] : null;
      if (!ok && r.items.carryall && !bt.used.carry) { bt.used.carry = 1; ok = true; text = '眼看就要失敗，吊運機從天而降，把局面硬是拉了回來。'; }
      else text = ok ? (s.w || '戰術奏效了。') : (D ? D.f : '這一步沒能成功。');
      if (!ok) cls = 'vision';
    }
    if (ok) bt.pts++;
    bt.wins[bt.i] = ok;
    if (s.m) applyM(parseM(s.m), out);
    bt.i++; save(); updateHud();
    if (ok) sfx.good(); else sfx.bad();
    const last = bt.i >= bt.deck.length;
    const go = r.over ? { t: overLabel(), fn: () => endRun(r.over) } : { t: last ? '清點戰果' : '下一張戰況', fn: () => renderBattleCard(false) };
    cardOutcome({ cls: ok ? 'k-gold' : 'k-vision', body: `<div class="c-res ${ok ? 'gold' : 'vision'}"><div class="c-place">「${esc(s.t.replace(/^[◎☢] /, ''))}」</div><h2>${ok ? '奏效' : '受挫'}</h2><div class="c-hint">戰況 ${bt.pts} 勝 / ${bt.i} 張</div></div>`,
      text: `<div class="res ${cls}"><div class="tag">${ok ? '戰術奏效' : '戰況受挫'}</div><p>${esc(text)}</p></div>`, gains: blocks(out), acts: { l: go, r: go } });
    const ph = $('.bt-pips', app); if (ph) ph.outerHTML = battleHead(bt);
  }
  function finishBattle() {
    const r = S.run, c = r.cur, bt = c.bt, B = J.BATTLES[bt.id], n = bt.deck.length, ratio = bt.pts / n;
    const stars = ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : ratio >= 0.4 ? 1 : 0, win = stars >= 1;
    const lines = [];
    let spice = stars;
    if (win && alive('chani')) { spice++; lines.push({ t: '荃妮的祝福：額外 +1 香料', k: 'spice' }); }
    lines.unshift({ t: '+' + spice + ' 香料', k: 'spice' });
    addSpice(spice);
    if (stars >= 3) {
      const pool = ['water', 'shield', 'snooper', 'stillsuit', 'atomics'].concat(['crysknife', 'carryall', 'thumper'].filter(k => !(r.items[k] > 0)));
      const loot = pool[Math.floor(Math.random() * pool.length)]; addItem(loot);
      lines.push({ t: '戰利品：' + J.ITEMS[loot].i + ' ' + J.ITEMS[loot].n, k: 'item' }); jlog('在' + B.name + '繳獲' + IN(loot) + '。', 'item');
    }
    const ups = [];
    aliveIds().forEach(id => giveXP(id, 1 + (win ? 1 : 0) + (bt.xp[id] || 0), ups));
    if (aliveIds().length) lines.push({ t: '同行的夥伴都累積了經驗', k: 'recruit' });
    ups.forEach(u => lines.push(u));
    applyM({ p: win ? 5 : -6 }, lines);
    r.score = (r.score || 0) + stars * 150;
    if (win) { S.won[bt.id] = true; unlock('first_win'); if (Object.keys(J.BATTLES).every(k => S.won[k])) unlock('all_battles'); }
    if (stars >= 3) unlock('three_star');
    r.battles[bt.id] = stars; c.battle = null; c.bt = null;
    jlog(B.name + '：' + (win ? '勝利' : '敗退') + '，' + stars + ' 星。', win ? 'good' : 'bad');
    save(); updateHud();
    const stars3 = [0, 1, 2].map(i => i < stars ? '★' : '☆').join('');
    const go = r.over ? { t: overLabel(), fn: () => endRun(r.over) } : { t: '繼續', fn: nextScene };
    cardOutcome({ cls: win ? 'k-gold' : 'k-vision', body: `<div class="c-res ${win ? 'gold' : 'death'}"><div class="c-place">${esc(B.name)}</div><h2>${win ? '勝利' : '敗退'}</h2><div class="bt-stars">${stars3}</div></div>`,
      text: `<div class="res ${win ? 'gold' : 'vision'}"><div class="tag">戰役結束 · 贏下 ${bt.pts} / ${n} 張戰況</div><p>${win ? '戰場上的煙塵慢慢散去。你贏了——歷史也鬆了一口氣。' : '你被迫撤退了。但真實的歷史仍然會往前走，只是少了你的功勞。'}</p></div>`,
      gains: blocks(lines), acts: { l: go, r: go } });
    if (MU()) MU().setTheme(R ? R.b.era : 'chronicle');
  }

  /* ---------------- 同伴劇情卡 ---------------- */
  function rollInterlude() {
    const r = S.run, c = r.cur; if (!c || c.interDone) return null;
    const ids = aliveIds().filter(id => JC.INTER[id]); if (!ids.length) return null;
    if (Math.random() > 0.45) return null;
    r.seenI = r.seenI || [];
    const opts = [];
    ids.forEach(id => JC.INTER[id].forEach((_, i) => { if (r.seenI.indexOf(id + ':' + i) < 0) opts.push({ who: id, i }); }));
    if (!opts.length) return null;
    return opts[Math.floor(Math.random() * opts.length)];
  }
  function renderInterlude() {
    const r = S.run, c = r.cur, it = c.inter, C = J.COMPANIONS[it.who], X = JC.INTER[it.who][it.i];
    const mk = (o, d) => {
      const why = o.cost && r.spice <= o.cost ? '香料不足' : '';
      const sub = [o.cost ? '−' + o.cost + ' 香料' : '', o.p ? '成功率 ' + Math.round(o.p * 100) + '%' : '', why].filter(Boolean).join(' · ');
      return { t: o.t, sub: esc(sub), m: o.fx && o.fx.m ? parseM(o.fx.m) : null, dis: !!why, why, fn: () => interChoose(d) };
    };
    show(`
      <div class="chap-bar"><button class="btn ghost small" data-act="leave" aria-label="離開這段記憶（進度會保留）">✕</button>${glyph(R.b.era)}<div class="ct"><b>${esc(R.b.title)}</b>同伴的時刻</div></div>
      <div class="r-hud">${hudHTML()}</div>
      ${cardHTMLs({ cls: 'k-comp', who: it.who, pc: C.c, stand: `<small>Lv${lvOf(r.party[it.who])}</small>`,
        text: `<span class="kicker">同伴的時刻 · ${esc(C.n)}</span><p class="narr">${esc(X.d)}</p>`,
        body: `<h2>${esc(X.n)}</h2><div class="c-hint">← 滑動選擇 →</div>` })}`, R.b.era, '#card');
    setActs({ l: mk(X.l, 'l'), r: mk(X.r, 'r') }); bindSwipe();
  }
  function interChoose(d) {
    const r = S.run, c = r.cur, it = c.inter; if (!it) return;
    const X = JC.INTER[it.who][it.i], o = d === 'l' ? X.l : X.r, out = [];
    if (o.cost) { if (r.spice <= o.cost) return; addSpice(-o.cost); out.push({ t: '−' + o.cost + ' 香料（剩 ' + r.spice + '）', k: 'loss' }); }
    let fx = o.fx, ok = true;
    if (o.p) { ok = Math.random() < o.p; fx = ok ? o.win : o.lose; }
    if (fx.cxp) giveXP(it.who, fx.cxp, out), out.push({ t: CN(it.who) + ' +' + fx.cxp + ' 經驗', k: 'recruit', c: J.COMPANIONS[it.who].c });
    applyFx(fx, out);
    if (fx.m) applyM(parseM(fx.m), out);
    r.seenI = r.seenI || []; r.seenI.push(it.who + ':' + it.i);
    c.inter = null; c.interDone = true; save(); updateHud();
    const go = r.over ? { t: overLabel(), fn: () => endRun(r.over) } : { t: '繼續', fn: nextScene };
    cardOutcome({ cls: ok ? 'k-gold' : 'k-vision', body: `<div class="c-res"><div class="c-place">${esc(CN(it.who))}</div><h2>${esc(X.n)}</h2><div class="c-hint">左右滑動 · 繼續</div></div>`,
      text: `<div class="res ${ok ? 'gold' : 'vision'}"><div class="tag">「${esc(o.t)}」</div><p>${esc(fx.r || '')}</p></div>`, gains: blocks(out), acts: { l: go, r: go } });
    sfx.tick();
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
    const kindName = { route: '路線結局', diverge: '分歧結局', death: '死亡結局', depleted: '旅程終結', meter: '勢力崩潰' }[E.kind];
    let tier = '', where = '', era = 'scatter';
    if (E.kind === 'route') {
      const tot = sum.canon + sum.wrong, ratio = tot ? sum.canon / tot : 0;
      tier = sum.perfect ? '★ 完美 · 你一步也沒有走錯' : ratio >= 0.85 ? '聖母 · 另一記憶在你身後安靜地排成一列' : ratio >= 0.65 ? '門泰特 · 推算大多正確，其餘交給了直覺' : '弗瑞曼戰士 · 你憑著本能，在沙漠裡走出了一條路';
      era = sum.id === 'peace' ? 'god' : sum.id === 'reconcile' ? 'legends' : 'muaddib';
    } else if (E.kind === 'diverge') era = TAG_ERA[E.tag];
    else if (E.kind === 'death' && sum.at) { const [bid, si] = sum.at.split(':'), b = byId(bid); if (b) { where = `死於《${b.title}》·「${b.scenes[+si].title}」`; era = b.era; } }
    else if (E.kind === 'depleted') era = 'god';
    else if (E.kind === 'meter') { era = { e: 'god', s: 'schools', p: 'muaddib', g: 'eve' }[E.meter]; where = J.METERS[E.meter].n + (E.hi ? '的力量膨脹到失控' : '的支持完全崩潰'); }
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
      ['depleted', '香料枯竭', '香料歸零的那一刻。'], ['meter', '勢力崩潰', '帝國、姊妹會、人民、公會——任何一股勢力歸零或滿格，你就完了。'], ['death', '死亡結局', '有些選擇會直接讓你死去。']];
    const ids = Object.keys(J.ENDINGS), got = ids.filter(k => S.endings[k]).length;
    const body = groups.map(([kind, name, blurb]) => {
      const list = ids.filter(k => J.ENDINGS[k].kind === kind).map(k => {
        const E = J.ENDINGS[k], g = S.endings[k];
        let hint = '';
        if (kind === 'route') hint = '路線：' + J.ROUTES.filter(rt => rt.ending === k).map(rt => rt.name).join('、');
        else if (kind === 'diverge') hint = '偏向「' + J.TAGS[E.tag].n + '」';
        else if (kind === 'death') { const b = byId(E.at.split(':')[0]); hint = '《' + (b ? b.title : '') + '》'; }
        else if (kind === 'meter') hint = J.METERS[E.meter].n + (E.hi ? '滿格' : '歸零');
        else hint = '香料歸零';
        const ea = kind === 'death' ? ERAS[byId(E.at.split(':')[0]).era].accent : kind === 'diverge' ? J.TAGS[E.tag].c : kind === 'meter' ? J.METERS[E.meter].c : '#f2c25a';
        return g ? `<div class="card end-card" style="--ea:${ea}"><h3>${esc(E.n)}${g.perfect ? ' ★' : ''}</h3><span class="en">${esc(E.e)}</span><p>${esc(E.p[0])}</p><div class="from">${esc(hint)} · 達成 ${g.n} 次</div></div>`
          : `<div class="card locked end-card" style="--ea:${ea}"><h3>？？？</h3><span class="en">&nbsp;</span><p>${esc(hint)}</p></div>`;
      }).join('');
      return `<section class="era"><div class="era-head"><div><h2>${name}</h2><span class="en">${blurb}</span></div></div><div class="cards">${list}</div></section>`;
    }).join('');
    show(`
      <div class="topbar"><button class="btn ghost" data-act="back">← 返回</button>${hudHTML()}</div>
      <header class="chron-head"><span class="kicker">結局與成就 · Endings & Feats</span><h1>${ids.length} 種結局</h1>
        <div class="progress" aria-hidden="true"><i style="width:${(got / ids.length * 100).toFixed(1)}%"></i></div>
        <div class="prog-label">已見證 ${got} / ${ids.length} 種結局 · 成就 ${EV.ACHIEVEMENTS.filter(a => S.ach[a.id]).length} / ${EV.ACHIEVEMENTS.length}</div></header>
      <section class="era"><div class="era-head"><div><h2>成就</h2><span class="en">旅程之外的挑戰</span></div></div>
        <div class="achs">${EV.ACHIEVEMENTS.map(a => `<div class="ach ${S.ach[a.id] ? 'on' : ''}"><b>${S.ach[a.id] ? '🏆' : '·'} ${esc(a.n)}</b><small>${esc(a.d)}</small></div>`).join('')}</div></section>
      ${body}`, 'scatter');
    theme('chronicle');
  }

  /* ---------------- 人物卡冊 ---------------- */
  const PEOPLE_GROUPS = [
    ['思考機器之戰', ['serena', 'xavier', 'vorian', 'erasmus', 'omnius', 'robot', 'soldier', 'norma', 'ishmael', 'iblis']],
    ['姊妹會與學院', ['raquella', 'gilbertus', 'valya', 'josef', 'emperor', 'navigator']],
    ['亞崔迪家族', ['leto', 'jessica', 'paul', 'duncan', 'gurney', 'thufir', 'rhombur', 'yueh', 'pardot', 'kynes']],
    ['沙丘', ['shaddam', 'irulan', 'mohiam', 'baron', 'stilgar', 'chani', 'jamis', 'fedaykin', 'fremen', 'elder']],
    ['救世主之後', ['alia', 'scytale', 'bronso', 'leto2', 'ghanima', 'siona', 'hwi']],
    ['大離散歸來', ['sheeana', 'teg', 'odrade', 'murbella', 'matre', 'paolo', 'tleilaxu', 'facedancer']],
    ['旅途中的人', ['smuggler', 'traveler', 'noble', 'ixian', 'deserter', 'swordmaster', 'sister', 'ancestor']]
  ];
  function renderPeople() {
    const P = PO(); if (!P) return renderTitle();
    const ids = Object.keys(P.CHARS), got = ids.filter(k => S.met[k]).length;
    const listed = new Set(PEOPLE_GROUPS.flatMap(g => g[1]));
    const groups = PEOPLE_GROUPS.map(g => [g[0], g[1].filter(id => P.CHARS[id])]);
    const extra = ids.filter(id => !listed.has(id)); if (extra.length) groups[groups.length - 1][1].push(...extra);
    const card = id => {
      const C = P.CHARS[id], m = !!S.met[id];
      return `<button class="pcard ${m ? '' : 'locked'}" ${m ? `data-act="person" data-id="${id}"` : 'disabled'} aria-label="${m ? esc(C.n) + '，' + esc(C.r) : '尚未遇見的人物'}">
        <span class="pc-art"><img src="${P.url(id, !m)}" alt=""></span><span class="pc-body"><b>${m ? esc(C.n) : '？？？'}</b><small>${m ? esc(C.r) : '尚未遇見'}</small></span></button>`;
    };
    show(`
      <div class="topbar"><button class="btn ghost" data-act="back">← 返回</button>${hudHTML()}</div>
      <header class="chron-head"><span class="kicker">人物卡冊 · Dramatis Personae</span><h1>你在記憶裡遇見的人</h1>
        <div class="progress" aria-hidden="true"><i style="width:${(got / ids.length * 100).toFixed(1)}%"></i></div>
        <div class="prog-label">已遇見 ${got} / ${ids.length} 位人物 · 卡片上出現過的人都會收進這裡，點一下看人物卡</div></header>
      ${groups.map(([t, l]) => `<section class="pgroup"><h3>${esc(t)}<small>${l.filter(id => S.met[id]).length} / ${l.length}</small></h3><div class="pcards">${l.map(card).join('')}</div></section>`).join('')}
      <div style="height:40px"></div>`, 'muaddib');
    theme('chronicle');
  }
  function openPerson(id) {
    const P = PO(), C = P && P.CHARS[id]; if (!C || !S.met[id]) return;
    const comp = J.COMPANIONS[id];
    openOverlay(`<div class="pc-big"><div class="pc-big-art"${comp ? ` style="--pc:${comp.c}"` : ''}><img src="${P.url(id)}" alt="${esc(C.n)}的立繪"></div>
      <div class="kicker">${esc(C.r)}${comp ? ' · 可招募的同伴' : ''}</div><h3 id="gTitle">${esc(C.n)}</h3><div class="en">${esc(C.e)}</div>
      <p class="g-desc">${esc(C.d)}</p>${comp && JC.HEROIC[id] ? `<p class="g-desc small">戰役中：${esc(JC.HEROIC[id].t)}${comp.pas ? '<br>旅程中：' + esc(comp.pas) : ''}</p>` : ''}
      <div class="g-actions"><button class="btn primary" data-g="close">收起卡片</button></div></div>`, 'person');
    G = { onAction: a => { if (a === 'close') closeOverlay(); }, onKey: (e, t) => { if (t === 'down' && e.key === 'Escape') { closeOverlay(); return true; } return false; } };
    setTimeout(() => { const b = ov.querySelector('[data-g="close"]'); if (b) b.focus(); }, 30);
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
        <p><b>戰役卡牌。</b>六個章節會展開戰役：每場是一疊戰況卡，每張左右兩個戰術，都標明成功率。同行的夥伴會插進「請戰卡」——交給他們成功率高，但失敗可能陣亡（護盾腰帶能擋一次）；家族原子彈與重擊器是必定成功的特殊選項，晶牙匕首提高夥伴的成功率，傭兵提高所有戰術的成功率。依贏下幾張戰況得到 0–3 星，每顆星換 1 香料，三星還有戰利品。</p>
        <p><b>同伴的劇情。</b>每部小說中途，可能依你隊伍裡的人觸發他們的個人劇情卡——鄧肯的劍術課、葛尼的巴利斯琴、哈瓦特的徹夜推算、荃妮藏在岩縫裡的水池……隊伍不同，遇到的劇情就不同。</p>
        <p><b>人物卡冊。</b>每張卡片都由一位人物登場——岔路口的當事人、旅途上的陌生人、戰場上的指揮官與請戰的夥伴。遇過的人會收進標題畫面的「人物卡冊」，點開能看他們的立繪與故事；還沒遇到的人只會留下剪影。</p>
        <p><b>金色連擊與預知。</b>連續選對會累積連擊，每 3 連擊得到一次「預知」，可以免費排除一個錯誤選項；選錯或死亡會讓連擊歸零。</p>
        <p><b>旅途事件與商隊。</b>每收錄一部小說，前往下一部的路上可能遇到隨機事件：沙暴、香料噴發、面舞者的禮物、公會領航員……每個選項都標明代價與成功率，有些會把歷史推向某種偏移。走私者商隊會定期出現，可以花香料買道具、雇傭兵、請人指導同伴——但香料也是你的命。</p>
        <p><b>同伴成長。</b>同伴從戰役、事件與個人劇情中累積經驗，最高 5 級；等級越高，請戰時越容易成功。</p>
        <p><b>分數與成就。</b>結局會依選擇、連擊、戰役星數與剩餘香料計分，並記錄各路線的最高分；另外有 ${EV.ACHIEVEMENTS.length} 個成就等你解鎖。</p>
        <p><b>四大勢力。</b>畫面上方有四個量表：帝國、姊妹會、人民、公會。你的每個選擇都會讓它們升降——拖曳卡片時，會變動的量表上方會出現小圓點，點越大變化越大。任何一股勢力歸零或滿格，你就會死去（身上有生命之水可以救一次）。真實的歷史不一定讓各方平衡，所以有時你得權衡：要選對，還是要活下去？走私者商隊可以花香料「平息風波」，讓最極端的勢力回穩。</p>
        <p><b>多重結局。</b>每次走錯都會讓歷史朝「機器、暴政、姊妹會、虛無、面舞者」其中之一偏移。走完路線時，若同一種偏移累積得太多，就會抵達那條分歧結局；否則抵達路線自己的結局，一步不錯就是完美結局。加上死亡、枯竭與勢力崩潰，共有 ${Object.keys(J.ENDINGS).length} 種結局。</p>
        <p><b>滑卡操作。</b>就像《王朝》（Reigns）：每個岔路口、每段旅途事件都是一張卡。把卡片往左或往右滑就是做出選擇，拖曳時卡片頂端會浮現那一邊的選項；選完後同一張卡會播放像素演出並翻出結果，再滑一次就繼續。電腦上也可以按 ← → 方向鍵（再按一次確認）、數字鍵 1 2，或直接點卡片下方的按鈕。進度會自動存在這台裝置的瀏覽器裡，也可以把遊戲安裝成 App 離線遊玩。</p>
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
    people: renderPeople,
    person: d => openPerson(d.id),
    back: () => (S.run ? renderMap() : renderTitle()),
    'codex-era': d => { codexEra = d.v; renderCodex(); },
    about: renderAbout,
    book: d => renderBook(d.id),
    enter: d => enterBook(d.id),
    opt: d => choose(+d.i),
    sw: d => runAct(d.d),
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
    const card = $('#card', app);
    if (card && ACTS && !ACTS.busy) {
      const k = e.key, ae = document.activeElement, onCtl = ae && ae !== card && /^(BUTTON|A|INPUT|TEXTAREA)$/.test(ae.tagName);
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); kbSwipe(-1); return; }
      if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); kbSwipe(1); return; }
      if ((k === 'Enter' || k === ' ') && kbDir && !onCtl) { e.preventDefault(); runAct(kbDir < 0 ? 'l' : 'r'); return; }
      if (k === 'Escape' && kbDir) { snapBack(); return; }
      if (k === '1') { runAct('l'); return; }
      if (k === '2') { runAct('r'); return; }
      if (/^[3-5]$/.test(k) && actOf('x' + (+k - 3))) { runAct('x' + (+k - 3)); return; }
    }
    if (R && !R.locked && (e.key === 'h' || e.key === 'H')) hint();
  });
  window.addEventListener('keyup', e => {
    if (!ov.hidden && G && G.onKey) { G.onKey(e, 'up'); return; }
    if (PS() && /^(ArrowLeft|ArrowRight|a|A|d|D)$/.test(e.key)) PS().input(0);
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
