/* 补丁组4：需求6芯片四品质 / 需求7合成 / 需求8掉落1~3
   蓝1~2词条 紫2~3 金4 红3~4且必含技能效果词缀
   合成：两枚→一枚随机，低→高概率低，红仅Boss掉落不可合成产生 */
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

/* ---------- 需求6：品质体系 + 词条抽取，插入在 CHIP_TPL_BY_ID 之后 ---------- */
rep(`const CHIP_TPL_BY_ID={};CHIP_TPLS.forEach(t=>CHIP_TPL_BY_ID[t.id]=t);`,
`/* 芯片品质：蓝1~2词条 / 紫2~3 / 金4 / 红3~4且必含1个技能效果词缀；红色仅 Boss 掉落 */
const CHIP_Q={
  blue: {name:'蓝', color:'#5aa9ff', min:1,max:2, w:52},
  purple:{name:'紫', color:'#b07fff', min:2,max:3, w:30},
  gold: {name:'金', color:'#ffd166', min:4,max:4, w:14},
  red:  {name:'红', color:'#ff5470', min:3,max:4, w:4},
};
const CHIP_Q_KEYS=['blue','purple','gold','red'];
const SKILL_AFFIX_KEYS=['skill','shape','start'];
function chipQ(chip){const q=chip&&chip.q;return CHIP_Q[q]||CHIP_Q.blue;}
/* 按品质抽取词缀：普通属性词缀 + 技能效果词缀（skill/shape/start）；红色至少含 1 个技能词缀 */
function rollAffixes(q){
  const Q=CHIP_Q[q]||CHIP_Q.blue;
  const n=Q.min+Math.floor(Math.random()*(Q.max-Q.min+1));
  const attrs=Object.keys(AFFIX_META).filter(k=>SKILL_AFFIX_KEYS.indexOf(k)<0);
  const out=[],used={};
  // 红色必带技能效果词缀
  if(q==='red'){
    const k=SKILL_AFFIX_KEYS[Math.floor(Math.random()*SKILL_AFFIX_KEYS.length)];
    out.push(rollOneAffix(k));used[k]=1;
  }
  const pool=attrs.concat(SKILL_AFFIX_KEYS);
  let guard=0;
  while(out.length<n&&guard++<40){
    const k=pool[Math.floor(Math.random()*pool.length)];
    if(used[k])continue;used[k]=1;out.push(rollOneAffix(k));
  }
  return out;
}
function rollOneAffix(key){
  const a={key};
  if(key==='shape'||key==='start'){
    a.v=1;a.skill=SKILL_IDS[Math.floor(Math.random()*SKILL_IDS.length)];
  }else if(key==='skill'){
    a.v=+(.14+Math.random()*.16).toFixed(3);a.skill=SKILL_IDS[Math.floor(Math.random()*SKILL_IDS.length)];
  }else{
    // 数值区间按词缀温和取值，避免高品质直接超模
    const base={dmg:.10,rate:.08,hp:.10,speed:.10,cd:.10,dr:.06,rage:.14,exp:.14,power:.09}[key]||.08;
    a.v=+(base*(.85+Math.random()*.4)).toFixed(3);
  }
  return a;
}
function rollQuality(boss){
  // Boss 掉落提升金/红权重；红色仅 Boss 关可获得
  if(boss){
    const r=Math.random()*100;
    return r<34?'blue':r<64?'purple':r<86?'gold':'red';
  }
  const r=Math.random()*100;
  return r<CHIP_Q.blue.w?'blue':r<CHIP_Q.blue.w+CHIP_Q.purple.w?'purple':'gold';
}
const CHIP_TPL_BY_ID={};CHIP_TPLS.forEach(t=>CHIP_TPL_BY_ID[t.id]=t);`,'插入品质体系与词缀抽取');

/* rollChip / grantChips 整体替换 */
rep(`function rollChip(){
  const r=Math.random(),area=r<.42?1:r<.78?2:4;
  const pool=CHIP_TPLS.filter(t=>t.size[0]*t.size[1]===area);
  const tpl=pool[Math.floor(Math.random()*pool.length)]||CHIP_TPLS[0];
  return {uid:'c'+Date.now().toString(36)+Math.floor(Math.random()*1e5).toString(36),tpl:tpl.id,
    affixes:tpl.affixes.map(a=>({...a,v:(a.key==='shape'||a.key==='start')?a.v:+(a.v*(.9+Math.random()*.2)).toFixed(3)}))};
}
function grantChips(n){
  const got=[];
  for(let i=0;i<n;i++){const c=rollChip();META.chips.push(c);got.push(c);}
  saveMeta();return got;
}`,
`function rollChip(opt){
  opt=opt||{};
  const q=opt.quality||rollQuality(!!opt.boss);
  const r=Math.random(),area=r<.42?1:r<.78?2:4;
  const pool=CHIP_TPLS.filter(t=>t.size[0]*t.size[1]===area);
  const tpl=pool[Math.floor(Math.random()*pool.length)]||CHIP_TPLS[0];
  return {uid:'c'+Date.now().toString(36)+Math.floor(Math.random()*1e5).toString(36),
    tpl:tpl.id,q,affixes:rollAffixes(q)};
}
function grantChips(n,opt){
  const got=[];
  for(let i=0;i<n;i++){const c=rollChip(opt);META.chips.push(c);got.push(c);}
  saveMeta();return got;
}
/* 芯片合成：两枚非装配芯片合成一枚随机芯片；品质取较低者基准，向上升阶概率低；不产红色 */
const FUSE_UP={blue:.20,purple:.10,gold:0,red:0};   // 低→高的升阶概率
function fuseQuality(qa,qb){
  const ia=CHIP_Q_KEYS.indexOf(qa||'blue'),ib=CHIP_Q_KEYS.indexOf(qb||'blue');
  let lo=Math.min(ia,ib);   // 以较低品质为基准，合成稀有度不会白嫖
  if(Math.random()<FUSE_UP[CHIP_Q_KEYS[lo]]&&lo<2)lo++;   // 最高升到金（index 2）
  return CHIP_Q_KEYS[lo];
}
function fuseChips(uidA,uidB){
  if(!uidA||!uidB||uidA===uidB)return {ok:false,error:'需选择两枚不同的芯片'};
  const a=META.chips.find(x=>x.uid===uidA),b=META.chips.find(x=>x.uid===uidB);
  if(!a||!b)return {ok:false,error:'芯片不存在'};
  if(chipPlacement(uidA)||chipPlacement(uidB))return {ok:false,error:'请先取下已装配的芯片'};
  if((a.q||'blue')==='red'||(b.q||'blue')==='red')return {ok:false,error:'红色芯片为 Boss 限定，不可参与合成'};
  const q=fuseQuality(a.q||'blue',b.q||'blue');
  META.chips=META.chips.filter(x=>x.uid!==uidA&&x.uid!==uidB);
  const c=rollChip({quality:q});META.chips.push(c);saveMeta();
  return {ok:true,quality:q,chip:c};
}`,'替换 rollChip/grantChips 并新增合成逻辑');

/* ---------- 需求8：掉落 1~3 个，Boss 关传 boss 标记 ---------- */
rep(`  // 通关奖励核心芯片：仅通关第 5 关起掉落；普通关 1 枚，Boss 卡点关 2 枚
  let chipLine='';
  if(win&&G.chapter+1>=CORE_CENTER_NEED){
    const got=grantChips(ch.gate?2:1);
    chipLine=\`<div style="margin-top:6px;color:#c8b6ff">获得核心芯片 ×\${got.length}（\${got.map(c=>chipTemplate(c).icon+' '+chipTemplate(c).name).join('、')}）· 可在主界面「核心芯片」中装配</div>\`;
  }`,
`  // 通关奖励核心芯片：仅通关第 5 关起掉落；每关 1~3 枚，Boss 卡点关有更高概率产出红品质
  let chipLine='';
  if(win&&G.chapter+1>=CORE_CENTER_NEED){
    const n=1+Math.floor(Math.random()*3);
    const got=grantChips(n,{boss:!!ch.gate});
    chipLine=\`<div style="margin-top:6px;color:#c8b6ff">获得核心芯片 ×\${got.length}（\${got.map(c=>chipQ(c).name+'·'+chipTemplate(c).name).join('、')}）· 可在主界面「核心芯片」中装配或合成</div>\`;
  }`,'掉落数量改为1~3并带品质');

/* ---------- 存档兼容：旧芯片无 q 字段，读取时按词缀数补 ---------- */
rep(`    chips:Array.isArray(o.chips)?o.chips.filter(c=>c&&CHIP_TPL_BY_ID[c.tpl]&&Array.isArray(c.affixes)).map(c=>({
      uid:String(c.uid||''),tpl:c.tpl,affixes:c.affixes.filter(a=>a&&AFFIX_META[a.key])
    })).filter(c=>c.uid):[],`,
`    chips:Array.isArray(o.chips)?o.chips.filter(c=>c&&CHIP_TPL_BY_ID[c.tpl]&&Array.isArray(c.affixes)).map(c=>{
      const af=c.affixes.filter(a=>a&&AFFIX_META[a.key]);
      const q=CHIP_Q[c.q]?c.q:(af.length>=4?'gold':af.length>=2?'purple':'blue');
      return {uid:String(c.uid||''),tpl:c.tpl,q,affixes:af};
    }).filter(c=>c.uid):[],`,'存档兼容补品质字段');

/* ---------- 需求6/7：UI 显示品质色 + 合成交互 ---------- */
rep(`const CORE_VIEW={sel:null,rot:0,hover:null,dragUid:null};`,
`const CORE_VIEW={sel:null,rot:0,hover:null,dragUid:null,fuse:[null,null]};`,'CORE_VIEW 加合成槽');

/* 已放置芯片：品质色 + 品质角标（逐行锚点，避开模板字符串中的 \n 字面量） */
rep(`    el.style.setProperty('--cc',t.color);
    el.innerHTML=\`<div class="ci">\${t.icon}</div><div class="cn">\${t.name}</div>\`;`,
`    const Q=chipQ(chip);
    el.style.setProperty('--cc',Q.color);
    el.innerHTML=\`<div class="cq" style="color:\${Q.color}">\${Q.name}</div><div class="ci">\${t.icon}</div><div class="cn">\${t.name}</div>\`;`,'已放置芯片显示品质');
rep('    el.title=`${t.icon} ${t.name} · ${w}×${h}', '    el.title=`${Q.name}品质 · ${t.icon} ${t.name} · ${w}×${h}', '已放置芯片 title 品质');

/* 仓库芯片：品质色 + 品质角标 + 词缀数（逐行锚点） */
rep(`    el.style.setProperty('--cc',t.color);
    el.draggable=true;`,
`    const Q=chipQ(chip);
    el.style.setProperty('--cc',Q.color);
    if(CORE_VIEW.fuse.indexOf(chip.uid)>=0)el.classList.add('sel');
    el.draggable=true;`,'仓库芯片品质色');
rep(`    el.innerHTML=\`<div class="bsz">\${t.size[0]}×\${t.size[1]}</div>
      <div class="bafx">\${'✦'.repeat(Math.min(2,chip.affixes.length))}</div>`,
`    el.innerHTML=\`<div class="bq" style="color:\${Q.color}">\${Q.name}</div>
      <div class="bsz">\${t.size[0]}×\${t.size[1]}</div>
      <div class="bafx">\${'✦'.repeat(Math.min(4,chip.affixes.length))}</div>`,'仓库芯片品质角标');
rep('    el.title=`${t.icon} ${t.name} · 真实规格 ', '    el.title=`${Q.name}品质 · ${t.icon} ${t.name} · ${chip.affixes.length}词条 · 真实规格 ', '仓库芯片 title 品质');

/* 仓库芯片点击：优先放入合成槽 */
rep(`    el.onclick=()=>{CORE_VIEW.sel=CORE_VIEW.sel===chip.uid?null:chip.uid;CORE_VIEW.hover=null;
      renderCore();paintCoreHover();};`,
`    el.onclick=()=>{
      // 合成模式下点击芯片放入合成槽（可再点取消）
      const fi=CORE_VIEW.fuse.indexOf(chip.uid);
      if(fi>=0)CORE_VIEW.fuse[fi]=null;
      else if(CORE_VIEW.fuse[0]===null)CORE_VIEW.fuse[0]=chip.uid;
      else if(CORE_VIEW.fuse[1]===null)CORE_VIEW.fuse[1]=chip.uid;
      else{CORE_VIEW.fuse=[chip.uid,null];}
      CORE_VIEW.sel=chip.uid;CORE_VIEW.hover=null;
      renderCore();paintCoreHover();renderFusePanel();};`,'仓库点击接入合成槽');

/* 选中提示栏：显示品质色 */
rep(`    tip.innerHTML=\`已选 <b style="color:\${t.color}">\${t.icon} \${t.name}</b>（\${w}×\${h}）· \${sel.affixes.map(affixText).join('、')}<br>可拖拽到核心格，或点击绿色格放置；红色格表示未解锁或重叠。点击已放置芯片可取下。\`;`,
`    tip.innerHTML=\`已选 <b style="color:\${chipQ(sel).color}">\${chipQ(sel).name}品质 · \${t.icon} \${t.name}</b>（\${w}×\${h}）· \${sel.affixes.map(affixText).join('、')}<br>可拖拽到核心格，或点击绿色格放置；红色格表示未解锁或重叠。点击已放置芯片可取下。\`;`,'选中提示显示品质');

/* renderCore 末尾调用合成面板刷新 */
rep(`  }else tip.innerHTML='可直接把仓库芯片拖到核心格，也可点击选中后再点格子。1×2 / 2×1 用「旋转朝向」切换；点击 🔒 格查看解锁条件。';
}`,
`  }else tip.innerHTML='可直接把仓库芯片拖到核心格，也可点击选中后再点格子。1×2 / 2×1 用「旋转朝向」切换；点击 🔒 格查看解锁条件。';
  renderFusePanel();
}
/* 芯片合成面板：两枚非装配芯片合成一枚随机芯片（红品质仅 Boss 掉落，不可合成） */
function renderFusePanel(){
  const box=document.getElementById('fusePanel');if(!box)return;
  const names=CORE_VIEW.fuse.map(uid=>{
    const c=META.chips.find(x=>x.uid===uid);
    return c?chipQ(c).name+'·'+chipTemplate(c).name:'空';
  });
  document.getElementById('fuseSlots').textContent='合成槽：'+names.join('  ＋  ');
  document.getElementById('fuseTip').textContent=
    '点击仓库芯片依次放入两槽 · 合成结果品质以较低者为基准，升阶概率低 · 红色仅 Boss 掉落';
}`,'renderCore 接入合成面板');

/* openCore 重置合成槽 */
rep(`  CORE_VIEW.sel=null;CORE_VIEW.rot=0;CORE_VIEW.hover=null;CORE_VIEW.dragUid=null;
  renderCore();document.getElementById('coreOverlay').classList.add('show');`,
`  CORE_VIEW.sel=null;CORE_VIEW.rot=0;CORE_VIEW.hover=null;CORE_VIEW.dragUid=null;CORE_VIEW.fuse=[null,null];
  renderCore();document.getElementById('coreOverlay').classList.add('show');`,'openCore 重置合成槽');

/* 合成按钮事件绑定 */
rep(`document.getElementById('coreRotateBtn').onclick=()=>{CORE_VIEW.rot=CORE_VIEW.rot?0:1;CORE_VIEW.hover=null;renderCore();};`,
`document.getElementById('coreRotateBtn').onclick=()=>{CORE_VIEW.rot=CORE_VIEW.rot?0:1;CORE_VIEW.hover=null;renderCore();};
document.getElementById('fuseBtn').onclick=()=>{
  const [a,b]=CORE_VIEW.fuse;
  if(!a||!b){toast('请先从仓库选择两枚芯片放入合成槽',1400);return;}
  const res=fuseChips(a,b);
  if(!res.ok){toast(res.error,1600);return;}
  CORE_VIEW.fuse=[null,null];CORE_VIEW.sel=null;
  SFX.chip();renderCore();renderMainUI();
  toast('合成成功 · '+chipQ(res.chip).name+'品质 · '+res.chip.affixes.length+' 词条',1700);
};`,'绑定合成按钮');

if(h===orig)throw new Error('没有任何改动');
fs.writeFileSync(HTML,h);
extract();
console.log('DONE 芯片组合完成，HTML',Buffer.byteLength(h,'utf8'),'字节');
