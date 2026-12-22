// 猟 ― WILD HARVEST  山の地形と配置（単位はメートル、北が上）
// 本州編は4エリアを一本道でつなぐ：里山・畑際 → 沢・谷筋 → 尾根・雑木林 → 深山・藪
'use strict';
(() => {
const W0 = { w: 400, h: 600 };
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const vnoise = (() => { const r = rng(77), g = []; for (let i = 0; i < 64 * 64; i++) g.push(r()); const at = (i, j) => g[((j & 63) * 64) + (i & 63)];
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (at(i, j) * (1 - sx) + at(i + 1, j) * sx) * (1 - sy) + (at(i, j + 1) * (1 - sx) + at(i + 1, j + 1) * sx) * sy; }; })();
const fbm = (x, y) => vnoise(x, y) * 0.6 + vnoise(x * 2.1 + 9, y * 2.1 + 3) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.1;
const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy; let t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
const polyDist = (x, y, pts) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(x, y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return d; };

// 足音の大きさ（倍率）と、足跡の残りやすさ
const TERR = {
  water: { noise: 0.7, track: 0, name: '沢' }, mud: { noise: 0.8, track: 1.0, name: '泥' }, path: { noise: 0.55, track: 0.4, name: '山道' },
  field: { noise: 0.8, track: 0.9, name: '畑' }, meadow: { noise: 1.3, track: 0.5, name: 'ススキ' }, grass: { noise: 0.9, track: 0.5, name: '草地' },
  cedar: { noise: 0.85, track: 0.6, name: '杉林' }, leaf: { noise: 1.45, track: 0.6, name: '落ち葉' },
  gravel: { noise: 1.25, track: 0.15, name: '河原' }, ridge: { noise: 0.95, track: 0.3, name: '尾根' }, fir: { noise: 0.8, track: 0.6, name: 'モミの林' }, moss: { noise: 1.2, track: 0.7, name: 'ブナの林床' },
  // 北海道編：雪は足音を吸い、足跡がよく残る。固い雪（クラスト）と氷は音が立ち、跡が残りにくい
  pasture: { noise: 0.85, track: 0.95, name: '雪の牧草地' }, powder: { noise: 0.6, track: 1.0, name: '深雪' }, crust: { noise: 1.3, track: 0.35, name: '固い雪' },
  ice: { noise: 1.1, track: 0.1, name: '氷' }, marsh: { noise: 1.0, track: 0.85, name: '雪の湿原' }, gorge: { noise: 1.2, track: 0.3, name: '凍った岩場' },
  conif: { noise: 0.75, track: 0.8, name: '針葉樹の林床' }, owater: { noise: 0.9, track: 0, name: '川' },
  // 四国編：赤土と泥は足跡がよく残り、枯れシダは乾くとよく鳴る
  redclay: { noise: 0.85, track: 0.95, name: '赤土の段畑' }, fern: { noise: 1.4, track: 0.5, name: '枯れシダ' }, skcedar: { noise: 0.95, track: 0.65, name: 'スギ植林' },
  nuta: { noise: 0.75, track: 1.0, name: 'ヌタ場の泥' }, kawara: { noise: 1.25, track: 0.15, name: '河原' }, clearw: { noise: 0.7, track: 0, name: '清流' },
  // マタギ編：深雪は音を吸い、締まり雪はよく鳴る。雪庇は雪の張り出しで、下に地面がない
  mtsnow: { noise: 0.55, track: 1.0, name: '深雪' }, mtcrust: { noise: 1.4, track: 0.45, name: '締まり雪' }, mtrock: { noise: 1.15, track: 0.3, name: '凍った岩場' }, mtwater: { noise: 0.85, track: 0, name: '渓流' }, seppi: { noise: 0.7, track: 0.9, name: '雪の張り出し' },
  // パタゴニア編：砂利は乾いて鳴り、草の株は足音を吸う
  ptgrav: { noise: 1.15, track: 0.75, name: '乾いた砂利地' }, ptcoi: { noise: 0.75, track: 0.55, name: 'コイロン草地' }, ptcob: { noise: 1.35, track: 0.12, name: '礫河原' }, ptred: { noise: 1.05, track: 0.25, name: '赤錆色の岩棚' }, ptwat: { noise: 0.8, track: 0, name: '氷河水の沢' },
  // モンゴル編：短い枯れ草はひづめの音を吸い、ガレ場はよく鳴る
  mnst: { noise: 0.8, track: 0.6, name: '枯れ草の草原' }, mnsc: { noise: 1.3, track: 0.2, name: 'ガレ場' }, mnla: { noise: 0.9, track: 0.7, name: 'カラマツの落ち葉' }, mnyd: { noise: 0.7, track: 0.8, name: '踏み固めた土' }
};
const AREA_NAME = { satoyama: '里山・畑際', sawa: '沢・谷筋', ridge: '尾根・雑木林', deep: '深山・藪', pasture: '牧草地・農地際', conifer: '針葉樹林', wetland: '湿原・水辺', gorge: '凍った沢・渓谷', highland: '雪原・高地', sk_stream: '清流河原・林道', sk_mikan: 'ミカン段々畑', sk_wallow: '谷底のヌタ場', sk_ridge: 'スギ植林・尾根', mt_road: '最終除雪点・マタギ小屋', mt_beech: 'ブナの谷', mt_gorge: '凍った渓流', mt_ridge: '雪庇の尾根', pt_camp: 'ガウチョのキャンプ', pt_maze: 'カラファテの迷路', pt_steppe: 'コイロンの草原', pt_gorge: '氷河の河原と岩棚', mn_camp: '冬営地', mn_steppe: 'ステップ草原', mn_larch: '白樺とカラマツの林', mn_ridge: '岩稜とマーモットの丘' };
const NOHUT = { x: -9999, y: -9999, r: 0 };

// ---- エリアごとの決まり（地形の形・木の種類・獣のねぐら・出入り口） ----
function defSatoyama() {
  const streamX = y => 135 + 42 * Math.sin(y / 85) + 16 * Math.sin(y / 31 + 1);
  const PATHS = [
    [[200, 596], [205, 560], [230, 520], [262, 470], [292, 420], [318, 360], [330, 290], [322, 220], [338, 150], [352, 80], [360, 10]],
    [[205, 560], [178, 540], [streamX(530) + 6, 530], [110, 520], [70, 495], [40, 440], [28, 380]],
    [[262, 470], [300, 470], [345, 480], [392, 478]]
  ];
  const FIELDS = [[222, 488, 80, 52], [312, 495, 76, 60], [240, 548, 52, 44], [300, 560, 90, 36], [22, 540, 70, 50]];
  const MEADOWS = [[300, 372, 34], [70, 262, 30], [258, 168, 26], [92, 438, 20]];
  const HUT = { x: 178, y: 585, r: 14 };
  const PROPS = [
    { k: 'hut', x: 178, y: 584, w: 11, h: 9.2, solid: true },
    { k: 'woodpile', x: 192, y: 583, w: 5, h: 3.1, solid: true },
    { k: 'truck_empty', x: 211, y: 586, w: 3.2, h: 6, solid: true },
    { k: 'barrel', x: 165, y: 579, w: 2.6, h: 2.6, solid: false },
    { k: 'rack', x: 178, y: 574, w: 7, h: 2, solid: false }
  ];
  const WALLOWS = [[streamX(330) + 9, 330], [streamX(410) - 8, 410], [streamX(205) + 8, 205], [228, 455]];
  const BAMBOO_GROVES = [[200, 470, 12], [372, 440, 14], [58, 515, 11], [180, 300, 10], [372, 250, 12], [30, 120, 9]];
  const fbmF = fbm;
  function inField(x, y) { const px = x + (fbmF(y / 11, 1.3) - 0.5) * 10, py = y + (fbmF(x / 11, 2.7) - 0.5) * 10; return FIELDS.some(([fx, fy, fw, fh]) => px >= fx && px <= fx + fw && py >= fy && py <= fy + fh); }
  function meadowAt(x, y) { return MEADOWS.some(([mx, my, r]) => Math.hypot(x - mx, y - my) < r * (0.82 + 0.3 * fbm(x / 9, y / 9))); }
  function terrain(x, y) {
    const ds = Math.abs(x - streamX(y));
    if (ds < 1.8) return 'water';
    for (const [wx, wy] of WALLOWS) if (Math.hypot(x - wx, y - wy) < 4.5) return 'mud';
    if (ds < 5 && fbm(x / 6, y / 6) > 0.52) return 'mud';
    for (const p of PATHS) if (polyDist(x, y, p) < 1.4) return 'path';
    if (inField(x, y)) return 'field';
    if (meadowAt(x, y)) return 'meadow';
    if (y > 458 + (fbm(x / 30, 7.1) - 0.5) * 80 + (fbm(x / 8, 3.3) - 0.5) * 18) return 'grass';
    if ((x / 128) ** 2 + (y / 228) ** 2 < 1 + (fbm(x / 22, y / 22) - 0.5) * 1.1) return 'cedar';
    return 'leaf';
  }
  return {
    id: 'satoyama', seed: 1115, streamX, PATHS, FIELDS, MEADOWS, HUT, PROPS, WALLOWS, BAMBOO_GROVES, terrain,
    treeMax: 2300, treeDens: (t, x, y) => t === 'cedar' ? 0.95 : t === 'grass' ? 0.06 : 0.42 + 0.5 * fbm(x / 40, y / 40),
    treePick: (q) => q < 0.5 ? 'tree_oak' : q < 0.72 ? 'tree_maple' : q < 0.92 ? 'tree_ginkgo' : 'tree_bare',
    bushMax: 760, bushP: t => t === 'grass' ? 0.25 : t === 'cedar' ? 0.5 : 0.6,
    rockMax: 160, rockYk: 0.75, rockP: (x, y) => (y < 160 ? 0.5 : 0.12) * (Math.abs(x - streamX(y)) < 10 ? 3 : 1), rockR: y => y < 160 ? 2.2 : 1.2, rockSpr: (R) => 'rock_' + 'abcde'[Math.floor(R() * 5)],
    logMax: 14, logSpr: R => 'log_' + 'ab'[Math.floor(R() * 2)],
    HOMES: {
      boar: [[WALLOWS[0][0], WALLOWS[0][1]], [228, 455]], deer: [[300, 372], [258, 168], [70, 262]],
      pheasant: [[92, 438], [345, 520]], monkey: [[352, 515]], crow: [[262, 520]], starling: [[330, 545]], sparrow: [[245, 562]], kyon: [[100, 470]], dove: [[300, 300]]
    },
    EXITS: { top: { x: 360, to: 'sawa' } }
  };
}
function defSawa() {
  const streamX = y => 215 + 55 * Math.sin(y / 110) + 20 * Math.sin(y / 37 + 2);
  // 山道：入口(下)は沢の東岸を登り、中ほどの浅瀬で西岸へ渡って、上の出口へ
  const trail = [[360, 600], [352, 575]];
  for (let y = 560; y >= 40; y -= 20) { const side = y > 300 ? 1 : -1; trail.push([streamX(y) + side * (24 + 6 * Math.sin(y / 23)), y]); }
  trail.push([120, 18], [120, 0]);
  const PATHS = [trail];
  const WALLOWS = [[streamX(520) + 14, 520], [streamX(150) - 15, 150]];
  const BAMBOO_GROVES = [[60, 470, 11], [340, 200, 10], [330, 420, 9]];
  function terrain(x, y) {
    const ds = Math.abs(x - streamX(y)), w = 3.2 + 1.2 * Math.sin(y / 47);
    if (ds < w) return 'water';
    for (const [wx, wy] of WALLOWS) if (Math.hypot(x - wx, y - wy) < 4) return 'mud';
    for (const p of PATHS) if (polyDist(x, y, p) < 1.3) return 'path';
    if (ds < 10 + 6 * fbm(x / 14, y / 14)) return 'gravel';
    if (ds < 16 && fbm(x / 6, y / 6) > 0.6) return 'mud';
    if (fbm(x / 60 + 5, y / 60) > 0.6) return 'cedar';
    return 'leaf';
  }
  return {
    id: 'sawa', seed: 2207, streamX, PATHS, FIELDS: [], MEADOWS: [], HUT: NOHUT, PROPS: [], WALLOWS, BAMBOO_GROVES, terrain,
    treeMax: 2100, treeDens: (t, x, y) => t === 'cedar' ? 0.9 : t === 'gravel' ? 0 : 0.5 + 0.35 * fbm(x / 40, y / 40),
    treePick: q => q < 0.3 ? 'tree_oak' : q < 0.55 ? 'tree_maple' : q < 0.85 ? 'beech' : 'tree_bare',
    bushMax: 640, bushP: t => t === 'cedar' ? 0.45 : t === 'gravel' ? 0 : 0.55,
    rockMax: 300, rockYk: 1, rockP: (x, y) => Math.abs(x - streamX(y)) < 16 ? 0.7 : 0.12, rockR: () => 1.6, rockSpr: (R, x, y) => Math.abs(x - streamX(y)) < 16 ? (R() < 0.55 ? 'riverrocks' : 'boulder') : (R() < 0.4 ? 'boulder' : 'rock_' + 'abcde'[Math.floor(R() * 5)]),
    rockOnGravel: true,
    logMax: 22, logSpr: R => R() < 0.6 ? 'mosslog' : 'log_' + 'ab'[Math.floor(R() * 2)],
    HOMES: { badger: [[streamX(450) + 22, 450], [streamX(190) - 24, 190]], bear: [[335, 110]], deer: [[70, 400], [330, 270]], boar: [[WALLOWS[0][0], WALLOWS[0][1]]], dove: [[90, 230]] },
    EXITS: { bottom: { x: 360, to: 'satoyama' }, top: { x: 120, to: 'ridge' } }
  };
}
function defRidge() {
  const ridgeX = y => 120 + (600 - y) * 0.27 + 25 * Math.sin(y / 70);
  const trail = []; for (let y = 600; y >= 0; y -= 20) trail.push([ridgeX(y) + 6 * Math.sin(y / 31), y]);
  trail[0] = [120, 600]; trail[trail.length - 1] = [282, 0];
  const PATHS = [trail];
  const MEADOWS = [[60, 470, 26], [320, 420, 30], [80, 220, 24], [340, 150, 22], [200, 330, 18]];
  const BAMBOO_GROVES = [[30, 330, 10], [370, 290, 11]];
  function meadowAt(x, y) { return MEADOWS.some(([mx, my, r]) => Math.hypot(x - mx, y - my) < r * (0.82 + 0.3 * fbm(x / 9, y / 9))); }
  function terrain(x, y) {
    for (const p of PATHS) if (polyDist(x, y, p) < 1.3) return 'path';
    if (Math.abs(x - ridgeX(y)) < 14 + 10 * fbm(x / 17, y / 17)) return 'ridge';
    if (meadowAt(x, y)) return 'meadow';
    return 'leaf';
  }
  return {
    id: 'ridge', seed: 3319, streamX: () => -9999, ridgeX, PATHS, FIELDS: [], MEADOWS, HUT: NOHUT, PROPS: [], WALLOWS: [], BAMBOO_GROVES, terrain,
    treeMax: 1900, treeDens: (t, x, y) => t === 'ridge' ? 0.3 : 0.45 + 0.4 * fbm(x / 40, y / 40),
    treePick: (q, t) => t === 'ridge' ? 'pine' : q < 0.4 ? 'tree_oak' : q < 0.7 ? 'tree_maple' : q < 0.85 ? 'pine' : 'tree_bare',
    bushMax: 620, bushP: t => t === 'ridge' ? 0.25 : 0.55,
    rockMax: 170, rockYk: 1, rockP: (x, y) => Math.abs(x - ridgeX(y)) < 22 ? 0.55 : 0.06, rockR: () => 1.8, rockSpr: R => R() < 0.5 ? 'boulder' : 'rock_' + 'abcde'[Math.floor(R() * 5)],
    rockOnGravel: false,
    logMax: 16, logSpr: R => 'log_' + 'ab'[Math.floor(R() * 2)],
    HOMES: { deer: [[60, 440], [330, 360], [90, 160]], monkey: [[300, 490]], kyon: [[345, 200]], dove: [[210, 300], [70, 280]], pheasant: [[320, 420]], crow: [[200, 520]] },
    EXITS: { bottom: { x: 120, to: 'sawa' }, top: { x: 282, to: 'deep' } }
  };
}
function defDeep() {
  const streamX = y => 92 + 28 * Math.sin(y / 60) + 10 * Math.sin(y / 23);
  const PATHS = [[[282, 600], [270, 560], [240, 520], [250, 470], [220, 420], [235, 360], [205, 300], [215, 240], [190, 180], [200, 120], [185, 70]]];
  const WALLOWS = [[streamX(300) + 8, 300], [streamX(470) + 7, 470]];
  const BAMBOO_GROVES = [[300, 520, 14], [330, 380, 13], [150, 420, 12], [290, 250, 14], [120, 120, 12], [330, 90, 11], [60, 560, 10], [260, 160, 9]];
  function terrain(x, y) {
    const ds = Math.abs(x - streamX(y));
    if (ds < 1.4) return 'water';
    for (const [wx, wy] of WALLOWS) if (Math.hypot(x - wx, y - wy) < 4) return 'mud';
    for (const p of PATHS) if (polyDist(x, y, p) < 1.0) return 'path';
    if (ds < 4 && fbm(x / 6, y / 6) > 0.55) return 'mud';
    if (fbm(x / 55 + 11, y / 55 + 4) > 0.58) return 'fir';
    return 'moss';
  }
  return {
    id: 'deep', seed: 4421, streamX, PATHS, FIELDS: [], MEADOWS: [], HUT: NOHUT, PROPS: [], WALLOWS, BAMBOO_GROVES, terrain,
    treeMax: 2500, treeDens: (t, x, y) => t === 'fir' ? 0.85 : 0.55 + 0.35 * fbm(x / 40, y / 40),
    treePick: (q, t) => t === 'fir' ? 'fir' : q < 0.6 ? 'beech' : q < 0.78 ? 'tree_oak' : q < 0.9 ? 'tree_maple' : 'tree_bare',
    bushMax: 1100, bushP: t => t === 'fir' ? 0.55 : 0.85,
    rockMax: 140, rockYk: 1, rockP: () => 0.15, rockR: () => 1.9, rockSpr: R => R() < 0.5 ? 'boulder' : 'rock_' + 'abcde'[Math.floor(R() * 5)],
    rockOnGravel: false,
    logMax: 26, logSpr: R => R() < 0.7 ? 'mosslog' : 'log_' + 'ab'[Math.floor(R() * 2)],
    HOMES: { bear: [[120, 200], [310, 130]], badger: [[100, 420]], deer: [[260, 320], [160, 500]], boar: [[WALLOWS[0][0], WALLOWS[0][1]]] },
    EXITS: { bottom: { x: 282, to: 'ridge' } }
  };
}

// ==== 北海道編：牧草地・農地際 → 針葉樹林 → 湿原・水辺 → 凍った沢・渓谷 → 雪原・高地 ====
const HKBASE = { base: 'powder', bushSpr: R => 'sasa_snow', bambooSpr: R => R() < 0.7 ? 'sasa_snow' : 'todomatsu', groveName: '笹藪', grassSpr: R => 'yoshi', logOn: ['powder', 'conif', 'marsh', 'pasture'], logSpr: R => 'log_snow', thickConifer: true, conifers: ['ezomatsu', 'todomatsu'],
  SIGNKINDS: [['ezoshika', ['bark_strip', 'deerbed']], ['higuma', ['dung_bear', 'dung_bear']]], pathName: '農道', hk: true };
function trailBetween(x0, x1, seed, wig) { const r = rng(seed), pts = []; for (let y = 600; y >= 0; y -= 25) { const k = (600 - y) / 600; pts.push([x0 + (x1 - x0) * (k * k * (3 - 2 * k)) + (y > 15 && y < 585 ? (r() - 0.5) * wig : 0), y]); } return pts; }
function defPasture() {
  const roadN = [[200, 600], [200, 560], [196, 480], [204, 400], [198, 300], [205, 200], [200, 100], [200, 0]];
  const PATHS = [roadN, [[198, 300], [120, 300], [40, 304], [0, 304]], [[204, 400], [300, 402], [400, 398]], [[205, 200], [320, 196]]];
  // 防風林（カラマツの並木）の線
  const BREAKS = [[[0, 450], [180, 452]], [[220, 520], [400, 520]], [[0, 160], [180, 158]], [[220, 300], [400, 300]], [[60, 40], [60, 280]], [[340, 30], [340, 180]]];
  const nearBreak = (x, y) => BREAKS.some(b => polyDist(x, y, b) < 5);
  function terrain(x, y) {
    for (const p of PATHS) if (polyDist(x, y, p) < 1.8) return 'path';
    if (nearBreak(x, y)) return 'powder';
    if (fbm(x / 45 + 3, y / 45 + 8) > 0.63) return 'powder';
    return 'pasture';
  }
  const r = rng(5199), bales = [], fences = [];
  for (let i = 0; i < 200 && bales.length < 22; i++) { const x = 20 + r() * 360, y = 30 + r() * 500; if (terrain(x, y) !== 'pasture' || Math.hypot(x - 200, y - 585) < 40 || PATHS.some(p => polyDist(x, y, p) < 6)) continue; for (let k = 0; k < (r() < 0.4 ? 3 : 1); k++) bales.push({ x: x + k * 2.9, y: y + (r() - 0.5), r: 1.3, spr: 'haybale', rot: 0, fixedRot: true }); }
  for (const [x0, x1, y] of [[150, 196, 360], [208, 260, 360], [150, 196, 250], [208, 290, 250], [208, 260, 460], [140, 196, 520]]) for (let x = x0; x < x1; x += 5.6) fences.push({ x: x + 2.8, y, len: 5.6, rot: 0, spr: 'fence', fixedRot: true });
  return Object.assign({}, HKBASE, {
    id: 'pasture', seed: 5101, streamX: () => -9999, PATHS, FIELDS: [], MEADOWS: [], HUT: { x: 200, y: 585, r: 14 }, WALLOWS: [], BAMBOO_GROVES: [[30, 520, 10], [370, 60, 11], [110, 230, 9]], terrain,
    PROPS: [{ k: 'hut_hk', x: 186, y: 582, w: 10, h: 12.3, solid: true }, { k: 'truck_hk_empty', x: 212, y: 586, w: 3.2, h: 6.3, solid: true, truck: true }],
    START: { x: 200, y: 566 },
    treeMax: 1100, treeDens: (t, x, y) => nearBreak(x, y) ? 0.95 : t === 'powder' ? 0.22 : 0, treePick: (q, t, x, y) => nearBreak(x, y) ? (q < 0.75 ? 'karamatsu' : 'ezomatsu') : (q < 0.8 ? 'shirakaba' : 'ezomatsu'),
    bushMax: 140, bushP: t => t === 'powder' ? 0.35 : 0.02,
    rockMax: 0, rockYk: 1, rockP: () => 0, rockR: () => 1, rockSpr: () => 'rock_snowcap', fixedRocks: bales, fixedLogs: fences,
    logMax: 6,
    HOMES: { ezoshika: [[90, 230], [300, 140], [320, 380], [100, 380]], fox: [[120, 420], [330, 250]], raccoon: [[60, 530], [350, 560]], hare: [[40, 100], [370, 470]], eagle: [[60, 140]] },
    EXITS: { top: { x: 200, to: 'conifer' } }
  });
}
function defConifer() {
  const trail = trailBetween(200, 120, 61, 40);
  const PATHS = [trail];
  function terrain(x, y) {
    for (const p of PATHS) if (polyDist(x, y, p) < 1.2) return 'path';
    if (fbm(x / 38 + 21, y / 38 + 5) > 0.64) return 'powder'; // 林の中の小さな開け
    return 'conif';
  }
  return Object.assign({}, HKBASE, {
    id: 'conifer', seed: 5202, streamX: () => -9999, PATHS, FIELDS: [], MEADOWS: [], HUT: NOHUT, PROPS: [], WALLOWS: [], BAMBOO_GROVES: [[330, 520, 12], [60, 380, 12], [300, 250, 11], [90, 120, 10], [230, 60, 9]], terrain, base: 'conif',
    treeMax: 2600, treeDens: (t, x, y) => t === 'conif' ? 0.72 + 0.2 * fbm(x / 30, y / 30) : 0.12, treePick: (q, t) => t === 'powder' ? (q < 0.7 ? 'shirakaba' : 'todomatsu') : q < 0.55 ? 'ezomatsu' : q < 0.92 ? 'todomatsu' : 'shirakaba',
    bushMax: 700, bushP: t => t === 'conif' ? 0.5 : 0.3,
    rockMax: 60, rockYk: 1, rockP: () => 0.1, rockR: () => 1.4, rockSpr: () => 'rock_snowcap',
    logMax: 30,
    HOMES: { ezoshika: [[300, 430], [100, 250]], hare: [[150, 480], [320, 200], [70, 120]], tanuki: [[260, 320]], risu: [[200, 390], [110, 170], [300, 110]], owl: [[240, 210]] },
    EXITS: { bottom: { x: 200, to: 'pasture' }, top: { x: 120, to: 'wetland' } }
  });
}
function defWetland() {
  const streamX = y => 230 + 70 * Math.sin(y / 120) + 18 * Math.sin(y / 41 + 1);
  const trail = trailBetween(120, 300, 73, 30);
  const PATHS = [trail];
  // 川が全部凍っている所（渡れる）：山道が川を渡るあたり
  const crossY = []; for (let y = 10; y < 590; y += 2) { const tx = trail.reduce((b, p) => Math.abs(p[1] - y) < Math.abs(b[1] - y) ? p : b)[0]; if (Math.abs(tx - streamX(y)) < 4) crossY.push(y); }
  const frozen = y => crossY.some(c => Math.abs(c - y) < 16) || fbm(3.3, y / 40) < 0.36;
  const MEADOWS = []; { const r = rng(5390); for (let i = 0; i < 26; i++) { const y = 20 + r() * 560, s = r() < 0.5 ? -1 : 1; MEADOWS.push([streamX(y) + s * (12 + r() * 30), y, 7 + r() * 8]); } }
  function terrain(x, y) {
    const ds = Math.abs(x - streamX(y)), w = 4.5 + 1.5 * Math.sin(y / 53);
    for (const p of PATHS) if (ds > w + 3 && polyDist(x, y, p) < 1.2) return 'path';
    if (ds < w) return frozen(y) ? 'ice' : 'owater';
    if (ds < w + 3.5) return 'ice';
    if (ds < 55 + 25 * fbm(x / 40, y / 40)) return 'marsh';
    return 'powder';
  }
  return Object.assign({}, HKBASE, {
    id: 'wetland', seed: 5303, streamX, PATHS, FIELDS: [], MEADOWS, grassOn: 'marsh', HUT: NOHUT, PROPS: [], WALLOWS: [], BAMBOO_GROVES: [[40, 420, 11], [360, 140, 11], [370, 470, 10]], terrain,
    treeMax: 900, treeDens: (t, x, y) => t === 'marsh' ? 0.05 : t === 'powder' ? 0.45 : 0, treePick: (q, t) => t === 'marsh' ? 'yachihannoki' : q < 0.5 ? 'shirakaba' : q < 0.8 ? 'yachihannoki' : 'ezomatsu',
    bushMax: 240, bushP: t => t === 'powder' ? 0.4 : t === 'marsh' ? 0.08 : 0,
    rockMax: 0, rockYk: 1, rockP: () => 0, rockR: () => 1, rockSpr: () => 'rock_snowcap', fixedRocks: (() => { const o = [], r = rng(5311); for (let i = 0; i < 16; i++) { const y = 30 + r() * 540; o.push({ x: streamX(y) + (r() - 0.5) * 6, y, r: 1.1 + r() * 0.6, spr: 'iceslab', rot: r() * 6.28, low: true }); } return o; })(),
    logMax: 12,
    HOMES: { mallard: [[streamX(150), 150], [streamX(330), 330], [streamX(480), 480]], swan: [[streamX(250), 250], [streamX(420), 420]], eagle: [[streamX(400) + 34, 400]], fox: [[90, 300]], raccoon: [[330, 520]], tanuki: [[60, 460]], ezoshika: [[350, 200]] },
    EXITS: { bottom: { x: 120, to: 'conifer' }, top: { x: 300, to: 'gorge' } }
  });
}
function defGorge() {
  const streamX = y => 200 + 45 * Math.sin(y / 90) + 12 * Math.sin(y / 27);
  const trail = []; for (let y = 600; y >= 0; y -= 20) trail.push([streamX(y) + 9 + 3 * Math.sin(y / 17), y]); trail[0] = [300, 600]; trail.splice(1, 0, [280, 585], [streamX(560) + 9, 560]); trail[trail.length - 1] = [200, 0];
  const PATHS = [trail];
  const wallD = y => 26 + 8 * Math.sin(y / 37 + 2);
  function terrain(x, y) {
    const ds = Math.abs(x - streamX(y));
    for (const p of PATHS) if (ds > 3 && polyDist(x, y, p) < 1.0) return 'path';
    if (ds < 2.6) return fbm(x / 5, y / 5) > 0.68 ? 'owater' : 'ice';
    if (ds < wallD(y)) return 'gorge';
    return 'powder';
  }
  const walls = [], r = rng(5419);
  for (let y = 4; y < 596; y += 3.2) for (const s of [-1, 1]) { const d = wallD(y) + r() * 3; if (y > 590 && s > 0) continue; if (y < 12 && s < 0 && Math.abs(streamX(y) - d - 200) < 16) continue; walls.push({ x: streamX(y) + s * d, y, r: 1.8 + r() * 1.6, spr: r() < 0.55 ? 'rock_ice' : 'rock_snowcap', rot: r() * 6.28 }); }
  // 崖の切れ目（谷から外へ出られる所）
  const gaps = [[150, -1], [420, 1], [300, -1]]; const W2 = walls.filter(w => !gaps.some(([gy, gs]) => Math.abs(w.y - gy) < 9 && Math.sign(w.x - streamX(w.y)) === gs));
  return Object.assign({}, HKBASE, {
    id: 'gorge', seed: 5404, streamX, PATHS, FIELDS: [], MEADOWS: [], HUT: NOHUT, PROPS: [], WALLOWS: [], BAMBOO_GROVES: [[60, 300, 10], [350, 480, 10], [340, 120, 9]], terrain,
    treeMax: 1300, treeDens: (t, x, y) => t === 'powder' ? 0.55 : t === 'gorge' ? 0.04 : 0, treePick: q => q < 0.6 ? 'ezomatsu' : q < 0.85 ? 'todomatsu' : 'shirakaba',
    bushMax: 300, bushP: t => t === 'powder' ? 0.4 : 0.05,
    rockMax: 90, rockYk: 1, rockP: (x, y) => Math.abs(x - streamX(y)) < 20 ? 0.6 : 0.05, rockR: () => 1.2, rockSpr: R => R() < 0.6 ? 'rock_ice' : 'rock_snowcap', rockOnGravel: false, fixedRocks: W2,
    logMax: 14,
    HOMES: { tanuki: [[streamX(450) + 14, 450]], hare: [[60, 200], [340, 380]], ezoshika: [[330, 150], [70, 430]], eagle: [[streamX(250) - 10, 250]], higuma: [[330, 70]] },
    EXITS: { bottom: { x: 300, to: 'wetland' }, top: { x: 200, to: 'highland' } }
  });
}
function defHighland() {
  const trail = trailBetween(200, 220, 97, 60).filter(p => p[1] > 380); trail.push([230, 380]);
  const PATHS = [trail];
  const MEADOWS = []; { const r = rng(5590); for (let i = 0; i < 40; i++) MEADOWS.push([r() * 400, r() * 600, 4 + r() * 5]); }
  function terrain(x, y) {
    for (const p of PATHS) if (polyDist(x, y, p) < 1.0) return 'path';
    if (fbm(x / 26 + 40, y / 26 + 2) > 0.58) return 'powder';
    return 'crust';
  }
  return Object.assign({}, HKBASE, {
    id: 'highland', seed: 5505, streamX: () => -9999, PATHS, FIELDS: [], MEADOWS, grassOn: 'any', grassSpr: () => 'snowdrift', HUT: NOHUT, PROPS: [], WALLOWS: [], BAMBOO_GROVES: [[80, 200, 9], [320, 330, 9], [150, 470, 8]], terrain, base: 'crust',
    treeMax: 260, treeDens: (t, x, y) => fbm(x / 50 + 7, y / 50 + 1) > 0.6 ? 0.5 : 0.02, treePick: q => q < 0.8 ? 'ezomatsu' : 'todomatsu',
    bushMax: 60, bushP: () => 0.15,
    rockMax: 140, rockYk: 1, rockP: (x, y) => fbm(x / 35 + 2, y / 35 + 9) > 0.55 ? 0.7 : 0.05, rockR: () => 2.2, rockSpr: R => R() < 0.7 ? 'rock_snowcap' : 'rock_ice', rockOnGravel: false,
    logMax: 0,
    HOMES: { higuma: [[200, 140], [90, 300]], ezoshika: [[300, 430], [120, 510]], hare: [[320, 250]], fox: [[200, 460]], eagle: [[330, 80]] },
    EXITS: { bottom: { x: 220, to: 'gorge' } }
  });
}
// ==== 四国編：清流河原・林道ゲート → 放棄ミカン段々畑 → 谷底のヌタ場・枯れシダ → スギ植林と尾根 ====
// elev(x,y) は標高(m)。斜面の向きと急さはここから求める（登りは遅く疲れ、下りは滑る）
const SKBASE = { sk: true, base: 'fern', bushSpr: R => 'bush_' + 'abcd'[Math.floor(R() * 4)], grassSpr: R => R() < 0.6 ? 'fern_d' : R() < 0.6 ? 'fern_g' : R() < 0.75 ? 'susuki_o' : 'susuki_g', groveName: '竹藪', logOn: ['fern', 'skcedar', 'leaf'], logSpr: R => R() < 0.4 ? 'mosslog' : 'log_' + 'ab'[Math.floor(R() * 2)],
  SIGNKINDS: [['oboar', ['dig', 'dung_boar']], ['boar', ['dig', 'rublog']], ['yboar', ['dig', 'dung_boar']], ['deer', ['browse', 'dung_deer']]] };
function defSkStream() {
  const streamX = y => 150 + 60 * Math.sin(y / 105 + 0.6) + 14 * Math.sin(y / 33);
  // 林道：小屋から東岸をゲート(y=300)まで。その先は山道で、浅瀬を渡って段々畑へ
  const road = [[200, 596], [212, 560], [250, 510], [282, 450], [292, 390], [284, 330], [276, 300]];
  const fy = 196, trail = [[276, 300], [262, 262], [streamX(fy) + 22, fy + 6], [streamX(fy) + 7, fy], [streamX(fy) - 7, fy], [streamX(fy) - 24, fy - 8], [110, 130], [120, 70], [130, 20], [130, 0]];
  const PATHS = [road, trail], WALLOWS = [[60, 380]];
  const MEADOWS = [[330, 540, 22], [350, 220, 26], [50, 250, 20], [230, 90, 24], [60, 520, 18]];
  function terrain(x, y) {
    const ds = Math.abs(x - streamX(y)), w = 5 + 1.6 * Math.sin(y / 49);
    if (ds < w) return 'clearw';
    for (const [wx, wy] of WALLOWS) if (Math.hypot(x - wx, y - wy) < 4.5) return 'nuta';
    if (polyDist(x, y, road) < 2.0) return 'path';
    if (polyDist(x, y, trail) < 1.2) return 'path';
    if (ds < w + 9 + 9 * fbm(x / 16, y / 16)) return 'kawara';
    if (fbm(x / 55 + 5, y / 55 + 3) > 0.55) return 'skcedar';
    return 'fern';
  }
  const logs = [];
  for (const [x, y] of [[306, 470], [312, 440], [314, 410], [312, 380]]) logs.push({ x, y, len: 9, rot: 0, spr: 'guardrail', wall: true, wr: 0.5 });
  return Object.assign({}, SKBASE, {
    id: 'sk_stream', seed: 6101, streamX, streamW: y => 5 + 1.6 * Math.sin(y / 49), PATHS, FIELDS: [], MEADOWS, grassOn: 'fern', HUT: { x: 200, y: 585, r: 14 }, WALLOWS, BAMBOO_GROVES: [[330, 470, 12], [50, 450, 11], [350, 120, 11]], terrain,
    PROPS: [{ k: 'hut', x: 186, y: 583, w: 11, h: 9.2, solid: true }, { k: 'truck_empty', x: 214, y: 585, w: 3.2, h: 6, solid: true, truck: true }, { k: 'dogcage', x: 175, y: 577, w: 3.6, h: 2.8, solid: true }, { k: 'firewood', x: 173, y: 586, w: 4, h: 2.7, solid: true }, { k: 'basket', x: 196, y: 592, w: 2.6, h: 2, solid: false }, { k: 'rindogate', x: 276, y: 300, w: 8, h: 2, solid: false }],
    START: { x: 206, y: 570 }, truckMinY: 303, fixedLogs: logs,
    elev: (x, y) => { const d = Math.abs(x - streamX(y)); return (600 - y) * 0.06 + Math.max(0, d - 20) * 0.22 + 7 * fbm(x / 50, y / 50); },
    treeMax: 1500, treeDens: (t, x, y) => t === 'skcedar' ? 0.75 : t === 'kawara' ? 0 : 0.34 + 0.3 * fbm(x / 40, y / 40),
    treePick: (q, t) => t === 'skcedar' ? 'cedar_' + 'abc'[Math.floor(q * 3)] : q < 0.4 ? 'tree_oak' : q < 0.6 ? 'tree_maple' : q < 0.85 ? 'cedar_a' : 'tree_bare',
    bushMax: 420, bushP: t => t === 'kawara' ? 0 : 0.5,
    rockMax: 260, rockYk: 1, rockP: (x, y) => Math.abs(x - streamX(y)) < 18 ? 0.55 : 0.08, rockR: () => 1.4, rockSpr: (R, x, y) => Math.abs(x - streamX(y)) < 18 ? (R() < 0.5 ? 'riverrocks' : 'boulder') : 'rock_' + 'abcde'[Math.floor(R() * 5)],
    rockOnGravel: 'kawara', logMax: 12,
    HOMES: { nousagi: [[330, 540], [350, 220], [60, 520]], kawasemi: [[streamX(430) + 9, 430], [streamX(120) - 9, 120]], deer: [[340, 210], [60, 260]], boar: [[60, 380]], yamadori: [[230, 90]] },
    EXITS: { top: { x: 130, to: 'sk_mikan' } }
  });
}
function defSkMikan() {
  const trail = [[130, 600], [130, 585], [126, 556], [150, 530], [196, 500], [190, 470], [240, 446], [262, 416], [236, 386], [180, 360], [150, 330], [170, 300], [226, 276], [250, 246], [220, 216], [170, 192], [180, 160], [230, 130], [262, 96], [280, 50], [290, 20], [290, 0]];
  const PATHS = [trail], WALLOWS = [[345, 300]];
  // 段：石垣の列。山道の所と、所々の崩れ（猪が通り道にしている）だけ抜けられる
  const ROWS = [540, 484, 430, 372, 314, 258, 202, 146], r = rng(6299), logs = [], bushes = [], drops = [], rowsX = [];
  const nearTrail = (x, y, p) => polyDist(x, y, trail) < p;
  ROWS.forEach((y0, i) => {
    const x0 = 34 + r() * 30, x1 = 330 + r() * 36; rowsX.push([x0, x1]);
    for (let x = x0; x < x1; x += 13.4) { const cx = x + 6.7, y = y0 + 3 * Math.sin(cx / 40 + i); if (nearTrail(cx, y, 9.5)) continue; const broken = r() < 0.2; logs.push(broken ? { x: cx, y, len: 13.8, rot: 0, spr: 'wallbroken', wall: true, gap: [-2.6, 3.0], wr: 0.75 } : { x: cx, y, len: 13.8, rot: 0, spr: 'stonewall', wall: true, wr: 0.75 }); }
    // 段の上（山側）にミカンの木を並べる
    for (const off of [-14, -30]) for (let x = x0 + 5; x < x1; x += 11) { const tx = x + (r() - 0.5) * 3, ty = y0 + off + (r() - 0.5) * 3; if (ty < 20 || nearTrail(tx, ty, 5) || r() < 0.28) continue; const fruit = r() < 0.6; bushes.push({ x: tx, y: ty, r: 1.9 + r() * 0.5, spr: fruit ? 'mikan_a' : 'mikan_b', rot: r() * 6.28, mikan: true }); if (fruit && r() < 0.3) drops.push({ k: 'mikan_drop', sp: 'boar', x: tx + (r() - 0.5) * 6, y: ty + 3 + r() * 2, rot: r() * 6.28 }); }
  });
  // 畑のいちばん下は獣よけの金網（所々あいている）
  for (const x of [48, 57.4, 66.8, 85.6, 178, 187.4, 206.2, 215.6, 225, 262, 271.4, 280.8, 318]) logs.push({ x, y: 570, len: 9.4, rot: 0, spr: 'meshfence', wall: true, wr: 0.5 });
  function terrain(x, y) {
    for (const [wx, wy] of WALLOWS) if (Math.hypot(x - wx, y - wy) < 4.5) return 'nuta';
    if (polyDist(x, y, trail) < 1.2) return 'path';
    const e = 18 * (fbm(x / 20, y / 20) - 0.5);
    if (x > 26 + e && x < 372 + e && y > 112 + e && y < 556 + e) return fbm(x / 24 + 8, y / 24 + 2) > 0.62 ? 'fern' : 'redclay';
    return y < 100 || fbm(x / 40, y / 40) > 0.5 ? 'skcedar' : 'fern';
  }
  return Object.assign({}, SKBASE, {
    id: 'sk_mikan', seed: 6202, streamX: () => -9999, PATHS, FIELDS: [], MEADOWS: [[60, 505, 14], [320, 400, 15], [80, 280, 16], [300, 170, 14], [340, 520, 14]], grassOn: 'fern', grassAny: ['fern', 'redclay'], HUT: NOHUT, WALLOWS, BAMBOO_GROVES: [[384, 420, 11], [16, 340, 10], [30, 80, 11]], terrain, base: 'redclay',
    PROPS: [{ k: 'basket', x: 140, y: 548, w: 2.6, h: 2, solid: false }, { k: 'basket', x: 300, y: 340, w: 2.6, h: 2, solid: false }], fixedLogs: logs, fixedBushes: bushes, fixedSigns: drops,
    SPOTS: [{ k: 'village', x: 146, y: 545, name: '集落の人' }],
    elev: (x, y) => (600 - y) * 0.30 + 9 * fbm(x / 60, y / 60),
    treeMax: 700, treeDens: (t, x, y) => t === 'skcedar' ? 0.75 : t === 'fern' ? 0.25 : 0.015, treePick: (q, t) => t === 'skcedar' ? 'cedar_' + 'abc'[Math.floor(q * 3)] : q < 0.4 ? 'tree_oak' : q < 0.7 ? 'tree_maple' : 'tree_bare',
    bushMax: 170, bushP: t => t === 'fern' ? 0.4 : t === 'skcedar' ? 0.4 : 0.05,
    rockMax: 70, rockYk: 1, rockP: () => 0.06, rockR: () => 1.1, rockSpr: R => 'rock_' + 'abcde'[Math.floor(R() * 5)], logMax: 6,
    HOMES: { oboar: [[300, 230]], yboar: [[110, 340], [320, 460]], boar: [[70, 210]], monkey: [[330, 130]], deer: [[60, 60]], yamadori: [[340, 60]] },
    EXITS: { bottom: { x: 130, to: 'sk_stream' }, top: { x: 290, to: 'sk_wallow' } }
  });
}
function defSkWallow() {
  const streamX = y => 185 + 40 * Math.sin(y / 88 + 1.4) + 12 * Math.sin(y / 29);
  const trail = [[290, 600], [288, 580]]; for (let y = 550; y >= 60; y -= 24) { const s = y > 330 ? 1 : -1; trail.push([streamX(y) + s * (22 + 7 * Math.sin(y / 25)), y]); } trail.push([110, 24], [110, 0]);
  const PATHS = [trail];
  const WALLOWS = [[streamX(500) + 10, 500], [streamX(404) - 11, 404], [streamX(292) + 12, 292], [streamX(214) + 9, 214], [streamX(120) + 12, 120], [312, 350], [70, 236]];
  const MEADOWS = []; { const r = rng(6390); for (let i = 0; i < 26; i++) MEADOWS.push([20 + r() * 360, 20 + r() * 560, 8 + r() * 9]); }
  function terrain(x, y) {
    const ds = Math.abs(x - streamX(y));
    if (ds < 1.6 + 0.4 * Math.sin(y / 21)) return 'clearw';
    for (const [wx, wy] of WALLOWS) if (Math.hypot(x - wx, y - wy) < 6 + 2 * fbm(x / 4, y / 4)) return 'nuta';
    if (polyDist(x, y, trail) < 1.1) return 'path';
    if (ds < 11 + 8 * fbm(x / 13, y / 13) && fbm(x / 9 + 2, y / 9) > 0.42) return 'nuta';
    if (fbm(x / 50 + 14, y / 50 + 6) > 0.6) return 'skcedar';
    return 'fern';
  }
  return Object.assign({}, SKBASE, {
    id: 'sk_wallow', seed: 6303, streamX, streamW: () => 1.8, PATHS, FIELDS: [], MEADOWS, grassOn: 'fern', HUT: { x: 312, y: 556, r: 14 }, START: { x: 302, y: 572 }, PROPS: [{ k: 'hut', x: 314, y: 553, w: 8.4, h: 7, solid: true }, { k: 'firewood', x: 322, y: 556, w: 4, h: 2.7, solid: true }, { k: 'rack', x: 312, y: 560, w: 6, h: 1.8, solid: false }], WALLOWS, wallowSpr: 'nutaba', BAMBOO_GROVES: [[330, 480, 13], [50, 420, 12], [320, 180, 13], [40, 110, 11]], terrain,
    elev: (x, y) => { const d = Math.abs(x - streamX(y)); return (600 - y) * 0.05 + Math.max(0, d - 14) * 0.42 + 8 * fbm(x / 45, y / 45); },
    treeMax: 1700, treeDens: (t, x, y) => t === 'skcedar' ? 0.8 : t === 'nuta' ? 0 : 0.42 + 0.3 * fbm(x / 40, y / 40), treePick: (q, t) => t === 'skcedar' ? 'cedar_' + 'abc'[Math.floor(q * 3)] : q < 0.45 ? 'tree_oak' : q < 0.7 ? 'tree_maple' : q < 0.88 ? 'beech' : 'tree_bare',
    bushMax: 620, bushP: t => t === 'nuta' ? 0 : 0.55,
    rockMax: 120, rockYk: 1, rockP: (x, y) => Math.abs(x - streamX(y)) < 16 ? 0.35 : 0.08, rockR: () => 1.4, rockSpr: R => R() < 0.5 ? 'boulder' : 'rock_' + 'abcde'[Math.floor(R() * 5)], logMax: 24,
    HOMES: { oboar: [[WALLOWS[3][0] + 14, 214], [312, 350]], boar: [[WALLOWS[1][0], 404], [70, 236]], yboar: [[WALLOWS[0][0] + 20, 500]], yamadori: [[330, 260], [60, 330], [300, 100]], deer: [[350, 420], [50, 160]], badger: [[90, 470]] },
    EXITS: { bottom: { x: 290, to: 'sk_mikan' }, top: { x: 110, to: 'sk_ridge' } }
  });
}
function defSkRidge() {
  // 尾根は南西から北東へ。両側は急なスギの植林
  const ridgeX = y => 130 + (600 - y) * 0.22 + 26 * Math.sin(y / 75);
  const trail = [[110, 600], [112, 580]]; for (let y = 555; y >= 60; y -= 22) trail.push([ridgeX(y) + (y > 440 ? -22 * (y - 440) / 115 : 0) + 5 * Math.sin(y / 27), y]);
  const PATHS = [trail], shrine = [ridgeX(74) + 8, 70];
  function terrain(x, y) {
    if (polyDist(x, y, trail) < 1.2) return 'path';
    if (Math.abs(x - ridgeX(y)) < 9 + 9 * fbm(x / 17, y / 17)) return 'ridge';
    if (fbm(x / 34 + 3, y / 34 + 17) > 0.67) return 'fern';
    return 'skcedar';
  }
  return Object.assign({}, SKBASE, {
    id: 'sk_ridge', seed: 6404, streamX: () => -9999, PATHS, FIELDS: [], MEADOWS: [[60, 420, 15], [330, 360, 17], [90, 200, 14], [350, 160, 15]], grassOn: 'fern', grassAny: ['fern', 'skcedar'], HUT: NOHUT, PROPS: [], WALLOWS: [[330, 440]], BAMBOO_GROVES: [[40, 300, 11], [360, 260, 11], [300, 560, 11]], terrain, base: 'skcedar',
    SPOTS: [{ k: 'shrine', x: shrine[0], y: shrine[1], name: '石祠' }],
    elev: (x, y) => { const d = Math.abs(x - ridgeX(y)); return 150 + (600 - y) * 0.12 - Math.max(0, d - 8) * 0.55 + 7 * fbm(x / 45, y / 45); },
    // 植林は列がそろう
    treeMax: 2100, treeDens: (t, x, y) => t === 'skcedar' ? (Math.abs((x + y * 0.12) % 6.4 - 3.2) < 1.5 ? 0.85 : 0.1) : t === 'ridge' ? 0.22 : 0.15, treePick: (q, t) => t === 'skcedar' ? 'cedar_' + 'abc'[Math.floor(q * 3)] : t === 'ridge' ? 'pine' : q < 0.5 ? 'tree_oak' : 'tree_maple',
    bushMax: 420, bushP: t => t === 'ridge' ? 0.25 : 0.34,
    rockMax: 130, rockYk: 1, rockP: (x, y) => Math.abs(x - ridgeX(y)) < 18 ? 0.45 : 0.06, rockR: () => 1.6, rockSpr: R => R() < 0.5 ? 'boulder' : 'rock_' + 'abcde'[Math.floor(R() * 5)], logMax: 26, logSpr: R => R() < 0.25 ? 'rublog' : R() < 0.4 ? 'stump' : 'log_' + 'ab'[Math.floor(R() * 2)],
    HOMES: { boar: [[330, 440], [70, 250]], deer: [[70, 410], [340, 350], [90, 130], [330, 120]], badger: [[60, 520], [300, 270]], oboar: [[350, 60]], yamadori: [[200, 260]], monkey: [[250, 180]] },
    EXITS: { bottom: { x: 110, to: 'sk_wallow' } }
  });
}
// ==== マタギ編：最終除雪点 → ブナの谷 → 凍った渓流 → 雪庇の尾根 ====
// AV=雪崩の通り道（a=上端, b=下端, w=幅, r=危なさ）。木が生えていない帯として見分けられる
const MTBASE = { mt: true, hk: true, base: 'mtsnow', pathName: '除雪された道', upright: true, bushSpr: R => R() < 0.5 ? 'teiboku_a' : 'teiboku_b', groveName: '雪の藪', bambooSpr: R => R() < 0.6 ? 'teiboku_a' : 'cedar_snow', logOn: ['mtsnow'], logSpr: R => R() < 0.25 ? 'clawlog' : R() < 0.45 ? 'edayama' : 'log_snow', SIGNKINDS: [['bear', ['kumadana', 'dung_bear']]] };
const avAt = (AV, x, y, pad) => AV.find(z => { const dx = z.bx - z.ax, dy = z.by - z.ay, L = Math.hypot(dx, dy), u = ((x - z.ax) * dx + (y - z.ay) * dy) / L, v = Math.abs((x - z.ax) * dy - (y - z.ay) * dx) / L; return u > -4 && u < L + 4 && v < z.w / 2 + (pad || 0); });
function mtTree(q, t) { return q < 0.36 ? 'buna_a' : q < 0.7 ? 'buna_b' : q < 0.92 ? 'bare_snow' : 'cedar_snow'; }
function defMtRoad() {
  const road = [[210, 600], [206, 540], [196, 470], [204, 410], [210, 356]], trail = [[206, 340], [204, 300], [214, 262], [196, 210], [206, 150], [194, 90], [200, 40], [200, 0]];
  function terrain(x, y) { if (polyDist(x, y, road) < 4.2) return 'path'; if (fbm(x / 40 + 4, y / 40) > 0.66) return 'mtcrust'; return 'mtsnow'; }
  return Object.assign({}, MTBASE, { id: 'mt_road', seed: 7101, streamX: () => -9999, PATHS: [road, trail], FIELDS: [], MEADOWS: [], HUT: { x: 210, y: 336, r: 14 }, WALLOWS: [], BAMBOO_GROVES: [[70, 420, 10], [340, 300, 11], [90, 140, 10]], terrain,
    PROPS: [{ k: 'hut_mt', x: 217, y: 329, w: 12, h: 9, solid: true }, { k: 'truck_hk_empty', x: 201, y: 366, w: 3.2, h: 6.3, solid: true }, { k: 'hokora', x: 226, y: 258, w: 4.4, h: 6.2, solid: true }], START: { x: 207, y: 325 }, SPOTS: [{ k: 'hokora', x: 226, y: 260, name: '山の神の祠' }],
    elev: (x, y) => (600 - y) * 0.05 + 0.14 * Math.max(0, Math.abs(x - 205) - 50) + 6 * fbm(x / 60, y / 60), treeMax: 1150, treeDens: (t, x, y) => 0.4 + 0.35 * fbm(x / 40, y / 40), treePick: mtTree, bushMax: 260, bushP: () => 0.3, rockMax: 30, rockYk: 1, rockP: () => 0.06, rockR: () => 1.2, rockSpr: () => 'rock_snowcap', logMax: 12,
    HOMES: { hare: [[90, 330], [320, 200], [120, 90]], yamadori: [[330, 110]], ten: [[60, 200]] }, EXITS: { top: { x: 200, to: 'mt_beech' } } });
}
function defMtBeech() {
  const cx = y => 200 + 50 * Math.sin(y / 130 + 0.4), trail = [[200, 600], [204, 570]]; for (let y = 540; y >= 50; y -= 30) trail.push([cx(y) + 10 * Math.sin(y / 31), y]); trail.push([290, 24], [300, 0]);
  const AV = [{ ax: 392, ay: 392, bx: 214, by: 436, w: 40, r: 0.5 }, { ax: 6, ay: 190, bx: 214, by: 236, w: 44, r: 0.55 }];
  function terrain(x, y) { if (avAt(AV, x, y, 0)) return 'mtsnow'; if (fbm(x / 34 + 9, y / 34 + 3) > 0.67) return 'mtcrust'; return 'mtsnow'; }
  return Object.assign({}, MTBASE, { id: 'mt_beech', seed: 7202, streamX: () => -9999, PATHS: [trail], FIELDS: [], MEADOWS: [], HUT: NOHUT, PROPS: [], WALLOWS: [], BAMBOO_GROVES: [[70, 480, 12], [340, 270, 12], [60, 90, 11], [330, 500, 10]], terrain, AV,
    SPOTS: [{ k: 'den', x: 62, y: 330, name: '古いブナの株' }, { k: 'den', x: 344, y: 130, name: '古いブナの株' }],
    elev: (x, y) => (600 - y) * 0.08 + 0.4 * Math.max(0, Math.abs(x - cx(y)) - 26) + 7 * fbm(x / 50, y / 50), treeMax: 1750, treeDens: (t, x, y) => 0.55 + 0.35 * fbm(x / 40, y / 40), treePick: mtTree, bushMax: 520, bushP: () => 0.42, rockMax: 50, rockYk: 1, rockP: () => 0.07, rockR: () => 1.5, rockSpr: () => 'rock_snowcap', logMax: 34,
    HOMES: { bear: [[96, 420], [320, 200], [90, 130]], hare: [[240, 500], [150, 300], [270, 110], [300, 330]], yamadori: [[330, 470], [80, 260], [250, 60]], kamoshika: [[340, 320], [50, 60]], ten: [[290, 420]] }, EXITS: { bottom: { x: 200, to: 'mt_road' }, top: { x: 300, to: 'mt_gorge' } } });
}
function defMtGorge() {
  const streamX = y => 210 + 52 * Math.sin(y / 96) + 12 * Math.sin(y / 31), W0 = y => 5.2 + 1.6 * Math.sin(y / 43), FORD = [446, 168];
  const side = y => y > FORD[0] ? 1 : y > FORD[1] ? -1 : 1, trail = [[300, 600], [296, 580]];
  for (let y = 556; y >= 40; y -= 18) { const near = FORD.find(f => Math.abs(f - y) < 9); if (near) { trail.push([streamX(near + 6) + side(near + 6) * 16, near + 4], [streamX(near) + side(near + 6) * 7, near], [streamX(near) + side(near - 6) * 7, near], [streamX(near - 6) + side(near - 6) * 16, near - 6]); } else trail.push([streamX(y) + side(y) * (17 + 3 * Math.sin(y / 19)), y]); }
  trail.push([150, 18], [140, 0]);
  const AV = [{ ax: 6, ay: 320, bx: 176, by: 330, w: 42, r: 0.65 }], wallD = y => 34 + 9 * Math.sin(y / 41 + 1);
  function terrain(x, y) {
    const ds = Math.abs(x - streamX(y)), w = W0(y); for (const f of FORD) if (Math.abs(y - f) < 2.2 && ds < w + 2) return 'mtrock';
    if (ds < w) return 'mtwater'; if (ds < w + 6 + 9 * fbm(x / 13, y / 13)) return 'mtrock'; if (avAt(AV, x, y, 0)) return 'mtsnow'; return fbm(x / 30 + 2, y / 30 + 8) > 0.66 ? 'mtcrust' : 'mtsnow';
  }
  const walls = [], r = rng(7319); for (let y = 6; y < 594; y += 3.4) for (const s of [-1, 1]) { const x = streamX(y) + s * (wallD(y) + r() * 4); if (avAt(AV, x, y, 4) || polyDist(x, y, trail) < 7 || Math.sin(y / 23 + s) > 0.55) continue; walls.push({ x, y, r: 1.7 + r() * 1.5, spr: r() < 0.5 ? 'rock_ice' : 'rock_snowcap', rot: r() * 6.28 }); }
  return Object.assign({}, MTBASE, { id: 'mt_gorge', seed: 7303, streamX, streamW: W0, PATHS: [trail], FIELDS: [], MEADOWS: [], HUT: NOHUT, PROPS: [], WALLOWS: [], BAMBOO_GROVES: [[70, 480, 11], [350, 250, 12], [340, 480, 10]], terrain, AV, FORD, fixedRocks: walls,
    SPOTS: [{ k: 'den', x: 352, y: 350, name: '古いブナの株' }],
    elev: (x, y) => (600 - y) * 0.07 + 0.5 * Math.max(0, Math.abs(x - streamX(y)) - 24) + 6 * fbm(x / 45, y / 45), treeMax: 1250, treeDens: (t, x, y) => t === 'mtrock' ? 0 : 0.42 + 0.3 * fbm(x / 40, y / 40), treePick: mtTree, bushMax: 320, bushP: t => t === 'mtrock' ? 0.02 : 0.35, rockMax: 90, rockYk: 1, rockP: (x, y) => Math.abs(x - streamX(y)) < 18 ? 0.4 : 0.05, rockR: () => 1.2, rockSpr: R => R() < 0.6 ? 'rock_ice' : 'rock_snowcap', logMax: 18,
    HOMES: { ten: [[streamX(500) + 22, 500], [streamX(260) - 24, 260], [streamX(90) + 24, 90]], hare: [[340, 420], [70, 200]], kamoshika: [[60, 400], [350, 150]], yamadori: [[330, 560]], bear: [[350, 300]] }, EXITS: { bottom: { x: 300, to: 'mt_beech' }, top: { x: 140, to: 'mt_ridge' } } });
}
function defMtRidge() {
  // 尾根：東は雪庇、西は雪崩の斜面。安全なのは真ん中の細い締まり雪だけ
  const rx = y => 170 + (600 - y) * 0.09 + 34 * Math.sin(y / 88), trail = [[140, 600], [146, 582]]; for (let y = 556; y >= 40; y -= 20) trail.push([rx(y) - 2 + 4 * Math.sin(y / 23), y]);
  const AV = [{ ax: rx(455) - 15, ay: 455, bx: 8, by: 486, w: 46, r: 0.8 }, { ax: rx(290) - 15, ay: 290, bx: 8, by: 318, w: 54, r: 0.9 }, { ax: rx(130) - 15, ay: 130, bx: 8, by: 150, w: 46, r: 0.8 }];
  const seg = y => y < 548 && y > 34 && !(y > 372 && y < 402) && !(y > 206 && y < 232), decals = [];
  for (let y = 541; y > 38; y -= 11) if (seg(y)) decals.push({ x: rx(y) + 12.6, y, rot: -Math.PI / 2 - Math.atan2(rx(y - 5) - rx(y + 5), -10) + Math.PI, len: 12.4 });
  for (const d of decals) d.rot = Math.atan2(rx(d.y - 5) - rx(d.y + 5), 10) - Math.PI / 2;
  function terrain(x, y) { const d = x - rx(y); if (d > 8.5 && d < 14.5 && seg(y)) return 'seppi'; if (d > -11 - 4 * fbm(x / 12, y / 12) && d < 8.6 && y < 566) return 'mtcrust'; if (avAt(AV, x, y, 0)) return 'mtsnow'; return fbm(x / 30 + 7, y / 30 + 1) > 0.66 ? 'mtcrust' : 'mtsnow'; }
  return Object.assign({}, MTBASE, { id: 'mt_ridge', seed: 7404, streamX: () => -9999, ridgeX: rx, PATHS: [trail], FIELDS: [], MEADOWS: [], HUT: NOHUT, PROPS: [], WALLOWS: [], BAMBOO_GROVES: [[340, 470, 12], [350, 200, 12], [60, 560, 9], [330, 60, 10]], terrain, AV, SEPPI: decals,
    SPOTS: [{ k: 'den', x: 330, y: 330, name: '古いブナの株' }],
    elev: (x, y) => { const d = x - rx(y); return 200 + (600 - y) * 0.07 - (d > 13 ? Math.min(20, (d - 13) * 1.5) + Math.max(0, d - 26) * 0.4 : Math.max(0, -d - 10) * 0.6) + 6 * fbm(x / 45, y / 45); }, treeMax: 900, treeDens: (t, x, y) => { const d = x - rx(y); return Math.abs(d) < 24 ? 0.015 : d > 30 ? 0.5 : 0.34; }, treePick: mtTree, bushMax: 260, bushP: t => t === 'mtcrust' ? 0.05 : 0.3, rockMax: 90, rockYk: 1, rockP: (x, y) => { const d = x - rx(y); return d > 16 && d < 30 ? 0.5 : 0.05; }, rockR: () => 1.7, rockSpr: () => 'rock_snowcap', logMax: 12, noBush: (x, y) => { const d = x - rx(y); return d > -12 && d < 16; },
    HOMES: { bear: [[rx(330) - 40, 372], [330, 260], [rx(90) - 30, 74]], kamoshika: [[rx(420) - 4, 420], [rx(240) - 2, 240], [rx(120) + 1, 120], [320, 150]], hare: [[320, 520]] }, EXITS: { bottom: { x: 140, to: 'mt_gorge' } } });
}
// ==== パタゴニア編：ガウチョのキャンプ → カラファテの迷路 → コイロンの草原 → 氷河の河原と岩棚 ====
const PTBASE = { pt: true, base: 'ptgrav', pathName: '踏み分け道', bushSpr: R => 'cala_' + (R() < 0.6 ? 'a' : R() < 0.7 ? 'b' : 'c'), groveName: 'レンガの低木', bambooSpr: () => 'lenga_a', logOn: ['ptgrav', 'ptcoi', 'ptcob'], logSpr: () => 'deadlog', grassSpr: () => 'coiron', grassOn: 'any', grassDens: 0.13, SIGNKINDS: [['reddeer', ['rub', 'dung_deer']], ['pboar', ['pdig', 'dung_boar']], ['guanaco', ['gdung', 'gdung']]], WALLOWS: [], FIELDS: [], streamX: () => -9999, rockSpr: R => R() < 0.6 ? 'redrock_a' : 'redrock_b' };
function defPtCamp() {
  const trail = [[202, 312], [196, 262], [208, 214], [196, 160], [206, 100], [200, 50], [200, 0]];
  function terrain(x, y) { if (polyDist(x, y, trail) < 2.2) return 'path'; if (Math.hypot(x - 202, (y - 312) * 1.2) < 20 + 5 * fbm(x / 7, y / 7)) return 'path'; return fbm(x / 38 + 3, y / 38) > 0.47 ? 'ptcoi' : 'ptgrav'; }
  return Object.assign({}, PTBASE, { id: 'pt_camp', seed: 8101, PATHS: [trail], HUT: { x: 208, y: 316, r: 13 }, START: { x: 203, y: 306 }, BAMBOO_GROVES: [[80, 230, 9], [320, 170, 10], [330, 420, 11]], terrain,
    MEADOWS: [[110, 330, 46], [300, 260, 48], [120, 120, 46], [290, 90, 44], [200, 460, 50]],
    PROPS: [{ k: 'camp_hut', x: 216, y: 306, w: 8.6, h: 8.6, solid: true }, { k: 'camp_rock', x: 186, y: 300, w: 15, h: 13, solid: true }, { k: 'camp_fire', x: 205, y: 317, w: 2.6, h: 2.6 }, { k: 'camp_rack', x: 212, y: 325, w: 5, h: 2.4 }, { k: 'camp_rail', x: 194, y: 321, w: 6, h: 1.6 }, { k: 'camp_crate', x: 209.5, y: 312.4, w: 2, h: 2 }],
    treeMax: 60, treeDens: () => 0.05, treePick: q => q < 0.6 ? 'lenga_a' : 'lenga_b', bushMax: 190, bushP: () => 0.2, rockMax: 26, rockYk: 1, rockP: () => 0.05, rockR: () => 1.3, logMax: 6,
    HOMES: { phare: [[90, 260], [310, 200], [250, 80]], quail: [[130, 180], [290, 340]], guanaco: [[320, 90]] }, EXITS: { top: { x: 200, to: 'pt_maze' } } });
}
function defPtMaze() {
  // 迷路：格子の壁を穴掘り法で抜き、解の道だけは広く空ける。壁はすべてトゲ灌木で、切れば近道になる
  const r = rng(8202), C = 9, N = 13, S = 44, ox = 2 + S / 2, oy = 600 - 14 - S / 2, seen = new Set(['4,0']), open = new Set(), par = {}, st = [[4, 0]], K = (a, b, c, d) => a < c || b < d ? `${a},${b},${c},${d}` : `${c},${d},${a},${b}`;
  while (st.length) { const [c, n] = st[st.length - 1], o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => [c + i, n + j]).filter(([a, b]) => a >= 0 && b >= 0 && a < C && b < N && !seen.has(a + ',' + b)); if (!o.length) { st.pop(); continue; } const q = o[Math.floor(r() * o.length)]; seen.add(q + ''); open.add(K(c, n, ...q)); par[q + ''] = [c, n]; st.push(q); }
  const sol = [[4, N - 1]]; while (par[sol[0] + '']) sol.unshift(par[sol[0] + '']);
  const P = (c, n) => [ox + c * S, oy - n * S], trail = [[P(4, 0)[0], 600], ...sol.map(([c, n]) => { const [x, y] = P(c, n); return [x + (r() - 0.5) * 9, y + (r() - 0.5) * 9]; }), [P(4, 0)[0], 0]], B = [];
  for (let c = 0; c < C; c++) for (let n = 0; n < N; n++) for (const [i, j] of [[1, 0], [0, 1]]) { if (c + i >= C || n + j >= N || open.has(K(c, n, c + i, n + j)) || r() < 0.1) continue; const [x, y] = P(c, n), mx = x + i * S / 2, my = y - j * S / 2;
    for (let d = -S / 2; d <= S / 2; d += 2.5) { const bx = mx + (i ? 0 : d) + (r() - 0.5) * 1.6 + 2.2 * Math.sin((i ? my + d : mx + d) / 9), by = my + (i ? d : 0) + (r() - 0.5) * 1.6 + 2.2 * Math.sin((i ? mx : my) + d / 8); if (polyDist(bx, by, trail) < 4.4 || r() < 0.05) continue; B.push({ x: bx, y: by, r: 1.6 + r() * 0.7, spr: r() < 0.62 ? 'cala_a' : r() < 0.75 ? 'cala_b' : 'cala_c', rot: r() * 6.28 }); } }
  function terrain(x, y) { if (polyDist(x, y, trail) < 1.7) return 'path'; return fbm(x / 26 + 6, y / 26 + 2) > 0.63 ? 'ptcoi' : 'ptgrav'; }
  return Object.assign({}, PTBASE, { id: 'pt_maze', seed: 8202, PATHS: [trail], HUT: NOHUT, PROPS: [], BAMBOO_GROVES: [], fixedBushes: B, terrain, MEADOWS: [[90, 480, 24], [300, 390, 26], [120, 220, 26], [310, 120, 24]],
    treeMax: 14, treeDens: () => 0.02, treePick: () => 'lenga_a', bushMax: 60, bushP: () => 0.06, rockMax: 26, rockYk: 1, rockP: () => 0.05, rockR: () => 1.2, logMax: 8,
    HOMES: { pboar: [[70, 470], [330, 420], [80, 210], [330, 110]], reddeer: [[250, 330], [120, 90], [330, 250]], phare: [[200, 480], [90, 330], [280, 180]], quail: [[340, 540], [60, 60]] }, EXITS: { bottom: { x: P(4, 0)[0], to: 'pt_camp' }, top: { x: P(4, 0)[0], to: 'pt_steppe' } } });
}
function defPtSteppe() {
  const cx = y => 190 + 46 * Math.sin(y / 120 + 0.6), trail = [[200, 600], [203, 575]]; for (let y = 545; y >= 40; y -= 35) trail.push([cx(y), y]); trail.push([230, 0]);
  function terrain(x, y) { if (polyDist(x, y, trail) < 1.6) return 'path'; return fbm(x / 34 + 1, y / 34 + 7) > 0.6 ? 'ptgrav' : 'ptcoi'; }
  const M = []; for (let y = 40; y < 600; y += 62) for (let x = 45; x < 400; x += 78) M.push([x + 14 * Math.sin(y), y + 12 * Math.cos(x), 40]);
  // 草原の岩の島：身を隠して近づくための足場
  const isl = [[110, 470], [300, 500], [250, 390], [90, 330], [330, 300], [150, 210], [300, 150], [80, 110]], rk = [], bs = [], r = rng(8303); for (const [x, y] of isl) { for (let i = 0; i < 4; i++) rk.push({ x: x + (r() - 0.5) * 13, y: y + (r() - 0.5) * 9, r: 1.3 + r() * 1.5, spr: r() < 0.7 ? 'redrock_a' : 'redrock_b', rot: r() * 6.28 }); for (let i = 0; i < 6; i++) bs.push({ x: x + (r() - 0.5) * 22, y: y + (r() - 0.5) * 16, r: 1.3 + r() * 0.7, spr: r() < 0.6 ? 'cala_a' : 'cala_b', rot: r() * 6.28 }); }
  return Object.assign({}, PTBASE, { id: 'pt_steppe', seed: 8303, grassDens: 0.075, PATHS: [trail], HUT: NOHUT, PROPS: [{ k: 'tarp', x: 242, y: 62, w: 6, h: 3.6, solid: true }, { k: 'camp_fire', x: 238, y: 68, w: 2, h: 2 }, { k: 'cairn', x: cx(405) + 5, y: 405, w: 2.4, h: 2.4 }, { k: 'cairn', x: cx(195) + 5, y: 195, w: 2.4, h: 2.4 }], SPOTS: [{ k: 'tarp', x: 241, y: 66, name: '奥の風よけ' }], BAMBOO_GROVES: [], fixedRocks: rk, fixedBushes: bs, terrain, MEADOWS: M,
    treeMax: 8, treeDens: () => 0.01, treePick: () => 'lenga_b', bushMax: 70, bushP: () => 0.05, rockMax: 20, rockYk: 1, rockP: () => 0.03, rockR: () => 1.2, logMax: 4,
    HOMES: { guanaco: [[290, 420], [120, 280], [300, 220]], reddeer: [[90, 400], [320, 330], [120, 160], [320, 100]], phare: [[260, 540], [70, 240]], quail: [[330, 560]] }, EXITS: { bottom: { x: 200, to: 'pt_maze' }, top: { x: 230, to: 'pt_gorge' } } });
}
function defPtGorge() {
  const streamX = y => 168 + 40 * Math.sin(y / 88 + 0.7) + 10 * Math.sin(y / 29), W0 = y => 7 + 2 * Math.sin(y / 37), FORD = [420, 170], side = y => y > FORD[0] ? 1 : y > FORD[1] ? -1 : 1, trail = [[230, 600], [236, 575]];
  for (let y = 548; y >= 40; y -= 18) { const near = FORD.find(f => Math.abs(f - y) < 9); if (near) trail.push([streamX(near + 6) + side(near + 6) * 19, near + 5], [streamX(near) + side(near + 6) * 11, near], [streamX(near) + side(near - 6) * 11, near], [streamX(near - 6) + side(near - 6) * 19, near - 6]); else trail.push([streamX(y) + side(y) * (21 + 3 * Math.sin(y / 19)), y]); }
  // 赤い岩棚の袋小路：西が開いた馬蹄形。獲物を追い込むと逃げ場がない
  const POCKETS = [{ x: 318, y: 480, r: 15 }, { x: 322, y: 290, r: 16 }, { x: 312, y: 92, r: 15 }], rk = [], r = rng(8404);
  for (const p of POCKETS) for (let a = -2.2; a <= 2.2; a += 0.165) { rk.push({ x: p.x + Math.cos(a) * p.r, y: p.y + Math.sin(a) * p.r * 0.92, r: 1.9 + r() * 0.5, spr: r() < 0.75 ? 'redrock_a' : 'redrock_b', rot: r() * 6.28 }); if (r() < 0.7) rk.push({ x: p.x + Math.cos(a) * (p.r + 3.6), y: p.y + Math.sin(a) * (p.r + 3.2) * 0.92, r: 1.8 + r() * 0.9, spr: 'redrock_a', rot: r() * 6.28 }); }
  for (let y = 10; y < 590; y += 4.4) { if (POCKETS.some(p => Math.abs(p.y - y) < p.r + 6)) continue; if (Math.sin(y / 17) > 0.75) continue; rk.push({ x: 336 + 12 * Math.sin(y / 40) + r() * 4, y, r: 1.7 + r() * 1.2, spr: 'redrock_a', rot: r() * 6.28 }); }
  function terrain(x, y) {
    const ds = Math.abs(x - streamX(y)), w = W0(y); for (const f of FORD) if (Math.abs(y - f) < 3.4 && ds < w + 3) return 'ptcob';
    if (ds < w) return 'ptwat'; if (ds < w + 7 + 12 * fbm(x / 14, y / 14)) return 'ptcob'; if (polyDist(x, y, trail) < 1.6) return 'path';
    if (POCKETS.some(p => Math.hypot(x - p.x, y - p.y) < p.r + 9) || x > 326 + 14 * Math.sin(y / 40) + 8 * fbm(x / 9, y / 9)) return 'ptred'; return fbm(x / 30 + 2, y / 30 + 8) > 0.52 ? 'ptcoi' : 'ptgrav';
  }
  return Object.assign({}, PTBASE, { id: 'pt_gorge', seed: 8404, streamX, streamW: W0, PATHS: [trail], HUT: NOHUT, PROPS: [], BAMBOO_GROVES: [[60, 500, 10], [70, 230, 11]], fixedRocks: rk, POCKETS, FORD, terrain, MEADOWS: [[250, 520, 34], [250, 350, 32], [60, 380, 36], [255, 200, 30], [70, 100, 34]],
    noBush: (x, y) => POCKETS.some(p => Math.hypot(x - p.x, y - p.y) < p.r + 12 || (x < p.x && x > p.x - 45 && Math.abs(y - p.y) < 9)), treeMax: 40, treeDens: (t, x) => t === 'ptcob' || t === 'ptred' ? 0 : 0.03, treePick: q => q < 0.7 ? 'lenga_a' : 'lenga_b', bushMax: 230, bushP: t => t === 'ptcob' ? 0.02 : t === 'ptred' ? 0.04 : 0.26, rockMax: 90, rockYk: 1, rockP: (x, y) => Math.abs(x - streamX(y)) < 22 ? 0.3 : 0.04, rockR: () => 1.3, rockSpr: (R, x, y) => Math.abs(x - streamX(y)) < 26 ? 'grayrock' : R() < 0.6 ? 'redrock_a' : 'redrock_b', logMax: 14,
    HOMES: { reddeer: [[262, 470], [258, 300], [90, 300], [262, 110]], pboar: [[60, 470], [80, 140]], phare: [[250, 400]], quail: [[60, 330], [270, 560]], guanaco: [[70, 60]] }, EXITS: { bottom: { x: 230, to: 'pt_steppe' } } });
}
// ==== モンゴル編：冬営地 → ステップ草原（縦横2倍） → 白樺とカラマツの林 → 岩稜とマーモットの丘 ====
const MNROCK = R => 'mrock_' + (R() < 0.52 ? 'a' : R() < 0.16 ? 'b' : 'c');
const MNBASE = { mn: true, base: 'mnst', pathName: '馬の踏み跡', groveName: '背の高い草', bushSpr: () => 'mbush', bambooSpr: () => 'mgrass_a', grassSpr: R => R() < 0.4 ? 'mgrass_a' : 'mgrass_b', grassOn: 'any', logOn: ['mnla'], logSpr: R => R() < 0.7 ? 'mlog' : 'mstump', SIGNKINDS: [['argali', ['mdung', 'mbed']], ['wolf', ['mbones', 'mbones']]], WALLOWS: [], FIELDS: [], BAMBOO_GROVES: [], streamX: () => -9999, rockSpr: MNROCK, rockYk: 1, logMax: 0 };
// 草原の岩の島：馬を隠し、伏せて待つための足場
function outcrops(list, seed) { const r = rng(seed), rk = [], bs = []; for (const [x, y, n = 5] of list) { const a0 = r() * 6.28; for (let i = 0; i < n; i++) { const d = (i - (n - 1) / 2) * 4.2; rk.push({ x: x + Math.cos(a0) * d + (r() - 0.5) * 2.5, y: y + Math.sin(a0) * d + (r() - 0.5) * 2.5, r: 1.7 + r() * 1.3, spr: MNROCK(r), rot: r() * 6.28 }); } for (let i = 0; i < 3; i++) bs.push({ x: x + (r() - 0.5) * 20, y: y + (r() - 0.5) * 16, r: 1.1 + r() * 0.6, spr: 'mbush', rot: r() * 6.28 }); } return [rk, bs]; }
function defMnCamp() {
  const trail = [[200, 420], [196, 340], [206, 250], [198, 150], [200, 70], [200, 0]];
  function terrain(x, y) { if (polyDist(x, y, trail) < 2) return 'path'; if (Math.hypot(x - 200, (y - 440) * 1.15) < 34 + 12 * fbm(x / 9, y / 9)) return 'mnyd'; return fbm(x / 40 + 4, y / 40) > 0.68 ? 'mnsc' : 'mnst'; }
  const [rk, bs] = outcrops([[90, 200], [320, 260], [120, 80], [300, 110]], 9101);
  return Object.assign({}, MNBASE, { id: 'mn_camp', seed: 9101, PATHS: [trail], HUT: { x: 186, y: 446, r: 13 }, START: { x: 202, y: 424 }, terrain, fixedRocks: rk, fixedBushes: bs, grassDens: 0.035,
    MEADOWS: [[100, 300, 60], [310, 180, 60], [90, 120, 50], [320, 360, 50], [90, 520, 60], [310, 540, 60]],
    PROPS: [{ k: 'mger', x: 184, y: 446, w: 13, h: 13, solid: true }, { k: 'mger2', x: 152, y: 452, w: 10, h: 10, solid: true }, { k: 'mger2', x: 170, y: 474, w: 9.6, h: 9.6, solid: true }, { k: 'mpen', x: 244, y: 456, w: 20, h: 17 }, { k: 'mcart', x: 214, y: 470, w: 6, h: 6.6, solid: true }, { k: 'mhitch', x: 211, y: 440, w: 7, h: 4 }, { k: 'mfire', x: 199, y: 456, w: 4, h: 3.6 }, { k: 'mrack', x: 199, y: 471, w: 4.6, h: 5.6 }, { k: 'mperch', x: 197, y: 441, w: 2.4, h: 3 }],
    treeMax: 0, treeDens: () => 0, treePick: () => 'mbirch_a', bushMax: 40, bushP: () => 0.04, rockMax: 16, rockP: () => 0.04, rockR: () => 1,
    BUR: [[120, 250], [300, 300], [270, 140]], HOMES: { marmot: [[120, 250], [300, 300], [270, 140]] }, EXITS: { top: { x: 200, to: 'mn_steppe' } } });
}
function defMnSteppe() {
  const cx = y => 400 + 70 * Math.sin(y / 190 + 0.4) + 24 * Math.sin(y / 71), trail = [[400, 1200], [402, 1160]]; for (let y = 1120; y >= 60; y -= 40) trail.push([cx(y), y]); trail.push([400, 0]);
  function terrain(x, y) { if (polyDist(x, y, trail) < 2) return 'path'; return fbm(x / 70 + 1, y / 70 + 7) > 0.72 ? 'mnsc' : 'mnst'; }
  const isl = [[230, 1050], [560, 1010, 6], [330, 900], [650, 860], [140, 820, 6], [470, 760], [270, 680, 6], [600, 640], [110, 560], [420, 520, 7], [680, 460], [240, 400], [520, 340, 6], [130, 260], [360, 190], [660, 220, 6], [560, 90], [220, 90]], [rk, bs] = outcrops(isl, 9202), M = [], r = rng(92);
  for (let i = 0; i < 46; i++) M.push([40 + r() * 720, 40 + r() * 1100, 22 + r() * 34]);
  const BUR = [[300, 1090], [500, 940], [180, 930], [610, 760], [360, 800], [210, 600], [540, 560], [330, 430], [640, 340], [440, 260], [180, 180], [580, 170]];
  return Object.assign({}, MNBASE, { id: 'mn_steppe', size: { w: 800, h: 1200 }, seed: 9202, PATHS: [trail], HUT: NOHUT, terrain, fixedRocks: rk.filter(o => polyDist(o.x, o.y, trail) > 7), fixedBushes: bs.filter(o => polyDist(o.x, o.y, trail) > 5), grassDens: 0.03, MEADOWS: M, PROPS: [{ k: 'movoo', x: cx(610) + 11, y: 610, w: 7.4, h: 8, solid: true }], SPOTS: [{ k: 'ovoo', x: cx(610) + 11, y: 617, name: 'オボー' }],
    treeMax: 0, treeDens: () => 0, treePick: () => 'mbirch_a', bushMax: 90, bushP: () => 0.05, rockMax: 40, rockP: () => 0.05, rockR: () => 1,
    BUR, HOMES: { argali: [[180, 700], [620, 560], [300, 300], [600, 280]], wolf: [[640, 720]], mfox: [[250, 980], [560, 880], [160, 480], [480, 430], [620, 120]], mhare: [[440, 1060], [300, 760], [560, 700], [330, 560], [200, 330], [470, 150]], marmot: BUR }, EXITS: { bottom: { x: 400, to: 'mn_camp' }, top: { x: 400, to: 'mn_larch' } } });
}
function defMnLarch() {
  const trail = [[200, 600], [204, 560], [232, 500], [220, 430], [176, 370], [168, 300], [206, 236], [246, 170], [232, 90], [200, 40], [200, 0]], GL = [[250, 540, 34], [120, 470, 36], [320, 400, 40], [90, 330, 30], [270, 270, 34], [130, 180, 38], [330, 130, 32], [205, 60, 30]];
  const open = (x, y) => GL.some(([a, b, c]) => Math.hypot(x - a, y - b) < c * (0.8 + 0.4 * fbm(x / 12, y / 12)));
  function terrain(x, y) { if (polyDist(x, y, trail) < 1.9) return 'path'; if (open(x, y) || y > 575) return 'mnst'; return fbm(x / 30 + 5, y / 30 + 2) > 0.7 ? 'mnsc' : 'mnla'; }
  const [rk, bs] = outcrops([[300, 480], [70, 410], [330, 210], [150, 90]], 9303);
  return Object.assign({}, MNBASE, { id: 'mn_larch', seed: 9303, PATHS: [trail], HUT: NOHUT, terrain, fixedRocks: rk, fixedBushes: bs, grassDens: 0.05, MEADOWS: GL.map(([a, b, c]) => [a, b, c * 0.8]), PROPS: [{ k: 'mger2', x: 262, y: 552, w: 9.6, h: 9.6, solid: true }, { k: 'mfire', x: 254, y: 560, w: 3.6, h: 3.2 }], SPOTS: [{ k: 'ger2', x: 254, y: 556, name: '林のふちのゲル' }],
    treeMax: 430, treeDens: t => t === 'mnla' ? 0.62 : t === 'mnsc' ? 0.12 : 0.012, treePick: q => q < 0.52 ? 'mlarch_a' : q < 0.64 ? 'mlarch_b' : q < 0.9 ? 'mbirch_a' : 'mbirch_b', bushMax: 150, bushP: t => t === 'mnla' ? 0.14 : 0.03, rockMax: 40, rockP: () => 0.1, rockR: () => 1, logMax: 34,
    BUR: [[250, 530], [130, 190]], HOMES: { wolf: [[90, 240]], mfox: [[300, 330], [130, 440]], mhare: [[260, 280], [120, 470], [320, 140], [330, 410]], argali: [[130, 180], [320, 400]], marmot: [[250, 530], [130, 190]] }, EXITS: { bottom: { x: 200, to: 'mn_steppe' }, top: { x: 200, to: 'mn_ridge' } } });
}
function defMnRidge() {
  // 岩の尾根が東西に何本も走る。すき間を抜けて、次の尾根から向こうの斜面をのぞく
  const trail = [[200, 600], [206, 560], [250, 500], [240, 440], [170, 390], [150, 320], [210, 250], [262, 190], [240, 110], [205, 60]], RY = [512, 404, 296, 186, 96], rk = [], r = rng(9404);
  RY.forEach((y0, i) => { for (let x = 14; x < 390; x += 3.7) { const y = y0 + 13 * Math.sin(x / 38 + i * 1.7) + 5 * Math.sin(x / 13 + i); if (Math.sin(x / 27 + i * 2.1) > 0.62 || polyDist(x, y, trail) < 9) continue; rk.push({ x, y: y + (r() - 0.5) * 2, r: 1.7 + r() * 1.4, spr: MNROCK(r), rot: r() * 6.28 }); if (r() < 0.35) rk.push({ x: x + 1, y: y - 4 - r() * 3, r: 1.2 + r(), spr: MNROCK(r), rot: r() * 6.28 }); } });
  function terrain(x, y) { if (polyDist(x, y, trail) < 1.7) return 'path'; return fbm(x / 34 + 8, y / 26 + 3) > 0.5 ? 'mnst' : 'mnsc'; }
  const BUR = [[230, 545], [120, 460], [300, 350], [90, 250], [280, 140]];
  return Object.assign({}, MNBASE, { id: 'mn_ridge', seed: 9404, PATHS: [trail], HUT: NOHUT, terrain, fixedRocks: rk, grassDens: 0.03, MEADOWS: [[110, 455, 34], [300, 450, 34], [90, 345, 32], [300, 345, 34], [110, 240, 34], [310, 240, 30], [150, 140, 32]], PROPS: [],
    treeMax: 16, treeDens: () => 0.01, treePick: () => 'mlarch_b', bushMax: 60, bushP: () => 0.06, rockMax: 60, rockP: () => 0.1, rockR: () => 1.1,
    BUR, HOMES: { argali: [[110, 350], [300, 240], [130, 140], [300, 60]], wolf: [[60, 150]], mfox: [[320, 460]], mhare: [[90, 470], [320, 360]], marmot: BUR }, EXITS: { bottom: { x: 200, to: 'mn_larch' } } });
}
const DEFS = { mn_camp: defMnCamp, mn_steppe: defMnSteppe, mn_larch: defMnLarch, mn_ridge: defMnRidge,  pt_camp: defPtCamp, pt_maze: defPtMaze, pt_steppe: defPtSteppe, pt_gorge: defPtGorge,  mt_road: defMtRoad, mt_beech: defMtBeech, mt_gorge: defMtGorge, mt_ridge: defMtRidge, sk_stream: defSkStream, sk_mikan: defSkMikan, sk_wallow: defSkWallow, sk_ridge: defSkRidge, satoyama: defSatoyama, sawa: defSawa, ridge: defRidge, deep: defDeep, pasture: defPasture, conifer: defConifer, wetland: defWetland, gorge: defGorge, highland: defHighland };

// ---- 地形と配置物を作る（里山は以前と同じ並びになるよう、乱数の使い方を変えていない） ----
function makeWorld(id) {
  const D = DEFS[id](), W = D.size || W0, R = rng(D.seed), { terrain, PATHS, HUT, PROPS, WALLOWS, BAMBOO_GROVES, MEADOWS, streamX } = D;
  const trees = [], bushes = [], bamboo = [], rocks = [], grass = [], logs = [], SIGNS = [];
  function free(x, y, pad) {
    const t = terrain(x, y); if (t === 'water' || t === 'path' || t === 'field' || t === 'mud' || t === 'owater' || t === 'ice' || t === 'clearw' || t === 'nuta' || t === 'mtwater' || t === 'seppi' || t === 'ptwat') return false;
    if (D.AV && avAt(D.AV, x, y, 2)) return false; if (D.noBush && D.noBush(x, y) && !pad.tree) return false;
    if (Math.hypot(x - HUT.x, y - HUT.y) < 26) return false;
    for (const p of PATHS) if (polyDist(x, y, p) < pad) return false;
    return true;
  }
  for (let i = 0; i < (D.mn ? 14000 : 9000) && trees.length < D.treeMax; i++) {
    const x = R() * W.w, y = R() * W.h, t = terrain(x, y);
    if (!free(x, y, 2.4) || t === 'meadow' || t === 'gravel' || t === 'kawara') continue;
    const dens = D.treeDens(t, x, y);
    if (R() > dens) continue;
    if (trees.some(o => Math.abs(o.x - x) < 3.2 && Math.abs(o.y - y) < 3.2)) continue;
    const cedar = t === 'cedar';
    const q = R(), spr = cedar ? ['cedar_a', 'cedar_b', 'cedar_c'][Math.floor(R() * 3)] : D.treePick(q, t, x, y);
    const hkCon = D.conifers && D.conifers.includes(spr), conifer = cedar || spr === 'fir' || hkCon || spr.startsWith('cedar');
    // 北海道のエゾマツ・トドマツは下枝が雪をかぶって地面まで垂れ、1本でも視線を切る
    trees.push({ x, y, trunk: conifer ? 0.3 : 0.4, los: 0.45, crown: spr.startsWith('buna') ? 3.6 + R() * 1.3 : hkCon ? 2.4 + R() * 1.0 : conifer ? 2.2 + R() * 0.8 : 2.6 + R() * 1.8, cedar: conifer, hue: R(), spr, rot: spr.startsWith('buna') || spr === 'lenga_b' ? (R(), 0) : R() * Math.PI * 2, thick: (hkCon && D.thickConifer) || spr.startsWith('buna') });
  }
  for (let i = 0; i < 4500 && bushes.length < D.bushMax; i++) {
    const x = R() * W.w, y = R() * W.h, t = terrain(x, y);
    if (!free(x, y, 2) || t === 'meadow') continue;
    if (R() > D.bushP(t)) continue;
    bushes.push({ x, y, r: 1.1 + R() * 1.3, spr: D.bushSpr ? D.bushSpr(R) : 'bush_' + 'abcd'[Math.floor(R() * 4)], rot: R() * Math.PI * 2 });
  }
  for (const [cx, cy, cr] of BAMBOO_GROVES) for (let i = 0; i < cr * cr * 0.9; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R()) * cr, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.85;
    if (terrain(x, y) === 'path' || terrain(x, y) === 'water' || terrain(x, y) === 'owater' || terrain(x, y) === 'ice' || terrain(x, y) === 'clearw' || terrain(x, y) === 'mtwater' || (D.AV && avAt(D.AV, x, y, 2))) continue;
    bamboo.push({ x, y, r: 1.1 + R() * 0.6, spr: D.bambooSpr ? D.bambooSpr(R) : 'bamboo_' + 'abc'[Math.floor(R() * 3)], rot: R() * Math.PI * 2 });
  }
  for (let i = 0; i < 1600 + (D.rockMax > 160 ? 2400 : 0) && rocks.length < D.rockMax; i++) {
    const x = R() * W.w, y = R() * W.h * D.rockYk;
    if (D.rockOnGravel && terrain(x, y) === (D.rockOnGravel === 'kawara' ? 'kawara' : 'gravel')) { /* 河原の石はそのまま置く */ } else if (!free(x, y, 2)) continue;
    if (R() > D.rockP(x, y)) continue;
    rocks.push({ x, y, r: 0.7 + R() * D.rockR(y), spr: D.rockSpr(R, x, y), rot: R() * Math.PI * 2 });
  }
  for (const [mx, my, mr] of MEADOWS) for (let i = 0; i < mr * mr * (D.grassDens || 0.55); i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R()) * mr * 1.1, x = mx + Math.cos(a) * d, y = my + Math.sin(a) * d;
    const gt = terrain(x, y); if (D.grassOn === 'any' ? (gt === 'path' || gt === 'ice' || gt === 'owater') : D.grassAny ? !D.grassAny.includes(gt) : gt !== (D.grassOn || 'meadow')) continue;
    grass.push({ x, y, r: 1.4 + R() * 0.8, spr: D.grassSpr ? D.grassSpr(R) : 'susuki_' + 'abcd'[Math.floor(R() * 4)], rot: R() * Math.PI * 2 });
  }
  const logOn = D.logOn || ['leaf', 'moss'];
  for (let i = 0; i < 400 && logs.length < D.logMax; i++) { const x = R() * W.w, y = R() * W.h * 0.8; if (!free(x, y, 3) || !logOn.includes(terrain(x, y))) continue; logs.push({ x, y, len: 5 + R() * 3, rot: R() * Math.PI, spr: D.logSpr(R) }); }
  // 決まった場所に置く物（牧草ロール・崖の岩・柵）
  for (const o of D.fixedRocks || []) rocks.push(o);
  if (D.mt) for (const o of D.SPOTS || []) if (o.k === 'den') { for (const L of [trees, bushes, bamboo, rocks]) for (let i = L.length - 1; i >= 0; i--) if (Math.hypot(L[i].x - o.x, L[i].y - o.y) < 7) L.splice(i, 1); rocks.push({ x: o.x, y: o.y, r: 2.0, spr: 'den', rot: 0, den: true }); }
  for (const o of D.fixedLogs || []) logs.push(o);
  for (const o of D.fixedBushes || []) bushes.push(o);
  if (D.pt) for (const b of bushes) b.thorn = b.spr.startsWith('cala');
  for (const o of D.fixedSigns || []) SIGNS.push(o);
  // 痕跡の置き物（掘り起こし・食痕・糞）。ねぐらの周りに置く
  if (D.upright) { for (const b of bushes) b.rot = 0; for (const b of bamboo) b.rot = 0; }
  const HOMES = D.HOMES;
  const signAround = (sp, list, kinds) => { for (const [hx, hy] of list || []) for (let i = 0; i < 4; i++) { const a = R() * 6.28, d = 8 + R() * 22, x = hx + Math.cos(a) * d, y = hy + Math.sin(a) * d; if (free(x, y, 1)) SIGNS.push({ k: i === 3 ? kinds[1] : kinds[0], sp, x, y, rot: R() * 6.28 }); } };
  for (const [sp, kinds] of D.SIGNKINDS || [['boar', ['rooting', 'dung_boar']], ['deer', ['browse', 'dung_deer']], ['bear', ['rooting', 'dung_bear']]]) if (HOMES[sp]) signAround(sp, HOMES[sp], kinds);
  // ---- 視線用の格子 ----
  const CELL = 10, GW = Math.ceil(W.w / CELL), GH = Math.ceil(W.h / CELL);
  const occ = [];
  // 木が何本も重なって立っている所は視線を切る（6m以内にほかの木が2本以上）。1本だけの幹は切らない
  for (const t of trees) { let n = 0; for (const o of trees) if (o !== t && Math.abs(o.x - t.x) < 6 && Math.abs(o.y - t.y) < 6 && Math.hypot(o.x - t.x, o.y - t.y) < 6) n++; t.dense = n >= 2 || t.thick; }
  for (const t of trees) occ.push({ x: t.x, y: t.y, r: t.thick ? 1.5 : t.dense ? 1.0 : t.los, low: false, k: t.dense ? 'grove' : 'tree' });
  for (const b of bushes) { const o = { x: b.x, y: b.y, r: b.r * 0.9, low: false, k: 'bush' }; if (b.thorn) { o.b = b; b.o = o; } occ.push(o); }
  for (const b of bamboo) occ.push({ x: b.x, y: b.y, r: b.r, low: false, k: 'bamboo' });
  for (const r of rocks) occ.push({ x: r.x, y: r.y, r: r.r, low: !!r.low, k: 'rock' });
  for (const g of grass) occ.push({ x: g.x, y: g.y, r: g.r, low: true, k: 'grass' });
  // 石垣・ガードレールは、すき間なく並べて通れなくする（崩れた所だけ抜けられる）
  for (const l of logs) if (l.wall) { for (let d = -l.len / 2 + 0.4; d <= l.len / 2; d += 0.7) { if (l.gap && d > l.gap[0] && d < l.gap[1]) continue; occ.push({ x: l.x + d, y: l.y, r: l.wr, low: true, k: 'log' }); } }
  for (const l of logs) if (!l.wall) for (let k = -2; k <= 2; k++) occ.push({ x: l.x + Math.cos(l.rot) * l.len * k / 5, y: l.y + Math.sin(l.rot) * l.len * k / 5, r: 0.45, low: true, k: 'log' });
  const grid = Array.from({ length: GW * GH }, () => []);
  occ.forEach((o, i) => { const x0 = Math.max(0, Math.floor((o.x - o.r) / CELL)), x1 = Math.min(GW - 1, Math.floor((o.x + o.r) / CELL)), y0 = Math.max(0, Math.floor((o.y - o.r) / CELL)), y1 = Math.min(GH - 1, Math.floor((o.y + o.r) / CELL)); for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) grid[gy * GW + gx].push(i); });
  const stamp = new Uint32Array(occ.length); let stampN = 1;
  function occNear(x, y, rad, out) {
    out.length = 0; stampN++;
    const x0 = Math.max(0, Math.floor((x - rad) / CELL)), x1 = Math.min(GW - 1, Math.floor((x + rad) / CELL)), y0 = Math.max(0, Math.floor((y - rad) / CELL)), y1 = Math.min(GH - 1, Math.floor((y + rad) / CELL));
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) { const cell = grid[gy * GW + gx]; for (let k = 0; k < cell.length; k++) { const i = cell[k]; if (stamp[i] !== stampN) { stamp[i] = stampN; out.push(occ[i]); } } }
    return out;
  }
  const _tmp = [];
  // 二点間の視線が通るか（low = ススキも遮る）
  function losClear(ax, ay, bx, by, low) {
    const mx = (ax + bx) / 2, my = (ay + by) / 2, L = Math.hypot(bx - ax, by - ay);
    occNear(mx, my, L / 2 + 3, _tmp);
    for (const o of _tmp) {
      if (o.low && (!low || low === 'ride')) continue; if (low === 'ride' && o.k === 'bush') continue; // 馬上からは藪ごしに見える
      if (o.k === 'tree') continue; // 細い幹1本では視線は切れない
      if (Math.hypot(ax - o.x, ay - o.y) < o.r || Math.hypot(bx - o.x, by - o.y) < o.r) continue;
      if (segDist(o.x, o.y, ax, ay, bx, by) < o.r) return false;
    }
    return true;
  }
  // 歩けるか（幹と岩は通れない）。出入り口の所だけ、地図の端まで出られる
  const EX = D.EXITS;
  function solidAt(x, y) {
    if (x < 1 || x > W.w - 1) return true;
    if (y < 1 && !(EX.top && Math.abs(x - EX.top.x) < 14 && y > -2)) return true;
    if (y > W.h - 1 && !(EX.bottom && Math.abs(x - EX.bottom.x) < 14 && y < W.h + 2)) return true;
    for (const p of PROPS) if (p.solid && Math.abs(x - p.x) < p.w / 2 && Math.abs(y - p.y) < p.h / 2) return true;
    occNear(x, y, 3, _tmp);
    for (const o of _tmp) { if (o.k === 'rock' && Math.hypot(x - o.x, y - o.y) < o.r) return true; if ((o.k === 'tree' || o.k === 'grove') && Math.hypot(x - o.x, y - o.y) < 0.45) return true; if (o.k === 'log' && Math.hypot(x - o.x, y - o.y) < o.r) return true; }
    return false;
  }
  // トゲ灌木：場所を調べる・切り開く（切った所は通れて、見通しも開く）
  function thornAt(x, y, pad = 0) { occNear(x, y, 3 + pad, _tmp); let b = null, bd = 1e9; for (const o of _tmp) if (o.b && o.r > 0) { const d = Math.hypot(x - o.x, y - o.y); if (d < o.r + pad && d < bd) { bd = d; b = o.b; } } return b; }
  function cutThorn(b) { const i = bushes.indexOf(b); if (i >= 0) bushes.splice(i, 1); if (b.o) b.o.r = 0; }
  function inBamboo(x, y) { return BAMBOO_GROVES.some(([cx, cy, r]) => Math.hypot(x - cx, (y - cy) / 0.85) < r); }
  function inBush(x, y) { occNear(x, y, 3, _tmp); return _tmp.some(o => o.k === 'bush' && Math.hypot(x - o.x, y - o.y) < o.r); }
  // 斜面：標高の傾き。gx,gy は登る向き、g は急さ（0〜0.6くらい）
  const elev = D.elev || null;
  function slopeAt(x, y) { if (!elev) return { gx: 0, gy: 0, g: 0 }; const e = 3, gx = (elev(x + e, y) - elev(x - e, y)) / (2 * e), gy = (elev(x, y + e) - elev(x, y - e)) / (2 * e); return { gx, gy, g: Math.hypot(gx, gy) }; }
  return { id, name: AREA_NAME[id], sk: !!D.sk, mt: !!D.mt, pt: !!D.pt, mn: !!D.mn, BUR: D.BUR || [], POCKETS: D.POCKETS || [], thornAt, cutThorn, AV: D.AV || [], avAt: (x, y, p) => avAt(D.AV || [], x, y, p), SEPPI: D.SEPPI || [], FORD: D.FORD || [], ridgeX: D.ridgeX, elev, slopeAt, streamW: D.streamW || null, SPOTS: D.SPOTS || [], truckMinY: D.truckMinY || 0, wallowSpr: D.wallowSpr, hk: !!D.hk, BASE: D.base || 'leaf', groveName: D.groveName || '竹藪', pathName: D.pathName || '山道', START: D.START || { x: 200, y: 572 }, PROPS, logs, SIGNS, HOMES, W, terrain, TERR, trees, bushes, bamboo, rocks, grass, occ, occNear, losClear, solidAt, inBamboo, inBush, streamX, PATHS, FIELDS: D.FIELDS, MEADOWS, HUT, WALLOWS, BAMBOO_GROVES, EXITS: EX, fbm, rng };
}
const cache = {};
window.makeWorld = id => cache[id] || (cache[id] = makeWorld(id));
window.dropWorlds = pre => { for (const k in cache) if (k.startsWith(pre)) delete cache[k]; };
window.AREA_NAME = AREA_NAME;
window.WORLD = window.makeWorld('satoyama');
})();
