// 猟 ― WILD HARVEST  M1：里山の縦切り（単位はメートル、北が上）
(() => {
'use strict';
let WD = window.WORLD, { W, terrain, TERR, losClear, solidAt, occNear, HUT } = WD;
const cv = document.getElementById('cv'), cx = cv.getContext('2d');
const fog = document.createElement('canvas'), fx = fog.getContext('2d');
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return Math.abs(d); };
const dirName = a => ['東', '南東', '南', '南西', '西', '北西', '北', '北東'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
const rnd = WD.rng(4242);
const SZ = 2.8; // 人と獣は実寸の2.4倍で描く（照準と当たり判定も同じ倍率）

// ---------- 素材の読み込み ----------
const SPR = {}, TEX = {};
const sprNames = ['hw_front', 'hw_side', 'hw_back', 'hf_stand', 'hf_stalk', 'hf_aim', 'hf_carry', 'hs_stand', 'hs_stalk', 'hs_aim', 'hs_carry', 'hf_track', 'hf_trap', 'hs_track', 'hs_trap', 'hb_stalk', 'hb_aim', 'hb_carry', 'hb_track', 'hb_trap', 'h_stand', 'h_walkA', 'h_walkB', 'h_stalk', 'h_prone', 'h_aim', 'h_track', 'h_trap', 'h_carry',
  ...['boar', 'inobuta'].flatMap(a => ['stand', 'walkA', 'walkB', 'run', 'root', 'rest', 'dead'].map(p => a + '_' + p)),
  ...['stag', 'doe'].flatMap(a => ['graze', 'walkA', 'walkB', 'run', 'alert', 'rest', 'dead'].map(p => a + '_' + p)),
  'pheasant_ground', 'pheasant_flyA', 'pheasant_flyB', 'pheasant_dead', 'feathers',
  ...['bear', 'badger', 'monkey'].flatMap(a => ['stand', 'walkA', 'walkB', 'run', 'rest', 'dead'].map(p => a + '_' + p)),
  ...['graze', 'walkA', 'walkB', 'run', 'alert', 'rest', 'dead'].map(p => 'kyon_' + p),
  ...['crow', 'dove', 'sparrow', 'starling'].flatMap(b => ['ground', 'flyA', 'flyB', 'dead'].map(p => b + '_' + p)), 'flock_sparrow', 'flock_starling', 'tr_bear', 'tr_badger', 'tr_monkey', 'dung_bear',
  'tree_oak', 'tree_ginkgo', 'tree_maple', 'tree_bare', 'cedar_a', 'cedar_b', 'cedar_c', 'bamboo_a', 'bamboo_b', 'bamboo_c',
  'bush_a', 'bush_b', 'bush_c', 'bush_d', 'susuki_a', 'susuki_b', 'susuki_c', 'susuki_d', 'log_a', 'log_b',
  'rock_a', 'rock_b', 'rock_c', 'rock_d', 'rock_e', 'tr_boar', 'tr_deer', 'tr_pheasant', 'wallow', 'rooting', 'browse',
  'dung_deer', 'dung_boar', 'blood_drops', 'blood_smear', 'snare', 'snare_hidden', 'boxtrap_open', 'boxtrap_closed', 'hut', 'woodpile', 'truck', 'barrel', 'rack', 'guts', 'bloodpool', 'truck_empty', 'truck_deer', 'truck_boar', 'pine', 'beech', 'fir', 'boulder', 'riverrocks', 'mosslog', 'cedar_snow', 'bare_snow', 'bush_snow', 'rock_snow'];
const texNames = ['grass', 'leaf', 'cedar', 'path', 'mud', 'field', 'meadow', 'water', 'snow', 'snowpatch', 'gravel', 'ridge', 'moss'];
let loaded = 0; const total = sprNames.length + texNames.length;
const onLoad = () => { loaded++; $('loadBar').style.width = (loaded / total * 100) + '%'; if (loaded === total) ready(); };
for (const n of sprNames) { const im = new Image(); im.onload = onLoad; im.onerror = onLoad; im.src = 'assets/' + n + '.webp'; SPR[n] = im; }
for (const n of texNames) { const im = new Image(); im.onload = onLoad; im.onerror = onLoad; im.src = 'assets/t_' + n + '.jpg'; TEX[n] = im; }

// ---------- 地面：区画ごとに模様で描いて取っておく ----------
const TG = 2, GWd = W.w * TG, GHt = W.h * TG; // 地形の格子（1m に 2 マス）
const TID = { leaf: 0, grass: 1, cedar: 2, meadow: 3, field: 4, path: 5, mud: 6, water: 7, gravel: 8, ridge: 9, fir: 10, moss: 11 }, TORDER = ['leaf', 'moss', 'grass', 'cedar', 'fir', 'meadow', 'field', 'ridge', 'gravel', 'path', 'mud', 'water'];
const TSIZE = { moss: 6, fir: 6, snow: 6, snowpatch: 6, gravel: 4, ridge: 6, leaf: 5, grass: 5, cedar: 6, meadow: 5, field: 6, path: 4, mud: 6, water: 4 };
let tgrid = null, shadeG = null;
function buildTerrain() {
  tgrid = new Uint8Array(GWd * GHt); shadeG = new Uint8Array(GWd * GHt);
  for (let j = 0; j < GHt; j++) for (let i = 0; i < GWd; i++) { const x = (i + 0.5) / TG, y = (j + 0.5) / TG; tgrid[j * GWd + i] = TID[terrain(x, y)]; shadeG[j * GWd + i] = 255 * Math.max(0, Math.min(1, (WD.fbm(x / 14, y / 14) - 0.35) * 1.6)); }
}
const CH = 40;
// 地形ごとの塗り範囲（区画ごとの Path2D、単位メートル）。絵を取っておく描画領域は作らない（iPhone の記憶上限対策）
const TPATH = [];
// 縁は格子の階段にせず、ならした値の等高線（マーチングスクエア）でなめらかにつなぐ
function buildPaths() {
  const NI = Math.ceil(W.w / CH), NJ = Math.ceil(W.h / CH), RB = 2, TH = 0.42;
  const fields = {};
  for (const t of TORDER) {
    if (t === 'leaf') continue; const id = TID[t];
    // 箱ぼかし（半径 RB マス）を累積和で
    const I = new Float32Array((GWd + 1) * (GHt + 1));
    for (let j = 0; j < GHt; j++) { let row = 0; for (let i = 0; i < GWd; i++) { row += tgrid[j * GWd + i] === id ? 1 : 0; I[(j + 1) * (GWd + 1) + i + 1] = I[j * (GWd + 1) + i + 1] + row; } }
    const F = new Float32Array(GWd * GHt); let any = false;
    for (let j = 0; j < GHt; j++) for (let i = 0; i < GWd; i++) {
      const x0 = Math.max(0, i - RB), x1 = Math.min(GWd, i + RB + 1), y0 = Math.max(0, j - RB), y1 = Math.min(GHt, j + RB + 1);
      const v = (I[y1 * (GWd + 1) + x1] - I[y0 * (GWd + 1) + x1] - I[y1 * (GWd + 1) + x0] + I[y0 * (GWd + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      F[j * GWd + i] = v; if (v > TH) any = true;
    }
    if (any) fields[t] = F;
  }
  // 雪の斑（まだら）：解けかけの雪と、積雪時の道に残る雪。数メートル単位のゆらぎで形を決める
  const melt = new Float32Array(GWd * GHt), road = new Float32Array(GWd * GHt);
  for (let j = 0; j < GHt; j++) for (let i = 0; i < GWd; i++) {
    const x = (i + 0.5) / TG, y = (j + 0.5) / TG, k = j * GWd + i, t = tgrid[k];
    const n = WD.fbm(x / 9 + 31, y / 9 + 7) * 0.7 + WD.fbm(x / 2.6 + 50, y / 2.6 + 11) * 0.3;
    melt[k] = t === TID.water ? 0 : n - 0.52 + TH;
    road[k] = t === TID.path ? n - 0.30 + TH : 0;
  }
  fields['~melt'] = melt; fields['~road'] = road;
  const val = (F, i, j) => F[Math.min(GHt - 1, Math.max(0, j)) * GWd + Math.min(GWd - 1, Math.max(0, i))];
  const px = i => Math.min(W.w, Math.max(0, (i + 0.5) / TG)), py = j => Math.min(W.h, Math.max(0, (j + 0.5) / TG));
  for (let cj = 0; cj < NJ; cj++) for (let ci = 0; ci < NI; ci++) {
    const o = { ci, cj, p: {} };
    const i0 = ci * CH * TG - 2, i1 = Math.min(GWd, (ci + 1) * CH * TG + 2), j0 = cj * CH * TG - 2, j1 = Math.min(GHt, (cj + 1) * CH * TG + 2); // 隣の区画と1m重ねて、境目に細い線が出ないようにする
    for (const t in fields) {
      const F = fields[t]; let path = null;
      for (let j = j0; j < j1; j++) {
        let run = null;
        const flush = iEnd => { if (run !== null) { (path || (path = new Path2D())).rect(px(run), py(j), px(iEnd) - px(run), py(j + 1) - py(j)); run = null; } };
        for (let i = i0; i < i1; i++) {
          const a = val(F, i, j), b = val(F, i + 1, j), c = val(F, i + 1, j + 1), d = val(F, i, j + 1);
          const ia = a > TH, ib = b > TH, ic = c > TH, id2 = d > TH;
          if (ia && ib && ic && id2) { if (run === null) run = i; continue; }
          flush(i);
          if (!ia && !ib && !ic && !id2) continue;
          const X0 = px(i), X1 = px(i + 1), Y0 = py(j), Y1 = py(j + 1), pts = [];
          const lerp = (u, v) => (TH - u) / (v - u);
          // 時計回りに角と辺の交点をたどる
          const C = [[X0, Y0, a, ia], [X1, Y0, b, ib], [X1, Y1, c, ic], [X0, Y1, d, id2]];
          for (let k = 0; k < 4; k++) {
            const [x, y, v, inn] = C[k], [x2, y2, v2, inn2] = C[(k + 1) % 4];
            if (inn) pts.push([x, y]);
            if (inn !== inn2) { const f = lerp(v, v2); pts.push([x + (x2 - x) * f, y + (y2 - y) * f]); }
          }
          if (pts.length >= 3) { path = path || new Path2D(); path.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) path.lineTo(pts[k][0], pts[k][1]); path.closePath(); }
        }
        flush(i1);
      }
      if (path) o.p[t] = path;
    }
    TPATH.push(o);
  }
}
let shadeCan = null;
function buildShade() {
  shadeCan = mk(GWd, GHt); const g = shadeCan.getContext('2d'), img = g.createImageData(GWd, GHt), d = img.data;
  for (let k = 0; k < shadeG.length; k++) d[k * 4 + 3] = shadeG[k] * 0.3;
  g.putImageData(img, 0, 0);
}
function snowTex(t) {
  if (!G || G.snow !== 2 || t === 'water' || t === 'path' || t[0] === '~') return t;
  return 'snow';
}
function tileArea(c, t, x0, y0, x1, y1) {
  t = snowTex(t); const im = TEX[t === 'fir' ? 'cedar' : t]; if (!im || !im.width) return; const T = TSIZE[t] || 5;
  for (let y = Math.floor(y0 / T) * T; y < y1; y += T) for (let x = Math.floor(x0 / T) * T; x < x1; x += T) c.drawImage(im, x, y, T + 0.03, T + 0.03);
}
function drawGround(c, vx0, vy0, vx1, vy1, z) {
  c.drawImage(lowGround, 0, 0, W.w, W.h);
  // 双眼鏡などで引いた時は、猟師の近くだけ模様を描く
  if (z < 6) { const h = S.h; vx0 = Math.max(vx0, h.x - 70); vy0 = Math.max(vy0, h.y - 70); vx1 = Math.min(vx1, h.x + 70); vy1 = Math.min(vy1, h.y + 70); }
  const ax0 = Math.max(0, vx0), ay0 = Math.max(0, vy0), ax1 = Math.min(W.w, vx1), ay1 = Math.min(W.h, vy1);
  if (ax1 <= ax0 || ay1 <= ay0) return;
  tileArea(c, 'leaf', ax0, ay0, ax1, ay1);
  for (const o of TPATH) {
    const bx0 = o.ci * CH, by0 = o.cj * CH; if (bx0 > ax1 || bx0 + CH < ax0 || by0 > ay1 || by0 + CH < ay0) continue;
    const ex = [Math.max(ax0, bx0 - 1), Math.max(ay0, by0 - 1), Math.min(ax1, bx0 + CH + 1), Math.min(ay1, by0 + CH + 1)];
    for (const t in o.p) { if (t[0] === '~') continue; c.save(); c.clip(o.p[t]); tileArea(c, t, ...ex); c.restore(); }
    // 雪の斑を重ねる：解けかけは全体に、積雪の日は道の上に
    const sk = G && G.snow === 1 ? '~melt' : G && G.snow === 2 ? '~road' : null;
    if (sk && o.p[sk]) { c.save(); c.clip(o.p[sk]); tileArea(c, 'snow', ...ex); c.restore(); }
  }
  c.drawImage(shadeCan, 0, 0, W.w, W.h);
}
function snowSpr(name) {
  if (!G) return name;
  // 12月半ばを過ぎると落葉樹は葉を落とす
  const [, m, d] = G.date, bare = (m === 12 && d >= 10) || m === 1 || m === 2 || m === 3;
  if (G.snow !== 2) return bare && (name === 'tree_oak' || name === 'tree_maple' || name === 'tree_ginkgo' || name === 'beech') ? 'tree_bare' : name;
  if (name.startsWith('cedar') || name === 'fir') return 'cedar_snow';
  if (name.startsWith('tree_') || name === 'beech') return 'bare_snow';
  if (name.startsWith('bush')) return 'bush_snow';
  if (name.startsWith('rock') || name === 'boulder') return 'rock_snow';
  return name;
}
function drawStatics(c, inV) {
  for (const [wx, wy] of WD.WALLOWS) if (inV(wx, wy, 6)) spr(c, 'wallow', wx, wy, 9, 0.3);
  for (const s2 of WD.SIGNS) if (inV(s2.x, s2.y, 3)) spr(c, s2.k, s2.x, s2.y, s2.k === 'browse' ? 3.2 : 2.2, s2.rot);
  for (const l of WD.logs) if (inV(l.x, l.y, l.len)) spr(c, l.spr, l.x, l.y, l.len, l.rot);
  for (const r of WD.rocks) if (inV(r.x, r.y, r.r * 1.3)) spr(c, snowSpr(r.spr), r.x, r.y, r.r * 2.3, r.rot);
  for (const b of WD.bushes) if (inV(b.x, b.y, b.r * 1.3)) spr(c, snowSpr(b.spr), b.x, b.y, b.r * 2.4, b.rot);
  for (const p of WD.PROPS) if (inV(p.x, p.y, Math.max(p.w, p.h)) && !(p.k === 'truck_empty' && S && S.truck)) { const im = SPR[p.k]; if (im && im.width) c.drawImage(im, p.x - p.w / 2, p.y - p.h / 2, p.w, p.h); }
}
// 画像を「長い辺 = size メートル」で、中心(x,y)・回転rotで描く
function spr(g, name, x, y, size, rot) {
  const im = SPR[name]; if (!im || !im.width) return;
  const k = size / Math.max(im.width, im.height);
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); g.restore();
}
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let lowGround = null;
function buildLowGround() {
  const col = [[118, 96, 62], [126, 140, 84], [84, 70, 48], [172, 160, 118], [96, 72, 52], [178, 156, 116], [92, 72, 52], [104, 128, 128], [128, 124, 112], [124, 108, 86], [70, 74, 52], [104, 84, 52]];
  lowGround = mk(GWd, GHt); const g = lowGround.getContext('2d'), img = g.createImageData(GWd, GHt), d = img.data;
  for (let k = 0; k < tgrid.length; k++) { const c = col[tgrid[k]], s = 1 - shadeG[k] / 255 * 0.28; d[k * 4] = c[0] * s; d[k * 4 + 1] = c[1] * s; d[k * 4 + 2] = c[2] * s; d[k * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
}

// ---------- 全景の地図 ----------
let mapImg = null;
function buildMap() {
  const P = 3; mapImg = mk(W.w * P, W.h * P); const g = mapImg.getContext('2d');
  g.imageSmoothingEnabled = true; g.drawImage(lowGround, 0, 0, W.w * P, W.h * P);
  g.scale(P, P);
  g.fillStyle = 'rgba(60,100,40,.55)'; for (const b of WD.bamboo) { g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); }
  for (const t of WD.trees) { g.fillStyle = t.cedar ? 'rgba(28,46,26,.8)' : 'rgba(52,70,34,.6)'; g.beginPath(); g.arc(t.x, t.y, t.crown * 0.9, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(150,150,140,.9)'; for (const r of WD.rocks) { g.beginPath(); g.arc(r.x, r.y, r.r, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(80,55,35,.9)'; for (const [x, y] of WD.WALLOWS) { g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
  for (const p of WD.PROPS) if (p.solid) { g.fillStyle = '#7a5a40'; g.fillRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h); }
}
const mapCv = $('mapCv');
function drawMap() {
  $('mapCap').textContent = `${window.AREA_NAME[S.area]}（${W.w}m×${W.h}m）。獣の居場所は地図には出ない`;
  const r = mapCv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
  mapCv.width = Math.round(r.width * d); mapCv.height = Math.round(r.height * d);
  const g = mapCv.getContext('2d'), k = Math.min(r.width / W.w, r.height / W.h), ox = (r.width - W.w * k) / 2, oy = (r.height - W.h * k) / 2;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, r.width, r.height);
  g.save(); g.translate(ox, oy); g.scale(k, k);
  g.drawImage(mapImg, 0, 0, W.w, W.h);
  g.strokeStyle = 'rgba(244,236,216,.5)'; g.lineWidth = 1 / k; g.strokeRect(0, 0, W.w, W.h);
  // 見つけた足跡と血痕
  g.fillStyle = 'rgba(60,30,10,.9)'; for (const p of S.prints) if (p.seen > 0) { g.beginPath(); g.arc(p.x, p.y, 1.2, 0, TAU); g.fill(); }
  g.fillStyle = '#b0201a'; for (const b of S.blood) if (b.seen > 0) { g.beginPath(); g.arc(b.x, b.y, 1.4, 0, TAU); g.fill(); }
  // 今見えている範囲
  g.fillStyle = 'rgba(255,248,225,.18)'; g.beginPath(); for (let i = 0; i < S.rayN; i += 4) { const a = i / S.rayN * TAU, rr = S.rays[i]; const x = S.h.x + Math.cos(a) * rr, y = S.h.y + Math.sin(a) * rr; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.fill();
  // 小屋と猟師
  g.fillStyle = '#e8b34a'; g.font = `600 ${13 / k}px sans-serif`; g.textAlign = 'center'; if (S.area === 'satoyama') g.fillText('小屋', HUT.x, HUT.y - 10);
  for (const [e, y, dy] of exitList()) { g.fillStyle = '#9fd3e8'; g.textAlign = e.x > W.w - 90 ? 'right' : e.x < 90 ? 'left' : 'center'; g.fillText((dy < 0 ? '▲ ' : '▼ ') + window.AREA_NAME[e.to], e.x, dy > 0 ? y + 16 / k : y - 6 / k); }
  const h = S.h; g.save(); g.translate(h.x, h.y); g.rotate(h.face);
  g.fillStyle = '#e8742a'; g.strokeStyle = '#fff'; g.lineWidth = 2 / k; g.beginPath(); g.moveTo(11 / k, 0); g.lineTo(-7 / k, -7 / k); g.lineTo(-3 / k, 0); g.lineTo(-7 / k, 7 / k); g.closePath(); g.fill(); g.stroke(); g.restore();
  g.restore();
  // 方位・風・縮尺
  g.fillStyle = '#f4ecd8'; g.font = '600 14px sans-serif'; g.textAlign = 'center'; g.fillText('北', ox + 18, oy + 22);
  g.save(); g.translate(ox + W.w * k - 26, oy + 26); g.rotate(S.wind.dir); g.strokeStyle = '#f4ecd8'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-12, 0); g.lineTo(12, 0); g.moveTo(6, -6); g.lineTo(12, 0); g.lineTo(6, 6); g.stroke(); g.restore();
  g.fillText('風', ox + W.w * k - 26, oy + 54);
  const bx = ox + 14, by = oy + W.h * k - 16; g.strokeStyle = '#f4ecd8'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + 100 * k, by); g.stroke(); g.textAlign = 'left'; g.font = '12px sans-serif'; g.fillText('100m', bx, by - 6);
}
function openMap() { if (!S || !S.started || S.over) return; if (S.aim) return; S.mapOpen = true; S.h.tx = null; $('mapOv').classList.add('on'); drawMap(); }
function closeMap() { S.mapOpen = false; $('mapOv').classList.remove('on'); }
$('bMap').onclick = openMap; $('bMapClose').onclick = closeMap;

// ---------- 獣の種類 ----------
const SP = {
  deer: { cls: 'big', name: '鹿', len: 1.6, wid: 0.5, walk: 0.6, run: 9, sight: [80, 28, 10], fov: 2.6, hear: 1.25, smell: 7, step: 4, vital: 0.2, track: '偶蹄（細く尖ったひづめ）', tr: 'tr_deer' },
  boar: { cls: 'big', name: '猪', len: 1.4, wid: 0.6, walk: 0.55, run: 7.5, sight: [40, 14, 5], fov: 2.1, hear: 1.0, smell: 8, step: 6, vital: 0.2, track: '偶蹄（丸く、副蹄の跡がある）', tr: 'tr_boar' },
  pheasant: { cls: 'bird', name: 'キジ', len: 0.8, wid: 0.25, walk: 0.4, run: 14, sight: [30, 10, 4], fov: 3.6, hear: 1.0, smell: 0, step: 2, vital: 0.12, track: '鳥（三つ又の小さな跡）', tr: 'tr_pheasant', flush: [3, 11, 6] },
  bear: { cls: 'big', name: '熊', len: 1.8, wid: 0.75, walk: 0.5, run: 8.5, sight: [35, 12, 5], fov: 2.2, hear: 1.1, smell: 11, step: 7, vital: 0.22, track: '五本指の大きな足跡。爪の跡がある', tr: 'tr_bear' },
  badger: { cls: 'mid', name: '穴熊', len: 0.75, wid: 0.35, walk: 0.3, run: 3.5, sight: [14, 6, 3], fov: 2.0, hear: 1.2, smell: 9, step: 2.5, vital: 0.11, track: '五本指。前足の爪が長い', tr: 'tr_badger' },
  monkey: { cls: 'mid', name: '猿', len: 0.6, wid: 0.3, walk: 0.5, run: 6.5, sight: [75, 28, 10], fov: 3.0, hear: 1.2, smell: 2, step: 2.5, vital: 0.1, track: '人の手に似た小さな跡', tr: 'tr_monkey' },
  kyon: { cls: 'mid', name: 'キョン', len: 0.9, wid: 0.35, walk: 0.45, run: 8, sight: [45, 16, 6], fov: 2.6, hear: 1.3, smell: 7, step: 3, vital: 0.14, track: '偶蹄（鹿より小さい）', tr: 'tr_deer' },
  crow: { cls: 'bird', name: 'カラス', len: 0.55, wid: 0.3, walk: 0.35, run: 12, sight: [60, 25, 10], fov: 3.6, hear: 1.2, smell: 0, step: 1, vital: 0.12, flush: [8, 25, 15] },
  dove: { cls: 'bird', name: 'キジバト', len: 0.4, wid: 0.2, walk: 0.3, run: 13, sight: [35, 12, 5], fov: 3.4, hear: 1.0, smell: 0, step: 1, vital: 0.1, flush: [4, 14, 8] },
  starling: { cls: 'bird', name: 'ムクドリの群れ', len: 1.3, wid: 0.9, walk: 0.3, run: 14, sight: [40, 15, 6], fov: 3.6, hear: 1.1, smell: 0, step: 1, vital: 0.5, flock: true, flush: [5, 16, 9] },
  sparrow: { cls: 'bird', name: 'スズメの群れ', len: 1.0, wid: 0.7, walk: 0.3, run: 14, sight: [25, 10, 4], fov: 3.6, hear: 1.1, smell: 0, step: 1, vital: 0.4, flock: true, flush: [4, 13, 7] }
};
// 獲れる時期：both=猟期も駆除も、cull=駆除のみ（いつでも）、season=猟期のみ
const SEASON = { boar: 'both', deer: 'both', monkey: 'cull', crow: 'cull', kyon: 'cull', bear: 'season', badger: 'season', pheasant: 'season', dove: 'season', starling: 'season', sparrow: 'season' };
// 肉の種類（キョンは鹿と同じ料理。猿とカラスは料理にしない）
const MEATK = { boar: 'boar', deer: 'deer', kyon: 'deer', bear: 'bear', badger: 'badger', pheasant: 'pheasant', dove: 'dove', starling: 'bird', sparrow: 'bird', monkey: null, crow: null };
let S;
function newAnimal(sp, look, x, y, home) { return { sp, look, x, y, home, face: rnd() * TAU, st: 'feed', alert: 0, tx: null, ty: null, wait: rnd() * 4, stepT: 0, rustleT: rnd() * 5, dist: 0, wounded: false, threat: null, lastBark: -99, fly: null, chargeCD: 0, anim: rnd() * 10, name: SP[sp].name }; }
// エリアの獣を、ねぐらの近くに出して、40分ぶん先に動かしておく
function spawnAnimals(area) {
  const A = S.animals, groves = WD.BAMBOO_GROVES, trapped = new Set(G.traps.filter(t => t.caught).map(t => t.caught.pid));
  const mine = G.pop.filter(p => (p.area || 'satoyama') === area), myTraps = G.traps.filter(t => (t.area || 'satoyama') === area);
  const place = (x, y) => { x = Math.max(4, Math.min(W.w - 4, x)); y = Math.max(4, Math.min(W.h - 30, y)); return [x, y]; };
  for (const p of mine) {
    if (trapped.has(p.id)) continue;
    let x, y;
    if (p.wounded) { const g = groves[Math.floor(rnd() * groves.length)]; [x, y] = place(g[0] + (rnd() - 0.5) * 6, g[1] + (rnd() - 0.5) * 6); }
    else [x, y] = place(p.home[0] + (rnd() - 0.5) * 30, p.home[1] + (rnd() - 0.5) * 30);
    const a = newAnimal(p.sp, p.look, x, y, p.wounded ? [x, y] : p.home);
    Object.assign(a, { pid: p.id, name: (p.mark || '') + p.name, wounded: p.wounded, fer: p.fer, learned: p.learned });
    if (p.wounded) a.st = 'rest';
    A.push(a);
  }
  for (const t of myTraps) if (t.caught) { const c = t.caught, a = newAnimal(c.sp, c.look, t.x, t.y, [t.x, t.y]); Object.assign(a, { pid: c.pid, name: c.name, st: 'trapped', trap: t, alert: 1.5 }); A.push(a); }
  const m0 = S.min; S.pre = true; for (let i = 0; i < 40 * 60; i++) { S.min += 1 / 60; for (const a of A) think(a, 1.0, true); } S.pre = false; S.min = m0;
}
// エリアを差し替える（地形・地面の絵・全景の地図を作り直す）
function exitList() { const ex = WD.EXITS || {}, o = []; if (ex.top) o.push([ex.top, 0, 1]); if (ex.bottom) o.push([ex.bottom, W.h, -1]); return o; }
function setWorld(id) {
  WD = window.makeWorld(id); ({ W, terrain, TERR, losClear, solidAt, occNear, HUT } = WD);
  buildTerrain(); buildLowGround(); TPATH.length = 0; buildPaths(); buildShade(); buildMap(); ROAD = null;
}
// 出入り口から隣のエリアへ。その日のうちに戻ってきた時のため、獣と痕跡は取っておく
function changeArea(to) {
  const from = S.area; S.changing = true; S.aim = null; closeMap(); if (stick) stickEnd(); S.h.tx = null;
  S.cache[from] = { animals: S.animals, prints: S.prints, blood: S.blood, guts: S.guts, feathers: S.feathers };
  $('toast').innerHTML = `${window.AREA_NAME[to]}へ…`; $('toast').classList.add('on'); toastT = 2;
  setTimeout(() => {
    setWorld(to); S.area = to;
    const c = S.cache[to];
    if (c) Object.assign(S, c);
    else { S.animals = []; S.prints = []; S.blood = []; S.guts = []; S.feathers = []; const m = S.min; S.started = true; spawnAnimals(to); S.min = m; }
    const ex = WD.EXITS, h = S.h;
    if (ex.bottom && ex.bottom.to === from) { h.x = ex.bottom.x; h.y = W.h - 5; h.face = -Math.PI / 2; }
    else if (ex.top && ex.top.to === from) { h.x = ex.top.x; h.y = 5; h.face = Math.PI / 2; }
    for (let k = 0; k < 40 && solidAt(h.x, h.y); k++) { h.x += (rnd() - 0.5) * 3; h.y += h.y < 20 ? 0.6 : -0.6; }
    S.ripples = []; S.scent = []; S.rings = []; S.rays = null; S.changing = false; snapCam();
    toast(`<b>${WD.name}</b>に入った`, 2.4); logEv(`${WD.name}に入った`);
  }, 40);
}
function startDay() {
  S = {
    t: 0, min: 6 * 60, gait: 'walk', prone: false, bino: false, over: false, shots: 0, walked: 0, started: true,
    h: { x: 200, y: 572, face: -Math.PI / 2, tx: null, ty: null, hp: G.hp, stepT: 0, carry: null, onArrive: null, read: 0, trapT: 0, anim: 0 },
    wind: { dir: 0.15, str: 1 }, animals: [], prints: [], blood: [], feathers: [], ripples: [], scent: [], rings: [], taps: [], aim: null, flash: 0, rays: null, rayN: 0,
    dress: null, guts: [], truck: null, area: 'satoyama', cache: {}, bag: {},
    cam: { x: 0, y: 0, z: 9 }
  };
  if (WD.id !== 'satoyama') setWorld('satoyama');
  spawnAnimals('satoyama'); S.min += 40;
  S.ripples.length = 0;
  $('bGait').textContent = '歩く'; $('bGait').classList.remove('on'); setProne(false); setBino(false);
  $('card').classList.remove('on'); if (stick) stickEnd();
  showTool(); resize(); snapCam();
}

// ---------- 画面 ----------
let VW = 0, VH = 0, DPR = 1, UZ = 1;
function baseZoom() { return Math.min(VW / 28, VH / 60); }
function resize() { DPR = Math.min(2, devicePixelRatio || 1); VW = innerWidth; VH = innerHeight; cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR); fog.width = Math.round(VW * DPR / FOG.q); fog.height = Math.round(VH * DPR / FOG.q); }
// 死角の見せ方（a=濃さ、q=縮めて描いて引き伸ばす倍率＝縁のぼけ、over=樹冠を死角の上に描く）
const FOG = { a: 0.45, q: 6, over: true, mode: 'soft' };
addEventListener('resize', () => { resize(); if (S) snapCam(); });
function camGoal() {
  const h = S.h;
  if (S.bino) { const z = Math.min(VW / 110, VH / 225); return { x: h.x + Math.cos(h.face) * 92, y: h.y + Math.sin(h.face) * 92, z }; }
  let tgt = S.aim && S.aim.a ? S.aim.a : null;
  if (!tgt) { let bd = 70; for (const a of S.animals) { if (a.fly || a.st === 'flee') continue; const d = Math.hypot(a.x - h.x, a.y - h.y); if (d < bd && isVisible(a.x, a.y)) { bd = d; tgt = a; } } }
  const z0 = baseZoom() * UZ;
  if (tgt) { const z = Math.min(z0, VW * 0.78 / (Math.abs(tgt.x - h.x) + 10), VH * 0.6 / (Math.abs(tgt.y - h.y) + 14)); return { x: (h.x + tgt.x) / 2, y: (h.y + tgt.y) / 2, z: Math.max(6.5, z) }; }
  return { x: h.x + Math.cos(h.face) * 7, y: h.y + Math.sin(h.face) * 7 - 3, z: z0 };
}
function clampCam(g) { const hw = VW / 2 / g.z, hh = VH / 2 / g.z; g.x = hw * 2 >= W.w ? W.w / 2 : Math.min(Math.max(g.x, hw), W.w - hw); g.y = hh * 2 >= W.h ? W.h / 2 : Math.min(Math.max(g.y, hh - 6), W.h - hh + 10); return g; }
function snapCam() { const g = clampCam(camGoal()); S.cam.x = g.x; S.cam.y = g.y; S.cam.z = g.z; }
const toWorld = (sx, sy) => ({ x: (sx - VW / 2) / S.cam.z + S.cam.x, y: (sy - VH / 2) / S.cam.z + S.cam.y });

// ---------- UI ----------
let toastT = 0;
function toast(m, s = 2.8) { $('toast').innerHTML = m; $('toast').classList.add('on'); toastT = s; }
function setProne(v) { S.prone = v; S.h.tx = null; $('bProne').classList.toggle('on', v); $('bProne').textContent = v ? '起きる' : '伏せる'; }
function setBino(v) { S.bino = v; S.h.tx = null; $('bBino').classList.toggle('on', v); $('bBino').textContent = v ? '下ろす' : '双眼鏡'; }
$('bGait').onclick = () => { if (S.over) return; S.gait = S.gait === 'walk' ? 'stalk' : 'walk'; $('bGait').textContent = S.gait === 'walk' ? '歩く' : '忍び'; $('bGait').classList.toggle('on', S.gait === 'stalk'); toast(S.gait === 'walk' ? '歩く：速いが、足音が遠くまで届く' : '忍び足：遅いが、足音が小さい', 1.8); };
$('bProne').onclick = () => { if (S.over || S.h.carry) return; setProne(!S.prone); if (S.prone) setBino(false); toast(S.prone ? '伏せた：見える範囲は狭まるが、ススキや倒木に隠れられる' : '起き上がった', 2); };
$('bBino').onclick = () => { if (S.over) return; setBino(!S.bino); if (S.bino) { setProne(false); toast('双眼鏡：向いた先の細い範囲だけ、遠くまで見える。<br>見たい方向をタップ', 2.6); } };
$('bStart').onclick = () => { $('help').style.display = 'none'; };
function card(img, h, p, btns) { $('cardImg').style.display = img ? 'block' : 'none'; if (img) $('cardImg').src = img; $('cardH').textContent = h; $('cardP').innerHTML = p; const r = $('cardRow'); r.innerHTML = ''; for (const [l, f] of btns) { const b = document.createElement('button'); b.className = 'btn on'; b.textContent = l; b.onclick = f; r.appendChild(b); } $('card').classList.add('on'); }

// ---------- 入力（タッチを直接受ける。タッチの無い端末はポインタで） ----------
let press = null, pinch = null;
const dbg = $('dbg');
function note(m) { dbg.textContent = m; dbg.style.opacity = 1; clearTimeout(note.t); note.t = setTimeout(() => dbg.style.opacity = 0.35, 1500); }
function downAt(x, y) { if (!S || S.over || !S.started || S.mapOpen) return; press = { x, y, t: performance.now(), moved: false }; }
function moveAt(x, y) { if (press && Math.hypot(x - press.x, y - press.y) > 14) press.moved = true; }
function upAt(x, y) {
  const p = press; press = null; if (!p) return;
  if (S.aim) { if (S.aim.a) fire(); S.aim = null; return; }
  if (p.moved) { note('指が動いたのでタップ扱いにしない'); return; }
  S.taps.push({ x, y, t: 0 });
  const m = toWorld(x, y); tap(m);
  note(`タップ ${Math.round(x)},${Math.round(y)} → ${S.h.tx != null ? '歩き始め' : '移動なし'}`);
}
if ('ontouchstart' in window) {
  cv.addEventListener('touchstart', e => {
    e.preventDefault();
    if (e.touches.length >= 2) { const [a, b] = e.touches; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), uz: UZ }; press = null; if (S) S.aim = null; return; }
    const t = e.changedTouches[0]; downAt(t.clientX, t.clientY);
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    e.preventDefault();
    if (pinch && e.touches.length >= 2) { const [a, b] = e.touches; UZ = Math.max(0.7, Math.min(1.8, pinch.uz * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.d)); return; }
    const t = e.touches[0]; if (t) moveAt(t.clientX, t.clientY);
  }, { passive: false });
  cv.addEventListener('touchend', e => {
    e.preventDefault();
    if (pinch) { if (e.touches.length === 0) pinch = null; return; }
    if (e.touches.length === 0) { const t = e.changedTouches[0]; upAt(t.clientX, t.clientY); }
  }, { passive: false });
  cv.addEventListener('touchcancel', () => { press = null; pinch = null; if (S) S.aim = null; note('タッチが取り消された'); });
} else {
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (_) {} downAt(e.clientX, e.clientY); });
  cv.addEventListener('pointermove', e => moveAt(e.clientX, e.clientY));
  cv.addEventListener('pointerup', e => upAt(e.clientX, e.clientY));
  cv.addEventListener('pointercancel', () => { press = null; if (S) S.aim = null; });
  cv.addEventListener('wheel', e => { e.preventDefault(); UZ = Math.max(0.7, Math.min(1.8, UZ * (e.deltaY > 0 ? 0.92 : 1.08))); }, { passive: false });
}
// ---------- スティック ----------
const stickEl = $('stick'), knob = $('knob'); let stick = null; // {id, x, y}（-1〜1）
function stickSet(cx0, cy0) {
  const r = stickEl.getBoundingClientRect(), R = r.width / 2, dx = cx0 - (r.left + R), dy = cy0 - (r.top + R), L = Math.hypot(dx, dy), k = L > R ? R / L : 1;
  stick.x = dx * k / R; stick.y = dy * k / R; knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
}
function stickEnd() { stick = null; knob.style.transform = ''; stickEl.classList.remove('on'); }
function stickStart(id, x, y) { if (!S || !S.started || S.over) return; stick = { id, x: 0, y: 0 }; stickEl.classList.add('on'); stickSet(x, y); if (S.h.tx != null) S.h.tx = null; note('スティック操作中'); }
if ('ontouchstart' in window) {
  stickEl.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); const t = e.changedTouches[0]; stickStart(t.identifier, t.clientX, t.clientY); }, { passive: false });
  stickEl.addEventListener('touchmove', e => { e.preventDefault(); if (!stick) return; for (const t of e.changedTouches) if (t.identifier === stick.id) stickSet(t.clientX, t.clientY); }, { passive: false });
  const te = e => { e.preventDefault(); if (stick && [...e.changedTouches].some(t => t.identifier === stick.id)) stickEnd(); };
  stickEl.addEventListener('touchend', te, { passive: false }); stickEl.addEventListener('touchcancel', te, { passive: false });
} else {
  stickEl.addEventListener('pointerdown', e => { try { stickEl.setPointerCapture(e.pointerId); } catch (_) {} stickStart(e.pointerId, e.clientX, e.clientY); });
  stickEl.addEventListener('pointermove', e => { if (stick && stick.id === e.pointerId) stickSet(e.clientX, e.clientY); });
  stickEl.addEventListener('pointerup', stickEnd); stickEl.addEventListener('pointercancel', stickEnd);
}
function visibleAnimalNear(m, rad) { let best = null, bd = rad; for (const a of S.animals) { if (a.fly || !isVisible(a.x, a.y)) continue; const d = Math.hypot(a.x - m.x, a.y - m.y); if (d < bd) { bd = d; best = a; } } return best; }
function tap(m) {
  const h = S.h;
  if (S.dress) { toast('内臓を出している最中だ', 1.4); return; }
  if (S.bino) { h.face = Math.atan2(m.y - h.y, m.x - h.x); return; }
  const tr = G.traps.find(t => (t.area || 'satoyama') === S.area && Math.hypot(t.x - m.x, t.y - m.y) < 2.8);
  if (tr) { walkTo(tr.x, tr.y + 2, () => checkTrap(tr)); return; }
  const dead = S.animals.find(a => a.st === 'down' && Math.hypot(a.x - m.x, a.y - m.y) < 3.5);
  if (dead) { if (h.carry) { toast('もう獲物を運んでいる', 1.6); return; } walkTo(dead.x, dead.y + 1.5, () => pickUp(dead)); return; }
  const pr = S.prints.filter(p => p.seen > 0 && Math.hypot(p.x - m.x, p.y - m.y) < 2.2).sort((a, b) => b.t - a.t)[0];
  if (pr) { walkTo(pr.x, pr.y + 1.2, () => readPrint(pr)); return; }
  const bl = S.blood.find(b => b.seen > 0 && Math.hypot(b.x - m.x, b.y - m.y) < 2);
  if (bl) { walkTo(bl.x, bl.y + 1.2, () => { pose(1.6); toast(`<b>血痕</b>。${S.min - bl.t < 20 ? 'まだ乾いていない' : '黒ずみ始めている'}。${dirName(bl.dir)}へ点々と続く`); }); return; }
  const sg = WD.SIGNS.find(s => Math.hypot(s.x - m.x, s.y - m.y) < 2.4 && isVisible(s.x, s.y));
  if (sg) { walkTo(sg.x, sg.y + 1.6, () => readSign(sg)); return; }
  const wl = WD.WALLOWS.find(([x, y]) => Math.hypot(x - m.x, y - m.y) < 5);
  if (wl) { walkTo(wl[0], wl[1] + 5.5, () => { pose(1.6); const near = S.animals.some(a => a.sp === 'boar' && Math.hypot(a.x - wl[0], a.y - wl[1]) < 60); toast(near ? '<b>ヌタ場</b>。泥がまだ濁っている。近くにいる' : '<b>ヌタ場</b>。泥は澄みかけている'); }); return; }
  walkTo(m.x, m.y, null);
}
function pose(sec) { S.h.read = sec; }
function walkTo(x, y, cb) {
  if (S.prone) { toast('伏せたままでは動けない。「起きる」を押す', 1.8); return; }
  if (solidAt(x, y)) { toast('そこへは入れない', 1.4); return; }
  S.h.tx = x; S.h.ty = y; S.h.onArrive = cb;
}
function readPrint(p) {
  pose(2); const age = S.min - p.t;
  const fresh = age < 15 ? '<b>まだ新しい</b>。縁が崩れていない' : age < 60 ? '一時間ほど前' : age < 180 ? '数時間前' : '古い。縁が乾いている';
  toast(`<b>${SP[p.sp].name}の足跡</b>　${SP[p.sp].track}<br>${fresh}・${dirName(p.dir)}へ向かっている`, 3.6);
}
function readSign(s) {
  pose(2);
  const near = S.animals.some(a => a.sp === s.sp && a.st !== 'down' && Math.hypot(a.x - s.x, a.y - s.y) < 50);
  const t = { rooting: '<b>掘り起こし跡</b>。猪が鼻で土を返して餌を探した', browse: '<b>食痕</b>。鹿が若枝を食いちぎった。切り口が斜めで粗い', dung_deer: '<b>鹿の糞</b>。丸い粒が固まって落ちている', dung_boar: '<b>猪の糞</b>。どんぐりの殻が混じる' }[s.k];
  toast(`${t}<br>${near ? 'まだ新しい。このあたりにいる' : '少し前のもの'}`, 3.4);
}
function pickUp(a) {
  const sp = SP[a.sp], mk = MEATK[a.sp];
  if (sp.cls === 'bird' || !mk) {
    S.animals.splice(S.animals.indexOf(a), 1); whSnd('drop', { vol: 0.5 });
    if (!mk) { toast(`${a.name}を回収した。駆除の記録に残した`, 2.4); logEv(`${a.name}を駆除した`); return; }
    if (a.spoiled) { toast('羽だけ拾った。食べられる所は残っていない', 2.4); return; }
    const n = sp.flock ? 2 + Math.floor(rnd() * 3) : 1, nm = sp.flock ? sp.name.replace('の群れ', '') : sp.name;
    S.bag[a.sp] = (S.bag[a.sp] || 0) + n; toast(`${nm}${n > 1 ? n + '羽' : ''}を回収した。腰に下げた`, 2.4); return;
  }
  const mins = dressMin(a), old = Math.round(a.age || 0);
  card('assets/card_dress.jpg', `${a.name}を回収する`,
    `その場で放血と内臓出しをすると、運ぶのが楽になり、肉も傷まない。ただし時計が<b>${mins}分</b>進み、音と血の匂いでまわりの獣が気づく。<br>そのまま運べばすぐ動けるが、重く、時間がたつほど肉が傷む。${old > 5 ? `（仕留めてから${old}分たっている）` : ''}`,
    [['その場で内臓を出す', () => { closeCard(); startDress(a); }], ['そのまま運ぶ', () => { closeCard(); carryUp(a); }]]);
}
// ---------- 軽トラ（山道沿いにだけ入れる）----------
let ROAD = null;
function buildRoad() {
  const gw = Math.ceil(W.w), gh = Math.ceil(W.h), m = new Uint8Array(gw * gh);
  for (let j = 0; j < GHt; j++) for (let i = 0; i < GWd; i++) if (tgrid[j * GWd + i] === TID.path) m[(j >> 1) * gw + (i >> 1)] = 1;
  ROAD = { gw, gh, m };
}
function roadCellNear(x, y, R) {
  const { gw, gh, m } = ROAD; let best = -1, bd = 1e9;
  for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(gh - 1, Math.floor(y + R)); j++) for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(gw - 1, Math.floor(x + R)); i++) if (m[j * gw + i]) { const d = Math.hypot(i + 0.5 - x, j + 0.5 - y); if (d < bd && d <= R) { bd = d; best = j * gw + i; } }
  return best;
}
function roadRoute(from, to) {
  const { gw, gh, m } = ROAD, prev = new Int32Array(gw * gh).fill(-1), q = new Int32Array(gw * gh); let qh = 0, qt = 0;
  prev[from] = from; q[qt++] = from;
  while (qh < qt) { const c = q[qh++]; if (c === to) break; const ci = c % gw, cj = (c / gw) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni >= gw || nj >= gh) continue; const n = nj * gw + ni; if (!m[n] || prev[n] >= 0) continue; prev[n] = c; q[qt++] = n; } }
  if (prev[to] < 0) return null;
  const pts = []; for (let c = to; ; c = prev[c]) { pts.push([c % gw + 0.5, ((c / gw) | 0) + 0.5]); if (c === from) break; }
  pts.reverse();
  // 3m おきに間引いて走らせる
  const out = [pts[0]]; let acc = 0; for (let k = 1; k < pts.length; k++) { acc += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); if (acc >= 3 || k === pts.length - 1) { out.push(pts[k]); acc = 0; } }
  return out;
}
const TRUCK_SPEED = 12; // m/秒（画面上）。歩きの約3.5倍
function callTruck() {
  const h = S.h; if (!ROAD) buildRoad();
  if (S.area !== 'satoyama') { toast('この道は小屋とつながっていないので、軽トラは来られない', 2.6); return; }
  const target = roadCellNear(h.x, h.y, 6);
  if (target < 0) { toast('ここは山道から離れている。軽トラは山道までしか入れない', 2.4); return; }
  const T = S.truck, sx = T ? T.x : WD.PROPS.find(p => p.k === 'truck_empty').x, sy = T ? T.y : WD.PROPS.find(p => p.k === 'truck_empty').y;
  const from = roadCellNear(sx, sy, 16);
  const route = from >= 0 ? roadRoute(from, target) : null;
  if (!route) { toast('道がないので軽トラは来られない', 2.4); return; }
  let L = 0; for (let k = 1; k < route.length; k++) L += Math.hypot(route[k][0] - route[k - 1][0], route[k][1] - route[k - 1][1]);
  // ボタンを押すとすぐ着く。ゲーム内の時計は道のりぶん進み、エンジン音は道沿い60m以内の獣に届く
  const eta = Math.max(1, Math.round(L / TRUCK_SPEED * 0.9));
  const hit = new Set();
  for (let k = 0; k < route.length; k += 4) { const [px, py] = route[k]; for (const a of S.animals) { if (a.st === 'down' || a.st === 'trapped' || a.fly || hit.has(a)) continue; if (Math.hypot(a.x - px, a.y - py) < 60) { hit.add(a); a.alert += 1; a.threat = { x: px, y: py }; } } }
  // 猟師に重ならないよう、5m手前で停める
  while (route.length > 2 && Math.hypot(route[route.length - 1][0] - h.x, route[route.length - 1][1] - h.y) < 5) route.pop();
  const [ex, ey] = route[route.length - 1], [qx, qy] = route[Math.max(0, route.length - 2)];
  S.truck = { x: ex, y: ey, ang: Math.atan2(ey - qy, ex - qx) || 0, st: 'park', len: L };
  S.rings.push({ x: ex, y: ey, R: 60, t: 0, k: 'engine' }); whSnd('engine', { vol: 0.8 });
  passMinutes(eta);
  toast(`軽トラを呼んだ。道のり${Math.round(L)}m、${eta}分で着いた。${h.carry ? '獲物を積んで帰れる' : '乗って帰れる'}`, 3); logEv(`軽トラを呼んだ（道のり${Math.round(L)}m・${eta}分）`);
}
function updateTruck(dt) {
  const T = S.area === 'satoyama' ? S.truck : null, h = S.h, b = $('bTruck');
  if (T && T.st === 'drive') {
    let step = TRUCK_SPEED * dt;
    while (step > 0 && T.k < T.route.length - 1) { const [nx, ny] = T.route[T.k + 1], dx = nx - T.x, dy = ny - T.y, L = Math.hypot(dx, dy); if (L <= step) { T.x = nx; T.y = ny; T.k++; step -= L; } else { T.x += dx / L * step; T.y += dy / L * step; step = 0; } if (L > 0.01) { const ta = Math.atan2(dy, dx); T.ang += Math.atan2(Math.sin(ta - T.ang), Math.cos(ta - T.ang)) * Math.min(1, dt * 6); } }
    // エンジン音：半径60m以内の獣は警戒が1段上がる（1台につき1回）
    T.noiseT -= dt; if (T.noiseT <= 0) { T.noiseT = 0.8; S.rings.push({ x: T.x, y: T.y, R: 60, t: 0, k: 'engine' }); for (const a of S.animals) { if (a.st === 'down' || a.st === 'trapped' || a.fly || T.hit.has(a)) continue; if (Math.hypot(a.x - T.x, a.y - T.y) < 60) { T.hit.add(a); a.alert += 1; a.threat = { x: T.x, y: T.y }; } } }
    if (T.k >= T.route.length - 1) { T.st = 'park'; toast(`軽トラが着いた。${h.carry ? '獲物を積んで帰れる' : '乗って帰れる'}`, 2.6); }
  }
  // ボタン：山道の近くなら「呼ぶ」、停まった軽トラの近くなら「積んで帰る」
  let show = false;
  if (S.area === 'satoyama' && !S.over && !S.dress && !S.loaded && Math.hypot(h.x - HUT.x, h.y - HUT.y) > 30) {
    if (T && T.st === 'park' && Math.hypot(h.x - T.x, h.y - T.y) < 10) { b.textContent = h.carry ? '積んで帰る' : '乗って帰る'; b.dataset.k = 'ride'; show = true; }
    else if (!(T && T.st === 'drive')) { if (!ROAD) buildRoad(); if (roadCellNear(h.x, h.y, 6) >= 0) { b.textContent = '軽トラを呼ぶ'; b.dataset.k = 'call'; show = true; } }
  }
  b.classList.toggle('show', show);
}
$('bTruck').onclick = () => {
  if (!S || S.over) return; const b = $('bTruck');
  if (b.dataset.k === 'ride') {
    S.byTruck = true; const a = S.h.carry;
    if (a) { logEv(`${a.name}を軽トラに積んだ`); S.truck.load = a.sp === 'deer' || a.sp === 'kyon' ? 'truck_deer' : a.sp === 'boar' ? 'truck_boar' : 'truck_empty'; S.loaded = true; b.classList.remove('show');
      card('assets/card_truck.jpg', '軽トラに積んだ', `${a.name}を荷台に載せた。もう重くない。<br>このまま乗って小屋へ帰る。`, [['小屋へ帰る', () => { closeCard(); logEv('軽トラで小屋へ帰った'); enterBase(); }]]);
    } else { logEv('軽トラで小屋へ帰った'); enterBase(); }
  }
  else callTruck();
};
// ---------- 現場処理（放血・内臓出し）----------
// 数値は初期値（指示書 09）：処理時間 小物10・鹿/イノブタ20・猪/熊30分、運搬 速度×0.8・体力×1.25
const BIG = { boar: 1, deer: 1, bear: 1 };
// 運ぶ負担：熊はとても重く、中物は軽い。内臓を出すと軽くなる
function carryK(a, k) {
  if (!a || S.loaded) return 1;
  const c = a.sp === 'bear' ? [0.55, 0.7, 1.9, 1.4] : SP[a.sp].cls === 'mid' ? [0.85, 0.92, 1.2, 1.1] : [0.65, 0.8, 1.6, 1.25];
  return k === 'speed' ? (a.dressed ? c[1] : c[0]) : (a.dressed ? c[3] : c[2]);
}
function dressMin(a) { return SP[a.sp].cls === 'mid' ? 10 : a.look === 'inobuta' || a.sp === 'deer' ? 20 : 30; }
// ボタンを押すと処理はすぐ終わり、ゲーム内の時計だけ処理時間ぶん進む
function passMinutes(mins) {
  S.min += mins; S.h.hp -= 0.035 * mins * (G.buff === 'warm' ? 0.65 : 1);
  const wk = warmNow() ? 1.5 : 1;
  for (const o of S.animals) if (o.st === 'down' && !o.dressed) o.age = (o.age || 0) + mins * wk;
  if (S.h.carry && !S.h.carry.dressed) S.h.carry.age = (S.h.carry.age || 0) + mins * wk;
}
function startDress(a) {
  const mins = dressMin(a); whSnd('knife', { vol: 0.8 });
  S.h.tx = null; S.h.onArrive = null; if (S.aim) S.aim = null; S.h.face = Math.atan2(a.y - S.h.y, a.x - S.h.x);
  // 処理中の音と血の匂い：近くの獣ほど強く気づく（45m以内）
  S.rings.push({ x: a.x, y: a.y, R: 45, t: 0, k: 'stalk' });
  for (const o of S.animals) { if (o === a || o.st === 'down' || o.st === 'trapped' || o.fly) continue; const dd = Math.hypot(o.x - a.x, o.y - a.y); if (dd < 45) { o.alert += 3 * (1 - dd / 45) + 0.3; o.threat = { x: a.x, y: a.y }; } }
  for (let i = 0; i < 8; i++) S.scent.push({ x: a.x + (rnd() - 0.5) * 2, y: a.y + (rnd() - 0.5) * 2, age: 0, j: rnd() * TAU, blood: true });
  passMinutes(mins); a.dressed = true;
  S.guts.push({ x: a.x + Math.cos(a.face + 1.6) * 1.3, y: a.y + Math.sin(a.face + 1.6) * 1.3, rot: rnd() * TAU, bx: a.x, by: a.y, brot: rnd() * TAU });
  for (let i = 0; i < 2; i++) S.blood.push({ x: a.x + (rnd() - 0.5) * 2.4, y: a.y + (rnd() - 0.5) * 2.4, t: S.min, dir: rnd() * TAU, seen: 1, rot: rnd() * TAU, smear: rnd() < 0.5 });
  logEv(`${a.name}の内臓をその場で出した（現場処理をした）`);
  carryUp(a, true, mins);
}
function carryUp(a, dressed, mins) {
  whSnd('drop', { vol: 0.7 });
  S.h.carry = a; S.animals.splice(S.animals.indexOf(a), 1);
  if (!dressed && BIG[a.sp]) logEv(`${a.name}を処理せずに運んだ（現場処理をしなかった）`);
  const how = a.sp === 'boar' ? '背負った' : '引きずって運ぶ';
  toast(`${mins ? `${mins}分かけて内臓を出した。` : ''}${a.name}を${how}。${dressed ? '軽くなった。' : '重い。肉が傷む前に運ぼう。'}<br>小屋へ帰るか、山道まで出て軽トラを呼ぶ`, 3.4);
}
// 鮮度：処理しない大物は60分を超えると減り始め、120分で半量（気温が高い条件では1.5倍で進む）
function warmNow() { const hr = S.min / 60; return (hr >= 10 && hr < 15) || G.date[1] === 11; }
function freshK(a) {
  if (a.dressed || !BIG[a.sp]) return 1;
  const t = a.age || 0;
  return t <= 60 ? 1 : t <= 120 ? 1 - 0.5 * (t - 60) / 60 : Math.max(0.25, 0.5 - 0.25 * (t - 120) / 60);
}

// ---------- 視界 ----------
const _near = [];
function sightRange() { const hh = S.min / 60; const dusk = hh > 16.3 ? Math.max(0.45, 1 - (hh - 16.3) * 0.6) : hh < 6.9 ? 0.75 : 1; return (S.prone ? 30 : 60) * dusk; }
function castRays() {
  const h = S.h, bino = S.bino, N = bino ? 1440 : 720, R0 = sightRange(), RB = 200 * (sightRange() / (S.prone ? 30 : 60)), cone = 0.2;
  if (!S.rays || S.rays.length !== N) S.rays = new Float32Array(N);
  const rays = S.rays;
  for (let i = 0; i < N; i++) { const a = i / N * TAU; rays[i] = bino ? (angDiff(a, h.face) < cone ? RB : 14) : R0; }
  const reach = bino ? RB : R0;
  occNear(h.x, h.y, reach, _near);
  for (const o of _near) {
    if (o.low && !S.prone) continue;
    if (o.k === 'tree') continue; // 細い幹1本では死角を作らない（藪・岩・竹・倒木だけ）
    const dx = o.x - h.x, dy = o.y - h.y, d = Math.hypot(dx, dy);
    if (d <= o.r || d - o.r > reach) continue;
    const a = Math.atan2(dy, dx), half = Math.asin(Math.min(1, o.r / d));
    if (bino && d - o.r > 14 && angDiff(a, h.face) > cone + half) continue;
    const i0 = Math.floor((a - half) / TAU * N), i1 = Math.ceil((a + half) / TAU * N);
    for (let k = i0; k <= i1; k++) {
      const i = ((k % N) + N) % N, ra = i / N * TAU, c = Math.cos(ra), s = Math.sin(ra);
      const proj = dx * c + dy * s; if (proj <= 0) continue;
      const perp2 = d * d - proj * proj; if (perp2 > o.r * o.r) continue;
      const t = proj - Math.sqrt(o.r * o.r - perp2); if (t > 0 && t < rays[i]) rays[i] = t;
    }
  }
  S.rayN = N;
}
function isVisible(x, y) {
  if (!S.rays) return false; const h = S.h, dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy);
  if (d < 2.2) return true;
  const N = S.rayN; let a = Math.atan2(dy, dx); if (a < 0) a += TAU; const i = Math.round(a / TAU * N) % N;
  return d < S.rays[i] + 0.4;
}

// ---------- 音・匂い・足跡 ----------
function stepSound() {
  const t = terrain(S.h.x, S.h.y), v = (S.gait === 'walk' ? 0.32 : 0.12) * (S.h.carry ? 1.2 : 1);
  const name = G.snow === 2 ? 'step_snow' : t === 'path' ? 'step_dirt' : t === 'mud' || t === 'water' ? 'step_mud' : 'step_grass';
  whSnd(name, { vol: v, rate: t === 'leaf' || t === 'cedar' ? 0.85 : 1 });
  if (WD.inBush(S.h.x, S.h.y) || WD.inBamboo(S.h.x, S.h.y)) whSnd('rustle', { vol: v * 1.2 });
}
function ripple(x, y, r, kind, sp) {
  S.ripples.push({ x, y, r, k: kind, t: 0 });
  // 猟師に聞こえる音：見えない獣も耳で分かる。距離で小さく、左右に振る
  const hx = S.h.x, hy = S.h.y;
  if (kind === 'bark') whAt('deer_alarm', x, y, hx, hy, 260);
  else if (kind === 'kyon') whAt('kyon_bark', x, y, hx, hy, 240);
  else if (kind === 'monkey') whAt('monkey_alarm', x, y, hx, hy, 240);
  else if (kind === 'caw') whAt('caw', x, y, hx, hy, 260);
  else if (kind === 'charge' && sp === 'bear') whAt('roar', x, y, hx, hy, 200);
  else if (kind === 'flush') whAt('flush', x, y, hx, hy, 200);
  else if (kind === 'flee') { whAt('hoof', x, y, hx, hy, 150, { rate: sp === 'boar' ? 0.8 : 1.1 }); if (sp === 'boar' && rnd() < 0.3) whAt('boar_grunt', x, y, hx, hy, 120); }
  else if (kind === 'charge') whAt('boar_grunt', x, y, hx, hy, 160);
  else if (kind === 'step') { if (sp === 'bear' && rnd() < 0.25) whAt('growl', x, y, hx, hy, 60); else if (sp === 'boar' && rnd() < 0.35) whAt('boar_snort', x, y, hx, hy, 50); else whAt('step_grass', x, y, hx, hy, 45, { rate: 0.8 }); }
  else if (kind === 'rustle') { whAt('rustle', x, y, hx, hy, 40); if (sp === 'boar') whAt('boar_grunt', x, y, hx, hy, 60); }
}
function hunterNoise(R, kind) {
  S.rings.push({ x: S.h.x, y: S.h.y, R, t: 0, k: kind });
  for (const a of S.animals) {
    if (a.st === 'down' || a.fly) continue;
    if (a.st === 'trapped') continue;
    const d = Math.hypot(a.x - S.h.x, a.y - S.h.y), hr = R * SP[a.sp].hear * (a.learned ? 1.3 : 1);
    if (d < hr) { a.alert += kind === 'shot' ? 3.2 : (kind === 'walk' ? 0.55 : 0.3) * (1 - d / hr) + 0.12; a.threat = { x: S.h.x, y: S.h.y }; }
  }
}
function stepNoise() {
  const h = S.h, t = terrain(h.x, h.y), base = S.gait === 'walk' ? 24 : 8;
  let k = TERR[t].noise; if (WD.inBamboo(h.x, h.y)) k *= 1.5; else if (WD.inBush(h.x, h.y)) k *= 1.3;
  const ds = Math.abs(h.x - WD.streamX(h.y)); if (ds < 14) k *= 0.35 + 0.65 * ds / 14;
  k *= 1.05 - 0.2 * (S.wind.str - 1);
  return base * k * (h.carry ? 1.3 : 1) * (G.buff === 'quiet' ? 0.8 : 1) * (G.snow === 2 ? 0.7 : 1); // 積もった雪は足音を吸う
}
function dropPrint(a, pre) {
  if (!SP[a.sp].tr) return;
  const t = terrain(a.x, a.y), k = (G.snow === 2 && t !== 'water' ? 1 : G.snow === 1 ? Math.max(0.6, TERR[t].track) : TERR[t].track) * (pre ? 0.3 : 1); if (k <= 0 || rnd() > k) return;
  S.prints.push({ x: a.x, y: a.y, t: S.min, sp: a.sp, dir: a.face, seen: 0 });
  if (S.prints.length > 1500) S.prints.splice(0, 300);
}

// ---------- 獣の頭 ----------
function think(a, dt, pre) {
  const s = SP[a.sp], h = S.h;
  if (a.st === 'down') return;
  if (a.st === 'trapped') { a.anim += dt; a.rustleT -= dt; if (a.rustleT <= 0) { a.rustleT = 2 + rnd() * 3; if (!pre) ripple(a.x, a.y, a.sp === 'boar' ? 9 : 6, 'rustle', a.sp); } if (!pre && Math.hypot(h.x - a.x, h.y - a.y) < 14) a.face = Math.atan2(h.y - a.y, h.x - a.x); return; }
  a.chargeCD = Math.max(0, a.chargeCD - dt); a.anim += dt;
  if (a.fly) { const f = a.fly; f.t += dt; const k = Math.min(1, f.t / f.dur); a.x = f.x0 + (f.x1 - f.x0) * k; a.y = f.y0 + (f.y1 - f.y0) * k; if (k >= 1) { a.fly = null; a.st = 'feed'; a.alert = 1; a.home = [a.x, a.y]; } return; }
  if (!pre && a.st !== 'flee' && a.st !== 'charge') {
    a.senseT = (a.senseT || 0) - dt;
    if (a.senseT <= 0) {
      a.senseT = 0.25; const d = Math.hypot(h.x - a.x, h.y - a.y), moving = h.moving;
      const rng = (S.prone ? s.sight[2] : moving ? s.sight[0] : s.sight[1]) * (sightRange() / (S.prone ? 30 : 60)) * (a.learned ? 1.4 : 1);
      if (d < rng && angDiff(Math.atan2(h.y - a.y, h.x - a.x), a.face) < s.fov / 2 && losClear(a.x, a.y, h.x, h.y, S.prone)) { a.alert += (moving ? (S.gait === 'walk' ? 0.55 : 0.25) : 0.1) * (1.15 - d / rng); a.threat = { x: h.x, y: h.y }; }
      if (s.smell) for (const p of S.scent) { if (Math.abs(p.x - a.x) < s.smell && Math.abs(p.y - a.y) < s.smell && Math.hypot(p.x - a.x, p.y - a.y) < s.smell) { a.alert += 0.9 * (1 - p.age / 100); a.threat = { x: h.x, y: h.y }; a.smelled = 2; break; } }
      for (const g of S.guts) { const gd = Math.hypot(g.x - a.x, g.y - a.y); if (gd < 35) { a.alert += 0.25 * (1 - gd / 35); if (!a.threat) a.threat = { x: g.x, y: g.y }; } }
      if (s.flush && d < (S.prone ? s.flush[0] : S.gait === 'walk' ? s.flush[1] : s.flush[2])) a.alert = 3;
      a.alert = Math.max(0, a.alert - 0.05); a.smelled = Math.max(0, (a.smelled || 0) - 0.25);
    }
  }
  const d = Math.hypot(h.x - a.x, h.y - a.y);
  // 熊は出会いがしら（近くで気づいた時）にも、半分近くは向かってくる
  if (!pre && a.sp === 'bear' && !a.wounded && !a.bluff && a.st !== 'flee' && a.st !== 'charge' && d < 12 && a.alert >= 2) { a.bluff = true; if (rnd() < 0.45) { a.st = 'charge'; ripple(a.x, a.y, 16, 'charge', a.sp); toast('<b>熊が向かってくる！</b>', 1.8); } }
  if (!pre && a.wounded && (a.sp === 'boar' || a.sp === 'bear') && a.st !== 'flee' && a.st !== 'charge' && d < 10 + 4 * (a.fer || 0) && !S.prone && a.chargeCD <= 0) { a.st = 'charge'; ripple(a.x, a.y, 14, 'charge', a.sp); toast('<b>突進してくる！</b>', 1.6); }
  if (a.alert >= 3 && a.st !== 'flee' && a.st !== 'charge') startFlee(a);
  if (a.st === 'charge') {
    a.tx = h.x; a.ty = h.y; moveA(a, 8, dt);
    if (d < 1.6) { if (!S.prone) { h.hp -= (a.sp === 'bear' ? 60 : 40) * (1 + 0.2 * (a.fer || 0)); S.flash = 0.3; toast(a.sp === 'bear' ? '熊の爪がかすめた！' : '突き上げられた！', 1.8); } else toast('伏せてかわした', 1.6); a.st = 'feed'; a.alert = 2.2; a.chargeCD = 5; a.tx = a.x + (a.x - h.x) * 6; a.ty = a.y + (a.y - h.y) * 6; }
    return;
  }
  if (a.st === 'flee') {
    moveA(a, a.wounded ? s.run * 0.45 : s.run, dt);
    a.stepT -= dt; if (a.stepT <= 0) { a.stepT = 0.35; ripple(a.x, a.y, a.sp === 'deer' ? 9 : 11, 'flee', a.sp); }
    if (a.wounded) { a.bloodT = (a.bloodT || 0) - dt; if (a.bloodT <= 0) { a.bloodT = 0.45; S.blood.push({ x: a.x + (rnd() - 0.5) * 0.6, y: a.y + (rnd() - 0.5) * 0.6, t: S.min, dir: a.face, seen: 0, rot: rnd() * TAU, smear: rnd() < 0.25 }); } }
    if (a.tx == null) { a.st = a.wounded ? 'rest' : 'feed'; a.alert = 1.4; a.home = [a.x, a.y]; a.wait = 6; }
    return;
  }
  if (a.alert >= 2) { a.tx = null; if (a.threat) a.face = Math.atan2(a.threat.y - a.y, a.threat.x - a.x); if (S.t - a.lastBark > 6) {
      const kind = a.sp === 'deer' ? 'bark' : a.sp === 'kyon' ? 'kyon' : a.sp === 'monkey' ? 'monkey' : a.sp === 'crow' ? 'caw' : null;
      if (kind) { a.lastBark = S.t; ripple(a.x, a.y, 34, kind, a.sp);
        // 猿とカラスは仲間に知らせる
        if (kind === 'monkey' || kind === 'caw') for (const o of S.animals) if (o !== a && o.st !== 'down' && o.st !== 'trapped' && Math.hypot(o.x - a.x, o.y - a.y) < (kind === 'monkey' ? 70 : 50) && (kind === 'caw' || o.sp === 'monkey')) { o.alert += kind === 'monkey' ? 1.2 : 0.5; o.threat = a.threat; }
      }
    } return; }
  if (a.alert >= 1) { a.tx = null; return; }
  if (a.st === 'rest') { a.restT = (a.restT || 0) + dt; if (!a.wounded && a.restT > 300) a.st = 'feed'; else return; }
  if (a.tx == null) {
    a.wait -= dt;
    a.rustleT -= dt; if (a.rustleT <= 0) { a.rustleT = 3 + rnd() * 5; if (!pre) ripple(a.x, a.y, a.sp === 'boar' ? 6 : 3.5, 'rustle', a.sp); }
    if (a.wait <= 0) { const r = s.cls === 'bird' ? 10 : a.sp === 'monkey' ? 35 : 28, ang = rnd() * TAU, rr = rnd() * r; a.tx = Math.max(3, Math.min(W.w - 3, a.home[0] + Math.cos(ang) * rr)); a.ty = Math.max(3, Math.min(W.h - 3, a.home[1] + Math.sin(ang) * rr)); a.wait = 4 + rnd() * 9; }
  } else { moveA(a, s.walk, dt); a.stepT -= dt; if (a.stepT <= 0) { a.stepT = 1.4; if (!pre) ripple(a.x, a.y, s.step, 'step', a.sp); } }
}
function startFlee(a) {
  const s = SP[a.sp], th = a.threat || S.h;
  if (s.cls === 'bird') {
    const ang = Math.atan2(a.y - th.y, a.x - th.x) + (rnd() - 0.5) * 0.8, L = 70 + rnd() * 40;
    a.fly = { x0: a.x, y0: a.y, x1: Math.max(5, Math.min(W.w - 5, a.x + Math.cos(ang) * L)), y1: Math.max(5, Math.min(W.h - 5, a.y + Math.sin(ang) * L)), t: 0, dur: L / s.run };
    a.face = ang; ripple(a.x, a.y, 26, a.sp === 'crow' ? 'caw' : 'flush', a.sp);
    for (const o of S.animals) if (o !== a && !o.fly && o.st !== 'down' && Math.hypot(o.x - a.x, o.y - a.y) < 55) { o.alert += 0.9; o.threat = { x: a.x, y: a.y }; }
    return;
  }
  a.st = 'flee'; const ang = Math.atan2(a.y - th.y, a.x - th.x) + (rnd() - 0.5) * 0.6, L = a.wounded ? 70 + rnd() * 40 : 140 + rnd() * 80;
  a.tx = Math.max(4, Math.min(W.w - 4, a.x + Math.cos(ang) * L)); a.ty = Math.max(4, Math.min(W.h - 4, a.y + Math.sin(ang) * L));
  if (a.wounded) { const g = WD.BAMBOO_GROVES.slice().sort((p, q) => Math.hypot(p[0] - a.tx, p[1] - a.ty) - Math.hypot(q[0] - a.tx, q[1] - a.ty)).at(0); if (Math.hypot(g[0] - a.x, g[1] - a.y) < 160) { a.tx = g[0]; a.ty = g[1]; } }
}
function moveA(a, sp, dt) {
  const dx = a.tx - a.x, dy = a.ty - a.y, L = Math.hypot(dx, dy);
  if (L < 0.5) { a.tx = null; return; }
  a.face = Math.atan2(dy, dx); const st = Math.min(L, sp * dt); a.x += dx / L * st; a.y += dy / L * st;
  a.dist += st; if (a.dist > 2.2) { a.dist = 0; dropPrint(a, S.pre); }
}

// ---------- 射撃 ----------
const RANGE = 60;
function tryAim() {
  // ライフルはスコープで、双眼鏡の視界から遠くを狙える
  if (!press || press.checked || S.aim || press.moved || S.over || S.h.carry || (S.bino && !(G.mode === 'gun' && G.gun === 'rifle'))) return;
  if (performance.now() - press.t < 300) return;
  press.checked = true;
  const m = toWorld(press.x, press.y), a = visibleAnimalNear(m, 34 / S.cam.z + 2);
  if (!a || a.st === 'down') return;
  if (a.st === 'trapped') { walkTo(a.x, a.y + 2, () => checkTrap(a.trap)); return; }
  if (G.mode === 'trap') { toast('罠猟の日は銃を持っていない', 1.8); return; }
  if (!canShoot(a.sp)) { toast(`猟期外。${SP[a.sp].name}は撃てない（観察だけ）`, 2.2); return; }
  if (G.inv[G.ammo] <= 0) { toast(`${AMMOD[G.ammo].full}がない。${gunOf().ammo.length > 1 ? '下のボタンで弾を替えるか、' : ''}小屋で補充する`, 2.4); return; }
  S.h.tx = null; S.aim = { a, t: 0 }; S.h.face = Math.atan2(a.y - S.h.y, a.x - S.h.x);
  if (navigator.vibrate) navigator.vibrate(10);
}
function aimR() {
  const a = S.aim.a, d = Math.hypot(a.x - S.h.x, a.y - S.h.y);
  const posture = S.prone ? 0 : S.gait === 'stalk' ? 0.25 : 0.45, mv = a.st === 'flee' || a.st === 'charge' || a.fly ? 0.9 : a.tx != null ? 0.25 : 0, tired = (100 - S.h.hp) * 0.004;
  const base = 0.12 + d * 0.009 + posture + mv + tired, breath = 0.5 + 0.5 * Math.cos(S.aim.t * 2.2);
  // ライフルは15mより近いと取り回しにくく、輪が広がる
  const close = G.ammo === 'rifle' && d < 15 ? 1.6 : 1;
  return base * (0.5 + 1.0 * breath) * SZ * (G.buff === 'focus' ? 0.8 : 1) * AMMOD[G.ammo].spread * close;
}
function vitalOf(a) { const L = SP[a.sp].len * SZ; return { x: a.x + Math.cos(a.face) * L * 0.2, y: a.y + Math.sin(a.face) * L * 0.2 }; }
function fire() {
  const a = S.aim.a, h = S.h, d = Math.hypot(a.x - h.x, a.y - h.y), am = G.ammo, AD = AMMOD[am], RG = AD.range, gun = gunOf();
  if (d > RG) { toast(`遠すぎる。${AD.full}は${RG}mまで`, 2); return; }
  if (!a.fly && (!isVisible(a.x, a.y) || !losClear(h.x, h.y, a.x, a.y, S.prone))) { toast('射線が通らない', 1.6); return; }
  const r = aimR(); S.shots++; G.inv[am]--; S.flash = am === 'air' ? 0.08 : 0.25;
  const v = vitalOf(a), an = rnd() * TAU, rr = r * Math.sqrt(rnd()), px = v.x + Math.cos(an) * rr, py = v.y + Math.sin(an) * rr;
  S.lastShot = { x: px, y: py, t: 1.2 };
  // 発砲音：銃ごとに届く距離が違う（空気銃は小さい）
  hunterNoise(gun.noise, 'shot'); whSnd(am === 'air' ? 'shot_air' : G.gun === 'rifle' ? 'shot_rifle' : 'shot_shotgun', { vary: 0.04 });
  const scare = am === 'air' ? 25 : 160;
  for (const o of S.animals) if (SP[o.sp].cls === 'bird' && !o.fly && o !== a && Math.hypot(o.x - h.x, o.y - h.y) < scare) { o.alert = 3; o.threat = { x: h.x, y: h.y }; }
  const s = SP[a.sp], cls = s.cls, lx = (px - a.x) * Math.cos(a.face) + (py - a.y) * Math.sin(a.face), ly = -(px - a.x) * Math.sin(a.face) + (py - a.y) * Math.cos(a.face);
  const body = (lx / (s.len * SZ / 2)) ** 2 + (ly / (s.wid * SZ / 2)) ** 2 < 1;
  const near = Math.hypot(px - a.x, py - a.y) < s.len * SZ * 0.9;      // 散弾の粒がかかる範囲
  const vital = Math.hypot(px - v.x, py - v.y) < s.vital * SZ;
  // 弾と獣の大きさの相性（GDD §3.1）。kill=倒れる、wound=手負い、spoil=倒れるが肉が残らない
  let res = 'miss', why = '';
  if (cls === 'bird') {
    if (am === 'small') res = near ? 'kill' : 'miss';
    else if (am === 'large') res = near ? 'kill' : 'miss';
    else if (am === 'air') res = body ? 'kill' : 'miss';
    else res = body ? 'spoil' : 'miss';
  } else if (cls === 'mid') {
    if (am === 'small') res = near ? (d <= 20 && vital ? 'kill' : 'wound') : 'miss', why = '細粒散弾では中物は倒れにくい。';
    else if (am === 'air') res = body ? (vital && d <= 20 ? 'kill' : 'wound') : 'miss', why = '空気銃は急所を近くから撃たないと倒れない。';
    else if (am === 'large') res = near ? (d <= 30 || vital ? 'kill' : 'wound') : 'miss';
    else res = body ? 'kill' : 'miss';
  } else {
    if (am === 'small' || am === 'air') res = body ? 'wound' : 'miss', why = `${AD.full}では大物は倒れない。`;
    else if (am === 'large') res = body ? (vital && d <= 25 ? 'kill' : 'wound') : 'miss', why = d > 25 ? '大粒散弾は25mを超えると急所でも倒れにくい。' : '';
    else res = body ? (vital ? 'kill' : 'wound') : 'miss';
  }
  if (res === 'kill' || res === 'spoil') {
    kill(a);
    if (res === 'spoil') { a.spoiled = true; toast(`仕留めたが、${AD.full}で肉がほとんど残らない`, 3); }
    else toast(`<b>${a.name}を仕留めた</b>。タップして回収`, 3);
  } else if (res === 'wound') { wound(a); toast(`手負いにした（${a.name}）。血痕を残して逃げた<br>${why}すぐ追うか、時間を置くか`, 3.4); }
  else { toast('外した', 1.6); logEv(`${a.name}を撃って外した`); }
}
function kill(a) {
  a.st = 'down'; a.fly = null; a.tx = null; a.age = 0; a.dressed = false;
  if (a.trap) { a.trap.caught = null; a.trap = null; }
  G.pop = G.pop.filter(p => p.id !== a.pid); dexAdd(a, 'taken'); logEv(`${a.name}を仕留めた`);
  if (SP[a.sp].cls === 'bird') S.feathers.push({ x: a.x, y: a.y, rot: rnd() * TAU });
}
function wound(a) {
  a.wounded = true; a.alert = 3.5; a.threat = { x: S.h.x, y: S.h.y }; a.st = 'feed'; startFlee(a);
  const p = G.pop.find(q => q.id === a.pid);
  if (p && !p.wounded) { p.wounded = true; p.mark = MARKS[Math.floor(rnd() * MARKS.length)]; a.name = p.mark + p.name; }
  logEv(`${a.name}を手負いにした`);
}

// ---------- 更新 ----------
function update(dt) {
  if (S.changing) return;
  S.t += dt; S.min += dt * 0.9; const h = S.h;
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
  S.wind.dir = 0.15 + Math.sin(S.t * 0.021) * 0.55 + Math.sin(S.t * 0.071) * 0.15; S.wind.str = 1 + 0.35 * Math.sin(S.t * 0.05);
  if (h.read > 0) h.read -= dt;
  h.moving = false;
  const mag = stick ? Math.hypot(stick.x, stick.y) : 0;
  if (S.dress) { /* 処理中は動けない */ }
  else if (stick && mag > 0.18) {
    if (S.bino) h.face = Math.atan2(stick.y, stick.x);
    else if (S.prone) { if (!S.proneWarn) { S.proneWarn = 1; toast('伏せたままでは動けない。「起きる」を押す', 1.8); } }
    else if (!S.aim) { h.tx = null; h.onArrive = null; stepHunter(Math.atan2(stick.y, stick.x), Math.min(1, (mag - 0.18) / 0.62), dt, false); }
  } else S.proneWarn = 0;
  if (h.tx != null && !S.prone && !S.bino && !S.aim && !S.dress) {
    const dx = h.tx - h.x, dy = h.ty - h.y, L = Math.hypot(dx, dy);
    if (L < 0.3) { h.tx = null; const cb = h.onArrive; h.onArrive = null; if (cb) cb(); }
    else stepHunter(Math.atan2(dy, dx), 1, dt, L);
  }
  if (h.trapT > 0) h.trapT -= dt;
  // 体力：歩くほど、夜ほど減る
  const gm = dt * 0.9, hr = S.min / 60;
  let drain = 0.035 + (h.moving ? (S.gait === 'walk' ? 0.05 : 0.03) : 0);
  if (h.carry) drain *= carryK(h.carry, 'hp'); if (hr >= 17.5) drain += 0.25; if (G.snow) drain *= G.snow === 2 ? 1.3 : 1.15; if (G.buff === 'warm') drain *= 0.65;
  h.hp -= drain * gm;
  const wk = warmNow() ? 1.5 : 1;
  for (const a of S.animals) if (a.st === 'down' && !a.dressed) a.age = (a.age || 0) + gm * wk;
  if (h.carry && !h.carry.dressed) h.carry.age = (h.carry.age || 0) + gm * wk;
  updateTruck(dt);
  if (hr >= 16.6 && !S.duskT) { S.duskT = 1; toast('日が傾いてきた。帰り道を考える頃', 3); }
  if (hr >= 17.5 && S.duskT === 1) { S.duskT = 2; toast('<b>暗くなった</b>。山の夜は体力を奪う。小屋へ急げ', 3.4); logEv('日没後も山にいた'); }
  if (!G.stipend && Math.hypot(h.x - HUT.x, h.y - HUT.y) > 30) { G.stipend = true; G.money += 6000; toast('活動費 6,000円が支給された', 2.4); logEv('活動費 6,000円を受け取った'); }
  const atHut = Math.hypot(h.x - HUT.x, h.y - HUT.y) < HUT.r + 7;
  $('bHut').classList.toggle('show', atHut && !h.carry);
  if (h.carry && atHut) { enterBase(); return; }
  { const ex = WD.EXITS; if (ex.top && h.y < 2 && Math.abs(h.x - ex.top.x) < 14) { changeArea(ex.top.to); return; } if (ex.bottom && h.y > W.h - 2 && Math.abs(h.x - ex.bottom.x) < 14) { changeArea(ex.bottom.to); return; } }
  if (h.hp <= 0 && !S.over) { S.over = true; logEv('山で動けなくなった'); card('', '動けなくなった', `${S.min / 60 >= 17.5 ? '夜の山で力尽きた。' : '体力が尽きた。'}<br>最後に小屋へ帰った時点からやり直す。`, [['つづきから', continueGame], ['タイトルへ', toTitle]]); }
  S.scentT = (S.scentT || 0) - dt;
  if (S.scentT <= 0) { S.scentT = 0.3; S.scent.push({ x: h.x, y: h.y, age: 0, j: rnd() * TAU }); }
  const wvx = Math.cos(S.wind.dir) * 1.3 * S.wind.str, wvy = Math.sin(S.wind.dir) * 1.3 * S.wind.str;
  for (const p of S.scent) { p.age += dt; p.x += (wvx + Math.cos(p.j + p.age * 0.7) * 0.35) * dt; p.y += (wvy + Math.sin(p.j * 1.3 + p.age * 0.6) * 0.35) * dt; }
  S.scent = S.scent.filter(p => p.age < 100);
  for (const a of S.animals) { think(a, dt, false); if (!a.seenC && !a.fly && a.st !== 'down' && isVisible(a.x, a.y)) { a.seenC = 1; dexAdd(a, 'seen'); } }
  tryAim(); if (S.aim && S.aim.a) S.aim.t += dt;
  for (const r of S.ripples) r.t += dt; S.ripples = S.ripples.filter(r => r.t < 1.6);
  for (const r of S.rings) r.t += dt; S.rings = S.rings.filter(r => r.t < (r.k === 'shot' ? 1.4 : 0.8));
  for (const r of S.taps) r.t += dt; S.taps = S.taps.filter(r => r.t < 0.5);
  if (S.flash > 0) S.flash -= dt; if (S.lastShot) { S.lastShot.t -= dt; if (S.lastShot.t <= 0) S.lastShot = null; }
  castRays();
  for (const p of S.prints) if (p.seen <= 0 && Math.hypot(p.x - h.x, p.y - h.y) < (S.prone ? 9 : 16) && isVisible(p.x, p.y)) p.seen = 1;
  for (const b of S.blood) if (b.seen <= 0 && Math.hypot(b.x - h.x, b.y - h.y) < 20 && isVisible(b.x, b.y)) b.seen = 1;
  const g = clampCam(camGoal()), k = Math.min(1, dt * 3);
  S.cam.x += (g.x - S.cam.x) * k; S.cam.y += (g.y - S.cam.y) * k; S.cam.z += (g.z - S.cam.z) * Math.min(1, dt * 2.5);
  const mm = Math.floor(S.min), hh = Math.floor(mm / 60), mi = mm % 60, ph = hh < 10 ? '朝' : hh < 14 ? '昼' : hh < 17 ? '夕' : '夜';
  $('clock').textContent = `${dStr(G)} ${String(hh).padStart(2, '0')}:${String(mi).padStart(2, '0')} ${ph}`;
  $('windTxt').textContent = dirName(S.wind.dir + Math.PI) + 'の風';
  $('windArrow').firstChild.style.transform = `rotate(${S.wind.dir}rad)`;
  $('hp').firstChild.style.width = Math.max(0, h.hp) + '%';
  $('purse').textContent = `${yen(G.money)}・${G.mode === 'gun' ? gunOf().name + '・' + AMMO[G.ammo] + G.inv[G.ammo] + '発' : 'くくり罠' + G.inv.snare + '・箱罠' + G.inv.box}・${inSeason() ? '猟期中' : '猟期外（駆除のみ）'}`;
  $('place').textContent = (S.area !== 'satoyama' ? window.AREA_NAME[S.area] + '・' : '') + TERR[terrain(h.x, h.y)].name + (WD.inBamboo(h.x, h.y) ? '・竹藪' : WD.inBush(h.x, h.y) ? '・藪' : '');
}
function stepHunter(ang, power, dt, maxL) {
  const h = S.h;
  let sp = (S.gait === 'walk' ? 3.4 : 1.1) * carryK(h.carry, 'speed') * power;
  if (WD.inBamboo(h.x, h.y)) sp *= 0.5; else if (WD.inBush(h.x, h.y)) sp *= 0.7;
  h.face = ang; h.anim += dt * power; const st = maxL ? Math.min(maxL, sp * dt) : sp * dt, nx = h.x + Math.cos(ang) * st, ny = h.y + Math.sin(ang) * st;
  if (!solidAt(nx, ny)) { h.x = nx; h.y = ny; }
  else { let ok = false; for (const off of [0.5, -0.5, 1.0, -1.0, 1.5, -1.5]) { const an = ang + off, qx = h.x + Math.cos(an) * st, qy = h.y + Math.sin(an) * st; if (!solidAt(qx, qy)) { h.x = qx; h.y = qy; ok = true; break; } } if (!ok && maxL) { h.tx = null; toast('岩か幹に阻まれた。少し横をタップ', 1.6); } }
  S.walked += st; h.moving = true;
  h.stepT -= dt * (0.4 + 0.6 * power); if (h.stepT <= 0) { h.stepT = S.gait === 'walk' ? 0.5 : 0.95; hunterNoise(stepNoise() * (0.55 + 0.45 * power), S.gait); stepSound(); }
}
// ---------- 描画 ----------
function animalSprite(a) {
  const L = a.look, sp = SP[a.sp];
  if (a.st === 'down') return [sp.cls === 'bird' ? a.sp + '_dead' : L + '_dead', true];
  if (sp.cls === 'bird') return [a.fly ? (Math.floor(a.fly.t * 9) % 2 ? a.sp + '_flyA' : a.sp + '_flyB') : (sp.flock ? 'flock_' + a.sp : a.sp + '_ground'), false];
  const mov = a.tx != null, fast = a.st === 'flee' || a.st === 'charge';
  if (fast) return [Math.floor(a.anim * 7) % 2 ? L + '_run' : L + '_walkB', false];
  if (a.st === 'rest') return [L + '_rest', false];
  if (mov) return [Math.floor(a.anim * 2.2) % 2 ? L + '_walkA' : L + '_walkB', false];
  if (a.sp === 'deer' || a.sp === 'kyon') return [a.alert >= 1 ? L + '_alert' : L + '_graze', false];
  if (a.sp === 'boar') return [a.alert >= 1 ? L + '_stand' : L + '_root', false];
  return [L + '_stand', false];
}
function drawAnimal(c, a) {
  const s = SP[a.sp], [name, side] = animalSprite(a), im = SPR[name]; if (!im || !im.width) return;
  const L = s.len * SZ * (a.look === 'stag' && !side ? 1.18 : 1) * (a.fly ? 1.25 : 1);
  c.save(); c.translate(a.x, a.y);
  if (!a.fly) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0.3, 0.4, L * 0.32, L * 0.32, 0, 0, TAU); c.fill(); }
  c.rotate(side ? a.face + (Math.cos(a.face) < 0 ? Math.PI : 0) : a.face + Math.PI / 2);
  if (s.flock && a.fly) { const k = 0.55 * SZ / Math.max(im.width, im.height); c.shadowColor = 'rgba(255,244,214,.9)'; c.shadowBlur = 5; for (const [ox, oy] of [[0, 0], [-0.9, 0.7], [0.8, 0.9], [-0.3, 1.6], [0.6, -0.8]]) c.drawImage(im, ox * SZ * 0.5 - im.width * k / 2, oy * SZ * 0.5 - im.height * k / 2, im.width * k, im.height * k); c.restore(); return; }
  const k = L / Math.max(im.width, im.height); c.shadowColor = 'rgba(255,244,214,.9)'; c.shadowBlur = 7; c.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k);
  c.restore();
}
// 猟師の絵：向き（上=後ろ姿、下=前向き、左右=横向き。右は左向きを反転）と姿勢で選ぶ
// 歩きは動画から取ったコマの帯（hw_*）。n=コマ数、cw/ch=1コマの大きさ、ax=胴の中心、fy=足元（px）
const HMETA = {"hw_front": {"n": 14, "cw": 125, "ch": 292, "ax": 65.1, "fy": 282.0, "bh": 270.0}, "hw_side": {"n": 18, "cw": 170, "ch": 281, "ax": 69.2, "fy": 277.0, "bh": 270.5}, "hw_back": {"n": 16, "cw": 119, "ch": 287, "ax": 51.4, "fy": 275.5, "bh": 270.0}, "hf_stand": {"n": 1, "cw": 115, "ch": 284, "ax": 60.9, "fy": 283.2, "bh": 270.0}, "hf_stalk": {"n": 1, "cw": 135, "ch": 243, "ax": 56.8, "fy": 242.0, "bh": 240.4}, "hf_aim": {"n": 1, "cw": 117, "ch": 268, "ax": 58.2, "fy": 267.4, "bh": 265.7}, "hf_carry": {"n": 1, "cw": 141, "ch": 280, "ax": 63.2, "fy": 279.2, "bh": 260.8}, "hs_stand": {"n": 1, "cw": 96, "ch": 274, "ax": 32.4, "fy": 272.5, "bh": 270.0}, "hs_stalk": {"n": 1, "cw": 165, "ch": 225, "ax": 96.6, "fy": 224.2, "bh": 222.8}, "hs_aim": {"n": 1, "cw": 200, "ch": 268, "ax": 140.7, "fy": 266.8, "bh": 264.4}, "hs_carry": {"n": 1, "cw": 136, "ch": 277, "ax": 54.9, "fy": 276.3, "bh": 260.5}, "hb_stalk": {"n": 1, "cw": 176, "ch": 240, "ax": 75.2, "fy": 238.5, "bh": 237.0}, "hb_aim": {"n": 1, "cw": 156, "ch": 281, "ax": 58.8, "fy": 280.0, "bh": 265.8}, "hb_carry": {"n": 1, "cw": 160, "ch": 281, "ax": 65.4, "fy": 279.7, "bh": 212.4}, "hb_track": {"n": 1, "cw": 165, "ch": 188, "ax": 93.9, "fy": 186.7, "bh": 184.9}, "hb_trap": {"n": 1, "cw": 176, "ch": 218, "ax": 51.5, "fy": 216.7, "bh": 214.9}, "hf_track": {"n": 1, "cw": 130, "ch": 200, "ax": 71.8, "fy": 199.5, "bh": 184.2}, "hf_trap": {"n": 1, "cw": 162, "ch": 193, "ax": 52.0, "fy": 192.0, "bh": 190.7}, "hs_track": {"n": 1, "cw": 136, "ch": 212, "ax": 61.6, "fy": 211.9, "bh": 191.1}, "hs_trap": {"n": 1, "cw": 167, "ch": 187, "ax": 74.8, "fy": 185.7, "bh": 184.3}};
function hDir(f) { const cs = Math.cos(f), sn = Math.sin(f); if (Math.abs(cs) > 0.6) return cs > 0 ? 'R' : 'L'; return sn > 0 ? 'D' : 'U'; }
function hunterPose() {
  const h = S.h, d = hDir(h.face), fam = d === 'U' ? 'hb' : d === 'D' ? 'hf' : 'hs', walk = d === 'U' ? 'hw_back' : d === 'D' ? 'hw_front' : 'hw_side';
  const pick = k => fam + '_' + k;
  let name;
  if (h.carry && !S.loaded && h.carry.sp === 'boar') name = pick('carry');
  else if (S.prone) name = 'h_prone';
  else if (S.aim && S.aim.a) name = S.gait === 'stalk' ? pick('stalk') : pick('aim');
  else if (h.trapT > 0) name = pick('trap');
  else if (h.read > 0) name = pick('track');
  else if (S.bino) name = pick('aim');
  else if (h.moving) name = S.gait === 'stalk' ? pick('stalk') : walk;
  else name = S.gait === 'stalk' ? pick('stalk') : fam === 'hb' ? 'hw_back' : pick('stand');
  // 後ろ向きの立ち姿は、歩きの絵の脚がそろったコマ（0）を使って絵柄をそろえる
  const m = HMETA[name], frame = m && m.n > 1 && h.moving ? Math.floor(h.anim * 13) % m.n : 0;
  return { name, frame, flip: d === 'R' && name.startsWith('h') && !name.startsWith('h_') };
}
function drawHunter(c) {
  const h = S.h;
  if (h.carry && !S.loaded && h.carry.sp !== 'boar') { const back = h.face + Math.PI; c.save(); c.translate(h.x + Math.cos(back) * 2.6, h.y + Math.sin(back) * 2.6); c.rotate(h.face + (Math.cos(h.face) < 0 ? Math.PI : 0)); const im = SPR[h.carry.look + '_dead'], k = SP[h.carry.sp].len * SZ / Math.max(im.width, im.height); c.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); c.restore(); }
  const P = hunterPose(), im = SPR[P.name], f = h.face;
  c.save(); c.translate(h.x, h.y);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0.15, 0.25, 0.85, 0.55, 0, 0, TAU); c.fill();
  // 足元の矢印で細かい向きを補う
  c.save(); c.rotate(f); c.fillStyle = 'rgba(255,240,200,.85)'; c.beginPath(); c.moveTo(1.55, 0); c.lineTo(1.05, -0.38); c.lineTo(1.15, 0); c.lineTo(1.05, 0.38); c.closePath(); c.fill(); c.restore();
  const m = HMETA[P.name];
  if (!m) { // 後ろ姿の静止画（高さ300pxの絵、立ち姿の体の高さ292px）
    const H = (S.prone ? 1.15 : 1.0) * SZ, k = H / im.height;
    c.drawImage(im, -im.width * k / 2, -im.height * k * 0.62, im.width * k, im.height * k);
  } else { // 新しい絵：立ち姿の体の高さ270pxを、後ろ姿と同じ大きさに合わせる。足元をそろえる
    const k = SZ / 300 * 292 / 270, foot = 111 * SZ / 300;
    if (P.flip) c.scale(-1, 1);
    c.drawImage(im, P.frame * m.cw, 0, m.cw, m.ch, -m.ax * k, foot - m.fy * k, m.cw * k, m.ch * k);
  }
  c.restore();
}
function draw() {
  const c = cx; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = '#0d110b'; c.fillRect(0, 0, VW, VH);
  if (!lowGround) return;
  const z = S.cam.z, ox = VW / 2 - S.cam.x * z, oy = VH / 2 - S.cam.y * z;
  c.setTransform(DPR * z, 0, 0, DPR * z, DPR * ox, DPR * oy);
  const vx0 = S.cam.x - VW / 2 / z - 3, vy0 = S.cam.y - VH / 2 / z - 3, vx1 = S.cam.x + VW / 2 / z + 3, vy1 = S.cam.y + VH / 2 / z + 3;
  const inV = (x, y, r) => x + r > vx0 && x - r < vx1 && y + r > vy0 && y - r < vy1;
  // 地面
  c.imageSmoothingEnabled = true;
  drawGround(c, vx0, vy0, vx1, vy1, z);
  drawStatics(c, inV);
  // 足跡・血・羽
  for (const p of S.prints) { if (p.seen <= 0 || !inV(p.x, p.y, 2)) continue; c.globalAlpha = Math.max(0.35, 0.95 - (S.min - p.t) / (G.snow ? 1200 : 400)); spr(c, SP[p.sp].tr, p.x, p.y, p.sp === 'pheasant' ? 1.4 : 2.2, p.dir + Math.PI / 2); }
  c.globalAlpha = 1;
  for (const b of S.blood) if (b.seen > 0 && inV(b.x, b.y, 1)) spr(c, b.smear ? 'blood_smear' : 'blood_drops', b.x, b.y, 0.9, b.rot);
  for (const g of S.guts) if (inV(g.x, g.y, 3)) { spr(c, 'bloodpool', g.bx, g.by, 2.2, g.brot); spr(c, 'guts', g.x, g.y, 1.9, g.rot); }
  if (S.truck && S.area === 'satoyama' && inV(S.truck.x, S.truck.y, 5)) { const T = S.truck, im = SPR[T.load || 'truck_empty']; c.save(); c.translate(T.x, T.y); c.rotate(T.ang - Math.PI / 2); c.drawImage(im, -1.6, -3, 3.2, 6); c.restore(); }
  for (const f of S.feathers) if (inV(f.x, f.y, 1)) spr(c, 'feathers', f.x, f.y, 1.2, f.rot);
  // ススキ（伏せていない時は猟師より下）
  const drawGrass = () => { for (const g of WD.grass) if (inV(g.x, g.y, g.r * 1.4)) spr(c, g.spr, g.x, g.y, g.r * 1.9, g.rot); };
  if (!S.prone) drawGrass();
  for (const t of G.traps) if ((t.area || 'satoyama') === S.area && inV(t.x, t.y, 2)) spr(c, t.type === 'snare' ? (t.care ? 'snare_hidden' : 'snare') : (t.caught ? 'boxtrap_closed' : 'boxtrap_open'), t.x, t.y, t.type === 'snare' ? 1.8 : 2.6, t.type === 'box' ? 0 : 0.4);
  for (const a of S.animals) { if (a.fly || !isVisible(a.x, a.y)) continue; drawAnimal(c, a); }
  drawHunter(c);
  if (S.prone) { c.globalAlpha = WD.grass.some(g => Math.hypot(g.x - S.h.x, g.y - S.h.y) < g.r) ? 0.55 : 1; drawGrass(); c.globalAlpha = 1; }
  // 竹と樹冠（猟師や見えている獣の真上は透ける）
  const seen = S.animals.filter(a => !a.fly && isVisible(a.x, a.y));
  const under = (x, y, r) => Math.hypot(x - S.h.x, y - S.h.y) < r + 0.8 || seen.some(a => Math.hypot(x - a.x, y - a.y) < r + 0.5);
  const canopy = () => {
    for (const b of WD.bamboo) if (inV(b.x, b.y, b.r * 1.6)) { c.globalAlpha = under(b.x, b.y, b.r) ? 0.3 : 0.95; spr(c, b.spr, b.x, b.y, b.r * 2.6, b.rot); }
    for (const t of WD.trees) if (inV(t.x, t.y, t.crown * 1.2)) { c.globalAlpha = under(t.x, t.y, t.crown) ? 0.25 : 0.92; spr(c, snowSpr(t.spr), t.x, t.y, t.crown * 2.3, t.rot); }
    c.globalAlpha = 1;
  };
  if (!FOG.over) canopy();
  drawFog(ox, oy, z);
  c.setTransform(DPR * z, 0, 0, DPR * z, DPR * ox, DPR * oy);
  if (FOG.over) canopy();
  // 雪が降り積もった朝は、10時ごろまで小雪がちらつく
  if (G.fresh && S.min < 10 * 60) {
    if (!S.flakes) S.flakes = Array.from({ length: 90 }, () => ({ x: rnd() * VW, y: rnd() * VH, v: 18 + rnd() * 30, r: 0.8 + rnd() * 1.8, ph: rnd() * TAU }));
    c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = 'rgba(255,255,255,.85)';
    for (const f of S.flakes) { f.y += f.v / 60; f.x += Math.sin(S.t * 0.8 + f.ph) * 0.3 - S.wind.str * 0.2; if (f.y > VH) { f.y = -4; f.x = rnd() * VW; } if (f.x < 0) f.x += VW; c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.fill(); }
    c.restore(); c.setTransform(DPR * z, 0, 0, DPR * z, DPR * ox, DPR * oy);
  }
  for (const p of S.scent) { const k = 1 - p.age / 100; c.fillStyle = `rgba(255,248,225,${0.26 * k})`; c.beginPath(); c.arc(p.x, p.y, 0.5 + p.age * 0.045, 0, TAU); c.fill(); }
  for (const r of S.rings) { const k = r.t / (r.k === 'shot' ? 1.4 : 0.8); c.strokeStyle = r.k === 'shot' ? `rgba(255,205,120,${0.8 * (1 - k)})` : r.k === 'engine' ? `rgba(225,200,160,${0.45 * (1 - k)})` : `rgba(150,210,255,${0.6 * (1 - k)})`; c.lineWidth = (r.k === 'shot' ? 3 : 1.6) / z; c.beginPath(); c.arc(r.x, r.y, r.R * Math.min(1, k * 1.4), 0, TAU); c.stroke(); }
  for (const r of S.ripples) {
    if (isVisible(r.x, r.y) && r.k !== 'flush') continue;
    const hear = r.k === 'bark' || r.k === 'kyon' || r.k === 'monkey' || r.k === 'caw' ? 240 : r.k === 'bark' ? 260 : r.k === 'flee' || r.k === 'charge' ? 150 : r.k === 'flush' ? 200 : r.k === 'step' ? 55 : 40, d = Math.hypot(r.x - S.h.x, r.y - S.h.y); if (d > hear) continue;
    const k = r.t / 1.6, loud = 1 - d / hear, col = r.k === 'bark' || r.k === 'flush' ? '255,214,140' : '244,236,216';
    c.strokeStyle = `rgba(${col},${(0.25 + 0.6 * loud) * (1 - k)})`; c.lineWidth = 1.8 / z;
    c.beginPath(); c.arc(r.x, r.y, 0.6 + r.r * k, 0, TAU); c.stroke();
    if (r.k === 'bark' || r.k === 'flee') { c.beginPath(); c.arc(r.x, r.y, 0.6 + r.r * k * 0.6, 0, TAU); c.stroke(); }
  }
  drawEdges(c, z);
  for (const t of G.traps) { if ((t.area || 'satoyama') !== S.area) continue; c.strokeStyle = 'rgba(232,179,74,.9)'; c.lineWidth = 2 / z; c.beginPath(); c.arc(t.x, t.y, 13 / z, 0, TAU); c.stroke(); c.fillStyle = '#e8b34a'; c.font = `600 ${11 / z}px sans-serif`; c.textAlign = 'center'; c.fillText(t.type === 'snare' ? 'くくり' : '箱罠', t.x, t.y - 17 / z); }
  for (const a of S.animals) if (a.fly) drawAnimal(c, a);
  for (const a of S.animals) { if (a.fly || a.st === 'down' || a.alert < 1 || !isVisible(a.x, a.y)) continue; mark(c, a.x, a.y - SP[a.sp].len * SZ * 0.55 - 16 / z, a.st === 'flee' || a.st === 'charge' ? 3 : a.alert >= 2 ? 2 : 1, z); }
  if (S.h.tx != null) { c.strokeStyle = 'rgba(255,240,200,.55)'; c.lineWidth = 1.5 / z; c.setLineDash([4 / z, 6 / z]); c.beginPath(); c.moveTo(S.h.x, S.h.y); c.lineTo(S.h.tx, S.h.ty); c.stroke(); c.setLineDash([]); c.strokeStyle = 'rgba(255,240,200,.95)'; c.lineWidth = 2 / z; c.beginPath(); c.arc(S.h.tx, S.h.ty, 9 / z, 0, TAU); c.stroke(); }
  if (S.aim && S.aim.a) drawAim(c, z);
  if (S.lastShot) { c.fillStyle = `rgba(255,230,120,${S.lastShot.t})`; c.beginPath(); c.arc(S.lastShot.x, S.lastShot.y, 0.15, 0, TAU); c.fill(); }
  c.fillStyle = S.h.carry ? '#e8b34a' : 'rgba(244,236,216,.9)'; c.font = `600 ${14 / z}px sans-serif`; c.textAlign = 'center'; if (S.area === 'satoyama') c.fillText(S.h.carry ? '小屋へ' : '小屋', HUT.x, HUT.y - 6.5);
  // 隣のエリアへの出入り口
  for (const [e, y, dy] of exitList()) { c.textAlign = 'center'; c.fillStyle = 'rgba(159,211,232,.95)'; c.fillText((dy < 0 ? '▲ ' : '▼ ') + window.AREA_NAME[e.to] + 'へ', e.x, dy > 0 ? y + 20 / z : y - 10 / z); c.strokeStyle = 'rgba(159,211,232,.6)'; c.lineWidth = 2 / z; c.setLineDash([5 / z, 5 / z]); c.beginPath(); c.moveTo(e.x - 14, y); c.lineTo(e.x + 14, y); c.stroke(); c.setLineDash([]); }
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  for (const r of S.taps) { c.strokeStyle = `rgba(255,240,200,${1 - r.t / 0.5})`; c.lineWidth = 2; c.beginPath(); c.arc(r.x, r.y, 10 + r.t * 50, 0, TAU); c.stroke(); }
  if (S.flash > 0) { c.fillStyle = `rgba(255,245,220,${S.flash})`; c.fillRect(0, 0, VW, VH); }
}
function drawEdges(c, z) {
  const h = S.h, hw = VW / 2 / z, hh = VH / 2 / z, m = 22 / z, top = 100 / z, bot = 100 / z;
  const put = (x, y, col, lab) => {
    const dx = x - S.cam.x, dy = y - S.cam.y; if (Math.abs(dx) < hw - m && dy > -hh + top && dy < hh - bot) return;
    const kx = (hw - m) / Math.max(1e-6, Math.abs(dx)), ky = dy < 0 ? (hh - top) / Math.max(1e-6, -dy) : (hh - bot) / Math.max(1e-6, dy), k = Math.min(kx, ky);
    const ex = S.cam.x + dx * k, ey = S.cam.y + dy * k, ang = Math.atan2(dy, dx);
    c.save(); c.translate(ex, ey); c.rotate(ang); c.fillStyle = col; c.beginPath(); c.moveTo(9 / z, 0); c.lineTo(-6 / z, -7 / z); c.lineTo(-6 / z, 7 / z); c.closePath(); c.fill(); c.restore();
    if (lab) { c.fillStyle = col; c.font = `600 ${11 / z}px sans-serif`; c.textAlign = 'center'; c.fillText(lab, ex - Math.cos(ang) * 17 / z, ey - Math.sin(ang) * 17 / z + 4 / z); }
  };
  for (const a of S.animals) if (!a.fly && a.st !== 'down' && isVisible(a.x, a.y)) put(a.x, a.y, '#f4ecd8', Math.round(Math.hypot(a.x - h.x, a.y - h.y)) + 'm');
  for (const r of S.ripples) { if (r.t > 0.9 || isVisible(r.x, r.y)) continue; const hear = r.k === 'bark' || r.k === 'kyon' || r.k === 'monkey' || r.k === 'caw' ? 240 : r.k === 'bark' ? 260 : r.k === 'flee' || r.k === 'charge' ? 150 : r.k === 'flush' ? 200 : r.k === 'step' ? 55 : 40; if (Math.hypot(r.x - h.x, r.y - h.y) > hear) continue; put(r.x, r.y, r.k === 'bark' || r.k === 'flush' ? 'rgba(255,214,140,.9)' : 'rgba(244,236,216,.6)', null); }
}
function drawFog(ox, oy, z) {
  // FOG.mode: dark=暗く塗る / fade=遮る物のすぐ後ろだけ暗く、先へ行くほど消える / desat=色を抜いて霞ませる / mist=白い靄
  const f = fx, N = S.rayN, h = S.h, q = FOG.q, mode0 = S.bino ? 'dark' : FOG.mode;
  // soft=色を弱めに抜き、遮る物の後ろほど濃く、先へ行くほど消す（採用）
  const mode = mode0 === 'soft' ? 'desat' : mode0, fade = mode0 === 'fade' || mode0 === 'soft';
  const col = mode === 'mist' ? '226,229,222' : mode === 'desat' ? '128,128,128' : '8,11,7';
  const A = mode === 'mist' ? 0.5 : mode0 === 'soft' ? 1 : mode === 'desat' ? 1 : FOG.a;
  f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, fog.width, fog.height);
  f.fillStyle = `rgba(${col},${A})`; f.fillRect(0, 0, fog.width, fog.height);
  f.setTransform(DPR * z / q, 0, 0, DPR * z / q, DPR * ox / q, DPR * oy / q);
  const R = S.bino ? 200 : sightRange();
  const grad = () => { const g = f.createRadialGradient(h.x, h.y, 0, h.x, h.y, R); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.72, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); return g; };
  const poly = ext => { f.beginPath(); for (let i = 0; i < N; i++) { const a = i / N * TAU, r = ext ? Math.min(R, S.rays[i] + ext) : S.rays[i]; const x = h.x + Math.cos(a) * r, y = h.y + Math.sin(a) * r; i ? f.lineTo(x, y) : f.moveTo(x, y); } f.closePath(); };
  if (fade) {
    // 見える距離の内側はいったん全部晴らし、遮る物の後ろに 14m の帯だけ戻す（根元ほど濃い）
    f.globalCompositeOperation = 'destination-out'; f.fillStyle = grad(); f.beginPath(); f.arc(h.x, h.y, R, 0, TAU); f.fill();
    f.globalCompositeOperation = 'source-over'; const n = 6, L = mode0 === 'soft' ? 18 : 14;
    for (let k = n; k >= 1; k--) { f.fillStyle = `rgba(${col},${A / n})`; poly(L * k / n); f.fill(); }
  }
  f.globalCompositeOperation = 'destination-out'; f.fillStyle = S.bino ? '#000' : grad(); poly(0); f.fill(); f.globalCompositeOperation = 'source-over';
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.imageSmoothingEnabled = true;
  if (mode === 'desat') { cx.globalCompositeOperation = 'saturation'; cx.drawImage(fog, 0, 0, cv.width, cv.height); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = mode0 === 'soft' ? 0.45 : 0.3; cx.drawImage(fog, 0, 0, cv.width, cv.height); cx.globalAlpha = 1; }
  else cx.drawImage(fog, 0, 0, cv.width, cv.height);
}
function mark(c, x, y, lv, z) {
  const txt = lv === 1 ? '?' : lv === 2 ? '!' : '!!', col = lv === 1 ? '#f2d16b' : lv === 2 ? '#f09a4a' : '#e2533b', r = 11 / z;
  c.fillStyle = 'rgba(20,18,12,.85)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = 2 / z; c.stroke();
  c.fillStyle = col; c.font = `700 ${14 / z}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y + 0.5 / z); c.textBaseline = 'alphabetic';
}
function drawAim(c, z) {
  const a = S.aim.a, v = vitalOf(a), r = aimR(), d = Math.hypot(a.x - S.h.x, a.y - S.h.y), RANGE = AMMOD[G.ammo].range;
  const ok = d <= RANGE && (a.fly || (isVisible(a.x, a.y) && losClear(S.h.x, S.h.y, a.x, a.y, S.prone)));
  c.strokeStyle = ok ? 'rgba(255,245,220,.95)' : 'rgba(170,170,170,.9)'; c.lineWidth = 2 / z;
  if (d > RANGE) c.setLineDash([5 / z, 5 / z]);
  c.beginPath(); c.arc(v.x, v.y, r, 0, TAU); c.stroke(); c.setLineDash([]);
  const L = 8 / z; c.beginPath(); c.moveTo(v.x - r - L, v.y); c.lineTo(v.x - r + L * 0.4, v.y); c.moveTo(v.x + r - L * 0.4, v.y); c.lineTo(v.x + r + L, v.y); c.moveTo(v.x, v.y - r - L); c.lineTo(v.x, v.y - r + L * 0.4); c.moveTo(v.x, v.y + r - L * 0.4); c.lineTo(v.x, v.y + r + L); c.stroke();
  c.strokeStyle = ok ? 'rgba(255,245,220,.3)' : 'rgba(220,90,70,.5)'; c.setLineDash([3 / z, 6 / z]); c.beginPath(); c.moveTo(S.h.x, S.h.y); c.lineTo(v.x, v.y); c.stroke(); c.setLineDash([]);
  c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = '#f4ecd8'; c.font = '600 15px sans-serif'; c.textAlign = 'center'; c.shadowColor = '#000'; c.shadowBlur = 4;
  c.fillText(d > RANGE ? `遠すぎる（${Math.round(d)}m）` : !ok ? '射線が通らない' : `${Math.round(d)}m　輪が小さくなった瞬間に離す`, VW / 2, 132); c.restore();
}

// ---------- 暮らし：日付・お金・猟期・罠・セーブ・拠点 ----------
const SAVE_KEY = 'wild_harvest_save_v1';
let G = null;
// ---------- 銃と弾（GDD §3.1）----------
// range=届く距離(m)、spread=狙いの輪の広がり、noise=発砲音が届く距離(m)
const AMMOD = {
  small: { name: '細粒', full: '細粒散弾', range: 35, spread: 1.3, desc: '鳥用。35mまで。大物は倒れない' },
  large: { name: '大粒', full: '大粒散弾', range: 40, spread: 1.15, desc: '中物と近くの大物に。40mまで（大物は25m以内で急所）' },
  slug: { name: 'スラッグ', full: 'スラッグ弾', range: 60, spread: 1, desc: '大物用の一粒弾。60mまで。鳥は肉が残らない' },
  air: { name: '空気銃弾', full: '空気銃弾', range: 30, spread: 0.9, desc: '音が小さい。鳥と中物に。30mまで。大物は倒れない' },
  rifle: { name: 'ライフル弾', full: 'ライフル弾', range: 150, spread: 0.7, desc: '遠くの大物を正確に。150mまで。近いと取り回しにくい' },
};
const AMMO = Object.fromEntries(Object.entries(AMMOD).map(([k, v]) => [k, v.name]));
const GUNS = {
  air: { name: '空気銃', ammo: ['air'], noise: 70, desc: '発射音が小さく、まわりを驚かせにくい。大物には力不足' },
  shotgun: { name: '散弾銃', ammo: ['slug', 'large', 'small'], noise: 420, desc: '弾を替えて鳥から大物まで。音が大きい' },
  rifle: { name: 'ライフル銃', ammo: ['rifle'], noise: 520, desc: '開けた場所の遠い大物に強い。至近距離と藪は苦手。弾が高い' },
};
function gunOf() { return GUNS[G.gun || 'shotgun']; }
const MARKS = ['片耳の欠けた', '背に白い傷のある', '尾の短い', '鼻先に古傷のある', '首の太い'];
const SHOP = [['slug', 'スラッグ弾', 250, 5, '5発', '猪・鹿などの大物用。60mまで'], ['large', '大粒散弾', 80, 10, '10発', '中物と近くの大物に。40mまで'], ['small', '細粒散弾', 50, 10, '10発', 'キジなどの鳥用。35mまで。大物は倒れない'], ['air', '空気銃弾', 10, 50, '50発', '空気銃用。鳥と中物に。30mまで'], ['rifle', 'ライフル弾', 300, 5, '5発', 'ライフル銃用。150mまで'], ['snare', 'くくり罠', 3000, 1, '1基', '獣道に仕掛ける。猪・鹿'], ['box', '箱罠', 8000, 1, '1基', 'エサで誘う。猪・イノブタ'], ['bait', 'エサ', 500, 1, '1袋', '箱罠を仕掛ける時に使う']];
const DISH = {
  boar: [['f_botan', 'ぼたん鍋', 'warm', 35], ['f_kakuni', '猪の角煮', 'warm', 30], ['f_sanzoku', '猪の山賊焼き', 'focus', 30]],
  deer: [['f_deer_roast', '鹿肉のローストステーキ', 'focus', 30], ['f_deer_tempura', '鹿肉の天ぷら', 'quiet', 25], ['f_deer_katsu', '鹿カツ', 'warm', 30], ['f_deer_tataki', '鹿肉のタタキ', 'focus', 25]],
  pheasant: [['f_pheasant_kushi', 'キジの串焼き', 'quiet', 20], ['f_pheasant_nanban', 'キジの南蛮漬け', 'focus', 20]],
  bear: [['f_bear_nabe', '熊鍋（味噌仕立て）', 'warm', 45], ['f_bear_stew', '熊汁・熊肉の煮込み', 'warm', 40]],
  badger: [['f_badger_suki', '穴熊のすき焼き風煮', 'warm', 30], ['f_badger_kara', '穴熊の唐揚げ', 'focus', 25], ['f_badger_smoke', '穴熊の燻製', 'quiet', 25]],
  dove: [['f_dove_tsukune', 'キジバトのつくね鍋', 'warm', 20], ['f_dove_smoke', 'キジバトの燻製・炙り焼き', 'focus', 20]],
  bird: [['f_sparrow', '小鳥の山椒焼き', 'quiet', 15]]
};
const MEATN = { boar: '猪肉', deer: '鹿肉', pheasant: 'キジ肉', bear: '熊肉', badger: '穴熊肉', dove: 'キジバト', bird: '小鳥' };
const BUFF = { warm: ['防寒', '寒さで体力が減りにくい'], focus: ['集中', '照準の輪が小さい'], quiet: ['気配', '足音が小さい'] };
const PORTION = { boar: 6, deer: 5, pheasant: 1, kyon: 2, bear: 8, badger: 2, dove: 1, starling: 1, sparrow: 1 }; // 1頭（1羽）から取れる人前
const DEX = [['deer', '鹿', 'stag_graze', '尾根・雑木林・林縁。聴覚と嗅覚が鋭い。風向きと足音の管理が最優先。警戒すると甲高い声を上げる。'], ['boar', '猪', 'boar_stand', 'ヌタ場・掘り起こし跡・畑際の藪。風下から近づくか、獣道に罠を仕掛ける。手負いは突進してくる。'], ['inobuta', 'イノブタ', 'inobuta_stand', '里山・畑際・林縁の境目。猪より体が丸く、色が明るい。扱いは猪と同じ。'], ['pheasant', 'キジ', 'pheasant_ground', '草むら・藪・里山の境目。近づくと飛び立ち、羽音で周りの獣も驚く。猟期だけ獲れる。'],
  ['bear', '熊', 'bear_stand', '奥山・沢沿い。爪痕や大きな糞が目印。出会いがしらや手負いは突進してくる、最大級の危険。猟期だけ獲れる。'],
  ['badger', '穴熊', 'badger_stand', '沢沿いの斜面や巣穴のまわり。目は弱いが鼻と耳が鋭い。罠でも獲れる。猟期だけ獲れる。'],
  ['monkey', '猿', 'monkey_stand', '畑際と雑木林の群れ。目が良く、一匹が騒ぐと群れごと逃げる。駆除だけで、料理にはしない。'],
  ['kyon', 'キョン', 'kyon_graze', '藪や林縁。小さな鹿の仲間で、甲高く鳴いて逃げる。駆除だけ。料理は鹿と同じ。'],
  ['crow', 'カラス', 'crow_ground', '畑際と林縁。目が良く、鳴いてまわりに知らせる。駆除だけで、料理にはしない。'],
  ['dove', 'キジバト', 'dove_ground', '木立・林縁・畑まわり。驚かせずに近づく。猟期だけ獲れる。'],
  ['starling', 'ムクドリ', 'flock_starling', '群れで畑や木立に降りる。群れ全体が一度に飛び立つ。猟期だけ獲れる。'],
  ['sparrow', 'スズメ', 'flock_sparrow', '畑際の小さな群れ。小さく素早いので、気配を殺して近づく。猟期だけ獲れる。']];
const yen = n => n.toLocaleString('ja-JP') + '円';
const dStr = g => `${g.date[1]}月${g.date[2]}日`;
const hhmm = m => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
function addDays(g, n) { const t = new Date(Date.UTC(g.date[0], g.date[1] - 1, g.date[2])); t.setUTCDate(t.getUTCDate() + n); g.date = [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; }
function inSeason(g = G) { const [, m, d] = g.date; return (m === 11 && d >= 15) || m === 12 || m === 1 || (m === 2 && d <= 15); }
const canShoot = sp => SEASON[sp] !== 'season' || inSeason();
function addPop(sp, look, home, area) { G.pop.push({ id: G.nid++, sp, look, area: area || 'satoyama', home: [home[0], home[1]], wounded: false, wdays: 0, fer: 0, learned: false, mark: '', name: look === 'inobuta' ? 'イノブタ' : SP[sp].name }); }
function newToday() { G.today = { date: dStr(G), mode: G.mode, ev: [] }; }
function logEv(t) { if (G && G.today) G.today.ev.push(t); }
function dexAdd(a, k) { const key = a.look === 'inobuta' ? 'inobuta' : a.sp; const d = G.dex[key] || (G.dex[key] = { seen: 0, taken: 0 }); d[k]++; }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (_) { } }
function fixSave(g) { if (!g) return g; g.gun = g.gun || 'shotgun'; g.pop = g.pop || []; g.traps = g.traps || []; g.meat = g.meat || {}; g.inv = g.inv || {}; for (const k of ['bear', 'badger', 'dove', 'bird']) if (g.meat[k] == null) g.meat[k] = 0; for (const p of g.pop) p.area = p.area || 'satoyama'; for (const t of g.traps) t.area = t.area || 'satoyama'; if ((g.v || 1) < 2) { const G0 = G; G = g; fillPop(); G = G0; g.v = 2; } for (const k of ['large', 'air', 'rifle']) if (g.inv[k] == null) g.inv[k] = 0; if (!GUNS[g.gun].ammo.includes(g.ammo)) g.ammo = GUNS[g.gun].ammo[0]; return g; }
function loadSave() { try { const v = localStorage.getItem(SAVE_KEY); return v ? fixSave(JSON.parse(v)) : null; } catch (_) { return null; } }
function newGame(mode) {
  G = { v: 2, date: [2026, 11, 15], day: 1, money: 20000, inv: { slug: 5, large: 0, small: 10, air: 0, rifle: 0, snare: 2, box: 0, bait: 0 }, meat: { boar: 0, deer: 0, pheasant: 0, bear: 0, badger: 0, dove: 0, bird: 0 }, hp: 100, buff: null, meal: null, mode, gun: 'shotgun', ammo: 'slug', traps: [], pop: [], log: [], dex: {}, today: null, stipend: false, atBase: false, nid: 1 };
  const H = WD.HOMES;
  addPop('deer', 'stag', H.deer[0]); addPop('deer', 'doe', H.deer[1]); addPop('deer', 'doe', H.deer[2]); addPop('deer', 'doe', H.deer[0]);
  addPop('boar', 'boar', H.boar[0]); addPop('boar', 'inobuta', H.boar[1]);
  addPop('pheasant', 'pheasant', [92, 438]); addPop('pheasant', 'pheasant', [345, 520]);
  fillPop();
  newToday(); save(); $('title').classList.remove('on'); startDay();
  toast(`11月15日、猟期の初日。${mode === 'gun' ? '銃を背負って' : '罠を担いで'}山に入る`, 3.4);
}
// エリアごとの頭数（群れの猿は同じねぐら）。足りない分を、ねぐらの近くに足す
const POPDEF = {
  satoyama: { deer: 4, boar: 2, pheasant: 2, monkey: 5, crow: 3, starling: 1, sparrow: 1, kyon: 2, dove: 2 },
  sawa: { badger: 2, bear: 1, deer: 3, boar: 2, dove: 1 },
  ridge: { deer: 4, monkey: 5, kyon: 2, dove: 2, pheasant: 1, crow: 2 },
  deep: { bear: 2, badger: 1, deer: 3, boar: 2 }
};
function lookFor(sp, area) { return sp === 'deer' ? (rnd() < 0.3 ? 'stag' : 'doe') : sp === 'boar' ? (area === 'satoyama' && rnd() < 0.4 ? 'inobuta' : 'boar') : sp; }
function addOne(area, sp) { const hs = window.makeWorld(area).HOMES[sp] || [[200, 300]]; addPop(sp, lookFor(sp, area), hs[Math.floor(rnd() * hs.length)], area); }
function fillPop() { for (const area in POPDEF) for (const sp in POPDEF[area]) { let n = G.pop.filter(p => (p.area || 'satoyama') === area && p.sp === sp).length; while (n < POPDEF[area][sp]) { addOne(area, sp); n++; } } }
function repop(chance) {
  for (const area in POPDEF) for (const sp in POPDEF[area]) { const n = G.pop.filter(p => (p.area || 'satoyama') === area && p.sp === sp).length; if (n < POPDEF[area][sp] && rnd() < chance) addOne(area, sp); }
}
// ---- 道具ボタン（銃猟は弾の切替、罠猟は罠を置く） ----
function showTool() { const b = $('bTool'); if (!G) return; if (G.mode === 'gun') { b.textContent = `${AMMO[G.ammo]} ${G.inv[G.ammo]}`; b.classList.remove('on'); } else { b.textContent = '罠を置く'; b.classList.add('on'); } }
$('bTool').onclick = () => {
  if (!S || S.over) return;
  if (G.mode === 'gun') {
    const L = gunOf().ammo; if (L.length > 1) G.ammo = L[(L.indexOf(G.ammo) + 1) % L.length];
    whSnd('ammo', { vol: 0.6 }); showTool(); toast(`${AMMOD[G.ammo].full}：${AMMOD[G.ammo].desc}`, 2.4); return;
  }
  placeTrapUI();
};
setInterval(() => { if (G && S && !S.over) showTool(); }, 500);
const closeCard = () => $('card').classList.remove('on');
function placeTrapUI() {
  const h = S.h;
  if (S.prone || S.bino || h.carry) { toast('今は仕掛けられない', 1.6); return; }
  if (Math.hypot(h.x - HUT.x, h.y - HUT.y) < 25) { toast('小屋の近くには置けない', 1.8); return; }
  const t = terrain(h.x, h.y); if (t === 'water') { toast('沢の中には置けない', 1.8); return; }
  if (G.traps.length >= 8) { toast('罠は全体で8基まで', 2); return; }
  if (G.traps.filter(t => (t.area || 'satoyama') === S.area).length >= 4) { toast('このエリアには4基まで（全体で8基まで）', 2); return; }
  if (G.inv.snare + G.inv.box <= 0) { toast('罠を持っていない。小屋で補充する', 2); return; }
  const opts = [];
  if (G.inv.snare > 0) opts.push([`くくり罠（残り${G.inv.snare}）`, () => careUI('snare')]);
  if (G.inv.box > 0) opts.push([`箱罠（残り${G.inv.box}）`, () => careUI('box')]);
  opts.push(['やめる', closeCard]);
  card('', '罠を仕掛ける', '足元に仕掛ける。獣道（足跡の続く線）、ヌタ場、掘り起こし跡の近くほどかかりやすい。<br>かかったかどうかは、翌朝以降に見に来るまで分からない。', opts);
}
function careUI(type) {
  if (type === 'box' && G.inv.bait <= 0) { closeCard(); toast('箱罠にはエサが要る。小屋で補充する', 2.2); return; }
  card('', type === 'snare' ? 'くくり罠' : '箱罠', '偽装は？ 落ち葉や土で丁寧に隠すほど時間はかかるが、見破られにくい。', [['手早く（5分）', () => setTrap(type, false)], ['丁寧に（20分）', () => setTrap(type, true)]]);
}
function setTrap(type, care) {
  closeCard(); G.inv[type]--; if (type === 'box') G.inv.bait--;
  const h = S.h; G.traps.push({ id: G.nid++, area: S.area, type, x: h.x + Math.cos(h.face) * 1.5, y: h.y + Math.sin(h.face) * 1.5, care, caught: null, day: G.day });
  S.min += care ? 20 : 5; h.trapT = 2; hunterNoise(8, 'stalk'); whSnd('trap', { vol: 0.7 }); showTool();
  toast(`${type === 'snare' ? 'くくり罠' : '箱罠'}を${care ? '丁寧に' : '手早く'}仕掛けた`, 2.2);
  logEv(`${type === 'snare' ? 'くくり罠' : '箱罠'}を${TERR[terrain(h.x, h.y)].name}に仕掛けた`);
}
function checkTrap(t) {
  const a = S.animals.find(o => o.trap === t && o.st === 'trapped'), nm = t.type === 'snare' ? 'くくり罠' : '箱罠';
  if (a) {
    card('', `${nm}に${a.name}がかかっている`, a.sp === 'boar' ? '暴れて罠を引きちぎりそうだ。止め刺しは牙に気をつけて。' : 'もがいている。', [['止め刺し', () => { closeCard(); stopKill(a); }], ['逃がす', () => { closeCard(); release(a); }]]);
  } else {
    card('', `${nm}は空だった`, `${t.care ? '丁寧に隠してある。' : '手早く仕掛けた罠だ。'}${G.day > t.day ? '' : 'かかるのは早くても今夜から。'}`, [['回収する', () => { closeCard(); G.traps.splice(G.traps.indexOf(t), 1); G.inv[t.type]++; showTool(); toast(`${nm}を回収した`, 1.8); }], ['そのまま', closeCard]]);
  }
}
function stopKill(a) {
  S.h.trapT = 1.6;
  if (a.sp === 'boar' && rnd() < 0.3 + 0.1 * (a.fer || 0)) { S.h.hp -= 15 * (1 + 0.2 * (a.fer || 0)); S.flash = 0.3; toast('暴れた牙がかすった！ それでも止めを刺した', 2.6); }
  else toast(`${a.name}に止めを刺した。タップして回収`, 2.6);
  kill(a);
}
function release(a) {
  const p = G.pop.find(q => q.id === a.pid); if (p) p.learned = true;
  if (a.trap) a.trap.caught = null; S.animals.splice(S.animals.indexOf(a), 1);
  toast(`${a.name}を逃がした。罠を覚えたかもしれない`, 2.4); logEv(`罠にかかった${a.name}を逃がした`);
}
// ---- 小屋 ----
function enterBase() {
  if (!S || S.over) return; S.over = true; whSnd('door', { vol: 0.7 }); closeMap(); if (stick) stickEnd(); $('bHut').classList.remove('show');
  const h = S.h, msg = [];
  if (h.carry) {
    const a = h.carry, k = MEATK[a.sp], fk = freshK(a), full = PORTION[a.sp], n = Math.max(1, Math.round(full * fk));
    G.meat[k] += n;
    msg.push(`${a.name}を解体し、${MEATN[k]}${n}人前を取った${fk < 1 ? `（内臓を出さずに${Math.round(a.age)}分。肉が傷んで${full - n}人前ぶん減った）` : a.dressed ? '（現場で処理したので満量）' : ''}`);
    logEv(`${a.name}を${S.byTruck ? '軽トラで' : ''}持ち帰った${fk < 1 ? `。肉が傷んで${n}人前に減った` : ''}`); h.carry = null;
  }
  for (const sp in S.bag || {}) { const n = S.bag[sp]; if (!n) continue; G.meat[MEATK[sp]] += n * PORTION[sp]; msg.push(`${SP[sp].name.replace('の群れ', '')}${n}羽を処理した`); logEv(`${SP[sp].name.replace('の群れ', '')}${n}羽を持ち帰った`); }
  for (const t of G.traps) { if (t.caught) continue; const ar = t.area || 'satoyama', tw = window.makeWorld(ar), pr = ar === S.area ? S.prints : (S.cache[ar] ? S.cache[ar].prints : []); const ev = { n: 0, sp: {} }; for (const p of pr) if (SP[p.sp].cls !== 'bird' && Math.hypot(p.x - t.x, p.y - t.y) < 5) { ev.n++; ev.sp[p.sp] = (ev.sp[p.sp] || 0) + 1; } ev.near = tw.WALLOWS.some(([x, y]) => Math.hypot(x - t.x, y - t.y) < 14) || tw.SIGNS.some(s2 => Math.hypot(s2.x - t.x, s2.y - t.y) < 12); t.ev = ev; }
  G.hp = Math.max(1, Math.round(h.hp));
  logEv(`${hhmm(S.min)}に小屋へ帰った。歩いた距離${Math.round(S.walked)}m・撃った弾${S.shots}発`);
  if (!G.log.length || G.log[0] !== G.today) G.log.unshift(G.today); G.log = G.log.slice(0, 60);
  G.atBase = true; save(); showBase(msg);
}
let baseMsg = [], baseT = 'cook';
function showBase(msg) {
  const [, m, d] = G.date; $('baseImg').src = G.snow ? 'assets/base-winter.jpg' : 'assets/base-dusk.jpg';
  baseMsg = msg || []; $('base').classList.add('on'); baseTab(baseMsg.length ? 'cook' : baseT);
}
function baseTab(t) {
  baseT = t; for (const b of document.querySelectorAll('#tabs button')) b.classList.toggle('on', b.dataset.t === t);
  $('baseH').textContent = `小屋 ― ${dStr(G)}の夜`;
  $('baseStat').textContent = `所持金 ${yen(G.money)}・体力 ${G.hp}・${inSeason() ? '猟期中' : '猟期外（駆除のみ）'}`;
  $('baseBody').innerHTML = RENDER[t](); $('baseBody').scrollTop = 0;
}
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RENDER = {
  cook() {
    let o = baseMsg.map(m => `<p class="note">${esc(m)}</p>`).join('');
    o += `<p class="meat">${Object.keys(MEATN).map(k => `${MEATN[k]} ${G.meat[k]}`).join('・')}</p>`;
    if (G.meal) o += `<p class="note">今夜は${esc(G.meal.name)}を食べた。明日は「${BUFF[G.meal.buff][0]}」（${BUFF[G.meal.buff][1]}）</p>`;
    let any = false;
    for (const k in DISH) { if (G.meat[k] <= 0) continue; for (const [img, nm, bf, hp] of DISH[k]) { any = true; o += `<div class="dish"><img src="assets/${img}.jpg" alt=""><div><b>${nm}</b><span>${MEATN[k]}1人前・体力+${hp}<br>明日「${BUFF[bf][0]}」${BUFF[bf][1]}</span><button class="btn on" data-a="cook" data-k="${k}" data-n="${nm}" ${G.meal ? 'disabled' : ''}>作る</button></div></div>`; } }
    if (!any && !G.meal) o += '<p class="fine">肉がない。今夜は握り飯で済ませる。山で獲ってこよう。</p>';
    return o;
  },
  shop() {
    let o = `<p class="meat">所持金 ${yen(G.money)}　活動した日の朝に6,000円が支給される</p>`;
    for (const [k, nm, pr, n, unit, desc] of SHOP) o += `<div class="row2"><div><b>${nm}</b>（${unit} ${yen(pr * n)}）<span>${desc}・手持ち ${G.inv[k]}</span></div><button class="btn on" data-a="buy" data-k="${k}" ${G.money < pr * n ? 'disabled' : ''}>買う</button></div>`;
    return o;
  },
  log() {
    let o = '<div class="nb">';
    if (!G.log.length) o += '<p>まだ何も書いていない。</p>';
    for (const e of G.log) o += `<h4>${esc(e.date)}（${e.mode === 'gun' ? '銃猟' : '罠猟'}）</h4><ul>${e.ev.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    return o + '</div>';
  },
  dex() {
    let o = '';
    for (const [k, nm, img, desc] of DEX) { const d = G.dex[k]; o += d ? `<div class="dex"><img src="assets/${img}.webp" alt=""><div><b>${nm}</b><span>見た ${d.seen}・獲った ${d.taken}</span><span>${desc}</span></div></div>` : `<div class="dex dim"><div class="q">？</div><div><b>？？？</b><span>まだ出会っていない</span></div></div>`; }
    const w = G.pop.filter(p => p.wounded);
    if (w.length) o += `<p class="note">山に残る手負い：${w.map(p => esc(p.mark + p.name)).join('、')}。日ごとに弱るが気が荒くなり、人を警戒するようになる。</p>`;
    return o;
  },
  sleep() {
    const next = inSeason() ? '2月16日（猟期の終わり）' : '11月15日（猟期の始まり）';
    const gunRow = G.mode === 'gun' ? `<p>持って行く銃</p><div class="row">${Object.entries(GUNS).map(([k, g]) => `<button class="btn ${(G.gun || 'shotgun') === k ? 'on' : ''}" data-a="gun" data-k="${k}">${g.name}</button>`).join('')}</div><p class="fine">${gunOf().desc}。弾：${gunOf().ammo.map(x => `${AMMOD[x].full} ${G.inv[x]}発`).join('・')}</p>` : '';
    return `<p>明日の猟法</p><div class="row"><button class="btn ${G.mode === 'gun' ? 'on' : ''}" data-a="mode" data-k="gun">銃猟</button><button class="btn ${G.mode === 'trap' ? 'on' : ''}" data-a="mode" data-k="trap">罠猟</button></div>${gunRow}
      <p class="fine">山に仕掛けた罠：${G.traps.length}基（このエリアは4基まで）</p>
      <p>効果音</p><div class="row"><button class="btn ${WHS.on ? 'on' : ''}" data-a="snd" data-k="on">あり</button><button class="btn ${WHS.on ? '' : 'on'}" data-a="snd" data-k="off">なし</button></div>
      <button class="btn on wide" data-a="sleep">寝る（翌朝へ）</button>
      <button class="btn wide" data-a="rest" ${G.traps.length ? 'disabled' : ''}>次の節目まで休む（→${next}）</button>
      <p class="fine">${G.traps.length ? '罠を全部回収すると、休むを選べる。' : '休んでいる間は活動費は出ない。手負いの獣は弱りきり、山の獣は増える。'}</p>
      <button class="btn wide" data-a="title">タイトルへ</button>`;
  }
};
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) baseTab(b.dataset.t); };
$('baseBody').onclick = e => {
  const b = e.target.closest('button[data-a]'); if (!b || b.disabled) return; const k = b.dataset.k;
  if (b.dataset.a === 'cook') { const d = DISH[k].find(x => x[1] === b.dataset.n); G.meat[k]--; whSnd('pot', { vol: 0.7 }); G.meal = { name: d[1], buff: d[2], hp: d[3] }; logEv(`夕食は${d[1]}`); baseMsg = []; save(); baseTab('cook'); }
  if (b.dataset.a === 'buy') { const it = SHOP.find(x => x[0] === k); G.money -= it[2] * it[3]; whSnd('coins', { vol: 0.7 }); G.inv[k] += it[3]; logEv(`${it[1]}を${it[4]}買った`); save(); baseTab('shop'); }
  if (b.dataset.a === 'snd') { whSetSound(k === 'on'); baseTab('sleep'); }
  if (b.dataset.a === 'mode') { G.mode = k; G.today.mode = k; save(); baseTab('sleep'); }
  if (b.dataset.a === 'gun') { G.gun = k; G.ammo = GUNS[k].ammo.find(x => G.inv[x] > 0) || GUNS[k].ammo[0]; save(); baseTab('sleep'); }
  if (b.dataset.a === 'sleep') sleep();
  if (b.dataset.a === 'rest') restUntil();
  if (b.dataset.a === 'title') toTitle();
};
// 雪：12月20日〜2月の夜に時々降り、3〜5日積もってから解けかけになり、消える
function snowSeason(g) { const [, m, d] = g.date; return (m === 12 && d >= 20) || m === 1 || m === 2; }
function snowNight() {
  if (!G.snow) G.snow = 0;
  if (snowSeason(G) && rnd() < (G.snow ? 0.1 : 0.22)) { const first = !G.snow; G.snow = 2; G.snowLeft = 3 + Math.floor(rnd() * 3); G.fresh = true; logEv('夜のうちに雪が積もった'); return first ? '<b>夜のうちに雪が積もった</b>。足跡がよく残る。' : '<b>雪が降り足した</b>。'; }
  G.fresh = false;
  if (G.snow) { G.snowLeft--; if (G.snowLeft <= 0) { G.snow = 0; return '雪はすっかり解けた。'; } if (G.snowLeft === 1 || !snowSeason(G)) { G.snow = 1; return '雪が解けかけている。'; } }
  return '';
}
function sleep() {
  for (const t of G.traps) {
    if (t.caught) continue;
    const ev = t.ev || { n: 0, sp: {} };
    const p = Math.min(0.75, 0.1 + Math.min(0.35, ev.n * 0.05) + (ev.near ? 0.15 : 0) + (t.care ? 0.12 : 0) + (t.type === 'box' ? 0.2 : 0));
    if (rnd() < p) {
      const ar = t.area || 'satoyama', allow = (t.type === 'snare' ? ['deer', 'boar', 'kyon', 'badger'] : ['boar', 'badger']).filter(sp => G.pop.some(q => (q.area || 'satoyama') === ar && q.sp === sp));
      if (!allow.length) { t.ev = null; continue; }
      let sp = allow.slice().sort((x, y) => (ev.sp[y] || 0) - (ev.sp[x] || 0))[0]; if (!ev.n) sp = allow[Math.floor(rnd() * allow.length)];
      const busy = new Set(G.traps.filter(o => o.caught).map(o => o.caught.pid));
      const c = G.pop.filter(q => q.sp === sp && (q.area || 'satoyama') === ar && !busy.has(q.id) && !(q.learned && rnd() < 0.6));
      if (c.length) { const q = c[Math.floor(rnd() * c.length)]; t.caught = { pid: q.id, sp: q.sp, look: q.look, name: (q.mark || '') + q.name }; }
    }
    t.ev = null;
  }
  for (const p of [...G.pop]) if (p.wounded) { p.wdays++; p.fer++; p.learned = true; if (p.wdays >= 4) { G.pop.splice(G.pop.indexOf(p), 1); logEv(`${p.mark}${p.name}は、もう山で見かけなくなった`); } }
  repop(0.35);
  G.hp = Math.min(100, G.hp + 40 + (G.meal ? G.meal.hp : 0)); G.buff = G.meal ? G.meal.buff : null; G.meal = null;
  addDays(G, 1); G.day++; G.stipend = false; G.atBase = false; newToday();
  const snowMsg = snowNight(); 
  $('base').classList.remove('on'); startDay();
  const sw = inSeason() !== inSeason({ date: (() => { const g = { date: G.date.slice() }; addDays(g, -1); return g.date; })() });
  toast(`${dStr(G)}の朝。${snowMsg}${sw ? (inSeason() ? '<b>猟期が始まった</b>。' : '<b>猟期が終わった</b>。キジは撃てない。') : ''}${G.buff ? `「${BUFF[G.buff][0]}」が効いている` : ''}`, 3.4);
}
function restUntil() {
  const [y, m] = G.date, tgt = inSeason() ? [m >= 11 ? y + 1 : y, 2, 16] : [m >= 11 ? y + 1 : y, 11, 15];
  const n = Math.round((Date.UTC(tgt[0], tgt[1] - 1, tgt[2]) - Date.UTC(G.date[0], G.date[1] - 1, G.date[2])) / 864e5);
  for (const p of [...G.pop]) if (p.wounded) { G.pop.splice(G.pop.indexOf(p), 1); }
  for (let i = 0; i < 6; i++) repop(1);
  logEv(`${tgt[1]}月${tgt[2]}日まで、山に入らず休んだ`);
  G.hp = 100; addDays(G, n - 1); G.day += n - 1; sleep();
}
// ---- タイトル ----
function showTitle() { $('title').classList.add('on'); $('tBtns').style.display = ''; $('tCont').style.display = loadSave() ? '' : 'none'; }
function toTitle() { closeCard(); $('base').classList.remove('on'); S = null; G = null; showTitle(); }
function continueGame() { closeCard(); G = loadSave(); if (!G) { toTitle(); return; } $('title').classList.remove('on'); if (G.atBase) { S = null; showBase(['つづきから再開した']); } else { if (!G.today) newToday(); startDay(); toast(`${dStr(G)}の朝から再開`, 2.4); } }
function chooseMode() { card('', '猟法を選ぶ', '<b>銃猟</b>：忍び寄って撃つ。スラッグ弾で大物、細粒散弾で鳥。<br><b>罠猟</b>：獣道に罠を仕掛け、翌朝から見回る。<br>小屋でいつでも切り替えられる。', [['銃猟', () => begin('gun')], ['罠猟', () => begin('trap')]]); }
function begin(mode) { closeCard(); $('title').classList.remove('on'); newGame(mode); }
$('tCont').onclick = continueGame;
$('tHelp').onclick = () => { $('help').style.display = 'flex'; };
$('tNew').onclick = () => {
  if (!loadSave()) { chooseMode(); return; }
  card('', 'はじめから', 'セーブがあります。はじめからにすると、今までの記録は消えます。', [['はじめから', () =>
    card('', '本当に消しますか？', `${esc(dStr(loadSave()))}まで続けた狩猟日誌も消えます。`, [['消す', () =>
      card('', '最後の確認です', '元には戻せません。', [['消してはじめる', () => { try { localStorage.removeItem(SAVE_KEY); } catch (_) { } chooseMode(); }], ['やめる', closeCard]])], ['やめる', closeCard]])], ['やめる', closeCard]]);
};
$('bHut').onclick = () => { if (S && !S.over) card('', '小屋に入る', '今日の猟を終えて小屋に入る。夜は料理・補充・日誌の時間。ここでセーブされる。', [['入る', () => { closeCard(); enterBase(); }], ['まだ山にいる', closeCard]]); };

// ---------- 開始とループ ----------
let last = performance.now(), isReady = false;
function ready() {
  $('loadTxt').textContent = '山を描いています…';
  setTimeout(() => {
    buildTerrain(); buildLowGround(); buildPaths(); buildShade(); buildMap();
    isReady = true; $('loading').style.display = 'none'; showTitle();
  }, 30);
}
setInterval(() => document.body.classList.toggle('menu', $('title').classList.contains('on') || $('base').classList.contains('on')), 150);
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (isReady && S) { if (S.started && !S.over && !S.mapOpen && !$('card').classList.contains('on')) update(dt); else castRays(); draw(); }
  requestAnimationFrame(frame);
}
resize();
window.__WH = { baseTab, changeArea, setWorld, spawnAnimals, get WD() { return WD; }, snowNight, drawHunter, hunterPose, road: () => ROAD, callTruck, freshK, startDress, carryUp, pickUp, buildRoad, roadCellNear, FOG, resize, kill: a => kill(a), wound: a => wound(a), get S() { return S; }, get G() { return G; }, newGame, sleep, enterBase, startDay, save, loadSave, update, draw, fire, tap, castRays, isVisible, toWorld, SP, downAt, upAt, get ready() { return isReady; } };
requestAnimationFrame(frame);
})();
