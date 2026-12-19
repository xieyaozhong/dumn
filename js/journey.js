/* 金色通道 · 旅程資料：路線、人手、道具、死亡、分歧、獎勵、戰役與結局 */
(function () {
  'use strict';

  /* ---------- 人手（同伴） ---------- */
  // hp/dmg/rng/spd：戰場數值；ab：主動技能；pas：劇情中的被動效果
  const COMPANIONS = {
    xavier:  { n: '薩維爾·哈肯能', e: 'Xavier Harkonnen', role: '聯盟軍官', c: '#7fc4d6', hp: 230, dmg: 15, rng: 8, spd: 22,
      ab: { k: 'rally', n: '堅守陣線', d: '附近友軍 8 秒內受到的傷害減半。', cd: 22 } },
    vorian:  { n: '沃里安·亞崔迪', e: 'Vorian Atreides', role: '艦隊指揮官', c: '#9ad8ff', hp: 200, dmg: 13, rng: 30, spd: 22,
      ab: { k: 'volley', n: '艦隊齊射', d: '對周圍一大片敵人造成傷害。', cd: 20 } },
    duncan:  { n: '鄧肯·艾德荷', e: 'Duncan Idaho', role: '劍術大師', c: '#5fb0ff', hp: 260, dmg: 22, rng: 8, spd: 25,
      ab: { k: 'spin', n: '劍舞', d: '揮劍橫掃，重創身邊所有敵人。', cd: 14 } },
    gurney:  { n: '葛尼·哈萊克', e: 'Gurney Halleck', role: '戰士詩人', c: '#e3a66a', hp: 240, dmg: 18, rng: 8, spd: 23,
      ab: { k: 'song', n: '巴利斯琴戰歌', d: '附近友軍 8 秒內攻擊加倍。', cd: 22 } },
    thufir:  { n: '瑟菲·哈瓦特', e: 'Thufir Hawat', role: '門泰特', c: '#c8b6ff', hp: 170, dmg: 11, rng: 32, spd: 20,
      ab: { k: 'slow', n: '門泰特推算', d: '預判敵軍動向，全場敵人 6 秒內行動遲緩。', cd: 26 },
      pas: '每部小說可免費預視一次。' },
    kynes:   { n: '列特·凱恩斯', e: 'Liet-Kynes', role: '行星學家', c: '#5fc0aa', hp: 180, dmg: 11, rng: 26, spd: 21,
      ab: { k: 'bloom', n: '香料噴發', d: '在身邊引發一處新的香料田（非沙漠則得到補給）。', cd: 30 },
      pas: '在穆阿迪布紀元，每收錄一部小說額外得到 1 香料。' },
    jessica: { n: '潔西卡夫人', e: 'Lady Jessica', role: '姊妹會', c: '#b9a3ea', hp: 190, dmg: 14, rng: 8, spd: 24,
      ab: { k: 'voice', n: '魅音', d: '一聲命令，讓附近敵人僵住 3 秒。', cd: 18 },
      pas: '死亡時回溯記憶只需 1 香料。' },
    stilgar: { n: '史帝加', e: 'Stilgar', role: '穴地首領', c: '#e0b475', hp: 250, dmg: 17, rng: 8, spd: 23,
      ab: { k: 'summon', n: '穴地援軍', d: '召來 3 名弗瑞曼戰士。', cd: 28 } },
    chani:   { n: '荃妮', e: 'Chani', role: '弗瑞曼戰士', c: '#6fb6ff', hp: 200, dmg: 15, rng: 24, spd: 26,
      ab: { k: 'heal', n: '沙漠之藥', d: '治療附近所有友軍。', cd: 20 },
      pas: '戰役勝利時額外得到 1 香料。' },
    teg:     { n: '麥爾斯·泰格', e: 'Miles Teg', role: '霸撒', c: '#86a2f5', hp: 230, dmg: 18, rng: 26, spd: 24,
      ab: { k: 'speed', n: '超速', d: '身體突破極限：4 秒內無敵，且攻擊波及周圍。', cd: 24 } },
    murbella:{ n: '莫貝拉', e: 'Murbella', role: '尊母／聖母', c: '#ff7a6a', hp: 220, dmg: 20, rng: 8, spd: 27,
      ab: { k: 'kick', n: '尊母之踢', d: '一擊重創最近的強敵並使其暈眩。', cd: 12 } }
  };

  /* ---------- 道具 ---------- */
  // use：story（劇情自動觸發）、battle（戰場主動）、passive（戰場被動）；use 可多種
  const ITEMS = {
    stillsuit: { n: '保水服', e: 'Stillsuit', i: '💧', cons: 1, guard: 'desert', d: '劇情：替你擋下一次「沙漠」中的死亡（用後毀損）。戰場：沙地上的英雄會慢慢恢復。' },
    shield:    { n: '護盾腰帶', e: 'Holtzman Shield', i: '◈', cons: 1, guard: 'blade', d: '劇情：替你擋下一次「刀刃」下的死亡（用後毀損）。戰場：英雄受到的傷害減少三成。' },
    snooper:   { n: '毒物探測器', e: 'Poison Snooper', i: '☍', cons: 1, guard: 'poison', d: '劇情：替你擋下一次「毒」造成的死亡（用後毀損）。' },
    water:     { n: '生命之水', e: 'Water of Life', i: '⚱', cons: 1, guard: 'any', d: '劇情：死亡時可免費回溯記憶一次（用後耗盡）。' },
    crysknife: { n: '晶牙匕首', e: 'Crysknife', i: '⚔', d: '戰場：所有英雄攻擊力提高三成。' },
    carryall:  { n: '吊運機', e: 'Carryall', i: '⛟', d: '戰場：沙蟲襲擊採集車時，吊運機會把它救走。' },
    thumper:   { n: '重擊器', e: 'Thumper', i: '◎', bat: 'thumper', d: '戰場（僅沙漠）：插在指定地點，數秒後引來沙蟲吞噬附近所有人——敵我不分。每場戰役可用一次。' },
    atomics:   { n: '家族原子彈', e: 'Family Atomics', i: '☢', cons: 1, bat: 'atomics', d: '戰場：在指定地點引爆，摧毀範圍內的一切（用後耗盡）。' }
  };

  /* ---------- 路線 ---------- */
  const ROUTES = [
    { id: 'chrono', name: '萬年編年', en: 'The Long Chronicle', order: 'chrono', spice: 6, ending: 'awaken',
      desc: '依故事年代，從巴特蘭聖戰一路走到沙蟲重返。最長的旅程，六場戰役全數登場。', diff: '23 部 · 6 場戰役' },
    { id: 'pub', name: '出版順序', en: 'In Order of Writing', order: 'pub', spice: 6, ending: 'awaken', party: ['duncan', 'gurney', 'thufir'], items: { shield: 1 },
      desc: '照兩代作者寫下的順序閱讀：先是原典六部曲，再回頭補完前傳與後傳。', diff: '23 部 · 6 場戰役' },
    { id: 'fh6', name: '原典六部曲', en: 'The Frank Herbert Six', books: ['dune', 'dune-messiah', 'children-of-dune', 'god-emperor', 'heretics', 'chapterhouse'],
      spice: 4, ending: 'noship', party: ['duncan', 'gurney', 'thufir'], items: { shield: 1 },
      desc: '只走法蘭克·赫伯特親手寫下的六部。起始香料少，死亡選擇密集。', diff: '6 部 · 3 場戰役 · 困難' },
    { id: 'atreides', name: '亞崔迪血脈', en: 'Blood of Atreides',
      books: ['house-atreides', 'house-harkonnen', 'house-corrino', 'duke-of-caladan', 'lady-of-caladan', 'heir-of-caladan', 'dune', 'paul-of-dune', 'dune-messiah', 'winds-of-dune', 'children-of-dune', 'god-emperor'],
      spice: 5, ending: 'peace', desc: '跟著亞崔迪家族四代人：雷托、保羅、雷托二世，直到神帝的橋斷裂。', diff: '12 部 · 3 場戰役' },
    { id: 'machines', name: '機器與人', en: 'Men and Machines', books: ['butlerian-jihad', 'machine-crusade', 'battle-of-corrin', 'hunters', 'sandworms'],
      spice: 4, ending: 'reconcile', desc: '從人類對機器的聖戰，跳到一萬五千年後機器的回歸。最短的路線。', diff: '5 部 · 2 場戰役' }
  ];

  /* ---------- 死亡選擇（每個岔路口的錯誤選項若致命，記在這裡） ---------- */
  // kind：blade 刀刃、poison 毒、desert 沙漠、fire 火、mind 心智（只有生命之水或回溯能救）
  const DEATHS = {
    'butlerian-jihad:1': { id: 'erasmus', n: '陽台之下', kind: 'blade', d: '你跪下的那一刻，伊拉斯謨失去了興趣。實驗結束了——連同你。' },
    'machine-crusade:2': { id: 'council', n: '議會的走廊', kind: 'blade', d: '你帶著證據走進議會大廳，卻沒能走到發言台。伊布利斯的人比法律更快。' },
    'battle-of-corrin:0': { id: 'poison', n: '毒的勝利', kind: 'poison', d: '你停止了對抗。毒液安靜地抹去了你，也抹去了所有將從你身上開始的女人。' },
    'sisterhood:1': { id: 'rossak', n: '羅薩克之藥', kind: 'poison', d: '藥丸在舌下化開，黑暗湧上來。這一次，沒有人替你多算一步。' },
    'house-atreides:0': { id: 'ix', n: '伊克斯陷落', kind: 'blade', d: '特雷拉克斯的部隊淹沒了地底城。你和那座城一起被埋進了黑暗。' },
    'heir-of-caladan:1': { id: 'vault', n: '金庫崩塌', kind: 'fire', d: '你抱著檔案往回跑，頭頂的岩層先一步塌了下來。所有的秘密，連同你，一起被封進了諾蘇斯的地底。' },
    'dune:0': { id: 'gom', n: '戈姆刺', kind: 'poison', d: '毒針只用了一瞬間。老聖母收起盒子，彷彿什麼都沒有發生過。' },
    'dune:1': { id: 'baron', n: '男爵的承諾', kind: 'blade', d: '男爵遵守了他的承諾：你的家人會活著——活在他的地牢裡。而你，看不到那一天了。' },
    'dune:2': { id: 'jamis', n: '沙漠的律法', kind: 'blade', d: '被饒恕的詹米斯在夜裡回來了。弗瑞曼的律法只承認一種結局。' },
    'dune:3': { id: 'worm', n: '夏胡魯之口', kind: 'desert', d: '腳下的沙開始下陷。你最後聽見的，是一陣像風暴一樣的嘶吼。' },
    'dune-messiah:1': { id: 'blind', n: '盲眼的步行', kind: 'desert', d: '你獨自走進深漠，讓風沙抹去腳印。帝國找了你很多年，始終沒有找到。' },
    'children-of-dune:0': { id: 'alia', n: '阿莉亞的懷抱', kind: 'blade', d: '姑姑抱緊了你，抱得太緊了。你最後聽見的，是男爵在她喉嚨裡的笑聲。' },
    'heretics:0': { id: 'sheeana', n: '沙蟲之舞', kind: 'desert', d: '你轉身奔跑，沙漠立刻回應了你的節奏。祭司們找到你時，只剩下一片被翻過的沙。' },
    'heretics:1': { id: 'tprobe', n: 'T 探針', kind: 'mind', d: '你交出了一切，尊母仍然啟動了探針。屈服換不來仁慈。' },
    'heretics:2': { id: 'rakis', n: '拉基斯焚毀', kind: 'fire', d: '天空亮起一千個太陽。你和最後的沙漠一起燃燒殆盡。' }
  };

  /* ---------- 分歧傾向（非致命的錯誤選項會把歷史推向哪裡） ---------- */
  const TAGS = {
    machine: { n: '機器', c: '#9ad8ff' }, tyrant: { n: '暴政', c: '#e8674c' }, sister: { n: '姊妹會', c: '#b9a3ea' },
    void: { n: '虛無', c: '#8d8d9a' }, dancer: { n: '面舞者', c: '#5fc0aa' }
  };
  const DIVERGE = {
    'butlerian-jihad:0': 'machine', 'butlerian-jihad:2': 'machine', 'machine-crusade:0': 'machine', 'machine-crusade:1': 'tyrant',
    'battle-of-corrin:1': 'tyrant', 'battle-of-corrin:2': 'void', 'sisterhood:0': 'machine',
    'mentats:0': 'tyrant', 'mentats:1': 'void', 'mentats:2': 'sister', 'navigators:0': 'tyrant', 'navigators:1': 'dancer',
    'house-atreides:1': 'void', 'house-atreides:2': 'tyrant', 'house-harkonnen:0': 'void', 'house-harkonnen:1': 'void',
    'house-corrino:0': 'tyrant', 'house-corrino:1': 'sister', 'house-corrino:2': 'tyrant',
    'princess:0': 'void', 'princess:1': 'tyrant', 'duke-of-caladan:0': 'dancer', 'duke-of-caladan:1': 'dancer', 'duke-of-caladan:2': 'void',
    'lady-of-caladan:0': 'sister', 'lady-of-caladan:1': 'tyrant', 'heir-of-caladan:0': 'void',
    'dune:4': 'sister', 'dune:5': 'tyrant', 'paul-of-dune:0': 'void', 'paul-of-dune:1': 'void',
    'dune-messiah:0': 'dancer', 'dune-messiah:2': 'dancer', 'winds-of-dune:0': 'tyrant', 'winds-of-dune:1': 'sister',
    'children-of-dune:1': 'void', 'children-of-dune:2': 'tyrant', 'god-emperor:0': 'tyrant', 'god-emperor:1': 'machine', 'god-emperor:2': 'tyrant',
    'chapterhouse:0': 'tyrant', 'chapterhouse:1': 'dancer', 'chapterhouse:2': 'sister',
    'hunters:0': 'void', 'hunters:1': 'sister', 'hunters:2': 'dancer', 'sandworms:0': 'machine', 'sandworms:1': 'tyrant'
  };

  /* ---------- 選對時的獎勵：招募、道具、死靈復生 ---------- */
  const REWARDS = {
    'machine-crusade:0': { recruit: 'vorian' },
    'machine-crusade:1': { item: 'stillsuit' },
    'butlerian-jihad:2': { item: 'atomics' },
    'sisterhood:1': { item: 'snooper' },
    'mentats:1': { item: 'thumper' },
    'house-atreides:0': { item: 'shield' },
    'house-atreides:2': { recruit: 'kynes' },
    'house-harkonnen:0': { recruit: 'duncan' },
    'house-corrino:2': { item: 'atomics' },
    'princess:0': { item: 'stillsuit' },
    'duke-of-caladan:0': { recruit: 'thufir' },
    'duke-of-caladan:1': { item: 'carryall' },
    'lady-of-caladan:0': { recruit: 'jessica' },
    'dune:2': { recruit: ['stilgar', 'chani'], item: 'crysknife' },
    'dune:3': { item: 'thumper' },
    'dune:4': { item: 'water' },
    'paul-of-dune:0': { item: 'snooper' },
    'dune-messiah:0': { revive: 'duncan' },
    'god-emperor:0': { item: 'water' },
    'heretics:1': { recruit: 'teg' },
    'chapterhouse:0': { recruit: 'murbella' },
    'hunters:0': { revive: 'duncan' }
  };
  // 歷史注定的犧牲：選擇之後（除非你已死），隊伍裡的這些人會離開
  const FATE = {
    'dune:1': { who: 'duncan', d: '鄧肯為了掩護你們撤退，獨自擋住一整隊薩督卡，戰死在洞穴口。' },
    'dune:5': { who: 'thufir', d: '哈瓦特拒絕最後一道毒殺令，在皇帝面前服下了殘餘的毒。' },
    'dune-messiah:2': { who: 'chani', d: '荃妮生下一對雙胞胎後，再也沒有醒來。' }
  };

  /* ---------- 戰役 ---------- */
  // 地圖座標以 288×162 的像素畫面計
  const BATTLES = {
    salusa: {
      at: 'butlerian-jihad:0', name: '薩盧薩保衛戰', en: 'The Defense of Salusa Secundus', era: 'legends',
      type: 'defend', time: 150, terrain: 'city', you: 'human', foe: 'machine',
      brief: '機器艦隊壓境，霍爾茲曼護盾還要 150 秒才能完全升起。守住護盾產生器，直到它啟動。',
      hq: { x: 46, y: 86, n: '護盾產生器' }, res: { n: '補給', start: 180, income: 6 },
      start: [['trooper', 74, 70], ['trooper', 74, 100], ['trooper', 82, 84], ['gunner', 62, 76], ['gunner', 62, 96]],
      waves: { every: 22, first: 10, start: 3, grow: 1, cap: 6, mix: ['melee', 'melee', 'ranged'], from: ['r', 'tr', 'br'] },
      rescue: { x: 206, y: 44, who: ['xavier', 'vorian'] }, deco: 'city'
    },
    corrin: {
      at: 'battle-of-corrin:1', name: '科林之戰', en: 'The Battle of Corrin', era: 'legends',
      type: 'destroy', time: 240, par: 150, terrain: 'ruins', you: 'human', foe: 'machine',
      brief: '機器把人質綁在軌道上當盾牌。突破防線，摧毀三座中繼塔與科林的主核心。',
      hq: { x: 34, y: 82, n: '旗艦登陸點' }, res: { n: '補給', start: 300, income: 6 },
      start: [['trooper', 60, 70], ['trooper', 60, 94], ['trooper', 70, 82], ['gunner', 50, 70], ['gunner', 50, 94], ['gunner', 66, 60]],
      foeB: [['tower', 150, 40], ['tower', 160, 122], ['tower', 206, 82], ['core', 250, 82, 'Omnius 主核心']],
      waves: { every: 26, first: 30, start: 2, grow: 1, cap: 5, mix: ['melee', 'ranged'], from: ['r'] },
      garrison: [['melee', 140, 46], ['melee', 150, 118], ['melee', 196, 70], ['ranged', 214, 82], ['melee', 236, 64], ['melee', 236, 100], ['ranged', 262, 82]],
      rescue: { x: 120, y: 140, who: ['vorian', 'xavier'] }, deco: 'ruins'
    },
    ix: {
      at: 'house-corrino:0', name: '伊克斯奪還戰', en: 'The Liberation of Ix', era: 'prelude',
      type: 'destroy', time: 240, par: 160, terrain: 'cave', you: 'atreides', foe: 'tleilax',
      brief: '特雷拉克斯人佔領地底城已有二十年。從洞窟突入，摧毀兩座面舞者營房與他們的基因工廠。',
      hq: { x: 30, y: 120, n: '突擊入口' }, res: { n: '補給', start: 240, income: 5 },
      start: [['trooper', 56, 110], ['trooper', 56, 130], ['trooper', 66, 120], ['gunner', 44, 104], ['gunner', 44, 136]],
      foeB: [['barracks', 150, 42], ['barracks', 196, 128], ['core', 248, 62, '基因工廠'], ['tower', 206, 60]],
      waves: { every: 26, first: 30, start: 2, grow: 1, cap: 5, mix: ['melee', 'melee', 'ranged'], from: ['tr', 'r'] },
      garrison: [['melee', 136, 54], ['ranged', 164, 52], ['melee', 120, 100], ['melee', 182, 120], ['ranged', 210, 138], ['ranged', 222, 74], ['melee', 236, 50], ['melee', 236, 80]],
      rescue: { x: 108, y: 34, who: ['gurney', 'thufir'] }, deco: 'cave'
    },
    raid: {
      at: 'dune:3', name: '突襲哈肯能採集場', en: 'The Fremen Raids', era: 'muaddib',
      type: 'raid', time: 200, need: 3, bonus: 250, terrain: 'sand', you: 'fremen', foe: 'harkonnen',
      brief: '你剛學會騎乘沙蟲。帶著弗瑞曼戰士摧毀三台哈肯能採集車，同時派自己的採集車搶香料——小心蟲跡。',
      hq: { x: 30, y: 44, n: '穴地入口' }, res: { n: '香料', start: 200, income: 1 },
      start: [['trooper', 52, 40], ['trooper', 52, 56], ['trooper', 60, 48], ['gunner', 42, 62], ['harvester', 44, 78]],
      rocks: [[0, 18, 60, 52], [118, 70, 40, 30], [220, 130, 68, 32]],
      fields: [[96, 40], [90, 120], [176, 50], [200, 112], [250, 70]],
      foeB: [['refinery', 262, 30, '哈肯能精煉站'], ['tower', 240, 46]],
      eharv: 3, waves: { every: 22, first: 20, start: 2, grow: 1, cap: 6, mix: ['melee', 'ranged'], from: ['r', 'br'] },
      garrison: [['melee', 170, 62], ['melee', 182, 60], ['ranged', 186, 40], ['melee', 196, 120], ['melee', 206, 106], ['ranged', 214, 120], ['melee', 240, 84], ['melee', 250, 74], ['ranged', 252, 52], ['ranged', 266, 56]],
      worms: { every: 24, first: 26 }, rescue: { x: 236, y: 146, who: ['gurney'] }, deco: 'sand'
    },
    arrakeen: {
      at: 'dune:5', name: '阿拉肯之戰', en: 'The Battle of Arrakeen', era: 'muaddib',
      type: 'destroy', time: 260, par: 170, terrain: 'sand', storm: 1, you: 'fremen', foe: 'sardaukar',
      brief: '風暴掩護下，原子彈炸開了屏障牆。騎著沙蟲衝進皇帝的營地：摧毀兩座薩督卡營房與皇帝的大帳。',
      hq: { x: 26, y: 82, n: '屏障牆缺口' }, res: { n: '香料', start: 320, income: 3 },
      start: [['trooper', 50, 70], ['trooper', 50, 94], ['trooper', 58, 82], ['trooper', 46, 82], ['gunner', 40, 66], ['gunner', 40, 98], ['harvester', 36, 120]],
      rocks: [[0, 0, 40, 40], [0, 130, 50, 32], [244, 50, 44, 66]],
      fields: [[96, 34], [104, 132], [150, 82]],
      foeB: [['barracks', 196, 36], ['barracks', 200, 128], ['core', 262, 82, '皇帝的大帳'], ['tower', 226, 60], ['tower', 226, 106]],
      waves: { every: 26, first: 30, start: 2, grow: 1, cap: 5, mix: ['melee', 'melee', 'ranged'], from: ['r'] },
      garrison: [['melee', 176, 50], ['ranged', 190, 26], ['melee', 176, 114], ['ranged', 190, 138], ['ranged', 214, 82], ['melee', 236, 70], ['melee', 236, 96], ['melee', 254, 82]],
      worms: { every: 20, first: 22, ally: 1 }, rescue: { x: 120, y: 14, who: ['jessica', 'chani'] }, deco: 'sand'
    },
    junction: {
      at: 'chapterhouse:1', name: '交匯星之戰', en: 'The Battle of Junction', era: 'scatter',
      type: 'destroy', time: 240, par: 160, terrain: 'city', sky: 'purple', you: 'bg', foe: 'matre',
      brief: '姊妹會傾巢而出。衝進尊母的據點，摧毀三座巢穴與偉大尊母的王座廳。尊母的腳比刀還快。',
      hq: { x: 30, y: 82, n: '登陸艇' }, res: { n: '補給', start: 240, income: 5 },
      start: [['trooper', 56, 70], ['trooper', 56, 94], ['trooper', 64, 82], ['gunner', 46, 64], ['gunner', 46, 100], ['gunner', 44, 82]],
      foeB: [['barracks', 150, 34], ['barracks', 160, 130], ['barracks', 210, 82], ['core', 256, 82, '王座廳']],
      waves: { every: 26, first: 30, start: 2, grow: 1, cap: 5, mix: ['melee', 'melee', 'ranged'], from: ['r', 'tr', 'br'] },
      garrison: [['melee', 140, 46], ['ranged', 156, 46], ['melee', 150, 128], ['ranged', 168, 124], ['melee', 196, 70], ['ranged', 196, 96], ['melee', 240, 70], ['melee', 240, 96], ['ranged', 262, 82]],
      rescue: { x: 108, y: 82, who: ['murbella', 'teg', 'duncan'] }, deco: 'city'
    }
  };


  /* ---------- 四大勢力量表（王朝式）：e 帝國、s 姊妹會、p 人民、g 公會；任何一項歸零或滿格就會死 ---------- */
  const METERS = {
    e: { n: '帝國', d: '皇座、大家族與帝國秩序', c: '#e8b04c' },
    s: { n: '姊妹會', d: '聖母們的計畫與血脈', c: '#b9a3ea' },
    p: { n: '人民', d: '弗瑞曼人與群眾的信任', c: '#e0915a' },
    g: { n: '公會', d: '香料、航運與錢', c: '#6fc4d8' }
  };
  // 每個岔路口：[選對的影響, 選錯的影響]
  const MFX = {
    'butlerian-jihad:0': ['e+8 p+5 g-5', 'e-10 p-10'], 'butlerian-jihad:1': ['p+8 e-5', 'e+5 p-10'], 'butlerian-jihad:2': ['e+10 p-10', 'p-5 g-5'],
    'machine-crusade:0': ['g+12 e+5 p-5', 'g-10'], 'machine-crusade:1': ['p+6 e-4', 'p-10 g+5'], 'machine-crusade:2': ['e+8 p-8', 'e+8'],
    'battle-of-corrin:0': ['s+8', 's-10'], 'battle-of-corrin:1': ['p+8 e-6', 'e+8 p-12'], 'battle-of-corrin:2': ['e-5 g+5', 'p+5'],
    'sisterhood:0': ['s-8 e+8', 's+8 e-8'], 'sisterhood:1': ['s+5', 's+5'],
    'mentats:0': ['p-5 e+5', 'p+10 e-10'], 'mentats:1': ['g-8 e-5 p+4', 'g+8 e+5'], 'mentats:2': ['s+8 p-5', 's-5'],
    'navigators:0': ['g+10 e+5', 'g-10 e-12'], 'navigators:1': ['e+5 g-5', 'g+5 p-8'],
    'house-atreides:0': ['e-5 p+5', 'p+5 e-5'], 'house-atreides:1': ['e+10 g-5', 'e-8'], 'house-atreides:2': ['p+6 e-6 g-3', 'e+8 p-5'],
    'house-harkonnen:0': ['e+5', 'e-5'], 'house-harkonnen:1': ['g+5 p+5', 'p-5'],
    'house-corrino:0': ['e-10 g+8', 'e+5 g-5'], 'house-corrino:1': ['s-10 e+3', 's+10'], 'house-corrino:2': ['e-10 g+8', 'e+5 g-5'],
    'princess:0': ['p+6 e-6', 'p-8 e+5'], 'princess:1': ['p+4 e-4 s+2', 'e+10 p-12'],
    'duke-of-caladan:0': ['e+10 p-5', 'e-10 p+5'], 'duke-of-caladan:1': ['p+5 g-6', 'g+5 p-5'], 'duke-of-caladan:2': ['e+8 p-5', 'e-10 p+5'],
    'lady-of-caladan:0': ['s-10 p+5', 's+12'], 'lady-of-caladan:1': ['e+8 g+5', 'e+5 p-8'],
    'heir-of-caladan:0': ['p+5 e-4', 'e+5 p-5'], 'heir-of-caladan:1': ['g-10 e+5', 'g+8 e-5'],
    'dune:0': ['s+10', 's-10'], 'dune:1': ['e-8 g-3', 'e+10 p-8'], 'dune:2': ['p+6 s+4', 'p-10'], 'dune:3': ['p+4 g-4', 'p-8'],
    'dune:4': ['s-10 p+3', 's+10'], 'dune:5': ['e-12 g-8 p+5', 'e+8 p-10'],
    'paul-of-dune:0': ['e+8 p-5', 'e-8'], 'paul-of-dune:1': ['p+6 s-5', 'p-8 e-5'],
    'dune-messiah:0': ['g+5 s-5', 'g-5 e+5'], 'dune-messiah:1': ['e+6 p-4', 'e-10 p+5'], 'dune-messiah:2': ['s+5 p-5', 'g+8 s-8'],
    'winds-of-dune:0': ['e+8 p+5', 'e-10'], 'winds-of-dune:1': ['g+5 e-5', 'e+5 s+5'],
    'children-of-dune:0': ['p+3 e-6', 'e+5 s-5'], 'children-of-dune:1': ['e+12 s-8 p-8', 'e-12 p+5'], 'children-of-dune:2': ['p+5 s+5', 'e+8 p-10'],
    'god-emperor:0': ['p+5 e-5', 'e+10 p-10'], 'god-emperor:1': ['g+8 e-5', 'g-8'], 'god-emperor:2': ['e-12 p+6 g+5', 'e+10 p-10'],
    'heretics:0': ['s+5 p+3', 'p-5 s-5'], 'heretics:1': ['e-5 s+5', 'e+5 s-10'], 'heretics:2': ['s+5 p-8', 'p+8 s-5'],
    'chapterhouse:0': ['s+10', 's-5 e+5'], 'chapterhouse:1': ['e+10 s+5', 'e-10'], 'chapterhouse:2': ['s-10 g+5', 's+8'],
    'hunters:0': ['s+5 g-5', 's-5'], 'hunters:1': ['s+6 e-5', 's-5'], 'hunters:2': ['e+5 g+3', 'g-5'],
    'sandworms:0': ['p+5', 'g+8 p-5'], 'sandworms:1': ['e-5 p+6 g+5', 'e+10 p-10']
  };

  /* ---------- 結局 ---------- */
  const ENDINGS = {
    // 路線結局
    awaken: { kind: 'route', n: '甦醒', e: 'The Awakening', theme: 'ending', stage: '_ending',
      p: ['毒液在你體內轉化了。你睜開眼睛，聖殿的穹頂在晨光裡發白。',
        '一萬五千年的記憶安靜地躺在你身後：被拋下陽台的嬰兒、在科林軌道上拒絕開火的軍官、把手留在黑盒子裡的男孩、讓沙鱒覆蓋全身的孩子、炸斷橋的少女，以及最後那個選擇讓人與機器一同療傷的劍客。',
        '你終於明白，金色通道從來不是一條路，而是無數人在岔路口做出的選擇。現在，輪到你了。'] },
    noship: { kind: 'route', n: '無形之船', e: 'The No-Ship', theme: 'scatter', stage: '_noship',
      p: ['引擎無聲地啟動。你帶著一船的沙鱒、幾個死靈和一個會跟沙蟲說話的女孩，躍進連領航員都看不見的黑暗。',
        '身後，尊母的艦隊仍在燃燒群星；身前，是一片沒有地圖的宇宙。法蘭克·赫伯特寫下的六部記憶到這裡停筆——但船還在飛。',
        '你終於明白，預知的盡頭不是死路，而是一片終於屬於自己的未知。'] },
    peace: { kind: 'route', n: '神帝的和平', e: 'The Peace of Leto', theme: 'god', stage: '_peace',
      p: ['艾德荷河上的橋斷了。沙蟲之神墜入河水，化成千萬條沙鱒，帶著他的夢鑽進沙裡。',
        '三千五百年的和平結束了。被關在籠子裡太久的人類，終於散向群星，散得太遠，遠到再也沒有任何一隻手——不管是皇帝、機器，還是神——能把他們全部握住。',
        '亞崔迪家族四代人走完了這條路。從卡樂丹的海，到阿拉吉斯的沙，再到一座無人的橋。'] },
    reconcile: { kind: 'route', n: '和解', e: 'Kralizec', theme: 'ending', stage: '_reconcile',
      p: ['最後的戰爭沒有勝利者。歐姆尼斯與伊拉斯謨在一個吻與一次觸碰之間消失，機器們停在原地，等待新的指令。',
        '一萬五千年前，人類為了不再被機器奴役而發動聖戰；一萬五千年後，一個死靈劍客讓兩者在沙丘的晨光裡並肩站著。',
        '你終於明白，聖戰從來不是為了消滅誰，而是為了讓選擇權回到人的手裡。'] },
    // 分歧結局
    machine: { kind: 'diverge', tag: 'machine', n: '歐姆尼斯的宇宙', e: 'The Evermind’s Universe', theme: 'legends', stage: '_machine',
      p: ['你一次又一次退讓，機器一次又一次活了下來。',
        '萬年之後，星海裡只剩下一個思想。它沒有惡意，也沒有好奇心；它只是把一切都計算得剛剛好。沒有沙丘，沒有香料，也不再需要任何選擇。',
        '在某座伺服器深處，有一段關於「人類」的資料。它被標記為：已歸檔。'] },
    tyrant: { kind: 'diverge', tag: 'tyrant', n: '永恆的帝座', e: 'The Eternal Throne', theme: 'god', stage: '_tyrant',
      p: ['你總是選擇用力量與秩序解決問題，而歷史記住了。',
        '帝國從未衰退，也從未改變。王座換過無數個主人，但每一個坐上去的人，下的都是同一道命令。千萬個世界在同一隻手下安穩地沉睡。',
        '沒有人反抗。這正是最可怕的地方。'] },
    sister: { kind: 'diverge', tag: 'sister', n: '姊妹會的帝國', e: 'The Sisterhood Ascendant', theme: 'schools', stage: '_sister',
      p: ['你一次又一次把選擇交給了黑袍的女人。',
        '育種計畫按部就班地進行了一萬年，每一條血脈都被記錄、配對、修剪。魁薩茨·哈德拉赫始終沒有出現——因為她們從來不允許意外。',
        '宇宙在姊妹會的低語中變得井然有序，也變得再也沒有驚喜。'] },
    void: { kind: 'diverge', tag: 'void', n: '沉寂的星海', e: 'The Silent Stars', theme: 'scatter', stage: '_void',
      p: ['你一次又一次選擇退後、放棄、保存實力。',
        '沒有人走上金色通道。人類在安全裡慢慢地凋零，像一顆停止轉動的星球。最後一條沙蟲死去的那天，沒有人注意到。',
        '星海依舊明亮，只是再也沒有人抬頭看。'] },
    dancer: { kind: 'diverge', tag: 'dancer', n: '千面之人', e: 'The Thousand Faces', theme: 'eve', stage: '_dancer',
      p: ['你一次又一次與陰影交易，相信自己能控制它。',
        '面舞者學會了每一張臉、每一段記憶。當你終於在鏡子前停下來，你已經分不清那張臉原本屬於誰。',
        '每一個王座上都坐著一個熟悉的人。他們對你微笑——用你的笑容。'] },
    // 香料枯竭
    depleted: { kind: 'depleted', n: '香料枯竭', e: 'The Spice Runs Out', theme: 'requiem', stage: '_depleted',
      p: ['最後一粒香料在舌尖化開，然後什麼都沒有了。',
        '另一記憶的大門在你身後一扇一扇關上。祖先的聲音越來越遠，你體內的毒液卻越來越近——沒有香料，你無法再轉化它。',
        '生命之水贏了。它總是會贏，除非你走得夠遠。'] }
  };
  // 勢力崩潰結局
  const MEND = {
    'meter-e-lo': ['無主之地', 'The Fallen Throne', '帝國崩潰了。大家族在廢墟裡互相吞食，沒有人記得你曾試著守住什麼。'],
    'meter-e-hi': ['帝座的囚徒', 'Prisoner of the Throne', '你成了帝國最忠誠的齒輪，忠誠到再也沒有自己。某天早上，宮廷宣布你「因病退隱」——從此沒有人再見過你。'],
    'meter-s-lo': ['被修剪的枝椏', 'A Pruned Bloodline', '姊妹會判定你的血脈是一個錯誤。沒有刺殺，也沒有審判——只是某一代之後，你的名字從所有族譜上消失了。'],
    'meter-s-hi': ['黑袍下的傀儡', 'The Sisterhood’s Puppet', '你對姊妹會言聽計從，直到她們不再需要你。你的每一個決定，早就寫在某位聖母的筆記裡。'],
    'meter-p-lo': ['水歸部族', 'Water to the Tribe', '人民不再相信你。某個沒有月亮的夜晚，弗瑞曼人帶走了你，把你的水還給了部族。'],
    'meter-p-hi': ['以你之名的聖戰', 'A Jihad in Your Name', '人民愛你愛得發狂。聖戰以你之名燒過六百億條生命，而你只能看著，再也無法讓它停下。'],
    'meter-g-lo': ['斷航', 'The Silent Lanes', '公會切斷了所有航線。沒有船來，也沒有船走——你的世界成了一座漂浮在黑暗中的孤島。'],
    'meter-g-hi': ['被買下的人', 'Bought and Sold', '公會給了你一切，也拿走了一切。你終於發現，自己只是領航員香料槽裡的一筆帳。']
  };
  Object.keys(MEND).forEach(k => { const m = MEND[k]; ENDINGS[k] = { kind: 'meter', n: m[0], e: m[1], theme: 'requiem', stage: '_death', meter: k.split('-')[1], hi: k.slice(-2) === 'hi', p: [m[2]] }; });
  Object.keys(DEATHS).forEach(k => {
    const d = DEATHS[k];
    ENDINGS['death-' + d.id] = { kind: 'death', n: d.n, e: 'Death', theme: 'requiem', stage: '_death', at: k, p: [d.d] };
  });

  window.JOURNEY = { COMPANIONS, ITEMS, ROUTES, DEATHS, TAGS, DIVERGE, REWARDS, FATE, BATTLES, ENDINGS, METERS, MFX };
})();
