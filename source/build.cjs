const fs=require('fs'), esbuild=require('esbuild'), acorn=require('acorn');
const dir='PrimeVideoTB-Remote/';
fs.mkdirSync(dir+'scripts',{recursive:true});
const meta=require('./upstream/package.json');
delete meta.repository;
Object.assign(meta,{name:'primevideotb-frame-remote',version:'1.1.0',appName:'PrimeVideoTB Remote',description:'Prime Video with directional Samsung TV remote navigation',author:'Ygreck and contributors (modified for Samsung Frame)', evaluateScriptOnDocumentStart:true});
fs.writeFileSync(dir+'package.json',JSON.stringify(meta,null,2)+'\n');
fs.copyFileSync('upstream/LICENSE',dir+'LICENSE');
const read=f=>fs.readFileSync(f,'utf8');
const src=read('upstream/userScript.js');
const enhanced=src.slice(0,src.indexOf('// Keyboard Controls'))+src.slice(src.indexOf('// Initialize when Prime Video'))+
  '\nwindow.addEventListener("pagehide", function(e){ if(!e.persisted){AmazonObserver.disconnect(); AmazonSkipIntroObserver.disconnect();} });';
const compat=enhanced.replace('(?<!\\S)1(?!\\S)','(?:^|\\s)1(?!\\S)')
.replace("ul:has(svg.NbhXwl)","ul").replace("deletePaidCategory(a);","if (a.querySelector('svg.NbhXwl')) deletePaidCategory(a);")
.replace("li:has(svg.NbhXwl)","li").replace("console.log('Filtered paid Element', b);","if (!b.querySelector('svg.NbhXwl')) return;")
.replace(/(\w+)\?\.checkVisibility && \1\.checkVisibility\(\)/g,"shown($1)")
.replace("if (position) createSlider","if (position && position.appendChild && position.nodeType === 1) createSlider")
.replace("addSkippedTime(time, video.currentTime","if (video) addSkippedTime(time, video.currentTime")
.replace('if (isPrimeVideo) {','if (isPrimeVideo && /(^|\\.)primevideo\\.com$/i.test(hostname)) {');
const script=read('remote.js')+'\n(function(){\nfunction shown(el){return !!(el && el.getClientRects().length && getComputedStyle(el).visibility==="visible");}\n'+compat+'\n})();';
const output='// Modified PrimeVideoTB by Ygreck (github.com/dchwilk/PrimeVideoTB). GPL-3.0-only.\n'+esbuild.transformSync(script,{target:'chrome63',charset:'utf8'}).code;
acorn.parse(output,{ecmaVersion:2018});
fs.writeFileSync(dir+'scripts/userScript.js',output);
fs.writeFileSync(dir+'README.md',read('guide.md'));
console.log('Compiled and parsed',output.length,'characters');

