// PrimeVideoTB Remote • GPL-3.0-only • Samsung Tizen 5
(function () {
  'use strict';
  if (!/(^|\.)primevideo\.com$/i.test(location.hostname) || window.__pvRemote) return;
  window.__pvRemote = true;
  const targets = 'a[href],button,input:not([type=hidden]),textarea,select,[role=button],[role=link],[role=tab],[role=menuitem],[role=option],[role=checkbox],[role=radio],[tabindex],[onclick],[data-testid=card-overlay]';
  const edit = 'textarea,select,input:not([type=button]):not([type=submit]):not([type=checkbox]):not([type=radio]),[contenteditable=true]';
  const codes = {13:'Enter',37:'Left',38:'Up',39:'Right',40:'Down',10009:'Back',27:'Back',415:'Play',19:'Pause',10252:'Toggle',412:'Rewind',417:'Forward'};
  const names = {Enter:'Enter',Select:'Enter',ArrowLeft:'Left',ArrowUp:'Up',ArrowRight:'Right',ArrowDown:'Down',Escape:'Back',Back:'Back',MediaPlayPause:'Toggle',MediaPlay:'Play',MediaPause:'Pause',MediaRewind:'Rewind',MediaFastForward:'Forward'};
  const key = e => codes[e.keyCode || e.which] || names[e.key];
  const stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  const midX = r => (r.left+r.right)/2, midY = r => (r.top+r.bottom)/2;
  const onScreen = r => r.right > 1 && r.bottom > 1 && r.left < innerWidth-1 && r.top < innerHeight-1;
  let current, ring, lastBox, activeURL=location.href, beforeDialog, lastMove=0, frame=0, held={};
  function valid(el) {
    if (!el || !el.isConnected || el.disabled || el.closest('[hidden],[inert],[aria-hidden=true],[aria-disabled=true]')) return false;
    const r=el.getBoundingClientRect();
    if (r.width<4 || r.height<4) return false;
    const css=getComputedStyle(el);
    return css.visibility==='visible' && css.display!=='none' && css.opacity!=='0';
  }
  function scope() {
    const dialogs=document.querySelectorAll('[role=dialog],[aria-modal=true],dialog[open]');
    for (let i=dialogs.length-1;i>=0;i--) if(valid(dialogs[i]) && onScreen(dialogs[i].getBoundingClientRect())) {
      if (!beforeDialog && valid(current) && !dialogs[i].contains(current)) beforeDialog=current;
      return dialogs[i];
    }
    if(beforeDialog) {
      if(valid(beforeDialog)) current=beforeDialog;
      beforeDialog=null;
    }
    return document.body;
  }
  function choices(root) {
    const out=[];
    root.querySelectorAll(targets).forEach(el=>{
      if (!el.matches('a[href],button,input,textarea,select,[role],[onclick],[data-testid=card-overlay]') &&
          (el.tabIndex<0 || el.querySelector('a[href],button,input'))) return;
      if (el.parentElement && el.parentElement.closest('button,a[href]') && !el.matches('button,a[href]')) return;
      const box=el.getBoundingClientRect();
      if (box.bottom < -innerHeight || box.top > 2*innerHeight || box.right < -innerWidth || box.left > 2*innerWidth || !valid(el)) return;
      out.push({el,box});
    });
    return out;
  }
  function paint() {
    frame=0;
    if (!ring) {
      ring=document.createElement('div');
      ring.id='pv-remote-selection';
      ring.setAttribute('aria-hidden','true');
      ring.style.cssText='pointer-events:none;position:fixed;z-index:2147483647;box-sizing:border-box;border:4px solid #50e5ff;border-radius:9px;box-shadow:0 0 0 3px #071322,0 0 18px #008fce;display:none';
    }
    const host=document.fullscreenElement || document.body;
    if (!host) return;
    if (ring.parentNode!==host) host.appendChild(ring);
    if (!valid(current)) {ring.style.display='none';return;}
    const r=current.getBoundingClientRect();
    lastBox=r;
    const x=Math.max(1,r.left-4), y=Math.max(1,r.top-4);
    const style='display:block;left:'+x+'px;top:'+y+'px;width:'+(Math.min(innerWidth-1,r.right+4)-x)+'px;height:'+(Math.min(innerHeight-1,r.bottom+4)-y)+'px;';
    if (!onScreen(r)) {ring.style.display='none';return;}
    if (ring.dataset.box!==style || ring.style.display==='none') {
      ring.dataset.box=style;
      Object.assign(ring.style,{display:'block',left:x+'px',top:y+'px',width:Math.min(innerWidth-1,r.right+4)-x+'px',height:Math.min(innerHeight-1,r.bottom+4)-y+'px'});
    }
  }
  function refresh(){ if(!frame) frame=requestAnimationFrame(paint); }
  function choose(el) {
    if(!el) return;
    current=el;
    if (!el.matches(edit)) {
      if (!el.matches('a[href],button,input,select,textarea,[tabindex]')) el.setAttribute('tabindex','-1');
      el.focus({preventScroll:true});
    }
    const r=el.getBoundingClientRect();
    el.scrollIntoView({block:r.top<50 || r.bottom>innerHeight-12?'center':'nearest',inline:'nearest',behavior:'instant'});
    refresh();
  }
  function first(all) {
    return all.filter(a=>onScreen(a.box)).sort((a,b)=>Math.round(a.box.top/20)-Math.round(b.box.top/20)||a.box.left-b.box.left)[0];
  }
  function move(k) {
    const root=scope(), all=choices(root);
    if (!valid(current) || !root.contains(current)) {
      const item=first(all);
      if(item) choose(item.el);
      return;
    }
    const from=current.getBoundingClientRect();
    const horizontal=k==='Left'||k==='Right', sign=k==='Left'||k==='Up'?-1:1;
    const along=horizontal?midX:midY, across=horizontal?midY:midX;
    let best, score=Infinity;
    for(const item of all) {
      const r=item.box, el=item.el;
      if (el===current || current.contains(el) || el.contains(current)) continue;
      const d=sign*(along(r)-along(from));
      if(d<4) continue;
      const lateral=Math.abs(across(r)-across(from));
      const gap=horizontal?Math.max(0,r.top-from.bottom,from.top-r.bottom):Math.max(0,r.left-from.right,from.left-r.right);
      if (horizontal && gap>20 && lateral>d) continue;
      if (!horizontal && (r.left>=innerWidth || r.right<=0)) continue;
      const cost=d+lateral*0.65+gap*3+(gap>1?80:0);
      if(cost<score){best=el;score=cost;}
    }
    if(best) choose(best);
    else if(!horizontal && root===document.body) {
      window.scrollBy(0,sign*Math.floor(innerHeight*0.6));
      refresh();
    }
  }
  function player() {
    return Array.from(document.querySelectorAll('video')).find(v=>{
      if(!valid(v)) return false;
      const r=v.getBoundingClientRect();
      return onScreen(r) && (v.closest('.dv-player-fullscreen') || document.fullscreenElement || (r.width>=innerWidth*.85 && r.height>=innerHeight*.8 && v.closest('#dv-web-player')));
    });
  }
  function playback(v,k) {
    if(k==='Toggle'||k==='Play'||k==='Pause') {
      if(k==='Pause'||(k==='Toggle'&&!v.paused)) v.pause();
      else {const p=v.play(); if(p && p.catch) p.catch(()=>{});}
    } else if(k==='Forward'||k==='Rewind') {
      if(Number.isFinite(v.duration)) v.currentTime=Math.max(0,Math.min(v.duration,v.currentTime+(k==='Forward'?10:-10)));
    } else return false;
    return true;
  }
  window.addEventListener('keydown',e=>{
    const k=key(e);
    if(!k || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || !document.body) return;
    if(document.activeElement && document.activeElement.matches(edit)) {
      if(k==='Back') {stop(e);document.activeElement.blur();refresh();}
      return;
    }
    if(location.href!==activeURL){current=null;activeURL=location.href;}
    const v=player();
    if (/^(Toggle|Play|Pause|Forward|Rewind)$/.test(k)) {
      if(v){stop(e);held[k]=true;if(!e.repeat || k==='Forward'||k==='Rewind') playback(v,k);}
      return;
    }
    if(k==='Back') {
      if(document.fullscreenElement && document.exitFullscreen) {stop(e);held[k]=true;document.exitFullscreen();}
      else if(scope()===document.body && history.length>1) {stop(e);held[k]=true;if(!e.repeat)history.back();}
      return;
    }
    stop(e);
    held[k]=true;
    if(k==='Enter') {
      if(e.repeat) return;
      const root=scope();
      if(v && root===document.body && (!valid(current)||!current.closest('#dv-web-player,.dv-player-fullscreen'))) { playback(v,'Toggle');return; }
      if(!valid(current)||!root.contains(current)||!onScreen(current.getBoundingClientRect())) { const item=first(choices(root)); if(item)choose(item.el);return; }
      if(current.matches(edit)) current.focus();
      current.click();
      refresh();
    } else {
      if(e.repeat && Date.now()-lastMove<105)return;
      lastMove=Date.now();
      if(v && !document.querySelector('.dv-player-fullscreen button')) v.dispatchEvent(new MouseEvent('mousemove',{bubbles:true}));
      move(k);
    }
  },true);
  window.addEventListener('keyup',e=>{const k=key(e);if(held[k]){delete held[k];stop(e);}},true);
  window.addEventListener('scroll',refresh,true);
  window.addEventListener('resize',refresh);
  document.addEventListener('focusin',e=>{if(e.target.matches(targets)){current=e.target;refresh();}});
  function recover(){
    if(!document.body || document.hidden) return;
    if(activeURL!==location.href){current=null;activeURL=location.href;lastBox=null;}
    const root=scope();
    if(player() && (!current || !current.closest('#dv-web-player,.dv-player-fullscreen')) && root===document.body) {
      current=null;if(ring)ring.style.display='none';return;
    }
    if(!valid(current)||!root.contains(current)){
      const list=choices(root).filter(a=>onScreen(a.box));
      const item=lastBox && root===document.body ? list.sort((a,b)=>Math.abs(midX(a.box)-midX(lastBox))+Math.abs(midY(a.box)-midY(lastBox))-Math.abs(midX(b.box)-midX(lastBox))-Math.abs(midY(b.box)-midY(lastBox)))[0] : first(list);
      current=item?item.el:null;
    }
    refresh();
  }
  recover();
  setInterval(recover,650);
})();
