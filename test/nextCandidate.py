"""Verify the two complete same-seed routes in the candidate's offline HTML."""
import json, os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
url = Path(os.environ.get('HTML', root/'docs/index.html')).resolve().as_uri()
slot = 'return2127.' + json.loads((root/'package.json').read_text())['version']
prefix = '0.3.15/5/3/7/0/0000024--/B-CABA-CAB-CAA-BABC-'
with sync_playwright() as pw:
    for engine in os.environ.get('ENGINES','chromium webkit').split():
        executable = os.environ.get('CHROME' if engine == 'chromium' else 'WEBKIT_EXECUTABLE')
        browser = getattr(pw,engine).launch(**({'executable_path':executable} if executable else {}))
        for width,height in [(1280,800),(320,568)]:
            for bridge, finish in [('A','B'),('B','A')]:
                page = browser.new_page(viewport={'width':width,'height':height},has_touch=width<500,
                                        offline=engine=='chromium',reduced_motion='reduce')
                page.set_default_timeout(8000)
                errors = []
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.goto(url)
                data = dict(version='0.3.15',code=prefix,owned=7,intro=False,started=True,mute=True)
                page.evaluate("""s=>{localStorage.clear();localStorage.setItem('return2127.0.3.15',JSON.stringify(s));
                    localStorage.setItem('return2127.diceMotion','instant')}""",data)
                page.reload()
                page.click('#resume')
                event = page.locator('#content')
                def on_event(id):
                    expect(event).to_have_attribute('data-event',id)
                def choose(key):
                    if page.locator('#defer-work').is_visible(): page.click('#defer-work')
                    page.locator('#depart' if key=='-' else f'[data-key={key}]').click()
                    page.locator('.rolling').wait_for(state='detached')
                if page.locator('#defer-work').is_visible(): page.click('#defer-work')
                on_event('MIHE-02')
                expect(page.locator('.story-skip')).to_be_in_viewport()
                for key in bridge+'DC-RA-CA': choose(key)
                on_event('MIHE-03')
                expect(page.locator(f'[data-key={finish}]')).to_be_enabled()
                expect(page.locator(f'[data-key={bridge}]')).to_be_disabled()
                expect(page.locator('[data-key=Q]')).to_be_in_viewport()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.reload()
                page.click('#resume')
                on_event('MIHE-03')
                expect(page.locator(f'[data-key={finish}]')).to_be_enabled()
                choose(finish)
                choose('-')
                on_event('MAIN-02')
                choose('A')
                on_event('MAIN-DOCK')
                choose('A')
                on_event('MAIN-03')
                choose('A')
                on_event('MAIN-04')
                expect(page.get_by_role('region',name='航程战报')).to_be_visible()
                expect(page.locator('.report-cause')).to_contain_text('按现场证词' if bridge=='A' else '有效抄件')
                page.click('#review')
                completed = prefix+bridge+'DC-RA-CA'+finish+'-AAA'
                expect(page.locator('#code')).to_have_value(completed)
                page.click('#close')
                saved = page.evaluate("key=>localStorage.getItem(key)",slot)
                assert json.loads(saved)['code'] == completed
                for code in (completed, '0.3.12/2/0/0/1/0000024--/A-CAB-CCB-ABB-BCB-CA-BA-CC-AB'):
                    page.click('#settings')
                    page.locator('#replay').fill(code)
                    page.click('#watch')
                    expect(page.get_by_role('heading',name='航程复盘')).to_be_visible()
                    expect(page.locator('#code')).to_have_value(code)
                    page.click('#close')
                    assert page.evaluate("key=>localStorage.getItem(key)",slot) == saved
                assert not errors, errors
                page.close()
        browser.close()
        print('PASS combined offline candidate: same-prefix paper/witness, resume, contact and report',engine)
