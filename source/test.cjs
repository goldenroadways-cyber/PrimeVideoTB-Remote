const {JSDOM}=require('jsdom'),fs=require('fs'),assert=require('node:assert/strict');
const manifest=JSON.parse(fs.readFileSync('PrimeVideoTB-Remote/package.json','utf8'));
assert.equal(manifest.websiteURL,'https://www.primevideo.com');
assert.ok(!manifest.evaluateScriptOnDocumentStart,'TizenBrew must navigate directly when OK is pressed');
console.log('PASS direct TizenBrew launch configuration');
const dom=new JSDOM('<body><button id="home">Home</button><input id="q"><a href="#a" id="a">A</a><button disabled id="bad">bad</button><button id="b">B</button><button id="c">C</button><button id="d">D</button></body>',{url:'https://www.primevideo.com/',pretendToBeVisual:true,runScripts:'outside-only'});
const w=dom.window,d=w.document,by=id=>d.getElementById(id);
const pos={home:[15,10],q:[260,10],a:[15,140],bad:[140,140],b:[260,140],c:[15,290],d:[260,290],ok:[300,100],modal:[200,90],v:[0,0]};
w.Element.prototype.getBoundingClientRect=function(){const [x,y]=pos[this.id]||[0,0];const width=this.id==='v'?1024:110,height=this.id==='v'?768:60;return {left:x,top:y,width,height,right:x+width,bottom:y+height}};
w.Element.prototype.scrollIntoView=function(){};
w.scrollBy=()=>{};
let clicks=0;
by('b').onclick=()=>clicks++;
function press(code,repeat=false){
  const opts={bubbles:true,cancelable:true,keyCode:code,repeat};
  const ok=d.activeElement.dispatchEvent(new w.KeyboardEvent('keydown',opts));
  d.activeElement.dispatchEvent(new w.KeyboardEvent('keyup',opts));return ok;
}
function focus(id){assert.equal(d.activeElement.id,id)}
const source=fs.readFileSync('PrimeVideoTB-Remote/scripts/userScript.js','utf8');
w.eval(source);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 await wait(45);
 assert.equal(by('pv-remote-selection').style.display,'block');
 assert.equal(press(40),false);focus('a');press(39);focus('b');press(13);press(13,true);assert.equal(clicks,1);
 press(40);focus('d');press(37);focus('c');press(38);focus('a');press(39);focus('b');
 console.log('PASS outline, all directions, disabled items, OK and held OK');
 press(38);press(13);focus('q');assert.equal(press(37),true);press(10009);assert.notEqual(d.activeElement.id,'q');press(40);focus('b');
 console.log('PASS keyboard editing and Return key');
 d.body.insertAdjacentHTML('beforeend','<div role="dialog" id="modal"><button id="ok">OK</button></div>');
 press(39);focus('ok');press(37);focus('ok');by('modal').remove();
 await wait(720);
 press(13);assert.equal(clicks,2);
 console.log('PASS dialog confinement and focus recovery');
 d.body.insertAdjacentHTML('beforeend','<div class="dv-player-fullscreen"><video id="v"></video></div>');
 const v=by('v');let paused=true;
 Object.defineProperties(v,{duration:{value:100},paused:{get:()=>paused}});
 v.play=()=>{paused=false;return Promise.resolve()};v.pause=()=>paused=true;
 press(10252);assert.equal(paused,false);press(417);assert.equal(v.currentTime,10);press(412);assert.equal(v.currentTime,0);press(13);assert.equal(paused,true);
 console.log('PASS media keys and fullscreen OK');
 await wait(400);assert.equal(w.primeVideoSettings.Amazon.skipAd,true);
 console.log('PASS original module initialisation');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{w.dispatchEvent(new w.Event('pagehide'));w.close()});
