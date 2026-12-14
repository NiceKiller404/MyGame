/* 补丁组：需求4 + 需求5 —— 精简战斗界面 + 手机竖屏适配（绿洲启元军事科技风）
   CSS 部分：①战斗 HUD 去冗余、突出核心信息；②新增手机触控层样式；
   ③绿洲启元风格配色/切角/按钮质感；④竖屏媒体查询全界面适配。 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');const orig=h;
function rep(oldS,newS,tag){
  const n=h.split(oldS).length-1;
  if(n!==1)throw new Error('['+tag+'] 锚点数量='+n+'（应为1）');
  h=h.replace(oldS,newS);console.log('OK',tag);
}

/* ===== 1. 精简战斗 HUD：隐藏键盘提示与两张次要卡，突出核心 ===== */
rep(`.hint{position:absolute;bottom:16px;right:18px;font-size:11px;color:rgba(180,200,220,.55);text-align:right;line-height:1.7}`,
`.hint{position:absolute;bottom:16px;right:18px;font-size:11px;color:rgba(180,200,220,.55);text-align:right;line-height:1.7}
  /* 精简：次要信息默认隐藏，核心信息强化 */
  .topbar .stat.minor{display:none}
  .bars{min-width:300px;gap:9px}
  .bar{height:15px;border-radius:8px}
  .stat .val{font-size:22px}
  #waveVal{color:#ffd166;font-size:26px;font-weight:900;text-shadow:0 0 14px rgba(255,209,102,.5)}
  #hpNum{font-weight:800;font-size:12px}`,'精简HUD基础样式');

/* ===== 2. 绿洲启元风格：全局配色变量与硬朗切角按钮 ===== */
rep(`  :root{
    --bg:#0d1117; --panel:rgba(16,22,30,.82); --line:rgba(120,160,190,.25);
    --txt:#dbe7f2; --dim:#8fa5b8; --orange:#ff9b42; --blue:#4fc3ff;
    --hp:#ff5b5b; --exp:#7ee081; --gold:#ffd166;
  }`,
`  :root{
    --bg:#0d1117; --panel:rgba(16,22,30,.82); --line:rgba(120,160,190,.25);
    --txt:#dbe7f2; --dim:#8fa5b8; --orange:#ff9b42; --blue:#4fc3ff;
    --hp:#ff5b5b; --exp:#7ee081; --gold:#ffd166;
    /* 绿洲启元风格：军事科技 · 深色装甲 + 橙金强调 + 硬朗切角 */
    --oz-gold:#ffc533; --oz-orange:#ff8a2b; --oz-cyan:#5fd8ff;
    --oz-panel:rgba(14,20,28,.92); --oz-edge:rgba(255,180,60,.5);
  }
  .oz-edge{clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)}
  .btn.oz,.oz-btn{background:linear-gradient(135deg,rgba(60,44,26,.96),rgba(20,24,32,.98));
    border:1px solid var(--oz-edge);clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);
    box-shadow:inset 0 1px 0 rgba(255,210,130,.16),0 6px 18px rgba(0,0,0,.5);
    letter-spacing:.04em;font-weight:800}
  .btn.oz:hover,.oz-btn:hover{background:linear-gradient(135deg,rgba(96,66,28,.98),rgba(34,30,26,.98));border-color:var(--oz-gold)}`,'绿洲启元风格变量与按钮');

/* ===== 3. 手机触控层样式（摇杆 + 技能按钮 + 大招）===== */
rep(`  #app{position:fixed;inset:0}
  canvas{display:block}`,
`  #app{position:fixed;inset:0}
  canvas{display:block}

  /* ---------- 手机触控层（默认隐藏，竖屏触屏显示）---------- */
  #mobileUI{position:absolute;inset:0;z-index:15;pointer-events:none;display:none}
  #mobileUI.show{display:block}
  #joyZone{position:absolute;left:0;bottom:0;width:44%;height:44%;pointer-events:auto;
    display:flex;align-items:flex-end;justify-content:flex-start;padding:0 0 26px 26px;touch-action:none}
  #joyBase{position:relative;width:128px;height:128px;border-radius:50%;
    background:radial-gradient(circle,rgba(30,40,52,.72),rgba(10,16,24,.5));
    border:2px solid rgba(95,216,255,.42);box-shadow:inset 0 0 26px rgba(95,216,255,.16),0 8px 24px rgba(0,0,0,.55);
    display:flex;align-items:center;justify-content:center;touch-action:none}
  #joyBase::before,#joyBase::after{content:'';position:absolute;background:rgba(95,216,255,.18)}
  #joyBase::before{width:2px;height:86px}
  #joyBase::after{width:86px;height:2px}
  #joyKnob{position:relative;width:54px;height:54px;border-radius:50%;z-index:2;
    background:radial-gradient(circle at 40% 35%,rgba(120,220,255,.9),rgba(30,90,130,.9));
    border:2px solid rgba(190,240,255,.8);box-shadow:0 0 18px rgba(95,216,255,.55);transition:transform .04s linear}
  #mobileSkills{position:absolute;right:14px;bottom:22px;width:172px;pointer-events:auto;
    display:grid;grid-template-columns:repeat(3,1fr);gap:8px;touch-action:manipulation}
  .mskill{position:relative;aspect-ratio:1;border-radius:12px;display:flex;flex-direction:column;
    align-items:center;justify-content:center;gap:1px;
    background:linear-gradient(135deg,rgba(48,58,74,.92),rgba(14,20,28,.94));
    border:1px solid rgba(150,180,210,.45);box-shadow:0 5px 14px rgba(0,0,0,.5);
    color:#dbe7f2;font-size:22px;user-select:none;touch-action:manipulation}
  .mskill .mn{font-size:9px;font-weight:700;line-height:1.1;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 2px}
  .mskill .mlv{position:absolute;right:3px;top:2px;font-size:9px;font-weight:900;color:#ffd166}
  .mskill .mcd{position:absolute;inset:0;border-radius:11px;background:rgba(4,8,14,.72);
    display:none;align-items:center;justify-content:center;font-size:15px;font-weight:900;color:#9ad8ff}
  .mskill.cooling .mcd{display:flex}
  .mskill.locked{opacity:.32;filter:grayscale(1)}
  .mskill.ready{border-color:var(--oz-gold);box-shadow:0 0 16px rgba(255,197,51,.5),0 5px 14px rgba(0,0,0,.5)}
  #mobileUlt{position:absolute;right:20px;bottom:210px;width:86px;height:86px;border-radius:50%;pointer-events:auto;
    background:radial-gradient(circle at 50% 36%,rgba(96,58,24,.96),rgba(24,16,12,.98));
    border:2px solid var(--oz-edge);color:#ffd166;display:flex;flex-direction:column;
    align-items:center;justify-content:center;gap:2px;font-size:13px;font-weight:900;
    box-shadow:0 0 20px rgba(255,155,66,.35),0 8px 22px rgba(0,0,0,.6);touch-action:manipulation}
  #mobileUlt.ready{border-color:var(--oz-gold);box-shadow:0 0 28px rgba(255,197,51,.75),0 8px 22px rgba(0,0,0,.6);animation:mUltPulse .9s infinite alternate}
  #mobileUlt.spent{opacity:.4;filter:grayscale(1)}
  @keyframes mUltPulse{from{transform:scale(1)}to{transform:scale(1.06)}}
  #rotateHint{position:absolute;inset:0;z-index:60;display:none;align-items:center;justify-content:center;
    background:rgba(6,10,16,.96);color:#ffd166;font-size:20px;font-weight:900;text-align:center;padding:30px;line-height:1.8}`,'手机触控层样式');

/* ===== 4. 竖屏媒体查询：全界面适配 + 绿洲风格强化 ===== */
rep(`  @media(max-width:760px){.coreLayout{grid-template-columns:1fr}.coreBank{grid-template-columns:repeat(auto-fill,minmax(72px,1fr))}.coreStats{grid-template-columns:repeat(3,1fr)}.codexGrid{grid-template-columns:repeat(2,1fr)}}`,
`  @media(max-width:760px){.coreLayout{grid-template-columns:1fr}.coreBank{grid-template-columns:repeat(auto-fill,minmax(72px,1fr))}.coreStats{grid-template-columns:repeat(3,1fr)}.codexGrid{grid-template-columns:repeat(2,1fr)}}
  /* 手机竖屏（绿洲启元手游形态）*/
  @media (orientation:portrait) and (max-width:820px){
    html,body{touch-action:manipulation}
    .box{width:96vw;max-height:94vh;padding:0 6px}
    .mainActions{gap:8px}
    .mainActions .btn{flex:1 1 44%;min-width:0;padding:14px 4px;font-size:13px}
    .title{font-size:clamp(26px,8vw,40px)}
    .btn,.oz-btn{clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
    .chars{grid-template-columns:1fr!important}
    .topbar{top:8px;width:98vw;gap:5px}
    .card{padding:5px 8px}
    .bars{min-width:150px;gap:5px}
    .bar{height:12px}
    .stat .lbl{font-size:9px}
    .stat .val{font-size:16px}
    #waveVal{font-size:20px}
    .topline{top:8px;left:8px}
    .skillbar,.hint,.linkstrip,.skillstrip{display:none!important}
    #ultBtn,#ultLabel{display:none!important}
    #focusHint{top:74px;font-size:11px}
    .overlay .box{max-height:92vh;overflow-y:auto}
    .coreGridCell{aspect-ratio:1}
    #talentInfo{width:min(94%,300px);left:3%;bottom:8px}
    #talentZoom{right:8px;bottom:8px}
    #coopStrip{top:auto!important;bottom:180px!important}
  }
  @media (orientation:landscape) and (max-width:900px) and (pointer:coarse){
    #rotateHint.show{display:flex}
  }`,'竖屏媒体查询');

if(h===orig)throw new Error('没有任何改动');
fs.writeFileSync(HTML,h);
console.log('DONE CSS 精简+手机适配完成，HTML',Buffer.byteLength(h,'utf8'),'字节');
