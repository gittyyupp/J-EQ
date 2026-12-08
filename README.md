# J-EQ

Simple, Autonomous, 10-Band Audio EQ for Firefox and Chrome.

Copyright (c) 2026 J. Y. — [MIT License](LICENSE).

[Download both editions (ZIP)](https://github.com/gittyyupp/J-EQ/archive/refs/heads/main.zip). Extract the archive before installation.

| Browser | Source | Installation |
|---|---|---|
| Chrome 116+ | [chrome](chrome/) | Load unpacked in chrome://extensions |
| Firefox 115+ (target) | [firefox](firefox/) | Load Temporary Add-on in about:debugging |

## Downloads

- [Chrome ZIP](https://raw.githubusercontent.com/gittyyupp/J-EQ/main/packages/J-EQ-Chrome.zip)
- [Firefox XPI (unsigned)](https://raw.githubusercontent.com/gittyyupp/J-EQ/main/packages/J-EQ-Firefox-1.0.0.xpi)
- [Complete source and tests](https://github.com/gittyyupp/J-EQ/archive/refs/heads/main.zip)

## Chrome
Open chrome://extensions, enable Developer mode and load the chrome directory containing manifest.json. Start playback and enable J EQ in the tab.

## Firefox
Open about:debugging#/runtime/this-firefox and choose Load Temporary Add-on. Select the downloaded XPI or firefox/extension/manifest.json. Refresh the media tab and switch J EQ on. The extension is unsigned; temporary installation does not persist across browser restarts. Native Firefox execution has not been verified. Some protected or cross-origin media is unsupported.

## Source and tests
Chrome's original audio engine and Firefox's reconstructed engine are separate. See each browser's README for design, privacy, validation and limitations.
