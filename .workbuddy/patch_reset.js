/* patch_reset.js — 局外主界面新增「重置账号」功能（两击确认防误触） */
const fs = require('fs');
const H = 'C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let html = fs.readFileSync(H, 'utf8');
let n = 0;
const rep = (o, w, tag) => {
  const i = html.indexOf(o);
  if (i < 0) { console.log('MISS:', tag); process.exitCode = 1; return; }
  html = html.slice(0, i) + w + html.slice(i + o.length);
  console.log('ok:', tag); n++;
};

/* 1. DOM：mainActions 里重新创角之后加重置账号按钮 */
rep(
`      <div class="btn alt" id="recreateBtn">重 新 创 角</div>
    </div>`,
`      <div class="btn alt" id="recreateBtn">重 新 创 角</div>
      <div class="btn danger" id="resetAccountBtn">⚠ 重 置 账 号</div>
    </div>`,
'DOM 按钮');

/* 2. CSS：danger 危险按钮样式 + armed 确认态 */
rep(
`  .btn.violet{background:linear-gradient(180deg,#8a7bff,#5b4bd0);color:#fff;border-color:rgba(160,140,255,.6);position:relative}`,
`  .btn.violet{background:linear-gradient(180deg,#8a7bff,#5b4bd0);color:#fff;border-color:rgba(160,140,255,.6);position:relative}
  .btn.danger{background:linear-gradient(180deg,#5e2b34,#3d1d24);color:#ff8a9a;border-color:rgba(255,90,120,.45)}
  .btn.danger:hover{filter:brightness(1.12)}
  .btn.danger.armed{background:linear-gradient(180deg,#a03045,#6e1f30);color:#fff;border-color:#ff5470;animation:resetPulse .9s ease-in-out infinite}
  @keyframes resetPulse{0%,100%{box-shadow:0 0 0 0 rgba(255,84,112,.45)}50%{box-shadow:0 0 0 6px rgba(255,84,112,0)}}`,
'CSS danger');

/* 3. JS：resetAccount 函数 + 两击确认绑定（挂在重新创角绑定之后） */
rep(
`/* 主界面入口 */
document.getElementById('recreateBtn').onclick=()=>{
  G.hero=META.hero;G.skin=META.skin;renderCharSelect();
  document.getElementById('mainOverlay').classList.remove('show');
  document.getElementById('createOverlay').classList.add('show');
};`,
`/* 主界面入口 */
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
};`,
'JS resetAccount');

fs.writeFileSync(H, html);
console.log('anchors applied:', n);
