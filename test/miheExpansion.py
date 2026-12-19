"""Play the shipped offline HTML from genuine serialised voyage prefixes."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
version=json.loads((root/'package.json').read_text())['version']
original='0.3.14'
path='B-CABA-CAB-CAA-BCBC-'
with sync_playwright() as w:
    for engine in os.environ.get('ENGINES','chromium webkit').split():
        executable=os.environ.get('CHROME' if engine=='chromium' else engine.upper()+'_EXECUTABLE')
        opts={'executable_path':executable} if executable else {}
        browser=getattr(w,engine).launch(**opts)
        for viewport in [dict(width=1280,height=800),dict(width=393,height=852),dict(width=320,height=568)]:
            p=browser.new_page(viewport=viewport,has_touch=viewport['width']<500,offline=engine=='chromium')
            p.set_default_timeout(8000)
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            def open_at(moves,v=original,seed=5,level=0):
                p.goto((root/'docs/index.html').as_uri())
                data=dict(version=v,code=f'{v}/{seed}/3/7/{level}/0000024--/{moves}',
                          owned=7,started=True,intro=False,mute=True,runId='c'*32)
                p.evaluate("""([k,data])=>{localStorage.clear();localStorage.setItem(k,JSON.stringify(data));
                    localStorage.setItem('return2127.diceMotion','instant')}""",['return2127.'+v,data])
                p.reload()
                p.click('#resume')
                if p.is_visible('#defer-work'): p.click('#defer-work')
            def assert_early_skip():
                info=p.locator('.story-skip')
                assert p.inner_text('.story-skip .optional-task')=='可选任务'
                assert p.locator('[data-key=Q]').count()==1
                assert info.evaluate("e=>e.getBoundingClientRect().top>=0 && e.getBoundingClientRect().bottom<=innerHeight")
                assert p.locator('#story').evaluate("e=>!!(e.compareDocumentPosition(document.querySelector('.story-skip')) & Node.DOCUMENT_POSITION_PRECEDING)")
            open_at(path)
            assert_early_skip()
            assert p.get_attribute('#content','data-event')=='MIHE-02'
            assert p.inner_text('#content h1')=='冷栈桥'
            p.click('summary:has-text("换班便条")')
            assert p.is_visible('details[open]') and '姜水' in p.inner_text('details p')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert '拦截风险' not in p.inner_text('#choices')
            p.keyboard.press('b')
            assert '六户已接走' in p.inner_text('.recap')
            p.reload()
            p.click('#resume')
            assert p.get_attribute('#content','data-event')!='MIHE-02'
            open_at(path+'BDC-RA-CA')
            assert p.get_attribute('#content','data-event')=='MIHE-03'
            assert '热水壶已洗净，谢了' in p.inner_text('#story')
            assert_early_skip()
            assert '拦截风险' not in p.inner_text('#choices')
            p.click('[data-key=Q]')
            assert p.get_attribute('#content','data-event')!='MIHE-03'
            open_at('B-CABA-CAB-CAA-B','0.3.12')
            assert not p.get_attribute('#content','data-event').startswith('MIHE')
            assert p.evaluate("v=>JSON.parse(localStorage.getItem('return2127.'+v)).code",version).startswith('0.3.12/')
            late='A-CAB-CCB-ABB-BCB-'
            open_at(late+'C',seed=2,level=1)
            assert p.get_attribute('#content','data-event')=='MIHE-LATE'
            assert_early_skip()
            assert '随船名单还没到' in p.inner_text('#story')
            p.click('[data-key=A]')
            assert p.get_attribute('#content','data-event')=='MIHE-02'
            assert '六户人站在暖气管边' in p.inner_text('#story')
            assert_early_skip()
            open_at(late+'C',seed=2,level=1)
            p.click('[data-key=Q]')
            assert p.get_attribute('#content','data-event')=='CAR-06'
            open_at(late+'C',v='0.3.13',seed=2,level=1)
            assert p.get_attribute('#content','data-event')=='CAR-06'
            open_at('B-CABA-CAB-CAA-B')
            assert_early_skip()
            assert p.get_attribute('#content','data-event')=='MIHE-01'
            assert not errors,errors
            p.close()
        browser.close()
        print('PASS Mihe desktop/mobile layout, note, actions, reload and previous-version save',engine)
