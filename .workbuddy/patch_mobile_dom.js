/* 补丁组：需求4 + 需求5 —— DOM 与 JS 交互
   ①战斗 HUD 次要卡加 minor 标记（由 CSS 隐藏）；
   ②新增 #mobileUI 触控层（摇杆 + 技能按钮 + 大招 + 横屏提示）；
   ③JS：摇杆写入 keys、技能按钮调用 castSkill、大招、竖屏检测、实时刷新技能栏。 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');const orig=h;
function rep(oldS,newS,tag){
  const n=h.split(oldS).length-1;
  if(n!==1)throw new Error('['+tag+'] 锚点数量='+n+'（应为1）');
  h=h.replace(oldS,newS);console.log('OK',tag);
}
function extract(){
  const re=/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi;let m,b=[];
  while((m=re.exec(h)))b.push(m[1]);
  fs.writeFileSync('C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/.workbuddy/zd_game.js',b[2]);
}

/* ===== 1. HUD 次要卡标记 minor（等级/击杀），由 CSS 隐藏 ===== */
rep(`    <div class="card stat"><div class="lbl">等级 LV</div><div class="val" id="lvVal">1</div></div>
    <div class="card stat"><div class="lbl">击杀 KILL</div><div class="val" id="killVal">0</div></div>`,
`    <div class="card stat minor"><div class="lbl">等级 LV</div><div class="val" id="lvVal">1</div></div>
    <div class="card stat minor"><div class="lbl">击杀 KILL</div><div class="val" id="killVal">0</div></div>`,'次要卡标记minor');

/* ===== 2. 在 HUD 后插入手机触控层与横屏提示 ===== */
rep(`  <div id="vignette"></div>
  <div id="screenFlash"></div>
  <div id="toast"></div>
</div>`,
`  <div id="vignette"></div>
  <div id="screenFlash"></div>
  <div id="toast"></div>
</div>

<!-- 手机触控层：绿洲启元手游形态 -->
<div id="mobileUI">
  <div id="joyZone"><div id="joyBase"><div id="joyKnob"></div></div></div>
  <div id="mobileSkills"></div>
  <div id="mobileUlt">🌠<span id="mobileUltName">大招</span></div>
</div>
<div id="rotateHint">↻ 请横置设备<br><span style="font-size:14px;color:#8fa5b8">本作已适配手机竖屏，请旋转手机获得完整体验</span></div>`,'插入手机触控层DOM');

/* ===== 3. buildSkillBar 末尾调用 buildMobileSkillBar（先做，避免依赖）===== */
rep(`    bar.appendChild(d);
  });
}
function renderSkillBar(){
  if(G.cur!==LOCAL_IDX)`,
`    bar.appendChild(d);
  });
  buildMobileSkillBar();
}
function renderSkillBar(){
  if(G.cur!==LOCAL_IDX)`,'buildSkillBar末尾构建手机栏');

/* ===== 4. 在 renderSkillBar 之前插入手机技能栏函数，并在 renderSkillBar 内刷新 ===== */
rep(`function renderSkillBar(){
  if(G.cur!==LOCAL_IDX){withCur(LOCAL_IDX,()=>renderSkillBar());return;}`,
`/* 手机触控栏：每个已解锁技能一枚按钮，显示等级与冷却遮罩 */
function buildMobileSkillBar(){
  const wrap=document.getElementById('mobileSkills');if(!wrap)return;wrap.innerHTML='';
  SKILL_IDS.forEach(id=>{
    const b=document.createElement('div');b.className='mskill locked';b.id='m_'+id;
    b.innerHTML=\`\${SKILLS[id].icon}<div class="mn">\${SKILLS[id].name}</div><div class="mlv">0</div><div class="mcd"></div>\`;
    b.addEventListener('pointerdown',ev=>{
      ev.preventDefault();ev.stopPropagation();
      const lv=skillLevel(id);if(!lv)return;
      if(NET.role==='guest')netCmd({type:'skill',id});
      else castSkill(id,true);
      SFX.click();
    });
    wrap.appendChild(b);
  });
}
function renderMobileSkillBar(){
  const wrap=document.getElementById('mobileSkills');if(!wrap||!wrap.children.length)return;
  SKILL_IDS.forEach(id=>{
    const b=document.getElementById('m_'+id);if(!b)return;
    const lv=skillLevel(id);
    b.classList.toggle('locked',lv===0);
    b.classList.toggle('ready',lv>0&&!SKILLS[id].passive&&(G.cd[id]||0)<=0);
    b.classList.toggle('cooling',lv>0&&(G.cd[id]||0)>0);
    b.querySelector('.mlv').textContent=lv;
    const cd=b.querySelector('.mcd');
    if(cd)cd.textContent=lv>0&&!SKILLS[id].passive&&G.cd[id]>0?Math.ceil(G.cd[id]):'';
  });
  const mu=document.getElementById('mobileUlt');
  if(mu){
    const spent=G.ultUsed>=CFG.ultMaxUses,ready=G.rage>=G.rageMax;
    mu.classList.toggle('ready',!spent&&ready);mu.classList.toggle('spent',spent);
    const nm=document.getElementById('mobileUltName');
    if(nm)nm.textContent=spent?'已用尽':(ready?'可释放':curHero().ultimate.name);
  }
}
function renderSkillBar(){
  if(G.cur!==LOCAL_IDX){withCur(LOCAL_IDX,()=>renderSkillBar());return;}
  renderMobileSkillBar();`,'新增手机技能栏函数');

/* ===== 5. 竖屏检测：显示触控层；横屏触屏显示旋转提示 ===== */
rep(`addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
});`,
`function detectOrientation(){
  const portrait=innerHeight>innerWidth;
  const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<820;
  const mui=document.getElementById('mobileUI'),rh=document.getElementById('rotateHint');
  if(mui)mui.classList.toggle('show',!!(mobile&&portrait&&G.state==='playing'));
  if(rh)rh.classList.toggle('show',!!(mobile&&!portrait&&G.state==='playing'));
}
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
  detectOrientation();
});
detectOrientation();`,'竖屏检测函数');

/* ===== 6. 虚拟摇杆输入：拖动写入 keys.a/keys.d ===== */
rep(`/* ============================================================
   15. MAIN LOOP
   ============================================================ */`,
`/* 虚拟摇杆：左侧圆盘拖动映射为 a/d 横移意图，松手归零 */
(function initJoystick(){
  const zone=document.getElementById('joyZone'),base=document.getElementById('joyBase'),knob=document.getElementById('joyKnob');
  if(!zone||!base||!knob)return;
  let active=false,cx=0,cy=0,R=42;
  const pForLocal=()=>G.players&&G.players[LOCAL_IDX];
  const setDir=v=>{keys.a=v<-.25;keys.d=v>.25;const p=pForLocal();if(p)p.moveDir=Math.max(-1,Math.min(1,v));};
  zone.addEventListener('pointerdown',e=>{
    active=true;zone.setPointerCapture&&zone.setPointerCapture(e.pointerId);
    const r=base.getBoundingClientRect();cx=r.left+r.width/2;cy=r.top+r.height/2;R=r.width/2;
    move(e);
  });
  zone.addEventListener('pointermove',e=>{if(active)move(e);});
  const end=()=>{active=false;knob.style.transform='translate(0px,0px)';setDir(0);};
  zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);zone.addEventListener('lostpointercapture',end);
  function move(e){
    let dx=e.clientX-cx,dy=e.clientY-cy;const d=Math.hypot(dx,dy);
    if(d>R){dx=dx/d*R;dy=dy/d*R;}
    knob.style.transform=\`translate(\${dx}px,\${dy}px)\`;
    setDir(dx/R);
  }
})();
/* 手机大招按钮 */
document.getElementById('mobileUlt')?.addEventListener('pointerdown',e=>{
  e.preventDefault();e.stopPropagation();
  if(NET.role==='guest')netCmd({type:'ult'});else castUltimate();SFX.click();
});

/* ============================================================
   15. MAIN LOOP
   ============================================================ */`,'虚拟摇杆与大招交互');

/* ===== 7. 开局/结束同步触控层显隐（唯一上下文）===== */
rep(`  G.waveQueue=buildWave(n);G.spawnTimer=.4;G.state='playing';`,
`  G.waveQueue=buildWave(n);G.spawnTimer=.4;G.state='playing';
  detectOrientation();`,'开局同步触控层');
rep(`  G.state=win?'victory':'gameover';`,
`  G.state=win?'victory':'gameover';
  detectOrientation();`,'结束同步触控层');

if(h===orig)throw new Error('没有任何改动');
fs.writeFileSync(HTML,h);
extract();
console.log('DONE DOM+JS 手机适配完成，HTML',Buffer.byteLength(h,'utf8'),'字节');
