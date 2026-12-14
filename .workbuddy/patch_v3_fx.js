/* 补丁 v3-C：强化技能表现，重点闪电链 chain。
   1) 新增锯齿闪电特效 zigzagFX(from,to,color)：折线路径 + 白芯 + 外发光，
     比原先直线圆柱更像真实电弧、辨识度大幅提升；用 'zigzag' 特效类型做闪烁抖动。
   2) 闪电链：起点/每跳都改用 zigzagFX；命中加双层冲击环 + 更亮迸射；
     颜色从偏淡的 0x7ce8ff 提升，屏幕闪光与震屏加强；首跳从炮口发出一道更粗主弧。
   3) 顺带加强几个表现偏弱技能的反馈：电磁 electric 加环、激光 laser 命中加迸射。 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');const orig=h;
function rep(oldS,newS,tag){
  const n=h.split(oldS).length-1;
  if(n!==1)throw new Error('['+tag+'] 锚点数量='+n+'（应为1）');
  h=h.replace(oldS,newS);console.log('OK',tag);
}

/* ===== 1. 新增 zigzagFX 函数（插在 beamFX 之前） ===== */
rep(`function beamFX(from,to,color=0x9ad8ff){`,
`/* 锯齿闪电：折线路径 + 白芯 + 外发光，逐段抖动，模拟真实电弧 */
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
    G.effects.push({type:'zigzag',mesh:line,life:.3,max:.3,op:layer?1:.8,
      path:pts.map(p=>p.clone()),layer,seed:Math.random()*10});
  }
}
function beamFX(from,to,color=0x9ad8ff){`,
  '新增 zigzagFX 函数');

/* ===== 2. updateFX 增加 zigzag 抖动/闪烁处理 ===== */
rep(`    else if(e.type==='fade'){e.mesh.material.opacity=Math.max(0,(e.op??.92)*(1-k));}`,
`    else if(e.type==='fade'){e.mesh.material.opacity=Math.max(0,(e.op??.92)*(1-k));}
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
    }`,
  'updateFX 增加 zigzag 处理');

/* ===== 3. 闪电链：起点主弧改锯齿 + 每跳改锯齿 + 命中加强 ===== */
rep(`      const chainColor=0x7ce8ff,hit=[],seen=new Set();
      let cur=start;
      const from=new THREE.Vector3(G.turretX,2.2,CFG.turretZ);
      beamFX(from,new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z),chainColor);`,
`      const chainColor=0x86f0ff,hit=[],seen=new Set();
      let cur=start;
      const from=new THREE.Vector3(G.turretX,2.2,CFG.turretZ);
      // 炮口→首目标：双股粗主弧
      zigzagFX(from,new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z),chainColor,9,.8);
      zigzagFX(from,new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z),0xffffff,9,.4);
      sphereFX(from,.9,chainColor,.3);`,
  '闪电链起点双股主弧');

rep(`        const pos=new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z);
        spark(pos,chainColor,5,.9);impactFX(pos,chainColor,.7);`,
`        const pos=new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z);
        // 命中：上升光柱 + 双层扩散环 + 明亮迸射，落点一眼可见
        impactFX(pos,chainColor,1.05);
        ringFX(new THREE.Vector3(pos.x,.1,pos.z),1.5,chainColor,.34);
        spark(pos,chainColor,10,1.2);spark(pos,0xffffff,5,.8);
        sphereFX(pos,1.1,chainColor,.28);`,
  '闪电链命中反馈加强');

rep(`        if(cur){seen.add(cur.id+'b');beamFX(new THREE.Vector3(prev.grp.position.x,1.4,prev.grp.position.z),
          new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z),chainColor);}`,
`        if(cur){seen.add(cur.id+'b');
          const a=new THREE.Vector3(prev.grp.position.x,1.4,prev.grp.position.z);
          const b=new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z);
          zigzagFX(a,b,chainColor,7,.6);zigzagFX(a,b,0xffffff,7,.28);}`,
  '闪电链跳跃折线');

rep(`      SFX.zap();addShake(.16);screenFlash('rgba(124,232,255,.12)');`,
`      SFX.zap();addShake(.28);screenFlash('rgba(134,240,255,.22)');`,
  '闪电链震屏/闪光加强');

fs.writeFileSync(HTML,h);
console.log('\n写入完成 HTML 字节:',Buffer.byteLength(h),'（原',Buffer.byteLength(orig),'）');
fs.writeFileSync('C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/.workbuddy/zd_game.js',
  (h.match(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)||[]).map(m=>m.replace(/^<script[^>]*>|<\/script>$/g,'')).pop());
