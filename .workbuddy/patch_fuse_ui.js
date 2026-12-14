/* 补丁：芯片合成独立界面
   1) 从核心界面移除内嵌 fusePanel，仓库点击回归纯装配逻辑
   2) 新增独立 #fuseOverlay：双合成槽卡片 / 芯片池 / 结果预览 / 规则 / 合成按钮
   3) 沿用 fuseChips 核心逻辑与 CHIP_Q 配色，绿洲启元风格
   4) 核心界面 footer 加合成入口按钮 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');
function rep(oldS,newS,tag){
  const n=h.split(oldS).length-1;
  if(n!==1)throw new Error('['+tag+'] 锚点数量='+n+'（应为1）');
  h=h.replace(oldS,newS);console.log('OK',tag);
}

/* ============ A. DOM ============ */
// A1. 移除核心界面内嵌合成面板
rep(`        <div class="fusePanel" id="fusePanel">
          <div class="fpHead">⚗ 芯片合成 <span class="fpSmall">两枚合成为一枚随机芯片</span></div>
          <div class="fpSlots" id="fuseSlots">合成槽：空  ＋  空</div>
          <div class="fpTip" id="fuseTip"></div>
          <div class="fpBtn" id="fuseBtn">合 成</div>
        </div>
`, ``, '移除内嵌合成面板DOM');

// A2. 核心界面 footer 加合成入口按钮
rep(`    <div class="talentFoot">
      <div class="btn alt" id="coreRotateBtn">旋 转 朝 向 ⟳</div>
      <div class="btn" id="closeCoreBtn">返 回 主 界 面</div>
    </div>`,
`    <div class="talentFoot">
      <div class="btn violet" id="coreFuseEntryBtn">⚗ 芯 片 合 成</div>
      <div class="btn alt" id="coreRotateBtn">旋 转 朝 向 ⟳</div>
      <div class="btn" id="closeCoreBtn">返 回 主 界 面</div>
    </div>`,
'核心界面加合成入口按钮');

// A3. 插入独立合成界面 overlay（放在怪物图鉴之前）
const FUSE_DOM=`<!-- 芯片合成：独立界面 -->
<div class="overlay" id="fuseOverlay">
  <div class="box fuseBox">
    <div class="fuseTop">
      <div>
        <div class="title">芯 片 合 成</div>
        <div class="subtitle">选取两枚未装配芯片，融合为一枚随机芯片</div>
      </div>
      <div class="btn alt" id="closeFuseBtn">返 回 核 心</div>
    </div>
    <div class="fuseStage">
      <div class="fuseSlotCard" id="fuseSlotA"></div>
      <div class="fusePlus">＋</div>
      <div class="fuseSlotCard" id="fuseSlotB"></div>
      <div class="fuseArrow">➜</div>
      <div class="fusePreview" id="fusePreview">？</div>
    </div>
    <div class="fuseRules" id="fuseRules"></div>
    <div class="fusePoolLabel">选择芯片（点击放入空槽 · 再次点击取消）· 已装配芯片需先取下</div>
    <div class="fusePool" id="fusePool"></div>
    <div class="talentFoot">
      <div class="btn" id="doFuseBtn">⚗ 合 成</div>
    </div>
  </div>
</div>

`;
rep(`<!-- 怪物图鉴：收录全部普通 / 远程 / 精英 / 首领资料 -->`,
    FUSE_DOM+`<!-- 怪物图鉴：收录全部普通 / 远程 / 精英 / 首领资料 -->`,
'插入独立合成界面DOM');

/* ============ B. CSS ============ */
const FUSE_CSS=`
/* ===== 独立芯片合成界面（绿洲启元风格） ===== */
.fuseBox{width:min(920px,95vw)}
.fuseTop{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;text-align:left}
.fuseStage{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;margin:16px 0 10px}
.fuseSlotCard{width:150px;height:98px;border:1px dashed rgba(176,127,255,.6);border-radius:10px;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
  background:linear-gradient(180deg,rgba(48,32,66,.7),rgba(20,16,30,.85));cursor:pointer;transition:.14s}
.fuseSlotCard.filled{border-style:solid;border-color:var(--cc,#b07fff)}
.fuseSlotCard .fsq{font-size:11px;font-weight:900}
.fuseSlotCard .fsi{font-size:26px;line-height:1}
.fuseSlotCard .fsn{font-size:12px;font-weight:800}
.fuseSlotCard .fsa{font-size:10px;color:var(--dim)}
.fuseSlotCard .fsempty{font-size:12px;color:var(--dim);text-align:center;line-height:1.6}
.fusePlus,.fuseArrow{font-size:24px;font-weight:900;color:var(--orange,#ffb84d)}
.fusePreview{width:150px;height:98px;border:1px solid rgba(255,209,102,.5);border-radius:10px;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-align:center;
  background:linear-gradient(180deg,rgba(66,52,20,.6),rgba(30,24,12,.85));color:#ffd166}
.fuseRules{font-size:11px;color:var(--dim);line-height:1.7;text-align:left;
  background:rgba(255,255,255,.03);border-radius:8px;padding:8px 12px;margin-bottom:10px}
.fusePoolLabel{font-size:12px;color:#c8b6ff;font-weight:800;text-align:left;margin-bottom:8px}
.fusePool{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;
  max-height:260px;overflow:auto;text-align:left;margin-bottom:12px}
.fusePoolChip{pointer-events:auto;cursor:pointer;position:relative;padding:8px 6px;border-radius:9px;
  display:flex;flex-direction:column;align-items:center;gap:2px;
  background:linear-gradient(180deg,rgba(34,46,60,.92),rgba(16,24,34,.92));border:1px solid var(--cc,#8a7bff);transition:.14s}
.fusePoolChip:hover{transform:translateY(-2px)}
.fusePoolChip.picked{outline:2px solid #7ee081;opacity:.62}
.fusePoolChip.locked{opacity:.45;cursor:not-allowed;filter:grayscale(.6)}
.fusePoolChip .fq{font-size:10px;font-weight:900}
.fusePoolChip .fi{font-size:20px}
.fusePoolChip .fn{font-size:11px;font-weight:700;text-align:center}
.fusePoolChip .fa{font-size:9px;color:var(--dim)}
.fusePoolChip .fbadge{position:absolute;top:2px;right:4px;font-size:8px;color:#ff9db0}
`;
rep(`</style>`, FUSE_CSS+`</style>`, '注入合成界面CSS');

/* ============ C. JS 逻辑 ============ */
// C1. CORE_VIEW 移除 fuse 字段
rep(`const CORE_VIEW={sel:null,rot:0,hover:null,dragUid:null,fuse:[null,null]};`,
    `const CORE_VIEW={sel:null,rot:0,hover:null,dragUid:null};`,
    'CORE_VIEW移除fuse字段');

// C2. openCore 移除 fuse 重置
rep(`  CORE_VIEW.sel=null;CORE_VIEW.rot=0;CORE_VIEW.hover=null;CORE_VIEW.dragUid=null;CORE_VIEW.fuse=[null,null];`,
    `  CORE_VIEW.sel=null;CORE_VIEW.rot=0;CORE_VIEW.hover=null;CORE_VIEW.dragUid=null;`,
    'openCore移除fuse重置');

// C3. 仓库渲染移除合成选中标记
rep(`    if(CORE_VIEW.fuse.indexOf(chip.uid)>=0)el.classList.add('sel');
    el.draggable=true;`,
    `    el.draggable=true;`,
    '仓库移除合成选中标记');

// C4. 仓库点击回归纯装配逻辑
rep(`    el.onclick=()=>{
      // 合成模式下点击芯片放入合成槽（可再点取消）
      const fi=CORE_VIEW.fuse.indexOf(chip.uid);
      if(fi>=0)CORE_VIEW.fuse[fi]=null;
      else if(CORE_VIEW.fuse[0]===null)CORE_VIEW.fuse[0]=chip.uid;
      else if(CORE_VIEW.fuse[1]===null)CORE_VIEW.fuse[1]=chip.uid;
      else{CORE_VIEW.fuse=[chip.uid,null];}
      CORE_VIEW.sel=chip.uid;CORE_VIEW.hover=null;
      renderCore();paintCoreHover();renderFusePanel();};`,
`    el.onclick=()=>{
      CORE_VIEW.sel=chip.uid;CORE_VIEW.hover=null;
      renderCore();paintCoreHover();};`,
'仓库点击回归纯装配');

// C5. renderCore 末尾移除 renderFusePanel 调用
rep(`  }else tip.innerHTML='可直接把仓库芯片拖到核心格，也可点击选中后再点格子。1×2 / 2×1 用「旋转朝向」切换；点击 🔒 格查看解锁条件。';
  renderFusePanel();
}`,
`  }else tip.innerHTML='可直接把仓库芯片拖到核心格，也可点击选中后再点格子。1×2 / 2×1 用「旋转朝向」切换；点击 🔒 格查看解锁条件。';
}`,
'renderCore移除renderFusePanel调用');

// C6. 替换整段 renderFusePanel + 事件绑定为独立界面逻辑
const OLD_BLOCK=`/* 芯片合成面板：两枚非装配芯片合成一枚随机芯片（红品质仅 Boss 掉落，不可合成） */
function renderFusePanel(){
  const box=document.getElementById('fusePanel');if(!box)return;
  const names=CORE_VIEW.fuse.map(uid=>{
    const c=META.chips.find(x=>x.uid===uid);
    return c?chipQ(c).name+'·'+chipTemplate(c).name:'空';
  });
  document.getElementById('fuseSlots').textContent='合成槽：'+names.join('  ＋  ');
  document.getElementById('fuseTip').textContent=
    '点击仓库芯片依次放入两槽 · 合成结果品质以较低者为基准，升阶概率低 · 红色仅 Boss 掉落';
}
document.getElementById('coreBtn').onclick=openCore;
document.getElementById('closeCoreBtn').onclick=closeCore;
document.getElementById('coreRotateBtn').onclick=()=>{CORE_VIEW.rot=CORE_VIEW.rot?0:1;CORE_VIEW.hover=null;renderCore();};
document.getElementById('fuseBtn').onclick=()=>{
  const [a,b]=CORE_VIEW.fuse;
  if(!a||!b){toast('请先从仓库选择两枚芯片放入合成槽',1400);return;}
  const res=fuseChips(a,b);
  if(!res.ok){toast(res.error,1600);return;}
  CORE_VIEW.fuse=[null,null];CORE_VIEW.sel=null;
  SFX.chip();renderCore();renderMainUI();
  toast('合成成功 · '+chipQ(res.chip).name+'品质 · '+res.chip.affixes.length+' 词条',1700);
};`;

const NEW_BLOCK=`/* ---------- 独立芯片合成界面 ---------- */
const FUSE_VIEW={a:null,b:null};
function fuseChipCard(chip,tag){
  const Q=chipQ(chip),t=chipTemplate(chip);
  return \`<div class="fsq" style="color:\${Q.color}">\${Q.name}品质</div>
    <div class="fsi">\${t.icon}</div>
    <div class="fsn">\${t.name}</div>
    <div class="fsa">\${chip.affixes.length} 词条 · \${tag}</div>\`;
}
function clearFuseSlot(slot){
  if(slot==='a')FUSE_VIEW.a=null;else FUSE_VIEW.b=null;
  renderFuse();
}
function renderFuse(){
  const aM=META.chips.find(x=>x.uid===FUSE_VIEW.a),bM=META.chips.find(x=>x.uid===FUSE_VIEW.b);
  const renderSlot=(elId,chip)=>{
    const el=document.getElementById(elId);
    if(!chip){el.className='fuseSlotCard';el.innerHTML='<div class="fsempty">＋ 空槽<br>点击下方芯片放入</div>';el.onclick=null;return;}
    el.className='fuseSlotCard filled';el.style.setProperty('--cc',chipQ(chip).color);
    el.innerHTML=fuseChipCard(chip,'点击移除');
    el.onclick=()=>clearFuseSlot(elId==='fuseSlotA'?'a':'b');
  };
  renderSlot('fuseSlotA',aM);renderSlot('fuseSlotB',bM);
  // 结果预览：品质以较低者为基准，低品质有升阶可能
  const pv=document.getElementById('fusePreview');
  if(aM&&bM){
    const ia=CHIP_Q_KEYS.indexOf(aM.q||'blue'),ib=CHIP_Q_KEYS.indexOf(bM.q||'blue');
    const lo=Math.min(ia,ib),base=CHIP_Q[CHIP_Q_KEYS[lo]];
    const mayUp=lo<2&&FUSE_UP[CHIP_Q_KEYS[lo]]>0;
    pv.innerHTML=\`<div style="font-size:30px">⚗</div><div style="font-size:12px">结果：\${base.name}\${mayUp?' 或更高':''}</div><div style="font-size:10px;color:var(--dim)">品质以较低者为基准</div>\`;
  }else pv.innerHTML='<div style="font-size:30px">？</div><div style="font-size:12px">放入两枚后预览</div>';
  document.getElementById('fuseRules').innerHTML=
    '规则：以两枚中<b style="color:#b07fff">较低品质</b>为基准；蓝 20% / 紫 10% 升阶，最高金；'+
    '<b style="color:#ff5470">红色为 Boss 限定，不可参与合成，也无法合成产出</b>。合成后原两枚消失，得到一枚随机词条芯片。';
  // 可选芯片池：全部未装配芯片
  const pool=document.getElementById('fusePool');pool.innerHTML='';
  const free=META.chips.filter(x=>!chipPlacement(x.uid));
  if(!free.length)pool.innerHTML='<div class="sskill emptyHint">仓库暂无可合成芯片 · 通关第 3 关起可获得</div>';
  free.forEach(chip=>{
    const Q=chipQ(chip),t=chipTemplate(chip),isRed=(chip.q||'blue')==='red';
    const picked=FUSE_VIEW.a===chip.uid||FUSE_VIEW.b===chip.uid;
    const el=document.createElement('div');
    el.className='fusePoolChip'+(picked?' picked':'')+(isRed?' locked':'');
    el.style.setProperty('--cc',Q.color);
    el.innerHTML=(isRed?'<div class="fbadge">Boss限定·不可合成</div>':'')+
      \`<div class="fq" style="color:\${Q.color}">\${Q.name}</div><div class="fi">\${t.icon}</div>\`+
      \`<div class="fn">\${t.name}</div><div class="fa">\${chip.affixes.length}词条 · \${t.size[0]}×\${t.size[1]}</div>\`;
    el.title=\`\${Q.name}品质 · \${t.name} · \${chip.affixes.length}词条\n\${chip.affixes.map(affixText).join('\n')}\`;
    el.onclick=()=>{
      if(isRed){toast('红色芯片为 Boss 限定，不可合成',1500);return;}
      if(FUSE_VIEW.a===chip.uid)FUSE_VIEW.a=null;
      else if(FUSE_VIEW.b===chip.uid)FUSE_VIEW.b=null;
      else if(!FUSE_VIEW.a)FUSE_VIEW.a=chip.uid;
      else if(!FUSE_VIEW.b)FUSE_VIEW.b=chip.uid;
      else{FUSE_VIEW.a=chip.uid;FUSE_VIEW.b=null;}
      renderFuse();
    };
    pool.appendChild(el);
  });
  const btn=document.getElementById('doFuseBtn');
  btn.style.opacity=(FUSE_VIEW.a&&FUSE_VIEW.b&&FUSE_VIEW.a!==FUSE_VIEW.b)?'1':'.5';
}
function openFuse(){
  if(!coreSystemUnlocked()){toast('通关第 3 关后解锁核心芯片系统',1600);return;}
  FUSE_VIEW.a=null;FUSE_VIEW.b=null;
  renderFuse();document.getElementById('fuseOverlay').classList.add('show');
}
function closeFuse(){
  document.getElementById('fuseOverlay').classList.remove('show');
  renderCore();renderMainUI();
}
document.getElementById('coreBtn').onclick=openCore;
document.getElementById('closeCoreBtn').onclick=closeCore;
document.getElementById('coreRotateBtn').onclick=()=>{CORE_VIEW.rot=CORE_VIEW.rot?0:1;CORE_VIEW.hover=null;renderCore();};
document.getElementById('coreFuseEntryBtn').onclick=openFuse;
document.getElementById('closeFuseBtn').onclick=closeFuse;
document.getElementById('doFuseBtn').onclick=()=>{
  const {a,b}=FUSE_VIEW;
  if(!a||!b){toast('请选择两枚不同的芯片',1400);return;}
  const res=fuseChips(a,b);
  if(!res.ok){toast(res.error,1600);return;}
  FUSE_VIEW.a=null;FUSE_VIEW.b=null;
  SFX.chip();renderFuse();renderCore();renderMainUI();
  toast('合成成功 · '+chipQ(res.chip).name+'品质 · '+res.chip.affixes.length+' 词条',1700);
};`;
rep(OLD_BLOCK, NEW_BLOCK, '替换合成面板为独立界面逻辑');

fs.writeFileSync(HTML,h);
console.log('HTML 写入完成，字节：',Buffer.byteLength(h));

// 同步提取主脚本
const re=/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi;let m,blocks=[];
while((m=re.exec(h)))blocks.push(m[1]);
fs.writeFileSync('C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/.workbuddy/zd_game.js',blocks[blocks.length-1]);
console.log('zd_game.js 已同步');
