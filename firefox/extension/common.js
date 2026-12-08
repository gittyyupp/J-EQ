/* J EQ: shared settings, no external dependencies. */
(() => {
  'use strict';
  const frequencies = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  const presets = {
    Flat: [0,0,0,0,0,0,0,0,0,0],
    'Bass boost': [7,6,4,2,0,0,0,0,0,0],
    'Vocal clarity': [-4,-3,-2,-1,1,3,4,3,1,0],
    'Treble lift': [0,0,0,0,0,1,2,4,5,4],
    Rock: [4,3,1,-1,-2,0,2,3,4,3],
    Electronic: [5,4,2,0,-2,-1,1,3,4,4],
    'Night / soft': [-4,-3,-2,0,1,2,1,-1,-3,-4],
    'Warm vinyl': [2,3,2,1,0,-1,-1,-2,-3,-3]
  };
  const clamp = (v, min, max, fallback) => typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  const clean = (input = {}) => { const s = input || {}; return ({enabled: s.enabled === true, bypass: s.bypass === true, autoHeadroom: s.autoHeadroom !== false,
    volume: clamp(s.volume, 0, 150, 100), gains: frequencies.map((_,i) => clamp(s.gains?.[i], -12, 12, 0))}); };
  const dbGain = db => Math.pow(10, db/20);
  // RBJ peaking biquad, used for the popup's response and estimated headroom.
  const response = (f, center, db, rate = 48000, Q = 1.414) => {
    if (!db || center >= rate/2) return 0;
    const A = Math.pow(10,db/40), w0 = 2*Math.PI*center/rate, alpha = Math.sin(w0)/(2*Q);
    const b = [1+alpha*A,-2*Math.cos(w0),1-alpha*A], a = [1+alpha/A,b[1],1-alpha/A];
    const w=2*Math.PI*Math.min(f,rate/2-0.001)/rate;
    const mag = x => Math.hypot(x[0]+x[1]*Math.cos(w)+x[2]*Math.cos(2*w), x[1]*Math.sin(w)+x[2]*Math.sin(2*w));
    return 20*Math.log10(mag(b)/mag(a));
  };
  const curve = (gains,f,rate=48000) => gains.reduce((sum,g,i)=>sum+response(f,frequencies[i],g,rate),0);
  const headroom = (gains,rate=48000) => {
    let peak=0; for(let i=0;i<=160;i++) peak=Math.max(peak,curve(gains,20*Math.pow(Math.min(22000,rate/2-1)/20,i/160),rate));
    return -Math.ceil(peak*10)/10;
  };
  globalThis.JEQ = {frequencies,presets,clean,dbGain,curve,headroom};
})();
