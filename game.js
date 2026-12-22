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
// 北海道編かどうか（G.cart）と、小屋のあるエリア
const isHK = () => !!(G && G.cart === 'hk');
const isSK = () => !!(G && G.cart === 'sk');
const isMT = () => !!(G && G.cart === 'mt'), cold = () => isHK() || isMT();
const isPT = () => !!(G && G.cart === 'pt');
const isMN = () => !!(G && G.cart === 'mn'), camp2 = () => isMT() || isPT() || isMN();
const homeArea = () => isMN() ? 'mn_camp' : isPT() ? 'pt_camp' : isMT() ? 'mt_road' : isHK() ? 'pasture' : isSK() ? 'sk_stream' : 'satoyama';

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
// 北海道編の絵（assets/hk/）。北海道編を選んだ時に初めて読む
const HK_SPR = [...['ezstag', 'ezdoe'].flatMap(a => ['graze', 'alert', 'walkA', 'walkB', 'run', 'rest', 'dead'].map(p => a + '_' + p)),
  ...['higuma', 'hare', 'fox', 'tanuki', 'raccoon'].flatMap(a => ['stand', 'walkA', 'walkB', 'run', 'rest', 'dead'].map(p => a + '_' + p)),
  'mallard_swim', 'mallard_ground', 'mallard_flyA', 'mallard_flyB', 'mallard_dead', 'risu_sit', 'risu_run', 'risu_branch', 'owl_perch', 'owl_fly', 'swan_swim', 'swan_fly', 'eagle_perch', 'eagle_fly',
  'tr_ezoshika', 'tr_higuma', 'tr_hare', 'tr_fox', 'tr_tanuki', 'tr_raccoon', 'tr_mallard', 'blood_snow', 'deerbed', 'sledtrail', 'snowshoe', 'bark_strip',
  'ezomatsu', 'todomatsu', 'shirakaba', 'karamatsu', 'yachihannoki', 'yoshi', 'sasa_snow', 'rock_snowcap', 'rock_ice',
  'haybale', 'fence', 'log_snow', 'snowdrift', 'iceslab', 'hut_hk', 'truck_hk_empty', 'truck_hk_deer', 'truck_hk_bear', 'sled_empty', 'sled_deer', 'sled_bear', 'sled_small'];
// 地形の名前 → 地面の絵
const TEXN = { pasture: 'hk_pasture', powder: 'hk_powder', crust: 'hk_crust', ice: 'hk_ice', marsh: 'hk_wetland2', gorge: 'hk_gorge', conif: 'hk_conifer', owater: 'hk_water' };
// 四国編の絵（assets/sk/）
const SK_SPR = [...['dog'].flatMap(a => ['stand', 'walkA', 'walkB', 'run', 'rest', 'bay'].map(p => a + '_' + p)), ...['stand', 'walkA', 'walkB', 'run', 'root', 'rest', 'dead'].map(p => 'oboar_' + p), ...['stand', 'walkA', 'walkB', 'run', 'root', 'dead'].map(p => 'yboar_' + p),
  ...['stand', 'walkA', 'walkB', 'run', 'rest', 'dead'].map(p => 'nousagi_' + p), 'yamadori_ground', 'yamadori_flyA', 'yamadori_flyB', 'yamadori_dead', 'kawasemi_perch', 'kawasemi_fly',
  'mikan_a', 'mikan_b', 'mikan_drop', 'stump', 'susuki_g', 'susuki_o', 'fern_g', 'fern_d', 'stonewall', 'wallbroken', 'guardrail', 'meshfence', 'rindogate', 'basket', 'firewood', 'dogcage', 'seoiko', 'wanatag', 'dig', 'rublog', 'nutaba', 'tr_nousagi'];
Object.assign(TEXN, { redclay: 'sk_clay', fern: 'sk_fern', skcedar: 'sk_cedar', nuta: 'sk_mud', kawara: 'sk_kawara', clearw: 'sk_water' });
Object.assign(TEXN, { mtsnow: 'mt_snow', mtcrust: 'mt_crust', mtrock: 'mt_rocks', mtwater: 'mt_water', seppi: 'mt_snow', ptgrav: 'pt_gravel', ptcoi: 'pt_coiron', ptcob: 'pt_cobble', ptred: 'pt_red', ptwat: 'pt_water', mnst: 'mn_steppe', mnsc: 'mn_scree', mnla: 'mn_larch', mnyd: 'mn_yard' });
// マタギ編の絵（assets/mt/ と、共通で使う北海道・四国の絵の一部）
const MT_SPR = [...['stand', 'walkA', 'walkB', 'run', 'track', 'bay', 'rest', 'hurt'].map(p => 'riki_' + p), ...['stand', 'walkA', 'walkB', 'run', 'rest'].map(p => 'kamoshika_' + p), ...['stand', 'walkA', 'walkB', 'run', 'rest', 'dead'].map(p => 'ten_' + p), 'buna_a', 'buna_b', 'den', 'clawlog', 'teiboku_a', 'teiboku_b', 'seppi', 'yukidou', 'yuki_a', 'yuki_b', 'yuki_c', 'edayama', 'hut_mt', 'hokora', 'hiki_bear', 'depot', 'kumadana', 'tr_kuma', 'tr_kamoshika', 'tr_ten', 'tr_kanjiki', 'mw_front', 'mw_side', 'mw_back', ...['mf', 'ms', 'mb'].flatMap(f => ['stand', 'aim', 'pull', 'dig', 'pray', 'stalk', 'track'].map(p => f + '_' + p))];
// パタゴニア編の絵（assets/pt/）
const PT_SPR = ['cairn', 'cala_a', 'cala_b', 'cala_c', 'cala_cut', 'camp_crate', 'camp_fire', 'camp_hut', 'camp_rack', 'camp_rail', 'camp_rock', 'cliff', 'coiron', 'deadlog', 'g_roll', 'gdung', 'grayrock', 'guanaco_alert', 'guanaco_dead', 'guanaco_graze', 'guanaco_rest', 'guanaco_run', 'guanaco_stand', 'guanaco_walkA', 'guanaco_walkB', 'horse_graze', 'horse_lstand', 'horse_lwalkA', 'horse_lwalkB', 'horse_spook', 'horse_stand', 'horse_walkA', 'horse_walkB', 'lenga_a', 'lenga_b', 'p_hurt', 'p_mate', 'p_track', 'pb_aim', 'pb_carry', 'pb_cut', 'pb_lead', 'pb_stalk', 'pb_stepA', 'pb_stepB', 'pboar_charge', 'pboar_dead', 'pboar_rest', 'pboar_root', 'pboar_run', 'pboar_stand', 'pboar_walkA', 'pboar_walkB', 'pbr_stalk', 'pbr_stepA', 'pbr_stepB', 'pdig', 'pf_aim', 'pf_carry', 'pf_cut', 'pf_lead', 'pf_stalk', 'pf_stand', 'pf_stepA', 'pf_stepB', 'pfr_stalk', 'pfr_stepA', 'pfr_stepB', 'phare_dead', 'phare_stand', 'phare_walkA', 'phare_walkB', 'ps_aim', 'ps_carry', 'ps_cut', 'ps_lead', 'ps_stalk', 'ps_stand0', 'ps_stepA', 'ps_stepB', 'pw_pb', 'pw_pbr', 'pw_pf', 'pw_pfr', 'pw_ps', 'quail_dead', 'quail_flyA', 'quail_flyB', 'quail_ground', 'rb_point', 'rb_stand', 'rb_walk', 'redrock_a', 'redrock_b', 'rf_point', 'rf_stand', 'rf_walk', 'rhind_alert', 'rhind_dead', 'rhind_graze', 'rhind_rest', 'rhind_run', 'rhind_stand', 'rhind_walkA', 'rhind_walkB', 'rs_point', 'rs_stand', 'rs_walk', 'rstag_alert', 'rstag_dead', 'rstag_graze', 'rstag_rest', 'rstag_run', 'rstag_stand', 'rstag_walkA', 'rstag_walkB', 'rub', 'tarp', 'tr_guanaco', 'tr_horse', 'tr_pboar', 'tr_phare', 'tr_rdeer'];
let ptLoaded = false;
function loadPT(done) {
  if (ptLoaded) { done(); return; }
  const list = [...PT_SPR.map(n => ['s', n, 'pt/' + n + '.webp']), ['s', 'tr_phare', 'sk/tr_nousagi.webp'], ...['gravel', 'coiron', 'cobble', 'red', 'water', 'dirt'].map(n => ['t', 'pt_' + n, 'pt/t_pt_' + n + '.jpg'])]; let k = 0;
  $('title').classList.add('on'); $('tBtns').style.display = 'none'; $('loading').style.display = ''; $('loadBar').style.width = '0%'; $('loadTxt').textContent = '風の草原の絵を読み込んでいます…';
  const one = () => { k++; $('loadBar').style.width = (k / list.length * 100) + '%'; if (k === list.length) { ptLoaded = true; $('loading').style.display = 'none'; done(); } };
  for (const [ty, n, u] of list) { const im = new Image(); im.onload = one; im.onerror = one; im.src = window.PTPACK && PTPACK[u] || 'assets/' + u; (ty === 's' ? SPR : TEX)[n] = im; }
}
// モンゴル編の絵（assets/mn/）
const MN_SPR = ['aewe_alert', 'aewe_dead', 'aewe_graze', 'aewe_rest', 'aewe_run', 'aewe_stand', 'aewe_walkA', 'aewe_walkB', 'aram_alert', 'aram_dead', 'aram_graze', 'aram_rest', 'aram_run', 'aram_stand', 'aram_walkA', 'aram_walkB', 'marmot_hole', 'marmot_run', 'marmot_stand', 'marmot_up', 'marmot_walk', 'mbed', 'mbent', 'mbirch_a', 'mbirch_b', 'mbones', 'mburrow', 'mbush', 'mcart', 'mdung', 'me_claw', 'me_dive', 'me_down', 'me_glide', 'me_hold', 'me_hood', 'me_sit', 'me_up', 'mf_carry', 'mf_kneel', 'mf_prone', 'mf_stalk', 'mf_stand', 'mf_track', 'mf_walkA', 'mf_walkB', 'mfire', 'mfox_dead', 'mfox_run', 'mfox_stand', 'mfox_walkA', 'mfox_walkB', 'mger', 'mger2', 'mgrass_a', 'mgrass_b', 'mh_graze', 'mh_load', 'mh_pack', 'mh_rear', 'mh_runA', 'mh_runB', 'mh_stand', 'mh_walkA', 'mh_walkB', 'mhitch', 'mlarch_a', 'mlarch_b', 'mlog', 'movoo', 'mpen', 'mperch', 'mr_bowL', 'mr_bowR', 'mr_call', 'mr_cast', 'mr_fist', 'mr_legs', 'mr_nock', 'mr_rein', 'mrack', 'mrock_a', 'mrock_b', 'mrock_c', 'mstump', 'tr_argali', 'tr_mfox', 'tr_mhorse', 'tr_wolf', 'wolf_dead', 'wolf_howl', 'wolf_leap', 'wolf_run', 'wolf_stalk', 'wolf_stand', 'wolf_walkA', 'wolf_walkB'];
let mnLoaded = false;
function loadMN(done) {
  if (mnLoaded) { done(); return; }
  const list = [...MN_SPR.map(n => ['s', n, 'mn/' + n + '.webp']), ...['stand', 'walkA', 'walkB', 'dead'].map(p => ['s', 'phare_' + p, 'pt/phare_' + p + '.webp']), ['s', 'tr_phare', 'sk/tr_nousagi.webp'], ...['steppe', 'scree', 'larch', 'yard'].map(n => ['t', 'mn_' + n, 'mn/t_mn_' + n + '.jpg'])]; let k = 0;
  $('title').classList.add('on'); $('tBtns').style.display = 'none'; $('loading').style.display = ''; $('loadBar').style.width = '0%'; $('loadTxt').textContent = '大草原の絵を読み込んでいます…';
  const one = () => { k++; $('loadBar').style.width = (k / list.length * 100) + '%'; if (k === list.length) { mnLoaded = true; $('loading').style.display = 'none'; done(); } };
  for (const [ty, n, u] of list) { const im = new Image(); im.onload = one; im.onerror = one; im.src = window.MNPACK && MNPACK[u] || window.PTPACK && PTPACK[u] || 'assets/' + u; (ty === 's' ? SPR : TEX)[n] = im; }
}
let mtLoaded = false;
function loadMT(done) {
  if (mtLoaded) { done(); return; }
  const list = [...MT_SPR.map(n => ['s', n, 'mt/' + n + '.webp']), ...['hare_stand', 'hare_walkA', 'hare_walkB', 'hare_run', 'hare_rest', 'hare_dead', 'tr_hare', 'blood_snow', 'rock_snowcap', 'rock_ice', 'log_snow', 'truck_hk_empty'].map(n => ['s', n, 'hk/' + n + '.webp']), ...['yamadori_ground', 'yamadori_flyA', 'yamadori_flyB', 'yamadori_dead'].map(n => ['s', n, 'sk/' + n + '.webp']), ...['mt_snow', 'mt_crust', 'mt_rocks', 'mt_water', 'mt_debris'].map(n => ['t', n, 'mt/t_' + n + '.jpg'])]; let k = 0;
  $('title').classList.add('on'); $('tBtns').style.display = 'none'; $('loading').style.display = ''; $('loadBar').style.width = '0%'; $('loadTxt').textContent = '雪山の絵を読み込んでいます…';
  const one = () => { k++; $('loadBar').style.width = (k / list.length * 100) + '%'; if (k === list.length) { mtLoaded = true; $('loading').style.display = 'none'; done(); } };
  for (const [ty, n, u] of list) { const im = new Image(); im.onload = one; im.onerror = one; im.src = window.MTPACK && MTPACK[u] || 'assets/' + u; (ty === 's' ? SPR : TEX)[n] = im; }
}
let hkLoaded = false, skLoaded = false;
function loadSK(done) {
  if (skLoaded) { done(); return; }
  const list = [...SK_SPR.map(n => ['s', n]), ...['sk_clay', 'sk_fern', 'sk_cedar', 'sk_mud', 'sk_kawara', 'sk_water'].map(n => ['t', n])]; let k = 0;
  $('title').classList.add('on'); $('tBtns').style.display = 'none'; $('loading').style.display = ''; $('loadBar').style.width = '0%'; $('loadTxt').textContent = '四国の絵を読み込んでいます…';
  const one = () => { k++; $('loadBar').style.width = (k / list.length * 100) + '%'; if (k === list.length) { skLoaded = true; $('loading').style.display = 'none'; done(); } };
  for (const [ty, n] of list) { const im = new Image(); im.onload = one; im.onerror = one; im.src = ty === 's' ? 'assets/sk/' + n + '.webp' : 'assets/sk/t_' + n + '.jpg'; (ty === 's' ? SPR : TEX)[n] = im; }
}
function loadHK(done) {
  if (hkLoaded) { done(); return; }
  const list = [...HK_SPR.map(n => ['s', n]), ...Object.values(TEXN).filter(n => n.startsWith('hk_')).map(n => ['t', n])]; let k = 0;
  $('title').classList.add('on'); $('tBtns').style.display = 'none'; $('loading').style.display = ''; $('loadBar').style.width = '0%'; $('loadTxt').textContent = '北海道の絵を読み込んでいます…';
  const one = () => { k++; $('loadBar').style.width = (k / list.length * 100) + '%'; if (k === list.length) { hkLoaded = true; $('loading').style.display = 'none'; done(); } };
  for (const [ty, n] of list) { const im = new Image(); im.onload = one; im.onerror = one; im.src = ty === 's' ? 'assets/hk/' + n + '.webp' : 'assets/hk/t_' + n + '.jpg'; (ty === 's' ? SPR : TEX)[n] = im; }
}

// ---------- 地面：区画ごとに模様で描いて取っておく ----------
let TG = 2, GWd = W.w * TG, GHt = W.h * TG; // 地形の格子（1m に 2 マス）
const TID = { leaf: 0, grass: 1, cedar: 2, meadow: 3, field: 4, path: 5, mud: 6, water: 7, gravel: 8, ridge: 9, fir: 10, moss: 11, pasture: 12, powder: 13, crust: 14, ice: 15, marsh: 16, gorge: 17, conif: 18, owater: 19, redclay: 20, fern: 21, skcedar: 22, nuta: 23, kawara: 24, clearw: 25, mtsnow: 26, mtcrust: 27, mtrock: 28, mtwater: 29, seppi: 30, ptgrav: 31, ptcoi: 32, ptcob: 33, ptred: 34, ptwat: 35, mnst: 36, mnsc: 37, mnla: 38, mnyd: 39 },
  TORDER = ['leaf', 'moss', 'grass', 'cedar', 'fir', 'meadow', 'field', 'ridge', 'gravel', 'crust', 'powder', 'conif', 'pasture', 'marsh', 'gorge', 'redclay', 'fern', 'skcedar', 'kawara', 'nuta', 'ptgrav', 'ptcoi', 'ptred', 'ptcob', 'mnst', 'mnla', 'mnsc', 'mnyd', 'mtsnow', 'seppi', 'mtcrust', 'mtrock', 'path', 'mud', 'water', 'ice', 'owater', 'clearw', 'mtwater', 'ptwat'];
const TSIZE = { moss: 6, fir: 6, snow: 6, snowpatch: 6, gravel: 4, ridge: 6, leaf: 5, grass: 5, cedar: 6, meadow: 5, field: 6, path: 4, mud: 6, water: 4, pasture: 12, powder: 14, crust: 14, ice: 10, marsh: 15, gorge: 9, conif: 16, owater: 10, redclay: 13, fern: 15, skcedar: 14, nuta: 12, kawara: 10, clearw: 11, mtsnow: 18, mtcrust: 17, mtrock: 13, mtwater: 12, seppi: 18, ptgrav: 15, ptcoi: 23, ptcob: 11, ptred: 15, ptwat: 13, mnst: 17, mnsc: 12, mnla: 11, mnyd: 14 };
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
  const fields = {}, present = new Uint8Array(64); for (let k = 0; k < tgrid.length; k++) present[tgrid[k]] = 1;
  for (const t of TORDER) {
    if (t === WD.BASE) continue; const id = TID[t]; if (!present[id]) continue; // そのエリアに無い地形は飛ばす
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
    melt[k] = WD.hk || WD.sk || WD.pt || t === TID.water || t === TID.owater ? 0 : n - 0.52 + TH;
    road[k] = t === TID.path ? n - 0.30 + TH : 0;
  }
  if (!WD.hk && !WD.sk && !WD.pt) fields['~melt'] = melt; if (!WD.sk && !WD.pt) fields['~road'] = road;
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
  if (!G || G.snow !== 2 || WD.hk || t === 'water' || t === 'path' || t[0] === '~') return t;
  return 'snow';
}
function tileArea(c, t, x0, y0, x1, y1) {
  t = snowTex(t); const im = TEX[t === 'fir' ? 'cedar' : TEXN[t] || t]; if (!im || !im.width) return; const T = TSIZE[t] || 5;
  for (let y = Math.floor(y0 / T) * T; y < y1; y += T) for (let x = Math.floor(x0 / T) * T; x < x1; x += T) c.drawImage(im, x, y, T + 0.03, T + 0.03);
}
function drawGround(c, vx0, vy0, vx1, vy1, z) {
  c.drawImage(lowGround, 0, 0, W.w, W.h);
  // 双眼鏡などで引いた時は、猟師の近くだけ模様を描く
  if (z < 6) { const h = WD.mn ? S.cam : S.h; vx0 = Math.max(vx0, h.x - 70); vy0 = Math.max(vy0, h.y - 70); vx1 = Math.min(vx1, h.x + 70); vy1 = Math.min(vy1, h.y + 70); }
  const ax0 = Math.max(0, vx0), ay0 = Math.max(0, vy0), ax1 = Math.min(W.w, vx1), ay1 = Math.min(W.h, vy1);
  if (ax1 <= ax0 || ay1 <= ay0) return;
  tileArea(c, WD.BASE, ax0, ay0, ax1, ay1);
  for (const o of TPATH) {
    const bx0 = o.ci * CH, by0 = o.cj * CH; if (bx0 > ax1 || bx0 + CH < ax0 || by0 > ay1 || by0 + CH < ay0) continue;
    const ex = [Math.max(ax0, bx0 - 1), Math.max(ay0, by0 - 1), Math.min(ax1, bx0 + CH + 1), Math.min(ay1, by0 + CH + 1)];
    for (const t in o.p) { if (t[0] === '~') continue; c.save(); c.clip(o.p[t]); tileArea(c, t, ...ex); c.restore(); }
    // 雪の斑を重ねる：解けかけは全体に、積雪の日は道の上に
    const sk = WD.hk ? '~road' : G && G.snow === 1 ? '~melt' : G && G.snow === 2 ? '~road' : null;
    if (sk && o.p[sk]) { c.save(); c.clip(o.p[sk]); tileArea(c, 'snow', ...ex); c.restore(); }
  }
  c.drawImage(shadeCan, 0, 0, W.w, W.h);
  // 四国編：等高線（5mごと）。線の間が狭いほど急
  if (WD._g && WD._g.contour) { c.strokeStyle = WD.mt ? 'rgba(255,255,255,.55)' : 'rgba(38,20,8,.34)'; c.lineWidth = 3.4 / z; c.stroke(WD._g.contour); c.strokeStyle = WD.mt ? 'rgba(84,108,146,.42)' : 'rgba(255,236,196,.34)'; c.lineWidth = 1.1 / z; c.stroke(WD._g.contour); }
}
function snowSpr(name) {
  if (!G || WD.hk) return name; if (WD.mn) return G.date[1] === 10 ? name : name === 'mlarch_a' ? 'mlarch_b' : name === 'mbirch_a' ? 'mbirch_b' : name;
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
  for (const [wx, wy] of WD.WALLOWS) if (inV(wx, wy, 6)) spr(c, WD.wallowSpr || 'wallow', wx, wy, WD.wallowSpr ? 12 : 9, 0.3);
  for (const s2 of WD.SIGNS) if (inV(s2.x, s2.y, 3)) spr(c, s2.k, s2.x, s2.y, s2.k === 'browse' || s2.k === 'dig' || s2.k === 'kumadana' || s2.k === 'pdig' || s2.k === 'rub' ? 3.2 : s2.k === 'rublog' ? 4.5 : s2.k === 'mikan_drop' ? 1.6 : 2.2, s2.rot);
  for (const l of WD.logs) if (inV(l.x, l.y, l.len)) spr(c, l.spr, l.x, l.y, l.spr === 'edayama' ? 3.4 : l.len, l.rot);
  for (const r of WD.rocks) if (inV(r.x, r.y, r.r * 1.3)) spr(c, snowSpr(r.spr), r.x, r.y, r.r * (r.spr === 'haybale' ? 2.0 : r.spr === 'iceslab' || r.den ? 2.9 : 2.3), r.rot);
  for (const b of WD.bushes) if (!b.mikan && inV(b.x, b.y, b.r * 1.3)) spr(c, snowSpr(b.spr), b.x, b.y, b.r * 2.4, b.rot);
  for (const p of WD.PROPS) if (inV(p.x, p.y, Math.max(p.w, p.h)) && !((p.truck || p.k === 'truck_empty') && S && S.truck)) { const im = SPR[p.k]; if (im && im.width) c.drawImage(im, p.x - p.w / 2, p.y - p.h / 2, p.w, p.h); }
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
  const col = [[118, 96, 62], [126, 140, 84], [84, 70, 48], [172, 160, 118], [96, 72, 52], [178, 156, 116], [92, 72, 52], [104, 128, 128], [128, 124, 112], [124, 108, 86], [70, 74, 52], [104, 84, 52],
    [226, 222, 204], [236, 240, 244], [214, 226, 236], [176, 200, 208], [200, 190, 164], [168, 176, 180], [176, 160, 140], [52, 84, 92], [140, 92, 68], [134, 104, 66], [112, 88, 62], [88, 66, 48], [142, 130, 110], [116, 146, 134], [232, 236, 243], [200, 212, 223], [116, 120, 126], [38, 62, 98], [236, 240, 247], [163, 145, 118], [193, 164, 112], [148, 135, 114], [158, 92, 66], [128, 176, 184], [202, 176, 104], [150, 142, 130], [158, 114, 48], [178, 148, 105]];
  lowGround = mk(GWd, GHt); const g = lowGround.getContext('2d'), img = g.createImageData(GWd, GHt), d = img.data;
  for (let k = 0; k < tgrid.length; k++) { const c = col[tgrid[k]], s = 1 - shadeG[k] / 255 * 0.28; d[k * 4] = c[0] * s; d[k * 4 + 1] = c[1] * s; d[k * 4 + 2] = c[2] * s; d[k * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
}

// ---------- 全景の地図 ----------
let mapImg = null;
function buildMap() {
  const P = W.w > 500 ? 1.5 : 3; mapImg = mk(W.w * P, W.h * P); const g = mapImg.getContext('2d');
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
  if (WD._g && WD._g.contour) { g.strokeStyle = WD.mt ? 'rgba(70,96,140,.35)' : 'rgba(250,236,200,.28)'; g.lineWidth = 0.8 / k; g.stroke(WD._g.contour); }
  if (isSK()) skMapMarks(g, k); if (isMT()) mtMapMarks(g, k); if (isPT()) ptMapMarks(g, k); if (isMN()) mnMapMarks(g, k);
  // 見つけた足跡と血痕
  g.fillStyle = 'rgba(60,30,10,.9)'; for (const p of S.prints) if (p.seen > 0) { g.beginPath(); g.arc(p.x, p.y, 1.2, 0, TAU); g.fill(); }
  g.fillStyle = '#b0201a'; for (const b of S.blood) if (b.seen > 0) { g.beginPath(); g.arc(b.x, b.y, 1.4, 0, TAU); g.fill(); }
  // 今見えている範囲
  g.fillStyle = 'rgba(255,248,225,.18)'; g.beginPath(); for (let i = 0; i < S.rayN; i += 4) { const a = i / S.rayN * TAU, rr = S.rays[i]; const x = S.h.x + Math.cos(a) * rr, y = S.h.y + Math.sin(a) * rr; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.fill();
  // 小屋と猟師
  g.fillStyle = '#e8b34a'; g.font = `600 ${13 / k}px sans-serif`; g.textAlign = 'center'; if (S.area === homeArea() || atLodge()) g.fillText(atLodge() ? '猟師小屋' : isMN() ? 'ゲル' : '小屋', HUT.x, HUT.y - 10);
  for (const [e, y, dy] of exitList()) { g.fillStyle = '#9fd3e8'; g.textAlign = e.x > W.w - 90 ? 'right' : e.x < 90 ? 'left' : 'center'; g.fillText((dy < 0 ? '▲ ' : '▼ ') + window.AREA_NAME[e.to], e.x, dy > 0 ? y + 16 / k : y - 6 / k); }
  const h = S.h; g.save(); g.translate(h.x, h.y); g.rotate(h.face); if (skLost()) g.globalAlpha = 0;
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
  sparrow: { cls: 'bird', name: 'スズメの群れ', len: 1.0, wid: 0.7, walk: 0.3, run: 14, sight: [25, 10, 4], fov: 3.6, hear: 1.1, smell: 0, step: 1, vital: 0.4, flock: true, flush: [4, 13, 7] },
  // ---- 北海道編 ----
  ezoshika: { cls: 'big', name: 'エゾシカ', len: 1.9, wid: 0.6, walk: 0.6, run: 9.5, sight: [90, 30, 11], fov: 2.6, hear: 1.25, smell: 7.5, step: 4.5, vital: 0.22, track: '偶蹄（本州の鹿よりひと回り大きい）', tr: 'tr_ezoshika', herd: true, grazer: true },
  higuma: { cls: 'big', name: 'ヒグマ', len: 2.2, wid: 0.95, walk: 0.55, run: 9, sight: [35, 12, 5], fov: 2.2, hear: 1.1, smell: 13, step: 8, vital: 0.25, track: '五本指の巨大な足跡。前に長い爪の跡', tr: 'tr_higuma', bear: true, dmg: 70 },
  hare: { cls: 'mid', name: 'ユキウサギ', len: 0.6, wid: 0.3, walk: 0.35, run: 10, sight: [30, 10, 4], fov: 3.2, hear: 1.4, smell: 4, step: 1.5, vital: 0.1, track: 'Y字の跳び跡（大きな後ろ足が前に出る）', tr: 'tr_hare', flush: [2, 9, 4], roam: 12 },
  fox: { cls: 'mid', name: 'キタキツネ', len: 0.9, wid: 0.3, walk: 0.55, run: 9, sight: [55, 20, 8], fov: 2.8, hear: 1.4, smell: 10, step: 2, vital: 0.11, track: '一直線に並ぶ小さな足跡', tr: 'tr_fox', roam: 40 },
  tanuki: { cls: 'mid', name: 'エゾタヌキ', len: 0.7, wid: 0.35, walk: 0.3, run: 4, sight: [14, 6, 3], fov: 2.0, hear: 1.2, smell: 9, step: 2, vital: 0.11, track: '梅の花の形の小さな足跡', tr: 'tr_tanuki' },
  raccoon: { cls: 'mid', name: 'アライグマ', len: 0.8, wid: 0.38, walk: 0.35, run: 4.5, sight: [20, 8, 4], fov: 2.2, hear: 1.2, smell: 9, step: 2, vital: 0.11, track: '人の手のような五本指の跡', tr: 'tr_raccoon' },
  mallard: { cls: 'bird', name: 'マガモ', len: 0.6, wid: 0.3, walk: 0.25, run: 15, sight: [50, 20, 8], fov: 3.6, hear: 1.2, smell: 0, step: 1, vital: 0.1, track: '水かきのある三つ又の跡', tr: 'tr_mallard', flush: [6, 20, 11], swim: true, roam: 8, call: 'quack' },
  // ---- 四国編 ----
  oboar: { cls: 'big', name: '大イノシシ', len: 1.75, wid: 0.75, walk: 0.5, run: 8, sight: [42, 15, 5], fov: 2.1, hear: 1.15, smell: 9.5, step: 7, vital: 0.2, track: '偶蹄（大きく丸い。副蹄が深く刺さる）', tr: 'tr_boar', boar: true, dmg: 55 },
  yboar: { cls: 'big', name: '若イノシシ', len: 1.0, wid: 0.42, walk: 0.6, run: 8, sight: [34, 12, 5], fov: 2.2, hear: 0.95, smell: 7, step: 4, vital: 0.16, track: '偶蹄（小さめの猪の足跡）', tr: 'tr_boar', boar: true, dmg: 15 },
  nousagi: { cls: 'mid', name: 'ノウサギ', len: 0.6, wid: 0.3, walk: 0.35, run: 10, sight: [30, 10, 4], fov: 3.2, hear: 1.4, smell: 4, step: 1.5, vital: 0.1, track: 'Y字の跳び跡（大きな後ろ足が前に出る）', tr: 'tr_nousagi', flush: [2, 9, 4], roam: 12 },
  yamadori: { cls: 'bird', name: 'ヤマドリ', len: 0.95, wid: 0.25, walk: 0.4, run: 15, sight: [30, 11, 4], fov: 3.6, hear: 1.1, smell: 0, step: 2, vital: 0.12, track: '鳥（三つ又の跡。尾を引いた筋が残る）', tr: 'tr_pheasant', flush: [3, 12, 6] },
  // ---- マタギ編 ----
  kamoshika: { cls: 'big', name: 'カモシカ', len: 1.45, wid: 0.5, walk: 0.4, run: 7, sight: [55, 22, 8], fov: 2.8, hear: 1.0, smell: 6, step: 4, vital: 0.2, track: '偶蹄。二つのひづめが開き気味に並ぶ', tr: 'tr_kamoshika', roam: 20 },
  ten: { cls: 'mid', name: 'テン', len: 0.75, wid: 0.22, walk: 0.7, run: 8.5, sight: [38, 14, 6], fov: 2.8, hear: 1.4, smell: 8, step: 1.5, vital: 0.09, track: '小さな五本指。二つずつ並んで跳ぶ', tr: 'tr_ten', roam: 38 },
  // ---- パタゴニア編 ----
  reddeer: { cls: 'big', name: 'アカシカ', len: 2.0, wid: 0.62, walk: 0.6, run: 9.5, sight: [88, 32, 13], fov: 2.6, hear: 1.35, smell: 8.5, step: 4.5, vital: 0.22, track: '偶蹄。大きく、つま先がやや開く', tr: 'tr_rdeer', herd: true, grazer: true, roam: 24 },
  pboar: { cls: 'big', name: 'イノシシ', len: 1.45, wid: 0.6, walk: 0.5, run: 8, sight: [32, 13, 6], fov: 2.1, hear: 1.2, smell: 9, step: 6, vital: 0.19, track: '偶蹄。丸く、後ろに副蹄の点が二つ', tr: 'tr_pboar', boar: true, dmg: 36 },
  guanaco: { cls: 'big', name: 'グアナコ', len: 1.75, wid: 0.5, walk: 0.55, run: 10, sight: [105, 44, 16], fov: 3.2, hear: 1.2, smell: 4, step: 3, vital: 0.2, track: '細長い二本指。かかとの肉球も残る', tr: 'tr_guanaco', herd: true, grazer: true, roam: 22 },
  phare: { cls: 'mid', name: 'ノウサギ', len: 0.68, wid: 0.3, walk: 0.35, run: 11, sight: [30, 10, 4], fov: 3.2, hear: 1.4, smell: 4, step: 1.5, vital: 0.1, track: 'Y字の跳び跡', tr: 'tr_phare', flush: [2, 9, 4], roam: 14 },
  quail: { cls: 'bird', name: 'ウズラ', len: 0.42, wid: 0.22, walk: 0.5, run: 13, sight: [28, 10, 4], fov: 3.6, hear: 1.2, smell: 0, step: 1, vital: 0.12, flush: [3, 12, 6] },
  // ---- モンゴル編 ----
  argali: { cls: 'big', name: 'アルガリ', len: 1.75, wid: 0.58, walk: 0.55, run: 10.5, sight: [118, 58, 18], fov: 3.0, hear: 1.0, smell: 8, step: 4, vital: 0.21, track: '偶蹄。太く短く、先がやや開く', tr: 'tr_argali', herd: true, grazer: true, roam: 26 },
  wolf: { cls: 'big', name: 'オオカミ', len: 1.35, wid: 0.44, walk: 1.1, run: 11, sight: [130, 80, 30], fov: 3.6, hear: 1.2, smell: 0, step: 3, vital: 0.2, track: '四本指。犬より大きく、縦に長い', tr: 'tr_wolf', roam: 55 },
  mfox: { cls: 'mid', name: 'アカギツネ', len: 1.0, wid: 0.32, walk: 0.8, run: 9.5, sight: [60, 26, 9], fov: 2.8, hear: 1.0, smell: 8, step: 2, vital: 0.11, track: '一直線に並ぶ小さな足跡', tr: 'tr_mfox', roam: 45 },
  mhare: { cls: 'mid', name: 'トライウサギ', len: 0.62, wid: 0.3, walk: 0.35, run: 11, sight: [30, 10, 4], fov: 3.2, hear: 0.7, smell: 4, step: 1.5, vital: 0.1, track: 'Y字の跳び跡', tr: 'tr_phare', flush: [2, 8, 4], roam: 14 },
  marmot: { cls: 'obs', name: 'マーモット', len: 0.6, wid: 0.3, walk: 0.4, run: 5, sight: [40, 20, 8], fov: 4, hear: 1.2, smell: 0, step: 0.5, vital: 0.1, roam: 4, idleSpr: 'marmot_stand' },
  // 観察枠：撃たない。長押しで見続けるとスケッチが残る
  kawasemi: { cls: 'obs', name: 'カワセミ', len: 0.36, wid: 0.18, walk: 0, run: 14, sight: [40, 14, 6], fov: 4, hear: 1.0, smell: 0, step: 0, vital: 0.1, flies: true, flush: [4, 14, 8], roam: 0, idleSpr: 'kawasemi_perch', flySpr: 'kawasemi_fly' },
  risu: { cls: 'obs', name: 'エゾリス', len: 0.45, wid: 0.2, walk: 0.5, run: 6, sight: [25, 10, 4], fov: 3.2, hear: 1.2, smell: 0, step: 0.5, vital: 0.1, flush: [3, 10, 6], roam: 8, idleSpr: 'risu_branch', moveSpr: 'risu_run' },
  owl: { cls: 'obs', name: 'エゾフクロウ', len: 0.6, wid: 0.3, walk: 0, run: 9, sight: [30, 12, 5], fov: 4, hear: 1.6, smell: 0, step: 0, vital: 0.1, flies: true, flush: [5, 18, 10], roam: 0, idleSpr: 'owl_perch', flySpr: 'owl_fly' },
  swan: { cls: 'obs', name: 'コハクチョウ', len: 1.4, wid: 0.6, walk: 0.2, run: 12, sight: [70, 30, 12], fov: 3.6, hear: 1.2, smell: 0, step: 0.5, vital: 0.2, flies: true, flush: [10, 30, 18], roam: 6, swim: true, idleSpr: 'swan_swim', flySpr: 'swan_fly', call: 'whoop' },
  eagle: { cls: 'obs', name: 'オジロワシ', len: 1.0, wid: 0.5, walk: 0, run: 12, sight: [120, 50, 20], fov: 4, hear: 1.0, smell: 0, step: 0, vital: 0.15, flies: true, flush: [15, 45, 25], roam: 0, idleSpr: 'eagle_perch', flySpr: 'eagle_fly' }
};
for (const k in SP) { const o = SP[k]; if (o.cls === 'bird') o.flies = true; }
SP.boar.boar = true; SP.deer.grazer = SP.kyon.grazer = true; SP.bear.bear = true; SP.bear.dmg = 60;
// 獲れる時期：both=猟期も駆除も、cull=駆除のみ（いつでも）、season=猟期のみ
const SEASON = { boar: 'both', deer: 'both', monkey: 'cull', crow: 'cull', kyon: 'cull', bear: 'season', badger: 'season', pheasant: 'season', dove: 'season', starling: 'season', sparrow: 'season',
  ezoshika: 'both', higuma: 'season', hare: 'season', fox: 'season', tanuki: 'season', raccoon: 'cull', mallard: 'season', risu: 'never', owl: 'never', swan: 'never', eagle: 'never', oboar: 'both', yboar: 'both', nousagi: 'season', yamadori: 'season', kawasemi: 'never', kamoshika: 'never', ten: 'season', reddeer: 'both', pboar: 'both', guanaco: 'never', phare: 'season', quail: 'season', argali: 'season', wolf: 'both', mfox: 'season', mhare: 'season', marmot: 'never' };
// 肉の種類（キョンは鹿と同じ料理。猿とカラスは料理にしない）
const MEATK = { boar: 'boar', deer: 'deer', kyon: 'deer', bear: 'bear', badger: 'badger', pheasant: 'pheasant', dove: 'dove', starling: 'bird', sparrow: 'bird', monkey: null, crow: null,
  ezoshika: 'ezoshika', higuma: 'higuma', hare: 'hare', tanuki: 'tanuki', mallard: 'kamo', fox: null, raccoon: null, oboar: 'boar', yboar: 'boar', nousagi: 'hare', yamadori: 'yamadori', kamoshika: null, ten: null, reddeer: 'reddeer', pboar: 'pboar', guanaco: null, phare: 'phare', quail: 'quail', argali: 'argali', wolf: null, mfox: null, mhare: 'mhare', marmot: null };
const BOUNTY = { raccoon: 3000, ten: 4000, reddeer: 4000, pboar: 3000 }; // 特定外来生物の駆除報奨金（小屋に帰った時に受け取る）
let S;
function newAnimal(sp, look, x, y, home) { return { sp, look, x, y, home, face: rnd() * TAU, st: 'feed', alert: 0, tx: null, ty: null, wait: rnd() * 4, stepT: 0, rustleT: rnd() * 5, dist: 0, wounded: false, threat: null, lastBark: -99, fly: null, chargeCD: 0, anim: rnd() * 10, name: SP[sp].name }; }
// エリアの獣を、ねぐらの近くに出して、40分ぶん先に動かしておく
function spawnAnimals(area) {
  const A = S.animals, groves = WD.BAMBOO_GROVES, trapped = new Set(G.traps.filter(t => t.caught).map(t => t.caught.pid));
  const mine = G.pop.filter(p => (p.area || 'satoyama') === area), myTraps = G.traps.filter(t => (t.area || 'satoyama') === area);
  if (!groves.length) groves.push([W.w / 2, W.h / 2, 8]);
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
  TG = W.w > 500 ? 1 : 2; GWd = W.w * TG; GHt = W.h * TG;
  // 地形の格子と塗り範囲は、エリアごとに一度だけ作って取っておく（同じ日に戻った時はすぐ描ける）
  if (WD._g) { tgrid = WD._g.tgrid; shadeG = WD._g.shadeG; TPATH.length = 0; TPATH.push(...WD._g.paths); buildLowGround(); }
  else { buildTerrain(); buildLowGround(); TPATH.length = 0; buildPaths(); WD._g = { tgrid, shadeG, paths: TPATH.slice() }; }
  if ((WD.sk || WD.mt) && !WD._g.contour) WD._g.contour = buildContour();
  buildShade(); buildMap(); ROAD = null;
}
function buildContour() {
  const p = new Path2D(), st = 4, nx = W.w / st, ny = W.h / st, V = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) V[j * (nx + 1) + i] = WD.elev(i * st, j * st) / 5;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = V[j * (nx + 1) + i], b = V[j * (nx + 1) + i + 1], c = V[(j + 1) * (nx + 1) + i + 1], d = V[(j + 1) * (nx + 1) + i];
    for (let L = Math.ceil(Math.min(a, b, c, d)); L <= Math.max(a, b, c, d); L++) {
      const q = [], x = i * st, y = j * st, e = (u, v, x0, y0, x1, y1) => { if ((u < L) !== (v < L)) { const f = (L - u) / (v - u); q.push([x0 + (x1 - x0) * f, y0 + (y1 - y0) * f]); } };
      e(a, b, x, y, x + st, y); e(b, c, x + st, y, x + st, y + st); e(d, c, x, y + st, x + st, y + st); e(a, d, x, y, x, y + st);
      for (let k = 0; k + 1 < q.length; k += 2) { p.moveTo(q[k][0], q[k][1]); p.lineTo(q[k + 1][0], q[k + 1][1]); }
    }
  }
  return p;
}
// 出入り口から隣のエリアへ。その日のうちに戻ってきた時のため、獣と痕跡は取っておく
function changeArea(to) {
  const from = S.area; S.changing = true; S.aim = null; closeMap(); if (stick) stickEnd(); S.h.tx = null;
  S.cache[from] = { animals: S.animals, prints: S.prints, blood: S.blood, guts: S.guts, feathers: S.feathers };
  $('toast').innerHTML = `${window.AREA_NAME[to]}へ…`; $('toast').classList.add('on'); toastT = 2;
  setTimeout(() => {
    setWorld(to); S.area = to; if (isPT()) ptApplyCuts();
    const c = S.cache[to];
    if (c) Object.assign(S, c);
    else { S.animals = []; S.prints = []; S.blood = []; S.guts = []; S.feathers = []; const m = S.min; S.started = true; spawnAnimals(to); S.min = m; }
    const ex = WD.EXITS, h = S.h;
    if (ex.bottom && ex.bottom.to === from) { h.x = ex.bottom.x; h.y = W.h - 5; h.face = -Math.PI / 2; }
    else if (ex.top && ex.top.to === from) { h.x = ex.top.x; h.y = 5; h.face = Math.PI / 2; }
    for (let k = 0; k < 40 && solidAt(h.x, h.y); k++) { h.x += (rnd() - 0.5) * 3; h.y += h.y < 20 ? 0.6 : -0.6; }
    S.ripples = []; S.scent = []; S.rings = []; S.rays = null; S.changing = false; if (isSK()) { skEnterArea(); lodgeHang(); } if (isMT()) mtEnterArea(); if (isPT()) ptEnterArea(from); if (isMN()) mnEnterArea(from); snapCam();
    toast(`<b>${WD.name}</b>に入った`, 2.4); logEv(`${WD.name}に入った`);
  }, 40);
}
function startDay() {
  S = {
    t: 0, min: 6 * 60, gait: 'walk', prone: false, bino: false, over: false, shots: 0, walked: 0, started: true,
    h: { x: 200, y: 572, face: -Math.PI / 2, temp: 36.8, wet: 0, tx: null, ty: null, hp: G.hp, stepT: 0, carry: null, onArrive: null, read: 0, trapT: 0, anim: 0 },
    wind: { dir: 0.15, str: 1 }, animals: [], prints: [], blood: [], feathers: [], ripples: [], scent: [], rings: [], taps: [], aim: null, flash: 0, rays: null, rayN: 0,
    dress: null, guts: [], truck: null, area: startArea(), cache: {}, bag: (isSK() || camp2()) && G.bagKeep || {}, bounty: 0, tea: G.cart === 'hk' || G.cart === 'mt' || G.cart === 'pt' ? 3 : 0,
    cam: { x: 0, y: 0, z: 9 }
  };
  if (WD.id !== startArea()) setWorld(startArea());
  G.bagKeep = null;
  S.h.x = WD.START.x; S.h.y = WD.START.y;
  if (cold()) { S.min = 6 * 60 - 10; newWeather(); }
  if (isSK()) skNewDay(); if (isMT()) mtNewDay(); if (isPT()) ptNewDay(); if (isMN()) mnNewDay();
  spawnAnimals(startArea()); S.min += isMN() ? 15 : 40; if (isPT()) ptMorning(); if (isMN()) mnMorning(); if (isSK()) { lodgeHang(); omenCard(); }
  S.ripples.length = 0;
  $('bGait').textContent = '歩く'; $('bGait').classList.remove('on'); setProne(false); setBino(false);
  $('card').classList.remove('on'); if (stick) stickEnd();
  showTool(); resize(); snapCam();
  if (isMN()) { mnBtns(); if (G.date[1] >= 3 && G.date[1] <= 9) mnSpring(); }
}

// ---------- 北海道編：天気・気温・吹雪（Lv.0〜4）・体温・濡れ ----------
// 1日の天気は前の晩に決まる（予報は当たり外れがある）。前線が来ると Lv.2（予兆）→ 吹雪 → Lv.2 → 収まる
const WX_VIS = [1, 0.85, 0.65, 0.35, 0.12], WX_WIND = [2, 4, 7.5, 12, 17], WX_NAME = ['晴天・静穏', '粉雪・微風', '吹雪の予兆', '吹雪', 'ホワイトアウト'];
function monthAir(m) { return { 10: 4, 11: -2, 12: -7, 1: -12, 2: -10, 3: -4 }[m] ?? -6; }
function makeWxPlan(date) {
  const mt = isMT(), air = (mt ? 5 : 0) + monthAir(date[1]) + (rnd() - 0.5) * 6, baseLv = rnd() < 0.45 ? 1 : 0;
  const front = rnd() < (mt ? 0.52 - 0.003 * G.yama : 0.38) ? { t0: (9.5 + rnd() * 5.5) * 60, dur: 50 + rnd() * 90, peak: rnd() < 0.3 ? 4 : 3 } : null;
  return { air, baseLv, front, dir: rnd() * TAU, told: front ? rnd() < 0.78 : rnd() < 0.15 };
}
function forecastText(p) { return p.told ? `${p.front && p.front.t0 < 12 * 60 ? '昼前' : '午後'}から吹雪の恐れ。最低気温${Math.round(p.air - 5)}℃` : `${p.baseLv ? '時々粉雪' : '晴れ'}。最低気温${Math.round(p.air - 5)}℃`; }
function newWeather() { if (!G.wxPlan) G.wxPlan = makeWxPlan(G.date); S.wxp = G.wxPlan; S.wx = { lv: 0, lvV: 0, wind: 2, air: S.wxp.air }; updWeather(); }
function wxLvAt(min) {
  const p = S.wxp, f = p.front; let lv = p.baseLv;
  if (f) { const t = min - f.t0; if (t >= -30 && t < 0) lv = Math.max(lv, 1); else if (t >= 0 && t < 45) lv = 2; else if (t >= 45 && t < 45 + f.dur) lv = f.peak; else if (t >= 45 + f.dur && t < 85 + f.dur) lv = 2; }
  return lv;
}
function updWeather() {
  if (!S.wxp) return; const lv0 = wxLvAt(S.min), a = S.area;
  // 高地は吹きさらしで一段強く、針葉樹林は風が弱まり見通しも少しまし
  const lv = (a === 'highland' || a === 'mt_ridge') && lv0 >= 2 ? Math.min(4, lv0 + 1) : lv0, lvV = (a === 'conifer' || a === 'mt_beech') && lv >= 2 ? lv - 1 : lv;
  const wind = WX_WIND[lv] * (a === 'highland' || a === 'mt_ridge' ? 1.3 : a === 'conifer' || a === 'mt_beech' ? 0.55 : a === 'gorge' || a === 'mt_gorge' ? 0.8 : 1) * (0.85 + 0.15 * Math.sin(S.t * 0.37));
  const hr = S.min / 60, day = Math.sin(Math.max(0, Math.min(1, (hr - 6) / 8)) * Math.PI);
  const air = S.wxp.air + 3 * day - (a === 'highland' || a === 'mt_ridge' ? 5 : a === 'gorge' || a === 'mt_gorge' ? 2 : a === 'wetland' ? 1 : 0) - (lv >= 3 ? 4 : 0);
  Object.assign(S.wx, { lv, lvV, wind, air });
}
const wxVis = () => cold() && S && S.wx ? WX_VIS[S.wx.lvV] : S && S.sw ? S.sw.vis : 1;
function wxHearK() { if ((isPT() || isMN()) && S && S.gusts) return ptMask(); if (S && S.sw) return S.sw.mask; return cold() && S && S.wx ? 1 / (1 + 0.05 * Math.max(0, S.wx.wind - 3)) : 1; }
// 体温の段階：0快適 1冷え始め 2震え 3低体温 4限界
const TSTAGE = [['快適', '#e0805a'], ['冷え始め', '#d9b25a'], ['震え', '#9fc6e0'], ['低体温', '#6f9fff'], ['限界', '#ff5a4a']];
const tStage = t => t >= 36.5 ? 0 : t >= 35.5 ? 1 : t >= 34.5 ? 2 : t >= 33.5 ? 3 : 4;
function updBody(dt) {
  const h = S.h, gm = dt * 0.9, wx = S.wx, t = terrain(h.x, h.y);
  // 体が奪われる熱：気温と風、濡れていると最大1.8倍、防寒着で65%を防ぐ（「防寒」の料理でさらに）
  const ins = 0.65 + (G.buff === 'warm' ? 0.1 : 0) + (isMT() && G.inv.kera ? 0.1 : 0);
  const loss = (0.015 * Math.max(0, -wx.air) + 0.02 * wx.wind) * (1 + 0.8 * h.wet / 100) * (1 - ins) * 0.6;
  let gain = h.moving ? (S.gait === 'walk' ? 0.03 : 0.02) : 0.008; if (h.carry && h.moving) gain += 0.008;
  if (S.prone) gain = -0.012;
  if (Math.hypot(h.x - HUT.x, h.y - HUT.y) < 30) gain += 0.05;
  h.temp = Math.min(37, h.temp + (gain - loss) * gm);
  // 濡れ：川に入る・吹雪・雪の上に伏せる。動いていれば少しずつ乾く
  if (t === 'owater') h.wet += 9 * dt; else if (t === 'marsh' && h.moving) h.wet += 0.25 * dt;
  if (wx.lv >= 2) h.wet += 0.06 * wx.lv * dt; if (S.prone && !isMT()) h.wet += 0.5 * dt;
  if (wx.lv <= 1 && t !== 'owater' && h.moving) h.wet -= 0.05 * dt;
  h.wet = Math.max(0, Math.min(100, h.wet));
  const st = tStage(h.temp);
  if (st > (S.tSt || 0)) { const msg = ['', '体が冷えてきた。動き続けるか、お茶を飲む', '<b>震えが止まらない</b>。照準がぶれ、解体に時間がかかる', '<b>低体温</b>。足が重い。罠も仕掛けられない。すぐ戻れ', ''][st]; if (msg) toast(msg, 3); if (st >= 2) logEv(`体温が${h.temp.toFixed(1)}℃まで下がった（${TSTAGE[st][0]}）`); }
  S.tSt = st;
  if (st === 4 && !S.over) forcedRetreat();
}
function drinkTea() {
  if (isSK()) { eatJerky(); return; } if (isPT()) { ptMate(); return; } if (isMN()) { mnTea(); return; }
  if (!S || S.over || !cold()) return; if (S.tea <= 0) { toast('魔法瓶はもう空だ', 1.6); return; }
  S.tea--; S.h.temp = Math.min(37, S.h.temp + 0.9); passMinutes(2); whSnd('pot', { vol: 0.4 }); toast(`魔法瓶の熱いお茶を飲んだ。体温 ${S.h.temp.toFixed(1)}℃（残り${S.tea}杯）`, 2.4);
}
// 体温が限界を下回ると、その場で動けなくなる。通りかかった人に助けられて小屋へ（獲物は置いてくる）
function forcedRetreat() {
  S.over = true; if (stick) stickEnd(); closeMap(); whWind(0);
  logEv('低体温で動けなくなり、助けられて小屋へ戻った');
  const lost = S.h.carry ? `${S.h.carry.name}は置いてきた。` : '';
  if (camp2()) { G.cave = null; G.caveCarry = null; }
  card(isMN() ? 'assets/mn/base_ger.jpg' : isPT() ? 'assets/pt/base_dusk.jpg' : isMT() ? 'assets/mt/base_yukidou.jpg' : 'assets/hk/card_blizzard.jpg', '低体温で動けなくなった', `体温が${S.h.temp.toFixed(1)}℃まで下がった。${isMT() && S.dog ? 'リキが里まで駆け下り、先輩のマタギを連れてきた。背負われて、小屋まで下りた。' : isMN() ? 'ボルドがあなたを背に乗せたまま、来た道をゲルまで戻った。' : isPT() ? 'ドン・ラモンが見つけ、パンペーロの背に乗せてキャンプまで運んだ。' : '意識が遠のく中、見回りの人に見つけられ、小屋まで運ばれた。'}${lost}<br>手足に軽い凍傷。明日は体力が戻りきらない。`,
    [['小屋で目を覚ます', () => { closeCard(); S.h.carry = null; S.bag = {}; G.frost = true; S.over = false; enterBase(); }]]);
}

// ---------- 画面 ----------
let VW = 0, VH = 0, DPR = 1, UZ = 1;
function baseZoom() { return Math.min(VW / 28, VH / 60); }
function resize() { DPR = Math.min(2, devicePixelRatio || 1); VW = innerWidth; VH = innerHeight; cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR); fog.width = Math.round(VW * DPR / FOG.q); fog.height = Math.round(VH * DPR / FOG.q); }
// 死角の見せ方（a=濃さ、q=縮めて描いて引き伸ばす倍率＝縁のぼけ、over=樹冠を死角の上に描く）
const FOG = { a: 0.45, q: 6, over: true, mode: 'soft' };
addEventListener('resize', () => { resize(); if (S) snapCam(); });
function camGoal() {
  const h = S.h; if (isMN()) return mnCam();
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
function setProne(v) { S.prone = v; S.h.tx = null; $('bProne').classList.toggle('on', v); $('bProne').textContent = v ? (isMT() || isPT() ? '立つ' : '起きる') : isMT() || isPT() ? 'しゃがむ' : '伏せる'; }
function setBino(v) { S.bino = v; S.h.tx = null; $('bBino').classList.toggle('on', v); $('bBino').textContent = v ? '下ろす' : '双眼鏡'; }
$('bGait').onclick = () => { if (S.over) return; if (isMN() && S.ride) { mnGait(); return; } S.gait = S.gait === 'walk' ? 'stalk' : 'walk'; $('bGait').textContent = S.gait === 'walk' ? '歩く' : '忍び'; $('bGait').classList.toggle('on', S.gait === 'stalk'); toast(S.gait === 'walk' ? '歩く：速いが、足音が遠くまで届く' : '忍び足：遅いが、足音が小さい', 1.8); };
$('bProne').onclick = () => { if (S.over || S.h.carry) return; if (isMN() && S.ride) { toast('馬の上では伏せられない。先に降りる', 1.6); return; } setProne(!S.prone); if (S.prone && !isMN()) setBino(false); toast(isMN() ? (S.prone ? '伏せた：獣に見つかりにくく、長銃がいちばん安定する。動く時は起きる' : '起き上がった') : isPT() ? (S.prone ? 'しゃがんだ：草や灌木に隠れたまま、ゆっくり進める' : '立ち上がった') : S.prone ? '伏せた：見える範囲は狭まるが、ススキや倒木に隠れられる' : '起き上がった', 2); };
$('bBino').onclick = () => { if (S.over) return; setBino(!S.bino); if (S.bino) { if (!isMN()) setProne(false); toast('双眼鏡：向いた先の細い範囲だけ、遠くまで見える。<br>見たい方向をタップ', 2.6); } };
$('bStart').onclick = () => { $('help').style.display = 'none'; };
function card(img, h, p, btns) { $('cardImg').style.display = img ? 'block' : 'none'; if (img) $('cardImg').src = img; $('cardH').textContent = h; $('cardP').innerHTML = p; const r = $('cardRow'); r.innerHTML = ''; for (const [l, f] of btns) { const b = document.createElement('button'); b.className = 'btn on'; b.textContent = l; b.onclick = f; r.appendChild(b); } $('card').classList.add('on'); }

// ---------- 入力（タッチを直接受ける。タッチの無い端末はポインタで） ----------
let press = null, pinch = null;
const dbg = $('dbg');
function note(m) { dbg.textContent = m; dbg.style.opacity = 1; clearTimeout(note.t); note.t = setTimeout(() => dbg.style.opacity = 0.35, 1500); }
function downAt(x, y) { if (!S || S.over || !S.started || S.mapOpen) return; press = { x, y, t: performance.now(), moved: false }; if (S.ride && !S.bino) press.a = visibleAnimalNear(toWorld(x, y), 40 / S.cam.z + 3); }
function moveAt(x, y) {
  // 北海道編：構えている間は指をずらすと狙いの位置（見越し）が動く
  if (S && S.aim && S.aim.a && isHK()) { const A = S.aim, ox = (x - A.sx) / S.cam.z, oy = (y - A.sy) / S.cam.z, L = Math.hypot(ox, oy), k = L > 6 ? 6 / L : 1; if (Math.hypot(ox * k - A.off.x, oy * k - A.off.y) > 0.08) A.still = 0; A.off.x = ox * k; A.off.y = oy * k; return; }
  if (press && Math.hypot(x - press.x, y - press.y) > 14) press.moved = true;
}
function upAt(x, y) {
  const p = press; press = null; if (!p) return;
  if (S.sketch) { toast('スケッチをやめた', 1.2); S.sketch = null; return; }
  if (S.aim) { if (S.aim.a) fire(); S.aim = null; return; }
  if (p.moved) { note('指が動いたのでタップ扱いにしない'); return; }
  S.taps.push({ x, y, t: 0 });
  const m = toWorld(x, y); tap(m);
  note(`タップ ${Math.round(x)},${Math.round(y)} → ${S.h.tx != null ? '歩き始め' : '移動なし'}`);
}
if ('ontouchstart' in window) {
  cv.addEventListener('touchstart', e => {
    e.preventDefault();
    if (e.targetTouches.length >= 2) { const [a, b] = e.targetTouches; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), uz: UZ }; press = null; if (S) S.aim = null; return; }
    const t = e.changedTouches[0]; downAt(t.clientX, t.clientY);
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    e.preventDefault();
    if (pinch && e.targetTouches.length >= 2) { const [a, b] = e.targetTouches; UZ = Math.max(0.7, Math.min(1.8, pinch.uz * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.d)); return; }
    const t = e.targetTouches[0]; if (t) moveAt(t.clientX, t.clientY);
  }, { passive: false });
  cv.addEventListener('touchend', e => {
    e.preventDefault();
    if (pinch) { if (e.targetTouches.length === 0) pinch = null; return; }
    if (e.targetTouches.length === 0) { const t = e.changedTouches[0]; upAt(t.clientX, t.clientY); }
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
  if (isMN() && !S.bino && mnTap(m)) return;
  if (S.bino) { h.face = Math.atan2(m.y - h.y, m.x - h.x); return; }
  const tr = G.traps.find(t => (t.area || 'satoyama') === S.area && Math.hypot(t.x - m.x, t.y - m.y) < 2.8);
  if (tr) { walkTo(tr.x, tr.y + 2, () => checkTrap(tr)); return; }
  const sp0 = (isSK() || isMT()) && WD.SPOTS.find(o => Math.hypot(o.x - m.x, o.y - m.y) < 3.2); if (sp0) { walkTo(sp0.x, sp0.y + (isMT() ? 3.6 : 2.2), () => isMT() ? mtSpot(sp0) : skSpot(sp0)); return; }
  const dp = (isMT() || isPT()) && (G.depots || []).find(d => d.area === S.area && Math.hypot(d.x - m.x, d.y - m.y) < 2.6); if (dp) { walkTo(dp.x, dp.y + 1.6, () => mtDepotTap(dp)); return; }
  const dead = S.animals.find(a => a.st === 'down' && Math.hypot(a.x - m.x, a.y - m.y) < 3.5);
  if (dead) { if (h.carry) { toast('もう獲物を運んでいる', 1.6); return; } walkTo(dead.x, dead.y + 1.5, () => pickUp(dead)); return; }
  const pr = S.prints.filter(p => p.seen > 0 && Math.hypot(p.x - m.x, p.y - m.y) < 2.2).sort((a, b) => b.t - a.t)[0];
  if (pr) { walkTo(pr.x, pr.y + 1.2, () => readPrint(pr)); return; }
  const bl = S.blood.find(b => b.seen > 0 && Math.hypot(b.x - m.x, b.y - m.y) < 2);
  if (bl) { walkTo(bl.x, bl.y + 1.2, () => { pose(1.6); toast(`<b>血痕</b>。${S.min - bl.t < 20 ? 'まだ乾いていない' : '黒ずみ始めている'}。${dirName(bl.dir)}へ点々と続く`); }); return; }
  const sg = WD.SIGNS.find(s => Math.hypot(s.x - m.x, s.y - m.y) < 2.4 && isVisible(s.x, s.y));
  if (sg) { walkTo(sg.x, sg.y + 1.6, () => readSign(sg)); return; }
  const wl = WD.WALLOWS.find(([x, y]) => Math.hypot(x - m.x, y - m.y) < 5);
  if (wl) { walkTo(wl[0], wl[1] + 5.5, () => { pose(1.6); const near = S.animals.some(a => SP[a.sp].boar && a.st !== 'down' && Math.hypot(a.x - wl[0], a.y - wl[1]) < 60); toast(near ? '<b>ヌタ場</b>。泥がまだ濁っている。近くにいる' : '<b>ヌタ場</b>。泥は澄みかけている'); }); return; }
  walkTo(m.x, m.y, null);
}
function pose(sec) { S.h.read = sec; }
function walkTo(x, y, cb) {
  if (S.prone && !isPT()) { toast('伏せたままでは動けない。「起きる」を押す', 1.8); return; }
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
  const near = S.animals.some(a => (a.sp === s.sp || (SP[s.sp].boar && SP[a.sp].boar)) && a.st !== 'down' && Math.hypot(a.x - s.x, a.y - s.y) < 50);
  const t = { rub: '<b>角のこすり跡</b>。オスのアカシカが皮をはいだ。縄張りのしるし', pdig: '<b>掘り返した土</b>。猪が根を探した跡', gdung: '<b>グアナコの糞場</b>。群れは同じ場所に糞をためる', kumadana: '<b>熊棚</b>。熊がブナの枝を折り、実を食べた跡', dig: '<b>掘り起こし跡</b>。猪が鼻で土を返して、ミミズや根を探した', rublog: '<b>こすり跡</b>。泥だらけの体を倒木にこすりつけた跡。泥の高さで大きさが分かる', mikan_drop: '<b>食べ散らかしたミカン</b>。皮だけ残っている。猪か猿の仕業だ', rooting: '<b>掘り起こし跡</b>。猪が鼻で土を返して餌を探した', browse: '<b>食痕</b>。鹿が若枝を食いちぎった。切り口が斜めで粗い', dung_deer: '<b>鹿の糞</b>。丸い粒が固まって落ちている', dung_boar: '<b>猪の糞</b>。どんぐりの殻が混じる',
    bark_strip: '<b>樹皮はぎ</b>。エゾシカが冬の食べ物に木の皮をはいだ跡', deerbed: '<b>寝床</b>。エゾシカが雪の上で丸くなっていた窪み', dung_bear: s.sp === 'higuma' ? '<b>ヒグマの糞</b>。大きい。この冬、まだ動いている個体がいる' : '<b>熊の糞</b>。大きく、木の実が混じる' }[s.k];
  toast(`${t}<br>${near ? 'まだ新しい。このあたりにいる' : '少し前のもの'}`, 3.4);
}
function pickUp(a) {
  const sp = SP[a.sp], mk = MEATK[a.sp];
  if (isMN()) { mnPick(a); return; }
  if (isMT() && a.sp === 'bear') { mtBearDown(a); return; }
  if (isPT() && (a.sp === 'reddeer' || a.sp === 'pboar')) { ptDown(a); return; }
  if (isMT() && a.sp === 'ten') { S.animals.splice(S.animals.indexOf(a), 1); S.bounty += BOUNTY.ten; whSnd('drop', { vol: 0.5 }); toast(`テンの毛皮。小屋で${yen(BOUNTY.ten)}になる`, 2.4); logEv('テンを獲った'); return; }
  if ((isMT() && a.sp === 'hare') || a.sp === 'phare') { S.animals.splice(S.animals.indexOf(a), 1); S.bag[a.sp] = (S.bag[a.sp] || 0) + 1; whSnd('drop', { vol: 0.5 }); toast('ウサギを腰に下げた', 2); return; }
  if (sp.cls === 'bird' || !mk) {
    S.animals.splice(S.animals.indexOf(a), 1); whSnd('drop', { vol: 0.5 });
    if (!mk) { const by = BOUNTY[a.sp] || 0; S.bounty += by; toast(`${a.name}を回収した。駆除の記録に残した${by ? `（報奨金 ${yen(by)}は小屋で受け取る）` : ''}`, 2.6); logEv(`${a.name}を駆除した`); return; }
    if (a.spoiled) { toast('羽だけ拾った。食べられる所は残っていない', 2.4); return; }
    const n = sp.flock ? 2 + Math.floor(rnd() * 3) : 1, nm = sp.flock ? sp.name.replace('の群れ', '') : sp.name;
    S.bag[a.sp] = (S.bag[a.sp] || 0) + n; toast(`${nm}${n > 1 ? n + '羽' : ''}を回収した。腰に下げた`, 2.4); return;
  }
  if (a.hid != null) { carryUp(a, true); return; }
  const mins = dressMin(a), old = Math.round(a.age || 0);
  card(isHK() ? 'assets/hk/card_dress_hk.jpg' : isSK() ? '' : 'assets/card_dress.jpg', `${a.name}を回収する`,
    `${a.trapQ ? `<b>${a.trapQ}</b><br>` : ''}その場で放血と内臓出しをすると、運ぶのが楽になり、肉も傷まない。ただし時計が<b>${mins}分</b>進み、音と血の匂いでまわりの獣が気づく。<br>そのまま運べばすぐ動けるが、重く、時間がたつほど肉が傷む。${old > 5 ? `（仕留めてから${old}分たっている）` : ''}`,
    [['その場で内臓を出す', () => { closeCard(); startDress(a); }], ['そのまま運ぶ', () => { closeCard(); carryUp(a); }]]);
}
// ---------- 軽トラ（山道沿いにだけ入れる）----------
let ROAD = null;
function buildRoad() {
  const gw = Math.ceil(W.w), gh = Math.ceil(W.h), m = new Uint8Array(gw * gh);
  for (let j = 0; j < GHt; j++) for (let i = 0; i < GWd; i++) if (tgrid[j * GWd + i] === TID.path && j / TG >= (WD.truckMinY || 0)) m[(j >> 1) * gw + (i >> 1)] = 1;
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
  if (camp2()) return;
  if (S.area !== homeArea()) { toast('この道は小屋とつながっていないので、軽トラは来られない', 2.6); return; }
  const target = roadCellNear(h.x, h.y, 6);
  if (target < 0) { toast(isSK() ? '軽トラは林道のゲートまでしか入れない' : 'ここは山道から離れている。軽トラは山道までしか入れない', 2.4); return; }
  const TP = WD.PROPS.find(p => p.truck || p.k === 'truck_empty'), T = S.truck, sx = T ? T.x : TP.x, sy = T ? T.y : TP.y;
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
  const T = S.area === homeArea() ? S.truck : null, h = S.h, b = $('bTruck');
  if (T && T.st === 'drive') {
    let step = TRUCK_SPEED * dt;
    while (step > 0 && T.k < T.route.length - 1) { const [nx, ny] = T.route[T.k + 1], dx = nx - T.x, dy = ny - T.y, L = Math.hypot(dx, dy); if (L <= step) { T.x = nx; T.y = ny; T.k++; step -= L; } else { T.x += dx / L * step; T.y += dy / L * step; step = 0; } if (L > 0.01) { const ta = Math.atan2(dy, dx); T.ang += Math.atan2(Math.sin(ta - T.ang), Math.cos(ta - T.ang)) * Math.min(1, dt * 6); } }
    // エンジン音：半径60m以内の獣は警戒が1段上がる（1台につき1回）
    T.noiseT -= dt; if (T.noiseT <= 0) { T.noiseT = 0.8; S.rings.push({ x: T.x, y: T.y, R: 60, t: 0, k: 'engine' }); for (const a of S.animals) { if (a.st === 'down' || a.st === 'trapped' || a.fly || T.hit.has(a)) continue; if (Math.hypot(a.x - T.x, a.y - T.y) < 60) { T.hit.add(a); a.alert += 1; a.threat = { x: T.x, y: T.y }; } } }
    if (T.k >= T.route.length - 1) { T.st = 'park'; toast(`軽トラが着いた。${h.carry ? '獲物を積んで帰れる' : '乗って帰れる'}`, 2.6); }
  }
  // ボタン：山道の近くなら「呼ぶ」、停まった軽トラの近くなら「積んで帰る」
  let show = false; if (camp2()) { b.classList.remove('show'); return; }
  if (S.area === homeArea() && !S.over && !S.dress && !S.loaded && Math.hypot(h.x - HUT.x, h.y - HUT.y) > 30) {
    if (T && T.st === 'park' && Math.hypot(h.x - T.x, h.y - T.y) < 10) { b.textContent = h.carry ? '積んで帰る' : '乗って帰る'; b.dataset.k = 'ride'; show = true; }
    else if (!(T && T.st === 'drive')) { if (!ROAD) buildRoad(); if (roadCellNear(h.x, h.y, 6) >= 0) { b.textContent = '軽トラを呼ぶ'; b.dataset.k = 'call'; show = true; } }
  }
  b.classList.toggle('show', show);
}
$('bTruck').onclick = () => {
  if (!S || S.over) return; const b = $('bTruck');
  if (b.dataset.k === 'ride') {
    S.byTruck = true; const a = S.h.carry;
    if (a) { logEv(`${a.name}を軽トラに積んだ`); S.truck.load = isHK() ? (a.sp === 'ezoshika' ? 'truck_hk_deer' : a.sp === 'higuma' ? 'truck_hk_bear' : 'truck_hk_empty') : a.sp === 'deer' || a.sp === 'kyon' ? 'truck_deer' : SP[a.sp].boar ? 'truck_boar' : 'truck_empty'; S.loaded = true; b.classList.remove('show');
      card(isHK() ? 'assets/hk/card_truck_hk.jpg' : isSK() ? 'assets/sk/card_truck_sk.jpg' : 'assets/card_truck.jpg', '軽トラに積んだ', `${a.name}を荷台に載せた。もう重くない。<br>このまま乗って小屋へ帰る。`, [['小屋へ帰る', () => { closeCard(); logEv('軽トラで小屋へ帰った'); enterBase(); }]]);
    } else { logEv('軽トラで小屋へ帰った'); enterBase(); }
  }
  else callTruck();
};
// ---------- 現場処理（放血・内臓出し）----------
// 数値は初期値（指示書 09）：処理時間 小物10・鹿/イノブタ20・猪/熊30分、運搬 速度×0.8・体力×1.25
const BIG = { boar: 1, deer: 1, bear: 1, ezoshika: 1, higuma: 1, oboar: 1, yboar: 1, reddeer: 1, pboar: 1, argali: 1 };
// 運ぶ負担：熊はとても重く、中物は軽い。内臓を出すと軽くなる
function carryK(a, k) {
  if (!a || S.loaded) return 1;
  // 北海道はソリに載せて引く。雪の上はよく滑り、林や岩場は重い。ヒグマはとても重い
  if (isHK()) {
    const t = terrain(S.h.x, S.h.y), surf = t === 'path' || t === 'pasture' || t === 'crust' || t === 'ice' ? 1 : t === 'powder' || t === 'marsh' ? 0.9 : t === 'conif' ? 0.8 : t === 'owater' ? 0.7 : 0.65;
    const wt = a.sp === 'higuma' ? 0.72 : SP[a.sp].cls === 'mid' ? 1.08 : 1;
    if (k === 'speed') return Math.min(0.95, (a.dressed ? 0.85 : 0.75) * surf * wt);
    return (a.dressed ? 1.15 : 1.35) * (a.sp === 'higuma' ? 1.3 : 1);
  }
  if (isSK()) return skCarryK(a, k); if (isMT()) return mtCarryK(a, k); if (isPT()) return k === 'speed' ? 0.72 : 1.3;
  const c = a.sp === 'bear' ? [0.55, 0.7, 1.9, 1.4] : SP[a.sp].cls === 'mid' ? [0.85, 0.92, 1.2, 1.1] : [0.65, 0.8, 1.6, 1.25];
  return k === 'speed' ? (a.dressed ? c[1] : c[0]) : (a.dressed ? c[3] : c[2]);
}
function dressMin(a) { const m = SP[a.sp].cls === 'mid' ? 10 : a.sp === 'ezoshika' ? 25 : a.sp === 'higuma' || a.sp === 'oboar' ? 40 : a.sp === 'yboar' ? 15 : a.look === 'inobuta' || a.sp === 'deer' ? 20 : 30; return Math.round(m * (isHK() && tStage(S.h.temp) >= 2 ? 1.3 : 1)); }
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
  if (isSK()) lodgeTake(a); S.h.carry = a; S.sled = null; S.animals.splice(S.animals.indexOf(a), 1);
  if (!dressed && BIG[a.sp]) logEv(`${a.name}を処理せずに運んだ（現場処理をしなかった）`);
  S.drag = false; const how = isMT() ? (a.pack ? '背負った' : '引き皮に縛って引く') : isHK() ? 'ソリに載せて引く' : isSK() ? '背負子に縛って背負った' : SP[a.sp].boar ? '背負った' : '引きずって運ぶ';
  if (isHK() && !G.sledTip) { G.sledTip = true; setTimeout(() => card('assets/hk/card_sled.jpg', 'ソリで引いて帰る', `${a.name}をソリに縛りつけた。雪の上はよく滑るが、林の中や岩場では重い。<br>牧草地の農道まで出れば軽トラを呼べる。`, [['引いていく', closeCard]]), 50); }
  if (isSK() && !G.packTip) { G.packTip = true; setTimeout(() => card('assets/sk/card_pack.jpg', '背負子で下ろす', `${a.name}を背負子に縛りつけた。<br><b>背負う</b>：登りでも進めるが、斜面で足を滑らせやすい。<br><b>引きずる</b>：下りは速く滑りにくいが、登りはほとんど進まない。<br>右下のボタンでいつでも替えられる。林道まで出れば軽トラを呼べる。`, [['下ろしていく', closeCard]]), 50); }
  toast(`${mins ? `${mins}分かけて内臓を出した。` : ''}${a.name}を${how}。${dressed ? '軽くなった。' : '重い。肉が傷む前に運ぼう。'}<br>小屋へ帰るか、${isSK() ? '林道' : '山道'}まで出て軽トラを呼ぶ`.replace(/<br>小屋へ帰るか.*/, isMT() ? '<br>小屋まで、踏み跡をたどって下ろす' : '$&'), 3.4);
}
// 鮮度：処理しない大物は60分を超えると減り始め、120分で半量（気温が高い条件では1.5倍で進む）
function warmNow() { if (cold()) return false; const hr = S.min / 60; return (hr >= 10 && hr < 15) || G.date[1] === 11; }
function freshK(a) {
  if (a.hungK != null) return a.hungK;
  if (a.overdue) return 0.6; // 見回りが遅れた罠の獲物は肉が傷んでいる
  if (a.dressed || !BIG[a.sp]) return 1;
  const t = a.age || 0;
  if (cold()) return t <= 120 ? 1 : Math.max(0.5, 1 - 0.5 * (t - 120) / 120); // 北海道の冬は肉が傷みにくい
  return t <= 60 ? 1 : t <= 120 ? 1 - 0.5 * (t - 60) / 60 : Math.max(0.25, 0.5 - 0.25 * (t - 120) / 60);
}

// ---------- 視界 ----------
const _near = [];
// 日の短さ：北海道は日没が早い。[暗くなり始め, 「日が傾いた」, 夜]
const DUSK = () => isMN() ? (G.date[1] === 10 ? [17.6, 17.9, 18.9] : [16.6, 16.9, 17.9]) : isPT() ? [17.8, 18, 19] : isMT() ? [15.6, 15.8, 16.8] : isHK() ? [15.2, 15.4, 16.4] : [16.3, 16.6, 17.5];
const sightBase = () => isMN() ? (S.ride ? 112 : S.prone ? 92 : 96) : S.prone ? 30 : 60, lowEye = () => S.ride ? 'ride' : S.prone && !isMN();
function sightRange() { const hh = S.min / 60, D0 = DUSK()[0]; const dusk = hh > D0 ? Math.max(0.45, 1 - (hh - D0) * 0.6) : hh < 6.9 ? 0.75 : 1; return sightBase() * dusk * wxVis(); }
function castRays() {
  const h = S.h, bino = S.bino, N = bino ? 1440 : 720, R0 = sightRange(), RB = 200 * (sightRange() / sightBase()), cone = 0.2;
  if (!S.rays || S.rays.length !== N) S.rays = new Float32Array(N);
  const rays = S.rays;
  for (let i = 0; i < N; i++) { const a = i / N * TAU; rays[i] = bino ? (angDiff(a, h.face) < cone ? RB : 14) : R0; }
  const reach = bino ? RB : R0;
  occNear(h.x, h.y, reach, _near);
  for (const o of _near) {
    if ((o.low && lowEye() !== true) || (S.ride && o.k === 'bush')) continue;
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
      const t = proj + (WD.mn ? 0.8 : -1) * Math.sqrt(o.r * o.r - perp2); if (t > 0 && t < rays[i]) rays[i] = t;
    }
  }
  S.rayN = N;
}
function isVisible(x, y) {
  if (S.ea && mnSky(x, y)) return true; if (!S.rays) return false; const h = S.h, dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy);
  if (d < 2.2) return true;
  const N = S.rayN; let a = Math.atan2(dy, dx); if (a < 0) a += TAU; const i = Math.round(a / TAU * N) % N;
  return d < S.rays[i] + 0.4;
}

// ---------- 音・匂い・足跡 ----------
function stepSound() {
  const t = terrain(S.h.x, S.h.y), v = (S.gait === 'walk' ? 0.32 : 0.12) * (S.h.carry ? 1.2 : 1);
  const name = G.snow === 2 || (cold() && t !== 'owater' && t !== 'mtwater') ? 'step_snow' : t === 'path' ? 'step_dirt' : t === 'mud' || t === 'water' || t === 'owater' || t === 'nuta' || t === 'clearw' || t === 'ptwat' ? 'step_mud' : 'step_grass';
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
  else if (kind === 'yelp') whAt('yelp', x, y, hx, hy, 220);
  else if (kind === 'clang') whAt('clang', x, y, hx, hy, 190);
  else if (kind === 'wire') whAt('wire', x, y, hx, hy, 130);
  else if (kind === 'dogbark') whAt('bark', x, y, hx, hy, 320);
  else if (kind === 'howl') whAt('howl', x, y, hx, hy, 420);
  else if (kind === 'mwh') whAt('mwhistle', x, y, hx, hy, 300);
  else if (kind === 'bell') whAt('bell', x, y, hx, hy, 330);
  else if (kind === 'guan') whAt('guanaco', x, y, hx, hy, 300);
  else if (kind === 'quack') { whAt('flush', x, y, hx, hy, 200, { vol: 0.6 }); whAt('quack', x, y, hx, hy, 220); }
  else if (kind === 'whoop') { whAt('flush', x, y, hx, hy, 200, { vol: 0.5 }); whAt('whoop', x, y, hx, hy, 300); }
  else if (kind === 'charge' && SP[sp].bear) whAt('roar', x, y, hx, hy, 200);
  else if (kind === 'flush') whAt('flush', x, y, hx, hy, 200);
  else if (kind === 'flee') { whAt('hoof', x, y, hx, hy, 150, { rate: SP[sp].boar ? 0.8 : 1.1 }); if (SP[sp].boar && rnd() < 0.3) whAt('boar_grunt', x, y, hx, hy, 120); }
  else if (kind === 'charge') whAt('boar_grunt', x, y, hx, hy, 160);
  else if (kind === 'step') { if (SP[sp].bear && rnd() < 0.25) whAt('growl', x, y, hx, hy, 60); else if (SP[sp].boar && rnd() < 0.35) whAt('boar_snort', x, y, hx, hy, 50); else whAt('step_grass', x, y, hx, hy, 45, { rate: 0.8 }); }
  else if (kind === 'rustle') { whAt('rustle', x, y, hx, hy, 40); if (SP[sp].boar) whAt('boar_grunt', x, y, hx, hy, 60); }
}
// 音の種類ごとに、猟師に届く距離（吹雪の風は音を消す）
function hearOf(k) { const base = k === 'dogbark' ? 320 : k === 'bell' ? 330 : k === 'howl' ? 420 : k === 'mwh' ? 300 : k === 'guan' ? 300 : k === 'clang' ? 190 : k === 'wire' ? 130 : k === 'bark' || k === 'kyon' || k === 'monkey' || k === 'caw' || k === 'yelp' || k === 'quack' ? 240 : k === 'whoop' ? 300 : k === 'flee' || k === 'charge' ? 150 : k === 'flush' ? 200 : k === 'step' ? 55 : 40; return base * wxHearK(); }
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
  const h = S.h, t = terrain(h.x, h.y), base = S.prone ? 6 : S.gait === 'walk' ? 24 : 8;
  let k = TERR[t].noise; if (WD.inBamboo(h.x, h.y)) k *= 1.5; else if (WD.inBush(h.x, h.y)) k *= 1.3;
  const ds = Math.abs(h.x - WD.streamX(h.y)); if (ds < 14) k *= 0.35 + 0.65 * ds / 14;
  k *= 1.05 - 0.2 * (S.wind.str - 1);
  if (S.sw && t !== 'clearw' && t !== 'kawara') k *= S.sw.dry;
  return base * k * (h.carry ? 1.3 : 1) * (G.buff === 'quiet' ? 0.8 : 1) * (G.snow === 2 ? 0.7 : 1) * wxHearK(); // 積もった雪は足音を吸う。吹雪の風は音をかき消す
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
  if (a.st === 'down' || a.st === 'held') return; if (a.sp === 'marmot') { mnMarmot(a, dt, pre); return; } if (a.sp === 'wolf' && mnWolf(a, dt, pre)) return;
  if (a.st === 'trapped') { a.anim += dt; a.rustleT -= dt; if (a.rustleT <= 0 && isSK() && a.trap) { if (!pre) trapNoise(a); else a.rustleT = 3; } else if (a.rustleT <= 0) { a.rustleT = 2 + rnd() * 3; if (!pre) ripple(a.x, a.y, SP[a.sp].boar ? 9 : 6, 'rustle', a.sp); } if (!pre && Math.hypot(h.x - a.x, h.y - a.y) < 14) a.face = Math.atan2(h.y - a.y, h.x - a.x); return; }
  a.chargeCD = Math.max(0, a.chargeCD - dt); a.anim += dt;
  if (a.bayed) { if (S.dog && S.dog.tgt === a && S.dog.st === 'bay') { a.tx = null; a.st = 'feed'; a.face = Math.atan2(S.dog.y - a.y, S.dog.x - a.x); return; } a.bayed = false; }
  if (a.fly) { const f = a.fly; f.t += dt; const k = Math.min(1, f.t / f.dur); a.x = f.x0 + (f.x1 - f.x0) * k; a.y = f.y0 + (f.y1 - f.y0) * k; if (k >= 1) { a.fly = null; a.st = 'feed'; a.alert = 1; a.home = [a.x, a.y]; } return; }
  if (!pre && a.st !== 'flee' && a.st !== 'charge') {
    a.senseT = (a.senseT || 0) - dt;
    if (a.senseT <= 0) {
      a.senseT = 0.25; const d = Math.hypot(h.x - a.x, h.y - a.y), moving = h.moving;
      const rng = (S.prone ? s.sight[2] : moving ? s.sight[0] : s.sight[1]) * (sightRange() / sightBase()) * (a.learned ? 1.4 : 1);
      if (d < rng && angDiff(Math.atan2(h.y - a.y, h.x - a.x), a.face) < s.fov / 2 && losClear(a.x, a.y, h.x, h.y, S.prone)) { a.alert += (moving ? (S.gait === 'walk' ? 0.55 : 0.25) : 0.1) * (1.15 - d / rng); a.threat = { x: h.x, y: h.y }; }
      if (s.smell) for (const p of S.scent) { if (Math.abs(p.x - a.x) < s.smell && Math.abs(p.y - a.y) < s.smell && Math.hypot(p.x - a.x, p.y - a.y) < s.smell) { a.alert += 0.9 * (1 - p.age / 100); a.threat = { x: h.x, y: h.y }; a.smelled = 2; break; } }
      for (const g of S.guts) { const gd = Math.hypot(g.x - a.x, g.y - a.y); if (gd < 35) { a.alert += 0.25 * (1 - gd / 35); if (!a.threat) a.threat = { x: g.x, y: g.y }; } }
      if (s.flush && d < (S.prone ? s.flush[0] : S.gait === 'walk' ? s.flush[1] : s.flush[2])) a.alert = 3;
      a.alert = Math.max(0, a.alert - 0.05); a.smelled = Math.max(0, (a.smelled || 0) - 0.25);
    }
  }
  const d = Math.hypot(h.x - a.x, h.y - a.y);
  // 熊は出会いがしら（近くで気づいた時）にも、半分近くは向かってくる
  if (!pre && s.bear && !a.wounded && !a.bluff && a.st !== 'flee' && a.st !== 'charge' && d < 12 && a.alert >= 2) { a.bluff = true; if (rnd() < 0.45) { a.st = 'charge'; ripple(a.x, a.y, 16, 'charge', a.sp); toast(`<b>${s.name}が向かってくる！</b>`, 1.8); } }
  if (!pre && a.wounded && (SP[a.sp].boar || s.bear) && a.st !== 'flee' && a.st !== 'charge' && d < 10 + 4 * (a.fer || 0) && !S.prone && a.chargeCD <= 0) { a.st = 'charge'; ripple(a.x, a.y, 14, 'charge', a.sp); toast('<b>突進してくる！</b>', 1.6); }
  if (a.alert >= 3 && a.st !== 'flee' && a.st !== 'charge') startFlee(a);
  if (a.st === 'charge' && isSK() && !pre && dogBlock(a)) return; if (a.st === 'charge' && isMT() && !pre && mtBlock(a)) return;
  if (a.st === 'charge') {
    a.tx = h.x; a.ty = h.y; moveA(a, 8, dt);
    if (d < 1.6) { if (!S.prone) { h.hp -= mtGuard(a) * (s.dmg || 40) * (1 + 0.2 * (a.fer || 0)); S.flash = 0.3; toast(s.bear ? `${s.name}の爪がかすめた！` : '突き上げられた！', 1.8); } else toast('伏せてかわした', 1.6); a.st = 'feed'; a.alert = 2.2; a.chargeCD = 5; a.tx = a.x + (a.x - h.x) * 6; a.ty = a.y + (a.y - h.y) * 6; }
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
      const kind = a.sp === 'guanaco' ? 'guan' : a.sp === 'argali' || a.sp === 'reddeer' || a.sp === 'deer' || a.sp === 'ezoshika' ? 'bark' : a.sp === 'kyon' ? 'kyon' : a.sp === 'monkey' ? 'monkey' : a.sp === 'crow' ? 'caw' : a.sp === 'fox' ? 'yelp' : null;
      if (kind) { a.lastBark = S.t; ripple(a.x, a.y, 34, kind, a.sp); if (kind === 'guan' && !pre) ptAlarm(a);
        // 群れの鹿は、一頭の警戒声で群れごと身構える
        if (s.herd) for (const o of S.animals) if (o !== a && o.sp === a.sp && o.st !== 'down' && o.st !== 'trapped' && Math.hypot(o.x - a.x, o.y - a.y) < 70) { o.alert += 1; o.threat = a.threat; }
        // 猿とカラスは仲間に知らせる
        if (kind === 'monkey' || kind === 'caw') for (const o of S.animals) if (o !== a && o.st !== 'down' && o.st !== 'trapped' && Math.hypot(o.x - a.x, o.y - a.y) < (kind === 'monkey' ? 70 : 50) && (kind === 'caw' || o.sp === 'monkey')) { o.alert += kind === 'monkey' ? 1.2 : 0.5; o.threat = a.threat; }
      }
    } return; }
  if (a.alert >= 1) { a.tx = null; return; }
  const storm = (cold() && S.wx && S.wx.lv >= 3) || (S.sw && S.sw.st === 'heavy' && !s.boar);
  if (a.st === 'rest') { a.restT = (a.restT || 0) + dt; if (!a.wounded && a.restT > 300 && !storm) a.st = 'feed'; else return; }
  // 吹雪の間、獣は風を避けて伏せる
  if (storm && s.cls !== 'bird' && s.cls !== 'obs' && rnd() < dt * 0.04) { a.st = 'rest'; a.restT = 0; a.tx = null; return; }
  if (a.tx == null) {
    a.wait -= dt;
    a.rustleT -= dt; if (a.rustleT <= 0) { a.rustleT = 3 + rnd() * 5; if (!pre) ripple(a.x, a.y, SP[a.sp].boar ? 6 : 3.5, 'rustle', a.sp); }
    if (a.wait <= 0) { const r = s.roam != null ? s.roam : s.cls === 'bird' ? 10 : a.sp === 'monkey' ? 35 : 28, ang = rnd() * TAU, rr = rnd() * r; a.tx = Math.max(3, Math.min(W.w - 3, a.home[0] + Math.cos(ang) * rr)); a.ty = Math.max(3, Math.min(W.h - 3, a.home[1] + Math.sin(ang) * rr)); a.wait = 4 + rnd() * 9; }
  } else { moveA(a, s.walk, dt); a.stepT -= dt; if (a.stepT <= 0) { a.stepT = 1.4; if (!pre) ripple(a.x, a.y, s.step, 'step', a.sp); } }
}
function startFlee(a) {
  const s = SP[a.sp], th = a.threat || S.h;
  if (s.flies) {
    const ang = Math.atan2(a.y - th.y, a.x - th.x) + (rnd() - 0.5) * 0.8, L = 70 + rnd() * 40;
    a.fly = { x0: a.x, y0: a.y, x1: Math.max(5, Math.min(W.w - 5, a.x + Math.cos(ang) * L)), y1: Math.max(5, Math.min(W.h - 5, a.y + Math.sin(ang) * L)), t: 0, dur: L / s.run };
    a.face = ang; ripple(a.x, a.y, 26, a.sp === 'crow' ? 'caw' : s.call || 'flush', a.sp);
    for (const o of S.animals) if (o !== a && !o.fly && o.st !== 'down' && Math.hypot(o.x - a.x, o.y - a.y) < 55) { o.alert += 0.9; o.threat = { x: a.x, y: a.y }; }
    return;
  }
  a.st = 'flee'; const ang = Math.atan2(a.y - th.y, a.x - th.x) + (rnd() - 0.5) * 0.6, L = a.wounded ? 70 + rnd() * 40 : 140 + rnd() * 80;
  a.tx = Math.max(4, Math.min(W.w - 4, a.x + Math.cos(ang) * L)); a.ty = Math.max(4, Math.min(W.h - 4, a.y + Math.sin(ang) * L));
  if (isPT() && !S.pre) ptFlee(a);
  if (a.wounded && WD.BAMBOO_GROVES.length && a.pocket == null) { const g = WD.BAMBOO_GROVES.slice().sort((p, q) => Math.hypot(p[0] - a.tx, p[1] - a.ty) - Math.hypot(q[0] - a.tx, q[1] - a.ty)).at(0); if (Math.hypot(g[0] - a.x, g[1] - a.y) < 160) { a.tx = g[0]; a.ty = g[1]; } }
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
  if (!press || press.checked || S.aim || S.sketch || press.moved || S.over) return;
  if (performance.now() - press.t < 300) return;
  press.checked = true;
  const m = toWorld(press.x, press.y), a = press.a && S.animals.includes(press.a) && isVisible(press.a.x, press.a.y) ? press.a : visibleAnimalNear(m, 34 / S.cam.z + 2);
  if (!a || a.st === 'down') return;
  if (isMN() && mnGate(a)) return;
  // 観察枠：見つめ続けて3秒でスケッチ（双眼鏡でもよい）
  if (SP[a.sp].cls === 'obs') { S.sketch = { a, t: 0 }; S.h.tx = null; toast(`${SP[a.sp].name}を見つめてスケッチする…（指を離さずに3秒）`, 2); return; }
  if (a.sp === 'guanaco') { S.sketch = { a, t: 0 }; S.h.tx = null; toast('グアナコは撃てない。見つめてスケッチする…（3秒）', 2); return; }
  if (isMT() && a.sp === 'kamoshika' && a.known) { S.sketch = { a, t: 0 }; S.h.tx = null; toast('カモシカだ。銃は向けない。見つめてスケッチする…（3秒）', 2); return; }
  if (S.h.carry || (S.bino && !(G.mode === 'gun' && (G.gun === 'rifle' || G.gun === 'long')))) return;
  if (a.st === 'trapped') { walkTo(a.x, a.y + 2, () => checkTrap(a.trap)); return; }
  if (G.mode === 'trap') { toast('罠猟の日は銃を持っていない', 1.8); return; }
  if (!canShoot(a.sp) && !(isMT() && a.sp === 'kamoshika' && inSeason())) { toast(`猟期外。${SP[a.sp].name}は撃てない（観察だけ）`, 2.2); return; }
  if (G.inv[G.ammo] <= 0) { toast(`${AMMOD[G.ammo].full}がない。${gunOf().ammo.length > 1 ? '下のボタンで弾を替えるか、' : ''}小屋で補充する`, 2.4); return; }
  S.h.tx = null; S.aim = { a, t: 0, off: { x: 0, y: 0 }, sx: press.x, sy: press.y, still: 0 }; if (!S.ride) S.h.face = Math.atan2(a.y - S.h.y, a.x - S.h.x);
  if (navigator.vibrate) navigator.vibrate(10);
}
function aimR() {
  const a = S.aim.a, d = Math.hypot(a.x - S.h.x, a.y - S.h.y);
  const posture = S.ride ? 0.3 : S.prone ? 0 : S.gait === 'stalk' ? 0.25 : 0.45, mv = a.st === 'flee' || a.st === 'charge' || a.fly ? 0.9 : a.tx != null ? 0.25 : 0, tired = (100 - S.h.hp) * 0.004;
  const base = 0.12 + d * 0.009 + posture + mv + tired, breath = 0.5 + 0.5 * Math.cos(S.aim.t * 2.2);
  // ライフルは15mより近いと取り回しにくく、輪が広がる
  const close = G.ammo === 'rifle' && d < 15 ? 1.6 : 1;
  // 北海道編：指を止めると息を止め、輪がいちばん小さくなる。長く止めると苦しくなって震える
  let bk = 0.5 + 1.0 * breath, hk = 1;
  if (isMT()) hk = (tStage(S.h.temp) >= 2 ? 1.35 : 1) * (S.wx.lv >= 3 ? 1.25 : 1) * (G.gunReady === false ? 1.2 : 1);
  if (isPT()) hk = (1 + 0.7 * (S.gust || 0)) * (tStage(S.h.temp) >= 2 ? 1.3 : 1) * (G.gunReady === false ? 1.25 : 1);
  if (isMN()) { bk = mnBk(); hk = mnHk(); }
  if (S.sw) hk = S.sw.aim * (G.gunReady === false ? 1.2 : 1);
  if (isHK()) { bk = breathK(); hk = (tStage(S.h.temp) >= 2 ? 1.35 : 1) * (S.wx.lv >= 3 ? 1.2 : 1) * (G.gunReady === false ? 1.2 : 1); }
  return base * bk * SZ * (G.buff === 'focus' ? 0.8 : 1) * AMMOD[G.ammo].spread * close * hk;
}
function breathK() { const A = S.aim, br = 0.5 + 0.5 * Math.cos(A.t * 2.2); if (A.still < 0.6) return 0.5 + br; const ht = A.still - 0.6; return ht < 2.5 ? 0.45 : Math.min(1.9, 0.45 + (ht - 2.5) * 0.55); }
function breathState() { if (!isHK() || !S.aim) return ''; const A = S.aim; return A.still < 0.6 ? '' : A.still - 0.6 < 2.5 ? '息を止めた' : '息が続かない'; }
// 横風：弾は風下へ流れる（距離の2乗に比例）。北海道編だけ。単位は画面上のメートル
const DRIFTK = { rifle: 0.25, slug: 0.5, large: 0.4, small: 0.4, air: 0.75 };
function crossWind(a) { if (!isHK()) return { n: { x: 0, y: 0 }, cw: 0 }; const h = S.h, d = Math.hypot(a.x - h.x, a.y - h.y) || 1, ux = (a.x - h.x) / d, uy = (a.y - h.y) / d, n = { x: -uy, y: ux }; const wx = Math.cos(S.wind.dir) * S.wx.wind, wy = Math.sin(S.wind.dir) * S.wx.wind; return { n, cw: wx * n.x + wy * n.y }; }
function driftOf(a) { const { n, cw } = crossWind(a), d = Math.hypot(a.x - S.h.x, a.y - S.h.y), m = cw * (d / 100) ** 2 * (DRIFTK[G.ammo] || 0.3); return { x: n.x * m, y: n.y * m, m }; }
function vitalOf(a) { const L = SP[a.sp].len * SZ; return { x: a.x + Math.cos(a.face) * L * 0.2, y: a.y + Math.sin(a.face) * L * 0.2 }; }
function fire() {
  const a = S.aim.a, h = S.h, d = Math.hypot(a.x - h.x, a.y - h.y), am = G.ammo, AD = AMMOD[am], RG = AD.range, gun = gunOf();
  if (d > RG) { toast(`遠すぎる。${AD.full}は${RG}mまで`, 2); return; }
  if (!a.fly && (!isVisible(a.x, a.y) || !losClear(h.x, h.y, a.x, a.y, lowEye()))) { toast('射線が通らない', 1.6); return; }
  if (dogInLine(a)) { toast(`<b>${isMT() ? 'リキ' : 'ゴン'}が射線に近い。撃てない</b>`, 1.8); return; }
  if (S.ride && !mnArc(a)) { toast('弓は真正面と真後ろへは引けない', 1.6); return; }
  const r = aimR(); S.shots++; G.inv[am]--; S.flash = am === 'arrow' ? 0 : am === 'air' ? 0.08 : 0.25;
  const v = vitalOf(a), off = S.aim.off || { x: 0, y: 0 }, dr = driftOf(a), an = rnd() * TAU, rr = r * Math.sqrt(rnd()), px = v.x + off.x + dr.x + Math.cos(an) * rr, py = v.y + off.y + dr.y + Math.sin(an) * rr;
  S.lastShot = { x: px, y: py, t: 1.2 };
  // 発砲音：銃ごとに届く距離が違う（空気銃は小さい）
  if (isPT()) { ptSpook(h.x, h.y); const g0 = ptStray(px, py, Math.hypot(px - a.x, py - a.y) < 1); if (g0) { whSnd('shot_rifle', {}); ptGuanaco(g0); return; } }
  hunterNoise(gun.noise * (isPT() ? 1 - 0.45 * (S.gust || 0) : 1) * (S.sw ? Math.max(0.5, S.sw.mask) : 1), 'shot'); whSnd(am === 'air' ? 'shot_air' : am === 'arrow' ? 'bow' : G.gun === 'rifle' || G.gun === 'long' ? 'shot_rifle' : 'shot_shotgun', { vary: 0.04 });
  const scare = am === 'arrow' ? 12 : am === 'air' ? 25 : 160; if (isMT() && am !== 'air') avShot();
  for (const o of S.animals) if (SP[o.sp].flies && !o.fly && o !== a && Math.hypot(o.x - h.x, o.y - h.y) < scare) { o.alert = 3; o.threat = { x: h.x, y: h.y }; }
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
    else if (am === 'arrow') res = body ? (vital && d <= 32 ? 'kill' : 'wound') : 'miss', why = d > 32 ? '矢は32mを超えると急所でも倒れにくい。' : '';
    else if (am === 'large') res = body ? (vital && d <= 25 ? 'kill' : 'wound') : 'miss', why = d > 25 ? '大粒散弾は25mを超えると急所でも倒れにくい。' : '';
    else res = body ? (vital ? 'kill' : 'wound') : 'miss';
  }
  if (isMN()) mnShot(a, res);
  if (isMT() && a.sp === 'kamoshika') { if (res !== 'miss') { serowShot(a); return; } a.known = true; a.alert = 3; a.threat = { x: h.x, y: h.y }; toast('<b>外れた。……カモシカだった。</b>背筋が冷えた', 3); logEv('影を撃って外した。カモシカだった'); return; }
  if (res === 'kill' || res === 'spoil') {
    kill(a);
    if (res === 'spoil') { a.spoiled = true; toast(`仕留めたが、${AD.full}で肉がほとんど残らない`, 3); }
    else toast(`<b>${a.name}を仕留めた</b>。タップして回収`, 3);
  } else if (res === 'wound') { wound(a); toast(`手負いにした（${a.name}）。血痕を残して逃げた<br>${why}すぐ追うか、時間を置くか`, 3.4); }
  else { toast('外した', 1.6); logEv(`${a.name}を撃って外した`); }
}
function kill(a) {
  a.st = 'down'; a.fly = null; a.tx = null; a.age = 0; a.dressed = false;
  if (a.trap) { if (isSK()) { trapGo(a.trap, 'TAKE', { a }); a.trap.seenSt = a.trap.st; } else a.trap.caught = null; a.trap = null; }
  G.pop = G.pop.filter(p => p.id !== a.pid); dexAdd(a, 'taken'); logEv(`${a.name}を仕留めた`); if (isSK()) skKilled(a); if (isMT() && a.sp === 'bear') { a.kg = Math.round(55 + rnd() * 60); if (S.dog && S.dog.tgt === a) rk().trust = Math.min(100, rk().trust + 6); }
  if (SP[a.sp].cls === 'bird') S.feathers.push({ x: a.x, y: a.y, rot: rnd() * TAU });
  if (BOUNTY[a.sp]) logEv(`${a.name}は特定外来生物。報奨金の対象`);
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
  if (cold() && S.wx) { updWeather(); S.wind.dir = S.wxp.dir + Math.sin(S.t * 0.021) * 0.35 + Math.sin(S.t * 0.071) * 0.12; S.wind.str = Math.min(3, 0.6 + S.wx.wind / 5); whWind(Math.max(0, (S.wx.wind - 3) / 16)); }
  else if (isSK()) skUpdateSky(dt);
  else if (isPT() || isMN()) ptWind(dt);
  else { S.wind.dir = 0.15 + Math.sin(S.t * 0.021) * 0.55 + Math.sin(S.t * 0.071) * 0.15; S.wind.str = 1 + 0.35 * Math.sin(S.t * 0.05); }
  if (h.read > 0) h.read -= dt;
  h.moving = false;
  const mag = stick ? Math.hypot(stick.x, stick.y) : 0;
  if (S.dress || S.cutT > 0 || S.mateT > 0 || S.hurtT > 0) { /* 処理中は動けない */ }
  else if (stick && mag > 0.18) {
    if (S.bino) h.face = Math.atan2(stick.y, stick.x);
    else if (S.prone && !isPT()) { if (!S.proneWarn) { S.proneWarn = 1; toast('伏せたままでは動けない。「起きる」を押す', 1.8); } }
    else if (!S.aim || S.ride) { h.tx = null; h.onArrive = null; stepHunter(Math.atan2(stick.y, stick.x), Math.min(1, (mag - 0.18) / 0.62), dt, false); }
  } else S.proneWarn = 0;
  if (h.tx != null && (!S.prone || isPT()) && !(S.cutT > 0 || S.mateT > 0 || S.hurtT > 0) && !S.bino && (!S.aim || S.ride) && !S.dress) {
    const dx = h.tx - h.x, dy = h.ty - h.y, L = Math.hypot(dx, dy);
    if (L < 0.3) { h.tx = null; const cb = h.onArrive; h.onArrive = null; if (cb) cb(); }
    else stepHunter(Math.atan2(dy, dx), 1, dt, L);
  }
  if (h.trapT > 0) h.trapT -= dt;
  // 体力：歩くほど、夜ほど減る
  const gm = dt * 0.9, hr = S.min / 60;
  let drain = 0.035 + (h.moving ? (S.gait === 'walk' ? 0.05 : 0.03) : 0);
  if (h.carry) drain *= carryK(h.carry, 'hp'); if (hr >= DUSK()[2]) drain += 0.25; if (G.snow) drain *= G.snow === 2 ? 1.3 : 1.15; if (G.buff === 'warm') drain *= 0.65;
  if (cold()) { updBody(dt); if (S.over) return; if (tStage(h.temp) >= 1) drain *= 1.15; if (h.moving && terrain(h.x, h.y) === 'powder' && !G.inv.snowshoe) drain *= 1.25; }
  if (isMN()) { mnBody(dt); if (S.over) return; if (S.ride) drain *= 0.75; }
  if (isPT()) { ptBody(dt); if (S.over) return; if (tStage(h.temp) >= 1) drain *= 1.15; }
  if (isSK()) drain *= skDrain(); if (isMT()) drain *= mtDrain();
  h.hp -= drain * gm;
  const wk = warmNow() ? 1.5 : 1;
  for (const a of S.animals) if (a.st === 'down' && !a.dressed) a.age = (a.age || 0) + gm * wk;
  if (h.carry && !h.carry.dressed) h.carry.age = (h.carry.age || 0) + gm * wk;
  updateTruck(dt);
  if (hr >= DUSK()[1] && !S.duskT) { S.duskT = 1; toast('日が傾いてきた。帰り道を考える頃', 3); }
  if (hr >= DUSK()[2] && S.duskT === 1) { S.duskT = 2; toast('<b>暗くなった</b>。山の夜は体力を奪う。小屋へ急げ', 3.4); logEv('日没後も山にいた'); }
  if (!G.stipend && Math.hypot(h.x - HUT.x, h.y - HUT.y) > 30) { G.stipend = true; G.money += 6000; toast('活動費 6,000円が支給された', 2.4); logEv('活動費 6,000円を受け取った'); }
  const atHut = Math.hypot(h.x - HUT.x, h.y - HUT.y) < HUT.r + 7;
  $('bHut').classList.toggle('show', atHut && (!h.carry || atLodge())); if (atHut) $('bHut').textContent = atLodge() ? '猟師小屋に泊まる' : isPT() ? 'キャンプに入る' : '小屋に入る';
  if (isMT()) mtHutBtn(atHut); if (isPT()) ptHutBtn(atHut); if (isMN()) mnHutBtn(atHut);
  if (h.carry && atHut && !atLodge()) { enterBase(); return; }
  { const ex = WD.EXITS; if (ex.top && h.y < 2 && Math.abs(h.x - ex.top.x) < 14) { changeArea(ex.top.to); return; } if (ex.bottom && h.y > W.h - 2 && Math.abs(h.x - ex.bottom.x) < 14) { changeArea(ex.bottom.to); return; } }
  if (h.hp <= 0 && !S.over) { S.over = true; logEv('山で動けなくなった'); card('', '動けなくなった', `${S.min / 60 >= DUSK()[2] ? '夜の山で力尽きた。' : '体力が尽きた。'}<br>最後に小屋へ帰った時点からやり直す。`, [['つづきから', continueGame], ['タイトルへ', toTitle]]); }
  S.scentT = (S.scentT || 0) - dt;
  if (S.scentT <= 0) { S.scentT = 0.3; S.scent.push({ x: h.x, y: h.y, age: 0, j: rnd() * TAU }); }
  const wvx = Math.cos(S.wind.dir) * 1.3 * S.wind.str, wvy = Math.sin(S.wind.dir) * 1.3 * S.wind.str;
  for (const p of S.scent) { p.age += dt; p.x += (wvx + Math.cos(p.j + p.age * 0.7) * 0.35) * dt; p.y += (wvy + Math.sin(p.j * 1.3 + p.age * 0.6) * 0.35) * dt; }
  S.scent = S.scent.filter(p => p.age < 100);
  for (const a of S.animals) { think(a, dt, false); if (!a.seenC && !a.fly && a.st !== 'down' && isVisible(a.x, a.y)) { a.seenC = 1; dexAdd(a, 'seen');
    // ヒグマはその日初めて目にした時に、立ち止まって考える間を取る
    if (a.sp === 'higuma' && !S.bearSeen && a.st !== 'trapped') { S.bearSeen = true; const d = Math.round(Math.hypot(a.x - h.x, a.y - h.y)); S.h.tx = null; logEv(`ヒグマを${d}m先に見た`); card('assets/hk/card_bear.jpg', `ヒグマだ（${d}m）`, `${d < 30 ? '近い。' : ''}まだこちらに気づいていないかもしれない。風下を保ち、背中を見せずに離れるか、確実に仕留められる距離と射線を選ぶ。<br>手負いにすると、向かってくる。`, [['息をひそめる', closeCard]]); return; } } }
  if (isMT()) { mtUpdate(dt); if (S.over) return; } if (isPT()) ptUpdate(dt); if (isMN()) mnUpdate(dt);
  if (isSK()) { trapClock(dt); skSightCard(); updateDog(dt); if (S.over) return; }
  tryAim(); if (S.aim && S.aim.a) { S.aim.t += dt; S.aim.still += dt; }
  if (S.sketch) { const K = S.sketch, a = K.a; if (!press || a.fly || a.st === 'flee' || !S.animals.includes(a) || !isVisible(a.x, a.y)) { toast(`${a.name}は行ってしまった`, 1.6); S.sketch = null; } else { K.t += dt; if (K.t >= 3) { const first = !G.sketch[a.sp]; G.sketch[a.sp] = (G.sketch[a.sp] || 0) + 1; whSnd('page', { vol: 0.7 }); toast(`<b>${a.name}をスケッチした</b>${first ? '。日誌に新しいページが増えた' : ''}`, 2.6); logEv(`${a.name}をスケッチした`); S.sketch = null; press = null; } } }
  for (const r of S.ripples) r.t += dt; S.ripples = S.ripples.filter(r => r.t < 1.6);
  for (const r of S.rings) r.t += dt; S.rings = S.rings.filter(r => r.t < (r.k === 'shot' ? 1.4 : 0.8));
  for (const r of S.taps) r.t += dt; S.taps = S.taps.filter(r => r.t < 0.5);
  if (S.flash > 0) S.flash -= dt; if (S.lastShot) { S.lastShot.t -= dt; if (S.lastShot.t <= 0) S.lastShot = null; }
  castRays();
  for (const p of S.prints) if (p.seen <= 0 && Math.hypot(p.x - h.x, p.y - h.y) < (S.prone ? 9 : 16) && isVisible(p.x, p.y)) p.seen = 1;
  for (const b of S.blood) if (b.seen <= 0 && Math.hypot(b.x - h.x, b.y - h.y) < 20 * (cold() && S.wx.lv >= 2 ? 0.8 : 1) && isVisible(b.x, b.y)) b.seen = 1;
  // 吹雪は足跡と血痕を埋める（Lv.3 は15分、Lv.4 は5分で消える）
  if (cold() && S.wx.lv >= 3) { S.buryT = (S.buryT || 0) - dt; if (S.buryT <= 0) { S.buryT = 1; const lim = S.wx.lv >= 4 ? 5 : 15; S.prints = S.prints.filter(p => S.min - p.t < lim); S.blood = S.blood.filter(b => S.min - b.t < lim); } }
  // 天気の変わり目を知らせる
  if (cold()) { const lv = S.wx.lv; if (lv !== S.lastLv) { if (S.lastLv != null) { const up = lv > S.lastLv; if (up || S.lastLv >= 2) toast(up ? ['', '粉雪が舞い始めた', '<b>雲が厚くなり、風が出てきた</b>。吹雪の予兆。帰り道を確かめる', '<b>吹雪になった</b>。足跡が埋まっていく。撃つのは難しい', '<b>ホワイトアウト</b>。何も見えない。すぐに戻れ'][lv] : lv <= 1 ? '吹雪が収まってきた' : '風が少し弱まった', 3.2); if (up && lv >= 2) logEv(`${hhmm(S.min)}、${WX_NAME[lv]}（Lv.${lv}）`); } S.lastLv = lv; } }
  const g = clampCam(camGoal()), k = Math.min(1, dt * 3);
  S.cam.x += (g.x - S.cam.x) * k; S.cam.y += (g.y - S.cam.y) * k; S.cam.z += (g.z - S.cam.z) * Math.min(1, dt * 2.5);
  const mm = Math.floor(S.min), hh = Math.floor(mm / 60), mi = mm % 60, ph = hh < 10 ? '朝' : hh < 14 ? '昼' : hh < 17 ? '夕' : '夜';
  $('clock').textContent = `${dStr(G)} ${String(hh).padStart(2, '0')}:${String(mi).padStart(2, '0')} ${ph}`;
  $('windTxt').textContent = dirName(S.wind.dir + Math.PI) + 'の風';
  $('windArrow').firstChild.style.transform = `rotate(${S.wind.dir}rad)`;
  $('hp').firstChild.style.width = Math.max(0, h.hp) + '%';
  if (cold()) {
    const st = tStage(h.temp); $('tBar').style.width = Math.max(0, Math.min(100, (h.temp - 33) / 4 * 100)) + '%'; $('tBar').style.background = TSTAGE[st][1];
    $('tTxt').textContent = `体温 ${h.temp.toFixed(1)}℃ ${TSTAGE[st][0]}`; $('wBar').style.width = h.wet + '%'; $('wTxt').textContent = h.wet > 2 ? `濡れ ${Math.round(h.wet)}%` : '乾いている';
    $('wxTxt').textContent = `天気 Lv.${S.wx.lv} ${WX_NAME[S.wx.lv]}・風 ${S.wx.wind.toFixed(0)}m/s・${Math.round(S.wx.air)}℃`; $('bTea').textContent = `お茶 ${S.tea}`;
  }
  if (isSK()) skHud(); if (isMT()) mtHud(); if (isPT()) ptHud(); if (isMN()) mnHud();
  $('purse').textContent = `${yen(G.money)}・${G.mode === 'gun' ? gunOf().name + '・' + AMMO[G.ammo] + G.inv[G.ammo] + (G.ammo === 'arrow' ? '本' : '発') + (isSK() ? '・罠' + G.inv.snare + '/' + G.inv.box : '') : 'くくり罠' + G.inv.snare + '・箱罠' + G.inv.box}${inSeason() ? isSK() || camp2() ? '' : '・猟期中' : '・猟期外（駆除のみ）'}`;
  { const tt = terrain(h.x, h.y); $('place').textContent = (S.area !== homeArea() ? window.AREA_NAME[S.area] + '・' : '') + (tt === 'path' ? WD.pathName : TERR[tt].name) + (WD.inBamboo(h.x, h.y) ? '・' + WD.groveName : WD.inBush(h.x, h.y) ? '・藪' : ''); }
}
function stepHunter(ang, power, dt, maxL) {
  const h = S.h; if (S.ride) { mnWant(ang, power, dt, maxL); return; }
  let sp = (S.prone ? 1.0 : S.gait === 'walk' ? 3.4 : 1.1) * carryK(h.carry, 'speed') * power;
  if (WD.inBamboo(h.x, h.y)) sp *= 0.5; else if (!WD.pt && WD.inBush(h.x, h.y)) sp *= 0.7;
  if (isHK()) { const t = terrain(h.x, h.y); if (t === 'powder' && !G.inv.snowshoe) sp *= 0.65; if (t === 'owater') sp *= 0.45; if (tStage(h.temp) >= 3) sp *= 0.75; if (S.wx.lv >= 3) sp *= 0.85; }
  if (isSK()) sp *= skStepK(ang); if (isMT()) sp *= mtSpeed(ang); if (isPT()) sp *= ptSpeed(ang);
  h.face = ang; h.anim += dt * power; const st = maxL ? Math.min(maxL, sp * dt) : sp * dt, nx = h.x + Math.cos(ang) * st, ny = h.y + Math.sin(ang) * st;
  if (!solidAt(nx, ny)) { h.x = nx; h.y = ny; }
  else { let ok = false; for (const off of [0.5, -0.5, 1.0, -1.0, 1.5, -1.5]) { const an = ang + off, qx = h.x + Math.cos(an) * st, qy = h.y + Math.sin(an) * st; if (!solidAt(qx, qy)) { h.x = qx; h.y = qy; ok = true; break; } } if (!ok && maxL) { h.tx = null; toast('岩か幹に阻まれた。少し横をタップ', 1.6); } }
  S.walked += st; h.moving = true; if (isMT()) trailStep(st);
  h.stepT -= dt * (0.4 + 0.6 * power); if (h.stepT <= 0) { h.stepT = S.gait === 'walk' ? 0.5 : 0.95; hunterNoise(stepNoise() * (0.55 + 0.45 * power), S.gait); stepSound(); if (isHK()) footHazard(); if (isSK()) skHazard(); if (isMT()) mtHazard(); if (isPT()) ptHazard(); }
}
// 足もとの危険：薄い氷を踏み抜く（濡れる）、凍った岩場で滑る
function footHazard() {
  const h = S.h, t = terrain(h.x, h.y), walk = S.gait === 'walk';
  if (t === 'ice' && rnd() < (walk ? 0.03 : 0.008) * (h.carry ? 1.5 : 1)) { h.wet = Math.min(100, h.wet + 55); hunterNoise(30, 'walk'); whSnd('step_mud', { vol: 0.9 }); S.flash = 0.15; toast('<b>氷を踏み抜いた！</b> 足が水に落ちて濡れた。体が冷える', 2.8); logEv('薄い氷を踏み抜いて濡れた'); }
  else if ((t === 'gorge' || t === 'ice') && walk && rnd() < 0.025) { h.hp -= 6; hunterNoise(25, 'walk'); whSnd('thud', { vol: 0.8 }); S.flash = 0.12; toast('凍った岩で足を滑らせた。忍び足なら滑りにくい', 2.4); }
}
// ---------- 描画 ----------
function animalSprite(a) {
  const L = a.look, sp = SP[a.sp];
  if (a.st === 'down') return [sp.cls === 'bird' ? a.sp + '_dead' : L + '_dead', true];
  if (sp.flySpr && a.fly) return [sp.flySpr, false];
  if (sp.cls === 'bird') return [a.fly ? (Math.floor(a.fly.t * 9) % 2 ? a.sp + '_flyA' : a.sp + '_flyB') : (sp.flock ? 'flock_' + a.sp : sp.swim && onWater(a) ? a.sp + '_swim' : a.sp + '_ground'), false];
  if (sp.cls === 'obs') return [a.tx != null || a.st === 'flee' ? sp.moveSpr || sp.idleSpr : sp.idleSpr, false];
  if (a.bell > 0 && L === 'rstag') return ['rstag_alert', false];
  if (L === 'wolf' && a.st !== 'flee' && a.st !== 'rest' && a.sp === 'wolf') { if (a.howl > 0) return ['wolf_howl', false]; if (a.bite) return ['wolf_leap', false]; if (S.pk && S.pk.st === 'ring' && !a.wounded) return [a.mv > 8 ? (Math.floor(a.anim * 6) % 2 ? 'wolf_run' : 'wolf_walkB') : a.mv > 0 ? (a.low && a.mv < 5 ? 'wolf_stalk' : Math.floor(a.anim * 3) % 2 ? 'wolf_walkA' : 'wolf_walkB') : 'wolf_stalk', false]; }
  const mov = a.tx != null, fast = a.st === 'flee' || a.st === 'charge';
  if (fast) return [Math.floor(a.anim * 7) % 2 ? L + '_run' : L + '_walkB', false];
  if (a.st === 'rest') return [L + '_rest', false];
  if (mov) return [Math.floor(a.anim * 2.2) % 2 ? L + '_walkA' : L + '_walkB', false];
  if (sp.grazer) return [a.alert >= 1 ? L + '_alert' : L + '_graze', false];
  if (SP[a.sp].boar) return [a.alert >= 1 ? L + '_stand' : L + '_root', false];
  return [L + '_stand', false];
}
function onWater(a) { const t = terrain(a.x, a.y); return t === 'owater' || t === 'water' || t === 'clearw'; }
function drawAnimal(c, a) {
  if (mnDrawAnimal(c, a)) return; const s = SP[a.sp]; let [name, side] = animalSprite(a); if (!SPR[name]) name = [a.look + (name.endsWith('_run') ? '_walkA' : '_stand'), a.look + '_stand'].find(n => SPR[n]) || name; const im = unknown(a) ? silOf(name) : SPR[name]; if (!im || !im.width) return;
  const L = s.len * SZ * ((a.look === 'stag' || a.look === 'ezstag' || a.look === 'rstag') && !side ? 1.18 : 1) * (a.fly ? 1.25 : 1);
  c.save(); c.translate(a.x, a.y);
  if (!a.fly && WD.sk) skGlow(c, 0, 0, L * 0.62, '255,240,205', 0.42);
  if (!a.fly) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0.3, 0.4, L * 0.32, L * 0.32, 0, 0, TAU); c.fill(); }
  c.rotate(side ? a.face + (Math.cos(a.face) < 0 ? Math.PI : 0) : a.face + Math.PI / 2);
  if (s.flock && a.fly) { const k = 0.55 * SZ / Math.max(im.width, im.height); c.shadowColor = 'rgba(255,244,214,.9)'; c.shadowBlur = 5; for (const [ox, oy] of [[0, 0], [-0.9, 0.7], [0.8, 0.9], [-0.3, 1.6], [0.6, -0.8]]) c.drawImage(im, ox * SZ * 0.5 - im.width * k / 2, oy * SZ * 0.5 - im.height * k / 2, im.width * k, im.height * k); c.restore(); return; }
  const k = L / Math.max(im.width, im.height); if (!WD.mt) { c.shadowColor = 'rgba(255,244,214,.9)'; c.shadowBlur = 7; } else if (unknown(a)) c.globalAlpha = 0.8; c.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k);
  c.restore();
}
// 猟師の絵：向き（上=後ろ姿、下=前向き、左右=横向き。右は左向きを反転）と姿勢で選ぶ
// 歩きは動画から取ったコマの帯（hw_*）。n=コマ数、cw/ch=1コマの大きさ、ax=胴の中心、fy=足元（px）
const HMETA = {"hw_front": {"n": 14, "cw": 125, "ch": 292, "ax": 65.1, "fy": 282.0, "bh": 270.0}, "hw_side": {"n": 18, "cw": 170, "ch": 281, "ax": 69.2, "fy": 277.0, "bh": 270.5}, "hw_back": {"n": 16, "cw": 119, "ch": 287, "ax": 51.4, "fy": 275.5, "bh": 270.0}, "hf_stand": {"n": 1, "cw": 115, "ch": 284, "ax": 60.9, "fy": 283.2, "bh": 270.0}, "hf_stalk": {"n": 1, "cw": 135, "ch": 243, "ax": 56.8, "fy": 242.0, "bh": 240.4}, "hf_aim": {"n": 1, "cw": 117, "ch": 268, "ax": 58.2, "fy": 267.4, "bh": 265.7}, "hf_carry": {"n": 1, "cw": 141, "ch": 280, "ax": 63.2, "fy": 279.2, "bh": 260.8}, "hs_stand": {"n": 1, "cw": 96, "ch": 274, "ax": 32.4, "fy": 272.5, "bh": 270.0}, "hs_stalk": {"n": 1, "cw": 165, "ch": 225, "ax": 96.6, "fy": 224.2, "bh": 222.8}, "hs_aim": {"n": 1, "cw": 200, "ch": 268, "ax": 140.7, "fy": 266.8, "bh": 264.4}, "hs_carry": {"n": 1, "cw": 136, "ch": 277, "ax": 54.9, "fy": 276.3, "bh": 260.5}, "hb_stalk": {"n": 1, "cw": 176, "ch": 240, "ax": 75.2, "fy": 238.5, "bh": 237.0}, "hb_aim": {"n": 1, "cw": 156, "ch": 281, "ax": 58.8, "fy": 280.0, "bh": 265.8}, "hb_carry": {"n": 1, "cw": 160, "ch": 281, "ax": 65.4, "fy": 279.7, "bh": 212.4}, "hb_track": {"n": 1, "cw": 165, "ch": 188, "ax": 93.9, "fy": 186.7, "bh": 184.9}, "hb_trap": {"n": 1, "cw": 176, "ch": 218, "ax": 51.5, "fy": 216.7, "bh": 214.9}, "hf_track": {"n": 1, "cw": 130, "ch": 200, "ax": 71.8, "fy": 199.5, "bh": 184.2}, "hf_trap": {"n": 1, "cw": 162, "ch": 193, "ax": 52.0, "fy": 192.0, "bh": 190.7}, "hs_track": {"n": 1, "cw": 136, "ch": 212, "ax": 61.6, "fy": 211.9, "bh": 191.1}, "hs_trap": {"n": 1, "cw": 167, "ch": 187, "ax": 74.8, "fy": 185.7, "bh": 184.3}};
function hDir(f) { const cs = Math.cos(f), sn = Math.sin(f); if (Math.abs(cs) > 0.6) return cs > 0 ? 'R' : 'L'; return sn > 0 ? 'D' : 'U'; }
function hunterPose() {
  if (isMT()) return mtPose(); if (isPT()) return ptPose();
  const h = S.h, d = hDir(h.face), fam = d === 'U' ? 'hb' : d === 'D' ? 'hf' : 'hs', walk = d === 'U' ? 'hw_back' : d === 'D' ? 'hw_front' : 'hw_side';
  const pick = k => fam + '_' + k;
  let name;
  if (h.carry && !S.loaded && SP[h.carry.sp].boar && !isHK() && !(isSK() && S.drag)) name = pick('carry');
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
// ソリ：猟師の後ろ3.4mを、ロープでつないで引く。向きは猟師の進んできた跡に沿う
function drawSled(c, h) {
  const a = h.carry, sp = isMT() ? 'hiki_bear' : a.sp === 'higuma' ? 'sled_bear' : a.sp === 'ezoshika' ? 'sled_deer' : 'sled_small';
  const big = sp !== 'sled_small', RL = big ? 4.6 : 3.4, SL = big ? 5.4 : 3.4;
  if (!S.sled) S.sled = { x: h.x - Math.cos(h.face) * RL, y: h.y - Math.sin(h.face) * RL };
  const sl = S.sled, dx = h.x - sl.x, dy = h.y - sl.y, L = Math.hypot(dx, dy) || 1;
  if (L > RL) { sl.x = h.x - dx / L * RL; sl.y = h.y - dy / L * RL; }
  const ang = Math.atan2(h.y - sl.y, h.x - sl.x);
  c.strokeStyle = 'rgba(200,170,110,.9)'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(h.x - Math.cos(ang) * 0.4, h.y - Math.sin(ang) * 0.4); c.lineTo(sl.x + Math.cos(ang) * 1.2, sl.y + Math.sin(ang) * 1.2); c.stroke();
  spr(c, sp, sl.x - Math.cos(ang) * SL * 0.2, sl.y - Math.sin(ang) * SL * 0.2, SL, ang + Math.PI / 2);
}
function drawHunter(c) {
  const h = S.h; if (isMN()) { mnDrawHunter(c); return; }
  if (h.carry && isPT()) { /* 背負った絵に荷が描いてある */ }
  else if (h.carry && !S.loaded && cold()) { if (!h.carry.pack) drawSled(c, h); }
  else if (h.carry && !S.loaded && isSK() && !S.drag && !SP[h.carry.sp].boar) { /* 背負子は猟師の後に描く */ }
  else if (h.carry && !S.loaded && (!SP[h.carry.sp].boar || S.drag)) { const back = h.face + Math.PI; c.save(); c.translate(h.x + Math.cos(back) * 2.6, h.y + Math.sin(back) * 2.6); c.rotate(h.face + (Math.cos(h.face) < 0 ? Math.PI : 0)); const im = SPR[h.carry.look + '_dead'], k = SP[h.carry.sp].len * SZ / Math.max(im.width, im.height); c.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); c.restore(); }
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
  if (h.carry && !S.loaded && isSK() && !S.drag && !SP[h.carry.sp].boar) { const bx = h.x - Math.cos(f) * 0.35, by = h.y - 1.45; const di = SPR[h.carry.look + '_dead']; spr(c, 'seoiko', bx, by, 1.5, Math.PI / 2); spr(c, h.carry.look + '_dead', bx, by - 0.2, Math.min(2.4, SP[h.carry.sp].len * SZ * 0.55), di && di.height > di.width ? Math.PI / 2 : 0); }
}
function draw() {
  if (S && S.av && S.av.t > 0.2) { S.cam.x += Math.sin(S.t * 61) * 0.12; S.cam.y += Math.cos(S.t * 53) * 0.12; }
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
  if (isMT()) mtDrawGround(c, inV, z); if (isPT()) ptDrawGround(c, inV); if (isMN()) mnDrawGround(c, inV);
  // 足跡・血・羽
  for (const p of S.prints) { if (p.seen <= 0 || !inV(p.x, p.y, 2)) continue; c.globalAlpha = Math.max(0.35, 0.95 - (S.min - p.t) / (cold() ? (S.wx.lv >= 1 ? 600 : 1200) : G.snow ? 1200 : 400)); spr(c, SP[p.sp].tr, p.x, p.y, p.sp === 'pheasant' || p.sp === 'mallard' || p.sp === 'yamadori' ? 1.4 : p.sp === 'oboar' || (WD.mt && p.sp === 'bear') ? 3.4 : p.sp === 'higuma' ? 3 : p.sp === 'mhare' ? 1.5 : 2.2, p.dir + Math.PI / 2); }
  c.globalAlpha = 1;
  for (const b of S.blood) if (b.seen > 0 && inV(b.x, b.y, 1)) spr(c, cold() ? 'blood_snow' : b.smear ? 'blood_smear' : 'blood_drops', b.x, b.y, cold() ? 1.3 : 0.9, b.rot);
  for (const g of S.guts) if (inV(g.x, g.y, 3)) { spr(c, 'bloodpool', g.bx, g.by, 2.2, g.brot); spr(c, 'guts', g.x, g.y, 1.9, g.rot); }
  if (S.truck && S.area === homeArea() && inV(S.truck.x, S.truck.y, 5)) { const T = S.truck, im = SPR[T.load || (cold() ? 'truck_hk_empty' : 'truck_empty')]; c.save(); c.translate(T.x, T.y); c.rotate(T.ang - Math.PI / 2); c.drawImage(im, -1.6, -3, 3.2, 6); c.restore(); }
  for (const f of S.feathers) if (inV(f.x, f.y, 1)) spr(c, 'feathers', f.x, f.y, 1.2, f.rot);
  // ススキ（伏せていない時は猟師より下）
  const drawGrass = () => { for (const g of WD.grass) if (inV(g.x, g.y, g.r * 1.4)) { if (WD.pt || WD.mn) ptGrass(c, g); else spr(c, g.spr, g.x, g.y, g.r * 1.9, g.rot); } };
  if (!S.prone) drawGrass();
  for (const t of G.traps) if ((t.area || 'satoyama') === S.area && inV(t.x, t.y, 2)) spr(c, t.type === 'snare' ? (t.care ? 'snare_hidden' : 'snare') : (t.caught || (isSK() && t.st !== 'ARMED') ? 'boxtrap_closed' : 'boxtrap_open'), t.x, t.y, t.type === 'snare' ? 1.8 : 2.6, t.type === 'box' ? 0 : 0.4);
  if (isSK()) for (const t of G.traps) if (t.area === S.area && t.sign && inV(t.x, t.y, 3)) spr(c, 'wanatag', t.x + (t.type === 'box' ? 1.9 : 1.4), t.y - 0.6, 1.5, 0);
  for (const a of S.animals) { if (a.fly || !isVisible(a.x, a.y)) continue; drawAnimal(c, a); }
  if (isSK()) { skDrawSpots(c, inV, z); drawDog(c, z); } if (isMT()) drawRiki(c); if (isPT()) ptDrawParty(c);
  drawHunter(c);
  if (S.prone) { c.globalAlpha = WD.grass.some(g => Math.hypot(g.x - S.h.x, g.y - S.h.y) < g.r) ? 0.55 : 1; drawGrass(); c.globalAlpha = 1; }
  // 竹と樹冠（猟師や見えている獣の真上は透ける）
  const seen = S.animals.filter(a => !a.fly && isVisible(a.x, a.y));
  const under = (x, y, r) => Math.hypot(x - S.h.x, y - S.h.y) < r + 0.8 || seen.some(a => Math.hypot(x - a.x, y - a.y) < r + 0.5);
  const canopy = () => {
    for (const b of WD.bamboo) if (inV(b.x, b.y, b.r * 1.6)) { c.globalAlpha = under(b.x, b.y, b.r) ? 0.3 : 0.95; spr(c, b.spr, b.x, b.y, b.r * 2.6, b.rot); }
    if (WD.sk) for (const b of WD.bushes) if (b.mikan && inV(b.x, b.y, b.r * 1.3)) { c.globalAlpha = under(b.x, b.y, b.r) ? 0.4 : 1; spr(c, b.spr, b.x, b.y, b.r * 2.4, b.rot); }
    for (const t of WD.trees) if (inV(t.x, t.y, t.crown * 1.2)) { c.globalAlpha = under(t.x, t.y, t.crown) ? 0.25 : 0.92; spr(c, snowSpr(t.spr), t.x, t.y, t.crown * 2.3, t.rot); }
    c.globalAlpha = 1;
  };
  if (!FOG.over) canopy();
  drawFog(ox, oy, z);
  c.setTransform(DPR * z, 0, 0, DPR * z, DPR * ox, DPR * oy);
  if (FOG.over) canopy();
  // 雪が降り積もった朝は、10時ごろまで小雪がちらつく。北海道は吹雪の強さで降り方が変わる
  const nFl = cold() ? [0, 45, 120, 230, 330][S.wx.lv] : G.fresh && S.min < 10 * 60 ? 90 : 0;
  if (nFl) {
    if (!S.flakes) S.flakes = [];
    while (S.flakes.length < nFl) S.flakes.push({ x: rnd() * VW, y: rnd() * VH, v: 18 + rnd() * 30, r: 0.8 + rnd() * 1.8, ph: rnd() * TAU });
    if (S.flakes.length > nFl) S.flakes.length = nFl;
    const wx = cold() ? Math.cos(S.wind.dir) * S.wx.wind * 9 : -S.wind.str * 12, wy = cold() ? Math.sin(S.wind.dir) * S.wx.wind * 4 : 0, streak = cold() && S.wx.lv >= 2;
    c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = 'rgba(255,255,255,.85)'; c.strokeStyle = 'rgba(255,255,255,.7)';
    for (const f of S.flakes) { f.y += (f.v + wy) / 60; f.x += Math.sin(S.t * 0.8 + f.ph) * 0.3 + wx / 60; if (f.y > VH) { f.y = -4; f.x = rnd() * VW; } if (f.y < -6) f.y = VH; if (f.x < -6) f.x += VW + 6; if (f.x > VW + 6) f.x -= VW + 6;
      if (streak) { c.lineWidth = f.r; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - wx / 14, f.y - (f.v + wy) / 14); c.stroke(); } else { c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.fill(); } }
    c.restore(); c.setTransform(DPR * z, 0, 0, DPR * z, DPR * ox, DPR * oy);
  }
  if (cold()) drawHKAir(c, z, ox, oy);
  if (isSK()) drawSKAir(c, z, ox, oy); if (isMT()) { mtDrawAv(c, z); mtDrawLabels(c, inV, z); } if (isPT()) ptDrawAir(c, z, ox, oy); if (isMN()) mnDrawAir(c, z, ox, oy);
  for (const p of S.scent) { const k = 1 - p.age / 100; c.fillStyle = `rgba(255,248,225,${(S.ride ? 0.13 : 0.26) * k})`; c.beginPath(); c.arc(p.x, p.y, 0.5 + p.age * 0.045, 0, TAU); c.fill(); }
  for (const r of S.rings) { const k = r.t / (r.k === 'shot' ? 1.4 : 0.8); c.strokeStyle = r.k === 'shot' ? `rgba(255,205,120,${0.8 * (1 - k)})` : r.k === 'engine' ? `rgba(225,200,160,${0.45 * (1 - k)})` : `rgba(150,210,255,${0.6 * (1 - k)})`; c.lineWidth = (r.k === 'shot' ? 3 : 1.6) / z; c.beginPath(); c.arc(r.x, r.y, r.R * Math.min(1, k * 1.4), 0, TAU); c.stroke(); }
  for (const r of S.ripples) {
    if (isVisible(r.x, r.y) && r.k !== 'flush' && r.k !== 'quack' && r.k !== 'whoop' && r.k !== 'bell' && r.k !== 'howl' && r.k !== 'mwh') continue;
    const hear = hearOf(r.k), d = Math.hypot(r.x - S.h.x, r.y - S.h.y); if (d > hear) continue;
    const k = r.t / 1.6, loud = 1 - d / hear, col = r.k === 'howl' ? '255,120,80' : r.k === 'mwh' ? '150,215,235' : r.k === 'bell' ? '255,170,90' : r.k === 'dogbark' ? '255,150,80' : r.k === 'clang' || r.k === 'wire' ? '150,215,235' : r.k === 'bark' || r.k === 'flush' || r.k === 'quack' || r.k === 'whoop' ? '255,214,140' : '244,236,216';
    c.strokeStyle = `rgba(${col},${(0.25 + 0.6 * loud) * (1 - k)})`; c.lineWidth = 1.8 / z;
    c.beginPath(); c.arc(r.x, r.y, 0.6 + r.r * k, 0, TAU); c.stroke();
    if (r.k === 'bark' || r.k === 'flee' || r.k === 'dogbark') { c.beginPath(); c.arc(r.x, r.y, 0.6 + r.r * k * 0.6, 0, TAU); c.stroke(); }
  }
  drawEdges(c, z);
  for (const t of G.traps) { if ((t.area || 'satoyama') !== S.area) continue; c.strokeStyle = 'rgba(232,179,74,.9)'; c.lineWidth = 2 / z; c.beginPath(); c.arc(t.x, t.y, 13 / z, 0, TAU); c.stroke(); c.fillStyle = '#e8b34a'; c.font = `600 ${11 / z}px sans-serif`; c.textAlign = 'center'; c.fillText(t.type === 'snare' ? 'くくり' : '箱罠', t.x, t.y - 17 / z); }
  for (const a of S.animals) if (a.fly) drawAnimal(c, a);
  for (const a of S.animals) { if (a.fly || a.st === 'down' || a.alert < 1 || !isVisible(a.x, a.y)) continue; mark(c, a.x, a.y - SP[a.sp].len * SZ * 0.55 - 16 / z, a.st === 'flee' || a.st === 'charge' ? 3 : a.alert >= 2 ? 2 : 1, z); }
  if (S.h.tx != null) { c.strokeStyle = 'rgba(255,240,200,.55)'; c.lineWidth = 1.5 / z; c.setLineDash([4 / z, 6 / z]); c.beginPath(); c.moveTo(S.h.x, S.h.y); c.lineTo(S.h.tx, S.h.ty); c.stroke(); c.setLineDash([]); c.strokeStyle = 'rgba(255,240,200,.95)'; c.lineWidth = 2 / z; c.beginPath(); c.arc(S.h.tx, S.h.ty, 9 / z, 0, TAU); c.stroke(); }
  if (S.aim && S.aim.a) drawAim(c, z);
  if (S.sketch) { const a = S.sketch.a, k = Math.min(1, S.sketch.t / 3), r = SP[a.sp].len * SZ * 0.7 + 0.6; c.strokeStyle = 'rgba(255,245,220,.35)'; c.lineWidth = 3 / z; c.beginPath(); c.arc(a.x, a.y, r, 0, TAU); c.stroke(); c.strokeStyle = '#e8b34a'; c.beginPath(); c.arc(a.x, a.y, r, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); }
  if (S.lastShot) { c.fillStyle = `rgba(255,230,120,${S.lastShot.t})`; c.beginPath(); c.arc(S.lastShot.x, S.lastShot.y, 0.15, 0, TAU); c.fill(); }
  c.fillStyle = S.h.carry ? '#e8b34a' : 'rgba(244,236,216,.9)'; c.font = `600 ${14 / z}px sans-serif`; c.textAlign = 'center'; if (S.area === homeArea()) c.fillText(isMN() ? 'ゲル' : isPT() ? 'キャンプ' : S.h.carry ? '小屋へ' : '小屋', HUT.x, HUT.y - (isMN() ? 8 : 6.5)); else if (atLodge()) c.fillText('猟師小屋', HUT.x, HUT.y - 7);
  // 隣のエリアへの出入り口
  for (const [e, y, dy] of exitList()) { c.textAlign = 'center'; c.fillStyle = 'rgba(159,211,232,.95)'; c.fillText((dy < 0 ? '▲ ' : '▼ ') + window.AREA_NAME[e.to] + 'へ', e.x, dy > 0 ? y + 20 / z : y - 10 / z); c.strokeStyle = 'rgba(159,211,232,.6)'; c.lineWidth = 2 / z; c.setLineDash([5 / z, 5 / z]); c.beginPath(); c.moveTo(e.x - 14, y); c.lineTo(e.x + 14, y); c.stroke(); c.setLineDash([]); }
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  for (const r of S.taps) { c.strokeStyle = `rgba(255,240,200,${1 - r.t / 0.5})`; c.lineWidth = 2; c.beginPath(); c.arc(r.x, r.y, 10 + r.t * 50, 0, TAU); c.stroke(); }
  if (S.flash > 0) { c.fillStyle = `rgba(255,245,220,${S.flash})`; c.fillRect(0, 0, VW, VH); }
}
// 吹雪の白い幕（猟師の近くだけ晴れる）と、低体温の時に画面の縁へ広がる霜
function drawHKAir(c, z, ox, oy) {
  const wa = [0, 0.05, 0.22, 0.55, 0.85][S.wx.lvV], st = tStage(S.h.temp);
  c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  // 白い幕は「今見える距離」の外ほど濃い。ホワイトアウトでは数メートル先から白くなる
  if (wa) { const hx = (S.h.x - S.cam.x) * z + VW / 2, hy = (S.h.y - S.cam.y) * z + VH / 2, R = (S.bino ? 200 * wxVis() : sightRange()) * z; const g = c.createRadialGradient(hx, hy, R * 0.3, hx, hy, R * 1.05); g.addColorStop(0, 'rgba(236,240,244,0)'); g.addColorStop(1, `rgba(236,240,244,${wa})`); c.fillStyle = g; c.fillRect(0, 0, VW, VH); }
  if (st >= 2) { const k = st >= 3 ? 0.55 + 0.1 * Math.sin(S.t * 2) : 0.25; const g = c.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.max(VW, VH) * 0.75); g.addColorStop(0, 'rgba(210,232,255,0)'); g.addColorStop(1, `rgba(210,232,255,${k})`); c.fillStyle = g; c.fillRect(0, 0, VW, VH); }
  c.restore(); c.setTransform(DPR * z, 0, 0, DPR * z, DPR * ox, DPR * oy);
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
  for (const r of S.ripples) { if (r.t > 0.9 || isVisible(r.x, r.y)) continue; const hear = hearOf(r.k); if (Math.hypot(r.x - h.x, r.y - h.y) > hear) continue; put(r.x, r.y, r.k === 'dogbark' || r.k === 'bell' || r.k === 'howl' ? 'rgba(255,150,80,.95)' : r.k === 'clang' || r.k === 'wire' ? 'rgba(150,215,235,.95)' : r.k === 'bark' || r.k === 'flush' ? 'rgba(255,214,140,.9)' : 'rgba(244,236,216,.6)', null); }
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
  f.globalCompositeOperation = 'destination-out'; f.fillStyle = S.bino ? '#000' : grad(); poly(0); f.fill(); f.globalCompositeOperation = 'source-over'; if (S.ea) mnFogHole(f);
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
  const a = S.aim.a, v0 = vitalOf(a), off = S.aim.off || { x: 0, y: 0 }, v = { x: v0.x + off.x, y: v0.y + off.y }, r = aimR(), d = Math.hypot(a.x - S.h.x, a.y - S.h.y), RANGE = AMMOD[G.ammo].range;
  const ok = d <= RANGE && (a.fly || (isVisible(a.x, a.y) && losClear(S.h.x, S.h.y, a.x, a.y, lowEye())));
  c.strokeStyle = ok ? 'rgba(255,245,220,.95)' : 'rgba(170,170,170,.9)'; c.lineWidth = 2 / z;
  if (d > RANGE) c.setLineDash([5 / z, 5 / z]);
  c.beginPath(); c.arc(v.x, v.y, r, 0, TAU); c.stroke(); c.setLineDash([]);
  const L = 8 / z; c.beginPath(); c.moveTo(v.x - r - L, v.y); c.lineTo(v.x - r + L * 0.4, v.y); c.moveTo(v.x + r - L * 0.4, v.y); c.lineTo(v.x + r + L, v.y); c.moveTo(v.x, v.y - r - L); c.lineTo(v.x, v.y - r + L * 0.4); c.moveTo(v.x, v.y + r - L * 0.4); c.lineTo(v.x, v.y + r + L); c.stroke();
  c.strokeStyle = ok ? 'rgba(255,245,220,.3)' : 'rgba(220,90,70,.5)'; c.setLineDash([3 / z, 6 / z]); c.beginPath(); c.moveTo(S.h.x, S.h.y); c.lineTo(v.x, v.y); c.stroke(); c.setLineDash([]);
  let cwTxt = '';
  if (isHK()) {
    // 見越しの目盛り：射線と直角に1mごと。風下の側に小さな旗
    const { n, cw } = crossWind(a); c.strokeStyle = 'rgba(255,245,220,.75)'; c.lineWidth = 1.4 / z;
    c.beginPath(); c.moveTo(v.x - n.x * 3.5, v.y - n.y * 3.5); c.lineTo(v.x + n.x * 3.5, v.y + n.y * 3.5); c.stroke();
    for (let k = -3; k <= 3; k++) { if (!k) continue; const px = v.x + n.x * k, py = v.y + n.y * k, L2 = (Math.abs(k) === 2 ? 0.35 : 0.22); c.beginPath(); c.moveTo(px - n.y * L2, py + n.x * L2); c.lineTo(px + n.y * L2, py - n.x * L2); c.stroke(); }
    if (Math.abs(cw) > 0.3) { const sg = Math.sign(cw), fx = v.x + n.x * sg * 4.2, fy = v.y + n.y * sg * 4.2; c.fillStyle = 'rgba(120,190,255,.9)'; c.beginPath(); c.arc(fx, fy, 0.28, 0, TAU); c.fill(); }
    cwTxt = `　横風${Math.abs(cw).toFixed(1)}m/s（青い点の側へ流れる）`;
  }
  c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = '#f4ecd8'; c.font = '600 15px sans-serif'; c.textAlign = 'center'; c.shadowColor = '#000'; c.shadowBlur = 4;
  const bs = breathState();
  c.fillText(d > RANGE ? `遠すぎる（${Math.round(d)}m）` : !ok ? '射線が通らない' : isHK() ? `${Math.round(d)}m${bs ? '　' + bs : '　指を止めると息を止める'}` : `${Math.round(d)}m　${isPT() && guanLine(a) ? '射線の先にグアナコがいる！' : unknown(a) ? '影しか見えない。熊か、カモシカか' : S.ride && S.ho.v > 9 ? '四つ脚が宙に浮いた瞬間に離す' : '輪が小さくなった瞬間に離す'}`, VW / 2, isHK() || camp2() ? VH - 340 : 132);
  if (isHK() && d <= RANGE && ok) { c.font = '500 13px sans-serif'; c.fillText(`${cwTxt.trim()}　指をずらして狙いを補正`, VW / 2, VH - 230); }
  c.restore();
}

// ---------- 暮らし：日付・お金・猟期・罠・セーブ・拠点 ----------
const SAVE_KEY = 'wild_harvest_save_v1', SAVE_KEY_HK = 'wild_harvest_save_hk_v1', SAVE_KEY_SK = 'wild_harvest_save_sk_v1', SAVE_KEY_MT = 'wild_harvest_save_mt_v1', SAVE_KEY_PT = 'wild_harvest_save_pt_v1', SAVE_KEY_MN = 'wild_harvest_save_mn_v1';
const saveKey = cart => cart === 'hk' ? SAVE_KEY_HK : cart === 'sk' ? SAVE_KEY_SK : cart === 'mt' ? SAVE_KEY_MT : cart === 'pt' ? SAVE_KEY_PT : cart === 'mn' ? SAVE_KEY_MN : SAVE_KEY;
let G = null;
// ---------- 銃と弾（GDD §3.1）----------
// range=届く距離(m)、spread=狙いの輪の広がり、noise=発砲音が届く距離(m)
const AMMOD = {
  small: { name: '細粒', full: '細粒散弾', range: 35, spread: 1.3, desc: '鳥用。35mまで。大物は倒れない' },
  large: { name: '大粒', full: '大粒散弾', range: 40, spread: 1.15, desc: '中物と近くの大物に。40mまで（大物は25m以内で急所）' },
  slug: { name: 'スラッグ', full: 'スラッグ弾', range: 60, spread: 1, desc: '大物用の一粒弾。60mまで。鳥は肉が残らない' },
  air: { name: '空気銃弾', full: '空気銃弾', range: 30, spread: 0.9, desc: '音が小さい。鳥と中物に。30mまで。大物は倒れない' },
  arrow: { name: '矢', full: '矢', range: 45, spread: 0.75, desc: '馬上から横と斜めへ。45mまで。ほとんど音がしない' },
  ball: { name: '弾', full: '長銃の弾', range: 130, spread: 0.72, desc: '馬を降りて撃つ。130mまで。銃声で群れが散り、馬もおびえる' },
  rifle: { name: 'ライフル弾', full: 'ライフル弾', range: 150, spread: 0.7, desc: '遠くの大物を正確に。150mまで。近いと取り回しにくい' },
};
const AMMO = Object.fromEntries(Object.entries(AMMOD).map(([k, v]) => [k, v.name]));
const GUNS = {
  air: { name: '空気銃', ammo: ['air'], noise: 70, desc: '発射音が小さく、まわりを驚かせにくい。大物には力不足' },
  shotgun: { name: '散弾銃', ammo: ['slug', 'large', 'small'], noise: 420, desc: '弾を替えて鳥から大物まで。音が大きい' },
  bow: { name: '弓', ammo: ['arrow'], noise: 16, desc: '' }, long: { name: '長銃', ammo: ['ball'], noise: 480, desc: '' },
  rifle: { name: 'ライフル銃', ammo: ['rifle'], noise: 520, desc: '開けた場所の遠い大物に強い。至近距離と藪は苦手。弾が高い' },
};
function gunOf() { return GUNS[G.gun || 'shotgun']; }
const MARKS = ['片耳の欠けた', '背に白い傷のある', '尾の短い', '鼻先に古傷のある', '首の太い'];
const SHOP = [['slug', 'スラッグ弾', 250, 5, '5発', '猪・鹿などの大物用。60mまで'], ['large', '大粒散弾', 80, 10, '10発', '中物と近くの大物に。40mまで'], ['small', '細粒散弾', 50, 10, '10発', 'キジなどの鳥用。35mまで。大物は倒れない'], ['air', '空気銃弾', 10, 50, '50発', '空気銃用。鳥と中物に。30mまで'], ['rifle', 'ライフル弾', 300, 5, '5発', 'ライフル銃用。150mまで'], ['snare', 'くくり罠', 3000, 1, '1基', '獣道に仕掛ける。猪・鹿'], ['box', '箱罠', 8000, 1, '1基', 'エサで誘う。猪・イノブタ'], ['bait', 'エサ', 500, 1, '1袋', '箱罠を仕掛ける時に使う']];
const SHOP_HK = [['snowshoe', 'スノーシュー（かんじき）', 8000, 1, '1組', '深雪で足が沈まず、遅くならない。疲れにくい'], ['rifle', 'ライフル弾', 300, 5, '5発', 'ライフル銃用。150mまで'], ['slug', 'スラッグ弾', 250, 5, '5発', '散弾銃の大物用。60mまで'], ['small', '細粒散弾', 50, 10, '10発', 'マガモ・ユキウサギ用。35mまで'], ['large', '大粒散弾', 80, 10, '10発', '中物と近くの大物に。40mまで'], ['air', '空気銃弾', 10, 50, '50発', '空気銃用。30mまで'], ['snare', '冬季用くくり罠', 3000, 1, '1基', 'エゾシカ・ユキウサギ・エゾタヌキ・キツネ'], ['box', '大型箱罠', 8000, 1, '1基', 'エサで誘う。アライグマ・エゾタヌキ'], ['bait', 'エサ（果実・トウモロコシ）', 500, 1, '1袋', '箱罠を仕掛ける時に使う']];
const shopList = () => isMN() ? SHOP_MN : isPT() ? SHOP_PT : isMT() ? SHOP_MT : isHK() ? SHOP_HK : isSK() ? SHOP_SK : SHOP;
const DISH = {
  boar: [['f_botan', 'ぼたん鍋', 'warm', 35], ['f_kakuni', '猪の角煮', 'warm', 30], ['f_sanzoku', '猪の山賊焼き', 'focus', 30]],
  deer: [['f_deer_roast', '鹿肉のローストステーキ', 'focus', 30], ['f_deer_tempura', '鹿肉の天ぷら', 'quiet', 25], ['f_deer_katsu', '鹿カツ', 'warm', 30], ['f_deer_tataki', '鹿肉のタタキ', 'focus', 25]],
  pheasant: [['f_pheasant_kushi', 'キジの串焼き', 'quiet', 20], ['f_pheasant_nanban', 'キジの南蛮漬け', 'focus', 20]],
  bear: [['f_bear_nabe', '熊鍋（味噌仕立て）', 'warm', 45], ['f_bear_stew', '熊汁・熊肉の煮込み', 'warm', 40]],
  badger: [['f_badger_suki', '穴熊のすき焼き風煮', 'warm', 30], ['f_badger_kara', '穴熊の唐揚げ', 'focus', 25], ['f_badger_smoke', '穴熊の燻製', 'quiet', 25]],
  dove: [['f_dove_tsukune', 'キジバトのつくね鍋', 'warm', 20], ['f_dove_smoke', 'キジバトの燻製・炙り焼き', 'focus', 20]],
  bird: [['f_sparrow', '小鳥の山椒焼き', 'quiet', 15]],
  higuma: [['hk/f_higuma_miso', 'ヒグマ鍋・味噌仕立て', 'warm', 45]],
  ezoshika: [['hk/f_ezo_roast', 'エゾシカロースト', 'focus', 30], ['hk/f_ezo_jingisukan', 'ジンギスカン風鹿肉', 'warm', 35]],
  hare: [['hk/f_hare_stew', 'ユキウサギの煮込み', 'warm', 25]],
  kamo: [['hk/f_kamonanban', '鴨南蛮', 'warm', 25]],
  tanuki: [['hk/f_smoked', 'エゾタヌキの燻製・保存食', 'quiet', 25]]
};
const MEATN = { boar: '猪肉', deer: '鹿肉', pheasant: 'キジ肉', bear: '熊肉', badger: '穴熊肉', dove: 'キジバト', bird: '小鳥' };
const MEATN_HK = { ezoshika: 'エゾシカ肉', higuma: 'ヒグマ肉', hare: 'ウサギ肉', kamo: '鴨肉', tanuki: 'タヌキ肉' };
const meatNames = () => isMN() ? MEATN_MN : isPT() ? MEATN_PT : isMT() ? MEATN_MT : isHK() ? MEATN_HK : isSK() ? MEATN_SK : MEATN;
const dishes = () => isMN() ? DISH_MN : isPT() ? DISH_PT : isMT() ? DISH_MT : isSK() ? DISH_SK : DISH;
const BUFF = { horse: ['馬の足', '駆け足が長く続く'], eagle: ['鷲の翼', 'サルヒの疲れが早く取れる'], warm: ['防寒', '寒さで体力が減りにくい'], focus: ['集中', '照準の輪が小さい'], quiet: ['気配', '足音が小さい'] };
const BUFF_HK = { warm: ['防寒', '体温が下がりにくく、寒さで体力が減りにくい'], focus: ['集中', '照準の輪が小さい'], quiet: ['気配', '足音が小さい'] };
const buffOf = k => (cold() ? BUFF_HK : BUFF)[k];
const PORTION = { boar: 6, deer: 5, pheasant: 1, kyon: 2, bear: 8, badger: 2, dove: 1, starling: 1, sparrow: 1, ezoshika: 6, higuma: 9, hare: 1, mallard: 1, tanuki: 2, oboar: 9, yboar: 3, nousagi: 1, yamadori: 1, reddeer: 9, pboar: 6, phare: 1, quail: 1, argali: 10, mhare: 1 }; // 1頭（1羽）から取れる人前
const DEX = [['deer', '鹿', 'stag_graze', '尾根・雑木林・林縁。聴覚と嗅覚が鋭い。風向きと足音の管理が最優先。警戒すると甲高い声を上げる。'], ['boar', '猪', 'boar_stand', 'ヌタ場・掘り起こし跡・畑際の藪。風下から近づくか、獣道に罠を仕掛ける。手負いは突進してくる。'], ['inobuta', 'イノブタ', 'inobuta_stand', '里山・畑際・林縁の境目。猪より体が丸く、色が明るい。扱いは猪と同じ。'], ['pheasant', 'キジ', 'pheasant_ground', '草むら・藪・里山の境目。近づくと飛び立ち、羽音で周りの獣も驚く。猟期だけ獲れる。'],
  ['bear', '熊', 'bear_stand', '奥山・沢沿い。爪痕や大きな糞が目印。出会いがしらや手負いは突進してくる、最大級の危険。猟期だけ獲れる。'],
  ['badger', '穴熊', 'badger_stand', '沢沿いの斜面や巣穴のまわり。目は弱いが鼻と耳が鋭い。罠でも獲れる。猟期だけ獲れる。'],
  ['monkey', '猿', 'monkey_stand', '畑際と雑木林の群れ。目が良く、一匹が騒ぐと群れごと逃げる。駆除だけで、料理にはしない。'],
  ['kyon', 'キョン', 'kyon_graze', '藪や林縁。小さな鹿の仲間で、甲高く鳴いて逃げる。駆除だけ。料理は鹿と同じ。'],
  ['crow', 'カラス', 'crow_ground', '畑際と林縁。目が良く、鳴いてまわりに知らせる。駆除だけで、料理にはしない。'],
  ['dove', 'キジバト', 'dove_ground', '木立・林縁・畑まわり。驚かせずに近づく。猟期だけ獲れる。'],
  ['starling', 'ムクドリ', 'flock_starling', '群れで畑や木立に降りる。群れ全体が一度に飛び立つ。猟期だけ獲れる。'],
  ['sparrow', 'スズメ', 'flock_sparrow', '畑際の小さな群れ。小さく素早いので、気配を殺して近づく。猟期だけ獲れる。']];
const DEX_HK = [['ezoshika', 'エゾシカ', 'hk/ezstag_graze', '牧草地・林縁・針葉樹林。群れで動き、一頭が鳴くと群れごと身構える。開けた牧草地ではライフルの長距離狙撃になる。駆除で一年中獲れる。'],
  ['higuma', 'ヒグマ', 'hk/higuma_stand', '凍った沢・雪原の高地。冬眠しそこねた「穴持たず」は気が荒い。出会いがしらや手負いは突進してくる。新しい足跡を見たら撤退路を確かめる。猟期だけ。'],
  ['hare', 'ユキウサギ', 'hk/hare_stand', '針葉樹林の縁・灌木帯。雪と同じ白さで、近づくまでじっと動かず、足元から跳び出す。Y字の跳び跡が目印。猟期だけ。'],
  ['fox', 'キタキツネ', 'hk/fox_stand', '牧草地・湿原の縁。一直線の足跡を残す。目と鼻が利き、警戒心が強い。肉は食べない（記録と駆除）。猟期だけ。'],
  ['tanuki', 'エゾタヌキ', 'hk/tanuki_stand', '凍った沢沿いのヤブや倒木の下。目は弱いが鼻が利く。罠でも獲れる。猟期だけ。'],
  ['raccoon', 'アライグマ', 'hk/raccoon_stand', '牧草地のまわりと水辺。特定外来生物で、一年中駆除できる。1頭ごとに報奨金3,000円。箱罠が効く。'],
  ['mallard', 'マガモ', 'hk/mallard_swim', '湿原の凍らない川。群れで浮かび、近づくと一斉に飛び立つ。猟期だけ。'],
  ['risu', 'エゾリス（観察）', 'hk/risu_sit', '針葉樹林の枝先。撃たない。長押しで見続けるとスケッチが残る。'],
  ['owl', 'エゾフクロウ（観察）', 'hk/owl_perch', '針葉樹林の太い枝。昼はほとんど動かない。撃たない。スケッチだけ。'],
  ['swan', 'コハクチョウ（観察）', 'hk/swan_swim', '湿原の水面。保護された鳥。撃たない。スケッチだけ。'],
  ['eagle', 'オジロワシ（観察）', 'hk/eagle_perch', '川沿いや高い木の上。天然記念物。撃たない。スケッチだけ。']];
const dexList = () => isMN() ? DEX_MN : isPT() ? DEX_PT : isMT() ? DEX_MT : isHK() ? DEX_HK : isSK() ? DEX_SK : DEX;
const yen = n => n.toLocaleString('ja-JP') + '円';
const dStr = g => `${g.date[1]}月${g.date[2]}日`;
const hhmm = m => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
function addDays(g, n) { const t = new Date(Date.UTC(g.date[0], g.date[1] - 1, g.date[2])); t.setUTCDate(t.getUTCDate() + n); g.date = [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; }
function inSeason(g = G) { const [, m, d] = g.date; if (g.cart === 'pt') return m >= 3 && m <= 5; if (g.cart === 'mn') return m >= 10 || m <= 2; if (g.cart === 'hk') return m >= 10 || m === 1; return (m === 11 && d >= 15) || m === 12 || m === 1 || (m === 2 && d <= 15); }
const canShoot = sp => SEASON[sp] !== 'never' && (SEASON[sp] !== 'season' || inSeason());
function addPop(sp, look, home, area) { G.pop.push({ id: G.nid++, sp, look, area: area || 'satoyama', home: [home[0], home[1]], wounded: false, wdays: 0, fer: 0, learned: false, mark: '', name: look === 'inobuta' ? 'イノブタ' : SP[sp].name }); }
function newToday() { G.today = { date: dStr(G), mode: G.mode, ev: [] }; }
function logEv(t) { if (G && G.today) G.today.ev.push(t); }
function dexAdd(a, k) { const key = a.look === 'inobuta' ? 'inobuta' : a.sp; if (!G.dex) G.dex = {}; const d = G.dex[key] || (G.dex[key] = { seen: 0, taken: 0 }); d[k]++; }
function save() { try { localStorage.setItem(saveKey(G.cart), JSON.stringify(G)); } catch (_) { } }
function fixSave(g) { if (!g) return g; if (g.cart === 'sk') trapMigrate(g); if (g.cart) { g.dex = g.dex || {}; g.sketch = g.sketch || {}; if (!GUNS[g.gun].ammo.includes(g.ammo)) g.ammo = GUNS[g.gun].ammo[0]; return g; } g.gun = g.gun || 'shotgun'; g.pop = g.pop || []; g.traps = g.traps || []; g.meat = g.meat || {}; g.inv = g.inv || {}; for (const k of ['bear', 'badger', 'dove', 'bird']) if (g.meat[k] == null) g.meat[k] = 0; for (const p of g.pop) p.area = p.area || 'satoyama'; for (const t of g.traps) t.area = t.area || 'satoyama'; if ((g.v || 1) < 2) { const G0 = G; G = g; fillPop(); G = G0; g.v = 2; } for (const k of ['large', 'air', 'rifle']) if (g.inv[k] == null) g.inv[k] = 0; if (!GUNS[g.gun].ammo.includes(g.ammo)) g.ammo = GUNS[g.gun].ammo[0]; return g; }
function loadSave(cart) { try { const v = localStorage.getItem(saveKey(cart)); if (!v) return null; const g = JSON.parse(v); if (cart) g.cart = cart; return fixSave(g); } catch (_) { return null; } }
function newGameHK(mode) {
  G = { v: 2, cart: 'hk', date: [2026, 12, 1], day: 1, money: 20000, inv: { slug: 5, large: 0, small: 10, air: 0, rifle: 10, snare: 2, box: 1, bait: 2, snowshoe: 0 }, meat: { ezoshika: 0, higuma: 0, hare: 0, kamo: 0, tanuki: 0 }, hp: 100, buff: null, meal: null, mode, gun: 'rifle', ammo: 'rifle', traps: [], pop: [], log: [], dex: {}, sketch: {}, today: null, stipend: false, atBase: false, nid: 1, gunCare: false, gunReady: true };
  fillPop(); G.wxPlan = makeWxPlan(G.date);
  newToday(); save(); $('title').classList.remove('on'); startDay();
  toast(`12月1日、北海道の猟期。${mode === 'gun' ? 'ライフルを背負って' : '罠を担いで'}雪の牧草地へ出る。<br>天気予報：${forecastText(G.wxPlan)}`, 4);
}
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
const POPDEF_HK = {
  pasture: { ezoshika: 7, fox: 2, raccoon: 2, hare: 2, eagle: 1 },
  conifer: { ezoshika: 3, hare: 3, tanuki: 1, risu: 3, owl: 1 },
  wetland: { mallard: 6, swan: 2, eagle: 1, fox: 1, raccoon: 1, tanuki: 1, ezoshika: 2 },
  gorge: { tanuki: 2, hare: 2, ezoshika: 3, eagle: 1, higuma: 1 },
  highland: { higuma: 2, ezoshika: 4, hare: 2, fox: 1, eagle: 1 }
};
const popdef = () => isMN() ? POPDEF_MN : isPT() ? POPDEF_PT : isMT() ? POPDEF_MT : isHK() ? POPDEF_HK : isSK() ? POPDEF_SK : POPDEF;
const POPDEF = {
  satoyama: { deer: 4, boar: 2, pheasant: 2, monkey: 5, crow: 3, starling: 1, sparrow: 1, kyon: 2, dove: 2 },
  sawa: { badger: 2, bear: 1, deer: 3, boar: 2, dove: 1 },
  ridge: { deer: 4, monkey: 5, kyon: 2, dove: 2, pheasant: 1, crow: 2 },
  deep: { bear: 2, badger: 1, deer: 3, boar: 2 }
};
function lookFor(sp, area) { if (sp === 'reddeer') return rnd() < 0.4 ? 'rstag' : 'rhind'; if (sp === 'argali') return rnd() < 0.45 ? 'aram' : 'aewe'; if (sp === 'mhare') return 'phare'; if (isSK() && sp === 'boar') return 'boar'; return sp === 'ezoshika' ? (rnd() < 0.35 ? 'ezstag' : 'ezdoe') : sp === 'deer' ? (rnd() < 0.3 ? 'stag' : 'doe') : sp === 'boar' ? (area === 'satoyama' && rnd() < 0.4 ? 'inobuta' : 'boar') : sp; }
function addOne(area, sp) { const hs = window.makeWorld(area).HOMES[sp] || [[200, 300]]; addPop(sp, lookFor(sp, area), hs[Math.floor(rnd() * hs.length)], area); }
function fillPop() { const PD = popdef(); for (const area in PD) for (const sp in PD[area]) { let n = G.pop.filter(p => (p.area || 'satoyama') === area && p.sp === sp).length; while (n < PD[area][sp]) { addOne(area, sp); n++; } } }
function repop(chance) {
  const PD = popdef(); for (const area in PD) for (const sp in PD[area]) { const n = G.pop.filter(p => (p.area || 'satoyama') === area && p.sp === sp).length; if (n < PD[area][sp] && rnd() < chance) addOne(area, sp); }
}
// ---- 道具ボタン（銃猟は弾の切替、罠猟は罠を置く） ----
function showTool() { const b = $('bTool'); if (!G) return; if (isSK() && S && S.h.carry) { b.textContent = S.drag ? '背負う' : '引きずる'; b.classList.add('on'); return; } if (G.mode === 'gun') { b.textContent = `${AMMO[G.ammo]} ${G.inv[G.ammo]}`; b.classList.remove('on'); } else { b.textContent = '罠を置く'; b.classList.add('on'); } }
$('bTool').onclick = () => {
  if (!S || S.over) return;
  if (isSK() && S.h.carry) { skSwapCarry(); return; }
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
  if (isSK()) { skPlaceTrap(); return; }
  const t = terrain(h.x, h.y); if (t === 'water' || t === 'owater' || t === 'ice') { toast('水や氷の上には置けない', 1.8); return; }
  if (isHK() && tStage(h.temp) >= 3) { toast('手がかじかんで、罠が仕掛けられない', 2); return; }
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
  card('', type === 'snare' ? 'くくり罠' : '箱罠', isHK() ? '偽装は？ 凍った地面をスコップで掘り、雪で丁寧に隠すほど時間はかかるが、見破られにくい。' : '偽装は？ 落ち葉や土で丁寧に隠すほど時間はかかるが、見破られにくい。', [['手早く（5分）', () => setTrap(type, false)], ['丁寧に（20分）', () => setTrap(type, true)]]);
}
function setTrap(type, care) {
  closeCard(); G.inv[type]--; if (type === 'box') G.inv.bait--;
  const h = S.h; G.traps.push({ id: G.nid++, area: S.area, type, x: h.x + Math.cos(h.face) * 1.5, y: h.y + Math.sin(h.face) * 1.5, care, caught: null, day: G.day });
  S.min += care ? 20 : 5; h.trapT = 2; hunterNoise(8, 'stalk'); whSnd('trap', { vol: 0.7 }); showTool();
  toast(`${type === 'snare' ? 'くくり罠' : '箱罠'}を${care ? '丁寧に' : '手早く'}仕掛けた`, 2.2);
  logEv(`${type === 'snare' ? 'くくり罠' : '箱罠'}を${TERR[terrain(h.x, h.y)].name}に仕掛けた`);
}
function checkTrap(t) {
  if (isSK()) { skCheckTrap(t); return; }
  const a = S.animals.find(o => o.trap === t && o.st === 'trapped'), nm = t.type === 'snare' ? 'くくり罠' : '箱罠';
  if (a) {
    card('', `${nm}に${a.name}がかかっている`, SP[a.sp].boar ? '暴れて罠を引きちぎりそうだ。止め刺しは牙に気をつけて。' : 'もがいている。', [['止め刺し', () => { closeCard(); stopKill(a); }], ['逃がす', () => { closeCard(); release(a); }]]);
  } else {
    card('', `${nm}は空だった`, `${t.care ? '丁寧に隠してある。' : '手早く仕掛けた罠だ。'}${G.day > t.day ? '' : 'かかるのは早くても今夜から。'}`, [['回収する', () => { closeCard(); G.traps.splice(G.traps.indexOf(t), 1); G.inv[t.type]++; showTool(); toast(`${nm}を回収した`, 1.8); }], ['そのまま', closeCard]]);
  }
}
function stopKill(a) {
  S.h.trapT = 1.6;
  if (SP[a.sp].boar && rnd() < (0.3 + 0.1 * (a.fer || 0)) * (isSK() ? skStopRisk(a) : 1)) { S.h.hp -= 15 * (1 + 0.2 * (a.fer || 0)); S.flash = 0.3; toast('暴れた牙がかすった！ それでも止めを刺した', 2.6); }
  else toast(`${a.name}に止めを刺した。タップして回収`, 2.6);
  kill(a); if (isSK()) skStopKilled(a);
}
function release(a) {
  const p = G.pop.find(q => q.id === a.pid); if (p) p.learned = true;
  if (a.trap) { if (isSK()) trapGo(a.trap, 'RELEASE'); else a.trap.caught = null; } S.animals.splice(S.animals.indexOf(a), 1);
  toast(`${a.name}を逃がした。罠を覚えたかもしれない`, 2.4); logEv(`罠にかかった${a.name}を逃がした`);
}
// ---- 小屋 ----
function enterBase() {
  if (!S || S.over) return; S.over = true; whSnd('door', { vol: 0.7 }); closeMap(); if (stick) stickEnd(); $('bHut').classList.remove('show');
  const h = S.h, msg = [], lodge = atLodge(), inCave = (camp2()) && G.cave && G.cave.area === S.area && Math.hypot(G.cave.x - S.h.x, G.cave.y - S.h.y) < 6; if ((camp2()) && !inCave) { G.cave = null; G.bigToday = false; } if (isPT()) ptDeliver(msg); if (isMN()) mnDeliver(msg); if (lodge) lodgeIn(msg);
  if (h.carry) {
    const a = h.carry, k = MEATK[a.sp], fk = freshK(a), full = a.pack || PORTION[a.sp], n = Math.max(1, Math.round(full * fk) - (a.cut || 0));
    G.meat[k] += n;
    msg.push(`${a.name}を解体し、${meatNames()[k]}${n}人前を取った${fk < 1 ? a.overdue ? `（罠の見回りが遅れ、肉が傷んで${full - n}人前ぶん減った）` : `（内臓を出さずに${Math.round(a.age)}分。肉が傷んで${full - n}人前ぶん減った）` : a.cut ? '（猟師小屋で食べた分を引いた残り）' : a.dressed ? '（現場で処理したので満量）' : ''}`);
    logEv(`${a.name}を${S.byTruck ? '軽トラで' : ''}持ち帰った${fk < 1 ? `。肉が傷んで${n}人前に減った` : ''}`); if (isMT() && !a.part) (G.harv || (G.harv = [])).unshift({ date: dStr(G), name: SP.bear.name, kg: a.kg || 0, how: a.pack ? '分けて背負った' : '引き皮' }); if (isMT()) G.bigToday = true; if (isSK()) S.took = { date: dStr(G), name: a.name, kg: a.kg || 0, how: a.byTrap ? TRL[a.byTrap].n : '銃', carry: S.byTruck ? '軽トラ' : S.drag ? '引きずって' : '背負子', late: !!a.overdue, bonus: !!a.bonus, big: !!BIG[a.sp], mk: k }; h.carry = null;
  }
  if (S.bounty) { G.money += S.bounty; msg.push(isMN() ? `毛皮を市場に出して ${yen(S.bounty)}を受け取った` : isPT() ? `駆除の報奨金 ${yen(S.bounty)}を受け取った` : isMT() ? `毛皮を売って ${yen(S.bounty)}を受け取った` : `アライグマの駆除報奨金 ${yen(S.bounty)}を受け取った`); logEv(`${isMT() || isMN() ? '毛皮の代金' : '駆除報奨金'} ${yen(S.bounty)}を受け取った`); S.bounty = 0; }
  for (const sp in S.bag || {}) { const n = S.bag[sp]; if (!n) continue; G.meat[MEATK[sp]] += n * PORTION[sp]; msg.push(`${SP[sp].name.replace('の群れ', '')}${n}${isMN() ? '匹' : '羽'}を処理した`); logEv(`${SP[sp].name.replace('の群れ', '')}${n}${isMN() ? '匹' : '羽'}を持ち帰った`); }
  for (const t of G.traps) { if (t.caught) continue; const ar = t.area || 'satoyama', tw = window.makeWorld(ar), pr = ar === S.area ? S.prints : (S.cache[ar] ? S.cache[ar].prints : []); const ev = { n: 0, sp: {} }; for (const p of pr) if (SP[p.sp].cls !== 'bird' && Math.hypot(p.x - t.x, p.y - t.y) < 5) { ev.n++; ev.sp[p.sp] = (ev.sp[p.sp] || 0) + 1; } ev.near = tw.WALLOWS.some(([x, y]) => Math.hypot(x - t.x, y - t.y) < 14) || tw.SIGNS.some(s2 => Math.hypot(s2.x - t.x, s2.y - t.y) < 12); t.ev = ev; }
  G.hp = Math.max(1, Math.round(h.hp)); whWind(0); if (isSK()) { whRain(0); if (lodge) { if (S.dog) G.dogHp = Math.round(S.dog.hp); G.lv = S.lv; G.bigToday = false; } else skHomecoming(msg); }
  logEv(`${hhmm(S.min)}に${inCave ? (isMN() ? '林のふちのゲルに泊めてもらった' : isPT() ? '奥の風よけに着いた' : '雪洞に入った') : lodge ? '谷の猟師小屋に着いた' : isMN() ? 'ゲルへ帰った' : isPT() ? 'キャンプへ帰った' : '小屋へ帰った'}。歩いた距離${Math.round(S.walked)}m・撃った弾${S.shots}発`);
  if (!G.log.length || G.log[0] !== G.today) G.log.unshift(G.today); G.log = G.log.slice(0, 60);
  G.atBase = true; save(); showBase(msg);
}
let baseMsg = [], baseT = 'cook';
function showBase(msg) {
  const [, m, d] = G.date; $('baseImg').src = isHK() ? 'assets/hk/base-hk-in.jpg' : isSK() ? 'assets/sk/base_irori.jpg' : G.snow ? 'assets/base-winter.jpg' : 'assets/base-dusk.jpg';
  document.body.classList.toggle('hk', isHK()); document.body.classList.toggle('sk', isSK()); document.body.classList.toggle('mt', isMT()); document.body.classList.toggle('pt', isPT() || isMN()); document.body.classList.toggle('mn', isMN());
  baseMsg = msg || []; $('base').classList.add('on'); baseTab(baseMsg.length ? 'cook' : baseT);
}
function baseTab(t) {
  if (isSK() && G.lodge && (t === 'shop' || t === 'dry')) t = 'cook';
  if ((camp2()) && G.cave && t === 'shop') t = 'cook'; document.querySelector('#tabs [data-t=dry]').textContent = isPT() || isMN() ? '支度' : isMT() ? 'リキ' : '干す';
  document.body.classList.toggle('lodge', !!((isSK() && G.lodge) || ((camp2()) && G.cave)));
  baseT = t; for (const b of document.querySelectorAll('#tabs button')) b.classList.toggle('on', b.dataset.t === t);
  if (isHK()) $('baseImg').src = t === 'sleep' ? 'assets/hk/base-hk-dusk.jpg' : 'assets/hk/base-hk-in.jpg';
  if (isMT()) $('baseImg').src = 'assets/mt/' + (G.cave ? 'base_yukidou' : G.bigToday && t === 'cook' ? 'base_sahou' : 'card_iri') + '.jpg';
  if (isMN()) $('baseImg').src = 'assets/mn/' + (t === 'shop' ? 'card_morning' : t === 'dex' ? 'card_ridge' : t === 'log' ? 'card_archery' : 'base_ger') + '.jpg';
  if (isPT()) $('baseImg').src = 'assets/pt/' + (t === 'shop' || t === 'dex' ? 'card_camp' : 'base_dusk') + '.jpg';
  if (isSK()) $('baseImg').src = 'assets/sk/' + (G.lodge ? 'base_rifle' : t === 'sleep' ? 'base_rifle' : t === 'dry' ? 'base_eaves' : baseMsg.length && G.bigToday ? 'base_butcher' : t === 'cook' ? 'base_irori' : t === 'shop' ? 'card_road' : 'base_rifle') + '.jpg';
  $('baseH').textContent = `${isMN() ? (G.cave ? '林のふちのゲル' : '冬営地のゲル') : isPT() ? (G.cave ? '奥の風よけ' : 'ガウチョのキャンプ') : isMT() ? (G.cave ? '雪洞' : 'マタギ小屋') : G.lodge ? '谷の猟師小屋' : '小屋'} ― ${dStr(G)}の夜`;
  $('baseStat').textContent = `${isHK() ? '北海道編・' : isSK() ? '四国編・' : isMT() ? 'マタギ編・' : isPT() ? 'パタゴニア編・' : isMN() ? 'モンゴル編・' : ''}所持金 ${yen(G.money)}・体力 ${G.hp}・${inSeason() ? '猟期中' : '猟期外（駆除のみ）'}`;
  $('baseBody').innerHTML = RENDER[t](); $('baseBody').scrollTop = 0;
}
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RENDER = {
  cook() {
    if (isSK() && G.lodge) return lodgeCook(); if (isMT() && G.cave) return mtCaveCook();
    let o = baseMsg.map(m => `<p class="note">${esc(m)}</p>`).join('');
    const MN = meatNames(); if (isHK()) o += '<p class="fine">薪ストーブに火を入れた。濡れた服が乾き、体の芯まで温まる。</p>';
    o += `<p class="meat">${Object.keys(MN).map(k => `${MN[k]} ${G.meat[k] || 0}`).join('・')}</p>`;
    if (G.meal) o += `<p class="note">今夜は${esc(G.meal.name)}を食べた。明日は「${buffOf(G.meal.buff)[0]}」（${buffOf(G.meal.buff)[1]}）</p>`;
    let any = false;
    const DS = dishes(); for (const k in DS) { if (!MN[k] || !(G.meat[k] > 0)) continue; for (const [img, nm, bf, hp] of DS[k]) { any = true; o += `<div class="dish"><img src="assets/${img}.jpg" alt=""><div><b>${nm}</b><span>${MN[k]}1人前・体力+${hp}<br>明日「${buffOf(bf)[0]}」${buffOf(bf)[1]}</span><button class="btn on" data-a="cook" data-k="${k}" data-n="${nm}" ${G.meal ? 'disabled' : ''}>作る</button></div></div>`; } }
    if (!any && !G.meal) o += `<p class="fine">肉がない。今夜は${isMN() ? '乳茶と揚げ菓子' : isPT() ? '固パンとマテ茶' : '握り飯'}で済ませる。山で獲ってこよう。</p>`;
    return o;
  },
  shop() {
    let o = `<p class="meat">所持金 ${yen(G.money)}　活動した日の朝に6,000円が支給される</p>`;
    for (const [k, nm, pr, n, unit, desc, ic] of shopList()) o += `<div class="row2">${ic ? `<img class="sic" src="assets/${ic.includes('/') ? ic : 'mt/' + ic}.webp" alt="">` : ''}<div style="flex:1"><b>${nm}</b>（${unit} ${yen(pr * n)}）<span>${desc}・手持ち ${k.startsWith('m_') ? G.meat[k.slice(2)] || 0 : G.inv[k] || 0}</span></div><button class="btn on" data-a="buy" data-k="${k}" ${G.money < pr * n || (ONCE.includes(k) && G.inv[k]) ? 'disabled' : ''}>${ONCE.includes(k) && G.inv[k] ? '持っている' : '買う'}</button></div>`;
    return o;
  },
  dry() { return isMN() ? mnChoreTab() : isPT() ? ptChoreTab() : isMT() ? mtDogTab() : skDryTab(); },
  log() { return `<div class="jbar"><button class="btn" data-a="jout">書き出す</button></div>` + RENDER.logBody(); },
  logBody() {
    if (isSK()) return skJournal(); if (isMT()) return mtJournal(); if (isPT()) return ptJournal(); if (isMN()) return mnJournal();
    let o = `<div class="nb${isHK() ? ' hk' : ''}">`;
    if (!G.log.length) o += '<p>まだ何も書いていない。</p>';
    for (const e of G.log) o += `<h4>${esc(e.date)}（${e.mode === 'gun' ? '銃猟' : '罠猟'}）</h4><ul>${e.ev.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    return o + '</div>';
  },
  dex() {
    let o = '';
    for (const [k, nm, img, desc] of dexList()) { const d = G.dex[k]; o += d ? `<div class="dex"><img src="assets/${img}.webp" alt=""><div><b>${nm}</b><span>${SP[k] && (SP[k].cls === 'obs' || k === 'kamoshika' || k === 'guanaco') ? `見た ${d.seen}・スケッチ ${(G.sketch && G.sketch[k]) || 0}` : `見た ${d.seen}・獲った ${d.taken}`}</span><span>${desc}</span></div></div>` : `<div class="dex dim"><div class="q">？</div><div><b>？？？</b><span>まだ出会っていない</span></div></div>`; }
    const w = G.pop.filter(p => p.wounded);
    if (w.length) o += `<p class="note">山に残る手負い：${w.map(p => esc(p.mark + p.name)).join('、')}。日ごとに弱るが気が荒くなり、人を警戒するようになる。</p>`;
    return o;
  },
  sleep() {
    const next = isHK() ? (inSeason() ? '2月1日（猟期の終わり）' : '12月1日（次の冬）') : inSeason() ? '2月16日（猟期の終わり）' : '11月15日（猟期の始まり）';
    const hkRow = isHK() ? `<p class="note">明日の天気予報：${esc(forecastText(G.wxNext || (G.wxNext = makeWxPlan((() => { const g = { date: G.date.slice() }; addDays(g, 1); return g.date; })()))))}</p>
      <p>銃の手入れ</p><div class="row"><button class="btn ${G.gunCare ? '' : 'on'}" data-a="care" ${G.gunCare ? 'disabled' : ''}>${G.gunCare ? '手入れ済み' : '結露を拭いて乾かす'}</button></div><p class="fine">${G.gunCare ? 'ストーブの前で結露を拭き、油を差した。明日の照準は曇らない。' : '冷えた銃を暖かい小屋に入れると結露する。拭かないと明日の照準がぶれる。'}</p>` : '';
    const gunRow = G.mode === 'gun' ? `<p>持って行く銃</p><div class="row">${Object.entries(GUNS).filter(([k]) => k !== 'bow' && k !== 'long').map(([k, g]) => `<button class="btn ${(G.gun || 'shotgun') === k ? 'on' : ''}" data-a="gun" data-k="${k}">${g.name}</button>`).join('')}</div><p class="fine">${gunOf().desc}。弾：${gunOf().ammo.map(x => `${AMMOD[x].full} ${G.inv[x]}発`).join('・')}</p>` : '';
    if (isSK()) return skSleepTab(gunRow, next); if (isMT()) return mtSleepTab(gunRow, next); if (isPT()) return ptSleepTab(gunRow); if (isMN()) return mnSleepTab();
    return `${hkRow}<p>明日の猟法</p><div class="row"><button class="btn ${G.mode === 'gun' ? 'on' : ''}" data-a="mode" data-k="gun">銃猟</button><button class="btn ${G.mode === 'trap' ? 'on' : ''}" data-a="mode" data-k="trap">罠猟</button></div>${gunRow}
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
  if (b.dataset.a === 'cook') { const d = dishes()[k].find(x => x[1] === b.dataset.n); G.meat[k]--; whSnd('pot', { vol: 0.7 }); G.meal = { name: d[1], buff: d[2], hp: d[3] }; logEv(`夕食は${d[1]}`); baseMsg = []; save(); baseTab('cook'); }
  if (b.dataset.a === 'buy') { const it = shopList().find(x => x[0] === k); G.money -= it[2] * it[3]; whSnd('coins', { vol: 0.7 }); if (k.startsWith('m_')) G.meat[k.slice(2)] = (G.meat[k.slice(2)] || 0) + it[3]; else G.inv[k] = (G.inv[k] || 0) + it[3]; logEv(`${it[1]}を${it[4]}買った`); save(); baseTab('shop'); }
  if (b.dataset.a === 'snd') { whSetSound(k === 'on'); baseTab('sleep'); }
  if (isSK()) skBaseClick(b.dataset.a, k); if (isMT()) mtBaseClick(b.dataset.a, k); if (isPT()) ptBaseClick(b.dataset.a, k); if (isMN()) mnBaseClick(b.dataset.a, k);
  if (b.dataset.a === 'care') { G.gunCare = true; whSnd('ammo', { vol: 0.6 }); logEv(isSK() ? '雨に濡れた銃を分解して拭いた' : '銃の結露を拭いて手入れした'); save(); baseTab('sleep'); }
  if (b.dataset.a === 'mode') { G.mode = k; G.today.mode = k; save(); baseTab('sleep'); }
  if (b.dataset.a === 'gun') { G.gun = k; G.ammo = GUNS[k].ammo.find(x => G.inv[x] > 0) || GUNS[k].ammo[0]; save(); baseTab('sleep'); }
  if (b.dataset.a === 'sleep') sleep();
  if (b.dataset.a === 'rest') restUntil();
  if (b.dataset.a === 'title') toTitle();
  if (b.dataset.a === 'jout') openJout();
};
// ---------- 日誌の書き出し（端末の中だけで文字にして、コピーかファイル保存。送信はしない） ----------
let joR = 'all';
function journalText(range) {
  const L = [`猟 ― WILD HARVEST ―　${cartName(G.cart)}`, `狩猟日誌（${range === 'day' ? dStr(G) : range === 'week' ? '直近7日' : `${dStr(G)}まで`}）`];
  if (range === 'all') {
    const H = (G.harv || []).slice().reverse(), kg = r => r.kg ? `${r.kg}kg` : '', P = (...a) => a.filter(Boolean).join('・'), st = [];
    if (isPT()) st.push(`切り開いた所 ${G.cutN || 0}か所`, `岩棚に追い込んだ ${G.cornN || 0}回`);
    if (isMN()) { st.push(`サルヒの獲物 ${G.eaN || 0}`, `サルヒを放した ${G.castN || 0}回`, `オオカミの囲みを崩した ${G.brk || 0}回`, `マーモットに助けられた ${G.whN || 0}回`); if (G.hornBest) st.push(`この目で見た一番長い角 ${G.hornBest}cm`); for (const f of G.freed || []) st.push(`${f.y}年の春、サルヒを空へ帰した（ともに獲った獲物 ${f.n}）`); }
    if (st.length) L.push('', '■ 記録', ...st.map(x => '・' + x));
    if (H.length) L.push('', '■ 大きな獲物', ...H.map(r => '・' + (isMN() ? `${r.y}年 ${r.date}　アルガリ　角 ${r.horn}cm` : `${r.date}　${r.name}　` + P(isPT() && r.pts ? `枝角${r.pts}本` : '', kg(r), r.how, r.carry, r.late ? '見回り遅れ' : r.bonus ? '状態よし' : ''))));
    const D = dexList().filter(([k]) => G.dex[k]).map(([k, nm]) => { const d = G.dex[k], sk = G.sketch && G.sketch[k]; return `・${nm}　` + P(`見た ${d.seen}`, d.taken ? `獲った ${d.taken}` : '', sk ? `スケッチ ${sk}` : ''); });
    if (D.length) L.push('', '■ 出会った獣と鳥', ...D);
  }
  const E = (range === 'day' ? G.log.slice(0, 1) : range === 'week' ? G.log.slice(0, 7) : G.log).slice().reverse();
  L.push('', '■ 日ごとの記録'); if (!E.length) L.push('まだ何も書いていない。');
  for (const e of E) L.push('', `【${e.date}】${G.cart && !isHK() ? '' : e.mode === 'gun' ? '銃猟' : '罠猟'}`, ...e.ev.map(x => '・' + String(x).replace(/<br>/g, ' ').replace(/<[^>]+>/g, '')));
  return L.join('\n') + '\n';
}
const joMsg = m => { $('joMsg').textContent = m; };
let joDL = null; // Claude上の版だけにある保存の仕組み。無ければ null
function joFill() { $('joTxt').value = journalText(joR); $('joTxt').scrollTop = 0; for (const b of document.querySelectorAll('#joR button')) b.classList.toggle('on', b.dataset.r === joR); joMsg(`${$('joTxt').value.length.toLocaleString()}文字。古い日から順に並ぶ`); }
function openJout() {
  joFill(); $('jout').classList.add('on'); whSnd('page', { vol: 0.5 });
  if (window.claude && window.claude.use && !joDL) { $('joSave').style.display = 'none'; Promise.resolve(window.claude.use('downloads')).then(d => { joDL = d; if (d) $('joSave').style.display = ''; }).catch(() => { }); }
}
async function joCopy() {
  const t = $('joTxt'); let ok = false;
  try { await navigator.clipboard.writeText(t.value); ok = true; } catch (_) { try { t.focus(); t.setSelectionRange(0, t.value.length); ok = document.execCommand('copy'); } catch (_) { } }
  if (ok) joMsg('コピーした。メモなどに貼り付けられる'); else { t.focus(); t.setSelectionRange(0, t.value.length); joMsg('コピーできなかった。選ばれた文字を長押しして「コピー」を選ぶ'); }
}
async function joSave() {
  const text = $('joTxt').value, name = `猟_${cartName(G.cart)}_日誌_${G.date[0]}-${String(G.date[1]).padStart(2, '0')}-${String(G.date[2]).padStart(2, '0')}.txt`;
  if (joDL) { try { await joDL.save({ filename: name, data: text }); joMsg('保存した'); } catch (_) { joMsg('保存しなかった。「コピー」も使える'); } return; }
  // 先頭のBOMは、Windowsのメモ帳などで文字化けさせないため
  const blob = new Blob(['\ufeff' + text], { type: 'text/plain;charset=utf-8' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare) {
    try { const f = new File([blob], name, { type: 'text/plain' }); if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); joMsg('書き出した'); return; } }
    catch (e) { if (e && e.name === 'AbortError') { joMsg('保存をやめた'); return; } }
  }
  const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); joMsg('ダウンロードに保存した');
}
$('joR').onclick = e => { const b = e.target.closest('button'); if (b) { joR = b.dataset.r; joFill(); } };
$('joCopy').onclick = joCopy; $('joSave').onclick = joSave; $('joClose').onclick = () => $('jout').classList.remove('on');
// 雪：12月20日〜2月の夜に時々降り、3〜5日積もってから解けかけになり、消える
function snowSeason(g) { const [, m, d] = g.date; if (isMN()) return m >= 11 || m <= 2; return (m === 12 && d >= 20) || m === 1 || m === 2; }
function snowNight() {
  if (!G.snow) G.snow = 0;
  if (snowSeason(G) && rnd() < (G.snow ? 0.1 : 0.22)) { const first = !G.snow; G.snow = 2; G.snowLeft = 3 + Math.floor(rnd() * 3); G.fresh = true; logEv('夜のうちに雪が積もった'); return first ? '<b>夜のうちに雪が積もった</b>。足跡がよく残る。' : '<b>雪が降り足した</b>。'; }
  G.fresh = false;
  if (G.snow) { G.snowLeft--; if (G.snowLeft <= 0) { G.snow = 0; return '雪はすっかり解けた。'; } if (G.snowLeft === 1 || !snowSeason(G)) { G.snow = 1; return '雪が解けかけている。'; } }
  return '';
}
function sleep() {
  const skMsg = isSK() ? skNight() : isMT() ? mtNight() : isPT() ? ptNight() : isMN() ? mnNight() : '';
  if (!isSK()) for (const t of G.traps) {
    if (t.caught) continue;
    const ev = t.ev || { n: 0, sp: {} };
    const p = Math.min(0.75, 0.1 + Math.min(0.35, ev.n * 0.05) + (ev.near ? 0.15 : 0) + (t.care ? 0.12 : 0) + (t.type === 'box' ? 0.2 : 0));
    if (rnd() < p) {
      const ar = t.area || 'satoyama', allow = (isHK() ? (t.type === 'snare' ? ['ezoshika', 'hare', 'tanuki', 'fox'] : ['raccoon', 'tanuki', 'fox']) : t.type === 'snare' ? ['deer', 'boar', 'kyon', 'badger'] : ['boar', 'badger']).filter(sp => G.pop.some(q => (q.area || 'satoyama') === ar && q.sp === sp));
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
  G.hp = Math.min(G.frost ? 70 : 100, G.hp + (isPT() ? ptSleepHp() : isMT() ? mtSleepHp() : isSK() && G.lodge ? 28 : 40) + (G.meal ? G.meal.hp : 0)); G.buff = G.meal ? G.meal.buff : null; G.meal = null; G.frost = false;
  addDays(G, 1); G.day++; G.stipend = false; G.atBase = false; newToday();
  let snowMsg = '';
  if (cold()) { G.wxPlan = G.wxNext || makeWxPlan(G.date); G.wxNext = null; G.gunReady = !!G.gunCare; G.gunCare = false; snowMsg = `${skMsg}天気予報：${forecastText(G.wxPlan)}。${G.gunReady ? '' : '<br>銃が結露したままだ。照準が曇る。'}`; }
  else if (isSK()) snowMsg = skMsg + skMorning();
  else if (isPT()) snowMsg = skMsg; else if (isMN()) snowMsg = skMsg + snowNight();
  else snowMsg = snowNight();
  $('base').classList.remove('on'); startDay();
  const sw = !isMN() && inSeason() !== inSeason({ cart: G.cart, date: (() => { const g = { date: G.date.slice() }; addDays(g, -1); return g.date; })() });
  toast(`${dStr(G)}の朝。${snowMsg}${sw ? (inSeason() ? '<b>猟期が始まった</b>。' : `<b>猟期が終わった</b>。${isHK() ? 'エゾシカとアライグマの駆除だけ' : isSK() ? '猪と鹿の駆除だけ' : isMT() ? '次の冬まで獲れる獣はいない' : isPT() ? 'アカシカとイノシシの駆除は続けられる' : 'キジは撃てない'}。`) : ''}${G.buff ? `「${buffOf(G.buff)[0]}」が効いている` : ''}`, 3.4);
}
function restUntil() {
  const [y, m] = G.date, tgt = isMN() ? [m >= 10 ? y + 1 : y, 3, 1] : isPT() ? [m > 4 || (m === 4 && G.date[2] >= 3) ? y + 1 : y, 4, 3] : isMT() ? [m === 12 && G.date[2] >= 20 ? y + 1 : y, 12, 20] : isHK() ? (inSeason() ? [m >= 10 ? y + 1 : y, 2, 1] : [y, 12, 1]) : inSeason() ? [m >= 11 ? y + 1 : y, 2, 16] : [m >= 11 ? y + 1 : y, 11, 15];
  const n = Math.round((Date.UTC(tgt[0], tgt[1] - 1, tgt[2]) - Date.UTC(G.date[0], G.date[1] - 1, G.date[2])) / 864e5);
  for (const p of [...G.pop]) if (p.wounded) { G.pop.splice(G.pop.indexOf(p), 1); }
  for (let i = 0; i < 6; i++) repop(1);
  logEv(`${tgt[1]}月${tgt[2]}日まで、山に入らず休んだ`);
  G.hp = 100; addDays(G, n - 1); G.day += n - 1; sleep();
}
// ---- タイトル ----
function showTitle() { $('title').classList.add('on'); $('loading').style.display = 'none'; $('tBtns').style.display = ''; $('tCont').style.display = CARTS.some(c => loadSave(c[0])) ? '' : 'none'; document.body.classList.remove('hk', 'sk', 'mt', 'pt', 'mn', 'lodge'); whWind(0); whRain(0); }
const CARTS = [['', '本州編'], ['hk', '北海道編'], ['sk', '四国編'], ['mt', 'マタギ編'], ['pt', 'パタゴニア編'], ['mn', 'モンゴル編']], cartName = c => CARTS.find(x => x[0] === (c === 'honshu' ? '' : c || ''))[1];
// 北海道編は絵を読み込んでから、地形を作って始める
function enterCart(cart, go) {
  document.body.classList.toggle('hk', cart === 'hk'); document.body.classList.toggle('sk', cart === 'sk');
  document.body.classList.toggle('mt', cart === 'mt'); document.body.classList.remove('lodge'); document.body.classList.toggle('pt', cart === 'pt' || cart === 'mn'); document.body.classList.toggle('mn', cart === 'mn'); if (cart === 'pt') TEXN.path = 'pt_dirt'; else if (cart === 'mn') TEXN.path = 'mn_yard'; else delete TEXN.path;
  if (cart === 'mn') { loadMN(() => { $('loading').style.display = ''; $('loadTxt').textContent = 'アルタイのふもとを描いています…'; setTimeout(() => { setWorld('mn_camp'); $('loading').style.display = 'none'; go(); }, 30); }); return; }
  if (cart === 'pt') { window.dropWorlds('pt_'); loadPT(() => { $('loading').style.display = ''; $('loadTxt').textContent = 'パタゴニアの荒野を描いています…'; setTimeout(() => { setWorld('pt_camp'); $('loading').style.display = 'none'; go(); }, 30); }); return; }
  Object.assign(SP.hare, { name: cart === 'mt' ? 'ノウサギ' : 'ユキウサギ' }); Object.assign(SP.bear, cart === 'mt' ? { name: 'ツキノワグマ', tr: 'tr_kuma', roam: 45 } : { name: '熊', tr: 'tr_bear', roam: null });
  if (cart === 'mt') { loadMT(() => { $('loading').style.display = ''; $('loadTxt').textContent = 'ブナの雪山を描いています…'; setTimeout(() => { setWorld('mt_road'); $('loading').style.display = 'none'; go(); }, 30); }); return; }
  if (cart === 'sk') { loadSK(() => { $('loading').style.display = ''; $('loadTxt').textContent = '四国の山を描いています…'; setTimeout(() => { setWorld('sk_stream'); $('loading').style.display = 'none'; go(); }, 30); }); return; }
  if (cart !== 'hk') { if (WD.id !== 'satoyama') setWorld('satoyama'); go(); return; }
  loadHK(() => { $('loading').style.display = ''; $('loadTxt').textContent = '雪の北海道を描いています…'; setTimeout(() => { setWorld('pasture'); $('loading').style.display = 'none'; go(); }, 30); });
}
function toTitle() { closeCard(); whRain(0); $('base').classList.remove('on'); S = null; G = null; showTitle(); }
let lastCart = null;
function continueGame(cart) {
  closeCard(); cart = cart || lastCart || CARTS.find(c => loadSave(c[0]))?.[0] || 'honshu'; lastCart = cart;
  const ck = cart === 'honshu' ? '' : cart, g = loadSave(ck); if (!g) { toTitle(); return; }
  enterCart(cart, () => { G = g; $('title').classList.remove('on'); if (G.atBase) { S = null; if (G.today && G.log[0] && G.log[0].date === G.today.date) G.log[0] = G.today; showBase(['つづきから再開した']); } else { if (!G.today) newToday(); startDay(); toast(`${dStr(G)}の朝から再開`, 2.4); } });
}
function chooseMode(cart) { if (cart === 'mn') { mnIntro(); return; } if (cart === 'pt') { ptIntro(); return; } if (cart === 'mt') { mtIntro(); return; } if (cart === 'sk') { skIntro(); return; } card(cart === 'hk' ? 'assets/hk/card_wetland.jpg' : '', '猟法を選ぶ', cart === 'hk' ? '<b>銃猟</b>：雪の上の足跡を追い、ライフルで遠くを狙う。横風と息に気をつける。<br><b>罠猟</b>：凍った地面に罠を仕掛け、翌朝から見回る。<br>小屋でいつでも切り替えられる。' : '<b>銃猟</b>：忍び寄って撃つ。スラッグ弾で大物、細粒散弾で鳥。<br><b>罠猟</b>：獣道に罠を仕掛け、翌朝から見回る。<br>小屋でいつでも切り替えられる。', [['銃猟', () => begin('gun', cart)], ['罠猟', () => begin('trap', cart)]]); }
function begin(mode, cart) { closeCard(); lastCart = cart; enterCart(cart, () => { $('title').classList.remove('on'); if (cart === 'hk') newGameHK(mode); else if (cart === 'sk') newGameSK(); else if (cart === 'mt') newGameMT(); else if (cart === 'pt') newGamePT(); else if (cart === 'mn') newGameMN(); else newGame(mode); }); }
$('tCont').onclick = () => {
  const L = CARTS.map(c => [c, loadSave(c[0])]).filter(x => x[1]);
  if (L.length > 1) card('', 'どれを続けますか', L.map(([c, g]) => `<b>${c[1]}</b>：${esc(dStr(g))}まで`).join('<br>'), L.map(([c]) => [c[1], () => continueGame(c[0] || 'honshu')]));
  else if (L.length) continueGame(L[0][0][0] || 'honshu');
};
$('tHelp').onclick = () => { $('help').style.display = 'flex'; };
function newFor(cart) {
  const ck = cart === 'honshu' ? '' : cart, sv = loadSave(ck), nm = cartName(cart);
  if (!sv) { chooseMode(cart); return; }
  card('', `${nm}をはじめから`, `${nm}のセーブがあります。はじめからにすると、今までの記録は消えます。`, [['はじめから', () =>
    card('', '本当に消しますか？', `${esc(dStr(sv))}まで続けた${nm}の狩猟日誌も消えます。`, [['消す', () =>
      card('', '最後の確認です', '元には戻せません。', [['消してはじめる', () => { try { localStorage.removeItem(saveKey(ck)); } catch (_) { } chooseMode(cart); }], ['やめる', closeCard]])], ['やめる', closeCard]])], ['やめる', closeCard]]);
}
$('tNew').onclick = () => card('', 'どの山へ', '<b>本州編</b>：里山から深山へ。猪・鹿・熊、秋から冬の山。<br><b>北海道編</b>：雪の牧草地から高地へ。エゾシカ・ヒグマ、体温と吹雪との勝負。<br><b>四国編</b>：雨と霧の急な里山へ。罠の見回りと猟犬、背負子で下ろす猪猟。<br><b>マタギ編</b>：豪雪のブナ林へ。熊犬リキと熊を追い、雪洞で夜を越す。<br><b>パタゴニア編</b>：風の草原へ。突風を読み、トゲ灌木を切り開き、荷馬と歩く。<br><b>モンゴル編</b>：大草原へ。馬上の弓、降りて長銃、空にはイヌワシのサルヒ。', [['本州編', () => newFor('honshu')], ['北海道編', () => newFor('hk')], ['四国編', () => newFor('sk')], ['マタギ編', () => newFor('mt')], ['パタゴニア編', () => newFor('pt')], ['モンゴル編', () => newFor('mn')]]);
$('bTea').onclick = e => { e.stopPropagation(); drinkTea(); };
$('bHut').onclick = () => { if (isMN() && S && !S.over) { mnBtn($('bHut').dataset.k || 'home'); return; } if (isPT() && S && !S.over && $('bHut').dataset.k) { ptBtn($('bHut').dataset.k); return; } if (isMT() && S && !S.over && $('bHut').dataset.k) { caveUI($('bHut').dataset.k); return; } if (atLodge() && !S.over) { card('assets/sk/base_rifle.jpg', '谷の猟師小屋', `${S.h.carry ? `${S.h.carry.name}を軒下に吊るし、` : ''}今日はここに泊まる。セーブされ、明日の朝はここから出られる。<br>買い物・干し肉・肉の持ち帰りは、里の小屋に戻ってから。`, [['泊まる', () => { closeCard(); enterBase(); }], ['まだ歩く', closeCard]]); return; } if (S && !S.over) card('', '小屋に入る', '今日の猟を終えて小屋に入る。夜は料理・補充・日誌の時間。ここでセーブされる。', [['入る', () => { closeCard(); enterBase(); }], ['まだ山にいる', closeCard]]); };

// ==================== 四国編：霧の里山と罠見回り ====================
// 天気：clear晴れ / breeze乾いた風 / mist濃霧 / rain雨 / heavy大雨
// vis=見える距離、mask=音の届き方（小さいほど音が消える）、dry=足音（落ち葉の乾き）、aim=照準の輪
const SKW = {
  clear: { n: '晴れ', vis: 1, mask: 1, dry: 1.1, aim: 1, wind: 1 }, breeze: { n: '乾いた風', vis: 1, mask: 0.95, dry: 1.45, aim: 1.05, wind: 1.8 },
  mist: { n: '濃霧', vis: 0.36, mask: 0.95, dry: 0.8, aim: 1, wind: 0.4 }, rain: { n: '雨', vis: 0.7, mask: 0.6, dry: 0.65, aim: 1.15, wind: 1.1 }, heavy: { n: '大雨', vis: 0.45, mask: 0.36, dry: 0.5, aim: 1.35, wind: 1.7 }
};
const SK_TYPE = { clear: '晴れ', breeze: '晴れて乾いた風', mist: '濃い霧', rain: '雨', heavy: '大雨' };
function makeSkPlan() {
  const q = rnd(), type = q < 0.28 ? 'clear' : q < 0.46 ? 'breeze' : q < 0.62 ? 'mist' : q < 0.84 ? 'rain' : 'heavy';
  const seg = [], am = rnd() < 0.55;
  if (type === 'clear' || type === 'breeze') { seg.push([0, am ? 'mist' : 'clear'], [8 + rnd() * 1.3, type === 'breeze' && !am ? 'breeze' : 'clear']); if (type === 'breeze') seg.push([10, 'breeze']); }
  else if (type === 'mist') seg.push([0, 'mist'], [12.5 + rnd() * 3, 'clear']);
  else { const t = 7.5 + rnd() * 4.5; seg.push([0, am ? 'mist' : 'clear'], [t, 'rain']); if (type === 'heavy') seg.push([t + 1 + rnd(), 'heavy'], [t + 3 + rnd() * 1.5, 'rain']); seg.push([t + 4.5 + rnd() * 2, rnd() < 0.5 ? 'mist' : 'clear']); }
  return { type, seg, dir: rnd() * TAU, told: rnd() < 0.8 ? type : ['clear', 'rain', 'mist'][Math.floor(rnd() * 3)] };
}
const skForecast = p => `${SK_TYPE[p.told]}${p.told === 'heavy' ? '。沢の増水に注意' : p.told === 'mist' ? '。尾根では迷いやすい' : p.told === 'breeze' ? '。落ち葉がよく鳴る' : ''}`;
function skStAt(min) { let st = 'clear'; for (const [t, k] of S.skp.seg) if (min / 60 >= t) st = k; return st; }
// 沢の水位：0平水〜1濁流。雨で上がり、やむとゆっくり下がる
const LVN = l => l < 0.3 ? '平水' : l < 0.65 ? '増水' : '濁流';
function skNewDay() {
  if (!G.wxPlan) G.wxPlan = makeSkPlan(); S.skp = G.wxPlan; S.lv = G.lv || 0;
  const st = skStAt(S.min + 40), w = SKW[st]; S.sw = { st, vis: w.vis, mask: w.mask, dry: w.dry, aim: w.aim, wind: w.wind };
  S.wind.dir = S.skp.dir; S.jerkyEat = 0;
  if (G.withDog) S.dog = { x: S.h.x + 2, y: S.h.y + 2, face: -1.5, st: 'heel', anim: 0, idle: 0, senseT: 1, hp: G.dogHp };
  dogBtn();
}
// 試験用：天気をその場で変える
function setSky(st) { S.skp = { type: st, seg: [[0, st]], dir: S.wind.dir, told: st }; Object.assign(S.sw, { st, vis: SKW[st].vis, mask: SKW[st].mask, dry: SKW[st].dry, aim: SKW[st].aim, wind: SKW[st].wind }); }
function skEnterArea() { const D = S.dog; if (D) { D.x = S.h.x + 1.5; D.y = S.h.y + (S.h.y < 50 ? 1 : -1); if (D.st !== 'hurt') D.st = 'heel'; D.tgt = null; dogBtn(); } }
function skUpdateSky(dt) {
  const st = skStAt(S.min), w = SKW[st], sw = S.sw, k = Math.min(1, dt * 0.25), h = S.h, gm = dt * 0.9;
  // 尾根の霧は濃く、谷底は音がこもる
  const vis = w.vis * (st === 'mist' && S.area === 'sk_ridge' ? 0.8 : 1);
  sw.vis += (vis - sw.vis) * k; for (const f of ['mask', 'dry', 'aim', 'wind']) sw[f] += (w[f] - sw[f]) * k;
  if (st !== sw.st) {
    const was = sw.st; sw.st = st;
    toast({ clear: was === 'mist' ? '霧が晴れてきた' : '雨が上がった', breeze: '<b>乾いた風が出てきた</b>。落ち葉がよく鳴る。足音が遠くまで届く', mist: '<b>霧が下りてきた</b>。見通しが利かない。ゴンの鼻が頼りだ', rain: '<b>雨が降り出した</b>。足音が消える。寄るなら今だが、斜面は滑る', heavy: '<b>雨脚が強くなった</b>。沢の水かさが増していく' }[st], 3.2);
    logEv(`${hhmm(S.min)}、${w.n}`);
  }
  const wet = st === 'rain' || st === 'heavy';
  S.lv = Math.max(0, Math.min(1, S.lv + gm * (st === 'heavy' ? 0.0065 : st === 'rain' ? 0.0014 : -0.0009)));
  if (wet) { h.wet = Math.min(100, h.wet + gm * (st === 'heavy' ? 1.2 : 0.6) * (G.inv.kappa ? 0.2 : 1)); if (!G.gunWet) G.gunWet = true;
    S.buryT = (S.buryT || 0) - dt; if (S.buryT <= 0) { S.buryT = 1.5; const lim = st === 'heavy' ? 25 : 70; S.prints = S.prints.filter(p => S.min - p.t < lim); S.blood = S.blood.filter(b => S.min - b.t < lim); } }
  else h.wet = Math.max(0, h.wet - gm * 0.25);
  S.wind.dir = S.skp.dir + Math.sin(S.t * 0.021) * 0.45 + Math.sin(S.t * 0.071) * 0.15; S.wind.str = (1 + 0.3 * Math.sin(S.t * 0.05)) * sw.wind;
  whRain(st === 'heavy' ? 1 : st === 'rain' ? 0.45 : 0);
}
// ---- 斜面と沢 ----
const inClear = (x, y) => terrain(x, y) === 'clearw';
const deepW = () => WD.streamW ? WD.streamW(S.h.y) > 3 : false; // 清流河原の本流だけが深い
function skStepK(ang) {
  const h = S.h, s = WD.slopeAt(h.x, h.y), up = s.gx * Math.cos(ang) + s.gy * Math.sin(ang); // 正なら登り
  S.up = up; S.grade = s.g; let k = up > 0 ? 1 - Math.min(0.6, up * 0.9) : 1 + Math.min(0.12, -up * 0.25);
  if (inClear(h.x, h.y)) k *= deepW() ? 0.62 - 0.4 * S.lv : 0.85;
  if (terrain(h.x, h.y) === 'nuta') k *= 0.72;
  return k * (1 - 0.0015 * h.wet);
}
function skDrain() {
  const h = S.h; let k = 1 + 0.5 * h.wet / 100;
  if (h.moving) k *= 1 + 1.8 * Math.max(0, S.up || 0); if (h.moving && inClear(h.x, h.y) && deepW()) k *= 1.5 + 4 * S.lv;
  return k;
}
// 運搬：背負子は登りに強いが滑る。引きずりは下り専用に近い
function skCarryK(a, k) {
  const up = k === 'speed' || S.h.moving ? S.up || 0 : 0, wt = a.sp === 'oboar' ? 1.35 : a.sp === 'yboar' || SP[a.sp].cls === 'mid' ? 0.6 : 1, load = wt * (a.dressed ? 0.75 : 1);
  if (k === 'speed') return S.drag ? Math.max(0.2, Math.min(1, 1 - 0.42 * load - 1.5 * up)) : Math.max(0.3, 1 - 0.36 * load - 0.3 * Math.max(0, up));
  return S.drag ? 1 + 0.35 * load + 2 * Math.max(0, up) : 1 + 0.6 * load + 0.8 * Math.max(0, up);
}
function skSwapCarry() { if (!S.h.carry) return; S.drag = !S.drag; S.min += 1; whSnd('drop', { vol: 0.5 }); toast(S.drag ? `${S.h.carry.name}を下ろして引きずる。下りは速い` : `${S.h.carry.name}を背負子で背負った。登れるが、滑りやすい`, 2); showTool(); }
function skHazard() {
  const h = S.h, walk = S.gait === 'walk', wetG = S.sw.st === 'rain' || S.sw.st === 'heavy' ? 2.2 : S.sw.st === 'mist' ? 1.2 : 0.55;
  if (inClear(h.x, h.y) && deepW()) {
    h.wet = Math.min(100, h.wet + 5 + 9 * S.lv);
    if (S.lv > 0.6 && rnd() < 0.085 * S.lv * (G.inv.sawagutsu ? 0.45 : 1)) { h.hp -= 11; S.flash = 0.2; whSnd('thud', { vol: 0.8 }); for (let k = 0; k < 14; k++) { if (inClear(h.x, h.y + 0.6)) h.y += 0.6; } h.tx = null; toast('<b>濁流に足をさらわれた！</b> 水が引くのを待つか、覚悟して渡る', 2.8); if (!S.sweptLog) { S.sweptLog = 1; logEv('増水した沢で流されかけた'); } }
    return;
  }
  const g = (S.grade || 0) - 0.22; if (g <= 0 || terrain(h.x, h.y) === 'path' && rnd() < 0.6) return;
  const p = g * 0.05 * wetG * (walk ? 1 : 0.2) * (h.carry && !S.drag ? 1.9 : 1) * (G.inv.sawagutsu ? 0.4 : 1) * ((S.up || 0) < 0 ? 1.4 : 1);
  if (rnd() < p) {
    const s = WD.slopeAt(h.x, h.y), L = 1.5 + S.grade * 5 * (h.carry && !S.drag ? 1.4 : 1); let d = 0;
    for (; d < L; d += 0.3) { const x = h.x - s.gx / s.g * 0.3, y = h.y - s.gy / s.g * 0.3; if (solidAt(x, y)) break; h.x = x; h.y = y; }
    h.hp -= 3 + d * 1.6; S.flash = 0.12; h.tx = null; hunterNoise(26, 'walk'); whSnd('thud', { vol: 0.9 }); whSnd('rustle', { vol: 0.7 });
    toast(`<b>斜面で足を滑らせた</b>（${d.toFixed(0)}m滑り落ちた）${h.carry && !S.drag ? '。重い荷に引っぱられた' : ''}`, 2.4);
  }
}
const skLost = () => isSK() && S && S.sw && S.sw.st === 'mist' && S.sw.vis < 0.5 && S.area === 'sk_ridge' && terrain(S.h.x, S.h.y) !== 'path';
function eatJerky() { if (!S || S.over) return; if (!(G.jerky > 0)) { toast('干し肉がない。小屋の「干す」で仕込める', 2); return; } G.jerky--; S.h.hp = Math.min(100, S.h.hp + 25); passMinutes(3); whSnd('ui', { vol: 0.5 }); toast(`干し肉をかじった。体力 ${Math.round(S.h.hp)}（残り${G.jerky}枚）`, 2); }
function skHud() {
  const h = S.h; $('wBar').style.width = h.wet + '%'; $('wTxt').textContent = h.wet > 2 ? `濡れ ${Math.round(h.wet)}%` : '乾いている';
  const g = WD.slopeAt(h.x, h.y).g, up = h.moving ? S.up || 0 : 0;
  $('wxTxt').textContent = `${SKW[S.sw.st].n}・沢は${LVN(S.lv)}・${g < 0.15 ? '平ら' : (up > 0.12 ? '登り' : up < -0.12 ? '下り' : '斜面') + (g > 0.45 ? '（急）' : '')}`;
  $('bTea').textContent = `干し肉 ${G.jerky || 0}`;
}
// ---- 猟犬ゴン（四国犬） ----
// heel=そばを歩く seek=探しに行く bay=猪を吠え止める back=戻る hurt=けが
function dogBtn() { $('bTrap').style.display = ''; $('bTrap').innerHTML = '罠'; const b = $('bDog'), D = S && S.dog; b.style.display = D ? '' : 'none'; if (!D) return; b.innerHTML = D.st === 'hurt' ? 'ゴン<br>けが' : D.st === 'heel' ? 'ゴン<br>行け' : 'ゴン<br>戻れ'; b.classList.toggle('on', D.st === 'seek' || D.st === 'bay' || D.st === 'drive'); }
function dogCmd() {
  const D = S && S.dog; if (!D || S.over) return;
  if (D.st === 'hurt') { toast('ゴンは足をかばっている。今日はもう走れない', 2); return; }
  if (D.st !== 'heel') { D.st = 'back'; D.tgt = null; whSnd('ok', { vol: 0.3 }); toast('口笛を吹いてゴンを呼び戻した', 1.8); hunterNoise(30, 'walk'); dogBtn(); return; }
  if (!G.dogTip) { G.dogTip = true; card('assets/sk/card_dog.jpg', 'ゴンを放す', '四国犬のゴンは、鼻で獣を探し出す。<br><b>猪</b>は吠えて足止めする。その間に近づいて撃つ。大物や手負いほどゴンが危ない。<br><b>鹿</b>は向こう側へ回り込み、あなたの方へ追い出す。待ち構えて撃つ。<br>ゴンが射線に近い時は撃てない。', [['行け', () => { closeCard(); dogGo(); }]]); return; }
  dogGo();
}
function dogGo() {
  const D = S.dog, h = S.h; let best = null, bd = 1e9;
  for (const a of S.animals) { if (a.fly || a.st === 'down' || a.st === 'trapped' || SP[a.sp].cls === 'obs' || a.sp === 'monkey') continue; let d = Math.hypot(a.x - h.x, a.y - h.y); if (d > 120 * (S.sw.st === 'heavy' ? 0.6 : S.sw.st === 'rain' ? 0.8 : 1)) continue; if (SP[a.sp].boar) d *= 0.65; else if (SP[a.sp].cls !== 'big') d *= 1.7; if (a.wounded) d *= 0.4; if (d < bd) { bd = d; best = a; } }
  D.st = 'seek'; D.t = 0; D.tgt = best; D.gx = h.x + Math.cos(h.face) * 40; D.gy = h.y + Math.sin(h.face) * 40; whSnd('bark', { vol: 0.5 });
  toast(best ? `ゴンが<b>${dirName(Math.atan2(best.y - h.y, best.x - h.x))}</b>へ駆け出した` : 'ゴンが臭いを探して駆け出した', 2); dogBtn();
}
function dogMove(x, y, sp, dt) { const D = S.dog, dx = x - D.x, dy = y - D.y, L = Math.hypot(dx, dy); if (L < 0.4) return true; const st = Math.min(L, sp * dt); D.x += dx / L * st; D.y += dy / L * st; const t = Math.atan2(dy, dx); D.face += Math.atan2(Math.sin(t - D.face), Math.cos(t - D.face)) * Math.min(1, dt * 9); D.run = sp > 4; D.mv = 0.15; return L < 0.6; }
function dogHurt(n, by) {
  const D = S.dog; D.hp -= n; S.rings.push({ x: D.x, y: D.y, R: 6, t: 0, k: 'walk' }); whAt('yelp', D.x, D.y, S.h.x, S.h.y, 260);
  if (D.hp <= 35) { D.hp = Math.max(10, D.hp); if (D.tgt) { D.tgt.bayed = false; D.tgt.alert = 3; D.tgt.threat = { x: D.x, y: D.y }; } D.st = 'hurt'; D.tgt = null; toast(`<b>ゴンが${by}の牙にかかった！</b> 足を引いて戻ってくる。今日はもう放せない`, 3.4); logEv(`ゴンが${by}にやられてけがをした`); dogBtn(); }
  else toast(`ゴンが${by}の突き上げを受けた（傷 ${100 - Math.round(D.hp)}）。早く仕留めるか、呼び戻す`, 2.4);
}
function dogBlock(a) {
  const D = S.dog; if (!D || !SP[a.sp].boar || a.blocked || D.hp <= 40 || (D.st !== 'heel' && D.st !== 'back') || Math.hypot(D.x - S.h.x, D.y - S.h.y) > 14) return false;
  a.blocked = true; if (rnd() > 0.6) return false;
  D.st = 'bay'; D.tgt = a; D.t = 0; D.until = 14 + rnd() * 10; D.lung = 2; a.bayed = true; a.st = 'feed'; toast('<b>ゴンが割って入った！</b> 猪を吠え止めている', 2.4); logEv('突進してきた猪を、ゴンが食い止めた'); dogBtn(); return true;
}
function dogInLine(a) {
  const D = S.dog; if (!D || D.st === 'heel') return false; const h = S.h, dx = a.x - h.x, dy = a.y - h.y, L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1.05, ((D.x - h.x) * dx + (D.y - h.y) * dy) / L2));
  return t > 0.03 && Math.hypot(D.x - h.x - dx * t, D.y - h.y - dy * t) < 1.3;
}
function updateDog(dt) {
  const D = S.dog, h = S.h; if (!D) return; D.anim += dt; D.mv = Math.max(0, (D.mv || 0) - dt); D.run = false;
  if (D.st === 'heel' || D.st === 'hurt') {
    const d = Math.hypot(h.x - D.x, h.y - D.y), side = h.face + 2.3, gx = h.x + Math.cos(side) * 2.6, gy = h.y + Math.sin(side) * 2.6;
    if (d > 3.6 || (h.moving && Math.hypot(gx - D.x, gy - D.y) > 1)) { dogMove(gx, gy, Math.min(D.st === 'hurt' ? 3 : 7, 1 + d), dt); D.idle = 0; if (D.st === 'hurt') D.run = false; } else D.idle += dt;
    // 鼻が利く：見えない獣の方角を教える。かかった罠が先。風上の獣ほど遠くから分かる
    D.senseT -= dt; if (D.st === 'heel' && D.senseT <= 0) {
      D.senseT = 1.2; let best = null, bd = 1e9; const R = 48 * (S.sw.st === 'heavy' ? 0.5 : S.sw.st === 'rain' ? 0.75 : 1);
      for (const a of S.animals) { if (a.fly || a.st === 'down' || a.st === 'trapped' || SP[a.sp].cls === 'obs') continue; const dx = a.x - D.x, dy = a.y - D.y, L = Math.hypot(dx, dy) || 1, up = -(dx * Math.cos(S.wind.dir) + dy * Math.sin(S.wind.dir)) / L; if (L < R * (1 + 0.6 * up) && L < bd && !isVisible(a.x, a.y)) { bd = L; best = a; } }
      const th = dogTrapSense(D); if (th) { D.hint = th; best = null; } else D.hint = best ? { a: Math.atan2(best.y - D.y, best.x - D.x), big: SP[best.sp].boar } : null;
      if (best && !(S.t - (D.said || -99) < 25)) { D.said = S.t; toast(`ゴンが<b>${dirName(D.hint.a)}</b>へ鼻を上げた${D.hint.big ? '。背中の毛が逆立っている' : ''}`, 2); whSnd('sniff', { vol: 0.5 }); }
    }
    if (D.hint && !h.moving && D.idle > 0.4) D.face = D.hint.a; return;
  }
  D.hint = null; D.t += dt; const a = D.tgt;
  if (D.st === 'back') { if (dogMove(h.x, h.y, 7, dt) || Math.hypot(h.x - D.x, h.y - D.y) < 3) { D.st = 'heel'; D.idle = 0; dogBtn(); } return; }
  if (a && (a.st === 'down' || a.fly || a.st === 'trapped' || !S.animals.includes(a))) { D.tgt = null; D.st = 'back'; dogBtn(); return; }
  if (D.st === 'seek') {
    if (!a) { if (dogMove(D.gx, D.gy, 6, dt) || D.t > 14) { D.st = 'back'; toast('ゴンは何も見つけられずに戻ってくる', 2); dogBtn(); } return; }
    if (D.t > 40) { D.st = 'back'; D.tgt = null; toast('ゴンが見失って戻ってくる', 2); dogBtn(); return; }
    const deer = SP[a.sp].grazer, dH = Math.atan2(a.y - h.y, a.x - h.x);
    // 鹿は向こう側へ回り込んでから追い出す
    const gx = deer ? a.x + Math.cos(dH) * 14 : a.x, gy = deer ? a.y + Math.sin(dH) * 14 : a.y, d = Math.hypot(a.x - D.x, a.y - D.y);
    if (deer && d < 20 && D.side == null) D.side = Math.sin(Math.atan2(D.y - h.y, D.x - h.x) - dH) > 0 ? 1 : -1;
    const near = dogMove(gx + (deer && d < 26 ? Math.cos(dH + 1.57 * (D.side || 1)) * 10 * Math.max(0, Math.min(1, (Math.hypot(gx - D.x, gy - D.y) - 8) / 10)) : 0), gy + (deer && d < 26 ? Math.sin(dH + 1.57 * (D.side || 1)) * 10 * Math.max(0, Math.min(1, (Math.hypot(gx - D.x, gy - D.y) - 8) / 10)) : 0), a.st === 'flee' ? 10 : 8, dt);
    if (SP[a.sp].boar && d < 6) { D.st = 'bay'; D.t = 0; D.until = 26 + rnd() * 30; D.lung = 3; a.bayed = true; a.st = 'feed'; a.tx = null; a.alert = Math.min(a.alert, 1.5); toast(`<b>ゴンが${a.name}を吠え止めた！</b> オレンジの輪の方へ急げ`, 3); logEv(`ゴンが${a.name}を吠え止めた`); dogBtn(); return; }
    if (deer && near) { D.side = null; ripple(D.x, D.y, 30, 'dogbark', a.sp); driveDeer(a, D); for (const o of S.animals) if (o !== a && o.sp === a.sp && o.st !== 'down' && o.st !== 'trapped' && Math.hypot(o.x - a.x, o.y - a.y) < 35) driveDeer(o, D); toast('<b>ゴンが鹿を追い出した！</b> こちらへ来る', 2.4); D.st = 'back'; D.tgt = null; dogBtn(); return; }
    if (!deer && !SP[a.sp].boar && d < 4) { a.alert = 3; a.threat = { x: D.x, y: D.y }; ripple(D.x, D.y, 24, 'dogbark', a.sp); toast(`ゴンが${a.name}を追い立てた`, 2); D.st = 'back'; D.tgt = null; dogBtn(); }
    return;
  }
  if (D.st === 'bay') {
    // 猟師の射線から外れるよう、横に回って吠える
    const ang = Math.atan2(a.y - h.y, a.x - h.x) + 1.35 * (D.bs || (D.bs = rnd() < 0.5 ? 1 : -1)), R = 4.6 + Math.sin(D.anim * 2.6) * 0.7; dogMove(a.x + Math.cos(ang) * R, a.y + Math.sin(ang) * R, 5, dt); D.face = Math.atan2(a.y - D.y, a.x - D.x); D.run = false;
    D.barkT = (D.barkT || 0) - dt; if (D.barkT <= 0) { D.barkT = 1.1 + rnd() * 0.5; ripple(D.x, D.y, 26, 'dogbark', a.sp); for (const o of S.animals) if (o !== a && !o.fly && o.st !== 'down' && o.st !== 'trapped' && Math.hypot(o.x - a.x, o.y - a.y) < 45) { o.alert += 0.35; o.threat = { x: D.x, y: D.y }; } }
    D.lung -= dt; if (D.lung <= 0) { D.lung = 3.2; const risk = (a.sp === 'oboar' ? 0.24 : a.sp === 'boar' ? 0.1 : 0.03) * (a.wounded ? 1.6 : 1); if (rnd() < risk) { ripple(a.x, a.y, 14, 'charge', a.sp); dogHurt(18 + rnd() * 14, a.name); if (D.st !== 'bay') return; } }
    // 猟師が近づきすぎると、猪は犬を捨てて向かってくる
    const hd = Math.hypot(a.x - h.x, a.y - h.y);
    if (hd < 7 && !S.prone && !a.blocked2) { a.blocked2 = true; if (rnd() < (a.sp === 'oboar' ? 0.7 : 0.35)) { a.bayed = false; a.blocked = true; a.st = 'charge'; D.st = 'back'; D.tgt = null; ripple(a.x, a.y, 14, 'charge', a.sp); toast('<b>近すぎる！ 猪がこちらへ向かってくる！</b>', 2); dogBtn(); return; } }
    if (D.t > D.until) { a.bayed = false; a.alert = 3; a.threat = { x: D.x, y: D.y }; D.st = 'back'; D.tgt = null; toast('猪がゴンを振り切って逃げた', 2.2); dogBtn(); }
  }
}
// 鹿を猟師の横 15〜28m を抜けるように走らせる
function driveDeer(a, D) { const h = S.h, an = Math.atan2(h.y - a.y, h.x - a.x), off = (rnd() < 0.5 ? 1 : -1) * (15 + rnd() * 13), px = h.x + Math.cos(an + Math.PI / 2) * off, py = h.y + Math.sin(an + Math.PI / 2) * off, L = Math.hypot(px - a.x, py - a.y) || 1, F = L + 70; a.st = 'flee'; a.alert = 3; a.threat = { x: D.x, y: D.y }; a.tx = Math.max(4, Math.min(W.w - 4, a.x + (px - a.x) / L * F)); a.ty = Math.max(4, Math.min(W.h - 4, a.y + (py - a.y) / L * F)); }
function drawDog(c, z) {
  const D = S.dog; if (!D) return; const h = S.h;
  if (!isVisible(D.x, D.y) && Math.hypot(D.x - h.x, D.y - h.y) > 4) return;
  const n = D.st === 'bay' ? 'dog_bay' : D.mv > 0 ? (D.run ? (Math.floor(D.anim * 8) % 2 ? 'dog_run' : 'dog_walkA') : (Math.floor(D.anim * 5) % 2 ? 'dog_walkA' : 'dog_walkB')) : D.idle > 6 ? 'dog_rest' : 'dog_stand';
  skGlow(c, D.x, D.y, 1.75, '255,214,150', 0.55);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(D.x + 0.15, D.y + 0.2, 0.75, 0.75, 0, 0, TAU); c.fill();
  c.save(); c.shadowColor = 'rgba(255,196,120,.9)'; c.shadowBlur = 6; spr(c, n, D.x, D.y, 0.92 * SZ, D.face + Math.PI / 2); c.restore();
  if (D.hint) { const a = D.hint.a, r = 2.6 + 0.25 * Math.sin(S.t * 5); c.save(); c.translate(D.x + Math.cos(a) * r, D.y + Math.sin(a) * r); c.rotate(a); c.fillStyle = D.hint.big ? 'rgba(255,130,70,.95)' : 'rgba(255,214,140,.95)'; c.beginPath(); c.moveTo(0.7, 0); c.lineTo(-0.3, -0.5); c.lineTo(0, 0); c.lineTo(-0.3, 0.5); c.closePath(); c.fill(); c.restore(); }
}
$('bDog').onclick = () => isMN() ? mnEagleBtn() : isPT() ? ptCall() : isMT() ? mtDogCmd() : dogCmd();
// ---- 罠：仕掛ける → かかる／空弾き → 見回りが遅れると傷む・逃げる ----
const TRL = { snare: { n: 'くくり罠', max: 12, chk: 24 }, box: { n: '箱罠', max: 3, chk: 12 } };
const absH = () => G.day * 24 + (S ? S.min / 60 : 21);
$('bTrap').onclick = () => { if (isMN()) { mnHorseBtn(); return; } if (isPT()) { ptWhistle(); return; } if (isMT()) { mtRecall(); return; } if (S && !S.over) placeTrapUI(); };
function skPlaceTrap() {
  const n = k => G.traps.filter(t => t.type === k).length, opts = [], t = terrain(S.h.x, S.h.y); if (t === 'clearw') { toast('沢の中には置けない', 1.8); return; }
  for (const k of ['snare', 'box']) if (G.inv[k] > 0 && n(k) < TRL[k].max) opts.push([`${TRL[k].n}（残り${G.inv[k]}）`, () => skCare(k)]);
  if (!opts.length) { toast(G.inv.snare + G.inv.box > 0 ? 'これ以上は仕掛けられない（くくり罠12・箱罠3まで）' : '罠を持っていない。小屋で補充する', 2.2); return; }
  opts.push(['やめる', closeCard]);
  card(G.trapTip ? '' : 'assets/sk/card_snare.jpg', '罠を仕掛ける', `足元に仕掛け、「わな」の札を立てる。獣道（足跡の線）・ヌタ場・掘り起こし跡の近くほどかかりやすい。<br><b>くくり罠</b>は24時間、<b>箱罠</b>は12時間のうちに見回る。遅れると肉が傷み、放っておくと失う。${G.trapTip ? '' : '<br>くくり罠は12基、箱罠は3基まで同時に仕掛けられる。'}`, opts); G.trapTip = true;
}
function skCare(type) { if (type === 'box' && G.inv.bait <= 0) { closeCard(); toast('箱罠にはエサが要る。小屋で補充する', 2.2); return; } card('', TRL[type].n, '偽装は？ 落ち葉や土で丁寧に隠すほど時間はかかるが、見破られにくく、空弾きも減る。', [['手早く（5分）', () => skSetTrap(type, false)], ['丁寧に（20分）', () => skSetTrap(type, true)]]); }
function skSetTrap(type, care) {
  closeCard(); G.inv[type]--; if (type === 'box') G.inv.bait--; const h = S.h, tn = TERR[terrain(h.x, h.y)].name;
  // ワイヤーの傷みは手持ちの古い物から使う
  const wear = type === 'snare' ? (G.wires || (G.wires = [])).shift() || 0 : 0;
  const t = { id: G.nid++, area: S.area, type, x: h.x + Math.cos(h.face) * 1.5, y: h.y + Math.sin(h.face) * 1.5, care, caught: null, day: G.day, st: 'UNSET', sign: true, wear, seen: absH(), at: tn }; trapGo(t, 'SET'); t.seenSt = t.st; G.traps.push(t);
  passMinutes(care ? 20 : 5); h.trapT = 2; hunterNoise(8, 'stalk'); whSnd('trap', { vol: 0.7 }); toast(`${TRL[type].n}を${care ? '丁寧に' : '手早く'}仕掛け、札を立てた`, 2.2); logEv(`${TRL[type].n}を${WD.name}（${tn}）に仕掛けた`);
}
// ---- 罠のステートマシン ----
// 状態を変えられるのは trapGo だけ。表にない移り方は受け付けない
const TRAP_FSM = {
  UNSET: { SET: 'ARMED' },
  ARMED: { MISFIRE: 'SPRUNG_EMPTY', CATCH: 'CAUGHT_FRESH', RETRIEVE: 'RETRIEVED' },
  SPRUNG_EMPTY: { RESET: 'ARMED', RETRIEVE: 'RETRIEVED' },
  CAUGHT_FRESH: { LATE: 'CAUGHT_OVERDUE', TAKE: 'SPRUNG_EMPTY', RELEASE: 'SPRUNG_EMPTY' },
  CAUGHT_OVERDUE: { ABANDON: 'ESCAPED_OR_SPOILED', TAKE: 'SPRUNG_EMPTY', RELEASE: 'SPRUNG_EMPTY' },
  ESCAPED_OR_SPOILED: { RESET: 'ARMED', RETRIEVE: 'RETRIEVED' },
  RETRIEVED: {}
};
const TRAP_NAME = { ARMED: '仕掛け中', SPRUNG_EMPTY: '空弾き', CAUGHT_FRESH: 'かかっていた', CAUGHT_OVERDUE: 'かかっていた（遅れ）', ESCAPED_OR_SPOILED: '逃げられた・傷んだ' };
const LOSE = 2.2; // 見回り目安の何倍で失うか（くくり罠 約53時間、箱罠 約26時間）
// 状態に入る時の処理。d は出来事ごとの中身
const TRAP_ON = {
  SET(t) { t.why = null; }, RESET(t) { t.why = null; t.lost = null; t.day = G.day; },
  MISFIRE(t) { t.why = '踏み板だけ落ちて、獲物はいない。'; t.wear += 0.4; },
  CATCH(t, d) { t.caught = d; },
  LATE(t) { const a = trapAnimal(t); if (a) a.overdue = true; },
  TAKE(t, d) { const a = d.a, hrs = d.now - t.caught.at; a.byTrap = t.type; a.overdue = d.from === 'CAUGHT_OVERDUE'; a.bonus = !a.overdue && hrs <= TRL[t.type].chk / 2; a.trapQ = a.overdue ? 'もがいて弱り、肉が傷み始めている' : a.bonus ? 'かかって間もない。肉の状態がとてもいい' : ''; t.caught = null; t.why = '獲物を取ったあとで、仕掛け直しが要る。'; t.wear += a.sp === 'oboar' ? 1.5 : 1; },
  RELEASE(t) { t.caught = null; t.why = '獲物を逃がしたあとで、仕掛け直しが要る。'; t.wear += 0.5; },
  // 放っておくと、くくり罠はワイヤーを切って逃げられ、箱罠は中で死んで肉がだめになる
  ABANDON(t) {
    const c = t.caught, a = trapAnimal(t), spoiled = t.type === 'box', p = G.pop.find(q => q.id === c.pid); t.lost = { k: spoiled ? 'spoiled' : 'escaped', n: c.name }; t.caught = null;
    if (spoiled) { G.pop = G.pop.filter(q => q.id !== c.pid); if (a) { a.trap = null; for (const L of animalLists()) { const i = L.indexOf(a); if (i >= 0) L.splice(i, 1); } } t.why = `<b>${c.name}が箱罠の中で死んでいた。</b>見回りが遅れ、肉はもう食べられない。<br>土に埋めて、手を合わせた。`; }
    else { if (p) p.learned = true; if (a) { a.trap = null; a.learned = true; a.overdue = false; a.st = 'feed'; a.alert = 3; a.threat = { x: t.x, y: t.y + 1 }; } t.wear += 1.5; t.why = `<b>${c.name}がかかっていたが、ワイヤーを引きちぎって逃げた。</b>見回りが遅れた。`; }
  },
  RETRIEVE(t) { G.traps.splice(G.traps.indexOf(t), 1); }
};
const animalLists = () => S ? [S.animals, ...Object.values(S.cache || {}).map(c => c.animals)] : [];
function trapAnimal(t) { for (const L of animalLists()) { const a = L.find(o => o.trap === t && o.st === 'trapped'); if (a) return a; } return null; }
function trapGo(t, ev, d) { const to = (TRAP_FSM[t.st] || {})[ev]; if (!to) { console.warn('罠：受け付けない移り方', t.st, ev); return false; } const from = t.st; t.st = to; TRAP_ON[ev](t, Object.assign({ from, now: absH() }, d)); return true; }
// 時間の経過による移り（遅れ → 失う）。昼は1秒ごと、夜は翌朝6時の時点で調べる
function trapTick(t, now) { if (!t.caught) return; const h = now - t.caught.at, c = TRL[t.type].chk; if (t.st === 'CAUGHT_FRESH' && h > c) trapGo(t, 'LATE'); if (t.st === 'CAUGHT_OVERDUE' && h > c * LOSE) trapGo(t, 'ABANDON'); }
function trapClock(dt) { S.trapT = (S.trapT || 0) - dt; if (S.trapT > 0) return; S.trapT = 1; for (const t of G.traps) { const near = t.area === S.area && isVisible(t.x, t.y), n = t.caught && t.caught.name; trapTick(t, absH()); if (near && n && !t.caught && t.lost && t.lost.k === 'escaped') { toast(`<b>${n}がワイヤーを引きちぎって逃げた！</b>`, 2.6); logEv(`目の前で${n}に罠を切られた`); } } }
// 前の版のセーブの罠を、いまの状態名に直す
function trapMigrate(g) { for (const t of g.traps || []) { if (TRAP_FSM[t.st]) continue; t.st = t.caught ? 'CAUGHT_FRESH' : t.st === 'sprung' ? 'SPRUNG_EMPTY' : 'ARMED'; t.wear = t.wear || 0; if (t.caught && t.caught.at == null) t.caught.at = g.day * 24; } }
const wearN = w => w <= 0 ? '新しい' : w < 2 ? '少し伸びた' : w < 3 ? 'ほつれている' : '切れそう';
function skCheckTrap(t) {
  const a = S.animals.find(o => o.trap === t && o.st === 'trapped'), nm = TRL[t.type].n, rainy = S.sw.st === 'rain' || S.sw.st === 'heavy', img = rainy && !S.rainCard ? 'assets/sk/card_rain.jpg' : ''; if (img) S.rainCard = true;
  trapTick(t, absH()); t.seen = absH(); t.seenSt = t.st; let sg = ''; if (!t.sign) { t.sign = true; sg = '倒れていた札を立て直した。<br>'; }
  if (a) {
    const hrs = Math.max(1, Math.round(absH() - t.caught.at)), late = t.st === 'CAUGHT_OVERDUE'; a.overdue = late;
    card(img, `${nm}に${a.name}がかかっている`, `${sg}かかってから約${hrs}時間。${late ? '<b>見回りが遅れた</b>。もがいて気が荒くなり、肉も傷んでいる。' : hrs <= TRL[t.type].chk / 2 ? '<b>かかって間もない</b>。' : ''}${SP[a.sp].boar ? '<br>牙に気をつけて止めを刺す。' : ''}${S.dog && S.dog.st === 'heel' && SP[a.sp].boar ? 'ゴンが前で気を引いてくれる。' : ''}`, [['止め刺し', () => { closeCard(); stopKill(a); }], ['逃がす', () => { closeCard(); release(a); t.seenSt = t.st; }]]); return;
  }
  const back = ['回収する', () => { closeCard(); skRetrieve(t); }];
  if (t.st === 'SPRUNG_EMPTY' || t.st === 'ESCAPED_OR_SPOILED') { if (t.lost && !t.lost.told) { t.lost.told = true; logEv(t.lost.k === 'spoiled' ? `見回りが遅れ、箱罠の${t.lost.n}をだめにした` : `見回りが遅れ、くくり罠の${t.lost.n}に逃げられた`); }
    card(img, t.st === 'SPRUNG_EMPTY' ? `${nm}は空だ` : t.lost && t.lost.k === 'spoiled' ? `${nm}の獲物をだめにした` : `${nm}から逃げられた`, `${sg}${t.why || '踏み板だけ落ちて、獲物はいない。'}${t.type === 'snare' ? `<br>ワイヤー：${wearN(t.wear)}` : ''}`, [['仕掛け直す（5分）', () => { closeCard(); if (t.type === 'box' && G.inv.bait <= 0) { toast('エサがない', 1.6); return; } if (t.type === 'box') G.inv.bait--; trapGo(t, 'RESET'); t.seenSt = t.st; passMinutes(5); S.h.trapT = 1.5; whSnd('trap', { vol: 0.7 }); toast(`${nm}を仕掛け直した`, 1.8); logEv(`${nm}を仕掛け直した（${WD.name}）`); }], back, ['そのまま', closeCard]]); return; }
  card(img, `${nm}は空だった`, `${sg}${t.care ? '丁寧に隠してある。' : '手早く仕掛けた罠だ。'}${G.day > t.day ? '' : 'かかるのは早くても今夜から。'}${t.type === 'snare' ? `<br>ワイヤー：${wearN(t.wear)}` : ''}`, [['そのまま', closeCard], back]);
}
function skRetrieve(t) { if (!trapGo(t, 'RETRIEVE')) return; if (t.type === 'snare' && t.wear >= 3) { toast('ワイヤーがほつれて使えない。捨てた', 2.2); logEv('傷んだくくり罠を捨てた'); return; } G.inv[t.type]++; if (t.type === 'snare') { (G.wires || (G.wires = [])).push(t.wear); G.wires.sort((a, b) => a - b); } passMinutes(4); toast(`${TRL[t.type].n}を回収した`, 1.8); }
function skStopRisk(a) { const D = S.dog; return (a.sp === 'oboar' ? 1.4 : a.sp === 'yboar' ? 0.5 : 1) * (a.overdue ? 1.6 : 1) * (D && D.st === 'heel' ? 0.45 : 1); }
function skStopKilled(a) { const D = S.dog; if (D && D.st === 'heel' && SP[a.sp].boar && rnd() < (a.sp === 'oboar' ? 0.16 : 0.06) * (a.overdue ? 2 : 1)) dogHurt(22, a.name); }
function skKilled(a) { const R = { oboar: [90, 45], boar: [45, 30], yboar: [18, 14], deer: [40, 35], badger: [8, 5], nousagi: [2, 1] }[a.sp]; a.kg = R ? Math.round(R[0] + rnd() * R[1]) : 0; }
// 夜：罠にかかる・空弾き・札が倒れる・傷んで逃げる
function skNight() {
  let fined = false; const msg = [], pl = G.wxPlan, rainy = pl && (pl.type === 'rain' || pl.type === 'heavy'), mor = (G.day + 1) * 24 + 6;
  for (const t of G.traps) {
    const ev = t.ev || { n: 0, sp: {} }; t.ev = null; const wasArmed = t.st === 'ARMED';
    // 札が倒れたまま放っておくと、見つけた人に撤去を求められる
    if (!t.sign && !fined && rnd() < 0.3) { fined = true; G.money = Math.max(0, G.money - 2000); t.sign = true; msg.push('札のない罠を注意され、2,000円を払った。'); logEv('札が倒れた罠を注意され、2,000円を払った'); }
    if (pl && pl.type === 'heavy' ? rnd() < 0.3 : rainy && rnd() < 0.1) t.sign = false;
    trapTick(t, mor);
    if (!wasArmed) continue;
    if (rnd() < 0.05 + t.wear * 0.05 + (rainy ? 0.05 : 0) - (t.care ? 0.04 : 0)) { trapGo(t, 'MISFIRE'); t.fired = G.day + 1; continue; }
    const p = Math.min(0.75, 0.1 + Math.min(0.35, ev.n * 0.05) + (ev.near ? 0.16 : 0) + (t.care ? 0.12 : 0) + (t.type === 'box' ? 0.18 : 0) + (rainy ? 0.07 : 0) - t.wear * 0.04);
    if (rnd() >= p) continue;
    const busy = new Set(G.traps.filter(o => o.caught).map(o => o.caught.pid)), allow = t.type === 'snare' ? ['deer', 'boar', 'yboar', 'oboar', 'badger'] : ['yboar', 'boar', 'oboar', 'badger'];
    const c = G.pop.filter(q => q.area === t.area && allow.includes(q.sp) && !busy.has(q.id) && !(q.learned && rnd() < 0.6)); if (!c.length) continue;
    // 近くをねぐらにする獣、足跡の多い獣ほどかかる
    const wt = q => (1 + (ev.sp[q.sp] || 0)) * (q.sp === 'oboar' ? 0.45 : 1) / (1 + Math.hypot(q.home[0] - t.x, q.home[1] - t.y) / 40); let r = rnd() * c.reduce((s, q) => s + wt(q), 0), pick = c[0]; for (const q of c) { r -= wt(q); if (r <= 0) { pick = q; break; } }
    trapGo(t, 'CATCH', { pid: pick.id, sp: pick.sp, look: pick.look, name: (pick.mark || '') + pick.name, at: (G.day + 1) * 24 - 4 + rnd() * 8.5 });
  }
  lodgeNight();
  // 軒先の肉：晴れた日ほど早く乾く
  for (const b of G.drying || []) b.left -= rainy ? 0.3 : pl && pl.type === 'breeze' ? 1.5 : 1;
  const done = (G.drying || []).filter(b => b.left <= 0); if (done.length) { const n = done.reduce((s, b) => s + b.n, 0); G.jerky = (G.jerky || 0) + n; msg.push(`干し肉が${n}枚仕上がった。`); logEv(`干し肉が${n}枚仕上がった`); } G.drying = (G.drying || []).filter(b => b.left > 0);
  const hp0 = G.dogHp; G.dogHp = Math.min(100, G.dogHp + (S && S.dog ? 18 : 40)); if (hp0 < 60 && G.dogHp >= 60) msg.push('ゴンの傷がふさがってきた。'); if (G.dogHp < 45 && G.withDog) { G.withDog = false; msg.push('ゴンは傷が深く、今日は小屋で休ませる。'); }
  G.lv = Math.max(0, (G.lv || 0) * 0.55 + (pl && pl.type === 'heavy' ? 0.25 : pl && pl.type === 'rain' ? 0.08 : 0)); return msg.join('');
}
function skMorning() { G.wxPlan = G.wxNext || makeSkPlan(); G.wxNext = null; G.gunReady = !(G.gunWet && !G.gunCare); G.gunWet = false; G.gunCare = false; return `予報は${skForecast(G.wxPlan)}。${G.lv > 0.3 ? `沢は${LVN(G.lv)}。` : ''}${G.gunReady ? '' : '銃が湿ったままだ。'}`; }
// ---- 出会い：里の人と石祠、大物を見た時 ----
function skSpot(o) {
  if (o.k === 'shrine') {
    if (S.prayed) { toast('もう手を合わせた。山は静かだ', 1.8); return; } S.prayed = true; pose(2); passMinutes(5); S.h.hp = Math.min(100, S.h.hp + 15); if (!G.buff) G.buff = 'quiet'; logEv('峠の石祠に手を合わせた');
    card('assets/sk/card_shrine.jpg', '峠の石祠', '帽子を取り、手を合わせる。山に入らせてもらうこと、獲らせてもらうこと。<br>息が整い、足取りが静かになった（体力+15・今日は足音が小さい）。', [['山へ戻る', closeCard]]); return;
  }
  if (S.min > 14 * 60) { toast('里の人はもう帰ったあとだ', 1.8); return; } if (S.talked) { toast('「気をつけてなあ」', 1.6); return; } S.talked = true; passMinutes(6);
  const c = G.pop.filter(p => SP[p.sp].boar), p = c.sort((a, b) => (b.sp === 'oboar') - (a.sp === 'oboar') + (rnd() - 0.5) * 1.5)[0]; let tx = '「この頃は猪も見んねえ」';
  if (p) { S.hint = { area: p.area, x: p.home[0] + (rnd() - 0.5) * 24, y: p.home[1] + (rnd() - 0.5) * 24, n: p.name }; tx = `「<b>${window.AREA_NAME[p.area]}</b>の方で${p.sp === 'oboar' ? 'えらい大きいのを見たよ。気ぃつけなよ' : '猪が土を掘り返しとったわ'}」<br>指さした場所を地図に書き込んだ。`; }
  logEv('集落の人から獣の話を聞いた'); card('assets/sk/card_village.jpg', '集落の人', tx, [['礼を言う', closeCard]]);
}
function skDrawSpots(c, inV, z) {
  for (const o of WD.SPOTS) { if (!inV(o.x, o.y, 5) || (o.k === 'village' && S.min > 14 * 60)) continue;
    if (o.k === 'shrine') { c.save(); c.translate(o.x, o.y); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-1.5, -1.0, 3.3, 2.7); c.fillStyle = '#7d7d76'; c.fillRect(-1.3, -0.4, 2.6, 1.8); c.fillStyle = '#a3a398'; c.beginPath(); c.moveTo(-1.8, 0.35); c.lineTo(-1.35, -1.2); c.lineTo(1.35, -1.2); c.lineTo(1.8, 0.35); c.closePath(); c.fill(); c.fillStyle = '#8f9a72'; c.fillRect(-0.9, -1.0, 0.8, 0.5); c.strokeStyle = '#3f3d38'; c.lineWidth = 0.08; c.stroke(); c.fillStyle = '#2e2b27'; c.fillRect(-0.4, 0.5, 0.8, 0.8); c.restore(); }
    c.fillStyle = '#ffe2a6'; c.font = `600 ${13 / z}px sans-serif`; c.textAlign = 'center'; c.strokeStyle = 'rgba(20,16,10,.8)'; c.lineWidth = 3 / z; const tx = o.k === 'shrine' ? '石祠' : '集落の人（話を聞く）', ty = o.y - 2.2; c.strokeText(tx, o.x, ty); c.fillText(tx, o.x, ty);
    if (o.k === 'village') { c.fillStyle = '#ffe2a6'; c.beginPath(); c.arc(o.x, o.y, 0.55 + 0.1 * Math.sin(S.t * 3), 0, TAU); c.fill(); } }
}
function skSightCard() {
  if (S.oboarSeen) return; const h = S.h; for (const a of S.animals) if (a.sp === 'oboar' && a.st !== 'down' && a.st !== 'trapped' && !a.bayed && a.st !== 'charge' && isVisible(a.x, a.y)) { S.oboarSeen = true; const d = Math.round(Math.hypot(a.x - h.x, a.y - h.y)); h.tx = null; logEv(`大イノシシを${d}m先に見た`); card('assets/sk/card_boar.jpg', `大イノシシだ（${d}m）`, `${d < 25 ? '近い。' : ''}石垣や藪の陰から、風下を保って寄る。ゴンを放せば足止めできるが、大物の牙は犬を裂く。<br>急所を外すと、まっすぐ向かってくる。`, [['息をひそめる', closeCard]]); return; }
}
function skMapMarks(g, k) {
  for (const t of G.traps) { if (t.area !== S.area) continue; const [col] = pinOf(t); g.fillStyle = col; g.strokeStyle = '#1b1a14'; g.lineWidth = 1.5 / k; g.beginPath(); g.arc(t.x, t.y, 6 / k, 0, TAU); g.fill(); g.stroke(); }
  if (S.hint && S.hint.area === S.area) { g.strokeStyle = '#ff9a5a'; g.lineWidth = 2 / k; g.setLineDash([5 / k, 4 / k]); g.beginPath(); g.arc(S.hint.x, S.hint.y, 26, 0, TAU); g.stroke(); g.setLineDash([]); g.fillStyle = '#ffb98a'; g.font = `600 ${11 / k}px sans-serif`; g.textAlign = 'center'; g.fillText('里の人の話', S.hint.x, S.hint.y); }
  for (const o of WD.SPOTS) { g.fillStyle = '#ffe2a6'; g.font = `600 ${11 / k}px sans-serif`; g.textAlign = 'center'; g.fillText('・' + o.name, o.x, o.y); }
  $('mapCap').textContent = skLost() ? '霧で現在地が分からない。尾根の山道に出れば分かる' : '線の間が狭いほど急な斜面。罠の印：緑=見回り済み 黄=そろそろ 赤=遅れ';
}
// 罠の印の色は、最後に見に行ってからの時間で決まる（かかったかどうかは見に行くまで分からない）
function pinOf(t) { const d = absH() - (t.seen || 0), c = TRL[t.type].chk; return d < c * 0.75 ? ['#7fc06a', '見回り済み'] : d < c * 1.25 ? ['#f0c24a', 'そろそろ見回り'] : ['#e8593a', '見回りが遅れている']; }
// ---- 描画：霧と雨 ----
function drawSKAir(c, z, ox, oy) {
  const sw = S.sw, st = sw.st; c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const wa = Math.max(0, Math.min(0.88, (1 - sw.vis) * (st === 'heavy' ? 0.9 : 1.3)));
  if (wa > 0.02) {
    const hx = (S.h.x - S.cam.x) * z + VW / 2, hy = (S.h.y - S.cam.y) * z + VH / 2, R = (S.bino ? 200 * sw.vis : sightRange()) * z, col = st === 'mist' || st === 'clear' ? '222,228,224' : '150,166,170';
    const g = c.createRadialGradient(hx, hy, R * 0.25, hx, hy, R * 1.05); g.addColorStop(0, `rgba(${col},${wa * 0.12})`); g.addColorStop(1, `rgba(${col},${wa})`); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
    if (st === 'mist') for (let i = 0; i < 5; i++) { const px = ((i * 137 + S.t * (7 + i * 2)) % (VW + 360)) - 180, py = VH * (0.12 + 0.19 * i) + Math.sin(S.t * 0.2 + i) * 24, r = 150 + i * 14, f = c.createRadialGradient(px, py, 0, px, py, r); f.addColorStop(0, 'rgba(236,240,236,.20)'); f.addColorStop(1, 'rgba(236,240,236,0)'); c.fillStyle = f; c.fillRect(px - r, py - r, r * 2, r * 2); }
  }
  if (st === 'rain' || st === 'heavy') {
    c.fillStyle = st === 'heavy' ? 'rgba(30,44,54,.22)' : 'rgba(40,54,62,.12)'; c.fillRect(0, 0, VW, VH);
    const n = st === 'heavy' ? 170 : 80, sl = 0.18; c.strokeStyle = `rgba(214,228,236,${st === 'heavy' ? 0.42 : 0.34})`; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < n; i++) { const v = 900 + (i % 7) * 60, L = st === 'heavy' ? 26 : 17, y = ((i * 97.3 + S.t * v) % (VH + 60)) - 30, x = ((i * 53.7 + Math.floor((i * 97.3 + S.t * v) / (VH + 60)) * 71) % (VW + 60)) - y * sl * 0.3; c.moveTo(x, y); c.lineTo(x - L * sl, y + L); } c.stroke();
    // 地面にはねる雨粒
    c.strokeStyle = 'rgba(226,236,240,.4)'; for (let i = 0; i < n / 5; i++) { const ph = (S.t * 2.2 + i * 0.37) % 1, q = Math.floor(S.t * 2.2 + i * 0.37), x = ((i * 191 + q * 83) % VW), y = ((i * 131 + q * 157) % VH); c.globalAlpha = 1 - ph; c.beginPath(); c.ellipse(x, y, 1 + ph * 6, 0.6 + ph * 3.4, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1;
  }
  // 増水：沢の濁り
  c.restore(); c.setTransform(DPR * z, 0, 0, DPR * z, DPR * ox, DPR * oy);
}
// ---- 小屋：獲物・干し肉・日誌・寝る ----
function skHomecoming(msg) {
  G.lodge = false;
  const inp = S.took; G.bigToday = false; G.harv = G.harv || [];
  if (inp) { G.harv.unshift(inp); G.harv = G.harv.slice(0, 40); G.bigToday = inp.big; if (inp.bonus) { G.meat[inp.mk]++; msg.push('罠から早く運べたので、肉の状態がよく1人前多く取れた'); } }
  if (S.dog) G.dogHp = Math.round(S.dog.hp); G.lv = S.lv;
}
const DRYN = 3;
function skDryTab() {
  const MN = meatNames(); let o = '<p class="fine">塩をすり込み、軒先に吊るす。晴れなら2日ほど、乾いた風なら早く、雨の日はほとんど乾かない。</p>';
  o += `<p class="note">干し肉 ${G.jerky || 0}枚。山で「干し肉」を押すと体力+25</p>`;
  for (const b of G.drying || []) o += `<p class="meat">吊るしている：${MN[b.k]} → 干し肉${b.n}枚（${b.left > 1 ? `あと${Math.ceil(b.left)}日ほど` : '明日には仕上がりそう'}）</p>`;
  for (const k of ['boar', 'deer']) o += `<div class="row2"><div><b>${MN[k]}を干す</b><span>2人前 → 干し肉${DRYN}枚・手持ち ${G.meat[k] || 0}人前</span></div><button class="btn on" data-a="hang" data-k="${k}" ${(G.meat[k] || 0) < 2 || (G.drying || []).length >= 4 ? 'disabled' : ''}>吊るす</button></div>`;
  return o;
}
let jT = 'way', jF = false;
function skJournal() {
  const tabs = [['way', '道'], ['trap', '罠'], ['take', '獲'], ['dry', '干']]; let o = `<div class="chap">${tabs.map(([k, n]) => `<button data-a="jt" data-k="${k}" class="${jT === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="nb sk">`;
  if (jT === 'way') { if (!G.log.length) o += '<p>まだ何も書いていない。</p>'; for (const e of G.log) o += `<h4>${esc(e.date)}</h4><ul>${e.ev.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`; }
  if (jT === 'trap') {
    const ar = ['sk_stream', 'sk_mikan', 'sk_wallow', 'sk_ridge']; o += `<svg viewBox="0 0 232 92" class="pins">${ar.map((a, i) => `<g transform="translate(${2 + i * 58},2)"><rect width="52" height="72" rx="4" fill="#d9cba4" stroke="#8a7650"/><path d="${window.makeWorld(a).PATHS.map(p => 'M' + p.map(q => (q[0] * 0.13).toFixed(1) + ' ' + (q[1] * 0.12).toFixed(1)).join('L')).join('')}" fill="none" stroke="#a88f5e" stroke-width="1.2"/>${G.traps.filter(t => t.area === a).map(t => `<circle cx="${(t.x * 0.13).toFixed(1)}" cy="${(t.y * 0.12).toFixed(1)}" r="3" fill="${pinOf(t)[0]}" stroke="#3a3226" stroke-width=".7"/>`).join('')}<text x="26" y="84" text-anchor="middle" font-size="7.5" fill="#3a3226">${['河原', '段々畑', 'ヌタ場', '尾根'][i]}</text></g>`).join('')}</svg>`;
    const L = G.traps.filter(t => !jF || pinOf(t)[1] !== '見回り済み').sort((a, b) => a.seen - b.seen);
    if (G.omen && G.omen.d === dStr(G)) o += `<p class="tl"><b>今朝の気配</b><br><small>${G.omen.a.length ? G.omen.a.map(esc).join('<br>') : '何も聞こえなかった'}</small></p>`;
    if ((G.hung || []).length) o += `<p class="tl"><b>猟師小屋に吊るした獲物</b><br><small>${G.hung.map(x => `${esc(x.name)} ${x.kg}kg`).join('、')}</small></p>`;
    o += `<button class="mini" data-a="jf" data-k="x">${jF ? 'すべて見せる' : '見回りが要る罠だけ'}</button>`;
    if (!L.length) o += `<p>${G.traps.length ? '見回りが要る罠はない。' : '仕掛けた罠はない。'}</p>`;
    for (const t of L) { const [c, n] = pinOf(t); o += `<p class="tl"><i style="background:${c}"></i><b>${TRL[t.type].n}</b>　${window.AREA_NAME[t.area]}・${esc(t.at || '')}<br><small>${n}（${Math.max(0, Math.round(absH() - t.seen))}時間前は${TRAP_NAME[t.seenSt] || '仕掛け中'}）${t.type === 'snare' ? '・ワイヤー ' + wearN(t.wear) : ''}</small></p>`; }
  }
  if (jT === 'take') { const H = G.harv || []; if (!H.length) o += '<p>まだ獲物の記録はない。</p>'; else o += '<img class="jimg" src="assets/sk/base_butcher.jpg" alt="">'; for (const r of H) o += `<p class="tl"><b>${esc(r.name)}</b>　${r.kg}kg<br><small>${esc(r.date)}・${r.how}・${r.carry}${r.late ? '・見回り遅れ' : r.bonus ? '・状態よし' : ''}</small></p>`; }
  if (jT === 'dry') { o += '<img class="jimg" src="assets/sk/base_eaves.jpg" alt="">'; o += `<p>干し肉の残り ${G.jerky || 0}枚</p>`; for (const b of G.drying || []) o += `<p class="tl"><b>${meatNames()[b.k]}</b>　${b.n}枚<br><small>${esc(b.date)}に吊るした・あと${Math.max(1, Math.ceil(b.left))}日ほど</small></p>`; if (!(G.drying || []).length) o += '<p>軒先には何も吊るしていない。</p>'; }
  return o + '</div>';
}
function skSleepTab(gunRow, next) {
  if (!G.wxNext) G.wxNext = makeSkPlan(); const care = G.gunWet && !G.gunCare;
  return `<p class="note">明日の予報：${esc(skForecast(G.wxNext))}<br>沢は${LVN(G.lv || 0)}</p>
    <p>銃の手入れ</p><div class="row"><button class="btn ${care ? 'on' : ''}" data-a="care" ${care ? '' : 'disabled'}>${G.gunCare ? '手入れ済み' : G.gunWet ? '分解して拭く' : '濡れていない'}</button></div>${care ? '<p class="fine">雨に濡れたままだと、明日の照準が悪くなる。</p>' : ''}
    <p>ゴン（傷の治り ${G.dogHp}%）</p><div class="row"><button class="btn ${G.withDog ? 'on' : ''}" data-a="dog" data-k="1" ${G.dogHp < 45 ? 'disabled' : ''}>連れて行く</button><button class="btn ${G.withDog ? '' : 'on'}" data-a="dog" data-k="">休ませる</button></div><p class="fine">休ませると傷の治りが早い。</p>
    ${gunRow}<p class="fine">山に仕掛けた罠：くくり罠${G.traps.filter(t => t.type === 'snare').length}/12・箱罠${G.traps.filter(t => t.type === 'box').length}/3</p>
    <p>効果音</p><div class="row"><button class="btn ${WHS.on ? 'on' : ''}" data-a="snd" data-k="on">あり</button><button class="btn ${WHS.on ? '' : 'on'}" data-a="snd" data-k="off">なし</button></div>
    <button class="btn on wide" data-a="sleep">寝る（翌朝へ）</button>${G.lodge ? '<p class="fine">山の小屋は冷えるので、体力の戻りは里より少ない。</p>' : `<button class="btn wide" data-a="rest" ${G.traps.length ? 'disabled' : ''}>次の節目まで休む（→${next}）</button>`}<p class="fine">${G.lodge ? '' : G.traps.length ? '罠を全部回収すると、休むを選べる。' : '休んでいる間は活動費は出ない。山の獣は増える。'}</p><button class="btn wide" data-a="title">タイトルへ</button>`;
}
function skBaseClick(a, k) {
  if (a === 'hang') { G.meat[k] -= 2; (G.drying || (G.drying = [])).push({ k, n: DRYN, left: 2, date: dStr(G) }); logEv(`${meatNames()[k]}を軒先に吊るした`); whSnd('knife', { vol: 0.6 }); save(); baseTab('dry'); }
  if (a === 'lcook') { const x = G.hung.find(q => q.hid === +k), d = DISH_SK[MEATK[x.sp]].slice(-1)[0]; x.cut = (x.cut || 0) + 1; whSnd('pot', { vol: 0.7 }); G.meal = { name: d[1], buff: d[2], hp: d[3] }; logEv(`夕食は${d[1]}`); baseMsg = []; save(); baseTab('cook'); }
  if (a === 'dog') { G.withDog = !!k; save(); baseTab('sleep'); }
  if (a === 'jt') { jT = k; whSnd('page', { vol: 0.5 }); baseTab('log'); }
  if (a === 'jf') { jF = !jF; baseTab('log'); }
}
// ---- データ ----
const ONCE = ['snowshoe', 'kappa', 'sawagutsu', 'shovel', 'koshi', 'kera', 'nagasa', 'poncho', 'mcoat', 'shoe'];
const SHOP_SK = [['kappa', 'カッパ（雨具）', 6000, 1, '1着', '雨でほとんど濡れない。濡れると疲れやすく、足も重い'], ['sawagutsu', '沢靴（滑り止め）', 9000, 1, '1足', '急斜面と沢で滑りにくい'], ['snare', 'くくり罠', 3000, 1, '1基', '獣道に。猪・鹿・穴熊。24時間ごとに見回る'], ['box', '箱罠', 8000, 1, '1基', 'エサで誘う。猪・穴熊。12時間ごとに見回る'], ['bait', 'エサ（米ぬか・くずミカン）', 500, 1, '1袋', '箱罠を仕掛ける時に使う'], ['slug', 'スラッグ弾', 250, 5, '5発', '猪・鹿などの大物用。60mまで'], ['large', '大粒散弾', 80, 10, '10発', '中物と近くの大物に。40mまで'], ['small', '細粒散弾', 50, 10, '10発', 'ヤマドリ・ノウサギ用。35mまで'], ['air', '空気銃弾', 10, 50, '50発', '空気銃用。30mまで'], ['rifle', 'ライフル弾', 300, 5, '5発', 'ライフル銃用。150mまで']];
const MEATN_SK = { boar: '猪肉', deer: '鹿肉', badger: '穴熊肉', hare: 'ウサギ肉', yamadori: 'ヤマドリ肉' };
const DISH_SK = { boar: [['sk/base_irori', '囲炉裏のしし鍋', 'warm', 40], ...DISH.boar.slice(1)], deer: DISH.deer, badger: DISH.badger, hare: [['hk/f_hare_stew', 'ノウサギの煮込み', 'warm', 25]], yamadori: [['f_pheasant_kushi', 'ヤマドリの串焼き', 'quiet', 20], ['f_pheasant_nanban', 'ヤマドリの南蛮漬け', 'focus', 20]] };
const POPDEF_SK = { sk_stream: { nousagi: 3, kawasemi: 2, deer: 2, boar: 1, yamadori: 1 }, sk_mikan: { oboar: 1, yboar: 3, boar: 1, monkey: 4, deer: 1, yamadori: 1 }, sk_wallow: { oboar: 2, boar: 3, yboar: 2, yamadori: 3, deer: 2, badger: 1 }, sk_ridge: { boar: 2, deer: 5, badger: 2, oboar: 1, yamadori: 1, monkey: 3 } };
const DEX_SK = [['oboar', '大イノシシ', 'sk/oboar_stand', '段々畑の奥、谷底のヌタ場、尾根の果て。100kgを超える古強者。犬で止めても長くはもたない。急所を外すと突進してくる。'], ['boar', 'イノシシ', 'boar_stand', 'ヌタ場と掘り起こし跡のまわり。鼻が鋭い。雨の日は足音が消えて寄りやすい。くくり罠・箱罠でも獲れる。'], ['yboar', '若イノシシ', 'sk/yboar_stand', '段々畑でミカンをあさる。薄く縞が残る。警戒が甘く、箱罠によくかかる。'], ['deer', 'ニホンジカ', 'doe_graze', '尾根と植林の縁。ゴンが回り込んで追い出すと、目の前を駆け抜ける。'], ['badger', 'アナグマ', 'badger_stand', '尾根と谷の斜面の巣穴。目は弱いが鼻が利く。猟期だけ獲れる。'], ['nousagi', 'ノウサギ', 'sk/nousagi_stand', '河原のススキと枯れシダ。足元から跳び出す。猟期だけ獲れる。'], ['yamadori', 'ヤマドリ', 'sk/yamadori_ground', '谷の暗い斜面。赤銅色の長い尾。羽音を立てて沢へ下る。猟期だけ獲れる。'], ['monkey', 'サル', 'monkey_stand', '段々畑の見張り役。一匹が騒ぐと、まわりの獣が一斉に警戒する。駆除だけで、料理にはしない。'], ['kawasemi', 'カワセミ（観察）', 'sk/kawasemi_perch', '清流の石の上。撃たない。長押しで3秒見つめるとスケッチが残る。']];
function newGameSK() {
  G = { v: 2, cart: 'sk', date: [2026, 11, 15], day: 1, money: 20000, inv: { slug: 8, large: 5, small: 10, air: 0, rifle: 0, snare: 4, box: 1, bait: 2, kappa: 0, sawagutsu: 0 }, meat: { boar: 0, deer: 0, badger: 0, hare: 0, yamadori: 0 }, hp: 100, buff: null, meal: null, mode: 'gun', gun: 'shotgun', ammo: 'slug', traps: [], pop: [], log: [], dex: {}, sketch: {}, today: null, stipend: false, atBase: false, nid: 1, dogHp: 100, withDog: true, jerky: 2, drying: [], harv: [], wires: [], lv: 0, gunReady: true };
  fillPop(); G.wxPlan = makeSkPlan(); newToday(); save(); $('title').classList.remove('on'); startDay();
  toast(`11月15日、四国の猟期。ゴンと里山へ入る。<br>予報は${skForecast(G.wxPlan)}`, 4);
}
function skIntro() { card('assets/sk/card_road.jpg', '霧の里山へ', '先輩猟師に犬と罠を託された。<br><b>朝は罠の見回り、昼は犬と猪を追う。</b>銃と罠を両方持って山へ入る。<br>雨は足音を消すが、斜面が滑り、沢が増える。霧の中ではゴンの鼻が頼り。', [['山へ入る', () => begin('gun', 'sk')], ['やめる', closeCard]]); }
// 赤土や枯れシダの上でも見失わないよう、足元を淡く照らす
function skGlow(c, x, y, R, col, a) { const g = c.createRadialGradient(x, y, R * 0.25, x, y, R); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); }

// ==== 谷の猟師小屋（泊まりがけの見回り） ====
const LODGE = 'sk_wallow', atLodge = () => isSK() && S && S.area === LODGE;
const startArea = () => (camp2()) && G.cave ? G.cave.area : isSK() && G.lodge ? LODGE : homeArea();
const KEEP = ['sp', 'look', 'name', 'kg', 'byTrap', 'bonus', 'overdue', 'dressed', 'cut', 'hungK', 'hid', 'hday'];
// 獲物は軒下に吊るしておき、翌日以降に背負って下りる（肉になるのは里の小屋に持ち帰ってから）
function lodgeIn(msg) {
  G.lodge = true; const h = S.h, c = h.carry; G.hung = G.hung || [];
  if (c) { if (c.hid == null) { c.hungK = freshK(c); c.dressed = true; c.hid = G.nid++; c.hday = G.day; } const o = {}; for (const f of KEEP) if (c[f] !== undefined) o[f] = c[f]; G.hung.push(o); h.carry = null; msg.push(`${o.name}を軒下に吊るした。背負って下りるまで、ここに置いておける`); logEv(`${o.name}を猟師小屋に吊るした`); }
  G.bagKeep = S.bag; S.bag = {};
}
function lodgeHang() {
  if (S.area !== LODGE) return; (G.hung || []).forEach((o, i) => { if (S.animals.some(a => a.hid === o.hid)) return; const a = newAnimal(o.sp, o.look, HUT.x - 8 - (i % 3) * 5, HUT.y + 9 + Math.floor(i / 3) * 5, [HUT.x, HUT.y]); Object.assign(a, o, { st: 'down', age: 0, face: 0, seenC: 1 }); S.animals.push(a); });
}
function lodgeTake(a) { if (a.hid == null) return; const i = (G.hung || []).findIndex(o => o.hid === a.hid); if (i >= 0) G.hung.splice(i, 1); a.hid = null; }
// 吊るして3日目からは少しずつ傷む
function lodgeNight() { for (const o of G.hung || []) if (G.day - o.hday >= 2) o.hungK = Math.max(0.4, o.hungK - 0.12); }
const hungLeft = o => Math.max(1, Math.round(PORTION[o.sp] * o.hungK)) - (o.cut || 0);
function lodgeCook() {
  let o = baseMsg.map(m => `<p class="note">${esc(m)}</p>`).join('') + '<p class="fine">囲炉裏がひとつだけの、猟師仲間の古い小屋。買い物や干し肉の仕込みはできない。</p>';
  if (G.meal) return o + `<p class="note">今夜は${esc(G.meal.name)}を食べた。明日は「${buffOf(G.meal.buff)[0]}」（${buffOf(G.meal.buff)[1]}）</p>`;
  const L = (G.hung || []).filter(x => DISH_SK[MEATK[x.sp]] && hungLeft(x) > 1);
  for (const x of L) { const [img, nm, bf, hp] = DISH_SK[MEATK[x.sp]].slice(-1)[0]; o += `<div class="dish"><img src="assets/${img}.jpg" alt=""><div><b>${nm}</b><span>吊るした${esc(x.name)}から1人前・体力+${hp}<br>明日「${buffOf(bf)[0]}」${buffOf(bf)[1]}</span><button class="btn on" data-a="lcook" data-k="${x.hid}">作る</button></div></div>`; }
  return o + (L.length ? '' : '<p class="fine">火にかける肉がない。握り飯と干し肉で済ませる。</p>');
}
// ==== 気配：かかった罠を、音とゴンの鼻で知る ====
const SKAR = ['sk_stream', 'sk_mikan', 'sk_wallow', 'sk_ridge'];
// 朝、寝床から聞こえたもの。隣の山ほど確かで、遠いほど・雨の日ほど分からない。嘘は混ぜない
function omens() {
  const me = SKAR.indexOf(S.area), rainy = S.sw.st === 'rain' || S.sw.st === 'heavy', out = []; G.omen = { d: dStr(G), a: [] };
  const far = ['すぐ近く', '隣の山', 'ずっと遠く', '山の果て'];
  for (const t of G.traps) {
    const d = Math.abs(SKAR.indexOf(t.area) - me), up = SKAR.indexOf(t.area) > me ? '奥' : 'ふもと', where = d === 0 ? 'すぐ近く' : `${up}の方、${far[d]}`, p = [1, 0.85, 0.5, 0.25][d] * (rainy ? 0.6 : 1);
    if (t.caught && rnd() < p) {
      const weak = t.st === 'CAUGHT_OVERDUE', snd = t.type === 'box' ? '鉄の扉を叩く音' : 'ワイヤーがきしむ音', dog = S.dog && S.dog.st !== 'hurt' && rnd() < 0.8 ? (SP[t.caught.sp].boar ? 'ゴンの背中の毛が逆立った。' : 'ゴンが尻尾を振って鼻を鳴らした。') : '';
      out.push([d, `<b>${where}</b>から、${weak ? '弱々しく' : d >= 2 ? 'かすかに' : ''}${snd}がした。${dog}`]); G.omen.a.push(`${where}で${snd}${weak ? '（弱い）' : ''}`);
    } else if (t.st === 'SPRUNG_EMPTY' && t.fired === G.day && rnd() < p * 0.7) { out.push([d, `夜中に<b>${where}</b>で、罠の跳ねる音がした。そのあとは静かだった。`]); G.omen.a.push(`${where}で罠の跳ねる音`); }
  }
  // 同じ聞こえ方はまとめる
  const m = new Map(); for (const [d, s] of out.sort((a, b) => a[0] - b[0])) m.set(s, (m.get(s) || 0) + 1);
  return [...m].slice(0, 4).map(([s, n]) => n > 1 ? s.replace('がした。', `が${n}か所からした。`) : s);
}
function omenCard() {
  const L = omens(); if (!L.length) return; for (const x of G.omen.a) logEv(`朝の気配：${x}`); const S0 = S;
  setTimeout(() => { if (S !== S0 || S.over || $('card').classList.contains('on')) return; whSnd('sniff', { vol: 0.5 }); card('', '朝の気配', L.join('<br><br>') + '<br><br><span class="fine">日誌の「罠」の章にも書いておいた。</span>', [['どこから回るか決めて出る', closeCard]]); }, 900);
}
// 山の中：かかった獣が暴れる音。遅れた獣は弱く、間があく
function trapNoise(a) {
  const t = a.trap, late = t.st === 'CAUGHT_OVERDUE'; a.rustleT = (late ? 9 : 4.5) + rnd() * 4; ripple(a.x, a.y, late ? 9 : 16, t.type === 'box' ? 'clang' : 'wire', a.sp);
}
// ゴンは、かかった罠を遠くから嗅ぎつける
function dogTrapSense(D) {
  let best = null, bd = 170 * (S.sw.st === 'heavy' ? 0.5 : S.sw.st === 'rain' ? 0.7 : 1); for (const a of S.animals) if (a.st === 'trapped') { const d = Math.hypot(a.x - D.x, a.y - D.y); if (d < bd && d > 10) { bd = d; best = a; } }
  if (!best) return null; const h = { a: Math.atan2(best.y - D.y, best.x - D.x), big: SP[best.sp].boar, trap: true };
  if (!(S.t - (D.saidT || -99) < 40)) { D.saidT = S.t; whSnd('bark', { vol: 0.4, times: 1 }); toast(`ゴンが<b>${dirName(h.a)}</b>へ短く吠えた。罠に何かかかっている`, 2.6); }
  return h;
}

// ==================== マタギ編：豪雪ブナ帯と熊犬 ====================
const MTPOS = {"mf_stand": {"n": 1, "cw": 129, "ch": 270, "ax": 70.5, "fy": 270.0, "bh": 270.0}, "mf_aim": {"n": 1, "cw": 195, "ch": 263, "ax": 68.5, "fy": 263.0, "bh": 263.0}, "mf_pull": {"n": 1, "cw": 133, "ch": 265, "ax": 63.0, "fy": 265.0, "bh": 265.0}, "mf_dig": {"n": 1, "cw": 142, "ch": 251, "ax": 78.5, "fy": 251.0, "bh": 251.0}, "mf_pray": {"n": 1, "cw": 111, "ch": 255, "ax": 55.5, "fy": 255.0, "bh": 255.0}, "mf_stalk": {"n": 1, "cw": 187, "ch": 245, "ax": 71.5, "fy": 245.0, "bh": 245.0}, "mf_track": {"n": 1, "cw": 186, "ch": 203, "ax": 76.5, "fy": 203.0, "bh": 203.0}, "ms_stand": {"n": 1, "cw": 134, "ch": 276, "ax": 70.0, "fy": 276.0, "bh": 276.0}, "ms_aim": {"n": 1, "cw": 232, "ch": 267, "ax": 152.5, "fy": 267.0, "bh": 267.0}, "ms_pull": {"n": 1, "cw": 212, "ch": 265, "ax": 27.0, "fy": 265.0, "bh": 265.0}, "ms_dig": {"n": 1, "cw": 229, "ch": 249, "ax": 111.0, "fy": 249.0, "bh": 249.0}, "ms_pray": {"n": 1, "cw": 140, "ch": 253, "ax": 58.0, "fy": 253.0, "bh": 253.0}, "ms_stalk": {"n": 1, "cw": 215, "ch": 245, "ax": 103.5, "fy": 245.0, "bh": 245.0}, "ms_track": {"n": 1, "cw": 209, "ch": 195, "ax": 86.0, "fy": 195.0, "bh": 195.0}, "mb_stand": {"n": 1, "cw": 124, "ch": 267, "ax": 57.5, "fy": 267.0, "bh": 267.0}, "mb_aim": {"n": 1, "cw": 203, "ch": 264, "ax": 135.5, "fy": 264.0, "bh": 264.0}, "mb_pull": {"n": 1, "cw": 147, "ch": 265, "ax": 92.0, "fy": 265.0, "bh": 265.0}, "mb_dig": {"n": 1, "cw": 192, "ch": 245, "ax": 94.5, "fy": 245.0, "bh": 245.0}, "mb_pray": {"n": 1, "cw": 116, "ch": 254, "ax": 54.5, "fy": 254.0, "bh": 254.0}, "mb_stalk": {"n": 1, "cw": 199, "ch": 245, "ax": 111.5, "fy": 245.0, "bh": 245.0}, "mb_track": {"n": 1, "cw": 200, "ch": 203, "ax": 76.5, "fy": 203.0, "bh": 203.0}, "mw_front": {"n": 20, "cw": 167, "ch": 281, "ax": 64.4, "fy": 274.1, "bh": 270.0}, "mw_side": {"n": 12, "cw": 202, "ch": 275, "ax": 107.3, "fy": 273.1, "bh": 270.0}, "mw_back": {"n": 18, "cw": 142, "ch": 281, "ax": 60.8, "fy": 273.5, "bh": 270.0}};
Object.assign(HMETA, MTPOS);
const MT_AR = ['mt_road', 'mt_beech', 'mt_gorge', 'mt_ridge'];
const rk = () => G.riki;
const snowCm = () => Math.round((G.newsnow || 0) * 100);
// ---- ラッセル：歩いた跡が道になる。踏み固めた跡は速く、雪が降ると埋まる ----
const TRG = new Map(); let trgArea = null;
const tKey = (x, y) => (Math.floor(x / 3) + 1) * 1000 + Math.floor(y / 3) + 1;
function trailOf(a) { G.trail = G.trail || {}; return G.trail[a] || (G.trail[a] = []); }
function trailIndex() { TRG.clear(); trgArea = S.area; for (const p of trailOf(S.area)) { const k = tKey(p[0], p[1]); (TRG.get(k) || TRG.set(k, []).get(k)).push(p); } }
function trailAt(x, y, R = 1.7) { let b = null, bd = R; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of TRG.get(tKey(x + i * 3, y + j * 3)) || []) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = p; } } return b; }
const soft = t => t === 'mtsnow' || t === 'seppi';
function trailStep(st) {
  const h = S.h; if (!soft(terrain(h.x, h.y))) return; S.trD = (S.trD || 0) + st; if (S.trD < 1.5) return; S.trD = 0;
  const p = trailAt(h.x, h.y, 1.2), w = h.carry && !h.carry.pack ? 1.4 : 1; if (p) { p[3] = Math.min(1.4, p[3] + 0.5 * w); return; }
  const L = trailOf(S.area), q = [+h.x.toFixed(1), +h.y.toFixed(1), +h.face.toFixed(2), 0.8 * w]; L.push(q); if (L.length > 2200) L.splice(0, 200); const k = tKey(q[0], q[1]); (TRG.get(k) || TRG.set(k, []).get(k)).push(q);
}
function trailBury(d) { for (const a in G.trail || {}) { for (const p of G.trail[a]) p[3] -= d * 1.6; G.trail[a] = G.trail[a].filter(p => p[3] > 0.12); } if (S && S.area) trailIndex(); }
function mtSpeed(ang) {
  const h = S.h, t = terrain(h.x, h.y), s = WD.slopeAt(h.x, h.y), up = s.gx * Math.cos(ang) + s.gy * Math.sin(ang); S.up = up; S.grade = s.g; let k = up > 0 ? 1 - Math.min(0.55, up * 0.85) : 1 + Math.min(0.1, -up * 0.2);
  const p = soft(t) ? trailAt(h.x + Math.cos(ang) * 1.7, h.y + Math.sin(ang) * 1.7, 1.6) : null; S.onTrail = p ? Math.min(1, p[3]) : 0;
  if (soft(t)) { const raw = 0.72 - 0.16 * Math.min(1, G.newsnow || 0); k *= raw + (1 - raw) * S.onTrail; } else if (t === 'mtrock') k *= 0.75; else if (t === 'mtwater') k *= 0.45; else if (t === 'mtcrust') k *= 0.97;
  if (tStage(h.temp) >= 3) k *= 0.75; if (S.wx.lv >= 3) k *= 0.85; if (S.av) { k *= 1.75; if (inDebris(h.x, h.y)) k *= 0.8; } else if (inDebris(h.x, h.y)) k *= 0.6;
  return k;
}
function mtDrain() { const h = S.h; if (!h.moving) return 1; return (1 + 1.6 * Math.max(0, S.up || 0)) * (soft(terrain(h.x, h.y)) ? 1.45 - 0.5 * (S.onTrail || 0) : 1); }
// 引き皮：締まった雪と踏み跡の上はよく滑り、深雪と登りではほとんど動かない
function mtCarryK(a, k) {
  const up = S.up || 0, h = S.h, t = terrain(h.x, h.y); if (a.pack) return k === 'speed' ? 0.88 : 1.2;
  const surf = t === 'mtcrust' || t === 'path' ? 0.92 : soft(t) ? 0.5 + 0.42 * Math.min(1, S.onTrail || 0) : 0.5;
  return k === 'speed' ? Math.max(0.16, surf * (a.dressed ? 0.86 : 0.72) - Math.max(0, up) * 0.9 + Math.min(0.12, Math.max(0, -up) * 0.4)) : (a.dressed ? 1.35 : 1.6) + Math.max(0, up) * 1.5;
}
// ---- 雪崩 ----
const avKey = z => S.area + WD.AV.indexOf(z);
const avDone = z => G.avd && G.avd[avKey(z)] != null && G.day - G.avd[avKey(z)] < 4;
const avLoad = () => Math.min(1, 0.18 + 1.05 * (G.newsnow || 0));
const avRisk = () => { const l = avLoad(); return l < 0.4 ? '低い' : l < 0.68 ? '注意' : '高い'; };
function avPos(z, x, y) { const dx = z.bx - z.ax, dy = z.by - z.ay, L = Math.hypot(dx, dy); return { L, ux: dx / L, uy: dy / L, u: ((x - z.ax) * dx + (y - z.ay) * dy) / L, v: ((x - z.ax) * -dy + (y - z.ay) * dx) / L }; }
function inDebris(x, y) { const z = WD.avAt(x, y, 0); return !!z && avDone(z); }
function avTrigger(z, why) {
  if (S.av || avDone(z)) return; S.av = { z, t: 0, pos: -6 }; S.h.tx = null; S.aim = null; const p = avPos(z, S.h.x, S.h.y), inside = p.u > -4 && p.u < p.L + 4 && Math.abs(p.v) < z.w / 2 + 2;
  if (inside) S.av.pos = Math.max(-6, p.u - 48);
  whSnd('thud', { vol: 1 }); whSnd('nadare', { vol: 1 }); toast(inside ? '<b>ズン……と腹に響いた。雪崩だ！</b><br>矢印の方へ、横に逃げろ' : '<b>雪崩が起きた！</b> 斜面が崩れていく', 3); logEv(`${why}、雪崩が起きた`);
  for (const a of S.animals) { const q = avPos(z, a.x, a.y); if (Math.abs(q.v) < z.w && q.u > -10 && q.u < q.L + 10 && a.st !== 'down') { a.alert = 3; a.threat = { x: z.ax, y: z.ay }; } }
}
function avUpdate(dt) {
  const A = S.av, h = S.h, z = A.z; A.t += dt; if (A.t > 1.5) A.pos += 17 * dt; const p = avPos(z, h.x, h.y);
  if (A.t > 1.5 && !A.hit && p.u < A.pos && p.u > A.pos - 14 && p.u > -4 && p.u < p.L + 4 && Math.abs(p.v) < z.w / 2) {
    A.hit = true; const run = Math.min(40, p.L - p.u + 4), dog = S.dog && S.dog.st !== 'hurt'; for (let d = 0; d < run; d += 0.5) { const x = h.x + p.ux * 0.5, y = h.y + p.uy * 0.5; if (x < 4 || x > W.w - 4) break; h.x = x; h.y = y; }
    let lost = ''; if (h.carry) { const c = h.carry, n = c.pack || Math.max(1, PORTION[c.sp] - 1); G.depots.push({ id: G.nid++, area: S.area, x: h.x + 3, y: h.y + 2, n, k: MEATK[c.sp], name: c.name, day: G.day, kg: c.kg }); h.carry = null; lost = `${c.name}は雪に埋まった。掘り出せる所に枝を立てた。`; }
    h.hp -= dog ? 30 : 46; h.temp -= dog ? 1.1 : 2.2; h.wet = Math.min(100, h.wet + 45); passMinutes(dog ? 8 : 30); S.flash = 0.5; if (S.dog) { S.dog.x = h.x + 1.5; S.dog.y = h.y; if (dog) rk().trust = Math.min(100, rk().trust + 4); }
    logEv(dog ? '雪崩に巻かれ、リキに掘り出された' : '雪崩に巻かれ、自力で這い出した');
    if (h.hp > 0) card('assets/mt/card_nadare.jpg', '雪崩に巻かれた', `${dog ? '真っ白な闇の中、上から雪をかく音がした。<b>リキが掘り出してくれた。</b>' : '息が詰まる。手で顔の前に隙間を作り、長い時間をかけて這い出した。'}<br>体は冷え、あちこちが痛む。${lost}`, [['立ち上がる', closeCard]]);
  }
  if (A.pos > p.L + 14) { G.avd = G.avd || {}; G.avd[avKey(z)] = G.day; S.av = null; const T = trailOf(S.area); G.trail[S.area] = T.filter(q => !WD.avAt(q[0], q[1], 0)); trailIndex(); }
}
function avShot() { for (const z of WD.AV) { const p = avPos(z, S.h.x, S.h.y), d = Math.max(0, Math.abs(p.v) - z.w / 2, -p.u, p.u - p.L); if (d < 150 && !avDone(z) && rnd() < z.r * avLoad() * (1 - d / 190)) { const zz = z, S0 = S; setTimeout(() => { if (S === S0 && !S.over) avTrigger(zz, '銃声が斜面に響き'); }, 700); return; } } }
// ---- 足もとの危険：雪庇・雪崩の斜面・氷の岩・渓流 ----
function mtHazard() {
  const h = S.h, t = terrain(h.x, h.y), walk = S.gait === 'walk', heavy = h.carry && !h.carry.pack ? 2 : 1;
  if (t === 'seppi') {
    S.crack = (S.crack || 0) + (walk ? 1 : 0.55) * heavy;
    if (S.crack >= 4.5) { S.crack = 0; const s = WD.slopeAt(h.x + 5, h.y); let d = 0; for (; d < 19; d += 0.4) { h.x += 0.4; if (h.x > W.w - 5) break; } h.hp -= 34; h.wet = Math.min(100, h.wet + 25); h.tx = null; S.flash = 0.4; whSnd('thud', { vol: 1 }); hunterNoise(60, 'walk'); if (h.carry) { h.carry.age = (h.carry.age || 0) + 30; } if (S.dog && S.dog.st === 'heel') { S.dog.st = 'back'; }
      toast('<b>雪庇を踏み抜いた！</b> 尾根の下まで落ちた', 3.2); logEv('雪庇を踏み抜いて落ちた'); return; }
    if (S.crack >= 1) { whSnd('crack', { vol: 0.6 + 0.1 * S.crack }); toast(S.crack < 2.5 ? '足もとで<b>ミシッ</b>と鳴った。ここは雪の張り出しだ' : '<b>ひびが走った！ 西へ戻れ</b>', 1.8); } return;
  } S.crack = Math.max(0, (S.crack || 0) - 0.5);
  if (t === 'mtwater') { h.wet = Math.min(100, h.wet + 8); h.temp -= 0.03; if (!S.wetT) { S.wetT = 1; toast('<b>渓流の水が染みてくる。</b> 体温が一気に奪われる', 2.2); } return; } S.wetT = 0;
  if (t === 'mtrock' && walk && rnd() < 0.018 * heavy) { h.hp -= 5; whSnd('thud', { vol: 0.7 }); hunterNoise(22, 'walk'); toast('凍った岩で滑った。忍び足なら滑りにくい', 2); if (WD.FORD.some(f => Math.abs(f - h.y) < 4)) { h.wet = Math.min(100, h.wet + 40); toast('<b>飛び石で滑って、流れに落ちた！</b>', 2.4); } return; }
  const z = WD.avAt(h.x, h.y, 0); if (z && !avDone(z)) {
    if (S.avZ !== z) { S.avZ = z; const l = avRisk(); toast(`<b>木が一本もない斜面。</b>雪崩の通り道だ（危険：${l}）${l === '低い' ? '' : '。忍び足で静かに抜ける'}`, 3); G.avSeen = G.avSeen || {}; G.avSeen[avKey(z)] = 1; whSnd('snowsink', { vol: 0.5 }); }
    if (rnd() < 0.011 * z.r * avLoad() * (walk ? 1 : 0.35) * (heavy === 2 ? 1.6 : 1)) avTrigger(z, '斜面を横切る重みで');
  } else if (!z) S.avZ = null;
}
// ---- 雪洞 ----
const caves = () => G.caves || (G.caves = []);
const caveNear = () => caves().find(c => c.area === S.area && Math.hypot(c.x - S.h.x, c.y - S.h.y) < 4.5);
const digMin = () => G.inv.shovel ? 35 : 70;
function digWhy() { const h = S.h, t = terrain(h.x, h.y); if (WD.avAt(h.x, h.y, 5)) return '雪崩の通り道には掘れない'; if (t !== 'mtsnow') return '雪が浅いか固くて、雪洞は掘れない。深雪を探す'; if (S.area === 'mt_ridge' && Math.abs(h.x - WD.ridgeX(h.y)) < 18) return '尾根の上は吹きさらしだ。林の方へ下りる'; return ''; }
function mtHutBtn(atHut) {
  const b = $('bHut'); if (atHut) { b.dataset.k = ''; return; } const c = caveNear(), hr = S.min / 60, want = hr >= 14 || S.wx.lv >= 3 || tStage(S.h.temp) >= 2;
  const on = !S.av && !S.dress && (c || (want && Math.hypot(S.h.x - HUT.x, S.h.y - HUT.y) > 40 && terrain(S.h.x, S.h.y) === 'mtsnow')); b.classList.toggle('show', !!on); if (on) { b.textContent = c ? '雪洞に入る' : '雪洞を掘る'; b.dataset.k = c ? 'cave' : 'dig'; }
}
function caveUI(k) {
  const c = caveNear(); if (k === 'dig' && !c) { const w = digWhy(); if (w) { toast(w, 2.4); return; }
    card('assets/mt/base_yukidou.jpg', '雪洞を掘る', `深い雪に横穴を掘り、風をしのいで夜を明かす。掘るのに<b>${digMin()}分</b>。<br>ここでセーブされ、明日の朝はここから出られる。雪洞は残り、また使える（3つまで）。`, [['掘って泊まる', () => { closeCard(); S.digT = 2.2; whSnd('snowdig', { vol: 0.8 }); passMinutes(digMin()); S.h.hp = Math.max(4, S.h.hp - (G.inv.shovel ? 3 : 7)); const n = { id: G.nid++, area: S.area, x: S.h.x, y: S.h.y }; caves().push(n); if (caves().length > 3) caves().shift(); const S0 = S; setTimeout(() => { if (S === S0 && !S.over) caveIn(n); }, 1500); }], ['まだ歩く', closeCard]]); return; }
  card('assets/mt/base_yukidou.jpg', '前に掘った雪洞', '入口の雪をかけば、今夜もここで眠れる。', [['泊まる', () => { closeCard(); passMinutes(5); caveIn(c); }], ['まだ歩く', closeCard]]);
}
const KEEPC = ['sp', 'look', 'name', 'kg', 'dressed', 'pack', 'age', 'ritual'];
function caveIn(c) { G.cave = { area: c.area, x: c.x, y: c.y }; const h = S.h; if (h.carry) { const o = {}; for (const f of KEEPC) if (h.carry[f] !== undefined) o[f] = h.carry[f]; G.caveCarry = o; h.carry = null; } G.bagKeep = S.bag; S.bag = {}; logEv(`${window.AREA_NAME[c.area]}の雪洞で夜を明かす`); enterBase(); }
// ---- 熊犬リキ ----
// heel=そばを歩く track=臭いを追って先導 found=気配をつかんで止まる bay=吠え止め stray=カモシカを追って離れた back=戻る hurt=けが
const RK_ST = { heel: 'そばにいる', track: '臭いを追っている', found: '気配をつかんだ', bay: '吠え止めている', stray: '気を取られている', back: '戻ってくる', hurt: 'けがをしている' };
function mtDogBtn() {
  const D = S && S.dog, b = $('bDog'), w = $('bTrap'); b.style.display = D ? '' : 'none'; w.style.display = D && D.st !== 'heel' && D.st !== 'hurt' && D.st !== 'back' ? '' : 'none'; w.innerHTML = '口笛'; if (!D) return;
  b.innerHTML = D.st === 'found' ? 'リキ<br>かかれ' : D.st === 'hurt' ? 'リキ<br>けが' : D.st === 'heel' ? 'リキ<br>追え' : D.st === 'bay' ? 'リキ<br>吠え止め' : D.st === 'back' ? 'リキ<br>戻り中' : 'リキ<br>追跡中'; b.classList.toggle('on', D.st === 'found' || D.st === 'bay' || D.st === 'track');
}
function mtDogCmd() {
  const D = S && S.dog; if (!D || S.over || S.av) return; const R = rk();
  if (D.st === 'hurt') { toast('リキは足をかばっている。小屋か雪洞で休ませる', 2); return; }
  if (D.st === 'found') { D.st = 'bay0'; D.t = 0; whSnd('bark', { vol: 0.7 }); toast('<b>「かかれ！」</b>', 1.4); mtDogBtn(); return; }
  if (D.st !== 'heel') return;
  if (R.stam < 18) { toast('リキは疲れきっている。休ませないと走れない', 2.2); return; }
  if (!G.dogTip) { G.dogTip = true; card('assets/mt/card_russell.jpg', 'リキに臭いを追わせる', '<b>追え</b>：熊の足跡や風上の臭いを拾い、先に立って案内する。離れると待っていてくれる。<br><b>かかれ</b>：気配をつかんで止まったら押せる。熊のまわりを回って吠え、足を止める。<br><b>口笛</b>：呼び戻す。信頼が低いと、夢中の時は聞こえない。<br>リキは踏み固めた跡を歩くと疲れにくい。', [['追え', () => { closeCard(); mtTrack(); }]]); return; }
  mtTrack();
}
// 臭いの手がかり：近くの足跡、風上の獣、近い獣の順
function mtScent() {
  const D = S.dog, h = S.h; let best = null, bs = 0;
  for (const a of S.animals) { if (a.fly || a.st === 'down' || a.sp === 'kamoshika' || SP[a.sp].cls === 'obs') continue; const dx = a.x - h.x, dy = a.y - h.y, L = Math.hypot(dx, dy) || 1, up = -(dx * Math.cos(S.wind.dir) + dy * Math.sin(S.wind.dir)) / L, bear = a.sp === 'bear', reach = (bear ? 125 : 45) * (1 + 0.6 * up) * (S.wx.lv >= 3 ? 0.5 : 1);
    const pr = S.prints.filter(p => p.sp === a.sp && Math.hypot(p.x - h.x, p.y - h.y) < 16).length, blood = a.wounded && S.blood.some(b => Math.hypot(b.x - h.x, b.y - h.y) < 18); let s = 0; if (L < reach) s = 1 - L / reach * 0.7; if (pr && L < 330) s = Math.max(s, 0.6 + Math.min(0.3, pr * 0.05)); if (blood) s = 1.6; if (s && bear) s += 1; if (s > bs) { bs = s; best = a; } }
  return best;
}
function mtTrack() {
  const D = S.dog, a = mtScent(); if (!a) { toast('リキは鼻を上げて回ったが、<b>臭いがない</b>。足跡か、熊棚や爪痕を探す', 2.6); whSnd('sniff', { vol: 0.6 }); return; }
  D.st = 'track'; D.tgt = a; D.t = 0; whSnd('sniff', { vol: 0.7 }); toast(a.sp === 'bear' ? '<b>リキの毛が逆立った。</b>熊の臭いだ。後を追う' : 'リキが臭いを拾った。先に立って歩き出す', 2.4); mtDogBtn();
}
function mtRecall() {
  const D = S && S.dog; if (!D || S.over || D.st === 'heel' || D.st === 'hurt' || D.st === 'back') return; if (D.deaf > 0) return; const R = rk(), hot = D.st === 'bay' || D.st === 'bay0' || D.st === 'stray', ok = !hot || rnd() < 0.3 + R.trust / 125; whSnd('whistle', { vol: 0.7 }); hunterNoise(35, 'walk');
  if (!ok) { D.deaf = 2.5; toast('口笛を吹いた。<b>リキは夢中で聞こえていない</b>', 1.8); return; }
  if (hot && D.tgt) { D.tgt.bayed = false; R.trust = Math.min(100, R.trust + 1); } D.st = 'back'; D.tgt = null; toast('口笛に、リキが耳を立てて駆け戻ってくる', 1.8); mtDogBtn();
}
function rikiHurt(n, by) {
  const D = S.dog, R = rk(); R.hp -= n; D.hp = R.hp; whAt('yelp', D.x, D.y, S.h.x, S.h.y, 260);
  if (R.hp <= 35) { R.hp = Math.max(8, R.hp); R.trust = Math.max(0, R.trust - 8); if (D.tgt) { D.tgt.bayed = false; D.tgt.alert = 3; D.tgt.threat = { x: D.x, y: D.y }; } D.st = 'hurt'; D.tgt = null; toast(`<b>リキが${by}の爪にかかった！</b> 雪の上に伏せて、足を引きずっている`, 3.4); logEv(`リキが${by}にやられてけがをした`); mtDogBtn(); }
  else toast(`リキが${by}の爪をかすめられた。長引かせると危ない`, 2.2);
}
function mtBlock(a) { const D = S.dog; if (!D || a.blocked || rk().hp <= 40 || (D.st !== 'heel' && D.st !== 'back') || Math.hypot(D.x - S.h.x, D.y - S.h.y) > 14) return false; a.blocked = true; if (rnd() > 0.15 + rk().trust / 160) return false; D.st = 'bay'; D.tgt = a; D.t = 0; D.until = 9 + rk().trust * 0.12; D.lung = 1.6; a.bayed = true; a.st = 'feed'; toast('<b>リキが間に飛び込んだ！</b> 熊に吠えかかっている', 2.4); logEv('向かってきた熊を、リキが食い止めた'); mtDogBtn(); return true; }
// フクロナガサ：棒の先に付けた山刀で、向かってきた熊を一度だけ突き返す
function mtGuard(a) { if (!isMT() || !G.inv.nagasa || a.stabbed) return 1; a.stabbed = true; whSnd('knife', { vol: 1 }); setTimeout(() => { if (S && a.st !== 'down') { toast('<b>フクロナガサで突き返した！</b> 爪は浅い', 2.2); if (!a.wounded) wound(a); } }, 60); return 0.45; }
function mtDog(dt) {
  const D = S.dog, h = S.h, R = rk(); if (!D) return; D.anim += dt; D.mv = Math.max(0, (D.mv || 0) - dt); D.deaf = Math.max(0, (D.deaf || 0) - dt); D.run = false; const gm = dt * 0.9, onT = trailAt(D.x, D.y, 2.2), work = D.st === 'track' || D.st === 'bay' || D.st === 'bay0' || D.st === 'stray';
  R.stam = Math.max(0, Math.min(100, R.stam - gm * (work ? 0.3 : D.mv > 0 ? (onT ? 0.015 : 0.05) : -0.05))); R.warm = Math.max(0, Math.min(100, R.warm - gm * (S.wx.lv >= 3 ? 0.16 : S.wx.lv >= 2 ? 0.05 : -0.02)));
  const a = D.tgt, gone = a && (a.st === 'down' || a.fly || !S.animals.includes(a));
  if (D.st === 'heel' || D.st === 'hurt') {
    const d = Math.hypot(h.x - D.x, h.y - D.y), side = h.face + Math.PI + 0.5, gx = h.x + Math.cos(side) * 2.6, gy = h.y + Math.sin(side) * 2.6; if (d > 3.6 || (h.moving && Math.hypot(gx - D.x, gy - D.y) > 1)) { dogMove(gx, gy, Math.min(D.st === 'hurt' ? 1.6 : 7, 1 + d), dt); D.idle = 0; } else D.idle += dt;
    if (D.st === 'hurt') return; D.senseT -= dt; if (D.senseT <= 0) {
      D.senseT = 1.3; D.hint = null; const pr = S.prints.find(p => p.sp === 'bear' && Math.hypot(p.x - D.x, p.y - D.y) < 13); if (pr) { D.hint = { a: Math.atan2(pr.y - D.y, pr.x - D.x), big: true }; pr.seen = 1; if (!(S.t - (D.said || -99) < 40)) { D.said = S.t; whSnd('sniff', { vol: 0.6 }); toast('リキが雪に鼻をつけて、<b>低く唸った。熊の跡だ</b>', 2.6); } }
      else { let b = null, bd = 1e9; for (const o of S.animals) { if (o.fly || o.st === 'down') continue; const dx = o.x - D.x, dy = o.y - D.y, L = Math.hypot(dx, dy) || 1, up = -(dx * Math.cos(S.wind.dir) + dy * Math.sin(S.wind.dir)) / L; if (L < (o.sp === 'bear' ? 70 : 40) * (1 + 0.6 * up) * (S.wx.lv >= 3 ? 0.5 : 1) && L < bd && !isVisible(o.x, o.y)) { bd = L; b = o; } } if (b) { D.hint = { a: Math.atan2(b.y - D.y, b.x - D.x), big: b.sp === 'bear' }; if (!(S.t - (D.said || -99) < 28)) { D.said = S.t; toast(`リキが<b>${dirName(D.hint.a)}</b>へ鼻を上げた${b.sp === 'bear' ? '。背中の毛が逆立っている' : ''}`, 2); whSnd('sniff', { vol: 0.5 }); } } }
      const den = WD.SPOTS.find((o, i) => o.k === 'den' && G.dens[S.area + i] && Math.hypot(o.x - h.x, o.y - h.y) < 32); if (den && !D.hint) { D.hint = { a: Math.atan2(den.y - D.y, den.x - D.x), big: true }; if (!S.denSaid) { S.denSaid = 1; toast('リキが<b>古いブナの株</b>から目を離さない', 2.6); } }
    } if (D.hint && !h.moving && D.idle > 0.4) D.face = D.hint.a; return;
  }
  D.t += dt; D.hint = null;
  if (D.st === 'back') { if (dogMove(h.x, h.y, 7, dt) || Math.hypot(h.x - D.x, h.y - D.y) < 3) { D.st = 'heel'; D.idle = 0; mtDogBtn(); } return; }
  if (gone) { D.tgt = null; D.st = 'back'; mtDogBtn(); return; }
  if (D.st === 'track') {
    const da = Math.hypot(a.x - D.x, a.y - D.y), dh = Math.hypot(h.x - D.x, h.y - D.y);
    const ser = S.animals.find(o => o.sp === 'kamoshika' && Math.hypot(o.x - D.x, o.y - D.y) < 26); if (ser && !D.serT) { D.serT = 1; if (rnd() > R.trust / 85) { D.st = 'stray'; D.tgt = ser; toast('<b>リキが急に向きを変えた！</b> 別の獣に気を取られた。口笛で戻す', 2.6); mtDogBtn(); return; } }
    if (da < (a.sp === 'bear' ? 40 : 14)) { D.st = 'found'; D.t = 0; toast(a.sp === 'bear' ? '<b>リキが止まり、低く唸った。</b>熊が近い。風下へ回り、撃てる所を決めてから「かかれ」' : 'リキが身を低くした。獲物が近い', 3.4); whSnd('growl', { vol: 0.5 }); mtDogBtn(); return; }
    if (dh > 17) { D.idle += dt; D.face = Math.atan2(h.y - D.y, h.x - D.x); if (D.idle > 5 && !(S.t - (D.call || -99) < 9)) { D.call = S.t; ripple(D.x, D.y, 14, 'dogbark', a.sp); } return; } D.idle = 0;
    const w = Math.sin(D.anim * 1.1) * 0.5, ang = Math.atan2(a.y - D.y, a.x - D.x) + w; dogMove(D.x + Math.cos(ang) * 5, D.y + Math.sin(ang) * 5, dh > 11 ? 2.4 : 4.2, dt); D.run = false; if (D.t > 240 || R.stam < 6) { D.st = 'back'; D.tgt = null; toast('リキが息を切らして戻ってくる', 2); mtDogBtn(); } return;
  }
  if (D.st === 'found') { D.hint = { a: Math.atan2(a.y - D.y, a.x - D.x), big: a.sp === 'bear' }; D.face = D.hint.a; const dh = Math.hypot(h.x - D.x, h.y - D.y), da = Math.hypot(a.x - D.x, a.y - D.y); if (dh > 9 && h.moving) dogMove(h.x + Math.cos(h.face) * 3, h.y + Math.sin(h.face) * 3, 3, dt); if (da > 75) { D.st = 'track'; D.t = 0; mtDogBtn(); } else if (R.trust < 42 && rnd() < dt * 0.05) { toast('<b>リキがこらえきれずに飛び出した！</b>', 2); D.st = 'bay0'; mtDogBtn(); } return; }
  if (D.st === 'stray') { const d = Math.hypot(a.x - D.x, a.y - D.y); dogMove(a.x, a.y, 7, dt); if (d < 9) { a.alert = 3; a.threat = { x: D.x, y: D.y }; if (!(S.t - (D.call || -99) < 1.4)) { D.call = S.t; ripple(D.x, D.y, 26, 'dogbark', a.sp); } } if (D.t > 26) { D.st = 'back'; D.tgt = null; R.trust = Math.max(0, R.trust - 2); mtDogBtn(); } return; }
  if (D.st === 'bay0') { const d = Math.hypot(a.x - D.x, a.y - D.y); dogMove(a.x, a.y, a.st === 'flee' ? 10.5 : 8.5, dt); if (D.t > 40) { D.st = 'back'; D.tgt = null; mtDogBtn(); return; } if (a.sp !== 'bear') { if (d < 4) { a.alert = 3; a.threat = { x: D.x, y: D.y }; ripple(D.x, D.y, 24, 'dogbark', a.sp); D.st = 'back'; D.tgt = null; toast(`リキが${a.name}を追い立てた`, 1.8); mtDogBtn(); } return; }
    if (d < 7) { D.st = 'bay'; D.t = 0; D.until = 16 + R.trust * 0.36; D.lung = 3; a.bayed = true; a.known = true; a.st = 'feed'; a.tx = null; a.alert = Math.min(a.alert, 1.5); toast('<b>リキが吠え止めた！</b> オレンジの輪の方へ。射線にリキを入れるな', 3); logEv('リキが熊を吠え止めた'); mtDogBtn(); } return; }
  if (D.st === 'bay') {
    const ang = Math.atan2(a.y - h.y, a.x - h.x) + 1.35 * (D.bs || (D.bs = rnd() < 0.5 ? 1 : -1)), r = 4.8 + Math.sin(D.anim * 2.6) * 0.7; dogMove(a.x + Math.cos(ang) * r, a.y + Math.sin(ang) * r, 5, dt); D.face = Math.atan2(a.y - D.y, a.x - D.x); D.run = false;
    D.barkT = (D.barkT || 0) - dt; if (D.barkT <= 0) { D.barkT = 1 + rnd() * 0.5; ripple(D.x, D.y, 26, 'dogbark', a.sp); }
    D.lung -= dt; if (D.lung <= 0) { D.lung = 3.2; if (rnd() < 0.13 * (a.wounded ? 1.7 : 1) * (R.stam < 30 ? 1.7 : 1) * (1.25 - R.trust / 200)) { ripple(a.x, a.y, 14, 'charge', a.sp); rikiHurt(18 + rnd() * 16, a.name); if (D.st !== 'bay') return; } }
    const hd = Math.hypot(a.x - h.x, a.y - h.y); if (hd < 8 && !a.blocked2) { a.blocked2 = true; if (rnd() < 0.6) { a.bayed = false; a.blocked = true; a.st = 'charge'; D.st = 'back'; D.tgt = null; ripple(a.x, a.y, 14, 'charge', a.sp); toast('<b>近すぎる！ 熊がこちらへ来る！</b>', 2); mtDogBtn(); return; } }
    if (D.t > D.until) { a.bayed = false; a.alert = 3; a.threat = { x: D.x, y: D.y }; D.st = 'back'; D.tgt = null; toast('熊がリキを振り切って逃げた', 2.2); mtDogBtn(); }
  }
}
function drawRiki(c) {
  const D = S.dog; if (!D) return; const h = S.h; if (!isVisible(D.x, D.y) && Math.hypot(D.x - h.x, D.y - h.y) > 4) return; const mv = D.mv > 0, w = Math.floor(D.anim * 5) % 2 ? 'walkA' : 'walkB';
  const n = D.st === 'hurt' ? (mv ? w : 'hurt') : D.st === 'bay' ? 'bay' : D.st === 'found' ? 'track' : mv ? (D.run ? (Math.floor(D.anim * 8) % 2 ? 'run' : 'walkA') : D.st === 'track' ? (Math.floor(D.anim * 4) % 2 ? 'track' : 'walkA') : w) : D.idle > 7 ? 'rest' : 'stand';
  skGlow(c, D.x, D.y, 1.6, '120,140,170', 0.3); spr(c, 'riki_' + n, D.x, D.y, (n === 'rest' ? 0.7 : 0.95) * SZ, n === 'rest' ? 0 : D.face + Math.PI / 2);
  if (D.hint) { const a = D.hint.a, r = 2.6 + 0.25 * Math.sin(S.t * 5); c.save(); c.translate(D.x + Math.cos(a) * r, D.y + Math.sin(a) * r); c.rotate(a); c.fillStyle = D.hint.big ? 'rgba(232,96,40,.95)' : 'rgba(170,120,40,.9)'; c.beginPath(); c.moveTo(0.75, 0); c.lineTo(-0.35, -0.55); c.lineTo(0, 0); c.lineTo(-0.35, 0.55); c.closePath(); c.fill(); c.restore(); }
}
// ---- 見分け：遠い影・吹雪の中では、熊もカモシカも黒い影にしか見えない ----
const SIL = {};
function silOf(n) { if (SIL[n]) return SIL[n]; const im = SPR[n]; if (!im || !im.width) return null; const c = mk(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#2b2f38'; g.fillRect(0, 0, c.width, c.height); return SIL[n] = c; }
const knowR = () => (S.bino ? 105 : 30) * Math.pow(wxVis(), 0.8) * (S.min / 60 > DUSK()[0] ? 0.7 : 1);
const unknown = a => isMT() && (a.sp === 'bear' || a.sp === 'kamoshika') && !a.known && a.st !== 'down';
function mtSee() {
  const h = S.h; for (const a of S.animals) { if (a.sp !== 'bear' && a.sp !== 'kamoshika') continue; const v = isVisible(a.x, a.y), d = Math.hypot(a.x - h.x, a.y - h.y); if (!v) { if (a.known && !a.bayed) { a.lostT = (a.lostT || 0) + 1 / 30; if (a.lostT > 8) a.known = false; } continue; } a.lostT = 0; if (a.known || d > knowR()) continue; a.known = true;
    if (a.sp === 'bear' && !S.bearCard && !a.bayed && a.st !== 'charge') { S.bearCard = true; h.tx = null; logEv(`熊を${Math.round(d)}m先に見た`); card('assets/mt/card_bear.jpg', `熊だ（${Math.round(d)}m）`, '冬に眠りそこねた「穴持たず」は気が荒い。風下を保ち、射線の通る所を選ぶ。<br>リキに吠え止めさせれば、撃つ間ができる。手負いにすると向かってくる。', [['息をひそめる', closeCard]]); return true; }
    if (a.sp === 'kamoshika' && !G.kamoCard) { G.kamoCard = true; h.tx = null; card('assets/mt/card_kamoshika.jpg', 'カモシカ', 'アオシシとも呼ばれた、岩場の主。<b>特別天然記念物で、撃ってはならない。</b><br>遠目や吹雪の中では、熊と同じ黒い影に見える。角と白い首、ひづめの跡で見分ける。<br>見分けがついたら、長押しでスケッチができる。', [['銃を下ろす', closeCard]]); return true; } }
}
function serowShot() {
  S.over = true; if (stick) stickEnd(); closeMap(); whWind(0); const [y, m] = G.date, ny = m >= 11 ? y + 1 : y; logEv('カモシカを撃ってしまった。山を下り、届け出た'); G.serow = (G.serow || 0) + 1;
  card('assets/mt/card_kamoshika.jpg', '撃ったのは、カモシカだった', '雪の上に倒れていたのは、熊ではなかった。白い首の毛が風に揺れている。<br>特別天然記念物を撃った。山を下り、自分で届け出た。<br><b>この冬の猟は、ここで終わり。</b>', [['次の冬を待つ', () => { closeCard(); S.h.carry = null; S.bag = {}; S.bounty = 0; G.cave = null; G.caveCarry = null; G.bagKeep = null; G.caves = []; G.depots = []; G.trail = {}; G.avd = {}; G.newsnow = 0.25; G.yama = Math.max(0, G.yama - 25); if (G.log[0] !== G.today) G.log.unshift(G.today); G.day += 330; G.date = [ny, 12, 20]; G.hp = 100; G.pop = G.pop.filter(p => !p.wounded); for (let i = 0; i < 6; i++) repop(1); G.riki = Object.assign(G.riki, { stam: 100, warm: 100, hp: 100 }); denRoll(); newToday(); logEv('一年が過ぎ、また雪の季節が来た'); G.wxPlan = makeWxPlan(G.date); G.wxNext = null; G.atBase = false; save(); startDay(); toast(`${ny}年12月20日。一年ぶりの山に、リキが先に駆け出した`, 3.4); }]]);
}
// ---- 熊を仕留めたら：山の神の作法、引き皮か、分けて埋めるか ----
function mtBearDown(a) {
  if (a.hid2) return; const next = () => card('', '熊を下ろす', `${a.kg}kg。小屋まで人の力だけで運ぶ。<br><b>引き皮</b>：丸ごと引いて一度で運ぶ。踏み固めた跡と締まり雪ではよく滑るが、深雪と登りではほとんど動かない。<br><b>分けて背負う</b>：3人前だけ背負って軽く下り、残りは雪に埋めて後で取りに来る。`, [['引き皮で引く（40分）', () => { closeCard(); mtDress(a, 40); carryUp(a, true, 40); }], ['分けて背負う（60分）', () => { closeCard(); mtDress(a, 60); mtSplit(a); }]]);
  if (a.ritual) { next(); return; }
  card('', '山の神へ', '帽子を取り、熊の頭を北へ向ける。毛皮をかけ、唱え言葉で送る。<br>授かりものへの礼を、昔のマタギは欠かさなかった。', [['作法をする（20分）', () => { closeCard(); a.ritual = true; S.prayT = 2; passMinutes(20); G.yama = Math.min(100, G.yama + 12); rk().trust = Math.min(100, rk().trust + 3); logEv('山の神に礼を尽くした'); toast('風がやみ、山が静かになった気がした', 2.4); const S0 = S; setTimeout(() => { if (S === S0 && !S.over) next(); }, 1400); }], ['急いで運ぶ', () => { a.ritual = true; G.yama = Math.max(0, G.yama - 15); logEv('作法を省いて運んだ'); closeCard(); next(); }]]);
}
function mtDress(a, m) { whSnd('knife', { vol: 0.8 }); passMinutes(m); a.dressed = true; S.guts.push({ x: a.x + 1.3, y: a.y + 1, rot: rnd() * TAU, bx: a.x, by: a.y, brot: rnd() * TAU }); }
function mtSplit(a) { const all = PORTION[a.sp], n = 3; addDepot(a.x + 1.5, a.y - 0.5, all - n, a); a.pack = n; carryUp(a, true, 60); toast(`3人前を背負い、残り${all - n}人前を雪に埋めて枝を立てた`, 3); logEv(`熊を分け、${all - n}人前を${WD.name}に埋めた`); }
function addDepot(x, y, n, a) { (G.depots || (G.depots = [])).push({ id: G.nid++, area: S.area, x, y, n, k: MEATK[a.sp], sp: a.sp, name: a.name, kg: a.kg, day: G.day }); }
function mtDepotTap(d) { const h = S.h; if (h.carry) { toast('もう荷を背負っている', 1.6); return; } const n = Math.min(3, d.n); d.n -= n; if (d.n <= 0) G.depots.splice(G.depots.indexOf(d), 1); passMinutes(6); S.digT = 1.2; whSnd('snowdig', { vol: 0.6 }); h.carry = { sp: d.sp || 'bear', look: 'bear', name: isPT() ? d.name : '埋めておいた熊肉', pack: n, dressed: true, age: 0, kg: 0, part: true, ritual: true }; toast(`${isPT() ? '包みから' : '雪から'}${n}人前を${isPT() ? '' : '掘り出して'}背負った${d.n > 0 ? `（残り${d.n}人前）` : ''}`, 2.4); }
// ---- 冬眠穴 ----
function denRoll() { G.dens = {}; for (const a of MT_AR) window.makeWorld(a).SPOTS.forEach((o, i) => { if (o.k === 'den' && rnd() < 0.42) G.dens[a + i] = 1; }); }
function mtSpot(o) {
  if (o.k === 'hokora') { if (S.prayed) { toast('もう手を合わせた', 1.6); return; } S.prayed = true; S.prayT = 2; passMinutes(4); G.yama = Math.min(100, G.yama + 4); if (!G.buff) G.buff = 'quiet'; logEv('山の神の祠に手を合わせた'); toast('山の神に手を合わせた。足取りが静かになった（今日は足音が小さい）', 2.8); return; }
  const i = WD.SPOTS.indexOf(o), k = S.area + i, full = G.dens[k]; pose(1.6);
  if (!full) { card('', '古いブナの株', '根元に大人が潜れるほどの穴。中は空で、冷えきっている。', [['離れる', closeCard]]); return; }
  card('', '古いブナの株', '穴の口の雪が、<b>息で黄色く溶けている</b>。中で熊が眠っている。<br>枝で入口を突いて起こし、出てきた所を撃つのが穴熊猟。退がって構えるが、<b>半分は向かってくる</b>。', [['起こして撃つ', () => { closeCard(); delete G.dens[k]; const h = S.h; for (let d = 0; d < 13; d += 0.5) { if (solidAt(h.x, h.y + 0.5)) break; h.y += 0.5; } h.face = -Math.PI / 2; h.tx = null; passMinutes(6); addPop('bear', 'bear', [o.x, o.y + 3], S.area); const p = G.pop[G.pop.length - 1], a = newAnimal('bear', 'bear', o.x, o.y + 3.4, [o.x, o.y + 3]); Object.assign(a, { pid: p.id, name: SP.bear.name, known: true, alert: 2.4, bluff: true, face: Math.PI / 2, threat: { x: h.x, y: h.y } }); S.animals.push(a); S.bearCard = true; ripple(a.x, a.y, 20, 'charge', 'bear'); toast('<b>熊が穴から出てくる！</b>', 2); logEv('冬眠穴の熊を起こした'); const S0 = S; setTimeout(() => { if (S !== S0 || a.st === 'down') return; if (rnd() < 0.5) { a.st = 'charge'; toast('<b>向かってくる！</b>', 1.6); } else { a.alert = 3; } }, 2600); }], ['そっと離れる', closeCard]]);
}
// ---- 1日の始まりと更新 ----
function mtNewDay() {
  if (!G.dens) denRoll(); trailIndex(); const R = rk(); S.crack = 0; S.av = null; S.h.temp = G.cave ? 36.3 : 36.8;
  if (G.cave) { S.h.x = G.cave.x; S.h.y = G.cave.y; if (G.caveCarry) { S.h.carry = Object.assign({ st: 'down' }, G.caveCarry); G.caveCarry = null; } }
  if (G.withDog) { S.dog = { x: S.h.x + 2, y: S.h.y + 1.5, face: -1.5, st: R.hp <= 35 ? 'hurt' : 'heel', anim: 0, idle: 0, senseT: 1, hp: R.hp }; } mtDogBtn();
}
function mtEnterArea() { trailIndex(); S.av = null; S.avZ = null; S.denSaid = 0; const D = S.dog; if (D) { D.x = S.h.x + 1.5; D.y = S.h.y + (S.h.y < 50 ? 1 : -1); if (D.st !== 'hurt') D.st = 'heel'; D.tgt = null; mtDogBtn(); }
  G.mtSeen = G.mtSeen || {}; if (!G.mtSeen[S.area]) { G.mtSeen[S.area] = 1; const c = { mt_beech: ['card_russell', 'ブナの谷', '膝まで沈む深雪。<b>歩いた跡は踏み固まり、道になる。</b>帰りや翌日は速く歩け、熊を引く時の頼りになる。雪が降ると埋まっていく。<br>熊棚（枝の塊）や爪痕の近くに、熊がいる。'], mt_gorge: ['card_gorge', '凍った渓流', '水に入れば体温が一気に落ちる。<b>黒い岩が並ぶ飛び石</b>を、忍び足で渡る。<br>テンの毛皮は高く買い取られる。'] }[S.area]; if (c) setTimeout(() => { if (S && !S.over) card('assets/mt/' + c[0] + '.jpg', c[1], c[2], [['進む', closeCard]]); }, 500); else if (S.area === 'mt_ridge') setTimeout(() => { if (S && !S.over) card('', '雪庇の尾根', '<b>東側の縁は、雪が宙に張り出しただけの雪庇。</b>踏み抜けば尾根の下まで落ちる。<br><b>西側の木のない斜面は、雪崩の通り道。</b>銃声でも崩れる。<br>安全なのは、間に続く細い締まり雪だけ。', [['慎重に進む', closeCard]]); }, 500); } }
function mtUpdate(dt) {
  const gm = dt * 0.9, h = S.h; if (S.digT > 0) S.digT -= dt; if (S.prayT > 0) S.prayT -= dt;
  const add = [0, 0.00018, 0.0009, 0.002, 0.0028][S.wx.lv] * gm; if (add) { G.newsnow = Math.min(1.2, (G.newsnow || 0) + add); S.buryA = (S.buryA || 0) + add; if (S.buryA > 0.02) { trailBury(S.buryA); S.buryA = 0; } }
  if (S.av) avUpdate(dt); if (mtSee()) return; mtDog(dt);
}
function mtHud() { const R = rk(), D = S.dog; $('wxTxt').innerHTML = `Lv.${S.wx.lv} ${WX_NAME[S.wx.lv]}・${Math.round(S.wx.air)}℃・風${S.wx.wind.toFixed(0)}m<br>新雪${snowCm()}cm・雪崩の危険 ${avRisk()}${D ? `<br>リキ ${D.st === 'hurt' ? 'けが' : R.stam < 20 ? 'へとへと' : R.stam < 50 ? '疲れ気味' : '元気'}・信頼${Math.round(R.trust)}` : ''}`; }
// ---- 描画 ----
function mtDrawGround(c, inV, z) {
  // 雪崩の跡：砕けた雪の塊で埋まる
  for (const A of WD.AV) { if (!avDone(A)) continue; const p = avPos(A, A.ax, A.ay), nx = -p.uy * A.w / 2, ny = p.ux * A.w / 2, ex = A.bx + p.ux * 4, ey = A.by + p.uy * 4; c.save(); c.beginPath(); c.moveTo(A.ax + nx * 0.7, A.ay + ny * 0.7); c.quadraticCurveTo((A.ax + A.bx) / 2 + nx * 1.1, (A.ay + A.by) / 2 + ny * 1.1, ex + nx * 0.9, ey + ny * 0.9); c.quadraticCurveTo(ex + p.ux * 9, ey + p.uy * 9, ex - nx * 0.9, ey - ny * 0.9); c.quadraticCurveTo((A.ax + A.bx) / 2 - nx * 1.1, (A.ay + A.by) / 2 - ny * 1.1, A.ax - nx * 0.7, A.ay - ny * 0.7); c.closePath(); c.clip(); const v = S.cam, hw = VW / 2 / z + 2, hh = VH / 2 / z + 2, im = TEX.mt_debris; if (im && im.width) for (let y = Math.floor((v.y - hh) / 12) * 12; y < v.y + hh; y += 12) for (let x = Math.floor((v.x - hw) / 12) * 12; x < v.x + hw; x += 12) c.drawImage(im, x, y, 12.03, 12.03); c.restore();
    for (let i = 0; i < 26; i++) { const u = p.L * (0.25 + 0.75 * ((i * 0.618) % 1)), q = (((i * 0.377) % 1) - 0.5) * A.w * 0.8, x = A.ax + p.ux * u - p.uy * q, y = A.ay + p.uy * u + p.ux * q; if (inV(x, y, 3)) spr(c, 'yuki_' + 'abc'[i % 3], x, y, 2 + (i % 4) * 0.7, 0); } }
  // 雪庇の縁
  for (const d of WD.SEPPI) if (inV(d.x, d.y, 8)) spr(c, 'seppi', d.x + 0.8, d.y, d.len, d.rot);
  for (const p of trailOf(S.area)) if (inV(p[0], p[1], 2)) { c.globalAlpha = Math.min(0.9, 0.25 + p[3] * 0.55); spr(c, 'tr_kanjiki', p[0], p[1], 1.9, p[2] + Math.PI / 2); } c.globalAlpha = 1;
  for (const v of caves()) if (v.area === S.area && inV(v.x, v.y, 5)) spr(c, 'yukidou', v.x, v.y - 2.4, 6.4, 0);
  for (const d of G.depots || []) if (d.area === S.area && inV(d.x, d.y, 3)) spr(c, 'depot', d.x, d.y, 3.2, 0);
}
function mtDrawLabels(c, inV, z) { const lab = (t, x, y) => { c.font = `600 ${13 / z}px sans-serif`; c.textAlign = 'center'; c.strokeStyle = 'rgba(20,24,34,.85)'; c.lineWidth = 3 / z; c.strokeText(t, x, y); c.fillStyle = '#ffe2a6'; c.fillText(t, x, y); }; for (const o of WD.SPOTS) if (inV(o.x, o.y, 6) && (o.k === 'hokora' || isVisible(o.x, o.y) || Math.hypot(o.x - S.h.x, o.y - S.h.y) < 5)) lab(o.name, o.x, o.y - (o.k === 'hokora' ? 5.6 : 3)); for (const d of G.depots || []) if (d.area === S.area && inV(d.x, d.y, 4)) lab(`埋めた肉 ${d.n}人前`, d.x, d.y - 2.2); for (const v of caves()) if (v.area === S.area && inV(v.x, v.y, 6)) lab('雪洞', v.x, v.y - 5); }
function mtDrawAv(c, z) {
  const A = S.av; if (!A) return; const Z = A.z, p = avPos(Z, S.h.x, S.h.y), P = (u, v) => [Z.ax + p.ux * u - p.uy * v, Z.ay + p.uy * u + p.ux * v];
  const end = Math.min(A.pos, p.L + 12), blob = (u, v, r, a) => { const [x, y] = P(u, v), g = c.createRadialGradient(x, y, r * 0.15, x, y, r); g.addColorStop(0, `rgba(250,252,255,${a})`); g.addColorStop(0.6, `rgba(226,234,244,${a * 0.8})`); g.addColorStop(1, 'rgba(210,222,236,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  if (A.t > 1.5) { for (let i = 0; i < 11; i++) { const v = (i / 10 - 0.5) * Z.w * 1.1, u = end + 2.5 - Math.abs(v) * 0.18 + Math.sin(S.t * 6 + i * 2.1) * 1.4, [x, y] = P(u, v), r = 6.5, g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(58,74,104,.75)'); g.addColorStop(1, 'rgba(58,74,104,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } }
  if (A.t > 1.5) for (let b = 0; b < 5; b++) for (let i = 0; i < 9; i++) { const v = (i / 8 - 0.5) * Z.w * 1.05, u = end - b * 6 - Math.abs(v) * 0.18 + Math.sin(S.t * 7 + i * 1.7 + b) * 1.6; if (u < -6) continue; blob(u, v + Math.sin(S.t * 5 + i + b * 2) * 1.2, 5.2 + b * 0.7 + Math.sin(S.t * 9 + i * 2.3) * 0.8, 0.95 - b * 0.13); }
  if (A.t > 1.5) for (let i = 0; i < 26; i++) { const v = (((i * 0.618) % 1) - 0.5) * Z.w, u = end + 3 - ((i * 0.377 + S.t * 1.3) % 1) * 24; if (u < -6) continue; const [x, y] = P(u, v); spr(c, 'yuki_' + 'abc'[i % 3], x, y, 1.4 + (i % 4) * 0.6, S.t * 5 + i); }
  if (p.u > -4 && p.u < p.L + 4 && Math.abs(p.v) < Z.w / 2 && !A.hit) { const s = p.v >= 0 ? 1 : -1, dx = -p.uy * s, dy = p.ux * s, a = Math.atan2(dy, dx), h = S.h; for (let k = 0; k < 3; k++) { const r = 3 + k * 1.7 + (S.t * 5 % 1.7); c.save(); c.translate(h.x + Math.cos(a) * r, h.y + Math.sin(a) * r); c.rotate(a); c.fillStyle = `rgba(232,70,30,${0.95 - k * 0.22})`; c.beginPath(); c.moveTo(1, 0); c.lineTo(-0.5, -0.9); c.lineTo(0, 0); c.lineTo(-0.5, 0.9); c.closePath(); c.fill(); c.restore(); } }
}
function mtMapMarks(g, k) {
  for (const z of WD.AV) { if (!(G.avSeen && G.avSeen[avKey(z)])) continue; g.strokeStyle = avDone(z) ? 'rgba(120,130,150,.55)' : 'rgba(224,90,60,.5)'; g.lineWidth = z.w * 0.8; g.beginPath(); g.moveTo(z.ax, z.ay); g.lineTo(z.bx, z.by); g.stroke(); g.fillStyle = '#7a2212'; g.font = `600 ${11 / k}px sans-serif`; g.textAlign = 'center'; g.fillText(avDone(z) ? '崩れた跡' : '雪崩の通り道', (z.ax + z.bx) / 2, (z.ay + z.by) / 2); }
  g.fillStyle = 'rgba(40,80,150,.75)'; for (const p of trailOf(S.area)) { g.beginPath(); g.arc(p[0], p[1], 1.5, 0, TAU); g.fill(); }
  const tx = (t, x, y, col) => { g.fillStyle = col; g.font = `600 ${12 / k}px sans-serif`; g.textAlign = 'center'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3 / k; g.strokeText(t, x, y); g.fillText(t, x, y); }; for (const v of caves()) if (v.area === S.area) tx('雪洞', v.x, v.y, '#1d4d8c'); for (const d of G.depots || []) if (d.area === S.area) tx('埋めた肉', d.x, d.y, '#8c3a1d'); for (const o of WD.SPOTS) if (o.k === 'hokora') tx('祠', o.x, o.y, '#5a3a1d');
  $('mapCap').textContent = '青い点は自分で踏み固めた跡（速く歩ける）。線の間が狭いほど急';
}
function mtPose() {
  const h = S.h, d = hDir(h.face), f = d === 'U' ? 'mb' : d === 'D' ? 'mf' : 'ms'; let n;
  if (S.digT > 0) n = f + '_dig'; else if (S.prayT > 0) n = f + '_pray'; else if (h.carry && !h.carry.pack) n = f + '_pull'; else if (S.aim && S.aim.a) n = f + '_aim'; else if (S.prone || h.read > 0 || h.trapT > 0) n = f + '_track'; else if (S.bino) n = f + '_aim'; else if (h.moving) n = S.gait === 'stalk' ? f + '_stalk' : d === 'U' ? 'mw_back' : d === 'D' ? 'mw_front' : 'mw_side'; else n = S.gait === 'stalk' ? f + '_stalk' : f + '_stand';
  const m = HMETA[n]; return { name: n, frame: m && m.n > 1 ? Math.floor(h.anim * 11) % m.n : 0, flip: d === 'R' };
}
// ---- 夜と小屋 ----
function mtNight() {
  const msg = [], R = rk(), cave = !!G.cave, p = G.wxNext, sn = p && p.front ? 0.12 + rnd() * 0.22 : rnd() < 0.45 ? rnd() * 0.16 : 0;
  G.newsnow = Math.min(1.2, (G.newsnow || 0) * 0.62 + sn); trailBury(sn * 0.9 + 0.03); if (sn > 0.1) msg.push(`夜のうちに雪が${Math.round(sn * 100)}cm積もった。踏み跡が埋まった。`);
  for (const d of [...(G.depots || [])]) if (G.day > d.day && rnd() < 0.2) { const e = Math.min(d.n, 1 + Math.floor(rnd() * 2)); d.n -= e; msg.push(`${window.AREA_NAME[d.area]}に埋めた肉が、テンに${e}人前食われた。`); if (d.n <= 0) G.depots.splice(G.depots.indexOf(d), 1); }
  const fed = G.rikiFed; G.rikiFed = false; R.stam = Math.min(100, R.stam + (cave ? 38 : 60) + (fed ? 30 : 0)); R.warm = Math.min(100, R.warm + (cave ? 50 : 80)); if (R.warm < 35) R.stam = Math.min(R.stam, 60); R.hp = Math.min(100, R.hp + (cave ? 10 : 24) + (fed ? 8 : 0)); if (fed) R.trust = Math.min(100, R.trust + 2); else { R.trust = Math.max(0, R.trust - 4); msg.push('リキは腹をすかせている。'); }
  if (G.day % 9 === 0) denRoll(); return msg.join('');
}
const mtSleepHp = () => G.cave ? (G.meal ? 24 : 12) + (G.inv.koshi ? 12 : 0) : 40;
const yamaTxt = () => G.yama < 25 ? '山が荒れている。よくない事が続きそうだ' : G.yama < 60 ? '山は静かに見ている' : '山の機嫌がよい。天気も崩れにくい';
function mtDogTab() { const R = rk(), bar = (n, v, c) => `<div class="rb"><span>${n}</span><b><i style="width:${Math.round(v)}%;background:${c}"></i></b><em>${Math.round(v)}</em></div>`; return `${G.cave ? "" : `<img class="jimg" src="assets/mt/base_yukidou.jpg" alt="">`}${bar('信頼', R.trust, '#e8b34a')}${bar('元気', R.stam, '#8cc06a')}${bar('体温', R.warm, '#e0805a')}${bar('けがの治り', R.hp, '#7fb0e0')}
  <button class="btn ${G.rikiFed ? '' : 'on'} wide" data-a="feed" ${G.rikiFed || !(G.inv.dogfood > 0) ? 'disabled' : ''}>${G.rikiFed ? 'もう食べさせた' : `飯をやる（残り${G.inv.dogfood}）`}</button>
  <p class="fine">信頼が高いほど、長く吠え止め、口笛をよく聞き、カモシカに惑わされない。飯をやる・作法を守る・無事に仕留めると上がり、けがをさせると下がる。</p>${G.cave ? '' : `<div class="row"><button class="btn ${G.withDog ? 'on' : ''}" data-a="rk" data-k="1">連れて行く</button><button class="btn ${G.withDog ? '' : 'on'}" data-a="rk" data-k="">休ませる</button></div>`}`; }
function mtCaveCook() { let o = baseMsg.map(m => `<p class="note">${esc(m)}</p>`).join('') + '<p class="fine">入口を雪でふさぎ、焚き火を小さく保つ。外の風の音が遠くなった。</p>'; if (G.meal) return o + `<p class="note">${esc(G.meal.name)}を食べた。体の芯に火が戻る。</p>`; o += `<div class="dish"><img src="assets/mt/g_food.webp" alt="" style="object-fit:contain"><div><b>干し餅と干し魚</b><span>兵糧1つ（残り${G.inv.food || 0}）・朝の体力の戻りが増える</span><button class="btn on" data-a="ration" ${(G.inv.food || 0) > 0 ? '' : 'disabled'}>食べる</button></div></div>`; if (!(G.inv.food > 0)) o += '<p class="fine">兵糧がない。空腹のまま朝を待つと、体力がほとんど戻らない。</p>'; return o; }
function mtSleepTab(gunRow, next) {
  const care = !G.gunCare; if (!G.wxNext) G.wxNext = makeWxPlan((() => { const g = { date: G.date.slice() }; addDays(g, 1); return g.date; })());
  return `<p class="note">明日の空模様：${esc(forecastText(G.wxNext))}<br>新雪${snowCm()}cm・雪崩の危険 ${avRisk()}<br>${yamaTxt()}</p><p>銃の手入れ</p><div class="row"><button class="btn ${care ? 'on' : ''}" data-a="care" ${care ? '' : 'disabled'}>${care ? '結露を拭く' : '手入れ済み'}</button></div>${G.cave ? '' : gunRow}
  <p>効果音</p><div class="row"><button class="btn ${WHS.on ? 'on' : ''}" data-a="snd" data-k="on">あり</button><button class="btn ${WHS.on ? '' : 'on'}" data-a="snd" data-k="off">なし</button></div>
  <button class="btn on wide" data-a="sleep">${G.cave ? '雪洞で眠る（翌朝へ）' : '寝る（翌朝へ）'}</button>${G.cave ? '<p class="fine">雪洞では体力の戻りが少ない。兵糧と毛皮の腰当てで、いくらか増える。</p>' : `<button class="btn wide" data-a="rest">次の冬まで休む（→12月20日）</button>`}<button class="btn wide" data-a="title">タイトルへ</button>`;
}
function mtJournal() {
  let o = `<p class="note">${yamaTxt()}</p>`; if ((G.harv || []).length) o += `<div class="nb mt"><h4>授かった熊</h4>${G.harv.slice(0, 6).map(r => `<p class="tl"><b>${esc(r.name)}</b>　${r.kg}kg<br><small>${esc(r.date)}・${esc(r.how)}</small></p>`).join('')}</div>`;
  o += '<div class="nb mt">'; if (!G.log.length) o += '<p>まだ何も書いていない。</p>'; for (const e of G.log) o += `<h4>${esc(e.date)}</h4><ul>${e.ev.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`; return o + '</div>';
}
function mtBaseClick(a, k) {
  if (a === 'feed') { G.inv.dogfood--; G.rikiFed = true; whSnd('pot', { vol: 0.5 }); logEv('リキに飯をやった'); save(); baseTab('dry'); }
  if (a === 'rk') { G.withDog = !!k; save(); baseTab('dry'); }
  if (a === 'ration') { G.inv.food--; G.meal = { name: '干し餅と干し魚', buff: 'warm', hp: 8 }; whSnd('pot', { vol: 0.5 }); baseMsg = []; save(); baseTab('cook'); }
}
// ---- データ ----
const SHOP_MT = [['food', '兵糧（干し餅・干し魚）', 700, 1, '1食', '雪洞で食べる。体力の戻りが増える', 'g_food'], ['dogfood', 'リキの飯', 400, 1, '1食', '毎晩やる。抜くと信頼が下がる', 'g_food'], ['shovel', '雪かきスコップ', 4000, 1, '1本', '雪洞を掘る時間が半分になる', 'g_shovel'], ['koshi', '毛皮の腰当て', 7000, 1, '1枚', '雪洞で体力がよく戻る', 'g_koshi'], ['kera', 'ケラ（蓑）', 8000, 1, '1着', '風と雪をはじき、体温が下がりにくい', 'g_kera'], ['nagasa', 'フクロナガサ', 12000, 1, '1振り', '棒に差して槍になる山刀。向かってきた熊を突き返し、傷が浅くなる', 'g_nagasa'], ['rifle', 'ライフル弾', 300, 5, '5発', '150mまで。熊に', 'g_gun'], ['slug', 'スラッグ弾', 250, 5, '5発', '散弾銃の大物用。60mまで', 'g_gun'], ['small', '細粒散弾', 50, 10, '10発', 'ヤマドリ・ウサギ・テン用。35mまで', 'g_gun'], ['large', '大粒散弾', 80, 10, '10発', '40mまで', 'g_gun'], ['air', '空気銃弾', 10, 50, '50発', '空気銃用。30mまで', 'g_gun']];
const MEATN_MT = { bear: '熊肉', hare: 'ウサギ肉', yamadori: 'ヤマドリ肉' };
const DISH_MT = { bear: DISH.bear, hare: [['hk/f_hare_stew', 'ウサギの煮込み', 'warm', 25]], yamadori: DISH_SK.yamadori };
const POPDEF_MT = { mt_road: { hare: 2, yamadori: 1, ten: 1 }, mt_beech: { bear: 2, hare: 4, yamadori: 3, kamoshika: 2, ten: 1 }, mt_gorge: { ten: 3, hare: 2, kamoshika: 1, yamadori: 1, bear: 1 }, mt_ridge: { bear: 2, kamoshika: 4, hare: 1 } };
const DEX_MT = [['bear', 'ツキノワグマ', 'bear_stand', 'ブナの谷と雪庇の尾根。冬に眠りそこねた「穴持たず」と、古い株の穴で眠る熊がいる。熊棚・爪痕・大きな足跡が目印。昔のマタギは里の言葉を避け、イタズと呼んだ。'], ['kamoshika', 'ニホンカモシカ', 'mt/kamoshika_stand', '岩場と尾根。特別天然記念物で、撃ってはならない。遠目には熊と同じ黒い影。ひづめの跡、角、白い首で見分ける。'], ['ten', 'ホンドテン', 'mt/ten_stand', '渓流の岩場。冬毛は鮮やかな黄色。毛皮は1枚4,000円で買い取られる。埋めた肉を食い荒らす。'], ['hare', 'トウホクノウサギ', 'hk/hare_stand', '雪と同じ白い冬毛。足元から跳び出す。Y字の跳び跡が目印。'], ['yamadori', 'ヤマドリ', 'sk/yamadori_ground', '沢沿いの暗い林。赤銅色の長い尾。羽音を立てて谷へ下る。']];
function newGameMT() {
  G = { v: 2, cart: 'mt', date: [2026, 12, 20], day: 1, money: 20000, inv: { rifle: 10, slug: 5, small: 10, large: 0, air: 0, food: 3, dogfood: 4, shovel: 0, koshi: 0, kera: 0, nagasa: 0 }, meat: { bear: 0, hare: 0, yamadori: 0 }, hp: 100, buff: null, meal: null, mode: 'gun', gun: 'rifle', ammo: 'rifle', traps: [], pop: [], log: [], dex: {}, sketch: {}, today: null, stipend: false, atBase: false, nid: 1, gunCare: false, gunReady: true, withDog: true, riki: { trust: 55, stam: 100, warm: 100, hp: 100 }, trail: {}, avd: {}, caves: [], depots: [], harv: [], newsnow: 0.3, yama: 50 };
  denRoll(); fillPop(); G.wxPlan = makeWxPlan(G.date); newToday(); save(); $('title').classList.remove('on'); startDay(); toast(`12月20日、除雪はここまで。リキと山へ入る。<br>空模様：${forecastText(G.wxPlan)}`, 4);
}
function mtIntro() { card('assets/mt/card_iri.jpg', '豪雪の山へ', '車が入れるのは、ここまで。この先は輪かんじきと、熊犬のリキだけが頼り。<br><b>踏んだ雪が道になる。日が暮れたら、雪洞を掘って眠る。</b><br>奥の尾根まで、日をまたいで熊を追い、人の力だけで下ろす。', [['山へ入る', () => begin('gun', 'mt')], ['やめる', closeCard]]); }

// ==================== パタゴニア編：強風とトゲ灌木の沢 ====================
Object.assign(HMETA, {"pf_carry": {"n": 1, "cw": 144, "ch": 256, "ax": 72.5, "fy": 256.0, "bh": 256.0}, "pf_lead": {"n": 1, "cw": 127, "ch": 270, "ax": 63.5, "fy": 270.0, "bh": 270.0}, "pf_aim": {"n": 1, "cw": 162, "ch": 269, "ax": 60.0, "fy": 269.0, "bh": 269.0}, "ps_carry": {"n": 1, "cw": 163, "ch": 259, "ax": 75.5, "fy": 259.0, "bh": 259.0}, "ps_lead": {"n": 1, "cw": 195, "ch": 270, "ax": 97.0, "fy": 270.0, "bh": 270.0}, "ps_aim": {"n": 1, "cw": 216, "ch": 273, "ax": 58.0, "fy": 273.0, "bh": 273.0}, "pb_carry": {"n": 1, "cw": 145, "ch": 259, "ax": 70.0, "fy": 259.0, "bh": 259.0}, "pb_lead": {"n": 1, "cw": 155, "ch": 270, "ax": 76.5, "fy": 270.0, "bh": 270.0}, "pb_aim": {"n": 1, "cw": 180, "ch": 270, "ax": 111.0, "fy": 270.0, "bh": 270.0}, "rf_stand": {"n": 1, "cw": 122, "ch": 270, "ax": 63.5, "fy": 270.0, "bh": 270.0}, "rf_walk": {"n": 1, "cw": 124, "ch": 270, "ax": 65.0, "fy": 270.0, "bh": 270.0}, "rf_point": {"n": 1, "cw": 128, "ch": 195, "ax": 63.5, "fy": 195.0, "bh": 195.0}, "rs_stand": {"n": 1, "cw": 91, "ch": 270, "ax": 43.0, "fy": 270.0, "bh": 270.0}, "rs_walk": {"n": 1, "cw": 157, "ch": 265, "ax": 78.0, "fy": 265.0, "bh": 265.0}, "rs_point": {"n": 1, "cw": 166, "ch": 194, "ax": 59.5, "fy": 194.0, "bh": 194.0}, "rb_stand": {"n": 1, "cw": 120, "ch": 270, "ax": 57.5, "fy": 270.0, "bh": 270.0}, "rb_walk": {"n": 1, "cw": 122, "ch": 269, "ax": 57.0, "fy": 269.0, "bh": 269.0}, "rb_point": {"n": 1, "cw": 119, "ch": 193, "ax": 59.0, "fy": 193.0, "bh": 193.0}, "pb_stepA": {"n": 1, "cw": 140, "ch": 269, "ax": 71.5, "fy": 268.0, "bh": 268.0}, "pb_stepB": {"n": 1, "cw": 141, "ch": 269, "ax": 72.0, "fy": 268.0, "bh": 268.0}, "pbr_stepA": {"n": 1, "cw": 163, "ch": 258, "ax": 81.0, "fy": 258.0, "bh": 257.0}, "pbr_stepB": {"n": 1, "cw": 164, "ch": 257, "ax": 82.0, "fy": 257.0, "bh": 257.0}, "pbr_stalk": {"n": 1, "cw": 145, "ch": 223, "ax": 72.0, "fy": 223.0, "bh": 223.0}, "ps_stepA": {"n": 1, "cw": 164, "ch": 263, "ax": 81.0, "fy": 263.0, "bh": 263.0}, "ps_stepB": {"n": 1, "cw": 164, "ch": 262, "ax": 81.5, "fy": 262.0, "bh": 262.0}, "ps_stalk": {"n": 1, "cw": 150, "ch": 229, "ax": 71.5, "fy": 229.0, "bh": 229.0}, "pfr_stepA": {"n": 1, "cw": 146, "ch": 263, "ax": 72.5, "fy": 263.0, "bh": 262.0}, "pfr_stepB": {"n": 1, "cw": 147, "ch": 261, "ax": 73.0, "fy": 261.0, "bh": 261.0}, "pfr_stalk": {"n": 1, "cw": 166, "ch": 213, "ax": 83.0, "fy": 213.0, "bh": 213.0}, "pf_stepA": {"n": 1, "cw": 141, "ch": 270, "ax": 70.0, "fy": 270.0, "bh": 270.0}, "pf_stepB": {"n": 1, "cw": 141, "ch": 269, "ax": 69.5, "fy": 269.0, "bh": 269.0}, "pf_stalk": {"n": 1, "cw": 151, "ch": 219, "ax": 75.0, "fy": 218.0, "bh": 218.0}, "ps_cut": {"n": 1, "cw": 228, "ch": 229, "ax": 69.0, "fy": 229.0, "bh": 228.0}, "pb_cut": {"n": 1, "cw": 155, "ch": 264, "ax": 62.0, "fy": 264.0, "bh": 264.0}, "pf_cut": {"n": 1, "cw": 182, "ch": 267, "ax": 97.5, "fy": 267.0, "bh": 267.0}, "p_track": {"n": 1, "cw": 149, "ch": 190, "ax": 74.0, "fy": 190.0, "bh": 190.0}, "p_mate": {"n": 1, "cw": 195, "ch": 211, "ax": 97.0, "fy": 211.0, "bh": 211.0}, "p_hurt": {"n": 1, "cw": 160, "ch": 212, "ax": 80.0, "fy": 212.0, "bh": 212.0}, "pf_stand": {"n": 1, "cw": 126, "ch": 270, "ax": 62.0, "fy": 270.0, "bh": 270.0}, "ps_stand0": {"n": 1, "cw": 147, "ch": 262, "ax": 73.0, "fy": 262.0, "bh": 262.0}, "pb_stalk": {"n": 1, "cw": 140, "ch": 231, "ax": 71.5, "fy": 231.0, "bh": 231.0}, "pw_ps": {"n": 16, "cw": 159, "ch": 279, "ax": 80.9, "fy": 276.0, "bh": 270.0}, "pw_pf": {"n": 18, "cw": 130, "ch": 281, "ax": 80.3, "fy": 273.6, "bh": 270.0}, "pw_pb": {"n": 17, "cw": 135, "ch": 281, "ax": 53.6, "fy": 274.5, "bh": 270.0}, "pw_pbr": {"n": 15, "cw": 164, "ch": 277, "ax": 81.6, "fy": 275.3, "bh": 270.0}, "pw_pfr": {"n": 19, "cw": 146, "ch": 283, "ax": 57.1, "fy": 274.5, "bh": 270.0}});
const PT_AR = ['pt_camp', 'pt_maze', 'pt_steppe', 'pt_gorge'], PT_EXPO = { pt_camp: 0.35, pt_maze: 0.7, pt_steppe: 1, pt_gorge: 0.85 };
// ---- 風：偏西風と突風。突風は草を倒しながら西から渡ってくる波で、かぶさっている間は音が消える ----
const WINDS = { calm: { n: '風の弱い日', str: 0.7, gap: [34, 52], g: 0.8 }, steady: { n: '偏西風の吹く日', str: 1.5, gap: [17, 27], g: 1 }, strong: { n: '強風の日', str: 2.2, gap: [10, 17], g: 1.15 } };
const windPlan = () => { const r = rnd(); return r < 0.22 ? 'calm' : r < 0.74 ? 'steady' : 'strong'; };
const windTell = k => ({ calm: '風は弱い。足音が遠くまで届く', steady: '西からの風。ときどき突風が来る', strong: '強風。突風は多いが、匂いも遠くまで流れる' })[k];
function gustAt(x, y) {
  if (!S || !S.gusts) return 0; const c = Math.cos(S.wind.dir), s = Math.sin(S.wind.dir); let g = 0;
  for (const q of S.gusts) { const u = q.p - ((x - q.x) * c + (y - q.y) * s); if (u > 0 && u < q.w) g = Math.max(g, Math.min(1, u / 6, (q.w - u) / 14)); } return g * (0.55 + 0.45 * (PT_EXPO[S.area] || 1));
}
function ptWind(dt) {
  const W0 = WINDS[G.windDay] || WINDS.steady, ex = PT_EXPO[S.area]; S.wind.dir = (G.windDay === 'calm' ? 0.5 * Math.sin(S.t * 0.013 + G.day) : 0.12) + Math.sin(S.t * 0.021 + G.day) * 0.3;
  S.gustT = (S.gustT ?? 9) - dt; if (S.gustT <= 0) { S.gustT = W0.gap[0] + rnd() * (W0.gap[1] - W0.gap[0]); S.gusts.push({ x: S.h.x, y: S.h.y, p: -95, w: 60 + rnd() * 55, v: 13 }); }
  for (const q of S.gusts) q.p += q.v * dt; S.gusts = S.gusts.filter(q => q.p < 260 + q.w);
  const g = S.gust = gustAt(S.h.x, S.h.y); S.wind.str = W0.str * (0.45 + 0.55 * ex) + g * 1.6 * W0.g; whWind(Math.min(1, 0.05 + 0.1 * W0.str * ex + g * 0.6));
  if (g > 0.5 && !S.inG) { S.inG = true; if (!G.gustTip) { G.gustTip = true; toast('<b>突風だ！ この間は足音も枝の音も消える。</b><br>進むなら今。やんだら止まる', 4); } } else if (g < 0.15 && S.inG) S.inG = false;
}
const ptMask = () => 1 - 0.86 * Math.min(1, S.gust || 0);
// ---- トゲ灌木：こぐと切れて血が出る。マチェーテで切った道はずっと残る ----
const cutsOf = a => { G.cut = G.cut || {}; return G.cut[a] || (G.cut[a] = []); };
function ptApplyCuts() { for (const [x, y] of cutsOf(S ? S.area : homeArea())) for (const b of WD.bushes.filter(b => b.thorn && Math.hypot(b.x - x, b.y - y) < 3.3)) WD.cutThorn(b); }
const thornAhead = () => { const h = S.h; for (const d of [1.6, 2.6, 0.6]) { const b = WD.thornAt(h.x + Math.cos(h.face) * d, h.y + Math.sin(h.face) * d, 0.5); if (b) return b; } return null; };
function ptCut() {
  const b = thornAhead(); if (!b || S.cutT > 0) return; const h = S.h, dull = G.edge < 15; h.tx = null; h.face = Math.atan2(b.y - h.y, b.x - h.x); S.cutT = 0.8; whSnd('chop', { vol: 0.8 }); passMinutes(dull ? 7 : 3); hunterNoise((dull ? 46 : 38) * ptMask(), 'walk'); G.edge = Math.max(0, G.edge - 3.5);
  let ber = 0; for (const o of WD.bushes.filter(o => o.thorn && Math.hypot(o.x - b.x, o.y - b.y) < 3.3)) { if (o.spr !== 'cala_c' && rnd() < 0.3) ber++; WD.cutThorn(o); } cutsOf(S.area).push([+b.x.toFixed(1), +b.y.toFixed(1)]); if (ber) G.meat.cala = Math.min(20, (G.meat.cala || 0) + ber); G.cutN = (G.cutN || 0) + 1;
  if (!G.cutTip) { G.cutTip = true; toast('枝を払った。<b>切った所はこの先ずっと通れる</b>。見通しも開き、獣も通るようになる', 4); } else if (dull && !S.dullT) { S.dullT = 1; toast('マチェーテの刃が鈍っている。キャンプで研ぐまで時間がかかる', 2.6); } else if (ber) toast(`カラファテの実を${ber}つ摘んだ`, 1.6);
}
function ptThorn(dt) {
  const h = S.h, b = WD.thornAt(h.x, h.y); S.inThorn = !!b; if (S.bleed > 0) { h.hp -= S.bleed * 0.0035 * dt; S.bleed = Math.max(0, S.bleed - 0.25 * dt); S.dripT = (S.dripT || 0) - dt; if (S.bleed > 20 && S.dripT <= 0) { S.dripT = 5; S.scent.push({ x: h.x, y: h.y, age: 0, j: rnd() * TAU, blood: true }); } }
  if (!b || !h.moving) return; const ch = G.chaps > 0 ? 0.3 : 1, q = (S.gait === 'walk' ? 8 : 3.6) * ch * dt; S.bleed = Math.min(100, (S.bleed || 0) + q); G.chaps = Math.max(0, G.chaps - 0.9 * dt); S.snapT = (S.snapT || 0) - dt;
  if (S.snapT <= 0) { S.snapT = 0.9 + rnd() * 0.6; hunterNoise((S.gait === 'walk' ? 30 : 15) * ptMask(), 'walk'); whSnd('rustle', { vol: 0.5 }); }
  if (!S.thornMsg) { S.thornMsg = 1; toast(G.chaps > 0 ? 'トゲがチャップスを引っかく。<b>枝の折れる音</b>が響く' : '<b>トゲが脚に刺さる。</b>チャップスが破れたままだ', 2.6); } if (S.bleed > 30 && !S.bleedMsg) { S.bleedMsg = 1; toast('<b>血がにじんできた。</b>止まって手当てをする', 2.4); }
}
function ptHeal() { if (!(G.inv.band > 0)) { toast('包帯がない。じっとしていれば、少しずつ止まる', 2.2); return; } G.inv.band--; S.bleed = 0; S.bleedMsg = 0; S.h.tx = null; S.hurtT = 1.8; passMinutes(4); whSnd('page', { vol: 0.5 }); toast(`包帯を巻いた（残り${G.inv.band}）`, 1.8); }
// ---- 足もとと体：氷河水の沢は体温を奪う ----
function ptSpeed(ang) {
  const h = S.h, t = terrain(h.x, h.y); let k = 1.06; if (S.inThorn) k *= 0.5; if (t === 'ptwat') k *= 0.42; else if (t === 'ptcob') k *= 0.86; const g = S.gust || 0; if (g > 0.2) { const c = Math.cos(ang - S.wind.dir); k *= c < -0.3 ? 1 - 0.28 * g : c > 0.3 ? 1 + 0.08 * g : 1; } if (tStage(h.temp) >= 3) k *= 0.75; return k;
}
function ptHazard() {
  const h = S.h, t = terrain(h.x, h.y); if (t === 'ptwat') { h.wet = Math.min(100, h.wet + 9); h.temp -= 0.045; h.hp -= 0.12; whSnd('step_mud', { vol: 0.5 }); if (!S.watMsg) { S.watMsg = 1; toast('<b>氷河の水だ。脚の感覚が消えていく。</b>石の続く浅瀬なら濡れずに渡れる', 3); } if (S.gait === 'walk' && rnd() < 0.05 * (h.carry ? 1.8 : 1)) { h.hp -= 6; h.wet = 100; h.temp -= 0.4; whSnd('thud', { vol: 0.8 }); toast('<b>流れに足を取られた！</b>', 1.8); } } else if (t !== 'ptcob') S.watMsg = 0;
}
function ptBody(dt) {
  const h = S.h, gm = dt * 0.9, hr = S.min / 60, air = 7 + 5 * Math.sin(Math.max(0, Math.min(1, (hr - 7) / 9)) * Math.PI) - (hr > 18 ? 4 : 0); S.air = air;
  const loss = (0.0035 * Math.max(0, 16 - air) + 0.006 * S.wind.str * (G.inv.poncho ? 0.45 : 1)) * (1 + 2.4 * h.wet / 100) * 0.42 * (G.buff === 'warm' ? 0.7 : 1); let gain = h.moving ? 0.03 : 0.01; if (Math.hypot(h.x - HUT.x, h.y - HUT.y) < 22) gain += 0.06;
  h.temp = Math.max(33, Math.min(37, h.temp + (gain - loss) * gm)); if (terrain(h.x, h.y) !== 'ptwat') h.wet = Math.max(0, h.wet - (0.09 + 0.06 * S.wind.str) * dt); const st = tStage(h.temp); if (st > (S.tSt || 0) && st < 4) toast(['', '体が冷えてきた。歩くか、マテ茶を飲む', '<b>震えが止まらない。</b>照準がぶれる', '<b>低体温。</b>足が重い'][st], 2.8); S.tSt = st; if (st === 4 && !S.over) forcedRetreat();
}
function ptMate() { if (!S || S.over) return; if (S.tea <= 0) { toast('湯がもうない', 1.6); return; } S.tea--; S.h.tx = null; S.h.temp = Math.min(37, S.h.temp + 1); S.h.hp = Math.min(100, S.h.hp + 7); S.mateT = 2.2; passMinutes(6); whSnd('pot', { vol: 0.4 }); toast(`マテ茶をひと口。体の芯が温まる（残り${S.tea}）`, 2.2); }
// ---- パンペーロとドン・ラモン：道だけを進む。獲物は道まで背負って運び、馬に積む ----
const PA = () => G.party, PTCAP = 12;
function roadInfo(a) { const w = window.makeWorld(a); if (w._road) return w._road; const P = w.PATHS[0], L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return w._road = { P, L, len: L[L.length - 1] }; }
function roadPos(R, s) { s = Math.max(0, Math.min(R.len, s)); let i = 1; while (i < R.L.length - 1 && R.L[i] < s) i++; const k = (s - R.L[i - 1]) / Math.max(0.01, R.L[i] - R.L[i - 1]), a = R.P[i - 1], b = R.P[i]; return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }
function roadNear(R, x, y) { let best = 0, bd = 1e9; for (let i = 1; i < R.P.length; i++) { const a = R.P[i - 1], b = R.P[i], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - a[0] - dx * q, y - a[1] - dy * q); if (d < bd) { bd = d; best = R.L[i - 1] + (R.L[i] - R.L[i - 1]) * q; } } return { s: best, d: bd }; }
const partyLoad = () => PA().loads.reduce((n, l) => n + l.n, 0);
function ptPartyEnter(from) { const P = PA(); if (!P || P.gone) return; const R = roadInfo(S.area); if (P.mode === 'come' && P.area === from) { P.area = S.area; const near = roadNear(R, S.h.x, S.h.y).s; P.s = near < R.len / 2 ? 0 : R.len; P.hold = 5; } }
function ptParty(dt) {
  const P = PA(), h = S.h; if (!P || P.gone) return; P.mv = false; if (P.area !== S.area) return; const R = roadInfo(S.area), pos = roadPos(R, P.s); P.x = pos.x; P.y = pos.y; if (P.hold > 0) { P.hold -= dt; return; }
  let tgt = null, sp = 2.9 * (partyLoad() > 6 ? 0.88 : 1); if (P.spook > 0) { P.spook -= dt; tgt = P.s + (P.sd || -1) * 40; sp = 7; } else if (P.mode === 'come') { const n = roadNear(R, h.x, h.y), d = Math.hypot(P.x - h.x, P.y - h.y); if (d > (h.carry ? 2 : 9)) tgt = n.s; else tgt = null; }
  if (tgt != null && Math.abs(tgt - P.s) > (h.carry ? 1 : 5)) { const st = Math.min(Math.abs(tgt - P.s), sp * dt), sg = Math.sign(tgt - P.s); P.s = Math.max(0, Math.min(R.len, P.s + sg * st)); const q = roadPos(R, P.s); P.x = q.x; P.y = q.y; P.face = q.a + (sg < 0 ? Math.PI : 0); P.mv = true; P.anim = (P.anim || 0) + dt; }
  if (h.carry && h.carry.pack && Math.hypot(P.x - h.x, P.y - h.y) < 4.6 && !(P.spook > 0)) ptLoad();
}
function ptLoad() { const P = PA(), h = S.h, c = h.carry, room = PTCAP - partyLoad(), n = Math.min(room, c.pack); if (n <= 0) { if (!S.fullT) { S.fullT = 1; toast('パンペーロはもう積めない。残りは雪原ではなく明日取りに来よう'.replace('雪原ではなく', ''), 2.4); } return; } const k = MEATK[c.sp] || c.mk; P.loads.push({ k, n, name: c.name }); c.pack -= n; if (c.pack <= 0) h.carry = null; passMinutes(3); whSnd('drop', { vol: 0.7 }); toast(`<b>パンペーロに${n}人前を積んだ</b>（${partyLoad()}/${PTCAP}）。夕方、ドン・ラモンがキャンプへ運ぶ`, 2.8); logEv(`${c.name}の肉${n}人前を馬に積んだ`); }
function ptPartyBtn() { const P = PA(), b = $('bTrap'); b.style.display = P && !P.gone ? '' : 'none'; if (P) { const s = P.mode === 'come' ? '馬を<br>待たせる' : '馬を<br>呼ぶ'; if (b.innerHTML !== s) b.innerHTML = s; } }
function ptWhistle() { const P = PA(); if (!S || S.over || !P || P.gone) return; if (P.mode === 'come') { P.mode = 'wait'; toast('ドン・ラモンが手を上げ、パンペーロを道端に止めた', 2); } else { whSnd('whistle', { vol: 0.6 }); hunterNoise(30 * ptMask(), 'walk'); if (P.area !== S.area) { toast(`返事がない。馬は<b>${window.AREA_NAME[P.area]}</b>で待っている`, 2.6); return; } P.mode = 'come'; toast('口笛に、ひづめの音が応えた。<b>道をたどって来る</b>', 2.2); } ptPartyBtn(); }
function ptSpook(x, y) { const P = PA(); if (!P || P.gone || P.area !== S.area || Math.hypot(P.x - x, P.y - y) > (P.calm ? 16 : 34)) return; const n = roadNear(roadInfo(S.area), x, y); P.sd = P.s >= n.s ? 1 : -1; P.spook = 5; whAt('neigh', P.x, P.y, S.h.x, S.h.y, 200); toast('<b>銃声にパンペーロがおびえて走り出した！</b>', 2.2); }
function ptAsk() {
  const P = PA(), h = S.h; P.pointT = 3; let b = null, bd = 1e9; for (const a of S.animals) { if (a.sp !== 'reddeer' || a.st === 'down') continue; const d = Math.hypot(a.x - h.x, a.y - h.y); if (d < bd) { bd = d; b = a; } } passMinutes(4); if (!b) { toast('「このあたりに鹿はおらん。先へ行こう」', 2.6); return; }
  P.pa = Math.atan2(b.y - P.y, b.x - P.x); const up = -Math.cos(P.pa - S.wind.dir); S.hintA = { a: Math.atan2(b.y - h.y, b.x - h.x), t: 6 }; toast(`「鹿は<b>${dirName(P.pa)}</b>、${bd < 90 ? '近いぞ' : bd < 200 ? 'まだ少しある' : 'ずいぶん遠い'}。${up > 0.35 ? '風下にいる。このまま行ける' : up < -0.35 ? '<b>匂いが流れていく。回り込め</b>' : '横風だ。大きくは回らんでいい'}」`, 4.4);
}
// ---- 鹿の声と鳴きまね ----
const rutOn = () => { const [, m, d] = G.date; return (m === 4 && d <= 30) || m === 3; };
function ptRut(dt) {
  for (const a of S.animals) { if (a.look !== 'rstag' || a.st === 'down' || a.wounded) continue; a.bellT = (a.bellT ?? 8 + rnd() * 40) - dt; if (a.bellT <= 0) { a.bellT = (rutOn() ? 32 : 110) + rnd() * 45; if (a.st === 'feed' && a.alert < 1) { a.bell = 1.6; ripple(a.x, a.y, 46, 'bell', a.sp); } } if (a.bell > 0) a.bell -= dt; }
  if (S.callCD > 0) S.callCD -= dt;
}
function ptCall() {
  if (!S || S.over) return; if (S.callCD > 0) { toast('続けて鳴くと怪しまれる', 1.4); return; } S.callCD = 14; S.calls = (S.calls || 0) + 1; const h = S.h, g = S.gust || 0; h.tx = null; whSnd('bell', { vol: 0.7 }); S.rings.push({ x: h.x, y: h.y, R: 170 * (1 - 0.6 * g), t: 0, k: 'shot' });
  if (!G.callTip) { G.callTip = true; toast('手を筒にして、<b>オスの声をまねた。</b>近くのオスは縄張りを守りに寄ってくる。風上に立つと匂いでばれる', 4.4); }
  let any = false; for (const a of S.animals) { if (a.look !== 'rstag' || a.st !== 'feed' || a.alert >= 1) continue; const d = Math.hypot(a.x - h.x, a.y - h.y); if (d > 170 * (1 - 0.6 * g)) continue; if (rnd() < (rutOn() ? 0.72 : 0.3) - 0.14 * (S.calls - 1)) { any = true; const an = Math.atan2(a.y - h.y, a.x - h.x) + (rnd() - 0.5) * 0.7, r = 16 + rnd() * 14; a.lure = 26; a.tx = Math.max(4, Math.min(W.w - 4, h.x + Math.cos(an) * r)); a.ty = Math.max(4, Math.min(W.h - 4, h.y + Math.sin(an) * r)); a.home = [a.tx, a.ty]; const A = a, S0 = S; setTimeout(() => { if (S === S0 && !S.over && A.st === 'feed') { A.bell = 1.6; ripple(A.x, A.y, 46, 'bell', A.sp); toast('<b>オスが鳴き返した。</b>こちらへ来る', 2.4); } }, 2200); } else if (S.calls > 3 && d < 120) { a.alert = 2; a.threat = { x: h.x, y: h.y }; } }
  if (!any && G.callTip && S.calls > 1) toast('耳を澄ます。……返事はない', 1.8);
}
// ---- 獣：見張りのグアナコ、灌木の中の猪、岩棚への追い込み ----
function ptThink(dt) {
  const h = S.h; for (const a of S.animals) { if (a.st === 'down' || a.fly) continue; const d = Math.hypot(a.x - h.x, a.y - h.y);
    if (a.lure > 0) { a.lure -= dt; if (a.tx != null && a.st === 'feed' && a.alert < 1) { const L = Math.hypot(a.tx - a.x, a.ty - a.y); if (L > 1) { const st = Math.min(L, 1.7 * dt); a.x += (a.tx - a.x) / L * st; a.y += (a.ty - a.y) / L * st; } } }
    if (a.sp === 'pboar' && !a.wounded && a.st === 'feed' && a.alert >= 1.3 && d < 9 && a.chargeCD <= 0 && rnd() < dt * 1.1) { a.st = 'charge'; ripple(a.x, a.y, 16, 'charge', a.sp); toast('<b>灌木を割って、猪が突っ込んでくる！</b>', 1.8); }
    if (a.pocket != null) { const p = WD.POCKETS[a.pocket]; if (!p) a.pocket = null; else if (a.st !== 'flee' && Math.hypot(a.x - p.x, a.y - p.y) < 9) { if (a.corner == null) { a.corner = 16; a.tx = null; if (d < 160) { toast(`<b>${a.name}を岩棚に追い込んだ！</b> 逃げ場を探して立ち止まっている`, 3); logEv(`${a.name}を岩棚の袋小路へ追い込んだ`); G.cornN = (G.cornN || 0) + 1; } } a.corner -= dt; a.alert = 2.3; a.threat = { x: h.x, y: h.y }; if (a.corner <= 0 || d < 11) { a.pocket = null; a.corner = null; a.noPk = 60; a.alert = 3; a.st = 'flee'; a.tx = Math.max(6, p.x - 90); a.ty = Math.max(8, Math.min(W.h - 8, p.y + (h.y > p.y ? -1 : 1) * 60)); toast(`${a.name}が岩棚から飛び出した！`, 1.8); } } }
    if (a.noPk > 0) a.noPk -= dt;
    if (a.st === 'feed' && a.tx == null && a.alert < 1 && a.wait < 0.2 && a.sp !== 'quail' && rnd() < dt * 0.6) { const C = cutsOf(S.area); if (C.length) { const c = C[Math.floor(rnd() * C.length)]; if (Math.hypot(c[0] - a.x, c[1] - a.y) < 90) { a.tx = c[0]; a.ty = c[1]; a.home = [c[0], c[1]]; a.wait = 5; } } } }
}
function ptFlee(a) { if (a.sp !== 'reddeer' || a.noPk > 0 || !WD.POCKETS.length) return; const th = a.threat || S.h, away = Math.atan2(a.y - th.y, a.x - th.x); let b = -1, bs = 1e9; WD.POCKETS.forEach((p, i) => { const d = Math.hypot(p.x - a.x, p.y - a.y), q = angDiff(Math.atan2(p.y - a.y, p.x - a.x), away); if (d < 190 && q < 1.05 && d * (1 + q) < bs) { bs = d * (1 + q); b = i; } }); if (b < 0) return; const p = WD.POCKETS[b]; a.pocket = b; a.corner = null; a.tx = p.x + 3; a.ty = p.y; }
function ptAlarm(a) { let n = 0; for (const o of S.animals) if (o !== a && o.st !== 'down' && !o.fly && SP[o.sp].cls === 'big' && Math.hypot(o.x - a.x, o.y - a.y) < 125) { o.alert += o.sp === 'guanaco' ? 1.1 : 1.7; o.threat = a.threat; n++; } if (!G.guanTip) { G.guanTip = true; toast('<b>グアナコに見つかった。甲高い声が草原に響く。</b><br>見張りの声で、鹿も一斉に身構える', 4); } }
// 弾の先にグアナコがいると当たることがある
function ptStray(px, py, hit) { const h = S.h, L = Math.hypot(px - h.x, py - h.y) || 1, ux = (px - h.x) / L, uy = (py - h.y) / L, far = hit ? L : L + 45; for (const o of S.animals) { if (o.sp !== 'guanaco' || o.st === 'down') continue; const u = (o.x - h.x) * ux + (o.y - h.y) * uy, v = Math.abs(-(o.x - h.x) * uy + (o.y - h.y) * ux); if (u > 0 && u < far && v < 0.9 && losClear(h.x, h.y, o.x, o.y, false)) return o; } return null; }
const guanLine = a => S.animals.some(o => o.sp === 'guanaco' && o.st !== 'down' && (() => { const h = S.h, L = Math.hypot(a.x - h.x, a.y - h.y) || 1, ux = (a.x - h.x) / L, uy = (a.y - h.y) / L, u = (o.x - h.x) * ux + (o.y - h.y) * uy, v = Math.abs(-(o.x - h.x) * uy + (o.y - h.y) * ux); return u > 0 && u < L + 45 && v < 2.2; })());
function ptGuanaco(o) {
  o.st = 'down'; S.over = true; if (stick) stickEnd(); closeMap(); logEv('流れ弾でグアナコを死なせた。遠征は終わった'); G.guan = (G.guan || 0) + 1;
  card('assets/pt/card_steppe.jpg', 'グアナコに当たった', '倒れたのは、群れの見張りだった。撃ってはならない獣だ。<br>ドン・ラモンは何も言わず、パンペーロの手綱を引いて来た道を戻っていく。<br><b>この遠征は、ここで終わり。</b>獲物も置いていく。', [['キャンプへ戻る', () => { closeCard(); S.h.carry = null; S.bag = {}; S.bounty = 0; G.depots = []; G.cave = null; G.caveCarry = null; G.bagKeep = null; Object.assign(PA(), { loads: [], area: 'pt_camp', s: 0, mode: 'come' }); S.over = false; S.failed = true; enterBase(); }]]);
}
// ---- 獲物：道まで背負って運ぶ ----
function ptDown(a) {
  const m = a.sp === 'pboar' ? 45 : 50, all = PORTION[a.sp]; card('', `${a.name}を分ける`, `${a.pts ? `<b>枝角${a.pts}本</b>の立派なオス。` : ''}${all}人前。現地で解体し、<b>3人前ずつ背負って道まで運ぶ</b>。残りは帆布に包んで置いていく。<br>道でパンペーロに積めば、軽くなってすぐ戻れる。`, [[`解体して背負う（${m}分）`, () => { closeCard(); mtDress(a, m); S.bounty += BOUNTY[a.sp] || 0; if (a.pts) { (G.harv || (G.harv = [])).unshift({ date: dStr(G), name: a.name, kg: a.kg, pts: a.pts, how: a.corner != null ? '岩棚に追い込んで' : a.lureN ? '鳴きまねで寄せて' : '忍び寄って' }); G.harv = G.harv.slice(0, 40); } addDepot(a.x + 1.5, a.y - 0.5, all - 3, a); a.pack = 3; carryUp(a, true, m); toast(`3人前を背負った。残り${all - 3}人前は帆布に包んだ。<br><b>道まで出て、馬に積む</b>`, 3.6); }], ['まだ触らない', closeCard]]);
}
// ---- 奥の風よけ：泊まれる ----
const ptTarp = () => { const o = WD.SPOTS.find(o => o.k === 'tarp'); return o && Math.hypot(o.x - S.h.x, o.y - S.h.y) < 6.5 ? o : null; };
function ptTarpIn() { card('assets/pt/base_dusk.jpg', '奥の風よけ', '帆布の陰で火をおこし、夜を明かす。セーブされ、明日の朝はここから出られる。<br>買い物はキャンプでしかできない。馬に積んだ肉も、キャンプに戻ってから分ける。', [['泊まる', () => { closeCard(); const o = ptTarp(), h = S.h; if (!o) return; G.cave = { area: S.area, x: o.x - 3, y: o.y + 2 }; if (h.carry) { const q = {}; for (const f of KEEPC) if (h.carry[f] !== undefined) q[f] = h.carry[f]; G.caveCarry = q; h.carry = null; } G.bagKeep = S.bag; S.bag = {}; h.x = G.cave.x; h.y = G.cave.y; enterBase(); }], ['まだ歩く', closeCard]]); }
function ptHutBtn(atHut) {
  const b = $('bHut'); if (atHut) { b.dataset.k = ''; return; } const P = PA(), k = ptTarp() ? 'tarp' : (S.bleed || 0) > 28 ? 'heal' : thornAhead() ? 'cut' : P && !P.gone && P.area === S.area && Math.hypot(P.x - S.h.x, P.y - S.h.y) < 5 && !(P.pointT > 0) ? 'ask' : ''; b.classList.toggle('show', !!k); b.dataset.k = k; if (k) b.textContent = { tarp: '風よけに泊まる', heal: `手当てする（包帯${G.inv.band}）`, cut: '切り開く', ask: 'ドン・ラモンに聞く' }[k];
}
function ptBtn(k) { if (k === 'tarp') ptTarpIn(); else if (k === 'heal') ptHeal(); else if (k === 'cut') ptCut(); else if (k === 'ask') ptAsk(); }
// ---- 1日の始まりと更新 ----
function ptNewDay() {
  S.gusts = []; S.gust = 0; S.bleed = 0; S.calls = 0; S.min = 6 * 60 + 5; S.h.temp = 36.7; ptApplyCuts(); const P = PA(); P.spook = 0; P.hold = 0; P.pointT = 0;
  if (G.cave) { S.h.x = G.cave.x; S.h.y = G.cave.y; if (G.caveCarry) { S.h.carry = Object.assign({ st: 'down' }, G.caveCarry); G.caveCarry = null; } const n = roadNear(roadInfo(S.area), S.h.x, S.h.y); P.area = S.area; P.s = n.s; } else { P.area = 'pt_camp'; P.s = 6; } P.mode = 'come'; P.face = -1.5; const q = roadPos(roadInfo(P.area), P.s); P.x = q.x; P.y = q.y; ptPartyBtn(); $('bDog').style.display = ''; $('bDog').innerHTML = '鳴き<br>まね'; $('bDog').classList.remove('on');
}
function ptMorning() { for (const a of S.animals) if (a.look === 'rstag') { a.pts = 8 + 2 * Math.floor(rnd() * 5); a.kg = 130 + a.pts * 5; } }
function ptEnterArea(from) {
  ptApplyCuts(); S.thornMsg = 0; S.watMsg = 0; S.gusts = []; S.gustT = Math.min(S.gustT ?? 6, 8); ptPartyEnter(from); ptPartyBtn(); ptMorning(); G.ptSeen = G.ptSeen || {}; if (G.ptSeen[S.area]) return; G.ptSeen[S.area] = 1;
  const c = { pt_maze: ['card_thorn', 'カラファテの迷路', '背丈ほどのトゲ灌木が壁になっている。こいで通ると、音が出て血もにじむ。<br><b>マチェーテで切り開けば、道はこの先ずっと残る。</b>道なりに行くか、近道を作るか。<br>灌木の中には猪がいる。'], pt_steppe: ['card_steppe', 'コイロンの草原', '隠れる所の少ない、風の草原。<b>草が波のように倒れてくるのが突風だ。</b>波がかぶさっている間に進み、やんだら止まる。<br><b>グアナコは見張り役。</b>見つかると鳴いて、鹿もみな逃げる。撃ってはならない。<br>奥の風よけに泊まれる。'], pt_gorge: ['card_ford', '氷河の河原と岩棚', '水に入ると体温が一気に落ちる。石の続く<b>浅瀬</b>を渡る。<br>東の<b>赤い岩棚は、西だけが開いた袋小路。</b>西側から姿を見せて鹿を東へ追うと、行き止まりで足を止める。'] }[S.area]; if (c) setTimeout(() => { if (S && !S.over) card('assets/pt/' + c[0] + '.jpg', c[1], c[2], [['進む', closeCard]]); }, 500);
}
function ptUpdate(dt) { for (const k of ['cutT', 'hurtT', 'mateT']) if (S[k] > 0) S[k] -= dt; const P = PA(); if (P.pointT > 0) P.pointT -= dt; if (S.hintA && (S.hintA.t -= dt) <= 0) S.hintA = null; ptThorn(dt); ptParty(dt); ptRut(dt); ptThink(dt); }
function ptHud() {
  const P = PA(), g = S.gust || 0, st = tStage(S.h.temp); $('tBar').style.width = Math.max(0, Math.min(100, (S.h.temp - 33) / 4 * 100)) + '%'; $('tBar').style.background = TSTAGE[st][1]; $('tTxt').textContent = `体温 ${S.h.temp.toFixed(1)}℃ ${TSTAGE[st][0]}`;
  const bl = (S.bleed || 0) > 3; $('wBar').style.width = (bl ? S.bleed : S.h.wet) + '%'; $('wBar').style.background = bl ? '#d8503a' : ''; $('wTxt').textContent = bl ? `出血 ${Math.round(S.bleed)}%` : S.h.wet > 2 ? `濡れ ${Math.round(S.h.wet)}%` : '乾いている';
  const near = S.gusts.find(q => { const u = q.p - ((S.h.x - q.x) * Math.cos(S.wind.dir) + (S.h.y - q.y) * Math.sin(S.wind.dir)); return u < 0 && u > -80; });
  $('wxTxt').innerHTML = `${g > 0.35 ? '<b style="color:#ffd76a">突風：音が消えている</b>' : near ? '<b>西から突風が来る…</b>' : WINDS[G.windDay].n}<br>刃 ${Math.round(G.edge)}%・チャップス ${Math.round(G.chaps)}%<br>${P.gone ? '' : `馬 ${P.area !== S.area ? window.AREA_NAME[P.area] + 'で待機' : P.mode === 'come' ? 'ついて来る' : '待機中'}・荷 ${partyLoad()}/${PTCAP}`}`; $('bTea').textContent = `マテ茶 ${S.tea}`;
}
// ---- 描画 ----
function ptGrass(c, g) { const im = SPR[WD.mn ? g.spr : 'coiron']; if (!im || !im.width) return; const w = gustAt(g.x, g.y), sw = 0.1 * Math.sin(S.t * 2.1 + g.x * 0.35 + g.y * 0.2) * (0.4 + S.wind.str * 0.3) + w * (0.75 + 0.16 * Math.sin(S.t * 13 + g.x)), k = g.r * 1.75 / im.width, cs = Math.cos(S.wind.dir), sn = Math.sin(S.wind.dir); c.save(); c.translate(g.x + cs * sw * 0.5, g.y + sn * sw * 0.5); c.rotate(S.wind.dir); c.scale(1 + sw * 0.42, 1 - w * 0.2); c.rotate(g.rot); c.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); c.restore(); }
function ptDrawGround(c, inV) {
  for (const [x, y] of cutsOf(S.area)) if (inV(x, y, 3)) spr(c, 'cala_cut', x, y, 3.6, (x * 7 + y) % 6.28); for (const d of G.depots || []) if (d.area === S.area && inV(d.x, d.y, 3)) spr(c, 'g_roll', d.x, d.y, 2, 0.4);
  // 突風の通り道は、草の波が明るく光る
  const cs = Math.cos(S.wind.dir), sn = Math.sin(S.wind.dir); for (const q of S.gusts) { c.save(); c.translate(q.x, q.y); c.rotate(S.wind.dir); const g = c.createLinearGradient(q.p - q.w, 0, q.p, 0); g.addColorStop(0, 'rgba(255,240,196,0)'); g.addColorStop(0.7, 'rgba(255,240,196,.10)'); g.addColorStop(0.95, 'rgba(255,244,206,.30)'); g.addColorStop(1, 'rgba(255,244,206,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(q.p - q.w, -300); for (let v = -300; v <= 300; v += 12) c.lineTo(q.p + 2.2 * Math.sin(v * 0.11 + S.t * 2) + 1.4 * Math.sin(v * 0.31), v); c.lineTo(q.p - q.w, 300); c.closePath(); c.fill(); c.restore(); }
}
function drawMan(c, name, x, y, flip, frame) { const m = HMETA[name], im = SPR[name]; if (!m || !im || !im.width) return; const k = SZ / 300 * 292 / 270, foot = 111 * SZ / 300; c.save(); c.translate(x, y); c.fillStyle = 'rgba(0,0,0,.26)'; c.beginPath(); c.ellipse(0.15, 0.25, 0.8, 0.5, 0, 0, TAU); c.fill(); if (flip) c.scale(-1, 1); c.drawImage(im, (frame || 0) * m.cw, 0, m.cw, m.ch, -m.ax * k, foot - m.fy * k, m.cw * k, m.ch * k); c.restore(); }
function ptDrawParty(c) {
  const P = PA(); if (!P || P.gone || P.area !== S.area || P.x == null) return; const ld = partyLoad() > 0, w = Math.floor((P.anim || 0) * 3.4) % 2 ? 'walkA' : 'walkB', f = P.face ?? -1.5; c.fillStyle = 'rgba(0,0,0,.24)'; c.beginPath(); c.ellipse(P.x + 0.3, P.y + 0.4, 1.5, 1.2, 0, 0, TAU); c.fill();
  spr(c, 'horse_' + (P.spook > 4 ? 'spook' : P.mv ? (ld ? 'l' : '') + w : ld ? 'lstand' : Math.sin(S.t * 0.2) > 0 ? 'graze' : 'stand'), P.x, P.y, 2.5 * SZ, f + Math.PI / 2);
  const rf = P.pointT > 0 ? P.pa : f, d = hDir(rf), fam = d === 'U' ? 'rb' : d === 'D' ? 'rf' : 'rs', sx = P.x + Math.cos(f + 1.35) * 2.3, sy = P.y + Math.sin(f + 1.35) * 1.9; drawMan(c, fam + (P.pointT > 0 ? '_point' : P.mv && Math.floor((P.anim || 0) * 3.4) % 2 ? '_walk' : '_stand'), sx, sy, d === 'L'); if (P.pointT > 0) ptArrow(c, sx, sy, P.pa, 2.6, 'rgba(232,96,40,.95)');
}
function ptArrow(c, x, y, a, r, col) { c.save(); c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0.9, 0); c.lineTo(-0.45, -0.65); c.lineTo(-0.1, 0); c.lineTo(-0.45, 0.65); c.closePath(); c.fill(); c.restore(); }
function ptDrawAir(c, z, ox, oy) {
  const g = S.gust || 0; if (S.hintA) ptArrow(c, S.h.x, S.h.y, S.hintA.a, 3.2 + 0.3 * Math.sin(S.t * 5), 'rgba(232,96,40,.9)');
  // 風の筋：いつも少し流れ、突風の波の中では砂と草の切れ端が走る
  if (!S.wisps) S.wisps = Array.from({ length: 70 }, () => ({ x: rnd(), y: rnd(), l: 0.5 + rnd(), ph: rnd() * TAU })); const a = S.wind.dir, cs = Math.cos(a), sn = Math.sin(a), vw = VW / z, vh = VH / z, x0 = S.cam.x - vw / 2, y0 = S.cam.y - vh / 2; c.lineCap = 'round';
  S.wisps.forEach((w, i) => { const x = x0 + w.x * vw, y = y0 + w.y * vh, q = gustAt(x, y), sp = (i < 14 ? 4 + S.wind.str * 2 : 0) + q * 17; w.x += (cs * sp / vw + Math.sin(S.t * 3 + w.ph) * 0.0006) / 60 * 1.0; w.y += (sn * sp / vh) / 60 + Math.cos(S.t * 2.3 + w.ph) * 0.0003; if (w.x > 1.05) { w.x = -0.05; w.y = rnd(); } if (w.x < -0.06) w.x = 1.05; if (w.y > 1.05) w.y = -0.04; if (w.y < -0.05) w.y = 1.04; const al = i < 14 ? 0.16 + q * 0.4 : q * 0.62; if (al < 0.03) return; const L = (0.9 + q * 3.4) * w.l; c.strokeStyle = i % 4 ? `rgba(255,248,224,${al})` : `rgba(150,112,58,${al})`; c.lineWidth = i % 4 ? 0.07 : 0.11; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - cs * L * 0.5 + sn * 0.25, y - sn * L * 0.5 - cs * 0.25, x - cs * L, y - sn * L); c.stroke(); });
  if (isMN()) return;
  const lab = (t, x, y) => { c.font = `600 ${13 / z}px sans-serif`; c.textAlign = 'center'; c.strokeStyle = 'rgba(30,20,10,.85)'; c.lineWidth = 3 / z; c.strokeText(t, x, y); c.fillStyle = '#ffe2a6'; c.fillText(t, x, y); }; for (const o of WD.SPOTS) if (Math.hypot(o.x - S.h.x, o.y - S.h.y) < 60) lab(o.name, o.x, o.y - 7); for (const d of G.depots || []) if (d.area === S.area) lab(`包んだ肉 ${d.n}人前`, d.x, d.y - 1.7); const P = PA(); if (!P.gone && P.area === S.area && P.x != null && Math.hypot(P.x - S.h.x, P.y - S.h.y) < 40 && Math.hypot(P.x - S.h.x, P.y - S.h.y) > 6) lab('パンペーロ', P.x, P.y - 3.4);
  const st = tStage(S.h.temp); if (st >= 2 || S.bleed > 45) { c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0); const q = c.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.max(VW, VH) * 0.75), col = S.bleed > 45 ? '150,20,10' : '210,232,255'; q.addColorStop(0, `rgba(${col},0)`); q.addColorStop(1, `rgba(${col},.35)`); c.fillStyle = q; c.fillRect(0, 0, VW, VH); c.restore(); }
}
function ptMapMarks(g, k) {
  g.strokeStyle = 'rgba(120,70,30,.85)'; g.lineWidth = 2.2; g.beginPath(); WD.PATHS[0].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.fillStyle = 'rgba(70,92,52,.85)'; for (const b of WD.bushes) if (b.thorn) { g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); } g.fillStyle = '#ffd35a'; for (const [x, y] of cutsOf(S.area)) { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
  const tx = (t, x, y, col) => { g.fillStyle = col; g.font = `600 ${12 / k}px sans-serif`; g.textAlign = 'center'; g.strokeStyle = 'rgba(255,255,255,.88)'; g.lineWidth = 3 / k; g.strokeText(t, x, y); g.fillText(t, x, y); }; for (const p of WD.POCKETS) tx('袋小路', p.x - 4, p.y, '#8c2f1d'); for (const o of WD.SPOTS) tx('風よけ', o.x, o.y + 12, '#1d4d8c'); for (const d of G.depots || []) if (d.area === S.area) tx('包んだ肉', d.x, d.y, '#8c3a1d'); const P = PA(); if (P.area === S.area && P.x != null) tx('馬', P.x, P.y, '#5a2a10'); $('mapCap').textContent = '茶色の線は馬の通れる道。黄色い点は切り開いた所。濃い緑はトゲ灌木';
}
const dir8 = f => { const i = Math.round(((f + TAU * 2) % TAU) / (Math.PI / 4)) % 8; return [['ps', 0], ['pfr', 0], ['pf', 0], ['pfr', 1], ['ps', 1], ['pbr', 1], ['pb', 0], ['pbr', 0]][i]; };
const dir4 = f => { const d = hDir(f); return d === 'U' ? ['pb', 0] : d === 'D' ? ['pf', 0] : ['ps', d === 'L' ? 1 : 0]; };
function ptPose() {
  const h = S.h, four = dir4(h.face), D8 = HMETA.pw_pbr && HMETA.pw_pfr, e = D8 ? dir8(h.face) : four; let [f, flip] = four, n, frame = 0;
  if (S.mateT > 0) return { name: 'p_mate', frame: 0, flip: false }; if (S.hurtT > 0) return { name: 'p_hurt', frame: 0, flip: false };
  if (S.cutT > 0) n = f + '_cut'; else if (h.carry) n = f + '_carry'; else if (S.aim && S.aim.a) n = f + '_aim'; else if (h.read > 0) return { name: 'p_track', frame: 0, flip: !!flip }; else if (S.bino) n = f + '_aim'; else if (S.prone || S.gait === 'stalk') { [f, flip] = dir8(h.face); n = f + '_stalk'; } else { [f, flip] = e; n = 'pw_' + f; frame = h.moving ? Math.floor(h.anim * (HMETA[n].n > 20 ? 17 : 13)) % HMETA[n].n : 0; }
  return { name: n, frame, flip: !!flip };
}
// ---- 夜のキャンプ：仕事は2つまで ----
const CHORE = [['edge', 'マチェーテを研ぐ', () => `刃 ${Math.round(G.edge)}%。鈍ると切り開くのに倍かかる`, () => { G.edge = 100; }], ['chaps', 'チャップスを繕う', () => `いま ${Math.round(G.chaps)}%。破れるとトゲがそのまま刺さる`, () => { G.chaps = 100; }], ['gun', '銃を手入れする', () => '砂ぼこりを拭き取る。怠ると明日の照準がぶれる', () => { G.gunCare = true; }], ['horse', 'パンペーロにブラシをかける', () => '落ち着いて、明日は銃声におびえにくい', () => { PA().calm = true; }]];
function ptChoreTab() { const D = G.chores || (G.chores = []); return `<img class="jimg" src="assets/pt/card_camp.jpg" alt=""><p class="note">明日の風を尋ねると、ドン・ラモンは指をなめて空にかざした。「${windTell(G.windNext || (G.windNext = windPlan()))}」</p><p>火の番をしながら、<b>今夜できる仕事は2つまで</b>（残り${2 - D.length}）</p>${CHORE.map(([k, n, t]) => `<div class="row2"><div style="flex:1"><b>${n}</b><span>${t()}</span></div><button class="btn on" data-a="chore" data-k="${k}" ${D.includes(k) || D.length >= 2 ? 'disabled' : ''}>${D.includes(k) ? '済んだ' : 'する'}</button></div>`).join('')}`; }
function ptNight() {
  const msg = []; for (const d of [...(G.depots || [])]) if (G.day > d.day && rnd() < 0.35) { const e = Math.min(d.n, 1 + Math.floor(rnd() * 3)); d.n -= e; msg.push(`${window.AREA_NAME[d.area]}に置いた肉が、キツネに${e}人前食われた。`); if (d.n <= 0) G.depots.splice(G.depots.indexOf(d), 1); }
  G.gunReady = !!G.gunCare; G.gunCare = false; G.windDay = G.windNext || windPlan(); G.windNext = null; if (!(G.chores || []).includes('horse')) PA().calm = false; G.chores = []; return msg.join('') + windTell(G.windDay) + '。' + (G.gunReady ? '' : '<br>銃に砂がかんでいる。照準がぶれる。');
}
const ptSleepHp = () => G.cave ? 30 : 42;
function ptDeliver(msg) { const P = PA(); if (!P.loads.length) return; if (G.cave) { const l = P.loads[0]; l.n--; G.meat[l.k] = (G.meat[l.k] || 0) + 1; if (l.n <= 0) P.loads.shift(); msg.push('今夜のぶんに、パンペーロの荷から肉を1人前おろした'); return; } const by = {}; for (const l of P.loads) { G.meat[l.k] = (G.meat[l.k] || 0) + l.n; by[l.name] = (by[l.name] || 0) + l.n; } msg.push(`ドン・ラモンがパンペーロの荷を下ろした。${Object.entries(by).map(([k, n]) => `${k}${n}人前`).join('、')}`); logEv(`馬で${partyLoad()}人前を運んだ`); P.loads = []; }
function ptSleepTab(gunRow) { return `<p class="note">明日の風：${windTell(G.windNext || (G.windNext = windPlan()))}</p>${G.cave ? '' : gunRow}<p>効果音</p><div class="row"><button class="btn ${WHS.on ? 'on' : ''}" data-a="snd" data-k="on">あり</button><button class="btn ${WHS.on ? '' : 'on'}" data-a="snd" data-k="off">なし</button></div>${(G.chores || []).length < 2 ? `<p class="fine">夜の仕事があと${2 - (G.chores || []).length}つできる（「支度」）。</p>` : ''}<button class="btn on wide" data-a="sleep">寝る（翌朝へ）</button>${G.cave ? '' : '<button class="btn wide" data-a="rest">次の秋まで休む（→4月3日）</button>'}<button class="btn wide" data-a="title">タイトルへ</button>`; }
function ptJournal() { let o = `<p class="note">切り開いた所 ${G.cutN || 0}か所・岩棚に追い込んだ ${G.cornN || 0}回</p>`; if ((G.harv || []).length) { const b = Math.max(...G.harv.map(r => r.pts)); o += `<div class="nb mt"><h4>アカシカの枝角</h4>${G.harv.slice(0, 8).map(r => `<p class="tl"><b>${r.pts}本</b>　${r.kg}kg${r.pts === b ? '　★一番' : ''}<br><small>${esc(r.date)}・${esc(r.how)}</small></p>`).join('')}</div>`; } o += '<div class="nb mt">'; if (!G.log.length) o += '<p>まだ何も書いていない。</p>'; for (const e of G.log) o += `<h4>${esc(e.date)}</h4><ul>${e.ev.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`; return o + '</div>'; }
function ptBaseClick(a, k) { if (a !== 'chore') return; const D = G.chores || (G.chores = []); if (D.length >= 2 || D.includes(k)) return; const c = CHORE.find(x => x[0] === k); c[3](); D.push(k); whSnd(k === 'edge' ? 'knife' : 'page', { vol: 0.6 }); logEv(c[1].replace(/る$/, 'た').replace('研ぐ', '研いだ').replace('繕う', '繕った').replace('手入れした', '手入れした')); save(); baseTab('dry'); }
// ---- データ ----
const SHOP_PT = [['rifle', 'ライフル弾', 300, 5, '5発', '150mまで。アカシカとイノシシに', 'pt/g_rifle'], ['band', '止血包帯', 400, 2, '2巻', 'トゲの傷の出血を止める', 'pt/g_belt'], ['poncho', 'ウールのポンチョ', 9000, 1, '1枚', '風で体温が下がりにくくなる', 'pt/g_poncho'], ['slug', 'スラッグ弾', 250, 5, '5発', '散弾銃の大物用。60mまで', 'pt/g_belt'], ['small', '細粒散弾', 50, 10, '10発', 'ウズラとノウサギ用。35mまで', 'pt/g_belt'], ['large', '大粒散弾', 80, 10, '10発', '40mまで', 'pt/g_belt'], ['air', '空気銃弾', 10, 50, '50発', '音が小さい。30mまで', 'pt/g_belt']];
const MEATN_PT = { reddeer: '鹿肉', pboar: '猪肉', phare: 'ウサギ肉', quail: 'ウズラ肉', cala: 'カラファテの実' };
const DISH_PT = { reddeer: [['pt/f_asado', 'アカシカのアサード', 'warm', 42], ['pt/f_guiso', 'アカシカと芋の煮込み', 'focus', 34]], pboar: [['pt/f_choripan', '猪のチョリパン', 'warm', 38]], phare: [['pt/f_liebre', 'ノウサギの煮込み', 'quiet', 26]], quail: [['pt/f_escabeche', 'ウズラのエスカベチェ', 'focus', 22]], cala: [['pt/f_dulce', 'カラファテのジャムと焼き菓子', 'quiet', 12]] };
const POPDEF_PT = { pt_camp: { phare: 3, quail: 2, guanaco: 2 }, pt_maze: { pboar: 4, reddeer: 4, phare: 3, quail: 2 }, pt_steppe: { guanaco: 7, reddeer: 8, phare: 2, quail: 1 }, pt_gorge: { reddeer: 7, pboar: 2, phare: 1, quail: 2, guanaco: 2 } };
const DEX_PT = [['reddeer', 'アカシカ', 'pt/rstag_graze', 'ヨーロッパから持ち込まれ、増えすぎた大きな鹿。駆除の対象で、1頭4,000円の報奨金が出る。秋の初め、オスは低くうなる声で縄張りを知らせる。'], ['pboar', 'イノシシ', 'pt/pboar_stand', '持ち込まれた猪の子孫。トゲ灌木の中に潜み、近づきすぎると飛び出してくる。1頭3,000円の報奨金。'], ['guanaco', 'グアナコ', 'pt/guanaco_stand', 'ラクダの仲間。群れに見張りを立て、危険を見ると甲高く鳴く。撃ってはならない。長押しでスケッチができる。'], ['phare', 'ノウサギ', 'pt/phare_stand', 'ヨーロッパノウサギ。草の株の陰に伏せ、足元から飛び出す。'], ['quail', 'カンムリウズラ', 'pt/quail_ground', '頭の黒い冠羽が目印。灌木のそばを走り、驚くと一斉に飛ぶ。']];
function newGamePT() {
  G = { v: 2, cart: 'pt', date: [2027, 4, 3], day: 1, money: 18000, inv: { rifle: 10, slug: 5, small: 10, large: 0, air: 0, band: 3, poncho: 0 }, meat: { reddeer: 0, pboar: 0, phare: 0, quail: 0, cala: 0 }, hp: 100, buff: null, meal: null, mode: 'gun', gun: 'rifle', ammo: 'rifle', traps: [], pop: [], log: [], dex: {}, sketch: {}, today: null, stipend: false, atBase: false, nid: 1, gunCare: false, gunReady: true, party: { area: 'pt_camp', s: 6, mode: 'come', loads: [] }, cut: {}, edge: 100, chaps: 100, chores: [], depots: [], harv: [], windDay: 'steady' };
  fillPop(); newToday(); save(); $('title').classList.remove('on'); startDay(); toast(`4月3日、南半球の秋。ドン・ラモンと山へ入る。<br>${windTell(G.windDay)}`, 4);
}
function ptIntro() { card('assets/pt/card_camp.jpg', '風の大地へ', '老ガウチョのドン・ラモンと、荷馬のパンペーロが待っていた。<br><b>突風が草を倒して渡ってくる間だけ、音が消える。</b><br>トゲの迷路を切り開き、風を読み、鹿を岩棚へ追い込む。', [['馬に荷を積む', () => begin('gun', 'pt')], ['やめる', closeCard]]); }

// ==================== モンゴル編：草原の鷹匠 ====================
const MN_AR = ['mn_camp', 'mn_steppe', 'mn_larch', 'mn_ridge'], MNA = {"mh_stand": [66.7, 212.0], "mh_walkA": [66.8, 211.5], "mh_walkB": [66.7, 212.0], "mh_graze": [67.2, 230.6], "mh_runA": [66.7, 206.1], "mh_runB": [65.3, 207.1], "mh_rear": [89.3, 198.5], "mh_load": [66.7, 211.5], "mh_pack": [61.1, -38.0], "mr_legs": [94.6, 35.6], "mr_rein": [73.4, 124.7], "mr_fist": [73.4, 165.7], "mr_cast": [73.9, 155.3], "mr_bowL": [154.3, 180.7], "mr_bowR": [74.6, 174.4], "mr_nock": [102.1, 167.1], "mr_call": [72.9, 165.6], "mf_walkA": [73.9, 74.2], "mf_walkB": [81.8, 73.7], "mf_carry": [83.0, 71.2], "mf_stand": [73.9, 61.7], "mf_stalk": [86.5, 102.2], "mf_track": [76.0, 112.6], "mf_kneel": [105.5, 190.5], "mf_prone": [160.6, 187.6], "me_glide": [177.5, 95], "me_up": [95.0, 95], "me_down": [112.0, 95], "me_dive": [39.5, 95], "me_claw": [79.5, 95], "me_hold": [106.0, 95], "me_sit": [38.5, 95], "me_hood": [36.0, 95]};
Object.assign(PT_EXPO, { mn_camp: 0.55, mn_steppe: 1, mn_larch: 0.35, mn_ridge: 1 });
const nrm = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const clampW = (x, y, m = 5) => [Math.max(m, Math.min(W.w - m, x)), Math.max(m, Math.min(W.h - m, y))];
const mnLoad = () => (G.hload || []).reduce((n, l) => n + l.n, 0), MNCAP = 14, MNFUR = { wolf: 8000, mfox: 5000 };
const eaUp = () => !!(S && S.ea && ['scout', 'attack', 'harry', 'hold', 'back'].includes(S.ea.st));
function mnWeapon() { G.gun = S && S.ride ? 'bow' : 'long'; G.ammo = GUNS[G.gun].ammo[0]; }
function mnBtns() {
  const H = S.ho, E = S.ea, b = $('bTrap'), d = $('bDog'); if (!H || !E) return; const near = H.area === S.area && Math.hypot(H.x - S.h.x, H.y - S.h.y) < 5.5;
  const t = S.ride ? '馬を<br>降りる' : near ? '馬に<br>乗る' : '馬を<br>呼ぶ', e = E.st === 'fist' || E.st === 'saddle' ? 'サルヒ<br>放つ' : 'サルヒ<br>呼ぶ'; if (b.innerHTML !== t) b.innerHTML = t; if (d.innerHTML !== e) d.innerHTML = e; d.classList.toggle('on', eaUp());
  const g = S.ride ? (S.gal ? '駆け足' : '速足') : S.gait === 'walk' ? '歩く' : '忍び'; if ($('bGait').textContent !== g) $('bGait').textContent = g; $('bGait').classList.toggle('on', S.ride ? !!S.gal : S.gait === 'stalk');
}
// ---- 馬：速さと向きに慣性がある。駆け足は脚を使う ----
function mnGait() { S.gal = !S.gal; const H = S.ho; if (S.gal && H.blown) { S.gal = false; toast('ボルドは息が上がっている。脚が戻るまで駆けられない', 2); } else toast(S.gal ? '<b>駆け足</b>：オオカミを振り切れる速さ。脚は25秒ほどで尽きる' : '速足：脚を休めながら進む', 2); mnBtns(); }
function mnWant(ang, pw, dt, maxL) { S.want = { ang, pw, maxL: maxL || 0 }; }
function mnHorse(dt) {
  const H = S.ho, h = S.h; if (!H) return; const w = S.want; S.want = null; const mx = G.buff === 'horse' ? 130 : 100;
  if (H.rear > 0) H.rear -= dt; H.fear = Math.max(0, H.fear - (G.calm ? 3.4 : 2.1) * dt);
  if (S.ride) {
    const t = terrain(h.x, h.y); let vm = 0; if (w && !(H.rear > 0)) { vm = S.gal ? 13.5 * (0.5 + 0.5 * w.pw) : Math.max(1.8, 6.8 * w.pw); vm *= 1 - 0.011 * mnLoad(); if (t === 'mnsc' && !G.inv.shoe) vm *= S.gal ? 0.72 : 0.86; if (WD.inBush(h.x, h.y)) vm *= 0.65; if (G.snow === 2) vm *= 0.92; if (w.maxL) vm = Math.min(vm, Math.sqrt(12 * w.maxL) + 0.5); } else if (S.aim && S.aim.a && !(H.rear > 0)) vm = H.v; // 弓を構えている間は、そのままの脚で進む
    H.v += Math.max(-9 * dt, Math.min((S.gal ? 7 : 5) * dt, vm - H.v)); if (H.v < 0.15) H.v = 0;
    if (w) { const dA = nrm(w.ang - h.face), rate = (H.v > 9 ? 1.75 : H.v > 4 ? 2.7 : 4.2) * (H.fear > 70 ? 0.75 : 1) * dt; h.face = nrm(h.face + Math.max(-rate, Math.min(rate, dA))); if (Math.abs(dA) > 1.6 && H.v > 7) H.v -= 8 * dt; }
    if (H.v > 0) {
      const st = H.v * dt, close = w && w.maxL && w.maxL < 2.6, a = close ? w.ang : h.face; let nx = h.x + Math.cos(a) * (close ? Math.min(st, w.maxL) : st), ny = h.y + Math.sin(a) * (close ? Math.min(st, w.maxL) : st);
      if (!solidAt(nx, ny)) { h.x = nx; h.y = ny; } else { let ok = false; for (const o of [0.5, -0.5, 1, -1, 1.5, -1.5]) { const qx = h.x + Math.cos(a + o) * st, qy = h.y + Math.sin(a + o) * st; if (!solidAt(qx, qy)) { h.x = qx; h.y = qy; ok = true; h.face = nrm(h.face + o * dt * 3); break; } }
        if (H.v > 9 && !(S.bumpT > 0)) { S.bumpT = 2; h.hp -= 5; H.fear = Math.min(100, H.fear + 14); whSnd('thud', { vol: 0.8 }); toast('<b>岩や幹をかすめた！</b> 林と岩場では速足に落とす', 2); } H.v *= ok ? 0.97 : 0.2; if (!ok && h.tx != null) { h.tx = null; toast('岩か幹に阻まれた。少し横をタップ', 1.6); } }
      S.walked += st; h.moving = H.v > 0.5; h.stepT -= dt; if (h.stepT <= 0) { const g = H.v > 9; h.stepT = g ? 0.4 : H.v > 3 ? 0.42 : 0.7; hunterNoise((g ? 66 : H.v > 3 ? 36 : 20) * TERR[t].noise * ptMask() * (G.snow === 2 ? 0.7 : 1), 'walk'); whSnd('hoof', { vol: g ? 0.5 : 0.28, rate: g ? 1.15 : 0.95 }); S.hoofN = (S.hoofN || 0) + 1; if (S.hoofN % 2 === 0) { S.hoof.push([h.x - Math.cos(h.face) * 2, h.y - Math.sin(h.face) * 2, h.face]); if (S.hoof.length > 260) S.hoof.shift(); } }
    }
    if (S.bumpT > 0) S.bumpT -= dt; H.x = h.x; H.y = h.y; H.face = h.face; H.area = S.area;
    if (H.v > 9) H.st -= 4 * (1 + 0.025 * mnLoad()) * (G.hoofOk ? 0.85 : 1) * dt; else H.st += (H.v > 3 ? 1.4 : 5) * dt; if (H.st <= 0 && !H.blown) { H.blown = true; S.gal = false; toast('<b>ボルドの脚が尽きた。</b>速足に落として休ませる', 2.6); } H.st = Math.max(0, Math.min(mx, H.st)); if (H.blown && H.st > 28) H.blown = false;
    if (H.fear >= 92 && !(H.rear > 0) && !(S.rearCD > 0)) { H.rear = 1.2; H.v = 0; S.rearCD = 7; whSnd('neigh', { vol: 0.7 }); if (rnd() < (G.calm ? 0.2 : 0.42)) mnThrow(); else toast('<b>ボルドが棒立ちになった！</b> 手綱を引いてこらえた', 2); }
  } else if (H.area === S.area) {
    H.st = Math.min(mx, H.st + 6 * dt); const d = Math.hypot(H.x - h.x, H.y - h.y); let sp = 0, a = H.face;
    if (H.mode === 'flee') { H.ft -= dt; sp = 11; a = H.fa; if (H.ft <= 0) { H.mode = 'wait'; H.fear = 30; } } else if (H.fear > 85) { H.mode = 'flee'; H.ft = 6; H.fa = Math.atan2(H.y - S.fy0 || 0, H.x - S.fx0 || 1); whAt('neigh', H.x, H.y, h.x, h.y, 240); toast('<b>ボルドがおびえて逃げた！</b>「馬を呼ぶ」で口笛を吹く', 2.6); if (S.ea.st === 'saddle') mnPerch('驚いてサルヒが飛び立った'); }
    else if (H.mode === 'come') { if (d < 3.6) { H.mode = 'wait'; toast('ボルドが来た', 1.2); } else { sp = Math.min(9, 2 + d); a = Math.atan2(h.y - H.y, h.x - H.x); } }
    H.v += Math.max(-12 * dt, Math.min(8 * dt, sp - H.v)); if (sp || H.v > 0.4) { H.face = nrm(H.face + Math.max(-4 * dt, Math.min(4 * dt, nrm(a - H.face)))); const st = H.v * dt; for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { const [qx, qy] = clampW(H.x + Math.cos(H.face + o) * st, H.y + Math.sin(H.face + o) * st, 3); if (!solidAt(qx, qy)) { H.x = qx; H.y = qy; break; } } } else H.v = 0;
  }
  H.anim += dt * (H.v > 9 ? 1.25 : H.v * 0.42 + (H.v > 0.4 ? 0.5 : 0));
}
function mnThrow() { const h = S.h, H = S.ho; S.aim = null; S.ride = false; S.gal = false; h.tx = null; h.hp -= 12; S.hurtT = 1.3; S.flash = 0.2; for (const o of [1.5, -1.5, 3, 0]) { const x = h.x + Math.cos(h.face + o) * 2.6, y = h.y + Math.sin(h.face + o) * 2.6; if (!solidAt(x, y)) { h.x = x; h.y = y; break; } } H.mode = 'flee'; H.ft = 4; H.fa = H.face; if (S.ea.st === 'fist') mnPerch(''); whSnd('thud', { vol: 1 }); mnWeapon(); mnBtns(); toast('<b>振り落とされた！</b> ボルドが走っていく。口笛で呼び戻す', 3); logEv('ボルドから振り落とされた'); }
function mnHorseBtn() {
  const H = S.ho, h = S.h, E = S.ea; if (!S || S.over || !H || S.hurtT > 0) return;
  if (S.ride) {
    if (H.v > 4.5) { toast('速すぎる。止まってから降りる', 1.6); return; } let ok = false; for (const o of [-Math.PI / 2, Math.PI / 2, Math.PI, 2.3, -2.3]) { const x = h.x + Math.cos(h.face + o) * 2.7, y = h.y + Math.sin(h.face + o) * 2.7; if (!solidAt(x, y)) { h.x = x; h.y = y; ok = true; break; } } if (!ok) { toast('ここでは降りられない', 1.4); return; }
    S.ride = false; S.aim = null; S.gal = false; H.v = 0; H.mode = 'wait'; h.tx = null; S.hurtT = 0.5; if (E.st === 'fist') E.st = 'saddle'; S.gait = 'walk'; setBino(false); mnWeapon(); if (!G.offTip) { G.offTip = true; toast('降りた。<b>長銃で遠くを正確に狙える。</b><br>伏せるとさらに安定する。オオカミは、降りた時を狙ってくる', 4); }
  } else if (H.area !== S.area) toast(`返事がない。ボルドは<b>${window.AREA_NAME[H.area]}</b>にいる`, 2.4);
  else if (Math.hypot(H.x - h.x, H.y - h.y) < 5.5) { if (S.prone) setProne(false); setBino(false); S.ride = true; S.aim = null; S.gait = 'walk'; h.x = H.x; h.y = H.y; h.face = H.face; H.mode = 'rid'; h.tx = null; S.hurtT = 0.8; if (E.st === 'saddle') E.st = 'fist'; mnWeapon(); whSnd('rustle', { vol: 0.5 }); }
  else { whSnd('whistle', { vol: 0.6 }); hunterNoise(40 * ptMask(), 'walk'); H.mode = 'come'; H.fear = Math.min(H.fear, 60); toast('口笛を吹いた。ひづめの音が近づいてくる', 1.8); }
  mnBtns(); showTool();
}
// ---- サルヒ：索敵・攻撃・帰還。腕にいる間は弓を引けない ----
const EADIR = () => S.ride || S.ho.area !== S.area || Math.hypot(S.ho.x - S.h.x, S.ho.y - S.h.y) > 40 ? S.h : S.ho;
function mnTrust(n) { const e = G.ea, a = e.trust; e.trust = Math.max(0, Math.min(100, e.trust + n)); if (a < 80 && e.trust >= 80) setTimeout(() => S && toast('<b>サルヒは、もう目を見るだけで分かる。</b>春が来たら、空へ帰す時かもしれない', 4), 2500); }
function mnPerch(msg) { const E = S.ea; E.st = 'perch'; E.pa = S.area; E.v = 0; if (E.x == null) { E.x = S.h.x; E.y = S.h.y; } if (msg) toast(`${msg}。画面端の矢印の方で待っている`, 2.6); }
function mnQuarry(cone = 0.95, R = 135) { const h = S.h; let b = null, bs = 1e9; for (const a of S.animals) { if (a.st === 'down' || a.st === 'held' || !['mfox', 'mhare', 'wolf'].includes(a.sp) || a.gone) continue; const d = Math.hypot(a.x - h.x, a.y - h.y); if (d > R || !(isVisible(a.x, a.y) || a.markT > 0)) continue; const q = angDiff(Math.atan2(a.y - h.y, a.x - h.x), h.face); if (q > cone) continue; const s = d * (1 + q) * (a.sp === 'wolf' ? 1.4 : 1); if (s < bs) { bs = s; b = a; } } return b; }
function mnEagleBtn() {
  const E = S.ea, e = G.ea, h = S.h; if (!S || S.over || !E) return;
  if (E.st === 'fist' || E.st === 'saddle') {
    if (e.en < 22) { toast(`サルヒは疲れている（元気${Math.round(e.en)}%）。もう少し休ませる`, 2); return; } if (S.min / 60 > DUSK()[2]) { toast('暗くなると、サルヒは飛ばない', 1.8); return; } const from = E.st === 'saddle' ? S.ho : h; if (E.st === 'saddle' && Math.hypot(from.x - h.x, from.y - h.y) > 9) { toast('サルヒは鞍の上にいる。馬のそばで放つ', 1.8); return; }
    E.x = from.x; E.y = from.y; E.face = h.face; E.alt = 0.1; E.v = 6; E.t = 0; S.castT = 0.7; E.ow = 0; whSnd('eagle', { vol: 0.5 }); const q = mnQuarry(); G.castN = (G.castN || 0) + 1;
    if (q) mnSend(q); else { E.st = 'scout'; const [cx2, cy2] = clampW(h.x + Math.cos(h.face) * 85, h.y + Math.sin(h.face) * 85, 20); E.cx = cx2; E.cy = cy2; toast(G.castTip ? 'サルヒが舞い上がった' : '<b>サルヒが舞い上がった。真下の様子も見える。</b><br>地面をタップすると、そこへ向かう。獣をタップすると襲いかかる', G.castTip ? 1.4 : 4.4); G.castTip = true; }
  } else if (E.st === 'perch') { if (E.pa !== S.area) { toast(`サルヒは<b>${window.AREA_NAME[E.pa]}</b>で待っている`, 2.4); return; } const d = Math.hypot(E.x - h.x, E.y - h.y); whSnd('whistle', { vol: 0.6 }); if (d > 95) { toast(`遠くて聞こえない。サルヒは<b>${dirName(Math.atan2(E.y - h.y, E.x - h.x))}へ${Math.round(d)}m</b>の所にいる`, 2.6); return; } E.st = 'back'; E.t = 0; toast('サルヒが応えた。戻ってくる', 1.6); }
  else { if (E.st === 'hold' && E.tgt && E.tgt.st === 'held') { E.tgt.st = 'feed'; E.tgt.alert = 3; toast('サルヒは獲物を放して戻る', 1.8); } else whSnd('whistle', { vol: 0.5 }); E.st = 'back'; E.t = 0; E.tgt = null; }
  mnBtns();
}
function mnSend(a) { const E = S.ea; E.st = 'attack'; E.tgt = a; E.t = 0; whSnd('eagle', { vol: 0.6 }); toast(`<b>サルヒが${a.name}へ向かう！</b>`, 1.6); }
function mnFlyTo(x, y, sp, dt, turn = 3.2) { const E = S.ea, a = Math.atan2(y - E.y, x - E.x); E.v += Math.max(-10 * dt, Math.min(12 * dt, sp - E.v)); E.face = nrm(E.face + Math.max(-turn * dt, Math.min(turn * dt, nrm(a - E.face)))); E.x += Math.cos(E.face) * E.v * dt; E.y += Math.sin(E.face) * E.v * dt; return Math.hypot(x - E.x, y - E.y); }
function mnEagle(dt) {
  const E = S.ea, e = G.ea, h = S.h; if (!E) return; if (S.castT > 0) S.castT -= dt; E.anim += dt; const wind = G.windDay === 'strong' ? 1.35 : 1;
  if (E.st === 'fist' || E.st === 'saddle') { const o = E.st === 'fist' ? h : S.ho; E.x = o.x; E.y = o.y; E.alt = 0; e.en = Math.min(100, e.en + (G.buff === 'eagle' ? 1.5 : 0.8) * dt); return; }
  if (E.st === 'perch') { E.alt = 0; e.en = Math.min(100, e.en + 0.8 * dt); return; }
  E.t += dt; const D = Math.hypot(E.x - h.x, E.y - h.y); if (E.st !== 'hold') e.en -= 1.05 * wind * dt; const up = E.st === 'scout' || E.st === 'back' ? 1 : 0.4; E.alt += (up - E.alt) * Math.min(1, dt * 1.6);
  if (e.en <= 0) { e.en = 0; if (E.tgt && E.tgt.st === 'held') E.tgt.st = 'feed'; mnPerch('サルヒは疲れて、岩に降りた'); logEv('サルヒが疲れて降りた。迎えに行った'); return; }
  if (E.st === 'scout') {
    const a = Math.atan2(E.y - E.cy, E.x - E.cx) + 0.55, far = Math.hypot(E.x - E.cx, E.y - E.cy) > 60; far ? mnFlyTo(E.cx, E.cy, 19, dt, 2.4) : mnFlyTo(E.cx + Math.cos(a) * 24, E.cy + Math.sin(a) * 24, 12, dt, 2.2);
    E.mt = (E.mt || 0) - dt; if (E.mt <= 0) { E.mt = 0.4; for (const o of S.animals) if (o.st !== 'down' && o.sp !== 'marmot' && Math.hypot(o.x - E.x, o.y - E.y) < 42) { if (!(o.markT > 0)) { E.n = (E.n || 0) + 1; if (E.n <= 6) mnTrust(0.15); if (o.sp === 'wolf' && !(S.wolfMk > 0)) { S.wolfMk = 30; toast(`<b>サルヒがオオカミを見つけた。</b>${dirName(Math.atan2(o.y - h.y, o.x - h.x))}へ${Math.round(Math.hypot(o.x - h.x, o.y - h.y))}m`, 2.6); } } o.markT = 26; } }
    if (e.en < 14) { E.st = 'back'; E.t = 0; toast('サルヒが疲れてきた。腕に戻る', 1.8); }
  } else if (E.st === 'attack') {
    const a = E.tgt; if (!a || !S.animals.includes(a) || a.st === 'down' || E.t > 15) { E.st = 'back'; E.t = 0; E.tgt = null; return; } const d0 = Math.hypot(a.x - E.x, a.y - E.y); if (d0 < 34 && a.sp !== 'wolf' && a.st !== 'flee' && rnd() < dt * 0.8) { a.alert = 3; a.threat = { x: E.x, y: E.y }; } const d = mnFlyTo(a.x, a.y, d0 < 45 ? 25 : 19, dt, d0 < 12 ? 9 : 4.5); if (d < 1.9) mnStrike(a);
  } else if (E.st === 'harry') { const a = E.tgt; if (!a || a.st === 'down' || E.t > 5.5) { if (a) a.stun = 0; E.st = 'back'; E.t = 0; E.tgt = null; } else { const w = S.t * 3.2; mnFlyTo(a.x + Math.cos(w) * 3.4, a.y + Math.sin(w) * 3.4, 13, dt, 8); } }
  else if (E.st === 'hold') {
    const a = E.tgt; if (!a || a.gone || !S.animals.includes(a)) { E.st = 'back'; E.t = 0; return; } E.x = a.x; E.y = a.y; E.alt = 0; E.v = 0; if (a.st === 'held') { a.x += (rnd() - 0.5) * 0.7 * dt; if (E.t > (e.trust > 45 ? 7 : 12)) { a.byE = true; kill(a); toast(`サルヒが${a.name}を仕留めた。<b>そばへ行って受け取る</b>`, 2.6); } else if (e.trust < 45 && E.t > 6 && rnd() < dt * 0.05) { a.st = 'feed'; a.alert = 3; a.threat = { x: h.x, y: h.y }; E.st = 'back'; E.t = 0; toast(`${a.name}がサルヒの爪を振りほどいた`, 2); } }
  } else if (E.st === 'back') {
    const o = EADIR(), d = mnFlyTo(o.x, o.y, Math.hypot(o.x - E.x, o.y - E.y) < 14 ? 8 : 17, dt, 5), slow = o !== h || !S.ride || (S.ho.v < 9 && !(S.aim && S.aim.a)); E.alt = Math.min(E.alt, d / 26); if (S.ride && d < 12 && !slow && !S.fastT) { S.fastT = 8; toast('速すぎて、サルヒが腕に降りられない。速足に落とす', 2); }
    if (d < 2.6 && slow) { if (S.ride) E.st = 'fist'; else if (o === S.ho) E.st = 'saddle'; else { mnPerch(''); E.x = h.x + 1.6; E.y = h.y; } E.n = 0; whSnd('flush', { vol: 0.3 }); mnBtns(); }
  }
  if (E.st === 'scout' && D > 215) { const k = 200 / D; E.cx = h.x + (E.cx - h.x) * k; E.cy = h.y + (E.cy - h.y) * k; E.x = h.x + (E.x - h.x) * 0.995; E.y = h.y + (E.y - h.y) * 0.995; }
}
function mnStrike(a) {
  const E = S.ea, e = G.ea, tr = e.trust; E.t = 0;
  if (a.sp === 'mfox' || a.sp === 'mhare') { const p = (a.sp === 'mhare' ? 0.34 : 0.14) + tr * 0.0055 + (G.snow === 2 ? 0.12 : 0) - 0.18 * (S.gust || 0); if (rnd() < p) { a.st = 'held'; a.tx = null; a.fly = null; E.st = 'hold'; whAt('yelp', a.x, a.y, S.h.x, S.h.y, 260); toast(`<b>サルヒが${a.name}を押さえた！</b> 急いで駆けつける`, 2.6); logEv(`サルヒが${a.name}を押さえた`); } else { a.alert = 3; a.threat = { x: E.x, y: E.y }; a.st = 'feed'; e.en -= 9; mnTrust(-0.5); toast(`${a.name}が身をひるがえした。もう一度追うか、呼び戻す`, 2.2); if (e.en < 26 || (E.miss = (E.miss || 0) + 1) > 1) { E.st = 'back'; E.miss = 0; } } }
  else if (a.sp === 'wolf') { E.st = 'harry'; a.stun = 5; mnScare(a.alpha ? 55 : 38, 'eagle'); if (rnd() < 0.3 * (1 - tr / 140)) { e.en -= 30; mnTrust(-1.5); E.st = 'back'; a.stun = 0; toast('<b>オオカミの牙がサルヒの羽をかすめた！</b> 羽を散らして戻ってくる', 2.6); S.feathers.push({ x: a.x, y: a.y, rot: 1 }); } else toast('<b>サルヒがオオカミの頭上をかすめ、足を止めた。</b>今のうちに', 2.4); }
  else { E.st = 'harry'; const h = S.h; for (const o of S.animals) if (o.sp === a.sp && o.st !== 'down' && Math.hypot(o.x - a.x, o.y - a.y) < 60) { o.alert = 3; o.threat = { x: o.x + (o.x - h.x), y: o.y + (o.y - h.y) }; o.st = 'feed'; } toast('サルヒが群れの向こうから追い立てる。<b>こちらへ来る！</b>', 2.6); }
}
function mnTake() { const E = S.ea, a = E.tgt; if (!a) return; if (a.st !== 'down') { a.byE = true; kill(a); } S.h.tx = null; passMinutes(5); whSnd('knife', { vol: 0.5 }); mnPick(a, true); E.tgt = null; E.st = S.ride ? 'fist' : 'back'; E.t = 0; G.ea.en = Math.min(100, G.ea.en + 14); mnTrust(4); G.eaN = (G.eaN || 0) + 1; mnBtns(); }
// ---- オオカミの群れ：先頭が正面で引きつけ、残りが横と後ろへ回る ----
function mnPackInit() { const w = S.animals.filter(a => a.sp === 'wolf').sort((p, q) => p.pid - q.pid); w.forEach((a, i) => { a.alpha = i === 0; a.role = ['先頭', '回り込み', '回り込み', '退路封じ', '退路封じ'][i] || '回り込み'; }); S.pks = S.pks || {}; S.pk = S.pks[S.area] || (S.pks[S.area] = { st: 'roam', mor: 100, cd: 25, roll: 5, R: 55 }); }
function mnScare(n, why) { const P = S.pk; if (!P || P.st === 'roam') return; P.mor -= n; if (P.mor > 0) return; P.st = 'roam'; P.cd = 130; P.mor = 100; let any = 0; for (const a of S.animals) if (a.sp === 'wolf' && a.st !== 'down') { a.bite = 0; a.alert = 3; a.threat = { x: S.h.x, y: S.h.y }; a.st = 'feed'; startFlee(a); any++; } G.brk = (G.brk || 0) + 1; if (any) { toast({ shot: '<b>銃声に、群れが散った。</b>', alpha: '<b>先頭が倒れ、群れが崩れた。</b>', eagle: '<b>サルヒの影に、群れが散った。</b>' }[why] || '<b>群れが散った。</b>', 2.6); logEv('オオカミの囲みを崩した'); } }
function mnTempt() { const H = S.ho; let t = S.ride ? 0 : 38; if (S.ride && H.st < 32) t += 30; if (mnLoad()) t += 24; if (S.min / 60 > DUSK()[1]) t += 42; if (H.fear > 50) t += 12; if (S.prone) t += 10; if (S.guts.length) t += 12; if (G.date[1] !== 10) t += 10; return t; }
function mnPack(dt) {
  const P = S.pk, h = S.h, H = S.ho; if (!P) return; const w = S.animals.filter(a => a.sp === 'wolf' && a.st !== 'down' && !a.wounded); P.cd -= dt; if (!w.length) { P.st = 'roam'; return; } let dm = 1e9; for (const a of w) dm = Math.min(dm, Math.hypot(a.x - h.x, a.y - h.y));
  if (dm < 34 && H.area === S.area) for (const a of w) { const d = Math.hypot(a.x - H.x, a.y - H.y); if (d < 34) { H.fear = Math.min(100, H.fear + (34 - d) / 34 * (a.bite ? 8 : 3.4) * (G.calm ? 0.7 : 1) * dt); S.fx0 = a.x; S.fy0 = a.y; } }
  if (P.st === 'roam') { P.roll -= dt; if (P.roll <= 0) { P.roll = 4; if (P.cd <= 0 && dm < 150 && w.length > 1 && !S.over && mnTempt() + rnd() * 44 > 52) mnRing(w); } return; }
  P.t += dt; const al = w.find(a => a.alpha) || w[0], oth = w.filter(a => a !== al), bA = Math.atan2(al.y - h.y, al.x - h.x); P.base = nrm(P.base + Math.max(-0.4 * dt, Math.min(0.4 * dt, nrm(bA - P.base))));
  const hid = !S.ride && (S.prone || WD.inBush(h.x, h.y)), off = oth.length < 3 ? [2.05, hid ? 3.0 : -2.05] : [1.9, -1.9, Math.PI, 2.7]; let set = 0;
  al.sx = h.x + Math.cos(P.base) * (P.R + 6); al.sy = h.y + Math.sin(P.base) * (P.R + 6); oth.forEach((a, i) => { const q = P.base + off[i % off.length] * P.side; a.sx = h.x + Math.cos(q) * P.R; a.sy = h.y + Math.sin(q) * P.R; if (Math.hypot(a.sx - a.x, a.sy - a.y) < 13) set++; });
  P.set = set; if (P.t > 2.5 && set >= Math.min(2, oth.length)) { const R0 = P.R; P.R = Math.max(12, P.R - 3.6 * dt); if (R0 >= 34 && P.R < 34) toast('<b>囲みが閉じていく。</b>馬で間を抜けるか、先頭を撃つ', 2.6); } else if (P.R < 45) P.R += 2 * dt;
  if (P.R < 17) { P.bt -= dt; if (P.bt <= 0 && !w.some(a => a.bite)) { P.bt = 2.6 + rnd() * 1.6; const c = oth.filter(a => !(a.stun > 0)).sort((p, q) => angDiff(Math.atan2(q.y - h.y, q.x - h.x), h.face) - angDiff(Math.atan2(p.y - h.y, p.x - h.x), h.face))[0] || al; if (!(c.stun > 0)) { c.bite = 2.4; ripple(c.x, c.y, 12, 'charge', 'wolf'); } } }
  if (dm > 88) { P.lost += dt; if (P.lost > 3.5) { P.st = 'roam'; P.cd = 80; P.mor = 100; for (const a of w) { a.home = [a.x, a.y]; a.alert = 0; a.tx = null; } toast('<b>群れを振り切った。</b>', 2); logEv('馬の脚でオオカミを振り切った'); mnTrust(0.5); } } else P.lost = 0;
  if (P.t > 110) { P.st = 'roam'; P.cd = 100; toast('オオカミは諦めて離れていった', 2); }
}
function mnRing(w) { const P = S.pk, h = S.h, al = w.find(a => a.alpha) || w[0]; Object.assign(P, { st: 'ring', t: 0, R: 52, bt: 1.5, lost: 0, mor: 100, side: Math.sin(S.wind.dir - Math.atan2(al.y - h.y, al.x - h.x)) > 0 ? 1 : -1, base: Math.atan2(al.y - h.y, al.x - h.x) }); al.howl = 2; al.markT = 8; ripple(al.x, al.y, 60, 'howl', 'wolf'); G.ringN = (G.ringN || 0) + 1; toast(G.ringN < 3 ? `<b>${dirName(P.base)}で短い遠吠え。</b>群れが左右へ回り始めた。<br>囲まれる前に駆け抜けるか、降りて先頭を撃つ` : `<b>${dirName(P.base)}で遠吠え。</b>回り込まれる`, G.ringN < 3 ? 4 : 2.4); logEv('オオカミの群れに囲まれかけた'); if (G.ringN === 1) setTimeout(() => { if (S && !S.over) card('assets/mn/card_wolves.jpg', '囲まれる', `先頭の1頭が正面で足を止め、残りが草の陰を左右へ回っていく。<br><b>駆け足で、狼と狼の間を抜ける。</b><br><b>降りて長銃を撃つ。</b>銃声2発で群れは散る。先頭に当てれば1発で崩れる。<br><b>サルヒを放つ。</b>1頭の足が止まり、群れがひるむ。`, [['手綱を引く', closeCard]]); }, 900); }
function mnWolf(a, dt, pre) {
  if (pre || a.st === 'flee' || a.st === 'rest' || a.wounded || !S.pk) return false; if (a.howl > 0) a.howl -= dt; if (a.stun > 0) { a.stun -= dt; a.tx = null; a.anim += dt; a.face = nrm(a.face + dt * 3); return true; } const P = S.pk, h = S.h; if (P.st === 'roam') { a.alert = Math.min(a.alert, 1.2); if (a.howl > 0) return true; return false; }
  a.st = 'feed'; a.anim += dt; a.alert = 2; const d = Math.hypot(h.x - a.x, h.y - a.y); let tx = a.sx ?? h.x, ty = a.sy ?? h.y, sp; if (a.bite) { a.bite -= dt; tx = h.x; ty = h.y; sp = 12.6; if (d < (S.ride ? 3 : 1.9)) { a.bite = 0; mnBite(a); } if (a.bite <= 0) a.bite = 0; }
  const dx = tx - a.x, dy = ty - a.y, L = Math.hypot(dx, dy) || 1; if (!sp) { const v = S.ride ? S.ho.v : 0; sp = a.howl > 0 ? 0 : L > 16 ? 11 : L > 5 ? Math.min(11, 6 + v * 0.8) : L > 1.2 ? Math.min(11, 2.4 + v) : Math.min(11, v); } a.low = !a.bite && L < 16; let ux = dx / L, uy = dy / L;
  for (const o of S.animals) if (o !== a && o.sp === 'wolf' && o.st !== 'down') { const q = Math.hypot(a.x - o.x, a.y - o.y); if (q < 7 && q > 0.01) { ux += (a.x - o.x) / q * (7 - q) / 7; uy += (a.y - o.y) / q * (7 - q) / 7; } } // 仲間とは離れて動く
  // 囲む側へ回る時は、猟師の近くを突っ切らずに外を回る
  if (!a.bite && d < P.R * 0.8) { ux += (a.x - h.x) / (d || 1) * 1.6; uy += (a.y - h.y) / (d || 1) * 1.6; } const m = Math.hypot(ux, uy) || 1, st = Math.min(sp * dt, L); let an = Math.atan2(uy, ux); for (const o of [0, 0.7, -0.7, 1.4, -1.4]) { const [nx, ny] = clampW(a.x + Math.cos(an + o) * st, a.y + Math.sin(an + o) * st, 3); if (o === 1.4 || !solidAt(nx, ny)) { a.x = nx; a.y = ny; break; } }
  a.mv = sp; a.tx = null; a.face = sp > 3 ? an : Math.atan2(h.y - a.y, h.x - a.x); a.dist += st; if (a.dist > 3) { a.dist = 0; dropPrint(a, false); } a.stepT -= dt; if (a.stepT <= 0 && sp > 3) { a.stepT = 0.7; ripple(a.x, a.y, 5, 'step', 'wolf'); } return true;
}
function mnBite(a) { const h = S.h, H = S.ho; S.flash = 0.22; S.bites = (S.bites || 0) + 1; whSnd('growl', { vol: 0.8 }); if (S.ride) { H.fear = Math.min(100, H.fear + 24); H.st = Math.max(0, H.st - 8); h.hp -= 5; toast('<b>オオカミがボルドの脚に飛びかかった！</b>', 1.8); } else { h.hp -= S.prone ? 19 : 13; toast('<b>オオカミに噛みつかれた！</b> 馬に戻るか、撃って散らす', 2); } S.aim = null; a.stun = 0; }
// ---- マーモット：撃たない見張り役。オオカミが近づくと口笛を吹く ----
const mnSleepy = () => G.date[1] !== 10; // 11月からは冬眠する
function mnMarmot(a, dt, pre) {
  if (pre) return true; const h = S.h, d = Math.hypot(a.x - h.x, a.y - h.y); a.anim += dt; if (a.hid > 0) { let near = d < 24; for (const o of S.animals) if (o.sp === 'wolf' && o.st !== 'down' && Math.hypot(o.x - a.x, o.y - a.y) < 70) near = true; if (!near || a.hid > 4) a.hid -= dt; if (a.hid <= 0) { a.face = rnd() * TAU; a.up = 3; } return true; }
  if (a.up > 0) a.up -= dt; else if (rnd() < dt * 0.12) a.up = 3 + rnd() * 4; let why = d < (S.ride && S.ho.v > 9 ? 32 : S.h.moving ? 17 : 9) || S.shotT > 0 ? 'you' : ''; if (eaUp() && Math.hypot(S.ea.x - a.x, S.ea.y - a.y) < 26) why = 'you';
  let wf = null; for (const o of S.animals) if (o.sp === 'wolf' && o.st !== 'down' && Math.hypot(o.x - a.x, o.y - a.y) < 78) { wf = o; break; }
  if (wf) { if (!(S.whCD > 0) && d < 260) { S.whCD = 28; ripple(a.x, a.y, 34, 'mwh', 'marmot'); for (const o of S.animals) if (o.sp === 'wolf' && o.st !== 'down' && Math.hypot(o.x - wf.x, o.y - wf.y) < 90) o.markT = 14; toast(`<b>マーモットの口笛！</b> オオカミが<b>${dirName(Math.atan2(wf.y - h.y, wf.x - h.x))}</b>にいる`, 3); G.whN = (G.whN || 0) + 1; } a.hid = 14 + rnd() * 6; } else if (why) a.hid = 9 + rnd() * 6; return true;
}
// ---- 射撃：馬上は弓（左右の扇だけ）、降りれば長銃 ----
const mnRel = a => nrm(Math.atan2(a.y - S.h.y, a.x - S.h.x) - S.h.face), mnArc = a => { const r = Math.abs(mnRel(a)); return r > 0.5 && r < 2.65; };
function mnGate(a) {
  if (a.sp === 'marmot') return false; if (S.area === 'mn_camp') { toast('冬営地では弓も銃も使わない。家畜と人がいる', 2); return true; }
  if (a.sp === 'argali' && !a.wounded && (a.look !== 'aram' || G.permit <= 0)) { S.sketch = { a, t: 0 }; S.h.tx = null; toast(a.look === 'aewe' ? 'メスのアルガリは撃てない。見つめてスケッチする…（3秒）' : '許可証はもう使った。見つめてスケッチする…（3秒）', 2); return true; }
  if (S.ride && S.ea.st === 'fist') { toast('<b>サルヒが腕にいる間は、弓を引けない。</b>先に放つ', 2.2); return true; } if (S.ride && !mnArc(a)) { toast('弓は横と斜めにしか引けない。<b>馬の向きを変えて、獣を横に見る</b>', 2.2); return true; } return false;
}
const mnCyc = () => ((S.ho.anim % 1) + 1) % 1; // 駆け足のひと区切り。0.5の時、四つ脚が宙に浮く
function mnBk() { if (S.ride && S.ho.v > 9) return 0.45 + 1.05 * (0.5 + 0.5 * Math.cos(mnCyc() * TAU)); return 0.5 + 1.0 * (0.5 + 0.5 * Math.cos(S.aim.t * (S.ride ? 2.8 : 2.2))); }
function mnHk() { const g = 1 + 0.55 * (S.gust || 0), c = tStage(S.h.temp) >= 2 ? 1.3 : 1; return S.ride ? (1 + S.ho.v * 0.028) * (S.ho.fear > 60 ? 1.3 : 1) * g * c : g * c * (G.gunReady === false ? 1.2 : 1) * (S.prone ? 0.8 : 1); }
function mnShot(a, res) {
  const h = S.h, bow = G.ammo === 'arrow'; if (bow) { S.nockT = 0.6; if (res !== 'miss' && rnd() < 0.7) G.inv.arrow++; } else { S.shotT = 1; mnScare(60, 'shot'); const H = S.ho; if (H.area === S.area && Math.hypot(H.x - h.x, H.y - h.y) < 34) { H.fear = Math.min(100, H.fear + (G.calm ? 14 : 30)); S.fx0 = h.x; S.fy0 = h.y; } }
  if (a.sp === 'wolf' && res !== 'miss') mnScare(a.alpha ? 100 : res === 'kill' ? 52 : 40, a.alpha ? 'alpha' : ''); else if (a.sp === 'wolf' && bow) mnScare(12, '');
  if (a.sp === 'argali' && a.look === 'aram' && res !== 'miss' && G.permit > 0) { G.permit = 0; logEv('アルガリの許可証を使った'); if (res === 'wound') setTimeout(() => S && toast('<b>許可証はこの1頭に使った。</b>血痕を追って、必ず仕留める', 3), 3000); }
}
// ---- 獲物を受け取る・馬に積む ----
function mnPick(a, quiet) {
  const out = () => { const i = S.animals.indexOf(a); if (i >= 0) S.animals.splice(i, 1); a.gone = 1; }, by = a.byE ? 'サルヒが' : ''; if (S.ea.tgt === a && !quiet) { mnTake(); return; }
  if (a.sp === 'mhare') { out(); S.bag.mhare = (S.bag.mhare || 0) + 1; whSnd('drop', { vol: 0.5 }); toast(`${by ? '<b>サルヒに肉をひと切れやった。</b>' : ''}ウサギを鞍に下げた`, 2); logEv(`${by}ウサギを獲った`); return; }
  if (MNFUR[a.sp]) { out(); S.bounty += MNFUR[a.sp]; passMinutes(a.sp === 'wolf' ? 12 : 6); whSnd('knife', { vol: 0.5 }); toast(`${by ? '<b>サルヒに肉をひと切れやった。</b>' : ''}${a.name}の毛皮。冬営地で${yen(MNFUR[a.sp])}になる`, 2.6); logEv(`${by}${a.name}を獲った`); return; }
  const H = S.ho; if (!S.ride && (H.area !== S.area || Math.hypot(H.x - S.h.x, H.y - S.h.y) > 13)) { toast('重くて担げない。<b>馬を呼んで</b>、鞍に積む', 2.4); return; } const n = PORTION[a.sp];
  card('assets/mn/card_ridge.jpg', `${a.name}を分ける`, `${a.horn ? `角の長さは<b>${a.horn}cm</b>。${a.horn >= 125 ? 'めったに見ない見事な老いた雄だ。' : a.horn >= 105 ? '堂々とした雄だ。' : 'まだ若い雄だった。'}<br>` : ''}肉と角をすべて持ち帰る。${n}人前をボルドの鞍に積むと、少し遅くなる。<br>血の匂いは、オオカミを引き寄せる。`, [['解体して積む（45分）', () => { closeCard(); mtDress(a, 45); out(); (G.hload = G.hload || []).push({ k: MEATK[a.sp], n, name: a.name }); if (a.horn) { (G.harv || (G.harv = [])).unshift({ date: dStr(G), y: G.date[0], horn: a.horn, how: S.lastWay || '忍び寄って' }); G.harv = G.harv.slice(0, 30); } toast(`<b>${n}人前を鞍に積んだ。</b>日が暮れる前に冬営地へ`, 2.8); logEv(`${a.name}${a.horn ? `（角${a.horn}cm）` : ''}の肉${n}人前を馬に積んだ`); }], ['まだ触らない', closeCard]]);
}
// ---- 体と天気 ----
function mnBody(dt) {
  const h = S.h, gm = dt * 0.9, hr = S.min / 60, base = { 10: 3, 11: -7, 12: -15, 1: -19, 2: -13 }[G.date[1]] ?? 4, air = base + 6 * Math.sin(Math.max(0, Math.min(1, (hr - 7) / 9)) * Math.PI) - (hr > DUSK()[2] ? 5 : 0); S.air = air;
  const loss = (0.0016 * Math.max(0, 15 - air) + 0.006 * S.wind.str) * 0.42 * (G.inv.mcoat ? 0.55 : 1) * (G.buff === 'warm' ? 0.72 : 1); let gain = h.moving ? (S.ride ? 0.017 : 0.028) : 0.009; if (S.prone) gain = 0.003; if (Math.hypot(h.x - HUT.x, h.y - HUT.y) < 24) gain += 0.07; const o = mnSpot('ger2', 9); if (o) gain += 0.05;
  h.temp = Math.max(33, Math.min(37, h.temp + (gain - loss) * gm)); const st = tStage(h.temp); if (st > (S.tSt || 0) && st < 4) toast(['', '体が冷えてきた。乳茶を飲むか、体を動かす', '<b>震えが止まらない。</b>照準がぶれる', '<b>低体温。</b>すぐにゲルへ戻る'][st], 2.8); S.tSt = st; if (st === 4 && !S.over) forcedRetreat();
}
function mnTea() { if (!S || S.over) return; if (S.tea <= 0) { toast('乳茶はもう空だ', 1.6); return; } S.tea--; S.h.temp = Math.min(37, S.h.temp + 1.1); S.h.hp = Math.min(100, S.h.hp + 8); passMinutes(4); whSnd('pot', { vol: 0.4 }); toast(`塩味の乳茶をひと口。体の芯が温まる（残り${S.tea}）`, 2.2); }
// ---- 場所のボタン ----
const mnSpot = (k, r = 7) => { const o = WD.SPOTS.find(o => o.k === k); return o && Math.hypot(o.x - S.h.x, o.y - S.h.y) < r ? o : null; };
function mnHutBtn(atHut) { const b = $('bHut'), E = S.ea, near = (E.st === 'hold' || (E.tgt && E.tgt.st === 'down')) && Math.hypot(E.x - S.h.x, E.y - S.h.y) < 6.5, k = near ? 'take' : atHut ? 'home' : mnSpot('ger2', 9) ? 'ger2' : mnSpot('ovoo', 9) && !S.ovoo ? 'ovoo' : ''; b.classList.toggle('show', !!k); b.dataset.k = k; if (k) b.textContent = { take: '獲物を受け取る', home: 'ゲルに入る', ger2: 'ゲルに泊めてもらう', ovoo: 'オボーに石を積む' }[k]; }
function mnBtn(k) {
  if (k === 'take') mnTake(); else if (k === 'home') card('assets/mn/base_ger.jpg', 'ゲルに入る', '今日の猟を終えてゲルに入る。夜は料理・補充・支度の時間。ここでセーブされる。', [['入る', () => { closeCard(); enterBase(); }], ['まだ外にいる', closeCard]]);
  else if (k === 'ovoo') { S.ovoo = 1; S.h.tx = null; S.ho.fear = 0; G.ovoN = (G.ovoN || 0) + 1; passMinutes(8); whSnd('thud', { vol: 0.3 }); if (S.pk) S.pk.cd = Math.max(S.pk.cd, 60); S.h.hp = Math.min(100, S.h.hp + 4); toast(`石をひとつ積み、右回りに三度まわった。<b>ボルドの息が静かになった。</b><br>明日の風：${windTell(G.windNext || (G.windNext = windPlan()))}`, 3.6); logEv('オボーに石を積んだ'); }
  else if (k === 'ger2') card('assets/mn/base_ger.jpg', '林のふちのゲル', '冬を越す一家が、熱い乳茶を出してくれた。ここに泊まるとセーブされ、明日の朝はここから出られる。<br>買い物と毛皮の引き取りは、冬営地に戻ってから。', [['泊めてもらう', () => { closeCard(); const o = WD.SPOTS.find(o => o.k === 'ger2'), h = S.h; if (!o) return; G.cave = { area: S.area, x: o.x - 2, y: o.y + 5 }; G.keepB = (G.keepB || 0) + S.bounty; S.bounty = 0; G.bagKeep = S.bag; S.bag = {}; h.x = G.cave.x; h.y = G.cave.y; enterBase(); }], ['まだ進む', closeCard]]);
}
function mnTap(m) {
  const E = S.ea, h = S.h; if (E.st === 'scout' || E.st === 'attack' || (E.st === 'back' && E.t > 0.5 && G.ea.en > 25)) { let b = null, bd = 7; for (const a of S.animals) { if (a.st === 'down' || a.st === 'held' || a.sp === 'marmot' || !(isVisible(a.x, a.y) || a.markT > 0)) continue; const d = Math.hypot(a.x - m.x, a.y - m.y); if (d < bd) { bd = d; b = a; } } if (b) { mnSend(b); return true; } if (E.st === 'scout' && Math.hypot(m.x - h.x, m.y - h.y) > 9) { const L = Math.hypot(m.x - h.x, m.y - h.y), k = Math.min(1, 200 / L), [x, y] = clampW(h.x + (m.x - h.x) * k, h.y + (m.y - h.y) * k, 12); E.cx = x; E.cy = y; S.taps.push({ x: 0, y: 0, t: 9 }); return true; } }
  if (!S.ride && S.ho.area === S.area && Math.hypot(S.ho.x - m.x, S.ho.y - m.y) < 3) { walkTo(S.ho.x + Math.cos(S.ho.face + 1.57) * 2.8, S.ho.y + Math.sin(S.ho.face + 1.57) * 2.8, mnHorseBtn); return true; } return false;
}
// ---- 1日の始まりと更新 ----
function mnNewDay() {
  S.gusts = []; S.gust = 0; S.min = 6 * 60 + (G.date[1] === 10 ? 10 : 40); S.h.temp = 36.8; S.hoof = []; S.pks = {}; S.tea = 3; if (G.cave) { S.h.x = G.cave.x; S.h.y = G.cave.y; } S.ride = true; S.gal = false; S.h.face = -Math.PI / 2;
  S.ho = { area: S.area, x: S.h.x, y: S.h.y, face: -Math.PI / 2, v: 0, st: G.buff === 'horse' ? 130 : 100, fear: 0, mode: 'rid', anim: 0, rear: 0, blown: false }; S.ea = { st: 'fist', x: S.h.x, y: S.h.y, face: 0, alt: 0, v: 0, t: 0, anim: 0, tgt: null }; G.ea.en = Math.min(100, G.ea.en + 60); mnWeapon(); $('bTrap').style.display = $('bDog').style.display = ''; mnBtns();
}
function mnMorning() {
  if (mnSleepy()) S.animals = S.animals.filter(a => a.sp !== 'marmot'); let i = 0; for (const a of S.animals) { if (a.sp === 'marmot') { const b = WD.BUR[i % WD.BUR.length], q = i++ * 2.4; a.home = b.slice(); a.x = b[0] + Math.cos(q) * 3; a.y = b[1] + Math.sin(q) * 3; a.st = 'feed'; a.up = 3; a.hid = 0; } if (a.look === 'aram' && !a.horn) { const p = G.pop.find(p => p.id === a.pid); a.horn = p ? p.horn || (p.horn = Math.round(72 + 62 * rnd() ** 1.5 + (S.area === 'mn_ridge' ? 14 : 0))) : 90; } } mnPackInit();
}
function mnEnterArea(from) {
  const H = S.ho, E = S.ea; S.gusts = []; S.gustT = Math.min(S.gustT ?? 6, 8); S.hoof = []; if (S.ride) { H.area = S.area; H.x = S.h.x; H.y = S.h.y; H.face = S.h.face; H.v = Math.min(H.v, 4); } if (eaUp()) { E.st = S.ride ? 'fist' : 'perch'; E.pa = S.area; E.x = S.h.x; E.y = S.h.y + 2; E.tgt = null; G.ea.en = Math.max(8, G.ea.en - 8); } mnMorning(); mnBtns(); G.mnSeen = G.mnSeen || {}; if (G.mnSeen[S.area]) return; G.mnSeen[S.area] = 1;
  const c = { mn_steppe: ['card_cast', 'ステップ草原', '縦1,200m、横800m。隠れる木は1本もない。<b>サルヒを放つと、真下の様子も見える。</b><br>放っている間、オオカミからは自分の脚で逃げる。<br><b>マーモットが口笛を吹いたら、近くにオオカミがいる。</b>岩の島とオボーが目印。'], mn_larch: ['card_morning', '白樺とカラマツの林', '木立が視線を切り、オオカミの回り込みが見えにくい。林の中で駆け足は危ない。<br>入口のゲルで、泊めてもらえる。'], mn_ridge: ['card_ridge', '岩稜とマーモットの丘', '岩の尾根が東西に何本も走る。馬を尾根の手前に置き、降りて岩の間からのぞく。<br><b>アルガリの雄を獲れるのは、この冬に1頭だけ。</b>双眼鏡で角の長さを見比べて、どの1頭にするか決める。'] }[S.area]; if (c) setTimeout(() => { if (S && !S.over) card('assets/mn/' + c[0] + '.jpg', c[1], c[2], [['進む', closeCard]]); }, 500);
}
function mnUpdate(dt) {
  for (const k of ['hurtT', 'nockT', 'shotT', 'whCD', 'rearCD', 'fastT', 'wolfMk']) if (S[k] > 0) S[k] = Math.max(0, S[k] - dt); for (const a of S.animals) if (a.markT > 0) a.markT -= dt; mnHorse(dt); mnEagle(dt); mnPack(dt); mnBtns();
  for (const a of S.animals) if (a.st === 'flee' && a.sp !== 'mhare') { a.bd = (a.bd || 0) + dt; if (a.bd > 1.1) { a.bd = 0; (S.bent || (S.bent = [])).push([a.x, a.y, a.face, S.t]); if (S.bent.length > 120) S.bent.shift(); } }
}
function mnHud() {
  const H = S.ho, E = S.ea, st = tStage(S.h.temp), mx = G.buff === 'horse' ? 130 : 100; $('tBar').style.width = Math.max(0, Math.min(100, (S.h.temp - 33) / 4 * 100)) + '%'; $('tBar').style.background = TSTAGE[st][1]; $('tTxt').textContent = `体温 ${S.h.temp.toFixed(1)}℃ ${TSTAGE[st][0]}`; $('wBar').style.width = H.st / mx * 100 + '%'; $('wBar').style.background = H.blown ? '#d8503a' : H.st < 32 ? '#e0a03a' : '#8fc06a'; $('wTxt').textContent = `ボルドの脚${H.blown ? ' 息切れ' : H.fear > 55 ? ' おびえている' : ''}`;
  const es = { fist: '腕の上', saddle: '鞍の上', scout: '空から探している', attack: '襲いかかる', harry: '威嚇している', hold: '押さえている', back: '戻ってくる', perch: '降りて待っている' }[E.st], P = S.pk, near = S.gusts.find(q => { const u = q.p - ((S.h.x - q.x) * Math.cos(S.wind.dir) + (S.h.y - q.y) * Math.sin(S.wind.dir)); return u < 0 && u > -80; }); $('wxTxt').innerHTML = `サルヒ ${es}・元気${Math.round(G.ea.en)}%<br>${P && P.st === 'ring' ? `<b style="color:#ff9a7a">オオカミに囲まれる（${Math.round(P.R)}m）</b>` : (S.gust || 0) > 0.35 ? '<b style="color:#ffd76a">突風：音が消えている</b>' : near ? '西から突風が来る…' : WINDS[G.windDay].n + `・${Math.round(S.air ?? 0)}℃`}<br>アルガリ許可証 ${G.permit}枚${mnLoad() ? `・荷 ${mnLoad()}人前` : ''}`; $('bTea').textContent = `乳茶 ${S.tea}`;
}
// ---- 視界とカメラ：サルヒの真下も見える ----
const EAR = () => S.ea.st === 'scout' ? 42 : S.ea.st === 'back' ? 26 : 30;
const mnSky = (x, y) => eaUp() && Math.hypot(x - S.ea.x, y - S.ea.y) < EAR();
function mnFogHole(f) { if (!eaUp()) return; const E = S.ea, R = EAR(), g = f.createRadialGradient(E.x, E.y, 0, E.x, E.y, R); g.addColorStop(0, '#000'); g.addColorStop(0.8, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); f.globalCompositeOperation = 'destination-out'; f.fillStyle = g; f.beginPath(); f.arc(E.x, E.y, R, 0, TAU); f.fill(); f.globalCompositeOperation = 'source-over'; }
function mnCam() {
  const h = S.h, E = S.ea; if (S.bino) { const z = Math.min(VW / 120, VH / 245); return { x: h.x + Math.cos(h.face) * 100, y: h.y + Math.sin(h.face) * 100, z }; } const z0 = baseZoom() * UZ * (S.ride ? (S.ho.v > 9 ? 0.56 : 0.66) : 0.86); let x0 = h.x, x1 = h.x, y0 = h.y, y1 = h.y; const inc = (x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
  if (S.aim && S.aim.a) inc(S.aim.a.x, S.aim.a.y); else { const P = S.pk; if (P && P.st === 'ring' && (P.R < 45 || !eaUp())) { for (const a of S.animals) if (a.sp === 'wolf' && a.st !== 'down' && Math.hypot(a.x - h.x, a.y - h.y) < 46) inc(a.x, a.y); } else if (eaUp()) inc(E.x, E.y); else { let b = null, bd = 62; for (const a of S.animals) { if (a.fly || a.st === 'flee' || a.sp === 'marmot') continue; const d = Math.hypot(a.x - h.x, a.y - h.y); if (d < bd && isVisible(a.x, a.y)) { bd = d; b = a; } } if (b) inc(b.x, b.y); } }
  if (x1 - x0 > 1 || y1 - y0 > 1) { const z = Math.max((eaUp() && !(S.pk && S.pk.st === 'ring' && S.pk.R < 45)) || (S.aim && S.aim.a) ? 3.1 : 4.6, Math.min(z0, VW * 0.8 / (x1 - x0 + 12), VH * 0.52 / (y1 - y0 + 16))); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z }; } const L = S.ride ? 9 + S.ho.v * 1.3 : 7; return { x: h.x + Math.cos(h.face) * L, y: h.y + Math.sin(h.face) * L - 2, z: z0 };
}
// ---- 描画 ----
const KH = 2.35 * SZ / (847 * 0.5), KR = KH * 0.94, KF = 0.0141;
function mnSpr(c, n, x, y, rot, k, ax, ay) { const im = SPR[n], m = MNA[n]; if (!im || !im.width || !m) return; c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(im, -m[0] * k, -m[1] * k, im.width * k, im.height * k); c.restore(); }
function mnHorseSpr() { const H = S.ho; if (H.rear > 0) return 'mh_rear'; if (H.v > 9) { const q = mnCyc(); return q > 0.25 && q < 0.75 ? 'mh_runB' : 'mh_runA'; } if (H.v > 0.4) return Math.floor(H.anim * 1.6) % 2 ? 'mh_walkA' : 'mh_walkB'; return !S.ride && H.fear < 20 && Math.sin(S.t * 0.25) > -0.2 ? 'mh_graze' : 'mh_stand'; }
function mnDrawHorse(c) { const H = S.ho; if (H.area !== S.area) return; const x = H.x, y = H.y, f = H.face; c.save(); c.translate(x + 0.5, y + 0.6); c.rotate(f); c.fillStyle = 'rgba(30,20,8,.26)'; c.beginPath(); c.ellipse(-0.2, 0, 3.1, 1.05, 0, 0, TAU); c.fill(); c.restore(); const gl = H.v > 9 && mnCyc() > 0.25 && mnCyc() < 0.75 ? 1.035 : 1; mnSpr(c, mnHorseSpr(), x, y, f + Math.PI / 2, KH * gl); if (mnLoad()) mnSpr(c, 'mh_pack', x, y, f + Math.PI / 2, KH); if (S.ea.st === 'saddle') { const im = SPR.me_hood, L = 2.0, k = L / im.height; c.save(); c.translate(x + Math.cos(f) * 0.1, y + Math.sin(f) * 0.1); c.rotate(f + Math.PI / 2); c.drawImage(im, -im.width * k / 2, -L / 2, im.width * k, L); c.restore(); } }
function mnUpper() { const E = S.ea; if (S.aim && S.aim.a) return mnRel(S.aim.a) < 0 ? 'mr_bowL' : 'mr_bowR'; if (S.castT > 0) return 'mr_cast'; if (S.nockT > 0) return 'mr_nock'; if (E.st === 'fist') return 'mr_fist'; if (E.st === 'back' && Math.hypot(E.x - S.h.x, E.y - S.h.y) < 38) return 'mr_call'; return 'mr_rein'; }
function mnDrawHunter(c) {
  const h = S.h, f = h.face, r = f + Math.PI / 2; mnDrawHorse(c); if (S.ride) { mnSpr(c, 'mr_legs', h.x, h.y, r, KR); const u = mnUpper(); let q = 0; if (u === 'mr_bowL' || u === 'mr_bowR') { const rel = mnRel(S.aim.a); q = Math.max(-0.85, Math.min(0.85, rel - (u === 'mr_bowL' ? -1 : 1) * Math.PI / 2)); } mnSpr(c, u, h.x, h.y, r + q, KR); return; }
  c.fillStyle = 'rgba(30,20,8,.3)'; c.beginPath(); c.ellipse(h.x + 0.25, h.y + 0.35, 1.05, 0.8, 0, 0, TAU); c.fill(); const aim = S.aim && S.aim.a, n = S.prone ? 'mf_prone' : aim ? 'mf_kneel' : h.read > 0 ? 'mf_track' : S.gait === 'stalk' ? 'mf_stalk' : h.moving ? (Math.floor(h.anim * 4.4) % 2 ? 'mf_walkA' : 'mf_walkB') : 'mf_stand'; mnSpr(c, n, h.x, h.y, r + (n === 'mf_stalk' && h.moving ? 0.07 * Math.sin(h.anim * 8) : 0), KF);
}
function mnDrawAnimal(c, a) {
  if (a.sp !== 'marmot') return false; if (a.hid > 4 || (a.hid > 0 && a.hid < 0.4)) return true; const up = a.up > 0, n = a.hid > 0 ? 'marmot_hole' : up ? 'marmot_up' : 'marmot_stand', x = a.hid > 0 ? a.home[0] : a.x, y = a.hid > 0 ? a.home[1] : a.y; if (!(a.hid > 0)) { c.fillStyle = 'rgba(0,0,0,.24)'; c.beginPath(); c.ellipse(x + 0.2, y + 0.4, 0.6, 0.4, 0, 0, TAU); c.fill(); } spr(c, n, x, y, a.hid > 0 ? 2.2 : 1.75, a.hid > 0 || up ? 0 : a.face + Math.PI / 2); return true;
}
function mnDrawGround(c, inV) {
  for (const [x, y] of WD.BUR) if (inV(x, y, 3)) spr(c, 'mburrow', x, y, 2.9, 0); for (const [x, y, a, t] of S.bent || []) if (inV(x, y, 2)) { c.globalAlpha = Math.max(0.15, 0.8 - (S.t - t) / 200); spr(c, 'mbent', x, y, 2.4, a + Math.PI / 2); } c.globalAlpha = 0.5; for (const [x, y, a] of S.hoof) if (inV(x, y, 2)) spr(c, 'tr_mhorse', x, y, 1.5, a + Math.PI / 2); c.globalAlpha = 1;
  const g0 = S.wind.dir; for (const q of S.gusts) { c.save(); c.translate(q.x, q.y); c.rotate(g0); const g = c.createLinearGradient(q.p - q.w, 0, q.p, 0); g.addColorStop(0, 'rgba(255,240,196,0)'); g.addColorStop(0.7, 'rgba(255,240,196,.10)'); g.addColorStop(0.95, 'rgba(255,246,214,.28)'); g.addColorStop(1, 'rgba(255,244,206,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(q.p - q.w, -300); for (let v = -300; v <= 300; v += 12) c.lineTo(q.p + 2.2 * Math.sin(v * 0.11 + S.t * 2) + 1.4 * Math.sin(v * 0.31), v); c.lineTo(q.p - q.w, 300); c.closePath(); c.fill(); c.restore(); }
  // 騎射の扇：左右の斜めだけ射てる
  if (S.ride && S.ea.st !== 'fist' && (S.aim && S.aim.a || S.pk && S.pk.st === 'ring' || S.animals.some(a => a.sp !== 'marmot' && a.st !== 'down' && Math.hypot(a.x - S.h.x, a.y - S.h.y) < 48 && isVisible(a.x, a.y)))) for (const s of [1, -1]) { const h = S.h, a0 = h.face + s * 0.5, a1 = h.face + s * 2.65, g = c.createRadialGradient(h.x, h.y, 3, h.x, h.y, 45); g.addColorStop(0, 'rgba(255,240,190,.2)'); g.addColorStop(1, 'rgba(255,240,190,.04)'); c.fillStyle = g; c.beginPath(); c.moveTo(h.x, h.y); c.arc(h.x, h.y, 45, a0, a1, s < 0); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,244,210,.4)'; c.lineWidth = 0.14; c.setLineDash([1, 1]); c.stroke(); c.setLineDash([]); }
  if (eaUp() && S.ea.alt > 0.05) { const E = S.ea; c.save(); c.globalAlpha = 0.24; c.translate(E.x + 5 * E.alt, E.y + 7 * E.alt); c.rotate(E.face + Math.PI / 2); const im = silOf('me_glide'), k = 2.5 / 190; if (im) c.drawImage(im, -im.width * k / 2, -95 * k, im.width * k, 190 * k); c.restore(); }
}
function mnEdge(c, z, x, y, col, lab) { const m = 26 / z, hw = VW / 2 / z, hh = VH / 2 / z, dx = x - S.cam.x, dy = y - S.cam.y, T = 215 / z, B = 235 / z; if (Math.abs(dx) < hw - m && dy > -hh + T && dy < hh - B) return false; const k = Math.min((hw - m) / Math.max(1e-6, Math.abs(dx)), dy < 0 ? (hh - T) / Math.max(1e-6, -dy) : (hh - B) / Math.max(1e-6, dy)), ex = S.cam.x + dx * k, ey = S.cam.y + dy * k, a = Math.atan2(dy, dx); c.save(); c.translate(ex, ey); c.rotate(a); c.fillStyle = col; c.strokeStyle = 'rgba(20,14,6,.8)'; c.lineWidth = 1.5 / z; c.beginPath(); c.moveTo(13 / z, 0); c.lineTo(-7 / z, -9 / z); c.lineTo(-3 / z, 0); c.lineTo(-7 / z, 9 / z); c.closePath(); c.fill(); c.stroke(); c.restore(); mnLab(c, z, lab, ex - Math.cos(a) * 24 / z, ey - Math.sin(a) * 18 / z + 4 / z, col); return true; }
function mnLab(c, z, t, x, y, col = '#ffe2a6') { c.font = `600 ${12.5 / z}px sans-serif`; c.textAlign = 'center'; c.strokeStyle = 'rgba(30,20,10,.85)'; c.lineWidth = 3 / z; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }
function mnDrawAir(c, z, ox, oy) {
  ptDrawAir(c, z, ox, oy); const h = S.h, E = S.ea, H = S.ho, dist = (x, y) => Math.round(Math.hypot(x - h.x, y - h.y)) + 'm';
  // 空から見つけた獣は、離れても印が残る
  for (const a of S.animals) if (a.markT > 0 && a.st !== 'down' && !isVisible(a.x, a.y)) { const w = a.sp === 'wolf', col = w ? '#ff9a7a' : '#ffe2a6'; c.globalAlpha = Math.min(1, a.markT / 6); if (!mnEdge(c, z, a.x, a.y, col, `${a.name} ${dist(a.x, a.y)}`)) { c.strokeStyle = col; c.lineWidth = 2 / z; c.save(); c.translate(a.x, a.y); c.rotate(Math.PI / 4); c.strokeRect(-6 / z, -6 / z, 12 / z, 12 / z); c.restore(); mnLab(c, z, a.name, a.x, a.y - 13 / z, col); } c.globalAlpha = 1; }
  // オオカミの囲み：役割と、間合いの輪
  const P = S.pk; if (P && P.st === 'ring') { c.strokeStyle = `rgba(255,120,80,${0.28 + 0.14 * Math.sin(S.t * 5)})`; c.lineWidth = 2 / z; c.setLineDash([8 / z, 7 / z]); c.beginPath(); c.arc(h.x, h.y, P.R, 0, TAU); c.stroke(); c.setLineDash([]); for (const a of S.animals) if (a.sp === 'wolf' && a.st !== 'down' && isVisible(a.x, a.y)) mnLab(c, z, a.alpha ? '先頭' : a.role, a.x, a.y + 26 / z, a.alpha ? '#ffb07a' : '#f4ecd8'); }
  // 角の長さ：双眼鏡か、近くで見た時だけ分かる
  for (const a of S.animals) if (a.look === 'aram' && a.st !== 'down' && a.st !== 'flee' && isVisible(a.x, a.y) && !mnSky(a.x, a.y)) { const d = Math.hypot(a.x - h.x, a.y - h.y), sure = S.bino || d < 45 || (S.aim && S.aim.a === a); if (sure) { a.hornSeen = 1; if (a.horn > (G.hornBest || 0)) G.hornBest = a.horn; } mnLab(c, z, a.hornSeen ? `角 ${a.horn}cm` : '雄', a.x, a.y + SP.argali.len * SZ * 0.55 + 14 / z, a.horn >= 120 && a.hornSeen ? '#ffd35a' : '#f4ecd8'); }
  if (E.st === 'hold') { spr(c, 'me_hold', E.x, E.y, 3, S.t * 0.2); mnEdge(c, z, E.x, E.y, '#ffd35a', `サルヒ ${dist(E.x, E.y)}`); }
  else if (eaUp()) { const v = E.st === 'attack' && Math.hypot(E.tgt.x - E.x, E.tgt.y - E.y) < 26 ? 'me_dive' : E.st === 'harry' || E.v < 9 || E.alt < 0.3 || Math.sin(S.t * 0.9) > 0.55 ? (Math.floor(E.anim * 5) % 2 ? 'me_up' : 'me_down') : 'me_glide', im = SPR[v], k = 2.5 * (1 + 0.5 * E.alt) / 190; if (im && im.width) { c.save(); c.translate(E.x, E.y); c.rotate(E.face + Math.PI / 2); c.shadowColor = 'rgba(255,244,214,.8)'; c.shadowBlur = 6; c.drawImage(im, -im.width * k / 2, -95 * k, im.width * k, 190 * k); c.restore(); } mnEdge(c, z, E.x, E.y, '#ffd35a', `サルヒ ${dist(E.x, E.y)}`); if (E.st === 'scout' && Math.hypot(E.cx - E.x, E.cy - E.y) > 45) { c.strokeStyle = 'rgba(255,211,90,.8)'; c.lineWidth = 2 / z; c.beginPath(); c.arc(E.cx, E.cy, 9 / z, 0, TAU); c.stroke(); } }
  else if (E.st === 'perch' && E.pa === S.area) { spr(c, 'me_sit', E.x, E.y, 2.4, 0); if (Math.hypot(E.x - h.x, E.y - h.y) < 25 || !mnEdge(c, z, E.x, E.y, '#ffd35a', `サルヒ ${dist(E.x, E.y)}`)) mnLab(c, z, 'サルヒ', E.x, E.y - 2.2); }
  if (!S.ride && H.area === S.area && Math.hypot(H.x - h.x, H.y - h.y) > 12) mnEdge(c, z, H.x, H.y, '#d9b07a', `ボルド ${dist(H.x, H.y)}`); for (const o of WD.SPOTS) if (Math.hypot(o.x - h.x, o.y - h.y) < 70) mnLab(c, z, o.name, o.x, o.y - (o.k === 'ovoo' ? 12 : 11));
}
function mnMapMarks(g, k) {
  g.strokeStyle = 'rgba(120,70,30,.85)'; g.lineWidth = 2.4 / k; g.beginPath(); WD.PATHS[0].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); const tx = (t, x, y, col) => { g.fillStyle = col; g.font = `600 ${12 / k}px sans-serif`; g.textAlign = 'center'; g.strokeStyle = 'rgba(255,255,255,.88)'; g.lineWidth = 3 / k; g.strokeText(t, x, y); g.fillText(t, x, y); };
  g.fillStyle = '#7a4a1c'; for (const [x, y] of WD.BUR) { g.beginPath(); g.arc(x, y, 4 / k, 0, TAU); g.fill(); } for (const o of WD.SPOTS) tx(o.name, o.x, o.y, '#1d4d8c'); for (const a of S.animals) if (a.markT > 0 && a.st !== 'down') tx(a.name, a.x, a.y, a.sp === 'wolf' ? '#b02a16' : '#5a3a10'); const H = S.ho, E = S.ea; if (!S.ride && H.area === S.area) tx('ボルド', H.x, H.y, '#5a2a10'); if (E.st === 'perch' && E.pa === S.area) tx('サルヒ', E.x, E.y, '#8a5a00'); $('mapCap').textContent = `${window.AREA_NAME[S.area]}（${W.w}m×${W.h}m）。茶色の点はマーモットの巣穴。サルヒが見つけた獣だけ、しばらく載る`;
}
// ---- 夜のゲル ----
const CHORE_MN = [['ea', 'サルヒに肉をやり、羽を整える', () => `信頼 ${Math.round(G.ea.trust)}。毎晩そばにいるほど、狩りがうまくなる`, () => mnTrust(3)], ['horse', 'ボルドにブラシをかける', () => '落ち着いて、明日は銃声やオオカミにおびえにくい', () => { G.calmN = true; }], ['hoof', 'ボルドのひづめを整える', () => '明日は駆け足で脚が減りにくい', () => { G.hoofN = true; }], ['gun', '長銃を手入れする', () => '霜と砂を拭き取る。怠ると明日の照準がぶれる', () => { G.gunCare = true; }], ['arrow', '矢を作る', () => `白樺の枝と羽根で6本。いま${G.inv.arrow}本`, () => { G.inv.arrow += 6; }]];
function mnChoreTab() { const D = G.chores || (G.chores = []), t = G.ea.trust; return `<img class="jimg" src="assets/mn/base_ger.jpg" alt=""><p class="note">サルヒとの信頼</p><div class="rb"><span>${t < 30 ? 'まだ警戒している' : t < 55 ? '腕に慣れた' : t < 80 ? '目が合う' : '心が通う'}</span><b><i style="width:${t}%;background:${t >= 80 ? '#ffd35a' : '#c98a3a'}"></i></b><em>${Math.round(t)}</em></div><p>ストーブのそばで、<b>今夜できる仕事は2つまで</b>（残り${2 - D.length}）</p>${CHORE_MN.map(([k, n, f]) => `<div class="row2"><div style="flex:1"><b>${n}</b><span>${f()}</span></div><button class="btn on" data-a="chore" data-k="${k}" ${D.includes(k) || D.length >= 2 ? 'disabled' : ''}>${D.includes(k) ? '済んだ' : 'する'}</button></div>`).join('')}`; }
function mnBaseClick(a, k) { if (a === 'rest10') { for (let i = 0; i < 2; i++) repop(1); logEv('十日ほど、家畜の世話をして過ごした'); G.hp = 100; const [, m] = G.date; let n = 9; const lim = Math.round((Date.UTC(m >= 10 ? G.date[0] + 1 : G.date[0], 2, 1) - Date.UTC(G.date[0], G.date[1] - 1, G.date[2])) / 864e5) - 1; n = Math.max(0, Math.min(n, lim)); addDays(G, n); G.day += n; sleep(); return; } if (a !== 'chore') return; const D = G.chores || (G.chores = []); if (D.length >= 2 || D.includes(k)) return; const c = CHORE_MN.find(x => x[0] === k); c[3](); D.push(k); whSnd(k === 'ea' ? 'eagle' : 'page', { vol: 0.5 }); logEv({ ea: 'サルヒの羽を整えた', horse: 'ボルドにブラシをかけた', hoof: 'ボルドのひづめを整えた', gun: '長銃を手入れした', arrow: '矢を6本作った' }[k]); save(); baseTab('dry'); }
function mnNight() { G.calm = !!G.calmN; G.calmN = false; G.hoofOk = !!G.hoofN; G.hoofN = false; G.gunReady = !!G.gunCare; G.gunCare = false; G.windDay = G.windNext || windPlan(); G.windNext = null; G.chores = []; return `${windTell(G.windDay).replace('足音が遠くまで届く', 'ひづめの音が遠くまで届く')}。${G.gunReady ? '' : '<br>長銃に霜がついている。照準がぶれる。'}`; }
function mnDeliver(msg) {
  const E = S.ea; if (E && (E.st === 'perch' || eaUp()) && Math.hypot(E.x - S.h.x, E.y - S.h.y) > 60) { mnTrust(-5); msg.push('置いてきたサルヒは、夜明け前に自分で戻ってきた。少しすねている'); } if (!S.ride && S.ho.area !== S.area) msg.push('ボルドは夜のうちに、自分で帰ってきた');
  if (G.cave) { const l = (G.hload || [])[0]; if (l) { l.n--; G.meat[l.k] = (G.meat[l.k] || 0) + 1; if (l.n <= 0) G.hload.shift(); msg.push('今夜のぶんに、荷から肉を1人前おろした'); } G.meat.milk = (G.meat.milk || 0) + 1; msg.push('一家から、乳と乾燥チーズを分けてもらった'); return; }
  for (const l of G.hload || []) { G.meat[l.k] = (G.meat[l.k] || 0) + l.n; msg.push(`${l.name}の肉${l.n}人前を下ろした。となりのゲルにも分けた`); } G.hload = []; S.bounty += G.keepB || 0; G.keepB = 0;
}
function mnSleepTab() { const m = G.date[1]; return `<p class="note">明日の風：${windTell(G.windNext || (G.windNext = windPlan()))}</p><p class="fine">馬上では弓（矢${G.inv.arrow}本）、降りると長銃（弾${G.inv.ball}発）。どちらも毎日持って出る。</p><p>効果音</p><div class="row"><button class="btn ${WHS.on ? 'on' : ''}" data-a="snd" data-k="on">あり</button><button class="btn ${WHS.on ? '' : 'on'}" data-a="snd" data-k="off">なし</button></div>${(G.chores || []).length < 2 ? `<p class="fine">夜の仕事があと${2 - (G.chores || []).length}つできる（「支度」）。</p>` : ''}<button class="btn on wide" data-a="sleep">寝る（翌朝へ）</button>${G.cave ? '' : `<button class="btn wide" data-a="rest10">十日ほど休む</button><button class="btn wide" data-a="rest">春まで休む（→3月1日）</button>`}<button class="btn wide" data-a="title">タイトルへ</button>`; }
function mnJournal() { const H = G.harv || []; let o = `<p class="note">サルヒの獲物 ${G.eaN || 0}・放した回数 ${G.castN || 0}<br>オオカミの囲みを崩した ${G.brk || 0}回・マーモットに助けられた ${G.whN || 0}回${G.hornBest ? `<br>この目で見た一番長い角 ${G.hornBest}cm` : ''}</p>`; if ((G.freed || []).length) o += `<div class="nb mt"><img class="jimg" src="assets/mn/card_free.jpg" alt=""><h4>空へ帰したサルヒ</h4>${G.freed.map(f => `<p class="tl"><b>${f.y}年の春</b>　ともに獲った獲物 ${f.n}</p>`).join('')}</div>`; if (H.length) { const b = Math.max(...H.map(r => r.horn)); o += `<div class="nb mt"><h4>選んだアルガリ</h4>${H.map(r => `<p class="tl"><b>角 ${r.horn}cm</b>${r.horn === b ? '　★一番' : ''}<br><small>${r.y}年 ${esc(r.date)}</small></p>`).join('')}</div>`; } o += '<div class="nb mt">'; if (!G.log.length) o += '<p>まだ何も書いていない。</p>'; for (const e of G.log) o += `<h4>${esc(e.date)}</h4><ul>${e.ev.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`; return o + '</div>'; }
// ---- 春：サルヒを野生へ帰す ----
function mnSpring() {
  const next = () => { closeCard(); const y = G.date[0]; G.date = [y, 10, 1]; G.permit = 1; G.snow = 0; G.fresh = false; G.cave = null; G.hornBest = 0; for (const p of G.pop) delete p.horn; for (let i = 0; i < 4; i++) repop(1); G.hp = 100; newToday(); save(); setTimeout(() => { startDay(); toast('10月1日。草が黄金色になり、鷲の猟が始まる', 3.4); }, 30); };
  if (G.ea.trust < 80) { card('assets/mn/card_morning.jpg', '春が来た', `雪が解け、鷲の猟は終わった。サルヒとの信頼は${Math.round(G.ea.trust)}。<br>まだ、ともに学ぶことがある。夏のあいだは家畜を追い、秋を待つ。`, [['10月1日へ', next]]); return; }
  card('assets/mn/card_free.jpg', 'サルヒを空へ帰すか', `雪解けの尾根に、あたたかい風が吹いている。<br>ともに狩りをした鷲は、いつか野生へ帰す。それが鷹匠の習わし。サルヒはもう、ひとりで生きていける。`, [['空へ帰す', () => {
    whSnd('eagle', { vol: 0.8 }); (G.freed || (G.freed = [])).push({ y: G.date[0], n: G.eaN || 0 }); logEv('サルヒを空へ帰した'); save(); card('assets/mn/card_free.jpg', '風になった', `足緒を外し、最後の肉を置いた。サルヒは一度だけ振り返り、谷から吹き上がる風に乗った。<br>ともに獲った獲物は${G.eaN || 0}。ふたりで過ごした日々は${G.day}日。<br><b>高く、高く。もう呼ばない。</b>`, [['見送る', () => card('assets/mn/card_morning.jpg', '次の秋', '夏の終わり、崖の巣から若い雌の鷲を1羽迎えた。まだ目を合わせてくれない。<br>風の名を継いで、この鷲も「サルヒ」と呼ぶことにした。', [['10月1日へ', () => { G.ea = { trust: 25, en: 100 }; G.eaN = 0; G.day = 1; next(); }]])]]); }], ['もう一年ともに暮らす', next]]);
}
// ---- データ ----
const SHOP_MN = [['arrow', '矢', 120, 10, '10本', '馬上の弓に。45mまで。音がほとんどしない'], ['ball', '長銃の弾', 300, 5, '5発', '降りて撃つ。130mまで。音で群れが散る'], ['mcoat', '羊の毛皮の外套', 12000, 1, '1着', '真冬の寒さで体温が下がりにくい'], ['shoe', '氷用の蹄鉄', 8000, 1, '1組', 'ガレ場でもボルドの脚が鈍らない'], ['m_mutton', '羊肉', 900, 1, '1人前', '料理用。となりのゲルから分けてもらう'], ['m_milk', '乳と乾燥チーズ', 400, 1, '1人前', '料理用']];
const MEATN_MN = { argali: 'アルガリ肉', mutton: '羊肉', mhare: 'ウサギ肉', milk: '乳と乾燥チーズ' };
const DISH_MN = { argali: [['mn/f_stone', 'アルガリのホルホグ（焼き石の蒸し焼き）', 'focus', 44]], mutton: [['mn/f_boil', 'チャンスンマハ（羊の塩ゆで）', 'warm', 36], ['mn/f_fry', 'ホーショール（羊肉の揚げ餅）', 'horse', 28]], mhare: [['mn/f_noodle', 'ウサギのゴリルタイ・シュル（手打ち麺の汁）', 'eagle', 30]], milk: [['mn/f_tea', 'スーテーツァイ（塩味の乳茶）と揚げ菓子', 'eagle', 14], ['mn/f_dried', '干し肉とアーロール（乾燥チーズ）', 'horse', 16]] };
const POPDEF_MN = { mn_camp: { marmot: 3 }, mn_steppe: { argali: 9, wolf: 4, mfox: 6, mhare: 8, marmot: 12 }, mn_larch: { wolf: 3, mfox: 3, mhare: 4, argali: 4, marmot: 2 }, mn_ridge: { argali: 9, wolf: 3, mfox: 2, mhare: 2, marmot: 5 } };
const DEX_MN = [['argali', 'アルガリ', 'mn/aram_stand', '世界でいちばん大きな野生の羊。雄の角は年ごとに伸びて、らせんに巻く。許可なく獲ることは固く禁じられている。許可証は冬に1枚、雄だけ。メスはスケッチのみ。'], ['wolf', 'オオカミ', 'mn/wolf_stand', '先頭が正面で引きつけ、仲間が横と後ろへ回って囲む。降りた時、馬が疲れた時、荷に血の匂いがある時に寄ってくる。銃声、サルヒの威嚇、先頭を失うことで崩れる。'], ['mfox', 'アカギツネ', 'mn/mfox_stand', '草原を小走りに行く。サルヒのいちばんの獲物。雪の日は赤い毛がよく目立つ。毛皮は5,000円。'], ['mhare', 'トライウサギ', 'pt/phare_stand', '草の株に伏せ、足元から飛び出す。若い鷲の練習相手にもなる。肉は麺の汁に。'], ['marmot', 'マーモット（見張り役）', 'mn/marmot_up', '巣穴のそばに立ち、オオカミを見ると鋭く口笛を吹く。撃たない。数が大きく減り、守られてきた。11月から春まで冬眠する。長押しでスケッチができる。']];
function newGameMN() {
  G = { v: 2, cart: 'mn', date: [2026, 10, 1], day: 1, money: 15000, inv: { arrow: 24, ball: 10, mcoat: 0, shoe: 0 }, meat: { argali: 0, mutton: 1, mhare: 0, milk: 1 }, hp: 100, buff: null, meal: null, mode: 'gun', gun: 'bow', ammo: 'arrow', traps: [], pop: [], log: [], dex: {}, sketch: {}, today: null, stipend: false, atBase: false, nid: 1, gunCare: false, gunReady: true, ea: { trust: 32, en: 100 }, permit: 1, hload: [], chores: [], harv: [], freed: [], windDay: 'steady', gustTip: true, snow: 0 };
  fillPop(); newToday(); save(); $('title').classList.remove('on'); startDay(); toast('10月1日、鷲の猟が解かれる日。<br>道を北へたどると、大草原に出る', 4);
}
function mnIntro() { card('assets/mn/card_morning.jpg', '草原の鷹匠', 'アルタイのふもと、冬営地の朝。愛馬は<b>ボルド</b>（鋼）、腕の上のイヌワシは<b>サルヒ</b>（風）。<br><b>馬上は弓、降りれば長銃、そして空にはサルヒ。</b><br>サルヒが腕にいる間は弓を引けない。放せば両手が空くが、戻るまでは守れない。', [['馬に乗る', () => begin('gun', 'mn')], ['やめる', closeCard]]); }

// ---------- 開始とループ ----------
let last = performance.now(), isReady = false;
function ready() {
  $('loadTxt').textContent = '山を描いています…';
  setTimeout(() => {
    setWorld(WD.id);
    isReady = true; $('loading').style.display = 'none'; showTitle();
  }, 30);
}
setInterval(() => document.body.classList.toggle('menu', $('title').classList.contains('on') || $('base').classList.contains('on')), 150);
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (isReady && S) { if (S.started && !S.over && !S.mapOpen && !$('card').classList.contains('on')) update(dt); else castRays(); if (!S) { requestAnimationFrame(frame); return; } if (!S.rays) castRays(); draw(); }
  requestAnimationFrame(frame);
}
resize();
window.__WH = { journalText, newGameMN, mnHorseBtn, mnEagleBtn, mnSend, mnRing, mnTake, mnPick, mnGait, mnThrow, mnSpring, mnScare, mnBite, mnGate, mnPack, mnTempt, mnTap, solidAt: (x, y) => solidAt(x, y), aimR: () => aimR(), newGamePT, gustAt, ptCut, ptThorn, ptCall, ptAsk, ptWhistle, ptDown, ptFlee, ptGuanaco, ptStray, ptTarpIn, ptNight, ptApplyCuts, thornAhead, roadInfo, roadNear, roadPos, fire, startFlee, newGameMT, terrain, rk, isVisible, solidAt, addDepot, mtDepotTap,  mtDogCmd, mtTrack, mtRecall, avTrigger, avLoad, trailOf, trailIndex, caveUI, caveIn, mtSpot, mtBearDown, mtSplit, serowShot, denRoll, unknown, mtHazard, mtNight, digWhy, avShot, avDone, omens, lodgeHang, TRAP_FSM, trapGo, trapTick, trapMigrate, release, newGameSK, loadSK, skNight, makeSkPlan, dogCmd, skSwapCarry, skCheckTrap, skPlaceTrap, skSetTrap, absH, setSky, skHazard, checkTrap, stopKill, skSpot, skIntro, get dog() { return S && S.dog; }, newGameHK, enterCart, loadHK, updWeather, wxLvAt, crossWind, driftOf, drinkTea, get hk() { return isHK(); }, baseTab, changeArea, setWorld, spawnAnimals, get WD() { return WD; }, snowNight, drawHunter, hunterPose, road: () => ROAD, callTruck, freshK, startDress, carryUp, pickUp, buildRoad, roadCellNear, FOG, resize, kill: a => kill(a), wound: a => wound(a), get S() { return S; }, get G() { return G; }, newGame, sleep, enterBase, startDay, save, loadSave, update, draw, fire, tap, castRays, isVisible, toWorld, SP, downAt, upAt, get ready() { return isReady; } };
requestAnimationFrame(frame);
})();
