"""Start at the public entry point, play and reload. No private game hooks."""
import os, threading, functools, hashlib
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright

home=Path(__file__).resolve().parents[1]/'docs'
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=home))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=os.getenv('PLAY_URL',f'http://127.0.0.1:{server.server_port}/')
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
            assert response.ok and hashlib.sha256(ctx.request.get(url,timeout=90000).body()).digest()==hashlib.sha256((home/'index.html').read_bytes()).digest()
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
        b.close()
server.shutdown()
