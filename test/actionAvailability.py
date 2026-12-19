"""Verify resource labels and unchanged action handling in the shipped HTML."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
file = Path(os.environ.get('TEST_HTML', root/'docs/index.html')).resolve()
with sync_playwright() as p:
    for engine in os.environ.get('ENGINES', 'chromium webkit').split():
        executable = os.environ.get('CHROME' if engine == 'chromium' else 'WEBKIT_EXECUTABLE')
        browser = getattr(p,engine).launch(**({'executable_path': executable} if executable else {}))
        for width, height in ((1280,800),(320,568)):
            page = browser.new_page(viewport=dict(width=width,height=height),has_touch=width<500,offline=engine=='chromium')
            page.set_default_timeout(8000)
            errors = []
            page.on('pageerror',lambda error: errors.append(str(error)))
            def open_at(moves):
                page.goto(file.as_uri())
                data = dict(version='0.3.14',code='0.3.14/2/0/0/1/0000024--/'+moves,
                            started=True,owned=0,intro=False,mute=True,runId='a'*32)
                page.evaluate("""data=>{localStorage.clear();localStorage.setItem('return2127.0.3.14',JSON.stringify(data));
                                  localStorage.setItem('return2127.diceMotion','instant')}""",data)
                page.reload()
                page.click('#resume')
                assert page.get_attribute('#content','data-event') == 'RES-03'
            def choice(key):
                return page.locator(f'#choices [data-key={key}]')
            open_at('A-B')
            for key, short in (('A',2),('B',1)):
                assert choice(key).is_disabled()
                assert choice(key).locator('.changes em').all_text_contents() == [f'信用点不足（缺 {short} 点）']
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.keyboard.press('b')
            assert page.get_attribute('#content','data-event') == 'RES-03'
            assert choice('C').is_enabled()
            choice('C').click()
            assert page.get_attribute('#content','data-event') != 'RES-03'
            open_at('A-A')
            assert choice('A').locator('.changes em').all_text_contents() == ['信用点不足（缺 1 点）']
            assert choice('B').is_enabled()
            assert '成功率' in choice('B').inner_text()
            choice('B').click()
            assert '接头堵了' in page.inner_text('#content')
            assert page.inner_text('#money b') == '0'
            assert page.inner_text('#fuel b') == '3'
            assert not errors, errors
            page.close()
        browser.close()
        print('PASS offline HTML: A/B shortfalls, C usable, B playable and check preserved',engine)
