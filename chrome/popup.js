let tabId, active = false, settings = JEQ.normalize();
const $ = id => document.getElementById(id);
const send = data => chrome.runtime.sendMessage({target: 'worker', tabId, ...data});
const descriptions = ['Sub-bass / rumble','Deep bass','Bass body','Warmth','Low midrange','Midrange','Voice presence','Definition','Brightness','Air'];
for (const name of [...Object.keys(JEQ.presets), 'Custom']) {
  const option = document.createElement('option'); option.textContent = name; $('preset').append(option);
}
JEQ.frequencies.forEach((hz, i) => {
  const label = document.createElement('label'); label.className = 'band';
  const out = document.createElement('output'); out.id = 'value'+i;
  const input = document.createElement('input'); input.type='range'; input.min=-12; input.max=12; input.step=1; input.id='band'+i;
  input.title = `${hz} Hz — ${descriptions[i]}. Boost or cut by up to 12 dB. Double-click to return to zero.`;
  input.setAttribute('aria-label', `${hz} Hz ${descriptions[i]}`);
  const text = document.createElement('span'); text.textContent = hz >= 1000 ? hz/1000+'k' : hz;
  label.append(out, input, text); $('bands').append(label);
  input.addEventListener('input', () => {settings.bands[i]=Number(input.value); render(); save();});
  input.addEventListener('dblclick', () => {settings.bands[i]=0;render();save();});
});
function render() {
  settings.bands.forEach((v,i) => { $('band'+i).value=v; $('value'+i).value=(v>0?'+':'')+v; });
  for (const key of ['volume','preamp']) $(key).value=settings[key];
  $('volumeValue').value=settings.volume+'%'; $('preampValue').value=settings.preamp+' dB';
  $('auto').checked=settings.auto; $('bypass').checked=settings.bypass;
  $('preset').value=Object.keys(JEQ.presets).find(k=>JEQ.presets[k].every((v,i)=>v===settings.bands[i])) || 'Custom';
  $('lamp').classList.toggle('on', active);
  $('power').textContent=active?'Stop on this tab':'Enable on this tab';
}
let updateQueue = Promise.resolve();
function save() {
  const snapshot=JSON.parse(JSON.stringify(settings));
  updateQueue=updateQueue.catch(()=>{}).then(async()=>{
    await chrome.storage.local.set({settings:snapshot});
    if (active) {
      const result=await send({type:'update',settings:snapshot});
      if(result?.error) throw new Error(result.error);
    }
  }).catch(e=>{$('status').textContent=e.message;});
}
for (const key of ['volume','preamp','auto','bypass']) $(key).addEventListener('input',()=>{
  settings[key]=$(key).type==='checkbox'?$(key).checked:Number($(key).value); render();save();
});
$('preset').addEventListener('change',()=>{const p=JEQ.presets[$('preset').value];if(p){settings.bands=[...p];render();save();}});
$('reset').addEventListener('click',()=>{settings=JEQ.normalize();render();save();});
$('power').addEventListener('click',async()=>{
  $('power').disabled=true;
  try {
    await updateQueue;
    const result=await send({type:active?'stop':'start',settings});
    if(result?.error) throw new Error(result.error);
    active=result.active;render();
    $('status').textContent=active?'Live · EQ stays active when you close this panel.':'Ready · Play audio in this tab, then enable.';
  } catch(e){$('status').textContent=e.message;}
  finally{$('power').disabled=false;}
});
(async()=>{
  try {
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(!tab?.id)throw new Error('Open a normal web tab first.');
    tabId=tab.id;
    const saved=await chrome.storage.local.get('settings');settings=JEQ.normalize(saved.settings);
    const state=await send({type:'state'});
    if(state?.error)throw new Error(state.error);
    active=state.active;
    if(state.settings)settings=JEQ.normalize(state.settings);
    render();$('power').disabled=false;
    $('status').textContent=active?'Live · EQ stays active when you close this panel.':'Ready · Play audio in this tab, then enable.';
  }catch(e){$('status').textContent=e.message;}
})();
