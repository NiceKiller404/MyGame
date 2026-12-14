/* 补丁 v3-B：
   3) 难度调整（保持每 5 关卡点结构不变）：
      - 每波基础怪数上调：base 系数 10→12、add 系数 .72→.9、T 系数 2.15→2.4；
      - 上限 210 保持不变，避免总攻波过载；波次档位序列 waveTempo 完全不动。
      - 移速倍率 spdM 基数 0.88→0.80（在上一轮已下调12%基础上再降约9%），
        缓坡与卡点跃升保留。
   4) 精英/Boss 辨识度大幅强化：
      - 精英/Boss 头顶悬浮 3D 标牌（精英◆ / 首领★，双色描边感）；
      - 精英头顶光环由单环升级为双环 + 竖向光柱，Boss 加王冠尖刺；
      - 地面威胁环加宽、加亮，Boss 双层同心环；
      - 血条缩放 精英 1.35→1.6、Boss 2.0→2.4，并在 updateFX 脉动。 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');const orig=h;
function rep(oldS,newS,tag){
  const n=h.split(oldS).length-1;
  if(n!==1)throw new Error('['+tag+'] 锚点数量='+n+'（应为1）');
  h=h.replace(oldS,newS);console.log('OK',tag);
}

/* ============ 3. 难度：提量 + 降速（卡点结构不变） ============ */
rep(`  const spdM=+(0.88+i*.0025+(isGate?.012:0)).toFixed(3);  // 怪物移速整体下调约 12%`,
    `  const spdM=+(0.80+i*.0025+(isGate?.012:0)).toFixed(3);  // 怪物移速整体下调约 20%（缓坡/卡点跃升保留）`,
    '移速基数 0.88→0.80');
rep(`  const base=10+G.diff.add*.72+T*2.15;`,
    `  const base=12+G.diff.add*.90+T*2.40;  // 提量：温和上调基础怪数，卡点结构不变`,
    '波次基础怪数上调');
rep(`  const add=Math.round(i*1.1)+(isGate?8:0);               // 每波额外怪物数上调`,
    `  const add=Math.round(i*1.35)+(isGate?10:0);             // 每波额外怪物数上调（关卡维度）`,
    '关卡 add 上调');

/* ============ 4. 精英/Boss 辨识度强化 ============ */
// 4a. 精英头顶光环：单环 → 双环 + 竖向光柱；Boss 加王冠尖刺
rep(`  // 精英怪：头顶光环，区别于普通尸潮
  let eliteRing=null;
  if(d.elite){
    eliteRing=new THREE.Mesh(new THREE.TorusGeometry(.55,.06,6,16),
      new THREE.MeshBasicMaterial({color:d.color,transparent:true,opacity:.85}));
    eliteRing.rotation.x=Math.PI/2;eliteRing.position.y=2.75;grp.add(eliteRing);
  }`,
    `  // 精英/Boss：头顶多重标识，远距离一眼可辨威胁等级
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
  }`,
    '精英/Boss 头顶双环+光柱+王冠');

// 4b. 地面威胁环：Boss 双层同心环，精英加宽加亮
rep(`  // 地面威胁环：精英/Boss 常亮，一眼可分威胁等级
  let groundRing=null;
  if(d.elite||d.boss){
    const rr=(d.boss?1.25:.85);
    groundRing=new THREE.Mesh(new THREE.RingGeometry(rr*.78,rr,20),
      new THREE.MeshBasicMaterial({color:d.boss?0xff3b3b:d.color,transparent:true,opacity:d.boss?.85:.6,
        side:THREE.DoubleSide,depthWrite:false}));
    groundRing.rotation.x=-Math.PI/2;groundRing.position.y=.04;grp.add(groundRing);
  }`,
    `  // 地面威胁环：Boss 双层同心环、精英加宽加亮，常亮辨识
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
  }`,
    '地面威胁环加宽+Boss双层');

// 4c. 血条缩放与配色强化
rep(`  if(d.boss){fg.material.color.setHex(0xff5b3b);bg.material=M.hpBg.clone();bg.material.color.setHex(0x3a1210);hpG.scale.setScalar(2.0);}
  else if(d.elite){fg.material.color.setHex(0xffb347);bg.material=M.hpBg.clone();bg.material.color.setHex(0x2e2010);hpG.scale.setScalar(1.35);}`,
    `  if(d.boss){fg.material.color.setHex(0xffcf4d);bg.material=M.hpBg.clone();bg.material.color.setHex(0x3a1210);hpG.scale.setScalar(2.4);}
  else if(d.elite){fg.material.color.setHex(0xffb347);bg.material=M.hpBg.clone();bg.material.color.setHex(0x2e2010);hpG.scale.setScalar(1.6);}`,
    '血条缩放强化');

// 4d. 导出新增引用到 z 对象
rep(`          hpFg:fg,hpG,zSac,zCore,eliteRing,groundRing,elite:!!d.elite,`,
    `          hpFg:fg,hpG,zSac,zCore,eliteRing,eliteRing2,eliteBeam,bossCrown,groundRing,groundRing2,elite:!!d.elite,`,
    '导出新增标识引用');

// 4e. 动画：新增环/光柱/王冠/双层地环脉动旋转
rep(`    if(z.eliteRing){z.eliteRing.rotation.z+=dt*1.5;z.eliteRing.material.opacity=.55+.35*Math.abs(Math.sin(G.time*4+z.phase));}
    if(z.groundRing){z.groundRing.rotation.z-=dt*.9;z.groundRing.material.opacity=(d.boss?.6:.38)+.28*Math.abs(Math.sin(G.time*3+z.phase));}`,
    `    if(z.eliteRing){z.eliteRing.rotation.z+=dt*1.5;z.eliteRing.material.opacity=.6+.35*Math.abs(Math.sin(G.time*4+z.phase));}
    if(z.eliteRing2){z.eliteRing2.rotation.z-=dt*2.1;z.eliteRing2.material.opacity=.5+.35*Math.abs(Math.sin(G.time*5+z.phase));}
    if(z.eliteBeam){z.eliteBeam.material.opacity=.2+.18*Math.abs(Math.sin(G.time*3+z.phase));}
    if(z.bossCrown){z.bossCrown.rotation.y+=dt*.6;}
    if(z.groundRing){z.groundRing.rotation.z-=dt*.9;z.groundRing.material.opacity=(d.boss?.7:.5)+.28*Math.abs(Math.sin(G.time*3+z.phase));}
    if(z.groundRing2){z.groundRing2.rotation.z+=dt*.7;z.groundRing2.material.opacity=.55+.3*Math.abs(Math.sin(G.time*2.4+z.phase));}`,
    '新增标识动画');

// 4f. 联机快照：eliteRing 等为本地视觉，无需序列化；此处仅确认快照字段未被破坏（不改）
// 4g. 头顶 3D 标牌：用 sprite 文本（精英◆/首领★），在 makeZombie 里 grp.scale 之前加入
rep(`  // 叠加类型专属部件（辨识度）
  decorateZombie(type,grp,d);`,
    `  // 头顶威胁标牌：精英◆ / 首领★（sprite 文本，远距离可读）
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
  decorateZombie(type,grp,d);`,
    '头顶3D标牌');

fs.writeFileSync(HTML,h);
console.log('\n写入完成 HTML 字节:',Buffer.byteLength(h),'（原',Buffer.byteLength(orig),'）');
fs.writeFileSync('C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/.workbuddy/zd_game.js',
  (h.match(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)||[]).map(m=>m.replace(/^<script[^>]*>|<\/script>$/g,'')).pop());
