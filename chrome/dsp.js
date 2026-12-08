/* Pure settings normalization shared by the popup and audio engine. */
globalThis.JEQ = {
  frequencies: [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000],
  presets: {
    Flat: [0,0,0,0,0,0,0,0,0,0],
    Warm: [3,3,2,1,0,-1,-1,0,0,-1],
    Voice: [-4,-3,-2,-1,0,2,4,3,1,0],
    Bass: [6,5,3,1,0,0,0,0,0,0],
    Clarity: [-2,-1,0,0,-1,1,2,3,2,1]
  },
  normalize(s = {}) {
    const clamp = (v, lo, hi, fallback) => Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Number(v))) : fallback;
    return {
      bands: this.frequencies.map((_, i) => clamp(s.bands?.[i] ?? 0, -12, 12, 0)),
      volume: clamp(s.volume ?? 100, 0, 150, 100),
      preamp: clamp(s.preamp ?? 0, -24, 6, 0),
      auto: s.auto !== false, bypass: s.bypass === true
    };
  },
  headroom(s) { return s.auto && !s.bypass ? -Math.max(0, ...s.bands) : 0; }
};
