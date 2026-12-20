// 猟 ― WILD HARVEST  見本A：山の地形と配置（単位はメートル、北が上）
'use strict';
const W = { w: 400, h: 600 };

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(1115);
const vnoise = (() => { const r = rng(77), g = []; for (let i = 0; i < 64 * 64; i++) g.push(r()); const at = (i, j) => g[((j & 63) * 64) + (i & 63)];
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (at(i, j) * (1 - sx) + at(i + 1, j) * sx) * (1 - sy) + (at(i, j + 1) * (1 - sx) + at(i + 1, j + 1) * sx) * sy; }; })();
const fbm = (x, y) => vnoise(x, y) * 0.6 + vnoise(x * 2.1 + 9, y * 2.1 + 3) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.1;

// ---- 線と面 ----
const streamX = y => 135 + 42 * Math.sin(y / 85) + 16 * Math.sin(y / 31 + 1);
const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy; let t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
const polyDist = (x, y, pts) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(x, y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return d; };
const PATHS = [
  [[200, 596], [205, 560], [230, 520], [262, 470], [292, 420], [318, 360], [330, 290], [322, 220], [338, 150], [352, 80], [360, 10]],
  [[205, 560], [178, 540], [streamX(530) + 6, 530], [110, 520], [70, 495], [40, 440], [28, 380]],
  [[262, 470], [300, 470], [345, 480], [392, 478]]
];
const FIELDS = [[222, 488, 80, 52], [312, 495, 76, 60], [240, 548, 52, 44], [300, 560, 90, 36], [22, 540, 70, 50]];
const MEADOWS = [[300, 372, 34], [70, 262, 30], [258, 168, 26], [92, 438, 20]];
const CEDAR = { x0: 0, y0: 0, x1: 120, y1: 210 };
const HUT = { x: 178, y: 585, r: 14 };
// 拠点の置き物（中心・幅・高さ、メートル）。solid=通れない
const PROPS = [
  { k: 'hut', x: 178, y: 584, w: 11, h: 9.2, solid: true },
  { k: 'woodpile', x: 192, y: 583, w: 5, h: 3.1, solid: true },
  { k: 'truck_empty', x: 211, y: 586, w: 3.2, h: 6, solid: true },
  { k: 'barrel', x: 165, y: 579, w: 2.6, h: 2.6, solid: false },
  { k: 'rack', x: 178, y: 574, w: 7, h: 2, solid: false }
];
const WALLOWS = [[streamX(330) + 9, 330], [streamX(410) - 8, 410], [streamX(205) + 8, 205], [228, 455]];
const BAMBOO_GROVES = [[200, 470, 12], [372, 440, 14], [58, 515, 11], [180, 300, 10], [372, 250, 12], [30, 120, 9]];

function inField(x, y) { const px = x + (fbm(y / 11, 1.3) - 0.5) * 10, py = y + (fbm(x / 11, 2.7) - 0.5) * 10; return FIELDS.some(([fx, fy, fw, fh]) => px >= fx && px <= fx + fw && py >= fy && py <= fy + fh); }
function meadowAt(x, y) { return MEADOWS.some(([mx, my, r]) => Math.hypot(x - mx, y - my) < r * (0.82 + 0.3 * fbm(x / 9, y / 9))); }
function distStream(x, y) { return Math.abs(x - streamX(y)) * Math.cos(Math.atan(0.5)); }
// 地面の種類：water stream / mud / path / field / meadow(ススキ) / grass / cedar / leaf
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
// 足音の大きさ（倍率）と、足跡の残りやすさ
const TERR = {
  water: { noise: 0.7, track: 0, name: '沢' }, mud: { noise: 0.8, track: 1.0, name: '泥' }, path: { noise: 0.55, track: 0.4, name: '山道' },
  field: { noise: 0.8, track: 0.9, name: '畑' }, meadow: { noise: 1.3, track: 0.5, name: 'ススキ' }, grass: { noise: 0.9, track: 0.5, name: '草地' },
  cedar: { noise: 0.85, track: 0.6, name: '杉林' }, leaf: { noise: 1.45, track: 0.6, name: '落ち葉' }
};

// ---- 配置物（円で持つ） ----
// solid: 視線を切る円。trees は幹(通れない) + 下草(視線を切る) + 樹冠(見た目)
const trees = [], bushes = [], bamboo = [], rocks = [], grass = [];
function free(x, y, pad) {
  const t = terrain(x, y); if (t === 'water' || t === 'path' || t === 'field' || t === 'mud') return false;
  if (Math.hypot(x - HUT.x, y - HUT.y) < 26) return false;
  for (const p of PATHS) if (polyDist(x, y, p) < pad) return false;
  return true;
}
for (let i = 0; i < 9000 && trees.length < 2300; i++) {
  const x = R() * W.w, y = R() * W.h, t = terrain(x, y);
  if (!free(x, y, 2.4) || t === 'meadow') continue;
  const dens = t === 'cedar' ? 0.95 : t === 'grass' ? 0.06 : 0.42 + 0.5 * fbm(x / 40, y / 40);
  if (R() > dens) continue;
  if (trees.some(o => Math.abs(o.x - x) < 3.2 && Math.abs(o.y - y) < 3.2)) continue;
  const cedar = t === 'cedar';
  const q = R(), spr = cedar ? ['cedar_a', 'cedar_b', 'cedar_c'][Math.floor(R() * 3)] : (q < 0.5 ? 'tree_oak' : q < 0.72 ? 'tree_maple' : q < 0.92 ? 'tree_ginkgo' : 'tree_bare');
  trees.push({ x, y, trunk: cedar ? 0.3 : 0.4, los: 0.45, crown: cedar ? 2.2 + R() * 0.8 : 2.6 + R() * 1.8, cedar, hue: R(), spr, rot: R() * Math.PI * 2 });
}
for (let i = 0; i < 4500 && bushes.length < 760; i++) {
  const x = R() * W.w, y = R() * W.h, t = terrain(x, y);
  if (!free(x, y, 2) || t === 'meadow') continue;
  if (R() > (t === 'grass' ? 0.25 : t === 'cedar' ? 0.5 : 0.6)) continue; // 杉林にも下草
  bushes.push({ x, y, r: 1.1 + R() * 1.3, spr: 'bush_' + 'abcd'[Math.floor(R() * 4)], rot: R() * Math.PI * 2 });
}
for (const [cx, cy, cr] of BAMBOO_GROVES) for (let i = 0; i < cr * cr * 0.9; i++) {
  const a = R() * Math.PI * 2, d = Math.sqrt(R()) * cr, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.85;
  if (terrain(x, y) === 'path' || terrain(x, y) === 'water') continue;
  bamboo.push({ x, y, r: 1.1 + R() * 0.6, spr: 'bamboo_' + 'abc'[Math.floor(R() * 3)], rot: R() * Math.PI * 2 });
}
for (let i = 0; i < 1600 && rocks.length < 160; i++) {
  const x = R() * W.w, y = R() * W.h * 0.75; if (!free(x, y, 2)) continue;
  if (R() > (y < 160 ? 0.5 : 0.12) * (Math.abs(x - streamX(y)) < 10 ? 3 : 1)) continue;
  rocks.push({ x, y, r: 0.7 + R() * (y < 160 ? 2.2 : 1.2), spr: 'rock_' + 'abcde'[Math.floor(R() * 5)], rot: R() * Math.PI * 2 });
}
for (const [mx, my, mr] of MEADOWS) for (let i = 0; i < mr * mr * 0.55; i++) {
  const a = R() * Math.PI * 2, d = Math.sqrt(R()) * mr * 1.1, x = mx + Math.cos(a) * d, y = my + Math.sin(a) * d;
  if (terrain(x, y) !== 'meadow') continue;
  grass.push({ x, y, r: 1.4 + R() * 0.8, spr: 'susuki_' + 'abcd'[Math.floor(R() * 4)], rot: R() * Math.PI * 2 });
}

const logs = [];
for (let i = 0; i < 400 && logs.length < 14; i++) { const x = R() * W.w, y = R() * W.h * 0.8; if (!free(x, y, 3) || terrain(x, y) !== 'leaf') continue; logs.push({ x, y, len: 5 + R() * 3, rot: R() * Math.PI, spr: 'log_' + 'ab'[Math.floor(R() * 2)] }); }
// 痕跡の置き物（掘り起こし・食痕・糞）。ねぐらの周りに置く
const SIGNS = [];
const HOMES = { boar: [[WALLOWS[0][0], WALLOWS[0][1]], [228, 455]], deer: [[300, 372], [258, 168], [70, 262]] };
for (const [hx, hy] of HOMES.boar) for (let i = 0; i < 4; i++) { const a = R() * 6.28, d = 8 + R() * 22, x = hx + Math.cos(a) * d, y = hy + Math.sin(a) * d; if (free(x, y, 1)) SIGNS.push({ k: i === 3 ? 'dung_boar' : 'rooting', sp: 'boar', x, y, rot: R() * 6.28 }); }
for (const [hx, hy] of HOMES.deer) for (let i = 0; i < 4; i++) { const a = R() * 6.28, d = 8 + R() * 22, x = hx + Math.cos(a) * d, y = hy + Math.sin(a) * d; if (free(x, y, 1)) SIGNS.push({ k: i === 3 ? 'dung_deer' : 'browse', sp: 'deer', x, y, rot: R() * 6.28 }); }
// ---- 視線用の格子 ----
const CELL = 10, GW = Math.ceil(W.w / CELL), GH = Math.ceil(W.h / CELL);
// 円の配列 {x,y,r,low}  low=true はススキ（伏せている時だけ視線を切る）
const occ = [];
// 木が何本も重なって立っている所は視線を切る（6m以内にほかの木が2本以上）。1本だけの幹は切らない
for (const t of trees) { let n = 0; for (const o of trees) if (o !== t && Math.abs(o.x - t.x) < 6 && Math.abs(o.y - t.y) < 6 && Math.hypot(o.x - t.x, o.y - t.y) < 6) n++; t.dense = n >= 2; }
for (const t of trees) occ.push({ x: t.x, y: t.y, r: t.dense ? 1.0 : t.los, low: false, k: t.dense ? 'grove' : 'tree' });
for (const b of bushes) occ.push({ x: b.x, y: b.y, r: b.r * 0.9, low: false, k: 'bush' });
for (const b of bamboo) occ.push({ x: b.x, y: b.y, r: b.r, low: false, k: 'bamboo' });
for (const r of rocks) occ.push({ x: r.x, y: r.y, r: r.r, low: false, k: 'rock' });
for (const g of grass) occ.push({ x: g.x, y: g.y, r: g.r, low: true, k: 'grass' });
for (const l of logs) for (let k = -2; k <= 2; k++) occ.push({ x: l.x + Math.cos(l.rot) * l.len * k / 5, y: l.y + Math.sin(l.rot) * l.len * k / 5, r: 0.45, low: true, k: 'log' });
const grid = Array.from({ length: GW * GH }, () => []);
occ.forEach((o, i) => { const x0 = Math.max(0, Math.floor((o.x - o.r) / CELL)), x1 = Math.min(GW - 1, Math.floor((o.x + o.r) / CELL)), y0 = Math.max(0, Math.floor((o.y - o.r) / CELL)), y1 = Math.min(GH - 1, Math.floor((o.y + o.r) / CELL)); for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) grid[gy * GW + gx].push(i); });
const stamp = new Uint32Array(occ.length); let stampN = 1;
function occNear(x, y, rad, out) {
  out.length = 0; stampN++;
  const x0 = Math.max(0, Math.floor((x - rad) / CELL)), x1 = Math.min(GW - 1, Math.floor((x + rad) / CELL)), y0 = Math.max(0, Math.floor((y - rad) / CELL)), y1 = Math.min(GH - 1, Math.floor((y + rad) / CELL));
  for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) { const cell = grid[gy * GW + gx]; for (let k = 0; k < cell.length; k++) { const i = cell[k]; if (stamp[i] !== stampN) { stamp[i] = stampN; out.push(occ[i]); } } }
  return out;
}
// 二点間の視線が通るか（low = ススキも遮る）
const _tmp = [];
function losClear(ax, ay, bx, by, low) {
  const mx = (ax + bx) / 2, my = (ay + by) / 2, L = Math.hypot(bx - ax, by - ay);
  occNear(mx, my, L / 2 + 3, _tmp);
  for (const o of _tmp) {
    if (o.low && !low) continue;
    if (o.k === 'tree') continue; // 細い幹1本では視線は切れない
    if (Math.hypot(ax - o.x, ay - o.y) < o.r || Math.hypot(bx - o.x, by - o.y) < o.r) continue;
    if (segDist(o.x, o.y, ax, ay, bx, by) < o.r) return false;
  }
  return true;
}
// 歩けるか（幹と岩は通れない）
function solidAt(x, y) {
  if (x < 1 || y < 1 || x > W.w - 1 || y > W.h - 1) return true;
  for (const p of PROPS) if (p.solid && Math.abs(x - p.x) < p.w / 2 && Math.abs(y - p.y) < p.h / 2) return true;
  occNear(x, y, 3, _tmp);
  for (const o of _tmp) { if (o.k === 'rock' && Math.hypot(x - o.x, y - o.y) < o.r) return true; if ((o.k === 'tree' || o.k === 'grove') && Math.hypot(x - o.x, y - o.y) < 0.45) return true; if (o.k === 'log' && Math.hypot(x - o.x, y - o.y) < o.r) return true; }
  return false;
}
function inBamboo(x, y) { return BAMBOO_GROVES.some(([cx, cy, r]) => Math.hypot(x - cx, (y - cy) / 0.85) < r); }
function inBush(x, y) { occNear(x, y, 3, _tmp); return _tmp.some(o => o.k === 'bush' && Math.hypot(x - o.x, y - o.y) < o.r); }

window.WORLD = { PROPS, logs, SIGNS, HOMES, W, terrain, TERR, trees, bushes, bamboo, rocks, grass, occ, occNear, losClear, solidAt, inBamboo, inBush, streamX, PATHS, FIELDS, MEADOWS, HUT, WALLOWS, BAMBOO_GROVES, fbm, rng };
