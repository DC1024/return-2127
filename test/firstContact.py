"""Read the offline first-contact scenes at desktop and phone widths."""
import json, os
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
file = Path(os.environ.get('TEST_HTML', root / 'docs/index.html')).resolve()
slot = 'return2127.' + json.loads((root/'package.json').read_text())['version']
prefix = '0.3.15/42/0/0/0/0000024--/B-BCBC-CBB-ACC-BCB-BC-AB-BBC-'
with sync_playwright() as p:
    for engine in os.environ.get('ENGINES', 'chromium webkit').split():
        executable = os.environ.get('CHROME' if engine == 'chromium' else 'WEBKIT_EXECUTABLE')
        browser = getattr(p, engine).launch(**({'executable_path': executable} if executable else {}))
        for width, height, read in ((1280, 800, True), (320, 568, False)):
            page = browser.new_page(viewport=dict(width=width, height=height), has_touch=width < 500)
            page.set_default_timeout(8000)
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(file.as_uri())
            data = dict(version='0.3.15', code=prefix, started=True, owned=0, intro=False, mute=True, runId='b'*32)
            page.evaluate("""data=>{localStorage.clear();localStorage.setItem('return2127.0.3.15', JSON.stringify(data))}""", data)
            page.reload()
            page.click('#resume')
            def event():
                return page.get_attribute('#content', 'data-event')
            def fuel():
                return page.inner_text('#fuel b')
            def replay_code():
                return page.evaluate("key=>JSON.parse(localStorage.getItem(key)).code", slot)
            def narrow():
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert event() == 'MAIN-02' and fuel() == '1'
            assert page.locator('#contact-record').count() == 0
            assert '可在原位核验' in page.inner_text('#story')
            approach = page.locator('#choices [data-key=C]')
            assert approach.is_enabled() and '到接驳口时燃油归零' in approach.inner_text()
            approach.click()
            assert event() == 'MAIN-DOCK' and fuel() == '0'
            assert '等待本人确认' in page.inner_text('#story')
            assert page.locator('#choices .choice').count() == 1
            narrow()
            assert page.locator('#contact-record').get_attribute('open') is None
            assert not page.locator('#contact-record p').first.is_visible()
            assert replay_code() == prefix + 'C'
            if read:
                page.locator('#contact-record summary').click()
                assert page.locator('#contact-record p').first.is_visible()
                assert '照护方已确认' in page.locator('#contact-record p').first.inner_text()
                assert replay_code() == prefix + 'C' and fuel() == '0'
                page.reload()
                page.click('#resume')
                assert event() == 'MAIN-DOCK' and fuel() == '0'
                assert replay_code() == prefix + 'C'
            page.locator('#choices [data-key=A]').click()
            assert event() == 'MAIN-03' and fuel() == '2'
            assert '本人已确认' in page.inner_text('.recap')
            assert page.locator('#contact-record').count() == 0
            narrow()
            page.locator('#choices [data-key=A]').click()
            assert event() == 'MAIN-04' and fuel() == '1'
            assert replay_code() == prefix + 'CAA'
            assert not errors, errors
            page.close()
        browser.close()
        print('PASS first-contact offline desktop and 320px: safety, optional reading, reload, explicit confirmation and Earth', engine)
