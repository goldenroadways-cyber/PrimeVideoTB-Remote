# PrimeVideoTB Remote

Unofficial Samsung Frame adaptation of [PrimeVideoTB 1.0.1](https://github.com/dchwilk/PrimeVideoTB) by Ygreck. Modified December 2026. GPL-3.0-only. No affiliation with Amazon or Samsung.

## Installation
In TizenBrew, open **Module Manager → Add from GitHub**. Enter the owner and repository from this page's URL, for example `OWNER/PrimeVideoTB-Remote`, replacing OWNER with the GitHub username. Select Done, then open **PrimeVideoTB Remote** from Home. You can keep the original PrimeVideoTB entry and remove only the Remote entry to undo the change.

## Controls
- Look for a cyan outline. Press a direction to select the nearest control in that direction. Press the centre button once to activate it.
- Select a search field with the centre button. Use the TV keyboard and Done to return to browsing.
- During fullscreen playback use Play/Pause or centre (when no player button is selected). Fast-forward and rewind seek 10 seconds where supported. Back leaves browser fullscreen or returns in browser history if the TV passes it through.
- The original Up/Down playback speed shortcuts were replaced by navigation. This version also adapts unsupported JavaScript, visibility checks and CSS selectors for older TV browsers.

## Limitations
Tested on a simulated page, not on a physical TV. This module runs inside the Prime Video website and can access page content. Review before signing in. It does not send input to an external server. Site changes, embedded frames, TV system keys, browser support and protected playback can limit navigation or video. Existing upstream promotional and Freevee skipping features are best effort. Regular ad removal is unverified.

## Rebuild
From this folder run `npm ci --prefix source --ignore-scripts`, then `cd source`, `node build.cjs` and `node test.cjs`. The rebuilt module files appear under source/PrimeVideoTB-Remote. No signing keys or TV settings are needed.
