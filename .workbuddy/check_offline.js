const fs=require('fs');
const h=fs.readFileSync(require('path').join(__dirname,'..','僵尸防线3D_Demo.html'),'utf8');
const checks={
  bytes:Buffer.byteLength(h),
  scriptSrc:(h.match(/<script[^>]+src=/gi)||[]).length,
  linkHref:(h.match(/<link[^>]+href=/gi)||[]).length,
  esm:/importmap|type=["']module["']/.test(h),
  threeR160:h.indexOf('160')>=0,
  uFFFD:(h.match(/\uFFFD/g)||[]).length,
  mobileUI:h.indexOf('id="mobileUI"')>=0,
  joyBase:h.indexOf('id="joyBase"')>=0,
  mobileSkills:h.indexOf('id="mobileSkills"')>=0,
  rotateHint:h.indexOf('id="rotateHint"')>=0,
  portraitCSS:h.indexOf('orientation:portrait')>=0,
  ozStyle:h.indexOf('--oz-gold')>=0,
  chainSkill:h.indexOf("name:'闪电链'")>=0,
  talentChain:h.indexOf("chain:{num:{name:'连锁电解'")>=0,
  chipChain:h.indexOf("id:'chaincore'")>=0,
  sizeScale:h.indexOf('scale:0.45')>=0 && h.indexOf('scale:3.8')>=0,
  talentLanes:h.indexOf('[-11,11].forEach')>=0,
  minorCards:(h.match(/card stat minor/g)||[]).length,
};
console.log(JSON.stringify(checks,null,2));
