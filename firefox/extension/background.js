'use strict';
const tabsState = new Map();
const frameStatus = new Map();
const defaults = browser.storage.local.get('defaults').then(x => JEQ.clean(x.defaults)).catch(()=>JEQ.clean());
let saved = defaults;
async function stateFor(id) {
  if (!tabsState.has(id)) {
    const initial = await saved;
    if (!tabsState.has(id)) tabsState.set(id, JEQ.clean({...initial,enabled:false}));
  }
  return tabsState.get(id);
}
function statusFor(id) { return [...(frameStatus.get(id)?.values() || [])]; }
async function broadcast(id,state) {
  try { await browser.tabs.sendMessage(id,{type:'JEQ_APPLY',state}); } catch (_) { /* no injectable page */ }
}
browser.runtime.onMessage.addListener((m,sender) => {
  if (!m || typeof m.type !== 'string') return;
  if (sender.tab) {
    const id=sender.tab.id, frame=sender.frameId ?? 0;
    if (m.type==='JEQ_HELLO') {
      frameStatus.get(id)?.delete(frame);
      return stateFor(id);
    }
    if (m.type==='JEQ_STATUS') {
      if (!frameStatus.has(id)) frameStatus.set(id,new Map());
      const value=m.status || {};
      frameStatus.get(id).set(frame,{attached:Number(value.attached)||0, skipped:Number(value.skipped)||0, errors:Number(value.errors)||0, waiting:!!value.waiting, changed:Number(value.changed)||0});
      return Promise.resolve(true);
    }
    return;
  }
  if (sender.id !== browser.runtime.id || !Number.isInteger(m.tabId)) return;
  const id=m.tabId;
  if(m.type==='JEQ_GET') return stateFor(id).then(state=>({state,frames:statusFor(id)}));
  if(m.type==='JEQ_SET') {
    const state=JEQ.clean(m.state); tabsState.set(id,state);
    browser.browserAction.setBadgeText({tabId:id,text:state.enabled?(state.bypass?'–':'EQ'):''}).catch(()=>{});
    browser.browserAction.setBadgeBackgroundColor({tabId:id,color:'#176b5d'}).catch(()=>{});
    return broadcast(id,state).then(()=>({state,frames:statusFor(id)}));
  }
  if(m.type==='JEQ_SAVE') {
    const state=JEQ.clean({...m.state,enabled:false});
    saved=Promise.resolve(state);
    return browser.storage.local.set({defaults:state}).then(()=>true);
  }
});
browser.tabs.onRemoved.addListener(id=>{tabsState.delete(id);frameStatus.delete(id);});
browser.tabs.onUpdated.addListener((id,change)=>{if(change.status==='loading')frameStatus.delete(id);});
