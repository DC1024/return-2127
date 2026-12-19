"""Replay the two cold-bridge orders in the actual offline HTML."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
file = Path(os.environ.get('TEST_HTML', root/'docs/index.html')).resolve()
new = '0.3.15'
base = 'B-CABA-CAB-CAA-BABC-'
shared = 'DC-RA-CA'

with sync_playwright() as p:
    for engine in os.environ.get('ENGINES', 'chromium webkit').split():
        executable = os.environ.get('CHROME' if engine == 'chromium' else 'WEBKIT_EXECUTABLE')
        browser = getattr(p,engine).launch(**({'executable_path':executable} if executable else {}))
        for width,height in ((1280,800),(320,568)):
            page = browser.new_page(viewport=dict(width=width,height=height),has_touch=width<500,offline=engine=='chromium')
            page.set_default_timeout(8000)
            errors = []
            page.on('pageerror',lambda e: errors.append(str(e)))
            def open_at(v,moves):
                page.goto(file.as_uri())
                data = dict(version=v,code=v+'/5/3/7/0/0000024--/'+moves,
                            started=True,intro=False,mute=True,owned=7,runId='c'*32)
                page.evaluate("""([data,v])=>{localStorage.clear();localStorage.setItem('return2127.'+v,JSON.stringify(data));
                                 localStorage.setItem('return2127.diceMotion','instant')}""",[data,v])
                page.reload()
                page.click('#resume')
                assert page.get_attribute('#content','data-event') == 'MIHE-03'
            def choice(key):
                return page.locator(f'#choices [data-key={key}]')
            for bridge, allowed, blocked, story, result in (
                ('A','B','A','报了自己的工号','按临场核验登记'),
                ('B','A','B','更正联先送到了','乘客去向登记完毕'),
            ):
                open_at(new,base+bridge+shared)
                assert story in page.inner_text('#story')
                assert choice(allowed).is_enabled() and choice(blocked).is_disabled()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                assert page.locator('.story-skip').evaluate('e=>e.getBoundingClientRect().bottom<=innerHeight')
                page.reload()
                page.click('#resume')
                assert choice(allowed).is_enabled() and choice(blocked).is_disabled()
                choice(allowed).click()
                assert result in page.inner_text('#content')
            open_at('0.3.14',base+'A'+shared)
            assert choice('A').is_enabled() and choice('B').is_enabled()
            assert '按已经核对' in choice('A').inner_text()
            assert not errors, errors
            page.close()
        browser.close()
        print('PASS offline Mihe route options/closure, reload and v0.3.14 save',engine)
