/* No page scripts, no source URL rewriting, no capture or network calls. */
(() => {
  'use strict';
  let state=JEQ.clean(), context=null, graph=null, timer=null, initialized=false, resuming=false, lastStatus='', errors=0;
  const attached=new Map(), failed=new WeakSet();
  const send = msg => browser.runtime.sendMessage(msg).catch(()=>{});
  function mediaElements() {
    const found=[];
    function walk(root){
      found.push(...root.querySelectorAll('audio,video'));
      for(const el of root.querySelectorAll('*')) if(el.shadowRoot) walk(el.shadowRoot);
    }
    walk(document); return found;
  }
  function safeMedia(el){
    if(el.mediaKeys || el.srcObject) return false; // protected media and live calls are left alone
    const src=el.currentSrc;
    if(!src) return false;
    try {
      const u=new URL(src,document.baseURI);
      return u.protocol==='data:' || ((u.protocol==='blob:' || u.protocol==='http:' || u.protocol==='https:') && u.origin===location.origin);
    } catch (_) { return false; }
  }
  function report(elements=mediaElements()){
    const status={attached:[...attached.keys()].filter(el=>el.isConnected).length,
      skipped:elements.filter(el=>!attached.has(el)&&el.currentSrc&&!safeMedia(el)).length,
      errors,waiting:state.enabled&&!state.bypass&&!!context&&context.state!=='running',
      changed:[...attached.keys()].filter(el=>el.isConnected&&el.currentSrc&&!safeMedia(el)).length};
    const value=JSON.stringify(status);
    if(value!==lastStatus){lastStatus=value;send({type:'JEQ_STATUS',status});}
  }
  function param(p,v){p.cancelScheduledValues(context.currentTime);p.setTargetAtTime(v,context.currentTime,0.015);}
  function updateGraph(){
    if(!graph) return;
    const active=state.enabled&&!state.bypass;
    graph.filters.forEach((f,i)=>param(f.gain,active?state.gains[i]:0));
    const head=active&&state.autoHeadroom?JEQ.headroom(state.gains,context.sampleRate):0;
    param(graph.pre.gain,JEQ.dbGain(head));
    param(graph.master.gain,active?state.volume/100:1);
  }
  function makeGraph(){
    if(graph) return;
    const pre=context.createGain(), master=context.createGain();
    const filters=JEQ.frequencies.map(f=>{const n=context.createBiquadFilter();n.type='peaking';n.frequency.value=Math.min(f,context.sampleRate/2-1);n.Q.value=1.414;n.gain.value=0;return n;});
    [pre,...filters].forEach((n,i)=>n.connect([...filters,master][i]));
    master.connect(context.destination);graph={pre,filters,master};updateGraph();
  }
  function scan(){
    const elements=mediaElements();
    // Keep previously routed elements connected even when removed/reinserted. Closing the document releases the graph.
    if(state.enabled&&!state.bypass&&context?.state==='running'){
      makeGraph();
      for(const el of elements){
        if(attached.has(el)||failed.has(el)||!safeMedia(el))continue;
        try {const source=context.createMediaElementSource(el);source.connect(graph.pre);attached.set(el,source);}
        catch(_){failed.add(el);errors++;}
      }
    }
    report(elements);
  }
  function wake(){
    if(!state.enabled||state.bypass)return;
    // Do not create contexts on frames with no candidate media.
    if(!context&&!mediaElements().some(safeMedia)){report();return;}
    if(!context){
      try{context=new AudioContext();context.addEventListener('statechange',scan);}
      catch(_){errors++;report();return;}
    }
    if(context.state!=='running'&&!resuming){resuming=true;context.resume().then(scan).catch(()=>report()).finally(()=>{resuming=false;});}
    scan();
  }
  function apply(next){
    state=JEQ.clean(next);updateGraph();
    if(state.enabled&&!state.bypass){if(!timer)timer=setInterval(wake,1500);wake();}
    else {if(timer){clearInterval(timer);timer=null;}report();}
  }
  // Trusted page gestures allow autoplay-restricted AudioContexts to resume.
  for(const name of ['pointerdown','keydown','play','loadedmetadata']) document.addEventListener(name,wake,true);
  browser.runtime.onMessage.addListener(m=>{
    if(m?.type==='JEQ_APPLY'){initialized=true;apply(m.state);return Promise.resolve(true);}
  });
  browser.runtime.sendMessage({type:'JEQ_HELLO'}).then(s=>{if(!initialized&&s){initialized=true;apply(s);}}).catch(()=>{});
})();
