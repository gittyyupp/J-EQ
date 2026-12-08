const sessions = new Map();
function apply(session, settings) {
  session.settings = JEQ.normalize(settings);
  const s = session.settings, now = session.context.currentTime;
  session.filters.forEach((f,i) => f.gain.setTargetAtTime(s.bypass ? 0 : s.bands[i], now, .02));
  session.gain.gain.setTargetAtTime(s.volume / 100 * 10 ** ((s.preamp + JEQ.headroom(s)) / 20), now, .02);
}
async function stop(tabId) {
  const session = sessions.get(tabId);
  if (!session) return;
  sessions.delete(tabId);
  session.stream.getTracks().forEach(t => t.stop());
  await session.context.close();
}
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m.target !== 'audio') return;
  (async () => {
    if (m.type === 'state') {
      const session = sessions.get(m.tabId);
      return {active: !!session, settings: session?.settings};
    }
    if (m.type === 'stop') { await stop(m.tabId); return {active: false}; }
    if (m.type === 'update') {
      const session = sessions.get(m.tabId);
      if (session) apply(session, m.settings);
      return {active: !!session};
    }
    if (m.type === 'start') {
      if (sessions.has(m.tabId)) return {active: true};
      let stream, context;
      try {
        stream = await navigator.mediaDevices.getUserMedia({audio: {mandatory: {
          chromeMediaSource: 'tab', chromeMediaSourceId: m.streamId
        }}, video: false});
        context = new AudioContext();
        const source = context.createMediaStreamSource(stream);
        const filters = JEQ.frequencies.map(hz => {
          const f = context.createBiquadFilter();
          f.type = 'peaking'; f.frequency.value = Math.min(hz, context.sampleRate * .45); f.Q.value = 1.4;
          return f;
        });
        const gain = context.createGain();
        let last = source;
        filters.forEach(f => { last.connect(f); last = f; });
        last.connect(gain); gain.connect(context.destination);
        const session = {context, stream, source, filters, gain};
        apply(session, m.settings);
        await context.resume();
        sessions.set(m.tabId, session);
        stream.getAudioTracks().forEach(t => t.addEventListener('ended', () => stop(m.tabId)));
        return {active: true, settings: session.settings};
      } catch(e) {
        stream?.getTracks().forEach(t => t.stop());
        if (context) await context.close();
        throw e;
      }
    }
    return {error: 'Unknown audio command'};
  })().then(reply).catch(e => reply({error: e.message}));
  return true;
});
