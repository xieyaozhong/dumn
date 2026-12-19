/* 金色通道 · 人物像素立繪（原創，程式繪製）與人物卡資料 */
(function () {
  'use strict';
  const PW = 40, PH = 52;
  const SK = { pale: '#f0d6bc', light: '#e8c4a0', tan: '#d2a173', olive: '#c08c62', brown: '#9a6744', dark: '#6e4a30', grey: '#b8b2a6', lilac: '#cbbcd4' };

  // 人物：n 名字、e 英文、r 身分、d 簡介、L 外觀
  // L: sk 膚色、hr 髮色、hs 髮型（short/curly/long/bun/bald/hood/veil/crown/helm/none）、eye（blue＝香料之藍）、
  //    out 服裝（robe/uniform/still/gown/armor/leo/cloak/machine/worm）、oc 服色、ac 點綴色、hc 頭巾或頭盔色、x 特徵
  const CHARS = {
    paul: { n: '保羅·亞崔迪', e: 'Paul Atreides', r: '穆阿迪布', d: '雷托公爵之子，弗瑞曼人的救世主，也是看見金色通道卻不敢走上去的人。', L: { sk: 'tan', hr: '#2a1a12', hs: 'curly', eye: 'blue', out: 'still', oc: '#6a5a48', ac: '#c8a060', x: ['tubes'] } },
    leto: { n: '雷托·亞崔迪', e: 'Duke Leto Atreides', r: '亞崔迪公爵', d: '被稱為「紅公爵」的高貴君主。他明知阿拉吉斯是陷阱，仍帶著家人走了進去。', L: { sk: 'light', hr: '#2a1a12', hs: 'short', out: 'uniform', oc: '#2e5a3a', ac: '#d8c070', x: ['stubble'] } },
    jessica: { n: '潔西卡夫人', e: 'Lady Jessica', r: '姊妹會 · 公爵的愛妾', d: '違抗姊妹會的命令，為心愛的人生下兒子。她的選擇讓一萬年的育種計畫提早了一代。', L: { sk: 'light', hr: '#9a4a22', hs: 'long', eye: '#4a8a6a', out: 'gown', oc: '#3a2a3a', ac: '#b9a3ea' } },
    duncan: { n: '鄧肯·艾德荷', e: 'Duncan Idaho', r: '劍術大師', d: '亞崔迪家族最忠誠的劍。他死了一次又一次，又以死靈之身一次次回來。', L: { sk: 'tan', hr: '#140c08', hs: 'curly', out: 'uniform', oc: '#2e5a3a', ac: '#c0c0c0' } },
    gurney: { n: '葛尼·哈萊克', e: 'Gurney Halleck', r: '戰士詩人', d: '臉上帶著哈肯能墨藤鞭痕的醜漢，能用巴利斯琴唱哭整個營地，也能用刀殺光一整隊敵人。', L: { sk: '#e0a888', hr: '#b89058', hs: 'short', out: 'uniform', oc: '#4a5a3a', ac: '#8a6a3a', x: ['scar'] } },
    thufir: { n: '瑟菲·哈瓦特', e: 'Thufir Hawat', r: '門泰特', d: '服侍過三代亞崔迪公爵的刺客大師。嘴唇被赭紅汁染紅，腦子比電腦還快。', L: { sk: 'pale', hr: '#c8c8c8', hs: 'short', out: 'uniform', oc: '#2e4a3a', ac: '#d8c070', x: ['redlips', 'old'] } },
    kynes: { n: '列特·凱恩斯', e: 'Liet-Kynes', r: '行星學家', d: '皇帝派駐阿拉吉斯的生態學家，暗地裡是弗瑞曼人的領袖。他夢想讓這顆星球長出森林。', L: { sk: 'tan', hr: '#a08060', hs: 'short', eye: 'blue', out: 'still', oc: '#7a6a50', ac: '#c8a060', x: ['beard', 'tubes'] } },
    pardot: { n: '帕鐸特·凱恩斯', e: 'Pardot Kynes', r: '帝國行星學家', d: '列特的父親。第一個把「讓沙丘變綠」寫成計畫的人。', L: { sk: 'tan', hr: '#9a9488', hs: 'short', eye: 'blue', out: 'still', oc: '#7a6a50', ac: '#c8a060', x: ['beard', 'old'] } },
    stilgar: { n: '史帝加', e: 'Stilgar', r: '泰布穴地的耐布', d: '沙漠裡最可靠的人。他先是保羅的老師，後來成了他最忠誠的信徒。', L: { sk: 'brown', hr: '#1a1010', hs: 'hood', hc: '#8a6a48', eye: 'blue', out: 'still', oc: '#6a5040', ac: '#c8a060', x: ['beard', 'tubes'] } },
    chani: { n: '荃妮', e: 'Chani', r: '弗瑞曼戰士', d: '列特·凱恩斯的女兒，保羅夢中的少女。她是沙漠之春，也是保羅唯一的妻子。', L: { sk: 'olive', hr: '#7a2a14', hs: 'long', eye: 'blue', out: 'still', oc: '#6a5a48', ac: '#c8a060' } },
    jamis: { n: '詹米斯', e: 'Jamis', r: '弗瑞曼戰士', d: '向保羅發起決鬥的弗瑞曼人。他的死讓保羅第一次為死者流下「給死者的水」。', L: { sk: 'brown', hr: '#3a2010', hs: 'hood', hc: '#7a5a3a', eye: 'blue', out: 'still', oc: '#5a4a38', ac: '#a08050', x: ['beard', 'tubes'] } },
    alia: { n: '阿莉亞', e: 'Alia Atreides', r: '刀之聖女', d: '在母親腹中就喝下生命之水的孩子。她生來就擁有祖先的記憶——最後也被祖先吞噬。', L: { sk: 'tan', hr: '#9a4a22', hs: 'long', eye: 'blue', out: 'gown', oc: '#2c2434', ac: '#d8b050' } },
    leto2: { n: '雷托二世', e: 'Leto II', r: '神帝', d: '保羅的兒子。他讓沙鱒覆蓋全身，變成半人半蟲，獨自統治宇宙三千五百年，只為走上金色通道。', L: { sk: 'tan', hr: '#1a1010', hs: 'short', eye: 'blue', out: 'worm', oc: '#8a8070', ac: '#c8c0a8' } },
    ghanima: { n: '甘尼瑪', e: 'Ghanima', r: '亞崔迪雙胞胎', d: '雷托二世的雙胞胎妹妹，體內住著母親荃妮的記憶。', L: { sk: 'olive', hr: '#7a2a14', hs: 'long', eye: 'blue', out: 'still', oc: '#6a5a48', ac: '#c8a060', x: ['young'] } },
    irulan: { n: '伊勒琅公主', e: 'Princess Irulan', r: '帝國公主 · 史官', d: '夏丹四世的長女。她嫁給了保羅，卻從未得到他的愛；她寫下的史書，成了穆阿迪布的神話。', L: { sk: 'pale', hr: '#e8c878', hs: 'long', out: 'gown', oc: '#c8a040', ac: '#ffffff' } },
    shaddam: { n: '夏丹四世', e: 'Shaddam IV', r: '帕迪沙皇帝', d: '柯瑞諾家族的皇帝。他與哈肯能聯手消滅亞崔迪，最後被逼著把女兒和皇位都交出去。', L: { sk: 'light', hr: '#b04a2a', hs: 'crown', out: 'uniform', oc: '#c8a040', ac: '#d0362a' } },
    emperor: { n: '帕迪沙皇帝', e: 'The Padishah Emperor', r: '柯瑞諾王朝', d: '坐在金獅王座上的人。名字會換，王座不會。', L: { sk: 'light', hr: '#6a4a2a', hs: 'crown', out: 'uniform', oc: '#c8a040', ac: '#d0362a', x: ['beard'] } },
    baron: { n: '哈肯能男爵', e: 'Baron Vladimir Harkonnen', r: '傑迪主星之主', d: '胖到要靠懸浮器才能走路的男人。他的陰謀毀了亞崔迪家族——也在他的外孫女體內活了下來。', L: { sk: 'pale', hr: '#000', hs: 'bald', out: 'robe', oc: '#28334a', ac: '#ff8a3a', x: ['fat'] } },
    yueh: { n: '威靈頓·岳', e: 'Dr. Wellington Yueh', r: '蘇克醫生', d: '受過帝國制約、不可能背叛的醫生。男爵抓住了他的妻子，於是不可能的事發生了。', L: { sk: 'light', hr: '#1a1a1a', hs: 'long', out: 'robe', oc: '#3a4a3a', ac: '#c8b070', x: ['tattoo', 'mustache'] } },
    mohiam: { n: '莫希阿姆聖母', e: 'Rev. Mother Gaius Helen Mohiam', r: '姊妹會聖母', d: '拿著戈姆刺測試保羅的老聖母。她是皇帝的真言師，也是潔西卡的老師——和母親。', L: { sk: '#d8b898', hr: '#888', hs: 'veil', hc: '#1a1418', out: 'robe', oc: '#1a1418', ac: '#6a5a7a', x: ['old'] } },
    sister: { n: '姊妹會修女', e: 'A Bene Gesserit Sister', r: '姊妹會', d: '黑袍之下，是一萬年的耐心與計畫。', L: { sk: 'light', hr: '#3a2a1a', hs: 'veil', hc: '#2c2434', out: 'robe', oc: '#2c2434', ac: '#b9a3ea' } },
    ancestor: { n: '另一記憶', e: 'Other Memory', r: '祖先的聲音', d: '每一位聖母體內都住著成千上萬的祖先。她們會低語，也會吞噬。', L: { sk: 'lilac', hr: '#8a7aa0', hs: 'veil', hc: '#4a3a6a', out: 'robe', oc: '#4a3a6a', ac: '#c8a0ff', x: ['ghost', 'old'] } },
    scytale: { n: '斯凱泰爾', e: 'Scytale', r: '特雷拉克斯面舞者', d: '能變成任何人的面舞者。他送給保羅一份禮物——一個長著鄧肯·艾德荷臉孔的死靈。', L: { sk: 'grey', hr: '#000', hs: 'bald', out: 'cloak', oc: '#4a4a54', ac: '#d0d0c0', x: ['blank'] } },
    facedancer: { n: '面舞者', e: 'A Face Dancer', r: '特雷拉克斯', d: '眼睛眨得太慢、笑容太完美的人。', L: { sk: 'grey', hr: '#000', hs: 'bald', out: 'cloak', oc: '#5a4a5a', ac: '#c8b0a0', x: ['blank'] } },
    tleilaxu: { n: '特雷拉克斯大師', e: 'A Tleilaxu Master', r: '基因工程師', d: '矮小、灰膚、牙齒尖利。他們在血肉的槽裡種出死靈、面舞者與香料。', L: { sk: '#a8a698', hr: '#5a5a5a', hs: 'helm', hc: '#5a5a5a', out: 'robe', oc: '#5a5a64', ac: '#9aff7a', x: ['teeth', 'young'] } },
    bronso: { n: '布朗索', e: 'Bronso of Ix', r: '流浪詩人', d: '保羅的少年好友，後來成了最著名的「異端」史家——他堅持寫下保羅只是個人。', L: { sk: 'light', hr: '#6a3a1a', hs: 'curly', out: 'cloak', oc: '#5a5a5a', ac: '#c89a5a' } },
    siona: { n: '席歐娜', e: 'Siona Atreides', r: '反抗者', d: '神帝的後裔，也是他最想要的敵人。她的血脈讓她從預知中隱形。', L: { sk: 'olive', hr: '#2a1a12', hs: 'short', out: 'uniform', oc: '#4a5a3a', ac: '#c8a060' } },
    hwi: { n: '赫娃·諾里', e: 'Hwi Noree', r: '伊克斯大使', d: '伊克斯人為神帝量身打造的新娘。他們沒料到，她會真的愛上他。', L: { sk: 'light', hr: '#140c08', hs: 'long', out: 'gown', oc: '#6a8aa8', ac: '#c8d8f0' } },
    sheeana: { n: '希亞娜', e: 'Sheeana', r: '會跟沙蟲說話的女孩', d: '拉基斯的孤女。沙蟲吞掉了她的家人，卻在她面前停下了。', L: { sk: 'brown', hr: '#2a1608', hs: 'long', out: 'robe', oc: '#e0d0b4', ac: '#c8a060' } },
    teg: { n: '麥爾斯·泰格', e: 'Miles Teg', r: '霸撒', d: '姊妹會最偉大的將軍。年老時，他的身體在極限中覺醒，快得連眼睛都追不上。', L: { sk: 'light', hr: '#ececec', hs: 'short', out: 'uniform', oc: '#2a3a5a', ac: '#d8c070', x: ['old'] } },
    odrade: { n: '達薇·奧德雷德', e: 'Darwi Odrade', r: '大聖母', d: '流著亞崔迪血液的大聖母。她相信姊妹會必須改變，才能活下去。', L: { sk: 'olive', hr: '#2a1a12', hs: 'veil', hc: '#1a1418', out: 'robe', oc: '#1a1418', ac: '#b9a3ea' } },
    murbella: { n: '莫貝拉', e: 'Murbella', r: '尊母 · 後來的大聖母', d: '被俘的尊母，後來成了姊妹會的領袖。她把兩個敵對的女人帝國合而為一。', L: { sk: 'light', hr: '#e8c878', hs: 'long', eye: '#4a9a6a', out: 'leo', oc: '#a8322a', ac: '#ffb43a' } },
    matre: { n: '偉大尊母', e: 'The Great Honored Matre', r: '尊母之首', d: '從大離散的黑暗中殺回來的女人。她們的眼睛會在憤怒時閃出橘色的斑點。', L: { sk: 'pale', hr: '#e8d090', hs: 'long', eye: '#ff8a3a', out: 'leo', oc: '#8a1a1a', ac: '#ffb43a', x: ['crownlet'] } },
    paolo: { n: '保羅洛', e: 'Paolo', r: '另一個保羅', d: '機器培養出的保羅死靈。他被訓練成一把武器，指向自己的另一個版本。', L: { sk: 'tan', hr: '#2a1a12', hs: 'curly', eye: 'blue', out: 'robe', oc: '#3a3040', ac: '#c02a2a' } },
    serena: { n: '塞蕾娜·巴特勒', e: 'Serena Butlerian', r: '聖戰的聖母', d: '孩子被機器從陽台上丟下的母親。她的悲慟點燃了整場巴特蘭聖戰。', L: { sk: 'light', hr: '#6a3a1a', hs: 'long', out: 'gown', oc: '#e8e0d0', ac: '#d8b050' } },
    xavier: { n: '澤維爾·哈肯能', e: 'Xavier Harkonnen', r: '人類軍隊將領', d: '他的名字在一萬年後成了邪惡的代名詞，但他本人是聖戰中最勇敢的軍官。', L: { sk: 'light', hr: '#7a5a3a', hs: 'short', out: 'uniform', oc: '#3a4a6a', ac: '#c8d8f0' } },
    vorian: { n: '沃里安·亞崔迪', e: 'Vorian Atreides', r: '艦隊指揮官', d: '在機器身邊長大的人類，後來成了它們最可怕的敵人。他活了好幾個世紀。', L: { sk: 'olive', hr: '#2a1a12', hs: 'short', out: 'uniform', oc: '#4f6f9e', ac: '#c8d8f0' } },
    erasmus: { n: '伊拉斯謨', e: 'Erasmus', r: '獨立機器人', d: '想要理解人類的機器。他做過的實驗，讓整個宇宙發誓永遠不再製造會思考的機器。', L: { sk: '#c8ccd4', hr: '#000', hs: 'none', out: 'robe', oc: '#7a1a1a', ac: '#d8b050', x: ['erasmus'] } },
    omnius: { n: '歐姆尼斯', e: 'Omnius', r: '機器帝國的意志', d: '散布在無數個世界的同一個思想。它不恨人類——它只是覺得人類不必要。', L: { sk: '#000', hr: '#000', hs: 'none', out: 'machine', oc: '#5a5e68', ac: '#ff3b3b', x: ['omnius'] } },
    robot: { n: '戰鬥機器人', e: 'A Combat Robot', r: '思考機器', d: '歐姆尼斯手中的武器。它不會疲倦，不會恐懼，也不會停下。', L: { sk: '#a0a6b0', hr: '#000', hs: 'none', out: 'machine', oc: '#7a8088', ac: '#ff3b3b', x: ['robot'] } },
    norma: { n: '諾瑪·森瓦', e: 'Norma Cenva', r: '數學天才', d: '看見了摺疊空間方程式的女人。她最後泡在香料裡，變成了第一位領航員。', L: { sk: 'light', hr: '#c0a080', hs: 'bun', out: 'gown', oc: '#5a4a6a', ac: '#9ad8ff', x: ['young'] } },
    ishmael: { n: '以實瑪利', e: 'Ishmael', r: '沙中之民的長老', d: '逃到阿拉吉斯的奴隸後裔，弗瑞曼人的祖先。', L: { sk: 'brown', hr: '#8a8070', hs: 'hood', hc: '#a88a5e', out: 'robe', oc: '#a88a5e', ac: '#6a4a2a', x: ['beard', 'old'] } },
    iblis: { n: '伊布利斯·金卓', e: 'Iblis Ginjo', r: '聖戰大族長', d: '把母親的悲慟變成狂熱的人。聖戰在他手中，從復仇變成了權力。', L: { sk: 'tan', hr: '#1a1010', hs: 'short', out: 'robe', oc: '#6a2a2a', ac: '#d8b050', x: ['mustache'] } },
    raquella: { n: '拉奎拉·貝爾托-阿紐爾', e: 'Raquella Berto-Anirul', r: '第一位聖母', d: '在毒藥中重組了自己身體的女人。姊妹會從她開始。', L: { sk: 'olive', hr: '#4a3a2a', hs: 'veil', hc: '#2c2434', out: 'robe', oc: '#2c2434', ac: '#b9a3ea', x: ['old'] } },
    gilbertus: { n: '吉爾伯圖斯·阿爾本斯', e: 'Gilbertus Albans', r: '門泰特學院創辦人', d: '被機器人伊拉斯謨養大的人類。他教人類像電腦一樣思考，好讓人類不再需要電腦。', L: { sk: 'light', hr: '#d8c098', hs: 'long', out: 'robe', oc: '#3a3a4a', ac: '#c8c8d8', x: ['redlips'] } },
    valya: { n: '瓦莉雅·哈肯能', e: 'Valya Harkonnen', r: '姊妹會大聖母', d: '一生都在向亞崔迪家族復仇的女人。她把姊妹會變成了一把刀。', L: { sk: 'light', hr: '#2a1a12', hs: 'veil', hc: '#2c2434', out: 'robe', oc: '#2c2434', ac: '#d0362a' } },
    josef: { n: '約瑟夫·維波特', e: 'Josef Venport', r: '維波特控股', d: '擁有最多太空船的商人。他不信神，不信皇帝，只信領航員和香料。', L: { sk: 'light', hr: '#6a4a2a', hs: 'short', out: 'uniform', oc: '#2a6a7a', ac: '#e07a2f', x: ['beard'] } },
    rhombur: { n: '倫伯爾·維尼斯', e: 'Prince Rhombur Vernius', r: '伊克斯王子', d: '雷托公爵的摯友。他失去了家園，後來也失去了大半個身體，卻沒有失去勇氣。', L: { sk: 'light', hr: '#c8a060', hs: 'short', out: 'uniform', oc: '#6a6a74', ac: '#9ad8ff' } },
    navigator: { n: '公會領航員', e: 'A Guild Navigator', r: '宇宙公會', d: '泡在香料氣體裡太久，已經不太像人的人。他們看得見安全穿越宇宙的路。', L: { sk: 'lilac', hr: '#000', hs: 'bald', out: 'robe', oc: '#5a3a2a', ac: '#e07a2f', x: ['navigator'] } },
    smuggler: { n: '走私者', e: 'A Smuggler', r: '沙漠商人', d: '什麼都賣、只收香料的人。他們總是比帝國早一步知道消息。', L: { sk: 'tan', hr: '#5a3a20', hs: 'short', out: 'cloak', oc: '#5a4a3a', ac: '#c89a5a', x: ['stubble', 'scar'] } },
    fremen: { n: '弗瑞曼戰士', e: 'A Fremen Warrior', r: '沙漠的子民', d: '藍中之藍的眼睛，保水服，晶牙匕首。他們把水看得比血還重。', L: { sk: 'olive', hr: '#2a1a12', hs: 'hood', hc: '#8a6a48', eye: 'blue', out: 'still', oc: '#6a5a48', ac: '#c8a060', x: ['tubes'] } },
    elder: { n: '穴地耐布', e: 'A Sietch Naib', r: '弗瑞曼長老', d: '穴地的首領。他記得每一滴水、每一條命。', L: { sk: 'brown', hr: '#a09888', hs: 'hood', hc: '#7a5a3a', eye: 'blue', out: 'still', oc: '#5a4a38', ac: '#c8a060', x: ['beard', 'old'] } },
    traveler: { n: '受傷的旅人', e: 'A Wounded Traveler', r: '沙漠中的陌生人', d: '在沙漠裡迷了路的人。他的水袋已經空了。', L: { sk: 'tan', hr: '#4a3a2a', hs: 'hood', hc: '#7a6a50', out: 'cloak', oc: '#6a5a44', ac: '#8a7a5a', x: ['stubble', 'scar'] } },
    noble: { n: '大家族使者', e: 'A Noble Envoy', r: '蘭茲拉德', d: '穿金戴銀、笑裡藏刀的人。他帶來的請柬總是燙金的。', L: { sk: 'pale', hr: '#4a2a1a', hs: 'short', out: 'uniform', oc: '#6a3a5a', ac: '#d8b050', x: ['mustache'] } },
    ixian: { n: '伊克斯商人', e: 'An Ixian Merchant', r: '伊克斯', d: '賣的東西都有點違禁。他的眼鏡會自己對焦。', L: { sk: 'light', hr: '#6a6a6a', hs: 'short', out: 'uniform', oc: '#6a6a74', ac: '#9aff7a', x: ['goggles'] } },
    deserter: { n: '逃兵', e: 'A Deserter', r: '丟了軍徽的人', d: '逃離了一場必敗的戰鬥。他身上的懸賞令還沒過期。', L: { sk: 'light', hr: '#3a2a1a', hs: 'short', out: 'uniform', oc: '#4a4a3a', ac: '#6a5a3a', x: ['stubble', 'scar'] } },
    swordmaster: { n: '吉奈斯劍術大師', e: 'A Swordmaster of Ginaz', r: '劍術大師', d: '用八年學會「慢下來」的人。', L: { sk: 'olive', hr: '#2a1a12', hs: 'bun', out: 'robe', oc: '#3a3a3a', ac: '#c0c0c0' } },
    soldier: { n: '聯盟士兵', e: 'A Soldier of the League', r: '人類軍隊', d: '在聖戰中為人類而戰的無名士兵。', L: { sk: 'light', hr: '#5a3a20', hs: 'helm', hc: '#5a6a8a', out: 'armor', oc: '#5a6a8a', ac: '#c8d8f0' } },
    fedaykin: { n: '敢死隊員', e: 'A Fedaykin', r: '穆阿迪布的死士', d: '發誓為穆阿迪布而死的弗瑞曼精銳。', L: { sk: 'brown', hr: '#1a1010', hs: 'hood', hc: '#5a3a2a', eye: 'blue', out: 'still', oc: '#4a3a2a', ac: '#c8a060', x: ['tubes', 'scar'] } }
  };

  // 誰出現在哪張卡：岔路口、旅途事件、戰役、小說開場
  const WHO = {
    'butlerian-jihad:0': 'xavier', 'butlerian-jihad:1': 'erasmus', 'butlerian-jihad:2': 'serena',
    'machine-crusade:0': 'norma', 'machine-crusade:1': 'ishmael', 'machine-crusade:2': 'iblis',
    'battle-of-corrin:0': 'raquella', 'battle-of-corrin:1': 'vorian', 'battle-of-corrin:2': 'gilbertus',
    'sisterhood:0': 'raquella', 'sisterhood:1': 'valya',
    'mentats:0': 'gilbertus', 'mentats:1': 'emperor', 'mentats:2': 'valya',
    'navigators:0': 'josef', 'navigators:1': 'valya',
    'house-atreides:0': 'rhombur', 'house-atreides:1': 'leto', 'house-atreides:2': 'pardot',
    'house-harkonnen:0': 'swordmaster', 'house-harkonnen:1': 'yueh',
    'house-corrino:0': 'rhombur', 'house-corrino:1': 'jessica', 'house-corrino:2': 'shaddam',
    'princess:0': 'chani', 'princess:1': 'irulan',
    'duke-of-caladan:0': 'shaddam', 'duke-of-caladan:1': 'leto', 'duke-of-caladan:2': 'mohiam',
    'lady-of-caladan:0': 'mohiam', 'lady-of-caladan:1': 'leto',
    'heir-of-caladan:0': 'paul', 'heir-of-caladan:1': 'noble',
    'dune:0': 'mohiam', 'dune:1': 'baron', 'dune:2': 'jamis', 'dune:3': 'stilgar', 'dune:4': 'chani', 'dune:5': 'shaddam',
    'paul-of-dune:0': 'leto', 'paul-of-dune:1': 'irulan',
    'dune-messiah:0': 'scytale', 'dune-messiah:1': 'stilgar', 'dune-messiah:2': 'duncan',
    'winds-of-dune:0': 'alia', 'winds-of-dune:1': 'bronso',
    'children-of-dune:0': 'ghanima', 'children-of-dune:1': 'leto2', 'children-of-dune:2': 'alia',
    'god-emperor:0': 'siona', 'god-emperor:1': 'hwi', 'god-emperor:2': 'leto2',
    'heretics:0': 'sheeana', 'heretics:1': 'teg', 'heretics:2': 'odrade',
    'chapterhouse:0': 'murbella', 'chapterhouse:1': 'matre', 'chapterhouse:2': 'sheeana',
    'hunters:0': 'scytale', 'hunters:1': 'murbella', 'hunters:2': 'omnius',
    'sandworms:0': 'paolo', 'sandworms:1': 'erasmus',
    // 小說開場
    'book:butlerian-jihad': 'serena', 'book:machine-crusade': 'vorian', 'book:battle-of-corrin': 'vorian', 'book:sisterhood': 'raquella',
    'book:mentats': 'gilbertus', 'book:navigators': 'josef', 'book:house-atreides': 'leto', 'book:house-harkonnen': 'duncan',
    'book:house-corrino': 'shaddam', 'book:princess': 'irulan', 'book:duke-of-caladan': 'leto', 'book:lady-of-caladan': 'jessica',
    'book:heir-of-caladan': 'paul', 'book:dune': 'paul', 'book:paul-of-dune': 'paul', 'book:dune-messiah': 'paul',
    'book:winds-of-dune': 'alia', 'book:children-of-dune': 'leto2', 'book:god-emperor': 'leto2', 'book:heretics': 'teg',
    'book:chapterhouse': 'murbella', 'book:hunters': 'sheeana', 'book:sandworms': 'duncan',
    // 旅途事件
    'ev:storm': 'fremen', 'ev:bloom': 'fremen', 'ev:traveler': 'traveler', 'ev:navigator': 'navigator', 'ev:dancer': 'facedancer',
    'ev:wreck': 'robot', 'ev:sisters': 'sister', 'ev:training': 'swordmaster', 'ev:tooth': 'elder', 'ev:feast': 'noble',
    'ev:ixian': 'ixian', 'ev:sietch': 'elder', 'ev:memory': 'ancestor', 'ev:deserters': 'deserter', 'ev:hunt': 'matre',
    'ev:lab': 'tleilaxu', 'ev:ride': 'fremen', 'ev:_shop': 'smuggler',
    // 戰役的指揮官
    'bt:salusa': 'soldier', 'bt:corrin': 'vorian', 'bt:ix': 'rhombur', 'bt:raid': 'fedaykin', 'bt:arrakeen': 'paul', 'bt:junction': 'odrade'
  };

  /* ---------- 繪製 ---------- */
  function hx(h) { h = h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h; return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function sh(h, k) { const c = hx(h); return 'rgb(' + c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(',') + ')'; }
  function paint(g, L, sil) {
    const has = f => (L.x || []).indexOf(f) >= 0;
    const C = c => (sil ? '#0b0806' : c);
    const P = (x, y, w, h, c) => { g.fillStyle = C(c); g.fillRect(x, y, w, h); };
    const skin = SK[L.sk] || L.sk, skD = sh(skin, 0.8), skO = sh(skin, 0.55);
    const hr = L.hr, hrD = sh(hr === '#000' ? '#222' : hr, 0.72);
    const oc = L.oc, ocD = sh(oc, 0.72), ocL = sh(oc, 1.22), ac = L.ac;
    const fat = has('fat'), young = has('young');
    const hx0 = fat ? 11 : 13, hw = fat ? 18 : 14, hy0 = young ? 15 : 13, hh = young ? 15 : 17;
    const cx = 20;
    // ---- 身體 ----
    const bodyTop = 33;
    const rows = y => { const t = y - bodyTop; if (t < 0) return null; const half = Math.min(fat ? 19 : 17, (fat ? 10 : 8) + t * 3); return [cx - half, half * 2]; };
    if (L.out === 'worm') {
      for (let y = 24; y < PH; y++) { const half = Math.min(19, 9 + (y - 24)); P(cx - half, y, half * 2, 1, (y % 4 === 0) ? sh(oc, 0.7) : oc); }
      for (let y = 26; y < PH; y += 4) P(cx - 19, y, 38, 1, ac);
    } else if (L.out === 'machine') {
      for (let y = bodyTop; y < PH; y++) { const r = rows(y); P(r[0], y, r[1], 1, y % 5 === 0 ? ocD : oc); }
      P(cx - 8, 40, 16, 6, ocD); P(cx - 2, 42, 4, 2, ac); P(cx - 14, 38, 2, 2, ac); P(cx + 12, 38, 2, 2, ac);
    } else {
      for (let y = bodyTop; y < PH; y++) { const r = rows(y); P(r[0], y, r[1], 1, oc); P(r[0], y, 1, 1, ocD); P(r[0] + r[1] - 1, y, 1, 1, ocD); }
      if (L.out === 'robe') { for (let i = 0; i < 6; i++) { P(cx - 3 + Math.floor(i / 2), 33 + i, 6 - (Math.floor(i / 2) * 2), 1, skin); } for (let i = 0; i < 8; i++) { P(cx - 4 + Math.floor(i / 2), 33 + i, 1, 1, ac); P(cx + 3 - Math.floor(i / 2), 33 + i, 1, 1, ac); } for (let y = 41; y < PH; y += 3) P(cx - 1, y, 2, 1, ocD); }
      if (L.out === 'uniform') { P(cx - 5, 33, 10, 2, ac); P(cx - 17, 37, 6, 2, ac); P(cx + 11, 37, 6, 2, ac); for (let y = 37; y < PH; y += 3) P(cx - 1, y, 2, 1, ac); P(cx - 12, 42, 4, 1, ocD); P(cx + 8, 42, 4, 1, ocD); }
      if (L.out === 'still') { P(cx - 5, 29, 10, 5, oc); P(cx - 5, 29, 10, 1, ocD); for (let y = 36; y < PH; y += 3) { const r = rows(y); P(r[0] + 2, y, r[1] - 4, 1, ocD); } P(cx - 1, 34, 2, PH - 34, ocL); P(cx - 9, 40, 3, 3, ac); }
      if (L.out === 'gown') { for (let i = 0; i < 4; i++) P(cx - 6 + i, 33 + i, 12 - i * 2, 1, skin); P(cx - 7, 37, 14, 1, ac); for (let i = -5; i <= 5; i += 2) P(cx + i, 38, 1, 1, ac); P(cx - 17, 39, 2, 6, ocL); P(cx + 15, 39, 2, 6, ocL); }
      if (L.out === 'armor') { P(cx - 18, 36, 9, 4, ocL); P(cx + 9, 36, 9, 4, ocL); P(cx - 8, 38, 16, 10, ocL); P(cx - 8, 42, 16, 1, ocD); P(cx - 1, 38, 2, 10, ac); }
      if (L.out === 'leo') { for (let y = 33; y < 39; y++) { const r = rows(y); P(r[0], y, r[1], 1, skin); } P(cx - 7, 37, 14, PH - 37, oc); P(cx - 7, 37, 14, 1, ac); P(cx - 7, 46, 14, 1, ac); P(cx - 19, 40, 3, PH - 40, sh(ac, 0.8)); P(cx + 16, 40, 3, PH - 40, sh(ac, 0.8)); }
      if (L.out === 'cloak') { P(cx - 2, 34, 4, 2, ac); for (let y = 36; y < PH; y++) P(cx, y, 1, 1, ocD); P(cx - 16, 36, 4, 1, ocL); P(cx + 12, 36, 4, 1, ocL); }
    }
    // 長髮在肩後
    if (L.hs === 'long') { P(hx0 - 2, hy0 + 2, 3, 22, hr); P(hx0 + hw - 1, hy0 + 2, 3, 22, hr); P(hx0 - 2, hy0 + 22, 3, 2, hrD); P(hx0 + hw - 1, hy0 + 22, 3, 2, hrD); }
    // 頭巾與黑袍兜帽在臉後
    if (L.hs === 'hood' || L.hs === 'veil') {
      const hc = L.hc || oc, hcD = sh(hc, 0.72);
      for (let y = hy0 - 4; y < 36; y++) { const t = y - (hy0 - 4), half = Math.min(13, 6 + t); P(cx - half, y, half * 2, 1, hc); }
      P(cx - 13, 30, 2, 6, hcD); P(cx + 11, 30, 2, 6, hcD);
      if (L.hs === 'veil') { for (let y = hy0 - 3; y < 34; y++) { const t = y - (hy0 - 3), half = Math.min(12, 5 + t); P(cx - half, y, 1, 1, ac); P(cx + half - 1, y, 1, 1, ac); } }
    }
    // ---- 脖子 ----
    if (L.out !== 'machine' || !has('omnius')) P(cx - 3, hy0 + hh - 2, 6, 5, skD);
    // ---- 頭 ----
    if (has('omnius')) {
      for (let y = 6; y < 32; y++) for (let x = 6; x < 34; x++) { const d = Math.hypot(x - 20, y - 19); if (d < 12) P(x, y, 1, 1, d < 4 ? '#fff0e0' : d < 7 ? ac : d < 10 ? sh(ac, 0.6) : '#3a3e46'); }
      return;
    }
    const inset = young ? [3, 2, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 3, 4] : [3, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 3, 4];
    const navi = has('navigator');
    const top = navi ? hy0 - 7 : hy0;
    for (let y = top; y < hy0 + hh; y++) {
      const i = y - hy0, ins = i < 0 ? Math.max(0, 3 - Math.floor((y - top) / 2)) : (inset[i] != null ? inset[i] : 4);
      const x0 = hx0 + ins, w = hw - ins * 2; if (w <= 0) continue;
      P(x0, y, w, 1, skin); P(x0, y, 1, 1, skO); P(x0 + w - 1, y, 1, 1, skO); P(x0 + w - 3, y, 2, 1, skD);
    }
    P(hx0 + 4, hy0 + hh - 1, hw - 8, 1, skO);
    if (fat) { P(hx0 + 1, hy0 + 11, 3, 4, skD); P(hx0 + hw - 4, hy0 + 11, 3, 4, skD); P(hx0 + 4, hy0 + hh, hw - 8, 2, skD); }
    if (has('erasmus')) { P(hx0 + 3, hy0 + 3, 3, 9, '#f4f6fa'); P(hx0 + 6, hy0 + 2, 1, 1, '#ffffff'); P(cx - 3, hy0 + 7, 2, 1, '#8a90a0'); P(cx + 1, hy0 + 7, 2, 1, '#8a90a0'); return finish(); }
    if (has('robot')) { P(hx0 + 1, hy0 + 2, hw - 2, 3, sh(skin, 0.7)); P(cx - 4, hy0 + 7, 8, 2, '#1a1a1a'); P(cx + 1, hy0 + 7, 2, 2, ac); P(cx - 3, hy0 + 12, 6, 1, '#1a1a1a'); return finish(); }
    // ---- 五官 ----
    const ey = hy0 + 7;
    const blue = L.eye === 'blue', eyeC = blue ? '#3a7aff' : (L.eye || '#2a1a10');
    if (has('blank')) { P(cx - 4, ey, 1, 1, '#1a1a1a'); P(cx + 3, ey, 1, 1, '#1a1a1a'); }
    else if (navi) { P(cx - 4, ey, 2, 1, '#3a7aff'); P(cx + 2, ey, 2, 1, '#3a7aff'); P(cx - 1, ey + 5, 2, 1, skO); }
    else {
      P(cx - 5, ey, 2, 1, blue ? '#7ab0ff' : '#f0e8e0'); P(cx - 4, ey, 1, 1, eyeC); P(cx + 3, ey, 2, 1, blue ? '#7ab0ff' : '#f0e8e0'); P(cx + 3, ey, 1, 1, eyeC);
      if (blue) { P(cx - 5, ey, 1, 1, '#2a5ad8'); P(cx + 4, ey, 1, 1, '#2a5ad8'); }
      if (L.hs !== 'bald' || hr !== '#000') { P(cx - 6, ey - 2, 3, 1, hr === '#000' ? skO : hrD); P(cx + 3, ey - 2, 3, 1, hr === '#000' ? skO : hrD); }
      P(cx, ey + 2, 1, 2, skD); P(cx - 1, ey + 4, 1, 1, skO);
      const lip = has('redlips') ? '#c42a24' : sh(skin, 0.62);
      P(cx - 2, ey + 7, 4, 1, lip);
      if (has('teeth')) { P(cx - 2, ey + 7, 1, 1, '#fff'); P(cx + 1, ey + 7, 1, 1, '#fff'); }
      if (has('old')) { P(cx - 6, ey + 2, 2, 1, skD); P(cx + 4, ey + 2, 2, 1, skD); P(cx - 4, ey + 6, 1, 2, skD); P(cx + 3, ey + 6, 1, 2, skD); }
      if (L.eye === '#ff8a3a') { P(cx - 5, ey, 1, 1, '#ff8a3a'); P(cx + 4, ey, 1, 1, '#ff8a3a'); }
    }
    if (has('beard')) { for (let y = ey + 4; y < hy0 + hh + 1; y++) { const w = Math.max(4, hw - 2 - Math.max(0, y - (ey + 8)) * 2); P(cx - Math.floor(w / 2), y, w, 1, hr); } P(cx - 2, ey + 7, 4, 1, sh(skin, 0.62)); }
    if (has('mustache') || has('beard')) { P(cx - 3, ey + 6, 6, 1, hrD); if (has('mustache') && !has('beard')) { P(cx - 4, ey + 7, 1, 2, hrD); P(cx + 3, ey + 7, 1, 2, hrD); } }
    if (has('stubble')) { for (let x = cx - 5; x <= cx + 4; x += 2) P(x, hy0 + hh - 3 + (x & 1), 1, 1, skD); }
    if (has('scar')) { P(cx - 6, ey + 2, 1, 1, '#9a4a4a'); P(cx - 5, ey + 3, 1, 1, '#9a4a4a'); P(cx - 5, ey + 4, 1, 1, '#9a4a4a'); P(cx - 4, ey + 5, 1, 1, '#9a4a4a'); }
    if (has('tattoo')) { P(cx, hy0 + 3, 1, 1, ac); P(cx - 1, hy0 + 4, 3, 1, ac); P(cx, hy0 + 5, 1, 1, ac); }
    if (has('tubes')) { P(cx + 1, ey + 4, 1, 1, '#3a3a3a'); P(cx + 2, ey + 5, 1, 4, '#3a3a3a'); P(cx + 3, ey + 9, 1, 3, '#3a3a3a'); }
    if (has('goggles')) { P(cx - 7, ey - 1, 14, 1, '#2a2a2a'); P(cx - 6, ey - 1, 3, 3, ac); P(cx + 3, ey - 1, 3, 3, ac); P(cx - 5, ey, 1, 1, '#fff'); }
    // ---- 頭髮 ----
    const hs = L.hs;
    if (hs === 'short' || hs === 'curly' || hs === 'long' || hs === 'bun' || hs === 'crown') {
      for (let y = hy0 - 2; y < hy0 + 4; y++) { const t = y - (hy0 - 2), half = Math.min(hw / 2 + 1, 4 + t * 2); P(cx - half, y, half * 2, 1, hr); }
      P(hx0, hy0 + 2, 2, hs === 'long' ? 10 : 6, hr); P(hx0 + hw - 2, hy0 + 2, 2, hs === 'long' ? 10 : 6, hr);
      P(cx - 3, hy0 + 3, 6, 1, hrD);
      if (hs === 'curly') { for (let x = hx0 - 1; x < hx0 + hw + 1; x += 2) P(x, hy0 - 3 + ((x >> 1) & 1), 2, 2, hr); P(hx0 - 1, hy0 + 2, 2, 3, hr); P(hx0 + hw - 1, hy0 + 2, 2, 3, hr); }
      if (hs === 'bun') { P(cx - 3, hy0 - 6, 6, 4, hr); P(cx - 2, hy0 - 7, 4, 1, hr); P(cx - 3, hy0 - 3, 6, 1, hrD); }
      if (hs === 'crown') { P(cx - 7, hy0 - 3, 14, 2, '#e8c050'); for (let x = cx - 7; x <= cx + 6; x += 3) P(x, hy0 - 5, 1, 2, '#e8c050'); P(cx - 1, hy0 - 3, 2, 1, '#d0362a'); }
      if (hs === 'long') { P(hx0 + 1, hy0 + 2, 2, 8, hrD); }
    }
    if (hs === 'helm') { const hc = L.hc || '#6a6a74'; for (let y = hy0 - 3; y < hy0 + 5; y++) { const t = y - (hy0 - 3), half = Math.min(hw / 2 + 1, 4 + t * 2); P(cx - half, y, half * 2, 1, hc); } P(cx - 8, hy0 + 4, 2, 9, hc); P(cx + 6, hy0 + 4, 2, 9, hc); P(cx - 7, hy0 + 3, 14, 1, sh(hc, 1.3)); }
    if (hs === 'bald' && !navi) { P(cx - 3, hy0 + 1, 3, 1, sh(skin, 1.12)); }
    if (navi) { P(cx - 4, hy0 - 5, 4, 1, sh(skin, 1.1)); }
    if (has('crownlet')) { P(cx - 5, hy0 - 3, 10, 1, '#ffb43a'); P(cx - 1, hy0 - 5, 2, 2, '#ffb43a'); }
    if (hs === 'hood' || hs === 'veil') { const hc = L.hc || oc; for (let y = hy0 - 4; y < hy0 + 1; y++) { const t = y - (hy0 - 4), half = Math.min(10, 6 + t); P(cx - half, y, half * 2, 1, hc); } P(hx0 - 1, hy0, 2, hh - 3, hc); P(hx0 + hw - 1, hy0, 2, hh - 3, hc); if (hs === 'veil') { P(cx - 6, hy0 - 1, 12, 1, ac); } }
    return finish();
    function finish() {
      if (has('ghost') && !sil) { const d = g.getImageData(0, 0, PW, PH); for (let i = 3; i < d.data.length; i += 4) if (d.data[i]) d.data[i] = 170; g.putImageData(d, 0, 0); }
    }
  }
  const cache = {};
  function url(id, sil) {
    const key = id + (sil ? ':s' : '');
    if (cache[key]) return cache[key];
    const c = CHARS[id]; if (!c || typeof document === 'undefined') return '';
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
    paint(cv.getContext('2d'), c.L, sil);
    return (cache[key] = cv.toDataURL('image/png'));
  }
  function who(key) { return WHO[key] || null; }
  window.Portraits = { CHARS, WHO, url, who, PW, PH };
})();
