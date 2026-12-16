"""Start at the public entry point, play and reload. No private game hooks."""
import os, threading, functools, hashlib
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright

home=Path(__file__).resolve().parents[1]/'docs'
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=home))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=os.getenv('PLAY_URL',f'http://127.0.0.1:{server.server_port}/')
def zero_fuel(browser, engine):
    # Each path starts in an isolated browser context. Only the upgrade test seeds an old save.
    for mode, inputs in [('empty','A-BBC-BCA-'), ('paid','B-AABA-ACC-'),
                         ('aid','B-ABBA-ACC-'), ('upgrade','A-BBC-BCA-')]:
        mobile = mode in ('empty', 'aid')
        ctx=browser.new_context(viewport=dict(width=320 if mobile else 1280,height=840),has_touch=mobile)
        p=ctx.new_page()
        p.set_default_timeout(8000)
        errors=[]
        p.on('pageerror', lambda error:errors.append(str(error)))
        if mode=='upgrade':
            p.add_init_script("""if (!localStorage.getItem('return2127.0.2.0')) {
                localStorage.setItem('return2127.0.2.0', JSON.stringify({
                  version:'0.2.0',code:'0.2.0/2127001/3/1/1/A-BBC-BCA-',owned:1,
                  day:true,mute:true,intro:false,last:'',migrated:null
                }))
            }""")
        p.goto(url,timeout=90000)
        hit=p.tap if mobile else p.click
        def key(k):
            if k=='-': p.click('#depart')
            elif mobile: hit('[data-key='+k+']')
            else: p.keyboard.press(k.lower())
        def event():
            return p.get_attribute('#content','data-event')
        if mode!='upgrade':
            if p.locator('#skip').count(): hit('#skip')
            for k in inputs:
                if k=='-': p.click('#depart')
                else: p.keyboard.press(k.lower())
        assert event()=='SOS' and p.inner_text('#fuel b')=='0', (mode,event(),p.inner_text('#status'))
        assert not p.locator('#depart').count()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        pending=p.inner_text('#status')
        p.reload()
        assert event()=='SOS' and pending==p.inner_text('#status')
        if mode in ('empty','upgrade'):
            assert p.is_disabled('[data-key=A]')
            assert '燃料 +' not in p.inner_text('#choices')
            assert '航程中断' in p.inner_text('[data-key=B]')
            assert '结束本次航行' in p.inner_text('[data-key=C]')
            p.keyboard.press('a')
            assert event()=='SOS'
            key('B')
            assert event()=='FAIL-01'
            p.keyboard.press('b')
            p.reload()
            assert event()=='FAIL-01'
            assert '本局航迹 +1' in p.inner_text('#content')
            assert ('可用航迹 3' if mode=='upgrade' else '可用航迹 1') in p.inner_text('#content')
            hit('#review')
            assert p.input_value('#code').endswith(inputs+('~' if mode=='upgrade' else '')+'B')
            hit('#back')
            assert '本局航迹 +1' in p.inner_text('#content')
            if mode=='upgrade':
                assert p.get_attribute('#sound','aria-label')=='开启声音'
                assert p.get_attribute('#theme','aria-label')=='切换到夜间模式'
                assert p.evaluate("JSON.parse(localStorage.getItem('return2127.0.2.0')).code").endswith(inputs)
        else:
            key('A' if mode=='paid' else 'B')
            assert p.inner_text('#fuel b')==('3' if mode=='paid' else '2')
            assert p.inner_text('#money b')==('3' if mode=='paid' else '5')
            assert event() not in ('FAIL-01','SOS')
            before=p.inner_text('#status')
            key('B')
            assert before!=p.inner_text('#status')
        assert not errors,errors
        ctx.close()
        print('PASS zero fuel',engine,mode)

with sync_playwright() as pw:
    for engine in os.getenv('ENGINES','chromium webkit').split():
        opts={'executable_path':os.environ['CHROME']} if engine=='chromium' and 'CHROME' in os.environ else {}
        b=getattr(pw,engine).launch(**opts)
        for mobile in (False,True):
            ctx=b.new_context(viewport=dict(width=320 if mobile else 1280,height=840),has_touch=mobile)
            p=ctx.new_page()
            errors=[]
            p.on('pageerror',lambda error:errors.append(str(error)))
            p.add_init_script("""window.loops=[];const start=AudioBufferSourceNode.prototype.start;
                AudioBufferSourceNode.prototype.start=function(...args){
                  if(this.loop)loops.push([this.loopStart,this.loopEnd,this.buffer.duration,this.buffer.numberOfChannels]);
                  return start.apply(this,args)
                }""")
            response=p.goto(url,timeout=90000)
            assert response.ok and hashlib.sha256(response.body() if engine=='webkit' and 'PLAY_URL' in os.environ else ctx.request.get(url,timeout=90000).body()).digest()==hashlib.sha256((home/'index.html').read_bytes()).digest()
            assert '2127' in p.title() and not p.evaluate('loops.length')
            hit=p.tap if mobile else p.click
            if p.locator('#skip').count(): hit('#skip')
            else: hit('#theme')
            assert p.inner_text('h1')=='先相信谁'
            p.wait_for_function('()=>loops.length>0',timeout=15000)
            if mobile: hit('[data-key=B]')
            else: p.keyboard.press('b')
            assert p.inner_text('#fuel b')=='4' and p.inner_text('h1')=='已登船，尚未离港'
            hit('#depart')
            assert p.inner_text('#fuel b')=='3'
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert p.evaluate('loops')==[[0,48,48,2]]
            p.reload()
            assert p.get_attribute('#content','data-event')=='EXL-01' and p.inner_text('#fuel b')=='3'
            assert not p.evaluate('loops.length')
            hit('#sound')
            p.reload()
            assert p.get_attribute('#sound','aria-label')=='开启声音'
            assert not errors,errors
            print('PASS',engine,b.version,'320 touch' if mobile else '1280 keyboard',url,'BGM 48s stereo, boarding, departure, save, mute')
            ctx.close()
        zero_fuel(b,engine)
        b.close()
server.shutdown()
