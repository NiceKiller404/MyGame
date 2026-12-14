/* 补丁 v4（本轮三项）：
   1) 跳字三档：numberFX 增加 crit 参数；普通淡化 / 强调保持 / 暴击强化；updateFX 用 alpha 控制透明度
   2) 闪电链：目标选择从"最近"改为"随机"，伤害公式(.82^k)与跳数(3)不变→总伤害不变；半径不足全场兜底
   3) 波次显示：从 topbar 首卡移入 bars 卡片经验条下方，字号放大（大屏32/手机26）
   注意：模板字面量中的 ${ 需写成 \${ 以避免被本脚本插值。 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');const orig=h;
function rep(oldS,newS,tag){
  const n=h.split(oldS).length-1;
  if(n!==1)throw new Error('['+tag+'] 锚点数量='+n+'（应为1）');
  h=h.replace(oldS,newS);console.log('OK',tag);
}

/* ============ 需求1a. numberFX 三档 ============ */
rep(`function numberFX(pos,text,color='#ffd27a',emphasis=false){
  if(G.nums.length>36)return;
  const c=document.createElement('canvas');c.width=192;c.height=96;const x=c.getContext('2d');
  x.font=\`900 \${emphasis?76:50}px "Arial Black",sans-serif\`;x.textAlign='center';x.textBaseline='middle';
  x.shadowColor=color;x.shadowBlur=emphasis?26:10;
  x.lineWidth=emphasis?12:8;x.strokeStyle='rgba(0,0,0,.85)';x.strokeText(text,96,48);
  x.shadowBlur=0;x.fillStyle=color;x.fillText(text,96,48);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));
  sp.position.copy(pos);
  const bs=emphasis?4.4:2.6;
  sp.scale.set(bs*.55,bs*.55/2,1);scene.add(sp);  // 出生即动画起点，从小到大弹出
  G.nums.push({sp,life:emphasis?1:.85,max:emphasis?1:.85,base:bs});
}`,
`function numberFX(pos,text,color='#ffd27a',emphasis=false,crit=false){
  if(G.nums.length>36)return;
  const c=document.createElement('canvas');c.width=192;c.height=96;const x=c.getContext('2d');
  // 三档视觉：普通淡化(38px/base1.9/发光4/alpha.72/0.6s)、强调保持(76px/4.4)、暴击强化(92px/5.4/发光34/1.2s)
  x.font=\`900 \${crit?92:(emphasis?76:38)}px "Arial Black",sans-serif\`;x.textAlign='center';x.textBaseline='middle';
  x.shadowColor=color;x.shadowBlur=crit?34:(emphasis?26:4);
  x.lineWidth=crit?14:(emphasis?12:5);x.strokeStyle='rgba(0,0,0,.85)';x.strokeText(text,96,48);
  x.shadowBlur=0;x.fillStyle=color;x.fillText(text,96,48);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));
  sp.position.copy(pos);
  const bs=crit?5.4:(emphasis?4.4:1.9),L=crit?1.2:(emphasis?1:.6);
  sp.scale.set(bs*.55,bs*.55/2,1);scene.add(sp);  // 出生即动画起点，从小到大弹出
  G.nums.push({sp,life:L,max:L,base:bs,alpha:crit?1:(emphasis?1:.72)});
}`,'numberFX 三档');

/* ============ 需求1b. updateFX 透明度用 alpha 上限 ============ */
rep(`    n.sp.material.opacity=Math.min(1,Math.max(0,n.life/n.max)*3);`,
    `    n.sp.material.opacity=Math.min(n.alpha||1,Math.max(0,n.life/n.max)*3);`,
    'updateFX alpha 上限');

/* ============ 需求1c. 暴击调用传 crit=true ============ */
rep(`    numberFX(tmpV.copy(z.grp.position).add(new THREE.Vector3(0,2.35,0)),Math.round(dmg),'#fff36e',true);`,
    `    numberFX(tmpV.copy(z.grp.position).add(new THREE.Vector3(0,2.35,0)),Math.round(dmg),'#fff36e',true,true);`,
    '暴击调用 crit=true');

/* ============ 需求2a. 闪电链描述 ============ */
rep(`    desc:(l)=>\`电弧在 \${3+(l-1)} 个目标间跳跃，首击 \${52+(l-1)*26} 伤害，每跳衰减 18%\` },`,
    `    desc:(l)=>\`电弧在 \${3+(l-1)} 个随机目标间依次跳跃，首击 \${52+(l-1)*26} 伤害，每跳衰减 18%（总伤害不变）\` },`,
    '闪电链描述改随机');

/* ============ 需求2b. 闪电链首目标随机 ============ */
rep(`    // 闪电链：从密集点锁定首目标，在附近未命中目标间跳跃传导，每跳伤害衰减`,
    `    // 闪电链：在多个随机怪物间依次弹跳，每跳都造成伤害、逐跳衰减但总伤害不变`,
    '闪电链注释');

rep(`    const start=[...G.zombies].filter(z=>!z.dead)
      .sort((a,b)=>{const da=Math.hypot(a.grp.position.x-p.x,a.grp.position.z-p.z),db=Math.hypot(b.grp.position.x-p.x,b.grp.position.z-p.z);return da-db;})[0];`,
    `    const alive=[...G.zombies].filter(z=>!z.dead);
    // 首目标随机（原为距炮口最近），保证有怪即可起手
    const start=alive.length?alive[Math.floor(Math.random()*alive.length)]:null;`,
    '闪电链首目标随机');

/* ============ 需求2c. 闪电链下一跳随机（半径不足全场兜底）============ */
rep(`        // 寻找下一跳：最近未命中目标；终极B 允许回跳已命中目标（但降低重复命中）
        const near=[...G.zombies].filter(z=>!z.dead&&(shapeOn('chain','b2')?!seen.has(z.id+'b'):!seen.has(z.id)))
          .map(z=>{const dx=z.grp.position.x-cur.grp.position.x,dz=z.grp.position.z-cur.grp.position.z;return {z,d:Math.hypot(dx,dz)};})
          .filter(o=>o.d<=radius).sort((a,b)=>a.d-b.d);
        const prev=cur;
        cur=near.length?near[0].z:null;`,
    `        // 寻找下一跳：未命中目标中随机取一个；优先半径内，不足则全场兜底（保证跳满、维持总伤害）
        // 终极B 允许回跳已命中目标（但降低重复命中）
        const prev=cur;
        const cand=[...G.zombies].filter(z=>!z.dead&&(shapeOn('chain','b2')?!seen.has(z.id+'b'):!seen.has(z.id)));
        let near=cand.filter(z=>{const dx=z.grp.position.x-prev.grp.position.x,dz=z.grp.position.z-prev.grp.position.z;return dx*dx+dz*dz<=radius*radius;});
        if(!near.length)near=cand;
        cur=near.length?near[Math.floor(Math.random()*near.length)]:null;`,
    '闪电链下一跳随机');

/* ============ 需求3a. 波次 DOM 移入 bars 经验条下方 ============ */
rep(`  <div class="topbar">
    <div class="card stat"><div class="lbl">波次 WAVE</div><div class="val"><span id="waveVal">0</span><span style="font-size:12px;color:var(--dim)">/<span id="waveMax">10</span></span></div></div>
    <div class="card bars">
      <div class="bar-row"><span class="tag">生命</span><div class="bar"><i id="hpFill"></i><span class="num" id="hpNum">100 / 100</span></div></div>
      <div class="bar-row"><span class="tag">经验</span><div class="bar"><i id="expFill"></i><span class="num" id="expNum">0 / 440</span></div></div>
    </div>`,
`  <div class="topbar">
    <div class="card bars">
      <div class="bar-row"><span class="tag">生命</span><div class="bar"><i id="hpFill"></i><span class="num" id="hpNum">100 / 100</span></div></div>
      <div class="bar-row"><span class="tag">经验</span><div class="bar"><i id="expFill"></i><span class="num" id="expNum">0 / 440</span></div></div>
      <div class="wave-row"><span class="wv-tag">波次 WAVE</span><span class="wv-num"><b id="waveVal">0</b><span class="wv-slash">/</span><span id="waveMax">10</span></span></div>
    </div>`,
    '波次 DOM 移入经验条下方');

/* ============ 需求3b. 波次 CSS 大屏放大 ============ */
rep(`  #waveVal{color:#ffd166;font-size:26px;font-weight:900;text-shadow:0 0 14px rgba(255,209,102,.5)}`,
`  .wave-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:3px;margin-top:1px;border-top:1px solid var(--line)}
  .wv-tag{font-size:11px;color:var(--dim);letter-spacing:.08em}
  .wv-num{display:flex;align-items:baseline;gap:5px;color:var(--dim);font-size:13px;line-height:1}
  .wv-slash{opacity:.6}
  #waveVal{color:#ffd166;font-size:32px;font-weight:900;text-shadow:0 0 16px rgba(255,209,102,.6);font-variant-numeric:tabular-nums}`,
    '波次 CSS 大屏放大');

/* ============ 需求3c. 波次 CSS 手机放大 ============ */
rep(`    #waveVal{font-size:20px}`,
`    #waveVal{font-size:26px}
    .wv-tag{font-size:9px}
    .wv-num{font-size:11px}`,
    '波次 CSS 手机放大');

fs.writeFileSync(HTML,h);
console.log('\n写入完成 HTML 字节:',Buffer.byteLength(h),'（原',Buffer.byteLength(orig),'）');
fs.writeFileSync('C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/.workbuddy/zd_game.js',
  (h.match(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)||[]).map(m=>m.replace(/^<script[^>]*>|<\/script>$/g,'')).pop());
console.log('zd_game.js 已同步');
