/* 补丁 v3-A：
   1) 大招时序：大招表现先播，再弹 3 选 1。
     根因：ultFortress() 循环击杀 → killZombie → addExp → showUpgrade() 当帧弹窗，
     把大招的 beamFX/ringFX 表现盖住。修复：加大招表现锁 G.ultShowUntil，
     表现期内 addExp 只累积 pendingLevels 不弹窗，表现结束后由主循环统一触发。
   2) 核心芯片解锁：第 5 关 → 第 3 关（常量 + 全部相关文案）。 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');const orig=h;
function rep(oldS,newS,tag){
  const n=h.split(oldS).length-1;
  if(n!==1)throw new Error('['+tag+'] 锚点数量='+n+'（应为1）');
  h=h.replace(oldS,newS);console.log('OK',tag);
}

/* ============ 1. 大招表现先于 3 选 1 ============ */
// 1a. G 顶层加大招表现锁时间戳字段
rep(`  shake:0, time:0, statusReturn:null,`,
    `  shake:0, time:0, statusReturn:null, ultShowUntil:0,  // 大招表现期：期内延迟三选一弹窗`,
    'G 新增 ultShowUntil 字段');

// 1b. castUltimate 释放时设置表现期结束时间（堡垒 1.4s 覆盖轨道炮全屏表现；游骑 0.9s）
rep(`  G.ultUsed++;G.rage=0;
  if(G.hero==='fortress')ultFortress();else ultRanger();
  updateHUD();`,
    `  G.ultUsed++;G.rage=0;
  // 大招表现期：先完整播放特效与结算，再弹升级三选一（堡垒轨道炮表现更久）
  G.ultShowUntil=G.time+(G.hero==='fortress'?1.4:.9);
  if(G.hero==='fortress')ultFortress();else ultRanger();
  updateHUD();`,
    'castUltimate 设置表现期');

// 1c. addExp：表现期内只累积待升级次数，不弹窗
rep(`  if(G.pendingLevels>0){
    // 本地玩家：直接弹出三选一；远程玩家：由房主生成候选并随快照下发
    if(G.cur===LOCAL_IDX&&G.state!=='upgrade')showUpgrade();
    else if(!G.picks)G.picks=rollPicks();
  }`,
    `  if(G.pendingLevels>0){
    // 大招表现期：先让特效播完，暂不弹窗（pendingLevels 会保留，表现结束后统一弹出）
    if(G.time<(G.ultShowUntil||0)){
      if(!G.picks)G.picks=rollPicks();
    }
    // 本地玩家：直接弹出三选一；远程玩家：由房主生成候选并随快照下发
    else if(G.cur===LOCAL_IDX&&G.state!=='upgrade')showUpgrade();
    else if(!G.picks)G.picks=rollPicks();
  }`,
    'addExp 表现期延迟弹窗');

// 1d. 主循环：表现期结束后，若仍有待升级则补弹
rep(`      updateFX(dt);renderSkillBar();
    }
    netHostTick(dt);`,
    `      updateFX(dt);renderSkillBar();
      // 大招表现结束后补弹此前累积的三选一（大招击杀产生的升级）
      if(G.ultShowUntil&&G.time>=G.ultShowUntil){
        G.ultShowUntil=0;
        if(G.cur===LOCAL_IDX&&G.state==='playing'&&G.pendingLevels>0)showUpgrade();
      }
    }
    netHostTick(dt);`,
    '主循环表现结束后补弹');

// 1e. resetGame 清除表现锁
rep(`  G.wave=0;G.shake=0;
  document.getElementById('waveBanner').classList.remove('show');`,
    `  G.wave=0;G.shake=0;G.ultShowUntil=0;
  document.getElementById('waveBanner').classList.remove('show');`,
    'resetGame 清除表现锁');

/* ============ 2. 核心芯片解锁第 5 关 → 第 3 关 ============ */
rep(`const CORE_CENTER_NEED=5;`,`const CORE_CENTER_NEED=3;`,'核心解锁常量 5→3');
// 源码注释
rep(`   核心芯片：5×5 网格，四角永久封闭；通关第 5 关解锁核心系统与中心 3×3 共 9 格；`,
    `   核心芯片：5×5 网格，四角永久封闭；通关第 3 关解锁核心系统与中心 3×3 共 9 格；`,
    '注释 第5→第3关');
// 各 UI 文案
rep(`if(!coreSystemUnlocked()){toast('通关第 5 关后解锁核心芯片系统',1600);return;}`,
    `if(!coreSystemUnlocked()){toast('通关第 3 关后解锁核心芯片系统',1600);return;}`,
    '提示文案A');
rep(`box.innerHTML='<div class="coreEmpty">尚未装配芯片 · 通关第 5 关起掉落，装配后属性汇总在此</div>';return;`,
    `box.innerHTML='<div class="coreEmpty">尚未装配芯片 · 通关第 3 关起掉落，装配后属性汇总在此</div>';return;`,
    '核心空态文案');
rep(`if(!coreSystemUnlocked()){toast('通关第 5 关后解锁核心芯片',1500);return;}`,
    `if(!coreSystemUnlocked()){toast('通关第 3 关后解锁核心芯片',1500);return;}`,
    '放置提示文案');
rep(`bank.innerHTML='<div class="sskill emptyHint">仓库为空 · 通关第 5 关起可获得芯片</div>';`,
    `bank.innerHTML='<div class="sskill emptyHint">仓库为空 · 通关第 3 关起可获得芯片</div>';`,
    '仓库空态文案');
rep(`  // 通关奖励核心芯片：仅通关第 5 关起掉落；每关 1~3 枚，Boss 卡点关有更高概率产出红品质`,
    `  // 通关奖励核心芯片：仅通关第 3 关起掉落；每关 1~3 枚，Boss 卡点关有更高概率产出红品质`,
    '掉落注释同步');

fs.writeFileSync(HTML,h);
fs.writeFileSync('C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/.workbuddy/zd_game.js',
  (h.match(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)||[]).map(m=>m.replace(/^<script[^>]*>|<\/script>$/g,'')).pop());
console.log('\n写入完成 HTML 字节:',Buffer.byteLength(h),'（原',Buffer.byteLength(orig),'）');
