// ---- NONO GAMES 効果音の標準（nono-sfx v1）をそのまま取り込み ----
/* NONO GAMES 標準の効果音モジュール（nono-sfx v1, 2026-12-07）
   - 録音素材: Kenney の CC0 パック（Impact Sounds / RPG Audio / Interface Sounds）を MP3 にしたもの。
     ゲームは使う分だけ assets/sfx/ に写し、SFX_FILES に「名前: [ファイル, ...]」で並べる（複数なら毎回ランダム）。
   - 合成音: 動物の声など素材にないものは Web Audio で作る（SFX_SYNTH）。
   - 音はゲームの AudioContext（AC）と主音量（master）に流す。BGM の ON/OFF がそのまま効く。
   使い方: sfxInit(AC, master, "assets/sfx/") を音の解錠後に1回、あとは sfx("名前", {vol, rate, pan})。 */
const SFX = { ac:null, out:null, base:"", buf:{}, loading:{}, last:{} };
const SFX_FILES = {};   // the game fills this: name -> [file, ...]
const SFX_SYNTH = {};   // name -> function(ac, out, t, opt)
function sfxInit(ac, master, base){
  if(SFX.ac || !ac) return;
  SFX.ac = ac; SFX.base = base || "assets/sfx/";
  SFX.out = ac.createGain(); SFX.out.gain.value = 0.8; SFX.out.connect(master || ac.destination);
  for(const k in SFX_FILES) for(const f of SFX_FILES[k]) sfxLoad(f);
}
function sfxLoad(f){
  if(SFX.buf[f] || SFX.loading[f] || !SFX.ac) return;
  SFX.loading[f] = true;
  fetch(SFX.base + f).then(r=>r.arrayBuffer()).then(a=>new Promise((ok,ng)=>SFX.ac.decodeAudioData(a, ok, ng)))
    .then(b=>{ SFX.buf[f]=b; }).catch(()=>{}).finally(()=>{ SFX.loading[f]=false; });
}
function sfx(name, opt){
  const ac=SFX.ac; if(!ac || ac.state!=="running") return;
  const o=opt||{}, t=ac.currentTime;
  // the same sound at most every 40 ms (footsteps and hits pile up otherwise)
  if(SFX.last[name] && t-SFX.last[name] < (o.gap||0.04)) return; SFX.last[name]=t;
  let node = SFX.out;
  if(o.pan && ac.createStereoPanner){ const p=ac.createStereoPanner(); p.pan.value=Math.max(-1,Math.min(1,o.pan)); p.connect(node); node=p; }
  if(SFX_SYNTH[name]){ SFX_SYNTH[name](ac, node, t, o); return; }
  const list=SFX_FILES[name]; if(!list) return;
  const f=list[(Math.random()*list.length)|0], b=SFX.buf[f]; if(!b){ sfxLoad(f); return; }
  const s=ac.createBufferSource(), g=ac.createGain();
  s.buffer=b; s.playbackRate.value=(o.rate||1)*(1+(Math.random()-0.5)*(o.vary===undefined?0.08:o.vary));
  g.gain.value=o.vol===undefined?1:o.vol; s.connect(g); g.connect(node); s.start(t);
}
/* ---- synth helpers ---- */
function sfxNoise(ac, sec){
  const n=Math.floor(ac.sampleRate*sec), b=ac.createBuffer(1,n,ac.sampleRate), d=b.getChannelData(0);
  for(let i=0;i<n;i++) d[i]=Math.random()*2-1; return b;
}
function sfxEnv(g, t, a, peak, hold, rel){
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(peak,t+a);
  g.gain.setValueAtTime(peak,t+a+hold); g.gain.exponentialRampToValueAtTime(0.0001,t+a+hold+rel);
}
// a voiced animal cry: a buzzy tone through two formant filters, pitch following a contour [[time, Hz], ...]
function sfxVoice(ac, out, t, contour, o){
  const osc=ac.createOscillator(), vib=ac.createOscillator(), vg=ac.createGain(), f1=ac.createBiquadFilter(), f2=ac.createBiquadFilter(), g=ac.createGain(), mix=ac.createGain();
  osc.type="sawtooth"; f1.type="bandpass"; f1.frequency.value=o.f1||700; f1.Q.value=4; f2.type="bandpass"; f2.frequency.value=o.f2||1500; f2.Q.value=6;
  vib.frequency.value=o.vibHz||5; vg.gain.value=o.vib||6; vib.connect(vg); vg.connect(osc.frequency);
  osc.frequency.setValueAtTime(contour[0][1], t);
  for(const [dt,hz] of contour.slice(1)) osc.frequency.exponentialRampToValueAtTime(hz, t+dt);
  const end=contour[contour.length-1][0];
  osc.connect(f1); osc.connect(f2); f1.connect(mix); f2.connect(mix); mix.connect(g); g.connect(out);
  sfxEnv(g, t, o.att||0.05, o.vol||0.35, Math.max(0,end-(o.att||0.05)-(o.rel||0.3)), o.rel||0.3);
  if(o.breath){ const n=ac.createBufferSource(), nf=ac.createBiquadFilter(), ng=ac.createGain(); n.buffer=sfxNoise(ac,end+0.1);
    nf.type="bandpass"; nf.frequency.value=o.f1||700; nf.Q.value=1.5; n.connect(nf); nf.connect(ng); ng.connect(out); sfxEnv(ng,t,0.02,o.breath,Math.max(0,end-0.2),0.15); n.start(t); n.stop(t+end+0.1); }
  osc.start(t); vib.start(t); osc.stop(t+end+0.05); vib.stop(t+end+0.05);
}
function sfxPuff(ac, out, t, sec, hz, q, vol){
  const n=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain(); n.buffer=sfxNoise(ac,sec);
  f.type="bandpass"; f.frequency.value=hz; f.Q.value=q; n.connect(f); f.connect(g); g.connect(out); sfxEnv(g,t,0.01,vol,sec*0.3,sec*0.6); n.start(t); n.stop(t+sec);
}
/* ---- standard synth voices ---- */
SFX_SYNTH.howl   = (ac,out,t,o)=>sfxVoice(ac,out,t,[[0,380],[0.35,640],[1.3,600],[1.9,430]],{f1:800,f2:1600,vib:9,vibHz:5.5,att:0.25,rel:0.6,vol:0.3*(o.vol||1),breath:0.04});
SFX_SYNTH.bark   = (ac,out,t,o)=>{ for(let k=0;k<(o.times||2);k++) sfxVoice(ac,out,t+k*0.22,[[0,330],[0.05,420],[0.14,260]],{f1:650,f2:1400,vib:0,att:0.01,rel:0.08,vol:0.45*(o.vol||1),breath:0.12}); };
SFX_SYNTH.growl  = (ac,out,t,o)=>sfxVoice(ac,out,t,[[0,90],[0.4,110],[0.9,85]],{f1:350,f2:900,vib:20,vibHz:28,att:0.08,rel:0.25,vol:0.4*(o.vol||1),breath:0.1});
SFX_SYNTH.roar   = (ac,out,t,o)=>sfxVoice(ac,out,t,[[0,140],[0.25,220],[0.9,170],[1.3,110]],{f1:500,f2:1100,vib:25,vibHz:22,att:0.06,rel:0.4,vol:0.45*(o.vol||1),breath:0.2});
SFX_SYNTH.yelp   = (ac,out,t,o)=>sfxVoice(ac,out,t,[[0,700],[0.08,1000],[0.25,600]],{f1:900,f2:2000,vib:0,att:0.01,rel:0.12,vol:0.3*(o.vol||1)});
SFX_SYNTH.sniff  = (ac,out,t,o)=>{ for(let k=0;k<3;k++) sfxPuff(ac,out,t+k*0.13,0.09,2600,2,0.25*(o.vol||1)); };
SFX_SYNTH.breath = (ac,out,t,o)=>sfxPuff(ac,out,t,0.5,900,0.8,0.12*(o.vol||1));
SFX_SYNTH.whoosh = (ac,out,t,o)=>{ const n=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain(); n.buffer=sfxNoise(ac,0.3);
  f.type="bandpass"; f.Q.value=3; f.frequency.setValueAtTime(600,t); f.frequency.exponentialRampToValueAtTime(3000,t+0.22);
  n.connect(f); f.connect(g); g.connect(out); sfxEnv(g,t,0.04,0.3*(o.vol||1),0.06,0.18); n.start(t); n.stop(t+0.3); };
SFX_SYNTH.shimmer= (ac,out,t,o)=>{ [0,0.07,0.14,0.21].forEach((d,i)=>{ const s=ac.createOscillator(), g=ac.createGain(); s.type="triangle";
  s.frequency.value=[660,880,990,1320][i]*(o.low?0.5:1); s.connect(g); g.connect(out); sfxEnv(g,t+d,0.01,0.08*(o.vol||1),0.05,0.5); s.start(t+d); s.stop(t+d+0.7); }); };

// ---- 猟 ― WILD HARVEST の効果音 ----
SFX_FILES.step_grass = ['footstep_grass_000.mp3', 'footstep_grass_001.mp3', 'footstep_grass_002.mp3', 'footstep_grass_003.mp3'];
SFX_FILES.step_dirt = ['footstep00.mp3', 'footstep01.mp3', 'footstep02.mp3', 'footstep03.mp3'];
SFX_FILES.step_snow = ['footstep_snow_000.mp3', 'footstep_snow_001.mp3', 'footstep_snow_002.mp3', 'footstep_snow_003.mp3'];
SFX_FILES.step_mud = ['impactSoft_medium_000.mp3', 'impactSoft_medium_001.mp3'];
SFX_FILES.hoof = ['impactSoft_medium_000.mp3', 'impactSoft_medium_001.mp3'];
SFX_FILES.thud = ['impactSoft_heavy_000.mp3'];
SFX_FILES.rustle = ['cloth1.mp3', 'cloth2.mp3', 'cloth3.mp3'];
SFX_FILES.ammo = ['metalClick.mp3'];
SFX_FILES.trap = ['metalLatch.mp3'];
SFX_FILES.snap = ['impactMetal_light_000.mp3'];
SFX_FILES.knife = ['knifeSlice.mp3', 'knifeSlice2.mp3'];
SFX_FILES.door = ['doorOpen_1.mp3'];
SFX_FILES.page = ['bookFlip1.mp3', 'bookFlip2.mp3'];
SFX_FILES.coins = ['handleCoins.mp3'];
SFX_FILES.pot = ['metalPot1.mp3'];
SFX_FILES.drop = ['dropLeather.mp3'];
SFX_FILES.ui = ['click_001.mp3', 'click_002.mp3'];
SFX_FILES.ok = ['confirmation_001.mp3'];
SFX_FILES.err = ['error_001.mp3'];

// 銃声：散弾銃は太い破裂音、ライフルは鋭く長く響く、空気銃は小さな「パスッ」
function whShot(ac, out, t, o, { dur, lp, body, crack, vol }) {
  const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = sfxNoise(ac, dur);
  f.type = 'lowpass'; f.frequency.setValueAtTime(lp, t); f.frequency.exponentialRampToValueAtTime(200, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); n.connect(f); f.connect(g); g.connect(out); n.start(t); n.stop(t + dur);
  if (body) { const s = ac.createOscillator(), sg = ac.createGain(); s.type = 'sine'; s.frequency.setValueAtTime(body, t); s.frequency.exponentialRampToValueAtTime(40, t + 0.25); sg.gain.setValueAtTime(vol * 0.9, t); sg.gain.exponentialRampToValueAtTime(0.001, t + 0.3); s.connect(sg); sg.connect(out); s.start(t); s.stop(t + 0.32); }
  if (crack) { const c = ac.createBufferSource(), cf = ac.createBiquadFilter(), cg = ac.createGain(); c.buffer = sfxNoise(ac, 0.05); cf.type = 'highpass'; cf.frequency.value = crack; cg.gain.setValueAtTime(vol * 0.8, t); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.05); c.connect(cf); cf.connect(cg); cg.connect(out); c.start(t); c.stop(t + 0.06); }
}
SFX_SYNTH.shot_shotgun = (ac, out, t, o) => { whShot(ac, out, t, o, { dur: 1.4, lp: 2600, body: 120, crack: 1500, vol: 0.5 * (o.vol || 1) }); };
SFX_SYNTH.shot_rifle = (ac, out, t, o) => { whShot(ac, out, t, o, { dur: 1.9, lp: 4200, body: 90, crack: 3000, vol: 0.5 * (o.vol || 1) }); };
SFX_SYNTH.shot_air = (ac, out, t, o) => { sfxPuff(ac, out, t, 0.08, 1800, 1.2, 0.5 * (o.vol || 1)); sfxPuff(ac, out, t + 0.02, 0.05, 4000, 2, 0.2 * (o.vol || 1)); };
// 鹿の警戒声「ピャッ」：高い笛のような短い声
SFX_SYNTH.deer_alarm = (ac, out, t, o) => sfxVoice(ac, out, t, [[0, 1500], [0.06, 2300], [0.28, 1500]], { f1: 2200, f2: 3600, vib: 0, att: 0.015, rel: 0.12, vol: 0.32 * (o.vol || 1), breath: 0.05 });
// 猪の鼻息と唸り
SFX_SYNTH.boar_grunt = (ac, out, t, o) => { sfxVoice(ac, out, t, [[0, 95], [0.12, 120], [0.3, 80]], { f1: 380, f2: 950, vib: 22, vibHz: 30, att: 0.02, rel: 0.12, vol: 0.4 * (o.vol || 1), breath: 0.18 }); };
SFX_SYNTH.boar_snort = (ac, out, t, o) => { sfxPuff(ac, out, t, 0.12, 700, 1.5, 0.35 * (o.vol || 1)); sfxPuff(ac, out, t + 0.16, 0.1, 650, 1.5, 0.3 * (o.vol || 1)); };
// キジの羽音と「ケーン」
SFX_SYNTH.flush = (ac, out, t, o) => { for (let k = 0; k < 6; k++) sfxPuff(ac, out, t + k * 0.07, 0.06, 900 + k * 40, 0.9, 0.3 * (o.vol || 1)); sfxVoice(ac, out, t + 0.05, [[0, 1100], [0.08, 1350], [0.18, 1250]], { f1: 1400, f2: 2600, vib: 40, vibHz: 50, att: 0.01, rel: 0.06, vol: 0.28 * (o.vol || 1), breath: 0.1 }); sfxVoice(ac, out, t + 0.3, [[0, 1150], [0.1, 1400], [0.22, 1200]], { f1: 1400, f2: 2600, vib: 40, vibHz: 50, att: 0.01, rel: 0.08, vol: 0.26 * (o.vol || 1), breath: 0.1 }); };
// 軽トラのエンジン（低い唸りが近づいて止まる）
SFX_SYNTH.engine = (ac, out, t, o) => { const s = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(42, t); s.frequency.linearRampToValueAtTime(58, t + 0.8); s.frequency.linearRampToValueAtTime(34, t + 2.2); f.type = 'lowpass'; f.frequency.value = 380; g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.28 * (o.vol || 1), t + 0.6); g.gain.linearRampToValueAtTime(0.001, t + 2.4); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 2.5); };

// 鳴らす係：最初に画面に触れた時に音を解錠する（iOS の決まり）
const WHS = { on: true, ac: null, master: null };
try { WHS.on = localStorage.getItem('wild_harvest_sound') !== 'off'; } catch (_) {}
function whUnlock() {
  if (WHS.ac) { if (WHS.ac.state === 'suspended') WHS.ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  WHS.ac = new AC(); WHS.master = WHS.ac.createGain(); WHS.master.gain.value = WHS.on ? 0.9 : 0; WHS.master.connect(WHS.ac.destination);
  sfxInit(WHS.ac, WHS.master, 'assets/sfx/');
}
['touchstart', 'pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, whUnlock, { passive: true }));
function whSetSound(on) { WHS.on = on; try { localStorage.setItem('wild_harvest_sound', on ? 'on' : 'off'); } catch (_) {} if (WHS.master) WHS.master.gain.value = on ? 0.9 : 0; }
// 位置のある音：猟師からの距離で小さく、左右に振る
function whSnd(name, opt) { if (!WHS.ac || !WHS.on) return; try { sfx(name, opt); } catch (_) {} }
function whAt(name, x, y, hx, hy, hear, opt) {
  const d = Math.hypot(x - hx, y - hy); if (d > hear) return;
  const v = Math.pow(1 - d / hear, 1.4); whSnd(name, Object.assign({ vol: v, pan: Math.max(-1, Math.min(1, (x - hx) / 40)) }, opt || {}));
}
// どのボタンを押しても小さく鳴る
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) whSnd('ui', { vol: 0.35 }); }, true);
/* ---- 猟：新しい獣の声 ---- */
// キョン：短く甲高い「ギャーッ」
SFX_SYNTH.kyon_bark = (ac,out,t,o)=>{ for(let k=0;k<2;k++) sfxVoice(ac,out,t+k*0.5,[[0,900],[0.06,1300],[0.3,700]],{f1:1100,f2:2400,vib:30,vibHz:35,att:0.01,rel:0.12,vol:0.32*(o.vol||1),breath:0.15}); };
// 猿：「キャッキャッ」と続く警戒声
SFX_SYNTH.monkey_alarm = (ac,out,t,o)=>{ for(let k=0;k<4;k++) sfxVoice(ac,out,t+k*0.17,[[0,1200],[0.04,1700],[0.1,1100]],{f1:1500,f2:3000,vib:0,att:0.005,rel:0.05,vol:0.26*(o.vol||1),breath:0.06}); };
// カラス：「カァ、カァ」
SFX_SYNTH.caw = (ac,out,t,o)=>{ for(let k=0;k<2;k++) sfxVoice(ac,out,t+k*0.42,[[0,520],[0.08,600],[0.3,430]],{f1:900,f2:1700,vib:40,vibHz:60,att:0.02,rel:0.12,vol:0.32*(o.vol||1),breath:0.25}); };
/* ---- 北海道編の声と吹雪の風 ---- */
// マガモ「グワッ、グワッ」
SFX_SYNTH.quack = (ac,out,t,o)=>{ for(let k=0;k<2;k++) sfxVoice(ac,out,t+k*0.28,[[0,420],[0.05,480],[0.16,360]],{f1:800,f2:1500,vib:50,vibHz:70,att:0.01,rel:0.08,vol:0.3*(o.vol||1),breath:0.3}); };
// コハクチョウ「コォー」（ラッパのような声）
SFX_SYNTH.whoop = (ac,out,t,o)=>{ for(let k=0;k<2;k++) sfxVoice(ac,out,t+k*0.55,[[0,600],[0.1,760],[0.4,700]],{f1:900,f2:1800,vib:6,vibHz:6,att:0.03,rel:0.2,vol:0.26*(o.vol||1),breath:0.05}); };
// 吹雪の風：雑音を帯域で絞った鳴りっぱなしの音。強さ 0〜1 で音量と高さを変える
const WHWIND = { src: null, g: null, f: null };
function whWind(k) {
  if (!WHS.ac || !WHS.on) { if (WHWIND.g) WHWIND.g.gain.value = 0; return; }
  const ac = WHS.ac;
  if (!WHWIND.src) {
    const n = ac.createBufferSource(); n.buffer = sfxNoise(ac, 4); n.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.value = 400;
    const g = ac.createGain(); g.gain.value = 0; n.connect(f); f.connect(g); g.connect(WHS.master); n.start();
    Object.assign(WHWIND, { src: n, g, f });
  }
  const t = ac.currentTime; WHWIND.g.gain.setTargetAtTime(0.32 * k, t, 0.8); WHWIND.f.frequency.setTargetAtTime(280 + 700 * k + 120 * Math.sin(t * 0.7), t, 0.5);
}

/* ---- 四国編：雨の音（葉を打つ高い雑音と、低い地鳴り） ---- */
const WHRAIN = { g: null };
function whRain(k) {
  if (!WHS.ac || !WHS.on) { if (WHRAIN.g) WHRAIN.g.gain.value = 0; return; }
  const ac = WHS.ac;
  if (!WHRAIN.g) {
    if (!k) return;
    const n = ac.createBufferSource(); n.buffer = sfxNoise(ac, 3); n.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1700;
    const f2 = ac.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 7500;
    const g = ac.createGain(); g.gain.value = 0; n.connect(f); f.connect(f2); f2.connect(g); g.connect(WHS.master); n.start(); WHRAIN.g = g;
  }
  WHRAIN.g.gain.setTargetAtTime(0.11 * k, ac.currentTime, 1.2);
}

/* ---- 罠の音：箱罠の鉄の扉（clang）と、くくり罠のワイヤー（wire） ---- */
SFX_SYNTH.clang = (ac,out,t,o)=>{ [0,0.19,0.5].forEach((d,i)=>{ for(const [hz,v] of [[410,.5],[1130,.3],[1870,.18]]){ const s=ac.createOscillator(), g=ac.createGain(); s.type='triangle'; s.frequency.value=hz*(1-0.03*i); s.connect(g); g.connect(out); sfxEnv(g,t+d,0.004,0.3*v*(o.vol||1),0.02,0.42); s.start(t+d); s.stop(t+d+0.5); } sfxPuff(ac,out,t+d,0.07,900,1,0.22*(o.vol||1)); }); };
SFX_SYNTH.wire = (ac,out,t,o)=>{ for(let k=0;k<3;k++){ const s=ac.createOscillator(), f=ac.createBiquadFilter(), g=ac.createGain(), a=t+k*0.24; s.type='sawtooth'; s.frequency.setValueAtTime(620,a); s.frequency.linearRampToValueAtTime(980,a+0.16); f.type='bandpass'; f.frequency.value=2100; f.Q.value=7; s.connect(f); f.connect(g); g.connect(out); sfxEnv(g,a,0.02,0.32*(o.vol||1),0.06,0.12); s.start(a); s.stop(a+0.24); } sfxPuff(ac,out,t+0.1,0.3,420,0.9,0.2*(o.vol||1)); };

/* ---- マタギ編：雪崩の地鳴り、雪庇のきしみ、口笛、雪を掘る ---- */
SFX_SYNTH.nadare = (ac,out,t,o)=>{ const n=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain(), D=9; n.buffer=sfxNoise(ac,3); n.loop=true; f.type='lowpass'; f.frequency.setValueAtTime(90,t); f.frequency.linearRampToValueAtTime(520,t+4); f.frequency.linearRampToValueAtTime(120,t+D); g.gain.setValueAtTime(0.001,t); g.gain.linearRampToValueAtTime(0.25*(o.vol||1),t+1.2); g.gain.linearRampToValueAtTime(0.75*(o.vol||1),t+4.5); g.gain.linearRampToValueAtTime(0.001,t+D); n.connect(f); f.connect(g); g.connect(out); n.start(t); n.stop(t+D); };
SFX_SYNTH.crack = (ac,out,t,o)=>{ for(let k=0;k<4;k++) sfxPuff(ac,out,t+k*0.07+Math.random()*0.03,0.05,700+k*260,5,0.5*(o.vol||1)); sfxPuff(ac,out,t,0.3,140,1,0.5*(o.vol||1)); };
SFX_SYNTH.snowsink = (ac,out,t,o)=>{ sfxPuff(ac,out,t,0.5,110,0.8,0.9*(o.vol||1)); sfxPuff(ac,out,t+0.05,0.35,420,0.7,0.3*(o.vol||1)); };
SFX_SYNTH.snowdig = (ac,out,t,o)=>{ for(let k=0;k<4;k++){ sfxPuff(ac,out,t+k*0.42,0.2,1500,0.7,0.35*(o.vol||1)); sfxPuff(ac,out,t+k*0.42+0.18,0.16,500,0.7,0.3*(o.vol||1)); } };
SFX_SYNTH.whistle = (ac,out,t,o)=>{ const s=ac.createOscillator(), g=ac.createGain(); s.type='sine'; s.frequency.setValueAtTime(1500,t); s.frequency.linearRampToValueAtTime(2300,t+0.18); s.frequency.setValueAtTime(1700,t+0.3); s.frequency.linearRampToValueAtTime(2600,t+0.6); s.connect(g); g.connect(out); sfxEnv(g,t,0.03,0.22*(o.vol||1),0.5,0.15); s.start(t); s.stop(t+0.75); };

/* ---- パタゴニア編：アカシカの声、グアナコの警戒、馬、マチェーテ ---- */
SFX_SYNTH.bell = (ac,out,t,o)=>{ sfxVoice(ac,out,t,[[0,120],[0.25,190],[0.9,205],[1.6,120]],{f1:420,f2:900,vol:0.5*(o.vol||1)}); sfxVoice(ac,out,t+1.75,[[0,150],[0.2,175],[0.55,110]],{f1:380,f2:800,vol:0.35*(o.vol||1)}); };
SFX_SYNTH.guanaco = (ac,out,t,o)=>{ for(let k=0;k<5;k++) sfxVoice(ac,out,t+k*0.16,[[0,900+k*40],[0.05,1500],[0.13,800]],{f1:1400,f2:2600,vol:0.3*(o.vol||1)}); };
SFX_SYNTH.neigh = (ac,out,t,o)=>{ const p=[]; for(let k=0;k<12;k++) p.push([k*0.09, (k%2?760:980)-k*32]); sfxVoice(ac,out,t,p,{f1:1000,f2:2100,vol:0.35*(o.vol||1)}); };
SFX_SYNTH.chop = (ac,out,t,o)=>{ sfxPuff(ac,out,t,0.09,2600,0.8,0.25*(o.vol||1)); sfxPuff(ac,out,t+0.12,0.07,900,2,0.9*(o.vol||1)); for(let k=0;k<3;k++) sfxPuff(ac,out,t+0.17+k*0.05,0.05,1500+k*500,3,0.35*(o.vol||1)); };

/* ---- モンゴル編：弓、イヌワシ、マーモットの口笛 ---- */
SFX_SYNTH.bow = (ac,out,t,o)=>{ sfxPuff(ac,out,t,0.05,420,3,0.8*(o.vol||1)); sfxPuff(ac,out,t+0.03,0.22,2600,1.2,0.22*(o.vol||1)); };
SFX_SYNTH.eagle = (ac,out,t,o)=>{ for(let k=0;k<3;k++) sfxVoice(ac,out,t+k*0.24,[[0,2100],[0.05,2700],[0.18,1900]],{f1:2300,f2:3600,vib:18,vibHz:24,att:0.01,rel:0.08,vol:0.22*(o.vol||1)}); };
SFX_SYNTH.mwhistle = (ac,out,t,o)=>{ for(let k=0;k<2;k++) sfxVoice(ac,out,t+k*0.34,[[0,2400],[0.06,3100],[0.2,2900],[0.26,2300]],{f1:2700,f2:4200,vib:0,att:0.01,rel:0.06,vol:0.3*(o.vol||1)}); };
