# J EQ — Tab Equalizer

Copyright (c) 2026 J. Y.

## Install
1. Unzip this archive. Keep the Chrome source folder somewhere permanent.
2. In Chrome, open chrome://extensions.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked**, then choose the chrome folder containing manifest.json.
5. Pin J EQ from Chrome's puzzle-piece Extensions menu.
6. Open a music/video web tab, start playback, click J EQ and **Enable on this tab**.

Requires Chrome 116 or later. This is an unpacked extension, not a Chrome Web Store publication.

## Controls
- Ten peaking EQ bands, 32 Hz–16 kHz, ±12 dB. Double-click a band to reset it.
- Flat, Warm, Voice, Bass and Clarity presets. Adjust sliders for a custom curve.
- Volume 0–150%, preamp −24 to +6 dB, EQ bypass and auto headroom.
- Hover over controls for explanations. Sliders also work with keyboard arrow keys.
- Audio continues after the popup closes. Each enabled tab has its own live settings.
- The most recently edited settings become the starting settings for new tabs.
- **Stop on this tab** releases capture and returns to normal browser playback.

## Audio and privacy
All audio processing happens locally using Web Audio. No servers, uploads, recording, accounts, analytics, external libraries or website-reading permissions. tabCapture routes your selected tab's audio; offscreen keeps the processor running; storage remembers your controls; activeTab grants access after you click the extension. Chrome may show a sharing/capture indicator while enabled.

Auto headroom reduces gain by the largest individual boost. This is a conservative starting point, not a limiter or clipping guarantee: overlapping filters and volume above 100% can still distort. Reduce preamp when necessary. EQ bypass flattens the bands but preserves volume and preamp.

## Limits / troubleshooting
- Processes browser tabs only, not system audio or microphone input.
- Chrome internal pages and protected media may reject capture. Some sites may behave differently during capture or fullscreen playback.
- Requires clicking Enable for each tab; does not automatically capture sites.
- Captures end when a tab closes, Chrome exits, or the extension reloads. Enable again afterwards.
- If there is no sound: choose Stop, refresh the web tab, start playback and enable again. Check Chrome's tab mute and system volume too.
- If Chrome reports the tab is already captured, stop another audio capture extension first.

## Development
Manifest V3 service worker → tab stream ID → offscreen Web Audio chain: source → 10 biquad filters → gain → default output. Settings changes are smoothed over 20 ms. No build step. Source is included. MIT licensed.

## Validation
JavaScript syntax and DSP normalization/headroom checks were run in the build environment. Live tab capture must be verified on your Chrome installation; it was not exercised in an authenticated browser here.
