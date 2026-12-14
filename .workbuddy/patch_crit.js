/* 补丁 crit：新增完整暴击体系
   属性：critrate(暴击率,默认0/上限.75)、critdmg(暴击伤害倍率,默认1.5/上限4)
   接入：applyTalents 初值/属性节点累加、ATTR_POOL、AFFIX_META、rollOneAffix、
        CHIP_TPLS 暴击模板、applyChips、coreAffixSummary、damageZombie 暴击判定+金色跳字、
        renderStatus 面板。默认 0 暴击 → 既有数值平衡完全不变。
   注意：模板字符串内 ${ 需写成 \${ 避免被本脚本插值。 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');const orig=h;
function rep(oldS,newS,tag){
  const n=h.split(oldS).length-1;
  if(n!==1)throw new Error('['+tag+'] 锚点数量='+n+'（应为1）');
  h=h.replace(oldS,newS);console.log('OK',tag);
}

/* ---- 1. AFFIX_META 暴击词缀 ---- */
rep(`  power:{name:'技能增幅',fmt:v=>\`全部技能伤害 +\${Math.round(v*100)}%\`},`,
    `  power:{name:'技能增幅',fmt:v=>\`全部技能伤害 +\${Math.round(v*100)}%\`},
  critrate:{name:'致命准星',fmt:v=>\`暴击率 +\${Math.round(v*100)}%\`},
  critdmg: {name:'致命强化',fmt:v=>\`暴击伤害 +\${Math.round(v*100)}%\`},`,
    'AFFIX_META 暴击词缀');

/* ---- 2. 芯片模板：新增暴击率 1×1 与暴伤 2×1 ---- */
rep(`  {id:'servo', name:'轻量伺服',icon:'🦶',size:[1,1],tier:1,color:'#4fc3ff',affixes:[{key:'speed',v:.10}]},`,
    `  {id:'servo', name:'轻量伺服',icon:'🦶',size:[1,1],tier:1,color:'#4fc3ff',affixes:[{key:'speed',v:.10}]},
  {id:'scope', name:'致命准星',icon:'✦',size:[1,1],tier:1,color:'#fff36e',affixes:[{key:'critrate',v:.06}]},`,
    '芯片模板 暴击率');
rep(`  {id:'absorb',name:'吸能装甲',icon:'🛡️',size:[2,1],tier:2,color:'#7ee081',affixes:[{key:'dr',v:.10}]},`,
    `  {id:'absorb',name:'吸能装甲',icon:'🛡️',size:[2,1],tier:2,color:'#7ee081',affixes:[{key:'dr',v:.10}]},
  {id:'fatal',name:'致命核心',icon:'💥',size:[2,1],tier:2,color:'#ff5470',affixes:[{key:'critdmg',v:.25}]},`,
    '芯片模板 暴击伤害');

/* ---- 3. rollOneAffix 数值区间 ---- */
rep(`    const base={dmg:.10,rate:.08,hp:.10,speed:.10,cd:.10,dr:.06,rage:.14,exp:.14,power:.09}[key]||.08;`,
    `    const base={dmg:.10,rate:.08,hp:.10,speed:.10,cd:.10,dr:.06,rage:.14,exp:.14,power:.09,critrate:.05,critdmg:.15}[key]||.08;`,
    '词缀数值区间');

/* ---- 4. applyChips switch ---- */
rep(`        case 'power':t.power*=1+v;break;`,
    `        case 'power':t.power*=1+v;break;
        case 'critrate':t.critrate=Math.min(.75,t.critrate+v);break;
        case 'critdmg':t.critdmg=Math.min(4,t.critdmg+v);break;`,
    'applyChips 暴击');

/* ---- 5. ATTR_POOL 天赋词条（追加到末尾，节点数不变）---- */
rep(`  {key:'power',per:.035,name:'技能增幅',desc:'全部技能伤害 +3.5% / 点。'},
];`,
    `  {key:'power',per:.035,name:'技能增幅',desc:'全部技能伤害 +3.5% / 点。'},
  {key:'critrate',per:.03,name:'致命准星',desc:'暴击率 +3% / 点（上限 75%）。'},
  {key:'critdmg',per:.12,name:'致命强化',desc:'暴击伤害倍率 +0.12 / 点（上限 4.0 倍）。'},
];`,
    'ATTR_POOL 暴击词条');

/* ---- 6. applyTalents 初值 ---- */
rep(`  const t={dmg:1,rate:1,cd:1,speed:1,hp:1,rage:1,exp:1,dr:0,power:1,skill:{},shape:{},`,
    `  const t={dmg:1,rate:1,cd:1,speed:1,hp:1,rage:1,exp:1,dr:0,power:1,critrate:0,critdmg:1.5,skill:{},shape:{},`,
    'applyTalents 初值');

/* ---- 7. 属性节点累加分支 ---- */
rep(`    if(n.key==='cd')t.cd=Math.max(.40,t.cd*(1-v));
    else if(n.key==='dr')t.dr=Math.min(.6,t.dr+v);
    else t[n.key]=(t[n.key]||1)*(1+n.per*r);`,
    `    if(n.key==='cd')t.cd=Math.max(.40,t.cd*(1-v));
    else if(n.key==='dr')t.dr=Math.min(.6,t.dr+v);
    else if(n.key==='critrate')t.critrate=Math.min(.75,t.critrate+v);
    else if(n.key==='critdmg')t.critdmg=Math.min(4,t.critdmg+v);
    else t[n.key]=(t[n.key]||1)*(1+n.per*r);`,
    '属性节点累加暴击分支');

/* ---- 8. coreAffixSummary 面板词条汇总 ---- */
rep(`  pct('cd','技能冷却',true);pct('dr','受伤减免');pct('rage','蓄力效率');pct('exp','局内经验');pct('power','全技能伤害');`,
    `  pct('cd','技能冷却',true);pct('dr','受伤减免');pct('rage','蓄力效率');pct('exp','局内经验');pct('power','全技能伤害');
  pct('critrate','暴击率');pct('critdmg','暴击伤害');`,
    '芯片属性汇总暴击');

/* ---- 9. damageZombie 暴击判定 + 金色跳字 ---- */
rep(`  for(const [id,m] of acts){dmg*=m;synergyFX(id,z,dmg,owner);}
  z.hp-=dmg;
  z.hpFg.scale.x=Math.max(0,z.hp/z.maxHp);z.hpFg.position.x=-(1-z.hp/z.maxHp)*.55;
  if(dmg>=8||acts.length){
    const big=dmg>=60;
    const col=acts.length?'#ff9bd0':(big?'#fff3b0':color);
    numberFX(tmpV.copy(z.grp.position).add(new THREE.Vector3(0,2.2,0)),Math.round(dmg),col,big||acts.length);
  }`,
`  for(const [id,m] of acts){dmg*=m;synergyFX(id,z,dmg,owner);}
  // 暴击：读取伤害归属玩家的构筑，联机下各玩家独立结算
  let crit=false;
  const _ct=(G.players[owner]||{}).tal;
  const _cr=_ct&&_ct.critrate||0,_cdm=_ct&&_ct.critdmg||1.5;
  if(_cr>0&&Math.random()<_cr){dmg*=_cdm;crit=true;}
  z.hp-=dmg;
  z.hpFg.scale.x=Math.max(0,z.hp/z.maxHp);z.hpFg.position.x=-(1-z.hp/z.maxHp)*.55;
  if(crit){
    numberFX(tmpV.copy(z.grp.position).add(new THREE.Vector3(0,2.35,0)),Math.round(dmg),'#fff36e',true);
    if(G.time-(G.critFx||-99)>.12){addShake(.10);G.critFx=G.time;}
  }else if(dmg>=8||acts.length){
    const big=dmg>=60;
    const col=acts.length?'#ff9bd0':(big?'#fff3b0':color);
    numberFX(tmpV.copy(z.grp.position).add(new THREE.Vector3(0,2.2,0)),Math.round(dmg),col,big||acts.length);
  }`,
    'damageZombie 暴击');

/* ---- 10. 状态面板显示暴击属性 ---- */
rep(`    <div class="st"><div class="sl">子弹伤害</div><div class="sv" style="color:#ffd166">\${G.dmg}</div></div>`,
    `    <div class="st"><div class="sl">子弹伤害</div><div class="sv" style="color:#ffd166">\${G.dmg}</div></div>
    <div class="st"><div class="sl">暴击率</div><div class="sv" style="color:#fff36e">\${Math.round((G.tal.critrate||0)*100)}%</div></div>
    <div class="st"><div class="sl">暴击伤害</div><div class="sv" style="color:#fff36e">\${Math.round((G.tal.critdmg||1.5)*100)}%</div></div>`,
    '状态面板暴击');

fs.writeFileSync(HTML,h);
console.log('\n写入完成 HTML 字节:',Buffer.byteLength(h),'（原',Buffer.byteLength(orig),'）');
fs.writeFileSync('C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/.workbuddy/zd_game.js',
  (h.match(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)||[]).map(m=>m.replace(/^<script[^>]*>|<\/script>$/g,'')).pop());
console.log('zd_game.js 已同步');
