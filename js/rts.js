/* 金色通道 · 即時戰略戰役引擎
   模擬（Sim）與畫面（View）分開：Sim 不碰 DOM，可在測試中單獨執行。 */
(function () {
  'use strict';
  const W = 288, H = 162, STEP = 1 / 30;

  /* ---------------- 陣營 ---------------- */
  const FAC = {
    human:     { n: '聯盟軍', melee: '步兵', ranged: '射手', heavy: '重裝兵', body: '#4f6f9e', trim: '#c8d8f0', skin: '#e8c4a0', beam: '#9ad8ff', hq: 'dome' },
    atreides:  { n: '亞崔迪軍', melee: '亞崔迪士兵', ranged: '雷射槍手', heavy: '劍術大師', body: '#3f7a4e', trim: '#d8e6a0', skin: '#e8c4a0', beam: '#ff6a5a', hq: 'gate' },
    fremen:    { n: '弗瑞曼人', melee: '戰士', ranged: '毛拉槍手', heavy: '死亡指令手', body: '#9c7c52', trim: '#4a90e8', skin: '#c89a70', beam: '#ffe08a', hq: 'cave', mod: { dmg: 1.15 }, harv: '採集車' },
    bg:        { n: '姊妹會', melee: '侍僧戰士', ranged: '聖母', heavy: '魅音姊妹', body: '#2c2434', trim: '#b9a3ea', skin: '#e8c4a0', beam: '#d8b8ff', hq: 'ship', mod: { dmg: 1.1 } },
    machine:   { n: '思考機器', melee: '戰鬥機器人', ranged: '哨兵機器人', body: '#a0a6b0', trim: '#5a6068', eye: '#ff3b3b', beam: '#ff3b3b', robot: 1, mod: { hp: 1.15 } },
    tleilax:   { n: '特雷拉克斯', melee: '面舞者', ranged: '衛兵', body: '#6a6a74', trim: '#d0d0c0', skin: '#b8b0a0', beam: '#9aff7a' },
    harkonnen: { n: '哈肯能軍', melee: '哈肯能士兵', ranged: '雷射槍手', body: '#28334a', trim: '#ff8a3a', skin: '#e0b090', beam: '#ff8a3a', mod: { hp: 0.95 } },
    sardaukar: { n: '薩督卡', melee: '薩督卡', ranged: '薩督卡射手', body: '#5a5a60', trim: '#d0362a', skin: '#d8b090', beam: '#ff5a3a', mod: { hp: 1.3, dmg: 1.15 } },
    matre:     { n: '尊母', melee: '尊母', ranged: '尊母射手', body: '#a8322a', trim: '#ffb43a', skin: '#f0c8a8', beam: '#ffb43a', mod: { spd: 1.25, dmg: 1.2, hp: 0.95 } }
  };
  const UT = {
    trooper:   { hp: 70, dmg: 7, rate: 0.8, rng: 7, spd: 19, cost: 60, bt: 4, r: 2.6 },
    gunner:    { hp: 46, dmg: 8, rate: 1.1, rng: 32, spd: 17, cost: 85, bt: 5, r: 2.6 },
    heavy:     { hp: 150, dmg: 13, rate: 0.9, rng: 7, spd: 15, cost: 140, bt: 7, r: 3.2 },
    harvester: { hp: 150, dmg: 0, rate: 1, rng: 0, spd: 12, cost: 120, bt: 6, r: 4.5 },
    melee:     { hp: 60, dmg: 7, rate: 0.9, rng: 7, spd: 18, r: 2.6 },
    ranged:    { hp: 42, dmg: 7, rate: 1.2, rng: 30, spd: 16, r: 2.6 },
    eharv:     { hp: 700, dmg: 0, rate: 1, rng: 0, spd: 9, r: 5 }
  };
  const BT = {
    hq:       { hp: 1200, w: 20, h: 16, dmg: 8, rng: 36, rate: 1.0 },
    tower:    { hp: 460, w: 9, h: 14, dmg: 10, rng: 40, rate: 1.2 },
    barracks: { hp: 720, w: 18, h: 14, spawn: 13 },
    core:     { hp: 1300, w: 24, h: 20, dmg: 12, rng: 42, rate: 1.4 },
    refinery: { hp: 900, w: 20, h: 14 }
  };
  const POP = 28, FOE_CAP = 28;

  function rngf(seed) { let s = (seed >>> 0) || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
  const d2 = (a, b) => { const dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); };
  // 單位到目標（建築取矩形邊緣）的距離
  function edist(u, e) {
    if (!e.b) return Math.max(0, d2(u, e) - (e.r || 0));
    const dx = Math.max(Math.abs(u.x - e.x) - e.w / 2, 0), dy = Math.max(Math.abs(u.y - e.y) - e.h / 2, 0);
    return Math.sqrt(dx * dx + dy * dy);
  }

  /* ================= 模擬 ================= */
  class Sim {
    constructor(spec, ctx) {
      this.spec = spec; this.ctx = ctx || {}; this.R = rngf(this.ctx.seed || (Date.now() & 0xffffff));
      const C = (window.JOURNEY && window.JOURNEY.COMPANIONS) || {};
      this.C = C;
      this.t = 0; this.E = []; this.fx = []; this.id = 1; this.events = [];
      this.res = spec.res.start; this.resAcc = 0; this.collected = 0; this.lost = 0; this.killed = 0;
      this.items = Object.assign({}, this.ctx.items || {}); this.used = {};
      this.over = null; this.thumperUsed = false; this.slowT = 0;
      this.fallen = []; this.recruited = []; this.heroIds = [];
      this.fields = (spec.fields || []).map(([x, y]) => ({ x, y, amt: 400, max: 400 }));
      this.rocks = spec.rocks || [];
      this.sand = spec.terrain === 'sand';
      this.youF = FAC[spec.you] || FAC.human; this.foeF = FAC[spec.foe] || FAC.machine;
      this.queue = []; this.qt = 0; this.rally = { x: spec.hq.x + 22, y: spec.hq.y };
      this.wave = 0; this.nextWave = spec.waves ? spec.waves.first : 1e9;
      this.nextWorm = spec.worms ? spec.worms.first : 1e9; this.ws = [];
      this.eharvKilled = 0; this.forceMove = false; this.heroKills = {}; this.wormKills = 0;
      this.hq = this.addB('hq', 0, spec.hq.x, spec.hq.y, spec.hq.n);
      (spec.foeB || []).forEach(([k, x, y, n]) => this.addB(k, 1, x, y, n));
      (spec.start || []).forEach(([k, x, y]) => this.addU(k, 0, x, y));
      for (let i = 0; i < (this.ctx.merc || 0); i++) this.addU('trooper', 0, spec.hq.x + 16 + (i % 3) * 6, spec.hq.y + 14 + Math.floor(i / 3) * 6);
      (this.ctx.heroes || []).forEach((h, i) => this.addHero(h, spec.hq.x + 24 + (i % 2) * 8, spec.hq.y - 10 + i * 7));
      (spec.garrison || []).forEach(([k, x, y]) => { const u = this.addU(k, 1, x, y); u.post = { x, y }; });
      // 英雄越多，敵軍越強：每位出戰英雄讓敵方建築更堅固，並多一名守軍
      const LV = this.ctx.levels || {}, nh = (this.ctx.heroes || []).length, nw = (this.ctx.heroes || []).reduce((a, h) => a + 1 + 0.25 * ((LV[h] || 1) - 1), 0);
      if (nh && spec.type !== 'defend') {
        this.E.forEach(e => { if (e.b && e.team === 1) { e.hp = e.max = Math.round(e.max * (1 + 0.08 * nw)); } });
        const tg = this.E.filter(e => e.b && e.team === 1);
        for (let i = 0; i < Math.round(nw) && tg.length; i++) { const b = tg[i % tg.length]; const u = this.addU(i % 2 ? 'ranged' : 'melee', 1, b.x - b.w / 2 - 8, b.y - 8 + (i % 3) * 8); u.post = { x: u.x, y: u.y }; }
        if (spec.eharv) this.E.forEach(e => { if (e.kind === 'eharv') { e.hp = e.max = Math.round(e.max * (1 + 0.1 * nh)); } });
      }
      if (nh && spec.type === 'defend') this.waveBoost = nh;
      if (spec.eharv) {
        const ref = this.E.find(e => e.b && e.kind === 'refinery') || { x: 250, y: 40 };
        for (let i = 0; i < spec.eharv; i++) { const u = this.addU('eharv', 1, ref.x - 8 - i * 12, ref.y + 16 + i * 10); u.st = 'go'; u.wait = i * 2; }
      }
      if (spec.rescue) {
        const taken = this.ctx.taken || [];
        const who = spec.rescue.who.find(w => C[w] && taken.indexOf(w) < 0 && (this.ctx.heroes || []).indexOf(w) < 0);
        this.E.push({ id: this.id++, kind: who ? 'captive' : 'cache', team: 2, x: spec.rescue.x, y: spec.rescue.y, r: 3, hp: 1, max: 1, who, anim: 0 });
      }
      this.heroIds = (this.ctx.heroes || []).slice();
    }
    addB(kind, team, x, y, name) {
      const B = BT[kind];
      const e = { id: this.id++, b: 1, kind, team, x, y, w: B.w, h: B.h, hp: B.hp, max: B.hp, dmg: B.dmg || 0, rng: B.rng || 0, rate: B.rate || 1, cd: 1, name: name || '', sp: B.spawn || 0, alt: 0, hitT: 0 };
      if (kind === 'hq' && this.spec.type === 'defend') { e.hp = e.max = 1000; e.dmg = 9; e.rng = 38; }
      this.E.push(e); return e;
    }
    addU(kind, team, x, y) {
      const F = team === 0 ? this.youF : this.foeF, M = F.mod || {}, U = UT[kind];
      const harv = kind === 'harvester' || kind === 'eharv';
      const u = { id: this.id++, kind, team, x, y, hp: U.hp * (harv ? 1 : (M.hp || 1)), dmg: U.dmg * (M.dmg || 1), rate: U.rate, rng: U.rng,
        spd: U.spd * (harv ? 1 : (M.spd || 1)), r: U.r, cd: this.R() * 0.6, ord: null, tgt: null, f: team === 0 ? 1 : -1, anim: this.R() * 4, fac: F, hitT: 0, stun: 0 };
      u.max = u.hp;
      if (kind === 'harvester') { u.cargo = 0; u.st = 'seek'; }
      if (kind === 'eharv') { u.cargo = 0; }
      this.E.push(u); return u;
    }
    addHero(hid, x, y) {
      const c = this.C[hid]; if (!c) return null;
      const lv = (this.ctx.levels && this.ctx.levels[hid]) || 1, hm = 1 + 0.12 * (lv - 1), dm = 1 + 0.1 * (lv - 1);
      const u = { id: this.id++, kind: 'hero', hid, lv, cdm: 1 - 0.06 * (lv - 1), team: 0, x, y, hp: c.hp * 0.75 * hm, max: c.hp * 0.75 * hm, dmg: c.dmg * 0.55 * dm, rate: 0.85, rng: c.rng, spd: c.spd, r: 3,
        cd: 0, ord: null, tgt: null, f: 1, anim: 0, fac: this.youF, col: c.c, acd: c.ab.cd * 0.4, abk: c.ab.k, hitT: 0, stun: 0, name: c.n };
      this.E.push(u); return u;
    }
    msg(text, kind) { this.events.push({ t: 'msg', text, kind: kind || '' }); }
    sound(k) { this.events.push({ t: 'sfx', k }); }
    units(team) { return this.E.filter(e => !e.b && !e.dead && e.team === team); }
    heroes() { return this.E.filter(e => e.kind === 'hero' && !e.dead); }
    onRock(p) { return this.rocks.some(([x, y, w, h]) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h); }
    foeCount() { let n = 0; for (const e of this.E) if (!e.dead && !e.b && e.team === 1 && e.kind !== 'eharv') n++; return n; }
    popCount() { let n = 0; for (const e of this.E) if (!e.dead && !e.b && e.team === 0 && e.kind !== 'hero') n++; return n + this.queue.length; }
    canTrain(k) { const U = UT[k]; if (!U || !U.cost) return false; if (k === 'harvester' && !this.fields.length) return false; return this.res >= U.cost && this.popCount() < POP && !this.over; }
    train(k) { if (!this.canTrain(k)) return false; this.res -= UT[k].cost; this.queue.push(k); this.sound('tick'); return true; }

    /* ---------- 指令 ---------- */
    pick(x, y, pred, tol) {
      let best = null, bd = tol || 7;
      for (const e of this.E) {
        if (e.dead || (pred && !pred(e))) continue;
        let d;
        if (e.b) d = (Math.abs(x - e.x) <= e.w / 2 + 2 && Math.abs(y - e.y) <= e.h / 2 + 2) ? 0 : 99;
        else d = Math.hypot(x - e.x, y - (e.y - 3));
        if (d < bd) { bd = d; best = e; }
      }
      return best;
    }
    boxPick(x0, y0, x1, y1) {
      const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1);
      const inb = this.E.filter(e => !e.dead && !e.b && e.team === 0 && e.x >= a - 2 && e.x <= b + 2 && e.y - 3 >= c - 3 && e.y - 3 <= d + 3);
      const army = inb.filter(e => e.kind !== 'harvester');
      return army.length ? army : inb;
    }
    fieldAt(x, y) { return this.fields.find(f => f.amt > 0 && Math.hypot(f.x - x, f.y - y) < 11) || null; }
    cmdGround(sel, x, y) {
      const list = sel.filter(u => !u.dead); if (!list.length) return;
      const fld = this.fieldAt(x, y);
      let i = 0;
      list.forEach(u => {
        if (u.kind === 'harvester') { if (fld) { u.pin = fld; u.st = 'seek'; u.ord = null; } else { u.ord = { t: 'move', x, y }; u.st = 'manual'; } return; }
        const k = i++, ring = Math.floor(Math.sqrt(k)), ang = k * 2.39996;
        const ox = k ? Math.cos(ang) * (4 + ring * 5) : 0, oy = k ? Math.sin(ang) * (3 + ring * 4) : 0;
        u.ord = { t: 'move', x: clamp(x + ox, 3, W - 3), y: clamp(y + oy, 10, H - 3), am: !this.forceMove }; u.tgt = null; u.forced = false;
      });
      this.fx.push({ k: 'mark', x, y, t: 0, d: 0.5, c: this.forceMove ? '#9ad8ff' : '#ffe08a' });
    }
    cmdAttack(sel, tgt) {
      sel.filter(u => !u.dead && u.kind !== 'harvester').forEach(u => { u.ord = { t: 'atk' }; u.tgt = tgt; u.forced = true; });
      this.fx.push({ k: 'mark', x: tgt.x, y: tgt.y - (tgt.b ? 0 : 3), t: 0, d: 0.5, c: '#ff5a4a' });
    }
    ability(u) {
      if (!u || u.dead || u.kind !== 'hero' || u.acd > 0 || u.stun > 0 || this.over) return false;
      const c = this.C[u.hid]; u.acd = c.ab.cd * (u.cdm || 1); const k = c.ab.k;
      const foes = this.E.filter(e => !e.dead && !e.b && e.team === 1);
      const allies = this.E.filter(e => !e.dead && !e.b && e.team === 0);
      const near = (list, r) => list.filter(e => d2(u, e) <= r);
      if (k === 'spin') { near(foes, 17).forEach(e => this.damage(e, 48, u)); this.ring(u.x, u.y - 3, 17, u.col); this.sound('hit'); }
      else if (k === 'song') { near(allies, 46).forEach(e => { e.song = 8; }); this.ring(u.x, u.y - 3, 46, '#ffe08a'); this.sound('chime'); }
      else if (k === 'rally') { near(allies, 46).forEach(e => { e.armor = 8; }); this.ring(u.x, u.y - 3, 46, '#9ad8ff'); this.sound('shimmer'); }
      else if (k === 'volley') { near(foes, 54).forEach(e => { this.damage(e, 30, u); this.fx.push({ k: 'beam', x: u.x, y: u.y - 5, x2: e.x, y2: e.y - 3, c: '#9ad8ff', t: 0, d: 0.25 }); }); this.sound('zap'); }
      else if (k === 'slow') { this.slowT = 6; this.ring(u.x, u.y - 3, 120, '#c8b6ff'); this.sound('choir'); }
      else if (k === 'bloom') {
        if (this.sand) { this.fields.push({ x: u.x + 8, y: u.y, amt: 320, max: 320 }); this.burst(u.x + 8, u.y, 22, ['#ff9a4a', '#e8743a', '#ffd08a']); }
        else { this.res += 120; }
        this.sound('crackle');
      }
      else if (k === 'voice') { near(foes, 38).forEach(e => { e.stun = 3; }); this.ring(u.x, u.y - 3, 38, '#d8b8ff'); this.sound('choir'); }
      else if (k === 'summon') { for (let i = 0; i < 3; i++) { const s = this.addU('trooper', 0, u.x - 6 + i * 6, u.y + 6); s.tgt = null; } this.burst(u.x, u.y + 4, 14, ['#e0b475', '#c99a5e']); this.sound('whoosh'); }
      else if (k === 'heal') { near(allies, 46).forEach(e => { e.hp = Math.min(e.max, e.hp + 60); }); this.ring(u.x, u.y - 3, 46, '#7affb0'); this.sound('twinkle'); }
      else if (k === 'speed') { u.fast = 4; this.ring(u.x, u.y - 3, 14, '#86a2f5'); this.sound('whoosh'); }
      else if (k === 'kick') {
        const t = near(foes, 34).sort((a, b) => b.hp - a.hp)[0];
        if (t) { this.damage(t, 90, u); t.stun = 2; u.x = t.x - 4 * Math.sign(t.x - u.x || 1); u.y = t.y; this.burst(t.x, t.y - 3, 10, ['#ffb43a', '#ffffff']); }
        else u.acd = 1;
        this.sound('hit');
      }
      return true;
    }
    useItem(k, x, y) {
      if (this.over) return false;
      if (k === 'thumper') {
        if (!this.items.thumper || this.thumperUsed || !this.sand) return false;
        this.thumperUsed = true; this.ws.push({ x, y, t: 4.5, r: 19, kind: 'thumper' });
        this.msg('重擊器開始敲打沙地……蟲來了！', 'warn'); this.sound('thump'); return true;
      }
      if (k === 'atomics') {
        if (!(this.items.atomics > 0)) return false;
        this.items.atomics--; this.used.atomics = (this.used.atomics || 0) + 1;
        this.fx.push({ k: 'nuke', x, y, t: 0, d: 1.6 });
        this.pendingNuke = { x, y, t: 0.5 };
        this.msg('家族原子彈引爆了。', 'warn'); return true;
      }
      return false;
    }

    /* ---------- 戰鬥 ---------- */
    damage(e, d, src) {
      if (e.dead || e.inv) return;
      if (e.kind === 'hero') { if (e.fast > 0) return; if (this.items.shield) d *= 0.7; }
      if (e.armor > 0) d *= 0.5;
      e.hp -= d; e.hitT = 0.25;
      if (src && !e.b && !e.tgt && !(e.ord && e.ord.t === 'move' && !e.ord.am) && src.team !== e.team && !src.dead) e.tgt = src;
      if (e.hp <= 0) this.kill(e, '', src);
    }
    kill(e, cause, src) {
      if (e.dead) return; e.dead = true; e.hp = 0;
      if (e.team === 1 && !e.b) { if (src && src.kind === 'hero') this.heroKills[src.hid] = (this.heroKills[src.hid] || 0) + 1; if (cause === 'worm') this.wormKills++; }
      if (e.b) {
        this.burst(e.x, e.y, 34, ['#ff6a1a', '#ffb43a', '#fff0a0', '#5a5a5a']); this.fx.push({ k: 'boom', x: e.x, y: e.y, t: 0, d: 0.8, r: e.w * 0.8 });
        this.sound('boom');
        if (e.team === 1) this.msg((e.name || ({ tower: '防禦塔', barracks: '營房', core: '主建築', refinery: '精煉站' })[e.kind] || '建築') + '被摧毀了！', 'good');
        else this.msg(e.name + '被摧毀了！', 'bad');
        return;
      }
      this.burst(e.x, e.y - 3, e.kind === 'hero' ? 18 : 8, e.fac && e.fac.robot ? ['#c8ccd4', '#ff3b3b', '#6a6e76'] : ['#c8362a', '#8a2a20', e.fac ? e.fac.body : '#888']);
      this.fx.push({ k: 'corpse', x: e.x, y: e.y, t: 0, d: 6, c: e.fac ? e.fac.body : '#555' });
      if (e.team === 0) {
        if (e.kind === 'hero') { this.fallen.push(e.hid); this.msg(e.name + (cause === 'worm' ? '被沙蟲吞噬了。' : '陣亡了。'), 'bad'); this.sound('bad'); }
        else { this.lost++; if (e.kind === 'harvester' && cause === 'worm') this.msg('採集車被沙蟲吞掉了！', 'bad'); }
      } else if (e.team === 1) {
        this.killed++;
        if (e.kind === 'eharv') { this.eharvKilled++; this.msg(`哈肯能採集車被摧毀（${this.eharvKilled}/${this.spec.need}）`, 'good'); this.sound('boom'); }
      }
    }
    hit(u, t) {
      let dmg = u.dmg;
      if (u.song > 0) dmg *= 2;
      if (u.kind === 'hero' && this.items.crysknife) dmg *= 1.3;
      if (u.team === 1 && this.slowT > 0) dmg *= 0.8;
      const ranged = u.rng > 12;
      if (ranged) this.fx.push({ k: 'beam', x: u.x + u.f * 2, y: u.y - 5, x2: t.x, y2: t.y - (t.b ? 0 : 3), c: u.kind === 'hero' ? u.col : u.fac.beam, t: 0, d: 0.12 });
      else this.fx.push({ k: 'spark', x: (u.x + t.x) / 2, y: (u.y + t.y) / 2 - 4, t: 0, d: 0.15, c: '#ffffff' });
      this.damage(t, dmg, u);
      if (u.fast > 0) this.E.forEach(e => { if (e !== t && !e.dead && !e.b && e.team === 1 && d2(e, t) < 12) this.damage(e, dmg * 0.6, u); });
      if (this.R() < (ranged ? 0.25 : 0.35)) this.sound(ranged ? 'zap' : 'clank');
    }
    acquire(u, range) {
      let best = null, bd = range;
      for (const e of this.E) {
        if (e.dead || e.team === u.team || e.team === 2) continue;
        if (e.kind === 'eharv' && u.team === 0 && this.spec.type !== 'raid') continue;
        const d = edist(u, e) + (e.b ? 10 : 0);
        if (d < bd) { bd = d; best = e; }
      }
      return best;
    }
    moveTo(u, x, y, dt) {
      const dx = x - u.x, dy = y - u.y, d = Math.hypot(dx, dy);
      if (d < 0.5) return true;
      let sp = u.spd * dt;
      if (u.team === 1 && this.slowT > 0) sp *= 0.45;
      if (u.fast > 0) sp *= 2.2;
      if (this.spec.storm && !u.b) sp *= 0.92;
      if (d <= sp) { u.x = x; u.y = y; return true; }
      u.x += dx / d * sp; u.y += dy / d * sp; if (Math.abs(dx) > 0.3) u.f = dx > 0 ? 1 : -1; u.anim += dt * 6;
      return false;
    }
    combat(u, dt) {
      if (u.tgt && u.tgt.dead) { u.tgt = null; if (u.ord && u.ord.t === 'atk') u.ord = null; u.forced = false; }
      const o = u.ord;
      if (o && o.t === 'move' && !o.am) { if (this.moveTo(u, o.x, o.y, dt)) u.ord = null; return; }
      if (!u.forced) {
        u.rt = (u.rt || 0) - dt;
        if (!u.tgt || u.rt <= 0) {
          u.rt = 0.5 + this.R() * 0.3;
          const range = u.post ? 46 : (u.team === 1 && !u.post ? 44 : 40);
          const n = this.acquire(u, range);
          if (n && (!u.tgt || edist(u, n) + 4 < edist(u, u.tgt))) u.tgt = n;
          if (u.tgt && edist(u, u.tgt) > range + 18) u.tgt = null;
        }
      }
      if (u.post && d2(u, u.post) > 74) { u.tgt = null; }
      const t = u.tgt;
      if (t) {
        const d = edist(u, t);
        if (d <= u.rng + 1) {
          if (Math.abs(t.x - u.x) > 0.5) u.f = t.x > u.x ? 1 : -1;
          if (u.cd <= 0) { this.hit(u, t); u.cd = u.rate * (u.team === 1 && this.slowT > 0 ? 1.7 : 1) * (0.9 + this.R() * 0.2); }
        } else this.moveTo(u, t.x, t.y + (t.b ? 0 : 0), dt);
        return;
      }
      if (o && o.t === 'move') { if (this.moveTo(u, o.x, o.y, dt)) u.ord = null; return; }
      if (u.team === 1) {
        if (u.post) { if (d2(u, u.post) > 3) this.moveTo(u, u.post.x, u.post.y, dt); return; }
        const goal = this.hq.dead ? null : this.hq;
        if (goal) this.moveTo(u, goal.x + 8, goal.y + (u.id % 5 - 2) * 3, dt);
      }
    }
    harvester(u, dt) {
      if (u.ord && u.ord.t === 'move') { if (this.moveTo(u, u.ord.x, u.ord.y, dt)) { u.ord = null; u.st = 'seek'; } return; }
      if (u.st === 'seek' || u.st === 'manual') {
        let f = u.pin && u.pin.amt > 0 ? u.pin : null;
        if (!f) { let bd = 1e9; this.fields.forEach(x => { if (x.amt > 0) { const d = Math.hypot(x.x - u.x, x.y - u.y); if (d < bd) { bd = d; f = x; } } }); }
        if (!f) { if (u.cargo > 0) u.st = 'ret'; return; }
        u.pin = f; u.st = 'seek';
        if (this.moveTo(u, f.x, f.y, dt)) u.st = 'mine';
      } else if (u.st === 'mine') {
        const f = u.pin; if (!f || f.amt <= 0) { u.st = u.cargo > 30 ? 'ret' : 'seek'; u.pin = null; return; }
        const g = Math.min(24 * dt, f.amt); f.amt -= g; u.cargo += g; u.anim += dt * 3;
        if (u.cargo >= 100) u.st = 'ret';
      } else if (u.st === 'ret') {
        if (this.hq.dead) return;
        if (edist(u, this.hq) < 3 || this.moveTo(u, this.hq.x + this.hq.w / 2 + 2, this.hq.y + 4, dt)) {
          this.res += u.cargo; this.collected += u.cargo; if (u.cargo > 0) this.fx.push({ k: 'pop', x: this.hq.x, y: this.hq.y - 10, t: 0, d: 0.8, v: '+' + Math.round(u.cargo) });
          u.cargo = 0; u.st = 'seek'; this.sound('tick');
        }
      }
    }
    eharvester(u, dt) {
      const ref = this.E.find(e => e.b && e.kind === 'refinery' && !e.dead);
      if (u.wait > 0) { u.wait -= dt; return; }
      if (u.st === 'go') {
        if (!u.pin || u.pin.amt <= 0) { const opts = this.fields.filter(f => f.amt > 0); u.pin = opts.length ? opts[Math.floor(this.R() * opts.length)] : null; }
        if (!u.pin) return;
        if (this.moveTo(u, u.pin.x + 3, u.pin.y + 2, dt)) { u.st = 'mine'; u.wait = 0; u.mt = 6; }
      } else if (u.st === 'mine') {
        u.mt -= dt; u.anim += dt * 3; const g = Math.min(14 * dt, u.pin ? u.pin.amt : 0); if (u.pin) u.pin.amt -= g; u.cargo += g;
        if (u.mt <= 0) u.st = ref ? 'ret' : 'go';
      } else if (u.st === 'ret') {
        if (!ref) { u.st = 'go'; return; }
        if (this.moveTo(u, ref.x - ref.w / 2 - 3, ref.y + 6, dt)) { u.cargo = 0; u.st = 'go'; u.pin = null; u.wait = 1.5; }
      }
    }
    spawnWave() {
      const W0 = this.spec.waves; this.wave++;
      const n = Math.min(W0.cap + (this.waveBoost || 0), W0.start + (this.wave - 1) * W0.grow + (this.waveBoost && this.wave > 1 ? 1 : 0));
      const from = W0.from[(this.wave - 1) % W0.from.length];
      for (let i = 0; i < n; i++) {
        if (this.foeCount() >= FOE_CAP) break;
        const kind = W0.mix[i % W0.mix.length];
        let x, y;
        if (from === 'r') { x = W + 4 + this.R() * 8; y = 34 + this.R() * 96; }
        else if (from === 'tr') { x = 190 + this.R() * 90; y = -4 - this.R() * 6; }
        else if (from === 'br') { x = 190 + this.R() * 90; y = H + 4 + this.R() * 6; }
        else if (from === 't') { x = 90 + this.R() * 120; y = -6; }
        else { x = 90 + this.R() * 120; y = H + 6; }
        this.addU(kind, 1, x, y);
      }
      if (this.wave === 1) this.msg(this.foeF.n + '來襲！', 'warn'); else if (this.wave % 3 === 0) this.msg('又一波' + this.foeF.n + '逼近。', 'warn');
      this.sound('rumble');
    }
    wormTick(dt) {
      const S = this.spec;
      if (S.worms && this.t >= this.nextWorm) {
        this.nextWorm = this.t + S.worms.every * (0.8 + this.R() * 0.4);
        const cand = this.E.filter(e => !e.dead && !e.b && e.team !== 2 && !this.onRock(e) && (!S.worms.ally || e.team === 1));
        if (cand.length) {
          let tot = 0; const w = cand.map(e => { const v = (e.kind === 'harvester' || e.kind === 'eharv') ? 4 : 1; tot += v; return v; });
          let r = this.R() * tot, k = 0; while (r > w[k]) { r -= w[k]; k++; }
          const t = cand[Math.min(k, cand.length - 1)];
          this.ws.push({ x: t.x, y: t.y, t: 3.4, r: 12, kind: S.worms.ally ? 'ally' : 'wild', follow: t });
          this.msg(S.worms.ally ? '沙蟲騎士衝向敵陣！' : (t.team === 0 ? '蟲跡！快離開沙地！' : '蟲跡出現在敵軍附近。'), S.worms.ally || t.team === 1 ? 'good' : 'warn');
          this.sound('rumble');
        }
      }
      for (const w of this.ws) {
        w.t -= dt;
        if (w.follow && !w.follow.dead && w.t > 1.2) { const dx = w.follow.x - w.x, dy = w.follow.y - w.y, d = Math.hypot(dx, dy); if (d > 0.5) { const s = Math.min(d, 9 * dt); w.x += dx / d * s; w.y += dy / d * s; } }
        if (w.t <= 0 && !w.done) {
          w.done = true;
          this.fx.push({ k: 'worm', x: w.x, y: w.y, t: 0, d: 1.6, r: w.r });
          this.burst(w.x, w.y, 30, ['#e0b475', '#c99a5e', '#f5d79a']);
          this.sound('boom');
          this.E.forEach(e => {
            if (e.dead || e.b || e.team === 2 || d2(e, w) > w.r || this.onRock(e)) return;
            if (w.kind === 'ally' && e.team === 0) return;
            if (e.kind === 'harvester' && this.items.carryall) { e.x = this.hq.x + 14; e.y = this.hq.y + 10; e.st = 'seek'; this.msg('吊運機及時把採集車吊走了！', 'good'); return; }
            this.kill(e, 'worm');
          });
          if (w.kind === 'thumper') this.nextWorm = Math.max(this.nextWorm, this.t + 8);
        }
      }
      this.ws = this.ws.filter(w => !w.done);
    }
    separate() {
      const U = this.E.filter(e => !e.dead && !e.b);
      for (let i = 0; i < U.length; i++) {
        const a = U[i];
        for (let j = i + 1; j < U.length; j++) {
          const b = U[j], dx = b.x - a.x, dy = b.y - a.y, rr = (a.r + b.r) * 0.85;
          if (Math.abs(dx) > rr || Math.abs(dy) > rr) continue;
          const d = Math.hypot(dx, dy) || 0.01; if (d >= rr) continue;
          const p = (rr - d) / 2, nx = dx / d, ny = dy / d;
          const wa = a.kind === 'eharv' || a.kind === 'harvester' ? 0.3 : 1, wb = b.kind === 'eharv' || b.kind === 'harvester' ? 0.3 : 1;
          a.x -= nx * p * wa; a.y -= ny * p * wa; b.x += nx * p * wb; b.y += ny * p * wb;
        }
        for (const B of this.E) {
          if (!B.b || B.dead) continue;
          const hw = B.w / 2 + a.r * 0.6, hh = B.h / 2 + a.r * 0.6, dx = a.x - B.x, dy = a.y - B.y;
          if (Math.abs(dx) < hw && Math.abs(dy) < hh) {
            const px = hw - Math.abs(dx), py = hh - Math.abs(dy);
            if (px < py) a.x += (dx >= 0 ? 1 : -1) * px; else a.y += (dy >= 0 ? 1 : -1) * py;
          }
        }
        if (a.team === 0 || (a.x > 0 && a.x < W && a.y > 0 && a.y < H)) { a.x = clamp(a.x, 2, W - 2); a.y = clamp(a.y, 8, H - 2); }
      }
    }
    ring(x, y, r, c) { this.fx.push({ k: 'ring', x, y, r, c, t: 0, d: 0.6 }); }
    burst(x, y, n, cols) { for (let i = 0; i < n; i++) { const a = this.R() * 6.283, s = 10 + this.R() * 40; this.fx.push({ k: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 18, c: cols[i % cols.length], t: 0, d: 0.4 + this.R() * 0.5 }); } }

    step(dt) {
      if (this.over) { this.fxStep(dt); return; }
      this.t += dt;
      const S = this.spec;
      if (this.slowT > 0) this.slowT -= dt;
      // 生產
      if (this.queue.length && !this.hq.dead) {
        this.qt += dt;
        if (this.qt >= UT[this.queue[0]].bt) {
          const k = this.queue.shift(); this.qt = 0;
          const u = this.addU(k, 0, this.hq.x + this.hq.w / 2 + 3, this.hq.y + (this.R() * 10 - 5));
          if (k !== 'harvester') u.ord = { t: 'move', x: this.rally.x + this.R() * 8 - 4, y: this.rally.y + this.R() * 14 - 7, am: true };
        }
      }
      // 收入
      this.resAcc += S.res.income * dt; if (this.resAcc >= 1) { const g = Math.floor(this.resAcc); this.res += g; this.resAcc -= g; }
      // 敵軍波次與營房
      if (this.t >= this.nextWave) { this.spawnWave(); this.nextWave += S.waves.every; }
      for (const b of this.E) {
        if (!b.b || b.dead) continue;
        if (b.sp && b.team === 1) {
          b.sp -= dt;
          if (b.sp <= 0) {
            b.sp = BT.barracks.spawn;
            const mine = this.E.filter(e => !e.dead && e.home === b.id).length;
            if (mine < 5 && this.foeCount() < FOE_CAP - 4) {
              b.alt ^= 1; const u = this.addU(b.alt ? 'melee' : 'ranged', 1, b.x - b.w / 2 - 3, b.y + 4);
              u.home = b.id; u.post = { x: b.x - b.w / 2 - 6 - this.R() * 14, y: b.y - 10 + this.R() * 20 };
            }
          }
        }
        if (b.dmg) {
          b.cd -= dt;
          if (b.cd <= 0) {
            let best = null, bd = b.rng;
            for (const e of this.E) { if (e.dead || e.b || e.team === b.team || e.team === 2) continue; const d = edist(e, b); if (d < bd) { bd = d; best = e; } }
            if (best) {
              b.cd = b.rate;
              const c = b.team === 0 ? this.youF.beam : this.foeF.beam;
              this.fx.push({ k: 'beam', x: b.x, y: b.y - b.h / 2 - 1, x2: best.x, y2: best.y - 3, c, t: 0, d: 0.15 });
              this.damage(best, b.dmg, b);
              if (this.R() < 0.3) this.sound('zap');
            } else b.cd = 0.3;
          }
        }
        if (b.hitT > 0) b.hitT -= dt;
      }
      // 沙蟲與原子彈
      this.wormTick(dt);
      if (this.pendingNuke) {
        this.pendingNuke.t -= dt;
        if (this.pendingNuke.t <= 0) {
          const N = this.pendingNuke; this.pendingNuke = null;
          this.sound('boom'); this.sound('rumble');
          this.E.forEach(e => { if (e.dead || e.team === 2) return; const d = e.b ? edist(N, e) : d2(e, N); if (d <= 30) this.damage(e, 520, null); });
          this.burst(N.x, N.y, 60, ['#ffffff', '#fff0a0', '#ffb43a', '#ff6a1a']);
        }
      }
      // 單位
      for (const u of this.E) {
        if (u.dead || u.b) continue;
        if (u.cd > 0) u.cd -= dt;
        if (u.hitT > 0) u.hitT -= dt;
        if (u.song > 0) u.song -= dt;
        if (u.armor > 0) u.armor -= dt;
        if (u.fast > 0) u.fast -= dt;
        if (u.kind === 'hero') {
          if (u.acd > 0) u.acd -= dt;
          // 重傷自動撤回基地休養
          if (!u.hurt && u.hp < u.max * 0.25 && !this.hq.dead) { u.hurt = 1; u.tgt = null; u.forced = false; u.ord = { t: 'move', x: this.hq.x + 16, y: this.hq.y + 10, am: false }; this.msg(u.name + '重傷，撤回' + this.spec.hq.n + '休養。', 'warn'); }
          if (u.hurt && u.hp > u.max * 0.6) u.hurt = 0;
          if (u.hurt && !u.ord && d2(u, this.hq) < 30) u.hp = Math.min(u.max, u.hp + 6 * dt);
          const regen = (this.items.stillsuit && this.sand ? 2.2 : 0.6) * dt;
          if (u.hitT <= 0) u.hp = Math.min(u.max, u.hp + regen);
        }
        if (u.kind === 'captive' || u.kind === 'cache') { u.anim += dt; continue; }
        if (u.stun > 0) { u.stun -= dt; continue; }
        if (u.kind === 'harvester') this.harvester(u, dt);
        else if (u.kind === 'eharv') this.eharvester(u, dt);
        else this.combat(u, dt);
      }
      this.separate();
      // 救援
      for (const c of this.E) {
        if (c.dead || (c.kind !== 'captive' && c.kind !== 'cache')) continue;
        const near = this.E.find(e => !e.dead && !e.b && e.team === 0 && d2(e, c) < 12);
        if (!near) continue;
        c.dead = true;
        if (c.kind === 'captive') {
          const h = this.addHero(c.who, c.x, c.y);
          if (h) { this.recruited.push(c.who); this.heroIds.push(c.who); this.msg('救出了' + h.name + '！' + h.name + '加入你的隊伍。', 'good'); this.ring(c.x, c.y - 3, 20, '#ffe08a'); this.sound('chime'); }
        } else { this.res += 120; this.msg('找到一批補給（+120）。', 'good'); this.sound('tick'); }
      }
      this.E = this.E.filter(e => !e.dead || e.b);
      this.fxStep(dt);
      this.checkEnd();
    }
    fxStep(dt) { for (const f of this.fx) { f.t += dt; if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 60 * dt; } } this.fx = this.fx.filter(f => f.t < f.d); }
    checkEnd() {
      const S = this.spec;
      if (this.hq.dead) return this.end(false, S.hq.n + '失守了。');
      if (S.type === 'defend' && this.t >= S.time) return this.end(true, '撐住了！' + S.hq.n + '完成了任務。');
      if (S.type === 'destroy' && this.E.every(e => !e.b || e.team !== 1 || e.dead)) return this.end(true, '敵軍的據點全數瓦解。');
      if (S.type === 'raid' && this.eharvKilled >= S.need) return this.end(true, '哈肯能的採集車全數化為廢鐵。');
      if (S.type !== 'defend' && this.t >= S.time) return this.end(false, '時間到了，敵軍的援軍已經抵達。');

    }
    end(win, why) {
      if (this.over) return;
      const S = this.spec;
      let stars = 0, third = false;
      const deployed = this.heroIds.length;
      const heroesOk = deployed ? this.fallen.length === 0 : this.lost <= 6;
      if (win) {
        stars = 1;
        if (heroesOk) stars++;
        third = S.type === 'defend' ? this.hq.hp / this.hq.max >= 0.7 : S.type === 'destroy' ? this.t <= S.par : this.collected >= S.bonus;
        if (third) stars++;
      }
      this.over = { win, why, stars, heroesOk, third, t: this.t };
      this.sound(win ? 'good' : 'bad');
    }
    result() {
      const o = this.over || {};
      return { win: !!o.win, why: o.why || '', stars: o.stars || 0, heroesOk: !!o.heroesOk, third: !!o.third, time: Math.round(this.t),
        fallen: this.fallen.slice(), recruited: this.recruited.filter(h => this.fallen.indexOf(h) < 0), recruitedFallen: this.recruited.filter(h => this.fallen.indexOf(h) >= 0),
        used: Object.assign({}, this.used), lost: this.lost, killed: this.killed, collected: Math.round(this.collected), heroKills: Object.assign({}, this.heroKills), wormKills: this.wormKills, deployed: this.heroIds.slice() };
    }
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ================= 自動指揮（測試與「委任」用） ================= */
  function autoplay(sim, dt) {
    sim._ai = (sim._ai || 0) - dt;
    if (sim._ai > 0 || sim.over) return;
    sim._ai = 1;
    const S = sim.spec, mine = sim.units(0);
    const harv = mine.filter(u => u.kind === 'harvester').length;
    if (sim.fields.length && harv < 2 && sim.canTrain('harvester')) sim.train('harvester');
    else { const n = (sim._tk = (sim._tk || 0) + 1) % 5; const k = n === 0 ? 'heavy' : n === 2 ? 'gunner' : 'trooper'; if (sim.canTrain(k)) sim.train(k); else if (k !== 'heavy' && sim.canTrain('trooper')) sim.train('trooper'); }
    const army = mine.filter(u => u.kind !== 'harvester');
    sim.heroes().forEach(h => { if (h.acd <= 0 && sim.E.some(e => !e.dead && !e.b && e.team === 1 && d2(e, h) < 36)) sim.ability(h); });
    // 躲蟲
    sim.ws.forEach(w => { if (w.kind === 'ally') return; mine.forEach(u => { if (d2(u, w) < w.r + 6 && u.kind !== 'harvester') { u.ord = { t: 'move', x: u.x - 20, y: u.y, am: false }; } }); });
    if (S.type === 'defend') { const idle = army.filter(u => !u.ord && !u.tgt && d2(u, sim.hq) > 60); if (idle.length) sim.cmdGround(idle, sim.hq.x + 30, sim.hq.y); return; }
    const goal = S.type === 'raid' ? sim.E.filter(e => !e.dead && e.kind === 'eharv') : sim.E.filter(e => e.b && e.team === 1 && !e.dead);
    const cap = sim.E.find(e => !e.dead && (e.kind === 'captive' || e.kind === 'cache'));
    // 有敵人逼近基地就回防
    const threat = sim.E.find(e => !e.dead && !e.b && e.team === 1 && e.kind !== 'eharv' && d2(e, sim.hq) < 50);
    if (threat && !sim._push) { const idle = army.filter(u => !u.tgt); if (idle.length) sim.cmdGround(idle, threat.x, threat.y); return; }
    const need = sim._need || (sim._need = 10 + Math.floor(sim.R() * 4));
    if (army.length >= need || sim._push) {
      sim._push = army.length >= 5;
      if (cap && !sim._capSent) { sim._capSent = 1; sim.cmdGround(army.slice(0, 3), cap.x, cap.y); }
      const tgt = goal.sort((a, b) => d2(a, sim.hq) - d2(b, sim.hq))[0];
      if (tgt) { const idle = army.filter(u => !u.tgt && (!u.ord || u.ord.t !== 'move')); if (idle.length) sim.cmdGround(idle, tgt.x - (tgt.b ? tgt.w / 2 + 4 : 0), tgt.y); }
    } else {
      const idle = army.filter(u => !u.tgt && !u.ord && d2(u, sim.hq) > 50); if (idle.length) sim.cmdGround(idle, sim.hq.x + 30, sim.hq.y);
    }
  }

  /* ================= 畫面 ================= */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function terrain(spec) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), img = g.createImageData(W, H), D = img.data;
    const T = spec.terrain;
    const pal = T === 'sand' ? ['#c48e52', '#d39c5e', '#dfac6c', '#e8bc7e'] : T === 'cave' ? ['#2a221c', '#332a22', '#3c3128', '#463a2e']
      : T === 'ruins' ? ['#1e2024', '#25282c', '#2c2f34', '#34373c'] : spec.sky === 'purple' ? ['#1e1828', '#251d31', '#2c233a', '#342a44'] : ['#1c1f28', '#222630', '#282d38', '#2f3440'];
    const P = pal.map(hex);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let v;
      if (T === 'sand') v = 1.5 + Math.sin(x * 0.045 + Math.sin(y * 0.07) * 2.2 + y * 0.03) * 1.1 + Math.sin(x * 0.17 - y * 0.11) * 0.35;
      else if (T === 'cave') v = 1.4 + Math.sin(x * 0.09) * Math.sin(y * 0.11) * 0.9 + Math.sin((x + y) * 0.031) * 0.6;
      else { const gx = x % 16 === 0 || y % 16 === 0; v = gx ? 3 : 1.2 + Math.sin(x * 0.05 + y * 0.04) * 0.5; }
      const k = Math.max(0, Math.min(3, Math.floor(v + BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.25)));
      const c = P[k], i = (y * W + x) * 4; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const R = rngf(77);
    if (T === 'sand') {
      (spec.rocks || []).forEach(([x, y, w, h]) => {
        g.fillStyle = '#6e4630'; g.fillRect(x + 2, y + 2, w - 4, h - 4); g.fillRect(x, y + 4, w, h - 8); g.fillRect(x + 4, y, w - 8, h);
        g.fillStyle = '#8a5a3c'; g.fillRect(x + 4, y + 2, w - 8, h - 7);
        g.fillStyle = '#a47048'; g.fillRect(x + 5, y + 1, w - 10, 2);
        g.fillStyle = '#4e3020'; g.fillRect(x + 3, y + h - 3, w - 6, 2);
        for (let i = 0; i < w * h / 30; i++) { g.fillStyle = R() < 0.5 ? '#7a4e34' : '#9a6640'; g.fillRect(x + 4 + R() * (w - 8) | 0, y + 3 + R() * (h - 8) | 0, 2, 1); }
      });
    } else if (T === 'cave') {
      for (let i = 0; i < 70; i++) { g.fillStyle = R() < 0.6 ? '#1c1612' : '#4e4232'; g.fillRect(R() * W | 0, R() * H | 0, 2 + R() * 3 | 0, 1 + R() * 2 | 0); }
      for (let i = 0; i < 26; i++) { g.fillStyle = ['#5fc0aa', '#3a8a7a', '#9ae8d8'][i % 3]; g.fillRect(R() * W | 0, R() * H | 0, 1, 1); }
      g.fillStyle = '#120e0a'; g.fillRect(0, 0, W, 6); g.fillRect(0, H - 4, W, 4);
    } else if (T === 'ruins') {
      for (let i = 0; i < 90; i++) { g.fillStyle = ['#3a3c42', '#2a2c30', '#4a4448'][i % 3]; g.fillRect(R() * W | 0, R() * H | 0, 1 + R() * 4 | 0, 1 + R() * 3 | 0); }
      for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(200,40,30,.25)'; g.fillRect(R() * W | 0, R() * H | 0, 3, 2); }
    } else {
      const lit = spec.sky === 'purple' ? '#b9a3ea' : '#ffd08a';
      for (let i = 0; i < 18; i++) { const x = R() * W | 0, y = R() * H | 0; g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y, 10 + R() * 14 | 0, 6 + R() * 8 | 0); }
      for (let i = 0; i < 40; i++) { g.fillStyle = lit; g.globalAlpha = 0.25 + R() * 0.4; g.fillRect(R() * W | 0, R() * H | 0, 1, 1); }
      g.globalAlpha = 1;
    }
    return cv;
  }

  class View {
    constructor(host, spec, ctx, onDone) {
      this.host = host; this.spec = spec; this.ctx = ctx; this.onDone = onDone;
      this.sel = []; this.target = null; this.paused = false; this.speed = 1;
      this.build(); this.start();
    }
    build() {
      const S = this.spec, F = FAC[S.you], J = window.JOURNEY || {}, IT = J.ITEMS || {};
      const train = [['trooper', F.melee], ['gunner', F.ranged], ['heavy', F.heavy || '重裝兵']];
      if (S.fields) train.push(['harvester', F.harv || '採集車']);
      this.trainList = train;
      const items = [];
      if (this.ctx.items && this.ctx.items.thumper && S.terrain === 'sand') items.push('thumper');
      if (this.ctx.items && this.ctx.items.atomics > 0) items.push('atomics');
      this.itemList = items;
      const obj = S.type === 'defend' ? `守住${S.hq.n}` : S.type === 'raid' ? `摧毀採集車 <b id="rObj">0</b>/${S.need}` : `摧毀敵方建築 <b id="rObj">0</b>/${(S.foeB || []).length}`;
      this.host.innerHTML = `<div class="rts" id="rts">
        <div class="rts-top"><span class="rts-name">${S.name}</span><span class="rts-obj">${obj}</span>
          <span class="rts-time" id="rTime">0:00</span><span class="rts-res"><i class="dot"></i>${S.res.n} <b id="rRes">0</b></span><span class="rts-pop" id="rPop"></span></div>
        <div class="rts-view" id="rView"><canvas id="rCv" width="${W}" height="${H}" aria-label="${S.name}戰場"></canvas>
          <div class="rts-msg" id="rMsg" aria-live="polite"></div><div class="rts-banner" id="rBan" hidden></div></div>
        <div class="rts-bar" id="rBar">
          <div class="rg" role="group" aria-label="生產">${train.map(([k, n], i) => `<button class="rb" data-r="train" data-k="${k}"><b>${n}</b><small>${UT[k].cost}<span class="kbd"> · ${'UIOP'[i]}</span></small><i class="q" data-q="${k}"></i></button>`).join('')}</div>
          <div class="rg heroes" id="rHeroes" role="group" aria-label="英雄"></div>
          ${items.length ? `<div class="rg" role="group" aria-label="道具">${items.map(k => `<button class="rb item" data-r="item" data-k="${k}"><b>${IT[k] ? IT[k].i + ' ' + IT[k].n : k}</b><small>${k === 'atomics' ? '剩 ' + this.ctx.items.atomics : '一次'}</small></button>`).join('')}</div>` : ''}
          <div class="rg sys" role="group" aria-label="指令">
            <button class="rb" data-r="all"><b>全軍</b><small>選取全部<span class="kbd"> · A</span></small></button>
            <button class="rb" data-r="mode" id="rMode"><b>交戰前進</b><small>移動方式<span class="kbd"> · F</span></small></button>
            <button class="rb" data-r="pause" id="rPause"><b>暫停</b><small><span class="kbd">空白鍵</span><span class="touch">時間</span></small></button>
            <button class="rb" data-r="speed" id="rSpeed"><b>×1</b><small>速度</small></button>
            <button class="rb warn" data-r="retreat"><b>撤退</b><small>認輸</small></button>
          </div></div>
        <p class="rts-help"><span class="kbd">拖曳框選或點選自己的部隊，再點地面前進、點敵人攻擊。英雄技能鍵 Q W E R，數字 1–4 選英雄。</span><span class="touch">點部隊（或按「全軍」）選取，再點地面前進、點敵人攻擊。點一下英雄按鈕選取該英雄，再點一下施放技能。</span></p></div>`;
      this.cv = this.host.querySelector('#rCv'); this.g = this.cv.getContext('2d');
      this.bg = terrain(S);
      const view = this.host.querySelector('#rView');
      view.addEventListener('pointerdown', e => this.pdown(e));
      view.addEventListener('pointermove', e => this.pmove(e));
      view.addEventListener('pointerup', e => this.pup(e));
      view.addEventListener('pointercancel', () => { this.drag = null; });
      view.addEventListener('contextmenu', e => e.preventDefault());
      this.host.querySelector('#rBar').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) this.cmd(b.dataset.r, b.dataset.k, b); });
    }
    start() {
      this.sim = new Sim(this.spec, this.ctx);
      if (this.ctx.auto) this.sim.auto = true;
      this.sel = []; this.target = null; this.paused = false; this.ended = false;
      this.heroBtns();
      this.last = performance.now(); this.acc = 0;
      const loop = now => {
        if (this.dead) return;
        let dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
        if (!this.paused) {
          this.acc += dt * this.speed * (window.__RTS_SPEED || 1);
          let n = 0;
          while (this.acc >= STEP && n++ < 240) { if (this.sim.auto) autoplay(this.sim, STEP); this.sim.step(STEP); this.acc -= STEP; }
        }
        this.drainEvents();
        if (this.ctx.tutorial && !this.sim.over) this.tutTick();
        this.render(); this.hud();
        if (this.sim.over && !this.ended) { this.ended = true; setTimeout(() => this.showEnd(), 1100); }
        this.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
      this.say(this.spec.brief, '');
    }
    destroy() { this.dead = true; cancelAnimationFrame(this.raf); }
    tutTick() {
      const T = [[1.2, '教學：先按下方的「全軍」，選取所有部隊。'], [8, '教學：選取後點地面就會前進，點敵人就會集中攻擊。'],
        [16, '教學：資源夠了就訓練士兵；重裝兵最耐打，射手能從遠處攻擊。'], [25, '教學：英雄按鈕點一下是選取，再點一下就施放技能。'],
        [34, '教學：英雄血量太低會自動撤回基地休養——別讓他們死在戰場上。']];
      this.tut = this.tut || 0;
      if (this.tut < T.length && this.sim.t >= T[this.tut][0]) { const m = this.host.querySelector('#rMsg'); this.say(T[this.tut][1], 'good'); clearTimeout(this.sayT); this.sayT = setTimeout(() => { if (m) m.className = 'rts-msg'; }, 6500); this.tut++; }
    }
    heroBtns() {
      const box = this.host.querySelector('#rHeroes');
      const hs = this.sim.heroes();
      box.innerHTML = hs.map((h, i) => { const c = this.sim.C[h.hid]; return `<button class="rb hero" data-r="hero" data-k="${h.id}" style="--hc:${c.c}" title="${c.ab.d}"><b>${c.n.split('·')[0]} <em class="lv">Lv${h.lv || 1}</em></b><small>${c.ab.n}<span class="kbd"> · ${'QWER'[i] || ''}</span></small><i class="hp"><i></i></i><i class="cdv"></i></button>`; }).join('');
      box.hidden = !hs.length;
      this.heroSig = hs.map(h => h.id).join(',');
    }
    say(t, kind) { const m = this.host.querySelector('#rMsg'); if (!m) return; m.textContent = t; m.className = 'rts-msg show ' + (kind || ''); clearTimeout(this.sayT); this.sayT = setTimeout(() => { m.className = 'rts-msg'; }, 3800); }
    drainEvents() {
      const ev = this.sim.events; if (!ev.length) return;
      const now = performance.now(); this.sfxT = this.sfxT || {};
      ev.forEach(e => {
        if (e.t === 'msg') this.say(e.text, e.kind);
        else if (e.t === 'sfx' && this.ctx.sfx) { if (!this.sfxT[e.k] || now - this.sfxT[e.k] > 90) { this.sfxT[e.k] = now; this.ctx.sfx(e.k); } }
      });
      this.sim.events = [];
    }
    pos(e) { const r = this.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
    pdown(e) {
      if (this.sim.over) return;
      if (e.target.closest('.rts-banner')) return;
      e.preventDefault();
      const p = this.pos(e);
      this.drag = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, btn: e.button, moved: false, id: e.pointerId, touch: e.pointerType === 'touch' };
      try { this.cv.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    }
    pmove(e) {
      if (!this.drag) { const p = this.pos(e); this.hover = p; return; }
      const p = this.pos(e); this.drag.x1 = p.x; this.drag.y1 = p.y;
      if (Math.hypot(p.x - this.drag.x0, p.y - this.drag.y0) > (this.drag.touch ? 7 : 4)) this.drag.moved = true;
    }
    pup(e) {
      const d = this.drag; this.drag = null; if (!d || this.sim.over) return;
      const s = this.sim, x = d.x1, y = d.y1;
      if (this.target) { const k = this.target; this.target = null; this.cv.classList.remove('aim'); if (d.btn !== 2) { if (s.useItem(k, x, y)) this.markUsed(k); } return; }
      if (d.moved && d.btn !== 2) { this.sel = s.boxPick(d.x0, d.y0, x, y); this.selSound(); return; }
      const tol = d.touch ? 11 : 7;
      const own = s.pick(x, y, en => en.team === 0 && !en.b, tol);
      const foe = s.pick(x, y, en => en.team === 1, tol);
      if (d.btn === 2) { if (foe) s.cmdAttack(this.sel, foe); else s.cmdGround(this.sel, x, y); return; }
      if (own && !(this.sel.length && foe)) {
        if (e.shiftKey) { if (this.sel.indexOf(own) < 0) this.sel.push(own); } else this.sel = [own];
        this.selSound(); return;
      }
      if (!this.sel.length) { if (foe) this.say((foe.b ? (foe.name || '敵方建築') : foe.fac.n) + '：選取部隊後點它就能攻擊。', ''); return; }
      if (foe) s.cmdAttack(this.sel, foe); else s.cmdGround(this.sel, x, y);
    }
    selSound() { this.sel = this.sel.filter(u => !u.dead); if (this.sel.length && this.ctx.sfx) this.ctx.sfx('tick'); }
    markUsed(k) { const b = this.host.querySelector(`[data-r="item"][data-k="${k}"]`); if (b) { if (k === 'thumper' || !(this.sim.items.atomics > 0)) b.disabled = true; const sm = b.querySelector('small'); if (k === 'atomics' && sm) sm.textContent = '剩 ' + this.sim.items.atomics; } }
    cmd(r, k, el) {
      const s = this.sim; if (s.over && r !== 'retreat') return;
      if (r === 'train') { if (!s.train(k)) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } }
      else if (r === 'hero') { const h = s.E.find(e => e.id === +k && !e.dead); if (!h) return; if (this.sel.length === 1 && this.sel[0] === h) s.ability(h); else { this.sel = [h]; this.selSound(); } }
      else if (r === 'item') { if (this.target === k) { this.target = null; this.cv.classList.remove('aim'); return; } this.target = k; this.cv.classList.add('aim'); this.say(k === 'thumper' ? '點一下沙地，插下重擊器。' : '點一下地圖，選擇引爆位置——小心自己人。', 'warn'); }
      else if (r === 'all') { this.sel = s.units(0).filter(u => u.kind !== 'harvester'); this.selSound(); }
      else if (r === 'mode') { s.forceMove = !s.forceMove; el.querySelector('b').textContent = s.forceMove ? '強行移動' : '交戰前進'; el.classList.toggle('on', s.forceMove); }
      else if (r === 'pause') { this.paused = !this.paused; el.querySelector('b').textContent = this.paused ? '繼續' : '暫停'; this.say(this.paused ? '已暫停。' : '', ''); }
      else if (r === 'speed') { this.speed = this.speed === 1 ? 1.5 : this.speed === 1.5 ? 2 : 1; el.querySelector('b').textContent = '×' + this.speed; }
      else if (r === 'retreat') {
        if (this.confirmRetreat) { s.end(false, '你下令撤退。'); this.confirmRetreat = false; return; }
        this.confirmRetreat = true; el.querySelector('b').textContent = '確定撤退？'; setTimeout(() => { this.confirmRetreat = false; const b = el.querySelector('b'); if (b) b.textContent = '撤退'; }, 2600);
      }
    }
    key(e, type) {
      if (type !== 'down' || this.sim.over) return false;
      const k = e.key.toLowerCase(), s = this.sim;
      const hs = s.heroes();
      if (k === ' ') { e.preventDefault(); this.cmd('pause', null, this.host.querySelector('#rPause')); return true; }
      if (k === 'a') { this.cmd('all'); return true; }
      if (k === 'f') { this.cmd('mode', null, this.host.querySelector('#rMode')); return true; }
      if (k === 'escape') { this.target = null; this.cv.classList.remove('aim'); this.sel = []; return true; }
      const ti = 'uiop'.indexOf(k); if (ti >= 0 && this.trainList[ti]) { const b = this.host.querySelector(`[data-k="${this.trainList[ti][0]}"]`); this.cmd('train', this.trainList[ti][0], b); return true; }
      const ai = 'qwer'.indexOf(k); if (ai >= 0 && hs[ai]) { s.ability(hs[ai]); return true; }
      if (/^[1-4]$/.test(k) && hs[+k - 1]) { this.sel = [hs[+k - 1]]; this.selSound(); return true; }
      return false;
    }
    hud() {
      const s = this.sim, $ = q => this.host.querySelector(q);
      const sec = Math.max(0, Math.floor(s.spec.type === 'defend' ? s.spec.time - s.t : s.spec.time - s.t));
      const tt = $('#rTime'); if (tt) { tt.textContent = (s.spec.type === 'defend' ? '還要 ' : '剩 ') + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); tt.classList.toggle('low', s.spec.type !== 'defend' && sec < 30); }
      const rr = $('#rRes'); if (rr) rr.textContent = Math.floor(s.res);
      const rp = $('#rPop'); if (rp) rp.textContent = `部隊 ${s.popCount()}/${POP}`;
      const ro = $('#rObj'); if (ro) ro.textContent = s.spec.type === 'raid' ? s.eharvKilled : (s.spec.foeB || []).length - s.E.filter(e => e.b && e.team === 1 && !e.dead).length;
      this.trainList.forEach(([k]) => { const b = $(`[data-r="train"][data-k="${k}"]`); if (b) { b.disabled = !s.canTrain(k); const q = s.queue.filter(x => x === k).length; b.querySelector('.q').textContent = q ? '×' + q : ''; } });
      const sig = s.heroes().map(h => h.id).join(','); if (sig !== this.heroSig) this.heroBtns();
      s.heroes().forEach(h => {
        const b = $(`[data-r="hero"][data-k="${h.id}"]`); if (!b) return;
        const c = s.C[h.hid];
        b.querySelector('.hp i').style.width = (h.hp / h.max * 100).toFixed(0) + '%';
        b.querySelector('.cdv').style.height = (Math.max(0, h.acd) / c.ab.cd * 100).toFixed(0) + '%';
        b.classList.toggle('ready', h.acd <= 0); b.classList.toggle('sel', this.sel.indexOf(h) >= 0);
      });
      this.sel = this.sel.filter(u => !u.dead);
    }
    showEnd() {
      const r = this.sim.result(), info = this.ctx.preview ? this.ctx.preview(r) : { lines: [] };
      const ban = this.host.querySelector('#rBan');
      const stars = [0, 1, 2].map(i => `<i class="${i < r.stars ? 'on' : ''}">★</i>`).join('');
      const S = this.spec;
      const crit = [['達成目標', r.win], [this.sim.heroIds.length ? '出戰英雄全數生還' : '陣亡士兵不超過 6 人', r.win && r.heroesOk],
        [S.type === 'defend' ? `${S.hq.n}保有七成以上耐久` : S.type === 'destroy' ? `${S.par} 秒內完成` : `收集 ${S.bonus} 以上香料`, r.win && r.third]];
      ban.innerHTML = `<div class="rb-card"><div class="kicker">${r.win ? '戰役勝利' : '戰役失敗'}</div><h3>${r.win ? '勝利' : '敗退'}</h3>
        <p class="why">${r.why}</p><div class="stars" aria-label="${r.stars} 顆星">${stars}</div>
        <ul class="crit">${crit.map(([t, ok]) => `<li class="${ok ? 'ok' : ''}">${ok ? '✓' : '·'} ${t}</li>`).join('')}</ul>
        <div class="stat"><span>用時 ${Math.floor(r.time / 60)}:${String(r.time % 60).padStart(2, '0')}</span><span>擊敗 ${r.killed}</span><span>陣亡 ${r.lost}</span>${S.fields ? `<span>香料 ${r.collected}</span>` : ''}</div>
        ${(info.lines || []).map(l => `<p class="gain ${l.k || ''}">${l.t}</p>`).join('')}
        <div class="row">${r.win ? '' : (info.canRetry ? '<button class="btn" data-e="retry">重新部署 · 燃燒 1 香料</button>' : '')}<button class="btn primary" data-e="go">${r.win ? '凱旋 →' : '接受戰敗 →'}</button></div></div>`;
      ban.hidden = false;
      ban.querySelectorAll('[data-e]').forEach(b => b.addEventListener('click', () => { const a = b.dataset.e; this.destroy(); this.onDone({ action: a === 'retry' ? 'retry' : 'continue', result: r }); }));
      const p = ban.querySelector('.btn.primary'); if (p) setTimeout(() => p.focus(), 60);
    }

    /* ---------- 繪製 ---------- */
    render() {
      const g = this.g, s = this.sim, t = s.t;
      g.drawImage(this.bg, 0, 0);
      // 香料田
      s.fields.forEach(f => {
        if (f.amt <= 0) return;
        const rad = 3 + 8 * Math.sqrt(f.amt / f.max);
        for (let i = 0; i < 26; i++) {
          const a = i * 2.4, rr = rad * ((i * 37 % 10) / 10);
          const x = Math.round(f.x + Math.cos(a) * rr), y = Math.round(f.y + Math.sin(a) * rr * 0.6);
          g.fillStyle = ['#d8642a', '#ff9a4a', '#b84e22'][i % 3]; g.fillRect(x, y, 1, 1);
        }
        if ((t * 3 + f.x) % 3 < 0.25) { g.fillStyle = '#ffe0b0'; g.fillRect(Math.round(f.x + Math.sin(t * 7 + f.y) * rad * 0.6), Math.round(f.y), 1, 1); }
      });
      // 蟲跡
      s.ws.forEach(w => {
        const p = 1 - w.t / (w.kind === 'thumper' ? 4.5 : 3.4);
        g.strokeStyle = w.kind === 'ally' ? 'rgba(255,224,138,.8)' : 'rgba(255,90,60,.85)'; g.lineWidth = 1;
        for (let k = 0; k < 3; k++) { const rr = (w.r * (0.3 + ((t * 1.6 + k / 3) % 1) * 0.9)); g.globalAlpha = 0.6 * (1 - ((t * 1.6 + k / 3) % 1)); g.beginPath(); g.ellipse(w.x, w.y, rr, rr * 0.55, 0, 0, 6.283); g.stroke(); }
        g.globalAlpha = 1;
        if (w.kind === 'thumper') { const up = Math.sin(t * 12) > 0 ? 1 : 0; g.fillStyle = '#5a4a3a'; g.fillRect(w.x - 1, w.y - 6 - up, 2, 6); g.fillStyle = '#c8b090'; g.fillRect(w.x - 2, w.y - 7 - up, 4, 2); }
        else { g.fillStyle = 'rgba(120,70,30,.5)'; g.fillRect(Math.round(w.x - w.r * p), Math.round(w.y), Math.round(w.r * 2 * p), 1); }
      });
      // 屍體
      s.fx.forEach(f => { if (f.k === 'corpse') { g.globalAlpha = 0.5 * (1 - f.t / f.d); g.fillStyle = f.c; g.fillRect(Math.round(f.x) - 2, Math.round(f.y) - 1, 4, 1); g.globalAlpha = 1; } });
      // 實體依 y 排序
      const list = s.E.filter(e => !e.dead).sort((a, b) => (a.y + (a.b ? a.h / 2 : 0)) - (b.y + (b.b ? b.h / 2 : 0)));
      list.forEach(e => { if (e.b) this.drawB(g, e, t); else this.drawU(g, e, t); });
      // 選取框與血條
      this.sel.forEach(u => { if (u.dead) return; g.strokeStyle = '#7aff9a'; g.lineWidth = 1; g.beginPath(); g.ellipse(Math.round(u.x) + 0.5, Math.round(u.y) + 0.5, u.r + 2, (u.r + 2) * 0.5, 0, 0, 6.283); g.stroke(); });
      list.forEach(e => {
        if (e.team === 2) return;
        const show = e.hp < e.max || this.sel.indexOf(e) >= 0 || e.kind === 'hero';
        if (!show) return;
        const w = e.b ? e.w : e.kind === 'hero' ? 8 : e.kind === 'harvester' || e.kind === 'eharv' ? 10 : 6;
        const x = Math.round(e.x - w / 2), y = Math.round(e.b ? e.y - e.h / 2 - 3 : e.y - (e.kind === 'hero' ? 12 : e.kind === 'eharv' || e.kind === 'harvester' ? 9 : 10));
        g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x, y, w, 1);
        const p = Math.max(0, e.hp / e.max); g.fillStyle = e.team === 0 ? (p > 0.5 ? '#6aff8a' : p > 0.25 ? '#ffd24a' : '#ff5a4a') : '#ff6a5a'; g.fillRect(x, y, Math.max(1, Math.round(w * p)), 1);
      });
      // 特效
      s.fx.forEach(f => {
        const p = f.t / f.d;
        if (f.k === 'beam') { g.strokeStyle = f.c; g.globalAlpha = 1 - p; g.lineWidth = 1; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x2, f.y2); g.stroke(); g.globalAlpha = 1; }
        else if (f.k === 'spark') { g.fillStyle = f.c; g.globalAlpha = 1 - p; g.fillRect(Math.round(f.x), Math.round(f.y), 1, 1); g.fillRect(Math.round(f.x) - 1, Math.round(f.y) + 1, 1, 1); g.globalAlpha = 1; }
        else if (f.k === 'p') { g.fillStyle = f.c; g.globalAlpha = 1 - p * 0.7; g.fillRect(Math.round(f.x), Math.round(f.y), 1, 1); g.globalAlpha = 1; }
        else if (f.k === 'ring') { g.strokeStyle = f.c; g.globalAlpha = 1 - p; g.beginPath(); g.ellipse(f.x, f.y, f.r * (0.4 + p * 0.6), f.r * (0.4 + p * 0.6) * 0.55, 0, 0, 6.283); g.stroke(); g.globalAlpha = 1; }
        else if (f.k === 'mark') { g.strokeStyle = f.c; g.globalAlpha = 1 - p; const r = 4 * (1 - p) + 1; g.strokeRect(Math.round(f.x - r) + 0.5, Math.round(f.y - r * 0.6) + 0.5, Math.round(r * 2), Math.round(r * 1.2)); g.globalAlpha = 1; }
        else if (f.k === 'boom') { g.fillStyle = p < 0.3 ? '#fff0a0' : '#ff8a3a'; g.globalAlpha = 1 - p; g.beginPath(); g.arc(f.x, f.y, f.r * (0.5 + p), 0, 6.283); g.fill(); g.globalAlpha = 1; }
        else if (f.k === 'pop') { g.fillStyle = '#ffd08a'; g.globalAlpha = 1 - p; g.font = '7px monospace'; g.fillText(f.v, f.x - 6, f.y - p * 8); g.globalAlpha = 1; }
        else if (f.k === 'worm') { this.drawWorm(g, f, p); }
        else if (f.k === 'nuke') {
          if (p < 0.25) { g.fillStyle = 'rgba(255,255,255,' + (1 - p * 4) * 0.9 + ')'; g.fillRect(0, 0, W, H); }
          g.fillStyle = '#ffb43a'; g.globalAlpha = Math.max(0, 1 - p); g.beginPath(); g.arc(f.x, f.y, 6 + p * 34, 0, 6.283); g.fill();
          g.fillStyle = '#fff0a0'; g.beginPath(); g.arc(f.x, f.y, 3 + p * 18, 0, 6.283); g.fill(); g.globalAlpha = 1;
        }
      });
      // 風暴
      if (s.spec.storm) {
        g.fillStyle = 'rgba(200,150,90,.10)'; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(240,200,140,.45)';
        for (let i = 0; i < 60; i++) { const x = ((i * 53 + t * (90 + i % 7 * 20)) % (W + 30)) - 15, y = (i * 29 + Math.sin(t + i) * 4) % H; g.fillRect(Math.round(x), Math.round(y), 4 + i % 4, 1); }
      }
      if (s.slowT > 0) { g.fillStyle = 'rgba(160,140,255,.07)'; g.fillRect(0, 0, W, H); }
      // 框選
      if (this.drag && this.drag.moved && !this.target) {
        const d = this.drag; g.strokeStyle = '#7aff9a'; g.lineWidth = 1; g.setLineDash([2, 2]);
        g.strokeRect(Math.round(Math.min(d.x0, d.x1)) + 0.5, Math.round(Math.min(d.y0, d.y1)) + 0.5, Math.round(Math.abs(d.x1 - d.x0)), Math.round(Math.abs(d.y1 - d.y0)));
        g.setLineDash([]);
      }
      if (this.target && this.hover) {
        const r = this.target === 'atomics' ? 30 : 19; g.strokeStyle = this.target === 'atomics' ? '#ff5a4a' : '#ffe08a';
        g.beginPath(); g.ellipse(this.hover.x, this.hover.y, r, r * 0.55, 0, 0, 6.283); g.stroke();
      }
    }
    drawWorm(g, f, p) {
      const up = p < 0.25 ? p / 0.25 : p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1, r = f.r * 0.75 * up;
      if (r <= 0.5) return;
      g.fillStyle = '#8a6a48'; g.beginPath(); g.ellipse(f.x, f.y, r + 3, (r + 3) * 0.6, 0, 0, 6.283); g.fill();
      g.fillStyle = '#2a120c'; g.beginPath(); g.ellipse(f.x, f.y - r * 0.2, r, r * 0.6, 0, 0, 6.283); g.fill();
      g.fillStyle = '#f5e8c8';
      for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; g.fillRect(Math.round(f.x + Math.cos(a) * r * 0.85), Math.round(f.y - r * 0.2 + Math.sin(a) * r * 0.5), 1, 1); }
      g.fillStyle = '#ff9a4a'; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(f.x, f.y - r * 0.2, r * 0.35, r * 0.2, 0, 0, 6.283); g.fill(); g.globalAlpha = 1;
    }
    drawU(g, u, t) {
      const x = Math.round(u.x), y = Math.round(u.y), F = u.fac || FAC.human, f = u.f || 1;
      const flash = u.hitT > 0.15;
      const px = (dx, dy, w, h, c) => { g.fillStyle = flash ? '#ffffff' : c; g.fillRect(x + dx, y + dy, w, h); };
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x - 2, y, 5, 1);
      if (u.kind === 'captive' || u.kind === 'cache') {
        if (u.kind === 'cache') { px(-3, -4, 6, 4, '#8a6a3a'); px(-3, -4, 6, 1, '#c89a5a'); px(-1, -3, 2, 2, '#ffe08a'); }
        else { px(-1, -6, 3, 2, '#e8c4a0'); px(-1, -4, 3, 3, '#6a6a6a'); px(-1, -1, 1, 1, '#444'); px(1, -1, 1, 1, '#444'); px(-2, -3, 5, 1, '#a0a0a0'); }
        if (Math.sin(t * 6) > -0.2) { g.fillStyle = '#ffe08a'; g.fillRect(x, y - 11, 1, 3); g.fillRect(x, y - 7, 1, 1); }
        return;
      }
      if (u.kind === 'harvester' || u.kind === 'eharv') {
        const big = u.kind === 'eharv', w = big ? 12 : 10;
        const body = big ? '#3a4058' : '#c8963a', cab = big ? '#ff8a3a' : '#8a5a2a';
        px(-w / 2, -2, w, 2, '#2a2420'); px(-w / 2 + 1, -6, w - 2, 4, body); px(f > 0 ? w / 2 - 4 : -w / 2 + 1, -8, 3, 2, cab);
        if ((u.st === 'mine') && (t * 10 | 0) % 2) { px(-w / 2 - 1, -1, 1, 1, '#ff9a4a'); px(w / 2, -1, 1, 1, '#e0b475'); }
        if (u.cargo > 0) px(-w / 2 + 2, -5, Math.round((w - 4) * Math.min(1, u.cargo / 100)), 1, '#ff9a4a');
        return;
      }
      const step = (u.anim | 0) % 2;
      if (F.robot && u.kind !== 'hero') {
        px(-2, -5, 5, 4, F.body); px(-1, -7, 3, 2, F.trim); px(f > 0 ? 1 : -1, -7, 1, 1, F.eye);
        px(-2, -1, 1, 1 + step, F.trim); px(2, -1, 1, 2 - step, F.trim);
        if (u.kind === 'ranged') px(f > 0 ? 3 : -4, -4, 2, 1, '#ff3b3b');
        return;
      }
      const hero = u.kind === 'hero', heavy = u.kind === 'heavy', tall = hero || heavy ? 1 : 0;
      const body = hero ? F.body : F.body, trim = hero ? u.col : F.trim;
      px(-1, -1, 1, 1, '#2a2420'); px(1, -1, 1, 1, '#2a2420'); if (step) px(-1, -2, 1, 1, '#2a2420'); else px(1, -2, 1, 1, '#2a2420');
      px(-1, -4 - tall, 3, 3 + tall, body); px(0, -4 - tall, 1, 1, trim);
      if (heavy) { px(-2, -4 - tall, 5, 2, trim); px(-2, -2 - tall, 1, 2, body); px(2, -2 - tall, 1, 2, body); }
      if (hero) { px(f > 0 ? -2 : 2, -4 - tall, 1, 4, trim); }
      px(-1, -6 - tall, 3, 2, F.skin || '#e8c4a0');
      if (u.fac === FAC.fremen || F === FAC.fremen) px(f > 0 ? 1 : -1, -6 - tall, 1, 1, '#4a90e8');
      if (F === FAC.bg) px(-1, -7 - tall, 3, 1, body);
      if (F === FAC.matre) px(-1, -7 - tall, 3, 1, '#ffb43a');
      if (u.rng > 12) px(f > 0 ? 2 : -4, -4 - tall, 3, 1, '#3a3a3a'); else px(f > 0 ? 2 : -2, -3 - tall, 1, 2, '#e8e8f0');
      if (hero) { g.fillStyle = u.col; g.fillRect(x, y - 10 - tall, 1, 1); g.fillRect(x - 1, y - 9 - tall, 3, 1); g.fillRect(x, y - 8 - tall, 1, 1); }
      if (u.stun > 0) { g.fillStyle = '#d8b8ff'; g.fillRect(x - 2 + ((t * 8) | 0) % 5, y - 9, 1, 1); }
      if (u.song > 0) { g.fillStyle = '#ffe08a'; g.fillRect(x + 2, y - 8, 1, 1); }
      if (u.armor > 0) { g.fillStyle = 'rgba(154,216,255,.5)'; g.fillRect(x - 2, y - 7, 5, 1); }
      if (u.fast > 0) { g.fillStyle = 'rgba(134,162,245,.6)'; g.fillRect(x - 4 * f, y - 4, 3, 1); g.fillRect(x - 5 * f, y - 2, 3, 1); }
      if (hero && this.items && this.items.shield) { /* 護盾光暈太亂，略過 */ }
    }
    drawB(g, b, t) {
      const x = Math.round(b.x - b.w / 2), y = Math.round(b.y - b.h / 2), w = b.w, h = b.h, F = b.team === 0 ? this.sim.youF : this.sim.foeF;
      const fl = b.hitT > 0.12;
      const R = (dx, dy, ww, hh, c) => { g.fillStyle = fl ? '#ffffff' : c; g.fillRect(x + dx, y + dy, ww, hh); };
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 1, y + h, w, 2);
      if (b.kind === 'hq') {
        const st = F.hq;
        if (st === 'cave') { R(0, 4, w, h - 4, '#6e4630'); R(2, 2, w - 4, 3, '#8a5a3c'); R(w / 2 - 4, h - 8, 8, 8, '#1a100a'); R(w / 2 - 3, h - 7, 6, 1, '#3a2418'); }
        else if (st === 'ship') { R(0, h / 2, w, h / 2, '#2c2434'); R(3, 2, w - 6, h / 2, '#3a3046'); R(w / 2 - 1, 0, 2, 3, '#b9a3ea'); R(2, h - 3, w - 4, 1, '#b9a3ea'); }
        else if (st === 'gate') { R(0, 3, w, h - 3, '#2e4a36'); R(2, 0, 4, h, '#3f7a4e'); R(w - 6, 0, 4, h, '#3f7a4e'); R(w / 2 - 3, 6, 6, h - 6, '#141a14'); R(0, 3, w, 1, '#d8e6a0'); }
        else { R(0, h / 2, w, h / 2, '#3a4660'); g.fillStyle = fl ? '#fff' : '#5a7aa8'; g.beginPath(); g.arc(b.x, y + h / 2, w / 2 - 1, Math.PI, 0); g.fill(); R(w / 2 - 1, 0, 2, 2, '#c8d8f0');
          if (this.spec.type === 'defend') { g.strokeStyle = 'rgba(242,194,90,' + (0.25 + 0.15 * Math.sin(t * 3)) + ')'; g.beginPath(); g.arc(b.x, y + h / 2, w / 2 + 4 + (this.sim.t / this.spec.time) * 10, Math.PI, 0); g.stroke(); } }
        return;
      }
      if (b.kind === 'tower') {
        R(2, 3, w - 4, h - 3, F.robot ? '#6a6e78' : F.body); R(0, h - 3, w, 3, '#2a2c30'); R(1, 0, w - 2, 4, F.trim || '#888');
        g.fillStyle = F.beam; g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 5 + b.id); g.fillRect(x + w / 2 - 1, y + 1, 2, 2); g.globalAlpha = 1;
        return;
      }
      if (b.kind === 'barracks') {
        R(0, 3, w, h - 3, F.body); R(1, 1, w - 2, 3, F.trim || '#888'); R(w / 2 - 3, h - 6, 6, 6, '#120e0e');
        for (let i = 0; i < 3; i++) R(2 + i * 5, 6, 2, 2, F.beam);
        return;
      }
      if (b.kind === 'refinery') {
        R(0, 4, w, h - 4, '#3a4058'); R(2, 0, 6, h, '#2a3044'); R(12, 2, 6, h - 2, '#4a5068'); R(0, 4, w, 1, '#ff8a3a'); R(3, 2, 4, 2, '#ff8a3a');
        return;
      }
      if (b.kind === 'core') {
        const foe = this.spec.foe;
        if (foe === 'machine') { R(0, 4, w, h - 4, '#4a4e58'); R(3, 0, w - 6, h, '#5a5e68'); g.fillStyle = '#ff3b3b'; g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 2); g.beginPath(); g.arc(b.x, b.y - 1, 4, 0, 6.283); g.fill(); g.globalAlpha = 1; R(w / 2 - 1, h / 2 - 2, 2, 2, '#ffffff'); }
        else if (foe === 'sardaukar') { g.fillStyle = fl ? '#fff' : '#c8a040'; g.beginPath(); g.moveTo(x, y + h); g.lineTo(b.x, y); g.lineTo(x + w, y + h); g.fill(); R(w / 2 - 3, h - 7, 6, 7, '#5a1a14'); R(w / 2, 0, 1, 3, '#d0362a'); R(2, h - 1, w - 4, 1, '#d0362a'); }
        else if (foe === 'matre') { R(0, 6, w, h - 6, '#6a1e1a'); R(2, 2, w - 4, 5, '#a8322a'); R(w / 2 - 2, 0, 4, 3, '#ffb43a'); R(w / 2 - 3, h - 8, 6, 8, '#2a0a08'); R(1, 8, 2, h - 8, '#ffb43a'); R(w - 3, 8, 2, h - 8, '#ffb43a'); }
        else { R(0, 4, w, h - 4, '#4a4a52'); R(2, 0, 8, h, '#5a5a64'); R(14, 2, 8, h - 2, '#5a5a64'); for (let i = 0; i < 4; i++) R(4 + i * 5, h - 6, 2, 3, '#9aff7a'); }
      }
    }
  }

  window.RTS = {
    W, H, FAC, UT, BT, Sim, autoplay,
    start(host, spec, ctx, onDone) {
      const v = new View(host, spec, ctx, onDone);
      return { key: (e, type) => v.key(e, type), destroy: () => v.destroy(), view: v };
    }
  };
})();
