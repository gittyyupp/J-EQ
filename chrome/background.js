let creating;
async function ensureDocument() {
  if (await chrome.offscreen.hasDocument()) return;
  if (!creating) creating = chrome.offscreen.createDocument({
    url: 'offscreen.html', reasons: ['USER_MEDIA'],
    justification: 'Process user-selected tab audio through a local equalizer.'
  }).finally(() => { creating = null; });
  await creating;
}
async function relay(message) {
  return chrome.runtime.sendMessage({...message, target: 'audio'});
}
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m.target !== 'worker') return;
  (async () => {
    if (m.type === 'start') {
      await ensureDocument();
      const state = await relay({type: 'state', tabId: m.tabId});
      if (state.active) return state;
      const streamId = await chrome.tabCapture.getMediaStreamId({targetTabId: m.tabId});
      return relay({...m, streamId});
    }
    if (!await chrome.offscreen.hasDocument()) return {active: false};
    return relay(m);
  })().then(reply).catch(e => reply({error: e.message}));
  return true;
});
chrome.tabs.onRemoved.addListener(tabId => {
  chrome.offscreen.hasDocument().then(exists => exists && relay({type: 'stop', tabId})).catch(() => {});
});
