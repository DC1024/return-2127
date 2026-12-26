"""Start at the public entry point, play and reload. No private game hooks."""
import os, threading, functools, hashlib, json
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
version=json.loads((root/'package.json').read_text())['version']
home=root/'docs'
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=home))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=os.getenv('PLAY_URL',f'http://127.0.0.1:{server.server_port}/')
def zero_fuel(browser, engine):
    # Each path starts in an isolated browser context. Only the upgrade test seeds an old save.
    for mode, inputs in [('empty','A-AA-AAC-C-'), ('paid','A-AA-AAC-'),
                         ('aid','B-ABAA-ABC-'), ('upgrade','A-BBC-BCA-')]:
        mobile = mode in ('empty', 'aid')
        ctx=browser.new_context(viewport=dict(width=320 if mobile else 1280,height=840),has_touch=mobile)
        p=ctx.new_page()
        p.set_default_timeout(8000)
        p.set_default_navigation_timeout(90000)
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
        hit('#resume' if mode=='upgrade' else '#begin')
        if mode!='upgrade':
            if mode=='paid':
                hit('#settings')
                p.fill('#seed','4')
                hit('#restart')
                hit('#confirm')
            if p.locator('#skip').count(): hit('#skip')
            for k in inputs:
                if p.is_visible('#defer-work'):
                    assert not p.locator('[data-key],#depart').count()
                    hit('#defer-work')
                if k=='-': p.click('#depart')
                else: p.keyboard.press(k.lower())
                p.locator('.rolling').wait_for(state='detached')
        assert event()=='SOS' and p.inner_text('#fuel b')=='0', (mode,event(),p.inner_text('#status'))
        assert not p.locator('#depart').count()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        pending=p.inner_text('#status')
        p.reload()
        hit('#resume')
        assert event()=='SOS' and pending==p.inner_text('#status')
        if mode in ('empty','upgrade'):
            if mode=='empty':
                assert int(p.inner_text('#money b'))>=2
                assert '无供应' in p.inner_text('[data-key=A]')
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
            assert p.is_disabled('#resume')
            hit('#preferences')
            hit('#result')
            assert event()=='FAIL-01'
            assert p.text_content('.report dl > div:last-child') == '本局航迹 +1'
            assert ('可用航迹 3' if mode=='upgrade' else '可用航迹 1') in p.inner_text('#content')
            hit('#review')
            assert p.input_value('#code').endswith(inputs+('~!' if mode=='upgrade' else '')+'B')
            hit('#back')
            assert p.text_content('.report dl > div:last-child') == '本局航迹 +1'
            if mode=='upgrade':
                hit('#settings')
                assert p.get_attribute('#sound','aria-label')=='开启声音'
                assert p.get_attribute('#theme','aria-label')=='切换到夜间模式'
                assert p.evaluate("JSON.parse(localStorage.getItem('return2127.0.2.0')).code").endswith(inputs)
        else:
            key('A' if mode=='paid' else 'B')
            if p.is_visible('#defer-work'):
                if mobile: p.wait_for_timeout(550)
                hit('#defer-work')
                assert not p.is_visible('#defer-work')
            assert p.inner_text('#fuel b')==('3' if mode=='paid' else '2')
            assert p.inner_text('#money b')==('3' if mode=='paid' else '6')
            assert event() not in ('FAIL-01','SOS')
            before=p.inner_text('#status')
            if mode=='aid':
                assert '作证' in p.inner_text('#story')
                p.keyboard.press('a')
                assert p.inner_text('#money b')=='7'
            else: key('B')
            p.locator('.rolling').wait_for(state='detached')
            assert before!=p.inner_text('#status')
            if mode=='paid':
                p.reload()
                hit('#resume')
                assert p.get_attribute('#content','data-event')!='SOS'
        assert not errors,errors
        ctx.close()
        print('PASS zero fuel',engine,mode)

with sync_playwright() as pw:
    for engine in os.getenv('ENGINES','chromium webkit').split():
        executable=os.environ.get('CHROME' if engine=='chromium' else engine.upper()+'_EXECUTABLE')
        opts={'executable_path':executable} if executable else {}
        b=getattr(pw,engine).launch(**opts)
        for width in (1280,390,320):
            mobile=width<500
            ctx=b.new_context(viewport=dict(width=width,height=840),has_touch=mobile)
            p=ctx.new_page()
            p.set_default_navigation_timeout(90000)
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
            assert p.is_disabled('#resume')
            hit('#begin')
            if p.locator('#skip').count(): hit('#skip')
            assert p.inner_text('h1')=='先相信谁'
            p.wait_for_function('()=>loops.length>0',timeout=15000)
            def layout():
                assert not p.locator('footer').count()
                assert p.locator('header nav button').count()==1 and p.is_visible('#settings')
                assert p.locator('header #money + #skills').count()==1
                money=p.locator('#money').bounding_box()
                skills=p.locator('#skills').bounding_box()
                if width<=440:
                    assert money['y']+money['height']<=skills['y']
                    assert p.locator('header .stat svg:visible').count()==3
                else:
                    assert money['x']+money['width']<=skills['x']
                    assert abs(money['y']+money['height']/2-skills['y']-skills['height']/2)<2
                assert p.locator('#status').bounding_box()['y']<p.locator('article').bounding_box()['y']
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            def status(station,turn):
                assert p.inner_text('#status')==f'第 {station:02d} 站 · {turn:02d} 回合 · 已自动保存'
            def open_panel(selector):
                if mobile: hit(selector)
                else:
                    p.focus(selector)
                    p.keyboard.press('Enter')
                p.wait_for_selector('#panel[open]')
                assert p.evaluate("document.activeElement.id=='close'")
            def guard():
                assert p.eval_on_selector('#panel','el=>el.scrollWidth<=el.clientWidth')
                original=p.inner_text('#status')
                for key in 'abcd': p.keyboard.press(key)
                assert p.inner_text('#status')==original and p.is_visible('#panel')
            def escape():
                p.keyboard.press('Escape')
                p.wait_for_selector('#panel',state='hidden')
            layout()
            status(0,0)
            assert not p.is_visible('#panel') and not p.is_visible('#theme')
            assert p.locator('#skills').evaluate('e=>e.tagName==="SPAN" && e.tabIndex<0')
            assert '专长' in p.inner_text('#skills')
            open_panel('#settings')
            assert p.is_disabled('#transfer') and not p.locator('#manage').count()
            guard()
            escape()
            if not mobile: assert p.evaluate("document.activeElement.id=='settings'")
            if mobile: hit('[data-key=B]')
            else: p.keyboard.press('b')
            assert p.inner_text('#fuel b')=='4' and p.inner_text('h1')=='已登船，尚未离港'
            status(0,1)
            hit('#depart')
            status(1,1)
            assert p.inner_text('#fuel b')=='3'
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert p.evaluate('loops')==[[0,48,48,2]]
            p.reload()
            assert not p.evaluate('loops.length')
            hit('#resume')
            assert p.get_attribute('#content','data-event')=='EXL-01' and p.inner_text('#fuel b')=='3'
            open_panel('#settings')
            guard()
            if not mobile:
                for name, initial, next_value in [('text-size', 'small', 'medium'), ('dice-mode', 'auto', 'full'),
                                                  ('star-mode', 'auto', 'on')]:
                    p.keyboard.press('Tab')
                    assert p.evaluate("document.activeElement.name")==name,name
                    assert p.is_checked(f'[name={name}][value={initial}]')
                    p.keyboard.press('ArrowRight')
                    assert p.is_checked(f'[name={name}][value={next_value}]')
                    p.keyboard.press('ArrowLeft')
                    assert p.is_checked(f'[name={name}][value={initial}]')
                for target in ['log','awards','loadout-next','toMenu','theme']:
                    p.keyboard.press('Tab')
                    assert p.evaluate("document.activeElement.id")==target,target
                p.keyboard.press('Space')
            else: hit('#theme')
            assert p.get_attribute('html','data-theme')=='day'
            hit('#sound')
            assert p.inner_text('#sound')=='开启声音'
            hit('#log')
            assert p.inner_text('#panel-title')=='航行日志'
            assert p.input_value('#code').startswith(version + '/') and p.input_value('#code').endswith('/B-')
            assert p.locator('.entry').count()>=1
            guard()
            escape()
            if not mobile: assert p.evaluate("document.activeElement.id=='settings'")
            p.reload()
            hit('#resume')
            layout()
            status(1,1)
            assert not p.is_visible('#panel') and p.get_attribute('html','data-theme')=='day'
            assert p.get_attribute('#content','data-event')=='EXL-01'
            open_panel('#settings')
            assert p.get_attribute('#sound','aria-label')=='开启声音'
            assert p.get_attribute('#theme','aria-label')=='切换到夜间模式'
            hit('#sound')
            hit('#theme')
            assert p.inner_text('#sound')=='静音' and p.get_attribute('html','data-theme')=='night'
            hit('#close')
            status(1,1)
            assert not errors,errors
            print('PASS',engine,b.version,f'{width} touch' if mobile else '1280 keyboard',url,'BGM 48s stereo, boarding, departure, save, header, panels, shortcuts, theme, mute')
            ctx.close()
        zero_fuel(b,engine)
        for skill in (False,True):
            ctx=b.new_context(viewport=dict(width=320,height=720))
            p=ctx.new_page()
            if skill:
                p.add_init_script('''if(!localStorage.getItem('return2127.0.2.2'))
                  localStorage.setItem('return2127.0.2.2', JSON.stringify({
                    version:'0.2.2',code:'0.2.2/2127001/1/1/1/B-A',owned:1,intro:false}))''')
            p.goto(url,timeout=90000)
            p.click('#resume' if skill else '#begin')
            if not skill:
                if p.locator('#skip').count(): p.click('#skip')
                assert '100%' not in p.inner_text('[data-key=B]')
                assert p.is_visible('#energy svg')
                p.keyboard.press('b')
                p.click('#depart')
                p.keyboard.press('a')
            target='[data-key=D]' if skill else '[data-key=C]'
            label=p.inner_text(target)
            assert ('成功率 95%' if skill else '成功率 80%') in label,label
            assert '失败无收益' not in label
            if skill: assert '（航港调度解锁）' in label
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            before=int(p.inner_text('#energy b'))
            p.dblclick(target)
            result=p.inner_text('.verdict')
            assert '掷出 3' in result and ('成功' if skill else '失败') in result,result
            assert '03 回合' in p.inner_text('#status')
            assert int(p.inner_text('#energy b'))==before-(1 if skill else 2)
            p.reload()
            p.click('#resume')
            assert p.inner_text('.verdict')==result
            assert int(p.inner_text('#energy b'))==before-(1 if skill else 2)
            p.keyboard.press('b')
            if not skill:
                assert p.inner_text('#energy b')=='1'
                p.click('[data-key=R]')
                assert p.inner_text('#energy b')=='4'
            ctx.close()
            print('PASS dice, reload, stamina',engine,skill)
        b.close()
server.shutdown()
