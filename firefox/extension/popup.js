'use strict';
const $=id=>document.getElementById(id);
let tabId=null,state=JEQ.clean(), pending=0, sequence=0, timer=null, lastNote='', noteUntil=0;
const sliders=[], outputs=[];
for(const [i,f] of JEQ.frequencies.entries()){
  const box=document.createElement('div');box.className='band';
  const output=document.createElement('output');output.htmlFor=`band${i}`;
  const input=document.createElement('input');Object.assign(input,{id:`band${i}`,type:'range',min:'-12',max:'12',step:'1',value:'0'});
  const label=document.createElement('label');label.htmlFor=input.id;label.textContent=f>=1000?`${f/1000}k`:String(f);input.setAttribute('orient','vertical');input.setAttribute('aria-label',`${f} Hz gain in decibels`);
  input.addEventListener('input',()=>{state.gains[i]=Number(input.value);changed();});
  box.append(output,input,label);$('bands').append(box);sliders.push(input);outputs.push(output);
}
for(const name of ['Custom',...Object.keys(JEQ.presets)]){const opt=document.createElement('option');opt.value=name;opt.textContent=name;$('preset').append(opt);}
function render(){
  sliders.forEach((el,i)=>{el.value=state.gains[i];outputs[i].textContent=(state.gains[i]>0?'+':'')+state.gains[i];});
  $('enable').textContent=state.enabled?'ON':'OFF';$('enable').setAttribute('aria-pressed',String(state.enabled));
  $('volume').value=state.volume;$('voltext').textContent=`${state.volume}%`;$('bypass').checked=state.bypass;$('auto').checked=state.autoHeadroom;
  $('preset').value=Object.keys(JEQ.presets).find(k=>JEQ.presets[k].every((g,i)=>g===state.gains[i]))||'Custom';
  const g=state.gains;const head=state.autoHeadroom?JEQ.headroom(g):0;$('headroom').textContent=`HEADROOM ${head.toFixed(1)} dB`;
  const path=Array.from({length:121},(_,i)=>{const x=i*400/120,y=48-Math.max(-18,Math.min(18,JEQ.curve(g,20*Math.pow(1000,i/120))))*2.6;return `${i?'L':'M'}${x.toFixed(2)} ${y.toFixed(2)}`;}).join(' ');$('curve').setAttribute('d',path);
}
function note(msg){lastNote=msg;noteUntil=Date.now()+3000;$('status').textContent=msg;}
function status(frames){
  if(Date.now()<noteUntil){$('status').textContent=lastNote;return;}
  const count=k=>frames.reduce((sum,f)=>sum+(f[k]||0),0);let s;
  if(!frames.length)s='No page connection. Reload this web tab; Firefox internal pages are unsupported.';
  else if(count('changed'))s='Media source changed to an unsupported type. Restore original audio if playback is silent.';
  else if(!state.enabled)s='Off · enable to process this tab only.';
  else if(state.bypass)s='Bypassed · original level, flat response.';
  else if(count('attached'))s=`Active · ${count('attached')} media element(s) routed.`;
  else if(frames.some(f=>f.waiting))s='Click or play media in the page to unlock the audio engine.';
  else s='Waiting for supported media in this tab.';
  if(count('skipped'))s+=` ${count('skipped')} unsupported source(s) skipped.`;
  if(count('errors'))s+=` ${count('errors')} source error(s).`;
  $('status').textContent=s;
}
const msg=(type,extra={})=>browser.runtime.sendMessage({type,tabId,...extra});
// Each gesture is sent immediately; closing the popup does not cancel a queued local debounce.
function changed(){render();if(tabId===null)return;const n=++sequence;pending++;msg('JEQ_SET',{state:JEQ.clean(state)}).then(r=>{if(r&&n===sequence)status(r.frames);}).catch(()=>{if(n===sequence)note('Could not apply settings. Reopen J EQ.');}).finally(()=>pending--);}
$('enable').addEventListener('click',()=>{state.enabled=!state.enabled;changed();});
$('preset').addEventListener('change',()=>{if(JEQ.presets[$('preset').value]){state.gains=[...JEQ.presets[$('preset').value]];changed();}});
$('reset').addEventListener('click',()=>{state.gains=Array(10).fill(0);changed();});
$('volume').addEventListener('input',()=>{state.volume=Number($('volume').value);changed();});
$('bypass').addEventListener('change',()=>{state.bypass=$('bypass').checked;changed();});
$('auto').addEventListener('change',()=>{state.autoHeadroom=$('auto').checked;changed();});
$('save').addEventListener('click',async()=>{try{await msg('JEQ_SAVE',{state:JEQ.clean(state)});note('Saved. New tabs start off with these settings.');}catch(_){note('Unable to save settings.');}});
$('reload').addEventListener('click',async()=>{try{state.enabled=false;render();await msg('JEQ_SET',{state:JEQ.clean(state)});await browser.tabs.reload(tabId);note('Reloading with EQ off.');}catch(_){note('Could not reload. Disable EQ and reload manually.');}});
(async()=>{try{const [tab]=await browser.tabs.query({active:true,currentWindow:true});tabId=tab.id;const r=await msg('JEQ_GET');state=JEQ.clean(r.state);render();status(r.frames);timer=setInterval(async()=>{try{if(!pending){const r=await msg('JEQ_GET');status(r.frames);}}catch(_){}},800);}catch(_){note('No active web tab.');}})();
window.addEventListener('pagehide',()=>{clearInterval(timer);});
