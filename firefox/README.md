# J EQ — Firefox 1.0.0

Copyright (c) 2026 J. Y. — MIT License.

A standalone Firefox WebExtension reconstruction of J EQ. Firefox 115+ is the declared target, not a verified runtime compatibility claim.

## Temporary installation
1. Download the repository ZIP and extract it.
2. In Firefox open about:debugging#/runtime/this-firefox.
3. Select **Load Temporary Add-on** and choose firefox/extension/manifest.json.
4. Refresh an existing media tab, play some media, open J EQ in the Extensions toolbar menu (pin it if desired), and click OFF to enable. Click inside the page if the engine is waiting for a gesture.
5. Adjust the bands or choose a preset. Closing the popup does not stop the effect. To remove the graph entirely, use Restore original audio (reloads that tab with EQ off).

The extension is unsigned; normal Firefox requires Mozilla signing for permanent installation. A temporary add-on is removed on browser restart. Signing is not included. See https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/ .

## Design
- Ten peaking filters at 31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000 Hz; ±12 dB, Q=1.414.
- Eight presets, 0–150% master, bypass, estimated automatic headroom, frequency-response display (not a live spectrum analyzer).
- Independent per-tab settings held by the background page, retained during navigation and while the popup is closed. Save as default stores the curve, master, bypass and headroom settings locally for new tabs. New tabs always start off. Session settings are not retained across a full browser restart.
- Content scripts run on HTTP/HTTPS pages and accessible frames. They inspect local media elements; no telemetry, requests to remote services, audio recording or data export. Broad site access allows per-tab operation across navigation and embedded players. The extension is inactive until manually enabled per tab.
- Conservative source selection: same-origin HTTP/HTTPS, same-origin blob, data URLs. Cross-origin direct media is skipped even when CORS might allow it, to avoid known Web Audio silent output issues. DRM/protected media, live srcObject streams, sites using their own AudioContext, and Firefox internal pages are not supported. A same-origin URL that redirects cross-origin or a source that changes after routing can still become silent. Restore original audio reloads the page to recover. Bypass provides unity gain and flat filters, not removal of the Web Audio graph. There is no Firefox-wide tab capture.
- Multiple media elements are mixed; headroom is an approximation and does not guarantee no clipping, particularly at >100% master or with simultaneous sources. Use lower master if needed. Audio graph stays in the document until reload.

## Verification and open items
- JavaScript syntax: PASS (Node 22) in the original build.
- node tests/test_core.cjs: PASS in the original build; settings, mathematical filter response, headroom, per-tab isolation, save defaults, navigation cleanup.
- python tests/test_browser.py: PASS in Chromium with mocked extension messaging and actual Web Audio processing. Measured +6 dB at 1 kHz with master at 70% versus bypass: amplitude ratio 1.397 (expected 1.397). Cross-origin skip and bypass verified. Requires Python Playwright and /usr/bin/chromium to reproduce.
- Firefox binary unavailable in build environment: Firefox extension loading, autoplay behavior, Firefox 115 layout, and actual sites (YouTube, etc.) still need smoke tests. No claim of full Firefox validation.
- Mozilla signing and permanent distribution remain outstanding.

## Rebuild
From the firefox folder, run: cd extension && zip -r ../J-EQ-Firefox-1.0.0.xpi .
