from pathlib import Path
from playwright.sync_api import sync_playwright
import base64, io, math, struct, wave
root=Path(__file__).resolve().parents[1]/'extension'
b=io.BytesIO()
with wave.open(b,'wb') as w:
    w.setparams((1,2,48000,0,'NONE','not compressed'))
    w.writeframes(b''.join(struct.pack('<h',int(3000*math.sin(2*math.pi*1000*i/48000))) for i in range(48000)))
uri='data:audio/wav;base64,'+base64.b64encode(b.getvalue()).decode()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    page=browser.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content('<audio id="a" loop></audio><audio id="foreign" src="https://example.invalid/test.mp3"></audio><button>Play</button>')
    page.evaluate('(uri)=>{document.querySelector("#a").src=uri;}',uri)
    page.evaluate('''() => {window.statuses=[];window.handlers=[];window.browser={runtime:{sendMessage:async m=>m.type==='JEQ_HELLO'?{enabled:false}:(statuses.push(m.status),true),onMessage:{addListener:f=>handlers.push(f)}}};const original=AudioContext.prototype.createGain;window.gains=[];AudioContext.prototype.createGain=function(){const n=original.call(this);gains.push(n);return n;};window.filters=[];const filter=AudioContext.prototype.createBiquadFilter;AudioContext.prototype.createBiquadFilter=function(){const n=filter.call(this);filters.push(n);return n;};}''')
    for f in ['common.js','engine.js']:page.add_script_tag(path=str(root/f))
    page.evaluate('document.querySelector("#a").play()')
    page.evaluate('handlers[0]({type:"JEQ_APPLY",state:{enabled:true,volume:70,autoHeadroom:false,gains:[0,0,0,0,0,6,0,0,0,0]}})')
    page.wait_for_function('statuses.some(s=>s.attached===1&&s.skipped===1)',timeout=6000)
    page.wait_for_timeout(350)
    assert page.evaluate('filters.length')==10
    assert abs(page.evaluate('filters[5].gain.value')-6)<.01
    assert abs(page.evaluate('gains[1].gain.value')-.7)<.01
    # Measure actual rendered audio from the real Web Audio graph, without capturing system audio.
    page.evaluate('''() => {window.analyser=gains[1].context.createAnalyser();analyser.fftSize=2048;gains[1].connect(analyser);window.rms=()=>{const x=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(x);return Math.sqrt(x.reduce((a,v)=>a+v*v,0)/x.length);};}''')
    page.wait_for_timeout(250); boost=page.evaluate('rms()'); assert boost>.04,boost
    page.evaluate('handlers[0]({type:"JEQ_APPLY",state:{enabled:true,bypass:true}})');page.wait_for_timeout(300)
    flat=page.evaluate('rms()');assert .04<flat<.09,flat
    assert 1.3<boost/flat<1.5,(boost,flat)
    assert abs(page.evaluate('filters[5].gain.value'))<.01
    assert abs(page.evaluate('gains[1].gain.value')-1)<.01
    assert not errors,errors
    print(f'PASS: real Web Audio routing, cross-origin skip, 10 filters, +6 dB band / 70% master, bypass; measured amplitude ratio {boost/flat:.3f} (expected 1.397)')
    browser.close()
