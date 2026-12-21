// Modified PrimeVideoTB by Ygreck (github.com/dchwilk/PrimeVideoTB). GPL-3.0-only.
(function() {
  "use strict";
  if (!/(^|\.)primevideo\.com$/i.test(location.hostname) || window.__pvRemote) return;
  window.__pvRemote = true;
  const targets = "a[href],button,input:not([type=hidden]),textarea,select,[role=button],[role=link],[role=tab],[role=menuitem],[role=option],[role=checkbox],[role=radio],[tabindex],[onclick],[data-testid=card-overlay]";
  const edit = "textarea,select,input:not([type=button]):not([type=submit]):not([type=checkbox]):not([type=radio]),[contenteditable=true]";
  const codes = { 13: "Enter", 37: "Left", 38: "Up", 39: "Right", 40: "Down", 10009: "Back", 27: "Back", 415: "Play", 19: "Pause", 10252: "Toggle", 412: "Rewind", 417: "Forward" };
  const names = { Enter: "Enter", Select: "Enter", ArrowLeft: "Left", ArrowUp: "Up", ArrowRight: "Right", ArrowDown: "Down", Escape: "Back", Back: "Back", MediaPlayPause: "Toggle", MediaPlay: "Play", MediaPause: "Pause", MediaRewind: "Rewind", MediaFastForward: "Forward" };
  const key = (e) => codes[e.keyCode || e.which] || names[e.key];
  const stop = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const midX = (r) => (r.left + r.right) / 2, midY = (r) => (r.top + r.bottom) / 2;
  const onScreen = (r) => r.right > 1 && r.bottom > 1 && r.left < innerWidth - 1 && r.top < innerHeight - 1;
  let current, ring, lastBox, activeURL = location.href, beforeDialog, lastMove = 0, frame = 0, held = {};
  function valid(el) {
    if (!el || !el.isConnected || el.disabled || el.closest("[hidden],[inert],[aria-hidden=true],[aria-disabled=true]")) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    const css = getComputedStyle(el);
    return css.visibility === "visible" && css.display !== "none" && css.opacity !== "0";
  }
  function scope() {
    const dialogs = document.querySelectorAll("[role=dialog],[aria-modal=true],dialog[open]");
    for (let i = dialogs.length - 1; i >= 0; i--) if (valid(dialogs[i]) && onScreen(dialogs[i].getBoundingClientRect())) {
      if (!beforeDialog && valid(current) && !dialogs[i].contains(current)) beforeDialog = current;
      return dialogs[i];
    }
    if (beforeDialog) {
      if (valid(beforeDialog)) current = beforeDialog;
      beforeDialog = null;
    }
    return document.body;
  }
  function choices(root) {
    const out = [];
    root.querySelectorAll(targets).forEach((el) => {
      if (!el.matches("a[href],button,input,textarea,select,[role],[onclick],[data-testid=card-overlay]") && (el.tabIndex < 0 || el.querySelector("a[href],button,input"))) return;
      if (el.parentElement && el.parentElement.closest("button,a[href]") && !el.matches("button,a[href]")) return;
      const box = el.getBoundingClientRect();
      if (box.bottom < -innerHeight || box.top > 2 * innerHeight || box.right < -innerWidth || box.left > 2 * innerWidth || !valid(el)) return;
      out.push({ el, box });
    });
    return out;
  }
  function paint() {
    frame = 0;
    if (!ring) {
      ring = document.createElement("div");
      ring.id = "pv-remote-selection";
      ring.setAttribute("aria-hidden", "true");
      ring.style.cssText = "pointer-events:none;position:fixed;z-index:2147483647;box-sizing:border-box;border:4px solid #50e5ff;border-radius:9px;box-shadow:0 0 0 3px #071322,0 0 18px #008fce;display:none";
    }
    const host = document.fullscreenElement || document.body;
    if (!host) return;
    if (ring.parentNode !== host) host.appendChild(ring);
    if (!valid(current)) {
      ring.style.display = "none";
      return;
    }
    const r = current.getBoundingClientRect();
    lastBox = r;
    const x = Math.max(1, r.left - 4), y = Math.max(1, r.top - 4);
    const style = "display:block;left:" + x + "px;top:" + y + "px;width:" + (Math.min(innerWidth - 1, r.right + 4) - x) + "px;height:" + (Math.min(innerHeight - 1, r.bottom + 4) - y) + "px;";
    if (!onScreen(r)) {
      ring.style.display = "none";
      return;
    }
    if (ring.dataset.box !== style || ring.style.display === "none") {
      ring.dataset.box = style;
      Object.assign(ring.style, { display: "block", left: x + "px", top: y + "px", width: Math.min(innerWidth - 1, r.right + 4) - x + "px", height: Math.min(innerHeight - 1, r.bottom + 4) - y + "px" });
    }
  }
  function refresh() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function choose(el) {
    if (!el) return;
    current = el;
    if (!el.matches(edit)) {
      if (!el.matches("a[href],button,input,select,textarea,[tabindex]")) el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
    }
    const r = el.getBoundingClientRect();
    el.scrollIntoView({ block: r.top < 50 || r.bottom > innerHeight - 12 ? "center" : "nearest", inline: "nearest", behavior: "instant" });
    refresh();
  }
  function first(all) {
    return all.filter((a) => onScreen(a.box)).sort((a, b) => Math.round(a.box.top / 20) - Math.round(b.box.top / 20) || a.box.left - b.box.left)[0];
  }
  function move(k) {
    const root = scope(), all = choices(root);
    if (!valid(current) || !root.contains(current)) {
      const item = first(all);
      if (item) choose(item.el);
      return;
    }
    const from = current.getBoundingClientRect();
    const horizontal = k === "Left" || k === "Right", sign = k === "Left" || k === "Up" ? -1 : 1;
    const along = horizontal ? midX : midY, across = horizontal ? midY : midX;
    let best, score = Infinity;
    for (const item of all) {
      const r = item.box, el = item.el;
      if (el === current || current.contains(el) || el.contains(current)) continue;
      const d = sign * (along(r) - along(from));
      if (d < 4) continue;
      const lateral = Math.abs(across(r) - across(from));
      const gap = horizontal ? Math.max(0, r.top - from.bottom, from.top - r.bottom) : Math.max(0, r.left - from.right, from.left - r.right);
      if (horizontal && gap > 20 && lateral > d) continue;
      if (!horizontal && (r.left >= innerWidth || r.right <= 0)) continue;
      const cost = d + lateral * 0.65 + gap * 3 + (gap > 1 ? 80 : 0);
      if (cost < score) {
        best = el;
        score = cost;
      }
    }
    if (best) choose(best);
    else if (!horizontal && root === document.body) {
      window.scrollBy(0, sign * Math.floor(innerHeight * 0.6));
      refresh();
    }
  }
  function player() {
    return Array.from(document.querySelectorAll("video")).find((v) => {
      if (!valid(v)) return false;
      const r = v.getBoundingClientRect();
      return onScreen(r) && (v.closest(".dv-player-fullscreen") || document.fullscreenElement || r.width >= innerWidth * 0.85 && r.height >= innerHeight * 0.8 && v.closest("#dv-web-player"));
    });
  }
  function playback(v, k) {
    if (k === "Toggle" || k === "Play" || k === "Pause") {
      if (k === "Pause" || k === "Toggle" && !v.paused) v.pause();
      else {
        const p = v.play();
        if (p && p.catch) p.catch(() => {
        });
      }
    } else if (k === "Forward" || k === "Rewind") {
      if (Number.isFinite(v.duration)) v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + (k === "Forward" ? 10 : -10)));
    } else return false;
    return true;
  }
  window.addEventListener("keydown", (e) => {
    const k = key(e);
    if (!k || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || !document.body) return;
    if (document.activeElement && document.activeElement.matches(edit)) {
      if (k === "Back") {
        stop(e);
        document.activeElement.blur();
        refresh();
      }
      return;
    }
    if (location.href !== activeURL) {
      current = null;
      activeURL = location.href;
    }
    const v = player();
    if (/^(Toggle|Play|Pause|Forward|Rewind)$/.test(k)) {
      if (v) {
        stop(e);
        held[k] = true;
        if (!e.repeat || k === "Forward" || k === "Rewind") playback(v, k);
      }
      return;
    }
    if (k === "Back") {
      if (document.fullscreenElement && document.exitFullscreen) {
        stop(e);
        held[k] = true;
        document.exitFullscreen();
      } else if (scope() === document.body && history.length > 1) {
        stop(e);
        held[k] = true;
        if (!e.repeat) history.back();
      }
      return;
    }
    stop(e);
    held[k] = true;
    if (k === "Enter") {
      if (e.repeat) return;
      const root = scope();
      if (v && root === document.body && (!valid(current) || !current.closest("#dv-web-player,.dv-player-fullscreen"))) {
        playback(v, "Toggle");
        return;
      }
      if (!valid(current) || !root.contains(current) || !onScreen(current.getBoundingClientRect())) {
        const item = first(choices(root));
        if (item) choose(item.el);
        return;
      }
      if (current.matches(edit)) current.focus();
      current.click();
      refresh();
    } else {
      if (e.repeat && Date.now() - lastMove < 105) return;
      lastMove = Date.now();
      if (v && !document.querySelector(".dv-player-fullscreen button")) v.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
      move(k);
    }
  }, true);
  window.addEventListener("keyup", (e) => {
    const k = key(e);
    if (held[k]) {
      delete held[k];
      stop(e);
    }
  }, true);
  window.addEventListener("scroll", refresh, true);
  window.addEventListener("resize", refresh);
  document.addEventListener("focusin", (e) => {
    if (e.target.matches(targets)) {
      current = e.target;
      refresh();
    }
  });
  function recover() {
    if (!document.body || document.hidden) return;
    if (activeURL !== location.href) {
      current = null;
      activeURL = location.href;
      lastBox = null;
    }
    const root = scope();
    if (player() && (!current || !current.closest("#dv-web-player,.dv-player-fullscreen")) && root === document.body) {
      current = null;
      if (ring) ring.style.display = "none";
      return;
    }
    if (!valid(current) || !root.contains(current)) {
      const list = choices(root).filter((a) => onScreen(a.box));
      const item = lastBox && root === document.body ? list.sort((a, b) => Math.abs(midX(a.box) - midX(lastBox)) + Math.abs(midY(a.box) - midY(lastBox)) - Math.abs(midX(b.box) - midX(lastBox)) - Math.abs(midY(b.box) - midY(lastBox)))[0] : first(list);
      current = item ? item.el : null;
    }
    refresh();
  }
  recover();
  setInterval(recover, 650);
})();
(function() {
  function shown(el) {
    return !!(el && el.getClientRects().length && getComputedStyle(el).visibility === "visible");
  }
  console.log("%cPrime Video Enhanced", "color: #00aeef;font-size: 2em;");
  const settings = {
    Amazon: {
      skipIntro: true,
      skipCredits: true,
      skipAd: true,
      selfAd: true,
      speedSlider: true,
      filterPaid: true,
      xray: true,
      continuePosition: true,
      watchCredits: false
    },
    Video: {
      doubleClick: true,
      scrollVolume: true,
      userAgent: false
    },
    General: {
      sliderSteps: 5,
      sliderMax: 30
    },
    Statistics: {
      AmazonAdTimeSkipped: 0,
      IntroTimeSkipped: 0,
      RecapTimeSkipped: 0,
      SegmentsSkipped: 0
    }
  };
  const ua = navigator.userAgent;
  const isMobile = /mobile|streamingEnhanced/i.test(ua);
  let lastAdTimeText = 0;
  let videoSpeed = 1;
  const url = window.location.href;
  const hostname = window.location.hostname;
  const title = document.title;
  const isPrimeVideo = /amazon|primevideo/i.test(hostname) && (/video/i.test(title) || /video/i.test(url));
  function parseAdTime(timeText) {
    if (!timeText) return null;
    const match = timeText.match(/(\d+):(\d+)/);
    if (match) {
      return parseInt(match[1]) * 60 + parseInt(match[2]);
    }
    const secondsMatch = timeText.match(/(\d+)/);
    return secondsMatch ? parseInt(secondsMatch[1]) : null;
  }
  function createSlider(video, position) {
    const sliderContainer = document.createElement("div");
    sliderContainer.style.cssText = "display: none; position: absolute; z-index: 999; background: rgba(0,0,0,0.7); padding: 10px; border-radius: 5px;";
    const speedDisplay = document.createElement("span");
    speedDisplay.id = "videoSpeed";
    speedDisplay.textContent = "1.0x";
    speedDisplay.style.cssText = "color: white; margin-right: 10px; cursor: pointer;";
    const slider = document.createElement("input");
    slider.type = "range";
    slider.id = "videoSpeedSlider";
    slider.min = "6";
    slider.max = "30";
    slider.value = "10";
    slider.style.cssText = "width: 200px; height: 1em; background: rgb(221, 221, 221);";
    sliderContainer.appendChild(speedDisplay);
    sliderContainer.appendChild(slider);
    if (position) {
      position.appendChild(sliderContainer);
    }
    speedDisplay.onclick = function() {
      sliderContainer.style.display = sliderContainer.style.display === "block" ? "none" : "block";
    };
    slider.oninput = function() {
      const speed = parseFloat(slider.value) / 10;
      video.playbackRate = speed;
      speedDisplay.textContent = speed.toFixed(1) + "x";
      videoSpeed = speed;
    };
  }
  function addSkippedTime(startTime, endTime, key) {
    if (typeof startTime === "number" && typeof endTime === "number" && endTime > startTime) {
      console.log(key, endTime - startTime);
      settings.Statistics[key] += endTime - startTime;
    }
  }
  const AmazonVideoClass = ".dv-player-fullscreen video";
  const config = { attributes: true, childList: true, subtree: true };
  const AmazonObserver = new MutationObserver(function() {
    var _a, _b, _c, _d, _e, _f;
    if ((_a = settings.Amazon) == null ? void 0 : _a.filterPaid) Amazon_FilterPaid();
    const video = document.querySelector(AmazonVideoClass);
    if ((_b = settings.Amazon) == null ? void 0 : _b.skipCredits) Amazon_Credits();
    if ((_c = settings.Amazon) == null ? void 0 : _c.watchCredits) Amazon_Watch_Credits();
    if ((_d = settings.Amazon) == null ? void 0 : _d.speedSlider) Amazon_SpeedSlider(video);
    if ((_e = settings.Amazon) == null ? void 0 : _e.xray) Amazon_xray();
    if ((_f = settings.Video) == null ? void 0 : _f.scrollVolume) Amazon_scrollVolume();
  });
  const AmazonSkipIntroConfig = {
    attributes: true,
    attributeFilter: [".skipelement"],
    subtree: true,
    childList: true,
    attributeOldValue: false
  };
  let lastIntroTime = -1;
  function resetLastIntroTime() {
    setTimeout(() => {
      lastIntroTime = -1;
    }, 5e3);
  }
  const AmazonSkipIntroObserver = new MutationObserver(function() {
    var _a, _b;
    if ((_a = settings.Amazon) == null ? void 0 : _a.skipIntro) {
      const button = document.querySelector("[class*=skipelement]");
      if (shown(button)) {
        const video = document.querySelector(AmazonVideoClass);
        const time = Math.floor((_b = video == null ? void 0 : video.currentTime) != null ? _b : 0);
        if (typeof time === "number" && lastIntroTime != time) {
          lastIntroTime = time;
          resetLastIntroTime();
          button.click();
          console.log("Intro skipped", button);
          setTimeout(function() {
            if (video) addSkippedTime(time, video.currentTime, "IntroTimeSkipped");
          }, 50);
        }
      }
    }
  });
  async function Amazon_scrollVolume() {
    const volumeControl = document.querySelector('[aria-label="Volume"]:not(.enhanced)');
    if (volumeControl) {
      volumeControl.classList.add("enhanced");
      volumeControl == null ? void 0 : volumeControl.addEventListener("wheel", (event) => {
        const video = document.querySelector(AmazonVideoClass);
        if (!video) return;
        let volume = video.volume;
        if (event.deltaY < 0) volume = Math.min(1, volume + 0.1);
        else volume = Math.max(0, volume - 0.1);
        video.volume = volume;
      });
    }
  }
  async function Amazon_Credits() {
    var _a;
    const button = document.querySelector("[class*=nextupcard-button]");
    if (button) {
      const newEpNumber = document.querySelector("[class*=nextupcard-episode]");
      if ((newEpNumber == null ? void 0 : newEpNumber.textContent) && !/(?:^|\s)1(?!\S)/.exec(newEpNumber.textContent) && lastAdTimeText != newEpNumber.textContent) {
        lastAdTimeText = (_a = newEpNumber.textContent) != null ? _a : "";
        setTimeout(() => {
          lastAdTimeText = 0;
        }, 1e3);
        button.click();
        settings.Statistics.SegmentsSkipped++;
        console.log("skipped Credits", button);
      }
    }
  }
  async function Amazon_Watch_Credits() {
    const button = document.querySelector("[class*=nextupcardhide-button]");
    if (button) {
      button.click();
      settings.Statistics.SegmentsSkipped++;
      console.log("Watched Credits", button);
    }
  }
  async function Amazon_SpeedSlider(video) {
    var _a, _b;
    if (video) {
      const alreadySlider = document.querySelector(".dv-player-fullscreen #videoSpeedSlider");
      if (!alreadySlider) {
        const position = (_b = (_a = document.querySelector(".dv-player-fullscreen [class*=infobar-container]")) == null ? void 0 : _a.firstChild) == null ? void 0 : _b.lastChild;
        if (position && position.appendChild && position.nodeType === 1) createSlider(video, position);
      }
    }
  }
  async function Amazon_FilterPaid() {
    if (url.includes("storefront") || url.includes("genre") || url.includes("movie") || url.includes("Amazon-Video")) {
      document.querySelectorAll("section[data-testid='standard-carousel'] ul").forEach((a) => {
        if (a.querySelector("svg.NbhXwl")) deletePaidCategory(a);
      });
    }
  }
  async function deletePaidCategory(a) {
    if (a.children.length - a.querySelectorAll('[data-hidden="true"]').length - 2 <= a.querySelectorAll("[data-testid='card-overlay'] svg.NbhXwl").length) {
      const section = a.closest('[class*="+OSZzQ"]');
      console.log("Filtered paid category", section);
      section == null ? void 0 : section.remove();
      settings.Statistics.SegmentsSkipped++;
    } else {
      a.querySelectorAll("li").forEach((b) => {
        if (!b.querySelector("svg.NbhXwl")) return;
        b.remove();
        settings.Statistics.SegmentsSkipped++;
      });
    }
  }
  function Amazon_FreeveeTimeout() {
    const AdInterval = setInterval(function() {
      if (!settings.Amazon.skipAd) {
        console.log("stopped observing| FreeVee Ad");
        clearInterval(AdInterval);
        return;
      }
      const video = document.querySelector(AmazonVideoClass);
      if (video && !video.paused && video.currentTime > 0) {
        skipAd(video);
      }
    }, 100);
  }
  async function skipAd(video) {
    var _a, _b, _c, _d;
    const adTimeText = document.querySelector(".dv-player-fullscreen .atvwebplayersdk-ad-timer-text");
    if (shown(adTimeText)) {
      let adTime = parseAdTime((_b = (_a = adTimeText == null ? void 0 : adTimeText.childNodes) == null ? void 0 : _a[0]) == null ? void 0 : _b.textContent) || parseAdTime((_d = (_c = adTimeText == null ? void 0 : adTimeText.childNodes) == null ? void 0 : _c[1]) == null ? void 0 : _d.textContent);
      if (!document.querySelector(".fu4rd6c.f1cw2swo") && typeof adTime == "number" && adTime > 1 && !lastAdTimeText) {
        lastAdTimeText = adTime;
        const bigTime = 90;
        setTimeout(() => {
          lastAdTimeText = 0;
        }, adTime > bigTime ? 3e3 : 1e3);
        const skipTime = adTime > bigTime ? bigTime : adTime - 1;
        video.currentTime += skipTime;
        console.log("FreeVee Ad skipped, length:", skipTime, "s");
        settings.Statistics.AmazonAdTimeSkipped += skipTime;
        settings.Statistics.SegmentsSkipped++;
      }
    }
  }
  async function Amazon_selfAdTimeout() {
    const AdInterval = setInterval(function() {
      if (!settings.Amazon.selfAd) {
        console.log("stopped observing| Self Ad");
        clearInterval(AdInterval);
        return;
      }
      const video = document.querySelector(AmazonVideoClass);
      if (video) {
        video.onplay = function() {
          var _a, _b, _c, _d, _e;
          const dvWebPlayer = document.querySelector("#dv-web-player");
          if (dvWebPlayer && getComputedStyle(dvWebPlayer).display != "none") {
            const button = document.querySelector(".fu4rd6c.f1cw2swo");
            if (button) {
              const adTime = parseInt((_e = (_d = (_c = /:\d+/.exec((_b = (_a = document.querySelector(".atvwebplayersdk-adtimeindicator-text")) == null ? void 0 : _a.innerHTML) != null ? _b : "")) == null ? void 0 : _c[0]) == null ? void 0 : _d.substring(1)) != null ? _e : "");
              setTimeout(() => {
                button.click();
                if (typeof adTime === "number") settings.Statistics.AmazonAdTimeSkipped += adTime;
                settings.Statistics.SegmentsSkipped++;
                console.log("Self Ad skipped, length:", adTime, button);
              }, 150);
            }
          }
        };
      }
    }, 100);
  }
  async function Amazon_xray() {
    var _a;
    (_a = document.querySelector(".xrayQuickViewList")) == null ? void 0 : _a.remove();
    const b = document.querySelector(".fkpovp9.f8hspre:not(.enhanced)");
    if (b) {
      b.classList.add("enhanced");
      b.style.backgroundColor = "transparent";
      b.style.background = "transparent";
    }
  }
  async function Amazon_doubleClick() {
    var _a;
    if ((_a = settings.Video) == null ? void 0 : _a.doubleClick) {
      document.ondblclick = function() {
        const button = document.querySelector(".dv-player-fullscreen button[class*=fullscreen-button]");
        button == null ? void 0 : button.click();
      };
    } else {
      document.ondblclick = null;
    }
  }
  if (isPrimeVideo && /(^|\.)primevideo\.com$/i.test(hostname)) {
    console.log("Prime Video detected, initializing...");
    setTimeout(() => {
      var _a, _b, _c;
      AmazonSkipIntroObserver.observe(document, AmazonSkipIntroConfig);
      AmazonObserver.observe(document, config);
      if ((_a = settings.Video) == null ? void 0 : _a.doubleClick) Amazon_doubleClick();
      if ((_b = settings.Amazon) == null ? void 0 : _b.selfAd) Amazon_selfAdTimeout();
      if ((_c = settings.Amazon) == null ? void 0 : _c.skipAd) {
        setTimeout(() => Amazon_FreeveeTimeout(), 1e3);
      }
      console.log("Prime Video Enhanced initialized successfully");
    }, 1e3);
  }
  window.primeVideoSettings = settings;
  window.addEventListener("pagehide", function(e) {
    if (!e.persisted) {
      AmazonObserver.disconnect();
      AmazonSkipIntroObserver.disconnect();
    }
  });
})();
