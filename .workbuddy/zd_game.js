
if(!window.THREE)document.getElementById('fallback').style.display='flex';
window.__moduleLoaded = true;

/* ============================================================
   1. CONFIG & DATA
   ============================================================ */
const CFG = {
  bulletDamage: 18, fireInterval: 0.25, bulletSpeed: 26, bulletRange: 34, acquireRange: 44, bulletSplash: 1.6,
  expBase: 440, expGrowth: 1.45, maxLevel: 5, totalWaves: 10, waveBreak: 5,
  ultKills: 150, ultMaxUses: 2,  // 大招按击杀数蓄力，单局最多释放 2 次
  laneHalfWidth: 8, spawnZ: -40, defenseZ: 0.2, turretZ: 2,
  moveRange: 6.5, moveSpeed: 7,  // 扩大横移空间（战场半宽 8，留 1.5 边距），便于横向躲弹
  enemyFireGap: 1.15, enemyRangedMul: 0.85,  // 弹幕稀疏：射击间隔×1.15、远程怪占比×0.85
  chainGap:.18, fxLifeMul:1.3, clearHold:1.5,  // 闪电链跳间间隔 / 全局特效寿命倍率 / 清场结算缓冲
};

// 两个角色：数值、专属初始技能、外观
const HEROES = {
  fortress:{
    name:'重炮堡垒', icon:'🛡️', tag:'高血量 · 单发重击 · 慢射速',
    hp:140, damage:32, fireInterval:.35, moveSpeed:5.5, skillCd:0.85,
    startSkill:'explosion',
    ultimate:{name:'天罚轨道炮', icon:'🌠', color:'#ffd166',
      desc:'清除全屏敌方弹幕，对全场僵尸降下 620 点轨道炮轰击并重创幸存者。'},
    skins:[
      {name:'熔岩橙', color:0xb5623a, accent:0xff9b42},
      {name:'铁灰',   color:0x5b6472, accent:0x9fb4c8},
    ],
  },
  ranger:{
    name:'疾风游骑兵', icon:'⚡', tag:'低血量 · 高射速 · 高机动',
    hp:85, damage:17, fireInterval:.15, moveSpeed:10.5, skillCd:1.0,
    startSkill:'drone',
    ultimate:{name:'疾风无限弹幕', icon:'⚡', color:'#4fc3ff',
      desc:'8 秒内射速 ×3.6、伤害 ×2.4、子弹穿透 4 个目标，移动加速且敌方弹道减速。'},
    skins:[
      {name:'深空蓝', color:0x3a6ea8, accent:0x4fc3ff},
      {name:'青柠',   color:0x5a9e7a, accent:0x8ff0a4},
    ],
  },
};

const ZT = {
  normal: { hp:40,   speed:2, dmg:8,  exp:10,  color:0x7fae63, scale:0.95, name:'普通僵尸' },
  fast:   { hp:20,   speed:4.8, dmg:5,  exp:8,   color:0xb6d36b, scale:0.62, name:'疾行僵尸' },
  tank:   { hp:200,  speed:0.7, dmg:20, exp:30,  color:0x63757e, scale:1.85, name:'装甲僵尸' },
  /* 新增 10 种普通怪：按关卡逐步加入常规尸潮；以基础数值与轮廓区分，不占用精英机制 */
  crawler:{ hp:28,  speed:4.2, dmg:6,  exp:9,  color:0x8a9b58, scale:0.52, name:'爬行僵尸',
            trait:'低姿快速 · 低生命', desc:'贴着地面快速爬行的轻型僵尸，生命较低，但比普通僵尸更快逼近。' },
  brute:{ hp:160,  speed:0.95, dmg:22, exp:26, color:0x9a664e, scale:1.55, name:'蛮力僵尸',
            trait:'高伤慢速 · 强壮体型', desc:'双臂粗壮的近战僵尸，移动缓慢，抵达防线后造成较高伤害。' },
  bone:{ hp:75,   speed:2.4, dmg:11, exp:16, color:0xd7d0ae, scale:0.78, name:'骸骨僵尸',
            trait:'均衡轻型 · 白骨轮廓', desc:'血肉腐朽后的骸骨个体，生命与速度均衡，常以混编方式进入尸潮。' },
  soldier:{ hp:120, speed:1.85, dmg:15, exp:20, color:0x5d7482, scale:1.15, name:'感染士兵',
            trait:'制式护甲 · 稳定推进', desc:'仍穿着残破作战服的感染者，拥有较均衡的生命、速度和近战伤害。' },
  ghoul:{ hp:90,   speed:3.6, dmg:14, exp:20, color:0xb65f6d, scale:0.85, name:'食尸鬼',
            trait:'利爪突袭 · 中低生命', desc:'以锋利前爪快速突进的轻型猎食者，需要优先清理以避免防线承压。' },
  bloated:{ hp:280, speed:0.55, dmg:26, exp:36, color:0x879553, scale:2, name:'臃肿僵尸',
            trait:'高生命 · 迟缓重压', desc:'躯体异常膨胀的重型僵尸，推进缓慢但十分耐打，适合作为火力检验目标。' },
  stalker:{ hp:105, speed:5.2, dmg:16, exp:24, color:0x4f536e, scale:0.66, name:'潜行猎手',
            trait:'高速低姿 · 暗影轮廓', desc:'披着暗影残衣的敏捷僵尸，体型较小、移动迅速，容易藏在大型怪身后。' },
  frost:{ hp:180,  speed:1.2, dmg:18, exp:28, color:0x7bb3c9, scale:1.25, name:'冻土僵尸',
            trait:'冰晶外壳 · 耐寒躯壳', desc:'肩背凝结着冰晶的僵尸，以较高生命和稳定速度持续推进。' },
  berserker:{ hp:210, speed:2.6, dmg:26, exp:32, color:0xb84e3c, scale:1.35, name:'暴虐僵尸',
            trait:'高攻推进 · 双角重肩', desc:'肌肉与角质异常增生的攻击型僵尸，兼具较高伤害和不俗推进速度。' },
  husk:{ hp:340,  speed:0.8, dmg:30, exp:42, color:0x8b7358, scale:1.7, name:'荒芜尸壳',
            trait:'厚重岩壳 · 后期高压', desc:'覆盖岩质硬壳的后期普通怪，生命与近战伤害均较高，是末期的稳定压力来源。' },
  // 6 个首领：分别镇守第 5/10/15/20/25/30 关卡点，机制各不相同；血量/伤害约为普通怪的 150 倍以上
  boss1:{ hp:6000, speed:0.55, dmg:110, exp:400, color:0x9b3b57, scale:3.5, name:'熔骸巨兽', boss:true,
          trait:'超高血量 · 缓慢重击', desc:'熔岩淬炼的巨型尸骸，血量是普通僵尸的 150 倍，一记重击足以致命。' },
  boss2:{ hp:5200, speed:1.1, dmg:0, exp:420, color:0x6fd8ff, scale:3, name:'霜寒女妖', boss:true,
          ranged:true, stopZ:-30, shotCd:2.0, shotDmg:30, projSpeed:10, projColor:0x9fe8ff, projSize:.44, burst:2, aimT:1.15, firstDelay:.4,
          trait:'冰弹双连 · 间隔压制', desc:'远程连发两枚高伤冰蓝弹，弹道间留有可穿越的空隙，横移即可规避。' },
  boss3:{ hp:5800, speed:5, dmg:85, exp:450, color:0xffc23a, scale:3, name:'雷影疾王', boss:true,
          trait:'高速冲锋 · 迅雷逼近', desc:'速度远超同类首领且伤害翻倍，瞬间冲到防线，逼迫玩家精准走位。' },
  boss4:{ hp:6800, speed:0.6, dmg:70, exp:480, color:0x6fd88f, scale:3.3, name:'腐化母巢', boss:true,
          split:true, splitCount:6,
          trait:'死亡分裂 · 尸潮再生', desc:'被击杀时炸裂为 6 只分裂体，清场节奏被打断，需留好爆发技能。' },
  boss5:{ hp:5600, speed:0.85, dmg:0, exp:520, color:0xb07fff, scale:3.2, name:'暗影狙神', boss:true,
          ranged:true, stopZ:-35, shotCd:2.4, shotDmg:130, projSpeed:17, projColor:0xd0a0ff, projSize:.64, aimT:1.6, firstDelay:.6,
          trait:'致命狙击 · 一击重创', desc:'长时间蓄力后射出超高伤害紫电狙击弹，预警线明显，务必横移躲开。' },
  boss6:{ hp:9500, speed:0.9, dmg:140, exp:900, color:0xff5b3b, scale:3.8, name:'终焉尸王', boss:true,
          deathNova:true, deathNovaDmg:120, deathNovaRadius:8,
          trait:'最终首领 · 死亡冲击', desc:'所有灾厄的源头，血量与伤害冠绝全场；倒下时引发可横移躲避的终结冲击。' },
  shooter:{ hp:170,  speed:1.8, dmg:0,  exp:24,  color:0xb07fd0, scale:1.05, name:'吐酸僵尸',
            ranged:true, stopZ:-32, shotCd:3.6, shotDmg:16, projSpeed:9, projColor:0xa6ff5c, projSize:.34, firstDelay:.35 },  // 远程：进入射程即驻足开火
  spitter:{ hp:130,  speed:3.3, dmg:0,  exp:20,  color:0x62c9a8, scale:0.7, name:'腐蚀喷吐者',
            ranged:true, stopZ:-30, shotCd:3.0, shotDmg:10, projSpeed:10, projColor:0x7dffb0, projSize:.26, firstDelay:.25 }, // 单发速射·低伤（已取消扇形双发）
  sniper: { hp:210,  speed:1.4, dmg:0,  exp:34,  color:0x8a6fd0, scale:1.2, name:'暗影狙击手',
            ranged:true, stopZ:-34, shotCd:4.0, shotDmg:32, projSpeed:13, projColor:0xd0a0ff, projSize:.42, aimT:1.4, firstDelay:.5 }, // 蓄力久·高伤慢弹·低频
  bomber: { hp:50,   speed:3.8, dmg:0,  exp:18,  color:0xe08b3a, scale:1.05, name:'自爆僵尸',
            suicide:true, blastDmg:26, blastRadius:3.4 },                    // 靠近角色蓄力后自爆
  splitter:{hp:90,  speed:1.9, dmg:9,  exp:22,  color:0x5fa89b, scale:1.1, name:'分裂僵尸',
            split:true },                                                    // 死亡分裂出 2 只小僵尸
  spawn:  { hp:18,   speed:4, dmg:4,  exp:5,   color:0x8fd0b8, scale:0.45, name:'分裂体' },
  /* 10 只精英怪：从第 3 关起在每关第 5 / 8 波登场，能力各不相同；血量/伤害约为普通怪的 12~30 倍 */
  elite1:{ hp:1300, speed:1, dmg:42, exp:180, color:0xff8a5c, scale:2.2, name:'铁幕督军', elite:true,
           armor:.65, trait:'子弹减伤 65%', desc:'重甲正面硬吃火力，需靠爆炸/火焰等技能绕过减伤。' },
  elite2:{ hp:1050, speed:0.85, dmg:30, exp:170, color:0x8fd07a, scale:2.1, name:'腐囊母体', elite:true,
           split:true, splitCount:8, trait:'死亡分裂 8 只', desc:'击杀后炸出一大群分裂体，清场节奏被打断。' },
  elite3:{ hp:700,  speed:2.8, dmg:0,  exp:160, color:0xff6a2a, scale:1.95, name:'熔火自爆者', elite:true,
           suicide:true, blastDmg:110, blastRadius:5.8, trait:'超大范围自爆', desc:'冲到防线后引爆，伤害与范围远大于普通自爆僵尸，横移距离要更大。' },
  elite4:{ hp:1150, speed:1.25, dmg:0,  exp:190, color:0x9fe8ff, scale:2.15, name:'霜弹术士', elite:true,
           ranged:true, stopZ:-29, shotCd:2.3, shotDmg:26, projSpeed:9, projColor:0x9fe8ff, projSize:.38, burst:3, aimT:1.15, firstDelay:.3,
           trait:'三连发冰弹', desc:'一次喷出三枚扇形冰弹，弹道间留有空隙，弹速慢但单点伤害更高。' },
  elite5:{ hp:1000, speed:3.4, dmg:44, exp:180, color:0xffd166, scale:2.05, name:'狂血撕裂者', elite:true,
           enrageAt:.45, trait:'残血狂暴', desc:'血量低于 45% 后移动速度大幅提升，残局补刀要果断。' },
  elite6:{ hp:1600, speed:0.8, dmg:36, exp:220, color:0xb6e36b, scale:2.3, name:'蜂巢母虫', elite:true,
           summon:true, summonCd:4.5, summonCount:4, trait:'高速召唤分裂体', desc:'每 4.5 秒召唤 4 只小僵尸，拖得越久场面越乱。' },
  elite7:{ hp:1300, speed:1.1, dmg:38, exp:210, color:0x7ee0c0, scale:2.15, name:'腐化医官', elite:true,
           healPulse:true, healCd:4, healAmt:180, healRadius:7, trait:'强效周期治疗', desc:'每 4 秒为周围僵尸大量回血，优先集火打断治疗节奏。' },
  elite8:{ hp:1400, speed:1, dmg:40, exp:230, color:0x8ab4ff, scale:2.2, name:'磁暴装甲', elite:true,
           shieldMax:450, shieldRegen:30, trait:'厚重大范围护盾', desc:'450 点护盾吸收伤害并快速再生，需要持续输出压穿。' },
  elite9:{ hp:1250, speed:1, dmg:0,  exp:240, color:0xd0a0ff, scale:2.2, name:'蚀骨狙击手', elite:true,
           ranged:true, stopZ:-36, shotCd:3.0, shotDmg:112, projSpeed:15, projColor:0xd0a0ff, projSize:.54, aimT:1.7, firstDelay:.6,
           trait:'致命慢速狙击', desc:'长时间蓄力后射出高伤紫弹，预警明显，横移可完全躲开。' },
  elite10:{hp:1450, speed:1.3, dmg:48, exp:250, color:0xff9bd0, scale:2.35, name:'哀嚎亡魂', elite:true,
           auraSpeed:1.45, deathBlast:90, blastRadius:6.5, trait:'亡者加速光环 · 死亡冲击', desc:'周围僵尸移动更快，倒下时还会释放高伤冲击波。' },
};
/* 精英投放表：10 只精英的首次登场关卡与波次；之后按关卡循环复用，数值随关卡难度成长 */
const ELITE_FIRST=[
  {level:3,wave:5,id:'elite1'}, {level:3,wave:8,id:'elite2'},
  {level:5,wave:5,id:'elite3'}, {level:5,wave:8,id:'elite4'},
  {level:7,wave:5,id:'elite5'}, {level:7,wave:8,id:'elite6'},
  {level:9,wave:5,id:'elite7'}, {level:9,wave:8,id:'elite8'},
  {level:11,wave:5,id:'elite9'},{level:11,wave:8,id:'elite10'},
];
function eliteFor(level,wave){
  const hit=ELITE_FIRST.find(e=>e.level===level&&e.wave===wave);
  if(hit)return hit.id;
  return ELITE_FIRST[((level-3)*2+(wave===8?1:0)+10*10)%10].id;
}
/* 新增普通怪解锁表：每 3 关引入一种，覆盖第 2~29 关；首次开放关的第 1 波保底出现 */
const NORMAL_UNLOCKS=[
  {level:2, id:'crawler', weight:18},
  {level:5, id:'brute', weight:12},
  {level:8, id:'bone', weight:16},
  {level:11,id:'soldier',weight:14},
  {level:14,id:'ghoul',weight:15},
  {level:17,id:'bloated',weight:11},
  {level:20,id:'stalker',weight:13},
  {level:23,id:'frost',weight:12},
  {level:26,id:'berserker',weight:11},
  {level:29,id:'husk',weight:10},
];
function newNormalAt(level){const e=NORMAL_UNLOCKS.find(x=>x.level===level);return e?e.id:null;}
function normalPool(level,wave){
  const pool=[
    {id:'normal',weight:32},
    {id:'fast',wave:2,weight:22},
    {id:'tank',level:2,wave:4,weight:13},
    ...NORMAL_UNLOCKS,
  ].filter(e=>level>=(e.level||1)&&wave>=(e.wave||1));
  const newest=Math.max(...NORMAL_UNLOCKS.filter(e=>e.level<=level).map(e=>e.level),0);
  return pool.map(e=>({...e,weight:e.weight*(e.level===newest?1.55:1)}));
}
function pickNormalType(level,wave,rand=Math.random){
  const pool=normalPool(level,wave),total=pool.reduce((s,e)=>s+e.weight,0);
  let roll=rand()*total;
  for(const e of pool){roll-=e.weight;if(roll<0)return e.id;}
  return pool.length?pool[pool.length-1].id:'normal';
}

/* 图鉴元数据：给每只怪补充图标 / 类别 / 首次登场。未标注数据的怪按默认规则生成。 */
const CODEX_META={
  normal:{icon:'🧟',cat:'普通',where:'第 1 关起 · 任意波次'},
  fast:{icon:'🏃',cat:'普通',where:'第 1 关起 · 混入尸潮'},
  tank:{icon:'🛡️',cat:'普通',where:'第 2 关起 · 中后期波次'},
  crawler:{icon:'🐛',cat:'普通',where:'第 2 关解锁 · 常规尸潮'},
  brute:{icon:'🦾',cat:'普通',where:'第 5 关解锁 · 常规尸潮'},
  bone:{icon:'💀',cat:'普通',where:'第 8 关解锁 · 常规尸潮'},
  soldier:{icon:'🪖',cat:'普通',where:'第 11 关解锁 · 常规尸潮'},
  ghoul:{icon:'🐾',cat:'普通',where:'第 14 关解锁 · 常规尸潮'},
  bloated:{icon:'🫄',cat:'普通',where:'第 17 关解锁 · 常规尸潮'},
  stalker:{icon:'🌒',cat:'普通',where:'第 20 关解锁 · 常规尸潮'},
  frost:{icon:'🧊',cat:'普通',where:'第 23 关解锁 · 常规尸潮'},
  berserker:{icon:'😈',cat:'普通',where:'第 26 关解锁 · 常规尸潮'},
  husk:{icon:'🪨',cat:'普通',where:'第 29 关解锁 · 常规尸潮'},
  shooter:{icon:'🧪',cat:'远程',where:'第 2 关起 · 驻足吐酸'},
  spitter:{icon:'💧',cat:'远程',where:'第 2 关起 · 速射喷吐'},
  sniper:{icon:'🎯',cat:'远程',where:'第 3 关起 · 蓄力狙击'},
  bomber:{icon:'💣',cat:'特殊',where:'第 2 关起 · 近身自爆'},
  splitter:{icon:'🧬',cat:'特殊',where:'第 2 关起 · 死亡分裂'},
  spawn:{icon:'🦠',cat:'特殊',where:'由分裂怪 / 母体生成'},
  boss1:{icon:'🌋',cat:'首领',where:'第 5 关 · 最终波'},
  boss2:{icon:'❄️',cat:'首领',where:'第 10 关 · 最终波'},
  boss3:{icon:'⚡',cat:'首领',where:'第 15 关 · 最终波'},
  boss4:{icon:'🍄',cat:'首领',where:'第 20 关 · 最终波'},
  boss5:{icon:'🌑',cat:'首领',where:'第 25 关 · 最终波'},
  boss6:{icon:'👑',cat:'首领',where:'第 30 关 · 最终波'},
  elite1:{icon:'🛡️',cat:'精英',where:'第 3 关 · 第 5 波'},
  elite2:{icon:'🫧',cat:'精英',where:'第 3 关 · 第 8 波'},
  elite3:{icon:'🔥',cat:'精英',where:'第 5 关 · 第 5 波'},
  elite4:{icon:'❄️',cat:'精英',where:'第 5 关 · 第 8 波'},
  elite5:{icon:'🩸',cat:'精英',where:'第 7 关 · 第 5 波'},
  elite6:{icon:'🐝',cat:'精英',where:'第 7 关 · 第 8 波'},
  elite7:{icon:'⚕️',cat:'精英',where:'第 9 关 · 第 5 波'},
  elite8:{icon:'🧲',cat:'精英',where:'第 9 关 · 第 8 波'},
  elite9:{icon:'🏹',cat:'精英',where:'第 11 关 · 第 5 波'},
  elite10:{icon:'👻',cat:'精英',where:'第 11 关 · 第 8 波'},
};
const CODEX_CATS=['全部','普通','远程','特殊','精英','首领'];
/* 遭遇记录随存档保留：META.codexSeen 为怪物 id 数组 */
function markSeen(id){if(!Array.isArray(META.codexSeen))META.codexSeen=[];if(!META.codexSeen.includes(id)){META.codexSeen.push(id);saveMeta();}}
function isSeen(id){return !!(META.codexSeen&&META.codexSeen.includes(id));}

/* 新手保护系数：首个卡点（第5关）之前的 4 关，弹幕数量与伤害逐级递减。
   第1关几乎无远程、伤害极低；到第4关接近正常；第5关起满值，卡点威胁完整保留。 */
const NOVICE_GUARD=[0.18,0.38,0.60,0.82];
function noviceGuard(){return G.chapter<NOVICE_GUARD.length?NOVICE_GUARD[G.chapter]:1;}

const SKILLS = {
  explosion:{ name:'范围爆炸弹', icon:'💥', color:'#ff9b42', kind:'爆破',
    desc:(l)=>`向僵尸密集处投弹，爆炸半径 ${(3+(l-1)*.5).toFixed(1)}，伤害 ${80+(l-1)*40}` },
  ice:      { name:'冰暴发生器', icon:'❄️', color:'#7fdcff', kind:'冰系',
    desc:(l)=>`范围 ${(4+(l-1)*.5).toFixed(1)} 冰冻 ${(1.5+(l-1)*.3).toFixed(1)}s，冷却 ${Math.max(3,9-(l-1)*.8).toFixed(1)}s` },
  electric: { name:'电磁穿刺', icon:'⚡', color:'#9ad8ff', kind:'电磁',
    desc:(l)=>`直线穿透 ${3+(l-1)} 个目标，每个 ${60+(l-1)*30} 伤害` },
  chain:    { name:'闪电链', icon:'🌩️', color:'#7ce8ff', kind:'连锁',
    desc:(l)=>`电弧在 ${3+(l-1)} 个随机目标间依次跳跃，首击 ${52+(l-1)*26} 伤害，每跳衰减 18%（总伤害不变）` },
  fire:     { name:'燃油弹', icon:'🔥', color:'#ff7043', kind:'火系',
    desc:(l)=>`燃烧半径 ${(3+(l-1)*.4).toFixed(1)}，${20+(l-1)*10} 伤害/秒，持续 ${(3+(l-1)*.5).toFixed(1)}s` },
  drone:    { name:'无人机', icon:'🛸', color:'#c8b6ff', kind:'召唤', passive:true,
    desc:(l)=>`${l} 架无人机环绕炮台，自动锁定射击，射速随等级提升` },
  laser:    { name:'激光炮', icon:'🔺', color:'#ff5b8a', kind:'光束',
    desc:(l)=>`锁定最前方僵尸持续照射 1.6s，每秒 ${45+(l-1)*22} 伤害并击穿路径上所有目标` },
  shockwave:{ name:'冲击波', icon:'💫', color:'#ffd166', kind:'控制',
    desc:(l)=>`以炮台为中心推开并伤害周围僵尸，半径 ${5+(l-1)*.8}，伤害 ${30+(l-1)*18}` },
  magnet:   { name:'引力场', icon:'🌀', color:'#8a7bff', kind:'控制',
    desc:(l)=>`在密集处制造引力场 ${3+(l-1)*.6}s，聚集僵尸并每秒 ${18+(l-1)*10} 伤害` },
  heal:     { name:'纳米修复', icon:'💚', color:'#7ee081', kind:'辅助',
    desc:(l)=>`立即恢复角色 ${18+(l-1)*10} 点生命，并提升最大生命 ${6+(l-1)*4}` },
};
const SKILL_IDS = Object.keys(SKILLS);

/* 技能联动：组合达成后产生 1+1>2 的效果 */
const SYNERGIES = [
  {id:'iceburst', name:'冰爆碎裂', icon:'💥❄️', need:['ice','explosion'],
    desc:'冰冻目标被爆炸弹命中：伤害 ×2，碎冰溅射周围僵尸并立即解冻。'},
  {id:'steam', name:'蒸汽爆破', icon:'🔥❄️', need:['fire','ice'],
    desc:'燃烧区域内的冰冻目标瞬间汽化，引发范围蒸汽冲击并解冻。'},
  {id:'conduct', name:'连锁导电', icon:'⚡🔥', need:['electric','fire'],
    desc:'电磁穿刺命中燃烧目标：伤害 ×1.8，电弧跳跃至附近燃烧僵尸。'},
  {id:'fusion', name:'引力聚变', icon:'🌀💥', need:['magnet'], any:['explosion','fire'],
    desc:'引力场内的目标承受爆炸与燃烧伤害 ×1.6。'},
  {id:'resonance', name:'激光共振', icon:'🔺🛸', need:['laser','drone'],
    desc:'无人机标记的目标被激光命中：伤害 ×1.5，标记立即消耗。'},
  {id:'frostwave', name:'冲击冰封', icon:'💫❄️', need:['shockwave','ice'],
    desc:'冲击波推开的僵尸被附加 1 秒冰冻，控制链延长。'},
  {id:'superconduct', name:'超导冻结', icon:'🌩️❄️', need:['chain','ice'],
    desc:'闪电链命中冰冻目标时伤害 ×1.6，并沿链传导 0.4 秒冻结。'},
];
function synergyActive(s){
  return s.need.every(id=>skillLevel(id)>0) && (!s.any||s.any.some(id=>skillLevel(id)>0));
}
// 选中某技能后「将激活」的联动：模拟拥有该技能，且当前尚未激活
function newLinksFrom(id){
  const sim=sid=>sid===id?1:skillLevel(sid);
  return SYNERGIES.filter(s=>!synergyActive(s)&&s.need.every(sim)&&(!s.any||s.any.some(sim)));
}

/* 地形：每局随机一种，技能与炮台数值按倍率实时增减 */
const TERRAIN = {
  lava:{ name:'熔岩裂隙', icon:'🌋', color:'#ff7043', ground:0x33221f, fog:0x1a0f0d, grid:0x6b3a28, accent:0xff6a2a,
    desc:'岩浆裂谷横贯战场。高温使爆炸与燃油产生连锁燃烧，但冰系技能会被迅速蒸发。',
    mods:{bullet:1,explosion:1.45,fire:1.45,ice:.55,electric:1,chain:.8,laser:1,shockwave:1,magnet:1,drone:1,cd:1,speed:1,rate:1},
    good:['explosion','fire'], bad:['ice'], env:'lava' },
  frost:{ name:'极寒苔原', icon:'❄️', color:'#7fdcff', ground:0x24333c, fog:0x0d1820, grid:0x4a6b7d, accent:0x7fdcff,
    desc:'冻土覆盖战场。冰暴的范围与冰冻时长大幅提升，火焰被低温压制，僵尸行动也随之迟缓。',
    mods:{bullet:1,explosion:1,fire:.7,ice:1.5,electric:1.1,chain:1.3,laser:1,shockwave:1,magnet:1,drone:1,cd:1,speed:.9,rate:1},
    good:['ice','electric'], bad:['fire'], env:'frost' },
  storm:{ name:'雷暴高地', icon:'⛈️', color:'#9ad8ff', ground:0x252c3d, fog:0x101426, grid:0x4a5580, accent:0x9ad8ff,
    desc:'高空电荷密集。电磁与激光获得强增幅，全技能冷却缩短，但常规子弹会被磁场干扰。',
    mods:{bullet:.85,explosion:1,fire:1,ice:1,electric:1.45,chain:1.5,laser:1.45,shockwave:1,magnet:1.15,drone:1,cd:.82,speed:1,rate:1},
    good:['electric','laser','magnet'], bad:['bullet'], env:'storm' },
  swamp:{ name:'腐化沼泽', icon:'🪷', color:'#8ff0a4', ground:0x23332c, fog:0x0d1812, grid:0x42604a, accent:0x8ff0a4,
    desc:'泥沼拖慢僵尸推进，引力场与冲击波在软泥中扩散得更远，但炮台装填速度下降。',
    mods:{bullet:1,explosion:1,fire:1,ice:1,electric:1,chain:1,laser:1,shockwave:1.4,magnet:1.35,drone:1,cd:1,speed:.78,rate:.85},
    good:['shockwave','magnet'], bad:['rate'], env:'swamp' },
  ruins:{ name:'废墟都市', icon:'🏙️', color:'#ffd166', ground:0x2d3138, fog:0x11151b, grid:0x515a66, accent:0xffd166,
    desc:'断壁残垣形成高低差。炮台视野开阔，子弹与无人机获得加成；狭窄空间削弱爆炸范围，技能冷却略增。',
    mods:{bullet:1.3,explosion:.8,fire:1,ice:1,electric:1,chain:1,laser:1,shockwave:1,magnet:1,drone:1.4,cd:1.12,speed:1,rate:1},
    good:['bullet','drone'], bad:['explosion','cd'], env:'ruins' },
};
const TERRAIN_KEYS=Object.keys(TERRAIN);
function tmod(k){const v=TERRAIN[G.terrain].mods[k];return v===undefined?1:v;}

/* 30 个关卡：每 5 关一章，章末（第 5/10/15/20/25/30 关）为难度卡点并镇守 1 名首领。
   难度采用「平缓爬升 → 卡点尖峰 → 小幅回落」的锯齿曲线：非卡点关稳步推进，卡点关才显著变难。
   首个卡点（第5关）前的关卡额外递减式降血，确保首次游戏（无天赋）能顺畅推进至卡点再失败。
   hpM/dmgM/spdM：僵尸血量/伤害/速度倍率；add：每波额外怪物数；stars：难度星级(≤5) */
const GATE_EVERY=5;                                  // 每隔 5 关一个卡点
const GATE_BOSSES=['boss1','boss2','boss3','boss4','boss5','boss6'];
const CH_NAMES={
  lava :['熔岩裂隙','熔岩深谷','熔岩炼狱','赤焰熔炉','熔火核心','熔岩终焉'],
  frost:['极寒苔原','冰封荒原','永冻极地','霜寒禁土','万古冰川','极寒终焉'],
  storm:['雷暴高地','雷霆高原','雷鸣天穹','紫电极巅','雷神殿宇','雷霆终焉'],
  swamp:['腐化沼泽','瘴气林泽','腐化深渊','毒瘴死沼','腐化母巢','腐化终焉'],
  ruins:['废墟都市','断壁残垣','失落之城','末日废墟','埋骨之都','废墟终焉'],
};
const CH_SUB={
  lava:'爆炸/燃油灼烧增幅 · 冰系受抑', frost:'冰暴控制增幅 · 火焰受抑',
  storm:'电磁/激光增幅 · 子弹受扰', swamp:'引力/冲击波增幅 · 装填受抑',
  ruins:'子弹/无人机增幅 · 爆炸受抑',
};
const CHAPTERS=Array.from({length:30},(_,i)=>{
  const tier=Math.floor(i/GATE_EVERY);           // 章序号 0..5
  const isGate=(i+1)%GATE_EVERY===0;             // 章末卡点
  // 地形按章错开，令 6 个首领分布在不同地形
  const terrain=TERRAIN_KEYS[(i+tier)%TERRAIN_KEYS.length];
  const boss=isGate?GATE_BOSSES[Math.min(tier,GATE_BOSSES.length-1)]:null;
  // 平缓基底 + 卡点跃升（跃升集中在卡点关，之后回落形成喘息）
  // 新手保护：首个卡点前的 4 关递减式降血（越靠前减免越多），卡点关及以后不减免，
  // 这样"清怪更快→场上怪更少→弹幕自然变少"，同时保留卡点关的挑战强度。
  const earlyRelief=i<GATE_EVERY-1?(0.30-i*.055):0;
  // 首卡点（第5关）跃升由 .55 削至 .30：前4关递减降血压低了基数，若不削峰首卡点血倍达 1.72，
  // 远高于后续卡点（1.42~1.24）。削峰后约 1.47，与锯齿曲线衔接更平滑；卡点频率/首领/波次不变。
  const hpM=+(1+i*.055+(isGate?(tier===0?.30:.55):0)-earlyRelief).toFixed(2);
  const dmgM=+(1+i*.024+(isGate?.20:0)).toFixed(2);
  const spdM=+(0.66+i*.0022+(isGate?.012:0)).toFixed(3);  // 怪物移速整体下调约 34%（缓坡/卡点跃升保留）
  const add=Math.round(i*1.35)+(isGate?10:0);             // 每波额外怪物数上调（关卡维度）
  const stars=Math.min(5,tier+1);
  // 波数：前 5 关 10 波；第 6 关起 15 波，此后每 2 关 +1，封顶 20 波
  const waves=(i+1)<=GATE_EVERY?10:Math.min(20,15+Math.floor((i+1-GATE_EVERY-1)/2));
  const sub=isGate?`⚠ 首领卡点 · ${ZT[boss].name}（${ZT[boss].trait}）`:CH_SUB[terrain];
  return {terrain,name:CH_NAMES[terrain][tier],sub,color:TERRAIN[terrain].color,
          hpM,dmgM,spdM,add,stars,boss,gate:isGate,waves};
});
function waveTotal(){return (G.diff&&G.diff.waves)||CFG.totalWaves;}
/* ============================================================
   核心芯片：5×5 网格，四角永久封闭；通关第 3 关解锁核心系统与中心 3×3 共 9 格；
   之后每过 5 关（第 10/15/20/25 关）依次解锁左/下/右/上各 3 格，最终 9+3×4=21 格。
   ============================================================ */
const CORE_CENTER_NEED=3;
const CORE_UNLOCK=[
  {order:1,need:10,side:'左',color:'#7fb4ff',cells:[[1,0],[2,0],[3,0]]},
  {order:2,need:15,side:'下',color:'#ffc38a',cells:[[4,1],[4,2],[4,3]]},
  {order:3,need:20,side:'右',color:'#c8a6ff',cells:[[1,4],[2,4],[3,4]]},
  {order:4,need:25,side:'上',color:'#ff9bbf',cells:[[0,1],[0,2],[0,3]]},
];
const CORE_CELL=(()=>{
  const a=[];
  for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    let u=0;
    if(!(r>=1&&r<=3&&c>=1&&c<=3)){
      const hit=CORE_UNLOCK.find(g=>g.cells.some(([rr,cc])=>rr===r&&cc===c));
      u=hit?hit.order:-1;   // -1 = 四角封闭
    }
    a.push({r,c,unlock:u});
  }
  return a;
})();
function coreSystemUnlocked(){return META.unlocked>=CORE_CENTER_NEED;}
function coreUnlocked(cell){
  if(cell.unlock===-1)return false;
  if(cell.unlock===0)return coreSystemUnlocked();
  return META.unlocked>=CORE_UNLOCK[cell.unlock-1].need;
}
function coreUnlockedCount(){return CORE_CELL.filter(coreUnlocked).length;}
function coreLockTip(cell){
  if(cell.unlock===-1)return '四角封闭，永不解锁';
  if(cell.unlock===0)return `通关第 ${CORE_CENTER_NEED} 关解锁核心芯片系统与中心 9 格`;
  const g=CORE_UNLOCK[cell.unlock-1];
  return `通关第 ${g.need} 关解锁（${g.side}侧 3 格）`;
}

/* 词缀：角色属性 + 技能伤害 / 形态 / 预装等级 */
const AFFIX_META={
  dmg:  {name:'弹道强化',fmt:v=>`子弹伤害 +${Math.round(v*100)}%`},
  rate: {name:'急速装填',fmt:v=>`射速 +${Math.round(v*100)}%`},
  hp:   {name:'装甲镀层',fmt:v=>`最大生命 +${Math.round(v*100)}%`},
  speed:{name:'轻量伺服',fmt:v=>`移动速度 +${Math.round(v*100)}%`},
  cd:   {name:'冷却回路',fmt:v=>`技能冷却 -${Math.round(v*100)}%`,good:false},
  dr:   {name:'吸能装甲',fmt:v=>`受到伤害 -${Math.round(v*100)}%`},
  rage: {name:'怒气电容',fmt:v=>`大招蓄力效率 +${Math.round(v*100)}%`},
  exp:  {name:'战场情报',fmt:v=>`局内经验 +${Math.round(v*100)}%`},
  power:{name:'技能增幅',fmt:v=>`全部技能伤害 +${Math.round(v*100)}%`},
  critrate:{name:'致命准星',fmt:v=>`暴击率 +${Math.round(v*100)}%`},
  critdmg: {name:'致命强化',fmt:v=>`暴击伤害 +${Math.round(v*100)}%`},
  skill:{name:'技能专精',fmt:(v,a)=>`${SKILLS[a.skill]?SKILLS[a.skill].name:'技能'}伤害 +${Math.round(v*100)}%`},
  shape:{name:'形态改写',fmt:(v,a)=>`${SKILLS[a.skill]?SKILLS[a.skill].name:'技能'}获得形态变化（质变）`},
  start:{name:'武装预装',fmt:(v,a)=>`${SKILLS[a.skill]?SKILLS[a.skill].name:'技能'}开局等级 +1`},
};
function affixText(a){return AFFIX_META[a.key]?AFFIX_META[a.key].fmt(a.v,a):'';}

/* 芯片模板：4 种规格 1×1 / 1×2 / 2×1 / 2×2；大规格承载更多词缀 */
const CHIP_TPLS=[
  {id:'sight', name:'精密瞄具',icon:'🎯',size:[1,1],tier:1,color:'#ff9b42',affixes:[{key:'dmg',v:.10}]},
  {id:'loader',name:'高速装填',icon:'⚙️',size:[1,1],tier:1,color:'#ffd166',affixes:[{key:'rate',v:.08}]},
  {id:'plate', name:'合金护板',icon:'🛡️',size:[1,1],tier:1,color:'#7ee081',affixes:[{key:'hp',v:.10}]},
  {id:'servo', name:'轻量伺服',icon:'🦶',size:[1,1],tier:1,color:'#4fc3ff',affixes:[{key:'speed',v:.10}]},
  {id:'scope', name:'致命准星',icon:'✦',size:[1,1],tier:1,color:'#fff36e',affixes:[{key:'critrate',v:.06}]},
  {id:'cap',   name:'怒气电容',icon:'🔆',size:[1,2],tier:2,color:'#ffd166',affixes:[{key:'rage',v:.18}]},
  {id:'coil',  name:'冷却回路',icon:'🔋',size:[2,1],tier:2,color:'#9ad8ff',affixes:[{key:'cd',v:.14}]},
  {id:'absorb',name:'吸能装甲',icon:'🛡️',size:[2,1],tier:2,color:'#7ee081',affixes:[{key:'dr',v:.10}]},
  {id:'fatal',name:'致命核心',icon:'💥',size:[2,1],tier:2,color:'#ff5470',affixes:[{key:'critdmg',v:.25}]},
  {id:'radar', name:'战场雷达',icon:'📡',size:[1,2],tier:2,color:'#c8b6ff',affixes:[{key:'exp',v:.15}]},
  {id:'annih', name:'湮灭核心',icon:'☢️',size:[2,2],tier:3,color:'#ff7043',affixes:[{key:'power',v:.12},{key:'skill',v:.20,skill:'explosion'}]},
  {id:'frost', name:'极寒矩阵',icon:'❄️',size:[2,2],tier:3,color:'#7fdcff',affixes:[{key:'skill',v:.20,skill:'ice'},{key:'cd',v:.08}]},
  {id:'storm', name:'雷暴中枢',icon:'🌩️',size:[2,2],tier:3,color:'#9ad8ff',affixes:[{key:'skill',v:.20,skill:'electric'},{key:'rate',v:.08}]},
  {id:'chaincore',name:'雷链核心',icon:'🔗',size:[2,2],tier:3,color:'#7ce8ff',affixes:[{key:'skill',v:.22,skill:'chain'},{key:'shape',v:1,skill:'chain'}]},
  {id:'swarm', name:'蜂群主控',icon:'🤖',size:[2,2],tier:3,color:'#c8b6ff',affixes:[{key:'start',v:1,skill:'drone'},{key:'skill',v:.15,skill:'drone'}]},
  {id:'singularity',name:'奇点增幅器',icon:'🕳️',size:[2,2],tier:3,color:'#8a7bff',affixes:[{key:'shape',v:1,skill:'magnet'},{key:'power',v:.10}]},
  {id:'titan', name:'泰坦框架',icon:'🛡️',size:[2,2],tier:3,color:'#ffd166',affixes:[{key:'hp',v:.18},{key:'dr',v:.08}]},
];
/* 芯片品质：蓝1~2词条 / 紫2~3 / 金4 / 红3~4且必含1个技能效果词缀；红色仅 Boss 掉落 */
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
    const base={dmg:.10,rate:.08,hp:.10,speed:.10,cd:.10,dr:.06,rage:.14,exp:.14,power:.09,critrate:.05,critdmg:.15}[key]||.08;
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
const CHIP_TPL_BY_ID={};CHIP_TPLS.forEach(t=>CHIP_TPL_BY_ID[t.id]=t);
function chipTemplate(chip){return CHIP_TPL_BY_ID[chip&&chip.tpl]||CHIP_TPLS[0];}
function chipDims(chip,rot){const s=chipTemplate(chip).size;return rot?[s[1],s[0]]:[s[0],s[1]];}
function rollChip(opt){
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
}
function chipPlacement(uid){return META.core.find(p=>p.uid===uid);}
function placedAt(r,c){
  const p=META.core.find(p=>{
    const chip=META.chips.find(x=>x.uid===p.uid);if(!chip)return false;
    const [w,h]=chipDims(chip,p.rot);
    return r>=p.r&&r<p.r+h&&c>=p.c&&c<p.c+w;
  });
  return p;
}
function canPlaceAt(chip,r,c,rot){
  const [w,h]=chipDims(chip,rot);
  if(r<0||c<0||r+h>5||c+w>5)return false;
  for(let rr=r;rr<r+h;rr++)for(let cc=c;cc<c+w;cc++){
    const cell=CORE_CELL[rr*5+cc];
    if(!cell||!coreUnlocked(cell)||placedAt(rr,cc))return false;
  }
  return true;
}
function placeChip(uid,r,c,rot){
  const chip=META.chips.find(x=>x.uid===uid);
  if(!chip||chipPlacement(uid)||!canPlaceAt(chip,r,c,rot))return false;
  META.core.push({uid,r,c,rot:rot?1:0});saveMeta();return true;
}
function removeChipAt(r,c){
  const p=placedAt(r,c);if(!p)return false;
  META.core=META.core.filter(x=>x!==p);saveMeta();return true;
}
/* 已装配芯片的词缀合并进局内天赋效果；只计算真正放在解锁格上的芯片 */
function applyChips(t){
  t.startSkill={};
  for(const p of META.core){
    const chip=META.chips.find(x=>x.uid===p.uid);if(!chip)continue;
    const cell=CORE_CELL[p.r*5+p.c];if(!cell||!coreUnlocked(cell))continue;
    for(const a of chip.affixes){
      const v=a.v;
      switch(a.key){
        case 'dmg':  t.dmg*=1+v;break;
        case 'rate': t.rate*=1+v;break;
        case 'hp':   t.hp*=1+v;break;
        case 'speed':t.speed*=1+v;break;
        case 'cd':   t.cd=Math.max(.40,t.cd*(1-v));break;
        case 'dr':   t.dr=Math.min(.6,t.dr+v);break;
        case 'rage': t.rage*=1+v;break;
        case 'exp':  t.exp*=1+v;break;
        case 'power':t.power*=1+v;break;
        case 'critrate':t.critrate=Math.min(.75,t.critrate+v);break;
        case 'critdmg':t.critdmg=Math.min(4,t.critdmg+v);break;
        case 'skill':t.skill[a.skill]=(t.skill[a.skill]||1)*(1+v);break;
        case 'shape':if(!t.shape[a.skill])t.shape[a.skill]={f:0,u:0};
                     t.shape[a.skill].f=Math.max(t.shape[a.skill].f,1);break;
        case 'start':t.startSkill[a.skill]=(t.startSkill[a.skill]||0)+1;break;
      }
    }
  }
  return t;
}

/* ============================================================
   局外存档：创角 / 等级经验 / 天赋点 / 天赋分配 / 关卡解锁
   （file:// 下 localStorage 可能受限，读写均包裹容错）
   ============================================================ */
const META_KEY='zombieLine_meta_v2', TALENT_MAX=3;
const META_DEFAULT={created:false,hero:'fortress',skin:0,level:1,exp:0,points:0,talents:{},unlocked:0,chips:[],core:[],codexSeen:[]};
const META=loadMeta();
/* 局外升级曲线：抬高前几级门槛避免一局连升，后期改用温和二次增长而非幂函数暴涨；
   配合结算收益的「关卡进度系数」，让「每局约升 1 级」的节奏从前期一直延续到后期 */
function metaNeed(level){
  const L=Math.max(0,level-1);
  return Math.round(260+78*L+4.5*L*L);
}
function loadMeta(){
  let o=null;
  try{o=JSON.parse(localStorage.getItem(META_KEY)||'null');}catch(e){}
  if(!o||typeof o!=='object'){
    let legacy=0;
    try{legacy=parseInt(localStorage.getItem('zombieLine_unlocked_v1'),10)||0;}catch(e){}
    return {...META_DEFAULT,talents:{},chips:[],core:[],codexSeen:[],unlocked:Math.max(0,Math.min(CHAPTERS.length-1,legacy))};
  }
  const hero=HEROES[o.hero]?o.hero:'fortress';
  let skin=parseInt(o.skin,10);
  if(!Number.isInteger(skin)||skin<0||skin>=HEROES[hero].skins.length)skin=0;
  // 兼容旧版仅存解锁进度的存档
  let unlocked=parseInt(o.unlocked,10);
  if(!Number.isFinite(unlocked)){
    try{unlocked=parseInt(localStorage.getItem('zombieLine_unlocked_v1'),10)||0;}catch(e){unlocked=0;}
  }
  return {
    created:!!o.created, hero, skin,
    level:Math.max(1,parseInt(o.level,10)||1),
    exp:Math.max(0,parseInt(o.exp,10)||0),
    points:Math.max(0,parseInt(o.points,10)||0),
    talents:(o.talents&&typeof o.talents==='object')?o.talents:{},
    chips:Array.isArray(o.chips)?o.chips.filter(c=>c&&CHIP_TPL_BY_ID[c.tpl]&&Array.isArray(c.affixes)).map(c=>{
      const af=c.affixes.filter(a=>a&&AFFIX_META[a.key]);
      const q=CHIP_Q[c.q]?c.q:(af.length>=4?'gold':af.length>=2?'purple':'blue');
      return {uid:String(c.uid||''),tpl:c.tpl,q,affixes:af};
    }).filter(c=>c.uid):[],
    core:Array.isArray(o.core)?o.core.filter(p=>p&&Number.isInteger(p.r)&&Number.isInteger(p.c)&&p.r>=0&&p.r<5&&p.c>=0&&p.c<5)
      .map(p=>({uid:String(p.uid||''),r:p.r,c:p.c,rot:p.rot?1:0})):[],
    codexSeen:Array.isArray(o.codexSeen)?o.codexSeen.filter(id=>typeof id==='string'&&ZT[id]):[],
    unlocked:Math.max(0,Math.min(CHAPTERS.length-1,unlocked)),
  };
}
function saveMeta(){try{localStorage.setItem(META_KEY,JSON.stringify(META));}catch(e){}}
function metaAddExp(v){
  META.exp+=v;const ups=[];
  while(META.exp>=metaNeed(META.level)){
    META.exp-=metaNeed(META.level);META.level++;META.points++;ups.push(META.level);
  }
  saveMeta();return ups;
}
function talentRank(id){return Math.max(0,Math.min(nodeMax(id),parseInt(META.talents[id],10)||0));}
/* 兼容旧流程：G.unlocked 保留为局内引用，实际存档落到 META */
function loadUnlocked(){return META.unlocked;}
function saveUnlocked(v){META.unlocked=Math.max(0,Math.min(CHAPTERS.length-1,v|0));saveMeta();}

/* ============================================================
   2. GAME STATE
   ============================================================ */
/* 玩家私有字段：实际存放在 G.players[i] 上；G 上的同名键为代理属性，
   切换 G.cur 即可让既有单玩家逻辑原样作用到指定玩家身上（联机协同的基础）。 */
const PLAYER_KEYS=['hero','skin','name','role','remote','eliminated','seat',
  'turretX','fireTimer','focus','focusCd',
  'hp','maxHp','shield','level','exp','expNeed','kills','pendingLevels',
  'rage','rageMax','ultUsed','ultBuff','ultAura',
  'skills','cd','skillFlash','buffs','links','synergyFx','drones','tal',
  'dmg','fireInt','iceBursting','picks','lastOp','turret','movedAt','moveDir','remoteSkills'];
function playerState(idx,role){
  return {
    idx:idx, role:role||'local', remote:false, seat:idx, name:'玩家'+(idx+1), eliminated:false,
    hero:'fortress', skin:0,
    turretX:0, fireTimer:0, focus:null, focusCd:0,
    hp:100, maxHp:100, shield:0, level:1, exp:0, expNeed:CFG.expBase, kills:0, pendingLevels:0,
    rage:0, rageMax:CFG.ultKills, ultUsed:0, ultBuff:null, ultAura:null,
    skills:{}, cd:{}, skillFlash:{}, buffs:{buff_dmg:0,buff_rate:0,buff_hp:0},
    links:[], synergyFx:{}, drones:[], tal:null,
    dmg:CFG.bulletDamage, fireInt:CFG.fireInterval, iceBursting:false, picks:null, lastOp:0,
    turret:null, movedAt:0,
  };
}
const G = {
  state:'menu', speedIdx:1, chapter:0, unlocked:0, chapterView:0, diff:CHAPTERS[0],
  wave:0, waveQueue:[], spawnTimer:0, breakTimer:0,
  zombies:[], bullets:[], effects:[], zones:[], nums:[], enemyShots:[], lasers:[], magnets:[],
  shake:0, time:0, statusReturn:null, ultShowUntil:0,  // 大招表现期：期内延迟三选一弹窗
  clearHoldAt:0, chainQ:[],             // 清场结算缓冲计时 / 闪电链逐跳队列
  terrain:'lava', terrainReturn:null, skillReturn:null, skillView:null,
  players:[], cur:0,
};
G.players.push(playerState(0,'local'));
for(const _k of PLAYER_KEYS){
  Object.defineProperty(G,_k,{
    get(){const p=G.players[G.cur];return p?p[_k]:undefined;},
    set(v){const p=G.players[G.cur];if(p)p[_k]=v;},
    configurable:true,enumerable:true
  });
}
const SPEEDS=[1,2,3];
const curHero=()=>HEROES[G.hero];
function skillLevel(id){ return G.skills[id]||0; }
/* 玩家上下文切换：把一整段既有逻辑整体套到指定玩家上 */
function withCur(i,fn){const prev=G.cur;G.cur=i;try{return fn();}finally{G.cur=prev;}}
const curPlayer=()=>G.players[G.cur];
/* 本地玩家席位：单机为 0；联机访客为 1。HUD 一律渲染本地玩家 */
let LOCAL_IDX=0;
/* 实体全局序号：联机快照按 id 增量同步，访客据此建 / 删 / 插值 */
let ZID=0,ESID=0,BLID=0;

/* ============================================================
   2.5 联机会话层（WebRTC 数据通道 + 房主权威）
   ------------------------------------------------------------
   形态取自《单文件网页联机架构指南》的「全内网纯静态」：
   不依赖信令服务，双方线下手动交换一份 WebRTC 邀请 / 应答文本即可打通；
   房主浏览器维护权威状态并跑完整模拟，访客只渲染快照并上报意图。

   会话协议（与文档 §5 一致）：
     Request  = {version:1, requestId:number, action:'probe'|'join'|'sync'|'command'|'leave', payload}
     Response = {requestId, ok:true, data} | {requestId, ok:false, error:{code}}
   快照使用单调递增版本号；改变权威状态的重试按成员与操作 ID 去重；
   每会话最多一个在途 sync；持续监控 bufferedAmount 防止积压。
   ============================================================ */
const NET={
  role:'solo',              // solo | host | guest
  pc:null, dc:null,
  state:'idle',             // idle | signaling | connected | closed
  reqId:1, opId:0,
  seat:0, session:'',
  members:{},               // seat -> {seat,name,lastSeen,lastOp,alive}
  snapVer:0,                // 快照版本号（单调递增）
  syncInFlight:false, syncSentAt:0,
  syncTimer:0, inputTimer:0, heartTimer:0,
  rtt:0, lastRecv:0, lastDir:0, dropped:0,
  rateWin:0, rateCount:0,
  pending:{},               // requestId -> {resolve,reject,t0}
  pickKey:'', lastBanner:'',
};
const NET_ERR={
  BAD_VERSION:'BAD_VERSION', BAD_ACTION:'BAD_ACTION', BAD_PAYLOAD:'BAD_PAYLOAD',
  BAD_CODE:'BAD_CODE', ROOM_FULL:'ROOM_FULL', NOT_CONNECTED:'NOT_CONNECTED',
  DUPLICATE:'DUPLICATE', RATE_LIMIT:'RATE_LIMIT', SEAT_TAKEN:'SEAT_TAKEN',
};
/* ICE 配置：纯内网直连无需任何服务器；跨网时填入自建 STUN / TURN */
const ICE_SERVERS=[];
const MAX_MSG=64*1024, MAX_BUFFER=256*1024, SNAP_HZ=12, INPUT_HZ=25, SEAT_TIMEOUT=10000;
/* 访客端的实体镜像：按 id 建 / 删 / 插值 */
const GUEST={zombies:new Map(),shots:new Map(),bullets:new Map()};

/* ---- Base64（Unicode 安全） ---- */
function b64enc(str){
  const bytes=new TextEncoder().encode(str);
  let bin='';const CH=0x8000;
  for(let i=0;i<bytes.length;i+=CH)bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+CH));
  return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function b64dec(s){
  s=String(s||'').trim().replace(/^ZD1:/,'').replace(/-/g,'+').replace(/_/g,'/');
  while(s.length%4)s+='=';
  const bin=atob(s),bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
/* ---- 协议收发 ---- */
function netSendRaw(obj){
  if(!NET.dc||NET.dc.readyState!=='open')return false;
  const s=JSON.stringify(obj);
  if(s.length>MAX_MSG)return false;
  NET.dc.send(s);
  return true;
}
function netReply(req,data){ netSendRaw({version:1,requestId:req.requestId,ok:true,data:data||{}}); }
function netFail(req,code){ netSendRaw({version:1,requestId:req.requestId,ok:false,error:{code:code||'ERR'}}); }
/* 访客侧发起请求；房主侧处理后回执 */
function netRequest(action,payload){
  return new Promise((resolve,reject)=>{
    if(!NET.dc||NET.dc.readyState!=='open')return reject(new Error(NET_ERR.NOT_CONNECTED));
    const id=NET.reqId++;
    NET.pending[id]={resolve,reject,t0:Date.now()};
    const s=JSON.stringify({version:1,requestId:id,action,payload:payload||{}});
    if(s.length>MAX_MSG){delete NET.pending[id];return reject(new Error(NET_ERR.BAD_PAYLOAD));}
    NET.dc.send(s);
  });
}
function netCmd(payload){
  if(!NET.dc||NET.dc.readyState!=='open')return;
  payload.opId=++NET.opId;
  netRequest('command',payload).catch(()=>{});
}
/* 频率闸门：单成员每秒最多 60 条消息 */
function netRateAllow(){
  const now=Date.now();
  if(now-NET.rateWin>1000){NET.rateWin=now;NET.rateCount=0;}
  NET.rateCount++;
  return NET.rateCount<=60;
}
/* ---- WebRTC 手动配对（线下交换一份文本） ---- */
function netNewPC(){ return new RTCPeerConnection({iceServers:ICE_SERVERS}); }
function netWaitIce(pc){
  return new Promise(res=>{
    if(pc.iceGatheringState==='complete')return res();
    const done=()=>{if(pc.iceGatheringState==='complete'){pc.removeEventListener('icegatheringstatechange',done);clearTimeout(tm);res();}};
    pc.addEventListener('icegatheringstatechange',done);
    const tm=setTimeout(()=>{pc.removeEventListener('icegatheringstatechange',done);res();},4000);
  });
}
function netAttachDC(dc){
  NET.dc=dc;
  dc.onopen=()=>{NET.state='connected';NET.lastRecv=Date.now();netOnOpen();};
  dc.onclose=()=>{NET.state='closed';netOnClose();};
  dc.onerror=()=>{NET.state='closed';};
  dc.onmessage=e=>netOnMessage(e.data);
}
async function netHostCreate(){
  NET.role='host';NET.seat=0;NET.state='signaling';
  const pc=netNewPC();NET.pc=pc;
  netAttachDC(pc.createDataChannel('session',{ordered:true}));
  await pc.setLocalDescription(await pc.createOffer());
  await netWaitIce(pc);
  return {type:'offer',sdp:pc.localDescription.sdp};
}
async function netGuestAccept(code){
  const pack=JSON.parse(b64dec(code));
  if(!pack||pack.type!=='offer'||!pack.sdp)throw new Error(NET_ERR.BAD_CODE);
  NET.role='guest';NET.seat=1;NET.state='signaling';
  const pc=netNewPC();NET.pc=pc;
  pc.ondatachannel=e=>netAttachDC(e.channel);
  await pc.setRemoteDescription({type:'offer',sdp:pack.sdp});
  await pc.setLocalDescription(await pc.createAnswer());
  await netWaitIce(pc);
  return {type:'answer',sdp:pc.localDescription.sdp};
}
async function netHostAccept(code){
  const pack=JSON.parse(b64dec(code));
  if(!pack||pack.type!=='answer'||!pack.sdp)throw new Error(NET_ERR.BAD_CODE);
  await NET.pc.setRemoteDescription({type:'answer',sdp:pack.sdp});
}
/* ---- 房主：收到访客请求 ---- */
function netOnMessage(raw){
  if(typeof raw!=='string'||raw.length>MAX_MSG*4)return;
  let msg;try{msg=JSON.parse(raw);}catch(e){return;}
  if(!msg||msg.version!==1||typeof msg.requestId!=='number')return;
  NET.lastRecv=Date.now();
  // 回执：匹配在途请求
  if(msg.ok===true||msg.ok===false){
    const pend=NET.pending[msg.requestId];
    if(pend){delete NET.pending[msg.requestId];
      if(msg.ok)pend.resolve(msg.data);else pend.reject(new Error((msg.error&&msg.error.code)||'ERR'));}
    return;
  }
  if(NET.role!=='host')return;
  if(!netRateAllow()){netFail(msg,NET_ERR.RATE_LIMIT);return;}
  const seat=1;
  let m=NET.members[seat];
  if(!m){m=NET.members[seat]={seat,name:'队友',lastSeen:Date.now(),lastOp:0,alive:true};}
  m.lastSeen=Date.now();
  switch(msg.action){
    case 'probe':
      netReply(msg,{role:'host',state:G.state,seats:Object.keys(NET.members).length,capacity:2,
        chapter:G.chapter+1,terrain:G.terrain,name:'房主'});
      break;
    case 'join': netHandleJoin(msg,seat); break;
    case 'sync':
      // 每会话最多一个在途 sync：此处直接回一份快照
      netReply(msg,{snap:buildSnapshot()});
      break;
    case 'command': netHandleCommand(msg,m); break;
    case 'leave': netHandleLeave(seat); netReply(msg,{left:true}); break;
    default: netFail(msg,NET_ERR.BAD_ACTION);
  }
}
function netHandleJoin(msg,seat){
  if(NET.members[seat]&&NET.members[seat].alive&&NET.members[seat].joined){ netFail(msg,NET_ERR.ROOM_FULL); return; }
  const pl=msg.payload||{},prof=pl.profile||{};
  if(!prof||!HEROES[prof.hero]){netFail(msg,NET_ERR.BAD_PAYLOAD);return;}
  let p=G.players[seat];
  if(!p){p=playerState(seat,'remote');G.players.push(p);}
  p.role='remote';p.remote=true;p.seat=seat;p.name=String(pl.name||'访客').slice(0,16);
  p.hero=prof.hero;p.skin=Math.max(0,Math.min(HEROES[prof.hero].skins.length-1,prof.skin|0));
  p.tal=prof.tal||null;p.remoteSkills=prof.skills||{};
  if(!p.turret)buildTurretFor(p);else applySkinFor(p);
  NET.members[seat]={seat,name:p.name,lastSeen:Date.now(),lastOp:0,alive:true,joined:true};
  NET.session='S'+Date.now().toString(36);
  resetPlayerFor(p);
  netReply(msg,{seat,session:NET.session,state:G.state});
  toast('👋 '+p.name+' 已加入联机',1800);
}
function netHandleCommand(msg,m){
  const op=msg.payload||{};
  const opId=Number(op.opId)||0;
  if(opId&&opId<=m.lastOp){ netReply(msg,{applied:false,reason:NET_ERR.DUPLICATE}); return; }  // 按操作 ID 去重
  if(opId)m.lastOp=opId;
  const gp=G.players[1];
  const t=op.type;
  if(t==='input'){
    const d=Number(op.dir);
    if(!isFinite(d)){netFail(msg,NET_ERR.BAD_PAYLOAD);return;}
    if(gp)gp.moveDir=Math.max(-1,Math.min(1,d));
    netReply(msg,{applied:true});
  }else if(t==='skill'){
    const id=String(op.id||'');
    if(!SKILLS[id]){netFail(msg,NET_ERR.BAD_PAYLOAD);return;}
    if(gp)withCur(1,()=>castSkill(id,true));
    netReply(msg,{applied:true});
  }else if(t==='ult'){
    if(gp)withCur(1,()=>castUltimate());
    netReply(msg,{applied:true});
  }else if(t==='focus'){
    const x=Number(op.x),z=Number(op.z);
    if(!isFinite(x)||!isFinite(z)){netFail(msg,NET_ERR.BAD_PAYLOAD);return;}
    if(gp)withCur(1,()=>setFocus(new THREE.Vector3(Math.max(-10,Math.min(10,x)),0,Math.max(-44,Math.min(4,z)))));
    netReply(msg,{applied:true});
  }else if(t==='pick'){
    if(!op.pick){netFail(msg,NET_ERR.BAD_PAYLOAD);return;}
    if(gp)withCur(1,()=>{
      applyPickCore(pickFromPayload(op.pick));
      G.pendingLevels=Math.max(0,G.pendingLevels-1);
      G.picks=null;
      updateHUD();
    });
    netReply(msg,{applied:true});
  }else netFail(msg,NET_ERR.BAD_ACTION);
}
function netHandleLeave(seat){
  delete NET.members[seat];
  const p=G.players[seat];
  if(p){p.remote=false;p.role='local';p.eliminated=true;if(p.turret)p.turret.root.visible=false;}
  toast('队友已离开联机',1600);
}
/* ---- 快照：精简 + 坐标量化 + 单调版本号 ---- */
function buildSnapshot(){
  const q=v=>Math.round(v*10)/10;
  const zs=[];
  for(const z of G.zombies){
    if(z.dead)continue;
    zs.push([z.id,q(z.grp.position.x),q(z.grp.position.z),z.type,q(z.hp/z.maxHp),
      z.frozen>0?1:0,z.burning>0?1:0,z.enraged?1:0,z.marked>0?1:0]);
  }
  const es=[];
  for(const s of G.enemyShots) es.push([s.id,q(s.m.position.x),q(s.m.position.y),q(s.m.position.z),s.color,s.shape,s.tgt||0,s.size||.34]);
  const bl=[];
  for(const b of G.bullets) bl.push([b.id,q(b.m.position.x),q(b.m.position.y),q(b.m.position.z),b.owner||0]);
  const ps=[];
  for(const p of G.players){
    ps.push({i:p.idx,x:q(p.turretX),hp:Math.round(p.hp),mh:p.maxHp,sh:Math.round(p.shield),
      lv:p.level,ex:p.exp,en:p.expNeed,kl:p.kills,rg:p.rage,rm:p.rageMax,uu:p.ultUsed,
      cd:p.cd,sk:p.skills,bf:p.buffs,dm:Math.round(p.dmg),fi:Math.round(p.fireInt*100)/100,
      h:p.hero,s2:p.skin,el:p.eliminated?1:0,n:p.name,
      pk:p.picks?p.picks.map(pickPayload):null});
  }
  const wb=document.getElementById('waveBannerMain'),ws=document.getElementById('waveBannerSub');
  return {v:++NET.snapVer,t:Math.round(G.time*100)/100,st:G.state,w:G.wave,wm:waveTotal(),
    ch:G.chapter+1,tr:G.terrain,zs,es,bl,ps,
    wbt:wb?wb.textContent:'',wst:ws?ws.textContent:''};
}
/* ---- 房主侧心跳与席位回收 ---- */
function netHostTick(dt){
  if(NET.role!=='host'||NET.state!=='connected')return;
  NET.heartTimer-=dt;
  if(NET.heartTimer>0)return;
  NET.heartTimer=1;
  const now=Date.now();
  for(const k of Object.keys(NET.members)){
    const seat=+k;
    if(seat===NET.seat)continue;
    const m=NET.members[k];
    if(now-m.lastSeen>SEAT_TIMEOUT){
      delete NET.members[k];
      const p=G.players[seat];
      if(p){p.remote=false;p.role='local';p.eliminated=true;if(p.turret)p.turret.root.visible=false;}
      toast('⚠ 队友心跳超时 · 席位已释放',1800);
    }
  }
}
/* ---- 访客侧：轮询快照（每会话最多一个在途）+ 本地意图上报 ---- */
function netGuestTick(dt){
  if(NET.role!=='guest'||NET.state!=='connected')return;
  NET.syncTimer-=dt;
  if(NET.syncTimer<=0){
    NET.syncTimer=1/SNAP_HZ;
    if(!NET.syncInFlight){
      NET.syncInFlight=true;NET.syncSentAt=Date.now();
      netRequest('sync',{}).then(d=>{
        NET.rtt=Date.now()-NET.syncSentAt;
        if(d&&d.snap)netApplySnapshot(d.snap);
      }).catch(()=>{}).finally(()=>{NET.syncInFlight=false;});
    }
  }
  // 本地预测：先动，再上报意图
  const me=G.players[LOCAL_IDX];if(!me)return;
  let dir=0;
  if(keys['a']||keys['arrowleft'])dir-=1;
  if(keys['d']||keys['arrowright'])dir+=1;
  if(dir){
    const h=HEROES[me.hero]||HEROES.fortress;
    const spd=h.moveSpeed*(me.tal&&me.tal.speed?me.tal.speed:1);
    me.turretX=Math.max(-CFG.moveRange,Math.min(CFG.moveRange,me.turretX+dir*spd*dt));
  }
  NET.inputTimer-=dt;
  if(NET.inputTimer<=0){
    NET.inputTimer=1/INPUT_HZ;
    if(dir!==NET.lastDir){NET.lastDir=dir;netCmd({type:'input',dir:dir});}
  }
}
function netApplySnapshot(s){
  if(s.v<=NET.snapVer)return;    // 单调版本号：丢弃过期 / 重放的快照
  NET.snapVer=s.v;
  G.time=s.t;
  const prevState=G.state;
  if(G.state!==s.st)G.state=s.st;
  if(G.chapter!==s.ch-1)G.chapter=Math.max(0,Math.min(CHAPTERS.length-1,s.ch-1));
  G.diff=CHAPTERS[G.chapter];
  if(G.terrain!==s.tr){G.terrain=s.tr;applyTerrainVisual();}
  document.getElementById('waveVal').textContent=s.w;
  document.getElementById('waveMax').textContent=s.wm;
  // 波次横幅：访客端复现房主的节奏提示
  if(s.wbt&&s.wbt!==NET.lastBanner){
    NET.lastBanner=s.wbt;
    const el=document.getElementById('waveBanner');
    document.getElementById('waveBannerMain').textContent=s.wbt;
    document.getElementById('waveBannerSub').textContent=s.wst||'';
    el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
  }
  for(const pd of s.ps){
    const p=G.players[pd.i];if(!p)continue;
    if(pd.h!==p.hero||pd.s2!==p.skin){p.hero=pd.h;p.skin=pd.s2;applySkinFor(p);}
    p.hp=pd.hp;p.maxHp=pd.mh;p.shield=pd.sh;p.level=pd.lv;p.exp=pd.ex;p.expNeed=pd.en;
    p.kills=pd.kl;p.rage=pd.rg;p.rageMax=pd.rm;p.ultUsed=pd.uu;
    p.cd=pd.cd||{};p.skills=pd.sk||{};p.buffs=pd.bf||{buff_dmg:0,buff_rate:0,buff_hp:0};
    p.dmg=pd.dm;p.fireInt=pd.fi;p.eliminated=!!pd.el;p.name=pd.n||p.name;
    if(p.idx===LOCAL_IDX)p.turretX+=(pd.x-p.turretX)*.4;   // 本地预测 + 权威纠偏
    else p.turretX=pd.x;
    if(p.idx===LOCAL_IDX&&pd.pk&&pd.pk.length){
      const key=pd.pk.map(x=>x.id||x.k).join('|');
      if(key!==NET.pickKey){NET.pickKey=key;netGuestShowPicks(pd.pk);}
    }
  }
  netApplyEntities(s);
  // 结算界面：访客端复现房主的胜负
  if((s.st==='victory'||s.st==='gameover')&&prevState!==s.st)netGuestEnd(s.st==='victory');
  updateHUD();
}
/* 访客端结算面板 */
function netGuestEnd(win){
  const me=G.players[LOCAL_IDX]||G.players[0];
  const t=document.getElementById('endTitle');
  if(!t)return;
  t.textContent=win?'防 线 稳 固':'防 线 失 守';
  t.style.background=win?'linear-gradient(90deg,#7ee0ff,#4fc3ff)':'linear-gradient(90deg,#ffd166,#ff9b42,#ff6b4a)';
  document.getElementById('endSub').textContent=win?'联机关卡已通关':'全员阵亡 · 防线失守';
  document.getElementById('endStats').innerHTML=
    `第 <b>${G.wave}</b> 波 · 等级 <b>${me.level}</b> · 击杀 <b>${me.kills}</b> · 剩余生命 <b>${Math.ceil(me.hp)}</b>`;
  document.getElementById('nextBtn').style.display='none';
  // 访客不能自行重开：由房主决定下一局
  document.getElementById('restartBtn').onclick=()=>{
    document.getElementById('endOverlay').classList.remove('show');
    document.getElementById('mainOverlay').classList.add('show');
  };
  document.getElementById('menuBtn').onclick=()=>{
    document.getElementById('endOverlay').classList.remove('show');
    document.getElementById('mainOverlay').classList.add('show');
  };
  document.getElementById('endOverlay').classList.add('show');
}
function netApplyEntities(s){
  const seen=new Set();
  for(const z of s.zs){
    const id=z[0];seen.add(id);
    let e=GUEST.zombies.get(id);
    if(!e||e.type!==z[3]){
      if(e){scene.remove(e.grp);disposeObj(e.grp);}
      const m=makeZombie(z[3]);
      m.grp.position.set(z[1],0,z[2]);
      scene.add(m.grp);
      e={id,type:z[3],grp:m.grp,mat:m.mat,baseEmissive:m.baseEmissive,hpFg:m.hpFg,hpG:m.hpG,tx:z[1],tz:z[2]};
      GUEST.zombies.set(id,e);
    }
    e.tx=z[1];e.tz=z[2];
    const hr=Math.max(0,z[4]);
    e.hpFg.scale.x=hr;e.hpFg.position.x=-(1-hr)*.55;
    e.frozen=z[5];e.burning=z[6];e.enraged=z[7];
  }
  for(const [id,e] of [...GUEST.zombies]){
    if(!seen.has(id)){scene.remove(e.grp);disposeObj(e.grp);GUEST.zombies.delete(id);}
  }
  const sseen=new Set();
  for(const sh of s.es){
    const id=sh[0];sseen.add(id);
    let g=GUEST.shots.get(id);
    if(!g){
      const m=projMesh(sh[5],sh[7]||.34,sh[4]);
      m.position.set(sh[1],sh[2],sh[3]);
      scene.add(m);
      g={m};GUEST.shots.set(id,g);
    }
  }
  for(const [id,g] of [...GUEST.shots]){
    if(!sseen.has(id)){scene.remove(g.m);disposeObj(g.m);GUEST.shots.delete(id);}
  }
  const bseen=new Set();
  for(const bl of s.bl){
    const id=bl[0];bseen.add(id);
    let b=GUEST.bullets.get(id);
    if(!b){
      const m=new THREE.Mesh(GEO.bullet,M.bullet.clone());
      m.position.set(bl[1],bl[2],bl[3]);
      scene.add(m);
      b={m,tx:bl[1],ty:bl[2],tz:bl[3]};GUEST.bullets.set(id,b);
    }
    b.tx=bl[1];b.ty=bl[2];b.tz=bl[3];
  }
  for(const [id,b] of [...GUEST.bullets]){
    if(!bseen.has(id)){scene.remove(b.m);b.m.material.dispose();GUEST.bullets.delete(id);}
  }
}
/* 访客端逐帧：实体插值 + 炮台跟随 + 朝向 */
function netUpdateGuestView(dt){
  const k=Math.min(1,dt*14);
  for(const [id,e] of GUEST.zombies){
    const p=e.grp.position;
    p.x+=(e.tx-p.x)*k;p.z+=(e.tz-p.z)*k;
    p.y=Math.sin(G.time*7+id)*.05;
    if(e.frozen)e.mat.emissive.setHex(0x3d8fc4);
    else if(e.burning)e.mat.emissive.setHex(0x8a3a12);
    else if(e.enraged)e.mat.emissive.setHex(0x8a2a12);
    else e.mat.emissive.copy(e.baseEmissive);
    if(e.hpG)e.hpG.quaternion.copy(camera.quaternion);
  }
  const kb=Math.min(1,dt*22);
  for(const [id,b] of GUEST.bullets){
    const p=b.m.position;
    p.x+=(b.tx-p.x)*kb;p.y+=(b.ty-p.y)*kb;p.z+=(b.tz-p.z)*kb;
  }
  for(const p of G.players){
    const T=p.turret;if(!T)continue;
    T.root.position.x=p.turretX;
    const t=netGuestNearest(new THREE.Vector3(p.turretX,0,CFG.turretZ));
    if(t){
      const dx=t.grp.position.x-p.turretX,dz=t.grp.position.z-CFG.turretZ;
      const want=Math.atan2(-dx,-dz);let diff=want-T.head.rotation.y;
      while(diff>Math.PI)diff-=Math.PI*2;while(diff<-Math.PI)diff+=Math.PI*2;
      T.head.rotation.y+=diff*Math.min(1,dt*10);
    }
  }
}
function netGuestNearest(from){
  let best=null,bd=1e9;
  for(const e of GUEST.zombies.values()){
    const dx=e.grp.position.x-from.x,dz=e.grp.position.z-from.z,d=dx*dx+dz*dz;
    if(d<bd){bd=d;best=e.grp;}
  }
  return best;
}
/* 访客端展示自己的三选一：选中后回传房主裁决 */
function netGuestShowPicks(pk){
  const items=pk.map(pickFromPayload).filter(Boolean);
  if(!items.length)return;
  renderUpgradeCards(items,item=>{
    netCmd({type:'pick',pick:pickPayload(item)});
    document.getElementById('upgradeOverlay').classList.remove('show');
  });
  document.getElementById('upgradeOverlay').classList.add('show');
}
/* 本地玩家档案：天赋 / 芯片换算结果 + 技能等级，随加入请求上报 */
function netExportProfile(){
  const skills={};
  for(const id of SKILL_IDS){const r=talentRank(id);if(r>0)skills[id]=r;}
  return {hero:G.hero,skin:G.skin,skills,tal:applyTalents()};
}
/* 访客席位编排：本地玩家移到席位 1，房主占席位 0 */
function netSetupGuestSeats(){
  const local=G.players[0];
  local.idx=1;local.seat=1;local.role='local';local.remote=false;local.name='访客';
  local.tal=applyTalents();
  const host=playerState(0,'remote');
  host.remote=true;host.name='房主';host.tal=local.tal;
  buildTurretFor(host);
  G.players=[host,local];
  LOCAL_IDX=1;G.cur=1;
  if(local.turret)local.turret.root.visible=true;
}
function netOnOpen(){
  document.getElementById('coopOverlay').classList.remove('show');
  if(NET.role==='guest'){
    netSetupGuestSeats();
    document.getElementById('mainOverlay').classList.remove('show');
    document.getElementById('createOverlay').classList.remove('show');
    toast('已连接房主 · 等待房主开始关卡',2400);
    // 探测 → 加入（探测不占席位）
    netRequest('probe',{}).then(()=>netRequest('join',{name:'访客',profile:netExportProfile()}))
      .then(d=>{NET.seat=d.seat;NET.session=d.session;toast('加入成功 · 席位 '+d.seat,1600);})
      .catch(e=>{toast('加入房间失败：'+e.message,2600);});
  }else{
    NET.members[0]={seat:0,name:'房主',lastSeen:Date.now(),lastOp:0,alive:true};
    document.getElementById('mainOverlay').classList.add('show');
    toast('数据通道已建立 · 等待队友加入',2000);
  }
}
function netOnClose(){
  NET.state='closed';
  if(NET.role==='host'){
    const p=G.players[1];
    if(p){p.remote=false;p.role='local';p.eliminated=true;if(p.turret)p.turret.root.visible=false;}
    delete NET.members[1];
    toast('⚠ 队友连接已断开',2000);
  }else toast('⚠ 与房主的连接已断开',2400);
}
/* 联机状态条：双方血量 / 等级 / 连接与延迟 */
function renderCoopStrip(){
  const el=document.getElementById('coopStrip');
  if(!el)return;
  if(NET.role==='solo'){el.style.display='none';el.innerHTML='';return;}
  el.style.display='flex';
  let html='';
  for(const p of G.players){
    const me=p.idx===LOCAL_IDX;
    const pct=Math.max(0,Math.min(100,(p.hp||0)/(p.maxHp||1)*100));
    html+=`<div class="coopPill${me?' me':''}${p.eliminated?' dead':''}">
      <span class="cpName">${me?'我':(p.name||'队友')}</span>
      <div class="cpBar"><i style="width:${pct.toFixed(1)}%"></i></div>
      <span class="cpHp">${Math.ceil(p.hp||0)}/${p.maxHp||0}</span>
      <span class="cpLv">LV${p.level||1}</span></div>`;
  }
  const conn=NET.state==='connected'?'● 已连接':(NET.state==='closed'?'○ 已断开':'○ 连接中');
  html+=`<div class="coopPill net"><span class="cpName">${NET.role==='host'?'房主端':'访客端'}</span>
    <span class="cpNet">${conn}</span><span class="cpRtt">${Math.round(NET.rtt)}ms</span></div>`;
  el.innerHTML=html;
}
/* 联机大厅：文本框与按钮 */
function netUiStatus(txt,cls){
  const el=document.getElementById('coopStatus');
  if(!el)return;
  el.textContent=txt;
  el.className='coopStatus'+(cls?' '+cls:'');
}
function netCopy(areaId){
  const ta=document.getElementById(areaId);
  if(!ta||!ta.value){toast('没有可复制的内容');return;}
  ta.focus();ta.select();
  const done=()=>toast('已复制到剪贴板');
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(ta.value).then(done).catch(()=>{
      try{document.execCommand('copy');done();}catch(e){toast('请手动全选复制');}
    });
  }else{
    try{document.execCommand('copy');done();}catch(e){toast('请手动全选复制');}
  }
}

/* 联机大厅：入口与配对按钮 */
document.getElementById('coopBtn').onclick=()=>{
  document.getElementById('mainOverlay').classList.remove('show');
  document.getElementById('coopOverlay').classList.add('show');
  netUiStatus(NET.state==='connected'
    ?`已连接 · 当前为${NET.role==='host'?'房主端（权威）':'访客端（客户端）'}`
    :'未连接 · 请选择开房或加入');
};
document.getElementById('coopCloseBtn').onclick=()=>{
  document.getElementById('coopOverlay').classList.remove('show');
  document.getElementById('mainOverlay').classList.add('show');
};
document.getElementById('coopCopyInvite').onclick=()=>netCopy('coopInviteOut');
document.getElementById('coopCopyAnswer').onclick=()=>netCopy('coopAnswerOut');
document.getElementById('coopCreateBtn').onclick=async()=>{
  try{
    netUiStatus('正在生成邀请码…');
    const pack=await netHostCreate();
    document.getElementById('coopInviteOut').value='ZD1:'+b64enc(JSON.stringify(pack));
    netUiStatus('邀请码已生成 · 请把它发给队友，然后粘贴对方回传的应答码');
  }catch(e){netUiStatus('创建房间失败：'+e.message,'bad');}
};
document.getElementById('coopMakeAnswer').onclick=async()=>{
  try{
    const code=document.getElementById('coopInviteIn').value.trim();
    if(!code)throw new Error('请先粘贴房主的邀请码');
    netUiStatus('正在生成应答码…');
    const pack=await netGuestAccept(code);
    document.getElementById('coopAnswerOut').value='ZD1:'+b64enc(JSON.stringify(pack));
    netUiStatus('应答码已生成 · 回传给房主后连接将自动建立');
  }catch(e){netUiStatus('生成应答码失败：'+e.message,'bad');}
};
document.getElementById('coopAcceptBtn').onclick=async()=>{
  try{
    const code=document.getElementById('coopAnswerIn').value.trim();
    if(!code)throw new Error('请先粘贴队友回传的应答码');
    netUiStatus('正在建立数据通道…');
    await netHostAccept(code);
    netUiStatus('应答码已接受 · 正在等待数据通道连通');
  }catch(e){netUiStatus('接通失败：'+e.message,'bad');}
};

/* ============================================================
   3. THREE 基础
   ============================================================ */
const app=document.getElementById('app');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x0b1119);
scene.fog=new THREE.Fog(0x0b1119,52,120);

const camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.1,300);
const camBase=new THREE.Vector3(0,25,29);
const camTarget=new THREE.Vector3(0,0,-15);
camera.position.copy(camBase); camera.lookAt(camTarget);

const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

const clock=new THREE.Clock();

scene.add(new THREE.HemisphereLight(0x9fc6e8,0x1a2028,1.05));
const sun=new THREE.DirectionalLight(0xffe0bd,1.55);
sun.position.set(-14,30,12); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-24; sun.shadow.camera.right=24;
sun.shadow.camera.top=24; sun.shadow.camera.bottom=-46;
sun.shadow.camera.near=1; sun.shadow.camera.far=90; sun.shadow.bias=-.0012;
scene.add(sun);
const fill=new THREE.PointLight(0x4fc3ff,1.0,40); fill.position.set(0,6,0); scene.add(fill);

const M={
  ground:new THREE.MeshStandardMaterial({color:0x2b333c,roughness:1}),
  wall:new THREE.MeshStandardMaterial({color:0x39434d,roughness:.95}),
  turretBase:new THREE.MeshStandardMaterial({color:0x4a5662,roughness:.6,metalness:.5}),
  turretHead:new THREE.MeshStandardMaterial({color:0x66788a,roughness:.5,metalness:.6}),
  barrel:new THREE.MeshStandardMaterial({color:0x2b3440,roughness:.4,metalness:.8}),
  glow:new THREE.MeshBasicMaterial({color:0xffb35c}),
  bullet:new THREE.MeshBasicMaterial({color:0xffd27a}),
  spark:new THREE.MeshBasicMaterial({color:0xffc766,transparent:true,blending:THREE.AdditiveBlending}),
  hpBg:new THREE.MeshBasicMaterial({color:0x101820,transparent:true,opacity:.85,depthTest:false}),
  hpFg:new THREE.MeshBasicMaterial({color:0x66e07a,depthTest:false}),
};
const GEO={
  bullet:new THREE.SphereGeometry(.16,8,8),
  spark:new THREE.SphereGeometry(.09,6,6),
  hpBg:new THREE.PlaneGeometry(1.1,.13),
  hpFg:new THREE.PlaneGeometry(1.1,.13),
};

/* ============================================================
   4. BUILD SCENE / TURRET
   ============================================================ */
function buildScene(){
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(22,50),M.ground);
  ground.rotation.x=-Math.PI/2; ground.position.z=-20; ground.receiveShadow=true; scene.add(ground);
  const grid=new THREE.GridHelper(50,25,0x44525e,0x333e48);
  grid.position.set(0,.012,-20); grid.material.transparent=true; grid.material.opacity=.32; scene.add(grid);
  for(const s of [-1,1]){
    const w=new THREE.Mesh(new THREE.BoxGeometry(.5,1.1,46),M.wall);
    w.position.set(s*(CFG.laneHalfWidth+.4),.55,-19); w.castShadow=true; w.receiveShadow=true; scene.add(w);
    const strip=new THREE.Mesh(new THREE.BoxGeometry(.12,.08,44),
      new THREE.MeshBasicMaterial({color:s<0?0x3a86ff:0xff8a4a}));
    strip.position.set(s*(CFG.laneHalfWidth+.15),1.12,-19); scene.add(strip);
  }
  const line=new THREE.Mesh(new THREE.BoxGeometry(17,.06,.35),
    new THREE.MeshBasicMaterial({color:0xff5b5b,transparent:true,opacity:.85}));
  line.position.set(0,.06,CFG.defenseZ); scene.add(line);defenseLine=line;
  for(const x of [-5,0,5]){
    const ring=new THREE.Mesh(new THREE.RingGeometry(.8,1.05,20),
      new THREE.MeshBasicMaterial({color:0x8a5bff,side:THREE.DoubleSide,transparent:true,opacity:.55}));
    ring.rotation.x=-Math.PI/2; ring.position.set(x,.05,CFG.spawnZ); scene.add(ring);
  }
  const pad=new THREE.Mesh(new THREE.CylinderGeometry(4.2,4.5,.5,24),
    new THREE.MeshStandardMaterial({color:0x3b4753,roughness:.8,metalness:.3}));
  pad.position.set(0,.25,CFG.turretZ); pad.receiveShadow=true; scene.add(pad);turretPad=pad;
  const glowRing=new THREE.Mesh(new THREE.TorusGeometry(4.1,.09,8,48),
    new THREE.MeshBasicMaterial({color:0x4fc3ff}));
  glowRing.rotation.x=-Math.PI/2; glowRing.position.set(0,.52,CFG.turretZ); scene.add(glowRing);padGlowRing=glowRing;
}

/* 每位玩家一座炮台：材质全部克隆，两人配色互不覆盖 */
/* 主角骨架.FBX 绑定姿势网格（Z-up cm → Y-up 游戏单位，面朝 -Z）。由 fbx_extract.js 生成，勿手改 */
const HERO_MESH={"count":3500,"posScale":0.000070344079,"pos":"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","nrm":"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","idx":"AAABAAIAAwAEAAUABgAHAAgACQAKAAsADAANAA4ADgAPAAwAEAARAA8AEgARABAAEgATABEAEAAUABIAFAAQABUAFgAUABUAEgAXABMAGAASABkAGQAaABgAEgAYABsAFwASABsAHAAdABsAHQAeABsAFwAbAB4AFwAeAB8AHgAgAB8AIAAeACEAIQAiACAAHwAjABcAIwAkABcAJQAkACMAHwAmACMAJgAfACcAJwAoACYAJQAjACkAKgApACMAKQArACUALAArACkAJQArAC0ALgAvADAALwAuADEAMgAxADMANAAyADMANAAzADUAMgA0ADYANgA3ADIAOAA3ADYANAA1ADkAOgA7ADQAOwA6ADwANAA9ADoAOQA9ADQAPgA9AD8APwA9AEAAOQBAAD0AOQBBAEAAQABBAEIAQgBDAEAAQwBCAEQAQQA5AEUARQA5AEYARwBFAEYAQQBFAEgASABJAEEASQBIAEoARwBLAEUATABFAEsARwBNAEsATgBNAEcATwBLAE0AUABRAFIAUQBQAFMAVABTAFUAVgBUAFUAVgBVAFcAVABWAFgAWABZAFQAWgBZAFgAVgBXAFsAXABdAFYAXQBcAF4AVgBfAFwAWwBfAFYAYABfAGEAYQBfAGIAWwBiAF8AWwBjAGIAYgBjAGQAZABlAGIAZQBkAGYAYwBbAGcAZwBbAGgAaQBnAGgAYwBnAGoAagBrAGMAawBqAGwAaQBtAGcAbgBnAG0AbQBpAG8AcABtAG8AaQBxAG8AcgBzAHQAdAB1AHIAdgB3AHUAeAB3AHYAeAB5AHcAdgB6AHgAegB2AHsAfAB6AHsAeAB9AHkAfgB4AH8AfwCAAH4AeAB+AIEAfQB4AIEAggCDAIEAgwCEAIEAfQCBAIQAfQCEAIUAhACGAIUAhgCEAIcAhwCIAIYAhQCJAH0AiQCKAH0AiwCKAIkAhQCMAIkAjACFAI0AjQCOAIwAiwCJAI8AkACPAIkAiwCPAJEAkgCLAJEAkwCRAI8AlACVAJYAlgCVAJcAmACWAJcAmACXAJkAmQCaAJgAmgCZAJsAmwCcAJoAnACbAJ0AnQCeAJwAnwCeAJ0AnQCgAJ8AnwCgAKEAoQCiAJ8AoQCjAKIApAClAKYApACmAKcApwCmAKgAqACpAKcAqQCqAKcAqQCrAKoArACnAKoAqwCtAKoAqgCuAKwAqgCtAK8ArgCqALAAqgCvALAAsQCyALMAtACyALEAsgC0ALUAtQC0ALYAtgC0ALcAtgC3ALgAuAC3ALkAuQC3ALoAuwC8AL0AvAC+AL0AvwC+ALwAvwDAAL4AwAC/AMEAwQDCAMAAwgDBAMMAwwDEAMIAxADDAMUAxgDEAMUAxADGAMcAxgDIAMcAyADGAMkAyADJAMoAywDMAM0AywDOAMwAzADOAM8AzwDOANAA0ADOANEA0ADRANIA0wDRAM4A0gDRANQA0QDTANUA0QDWANQA1QDXANEA0QDXANYA2ADZANoA2gDZANsA3ADaANsA3QDaANwA3QDcAN4A3gDcAN8A3wDcAOAA4QDiAOMA4wDiAOQA5ADlAOMA5ADiAOYA5ADnAOUA5QDnAOgA5ADmAOkA6QDnAOQA6gDpAOYA6gDmAOsA7ADqAOsA5wDpAO0A7ADuAOoA7gDsAO8A8ADpAOoA8ADqAO4A8ADtAOkA7gDvAPEA8gDxAO8A8ADuAPMA8QDzAO4A8AD0AO0A8wDxAPUA7QD2AOcA5wD2AOgA9gDtAPQA9gD3AOgA+AD3APYA+AD2APkA+QD6APgA+wD2APQA9gD7APkA+gD5APwA/QD6APwA/gD5APsA+QD+APwA/wD9APwA/wAAAf0AAQH8AP4A/AABAf8AAgEAAf8AAAECAQMBAgEEAQMB/wAFAQIBBQH/AAEBBgEEAQIBBQEGAQIBBgEHAQQBCAEHAQYBBwEIAQkBBgEFAQoBCwEJAQgBCQELAQwBBgENAQgBDQEGAQoBDQELAQgBCwEOAQwBDQEKAQ8BBQEPAQoBDgELARABEAERAQ4BCwENARIBEQEQARMBFAERARMBCwEVARABFQETARABFQELARIBFgEUARMBFAEWARcBFgEYARcBGAEWARkBGgEZARYBFgETARoBGQEaARsBEwEVARwBEwEcARoBHQEcARUBHQEaARwBGgEeARsBHQEeARoBGwEeAR8BHwEeASABHQEVASEBEgEhARUBIgEeAR0BIAEeASIBIwEdASEBIgEdASMBJAEgASIBJAElASABIwEmASIBJAEiASYBJwElASQBJQEnASgBJwEpASgBKgEnASQBJAEmASoBKQEnASsBKgEsAScBJwEsASsBKQErAS0BKQEtAS4BLgEtAS8BLwEtATABKwExAS0BKwEsATEBMgEwAS0BMQEyAS0BMgEzATABMgE0ATMBMQE1ATIBNgE0ATIBMgE1ATYBMQEsATcBNwE1ATEBOAE3ASwBOAEsASoBNQE3ATkBOAEqAToBNgE1ATsBNQE5ATsBPAE3ATgBOgE8ATgBPQE5ATcBPAE9ATcBKgE+AToBKgEmAT4BPwE6AT4BJgE/AT4BQAE8AToBPwFAAToBQQE/ASYBJgEjAUEBQgFAAT8BQgE/AUEBPAFAAUMBQwE9ATwBRAFAAUIBRAFDAUABQQFFAUIBIwFFAUEBQgFGAUQBQgFFAUYBRQEjAUcBRwEjASEBRQFIAUYBRQFHAUgBIQFJAUcBEgFJASEBSgFIAUcBRwFJAUoBSwFJARIBEgENAUsBDQEPAUsBTAFJAUsBTAFKAUkBSwEPAU0BTQFMAUsBSgFMAU4BTwFMAU0BTgFMAU8BUAFIAUoBTgFQAUoBUAFRAUgBRgFIAVEBUgFQAU4BUwFRAVABUgFTAVABRgFRAVQBVQFSAU4BVQFOAU8BRgFUAVYBRAFGAVYBVAFRAVcBVgFUAVgBVAFXAVgBRAFWAVkBVgFYAVkBRAFZAVoBQwFEAVoBWQFbAVoBWwFDAVoBWAFcAVkBWwFZAVwBWwFdAUMBPQFDAV0BXQFbAV4BXgFbAVwBXQFfAT0BXgFfAV0BPQFfATkBYAFcAVgBYAFYAVcBYQE5AV8BOQFhATsBYgFfAV4BYgFhAV8BXgFcAWMBXgFjAWIBYAFjAVwBYQFiAWQBYwFgAWUBZAFmAWEBZgE7AWEBYgFjAWcBaAE7AWYBOwFoATYBaAE0ATYBYgFpAWQBYgFnAWkBagE0AWgBNAFqAWsBaAFsAWoBbAFoAWYBbQFrAWoBawFtAW4BbwFqAWwBagFvAW0BbgFtAXABbwFwAW0BcAFxAW4BcQFwAXIBcwFyAXABcAFvAXMBcgFzAXQBdQF0AXMBbwF1AXMBdAF1AXYBdQF3AXYBeAF3AXkBdwF1AXoBdwF6AXkBewF5AXoBewF6AXUBeQF7AXwBdQFvAX0BdQF9AXsBbAF9AW8BfAF7AX4BfQF+AXsBfAF+AX8BfQFsAYABZgGAAWwBfgF9AYEBgAGBAX0BfgGCAX8BgQGCAX4BgAFmAYMBZgFkAYMBZAFpAYMBhAGAAYMBgwFpAYQBgQGAAYUBgAGEAYUBaQGGAYQBZwGGAWkBhQGEAYcBZwGIAYYBYwGIAWcBiQGEAYYBiQGGAYgBhAGJAYcBYwFlAYgBigGFAYcBigGBAYUBiAFlAYsBiQGIAYsBgQGKAYwBggGBAYwBigGNAYwBggGMAY0BigGHAY4BjQGKAY4BjgGHAY8BjwGHAYkBjQGOAZABkAGOAY8BjQGRAYIBkQF/AYIBkgF/AZEBkQGNAZMBkAGTAY0BlAGSAZEBkwGUAZEBlQGSAZQBlgGVAZcBmAGVAZQBlwGVAZgBmAGUAZkBlwGYAZkBlAGTAZkBmQGaAZcBmQGbAZoBmwGZAZwBnAGdAZsBmQGTAZ4BngGcAZkBnQGcAZ8BngGfAZwBnwGgAZ0BoAGfAaEBogGhAZ8BnwGeAaIBoQGiAaMBowGiAaQBngGkAaIBowGkAaUBkwGmAZ4BpAGeAaYBpgGTAZABpgGnAaQBpAGnAaUBqAGmAZABpwGmAagBkAGpAagBjwGpAZABpQGnAaoBqwGpAY8BqgGnAawBrAGnAagBrQGlAaoBpQGtAa4BrwGuAa0BsAGqAawBrQGqAbABqAGxAawBsgGoAakBqAGyAbEBqQGrAbIBsQGzAawBswGwAawBtAGxAbIBsgGrAbQBswGxAbUBtQGxAbQBtgGwAbMBswG1AbcBtgGzAbcBuAGtAbABuAGwAbYBuQGtAbgBrwGtAbkBugG4AbYBuQG7Aa8BrwG7AbwBuQG4Ab0BvQG4AboBvgG7AbkBuQG9Ab4BvwG8AbsBuwG+Ab8BvAG/AcABwQG+Ab0BugHBAb0BwAG/AcIBwgHDAcABvgHEAb8BxQHDAcIBxQHGAcMBxwHEAb4BvgHBAccBxQHIAcYBxgHIAckBygHFAcIByQHIAcsByQHLAcwBzQHMAc4BzAHLAc4BywHPAc4ByAHQAcsBzwHLAdAByAHFAdEB0AHIAdEBxQHKAdEB0gHPAdAB0AHRAdIBzwHSAdMB1AHRAcoB1AHSAdEB0wHSAdUB1QHWAdMB1wHWAdUB1QHYAdcB2QHYAdUB0gHaAdUB1QHaAdkB0gHUAdoB2gHbAdkB3AHaAdQB3AHbAdoB3QHbAdwB3gHbAd0B1AHfAdwB3gHdAeAB4QHeAeAB4AHiAeEB4gHgAeMB4AHkAeMB5AHgAeUB3QHlAeAB5gHkAeUB3AHnAd0B5wHlAd0B5wHcAd8B5gHlAegB5QHnAekB6QHoAeUB5gHoAeoB5gHqAesB6wHsAe0B6wHqAewB7AHqAe4B7wHqAegB6gHvAe4B6AHpAe8B7wHwAe4B8AHvAfEB6QHxAe8B8QHyAfAB8QHpAfMB5wHzAekB8gHxAfQB8wH0AfEB9AH1AfIB8wHnAfYB3wH2AecB9AHzAfcB9gH3AfMB9QH0AfgB9wH4AfQB+AH5AfUB+QH6AfsB+QH4AfoB+AH8AfoB/QH8AfgB/QHyAPwB/gH4AfcB/gH9AfgB/wHyAP0B/QH+Af8B/wHxAPIA/wH1APEAAAL+AfcB9wH2AQAC/gEBAv8B/gEAAgEC9QD/AQICAQICAv8BAwIAAvYB9gHfAQMCBAIBAgACAAIDAgQCBQIDAt8B3wHUAQUCygEFAtQBBgIDAgUCBgIEAgMCBQLKAQcCBwIGAgUCwgEHAsoBBwLCAb8BCAIHAr8BBgIHAggCxAEIAr8BBgIJAgQCCAIJAgYCCgIIAsQBCQIIAgoCxAHHAQoCCQILAgQCAQIEAgsCDAIBAgsCCQIMAgsCAQIMAgICDAIJAg0CCQIKAg0CAgIMAg4CDAINAg4CAgIOAvUADgLzAPUACgIPAg0CDQIPAg4CDwIKAhACEAIKAscBDgIPAhECDwIQAhEC8wAOAhICEgIOAhECEgLwAPMA8AASAhMC8AATAvQAEgIUAhMCFAL0ABMCFAISAhEC+wD0ABQC+wAUAv4AEQIVAhQCEQIQAhUC/gAUAhYCFAIVAhYCFgIBAf4AFQIQAhcCEALHARcCwQEXAscBFQIYAhYCFQIXAhgCGQIBARYCFgIYAhkCGgIBARkCGAIaAhkCGgIFAQEBGgIPAQUBGwIYAhcCFwLBARsCHAIaAhgCGAIbAhwCHQIPARoCHQIaAhwCGwIdAhwCHQJNAQ8BGwIeAh0CHgJNAR0CGwLBAR8CGwIfAh4CwQG6AR8CTQEeAiACTQEgAk8BIQIgAh4CHwIhAh4CIgJPASACIAIhAiICHwK6ASMCugG2ASMCHwIkAiECHwIjAiQCtgElAiMCJAIjAiUCJQK2AbcBIQIkAiYCJgIkAiUCJgIiAiECtwEnAiUCJQInAiYCJwK3ASgCtwG1ASgCJgInAikCJgIpAiICJwIoAioCKgIpAicCKAK1ASsCKgIoAisCKwK1AbQBLAIpAioCIgIpAiwCKgItAiwCLQIiAiwCKwIuAioCLgItAioCLQIvAiICLwJPASICLwJVAU8BLQIwAi8CLwIwAlUBLgIwAi0CMAIxAlUBMQJSAVUBLgIyAjACMgIxAjACLgIrAjMCMwIyAi4CtAEzAisCMQIyAjQCtAE1AjMCtAGrATUCMwI2AjICNAIyAjYCMwI1AjcCMwI3AjYCOAI1AqsBNwI1AjgCjwE4AqsBiQE4Ao8BiQE3AjgCiwE3AokBNgI3AosBNgKLATkCNAI2AjkCiwFlATkCOQI6AjQCZQE7AjkCOQI7AjoCYAE7AmUBVwE7AmABNAI6AjwCOwI8AjoCOwJXATwCNAI8AjECVwFRATwCMQI8AlIBPAJRAVMBUgE8AlMBPQI+Aj8CQAI+Aj0CQQJAAj0CQAJCAj4CQQJDAkACQwJCAkACRAJDAkECRAJFAkMCRgJDAkUCRwJGAkUCQgJDAkgCSAJDAkYCRwJJAkYCSAJGAkkCSQJHAkoCSwJCAkgCSwJIAkkCQgJLAkwCTQJJAkoCSwJJAk0CTQJKAk4CTwJMAksCSwJNAk8CUAJNAk4CTwJNAlACUAJOAlECTAJPAlICTAJSAlMCVAJQAlECVAJPAlACVAJRAlUCVgJUAlUCUgJXAlMCVwJSAk8CUwJXAlgCWAJXAlkCVwJPAloCTwJUAloCVwJbAlkCWwJXAloCXAJUAlYCXQJcAlYCVAJeAloCXgJUAlwCWgJeAlsCXQJfAlwCXwJeAlwCYAJfAl0CYQJbAl4CXgJfAmECXwJgAmICYQJfAmICYwJiAmACZAJbAmECWwJkAlkCWQJkAmUCZQJkAmYCYgJnAmECZAJhAmcCYgJjAmgCaAJnAmICaQJoAmMCaAJqAmcCagJoAmkCagJkAmcCawJqAmkCagJsAmQCZgJkAmwCagJrAm0CbAJqAm0CbgJrAm8CbQJrAm4CbAJwAmYCcAJsAm0CcAJtAm4CZgJwAnECcAJuAnICcQJwAnICcQJyAnMCdAJ1AnYCdwJ2AnUCdgJ3AngCdQJ5AncCegJ4AncCeAJ6AnsCfAJ3AnkCdwJ8AnoCfQJ7AnoCewJ9An4CegJ8An8CegJ/An0CeQKAAnwCfAKAAn8CgQKAAnkCgAKBAoICgwJ+An0ChAJ+AoMCfQJ/AoUCgwJ9AoUCfwKAAoYCfwKGAoUChAKDAocCiAKGAoAChwKJAoQCigKEAokChwKDAosCgwKFAosCiQKHAowChwKLAowCiQKNAooCjgKKAo0CjwKJAowCjQKJAo8CjQKQAo4CkAKNAo8CjgKQApECkgKPAowCjAKLApICkwKRApACkQKTApQClAKTApUCkAKPApYCkAKWApMClwKVApMClgKYApMClwKTApgClgKPApkClgKZApgCmgKVApcClQKaApsCmAKcApcCmgKXApwCnQKbApoCnQKaApwCngKbAp0CnAKYAp8CnwKYApkCnQKcAqACngKdAqECoAKhAp0CnAKiAqACoQKgAqICogKcAqMCnAKfAqMCpAKhAqICogKjAqUCogKlAqQCnwKmAqMCpQKjAqYCoQKnAp4CqAKeAqcCqAKnAqkCpwKqAqkCpwKrAqoCpwKhAqwCqwKnAqwCpAKsAqECrQKrAqwCpAKuAqwCrgKkAqUCrwKtAqwCrwKsAq4CrQKvArACpQKxAq4CsQKlAqYCrgKyAq8CsgKuArECrwKzArACswKvArICtAKwArMCswKyArUCtQK0ArMCsgKxArYCtgK1ArICtAK1ArcCtAK3ArgCuAK5AroCuAK3ArkCuQK3ArsCtwK1ArwCvAK7ArcCtgK8ArUCvQK7ArwCvQK8Ar4CvAK2Ar4CvwK9Ar4CwAK+ArYCwAK2ArECvgLBAr8CvgLAAsECwQLCAr8CwgLDAr8CxALBAsACwwLCAsUCwwLFAsYCwQLHAsICwQLEAscCxQLCAsgCxwLIAsICxgLFAskCyQLKAsYCyALLAsUCxQLLAskCyALHAssCzALKAskCyQLLAswCzQLKAswCygLNAs4CzwLMAssCzgLNAtAC0QLOAtACzALSAs0C0ALNAtICzALPAtIC0wLRAtAC0ALSAtQC1ALTAtACzwLVAtIC1ALSAtUC0QLTAtYC0QLWAtcC2ALTAtQC1wLWAtkC1wLZAtoC0wLbAtYC0wLYAtsC2QLWAtwC2wLcAtYC3QLaAtkC3QLeAtoC3gLdAt8C4ALZAtwC3QLZAuAC4QLfAt0C3wLhAuIC4wLdAuAC4wLhAt0C5ALiAuEC5ALlAuIC5gLiAuUC5ALhAucC5ALnAuUC4wLnAuEC5QLoAuYC6QLmAugC6ALqAukC5QLrAugC5wLrAuUC6ALsAuoC7QLqAuwC7gLoAusC6ALuAuwC7QLsAu8C8ALtAu8C7ALuAvEC7ALxAu8C8ALvAvIC8wLvAvEC8gLvAvMC9ALxAu4C8gL1AvAC8AL1AvYC9wLxAvQC9wLzAvEC9gL1AvgC9gL4AvkC9QL6AvgC+wL5AvgC+wL4AvoC+QL7AvwC/QL5AvwC9QL+AvoC/gL1AvIC/QL8Av8CAAP9Av8C/AL7AgED/wL8AgED+wL6AgIDAgMBA/sCAAP/AgMDBAMAAwMDBQP/AgEDAwP/AgUDBgMFAwEDAQMCAwYDBwMDAwUDBwMFAwYDCAMEAwMDBwMIAwMDCQMEAwgDBAMJAwoDCAMHAwsDCgMJAwwDCgMMAw0DCQMIAw4DCwMOAwgDDAMJAw8DDgMPAwkDDAMQAw0DEQMNAxADEgMTAxEDEgMRAxADEAMUAxIDEAMMAxUDFAMQAxUDDwMVAwwDFQMWAxQDFAMWAxcDDwMYAxUDFgMVAxgDGQMXAxYDFgMYAxkDGgMXAxkDGAMPAxsDDgMbAw8DHAMZAxgDGAMbAxwDGQMdAxoDGQMcAx0DGgMdAx4DGwMOAx8DCwMfAw4DBwMfAwsDIAMeAx0DHgMgAyEDIAMiAyEDIwMiAyADIwMgAyQDIAMdAyUDJQMkAyADJgMlAx0DJgMdAxwDJAMlAycDJAMnAygDHAMpAyYDKQMcAxsDJgMqAyUDKgMmAykDKwMnAyUDJQMqAysDJwMsAygDLQMoAywDJwMrAy4DJwMuAywDLgMrAyoDLAMvAy0DLAMuAy8DLwMwAy0DMAMxAy0DMgMxAzADMwMvAy4DLwMzAzADKgM0Ay4DKgMpAzQDLgM0AzUDLgM1AzMDKQM2AzQDNQM0AzYDGwM2AykDHwM2AxsDNwM1AzYDNwM2Ax8DNQM4AzMDNwMfAzkDHwMHAzkDOgM1AzcDOgM4AzUDOQMHAwYDNwM7AzoDNwM5AzsDOgM7AzwDPAM7AzkDPAM9AzoDPQM4AzoDPAM5Az4DOQMGAz4DPwM9AzwDPwM8Az4DQAM4Az0DPwNBAz0DQAM9A0EDQgM/Az4DQgNBAz8DPgMGA0MDPgNDA0IDQwMGA0QDBgMCA0QDQgNDA0UDAgNGA0QDRgNDA0QDRQNDA0YDAgP6AkYD/gJGA/oCRQNHA0IDRwNBA0IDSANHA0UDRwNIA0EDSQNIA0UDRgNJA0UDQQNIA0oDSgNIA0kD/gJLA0YDTANJA0YDSwNMA0YDTQNLA/4CTANLA00DTQP+AvIC8gLzAk0DTANNA04DTgNNA/MCSQNMA08DTwNMA04DSgNJA08DTgPzAlAD9wJQA/MCTgNRA08DUANRA04DSgNPA1IDUwNRA1ADTwNRA1QDVANRA1MDTwNVA1IDVANVA08DSgNSA1YDVgNBA0oDVgNAA0EDVQNXA1IDUgNXA1YDVQNYA1cDVgNZA0ADWgNYA1UDVQNUA1oDWwNWA1cDWwNXA1gDVgNbA1kDWgNcA1gDWwNYA1wDWgNUA10DVANTA10DWgNdA14DXgNcA1oDXQNTA18DXgNdA18DXwNTA1ADYANfA1ADYANQA/cCYQNfA2ADXgNfA2EDYAP3AmIDYANiA2EDYgP3AvQCYwNeA2EDYQNiA2QDZANjA2ED9AJlA2IDYgNlA2QDZgNeA2MDZgNcA14DZwNjA2QDaANcA2YDWwNcA2gDZgNjA2kDaQNjA2cDagNoA2YDaQNqA2YDawNnA2QDZANlA2sDaQNnA2wDbANnA2sDbQNpA2wDagNpA20DbgNsA2sDbANvA20DbwNsA24DbQNwA2oDbwNwA20DawNxA24DawNlA3EDbgNyA28DcwNuA3EDcgNuA3MDcANvA3QDbwNyA3QDcQN1A3MDdgNyA3MDdQN2A3MDdgN3A3IDeAN2A3UDeQNyA3cDeQN0A3IDeQN3A3oDeAN1A3sDewN8A3gDeQN6A30DdAN5A30DfQN6A34DewN/A3wDgAN8A38DgQN7A3UDdQNxA4EDgQN/A3sDZQOBA3EDggOBA2UDZQP0AoID9ALuAoIDggPuAusCgQOCA4MDggPrAoMDfwOBA4MDhAODA+sC6wLnAoQDgwOFA38DhQODA4QDhgN/A4UDgAN/A4YDhAOHA4UDhwOGA4UDiAOEA+cChwOEA4gDiQOIA+cCiQOHA4gD5wLjAokDhwOKA4YDhwOJA4oDgAOGA4sDigOLA4YDgAOLA4wDjQOKA4kDigONA4sDiQPjAo0DjgOMA4sDjgOPA4wDkAOLA40DiwOQA44DkQONA+MCkAONA5ED4AKRA+MCjwOOA5IDkAOSA44DjwOSA5MDlAORA+AC3AKUA+ACkQOVA5ADlAOVA5EDkgOQA5YDlQOWA5ADlwOUA9wClwPcAtsClQOUA5gDlwOYA5QDlgOZA5IDkgOZA5MDlgOVA5oDkwOZA5sDkwObA5wDmQOWA50DnQObA5kDmgOdA5YDngOcA5sDngOfA5wDoAObA50DngOhA58DoQOiA58DngObA6MDowOhA54DoAOjA5sDpAOiA6EDpAOlA6IDpAOmA6UDoQOnA6QDoQOjA6cDqAOmA6QDpAOnA6gDpgOoA6kDowOqA6cDqgOoA6cDqwOpA6gDqAOqA6sDqQOrA6wDggKsA6sDrQOCAqsDrQOAAoICrQOIAoACqwOuA60DrgOIAq0DqwOqA64DrgOvA4gCrgOqA7ADrgOwA68DqgOjA7EDqgOxA7ADoAOxA6MDsAOxA7IDsAOyA68DsQOgA7MDswOyA7EDswOgA7QDoAOdA7QDnQOaA7QDtQOzA7QDtAOaA7UDsgOzA7YDtgOzA7UDtQOaA7cDlQO3A5oDmAO3A5UDtgO1A7gDtQO3A7gDtgO5A7IDuQO2A7gDtwOYA7oDuAO3A7oDugOYA7sDuwOYA5cDuAO6A7wDuQO4A7wDugO7A70DvAO6A70DuwOXA74DuwO+A70DlwPbAr4DvAO9A78DwAO+A9sCwAPbAtgCvQO+A8EDvwO9A8EDvgPAA8IDwQO+A8IDwwO/A8EDwwPBA8IDxAO8A78DxAO/A8MDvAPEA8UDuQO8A8UDxgPEA8MDxwO5A8UDsgO5A8cDrwOyA8cDxAPIA8UDxAPGA8gDyQPHA8UDyQPFA8gDrwPHA8oDyQPKA8cDygPLA68DywOIAq8DywOGAogChgLLA4UCzAPLA8oDywPMA4UCzAPKA8kDiwKFAswDiwLMA8kDkgKLAskDyQPIA80DxgPNA8gDzgOSAskDzgPJA80DxgPPA80DzwPOA80D0APPA8YDwwPQA8YD0APDA8IDwAPQA8ID0QPOA88D0QPPA9ADzgPSA5IC0gPOA9EDjwKSAtID0gOZAo8C0APAA9MD0wPAA9gC1APQA9MD0QPQA9QD0wPYAtUD1QPYAtQC1ALVAtUD1QPVAtMD0wPVAtQD0QPUA9YD1QLXA9QD1APXA9YD1gPYA9ED1gPXA9gD2APZA9ED0gPRA9kD1wPaA9gD2APaA9kD1wPVAtsD2gPXA9sD1QLcA9sDzwLcA9UC3QPcA88C2wPcA90DywLdA88CxwLdA8sC3gPaA9sD3gPbA90D3wPdA8cC3wPeA90D2gPeA+AD2gPgA9kD4QPeA98D4APeA+ED4APiA9kD4APhA+ID4gPSA9kD0gPiA5kCmQLiA+MD4gPhA+MD4wOfApkC4wPhA+QD4QPfA+QD4wPlA58C5QPjA+QD5QOmAp8C5gPkA98D5gPlA+QD5QPmA6YC5gPfA8cC5gOxAqYCxwLEAuYDsQLmA8ACxALAAuYD5wPoA+kD6gPpA+gD6APrA+oD6QPqA+wD7QPqA+sD6wPuA+0D7wPsA+oD6gPtA+8D8APtA+4D7gPxA/AD7QPyA+8D7QPwA/ID7APvA/MD7wPyA/MD9APsA/MD8wP1A/QD9gPwA/ED9wP2A/ED8AP4A/ID9gP4A/AD8gP5A/MD8gP4A/kD9wP6A/YD+wPzA/kD+gP3A/wD/QP8A/cD+gP+A/YD9gP+A/gD/AP/A/oD+gP/A/4D/AP9AwAEAQQABP0DAgT/A/wDAAQCBPwDAQQDBAAEAAQDBAIEMgMDBAEEMgMwAwMEMAMEBAMEAwQEBAIEBAQwAzMDBAQzAzgDBAQ4AwIEQAMCBDgDAgRAA1kDWQP/AwIE/wNZA/4DWQNbA/4D/gNbAwUE/gMFBPgDBQRbAwYEWwNoAwYEBwT4AwUEBQQGBAcE+QP4AwcEBwT7A/kDCAQGBGgDBgQIBAcEBwQIBPsDCARoA2oDCQQIBGoDCQRqA3ADCgT7AwgECgQIBAkECwQJBHADCgQJBAsEdAMLBHADCgQMBPsDDATzA/sDDAT1A/MDDQQMBAoEDAQNBPUDDQQKBAsE9QMNBA4EDQQPBA4EDwQNBBAECwQQBA0EEAQRBA8ECwR0AxIEEAQLBBIEfQMSBHQDEQQQBBMEEwQQBBIEfQMTBBIEEwQUBBEEEwR9A34DEwR+AxQEFQQWBBcEFQQXBBgEGQQVBBgEGAQXBBoEGwQZBBgEHAQZBBsEGAQaBB0EGwQYBB0EHQQaBB4EGgQfBB4EHgQfBCAEIQQbBB0EIQQdBB4EHAQbBCIEIgQjBBwEJAQbBCEEIgQbBCQEIgQlBCMEJgQjBCUEJAQnBCIEJwQlBCIEJgQlBCgEKAQpBCYEJwQqBCUEJQQqBCgEKAQrBCkEKgQrBCgEKwQsBCkELQQpBCwELgQrBCoELAQvBC0EMAQtBC8EMAQvBDEELAQrBDIEKwQuBDIEMwQvBCwEMwQsBDIENAQxBC8ENQQvBDMENQQ0BC8ENAQ2BDEENgQ0BDUENgQ3BDEENgQ4BDcEOQQ4BDYEOAQ5BDoEOgQ5BDsENgQ7BDkEOgQ7BDwEOwQ9BDwENgQ1BD4ENgQ+BDsEOwQ/BD0EPQQ/BEAEQQQ/BDsEPwRBBEAEPgRBBDsEQgRABEEEQwRCBEEERARBBD4EQwRBBEQERAQ+BDUERAQ1BDMEQwREBEUERAQzBEYERgRFBEQERgQzBDIERwRGBDIERgRHBEUELgRHBDIERwRIBEUESARJBEUELgRKBEcERwRKBEgESwRJBEgESgRLBEgETARJBEsESwRNBEwELgROBEoESgROBEsETgQuBCoESwRPBE0ETgRPBEsEUARNBE8EUQROBCoETgRRBE8EUgRQBE8EUQRSBE8EUwRQBFIEVARQBFMEVQRRBCoEKgQnBFUEVQQnBFYEVgRRBFUEJwQkBFYEUQRXBFIEVgRXBFEEUwRSBFcEJARYBFYEVgRYBFcEWAQkBFkEJAQhBFkEWQQhBFoEWgQhBB4EWARZBFsEWQRaBFsEWgQeBFwEHgQgBFwEXAQgBF0EXgRaBFwEWwRaBF4EXARdBF8EXgRcBF8EXwRdBGAEXQRhBGAEYARhBGIEYwReBF8EYARiBGQEZARiBGUEZgRfBGAEZgRgBGQEZgRjBF8EZQRnBGgEZARlBGkEaQRlBGgEagRmBGQEagRkBGkEawRpBGgEbARrBGgEawRsBG0EawRuBGkEbgRqBGkEawRtBG8EbgRrBG8EbwRtBHAEcQRuBG8EbwRwBHIEcgRxBG8EcgRwBHMEcAR0BHMEcwR0BHUEdgRyBHMEcwR1BHcEdwR2BHMEdwR1BHgEdQR5BHgEeAR5BHoEdgR7BHIEcgR7BHEEeAR6BHwEfQR8BHoEeAR+BHcEfAR+BHgEfgR/BHcEdwR/BHYEfgR8BIAEfwR+BIAEgQR8BH0EfQSCBIEEgwR2BH8EewR2BIMEggSEBIEEggSFBIQEfASBBIYEgQSEBIYEhQSHBIQEhQSIBIcEhASHBIkEhASJBIYEhwSIBIoEhwSKBIkEiASLBIoEiwSMBIoEjASNBIoEiQSKBI0EjQSMBI4EiQSNBI8EjwSNBI4EhgSJBI8EjwSOBJAEkASRBI8EhgSPBJEEkASSBJEEkgSTBJEEkQSTBIYEkgSUBJMEkwSUBJUEkwSWBIYElgR8BIYEfASWBIAEkwSVBJcElgSTBJcElgSXBIAElQSYBJcEmASZBJcEgASXBJkEmASaBJkEgASZBJsEfwSABJsEmwSDBH8EmQScBJsEnASDBJsEmgScBJkEnQSDBJwEewSDBJ0EmgSeBJwEnwR7BJ0EewSfBHEEmgSgBJ4EmgShBKAEogScBJ4EogSeBKAEnQScBKMEowScBKIEnQSjBKQEpASfBJ0EpQSkBKMEogSlBKMEnwSkBKYEpgSkBKUEnwSnBHEEpwRuBHEEqASfBKYEpwSfBKgEqQRuBKcEqASpBKcEqQSoBKYEqQRqBG4EpgSqBKkEpQSqBKYEqwRqBKkEqgSrBKkErARqBKsErARmBGoEqgStBKsErQSsBKsErgRmBKwEYwRmBK4ErQSvBKwErgSsBK8ErQSqBLAEsASvBK0EsQRjBK4EXgRjBLEEsgSuBK8EsgSxBK4EswReBLEEWwReBLMEsgS0BLEEsQS0BLMEswS1BFsEtQRYBFsEtAS2BLMEswS2BLUEsgS3BLQEtAS3BLYEWAS1BLgEtgS4BLUEuQSyBK8EsgS5BLcEuQSvBLoEsAS6BK8EtwS7BLYEtgS7BLgEuQS8BLcEugS9BLkEuQS9BLwEugS+BL0EvAS/BLcEwAS+BLoEsATABLoEtwS/BMEEtwTBBLsEvwS8BMIEwQTDBLsExATCBLwEvAS9BMQEvwTCBMUExgTEBL0ExwTCBMQExwTFBMIExgTIBMQExwTEBMgExgS9BMkEvgTJBL0EyATGBMoEyQTKBMYEyQS+BMsEvgTABMsEzATKBMkEzATJBMsEzQTIBMoExwTIBM0EzgTKBMwEzQTKBM4EzwTMBMsEwATPBMsEzgTMBNAE0QTPBMAEzwTSBMwE0gTQBMwE0wTPBNEE0wTSBM8EwATUBNEE1ATABLAE1QTSBNME0gTVBNYE1QTTBNcE2ATXBNME2QTSBNYE0gTZBNAE1gTaBNkE2ATTBNsE3ATYBNsE2gTdBNkE3ATbBN4E3wTcBN4E2gTgBN0E2gThBOAE4QTiBOAE2QTdBOME3QTgBOME2QTjBNAE5ATgBOIE4gTlBOQE4ATmBOME4ATkBOYE0ATjBOcE0ATnBM4E4wToBOcE4wTmBOgEzgTnBOkE6ATpBOcEzgTpBM0E6gToBOYE6ATrBOkE6ATqBOsE6QTsBM0E6wTtBOkE7ATpBO0E7ATuBM0E7gTHBM0E7gTsBO8E7wTsBO0E8ATHBO4E7gTvBPAE8ATxBMcExwTxBMUE8gTxBPAE8QTyBMUE8wTwBO8E8wTyBPAE9ATzBO8E8gTzBPUE8wT0BPUE9QT2BPIE9AT3BPUE9gT4BPIE8gT4BMUEvwTFBPgE9gT5BPgEvwT4BMEE9AT6BPcE9ATvBPoE+wT3BPoE7wT8BPoE7wTtBPwE+gT9BPsE+gT8BP0E/gT7BP0E/ATtBP8E/QQABf4EAQX+BAAF/AQCBf0E/QQCBQAF/AT/BAIFAAUDBQEF/wTtBAQF6wQEBe0EBAXrBOoEAAUFBQMFBQUGBQMFBAUHBf8E6gQHBQQFBQUIBQYFCAUJBQYFAAUKBQUFAgUKBQAFCwUIBQUFCgULBQUFAgUMBQoFAgX/BAwFCgUMBQsFDAX/BAcFCAUNBQkFDQUOBQkFDwUOBQ0FEAUNBQgFCwUQBQgFDwUNBREFEAURBQ0FEgUPBREFEwUSBREFEwURBRAFEgUTBRQFFQUTBRAFFAUTBRUFFQUQBQsFFgUVBQsFDAUWBQsFFwUUBRUFFwUVBRYFGAUWBQwFGAUXBRYFBwUYBQwFGQUUBRcFGgUUBRkFGwUXBRgFGwUZBRcFHAUYBQcFHAUbBRgF6gQcBQcFHQUZBRsFHQUbBRwFGQUeBRoFHQUeBRkFHgUfBRoFHgUgBR8FHgUhBSAFIQUeBR0FIAUhBSIFIwUiBSEFIwUhBSQFJAUhBR0FJQUjBSQFJQUkBSYFJgUkBR0F5QQlBSYF5QQmBeQEJgUdBScFJwUdBRwFHAXqBCcF5AQmBSgFJgUnBSgF6gQoBScF5AQoBeYEKAXqBOYEKQUqBSsFKQUsBSoFLQUsBSkFLAUuBSoFLwUsBS0FMAUvBS0FLAUxBS4FLwUxBSwFMQUyBS4FLgUyBTMFMgU0BTMFNQUxBS8FNQUyBTEFMAU2BS8FNgUwBTcFOAU1BS8FNgU4BS8FNgU3BTkFOgU5BTcFOAU2BTsFOwU2BTkFOgU8BTkFPAU6BT0FOwU5BT4FOQU8BT4FPAU9BT8FPgU8BT8FPwU9BUAFQQVABT0FQgU+BT8FQAVBBUMFRAVDBUEFRAVFBUMFQAVGBT8FPwVGBUIFRwVABUMFRwVGBUAFSAVDBUUFSQVGBUcFSgVDBUgFSgVHBUMFSAVFBUsFSwVKBUgFSwVFBUwFSwVMBU0FTgVHBUoFTgVJBUcFSwVPBUoFTgVKBU8FUAVLBU0FTQVRBVAFSwVQBVIFUQVSBVAFSwVSBU8FUQVTBVIFUgVTBVQFUgVUBVUFVAVWBVUFTwVSBVcFVwVSBVUFVQVWBVcFTgVPBVcFWAVXBVYFWQVXBVgFWQVOBVcFWQVaBU4FSQVOBVoFSQVaBVsFWwVGBUkFQgVGBVsFWwVaBVwFXAVaBV0FQgVbBV4FWwVcBV4FXwVcBV0FXgVcBV8FYAVfBV0FXwVgBWEFQgVeBWIFXgVfBWIFYgU+BUIFXwVhBWMFYgVfBWMFZAVjBWEFZQU+BWIFYgVjBWUFZgVjBWQFZQVjBWYFZwVmBWQFaAVnBWQFaQU+BWUFPgVpBTsFaQVqBTsFagVpBWUFOwVqBTgFZQVmBWsFagVlBWsFZwVrBWYFOAVqBWwFagVrBWwFbAVtBTgFOAVtBTUFbQVuBTUFbgUyBTUFbAVvBW0FbQVvBW4FbgVwBTIFMgVwBTQFcAVxBTQFcgVwBW4FbwVyBW4FcAVzBXEFcgVzBXAFcwV0BXEFcQV0BXUFdAV2BXUFdwVzBXIFdAV4BXYFeAV5BXYFegV0BXMFegV4BXQFegVzBXcFeQV7BXwFeAV9BXkFfQV7BXkFfgV4BXoFfgV9BXgFfwV7BX0FgAV7BX8FfwWBBYAFfwV9BYIFggV9BX4FfwWDBYEFggWDBX8FgwWEBYEFhQWDBYIFgwWGBYQFhgWDBYUFhgWHBYQFhAWHBYgFhwWJBYgFigWHBYYFhwWLBYkFiwWHBYoFiwWMBYkFiQWMBY0FjAWOBY0FjAWLBY8FjAWQBY4FkAWMBY8FkQWOBZAFjwWLBZIFiwWKBZIFkwWRBZAFkQWTBZQFjwWVBZAFkgWVBY8FlAWTBZYFlAWWBZcFkAWYBZMFkwWYBZYFlwWWBZkFlwWZBZoFlgWbBZkFlgWYBZsFmQWcBZoFmQWbBZwFmgWcBZ0FnQWcBZ4FngWcBZ8FmwWfBZwFnwWgBZ4FmwWhBZ8FoQWgBZ8FmAWhBZsFoQWiBaAFogWhBaMFmAWjBaEFogWjBaQFpAWjBaUFowWYBaUFpAWlBaYFpQWnBaYFpQWYBagFqAWYBZAFkAWVBagFpQWpBacFqAWpBaUFqAWVBakFpwWpBaoFqgWpBasFlQWrBakFqgWrBawFlQWtBasFkgWtBZUFqwWtBa4FrAWrBa4FrQWSBa8FrgWtBa8FrwWSBYoFrAWuBbAFsQWvBYoFigWGBbEFhgWFBbEFsQWyBa8FsgWuBa8FsQWFBbMFswWyBbEFswWFBbQFtAWFBYIFsgW1Ba4FtgW0BYIFtgWCBX4FtAW3BbMFtwW0BbYFuAWyBbMFsgW4BbUFtwW5BbMFswW5BbgFtgW5BbcFugW1BbgFuQW6BbgFtQW7Ba4FuwW1BboFuwWwBa4FuQW2BbwFugW5BbwFuwW9BbAFrAWwBb0FrAW9Bb4FuwW/Bb0FvQXABb4FwQW+BcAFwgXBBcAFvwXDBb0FvQXDBcAFvwW7BcQFwwW/BcQFxAW7BboFwgXABcUFxQXGBcIFwAXHBcUFwwXHBcAFyAXGBcUFxwXIBcUFxgXIBckFyQXIBcoFywXJBcoFzAXIBccFzQXLBcoFywXNBc4FyAXPBcoFyAXMBc8FzwXNBcoF0AXMBccFzwXMBdEF0QXMBdAF0gXNBc8F0QXSBc8FzgXNBdMFzgXTBdQFzQXSBdUFzQXVBdMF1gXSBdEF0gXWBdUF1wXUBdMF1AXXBdgF2QXTBdUF2QXXBdMF2AXXBdoF2AXaBdsF1wXZBdwF1wXcBdoF2wXaBd0F2gXcBd0F3gXbBd0F3gXdBd8F3QXcBd8F3gXfBeAF4AXfBeEF4QXfBeIF4QXiBeMF3AXkBd8F3wXkBeIF4gXkBeMF2QXkBdwF4wXkBeUF5QXkBeYF2QXnBeQF5gXkBecF5wXZBdUF5gXnBegF5wXVBegF6AXpBeYF1QXWBegF1gXpBegF1gXqBekF6gXWBdEF6gXRBesF0AXrBdEF0AXsBesF7QXsBdAF7QXuBewF0AXHBe0F7gXtBe8FwwXtBccF8AXvBe0F8QXtBcMF8QXwBe0FwwXEBfEF8AXyBe8F8QXEBfMF8QXzBfAF9AXyBfAF9QXyBfQF8AXzBfYF9gX0BfAF9QX0BfcF+AX1BfcF+QX0BfYF+AX3BfoF+AX6BfsF9wX0BfwF/AX6BfcF/AX0BfkF+wX6Bf0F+wX9Bf4F/wX6BfwF+gX/Bf0F/AX5BQAGAQb/BfwFAQb8BQAG/QX/BQIGAAYDBgEGAwYABgQGBQYBBgMGBAYABgYGAAb5BQYGBgb5BfYFBAYGBgcGCAYBBgUG/wUBBggG/wUIBgIGCAYFBgkGBwYGBgoGBgb2BQoGBwYKBgsG9gXzBQoGCwYKBgwGCQYNBggGDQYCBggGCQYOBg0GCQYPBg4GDgYPBhAGDQYRBgIGEQYNBg4GEQYSBgIGAgYSBv0FEgb+Bf0FEwb+BRIGEgYRBhMGEwYUBv4FEwYVBhQGEwYRBhYGEQYOBhYGFQYTBhcGEwYWBhcGFQYXBhgGFwYZBhgGFwYaBhkGFwYWBhoGGQYaBhsGGwYaBhwGFgYdBhoGGgYdBhwGFgYOBh0GDgYQBh0GHgYcBh0GHQYQBh4GHwYMBgoGHwYgBgwGHwYKBiEGCgbzBSEGIgYgBh8GIAYiBiMG8wUkBiEG8wXEBSQGugUkBsQFIwYiBiUGJgYjBiUGugUnBiQGJwa6BbwFJgYlBigGJgYoBikGvAUqBicGJwYqBiQGKQYoBisGLAYpBisGLAYrBi0GLAYtBi4GKwYoBi8GLgYtBjAGLgYwBjEGMgYtBisGLQYyBjAGMgYrBi8GMQYwBjMGMQYzBjQGNQY0BjMGMAY2BjMGMAYyBjYGNQYzBjcGMwY2BjcGNQY3BjgGOAY3BjkGOQY3BjoGNgY6BjcGOQY6BjsGOwY6BjwGNgY9BjoGPAY6Bj0GMgY9BjYGPAY9Bj4GMgY/Bj0GPgY9Bj8GPwYyBi8GPgY/BkAGQAY/BkEGPwYvBkEGQAZBBkIGLwZDBkEGLwYoBkMGQQZEBkIGQQZDBkQGQgZEBkUGQwYoBiUGRQZEBkYGRAZDBkYGRQZGBkcGQwYlBkgGRgZDBkgGJQZJBkgGSAZJBkYGJQYiBkkGSQYiBh8GRwZGBkoGRgZJBkoGRwZKBksGSQYfBkwGSgZJBkwGIQZMBh8GSwZKBk0GSgZMBk0GSwZNBk4GTwZOBk0GUAZMBiEGTAZQBk0GJAZQBiEGTwZNBlEGUQZSBk8GTQZQBlMGTQZTBlEGVAZQBiQGUAZUBlMGJAYqBlQGVQZSBlEGUgZVBlYGUwZXBlEGVgZVBlgGUwZZBlcGVAZZBlMGVgZYBloGVgZaBlsGWwZaBlwGVQZdBlgGWAZdBloGUQZeBlUGVQZeBl0GUQZXBl4GXwZcBloGXAZfBmAGWgZdBmEGWgZhBl8GYAZfBmIGYAZiBmMGXwZhBmQGXwZkBmIGYwZiBmUGYwZlBmYGYgZkBmcGZgZlBmgGZgZoBmkGagZpBmgGYgZrBmUGZQZrBmgGYgZnBmsGbAZqBmgGaAZrBmwGbAZtBmoGbAZuBm0GbwZuBmwGawZvBmwGbgZvBnAGawZxBm8GbwZyBnAGcQZyBm8GawZzBnEGZwZzBmsGcQZ0BnIGcwZ0BnEGcwZnBnUGdQZnBmQGZAZhBnUGcwZ2BnQGdQZ2BnMGdAZ3BnIGdQZhBngGXQZ4BmEGdAZ5BncGdgZ5BnQGXQZ6BngGXgZ6Bl0GeAZ7BnUGXgZ8BnoGfAZeBlcGeAZ6Bn0GfAZ9BnoGeAZ9BnsGfgZ1BnsGdQZ+BnYGewZ/Bn4GewZ9Bn8GfgaABnYGgAZ+Bn8GeQZ2BoAGgQZ/Bn0GggZ5BoAGgwaABn8GgwaCBoAGhAZ/BoEGhAaDBn8GfQaFBoEGfAaFBn0GhgaEBoEGgQaFBoYGhQZ8BocGfAZXBocGhgaFBogGVwaJBocGVwZZBokGhQaHBooGiAaFBooGigaHBosGiQaLBocGiwaMBooGiAaKBowGiwaJBo0GiwaNBowGiQZZBo4GjgaNBokGjgZZBlQGVAaPBo4GjwaNBo4GKgaPBlQGkAaMBo0GjwaRBo0GkQaQBo0GKgaSBo8GkQaPBpIGjAaQBpMGiAaMBpMGkQaUBpAGlQaTBpAGkAaUBpUGiAaTBpYGlQaWBpMGiAaWBpcGmAaIBpcGmAaGBogGhgaYBoQGlwaWBpkGmQaYBpcGlQaaBpYGmQaWBpoGmwaEBpgGmwaYBpkGnAaEBpsGmQadBpsGmwadBpwGnQaZBp4GngaZBpoGnAadBp8GngaaBqAGnAafBqEGnAahBoQGogahBp8GhAahBoMGoQaiBqMGoQajBoMGpAajBqIGgwajBoIGowakBqUGowalBoIGpgalBqQGpQamBqcGggalBqgGggaoBnkGpQanBqkGpQapBqgGqQanBqoGqAarBnkGqAapBqsGeQarBncGqQaqBqwGqwapBqwGrAaqBq0GdwarBq4GcgZ3Bq4GcgauBnAGqwasBq8GrgarBq8GrAatBrAGrwasBrAGsAatBrEGsgawBrEGcAauBrMGrgavBrMGtAZwBrMGrwawBrUGswavBrUGsga1BrAGswa1BrQGtAa1BrIGtgagBpoGtga3BqAGuAa2BpoGuQa3BrYGuga3BrkGmga7BrgGlQa7BpoGlAa7BpUGtga4BrwGuAa7BrwGvQa5BrYGvAa9BrYGuga5Br4Gvwa5Br0Gvga5Br8GvgbABroGwQa6BsAGwQbABsIGwAa+BsMGvga/BsMGxAbCBsAGwAbDBsUGxAbABsUGxAbGBsIGxwbCBsYGxwbGBsgGxAbFBskGyAbGBsoGyAbKBssGxgbEBswGzAbEBskGzQbKBsYGzQbGBswGywbKBs4GzQbOBsoGywbOBs8GywbPBtAGzwbRBtAGzwbSBtEGzgbSBs8G0QbSBtMG0wbSBtQGzgbVBtIG1QbOBs0G1AbSBtYG1AbWBtcG1gbYBtcG1QbZBtIG0gbZBtYG2QbYBtYG2QbVBs0G2gbYBtkG2QbNBtoG2gbbBtgG2gbNBtwG3AbbBtoG3AbNBswG3AbdBtsGzAbJBtwG3AbeBt0G3AbJBt4G3wbdBt4GyQbFBt4G3wbeBuAG3gbFBuEG4QbgBt4GxQbDBuEG4QbiBuAG4QbDBuIG4wbgBuIGwwa/BuIG4gbkBuMG4ga/BuUG4gblBuQG5Qa/BuYG5AblBuYG5ga/Br0G5AbmBucG5ga9BrwG5gboBucG5wboBukG5ga8BuoG5gbqBugGvAbrBuoG6gbrBugGvAbsBusGvAa7BuwGuwbtBuwG7QbrBuwGlAbtBrsG6AbrBu4G7QbuBusG6AbvBukG7wbwBukG7gbxBugG6AbxBu8G8gbwBu8G8wbwBvIG7wbxBvQG9QbyBu8G9Ab1Bu8G8wbyBvYG8Qb3BvQG8QbuBvcG+AbyBvUG8gb4BvYG9Qb0BvkG+Qb4BvUG9wb6BvQG+Qb0BvoG7gb7BvcG7Qb7Bu4G9wb8BvoG+wb8BvcG+gb8Bv0G+Qb6Bv0G/gb7Bu0GlAb+Bu0G+wb/BvwGAAf+BpQGbAX/BvsG/gYBB/sGbAX7BgEHAQdvBWwFawX/BmwFAgdvBQEHAgcBB/4GAAcCB/4GbwUCB3IFAgcDB3IFAwcCBwAHcgUDB3cFBAcAB5QGBAcDBwAHBAeUBpEGkQaSBgQHAwcFB3cFBAcFBwMHBAeSBgUHdwUFB3oFBQcGB3oFBQeSBgYHBgd+BXoFBwcGB5IGKgYHB5IGBwcqBrwFBgcIB34FBwcIBwYHvAUIBwcHCAe2BX4FvAW2BQgH/Ab/BgkH/Qb8BgkH/wYKBwkHCgf/BmsF/QYJBwsHCgdrBQwHawVnBQwHDQcJBwoHDQcKBwwHCwcJBw0HDAdnBQ4HDgdnBWgFDAcOBw8HDQcMBw8HEAcOB2gFDwcOBxAHEAcNBw8HEQcQB2gFEgcQBxEHDQcTBwsHEwcNBxAHCwcTBxQHCwcUB/0GEAcVBxMHFQcUBxMHEgcWBxAHFgcVBxAHFwcWBxIHFwcVBxYHFwcSBxgHGAcZBxcHGgf9BhQH/QYaBxsH+Qb9BhsHFAccBxoHHQf5BhsHHAcUBx4HFQceBxQHHQcfB/kGHwf4BvkGHAceByAHIAceBxUHHAcgByEHIgcfBx0HIgf4Bh8HIgcdByMHIwckByIHJQf4BiIH9gb4BiUHJgciByQHJgclByIHJgckBycHKAcnByQHKQclByYHJwcpByYHJQcqB/YGJQcpByoH9gYqB/MGKwfzBioHKwcqBywHLQcsByoHKQctByoHLActBy4HLwcpBycHKQcvBy0HJwcoBzAHMAcvBycHMQcwBygHMgcwBzEHLwczBy0HMwcvBzAHMgc0BzAHNAczBzAHMgc1BzQHLQczBzYHNgcuBy0HNgc3By4HNAc4BzMHOAc2BzMHOQc3BzYHOAc5BzYHOQc6BzcHNAc1BzsHOwc4BzQHOwc1BzwHPQc6BzkHOAc9BzkHPgc6Bz0HOwc/BzgHPwc9BzgHOwc8B0AHQAc/BzsHQQdABzwHPgc9B0IHQgc9Bz8HQwc+B0IHQgdEB0MHRQc/B0AHQgc/B0UHQAdBB0UHRQdEB0IHRQdBB0QHRgdHB0gHSQdIB0cHSQdKB0gHRwdLB0kHSgdJB0wHTAdNB0oHSQdLB04HTAdJB04HTQdMB08HUAdNB08HTAdOB1EHUQdPB0wHTgdLB1IHUwdSB0sHTgdUB1EHVAdOB1IHTwdRB1UHVAdVB1EHTwdWB1AHVwdQB1YHTwdVB1gHWAdWB08HVgdZB1cHWgdXB1kHVgdYB1sHWwdZB1YHWQdcB1oHXAdZB1sHXQdaB1wHXgdbB1gHWwdfB1wHXwdbB14HXAdgB10HYAdcB18HXQdgB2EHYQdiB10HYwdiB2EHXwdkB2AHYQdlB2MHZAdfB2YHXgdmB18HZwdhB2AHYAdkB2cHYQdoB2UHaAdhB2cHYwdlB2kHaQdlB2gHaQdqB2MHaAdnB2sHagdpB2wHbAdtB2oHaAduB2kHbgdsB2kHawduB2gHbQdsB28HbwdwB20HbgdxB2wHcQdvB2wHawdxB24HcgdwB28HcgdzB3AHdAdyB28HbwdxB3QHcgd1B3MHdAd1B3IHdQd2B3MHcQd3B3QHdQd4B3YHeQd3B3EHegd2B3gHegd7B3YHeQdxB3wHawd8B3EHfQd7B3oHfQd+B3sHfAdrB38HfwdrB2cHZwdkB38HfwdkB4AHfAd/B4AHgAdkB2YHgQd8B4AHeQd8B4EHgAdmB4IHgQeAB4IHgwd5B4EHdwd5B4MHhAeCB2YHhAdmB14HgweFB3cHdAd3B4UHhgeDB4EHhQeHB3QHdQd0B4cHhQeDB4gHiAeDB4YHhweFB4kHiAeJB4UHhweKB3UHiQeIB4sHdQeKB4wHeAd1B4wHiQeNB4cHhweOB4oHjgeHB40HiQePB40HiwePB4kHjgeNB5AHjweQB40HkQeKB44HigeRB4wHkAeSB44HkgeRB44HkAePB5MHkgeQB5QHkweUB5AHjweLB5UHlQeTB48HlQeLB5YHkweVB5cHlgeXB5UHmAeWB4sHmAeLB4gHiAeZB5gHhgeZB4gHmgeYB5kHmweZB4YHmQebB5oHnAeYB5oHmAecB5YHnQeaB5sHmgedB5wHhgeeB5sHnwecB50HngeGB6AHhgeBB6AHggegB4EHoQecB58HlgecB6EHnQeiB58HoQejB5YHlweWB6MHnwekB6EHpAefB6IHoQelB6MHogedB6YHmwemB50HpwelB6EHpwehB6QHqAemB5sHmweeB6gHqAeeB6kHoAepB54HqQeqB6gHpgeoB6sHqweoB6oHqQegB6wHrAeqB6kHqwetB6YHrgeqB6wHqgevB6sHrweqB64HsAemB60HpgewB6IHrQerB7EHsgeiB7AHogeyB6QHrQezB7AHpAeyB7QHswetB7UHsQe1B60HtAe2B6QHpwekB7YHtwe0B7IHsAe4B7IHsge4B7cHuQe4B7AHsAezB7kHuAe5B7oHuge3B7gHswe7B7kHuge5B7sHuwezB7wHtQe8B7MHuwe9B7oHvAe+B7sHvQe7B74HvAe1B78Hvge8B8AHvwfAB7wHwQe/B7UHtQexB8EHwAe/B8IHvwfBB8MHwwfCB78HxAfBB7EHxQfDB8EHwQfEB8UHwgfDB8YHwwfFB8cHxwfGB8MHyAfFB8QHyQfHB8UHxQfIB8kHxgfHB8oHxAfLB8gHxwfJB8wHzAfKB8cHzQfJB8gHywfNB8gHyQfOB8wHyQfNB84HywfEB88HzwfEB7EHywfQB80H0QfPB7EHsQerB9EHzwfSB8sH0gfPB9EH0AfLB9IHrwfRB6sH0QfTB9IH0wfRB68H0gfTB9QH0gfUB9AH0wevB9UH1QfUB9MH1QevB9YH1gevB64HrgfXB9YHrAfXB64H1wfYB9YHrAfYB9cH1QfWB9kH2AfZB9YH2QfaB9UH1AfVB9oH2QfYB9sHrAfbB9gH2gfZB9wH2wfcB9kH2gdeB9QHWAfUB14H1AdYB1UH1AdVB9AHXgfaB4QH3AeEB9oHVQdUB9AHhAfcB90H3QfcB9sH3gfQB1QH3gfNB9AHUgfeB1QH3gfOB80H3gdSB98HUgdTB98H4AffB1MH4QffB+AHzgfeB+IH3wfiB94H3wfhB+MH4gffB+MH5AfjB+EH4gflB84H5QfMB84H4wfmB+IH5QfiB+YH5AfnB+MH5gfjB+cH6AfnB+QH6AfpB+cH6QfqB+cH5gfnB+oH6QfrB+oH6gfsB+YH5QfmB+wH7QfqB+sH7AfqB+0H6wfuB+0H7gfvB+0H8AftB+8H7wfxB/AH7QfyB+wH8gftB/AH7AfzB+UH8wfsB/IH9AfwB/EH8Af1B/IH9QfwB/QH9gf0B/EH9wf2B/EH+Af5B/cH9gf3B/kH9gf5B/oH+gf7B/YH+wf0B/YH+wf6B/wH+wf9B/QH9Af9B/UH/Af+B/sH/Qf7B/4H/wf+B/wH9Qf9BwAI/gcACP0H/gf/BwEIAggBCP8H/gcDCAAIAwj+BwEIAQgCCAQIBQgECAIIAQgGCAMIBggBCAQIBAgFCAcIBwgGCAQICAgHCAUICQgDCAYIBggHCAoICggJCAYIBwgICAsICwgKCAcICAgMCAsIDAgICA0IDggMCA0ICggLCA8IDAgOCBAIEQgLCAwICwgRCA8IDAgQCBIIEggRCAwIDggTCBAIEwgSCBAIEwgOCBQIEggVCBEIFAgWCBMIFggUCBcIEggTCBgIGAgTCBYIFQgSCBgIFwgZCBYIGQgXCH4HfQcZCH4HGAgWCBoIGggWCBkIFQgYCBoIGwgZCH0HGQgbCBoIGwh9B3oHHAgRCBUIEQgcCA8IHQgcCBUIFQgaCB0IHAgeCA8IHQgeCBwIHggfCA8IDwgfCAoICQgKCB8IIAgeCB0IHgghCB8IIAghCB4IIggdCBoIIgggCB0IIggaCCMIGggbCCMIJAggCCIIIwgkCCIIGwglCCMIJAgjCCUIJQgbCCYIegcmCBsIJQgnCCQIJgh6BygIJwglCCkIJggpCCUIegcqCCgIeAcqCHoHJggoCCsIKgh4BywIjAcsCHgHKAgqCC0ILQgrCCgILAguCCoIKgguCC0ILAiMBy8IjAeRBy8ILggsCDAILwgwCCwIMAgxCC4IMQgtCC4IMAgvCDIIMggvCJEHMQgwCDMIMggzCDAINAgxCDMINAgzCDIIMQg1CC0IMQg0CDYINgg1CDEIMgg3CDQIOAg2CDQIOAg0CDcIMgiRBzkINwgyCDkIOgg5CJEHOgiRB5IHOQg7CDcIOgiSBzwIlAc8CJIHPQg5CDoIOwg5CD0IPAg+CDoIPQg6CD4IPwg3CDsINwg/CDgIPQhACDsIOwhBCD8IQQg7CEAIQgg4CD8IQwg/CEEIPwhDCEIIQghECDgINgg4CEQIRQhCCEMIRAhGCDYINQg2CEYIRAhCCEcIRQhHCEIIRghECEgIRwhICEQIRghJCDUISAhKCEYISQhGCEoISAhHCEsISQhMCDUITAgtCDUIRwhNCEsIRwhFCE0ITAhOCC0ITggrCC0ISQhPCEwITAhQCE4IUAhMCE8IUQgrCE4IUghOCFAITghSCFEIKwhRCFMIKwhTCCYIKQgmCFMIVAhTCFEIKQhTCFQIUQhVCFQIVQhRCFIIVggpCFQIKQhWCCcIVwhUCFUIVAhXCFYIWAgnCFYIVwhZCFYIWAhWCFkIVQhaCFcIWQhXCFoIJwhYCFsIWAhZCFwIXQgnCFsIJwhdCCQIXQggCCQIXghbCFgIXAheCFgIXwhdCFsIWwheCF8IXQhgCCAIIQggCGAIXQhfCGEIYQhgCF0IYghfCF4IXghcCGIIXwhjCGEIZAhiCFwIXwhiCGUIYwhfCGUIYghkCGYIZghlCGIIZwhkCFwIWQhnCFwIaAhmCGQIZAhnCGgIZwhZCGkIWghpCFkIZwhpCGoIaQhaCGsIbAhnCGoIbAhoCGcIaghpCG0IawhtCGkIbAhqCG4IaghtCG8IbwhuCGoIbQhrCHAIbghvCHEIbQhyCG8IbwhyCHEIcAhyCG0IcQhzCG4IbAhuCHMIcwhxCHQIcQhyCHQIcwh1CGwIdAh2CHMIdgh1CHMIdwhsCHUIbAh3CGgIdgh4CHUIdwh1CHgIdgh0CHkIdAhyCHkIeQh6CHYIeAh2CHoIegh5CHsIeQhyCHsIegh8CHgIegh7CH0IfAh6CH0Ifgh3CHgIfwh4CHwIeAh/CH4Idwh+CIAIgAhoCHcIaAiACIEIZghoCIEIfgiCCIAIggiBCIAIgQiDCGYIZQhmCIMIgQiCCIQIgwiBCIQIggh+CIUIhgiDCIQIhwiECIIIhAiHCIYIhQiICIIIiAiHCIIIfgiJCIUIiQh+CH8IiAiFCIoIiwiFCIkIhQiLCIoIfwiMCIkIjQiLCIkIjAiNCIkIjAh/CI4IfAiOCH8IiwiNCI8Ijgh8CJAIfAh9CJAIkQiLCI8IkgiPCI0IkQiPCJIIiwiRCJMIigiLCJMIkgiUCJEIlAiTCJEIjQiVCJIIjQiMCJUIkgiWCJQIjAiXCJUIkgiVCJgIkgiYCJYIlwiMCJkIjgiZCIwImgiVCJcIlQiaCJgImQiOCJsIkAibCI4ImQicCJcInAiaCJcImwidCJkInAiZCJ0InQibCEsInghLCJsImwiQCJ4ITQidCEsISwieCEgISghICJ4InQhNCJ8IRQifCE0IoAidCJ8InQigCJwInwhFCKEIoQigCJ8IogihCEUIowigCKEIRQikCKIIQwikCEUIoQiiCKUIowihCKUIQwimCKQIQQimCEMIpwiiCKQIpAimCKcIpQiiCKcIpghBCKgIQAioCEEIpwimCKkIqAipCKYIpwiqCKUIqQirCKcIqginCKsIqQioCKwIrQilCKoIpQitCKMIqwipCK4IrAiuCKkIqwivCKoIrgiwCKsIrwirCLAIrgisCLEIsAiuCLIIsQiyCK4IsAizCK8IsgixCLQItQivCLMIqgivCLUIsgi2CLAIqgi1CLcItgiyCLgItAi4CLIIuQiqCLcIrQiqCLkItwi6CLkIuQi7CK0Iuwi5CLoIrQi7CLwIvAijCK0Iugi3CL0IvQi3CLUIvAi+CKMIoAijCL4IvgicCKAIvgi8CL8IvgjACJwIwAi+CL8IwAjBCJwInAjBCJoIwQjACMIIvwjCCMAIwwiaCMEIwgjDCMEIxAi/CLwIxAi8CLsIwgi/CMUIvwjECMUIuwjGCMQIugjGCLsIxwjFCMQIxwjECMYIxQjICMIIyAjFCMcIwwjCCMgIxgi6CMkIyQjHCMYIvQjJCLoIygjICMcIygjHCMkIyAjLCMMImgjDCMwIywjMCMMIzAiYCJoIzAjLCM0ImAjMCM4IzgjMCM0IzgiWCJgIzwjNCMsIzwjOCM0IzwjLCMgIlgjOCNAIzgjPCNAIzwjICNEIyAjKCNEI0gjPCNEI0AjPCNII0QjTCNII0wjRCMoI1AjQCNII0wjUCNII1QiWCNAI0AjUCNUIlAiWCNUI1giUCNUI1gjVCNQIlAjWCJMI1AjXCNYI1wiTCNYI1wjUCNMIkwjXCIoI2AjXCNMI2QiKCNcI1wjYCNkIigjZCNoI2giICIoI2wjZCNgIiAjaCNwIhwiICNwI3QjaCNkI2QjbCN0I2gjdCN4I3gjcCNoI3wjdCNsI4AjeCN0I3QjfCOAI4QjbCNgI0wjhCNgI4gjfCNsI2wjhCOII4QjTCOMIygjjCNMI4QjjCOQIygjkCOMI5QjiCOEI5AjKCOYIyQjmCMoI5AjnCOEI4QjnCOUI5gjoCOQI6QjmCMkI6AjmCOkI6QjJCOoIyQi9COoI5AjoCOsI6gi9COwItQjsCL0I6QjqCO0I7AjtCOoI7gjoCOkI6wjoCO4I6QjtCO8I7wjtCOwI7wjuCOkI7Ai1CPAI8AjvCOwIswjwCLUI8QjuCO8I7wjwCPEI8gjuCPEI7gjyCOsI8wjxCPAI8wjwCLMI9AjyCPEI8wj0CPEI9QjrCPII9QjyCPQI6wj1CPYI9gjkCOsI5wjkCPYI9Aj3CPUI9gj1CPcI9gj4COcI5QjnCPgI9wj5CPYI+Aj2CPkI9Aj6CPcI8wj6CPQI+wj3CPoI+Qj3CPsI+gjzCPwI+gj8CPsI8wj9CPwI+wj8CP0I/QjzCLMI/QizCLAIsAi2CP0I/Qi2CPsI+wi2CP4I/gj5CPsIuAj+CLYI/wj5CP4Itwf+CLgI/gi3B/8IuAi0B7cHtge0B7gI/wi3B7oHuAi0CLYHugcACf8IAAm6B70HAQn5CP8I/wgACQEJ+QgBCfgIAgn4CAEJ+AgCCeUIAwkBCQAJAQkDCQIJBAnlCAIJ4gjlCAQJBQkCCQMJAgkFCQQJBAkGCeII3wjiCAYJBwkGCQQJBwnfCAYJCAkECQUJBAkICQcJ3wgHCQkJCQngCN8ICgkHCQgJCgkJCQcJBQkLCQgJ4AgJCQwJCwkFCQ0JAwkNCQUJDgkICQsJCAkOCQoJDQkDCQ8JAAkPCQMJDQkQCQsJDwkACREJvQcRCQAJDwkSCQ0JEAkNCRIJDwkTCRIJEQkTCQ8JEgkUCRAJEgkTCRQJFQkQCRQJEAkVCRYJCwkQCRYJCwkWCQ4JFQkXCRYJFgkXCQ4JDgkXCRgJGAkKCQ4JGQkKCRgJGQkaCQoJGgkbCQoJCQkKCRsJGgkcCRsJGwkMCQkJGwkcCR0JDAkbCR0JHgkdCRwJHwkdCR4JDAkdCR8JHgkgCR8JIQkMCR8JDAkhCeAI3gjgCCEJIgkfCSAJHwkiCSEJIgkgCSMJIQkkCd4IJAkhCSIJJAkiCSMJ3AjeCCQJJQkkCSMJJAklCdwIJgncCCUJ3AgmCYcIIwknCSUJKAmHCCYJhwgoCYYIJQkpCSYJKQklCScJJgkqCSgJKgkmCSkJKwmGCCgJgwiGCCsJLAkoCSoJKAksCSsJLQmDCCsJgwgtCWUILgkrCSwJKwkuCS0JLwllCC0JZQgvCWMIMAktCS4JLQkwCS8JLAkxCS4JLgkyCTAJMgkuCTEJMQksCTMJKgkzCSwJMQk0CTIJMwkqCTUJKQk1CSoJMwk2CTEJNAkxCTYJNQkpCTcJJwk3CSkJNQk4CTMJNwk5CTUJOAk1CTkJNwknCToJOQk3CTsJOgk7CTcJPAk6CScJJwkjCTwJPQk8CSMJOgk8CT4JPwk8CT0JPAk/CT4JPQlACT8JPglBCToJOwk6CUEJPwlCCT4JQQk+CUIJQwk/CUAJQAlECUMJRQlDCUQJPwlDCUYJQgk/CUYJQwlFCUcJRwlGCUMJSAlHCUUJRglJCUIJRglHCUoJSQlGCUoJRwlICUsJSwlKCUcJTAlLCUgJSAlNCUwJSglLCU4JTwlMCU0JTQlQCU8JUQlPCVAJSwlMCVIJTwlSCUwJUglOCUsJTwlRCVMJVAlTCVEJUglPCVUJUwlVCU8JVglOCVIJVglKCU4JSglWCUkJVwlSCVUJUglXCVYJWAlJCVYJWAlWCVcJVQlZCVcJWQlVCVMJVwlaCVgJWglXCVkJSQlYCVsJWwlCCUkJQglbCUEJXAlbCVgJXAlYCVoJXQlBCVsJWwlcCV0JQQldCTsJWgleCVwJXwk7CV0JOwlfCTkJYAldCVwJXQlgCV8JYAlcCV4JYQk5CV8JOQlhCTgJYglfCWAJXwliCWEJXgljCWAJYglgCWMJXglaCWQJWQlkCVoJYwleCWUJZAllCV4JZAlZCWYJUwlmCVkJZQlkCWcJZglnCWQJaAlmCVMJZwlmCWgJUwlUCWgJVAkTCWgJaQloCRMJaAlpCWcJEwkRCWkJaglnCWkJZwlqCWUJawlpCREJaQlrCWoJEQm9B2sJvgdrCb0Hawm+B2wJbAlqCWsJwAdsCb4HbQllCWoJaglsCW0JZQltCWMJbgltCWwJbAnAB24JbwljCW0JbQluCW8JYwlvCWIJcAluCcAHcQliCW8JcQlhCWIJcglvCW4JbwlyCXEJcgluCXAJYQlxCXMJcwk4CWEJdAlxCXIJdAlzCXEJcwl1CTgJdQkzCTgJcwl0CXYJdgl1CXMJdwkzCXUJNgkzCXcJeAl3CXUJdwl4CTYJdQl2CXgJeQk2CXgJNgl5CTQJegl4CXYJeAl6CXkJewl2CXQJdgl7CXoJcgl8CXQJewl0CXwJfAlyCXAJfQl6CXsJfAl+CXsJfQl7CX4JcAl/CXwJfgl8CX8JfwlwCYAJgAlwCcAHwgeACcAHgAnCB38Jxgd/CcIHfwnGB34Jygd+CcYHfgnKB30JgQl9CcoHygfMB4EJ5QeBCcwHgQmCCX0Jegl9CYIJggl5CXoJ5QeDCYEJggmBCYMJ5QfzB4MJeQmCCYQJgwmECYIJhAk0CXkJhQmDCfMHhAmDCYUJNAmECYYJhQmGCYQJhgkyCTQJhQnzB4cJ8geHCfMHhgmFCYgJhwmICYUJMgmGCYkJiAmJCYYJiQkwCTIJigmICYcJiQmICYoJ8geLCYcJigmHCYsJ8gf1B4sJAAiLCfUHigmMCYkJjAkwCYkJiwmNCYoJjAmKCY0JjgmLCQAIjQmLCY4JjgkACAMIAwgJCI4JjwkwCYwJjQmPCYwJMAmPCS8JjwmNCZAJjQmOCZAJkQkvCY8JkAmRCY8JkgmQCY4JkAmSCZEJkwmOCQkIjgmTCZIJlAkvCZEJLwmUCWMIkgmVCZEJlgljCJQJYwiWCWEIYAhhCJYJkQmXCZQJlQmXCZEJmAmWCZQJlwmYCZQJlgmYCWAIlwmVCZkJmAmXCZkJmQmVCZoJmAmZCZoJkgmbCZUJmgmVCZsJmwmSCZMJmwmcCZoJmAmaCZwJkwmdCZsJnAmbCZ0JnQmTCZ4JCQieCZMJngkJCB8IngkfCCEInwmcCZ0JngmfCZ0JnAmfCaAJnAmgCZgJoQmfCZ4JoQmeCSEIogmgCZ8JnwmhCaIJowmYCaAJoAmiCaMJowmkCZgJmAmkCWAIpQmjCaIJowmlCaQJoQmlCaIJpQlgCKQJoQmmCaUJYAilCaYJoQkhCKYJpgkhCGAIpwmoCakJqgmoCacJqgmrCagJrAmqCacJrQmrCaoJrgmtCaoJrgmqCawJrwmtCa4JsAmuCawJsAmsCbEJsgmvCa4JsgmuCbAJswmvCbIJtAmvCbMJtQmyCbAJtgmzCbIJtgmyCbUJtwm0CbMJtwmzCbYJuAm0CbcJuAm5CbQJtgm6CbcJtwm6CbgJtQm6CbYJuwm5CbgJuAm6CbsJuwm8CbkJtQmwCb0JvQmwCbEJvQm6CbUJvQmxCb4Jvgm6Cb0JvgmxCb8Jvgm/CcAJwAm6Cb4JwAm/CcEJuwm6CcIJwgm8CbsJwQnDCcAJwQnECcMJwgnFCbwJxQnGCbwJxwnFCcIJwgm6CccJyAm6CcAJwAnDCcgJyQm6CcgJxwm6CckJyAnDCckJyQnKCccJyQnDCcoJxwnKCcUJwwnLCcoJygnLCcUJxAnLCcMJxQnLCcYJxAnMCcsJywnNCcYJywnMCc0JzAnOCc0JxgnNCc8JzQnOCdAJzQnQCc8JzwnQCdEJ0gnTCdQJ1QnSCdQJ1QnUCdYJ1wnSCdUJ2AnVCdYJ2QnVCdgJ2QnXCdUJ2gnZCdgJ2wnXCdkJ2wncCdcJ3QnZCdoJ3QnbCdkJ3gndCdoJ3wneCdoJ4AnbCd0J4QndCd4J4QngCd0J4gneCd8J4gnhCd4J4AnjCdsJ4wncCdsJ4AnhCeQJ4wngCeQJ4QniCeQJ4wnlCdwJ5QnjCeQJ5QnmCdwJ5wniCd8J4gnnCeQJ5wnfCegJ5QnpCeYJ6QnlCeQJ6QnqCeYJ6wnnCegJ5wnrCeQJ6wnoCewJ6gnpCe0J6gntCe4J7wnrCewJ6wnvCeQJ7wnsCfAJ8AnsCfEJ7wnyCeQJ8gnvCfAJ8wnpCeQJ6QnzCe0J9AnzCeQJ8gn0CeQJ8wn0Ce0J9AnyCfUJ9An1Ce0J8gnwCfUJ7Qn1CfYJ9QnwCfYJ7gntCfYJ8AnxCfYJ7gn2CfcJ9gnxCfgJ9gn4CfcJ9wn4CfkJ8Qn6CfgJ+An7CfkJ+An6CfsJ+gn8CfsJ/Qn+Cf8J/QkACv4JAAr9CQEKAgr+CQAKAQoDCgAKBAoACgMKAgoACgQKAwoFCgQKAgoECgYKBQoGCgQKAgoGCgcKCAoGCgUKCQoHCgYKCAoKCgYKCQoGCgsKCQoLCgwKDQoGCgoKCwoGCg0KDQoKCg4KCwoPCgwKDwoQCgwKDwoRChAKDQoSCgsKDwoTChEKEwoUChEKFQoUChMKFgoPCgsKCwoSChYKEwoPChYKFwoSCg0KFgoSChcKDgoYCg0KDQoYChcKDgoZChgKGgoYChkKGgobChgKFwoYChsKHAobChoKFwobCh0KHAoeChsKHgodChsKHgocCh8KFwodCiAKFgoXCiAKHgohCh0KIAodCiEKIgoeCh8KIgofCiMKIQoeCiQKHgoiCiQKIAohCiQKJQoiCiMKIgolCiQKJQojCiYKJAonCiAKJQonCiQKJwoWCiAKKAolCiYKJwolCigKKAomCikKJwoqChYKKgonCigKFgoqChMKKAopCisKKwoqCigKKgorChMKKwopCiwKEworCi0KFQoTCi0KFQotCi4KKwovCi0KLQovCi4KKwosCi8KLwowCi4KMAovCiwKLAoxCjAKMgouCjAKMAoxCjMKNAo1CjIKMwo2CjAKMgowCjYKNAoyCjYKNgozCjcKNwo0CjYKOAo5CjoKOAo6CjsKOwo8CjgKPQo7CjoKPAo7Cj4KPwo+CjsKPQo/CjsKPgo/CkAKPQpBCj8KQAo/CkEKPQpCCkEKQwpACkEKRApBCkIKQwpBCkUKRApGCkEKRApHCkYKSApFCkEKRgpICkEKSApJCkUKRgpHCkoKSgpHCksKSgpLCkwKSApGCk0KSgpMCk4KTgpMCk8KUApOCk8KUQpGCkoKRgpRCk0KTgpRCkoKUgpICk0KUQpSCk0KSQpIClMKSApSClMKSQpTClQKVQpUClMKVQpTClYKUgpWClMKVwpVClYKUgpYClYKVwpWClkKWQpWClgKWQpaClcKUgpbClgKUQpbClIKWQpYClwKWwpcClgKXQpaClkKXQpeCloKXApfClkKWQpfCl0KWwpfClwKYApeCl0KXQpfCmAKYAphCl4KXwpbCmIKYApfCmIKYgpbClEKYwphCmAKYgpjCmAKYwpkCmEKYgpRCmUKZQpjCmIKUQpOCmUKYwpmCmQKZgpjCmUKZQpOCmYKZgpnCmQKTgpoCmYKUApoCk4KUAppCmgKZgpoCmoKaAppCmoKZgpqCmcKagppCmsKawpnCmoKZwprCmwKbQprCmkKawpuCmwKbwptCnAKbgprCnEKbQpxCmsKbwpxCm0KcQpyCm4KcgpxCm8Kcwp0CnUKdQp2CnMKdwp2CngKeQpzCnYKdwp6CnYKdgp6CnkKewpzCnkKfApzCnsKewp9CnwKeQp6Cn4KfQp7Cn8KfwqACn0Kewp5CoEKewqBCn8KeQp+CoEKggqACn8Kfgp6CoMKdwqDCnoKfwqECoIKhAp/CoEKhQqDCncKhgqFCncKhgqHCoUKhQqICoMKiQqKCocKiwqICoUKhwqLCoUKgwqICowKiAqLCowKfgqDCowKgQp+CowKjQqLCocKjQqHCooKjgqBCowKgQqOCoQKiwqPCowKjQqPCosKkAqOCowKjwqQCowKhAqOCpAKkQqPCo0KkQqQCo8KigqSCo0KkQqNCpIKigqTCpIKkgqTCpQKlAqVCpIKlQqRCpIKlgqVCpQKlwqQCpEKlQqXCpEKkAqYCoQKlwqYCpAKggqECpgKmAqZCoIKmgqZCpgKmAqXCpoKlQqaCpcKmwqaCpUKnAqdCp4KnQqcCp8KoAqhCp8KogqfCpwKoAqfCqMKnwqiCqMKpAqiCpwKpQqkCpwKpAqlCqYKogqnCqMKpgqoCqQKqAqmCqkKpAqqCqIKpAqoCqoKogqqCqcKqwqoCqkKpwqsCqMKoAqjCqwKqAqrCq0KrQqqCqgKrgqgCqwKrwqgCq4KrwquCrAKrgqsCrEKsgqwCrMKtAquCrEKsAquCrQKrAq1CrEKsQq1CrQKpwq1CqwKqgq1CqcKtgqwCrQKtgqzCrAKtwq1CqoKqgqtCrcKtAq1CrgKtgq0CrgKuQq1CrcKuAq1CrkKrQq5CrcKugq2CrgKugq4CrkKswq2CrsKugq7CrYKswq7CrwKvAq7Cr0Kvgq9CrsKvgq7CroKvwq9Cr4Kvgq6CsAKwAq6CrkKwQq+CsIKwgq+CsAKwAq5CsMKwwrCCsAKuQqtCsMKwgrDCsQKqwrDCq0KwwqrCsQKxQrGCscKxQrHCsgKyQrFCsgKyArHCsoKxwrLCsoKyQrICswKzQrJCswKygrOCsgKzgrMCsgKygrLCs8KywrQCs8KzwrQCtEKzQrMCtIK0wrNCtIKzwrRCtQK1ArRCtUKygrPCtYK1ArWCs8KzgrKCtYK1ArVCtcK1wrVCtgK1ArZCtYK2QrUCtcK2grOCtYK1wrYCtsK2wrYCtwK3QrZCtcK2wrdCtcK2QreCtYK3grZCt0K3graCtYK2wrcCt8K3wrcCuAK2wrhCt0K3wrhCtsK3wrgCuIK4grgCuMK4grjCuQK3wrlCuEK4grlCt8K5ArmCuIK4grmCuUK5ArnCuYK5QroCuEK3QrhCugK6QrlCuYK6QroCuUK5grnCuoK6grpCuYK5wrrCuoK6wrsCuoK7ArpCuoK6wrtCuwK7ArtCu4K6QrsCu8K6ArpCu8K7grwCuwK7wrsCvAK8AruCvEK6ArvCvIK8ArxCvMK8Qr0CvMK8Ar1Cu8K9QrwCvMK9grvCvUK9gryCu8K8wr3CvUK9gr1CvcK+ArzCvQK9Ar5CvgK+gr3CvMK+grzCvgK9wr7CvYK+wr3CvoK+Ar5CvwK/Qr8CvkK/Ar9Cv4K+gr4Cv8K/wr4CvwKAAsBC/4K/Ar+CgILAgv+CgELAgsDC/wKAgsBCwML/AoDC/8KBAsDCwELBAsFCwMLBgsDCwULAwsGC/8KBQsHCwYLCAv/CgYL+gr/CggLCQsGCwcLBgsJCwgLBwsKCwkL+goICwsL+goLC/sKDAsICwkLCAsMCwsLDQsJCwoLCQsNCwwLCgsOCw0LDwsLCwwLDQsOCxALEQsQCw4LDQsSCwwLDQsQCxILDAsSCw8LEQsTCxALEwsSCxALEwsRCxQLFQsUCxELFQsWCxQLFwsUCxYLEwsYCxILEwsUCxgLFAsXCxkLGQsYCxQLGgsZCxcLGgsbCxkLEgsYCxwLHAsPCxILGQsdCxgLHQscCxgLHQsZCxsLHgsPCxwLCwsPCx4LHgv7CgsLHwscCx0LHAsfCx4LIAsdCxsLHQsgCx8LGwshCyALHgsfCyILIgsfCyALHgsjC/sKIgsjCx4LIwv2CvsKJAsgCyELIAskCyILIQslCyQLJAslCyYLJwsjCyILIwsnC/YKKAsiCyQLIgsoCycLJgspCyQLJAspCygLKQsmC9MKKgsnCygLKgsoCykL0worCykLKQsrCyoL0wrSCisL0gosCysLKgsrCywLzAosC9IKzArOCiwL2gosC84KKgssC9oK2greCioLKgstCycL3gotCyoL9gonCy0LLQvyCvYK3gouCy0LLgvyCi0L3grdCi4LLgvoCvIK3QroCi4LLwswCzELLwsyCzALMwsyCy8LMgs0CzALMAs0CzULMws2CzILNws2CzMLNAsyCzgLOAsyCzYLNAs5CzULNQs5CzoLOQs7CzoLNAs8CzkLOAs8CzQLOQs9CzsLPQs5CzwLPQs+CzsLPws8CzgLPQtACz4LQAtBCz4LPQs8C0ILQgtACz0LQAtDC0ELQwtEC0ELRQtAC0ILQwtAC0ULQgs8C0YLRgtFC0ILRgs8Cz8LQwtHC0QLRwtIC0QLQwtFC0kLRwtDC0kLRwtKC0gLSgtLC0gLSgtMC0sLRwtJC00LSgtHC00LTAtKC04LSgtNC04LTAtOC08LTQtJC1ALRQtQC0kLUQtOC00LUQtNC1ALTgtSC08LUgtOC1ELTwtSC1MLUwtSC1QLVAtSC1ELUwtUC1ULVAtWC1ULUQtXC1QLUAtXC1ELVgtUC1gLVwtYC1QLVgtYC1kLUAtaC1cLWQtYC1sLXAtZC1sLWAtXC10LWAtdC1sLXgtdC1cLXgtXC1oLXwtbC10LXQteC18LWwtgC1wLYQtcC2ALXwtiC1sLWwtiC2ALYQtgC2MLYwtkC2ELZAtjC2ULYAtmC2MLYAtiC2YLZQtjC2cLaAtpC2ULZQtnC2gLagtnC2MLaAtnC2oLagtjC2YLagtrC2gLbAtrC2oLagttC2wLbQtqC2YLbgtsC20LZgtvC20LZgtiC28LbQtwC24LcAttC28LcQtuC3ALbwtiC3ILcAtzC3ELdAtxC3MLbwt1C3ALcwtwC3ULdQtvC3ILdAtzC3YLdgt3C3QLeAtzC3ULdgtzC3gLeQt3C3YLeAt5C3YLdwt5C3oLegt7C3cLfAt7C3oLegt9C3wLegt5C34Lfgt5C3gLfQt6C38Lfgt/C3oLfwuAC30LgQuAC38Lggt/C34LfwuCC4ELfgt4C4MLgwuCC34LeAt1C4QLhAuDC3gLcguEC3ULgwuFC4ILhAuGC4MLhAtyC4YLhQuDC4YLgguHC4ELhwuCC4ULiAuBC4cLhQuJC4cLhQuGC4kLhwuKC4gLiguHC4kLiwuIC4oLiwuKC4wLjQuMC4oLjQuOC4wLiQuPC4oLjQuKC48LjguNC5ALkQuNC48LjQuRC5ALjwuJC5ILkQuPC5ILjguQC5MLjguTCzcLNwuTCzYLkwuQC5QLNguTC5QLkQuUC5ALNguUCzgLPws4C5QLkQs/C5QLPwuRC0YLRguRC5ULkQuSC5ULRguVC5YLRguWC0ULRQuWC1ALlgtaC1ALlguVC1oLlQteC1oLXguVC5ILkguXC14LlwuSC4kLlwuJC4YLXguXC5gLlwuGC5gLmAtfC14LmAuGC3ILXwuYC2ILcgtiC5gLmQuaC5sLmwuaC5wLmwucC50LnQueC5sLnwueC50LoAufC50LnQucC6ELoQugC50LmguiC5wLoQucC6ILoguaC6MLpAugC6ELogukC6ELoAukC6ULpQukC6YLpwuiC6MLqAunC6MLogunC6kLpAuiC6kLqAuqC6cLpwuqC6kLqguoC6sLpAupC6wLqgusC6kLqwutC6oLrAuqC60LrgutC6sLpAusC68LpAuvC6YLrguwC60LsAuuC7ELrQuyC6wLsgutC7ALrAuyC68LsQuzC7ALswuyC7ALswuxC7QLtQuzC7QLtguvC7ILsguzC7YLrwu3C6YLrwu2C7cLpgu3C7gLtwu5C7gLugu5C7cLtgu6C7cLuQu6C7sLugu2C7wLvAu7C7oLswu8C7YLswu1C70LvAuzC70LtQu+C70LvAu/C7sLvQu+C8ALvQvAC7wLvwu8C8ALwQvAC74LvwvCC7sLwAvBC8MLwAvDC78LxAvDC8ELvwvFC8ILvwvDC8ULwwvEC8YLxQvDC8YLxwvGC8QLyAvGC8cLyAvFC8YLyAvCC8ULyQvCC8gLqgTKC7AEyguqBKUEygvUBLAEpQTUBMoLpQTLC9QEywulBKIEzAvLC6IEogSgBMwLzQvLC8wLzAugBM0LzgvUBMsLoATPC80LoAShBM8L0AvPC6EE0QvPC9AL0QvSC88L0gvRC9MLzwvSC9QLzQvPC9QL1QvSC9ML1AvSC9UL0wvWC9ULzQvXC8sL1wvOC8sL1gvYC9UL2QvYC9YL1wvNC9oLzQvUC9oL2wvYC9kL2QvcC9sL1QvYC90L3QvYC9sL3gvUC9UL1QvdC94L3wvUC94L3wvaC9QL3QvgC94L4AvfC94L4QvdC9sL4AvdC+EL3wvgC+IL3wviC+ML2gvfC+ML5AviC+AL2gvjC+UL5QvmC9oL5AvgC+cL5wvgC+EL5wvoC+QL6QvaC+YL1wvaC+kL6QvmC+oL1wvpC84L5wvrC+gL6wvsC+gL4QvtC+cL7QvrC+cL2wvtC+EL7AvrC+4L7gvrC+0L2wvvC+0L3AvvC9sL3AvwC+8L7gvtC/EL8QvtC+8L8gvvC/AL8QvvC/IL8AvzC/IL8Qv0C+4L7AvuC/QL9QvsC/QL9gv1C/QL8gv3C/EL8Qv3C/QL8wv4C/IL8gv4C/cL8wv5C/gL+Qv6C/gL+Av6C/cL+wv6C/kL+gv8C/cL+wv8C/oL9wv8C/QL+wv9C/wL/Qv+C/wL/Av/C/QL/gv/C/wL/wv2C/QL/gv2C/8LAAzpC+oLAQwADOoLAgzpCwAM6QsCDM4LAQwDDAAMBAwDDAEMBQwCDAAMBAwGDAMMBAwHDAYMAwwIDAAMCAwDDAYMCAwFDAAMBwwJDAYMBwwKDAkMCwwIDAYMBgwJDAsMCAwMDAUMDQwJDAoMDgwMDAgMDgwIDAsMDwwJDA0MCQwPDAsMEAwNDAoMEAwKDBEMEAwRDBIMEwwPDA0MDQwQDBMMCwwPDBQMCwwUDA4MFQwPDBMMFQwUDA8MFAwWDA4MFgwXDA4MDAwODBcMFAwYDBYMGAwUDBUMFwwZDAwMGAwVDBoMEwwaDBUMGAwaDBsMGgwcDBsMGQwdDAwMDAwdDAUMGQweDB0MHQwCDAUMHgwfDB0MHQwfDAIMHgwgDB8MAgwfDM4LIAwhDB8MHwwiDM4LzgsiDNQE1AQiDNEEIwwfDCEMIwwiDB8MIwwhDCQM0QQiDCUMIgwjDCUMJQzTBNEE2wTTBCUMJgwjDCQMJAwnDCYMKAwlDCMM2wQlDCgMKAwjDCYM3gTbBCgMJwwpDCYMKQwoDCYMKgwpDCcMKwzeBCgMKQwrDCgMKgwsDCkMKgwtDCwMLgwrDCkM3gQrDC4MLgwpDCwMLwzeBC4M3wTeBC8MMAzfBC8MMQwwDC8MMQwvDC4MMgwwDDEMMwwuDCwMMwwxDC4MMgwxDDQMNAwxDDMMNQwyDDQMNgwzDCwMLQw2DCwMNww2DC0MNQw0DDgMOQw1DDgMNAwzDDoMOgwzDDYMOgw4DDQMNww7DDYMOgw2DDsMNww8DDsMPAw9DDsMOww9DDoMPAw+DD0MOgw/DDgMPQw/DDoMPgxADD0MPQxADD8MPgxBDEAMQgxADEEMQgxDDEAMQAxDDD8MQgxEDEMMRAxFDEMMPwxDDEYMRQxGDEMMPwxGDDgMOQw4DEYMRQxHDEYMRww5DEYMEgxIDEkMEgxJDBAMSQxIDEoMEAxJDEsMEAxLDBMMEwxLDBoMSQxKDEwMSQxMDEsMSgxNDEwMTQxODEwMSwxPDBoMSwxMDE8MTAxODE8MGgxPDBwMUAxPDE4MTwxQDBwMUQxSDFMMVAxRDFMMUgxVDFMMVgxUDFMMVQxXDFMMUwxYDFYMVwxYDFMMWQxaDFsMWwxaDFwMXQxZDFsMXAxeDFsMXwxdDFsMXgxgDFsMYAxfDFsMYQwhB2IMYQxiDGMMIAdiDCEHZAxjDGIMYwxkDGUMYgwgB2YMIAcVB2YMZgwVBxcHYgxmDGcMZAxiDGcMaAxmDBcHZwxmDGgMaAwXBxkHZAxnDGkMaQxnDGgMaAwZB2oMaQxoDGoMawxqDBkHagxrDGwMbQxkDGkMbQxlDGQMbgxpDGoMbQxpDG4MbwxqDGwMbgxqDG8McAxvDGwMcQxtDG4MbwxxDG4McgxlDG0McQxyDG0McgxzDGUMcAx0DG8MdAxxDG8MdQx0DHAMdgxzDHIMdgx3DHMMeAxyDHEMeAx2DHIMdAx4DHEMdwx2DHkMdgx4DHkMdwx5DHoMeQx7DHoMeQx8DHsMeQx4DHwMewx8DH0Mfgx4DHQMdQx+DHQMeAx/DHwMeAx+DH8MfQx8DH8MdQx/DH4MfQx/DHUMgAyBDIIMggyBDIMMgAyCDIQMhQyADIQMhgyFDIQMhwyCDIMMhAyCDIcMiAyHDIMMiAyDDIkMigyGDIQMigyLDIYMjAyLDIoMjQyKDIQMjAyKDI0MjgyEDIcMjQyEDI4MhwyPDI4MjgyPDI0MhwyIDI8MjAyNDJAMjwyQDI0MkQyMDJAMkQyQDJIMjwySDJAMkwyRDJIMkwySDJQMiAyVDI8MlQyIDIkMlQyJDJYMjwyXDJIMlQyXDI8MmAyUDJIMkgyXDJgMlwyVDJkMlwyZDJgMlQyWDJoMlQyaDJkMmwyaDJYMmwycDJoMmAyZDJ0MmQyaDJ0MmAyeDJQMmAydDJ4MnwyUDJ4MnwyeDKAMmgyhDJ0MoQyaDJwMngydDKIMnQyhDKIMowygDJ4MngyiDKMMoQycDKQMoQykDKIMpQykDJwMpAylDKYMowyiDKcMogykDKcMoAyjDKgMowynDKgMoAyoDKkMpAyqDKcMpAymDKoMpwyrDKgMpgysDKoMqgysDKcMrAyrDKcMpgytDKwMqwyuDKgMqAyuDKkMrgz5BKkMrgz4BPkErwz4BK4M+ASvDMEEsAyuDKsMrgywDK8MrwywDMEErAywDKsMsAzDBMEErAyxDLAMsAyyDMMEsAyxDLIMuwTDBLIMrAyzDLEMsQyzDLIMrAytDLMMrQy0DLMMuwSyDLUMswy1DLIMuwS1DLgEswy0DLYMtgy0DLcMtQyzDLgMswy2DLgMuAy5DLUMtQy5DLgEtgy6DLgMuAy6DLkMuwy2DLcMvAy7DLcMugy2DL0MvQy2DLsMuQy6DL4MvQy/DLoMvwy+DLoMwAy9DLsMvwy9DMAMvAzBDLsMuwzBDMAMwQy8DMIMwwzCDLwMwwzEDMIMwQzFDMAMxQzBDMIMxgzCDMQMxAzHDMYMxQzCDMgMyAzCDMYMyQzGDMcMyQzHDMoMyAzGDMsMzAzJDMoMzAzKDM0MxgzJDM4MywzGDM4MzwzJDMwMzwzODMkM0AzMDM0MzwzMDNAM0QzQDM0M0QzSDNAM0wzSDNEM0gzTDNQM0gzVDNAM1QzPDNAM1gzSDNQM0gzWDNUM1gzUDNcM2AzWDNcM1gzYDNUM1wzZDNgM2AzaDNUM2gzYDNkM2gzPDNUM2gzZDNsM2gzcDM8M3AzaDNsM3AzODM8M3QzcDNsM3AzeDM4M3QzeDNwMzgzeDMsM3QzfDN4M3wzgDN4M3gzhDMsM4QzeDOAMywzhDMgM4AziDOEM4QzjDMgM4wzhDOIMyAzjDMUM4wziDOQM4wzkDMUM5QzkDOIMxQzkDMAM5AzlDOYM5AznDMAM5AzmDOcM5wy/DMAM5gy/DOcM5gzoDL8MvwzoDOkMvwzpDL4M6QzoDOoMvgzpDOsMuQy+DOsMuAS5DOsM6gzsDOkM7AzqDO0MuATrDO4MWAS4BO4MVwRYBO4M6QzvDOsM6wzvDO4M8AxXBO4M7gzvDPAM8AzxDFcEVwTxDFME8gzwDO8M8gzxDPAM6QzzDO8M8wzyDO8M8wzpDOwM8Qz0DFME9AxUBFME8Qz1DPQM8gz1DPEM9gxUBPQM9Qz2DPQM9gz1DPIM9wxUBPYM8gzzDPgM+Az2DPIM8wzsDPgM+Qz3DPYM+gz4DOwM9gz4DPoM+Qz2DPsM+wz2DPoM/Az5DPsM/Az7DPoM/Az9DPkM/Qz8DP4M+gzsDP8M7Qz/DOwM7QwADf8MAA36DP8M7QwBDQANAg38DPoMAA0CDfoMAA0BDQMNAw0CDQANBA0DDQENBA0FDQMNBg38DAINBg3+DPwMAw0HDQINBw0GDQINCA0DDQUNCA0HDQMNBQ0JDQgNCg0GDQcNCA0KDQcNBg0LDf4MCg0LDQYNDA3+DAsNCw0NDQwNDg0KDQgNDg0IDQkNDw0LDQoNDg0PDQoNEA0NDQsNDw0QDQsNEQ0NDRANEg0PDQ4NEA0PDRINEw0ODQkNEg0ODRMNEw0JDRQNEQ0QDRUNFQ0QDRINFg0RDRUNFw0TDRQNFw0UDRgNGQ0SDRMNGQ0TDRcNFQ0SDRkNGA0aDRcNFw0aDRkNGA0bDRoNGg0bDRwNGg0cDR0NGg0dDRkNHA0eDR0NHw0VDRkNFg0VDR8NGQ0dDSANGQ0gDR8NHg0gDR0NFg0fDSANHg0WDSANIQ0iDSMNJA0iDSENIw0iDSUNJA0mDSINJQ0iDScNJg0oDSINKQ0nDSINKA0qDSINKw0pDSINLA0iDSoNLQ0rDSINLQ0iDSwNLg2CB4QHLg2EB90HLg0vDYIHLw2gB4IHLg0wDS8NoAcvDTAN3QcxDS4NLg0xDTANMA0yDaAHrAegBzINMw0yDTANMw2sBzINMA0xDTMNMw00DawHNA0zDTENMQ3dBzQN2wesBzQN2wc0Dd0HSgg1DUkITwhJCDUNNQ1KCDYNSgieCDYNNg03DTUNngg4DTYNNw02DTgNOA2eCJAIOQ01DTcNOQ1PCDUNOA06DTcNOQ03DToNOA2QCDsNOg04DTsNfQg7DZAIOg07DTwNfQg8DTsNPA05DToNPQ08DX0IPQ19CHsIPg09DXsIewhyCD4NPw09DT4NPQ0/DTwNPg1yCD8NQA08DT8NPw1yCEANOQ08DUENPA1ADUENQQ1CDTkNQg1PCDkNQw1BDUANQA1yCEMNRA1CDUENQQ1DDUQNTwhCDUUNQg1EDUUNRQ1QCE8IRg1EDUMNQw1yCEYNRw1FDUQNRA1GDUcNSA1QCEUNUghQCEgNRQ1HDUkNRQ1JDUgNRg1KDUcNRw1KDUkNSg1GDUsNRg1yCEsNSg1MDUkNTA1IDUkNSw1NDUoNTA1KDU0NSw1yCE4NTQ1LDU4NTg1yCE8NTw1NDU4NTw1yCFANUA1yCHAITQ1PDVENUA1RDU8NUQ1MDU0NcAhSDVANUQ1QDVINUg1wCGsIUg1rCFoITA1RDVMNUg1TDVENSA1MDVQNUw1UDUwNUghIDVQNUw1SDVUNWghVDVINVA1TDVYNVg1SCFQNVQ1WDVMNUghWDVUIWghXDVUNVg1VDVcNWghVCFcNVQhWDVcNQAg9CFgNPghYDT0IWA1ZDUAIQAhZDagIWQ1YDVoNqAhZDVsNWg1bDVkNWw2sCKgIXA1aDVgNWA0+CFwNWw1aDV0NXA1dDVoNWw1eDawIXQ1eDVsNXw2sCF4NsQisCF8NXQ1gDV4NYA1dDVwNXw1eDWANsQhfDWENYQ20CLEIYg1fDWANYQ1fDWMNYg1jDV8NtAhhDWQNZQ1jDWINYQ1jDWYNZg1kDWENZw1lDWINYg1gDWcNYw1lDWgNZQ1nDWgNZg1jDWgNaQ1nDWANZw1pDWgNYA1qDWkNXA1qDWANaw1pDWoNaQ1rDWgNag1cDWwNXA0+CGwNag1tDWsNbQ1qDWwNPghuDWwNbA1uDW0Nbg0+CDwIbw1rDW0Naw1vDWgNcA1tDW4NbQ1wDW8NcQ1uDTwIlAdxDTwIbg1yDXANbg1xDXINbw1wDXMNcA1yDXMNcw10DW8Nbw10DWgNcw1yDXUNdQ1yDXENdA1zDXYNdQ12DXMNdg13DXQNdA13DWgNeA13DXYNdw14DWgNdg15DXgNeQ12DXUNeg14DXkNeA16DWgNdQ17DXkNcQ18DXUNew11DXwNlAd8DXENfQ18DZQHfA19DXsNlAeTB30Nfg15DXsNeQ1+DXoNkwd/DX0Nlwd/DZMHgA17DX0NfQ1/DYANlweADX8New2ADX4Nlwd+DYANgQ16DX4Neg2BDWgNfg2XB4INfg2CDYENoweCDZcHgw2BDYINgg2jB4MNgQ2DDWgNpQeDDaMHgw2EDWgNpQeEDYMNhA2lB4UNpweFDaUHhA2GDWgNhQ2GDYQNhg2HDWgNhw1mDWgNZA1mDYcNhg2FDYgNiA2HDYYNpweIDYUNhw2IDWQNiA2nB4kNZA2IDYkNtgeJDacHZA2JDbQItge0CIkNig2LDYwNjQ2KDYwNjA2LDY4NjA2PDY0Njg2QDYwNkQ2PDYwNkA2SDYwNkw2RDYwNkg2UDYwNlQ2TDYwNjA2UDZYNjA2XDZUNlg2YDYwNmA2XDYwNmQ2aDZsNmQ2bDZwNmg2dDZsNnA2bDZ4NnQ2fDZsNng2bDaANnw2hDZsNog2gDZsNow2bDaENpA2iDZsNmw2jDaUNpA2bDaYNpQ2nDZsNpg2bDagNmw2nDakNqg2oDZsNqw2bDakNqw2qDZsN"};

/* ---- 主角角色模型：主角骨架.FBX 绑定姿势网格（Z-up cm → Y-up 游戏单位，面朝 -Z） ---- */
let _heroGeo=null;
function heroGeometry(){
  if(_heroGeo)return _heroGeo;
  const dec=b64=>{const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;};
  const H=HERO_MESH;
  const posQ=new Int16Array(dec(H.pos)),nrmQ=new Int8Array(dec(H.nrm)),idxA=new Uint16Array(dec(H.idx));
  const n=H.count;
  const pos=new Float32Array(n*3),nrm=new Float32Array(n*3);
  for(let i=0;i<n*3;i++){pos[i]=posQ[i]*H.posScale;nrm[i]=nrmQ[i]/127;}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(nrm,3));
  g.setIndex(new THREE.Uint16BufferAttribute(idxA,1));
  _heroGeo=g;return g;
}

function buildTurretFor(p){
  const root=new THREE.Group(); root.position.set(0,.5,CFG.turretZ);
  const head=new THREE.Group(); root.add(head);
  /* 角色本体（主角骨架.FBX 绑定姿势）：几何共享、材质按玩家独立（换肤/联机分身） */
  const baseMat=M.turretBase.clone();
  /* 角色放大系数：本体与全部装饰等比放大，炮口锚点同步上移 */
  const HS=1.25;
  const body=new THREE.Mesh(heroGeometry(),baseMat);
  body.scale.setScalar(HS);
  body.castShadow=true; head.add(body);
  /* 胸口能量核（皮肤 accent 色） */
  const glowMat=M.glow.clone();
  const core=new THREE.Mesh(new THREE.SphereGeometry(.13*HS,10,10),glowMat);
  core.position.set(0,1.22*HS,-.3*HS); head.add(core);
  /* 炮口锚点：胸前略前，随 head 转向目标 */
  const barrelTip=new THREE.Object3D(); barrelTip.position.set(0,1.24*HS,-.52*HS); head.add(barrelTip);
  /* 角色专属装饰：肩甲（堡垒）/ 背部推进器（游侠） */
  const headMat=M.turretHead.clone();
  const fortressDeco=new THREE.Group();
  for(const s of [-1,1]){
    const plate=new THREE.Mesh(new THREE.BoxGeometry(.18*HS,.42*HS,.62*HS),headMat);
    plate.position.set(s*.34*HS,1.5*HS,.02*HS); plate.rotation.z=s*-.16; plate.castShadow=true; fortressDeco.add(plate);
  }
  head.add(fortressDeco);

  const rangerDeco=new THREE.Group();
  for(const s of [-1,1]){
    const ant=new THREE.Mesh(new THREE.CylinderGeometry(.022*HS,.022*HS,.5*HS,6),
      new THREE.MeshBasicMaterial({color:0x4fc3ff}));
    ant.position.set(s*.16*HS,1.86*HS,.1*HS); ant.rotation.z=s*.22; rangerDeco.add(ant);
  }
  const thr=new THREE.Mesh(new THREE.ConeGeometry(.14*HS,.34*HS,10),
    new THREE.MeshBasicMaterial({color:0x8ff0a4,transparent:true,opacity:.8}));
  thr.rotation.x=Math.PI/2; thr.position.set(0,1.28*HS,.28*HS); rangerDeco.add(thr);
  head.add(rangerDeco);

  scene.add(root);
  // 大招持续期间的角色光环（每位玩家独立）
  const aura=new THREE.Mesh(new THREE.TorusGeometry(2.2,.12,8,48),
    new THREE.MeshBasicMaterial({color:0x4fc3ff,transparent:true,opacity:.8,
      blending:THREE.AdditiveBlending,depthWrite:false}));
  aura.rotation.x=-Math.PI/2;aura.position.set(0,.1,CFG.turretZ);
  aura.visible=false;scene.add(aura);

  p.turret={root,head,body,barrelTip,fortressDeco,rangerDeco,baseMat,headMat,glowMat,aura};
  p.ultAura=aura;
  applySkinFor(p);
  return p.turret;
}
function applySkinFor(p){
  const t=p&&p.turret;if(!t)return;
  const h=HEROES[p.hero]||HEROES.fortress,sk=h.skins[p.skin]||h.skins[0];
  t.baseMat.color.setHex(sk.color);
  t.headMat.color.setHex(sk.color).lerp(new THREE.Color(0xffffff),.18);
  t.glowMat.color.setHex(sk.accent);
  if(t.aura)t.aura.material.color.setHex(sk.accent);
  t.fortressDeco.visible=(p.hero==='fortress');
  t.rangerDeco.visible=(p.hero==='ranger');
}
let defenseLine,turretPad,padGlowRing;
/* 本地玩家的炮台：单局开始时创建一次 */
function buildTurret(){ buildTurretFor(G.players[G.cur]); }
function applySkin(){ applySkinFor(G.players[G.cur]); }
/* 地形视觉：按本局地形重建地面色调与场景装饰 */
let terrainGroup=null,terrainGrid=null;
function applyTerrainVisual(){
  const t=TERRAIN[G.terrain];
  M.ground.color.setHex(t.ground);
  scene.background.setHex(t.fog);scene.fog.color.setHex(t.fog);
  if(terrainGrid){scene.remove(terrainGrid);terrainGrid.geometry.dispose();terrainGrid.material.dispose();}
  terrainGrid=new THREE.GridHelper(50,25,t.grid,t.grid);
  terrainGrid.position.set(0,.012,-20);terrainGrid.material.transparent=true;terrainGrid.material.opacity=.3;
  scene.add(terrainGrid);
  if(terrainGroup){
    scene.remove(terrainGroup);
    terrainGroup.traverse(o=>{if(o.isMesh){o.geometry?.dispose?.();o.material?.dispose?.();}});
  }
  terrainGroup=new THREE.Group();scene.add(terrainGroup);
  const glow=c=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false});
  if(t.env==='lava'){
    for(let i=0;i<8;i++){
      const m=new THREE.Mesh(new THREE.PlaneGeometry(.16+Math.random()*.3,2+Math.random()*3),glow(0xff5b1f));
      m.rotation.x=-Math.PI/2;m.rotation.z=Math.random()*Math.PI;
      m.position.set((Math.random()*2-1)*7,.03,-38+Math.random()*34);terrainGroup.add(m);
    }
  }else if(t.env==='frost'){
    for(let i=0;i<11;i++){
      const s=.3+Math.random()*.45;
      const m=new THREE.Mesh(new THREE.OctahedronGeometry(s),
        new THREE.MeshStandardMaterial({color:0xbfefff,transparent:true,opacity:.72,emissive:0x2b6f9e,roughness:.3}));
      m.position.set((Math.random()<.5?-1:1)*(CFG.laneHalfWidth-.6-Math.random()*1.2),s*.8,-38+Math.random()*38);
      terrainGroup.add(m);
    }
  }else if(t.env==='storm'){
    for(let i=0;i<5;i++){
      const x=(i-2)*3.6,z=-34+(i%2)*16;
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,2.4,6),
        new THREE.MeshStandardMaterial({color:0x66788a,metalness:.7,roughness:.4}));
      pole.position.set(x,1.2,z);terrainGroup.add(pole);
      const orb=new THREE.Mesh(new THREE.SphereGeometry(.22,8,8),glow(0x9ad8ff));
      orb.position.set(x,2.5,z);terrainGroup.add(orb);
    }
  }else if(t.env==='swamp'){
    for(let i=0;i<10;i++){
      const m=new THREE.Mesh(new THREE.CircleGeometry(.7+Math.random()*1.3,16),
        new THREE.MeshBasicMaterial({color:0x4a9b6a,transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}));
      m.rotation.x=-Math.PI/2;m.position.set((Math.random()*2-1)*7,.025,-38+Math.random()*38);terrainGroup.add(m);
    }
  }else if(t.env==='ruins'){
    for(let i=0;i<9;i++){
      const h=.6+Math.random()*.9;
      const m=new THREE.Mesh(new THREE.BoxGeometry(.5+Math.random()*.6,h,.5),
        new THREE.MeshStandardMaterial({color:0x5a6169,roughness:1}));
      m.position.set((Math.random()<.5?-1:1)*(CFG.laneHalfWidth-1.1),h/2,-38+Math.random()*38);
      m.rotation.y=Math.random()*Math.PI;m.castShadow=true;terrainGroup.add(m);
    }
  }
  const el=document.getElementById('terrainIcon'),short=document.getElementById('terrainShort');
  if(el&&short){el.textContent=t.icon;short.textContent=t.name;}
}
buildScene(); buildTurret(); applyTerrainVisual();

/* ============================================================
   5. AUDIO
   ============================================================ */
let AC=null;
function initAudio(){ if(!AC) AC=new(window.AudioContext||window.webkitAudioContext)(); if(AC.state==='suspended') AC.resume(); }
function tone(freq,dur,type='sine',vol=.12,sweep=0){
  if(!AC)return; const o=AC.createOscillator(),g=AC.createGain();
  o.type=type; o.frequency.setValueAtTime(freq,AC.currentTime);
  if(sweep)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+sweep),AC.currentTime+dur);
  g.gain.setValueAtTime(vol,AC.currentTime); g.gain.exponentialRampToValueAtTime(.0008,AC.currentTime+dur);
  o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+dur);
}
function noise(dur=.25,vol=.14){
  if(!AC)return; const n=Math.floor(AC.sampleRate*dur),buf=AC.createBuffer(1,n,AC.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
  const s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();
  s.buffer=buf;f.type='lowpass';f.frequency.value=900;g.gain.value=vol;
  s.connect(f);f.connect(g);g.connect(AC.destination);s.start();
}
/* 合成音效库：全部由 WebAudio 实时合成，离线单文件无外部音频资源 */
function chord(notes,dur,type='sine',vol=.09,gap=90){
  notes.forEach((f,i)=>setTimeout(()=>tone(f,dur,type,vol),i*gap));
}
const SFX={
  shoot:()=>tone(520,.07,'square',.04,-220), hit:()=>tone(180,.06,'triangle',.05,-60),
  kill:()=>tone(300,.12,'sine',.06,180), boom:()=>{noise(.35,.16);tone(90,.35,'sawtooth',.1,-50)},
  ice:()=>{tone(900,.4,'sine',.08,-400);tone(1300,.35,'sine',.05,-600)},
  zap:()=>{tone(1400,.16,'sawtooth',.07,-900);noise(.12,.06)},
  fire:()=>{noise(.4,.08);tone(140,.4,'sawtooth',.05,-60)},
  hurt:()=>{tone(120,.3,'sawtooth',.16,-70);vignetteFlash()},
  level:()=>{tone(520,.14,'sine',.1,260);setTimeout(()=>tone(780,.2,'sine',.1,300),120)},
  pickup:()=>tone(880,.14,'sine',.09,320),
  ult:()=>{[0,1,2].forEach(i=>setTimeout(()=>tone([330,440,660][i],.5,'sawtooth',.11,220),i*90));noise(.5,.12)},
  mark:()=>{tone(660,.1,'sine',.07,180)},
  win:()=>{[0,1,2,3].forEach(i=>setTimeout(()=>tone([523,659,784,1047][i],.3,'sine',.1),i*160))},
  lose:()=>{[0,1,2].forEach(i=>setTimeout(()=>tone([300,220,150][i],.4,'triangle',.12),i*200))},
  // 新增：UI / 图鉴 / 精英与首领登场 / 蓄力预警 / 召唤 / 治疗 / 护盾 / 装配
  click:()=>tone(680,.05,'sine',.045,120),
  codex:()=>chord([523,784],.14,'sine',.06,70),
  elite:()=>{tone(196,.28,'sawtooth',.09,80);setTimeout(()=>tone(392,.22,'square',.06),110)},
  boss:()=>{tone(110,.6,'sawtooth',.12,40);noise(.5,.1);setTimeout(()=>tone(220,.4,'square',.08),180)},
  charge:()=>tone(320,.5,'sine',.05,520),          // 狙击蓄力预警
  summon:()=>{tone(440,.12,'triangle',.07,180);setTimeout(()=>tone(660,.14,'triangle',.06),90)},
  heal:()=>chord([523,659,784],.18,'sine',.07,60),
  shield:()=>{tone(300,.18,'sine',.07,260);tone(760,.12,'sine',.045)},
  chip:()=>{tone(720,.08,'triangle',.07,180);setTimeout(()=>tone(980,.1,'sine',.06),70)},
  link:()=>chord([659,880,1175],.2,'sine',.07,55), // 技能联动激活
};

/* ============================================================
   6. FX
   ============================================================ */
const tmpV=new THREE.Vector3();
/* ===== 技能等级视觉分级：LV1~5 颜色/尺寸/环层/粒子/锯齿逐级进化 =====
   FX_LV[id] = 5 档主色 (LV1→LV5)，越高级越亮越接近白金。
   fxOf(id,lv) 返回 {lv,t,color,halo,scale,parts,seg,rings}：
     t     = 0..4 档位
     color = 该级主色
     halo  = 次级/内环色（高一级，用于层次对比）
     scale = 特效尺寸倍率 1 → 1.72（LV1 恒为 1，升级后更显著）
     parts = 粒子密度倍率 1 → 3.0
     seg   = 锯齿段数 7 → 19
     rings = 附加扩散环层数 0 → 2
   纯视觉，不影响伤害/范围/冷却/天赋形态。 */
const FX_LV={
  explosion:[0xff7a3c,0xff9440,0xffae4a,0xffc85c,0xffe08a],
  ice:[0x6fc8ff,0x8fdcff,0xafeaff,0xd0f4ff,0xffffff],
  electric:[0x7cc0ff,0x9ad8ff,0xb8e8ff,0xdcf2ff,0xffffff],
  chain:[0x6fc8ff,0x86f0ff,0x9df4ff,0xbef8ff,0xffffff],
  fire:[0xff5a2a,0xff7038,0xff8848,0xffa860,0xffd080],
  laser:[0xff3a78,0xff5b8a,0xff7ba4,0xff9ec2,0xffd0e4],
  shockwave:[0xe8b84d,0xffd166,0xffdc88,0xffe9b0,0xfff6d8],
  magnet:[0x7a68f0,0x8a7bff,0xa08eff,0xbba6ff,0xd8ccff],
  heal:[0x66c978,0x7ee081,0x96eaa0,0xb4f2bc,0xd8ffdc],
  drone:[0xa894ff,0xc8b6ff,0xd8caff,0xe8dfff,0xffffff],
};
function fxOf(id,lv){
  lv=Math.max(1,Math.min(CFG.maxLevel,lv||1));
  const t=lv-1,pal=FX_LV[id]||[0xffffff,0xffffff,0xffffff,0xffffff,0xffffff];
  return {lv:lv,t:t,color:pal[Math.min(t,4)],halo:pal[Math.min(t+1,4)],
    scale:1+(t?t*.18:0), parts:1+(t?t*.5:0), seg:7+(t?t*3:0), rings:t>=4?2:(t>=2?1:0)};
}
function fxTint(fx){return fx.color;}
function addShake(v){G.shake=Math.min(1.6,G.shake+v);}
function disposeObj(obj){
  if(!obj)return;
  obj.traverse?.(o=>{
    if(o.geometry)o.geometry.dispose?.();
    if(o.material){
      const ms=Array.isArray(o.material)?o.material:[o.material];
      ms.forEach(m=>m.dispose?.());
    }
  });
  if(!obj.traverse){obj.geometry?.dispose?.();obj.material?.dispose?.();}
}
function removeShot(m){scene.remove(m);disposeObj(m);}
function vignetteFlash(){const el=document.getElementById('vignette');el.style.opacity='1';setTimeout(()=>el.style.opacity='0',180);}
function toast(text,ms=1100){
  const el=document.getElementById('toast');el.textContent=text;el.style.opacity='1';
  clearTimeout(toast._t);toast._t=setTimeout(()=>el.style.opacity='0',ms);
}
function spark(pos,color=0xffc766,count=5,size=1){
  for(let i=0;i<count;i++){
    const mat=M.spark.clone();mat.color.setHex(color);mat.blending=THREE.AdditiveBlending;
    const m=new THREE.Mesh(GEO.spark,mat);m.position.copy(pos);
    m.scale.setScalar(size*(.6+Math.random()*.9));scene.add(m);
    G.effects.push({type:'spark',mesh:m,life:(.28+Math.random()*.24)*CFG.fxLifeMul,max:.52*CFG.fxLifeMul,
      vel:new THREE.Vector3((Math.random()-.5)*7,Math.random()*6+1,(Math.random()-.5)*7)});
  }
}
function ringFX(pos,radius,color,dur=.45){
  // 双层扩散环：外环慢、内环快，冲击更有层次
  for(const layer of [0,1]){
    const m=new THREE.Mesh(new THREE.RingGeometry(.7,layer?.9:.98,36),
      new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,
        opacity:layer?.55:.95,blending:THREE.AdditiveBlending,depthWrite:false}));
    m.rotation.x=-Math.PI/2;m.position.copy(pos);m.position.y=.12+layer*.02;scene.add(m);
    G.effects.push({type:'ring',mesh:m,life:dur*(layer?1.18:1)*CFG.fxLifeMul,max:dur*(layer?1.18:1)*CFG.fxLifeMul,radius:radius*(layer?.72:1)});
  }
}
function sphereFX(pos,radius,color,dur=.5){
  // 外层柔光 + 内层亮核
  const outer=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),
    new THREE.MeshBasicMaterial({color,transparent:true,opacity:.42,blending:THREE.AdditiveBlending,depthWrite:false}));
  outer.position.copy(pos);outer.scale.setScalar(.3);scene.add(outer);
  G.effects.push({type:'sphere',mesh:outer,life:dur*CFG.fxLifeMul,max:dur*CFG.fxLifeMul,radius});
  const inner=new THREE.Mesh(new THREE.SphereGeometry(1,12,10),
    new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));
  inner.position.copy(pos);inner.scale.setScalar(.2);scene.add(inner);
  G.effects.push({type:'sphere',mesh:inner,life:dur*.6*CFG.fxLifeMul,max:dur*.6*CFG.fxLifeMul,radius:radius*.45});
}
/* 锯齿闪电：折线路径 + 白芯 + 外发光，逐段抖动，模拟真实电弧 */
function zigzagFX(from,to,color=0x7ce8ff,seg=7,jitter=.55){
  const path=[from.clone()];
  const dir=tmpV.subVectors(to,from);
  const len=dir.length();
  if(len<.01){path.push(to.clone());}
  else{
    // 构造垂直于主方向的扰动基向量（水平面内 + 竖直方向）
    const nx=-dir.z/len, nz=dir.x/len;
    for(let i=1;i<seg;i++){
      const t=i/seg, amp=Math.sin(t*Math.PI)*jitter;
      const q=from.clone().addScaledVector(dir,t);
      q.x+=(Math.random()-.5)*2*amp*nx;
      q.z+=(Math.random()-.5)*2*amp*nz;
      q.y+=(Math.random()-.5)*2*amp*.5;
      path.push(q);
    }
    path.push(to.clone());
  }
  // 外发光 + 白芯 双层折线
  for(const layer of [0,1]){
    const pts=path;
    const geo=new THREE.BufferGeometry().setFromPoints(pts);
    const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:layer?0xffffff:color,
      transparent:true,opacity:layer?1:.8,blending:THREE.AdditiveBlending,depthWrite:false}));
    line.renderOrder=9;scene.add(line);
    G.effects.push({type:'zigzag',mesh:line,life:.3*CFG.fxLifeMul,max:.3*CFG.fxLifeMul,op:layer?1:.8,
      path:pts.map(p=>p.clone()),layer,seed:Math.random()*10});
  }
}
function beamFX(from,to,color=0x9ad8ff){
  const dir=tmpV.subVectors(to,from),len=dir.length();
  // 内芯亮线 + 外层柔光
  for(const layer of [0,1]){
    const m=new THREE.Mesh(new THREE.CylinderGeometry(layer?.28:.1,layer?.28:.1,len,8),
      new THREE.MeshBasicMaterial({color:layer?color:0xffffff,transparent:true,
        opacity:layer?.32:.95,blending:THREE.AdditiveBlending,depthWrite:false}));
    m.position.copy(from).addScaledVector(dir,.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());scene.add(m);
    G.effects.push({type:'fade',mesh:m,life:.22*CFG.fxLifeMul,max:.22*CFG.fxLifeMul,op:layer?.32:.95});
  }
}
/* 命中冲击：上升光柱 + 迸射碎片，用于强化技能释放反馈 */
function impactFX(pos,color=0xffc766,r=1){
  const pillar=new THREE.Mesh(new THREE.CylinderGeometry(.12*r,.5*r,3*r,10,1,true),
    new THREE.MeshBasicMaterial({color,transparent:true,opacity:.5,side:THREE.DoubleSide,
      blending:THREE.AdditiveBlending,depthWrite:false}));
  pillar.position.copy(pos);pillar.position.y+=1.4*r;scene.add(pillar);
  G.effects.push({type:'rise',mesh:pillar,life:.4*CFG.fxLifeMul,max:.4*CFG.fxLifeMul});
  spark(new THREE.Vector3(pos.x,pos.y+.4,pos.z),color,8,1.1*r);
}
/* 全屏瞬时闪光：技能爆发时的屏幕反馈 */
function screenFlash(color='rgba(255,190,120,.22)'){
  const el=document.getElementById('screenFlash');if(!el)return;
  el.style.background=color;el.style.opacity='1';
  clearTimeout(screenFlash._t);screenFlash._t=setTimeout(()=>el.style.opacity='0',140);
}
function numberFX(pos,text,color='#ffd27a',emphasis=false,crit=false){
  if(G.nums.length>36)return;
  const c=document.createElement('canvas');c.width=192;c.height=96;const x=c.getContext('2d');
  // 三档视觉：普通淡化(38px/base1.9/发光4/alpha.72/0.6s)、强调保持(76px/4.4)、暴击强化(92px/5.4/发光34/1.2s)
  x.font=`900 ${crit?92:(emphasis?76:38)}px "Arial Black",sans-serif`;x.textAlign='center';x.textBaseline='middle';
  x.shadowColor=color;x.shadowBlur=crit?34:(emphasis?26:4);
  x.lineWidth=crit?14:(emphasis?12:5);x.strokeStyle='rgba(0,0,0,.85)';x.strokeText(text,96,48);
  x.shadowBlur=0;x.fillStyle=color;x.fillText(text,96,48);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));
  sp.position.copy(pos);
  const bs=crit?5.4:(emphasis?4.4:1.9),L=crit?1.2:(emphasis?1:.6);
  sp.scale.set(bs*.55,bs*.55/2,1);scene.add(sp);  // 出生即动画起点，从小到大弹出
  G.nums.push({sp,life:L,max:L,base:bs,alpha:crit?1:(emphasis?1:.72)});
}
function updateFX(dt){
  for(let i=G.effects.length-1;i>=0;i--){
    const e=G.effects[i];e.life-=dt;const k=1-Math.max(0,e.life)/e.max;
    if(e.type==='spark'){e.mesh.position.addScaledVector(e.vel,dt);e.vel.y-=16*dt;e.mesh.material.opacity=Math.max(0,e.life/e.max);}
    else if(e.type==='ring'){e.mesh.scale.setScalar(.4+k*e.radius);e.mesh.material.opacity=Math.max(0,.95*(1-k));}
    else if(e.type==='sphere'){e.mesh.scale.setScalar(.3+k*e.radius);e.mesh.material.opacity=Math.max(0,.42*(1-k));}
    else if(e.type==='fade'){e.mesh.material.opacity=Math.max(0,(e.op??.92)*(1-k));}
    else if(e.type==='zigzag'){
      // 每帧轻微抖动中段顶点 + 闪烁，电弧更"活"
      e.mesh.material.opacity=Math.max(0,(e.op??.8)*(.55+.45*Math.abs(Math.sin(G.time*40+e.seed)))*(1-k*.35));
      if(e.layer===0){
        const arr=e.mesh.geometry.attributes.position.array;
        for(let j=1;j<e.path.length-1;j++){
          arr[j*3]=e.path[j].x+(Math.random()-.5)*.22;
          arr[j*3+1]=e.path[j].y+(Math.random()-.5)*.14;
          arr[j*3+2]=e.path[j].z+(Math.random()-.5)*.22;
        }
        e.mesh.geometry.attributes.position.needsUpdate=true;
      }
    }
    else if(e.type==='rise'){e.mesh.position.y+=dt*3.5;e.mesh.scale.x=e.mesh.scale.z=1+k*.7;e.mesh.material.opacity=Math.max(0,.5*(1-k));}
    else if(e.type==='proj'){
      const t=Math.min(1,k);e.mesh.position.lerpVectors(e.from,e.to,t);
      e.mesh.position.y+=Math.sin(t*Math.PI)*3.2;e.mesh.rotation.x+=dt*9;
    }
    if(e.life<=0){
      if(e.onEnd)e.onEnd();
      scene.remove(e.mesh);
      if(e.mesh.material&&e.mesh.material!==M.spark)e.mesh.material.dispose?.();
      if(e.mesh.geometry&&e.mesh.geometry!==GEO.spark)e.mesh.geometry.dispose?.();
      G.effects.splice(i,1);
    }
  }
  for(let i=G.nums.length-1;i>=0;i--){
    const n=G.nums[i];n.life-=dt;
    const age=n.max-n.life;
    let k=1;  // 弹入 overshoot：0.55→1.25→1.0，让数字"跳"出来
    if(age<.12)k=.55+.70*(age/.12);
    else if(age<.28)k=1.25-.25*((age-.12)/.16);
    n.sp.scale.set(n.base*k,n.base*k/2,1);
    n.sp.position.y+=dt*(1.7+1.3*Math.max(0,n.life/n.max));
    n.sp.material.opacity=Math.min(n.alpha||1,Math.max(0,n.life/n.max)*3);
    if(n.life<=0){scene.remove(n.sp);n.sp.material.map.dispose();n.sp.material.dispose();G.nums.splice(i,1);}
  }
}

/* ============================================================
   7. ZOMBIES
   ============================================================ */
const zGeoCache={};
function zombieGeo(type){
  if(zGeoCache[type])return zGeoCache[type];
  const d=ZT[type],g={};
  g.body=new THREE.BoxGeometry(.8,1.15,.55);g.head=new THREE.BoxGeometry(.55,.55,.55);
  g.arm=new THREE.BoxGeometry(.2,.95,.2);g.leg=new THREE.BoxGeometry(.25,.85,.28);
  const mat=new THREE.MeshStandardMaterial({color:d.color,roughness:.95,emissive:new THREE.Color(d.color).multiplyScalar(.08)});
  const eye=new THREE.MeshBasicMaterial({color:d.boss?0xff3b3b:(d.elite?0xffb347:0xffd166)});
  g.mat=mat;g.eye=eye;zGeoCache[type]=g;return g;
}
/* ---------- 辨识度：共享装饰几何 / 材质，按类型叠加标志性部件 ---------- */
const decoMatCache={};
function decoMat(hex){
  let m=decoMatCache[hex];
  if(!m){m=new THREE.MeshBasicMaterial({color:hex});decoMatCache[hex]=m;}
  return m;
}
const decoGeo={
  spike :new THREE.ConeGeometry(.11,.42,5),
  horn  :new THREE.ConeGeometry(.17,.66,6),
  octa  :new THREE.OctahedronGeometry(.20),
  ball  :new THREE.SphereGeometry(.24,8,6),
  plate :new THREE.BoxGeometry(.62,.86,.12),
  bar   :new THREE.BoxGeometry(.10,.42,.10),
  barrel:new THREE.CylinderGeometry(.075,.09,.9,6),
  ring  :new THREE.TorusGeometry(.42,.045,6,16),
  claw  :new THREE.ConeGeometry(.15,.54,5),
  cloak :new THREE.BoxGeometry(.95,1.25,.10),
  cap   :new THREE.ConeGeometry(.55,.55,7),
  fang  :new THREE.ConeGeometry(.07,.22,4),
};
function addDeco(grp,geo,mat,x,y,z,rx,ry,rz,s){
  const m=new THREE.Mesh(geo,mat);
  m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);
  if(s)m.scale.setScalar(s);
  grp.add(m);return m;
}
function decorateZombie(type,grp,d){
  const c=d.color, glow=d.ranged?(d.projColor||0xa6ff5c):c;
  /* 普通 / 远程怪：每种一个记忆点 */
  if(type==='fast'){
    addDeco(grp,decoGeo.bar,decoMat(0xe8ff8a),-.3,1.1,.35,0,0,.25);
    addDeco(grp,decoGeo.bar,decoMat(0xe8ff8a), .3,1.1,.35,0,0,-.25);
  }else if(type==='tank'){
    for(const s of [-1,1])addDeco(grp,decoGeo.plate,decoMat(0x9fb4c8),s*.62,1.5,0,0,s*.35,0,.62);
  }else if(type==='shooter'||type==='spitter'){
    addDeco(grp,decoGeo.barrel,decoMat(glow),0,1.35,-.58,Math.PI/2,0,0,type==='shooter'?.8:.62);
  }else if(type==='sniper'){
    addDeco(grp,decoGeo.barrel,decoMat(glow),.38,1.42,-.62,Math.PI/2,0,0,1.15);
    addDeco(grp,decoGeo.ball,decoMat(0xff4d4d),.38,1.62,-.32,0,0,0,.42);
  }else if(type==='bomber'||type==='elite3'){
    addDeco(grp,decoGeo.ring,decoMat(0xff3b1f),0,1.1,0,Math.PI/2,0,0,d.elite?1.35:.95);
  }else if(type==='crawler'){ // 爬行僵尸：低伏背刺
    for(const s of [-1,1])addDeco(grp,decoGeo.spike,decoMat(0xc6d58a),s*.25,1.5,.22,1.15,0,s*.3,.8);
    addDeco(grp,decoGeo.bar,decoMat(0x66733e),0,1.45,.32,Math.PI/2,0,0,1.1);
  }else if(type==='brute'){ // 蛮力僵尸：巨拳 + 厚肩
    for(const s of [-1,1]){
      addDeco(grp,decoGeo.ball,decoMat(0xc28a64),s*.68,.92,-.2,0,0,0,1.25);
      addDeco(grp,decoGeo.plate,decoMat(0x704733),s*.58,1.62,0,0,s*.25,0,.62);
    }
  }else if(type==='bone'){ // 骸骨僵尸：三条外露肋骨
    for(const y of [1.05,1.28,1.51])addDeco(grp,decoGeo.bar,decoMat(0xf0ead2),0,y,-.31,0,0,Math.PI/2,1.15);
    addDeco(grp,decoGeo.fang,decoMat(0xf0ead2),0,1.83,-.34,Math.PI,0,0,.8);
  }else if(type==='soldier'){ // 感染士兵：军盔 + 胸甲
    addDeco(grp,decoGeo.cap,decoMat(0x354b55),0,2.22,0,0,0,0,.72);
    addDeco(grp,decoGeo.plate,decoMat(0x78909c),0,1.25,-.34,0,0,0,.72);
  }else if(type==='ghoul'){ // 食尸鬼：前伸双爪
    for(const s of [-1,1])addDeco(grp,decoGeo.claw,decoMat(0xff9a9a),s*.55,1.0,-.36,Math.PI/2,0,s*.2,.72);
  }else if(type==='bloated'){ // 臃肿僵尸：腹部瘤囊
    for(const s of [-1,0,1])addDeco(grp,decoGeo.ball,decoMat(0xb7c873),s*.3,1.05+Math.abs(s)*.25,-.36,0,0,0,1.05);
    addDeco(grp,decoGeo.ring,decoMat(0x66733e),0,1.25,0,Math.PI/2,0,0,1.1);
  }else if(type==='stalker'){ // 潜行猎手：深色披风 + 双尖耳
    addDeco(grp,decoGeo.cloak,decoMat(0x292d48),0,1.18,.32,0,0,0,.9);
    for(const s of [-1,1])addDeco(grp,decoGeo.spike,decoMat(0x777d9e),s*.24,2.25,0,0,0,s*.38,.85);
  }else if(type==='frost'){ // 冻土僵尸：双肩冰晶 + 冰冠
    for(const s of [-1,1])addDeco(grp,decoGeo.octa,decoMat(0xbfefff),s*.48,1.65,0,0,0,0,.9);
    addDeco(grp,decoGeo.octa,decoMat(0x8ed8ef),0,2.35,0,0,0,0,.85);
  }else if(type==='berserker'){ // 暴虐僵尸：双角 + 血红肩甲
    for(const s of [-1,1]){
      addDeco(grp,decoGeo.horn,decoMat(0xffb08a),s*.32,2.4,0,0,0,s*.4,.85);
      addDeco(grp,decoGeo.plate,decoMat(0x7c2d26),s*.62,1.5,0,0,s*.3,0,.7);
    }
  }else if(type==='husk'){ // 荒芜尸壳：岩板 + 背部石刺
    addDeco(grp,decoGeo.plate,decoMat(0xb09a78),0,1.25,-.36,0,0,0,1.05);
    for(const s of [-1,0,1])addDeco(grp,decoGeo.spike,decoMat(0x6f5a43),s*.35,1.65,.32,1.0,0,s*.25,1.15);
  }
  /* 分裂系已有体表晶体，不再叠加 */
  /* 精英怪：专属造型，一眼识别威胁类型 */
  if(type==='elite1'){ // 铁幕督军：正面重盾 + 盔冠
    addDeco(grp,decoGeo.plate,decoMat(0xffd166),0,1.25,-.55,0,0,0,1.35);
    addDeco(grp,decoGeo.bar,decoMat(0xff8a5c),0,2.35,0,0,0,0);
  }else if(type==='elite2'){ // 腐囊母体：身周囊泡
    for(const s of [-1,1])addDeco(grp,decoGeo.ball,decoMat(0x8fd07a),s*.55,1.45,.15,0,0,0,1.05);
    addDeco(grp,decoGeo.ball,decoMat(0xb6e36b),0,2.35,.1,0,0,0,1.1);
  }else if(type==='elite3'){ // 熔火自爆者：周身尖刺
    for(let k=0;k<6;k++){const a=k*Math.PI/3;
      addDeco(grp,decoGeo.spike,decoMat(0xff6a2a),Math.cos(a)*.55,1.25,Math.sin(a)*.4,0,0,-Math.cos(a)*1.1);}
  }else if(type==='elite4'){ // 霜弹术士：冰晶冠 + 法杖
    addDeco(grp,decoGeo.octa,decoMat(0xbfefff),0,2.45,0,0,0,0,1.35);
    for(const s of [-1,1])addDeco(grp,decoGeo.octa,decoMat(0x9fe8ff),s*.32,2.3,0,0,0,0,.85);
    addDeco(grp,decoGeo.barrel,decoMat(0xdff6ff),.62,1.3,.1,0,0,.18,1.1);
  }else if(type==='elite5'){ // 狂血撕裂者：利爪 + 獠牙
    for(const s of [-1,1]){
      addDeco(grp,decoGeo.claw,decoMat(0xff4d4d),s*.6,1.15,-.25,Math.PI/2,0,s*.25);
      addDeco(grp,decoGeo.fang,decoMat(0xfff0d0),s*.15,1.85,-.32,Math.PI,0,0);
    }
  }else if(type==='elite6'){ // 蜂巢母虫：背部蜂巢 + 触角
    for(const s of [-1,0,1])addDeco(grp,decoGeo.ball,decoMat(0xd6ef7a),s*.3,1.55,.4,0,0,0,.85);
    for(const s of [-1,1])addDeco(grp,decoGeo.spike,decoMat(0xb6e36b),s*.25,2.5,.1,0,0,s*.55,.9);
  }else if(type==='elite7'){ // 腐化医官：十字 + 药囊
    addDeco(grp,decoGeo.bar,decoMat(0xffffff),0,1.3,-.42,0,0,0,1.25);
    addDeco(grp,decoGeo.bar,decoMat(0xffffff),0,1.3,-.42,0,0,Math.PI/2,1.25);
    addDeco(grp,decoGeo.ball,decoMat(0x7ee0c0),.5,1.0,.2,0,0,0,.8);
  }else if(type==='elite8'){ // 磁暴装甲：双臂电环 + 护盾色
    for(const s of [-1,1])addDeco(grp,decoGeo.ring,decoMat(0x8ab4ff),s*.62,1.45,0,0,Math.PI/2,0,.85);
    addDeco(grp,decoGeo.plate,decoMat(0x6f97e8),0,1.25,-.42,0,0,0,1.1);
  }else if(type==='elite9'){ // 蚀骨狙击手：长枪 + 瞄具
    addDeco(grp,decoGeo.barrel,decoMat(0xd0a0ff),.4,1.45,-.7,Math.PI/2,0,0,1.5);
    addDeco(grp,decoGeo.ball,decoMat(0xff4d4d),.4,1.66,-.35,0,0,0,.45);
  }else if(type==='elite10'){ // 哀嚎亡魂：披风 + 骷髅面
    addDeco(grp,decoGeo.cloak,decoMat(0xff9bd0),0,1.15,.32,0,0,0,1.0);
    addDeco(grp,decoGeo.ball,decoMat(0xfff0f5),0,1.92,-.3,0,0,0,.9);
  }
  /* Boss：王冠 / 披风 / 巨角 / 胸核，进一步放大存在感 */
  if(type==='boss1'){ // 熔骸巨兽：熔岩裂纹 + 重肩甲
    for(const s of [-1,1]){
      addDeco(grp,decoGeo.plate,decoMat(0x7a2438),s*.72,1.5,0,0,s*.3,0,1.05);
      addDeco(grp,decoGeo.bar,decoMat(0xff5b2a),s*.35,1.2,-.3,0,0,s*.3,.7);
    }
    addDeco(grp,decoGeo.ball,decoMat(0xff7a2a),0,1.2,-.34,0,0,0,.9);
  }else if(type==='boss2'){ // 霜寒女妖：冰晶王冠 + 披风
    for(let k=-2;k<=2;k++)addDeco(grp,decoGeo.octa,decoMat(0xbfefff),k*.22,2.38+Math.abs(k)*.06,0,0,0,0,.85);
    addDeco(grp,decoGeo.cloak,decoMat(0x9fe8ff),0,1.2,.34,0,0,0,1.2);
  }else if(type==='boss3'){ // 雷影疾王：雷角 + 速度翼
    for(const s of [-1,1]){
      addDeco(grp,decoGeo.horn,decoMat(0xffe066),s*.34,2.45,0,0,0,s*.42,1.15);
      addDeco(grp,decoGeo.bar,decoMat(0xffd166),s*.75,1.35,.3,0,0,s*.55,1.1);
    }
  }else if(type==='boss4'){ // 腐化母巢：菌伞 + 囊泡群
    addDeco(grp,decoGeo.cap,decoMat(0x6fd88f),0,2.5,.1,0,0,0,1.1);
    for(const s of [-1,0,1])for(const y of [1.1,1.6])
      addDeco(grp,decoGeo.ball,decoMat(0x8ff0a4),s*.45,y,.35,0,0,0,.7);
  }else if(type==='boss5'){ // 暗影狙神：超长枪 + 披风 + 瞄具
    addDeco(grp,decoGeo.barrel,decoMat(0xd0a0ff),.45,1.5,-.85,Math.PI/2,0,0,2.0);
    addDeco(grp,decoGeo.ball,decoMat(0xff4d4d),.45,1.72,-.4,0,0,0,.6);
    addDeco(grp,decoGeo.cloak,decoMat(0x6c4fa0),0,1.15,.34,0,0,0,1.15);
  }else if(type==='boss6'){ // 终焉尸王：王冠 + 胸核 + 重甲
    for(let k=-2;k<=2;k++)addDeco(grp,decoGeo.horn,decoMat(0xffd166),k*.24,2.45,0,0,0,k*.3,.8);
    for(const s of [-1,1])addDeco(grp,decoGeo.plate,decoMat(0x8a1f18),s*.75,1.5,0,0,s*.3,0,1.2);
    addDeco(grp,decoGeo.ball,decoMat(0xff3b1f),0,1.25,-.36,0,0,0,1.15);
  }
}
function makeZombie(type){
  const d=ZT[type],g=zombieGeo(type),grp=new THREE.Group();
  const mat=g.mat.clone(),baseEmissive=mat.emissive.clone();
  if(d.elite){mat.emissive.setHex(0x2a1600);baseEmissive.copy(mat.emissive);}
  const body=new THREE.Mesh(g.body,mat);body.position.y=1.05;body.castShadow=true;grp.add(body);
  const head=new THREE.Mesh(g.head,mat);head.position.y=1.92;head.castShadow=true;grp.add(head);
  const e1=new THREE.Mesh(new THREE.BoxGeometry(.11,.08,.05),g.eye);e1.position.set(-.14,1.96,-.29);grp.add(e1);
  const e2=e1.clone();e2.position.x=.14;grp.add(e2);
  for(const s of [-1,1]){
    const arm=new THREE.Mesh(g.arm,mat);arm.position.set(s*.56,1.25,-.1);arm.rotation.x=-.9;arm.castShadow=true;grp.add(arm);
    const leg=new THREE.Mesh(g.leg,mat);leg.position.set(s*.22,.42,0);leg.castShadow=true;grp.add(leg);
  }
  if(d.boss)for(const s of [-1,1]){
    const horn=new THREE.Mesh(new THREE.ConeGeometry(.16,.6,6),mat);
    horn.position.set(s*.3,2.4,0);horn.rotation.z=s*.3;grp.add(horn);
  }
  // 远程怪：前置发光毒囊（颜色随弹种），狙击手额外加肩部尖刺
  let zSac=null;
  if(d.ranged){
    zSac=new THREE.Mesh(new THREE.SphereGeometry(.34,10,8),
      new THREE.MeshBasicMaterial({color:d.projColor||0xa6ff5c}));
    zSac.position.set(0,1.3,-.5);grp.add(zSac);
    if(type==='sniper')for(const s of [-1,1]){
      const spike=new THREE.Mesh(new THREE.ConeGeometry(.12,.7,6),
        new THREE.MeshBasicMaterial({color:d.projColor}));
      spike.position.set(s*.5,2.1,0);spike.rotation.z=s*.35;grp.add(spike);
    }
  }
  // 自爆僵尸：胸口引爆核心（会脉动）
  let zCore=null;
  if(type==='bomber'){
    zCore=new THREE.Mesh(new THREE.SphereGeometry(.3,10,8),
      new THREE.MeshBasicMaterial({color:0xff5b2a}));
    zCore.position.set(0,1.1,-.35);grp.add(zCore);
  }
  // 分裂僵尸：体表晶体
  if(type==='splitter')for(const s of [-1,1]){
    const cr=new THREE.Mesh(new THREE.OctahedronGeometry(.16),
      new THREE.MeshBasicMaterial({color:0x9ff5dc}));
    cr.position.set(s*.42,1.5,0);grp.add(cr);
  }
  // 精英/Boss：头顶多重标识，远距离一眼可辨威胁等级
  let eliteRing=null,eliteRing2=null,eliteBeam=null,bossCrown=null;
  if(d.elite||d.boss){
    const ec=d.boss?0xffcf4d:d.color;
    eliteRing=new THREE.Mesh(new THREE.TorusGeometry(.62,.075,8,20),
      new THREE.MeshBasicMaterial({color:ec,transparent:true,opacity:.9}));
    eliteRing.rotation.x=Math.PI/2;eliteRing.position.y=2.95;grp.add(eliteRing);
    // 第二道反向旋转环
    eliteRing2=new THREE.Mesh(new THREE.TorusGeometry(.44,.05,8,18),
      new THREE.MeshBasicMaterial({color:d.boss?0xff6b3b:0xffffff,transparent:true,opacity:.75}));
    eliteRing2.rotation.x=Math.PI/2;eliteRing2.position.y=3.12;grp.add(eliteRing2);
    // 竖向警示光柱：从地面贯穿到头顶
    eliteBeam=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,3.4,6),
      new THREE.MeshBasicMaterial({color:ec,transparent:true,opacity:.28,
        blending:THREE.AdditiveBlending,depthWrite:false}));
    eliteBeam.position.y=1.7;grp.add(eliteBeam);
    if(d.boss){
      // Boss 王冠：一圈尖刺
      bossCrown=new THREE.Group();
      for(let i=0;i<7;i++){
        const a=i/7*Math.PI*2;
        const sp=new THREE.Mesh(new THREE.ConeGeometry(.13,.55,5),
          new THREE.MeshBasicMaterial({color:0xffd166}));
        sp.position.set(Math.cos(a)*.55,3.35,Math.sin(a)*.55);bossCrown.add(sp);
      }
      grp.add(bossCrown);
    }
  }
  // 头顶威胁标牌：精英◆ / 首领★（sprite 文本，远距离可读）
  if(d.elite||d.boss){
    const cv=document.createElement('canvas');cv.width=256;cv.height=64;
    const cx=cv.getContext('2d');
    const label=d.boss?'★ 首领 BOSS ★':'◆ 精英 ELITE ◆';
    cx.font='bold 34px sans-serif';cx.textAlign='center';cx.textBaseline='middle';
    cx.lineWidth=8;cx.strokeStyle=d.boss?'#5a0f0f':'#5a3a0f';cx.strokeText(label,128,32);
    cx.fillStyle=d.boss?'#ffd166':'#ffb347';cx.fillText(label,128,32);
    const spr=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),
      transparent:true,depthTest:false}));
    spr.position.set(0,3.05,.01);spr.scale.set(2.5,.63,1);spr.renderOrder=8;grp.add(spr);
  }
  // 叠加类型专属部件（辨识度）
  decorateZombie(type,grp,d);
  // 地面威胁环：Boss 双层同心环、精英加宽加亮，常亮辨识
  let groundRing=null,groundRing2=null;
  if(d.elite||d.boss){
    const rr=(d.boss?1.55:1.05);
    groundRing=new THREE.Mesh(new THREE.RingGeometry(rr*.72,rr,28),
      new THREE.MeshBasicMaterial({color:d.boss?0xff3b3b:d.color,transparent:true,opacity:d.boss?.9:.72,
        side:THREE.DoubleSide,depthWrite:false}));
    groundRing.rotation.x=-Math.PI/2;groundRing.position.y=.04;grp.add(groundRing);
    if(d.boss){
      groundRing2=new THREE.Mesh(new THREE.RingGeometry(rr*1.18,rr*1.34,28),
        new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:.75,
          side:THREE.DoubleSide,depthWrite:false}));
      groundRing2.rotation.x=-Math.PI/2;groundRing2.position.y=.03;grp.add(groundRing2);
    }
  }
  grp.scale.setScalar(d.scale);
  const hpG=new THREE.Group();hpG.position.y=2.55;
  const bg=new THREE.Mesh(GEO.hpBg,M.hpBg);bg.renderOrder=5;hpG.add(bg);
  const fg=new THREE.Mesh(GEO.hpFg,M.hpFg.clone());fg.position.z=.01;fg.renderOrder=6;hpG.add(fg);
  // 血条配色：Boss 金红、精英橙、普通绿
  if(d.boss){fg.material.color.setHex(0xffcf4d);bg.material=M.hpBg.clone();bg.material.color.setHex(0x3a1210);hpG.scale.setScalar(2.4);}
  else if(d.elite){fg.material.color.setHex(0xffb347);bg.material=M.hpBg.clone();bg.material.color.setHex(0x2e2010);hpG.scale.setScalar(1.6);}
  grp.add(hpG);
  // 波次拉长后不再让血量随波数无限膨胀：普通/精英最多计到第 14 波，Boss 计到第 10 波
  const hpWave=Math.min(G.wave,d.boss?10:14);
  const hp=d.hp*(1+(hpWave-1)*.12)*G.diff.hpM;
  return {id:++ZID,grp,hp,maxHp:hp,dmg:d.dmg*G.diff.dmgM*noviceGuard(),speed:d.speed*G.diff.spdM,exp:d.exp,type,
          frozen:0,burning:0,inMagnet:0,marked:0,mat,baseEmissive,
          hpFg:fg,hpG,zSac,zCore,eliteRing,eliteRing2,eliteBeam,bossCrown,groundRing,groundRing2,elite:!!d.elite,
          armor:d.armor||0, shield:d.shieldMax||0, shieldMax:d.shieldMax||0, shieldRegen:d.shieldRegen||0,
          summonTimer:d.summonCd||0, healTimer:d.healCd||0, enraged:false, auraSpeed:d.auraSpeed||1,
          shotTimer:d.firstDelay!==undefined?d.firstDelay+Math.random()*.25:(d.shotCd||3)*(0.5+Math.random()*0.5),
          attackState:0,attackTimer:0,lockX:0,tgt:0,
          phase:Math.random()*6.28,dead:false};
}
function spawnZombie(type,x){
  const z=makeZombie(type);
  z.grp.position.set(x===undefined?(Math.random()*2-1)*5:x,0,CFG.spawnZ-Math.random()*2);
  scene.add(z.grp);G.zombies.push(z);
  const sd=ZT[type];
  markSeen(type);  // 图鉴遭遇记录
  if(sd.boss){toast('⚠ '+sd.name+' 来袭',1900);addShake(.5);SFX.boss();}
  else if(sd.elite){toast('⚡ 精英 · '+sd.name+' 来袭 · '+sd.trait,1700);addShake(.25);SFX.elite();}
}
/* 统一伤害入口：地形倍率 + 技能联动在此结算
   owner = 造成本次伤害的玩家序号，用于经验 / 怒气 / 击杀归属 */
function damageZombie(z,dmg,color='#ffd27a',tag='',owner){
  if(owner===undefined||owner===null)owner=G.cur;
  if(z.dead)return;
  dmg*=tmod(tag);
  if(z.armor&&tag==='bullet')dmg*=1-z.armor;               // 精英护甲：仅减免子弹，技能伤害不受影响
  if(z.shieldMax>0&&z.shield>0){                            // 精英护盾：先扣护盾再扣血
    const absorbed=Math.min(z.shield,dmg);
    z.shield-=absorbed;dmg-=absorbed;
    if(absorbed>0)numberFX(tmpV.copy(z.grp.position).add(new THREE.Vector3(0,2.6,0)),Math.round(absorbed),'#8ab4ff');
  }
  if(tag==='fire')z.burning=Math.max(z.burning,.55);
  const S=SYNERGIES,acts=[];
  if(tag==='explosion'&&z.frozen>0&&synergyActive(S[0]))acts.push(['iceburst',2]);
  if(tag==='fire'&&z.frozen>0&&synergyActive(S[1]))acts.push(['steam',1.5]);
  if(tag==='electric'&&z.burning>0&&synergyActive(S[2]))acts.push(['conduct',1.8]);
  if((tag==='explosion'||tag==='fire')&&z.inMagnet>0&&synergyActive(S[3]))acts.push(['fusion',1.6]);
  if(tag==='laser'&&z.marked>0&&synergyActive(S[4]))acts.push(['resonance',1.5]);
  for(const [id,m] of acts){dmg*=m;synergyFX(id,z,dmg,owner);}
  // 暴击：读取伤害归属玩家的构筑，联机下各玩家独立结算
  let crit=false;
  const _ct=(G.players[owner]||{}).tal;
  const _cr=_ct&&_ct.critrate||0,_cdm=_ct&&_ct.critdmg||1.5;
  if(_cr>0&&Math.random()<_cr){dmg*=_cdm;crit=true;}
  z.hp-=dmg;
  z.hpFg.scale.x=Math.max(0,z.hp/z.maxHp);z.hpFg.position.x=-(1-z.hp/z.maxHp)*.55;
  if(crit){
    numberFX(tmpV.copy(z.grp.position).add(new THREE.Vector3(0,2.35,0)),Math.round(dmg),'#fff36e',true,true);
    if(G.time-(G.critFx||-99)>.16){addShake(.30);G.critFx=G.time;}
  }else if(dmg>=8||acts.length){
    const big=dmg>=60;
    const col=acts.length?'#ff9bd0':(big?'#fff3b0':color);
    numberFX(tmpV.copy(z.grp.position).add(new THREE.Vector3(0,2.2,0)),Math.round(dmg),col,big||acts.length);
  }
  if(z.hp<=0)killZombie(z,owner);else if(!acts.length)SFX.hit();
}
/* 联动专属表现与溅射效果 */
function synergyFX(id,z,dmg,owner){
  const S=SYNERGIES.find(s=>s.id===id),p=z.grp.position.clone();
  numberFX(new THREE.Vector3(p.x,2.8,p.z),`联动·${S.name}`,'#ff9bd0');
  if(G.time-(G.synergyFx[id]||-99)>1.4){toast(`⚡ 联动 · ${S.name}`,1000);G.synergyFx[id]=G.time;}
  if(id==='iceburst'){
    ringFX(new THREE.Vector3(p.x,.1,p.z),4.2,0xbfefff,.45);
    sphereFX(new THREE.Vector3(p.x,1,p.z),3,0x7fdcff,.4);
    spark(new THREE.Vector3(p.x,1.2,p.z),0xbfefff,14,1.2);SFX.ice();addShake(.22);
    z.frozen=0;
    for(const o of [...G.zombies])if(o!==z&&!o.dead){
      const dx=o.grp.position.x-p.x,dz=o.grp.position.z-p.z;
      if(dx*dx+dz*dz<=3.6*3.6)damageZombie(o,dmg*.4,'#bfefff','iceShard',owner);
    }
  }else if(id==='steam'){
    ringFX(new THREE.Vector3(p.x,.1,p.z),4.8,0xe8ffff,.5);
    sphereFX(new THREE.Vector3(p.x,1,p.z),3.6,0xd8f4ff,.45);
    spark(new THREE.Vector3(p.x,1.2,p.z),0xe8ffff,16,1.3);SFX.ice();addShake(.2);
    z.frozen=0;
    for(const o of [...G.zombies])if(o!==z&&!o.dead){
      const dx=o.grp.position.x-p.x,dz=o.grp.position.z-p.z;
      if(dx*dx+dz*dz<=4.4*4.4)damageZombie(o,Math.max(dmg*1.2,16),'#e8ffff','steamBurst',owner);
    }
  }else if(id==='conduct'){
    spark(new THREE.Vector3(p.x,1.3,p.z),0x9ad8ff,10,1.1);SFX.zap();addShake(.12);
    for(const o of [...G.zombies])if(o!==z&&!o.dead&&o.burning>0){
      const dx=o.grp.position.x-p.x,dz=o.grp.position.z-p.z;
      if(dx*dx+dz*dz<=5*5){
        beamFX(new THREE.Vector3(p.x,1.4,p.z),new THREE.Vector3(o.grp.position.x,1.4,o.grp.position.z),0x9ad8ff);
        damageZombie(o,dmg*.5,'#9ad8ff','chain',owner);
      }
    }
  }else if(id==='fusion'){
    ringFX(new THREE.Vector3(p.x,.1,p.z),4.5,0x8a7bff,.4);
    spark(new THREE.Vector3(p.x,1,p.z),0x8a7bff,8,1);
  }else if(id==='resonance'){
    z.marked=0;ringFX(new THREE.Vector3(p.x,.1,p.z),3.4,0xff5b8a,.35);
    spark(new THREE.Vector3(p.x,1.4,p.z),0xff5b8a,8,1);SFX.zap();
  }
}
/* 区域冲击结算：范围内所有存活玩家各自判定（横移出圈即可规避） */
function areaHitPlayers(cx,cz,r,dmg,color,evadeText){
  for(const p of G.players){
    if(p.eliminated)continue;
    const px=p.turretX;
    const dx=px-cx,dz=CFG.turretZ-cz;
    if(dx*dx+dz*dz<r*r)hurtPlayer(dmg,new THREE.Vector3(px,2,CFG.turretZ),color,p.idx);
    else if(evadeText)numberFX(new THREE.Vector3(px,2.2,CFG.turretZ),evadeText,'#8ff0a4');
  }
}
/* 死亡结算：经验 / 怒气 / 击杀归属击杀者 */
function killZombie(z,owner){
  if(owner===undefined||owner===null)owner=G.cur;
  if(z.dead)return;z.dead=true;
  return withCur(owner,()=>{
  const pos=z.grp.position.clone();pos.y=1.2;
  const bd=ZT[z.type],isBoss=!!bd.boss;
  spark(pos,isBoss?0xff5b8a:0x9bd86b,isBoss?22:10,isBoss?1.9:1.1);
  scene.remove(z.grp);G.kills++;
  // 冰晶爆裂：冰冻目标死亡时向周围溅射（用标记防止连锁递归）
  if(z.frozen>0&&shapeOn('ice','u')&&!G.iceBursting){
    G.iceBursting=true;
    ringFX(new THREE.Vector3(pos.x,.1,pos.z),3.2,0x7fdcff,.4);
    spark(pos,0xbfefff,10,1.2);
    for(const o of G.zombies){
      if(o.dead||o===z)continue;
      const dx=o.grp.position.x-pos.x,dz=o.grp.position.z-pos.z;
      if(dx*dx+dz*dz<=3.2*3.2)damageZombie(o,Math.round(45*skillPow('ice')),'#7fdcff','iceburst',owner);
    }
    G.iceBursting=false;
  }
  // 经验直接结算并以飘字表现，不再掉落实体物件（避免与怪物弹道混淆）
  numberFX(new THREE.Vector3(pos.x,1.9,pos.z),'+'+z.exp,'#8ff0a4');
  addExp(z.exp);
  addRage(1);  // 大招按击杀数蓄力：每击杀 1 只僵尸 +1
  // 分裂：死亡时产出分裂体（母巢首领分裂 4 只）
  if(bd.split){
    const sc=bd.splitCount||2;
    for(let i=0;i<sc;i++){
      const s=makeZombie('spawn');
      s.grp.position.set(z.grp.position.x+(i-(sc-1)/2)*1.3,0,z.grp.position.z+(i%2?1:-1));
      scene.add(s.grp);G.zombies.push(s);
    }
    ringFX(new THREE.Vector3(pos.x,.1,pos.z),2,0x9ff5dc,.4);
  }
  // 终焉尸王：死亡时释放终结冲击（有预警半径，横移出圈即可完全规避）
  if(bd.deathNova){
    const r=bd.deathNovaRadius||8;
    ringFX(new THREE.Vector3(pos.x,.1,pos.z),r,0xff5b3b,.9);
    sphereFX(new THREE.Vector3(pos.x,2,pos.z),r*.6,0xff8a3c,.8);
    spark(new THREE.Vector3(pos.x,2,pos.z),0xff5b3b,30,2.4);
    addShake(1.0);
    areaHitPlayers(pos.x,pos.z,r,Math.round((bd.deathNovaDmg||120)*G.diff.dmgM*noviceGuard()),
      '#ff5b3b','规避终结冲击');
  }
  // 哀嚎亡魂：死亡冲击，范围内未横移躲避的角色会受一次性伤害
  if(bd.deathBlast){
    const r=bd.blastRadius||6;
    ringFX(new THREE.Vector3(pos.x,.1,pos.z),r,0xff9bd0,.7);
    sphereFX(new THREE.Vector3(pos.x,1,pos.z),r*.7,0xff9bd0,.5);
    SFX.boom();addShake(.4);
    areaHitPlayers(pos.x,pos.z,r,Math.round(bd.deathBlast*G.diff.dmgM*noviceGuard()),'#ff9bd0','闪避');
  }
  if(isBoss){SFX.boom();addShake(.6);toast('✓ '+bd.name+' 已击杀',1500);}
  else if(bd.elite){SFX.boom();addShake(.35);toast('⚡ 精英 · '+bd.name+' 已击杀',1300);}
  else SFX.kill();
  updateHUD();
  });
}
function nearestZombie(from,maxDist=Infinity,filter=null){
  let best=null,bd=maxDist*maxDist;
  for(const z of G.zombies){
    if(z.dead)continue;if(filter&&!filter(z))continue;
    const dx=z.grp.position.x-from.x,dz=z.grp.position.z-from.z,d=dx*dx+dz*dz;
    if(d<bd){bd=d;best=z;}
  }
  return best;
}
function densestPoint(){
  const alive=G.zombies.filter(z=>!z.dead);
  if(!alive.length)return null;
  alive.sort((a,b)=>b.grp.position.z-a.grp.position.z);
  const s=alive.slice(0,Math.min(5,alive.length)),p=new THREE.Vector3();
  for(const z of s)p.add(z.grp.position);
  return p.divideScalar(s.length);
}
/* 僵尸锁定目标：就近选择仍在场的玩家（被击倒的玩家不再被攻击） */
function pickTarget(z){
  let best=-1,bd=1e9;
  for(const p of G.players){
    if(p.eliminated)continue;
    const dx=p.turretX-z.grp.position.x,dz=CFG.turretZ-z.grp.position.z;
    const d=dx*dx+dz*dz;
    if(d<bd){bd=d;best=p.idx;}
  }
  return best<0?0:best;
}
function updateZombies(dt){
  const auras=G.zombies.filter(o=>!o.dead&&o.auraSpeed>1);  // 亡者加速光环源
  for(let i=G.zombies.length-1;i>=0;i--){
    const z=G.zombies[i];
    if(z.dead){G.zombies.splice(i,1);continue;}
    const d=ZT[z.type],frozen=z.frozen>0;
    if(z.burning>0)z.burning=Math.max(0,z.burning-dt);
    if(z.inMagnet>0)z.inMagnet=Math.max(0,z.inMagnet-dt);
    if(z.marked>0)z.marked=Math.max(0,z.marked-dt);
    if(frozen){
      z.frozen-=dt;z.mat.emissive.setHex(0x3d8fc4);
      if(z.frozen<=0)z.mat.emissive.copy(z.baseEmissive);
    }else if(z.burning>0)z.mat.emissive.setHex(0x8a3a12);
    else if(z.enraged)z.mat.emissive.setHex(0x8a2a12);
    else z.mat.emissive.copy(z.baseEmissive);
    if(z.eliteRing){z.eliteRing.rotation.z+=dt*1.5;z.eliteRing.material.opacity=.6+.35*Math.abs(Math.sin(G.time*4+z.phase));}
    if(z.eliteRing2){z.eliteRing2.rotation.z-=dt*2.1;z.eliteRing2.material.opacity=.5+.35*Math.abs(Math.sin(G.time*5+z.phase));}
    if(z.eliteBeam){z.eliteBeam.material.opacity=.2+.18*Math.abs(Math.sin(G.time*3+z.phase));}
    if(z.bossCrown){z.bossCrown.rotation.y+=dt*.6;}
    if(z.groundRing){z.groundRing.rotation.z-=dt*.9;z.groundRing.material.opacity=(d.boss?.7:.5)+.28*Math.abs(Math.sin(G.time*3+z.phase));}
    if(z.groundRing2){z.groundRing2.rotation.z+=dt*.7;z.groundRing2.material.opacity=.55+.3*Math.abs(Math.sin(G.time*2.4+z.phase));}
    if(z.shieldMax>0&&z.shield<z.shieldMax)z.shield=Math.min(z.shieldMax,z.shield+z.shieldRegen*dt);
    if(d.enrageAt&&!z.enraged&&z.hp/z.maxHp<d.enrageAt){
      z.enraged=true;ringFX(new THREE.Vector3(z.grp.position.x,.1,z.grp.position.z),3,0xff5b3b,.5);
      if(z.elite)toast('⚡ '+d.name+' 进入狂暴',1100);
    }

    // 远程怪：进入射程驻足蓄力，弹道锁定发射瞬间的角色位置（横移可躲）
    if(d.ranged && z.grp.position.z>=d.stopZ && !frozen){
      if(z.zSac)z.zSac.scale.setScalar(1+Math.sin(G.time*6+z.phase)*.12);
      if(!z.aiming){
        z.tgt=pickTarget(z);
        z.shotTimer-=dt;
        if(z.shotTimer<=0){z.aiming=true;z.aimT=d.aimT||1.15;showAimLine(z);}
      }else{
        z.aimT-=dt;
        if(z.aimT<=0){fireEnemyShot(z);z.aiming=false;z.shotTimer=d.shotCd*CFG.enemyFireGap;}
      }
    }else if(!frozen){
      // 近战/自爆怪推进到接触线后进入蓄力扑击，不再无脑扣血
      if(!z.attackState&&z.grp.position.z>=CFG.defenseZ){
        z.attackState=1;z.attackTimer=d.suicide?.5:.42;
        z.tgt=pickTarget(z);
        z.lockX=(G.players[z.tgt]||G.players[0]).turretX;
        ringFX(new THREE.Vector3(d.suicide?z.grp.position.x:z.lockX,.08,CFG.turretZ),
          d.suicide?d.blastRadius:1.9,d.suicide?0xff7a2a:0xff5b5b,.45);
      }
      if(!z.attackState){
        let spd=z.speed*tmod('speed')*(z.enraged?1.6:1);
        for(const a of auras){
          if(a===z)continue;
          const dx=a.grp.position.x-z.grp.position.x,dz=a.grp.position.z-z.grp.position.z;
          if(dx*dx+dz*dz<=36)spd*=a.auraSpeed;  // 光环半径 6
        }
        z.grp.position.z+=spd*dt;
        z.grp.position.y=Math.sin(G.time*7+z.phase)*.05;
      }
    }
    // 扑击蓄力期间锁定位置不追踪——角色横移即可闪避
    if(z.attackState&&!frozen){
      z.attackTimer-=dt;
      if(z.attackTimer<=0){
        if(d.suicide){
          z.dead=true;scene.remove(z.grp);bomberBlast(z.grp.position,d);
        }else{
          const tp=G.players[z.tgt]||G.players[0],tpx=tp?tp.turretX:0;
          if(Math.abs(tpx-z.lockX)<2.0){
            hurtPlayer(z.dmg,new THREE.Vector3(tpx,2.2,CFG.turretZ),'#ff6b6b',z.tgt);
          }else{
            numberFX(new THREE.Vector3(tpx,2.2,CFG.turretZ),'闪避','#8ff0a4');
          }
          spark(new THREE.Vector3(z.lockX,1,CFG.turretZ),0xff5b5b,6,1);
          z.dead=true;scene.remove(z.grp);updateHUD();
        }
        if(G.state!=='playing')return;   // 全员阵亡 → 防线失守，停止后续结算
      }
    }
    // 自爆核心脉动
    if(z.zCore)z.zCore.scale.setScalar(1+Math.sin(G.time*10+z.phase)*.22);
    // 精英：召唤与治疗光环
    if(d.summon&&!z.dead&&!frozen){
      z.summonTimer-=dt;
      if(z.summonTimer<=0){
        z.summonTimer=d.summonCd;
        for(let k=0;k<d.summonCount;k++){
          const s=makeZombie('spawn');
          s.grp.position.set(z.grp.position.x+(k-(d.summonCount-1)/2)*1.1,0,z.grp.position.z-1);
          scene.add(s.grp);G.zombies.push(s);
        }
        ringFX(new THREE.Vector3(z.grp.position.x,.1,z.grp.position.z),2.6,d.color,.5);
        SFX.summon();
      }
    }
    if(d.healPulse&&!z.dead&&!frozen){
      z.healTimer-=dt;
      if(z.healTimer<=0){
        z.healTimer=d.healCd;
        const r=d.healRadius||6;
        ringFX(new THREE.Vector3(z.grp.position.x,.1,z.grp.position.z),r,0x7ee0c0,.55);
        for(const o of G.zombies){
          if(o.dead||o===z||o.hp>=o.maxHp)continue;
          const dx=o.grp.position.x-z.grp.position.x,dz=o.grp.position.z-z.grp.position.z;
          if(dx*dx+dz*dz>r*r)continue;
          o.hp=Math.min(o.maxHp,o.hp+d.healAmt);
          o.hpFg.scale.x=o.hp/o.maxHp;o.hpFg.position.x=-(1-o.hp/o.maxHp)*.55;
          numberFX(new THREE.Vector3(o.grp.position.x,2.4,o.grp.position.z),'+'+d.healAmt,'#7ee0c0');
        }
      }
    }

    z.hpG.quaternion.copy(camera.quaternion);
  }
}

/* 远程攻击：瞄准预警线 / 吐酸弹 / 自爆 */
function showAimLine(z){
  const d=ZT[z.type],col=d.projColor||0xa6ff5c;
  const tp=G.players[z.tgt]||G.players[0];
  const from=new THREE.Vector3(z.grp.position.x,1.5,z.grp.position.z);
  const to=new THREE.Vector3(tp?tp.turretX:0,1.2,CFG.turretZ);
  const dir=tmpV.subVectors(to,from),len=dir.length();
  const m=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,len,6),
    new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.75,blending:THREE.AdditiveBlending}));
  m.position.copy(from).addScaledVector(dir,.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());
  scene.add(m);
  G.effects.push({type:'fade',mesh:m,life:d.aimT||1.15,max:d.aimT||1.15});
  if(d.aimT)SFX.charge();
}
/* 弹幕辨识度：不同怪物用不同弹丸形状 + 外发光核心，玩家一眼识别威胁类型 */
function projMesh(shape,sz,col){
  let geo;
  if(shape==='dart')geo=new THREE.ConeGeometry(sz*.85,sz*2.6,8);          // 狙击：尖锐长锥
  else if(shape==='crystal')geo=new THREE.OctahedronGeometry(sz*1.25);     // 冰系：棱晶
  else if(shape==='bolt')geo=new THREE.CylinderGeometry(sz*.55,sz*.55,sz*2.2,7); // 电磁：短柱
  else if(shape==='acid')geo=new THREE.IcosahedronGeometry(sz,0);          // 吐酸：多面酸球
  else geo=new THREE.SphereGeometry(sz,10,8);                              // 常规：圆球
  const grp=new THREE.Group();
  const core=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col}));
  const halo=new THREE.Mesh(geo.clone(),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.28,
    blending:THREE.AdditiveBlending,depthWrite:false}));
  halo.scale.setScalar(1.6);
  grp.add(halo);grp.add(core);
  grp.userData.core=core;
  return grp;
}
function projShapeOf(type){
  if(type==='sniper'||type==='elite9'||type==='boss5')return 'dart';
  if(type==='boss2'||type==='elite4')return 'crystal';
  if(type==='boss3')return 'bolt';
  if(type==='shooter'||type==='spitter')return 'acid';
  return 'sphere';
}
function fireEnemyShot(z){
  const d=ZT[z.type],col=d.projColor||0xa6ff5c,sz=d.projSize||.34;
  const shape=projShapeOf(z.type);
  const tp=G.players[z.tgt]||G.players[0];
  const from=new THREE.Vector3(z.grp.position.x,1.5,z.grp.position.z);
  // 锁定发射瞬间的角色位置——玩家横移即可躲避
  const to=new THREE.Vector3(tp?tp.turretX:0,1.2,CFG.turretZ);
  const base=new THREE.Vector3().subVectors(to,from).normalize();
  const burst=d.burst||1;
  for(let k=0;k<burst;k++){
    const dir=base.clone();
    if(burst>1){ // 扇形连射：左右微偏，仍然可横移躲避
      const ang=(k-(burst-1)/2)*.28;
      const ca=Math.cos(ang),sa=Math.sin(ang);
      const nx=dir.x*ca-dir.z*sa, nz=dir.x*sa+dir.z*ca;
      dir.set(nx,dir.y,nz);
    }
    const m=projMesh(shape,sz,col);
    m.position.copy(from);
    // 弹头朝向飞行方向，拖尾颜色跟随弹丸
    const up=shape==='dart'||shape==='bolt'?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1);
    m.quaternion.setFromUnitVectors(up,dir.clone().normalize());
    scene.add(m);
    G.enemyShots.push({id:++ESID,m,dir,speed:d.projSpeed,dmg:d.shotDmg*G.diff.dmgM*noviceGuard(),color:col,life:9,shape,tgt:z.tgt||0,size:sz});
  }
  // 按威胁类型区分发射音：狙击低沉、冰系清脆、常规电击
  if(shape==='dart')SFX.charge();else if(shape==='crystal')SFX.ice();else SFX.zap();
  spark(from,col,6,sz*1.4);
}
function updateEnemyShots(dt){
  for(let i=G.enemyShots.length-1;i>=0;i--){
    const s=G.enemyShots[i];
    s.m.position.addScaledVector(s.dir,s.speed*dt*(anyUltBuff()?0.5:1));s.life-=dt;
    if(s.m.userData.core)s.m.userData.core.rotation.z+=dt*7;  // 弹头自转，冰晶/酸球更醒目
    spark(s.m.position,s.color||0xa6ff5c,1,.4);
    // 只有命中被锁定角色的当前位置才扣血，横移可让弹道落空
    const tp=G.players[s.tgt]||G.players[0],tx=tp?tp.turretX:0;
    const dx=s.m.position.x-tx,dz=s.m.position.z-CFG.turretZ;
    if(dx*dx+dz*dz<1.35*1.35){
      hurtPlayer(s.dmg,s.m.position.clone(),'#'+(s.color||0xc8ff8a).toString(16).padStart(6,'0'),s.tgt);
      spark(s.m.position,s.color||0xa6ff5c,8,1);
      removeShot(s.m);G.enemyShots.splice(i,1);
      continue;
    }
    if(s.life<=0||Math.abs(s.m.position.x)>13||s.m.position.z>6){
      removeShot(s.m);G.enemyShots.splice(i,1);
    }
  }
}
function bomberBlast(pos,src){
  const d=src||ZT.bomber;                     // 传入具体类型：精英自爆者有独立的伤害/范围
  const hot=d.elite?0xff3b1f:0xff7a2a;
  ringFX(new THREE.Vector3(pos.x,.1,pos.z),d.blastRadius,hot,.5);
  sphereFX(new THREE.Vector3(pos.x,1,pos.z),d.blastRadius*.8,0xff9b42,.45);
  spark(new THREE.Vector3(pos.x,1,pos.z),hot,d.elite?26:14,d.elite?2.2:1.4);
  SFX.boom();addShake(d.elite?.9:.5);
  if(d.elite)toast('⚠ 熔火自爆 · 远离爆心',900);
  // 爆炸范围内所有在场角色各自结算，横移可脱离爆炸区
  const bd=Math.round(d.blastDmg*G.diff.dmgM*noviceGuard());
  areaHitPlayers(pos.x,pos.z,d.blastRadius,bd,'#ff9b42','闪避');
  updateHUD();
}

/* ============================================================
   8. BULLETS / TURRET / INPUT ACTIONS
   ============================================================ */
const muzzleWorld=new THREE.Vector3();
function fireBullet(from,target,dmg,speed=CFG.bulletSpeed,color=0xffd27a,tag='bullet',splash=0,pierce=0,owner){
  if(owner===undefined||owner===null)owner=G.cur;
  const dir=new THREE.Vector3().subVectors(target,from).normalize();
  const m=new THREE.Mesh(GEO.bullet,M.bullet.clone());m.material.color.setHex(color);m.position.copy(from);scene.add(m);
  G.bullets.push({id:++BLID,m,dir,dmg,speed,tag,splash,life:CFG.acquireRange/speed,pierce,hitSet:new Set(),owner});
  spark(from,color,2,.55);
}
function updateBullets(dt){
  for(let i=G.bullets.length-1;i>=0;i--){
    const b=G.bullets[i];b.m.position.addScaledVector(b.dir,b.speed*dt);b.life-=dt;
    let consumed=false;
    for(const z of G.zombies){
      if(z.dead||b.hitSet.has(z))continue;
      const dx=b.m.position.x-z.grp.position.x,dz=b.m.position.z-z.grp.position.z;
      if(dx*dx+dz*dz<.85*.85*z.grp.scale.x*z.grp.scale.x+.12){
        b.hitSet.add(z);
        if(b.tag==='drone'){z.marked=1.5;spark(b.m.position,0xc8b6ff,3,.6);}
        withCur(b.owner,()=>damageZombie(z,b.dmg,b.tag==='drone'?'#c8b6ff':'#ffd27a',b.tag,b.owner));
        spark(b.m.position,0xffc766,3,.6);
        // 溅射：对命中点周围僵尸造成部分伤害，尸潮中形成连锁倒地
        if(b.splash>0){
          const sr=b.splash;
          for(const o of G.zombies){
            if(o.dead||o===z)continue;
            const ox=b.m.position.x-o.grp.position.x,oz=b.m.position.z-o.grp.position.z;
            if(ox*ox+oz*oz<sr*sr)withCur(b.owner,()=>damageZombie(o,b.dmg*.45,'#ffcf8a',b.tag,b.owner));
          }
          ringFX(new THREE.Vector3(b.m.position.x,.15,b.m.position.z),sr,0xffc766,.22);
        }
        // 疾风大招：子弹可穿透多个目标
        if(b.pierce>0){b.pierce--;spark(b.m.position,0x9ad8ff,3,.7);continue;}
        consumed=true;break;
      }
    }
    if(consumed||b.life<=0||Math.abs(b.m.position.x)>12||b.m.position.z<-46){
      scene.remove(b.m);b.m.material.dispose();G.bullets.splice(i,1);
    }
  }
}
const keys={};
/* 每位玩家各自操控一座炮台；远程玩家的横移由房主按其上报的意图驱动 */
function updateTurret(dt){
  for(const p of G.players){
    if(p.eliminated||!p.turret)continue;
    withCur(p.idx,()=>updateTurretOne(p,dt));
  }
}
function updateTurretOne(p,dt){
  // 横移
  let dir=0;
  if(p.remote)dir=p.moveDir||0;
  else{ if(keys['a']||keys['arrowleft'])dir-=1; if(keys['d']||keys['arrowright'])dir+=1; }
  if(dir){
    const spd=curHero().moveSpeed*(Number.isFinite(G.tal&&G.tal.speed)?G.tal.speed:1)*(G.ultBuff?1.5:1);
    const nx=G.turretX+dir*spd*dt;
    if(Number.isFinite(nx))G.turretX=Math.max(-CFG.moveRange,Math.min(CFG.moveRange,nx));
    G.movedAt=G.time;
  }

  // 炮台跟随横移 + 平滑朝向
  const T=p.turret;
  T.root.position.x=G.turretX;
  const origin=new THREE.Vector3(G.turretX,0,CFG.turretZ);
  let target=null;
  if(G.focus){
    // 集火：优先锁定标记点附近的僵尸
    target=nearestZombie(G.focus.point,14,z=>{
      const dx=z.grp.position.x-G.focus.x,dz=z.grp.position.z-G.focus.z;return dx*dx+dz*dz<7*7;
    });
  }
  if(!target)target=nearestZombie(origin,CFG.acquireRange);

  if(target){
    const dx=target.grp.position.x-G.turretX,dz=target.grp.position.z-CFG.turretZ;
    const want=Math.atan2(-dx,-dz);let diff=want-T.head.rotation.y;
    while(diff>Math.PI)diff-=Math.PI*2;while(diff<-Math.PI)diff+=Math.PI*2;
    T.head.rotation.y+=diff*Math.min(1,dt*10);
    G.fireTimer-=dt;
    if(G.fireTimer<=0){
      G.fireTimer=(G.ultBuff?G.fireInt/3.6:G.fireInt)/tmod('rate');
      T.barrelTip.getWorldPosition(muzzleWorld);
      const aim=new THREE.Vector3(target.grp.position.x,1.1*target.grp.scale.x,target.grp.position.z);
      const dmg=G.dmg*(G.ultBuff?2.4:1)*(G.focus&&target?1.35:1);
      fireBullet(muzzleWorld,aim,dmg,CFG.bulletSpeed,0xffd27a,'bullet',CFG.bulletSplash,G.ultBuff?4:0,p.idx);
      SFX.shoot();addShake(.03);
    }
  }
  if(G.focus){G.focus.timer-=dt;if(G.focus.timer<=0)clearFocus();}
  if(G.focusCd>0)G.focusCd=Math.max(0,G.focusCd-dt);
}

/* 集火标记 */
function setFocus(p){
  if(G.focusCd>0){toast('集火冷却中');return;}
  clearFocus();
  const m=new THREE.Mesh(new THREE.RingGeometry(1.5,1.9,32),
    new THREE.MeshBasicMaterial({color:0x4fc3ff,side:THREE.DoubleSide,transparent:true,opacity:.9,blending:THREE.AdditiveBlending}));
  m.rotation.x=-Math.PI/2;m.position.set(p.x,.14,p.z);scene.add(m);
  G.focus={point:p.clone(),mesh:m,timer:3.2};
  G.focusCd=7;
  SFX.mark();ringFX(new THREE.Vector3(p.x,.1,p.z),2.5,0x4fc3ff,.4);
  const hint=document.getElementById('focusHint');hint.style.opacity='1';
  clearTimeout(setFocus._t);setFocus._t=setTimeout(()=>hint.style.opacity='0',1400);
}
function clearFocus(){
  if(G.focus){scene.remove(G.focus.mesh);G.focus.mesh.geometry.dispose();G.focus.mesh.material.dispose();G.focus=null;}
}

/* ============================================================
   大招：按击杀数蓄力，满后主动释放；单局最多 2 次
   ============================================================ */
/* 统一受击入口：角色减伤 + 纳米护盾先抵伤
   pi = 受伤的玩家序号；缺省为当前上下文 */
function hurtPlayer(raw,pos,color,pi){
  if(pi===undefined||pi===null)pi=G.cur;
  return withCur(pi,()=>{
  const dmg=Math.max(0,Math.round(raw*(1-(G.tal?G.tal.dr:0))));
  let left=dmg,used=0;
  if(G.shield>0&&left>0){
    used=Math.min(G.shield,left);G.shield-=used;left-=used;
    numberFX(new THREE.Vector3(G.turretX,2.9,CFG.turretZ),'护盾 -'+used,'#7fdcff');
    if(G.shield<=0&&G.tal&&G.tal.shieldBreakHeal){
      G.hp=Math.min(G.maxHp,G.hp+G.tal.shieldBreakHeal);
      numberFX(new THREE.Vector3(G.turretX,3.3,CFG.turretZ),'+'+G.tal.shieldBreakHeal,'#7ee081');
    }
  }
  if(left>0)G.hp=Math.max(0,G.hp-left);
  SFX.hurt();addShake(.45);
  numberFX(pos,'-'+dmg,color||'#ff6b6b');
  if(G.hp<=0&&!G.eliminated){G.eliminated=true;onPlayerDown(G.cur);}
  updateHUD();return dmg;
  });
}
/* 玩家倒地：个人阵亡退出战斗，其余玩家继续防守；全员阵亡才判定防线失守 */
function onPlayerDown(idx){
  const p=G.players[idx];if(!p)return;
  toast(`💀 ${p.name||'队友'} 已阵亡`,1600);
  if(p.turret&&p.turret.root)p.turret.root.visible=false;
  const alive=G.players.filter(q=>!q.eliminated);
  if(!alive.length&&G.state==='playing')endGame(false);
}
function addRage(v){
  if(G.ultUsed>=CFG.ultMaxUses||G.rage>=G.rageMax)return;
  const was=G.rage;G.rage=Math.min(G.rageMax,G.rage+v);
  if(was<G.rageMax&&G.rage>=G.rageMax){toast('✦ 大招蓄力已满 · 按 R 释放',1100);SFX.level();}
  updateHUD();
}
/* 重炮堡垒：全屏轨道炮轰击 + 清除敌方弹幕 */
function ultFortress(){
  toast('🌠 天罚 · 轨道炮覆盖',1600);
  SFX.ult();addShake(1.2);
  for(const s of G.enemyShots){
    spark(s.m.position,s.color||0xa6ff5c,5,.9);
    removeShot(s.m);
  }
  G.enemyShots.length=0;
  const dmg=620*tmod('explosion');
  for(const z of [...G.zombies]){
    if(z.dead)continue;
    const p=z.grp.position;
    beamFX(new THREE.Vector3(p.x,30,p.z-4),new THREE.Vector3(p.x,.5,p.z),0xfff0a8);
    ringFX(new THREE.Vector3(p.x,.1,p.z),3.2,0xffd166,.5);
    damageZombie(z,dmg,'#ffe08a','explosion');
    // 大招波及全场，Boss 也吃满伤害；幸存者被震退
    if(!z.dead)z.grp.position.z-=5;
  }
  sphereFX(new THREE.Vector3(G.turretX,2,CFG.turretZ),8,0xffd166,.7);
  ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),14,0xffb35c,.8);
}
/* 疾风游骑兵：8 秒狂暴弹幕，子弹穿透且敌方弹道减速 */
function ultRanger(){
  toast('⚡ 疾风 · 无限弹幕',1600);
  SFX.ult();addShake(.35);
  G.ultBuff={until:G.time+8};
  if(G.ultAura){
    G.ultAura.visible=true;
    G.ultAura.material.color.setHex(curHero().skins[G.skin].accent);
  }
  ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),6,0x4fc3ff,.6);
}
/* 任一玩家的大招生效中（敌方弹道减速为全队共享buff） */
function anyUltBuff(){for(const p of G.players)if(p.ultBuff&&G.time<p.ultBuff.until)return true;return false;}
function updateUltBuff(dt){
  for(const p of G.players){
    if(!p.ultBuff)continue;
    withCur(p.idx,()=>{
      if(G.ultAura){
        G.ultAura.position.x=G.turretX;
        G.ultAura.rotation.z+=dt*2.2;
        G.ultAura.material.opacity=.55+.3*Math.abs(Math.sin(G.time*5));
      }
      if(G.time>=G.ultBuff.until){
        G.ultBuff=null;
        if(G.ultAura)G.ultAura.visible=false;
      }
    });
  }
}
function castUltimate(){
  if(G.state!=='playing')return;
  if(G.ultUsed>=CFG.ultMaxUses){toast(`本局大招已用尽（${CFG.ultMaxUses}/${CFG.ultMaxUses}）`);return;}
  if(G.rage<G.rageMax){toast('蓄力未满 · 继续击杀积累');return;}
  G.ultUsed++;G.rage=0;
  // 大招表现期：先完整播放特效与结算，再弹升级三选一（堡垒轨道炮表现更久）
  G.ultShowUntil=G.time+(G.hero==='fortress'?1.8:1.2);
  if(G.hero==='fortress')ultFortress();else ultRanger();
  updateHUD();
}

/* 鼠标点击：集火标记 */
const raycaster=new THREE.Raycaster(),mouse=new THREE.Vector2(),groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
renderer.domElement.addEventListener('pointerdown',e=>{
  if(G.state!=='playing')return;
  const r=renderer.domElement.getBoundingClientRect();
  mouse.x=((e.clientX-r.left)/r.width)*2-1;
  mouse.y=-((e.clientY-r.top)/r.height)*2+1;
  raycaster.setFromCamera(mouse,camera);
  const p=new THREE.Vector3();
  if(raycaster.ray.intersectPlane(groundPlane,p)&&Math.abs(p.x)<=10&&p.z>=-44&&p.z<=4){
    if(NET.role==='guest')netCmd({type:'focus',x:p.x,z:p.z});
    else setFocus(p);
  }
});
/* 横移输入：物理键位 e.code 优先，规避中文输入法 / 大小写 / 键盘布局导致 e.key 异常（如 Process） */
function readMoveKey(e){
  const k=(e.key||'').toLowerCase();
  if(e.code==='KeyA'||e.code==='ArrowLeft'||k==='a'||k==='arrowleft')return 'a';
  if(e.code==='KeyD'||e.code==='ArrowRight'||k==='d'||k==='arrowright')return 'd';
  return null;
}
addEventListener('keydown',e=>{
  const mv=readMoveKey(e);
  if(mv)keys[mv]=true;                       // 物理键位写入恒定的 a / d
  if(e.code==='ArrowLeft'||e.code==='ArrowRight')e.preventDefault();  // 阻止方向键滚动页面
  keys[(e.key||'').toLowerCase()]=true;      // 兼容其它按键
});
addEventListener('keyup',e=>{
  const mv=readMoveKey(e);
  if(mv)keys[mv]=false;
  keys[(e.key||'').toLowerCase()]=false;
});
addEventListener('blur',()=>{keys.a=false;keys.d=false;});  // 失焦时清空，避免按键"卡住"

/* ============================================================
   9. SKILLS
   ============================================================ */
function initSkill(id){G.skills[id]=(G.skills[id]||0)+1;G.cd[id]=0;if(id==='drone')syncDrones();refreshLinks();renderSkillBar();}
/* 检测新达成的技能组合并提示 */
function refreshLinks(){
  const active=SYNERGIES.filter(synergyActive).map(s=>s.id);
  const fresh=active.filter(id=>!G.links.includes(id));
  G.links=active;
  fresh.forEach(id=>{
    const s=SYNERGIES.find(x=>x.id===id);
    toast(`⚡ 联动激活 · ${s.name}`,1500);SFX.link();screenFlash('rgba(255,155,208,.13)');
  });
  renderSkillBar._key=null;renderSkillBar._lkey=null;
}
function syncDrones(){
  const want=skillLevel('drone')+(shapeOn('drone','f')?2:0);
  const dfx=fxOf('drone',skillLevel('drone'));
  while(G.drones.length<want){
    const m=new THREE.Group();
    const body=new THREE.Mesh(new THREE.OctahedronGeometry(.42*dfx.scale),
      new THREE.MeshStandardMaterial({color:dfx.color,emissive:dfx.color,metalness:.6,roughness:.35}));m.add(body);
    const rot=new THREE.Mesh(new THREE.TorusGeometry(.6*dfx.scale,.05,6,16),new THREE.MeshBasicMaterial({color:dfx.halo}));
    rot.rotation.x=Math.PI/2;m.add(rot);scene.add(m);G.drones.push({m,timer:Math.random()*.4});
  }
  while(G.drones.length>want){const d=G.drones.pop();scene.remove(d.m);}
}
function skillCD(id){
  const hm=curHero().skillCd*tmod('cd')*(G.tal?G.tal.cd:1)*
    ((id==='heal'&&shapeOn('heal','u'))?.7:1);
  switch(id){
    case 'explosion':return Math.max(2,6-(skillLevel('explosion')-1)*.6)*hm;
    case 'ice':return Math.max(3,9-(skillLevel('ice')-1)*.8)*hm;
    case 'electric':return Math.max(2,7-(skillLevel('electric')-1)*.7)*hm;
    case 'fire':return Math.max(3,10-(skillLevel('fire')-1)*.8)*hm;
    case 'laser':return Math.max(3.5,8-(skillLevel('laser')-1)*.7)*hm;
    case 'shockwave':return Math.max(4,10-(skillLevel('shockwave')-1)*.9)*hm;
    case 'magnet':return Math.max(5,13-(skillLevel('magnet')-1)*1)*hm;
    case 'heal':return Math.max(9,16-(skillLevel('heal')-1)*1)*hm;
    default:return 99;
  }
}
/* 形态辅助：分散目标（多重弹头）与延迟事件（双环冲击） */
function spreadTargets(p,n){
  const alive=G.zombies.filter(z=>!z.dead);
  const near=(x,z,skip)=>{
    let best=null,bd=1e9;
    for(const zz of alive){
      if(skip.some(s=>s.distanceToSquared(zz.grp.position)<9))continue;
      const d=(zz.grp.position.x-x)**2+(zz.grp.position.z-z)**2;
      if(d<bd){bd=d;best=zz;}
    }
    return best?new THREE.Vector3(best.grp.position.x,.6,best.grp.position.z):new THREE.Vector3(x,.6,z);
  };
  const out=[p.clone()];
  for(let k=1;k<n;k++){
    const side=k%2?1:-1,step=Math.ceil(k/2)*5;
    out.push(near(Math.max(-7,Math.min(7,p.x+side*step)),Math.max(-38,Math.min(-4,p.z+(k%2?3:-3))),out));
  }
  return out;
}
function delayFX(t,fn){
  const m=new THREE.Object3D();scene.add(m);
  G.effects.push({type:'delay',mesh:m,life:t,max:t,onEnd:fn});
}
function castSkill(id,manual=false){
  const lv=skillLevel(id);
  const fx=fxOf(id,lv);   // 等级视觉分级（纯表现，不改数值）
  if(!lv||SKILLS[id].passive)return false;
  if(G.cd[id]>0&&!manual)return false;
  if(manual&&G.cd[id]>0){toast('技能冷却中');return false;}
  const owner=G.cur;   // 施法者：延迟结算与持续区域都归属此人

  // 纳米修复：即时生效，无需目标
  if(id==='heal'){
    if(G.hp>=G.maxHp&&(!G.tal||!G.tal.shieldRate||G.shield>0)&&!manual)return false;
    G.cd[id]=skillCD(id);G.skillFlash[id]=G.time;
    const amount=Math.round((18+(lv-1)*10)*skillPow('heal')),inc=6+(lv-1)*4;
    G.maxHp+=inc;G.hp=Math.min(G.maxHp,G.hp+amount);
    ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),3*fx.scale,fx.color,.5);
    if(fx.rings>=1)ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),3.6,fx.halo,.42);
    numberFX(new THREE.Vector3(G.turretX,2.6,CFG.turretZ),'+'+amount,'#7ee081');
    if(G.tal&&G.tal.shieldRate){
      const sh=Math.round(amount*G.tal.shieldRate);
      G.shield=Math.min(G.maxHp,G.shield+sh);
      numberFX(new THREE.Vector3(G.turretX,3.2,CFG.turretZ),'护盾 +'+sh,'#7fdcff');
      ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),4*fx.scale,fx.halo,.45);SFX.shield();
    }
    SFX.heal();updateHUD();renderSkillBar();return true;
  }

  const p=densestPoint();if(!p)return false;
  G.cd[id]=skillCD(id);G.skillFlash[id]=G.time;

  if(id==='explosion'){
    const targets=spreadTargets(p,shapeOn('explosion','f')?3:1);
    const pow=skillPow('explosion');
    targets.forEach((to,k)=>{
      const from=new THREE.Vector3(G.turretX+(k-1)*.6,2.5,CFG.turretZ);
      const m=new THREE.Mesh(new THREE.SphereGeometry(.35,10,10),new THREE.MeshBasicMaterial({color:fxTint(fx)}));
      m.position.copy(from);scene.add(m);const dur=.38;
      G.effects.push({type:'proj',mesh:m,life:dur,max:dur,from:from.clone(),to:to.clone(),onEnd:()=>withCur(owner,()=>{
        scene.remove(m);m.geometry.dispose();m.material.dispose();
        const r=(3+(lv-1)*.5)*Math.sqrt(tmod('explosion'))*skillArea('explosion')*(shapeOn('explosion','u')?1.6:1);
        const dmg=Math.round((80+(lv-1)*40)*pow);
        ringFX(new THREE.Vector3(to.x,.1,to.z),r,fx.color,.5);
        ringFX(new THREE.Vector3(to.x,.1,to.z),r*.55,fx.halo,.32);
        if(fx.rings>=1)ringFX(new THREE.Vector3(to.x,.1,to.z),r*1.22,fx.halo,.4);
        if(fx.rings>=2)ringFX(new THREE.Vector3(to.x,.1,to.z),r*.34,0xffffff,.3);
        sphereFX(new THREE.Vector3(to.x,1,to.z),r,fx.color,.45);
        impactFX(new THREE.Vector3(to.x,.2,to.z),fx.color,1.4*fx.scale);
        spark(new THREE.Vector3(to.x,1,to.z),fx.color,Math.round(16*fx.parts),1.4*fx.scale);SFX.boom();addShake(.34);
        screenFlash('rgba(255,150,80,.16)');
        for(const z of [...G.zombies]){
          if(z.dead)continue;const dx=z.grp.position.x-to.x,dz=z.grp.position.z-to.z;
          if(dx*dx+dz*dz<=r*r)damageZombie(z,dmg,'#ff9b42','explosion',owner);
        }
        // 湮灭核心：爆点残留燃烧区
        if(shapeOn('explosion','u')){
          const em=new THREE.Mesh(new THREE.CircleGeometry(r*.8,28),
            new THREE.MeshBasicMaterial({color:0xff5a2a,transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false}));
          em.rotation.x=-Math.PI/2;em.position.set(to.x,.09,to.z);scene.add(em);
          G.zones.push({m:em,center:new THREE.Vector3(to.x,0,to.z),r:r*.8,dps:dmg*.12,life:2,max:2,tick:0,owner});
        }
      })});
    });
  }else if(id==='ice'){
    const r=(4+(lv-1)*.5)*Math.sqrt(tmod('ice'))*skillArea('ice')*(shapeOn('ice','f')?1.5:1);
    const durF=(1.5+(lv-1)*.3)*tmod('ice')*skillPow('ice');
    sphereFX(new THREE.Vector3(p.x,1,p.z),r,fx.color,.55);
    ringFX(new THREE.Vector3(p.x,.1,p.z),r,fx.halo,.55);
    ringFX(new THREE.Vector3(p.x,.1,p.z),r*.6,fx.color,.4);
    if(fx.rings>=1)ringFX(new THREE.Vector3(p.x,.1,p.z),r*1.18,fx.halo,.42);
    if(fx.rings>=2)ringFX(new THREE.Vector3(p.x,.1,p.z),r*.35,0xffffff,.34);
    impactFX(new THREE.Vector3(p.x,.2,p.z),fx.halo,1.5*fx.scale);
    spark(new THREE.Vector3(p.x,1.2,p.z),fx.halo,Math.round(20*fx.parts),1.5*fx.scale);SFX.ice();addShake(.18);
    screenFlash('rgba(150,220,255,.14)');
    for(const z of G.zombies){
      if(z.dead)continue;const dx=z.grp.position.x-p.x,dz=z.grp.position.z-p.z;
      if(dx*dx+dz*dz<=r*r){z.frozen=Math.max(z.frozen,durF*ctrlResist(z));
        spark(new THREE.Vector3(z.grp.position.x,1.4,z.grp.position.z),0xdff6ff,3,.8);}
    }
  }else if(id==='electric'){
    const count=Math.round((3+(lv-1))*skillArea('electric')),dmg=Math.round((60+(lv-1)*30)*skillPow('electric'));
    const from=new THREE.Vector3(G.turretX,2.2,CFG.turretZ);
    const baseAng=Math.atan2(p.z-CFG.turretZ,p.x-G.turretX);
    const beams=shapeOn('electric','f')?3:1;
    for(let k=0;k<beams;k++){
      const ang=baseAng+(k-(beams-1)/2)*.24;
      const dir=new THREE.Vector3(Math.cos(ang),0,Math.sin(ang));
      const hits=[];
      for(const z of G.zombies){
        if(z.dead)continue;
        const rel=new THREE.Vector3().subVectors(z.grp.position,new THREE.Vector3(G.turretX,0,CFG.turretZ));
        const along=rel.dot(dir);if(along<=0||along>40)continue;
        const perp=Math.abs(rel.x*dir.z-rel.z*dir.x);if(perp<2.2)hits.push({z,along});
      }
      hits.sort((a,b)=>a.along-b.along);const chosen=hits.slice(0,count);
      const end=chosen.length?new THREE.Vector3(chosen[chosen.length-1].z.grp.position.x,1.4,chosen[chosen.length-1].z.grp.position.z)
        :new THREE.Vector3(from.x+dir.x*30,1.4,from.z+dir.z*30);
      beamFX(from,end,fx.color);spark(end,fx.halo,Math.round(5*fx.parts),.9*fx.scale);
      if(fx.rings>=1)ringFX(new THREE.Vector3(end.x,.1,end.z),1.2,fx.halo,.3);SFX.zap();addShake(.12);
      for(const h of chosen){
        damageZombie(h.z,dmg,'#9ad8ff','electric');h.z.frozen=Math.max(h.z.frozen,.25*ctrlResist(h.z));
        spark(new THREE.Vector3(h.z.grp.position.x,1.2,h.z.grp.position.z),fx.color,Math.round(3*fx.parts),.8);
        // 雷链过载：命中后跳跃至附近目标
        if(shapeOn('electric','u')&&!h.z.dead){
          let jumped=0;
          for(const o of G.zombies){
            if(jumped>=2)break;
            if(o.dead||o===h.z)continue;
            const dx=o.grp.position.x-h.z.grp.position.x,dz=o.grp.position.z-h.z.grp.position.z;
            if(dx*dx+dz*dz>36)continue;
            beamFX(new THREE.Vector3(h.z.grp.position.x,1.4,h.z.grp.position.z),
                   new THREE.Vector3(o.grp.position.x,1.4,o.grp.position.z),0xbfefff);
            damageZombie(o,Math.round(dmg*.6),'#9ad8ff','electric');jumped++;
          }
        }
      }
    }
  }else if(id==='chain'){
    // 闪电链：在多个随机怪物间依次弹跳，每跳都造成伤害、逐跳衰减但总伤害不变
    const pow=skillPow('chain')*tmod('chain');
    const jumps=Math.round((3+(lv-1)+ (shapeOn('chain','f')?2:0))*skillArea('chain'));
    const radius=(7*(shapeOn('chain','b')?1.5:1));
    const baseDmg=Math.round((52+(lv-1)*26)*pow*(shapeOn('chain','b2')?1.45:1));
    const alive=[...G.zombies].filter(z=>!z.dead);
    // 首目标随机（原为距炮口最近），保证有怪即可起手
    const start=alive.length?alive[Math.floor(Math.random()*alive.length)]:null;
    if(start){
      const chainColor=fx.color,seen=new Set(),seenB=new Set();
      const muzzle=new THREE.Vector3(G.turretX,2.2,CFG.turretZ);
      sphereFX(muzzle,.9,chainColor,.3);
      const s={k:0,jumps,radius,baseDmg,seen,seenB,color:chainColor,fx,owner,
        u:shapeOn('chain','u'),b2:shapeOn('chain','b2')};
      // 首跳立即结算：炮口→首目标主弧 + 命中特效 + 伤害（k=0，伤害=baseDmg）
      seen.add(start.id);
      const pos0=chainHitZombie(start,muzzle,s);
      SFX.zap();addShake(.28);screenFlash('rgba(134,240,255,.22)');
      // 后续跳入 G.chainQ，按 CFG.chainGap 逐跳结算，便于看清每一次跳跃特效；
      // 伤害公式与跳数不变 → 总伤害不变
      if(1<jumps){
        const nx=pickChainNext(radius,s.b2,seen,seenB,pos0);
        if(nx){seenB.add(nx.id);
          G.chainQ.push({delay:CFG.chainGap,k:1,jumps,radius,baseDmg,
            from:pos0.clone(),target:nx,seen,seenB,color:chainColor,fx,owner,u:s.u,b2:s.b2});}
      }
    }
  }else if(id==='fire'){
    const r=(3+(lv-1)*.4)*Math.sqrt(tmod('fire'))*skillArea('fire')*(shapeOn('fire','f')?1.5:1);
    const dps=(20+(lv-1)*10)*skillPow('fire'),dur=3+(lv-1)*.5;
    const center=new THREE.Vector3(p.x,0,p.z);
    const z=new THREE.Mesh(new THREE.CircleGeometry(r,28),
      new THREE.MeshBasicMaterial({color:fx.color,transparent:true,opacity:.36,side:THREE.DoubleSide,depthWrite:false}));
    z.rotation.x=-Math.PI/2;z.position.set(center.x,.08,center.z);scene.add(z);
    G.zones.push({m:z,center,r,dps,life:dur,max:dur,tick:0,ember:shapeOn('fire','u'),owner});
    sphereFX(new THREE.Vector3(center.x,.6,center.z),r*.8,fx.color,.4);
    ringFX(new THREE.Vector3(center.x,.1,center.z),r,fx.halo,.42);
    if(fx.rings>=1)ringFX(new THREE.Vector3(center.x,.1,center.z),r*1.16,fx.halo,.4);
    spark(new THREE.Vector3(center.x,.6,center.z),fx.color,Math.round(14*fx.parts),1.3*fx.scale);SFX.fire();screenFlash('rgba(255,110,50,.13)');
  }else if(id==='laser'){
    // 锁定最前方僵尸方向，持续照射（在 updateSkills 里逐帧结算）
    const front=[...G.zombies].filter(z=>!z.dead).sort((a,b)=>b.grp.position.z-a.grp.position.z)[0];
    const baseAng=Math.atan2((front?front.grp.position.z:p.z)-CFG.turretZ,(front?front.grp.position.x:p.x)-G.turretX);
    const from=new THREE.Vector3(G.turretX,1.6,CFG.turretZ);
    const len=40*skillArea('laser'),beams=shapeOn('laser','f')?3:1;
    const life=shapeOn('laser','u')?2.6:1.6;
    const dps=(45+(lv-1)*22)*skillPow('laser')*(shapeOn('laser','u')?1.8:1);
    for(let k=0;k<beams;k++){
      const ang=baseAng+(k-(beams-1)/2)*.18;
      const dir=new THREE.Vector3(Math.cos(ang),0,Math.sin(ang));
      const beam=new THREE.Mesh(new THREE.CylinderGeometry(.22*fx.scale,.22*fx.scale,len,10),
        new THREE.MeshBasicMaterial({color:fx.color,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));
      beam.position.copy(from).addScaledVector(dir,len/2);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());
      // 外层柔光套壳，随主光束一起运动
      const glow=new THREE.Mesh(new THREE.CylinderGeometry(.55*fx.scale,.55*fx.scale,len,10),
        new THREE.MeshBasicMaterial({color:fx.halo,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false}));
      beam.add(glow);
      scene.add(beam);
      G.lasers.push({m:beam,from:from.clone(),dir,life,dps,tick:0,owner});
    }
    SFX.zap();addShake(.2);screenFlash('rgba(255,90,140,.14)');
  }else if(id==='shockwave'){
    const r=(5+(lv-1)*.8)*Math.sqrt(tmod('shockwave'))*skillArea('shockwave')*(shapeOn('shockwave','u')?1.6:1);
    const dmg=Math.round((30+(lv-1)*18)*skillPow('shockwave'));
    const push=shapeOn('shockwave','u')?2:1;
    const blast=scale=>withCur(owner,()=>{
      const rr=r*scale;
      ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),rr,fx.color,.55);
      sphereFX(new THREE.Vector3(G.turretX,1,CFG.turretZ),rr*.7,fx.halo,.4);
      if(fx.rings>=1)ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),rr*1.14,fx.halo,.46);
      SFX.boom();addShake(.3);
      for(const z of G.zombies){
        if(z.dead)continue;
        const dx=z.grp.position.x-G.turretX,dz=z.grp.position.z-CFG.turretZ,dist=Math.hypot(dx,dz);
        if(dist<=rr){
          damageZombie(z,Math.round(dmg*scale),'#ffd166','shockwave',owner);
          // 联动「冲击冰封」：冲击波附带冰冻
          if(!z.dead&&synergyActive(SYNERGIES[5])){
            z.frozen=Math.max(z.frozen,1*ctrlResist(z));
            numberFX(new THREE.Vector3(z.grp.position.x,2.8,z.grp.position.z),'联动·冲击冰封','#ff9bd0');
          }
          if(!z.dead&&!ZT[z.type].ranged){ // 推开（远程型原地驻守不被推）
            z.grp.position.z-=2.5*push*(1-dist/rr);
            z.grp.position.x+=dx/(dist||1)*1.2*push;
          }
        }
      }
    });
    blast(1);
    if(shapeOn('shockwave','f'))delayFX(.25,()=>blast(.8));
  }else if(id==='magnet'){
    const duration=3+(lv-1)*.6,dps=(18+(lv-1)*10)*skillPow('magnet');
    const center=new THREE.Vector3(p.x,0,p.z);
    const core=new THREE.Mesh(new THREE.SphereGeometry(.5,12,10),
      new THREE.MeshBasicMaterial({color:fx.color,transparent:true,opacity:.85,blending:THREE.AdditiveBlending}));
    core.position.set(center.x,1.2,center.z);scene.add(core);
    const ring=new THREE.Mesh(new THREE.RingGeometry(1,1.2,28),
      new THREE.MeshBasicMaterial({color:fx.halo,side:THREE.DoubleSide,transparent:true,opacity:.7,blending:THREE.AdditiveBlending}));
    ring.rotation.x=-Math.PI/2;ring.position.set(center.x,.1,center.z);scene.add(ring);
    G.magnets.push({core,ring,center,radius:7*Math.sqrt(tmod('magnet'))*skillArea('magnet')*(shapeOn('magnet','f')?1.5:1),
      life:duration,dps,tick:0,owner,implode:shapeOn('magnet','u')?Math.round(150*skillPow('magnet')):0});
    SFX.ice();
  }
  renderSkillBar();return true;
}
/* 闪电链单跳结算：弧线（上一落点→目标）+ 命中特效 + 伤害（k 从 0 起，总伤害不变），返回落点 */
function chainHitZombie(t,prevPos,s){
  const pos=new THREE.Vector3(t.grp.position.x,1.4,t.grp.position.z);
  zigzagFX(prevPos,pos,s.color,s.fx.seg,.6*s.fx.scale);zigzagFX(prevPos,pos,0xffffff,s.fx.seg,.28);
  // 命中：上升光柱 + 双层扩散环 + 明亮迸射，落点一眼可见
  impactFX(pos,s.color,1.05);
  ringFX(new THREE.Vector3(pos.x,.1,pos.z),1.5,s.color,.34);
  spark(pos,s.color,Math.round(10*s.fx.parts),1.2*s.fx.scale);spark(pos,0xffffff,Math.round(5*s.fx.parts),.8);
  if(s.fx.rings>=1)ringFX(new THREE.Vector3(pos.x,.1,pos.z),1.9,s.fx.halo,.3);
  sphereFX(pos,1.1,s.color,.28);
  const k=s.k;
  const dmg=Math.round(s.baseDmg*Math.pow(.82,k));
  const superC=synergyActive(SYNERGIES[6])&&t.frozen>0;
  damageZombie(t,Math.round(dmg*(superC?1.6:1)),'#7ce8ff','chain',s.owner);
  if(!t.dead&&(s.u||superC))t.frozen=Math.max(t.frozen,(s.u?.3:.4)*ctrlResist(t));
  // 终极A「雷暴链」：命中溅射周围
  if(s.u){
    for(const o of G.zombies){
      if(o.dead||o===t||s.seen.has(o.id))continue;
      const dx=o.grp.position.x-t.grp.position.x,dz=o.grp.position.z-t.grp.position.z;
      if(dx*dx+dz*dz<=9)damageZombie(o,Math.round(dmg*.35),'#7ce8ff','chain',s.owner);
    }
  }
  return pos;
}
/* 下一跳目标：未命中目标中随机取一个；优先半径内，不足则全场兜底（保证跳满、维持总伤害） */
function pickChainNext(radius,b2,seen,seenB,fromPos){
  const cand=[...G.zombies].filter(z=>!z.dead&&(b2?!seenB.has(z.id):!seen.has(z.id)));
  let near=cand.filter(z=>{const dx=z.grp.position.x-fromPos.x,dz=z.grp.position.z-fromPos.z;return dx*dx+dz*dz<=radius*radius;});
  if(!near.length)near=cand;
  return near.length?near[Math.floor(Math.random()*near.length)]:null;
}
/* 闪电链逐跳结算：每 CFG.chainGap 秒跳一次，每跳独立结算伤害与特效（总伤害不变）。
   目标死亡时随机替换为未命中目标，尽量跳满；场上无怪则剩余跳作废。 */
function updateChainQ(dt){
  for(let i=G.chainQ.length-1;i>=0;i--){
    const s=G.chainQ[i];s.delay-=dt;
    if(s.delay>0)continue;
    G.chainQ.splice(i,1);
    let t=s.target&&!s.target.dead?s.target:null;
    if(!t){
      const rc=[...G.zombies].filter(z=>!z.dead&&!s.seen.has(z.id));
      if(rc.length)t=rc[Math.floor(Math.random()*rc.length)];
    }
    if(!t)continue;
    s.seen.add(t.id);
    const pos=chainHitZombie(t,s.from,s);
    // 排下一跳
    if(s.k+1<s.jumps){
      const nx=pickChainNext(s.radius,s.b2,s.seen,s.seenB,pos);
      if(nx){s.seenB.add(nx.id);
        G.chainQ.push({delay:CFG.chainGap,k:s.k+1,jumps:s.jumps,radius:s.radius,baseDmg:s.baseDmg,
          from:pos.clone(),target:nx,seen:s.seen,seenB:s.seenB,color:s.color,fx:s.fx,owner:s.owner,u:s.u,b2:s.b2});}
    }
  }
}
function updateSkills(dt){
  // 每位玩家各自的技能冷却、自动释放与无人机
  for(const p of G.players){
    if(p.eliminated)continue;
    withCur(p.idx,()=>{
      for(const id of SKILL_IDS){
        if(G.cd[id]>0)G.cd[id]=Math.max(0,G.cd[id]-dt);
        if(skillLevel(id)>0&&!SKILLS[id].passive&&G.cd[id]<=0)castSkill(id,false);
      }
      if(skillLevel('drone')>0){
        const n=G.drones.length;
        G.drones.forEach((d,i)=>{
          const a=G.time*1.35+i*Math.PI*2/n;
          d.m.position.set(G.turretX+Math.cos(a)*3.2,3.1+Math.sin(G.time*3+i)*.22,CFG.turretZ+Math.sin(a)*3.2);
          d.m.rotation.y+=dt*3;d.timer-=dt;
          if(d.timer<=0){
            const over=shapeOn('drone','u');
            d.timer=Math.max(.10,(.55-(skillLevel('drone')-1)*.07)/(over?2:1));
            const t=nearestZombie(d.m.position,34);
            if(t)fireBullet(d.m.position,new THREE.Vector3(t.grp.position.x,1.2,t.grp.position.z),
              Math.round((15+skillLevel('drone')*5)*skillPow('drone')),26,
              fxOf('drone',skillLevel('drone')).color,'drone',over?1.6:1.1,over?2:0,p.idx);
          }
        });
      }
    });
  }
  // 持续区域：共享容器，伤害归属各自的施法者
  for(let i=G.zones.length-1;i>=0;i--){
    const z=G.zones[i];z.life-=dt;z.tick-=dt;
    z.m.material.opacity=.22+.18*Math.abs(Math.sin(G.time*9));
    if(z.tick<=0){
      z.tick=.25;
      spark(new THREE.Vector3(z.center.x+(Math.random()-.5)*z.r,.3,z.center.z+(Math.random()-.5)*z.r),0xff7a3a,2,.8);
      for(const en of G.zombies){
        if(en.dead)continue;const dx=en.grp.position.x-z.center.x,dz=en.grp.position.z-z.center.z;
        if(dx*dx+dz*dz<=z.r*z.r)withCur(z.owner,()=>damageZombie(en,z.dps*.25,'#ff7043','fire',z.owner));
      }
    }
    if(z.life<=0){
      scene.remove(z.m);z.m.geometry.dispose();z.m.material.dispose();
      // 焦土余烬：燃烧结束后留下一片半伤害火区
      if(z.ember&&!z.isEmber){
        const em=new THREE.Mesh(new THREE.CircleGeometry(z.r,28),
          new THREE.MeshBasicMaterial({color:0xff5a2a,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));
        em.rotation.x=-Math.PI/2;em.position.set(z.center.x,.07,z.center.z);scene.add(em);
        G.zones.push({m:em,center:z.center,r:z.r,dps:z.dps*.5,life:3,max:3,tick:0,owner:z.owner});
      }
      G.zones.splice(i,1);
    }
  }
  // 激光：逐帧结算路径伤害 + 光束闪烁
  for(let i=G.lasers.length-1;i>=0;i--){
    const l=G.lasers[i];l.life-=dt;l.tick-=dt;
    l.m.material.opacity=.7+.25*Math.abs(Math.sin(G.time*22));
    if(l.tick<=0){
      l.tick=.2;
      for(const z of G.zombies){
        if(z.dead)continue;
        const rel=new THREE.Vector3().subVectors(z.grp.position,l.from);
        const along=rel.dot(l.dir);if(along<0||along>40)continue;
        const perp=Math.abs(rel.x*l.dir.z-rel.z*l.dir.x);
        if(perp<1.3)withCur(l.owner,()=>damageZombie(z,l.dps*.2,'#ff5b8a','laser',l.owner));
      }
    }
    if(l.life<=0){scene.remove(l.m);disposeObj(l.m);G.lasers.splice(i,1);}
  }
  // 引力场：聚集僵尸 + 持续伤害
  for(let i=G.magnets.length-1;i>=0;i--){
    const g=G.magnets[i];g.life-=dt;g.tick-=dt;
    g.core.rotation.y+=dt*3;g.core.scale.setScalar(1+Math.sin(G.time*8)*.15);
    g.ring.scale.setScalar(1+Math.sin(G.time*5)*.12);
    for(const z of G.zombies){
      if(z.dead)continue;
      const dx=g.center.x-z.grp.position.x,dz=g.center.z-z.grp.position.z,dist=Math.hypot(dx,dz);
      if(dist<g.radius&&dist>0.4&&!frozenOf(z)){
        z.inMagnet=Math.max(z.inMagnet,.35);
        const pull=3.2*ctrlResist(z);   // 体型越大，被拉动的位移越小
        z.grp.position.x+=dx/dist*dt*pull;
        z.grp.position.z+=dz/dist*dt*pull;
      }
    }
    if(g.tick<=0){
      g.tick=.25;
      spark(new THREE.Vector3(g.center.x,1,g.center.z),0x8a7bff,3,1.1);
      for(const z of G.zombies){
        if(z.dead)continue;const dx=z.grp.position.x-g.center.x,dz=z.grp.position.z-g.center.z;
        if(dx*dx+dz*dz<=g.radius*g.radius)withCur(g.owner,()=>damageZombie(z,g.dps*.25,'#8a7bff','magnet',g.owner));
      }
    }
    if(g.life<=0){
      // 奇点坍缩：引力场结束时内爆
      if(g.implode){
        ringFX(new THREE.Vector3(g.center.x,.1,g.center.z),g.radius,0x8a7bff,.6);
        sphereFX(new THREE.Vector3(g.center.x,1,g.center.z),g.radius*.8,0x8a7bff,.5);
        SFX.boom();addShake(.3);
        for(const z of G.zombies){
          if(z.dead)continue;
          const dx=z.grp.position.x-g.center.x,dz=z.grp.position.z-g.center.z;
          if(dx*dx+dz*dz<=g.radius*g.radius)withCur(g.owner,()=>damageZombie(z,g.implode,'#8a7bff','magnet',g.owner));
        }
      }
      scene.remove(g.core);scene.remove(g.ring);
      g.core.geometry.dispose();g.core.material.dispose();g.ring.geometry.dispose();g.ring.material.dispose();
      G.magnets.splice(i,1);
    }
  }
}
/* 控制抗性：体型越大越难被控制。以模型 scale 做 1.5 次方衰减，返回 (0,1] 系数；
   普通怪 scale=1 → 1.0，装甲/首领 scale 2+ → 约 0.35 及以下，小型分裂体不额外增强 */
function ctrlResist(z){
  const s=Math.max(.6,(z&&z.grp&&z.grp.scale&&z.grp.scale.x)||1);
  return Math.min(1,1/Math.pow(s,1.5));
}
function frozenOf(z){return z.frozen>0;}

/* ============================================================
   10. WAVES
   ============================================================ */
/* 关卡节奏：前松后紧 + 波澜起伏
   - ramp：随归一化进度上升的曲线，前段明显更松、后段明显更紧
   - 四档脉冲：每 5 波一节，节末（第 5/10/… 波）为高压，随后一节首波回落为喘息；
     精英波(5/8)并入高压，最终波为总攻，形成「波峰 → 回落 → 再冲高」的起伏
   - 数量、远程/特殊占比、刷怪间隔同时随档位波动，让松紧可被实际感知 */
function waveTempo(n){
  const T=waveTotal(),t=(n-1)/Math.max(1,T-1);
  const final=n===T,seg=(n-1)%5;
  const elite=G.chapter+1>=3&&(n===5||n===8);
  let tier;
  if(final)tier=3;                          // 总攻
  else if(elite||seg===4)tier=2;            // 高压尸潮
  else if(seg===0&&n>1)tier=0;             // 高压后的喘息
  else tier=1;                            // 常规
  return {
    tier,t,
    ramp:.72+1.08*Math.pow(t,1.35),        // 0.72 → 1.80，前松后紧
    mul:[.66,1,1.58,2.0][tier],           // 数量档位
    ranged:[.72,1,1.22,1.38][tier],       // 远程 / 特殊怪占比档位
    gap:[.40,.29,.19,.13][tier],          // 刷怪间隔档位（越小越密、越压迫）
  };
}
const TEMPO_NAME=['喘息波','常规波','高压波','总攻波'];
function buildWave(n){
  const q=[];
  const T=waveTotal(),tp=waveTempo(n);
  const base=12+G.diff.add*.90+T*2.40;  // 提量：温和上调基础怪数，卡点结构不变
  const count=Math.min(210,Math.max(4,Math.round(base*tp.ramp*tp.mul)));
  const guard=noviceGuard();           // 新手保护：第1-4关远程怪大幅减少，第5关起满值
  // 第 1 波作为开场喘息不出远程；其余按波次基线 × 节奏档位，并设上限避免弹幕过载
  const rangedBase=n===1?0:(n>=8?.26:n>=6?.23:n>=4?.20:n>=2?.16:.12);
  const rangedRate=Math.min(.34,rangedBase*guard*tp.ranged*CFG.enemyRangedMul);
  const rangedMin=n===1?0:Math.min(count,Math.round((1+Math.floor(n/4))*guard*(tp.tier===0?.55:1)*CFG.enemyRangedMul));
  let rangedCount=0;
  for(let i=0;i<count;i++){
    const r=Math.random();let t='normal';
    if(r<rangedRate){
      // 三种远程怪按波次逐步解锁：吐酸 → 喷吐者 → 狙击手
      const rr=Math.random();
      if(n>=7&&rr<.22)t='sniper';
      else if(n>=5&&rr<.55)t='spitter';
      else t='shooter';
      rangedCount++;
    }
    else if(n>=6&&r<rangedRate+.14*tp.ranged)t='bomber';
    else if(n>=5&&r<rangedRate+.25*tp.ranged)t='splitter';
    else t=pickNormalType(G.chapter+1,n); // 关卡解锁 + 波次门槛的加权普通怪池
    q.push(t);
  }
  while(rangedCount<rangedMin){ // 保底：优先替换队尾普通/疾行/装甲怪，其次任意非远程怪
    let idx=-1;
    for(let i=q.length-1;i>=0;i--){if(q[i]==='normal'||q[i]==='fast'||q[i]==='tank'){idx=i;break;}}
    if(idx<0)for(let i=q.length-1;i>=0;i--){if(ZT[q[i]]&&!ZT[q[i]].ranged){idx=i;break;}}
    if(idx<0)break;
    const rr=Math.random();
    q[idx]=n>=7&&rr<.25?'sniper':(n>=4&&rr<.6?'spitter':'shooter');
    rangedCount++;
  }
  // 新普通怪在首次开放关卡的第 1 波保底出现，确保玩家能实际见到并解锁图鉴
  const debut=newNormalAt(G.chapter+1);
  if(debut&&n===1&&q.length){
    let idx=q.findIndex(id=>!ZT[id].ranged);
    q[idx>=0?idx:0]=debut;
  }
  // 第 3 关起，每关第 5 / 8 波投放精英怪（能力见 ZT.elite1~10）
  if(G.chapter+1>=3&&(n===5||n===8))q.push(eliteFor(G.chapter+1,n));
  // 仅难度卡点关的最终波投放该关专属首领；其余关卡不出首领
  if(G.diff&&G.diff.boss&&n===waveTotal())q.push(G.diff.boss);
  return q;
}
/* 波次开场横幅：动画播放的同时立即开刷，不再等待 */
function waveBanner(n){
  const el=document.getElementById('waveBanner');
  const bossAtEnd=G.diff&&G.diff.boss&&n===waveTotal();
  const eliteAt=G.chapter+1>=3&&(n===5||n===8);
  const debut=n===1?newNormalAt(G.chapter+1):null;
  const tp=waveTempo(n);
  const tag=tp.tier===0?' · 喘息':(tp.tier===2?' · 尸潮高压':(tp.tier===3?' · 总攻':''));
  document.getElementById('waveBannerMain').textContent=bossAtEnd
    ?`第 ${n} 波 · ${ZT[G.diff.boss].name} 来袭`
    :(eliteAt?`第 ${n} 波 · 精英来袭${tag}`:(debut?`第 ${n} 波 · 新敌 ${ZT[debut].name}${tag}`:`第 ${n} 波${tag}`));
  document.getElementById('waveBannerSub').textContent=`WAVE ${n} / ${waveTotal()}　${TEMPO_NAME[tp.tier]}`;
  el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
}
function startWave(n){
  G.wave=n;
  G.waveQueue=buildWave(n);G.spawnTimer=.4;G.state='playing';
  detectOrientation();
  document.getElementById('waveVal').textContent=n;
  document.getElementById('waveMax').textContent=waveTotal();
  waveBanner(n);updateHUD();
}
function updateWave(dt){
  if(G.state!=='playing')return;
  if(G.waveQueue.length){
    G.spawnTimer-=dt;
    if(G.spawnTimer<=0){
      // 刷怪间隔跟随节奏档位：高压/总攻波更密更压迫，喘息波放慢留出回血与升级空间
      const tp=waveTempo(G.wave);
      G.spawnTimer=Math.max(.10,tp.gap-G.wave*.006);
      spawnZombie(G.waveQueue.shift());
    }
  }else if(G.zombies.length===0){
    // 清场后先播完技能特效再结算/开下一波：至少等待 CFG.clearHold；闪电链逐跳未放完时顺延
    if(!G.clearHoldAt)G.clearHoldAt=G.time+CFG.clearHold;
    if(G.chainQ.length)G.clearHoldAt=Math.max(G.clearHoldAt,G.time+CFG.chainGap*(G.chainQ.length+.5));
    if(G.time>=G.clearHoldAt){
      G.clearHoldAt=0;
      if(G.wave>=waveTotal()){endGame(true);return;}
      startWave(G.wave+1);
    }
  }
}

/* ============================================================
   11. EXP & UPGRADE
   ============================================================ */
function addExp(v){
  G.exp+=Math.round(v*(G.tal?G.tal.exp:1));
  while(G.exp>=G.expNeed){
    G.exp-=G.expNeed;G.level++;G.expNeed=Math.round(G.expNeed*CFG.expGrowth);G.pendingLevels++;
  }
  if(G.pendingLevels>0){
    // 大招表现期：先让特效播完，暂不弹窗（pendingLevels 会保留，表现结束后统一弹出）
    if(G.time<(G.ultShowUntil||0)){
      if(!G.picks)G.picks=rollPicks();
    }
    // 本地玩家：直接弹出三选一；远程玩家：由房主生成候选并随快照下发
    else if(G.cur===LOCAL_IDX&&G.state!=='upgrade')showUpgrade();
    else if(!G.picks)G.picks=rollPicks();
  }
  updateHUD();
}
/* 抽取三张强化候选（技能优先，缺口用永久强化补齐） */
function rollPicks(){
  const avail=SKILL_IDS.filter(id=>skillLevel(id)<CFG.maxLevel);
  for(let i=avail.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[avail[i],avail[j]]=[avail[j],avail[i]];}
  const picks=avail.slice(0,3);
  const fallbacks=[
    {id:'buff_dmg',name:'炮台校准',icon:'🎯',color:'#ff9b42',desc:()=>`子弹伤害永久 +25%`},
    {id:'buff_rate',name:'超载装填',icon:'⚙️',color:'#ffd166',desc:()=>`射击速度永久 +20%`},
    {id:'buff_hp',name:'应急治疗',icon:'🛠️',color:'#7ee081',desc:()=>`角色恢复 30 点生命`},
  ];
  while(picks.length<3)picks.push(fallbacks[picks.length%3]);
  return picks;
}
/* 候选卡的可传输描述（desc 回调无法序列化，转成文本再还原） */
function pickPayload(item){
  if(typeof item==='string')return {k:'skill',id:item};
  return {k:'buff',id:item.id,name:item.name,icon:item.icon,color:item.color,desc:String(item.desc(1))};
}
function pickFromPayload(pl){
  if(!pl)return null;
  if(pl.k==='skill')return pl.id;
  return {id:pl.id,name:pl.name,icon:pl.icon,color:pl.color,desc:()=>pl.desc};
}
function renderUpgradeCards(picks,onPick){
  const box=document.getElementById('cards');box.innerHTML='';
  document.getElementById('upgradeSub').textContent=
    `等级 ${G.level} · 选择一项强化${G.pendingLevels>0?`（还有 ${G.pendingLevels} 次）`:''}`;
  for(const item of picks){
    const isSkill=typeof item==='string';
    const def=isSkill?SKILLS[item]:item,lv=isSkill?skillLevel(item):0;
    const links=isSkill?newLinksFrom(item):[];  // 选中后将激活的联动
    const card=document.createElement('div');card.className='pick'+(links.length?' linked':'');
    const badge=links.length?`<div class="linkBadge">⚡ 联动 ×${links.length}</div>`:'';
    const names=links.length
      ? `<div class="linkNames">${links.map(s=>`${s.icon} ${s.name}`).join('<br>')}</div>`
      : (isSkill?'<div class="linkNames" style="color:#5f7184">— 无新联动 —</div>':'');
    card.innerHTML=`${badge}<div class="pic">${def.icon}</div><h3 style="color:${def.color}">${def.name}</h3>
      <div class="lvtag">${isSkill?`LV ${lv} → ${lv+1}`:'强化'}</div>
      <p>${def.desc(isSkill?lv+1:1)}</p>${names}`;
    card.onclick=()=>onPick(item);box.appendChild(card);
  }
  // 有联动选项时在副标题提示
  const anyLink=picks.some(it=>typeof it==='string'&&newLinksFrom(it).length);
  if(anyLink)document.getElementById('upgradeSub').textContent+=' · ⚡ 光晕卡片可激活联动';
}
function showUpgrade(){
  G.pendingLevels--;G.state='upgrade';SFX.level();
  renderUpgradeCards(rollPicks(),item=>applyPick(item));
  document.getElementById('upgradeOverlay').classList.add('show');
}
/* 强化结算内核：只改玩家状态，不含界面动作（远程玩家由房主调用） */
function applyPickCore(item){
  if(typeof item==='string'){initSkill(item);toast(`${SKILLS[item].name} LV ${skillLevel(item)}`,900);}
  else if(item.id==='buff_dmg'){G.dmg=Math.round(G.dmg*1.25);G.buffs.buff_dmg++;toast('子弹伤害 +25%',900);}
  else if(item.id==='buff_rate'){G.fireInt=Math.max(.07,G.fireInt/1.2);G.buffs.buff_rate++;toast('射速 +20%',900);}
  else if(item.id==='buff_hp'){G.hp=Math.min(G.maxHp,G.hp+30);G.buffs.buff_hp++;updateHUD();toast('生命修复 +30',900);}
}
function applyPick(item){
  applyPickCore(item);
  document.getElementById('upgradeOverlay').classList.remove('show');
  G.state='playing';
  if(G.pendingLevels>0)setTimeout(showUpgrade,260);
  updateHUD();renderSkillBar();
}

/* ============================================================
   12. HUD / CHAR SELECT / SPEED
   ============================================================ */
function buildSkillBar(){
  const bar=document.getElementById('skillbar');bar.innerHTML='';
  SKILL_IDS.forEach((id,i)=>{
    const d=document.createElement('div');d.className='slot locked';d.id='slot_'+id;
    d.innerHTML=`<span class="key">${i+1}</span><span class="lv">0</span>
      <div class="ico">${SKILLS[id].icon}</div><div class="nm">${SKILLS[id].name}</div><div class="cd"></div>`;
    bar.appendChild(d);
  });
  buildMobileSkillBar();
}
/* 手机触控栏：每个已解锁技能一枚按钮，显示等级与冷却遮罩 */
function buildMobileSkillBar(){
  const wrap=document.getElementById('mobileSkills');if(!wrap)return;wrap.innerHTML='';
  SKILL_IDS.forEach(id=>{
    const b=document.createElement('div');b.className='mskill locked';b.id='m_'+id;
    b.innerHTML=`${SKILLS[id].icon}<div class="mn">${SKILLS[id].name}</div><div class="mlv">0</div><div class="mcd"></div>`;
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
  renderMobileSkillBar();
  SKILL_IDS.forEach((id,i)=>{
    const el=document.getElementById('slot_'+id);if(!el)return;
    const lv=skillLevel(id);el.classList.toggle('locked',lv===0);
    el.querySelector('.lv').textContent=lv;
    const cdEl=el.querySelector('.cd');
    if(lv>0&&!SKILLS[id].passive){
      cdEl.style.height=(Math.max(0,G.cd[id])/skillCD(id)*100)+'%';
      el.classList.toggle('ready',G.cd[id]<=0);
    }else cdEl.style.height='0%';
    // flash 触发一次即打标记，动画自然播放完，避免每帧重建导致动画卡住
    if(G.skillFlash[id]&&G.time-G.skillFlash[id]<.3){
      if(!el.dataset.flash||el.dataset.flash!==String(G.skillFlash[id])){
        el.dataset.flash=String(G.skillFlash[id]);
        el.classList.remove('firing');void el.offsetWidth;el.classList.add('firing');
      }
    }
  });
  // 当前构筑：只显示已经选取的技能与强化
  const key=SKILL_IDS.map(id=>skillLevel(id)).join(',')+'|'+Object.values(G.buffs).join(',');
  if(renderSkillBar._key!==key){
    renderSkillBar._key=key;
    const strip=document.getElementById('skillstrip');
    const owned=SKILL_IDS.filter(id=>skillLevel(id)>0);
    let html='<span class="cap">当前构筑</span>';
    owned.forEach(id=>{
      html+=`<div class="chip" title="${SKILLS[id].name} LV${skillLevel(id)} · 点击查看联动技能" data-skill="${id}">
        <span class="cico">${SKILLS[id].icon}</span><span class="clv">LV${skillLevel(id)}</span></div>`;
    });
    const buffDefs=[['buff_dmg','🎯','校准'],['buff_rate','⚙️','装填'],['buff_hp','🛠️','修复']];
    buffDefs.forEach(([bid,ico,nm])=>{
      const n=G.buffs[bid]||0;
      if(n>0)html+=`<div class="chip" title="${nm} ×${n} · 点击查看状态" style="border-color:rgba(255,209,102,.5)">
        <span class="cico">${ico}</span><span class="clv">×${n}</span></div>`;
    });
    if(!owned.length&&!Object.values(G.buffs).some(v=>v>0))html+='<span style="font-size:11px;color:var(--dim)">尚未选择技能</span>';
    strip.innerHTML=html;
    strip.querySelectorAll('.chip').forEach(chip=>{
      chip.style.pointerEvents='auto';chip.style.cursor='pointer';
      const sid=chip.dataset.skill;
      chip.onclick=()=>{ if(sid&&skillLevel(sid)>0)openSkillLinks(sid); else openStatus(); };
    });
  }
  // 联动激活条：仅在联动组合变化时重建
  const lkey=G.links.join(',');
  if(renderSkillBar._lkey!==lkey){
    renderSkillBar._lkey=lkey;
    const ls=document.getElementById('linkstrip');
    ls.innerHTML=G.links.length
      ? G.links.map(id=>{const s=SYNERGIES.find(x=>x.id===id);
          return `<div class="linkchip" title="${s.desc}"><span class="lcico">${s.icon}</span>${s.name}</div>`;}).join('')
      : '<span style="font-size:10px;color:rgba(180,200,220,.35)">组合技能可触发联动</span>';
    ls.querySelectorAll('.linkchip').forEach(c=>{c.style.pointerEvents='auto';c.onclick=()=>openStatus();});
  }
}
function updateHeroTags(){
  if(G.cur!==LOCAL_IDX){withCur(LOCAL_IDX,()=>updateHeroTags());return;}
  const h=curHero();
  document.getElementById('heroTags').innerHTML=
    `<div class="heroT tag"><span class="dot" style="background:#${h.skins[G.skin].accent.toString(16).padStart(6,'0')}"></span>${h.name} · ${h.skins[G.skin].name}</div>`;
}
function updateHUD(){
  if(G.cur!==LOCAL_IDX){withCur(LOCAL_IDX,()=>updateHUD());return;}
  document.getElementById('hpFill').style.width=(G.hp/G.maxHp*100)+'%';
  document.getElementById('hpNum').textContent=
    `${Math.ceil(G.hp)} / ${G.maxHp}${G.shield>0?'  +盾'+Math.ceil(G.shield):''}`;
  document.getElementById('expFill').style.width=(G.exp/G.expNeed*100)+'%';
  document.getElementById('expNum').textContent=`${G.exp} / ${G.expNeed}`;
  document.getElementById('lvVal').textContent=G.level;
  document.getElementById('killVal').textContent=G.kills;
  const u=curHero().ultimate,ultBtn=document.getElementById('ultBtn'),spent=G.ultUsed>=CFG.ultMaxUses;
  document.getElementById('ultIco').textContent=u.icon;
  document.getElementById('ultName').textContent=spent?'已用尽':(G.rage>=G.rageMax?'可释放':u.name);
  document.getElementById('ultLabel').textContent=spent?'✦ 大招已用尽 ✦':`✦ 大招 ${G.ultUsed}/${CFG.ultMaxUses} ✦`;
  ultBtn.style.setProperty('--rage',spent?0:(G.rage/G.rageMax*100).toFixed(1));
  ultBtn.classList.toggle('ready',!spent&&G.rage>=G.rageMax);
  ultBtn.classList.toggle('spent',spent);
  ultBtn.title=`${u.name}（每击杀 1 只僵尸蓄力 +1，满 ${G.rageMax} 击杀可释放；本局最多 ${CFG.ultMaxUses} 次，已用 ${G.ultUsed}）\n${u.desc}`;
  renderCoopStrip();
}
function renderCharSelect(){
  const wrap=document.getElementById('chars');wrap.innerHTML='';
  for(const [key,h] of Object.entries(HEROES)){
    const el=document.createElement('div');
    el.className='hero'+(G.hero===key?' sel':'');el.style.setProperty('--sel','#'+h.skins[G.skin].accent.toString(16).padStart(6,'0'));
    el.innerHTML=`<div class="hhead"><div class="hico">${h.icon}</div><div><h3>${h.name}</h3><div class="htag">${h.tag}</div></div></div>
      <div class="stats">
        <div class="st"><div class="sl">角色生命</div><div class="sv">${h.hp}</div></div>
        <div class="st"><div class="sl">子弹伤害</div><div class="sv">${h.damage}</div></div>
        <div class="st"><div class="sl">射速</div><div class="sv">${(1/h.fireInterval).toFixed(1)}/s</div></div>
      </div>
      <div class="skillline">初始技能：<b>${SKILLS[h.startSkill].icon} ${SKILLS[h.startSkill].name}</b> LV1<br>
        大招：<b style="color:${h.ultimate.color}">${h.ultimate.icon} ${h.ultimate.name}</b> · ${h.ultimate.desc}<br>
        移动速度 ${h.moveSpeed} · 技能冷却 ×${h.skillCd}</div>`;
    el.onclick=()=>{G.hero=key;G.skin=0;renderCharSelect();};
    wrap.appendChild(el);
  }
  const skins=document.getElementById('skins');
  skins.innerHTML='<span class="lbl">外观配色</span>';
  curHero().skins.forEach((s,i)=>{
    const b=document.createElement('div');
    b.className='skin'+(G.skin===i?' sel':'');b.textContent=s.name;
    b.style.setProperty('--sel','#'+s.accent.toString(16).padStart(6,'0'));
    b.onclick=()=>{G.skin=i;renderCharSelect();};
    skins.appendChild(b);
  });
}
/* ---------- 局外主界面 ---------- */
function renderMainUI(){
  const h=HEROES[META.hero],sk=h.skins[META.skin]||h.skins[0],need=metaNeed(META.level);
  document.getElementById('mainSub').innerHTML=
    `${h.icon} ${h.name} · ${sk.name}　|　对局结算获得局外经验，关卡越靠后单局收益越高，每升 1 级 +1 天赋点`;
  document.getElementById('metaBar').innerHTML=`
    <div class="metaCard"><div class="ml">局外等级</div><div class="mv" style="color:#ffd166">LV ${META.level}</div>
      <div class="mbar"><i style="width:${Math.min(100,META.exp/need*100)}%"></i></div>
      <div class="mn">${META.exp} / ${need} EXP</div></div>`;
  // 天赋点小红点：有可用点数才显示
  const dot=document.getElementById('talentDot');
  if(dot){dot.textContent=META.points>99?'99+':META.points;dot.classList.toggle('show',META.points>0);}
  // 核心芯片：有未装配芯片才点亮角标
  const free=META.chips.length-META.core.length;
  const cdot=document.getElementById('coreDot');
  if(cdot){cdot.textContent=free>99?'99+':free;cdot.classList.toggle('show',free>0&&coreSystemUnlocked());}
  const cbtn=document.getElementById('coreBtn');
  if(cbtn)cbtn.classList.toggle('locked',!coreSystemUnlocked());
}
/* ---------- 核心芯片界面：属性总揽 / 拖拽 / 旋转 / 取下 ---------- */
const CORE_VIEW={sel:null,rot:0,hover:null,dragUid:null};
function openCore(){
  if(!coreSystemUnlocked()){toast('通关第 3 关后解锁核心芯片系统',1600);return;}
  CORE_VIEW.sel=null;CORE_VIEW.rot=0;CORE_VIEW.hover=null;CORE_VIEW.dragUid=null;
  renderCore();document.getElementById('coreOverlay').classList.add('show');
}
function closeCore(){
  document.getElementById('coreOverlay').classList.remove('show');renderMainUI();
}
/* ---------- 怪物图鉴：分类浏览 / 遭遇解锁 ---------- */
const CODEX_VIEW={cat:'全部'};
function codexCardData(id){
  const d=ZT[id],m=CODEX_META[id]||{icon:'❔',cat:'普通',where:'未知'};
  return {id,d,...m};
}
function renderCodex(){
  const list=Object.keys(ZT).map(codexCardData);
  const seen=list.filter(x=>isSeen(x.id)).length;
  document.getElementById('codexSub').innerHTML=
    `已收录 <b style="color:#7ee081">${seen} / ${list.length}</b> 种 · 遭遇过的怪物会点亮资料，未遭遇显示剪影`;
  const tabs=document.getElementById('codexTabs');tabs.innerHTML='';
  CODEX_CATS.forEach(cat=>{
    const n=cat==='全部'?list.length:list.filter(x=>x.cat===cat).length;
    const b=document.createElement('div');
    b.className='codexTab'+(CODEX_VIEW.cat===cat?' sel':'');
    b.textContent=`${cat} ${n}`;
    b.onclick=()=>{CODEX_VIEW.cat=cat;renderCodex();};
    tabs.appendChild(b);
  });
  const grid=document.getElementById('codexGrid');grid.innerHTML='';
  const shown=CODEX_VIEW.cat==='全部'?list:list.filter(x=>x.cat===CODEX_VIEW.cat);
  shown.forEach(x=>{
    const known=isSeen(x.id),d=x.d;
    const hex='#'+d.color.toString(16).padStart(6,'0');
    const el=document.createElement('div');
    el.className='codexCard'+(known?'':' unknown');
    el.style.setProperty('--cc',known?hex:'#768696');
    const cname=known?d.name:'???';
    const trait=known?(d.trait||capabilityText(d)):'尚未遭遇';
    const desc=known?(d.desc||capabilityText(d)):'在关卡中遭遇该怪物后解锁完整资料。';
    el.innerHTML=
      `<div class="cseen">${known?'✓ 已收录':'🔒 未解锁'}</div>
       <div class="ch"><div class="cico">${known?x.icon:'❔'}</div>
         <div class="cnm">${cname}</div><div class="ctag">${x.cat}</div></div>
       <div class="ctrait">${known?('特性 · '+trait):'—'}</div>
       <div class="cdesc">${desc}</div>
       <div class="cnums">
         <div class="cn2"><div class="k">生命</div><div class="v">${known?d.hp:'?'}</div></div>
         <div class="cn2"><div class="k">移速</div><div class="v">${known?d.speed:'?'}</div></div>
         <div class="cn2"><div class="k">伤害</div><div class="v">${known?(d.dmg||d.shotDmg||d.blastDmg||0):'?'}</div></div>
         <div class="cn2"><div class="k">经验</div><div class="v">${known?d.exp:'?'}</div></div>
       </div>
       <div class="cwhere">📍 ${x.where}</div>`;
    grid.appendChild(el);
  });
}
function capabilityText(d){
  const a=[];
  if(d.boss)a.push('关卡首领');
  if(d.elite)a.push('精英怪');
  if(d.ranged)a.push(`远程 · ${d.shotDmg||0} 伤害`);
  if(d.suicide)a.push(`自爆 · ${d.blastDmg||0} 伤害`);
  if(d.split)a.push(`死亡分裂 ${d.splitCount||2} 只`);
  if(d.summon)a.push(`召唤 ${d.summonCount||3} 只`);
  if(d.healPulse)a.push(`治疗 ${d.healAmt||0}`);
  if(d.shieldMax)a.push(`护盾 ${d.shieldMax}`);
  if(d.armor)a.push(`减伤 ${Math.round(d.armor*100)}%`);
  if(d.auraSpeed)a.push('加速光环');
  return a.join(' · ')||'基础尸潮单位';
}
function openCodex(){
  CODEX_VIEW.cat='全部';renderCodex();document.getElementById('codexOverlay').classList.add('show');SFX.codex();
}
function closeCodex(){document.getElementById('codexOverlay').classList.remove('show');renderMainUI();}
function paintCoreHover(){
  const grid=document.getElementById('coreGrid');if(!grid)return;
  for(const el of grid.querySelectorAll('.coreCell'))el.classList.remove('hi','bad');
  const chip=META.chips.find(x=>x.uid===(CORE_VIEW.dragUid||CORE_VIEW.sel));
  const h=CORE_VIEW.hover;
  if(!chip||!h)return;
  const [w,hh]=chipDims(chip,CORE_VIEW.rot),ok=canPlaceAt(chip,h.r,h.c,CORE_VIEW.rot);
  for(let rr=h.r;rr<h.r+hh;rr++)for(let cc=h.c;cc<h.c+w;cc++){
    if(rr<0||rr>4||cc<0||cc>4)continue;
    const el=grid.children[rr*5+cc];if(el)el.classList.add(ok?'hi':'bad');
  }
}
/* 已装配芯片的属性总揽：角色属性累加，技能专精按乘算合并 */
function coreAffixSummary(){
  const sum={},skillMul={},shapes=[],starts=[];
  for(const p of META.core){
    const chip=META.chips.find(x=>x.uid===p.uid);if(!chip)continue;
    const cell=CORE_CELL[p.r*5+p.c];if(!cell||!coreUnlocked(cell))continue;
    for(const a of chip.affixes){
      const nm=SKILLS[a.skill]?SKILLS[a.skill].name:(a.skill||'技能');
      if(a.key==='skill')skillMul[a.skill]=(skillMul[a.skill]||1)*(1+a.v);
      else if(a.key==='shape'){if(!shapes.includes(nm))shapes.push(nm);}
      else if(a.key==='start'){
        const s=starts.find(x=>x.n===nm);if(s)s.v++;else starts.push({n:nm,v:1});
      }
      else sum[a.key]=(sum[a.key]||0)+a.v;
    }
  }
  const items=[];
  const pct=(k,label,down)=>{const v=sum[k];if(!v)return;
    items.push({k:label,v:(down?'-':'+')+Math.round(v*100)+'%',down:!!down});};
  pct('dmg','子弹伤害');pct('rate','射速');pct('hp','最大生命');pct('speed','移动速度');
  pct('cd','技能冷却',true);pct('dr','受伤减免');pct('rage','蓄力效率');pct('exp','局内经验');pct('power','全技能伤害');
  pct('critrate','暴击率');pct('critdmg','暴击伤害');
  for(const id in skillMul){const v=skillMul[id]-1;if(v)items.push({k:(SKILLS[id]?SKILLS[id].name:id)+'伤害',v:'+'+Math.round(v*100)+'%'});}
  if(shapes.length)items.push({k:'技能形态',v:shapes.join('、'),wide:true});
  if(starts.length)items.push({k:'开局预装',v:starts.map(s=>`${s.n} +${s.v}`).join('、'),wide:true});
  return items;
}
function renderCoreSummary(){
  let used=0;
  for(const p of META.core){
    const c=META.chips.find(x=>x.uid===p.uid);if(!c)continue;
    const [w,h]=chipDims(c,p.rot);used+=w*h;
  }
  document.getElementById('coreSummaryMeta').textContent=
    `${META.core.length} 枚 · ${used} / ${coreUnlockedCount()} 格已用`;
  const box=document.getElementById('coreStats');box.innerHTML='';
  const items=coreAffixSummary();
  if(!items.length){
    box.innerHTML='<div class="coreEmpty">尚未装配芯片 · 通关第 3 关起掉落，装配后属性汇总在此</div>';return;
  }
  items.forEach(it=>{
    const el=document.createElement('div');
    el.className='coreStat'+(it.wide?' wide':'');
    el.innerHTML=`<div class="k">${it.k}</div><div class="v${it.down?' down':''}">${it.v}</div>`;
    box.appendChild(el);
  });
}
function dropChipAt(uid,r,c){
  const chip=META.chips.find(x=>x.uid===uid);if(!chip)return;
  if(!coreSystemUnlocked()){toast('通关第 3 关后解锁核心芯片',1500);return;}
  if(placeChip(uid,r,c,CORE_VIEW.rot)){
    CORE_VIEW.sel=null;CORE_VIEW.dragUid=null;CORE_VIEW.hover=null;
    SFX.chip();renderCore();renderMainUI();toast('芯片已装配',800);
  }else toast('此处不可放置：需解锁格且不与其它芯片重叠',1400);
}
function renderCore(){
  const n=coreUnlockedCount();
  const next=CORE_UNLOCK.find(g=>META.unlocked<g.need);
  const nextTip=!coreSystemUnlocked()
    ?`通关第 ${CORE_CENTER_NEED} 关解锁核心系统与中心 9 格`
    :next?`下一解锁：通关第 ${next.need} 关 · ${next.side}侧 3 格`:'全部 21 格已解锁';
  document.getElementById('coreSub').innerHTML=
    `已解锁 <b style="color:#7ee081">${n} / 21</b> 格 · 已装配 <b style="color:#c8b6ff">${META.core.length}</b> 枚芯片 · ${nextTip}`;
  document.getElementById('coreLegend').innerHTML=
    `<span><i style="background:#7ee081"></i>第 ${CORE_CENTER_NEED} 关 · 中心 9 格</span>`+
    CORE_UNLOCK.map(g=>`<span><i style="background:${g.color}"></i>${g.order} · 第 ${g.need} 关 · ${g.side} 3 格</span>`).join('')+
    `<span><i style="background:#4a5563"></i>四角封闭</span>`;
  renderCoreSummary();
  const grid=document.getElementById('coreGrid');grid.innerHTML='';
  CORE_CELL.forEach(cell=>{
    const el=document.createElement('div');
    const ok=coreUnlocked(cell);
    el.className='coreCell'+(ok?'':' locked');
    el.style.gridRow=String(cell.r+1);el.style.gridColumn=String(cell.c+1);
    if(!ok){
      const g=cell.unlock>0?CORE_UNLOCK[cell.unlock-1]:null;
      el.innerHTML=(g?`<span class="ord" style="color:${g.color}">${g.order}</span>`:'')+`<span class="lockico">🔒</span>`;
      el.title=coreLockTip(cell);
    }else el.title=`第 ${cell.r+1} 行 · 第 ${cell.c+1} 列（可放置）`;
    el.onmouseenter=()=>{CORE_VIEW.hover={r:cell.r,c:cell.c};paintCoreHover();};
    el.onclick=()=>{
      if(!ok){toast(coreLockTip(cell),1700);return;}
      const uid=CORE_VIEW.sel;
      if(!uid){toast('先从右侧仓库选择芯片，或直接拖拽芯片到格子',1100);return;}
      dropChipAt(uid,cell.r,cell.c);
    };
    el.ondragover=e=>{
      if(!ok)return;
      e.preventDefault();
      if(e.dataTransfer)e.dataTransfer.dropEffect='move';
      CORE_VIEW.hover={r:cell.r,c:cell.c};paintCoreHover();
    };
    el.ondragleave=()=>{if(CORE_VIEW.dragUid){CORE_VIEW.hover=null;paintCoreHover();}};
    el.ondrop=e=>{
      e.preventDefault();
      const uid=(e.dataTransfer&&e.dataTransfer.getData('text/plain'))||CORE_VIEW.dragUid;
      CORE_VIEW.dragUid=null;CORE_VIEW.hover=null;
      dropChipAt(uid,cell.r,cell.c);
    };
    grid.appendChild(el);
  });
  grid.onmouseleave=()=>{CORE_VIEW.hover=null;paintCoreHover();};
  META.core.forEach(p=>{
    const chip=META.chips.find(x=>x.uid===p.uid);if(!chip)return;
    const [w,h]=chipDims(chip,p.rot),t=chipTemplate(chip);
    const el=document.createElement('div');
    el.className='coreChip placed';
    el.style.gridRow=`${p.r+1} / span ${h}`;el.style.gridColumn=`${p.c+1} / span ${w}`;
    const Q=chipQ(chip);
    el.style.setProperty('--cc',Q.color);
    el.innerHTML=`<div class="cq" style="color:${Q.color}">${Q.name}</div><div class="ci">${t.icon}</div><div class="cn">${t.name}</div>`;
    el.title=`${Q.name}品质 · ${t.icon} ${t.name} · ${w}×${h}\n${chip.affixes.map(affixText).join('\n')}\n点击取下`;
    el.onclick=e=>{e.stopPropagation();removeChipAt(p.r,p.c);CORE_VIEW.sel=null;CORE_VIEW.hover=null;
      SFX.chip();renderCore();renderMainUI();toast('芯片已取下',800);};
    grid.appendChild(el);
  });
  const bank=document.getElementById('coreBank');bank.innerHTML='';
  const free=META.chips.filter(x=>!chipPlacement(x.uid));
  if(!free.length)bank.innerHTML='<div class="sskill emptyHint">仓库为空 · 通关第 3 关起可获得芯片</div>';
  free.forEach(chip=>{
    const t=chipTemplate(chip);
    const el=document.createElement('div');
    el.className='bankChip'+(CORE_VIEW.sel===chip.uid?' sel':'');
    const Q=chipQ(chip);
    el.style.setProperty('--cc',Q.color);
    el.draggable=true;
    // 背包内统一 1×1 方格：真实规格在角标标注，词缀在悬浮提示与说明栏查看
    el.innerHTML=`<div class="bq" style="color:${Q.color}">${Q.name}</div>
      <div class="bsz">${t.size[0]}×${t.size[1]}</div>
      <div class="bafx">${'✦'.repeat(Math.min(4,chip.affixes.length))}</div>
      <div class="bi">${t.icon}</div><div class="bn">${t.name}</div>`;
    el.title=`${Q.name}品质 · ${t.icon} ${t.name} · ${chip.affixes.length}词条 · 真实规格 ${t.size[0]}×${t.size[1]}\n${chip.affixes.map(affixText).join('\n')}\n拖入核心格后按实际占格显示`;
    el.onclick=()=>{
      CORE_VIEW.sel=chip.uid;CORE_VIEW.hover=null;
      renderCore();paintCoreHover();};
    el.ondragstart=e=>{
      CORE_VIEW.dragUid=chip.uid;CORE_VIEW.sel=chip.uid;
      if(e.dataTransfer){e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',chip.uid);}
      el.classList.add('dragging');paintCoreHover();
    };
    el.ondragend=()=>{
      el.classList.remove('dragging');CORE_VIEW.dragUid=null;CORE_VIEW.hover=null;paintCoreHover();
    };
    bank.appendChild(el);
  });
  const tip=document.getElementById('coreTip');
  const sel=META.chips.find(x=>x.uid===CORE_VIEW.sel);
  if(sel){
    const t=chipTemplate(sel),[w,h]=chipDims(sel,CORE_VIEW.rot);
    tip.innerHTML=`已选 <b style="color:${chipQ(sel).color}">${chipQ(sel).name}品质 · ${t.icon} ${t.name}</b>（${w}×${h}）· ${sel.affixes.map(affixText).join('、')}<br>可拖拽到核心格，或点击绿色格放置；红色格表示未解锁或重叠。点击已放置芯片可取下。`;
  }else tip.innerHTML='可直接把仓库芯片拖到核心格，也可点击选中后再点格子。1×2 / 2×1 用「旋转朝向」切换；点击 🔒 格查看解锁条件。';
}
/* ---------- 独立芯片合成界面 ---------- */
const FUSE_VIEW={a:null,b:null};
function fuseChipCard(chip,tag){
  const Q=chipQ(chip),t=chipTemplate(chip);
  return `<div class="fsq" style="color:${Q.color}">${Q.name}品质</div>
    <div class="fsi">${t.icon}</div>
    <div class="fsn">${t.name}</div>
    <div class="fsa">${chip.affixes.length} 词条 · ${tag}</div>`;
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
    pv.innerHTML=`<div style="font-size:30px">⚗</div><div style="font-size:12px">结果：${base.name}${mayUp?' 或更高':''}</div><div style="font-size:10px;color:var(--dim)">品质以较低者为基准</div>`;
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
      `<div class="fq" style="color:${Q.color}">${Q.name}</div><div class="fi">${t.icon}</div>`+
      `<div class="fn">${t.name}</div><div class="fa">${chip.affixes.length}词条 · ${t.size[0]}×${t.size[1]}</div>`;
    el.title=`${Q.name}品质 · ${t.name} · ${chip.affixes.length}词条\n${chip.affixes.map(affixText).join('\n')}`;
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
};
/* ---------- 天赋树：环状星图 · 九技能起点 → 数值 / 属性 / 形态 ---------- */
/* 每个技能四个外向节点：技能强化、角色属性、技能形态、终极形态 */
const TALENT_DEFS={
  explosion:{num:{name:'高爆装药',icon:'🎯',per:.18,desc:'爆炸弹伤害 +18% / 点。'},
    attr:{key:'dmg',per:.08,name:'弹道校准',icon:'🎖️',desc:'子弹伤害 +8% / 点。'},
    shape:{name:'多重弹头',icon:'💥',desc:'形态变化：一次投出 3 枚爆炸弹，分别覆盖 3 处僵尸密集点。'},
    ult:{name:'湮灭核心',icon:'☢️',desc:'终极形态：爆炸半径 ×1.6，爆点残留 2 秒燃烧区。'}},
  ice:{num:{name:'极寒增幅',icon:'🧊',per:.20,desc:'冰暴冰冻时长 +20% / 点。'},
    attr:{key:'dr',per:.06,name:'抗寒装甲',icon:'🛡️',desc:'受到的伤害 -6% / 点。'},
    shape:{name:'霜环扩散',icon:'❄️',desc:'形态变化：冰暴作用半径 ×1.5。'},
    ult:{name:'冰晶爆裂',icon:'💠',desc:'终极形态：冰冻中的僵尸死亡时爆裂，向周围溅射伤害。'}},
  electric:{num:{name:'高压线圈',icon:'🔌',per:.18,desc:'电磁穿刺伤害 +18% / 点。'},
     attr:{key:'cd',per:-.07,name:'能量回路',icon:'🔋',desc:'全部技能冷却 -7% / 点。'},
     shape:{name:'多向电弧',icon:'⚡',desc:'形态变化：额外发射 2 道电弧，向不同方向扫射。'},
     ult:{name:'雷链过载',icon:'🌩️',desc:'终极形态：每道电弧命中后跳跃至附近 2 个目标。'}},
  chain:{num:{name:'连锁电解',icon:'🔗',per:.18,desc:'闪电链伤害 +18% / 点。'},
    attr:{key:'cd',per:-.06,name:'导电回路',icon:'🔋',desc:'全部技能冷却 -6% / 点。'},
    shape:{name:'雷暴链',icon:'🌩️',desc:'形态变化：跳跃次数 +2，命中附带 0.3 秒冻结并溅射周围。'},
    ult:{name:'万雷归宗',icon:'⚡',desc:'终极形态：伤害 +45%，电弧可回跳已命中目标。'}},
  fire:{num:{name:'燃油配比',icon:'🛢️',per:.18,desc:'燃烧伤害 +18% / 点。'},
    attr:{key:'rate',per:.08,name:'超载装填',icon:'⏩',desc:'射击速度 +8% / 点。'},
    shape:{name:'烈焰风暴',icon:'🔥',desc:'形态变化：燃烧区域半径 ×1.5。'},
    ult:{name:'焦土余烬',icon:'🌋',desc:'终极形态：燃烧结束后残留 3 秒半伤害余烬。'}},
  drone:{num:{name:'蜂群算法',icon:'🔧',per:.18,desc:'无人机子弹伤害 +18% / 点。'},
    attr:{key:'speed',per:.12,name:'轻量机体',icon:'🦶',desc:'角色移动速度 +12% / 点。'},
    shape:{name:'蜂群扩编',icon:'🛸',desc:'形态变化：无人机数量 +2 架。'},
    ult:{name:'过载协议',icon:'🤖',desc:'终极形态：无人机射速 ×2，子弹穿透 2 个目标。'}},
  laser:{num:{name:'聚焦透镜',icon:'🔍',per:.18,desc:'激光伤害 +18% / 点。'},
    attr:{key:'rage',per:.15,name:'怒气电池',icon:'🔆',desc:'大招蓄力效率 +15% / 点（所需击杀数降低）。'},
    shape:{name:'三棱光束',icon:'🔺',desc:'形态变化：同时发射 3 道激光，覆盖不同方向。'},
    ult:{name:'持续照射',icon:'📡',desc:'终极形态：激光伤害 ×1.8，照射时长延长至 2.6 秒。'}},
  shockwave:{num:{name:'地震模块',icon:'📢',per:.18,desc:'冲击波伤害 +18% / 点。'},
    attr:{key:'exp',per:.10,name:'战地财富',icon:'📈',desc:'局内经验获取 +10% / 点。'},
    shape:{name:'双环震荡',icon:'💫',desc:'形态变化：冲击波分两环释放，间隔 0.25 秒。'},
    ult:{name:'地震裂谷',icon:'🌐',desc:'终极形态：冲击波半径 ×1.6，击退距离翻倍。'}},
  magnet:{num:{name:'引力增幅',icon:'🧲',per:.18,desc:'引力场伤害 +18% / 点。'},
    attr:{key:'hp',per:.12,name:'强化装甲',icon:'❤️',desc:'角色最大生命 +12% / 点。'},
    shape:{name:'黑洞视界',icon:'🕳️',desc:'形态变化：引力场半径 ×1.5。'},
    ult:{name:'奇点坍缩',icon:'⚫',desc:'终极形态：引力场结束时内爆，造成 150 点范围伤害。'}},
  heal:{num:{name:'纳米增殖',icon:'🧬',per:.20,desc:'纳米修复治疗量 +20% / 点。'},
    attr:{key:'power',per:.08,name:'增幅核心',icon:'✨',desc:'全部技能伤害 +8% / 点。'},
    shape:{name:'纳米护盾',icon:'🛡️',desc:'形态变化：治疗时额外获得相当于治疗量 50% 的护盾。'},
    ult:{name:'共生修复',icon:'💚',desc:'终极形态：护盾破裂时回复 20 生命，治疗冷却 -30%。'}},
};
/* 分支 B：每个技能中级的第二条路线（扩张 / 覆盖流），与分支 A 的机制质变形成二选一或兼修 */
const BRANCH_B={
  explosion:{s:'裂变装药',si:'💠',u:'饱和轰击',ui:'☄️'},
  ice:{s:'广域霜域',si:'🌨️',u:'永冬领域',ui:'❅'},
  electric:{s:'扩散电场',si:'🔷',u:'雷暴穹顶',ui:'🌩️'},
  chain:{s:'广域电网',si:'🕸️',u:'万雷归宗',ui:'⚡'},
  fire:{s:'蔓延火场',si:'🔥',u:'炼狱燎原',ui:'🌋'},
  drone:{s:'蜂群扩容',si:'🛰️',u:'全域蜂群',ui:'🤖'},
  laser:{s:'广角棱镜',si:'🔶',u:'天幕光矛',ui:'📡'},
  shockwave:{s:'远震波段',si:'〰️',u:'地脉共振',ui:'🌐'},
  magnet:{s:'扩张视界',si:'🌀',u:'奇点穹顶',ui:'⚫'},
  heal:{s:'广域修复',si:'💠',u:'共生力场',ui:'💚'},
};
/* 属性小点池：单点数值温和，靠「数量」撑起长期成长，避免少量节点就堆到超模 */
const ATTR_POOL=[
  {key:'dmg',per:.04,name:'弹道校准',desc:'子弹伤害 +4% / 点。'},
  {key:'rate',per:.04,name:'快速装填',desc:'射击速度 +4% / 点。'},
  {key:'cd',per:.035,name:'冷却优化',desc:'全部技能冷却 -3.5% / 点。'},
  {key:'speed',per:.05,name:'机动推进',desc:'移动速度 +5% / 点。'},
  {key:'hp',per:.06,name:'装甲强化',desc:'最大生命 +6% / 点。'},
  {key:'rage',per:.06,name:'蓄能电容',desc:'大招蓄力效率 +6% / 点。'},
  {key:'exp',per:.05,name:'战地情报',desc:'局内经验 +5% / 点。'},
  {key:'dr',per:.025,name:'复合护甲',desc:'受伤减免 +2.5% / 点。'},
  {key:'power',per:.035,name:'技能增幅',desc:'全部技能伤害 +3.5% / 点。'},
  {key:'critrate',per:.03,name:'致命准星',desc:'暴击率 +3% / 点（上限 75%）。'},
  {key:'critdmg',per:.12,name:'致命强化',desc:'暴击伤害倍率 +0.12 / 点（上限 4.0 倍）。'},
];
const TALENT_RINGS={hub:95,start:155,pass:205,inner:250,outer:340,far:470};
function talentPolar(r,deg){const a=deg*Math.PI/180;return {x:Math.round(Math.cos(a)*r),y:Math.round(Math.sin(a)*r)};}
const TALENT_NODES=[{id:'core',type:'core',name:'天赋核心',icon:'✦',color:'#ffd166',
  x:0,y:0,max:0,need:[],desc:'环形天赋树以十个技能为起点。每个技能分三条径向轨道：属性星链（数值）、主属性→形态A→终极A、B分支→终极B，各自独立不交叉。小圆点为路过属性节点，带图标的重要节点位于末端。点击加点，拖动平移，滚轮缩放。'}];
const TALENT_EDGES=[];
/* 中枢周围：8 个通用属性小点，无前置，新手一进入即可投放 */
for(let i=0;i<8;i++){
  const a=ATTR_POOL[i%ATTR_POOL.length],p=talentPolar(TALENT_RINGS.hub,-90+i*(360/SKILL_IDS.length));
  TALENT_NODES.push({id:'h_'+i,type:'attr',minor:true,key:a.key,per:a.per,
    name:a.name,icon:'',color:'#5ad2e1',x:p.x,y:p.y,max:2,need:['core'],desc:a.desc});
  TALENT_EDGES.push({from:'core',to:'h_'+i});
}
SKILL_IDS.forEach((sid,i)=>{
  const d=SKILLS[sid],def=TALENT_DEFS[sid],bb=BRANCH_B[sid]||BRANCH_B.explosion;
  const base=-90+i*(360/SKILL_IDS.length);
  const mk=(id,type,name,icon,color,off,r,max,need,desc,extra)=>{
    const p=talentPolar(r,base+off);
    TALENT_NODES.push(Object.assign({id,type,name,icon,color,x:p.x,y:p.y,max,need,desc,skill:sid},extra||{}));
    TALENT_EDGES.push({from:need[0],to:id});
  };
  const ps=talentPolar(TALENT_RINGS.start,base);
  TALENT_NODES.push({id:sid,type:'start',name:d.name,icon:d.icon,color:d.color,
    x:ps.x,y:ps.y,max:3,need:['core'],skill:sid,
    desc:`技能起点。每投入 1 点，${d.name}以 LV2 起局（最高 LV3），局内仍可继续升级。`});
  TALENT_EDGES.push({from:'core',to:sid});
  // 技能数值强化（重要节点）：置于 outer 末端层，需先走完一条属性星链（属性作为路过点）
  mk('n_'+sid,'num',def.num.name,def.num.icon,d.color,-11,TALENT_RINGS.outer,2,['p_'+sid+'_0_2'],def.num.desc);
  // 属性小点星链：两条径向链，每链 3 点，依次前置形成可成长路径
  [-11,11].forEach((side,si)=>{
    let prev=sid;
    [205,245,285].forEach((rad,k)=>{
      const a=ATTR_POOL[(i*2+si*3+k)%ATTR_POOL.length],id=`p_${sid}_${si}_${k}`;
      mk(id,'attr',a.name,'','#5ad2e1',side,rad,2,[prev],a.desc,{minor:true,key:a.key,per:a.per});
      prev=id;
    });
  });
  // 中级：拆成 A / B 两个分支，均保留 Icon
  mk('f_'+sid,'shape',def.shape.name,def.shape.icon,'#c896ff',0,TALENT_RINGS.outer,1,['a_'+sid],def.shape.desc);
  mk('f2_'+sid,'shapeB',bb.s,bb.si,'#5ee0be',11,TALENT_RINGS.outer,1,['p_'+sid+'_1_2'],
     `分支 B · 扩张路线：${d.name}伤害 +25%、作用规模 +18%（范围 / 目标数 / 光束长度），与分支 A 可兼修。`);
  // 每个分支各自延伸一个终极形态（均保留 Icon）
  mk('u_'+sid,'ultimate',def.ult.name,def.ult.icon,'#ff9b42',0,TALENT_RINGS.far,1,['f_'+sid],def.ult.desc);
  mk('u2_'+sid,'ultimateB',bb.u,bb.ui,'#ffc45c',11,TALENT_RINGS.far,1,['f2_'+sid],
     `终极 B · 饱和覆盖：${d.name}伤害再 +45%、作用规模再 +28%。`);
  // 主属性小点（路过节点）：置于起点与重要节点之间的 pass 层，是形态 A 的前置
  const am=def.attr;
  mk('a_'+sid,'attr',am.name,'','#5ad2e1',0,TALENT_RINGS.pass,2,[sid],am.desc,
     {minor:true,key:am.key,per:am.per});
});
const TALENT_NODE_BY_ID={};TALENT_NODES.forEach(n=>TALENT_NODE_BY_ID[n.id]=n);
const TALENT_VIEW={scale:1,x:0,y:0,sel:'core',drag:null,bound:false};
function nodeMax(id){const n=TALENT_NODE_BY_ID[id];return n?n.max:TALENT_MAX;}
/* 前置判定：中枢 core（max=0，不可投资）视为天然激活，避免技能起点被卡死 */
function needMet(n){return n.need.every(p=>p==='core'||talentRank(p)>0);}

/* 把已分配天赋换算为开局效果（每次开局重建，避免跨局残留） */
function applyTalents(){
  const t={dmg:1,rate:1,cd:1,speed:1,hp:1,rage:1,exp:1,dr:0,power:1,critrate:0,critdmg:1.5,skill:{},shape:{},
           shieldRate:0,shieldBreakHeal:0};
  for(const id of SKILL_IDS){
    const def=TALENT_DEFS[id];
    t.skill[id]=1+def.num.per*talentRank('n_'+id);
    // 分支 B / 终极 B：该技能伤害扩张（范围扩张见 skillArea）
    const b=talentRank('f2_'+id),b2=talentRank('u2_'+id);
    if(b||b2)t.skill[id]*=1+.25*b+.45*b2;
    t.shape[id]={f:talentRank('f_'+id),u:talentRank('u_'+id),b,b2};
  }
  // 所有属性节点（旧 a_ 主属性、新增星链小点、中枢小点）统一累加
  for(const n of TALENT_NODES){
    if(n.type!=='attr'||!n.key)continue;
    const r=talentRank(n.id);if(!r)continue;
    const v=Math.abs(n.per)*r;
    if(n.key==='cd')t.cd=Math.max(.40,t.cd*(1-v));
    else if(n.key==='dr')t.dr=Math.min(.6,t.dr+v);
    else if(n.key==='critrate')t.critrate=Math.min(.75,t.critrate+v);
    else if(n.key==='critdmg')t.critdmg=Math.min(4,t.critdmg+v);
    else t[n.key]=(t[n.key]||1)*(1+n.per*r);
  }
  if(t.shape.heal.f)t.shieldRate=.5;
  if(t.shape.heal.u)t.shieldBreakHeal=20;
  return applyChips(t);   // 核心芯片词缀叠加在天赋之上
}
function shapeOn(id,kind){return G.tal&&G.tal.shape[id]&&G.tal.shape[id][kind]>0;}
/* 分支 B 的范围倍率：让「扩张路线」真实改变技能作用规模 */
function skillArea(id){
  const s=G.tal&&G.tal.shape&&G.tal.shape[id];
  return s?1+.18*(s.b||0)+.28*(s.b2||0):1;
}
function skillPow(id){return G.tal?(G.tal.skill[id]||1)*G.tal.power:1;}

function talentTransform(){
  document.getElementById('talentWorld').style.transform=
    `translate(${TALENT_VIEW.x}px,${TALENT_VIEW.y}px) scale(${TALENT_VIEW.scale})`;
}
function talentCenter(){
  const vp=document.getElementById('talentViewport');
  TALENT_VIEW.x=vp.clientWidth/2;TALENT_VIEW.y=vp.clientHeight/2;
  TALENT_VIEW.scale=Math.max(.45,Math.min(1.05,Math.min(vp.clientWidth/1160,vp.clientHeight/1050)));
  talentTransform();
}
function showTalentInfo(id){
  const n=TALENT_NODE_BY_ID[id]||TALENT_NODE_BY_ID.core,r=talentRank(n.id);
  const type={core:'中 枢',start:'技 能 起 点',num:'技 能 强 化',attr:'角 色 属 性',
              shape:'技 能 形 态 · A',shapeB:'技 能 形 态 · B',
              ultimate:'终 极 形 态 · A',ultimateB:'终 极 形 态 · B'}[n.type];
  const pre=n.need.filter(x=>x!=='core').map(x=>(TALENT_NODE_BY_ID[x]||{}).name).filter(Boolean);
  document.getElementById('talentInfo').innerHTML=
    `<div class="tiName" style="color:${n.color}">${n.icon?n.icon+' ':''}${n.name}</div>
     <div class="tiType">${type}${n.max?` · ${r} / ${n.max}`:''}</div>
     <div class="tiDesc">${n.desc}</div>
     <div class="tiFoot">${!pre.length?'无前置':`前置：${pre.join('、')}`}${n.max?` · ${r>=n.max?'已满级':'点击投入 1 点'}`:''}</div>`;
}
function renderTalentTree(){
  document.getElementById('talentSub').innerHTML=
    `可用天赋点 <b style="color:#c8b6ff;font-size:18px">${META.points}</b> · 三链径向不交叉 · 属性小点为路过节点 · 重要节点在末端 · 拖动平移 · 滚轮缩放`;
  const world=document.getElementById('talentWorld');
  world.querySelectorAll('.tnode').forEach(n=>n.remove());
  const svg=document.getElementById('talentLinks');
  svg.innerHTML=TALENT_EDGES.map(e=>{
    const a=TALENT_NODE_BY_ID[e.from],b=TALENT_NODE_BY_ID[e.to];
    const ra=e.from==='core'?1:talentRank(e.from),rb=talentRank(e.to);
    const col=rb>0?(ra>0?'rgba(255,209,102,.85)':'rgba(200,180,255,.6)'):
                   (ra>0?'rgba(200,180,255,.35)':'rgba(120,150,180,.16)');
    return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${col}" stroke-width="${rb>0?3:1.6}" />`;
  }).join('');
  TALENT_NODES.forEach(n=>{
    const el=document.createElement('div'),r=talentRank(n.id);
    el.className='tnode'+(n.minor?' minor':'')+(n.type==='core'?' core':'')+(n.type==='start'?' start':'')+
      (n.type==='attr'?' attr':'')+(n.type==='shape'?' shape':'')+(n.type==='shapeB'?' branchB':'')+
      (n.type==='ultimate'?' ultimate':'')+(n.type==='ultimateB'?' ultimateB':'')+
      (TALENT_VIEW.sel===n.id?' sel':'');
    el.style.left=n.x+'px';el.style.top=n.y+'px';
    if(n.max){
      const ready=needMet(n);
      if(!ready)el.classList.add('locked');
      else if(r>=n.max)el.classList.add('maxed');
      else if(r>0)el.classList.add('invested');
      else el.classList.add('ready');
    }
    el.innerHTML=n.minor
      ? (n.max?`<div class="rk">${r}</div>`:'')
      : `<div class="ic">${n.icon}</div><div class="nm">${n.name}</div>`+
        (n.max?`<div class="rk">${r}/${n.max}</div>`:'');
    el.onclick=ev=>{ev.stopPropagation();investTalent(n.id);};
    el.onmouseenter=()=>showTalentInfo(n.id);
    el.onmouseleave=()=>showTalentInfo(TALENT_VIEW.sel);
    world.appendChild(el);
  });
  talentTransform();showTalentInfo(TALENT_VIEW.sel);
}
function investTalent(id){
  const n=TALENT_NODE_BY_ID[id];if(!n||!n.max)return;
  TALENT_VIEW.sel=id;
  if(!needMet(n)){showTalentInfo(id);toast('需先点亮前置天赋');return;}
  if(talentRank(id)>=n.max){showTalentInfo(id);toast('该天赋已满级');return;}
  if(META.points<=0){showTalentInfo(id);toast('天赋点不足 · 完成对局升级获得');return;}
  META.talents[id]=talentRank(id)+1;META.points--;saveMeta();
  renderTalentTree();renderMainUI();
  toast(`${n.name} → ${talentRank(id)}/${n.max}`,1000);
}
function bindTalentDrag(){
  const vp=document.getElementById('talentViewport');
  vp.addEventListener('pointerdown',e=>{
    if(e.target.closest('.tnode')||e.target.closest('#talentZoom'))return;
    TALENT_VIEW.drag={sx:e.clientX,sy:e.clientY,x:TALENT_VIEW.x,y:TALENT_VIEW.y};
    vp.classList.add('dragging');vp.setPointerCapture(e.pointerId);
  });
  vp.addEventListener('pointermove',e=>{
    const d=TALENT_VIEW.drag;if(!d)return;
    TALENT_VIEW.x=d.x+(e.clientX-d.sx);TALENT_VIEW.y=d.y+(e.clientY-d.sy);talentTransform();
  });
  const end=()=>{TALENT_VIEW.drag=null;vp.classList.remove('dragging');};
  vp.addEventListener('pointerup',end);vp.addEventListener('pointercancel',end);
  vp.addEventListener('wheel',e=>{
    e.preventDefault();
    const ns=Math.max(.45,Math.min(1.8,TALENT_VIEW.scale*(e.deltaY<0?1.1:1/1.1)));
    const r=vp.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,k=ns/TALENT_VIEW.scale;
    TALENT_VIEW.x=mx-(mx-TALENT_VIEW.x)*k;TALENT_VIEW.y=my-(my-TALENT_VIEW.y)*k;
    TALENT_VIEW.scale=ns;talentTransform();
  },{passive:false});
  document.getElementById('talentZoomIn').onclick=()=>{
    TALENT_VIEW.scale=Math.min(1.8,TALENT_VIEW.scale*1.15);talentTransform();};
  document.getElementById('talentZoomOut').onclick=()=>{
    TALENT_VIEW.scale=Math.max(.45,TALENT_VIEW.scale/1.15);talentTransform();};
  document.getElementById('talentZoomReset').onclick=talentCenter;
}
function openTalent(){
  renderTalentTree();document.getElementById('talentOverlay').classList.add('show');
  if(!TALENT_VIEW.bound){bindTalentDrag();TALENT_VIEW.bound=true;}
  requestAnimationFrame(talentCenter);
}
function closeTalent(){
  document.getElementById('talentOverlay').classList.remove('show');
  renderMainUI();renderChapterSelect();
}
function resetTalents(){
  let spent=0;
  for(const n of TALENT_NODES)spent+=talentRank(n.id);
  if(!spent){toast('尚未分配天赋点');return;}
  for(const n of TALENT_NODES)delete META.talents[n.id];
  META.points+=spent;saveMeta();renderTalentTree();renderMainUI();
  toast(`已返还 ${spent} 点天赋`,1200);
}
function renderChapterSelect(){
  if(G.chapter>G.unlocked)G.chapter=G.unlocked;
  G.chapterView=Math.max(0,Math.min(G.unlocked,G.chapterView));
  const v=G.chapterView,canNav=G.unlocked>=1;  // 通关第 1 关后即可左右切换
  document.getElementById('chapterNav').classList.toggle('noNav',!canNav);
  document.getElementById('chapterPrev').classList.toggle('off',v<=0);
  document.getElementById('chapterNext').classList.toggle('off',v>=G.unlocked);
  const wrap=document.getElementById('chapters');wrap.innerHTML='';
  // 只展示当前关与下一关两张卡
  [v,v+1].forEach(i=>{
    if(i>=CHAPTERS.length){
      const done=document.createElement('div');
      done.className='chapter done';
      done.innerHTML=`<div class="cno"><span>下一关</span></div>
        <div class="cico">🏆</div><div class="cnm" style="color:#ffd166">全部通关</div>
        <div class="csub">已解锁全部 ${CHAPTERS.length} 个关卡</div>`;
      done.onclick=()=>toast('已通关全部关卡',1000);
      wrap.appendChild(done);return;
    }
    const c=CHAPTERS[i],t=TERRAIN[c.terrain],locked=i>G.unlocked;
    const stars='★'.repeat(c.stars)+'☆'.repeat(5-c.stars);
    const el=document.createElement('div');
    el.className='chapter'+(G.chapter===i&&!locked?' sel':'')+(locked?' locked':'');
    el.style.setProperty('--csel',c.color);
    el.innerHTML=`<div class="cno"><span>${i===v?'当前关卡':'下一关'} ${i+1}</span><span class="cstar">${stars}</span></div>
      <div class="cico">${locked?'🔒':(c.boss?'👹':t.icon)}</div>
      <div class="cnm" style="color:${locked?'#8899aa':(c.boss?'#ff6b6b':c.color)}">${locked?'未解锁':c.name}</div>
      <div class="csub" style="${!locked&&c.boss?'color:#ff9b9b':''}">${locked?`通关第 ${i} 关后解锁`:c.sub}</div>`;
    el.onclick=()=>{
      if(locked){toast(`通关第 ${i} 关后解锁本关`,1100);return;}
      G.chapter=i;renderChapterSelect();
    };
    wrap.appendChild(el);
  });
}
document.getElementById('chapterPrev').onclick=()=>{
  if(G.unlocked<1||G.chapterView<=0)return;
  G.chapterView--;G.chapter=G.chapterView;renderChapterSelect();
};
document.getElementById('chapterNext').onclick=()=>{
  if(G.unlocked<1||G.chapterView>=G.unlocked)return;
  G.chapterView++;G.chapter=G.chapterView;renderChapterSelect();
};
function cycleSpeed(){
  G.speedIdx=(G.speedIdx+1)%SPEEDS.length;
  document.getElementById('speedVal').textContent=SPEEDS[G.speedIdx]+'×';
  toast('战斗速度 '+SPEEDS[G.speedIdx]+'×',700);
}
document.getElementById('speedBtn').onclick=cycleSpeed;

/* 强化状态面板：点击状态按钮或构筑栏图标打开，打开时暂停 */
function renderStatus(){
  if(G.cur!==LOCAL_IDX){withCur(LOCAL_IDX,()=>renderStatus());return;}
  const h=curHero(),t=TERRAIN[G.terrain];
  const spent=TALENT_NODES.reduce((a,n)=>a+talentRank(n.id),0);
  const shapes=[];
  for(const id of SKILL_IDS){
    if(shapeOn(id,'f'))shapes.push(TALENT_DEFS[id].shape.name);
    if(shapeOn(id,'u'))shapes.push(TALENT_DEFS[id].ult.name);
    if(shapeOn(id,'b'))shapes.push((BRANCH_B[id]||BRANCH_B.explosion).s);
    if(shapeOn(id,'b2'))shapes.push((BRANCH_B[id]||BRANCH_B.explosion).u);
  }
  const chipNames=META.core.map(p=>{
    const c=META.chips.find(x=>x.uid===p.uid);return c?chipTemplate(c).icon+' '+chipTemplate(c).name:null;
  }).filter(Boolean);
  document.getElementById('statusHeroLine').innerHTML=
    `${h.icon} ${h.name} · ${h.skins[G.skin].name} · 等级 ${G.level} · 第 ${G.wave} 波 · ${t.icon} ${t.name}
     <br><span style="color:${h.ultimate.color}">大招 ${h.ultimate.icon} ${h.ultimate.name}：${h.ultimate.desc}</span>
     <br><span style="color:#c8b6ff">局外天赋 ${spent} 点${shapes.length?' · 已激活形态：'+shapes.join('、'):''}</span>
     <br><span style="color:#8a7bff">核心芯片 ${chipNames.length} 枚${chipNames.length?'：'+chipNames.join('、'):'（未装配）'}</span>`;
  document.getElementById('statusStats').innerHTML=`
    <div class="st"><div class="sl">当前地形</div><div class="sv" style="color:${t.color}">${t.icon} ${t.name}</div></div>
    <div class="st"><div class="sl">角色生命</div><div class="sv" style="color:#ff7a5b">${Math.ceil(G.hp)} / ${G.maxHp}</div></div>
    <div class="st"><div class="sl">大招蓄力</div><div class="sv" style="color:#ffd166">${Math.floor(G.rage)} / ${G.rageMax} 击杀 · ${G.ultUsed}/${CFG.ultMaxUses} 次</div></div>
    <div class="st"><div class="sl">大招</div><div class="sv" style="color:${h.ultimate.color};font-size:13px">${h.ultimate.icon} ${h.ultimate.name}</div></div>
    <div class="st"><div class="sl">子弹伤害</div><div class="sv" style="color:#ffd166">${G.dmg}</div></div>
    <div class="st"><div class="sl">暴击率</div><div class="sv" style="color:#fff36e">${Math.round((G.tal.critrate||0)*100)}%</div></div>
    <div class="st"><div class="sl">暴击伤害</div><div class="sv" style="color:#fff36e">${Math.round((G.tal.critdmg||1.5)*100)}%</div></div>
    <div class="st"><div class="sl">射击间隔</div><div class="sv" style="color:#ffd166">${G.fireInt.toFixed(2)}s</div></div>
    <div class="st"><div class="sl">累计击杀</div><div class="sv" style="color:#7ee081">${G.kills}</div></div>
    <div class="st"><div class="sl">炮台校准</div><div class="sv" style="color:#ff9b42">${G.buffs.buff_dmg} 次</div></div>
    <div class="st"><div class="sl">超载装填</div><div class="sv" style="color:#ffd166">${G.buffs.buff_rate} 次</div></div>
    <div class="st"><div class="sl">应急治疗</div><div class="sv" style="color:#7ee081">${G.buffs.buff_hp} 次</div></div>
    <div class="st"><div class="sl">移动速度</div><div class="sv" style="color:#4fc3ff">${(h.moveSpeed*(G.tal?G.tal.speed:1)).toFixed(1)}</div></div>`;
  // 只显示已选择的强化，未选的不显示
  const box=document.getElementById('statusSkills');box.innerHTML='';
  const picked=SKILL_IDS.filter(id=>skillLevel(id)>0);
  if(!picked.length){
    box.innerHTML='<div class="sskill emptyHint">尚未选择技能强化 · 升级时可解锁</div>';
  }else picked.forEach(id=>{
    const lv=skillLevel(id),def=SKILLS[id];
    const el=document.createElement('div');el.className='sskill';
    el.innerHTML=`<div class="si">${def.icon}</div><div class="sb">
      <div class="sn" style="color:${def.color||'#dbe7f2'}">${def.name}<span class="slv">LV ${lv}</span></div>
      <div class="sd">${def.desc(lv)}</div></div>`;
    box.appendChild(el);
  });
  // 联动同样只显示已激活的组合
  const lb=document.getElementById('statusLinks');lb.innerHTML='';
  const activeLinks=SYNERGIES.filter(s=>synergyActive(s));
  if(!activeLinks.length){
    lb.innerHTML='<div class="sskill emptyHint">尚未激活联动 · 组合特定技能可触发</div>';
  }else activeLinks.forEach(s=>{
    const need=s.need.concat(s.any||[]).map(id=>`${SKILLS[id].icon}${SKILLS[id].name}`).join(' + ');
    const el=document.createElement('div');el.className='sskill';
    el.innerHTML=`<div class="si">${s.icon}</div><div class="sb">
      <div class="sn" style="color:#ff9bd0">${s.name}<span class="slv">✓ 已激活</span></div>
      <div class="sd">${s.desc}<br><span style="color:var(--orange)">组合：${need}</span></div></div>`;
    lb.appendChild(el);
  });
}
function openStatus(){
  if(G.state==='menu'||G.state==='gameover'||G.state==='victory'||G.state==='upgrade')return;
  G.statusReturn=G.state;
  G.state='status';
  renderStatus();
  document.getElementById('statusOverlay').classList.add('show');
}
function closeStatus(){
  document.getElementById('statusOverlay').classList.remove('show');
  if(G.statusReturn==='upgrade'){
    G.state='upgrade';
    document.getElementById('upgradeOverlay').classList.add('show');
  }else G.state=G.statusReturn||'playing';
  G.statusReturn=null;
}
/* 升级时「暂时关闭」：暂存升级面板，打开构筑查看，关闭后回到三选一 */
function openStatusFromUpgrade(){
  document.getElementById('upgradeOverlay').classList.remove('show');
  G.statusReturn='upgrade';G.state='status';
  renderStatus();
  document.getElementById('statusOverlay').classList.add('show');
}
document.getElementById('statusBtn').onclick=openStatus;
document.getElementById('closeStatusBtn').onclick=closeStatus;
document.getElementById('peekBtn').onclick=openStatusFromUpgrade;

/* 地形详情：点击左上角地形图标打开，展示描述与本局有利强化 */
function renderTerrain(){
  const t=TERRAIN[G.terrain];
  document.getElementById('terrainHero').innerHTML=`
    <div class="ti">${t.icon}</div>
    <div><div class="tn" style="color:${t.color}">${t.name}</div>
      <div class="tt">本局随机地形 · 效果已实时生效</div></div>`;
  document.getElementById('terrainDesc').innerHTML=t.desc;
  const box=document.getElementById('terrainEffects');box.innerHTML='';
  const add=(nm,vl,cls)=>{const el=document.createElement('div');el.className='teffect '+cls;
    el.innerHTML=`<div class="tnm">${nm}</div><div class="tvl">${vl}</div>`;box.appendChild(el);};
  t.good.forEach(id=>{
    if(id==='bullet')add('🎯 炮台子弹','子弹伤害 ×1.30','good');
    else if(id==='rate')add('⚙️ 射击速度','装填更快，射速 ×1.18','good');
    else if(id==='cd')add('⏱ 技能冷却','冷却 ×1.12（实际不利）','bad');
    else{const m=t.mods[id];add(`${SKILLS[id].icon} ${SKILLS[id].name}`,`伤害 / 范围 / 时长 ×${m.toFixed(2)}`,'good');}
  });
  t.bad.forEach(id=>{
    if(id==='bullet')add('🎯 炮台子弹','子弹伤害 ×0.85','bad');
    else if(id==='rate')add('⚙️ 射击速度','装填更慢，射速 ×0.85','bad');
    else if(id==='cd')add('⏱ 技能冷却','冷却 ×1.12，技能更慢','bad');
    else{const m=t.mods[id];add(`${SKILLS[id].icon} ${SKILLS[id].name}`,`伤害 / 范围 / 时长 ×${m.toFixed(2)}`,'bad');}
  });
  if(t.mods.speed!==1)add('🧟 僵尸推进',t.mods.speed<1?`移速 ×${t.mods.speed.toFixed(2)}（更慢，有利）`:`移速 ×${t.mods.speed.toFixed(2)}`,t.mods.speed<1?'good':'bad');
  if(t.mods.cd!==1&&!t.good.includes('cd')&&!t.bad.includes('cd'))add('⏱ 技能冷却',`冷却 ×${t.mods.cd.toFixed(2)}`,t.mods.cd<1?'good':'bad');
  const owned=SKILL_IDS.filter(id=>skillLevel(id)>0&&t.good.includes(id));
  if(owned.length)add('✅ 本局受益构筑',owned.map(id=>SKILLS[id].name).join('、'),'good');
}
function openTerrain(){
  if(G.state==='menu'||G.state==='gameover'||G.state==='victory'||G.state==='upgrade')return;
  G.terrainReturn=G.state;G.state='terrain';renderTerrain();
  document.getElementById('terrainOverlay').classList.add('show');
}
function closeTerrain(){
  document.getElementById('terrainOverlay').classList.remove('show');
  G.state=G.terrainReturn||'playing';G.terrainReturn=null;
}
document.getElementById('terrainBtn').onclick=openTerrain;
document.getElementById('closeTerrainBtn').onclick=closeTerrain;

/* 技能联动详情：点击构筑栏已选技能，展示该技能参与的所有联动 */
function openSkillLinks(id){
  if(G.state==='menu'||G.state==='gameover'||G.state==='victory'||G.state==='upgrade')return;
  if(!id||skillLevel(id)<=0)return;
  G.skillReturn=G.state;G.state='skill';G.skillView=id;
  renderSkillLinks();
  document.getElementById('skillOverlay').classList.add('show');
}
function closeSkillLinks(){
  document.getElementById('skillOverlay').classList.remove('show');
  G.state=G.skillReturn||'playing';G.skillReturn=null;
}
function renderSkillLinks(){
  const id=G.skillView,def=SKILLS[id],lv=skillLevel(id);
  document.getElementById('skillHero').innerHTML=
    `<div class="si" style="filter:drop-shadow(0 4px 14px ${def.color})">${def.icon}</div>
     <div><div class="sn" style="color:${def.color}">${def.name}</div>
     <div class="sk">LV ${lv} · ${def.kind||'强化'} · ${def.desc(lv)}</div></div>`;
  // 找出该技能参与的所有联动
  const related=SYNERGIES.filter(s=>s.need.includes(id)||(s.any&&s.any.includes(id)));
  const box=document.getElementById('skillLinks');
  if(!related.length){box.innerHTML='<div class="linkCard"><div class="lcDesc">该技能暂无联动组合，尝试搭配其他技能解锁额外效果。</div></div>';return;}
  box.innerHTML='';
  related.forEach(s=>{
    const on=synergyActive(s);
    const reqs=s.need.concat(s.any||[]);
    let needHtml='需要：';
    needHtml+=s.need.map(x=>`<span class="${skillLevel(x)>0?'ok':'miss'}">${SKILLS[x].icon}${SKILLS[x].name}${skillLevel(x)>0?' ✓':''}</span>`).join(' + ');
    if(s.any)needHtml+=`（任一：${s.any.map(x=>`<span class="${skillLevel(x)>0?'ok':'miss'}">${SKILLS[x].icon}${SKILLS[x].name}${skillLevel(x)>0?' ✓':''}</span>`).join(' / ')}）`;
    const el=document.createElement('div');el.className='linkCard'+(on?' on':'');
    el.innerHTML=`<div class="lcHead"><span class="lcIco">${s.icon}</span>
      <span class="lcName">${s.name}</span>
      <span class="lcBadge">${on?'✓ 已激活':'未激活'}</span></div>
      <div class="lcDesc">${s.desc}</div><div class="lcNeed">${needHtml}</div>`;
    box.appendChild(el);
  });
}
document.getElementById('closeSkillBtn').onclick=closeSkillLinks;

/* ============================================================
   13. GAME FLOW
   ============================================================ */
function resetGame(){
  for(const z of G.zombies)scene.remove(z.grp);
  for(const b of G.bullets){scene.remove(b.m);b.m.material.dispose();}
  for(const e of G.effects)scene.remove(e.mesh);
  for(const z of G.zones)scene.remove(z.m);
  for(const n of G.nums)scene.remove(n.sp);
  for(const s of G.enemyShots){removeShot(s.m);}
  for(const l of G.lasers){scene.remove(l.m);disposeObj(l.m);}
  for(const g of G.magnets){scene.remove(g.core);scene.remove(g.ring);}
  for(const p of G.players){for(const d of p.drones)scene.remove(d.m);}
  for(const p of G.players){withCur(p.idx,()=>clearFocus());}
  G.zombies=[];G.bullets=[];G.effects=[];G.zones=[];G.nums=[];
  G.enemyShots=[];G.lasers=[];G.magnets=[];
  G.statusReturn=null;
  G.terrainReturn=null;
  G.terrain=CHAPTERS[G.chapter].terrain;  // 地形由所选关卡决定
  G.diff=CHAPTERS[G.chapter];             // 关卡难度倍率
  applyTerrainVisual();
  CFG.defenseZ=0.2;CFG.turretZ=2;
  if(defenseLine)defenseLine.position.z=CFG.defenseZ;
  if(turretPad)turretPad.position.z=CFG.turretZ;
  if(padGlowRing)padGlowRing.position.z=CFG.turretZ;
  G.wave=0;G.shake=0;G.ultShowUntil=0;G.clearHoldAt=0;G.chainQ.length=0;
  document.getElementById('waveBanner').classList.remove('show');
  // 逐位玩家重置：天赋、血量、伤害、射速、技能与外观
  for(const p of G.players)resetPlayerFor(p);
  renderSkillBar._key=null;renderSkillBar._lkey=null;
  document.getElementById('statusOverlay').classList.remove('show');
  document.getElementById('terrainOverlay').classList.remove('show');
  document.getElementById('skillOverlay').classList.remove('show');
  G.skillReturn=null;G.skillView=null;
  renderSkillBar();updateHeroTags();updateHUD();
}
/* 单个玩家的开局状态重置（本地玩家用本机天赋，远程玩家用其上报的构筑） */
function resetPlayerFor(p){
  withCur(p.idx,()=>{
    const h=HEROES[p.hero]||HEROES.fortress;
    G.eliminated=false;
    G.skills={};G.cd={};G.skillFlash={};G.buffs={buff_dmg:0,buff_rate:0,buff_hp:0};
    G.links=[];G.synergyFx={};G.iceBursting=false;G.picks=null;
    for(const d of G.drones)scene.remove(d.m);
    G.drones=[];
    G.tal=p.tal||applyTalents();G.shield=0;
    // 大招按击杀数蓄力；蓄力效率（天赋/芯片）降低所需击杀数，单局次数硬上限 2 次
    G.rageMax=Math.max(60,Math.round(CFG.ultKills/(G.tal.rage||1)));
    G.ultUsed=0;G.rage=0;G.ultBuff=null;
    G.maxHp=Math.round(h.hp*G.tal.hp);G.hp=G.maxHp;G.level=1;G.exp=0;G.expNeed=CFG.expBase;G.kills=0;
    G.pendingLevels=0;G.fireTimer=0;G.turretX=0;G.focusCd=0;G.moveDir=0;
    G.dmg=Math.round(h.damage*G.tal.dmg);G.fireInt=Math.max(.06,h.fireInterval/G.tal.rate);
    if(G.ultAura){G.ultAura.visible=false;G.ultAura.position.x=0;}
    if(p.turret){p.turret.head.rotation.y=0;p.turret.root.position.x=0;p.turret.root.position.z=CFG.turretZ;p.turret.root.visible=true;}
    applySkinFor(p);
    // 局外天赋：对应技能以强化后的等级开局，仍可在局内继续升级
    // （本地玩家读本机天赋存档；远程玩家读其加入时上报的构筑）
    for(const id of SKILL_IDS){
      const r=p.remote?((p.remoteSkills&&p.remoteSkills[id])||0):talentRank(id);
      if(r>0){G.skills[id]=r;G.cd[id]=0;}
    }
    // 核心芯片「武装预装」词缀：对应技能开局等级 +1
    for(const id in (G.tal.startSkill||{})){
      if(G.tal.startSkill[id]>0)G.skills[id]=Math.min(CFG.maxLevel,(G.skills[id]||0)+G.tal.startSkill[id]);
    }
    if(!G.skills[h.startSkill])G.skills[h.startSkill]=1;
    syncDrones();refreshLinks();
  });
}
function startGame(){
  initAudio();resetGame();
  document.getElementById('mainOverlay').classList.remove('show');
  document.getElementById('createOverlay').classList.remove('show');
  document.getElementById('talentOverlay').classList.remove('show');
  document.getElementById('endOverlay').classList.remove('show');
  startWave(1);
}
function endGame(win){
  if(G.state==='victory'||G.state==='gameover')return;  // 防止一帧内多次结算局外经验
  G.state=win?'victory':'gameover';
  detectOrientation();
  document.getElementById('toast').style.opacity='0';
  const t=document.getElementById('endTitle');
  t.textContent=win?'防 线 稳 固':'防 线 失 守';
  t.style.background=win?'linear-gradient(90deg,#7ee0ff,#4fc3ff)':'linear-gradient(90deg,#ffd166,#ff9b42,#ff6b4a)';
  // 通关解锁下一关（上限为最后一关），并持久化
  if(win&&G.chapter<CHAPTERS.length-1){
    const next=G.chapter+1;
    if(next>G.unlocked){G.unlocked=next;saveUnlocked(G.unlocked);}
  }
  const ch=CHAPTERS[G.chapter];
  // 通关奖励核心芯片：仅通关第 3 关起掉落；每关 1~3 枚，Boss 卡点关有更高概率产出红品质
  let chipLine='';
  if(win&&G.chapter+1>=CORE_CENTER_NEED){
    const n=1+Math.floor(Math.random()*3);
    const got=grantChips(n,{boss:!!ch.gate});
    chipLine=`<div style="margin-top:6px;color:#c8b6ff">获得核心芯片 ×${got.length}（${got.map(c=>chipQ(c).name+'·'+chipTemplate(c).name).join('、')}）· 可在主界面「核心芯片」中装配或合成</div>`;
  }
  document.getElementById('endSub').textContent=win
    ?`关卡 ${G.chapter+1} · ${ch.name} 已通关`:'角色被僵尸击倒';
  // 局外经验结算：按波次、击杀与胜负发放，并乘以关卡进度系数；
  // 后期高关卡的单局收益同步走高，抵消高等级门槛，避免「越打越慢」
  const totalKills=G.players.reduce((a,p)=>a+(p.kills||0),0);
  const prog=1+G.chapter*.07;
  const gain=Math.round((50+G.wave*9+totalKills*.65+(win?75:0))*prog);
  const ups=metaAddExp(gain);
  const need=metaNeed(META.level);
  const mate=G.players.find(p=>p.idx!==LOCAL_IDX);
  const mateLine=mate?`<div style="margin-top:6px;color:#7ee0ff">队友 ${mate.name} · 击杀 <b>${mate.kills}</b> · 等级 <b>${mate.level}</b> · 剩余生命 <b>${Math.ceil(mate.hp)}</b></div>`:'';
  const stats=withCur(LOCAL_IDX,()=>({
    hero:curHero(),level:G.level,kills:G.kills,hp:G.hp,exp:G.exp,expNeed:G.expNeed
  }));
  document.getElementById('endStats').innerHTML=
    `${TERRAIN[ch.terrain].icon} ${ch.name} · ${stats.hero.icon} ${stats.hero.name} · 第 <b>${G.wave}</b> 波 · 等级 <b>${stats.level}</b> · 击杀 <b>${stats.kills}</b> · 剩余生命 <b>${Math.ceil(stats.hp)}</b>
     <div style="margin-top:10px;color:#c8b6ff">局外经验 +${gain}（关卡进度 ×${prog.toFixed(2)}）${ups.length?` · 升至 LV ${ups[ups.length-1]}，获得 <b style="color:#ffd166">${ups.length}</b> 点天赋`:''}</div>
     <div style="margin-top:6px;color:var(--dim)">当前可用天赋点 <b style="color:#c8b6ff;font-size:16px">${META.points}</b> · LV ${META.level} 经验 ${META.exp}/${need}（距升级 ${Math.max(0,need-META.exp)}）</div>
     ${mateLine}${chipLine}`;
  renderMainUI();renderTalentTree();
  // 胜利且非最后一关 → 显示「下一关」
  const nextBtn=document.getElementById('nextBtn');
  nextBtn.style.display=(win&&G.chapter<CHAPTERS.length-1)?'inline-block':'none';
  nextBtn.onclick=()=>{G.chapter=Math.min(CHAPTERS.length-1,G.chapter+1);G.chapterView=G.chapter;startGame();};
  document.getElementById('endOverlay').classList.add('show');
  win?SFX.win():SFX.lose();
}

/* ============================================================
   14. INPUT
   ============================================================ */
document.getElementById('startBtn').onclick=startGame;
document.getElementById('restartBtn').onclick=startGame;
document.getElementById('ultBtn').onclick=()=>{ if(NET.role==='guest')netCmd({type:'ult'}); else castUltimate(); };
/* 创角确认：写入存档后进入主界面 */
document.getElementById('createBtn').onclick=()=>{
  META.created=true;META.hero=G.hero;META.skin=G.skin;saveMeta();
  G.unlocked=META.unlocked;G.chapter=G.unlocked;G.chapterView=G.unlocked;
  document.getElementById('createOverlay').classList.remove('show');
  document.getElementById('mainOverlay').classList.add('show');
  applySkin();renderMainUI();renderChapterSelect();updateHeroTags();
  toast(`欢迎，${HEROES[G.hero].name}`,1200);
};
/* 主界面入口 */
document.getElementById('recreateBtn').onclick=()=>{
  G.hero=META.hero;G.skin=META.skin;renderCharSelect();
  document.getElementById('mainOverlay').classList.remove('show');
  document.getElementById('createOverlay').classList.add('show');
};
/* 重置账号：清空全部局外存档（META + 旧版遗留 key）并回到创角界面。
   危险操作 → 两击确认：首次点击进入警示态（4 秒倒计时恢复），期间再次点击才执行 */
let resetArmUntil=0,resetArmTimer=0;
function resetAccount(){
  try{localStorage.removeItem(META_KEY);}catch(e){}
  try{localStorage.removeItem('zombieLine_unlocked_v1');}catch(e){}
  Object.assign(META,loadMeta());           // 空档重新加载 → 全新默认结构
  G.hero=META.hero;G.skin=META.skin;
  renderCharSelect();
  document.getElementById('mainOverlay').classList.remove('show');
  document.getElementById('createOverlay').classList.add('show');
  toast('账号已重置 · 全部存档已清空',2200);
}
document.getElementById('resetAccountBtn').onclick=()=>{
  const b=document.getElementById('resetAccountBtn');
  const armed=()=>{b.classList.remove('armed');b.textContent='⚠ 重 置 账 号';};
  if(Date.now()<resetArmUntil){
    resetArmUntil=0;clearTimeout(resetArmTimer);armed();resetAccount();return;
  }
  resetArmUntil=Date.now()+4000;
  b.classList.add('armed');b.textContent='再次点击确认 · 全部进度将清空！';
  resetArmTimer=setTimeout(()=>{resetArmUntil=0;armed();},4000);
};
document.getElementById('talentBtn').onclick=openTalent;
document.getElementById('closeTalentBtn').onclick=closeTalent;
document.getElementById('resetTalentBtn').onclick=resetTalents;
document.getElementById('codexBtn').onclick=openCodex;
document.getElementById('closeCodexBtn').onclick=closeCodex;
// 统一 UI 点击反馈：所有主按钮与图鉴分类页签
document.addEventListener('pointerdown',e=>{
  if(e.target.closest('.btn,.codexTab,.skin'))SFX.click();
});
document.getElementById('menuBtn').onclick=()=>{
  document.getElementById('endOverlay').classList.remove('show');
  document.getElementById('mainOverlay').classList.add('show');
  G.state='menu';
  G.chapterView=G.unlocked;G.chapter=G.unlocked;  // 回到最新解锁的关卡
  renderChapterSelect();renderMainUI();
};
addEventListener('keydown',e=>{
  if(e.code==='Escape'){
    if(document.getElementById('talentOverlay').classList.contains('show')){closeTalent();return;}
    if(document.getElementById('coreOverlay').classList.contains('show')){closeCore();return;}
    if(document.getElementById('codexOverlay').classList.contains('show')){closeCodex();return;}
    if(G.state==='status'){closeStatus();return;}
    if(G.state==='terrain'){closeTerrain();return;}
    if(G.state==='skill'){closeSkillLinks();return;}
    if(G.state==='playing'){G.state='paused';document.getElementById('pauseOverlay').classList.add('show');}
    else if(G.state==='paused'){G.state='playing';document.getElementById('pauseOverlay').classList.remove('show');}
    return;
  }
  if((e.key==='r'||e.key==='R')&&G.state==='playing'){
    if(NET.role==='guest')netCmd({type:'ult'});else castUltimate();
    return;
  }
  let n=parseInt(e.key,10);
  if(e.code==='Digit0'||e.key==='0')n=10;   // 0 键映射第 10 技能（闪电链）
  if(n>=1&&n<=SKILL_IDS.length&&G.state==='playing'){
    if(NET.role==='guest')netCmd({type:'skill',id:SKILL_IDS[n-1]});
    else castSkill(SKILL_IDS[n-1],true);
  }
});
function detectOrientation(){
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
detectOrientation();

/* 虚拟摇杆：左侧圆盘拖动映射为 a/d 横移意图，松手归零 */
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
    knob.style.transform=`translate(${dx}px,${dy}px)`;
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
   ============================================================ */
function animate(){
  requestAnimationFrame(animate);
  const raw=Math.min(clock.getDelta(),.05),dt=raw*SPEEDS[G.speedIdx];
  if(NET.role==='guest'){
    // 访客端：只拉取并渲染权威快照，不运行任何模拟
    netGuestTick(dt);
    netUpdateGuestView(dt);
    renderSkillBar();
  }else{
    if(G.state==='playing'){
      G.time+=dt;updateWave(dt);
      if(G.state==='playing'){
        updateZombies(dt);
        if(G.state==='playing'){
          updateTurret(dt);updateBullets(dt);updateSkills(dt);updateEnemyShots(dt);updateUltBuff(dt);
        }
      }
      updateFX(dt);updateChainQ(dt);renderSkillBar();
      // 大招表现结束后补弹此前累积的三选一（大招击杀产生的升级）
      if(G.ultShowUntil&&G.time>=G.ultShowUntil){
        G.ultShowUntil=0;
        if(G.cur===LOCAL_IDX&&G.state==='playing'&&G.pendingLevels>0)showUpgrade();
      }
    }
    netHostTick(dt);
  }
  if(G.shake>0){
    G.shake=Math.max(0,G.shake-dt*2.4);
    camera.position.copy(camBase).add(new THREE.Vector3(
      (Math.random()-.5)*G.shake,(Math.random()-.5)*G.shake,(Math.random()-.5)*G.shake*.6));
    camera.lookAt(camTarget);
  }else if(camera.position.distanceToSquared(camBase)>.0001){
    camera.position.copy(camBase);camera.lookAt(camTarget);
  }
  renderer.render(scene,camera);
}
G.unlocked=loadUnlocked();G.chapter=G.unlocked;G.chapterView=G.unlocked;
G.hero=META.hero;G.skin=META.skin;
renderCharSelect();renderChapterSelect();buildSkillBar();updateHeroTags();updateHUD();renderMainUI();applySkin();
['createOverlay','mainOverlay'].forEach(id=>document.getElementById(id).classList.remove('show'));
document.getElementById(META.created?'mainOverlay':'createOverlay').classList.add('show');
animate();
