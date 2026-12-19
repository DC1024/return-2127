"""Targeted browser check against the downloadable build."""
from pathlib import Path
import os, json
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
version = json.loads((root / 'package.json').read_text())['version']
url = Path(os.environ.get('HTML', root / 'docs/index.html')).resolve().as_uri()
cases = [
    ('A-BB-ACB-BAA-RCC-C-BB-AC-BA', '按签回的工票拆账', '承运方那一栏留空'),
    ('A-CA-CBB-AC-CAB-B-BRC-BC-CC', '拿重量底联对封签', '原来的重量底联'),
    ('A-AB-ABB-BC-CCB--BC-CB-AA', '接一单偏港转运', '运费抵扣船位'),
    ('A-CB-BBB-C-BCC-A-AB-BC-BCB', '拿重量底联对封签', '原来的重量底联'),
]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    errors = []
    for index, (sequence, solution, callback) in enumerate(cases):
        page = browser.new_page(viewport={'width':390, 'height':740}, offline=True, reduced_motion='reduce')
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.goto(url)
        page.click('#begin')
        page.click('#skip')
        seen = False
        for key in sequence:
            if page.is_visible('#defer-work'): page.click('#defer-work')
            if page.get_attribute('#content','data-event') == 'CAR-07':
                seen = True
                assert solution in page.inner_text('#choices')
                assert solution in page.inner_text('[data-key='+key+']')
                assert page.is_enabled('[data-key='+key+']')
                if index == 3:
                    assert '联运窗口' in page.inner_text('#content .label')
                    assert '周领班' not in page.inner_text('#story')
            if key == '-':
                page.click('#depart')
            else:
                page.keyboard.press(key.lower())
                page.locator('.rolling').wait_for(state='detached')
        assert seen and '恭喜通关' in page.inner_text('.report')
        assert callback in page.inner_text('#story')
        if index == 2:
            assert '原来的重量底联' not in page.inner_text('#story')
        page.click('#review')
        assert page.input_value('#code') == version + '/2127001/0/0/1/0000024--/' + sequence
        print(index+1, solution, callback, 'PASS', flush=True)
        page.close()
    old = '0.3.1/2127001/0/0/1/A-CB-AAA-BA-RBB--CA-CC-AA'
    page = browser.new_page(offline=True)
    page.add_init_script("""localStorage.setItem('return2127.0.3.1', JSON.stringify({
      version:'0.3.1',code:'0.3.1/2127001/0/0/1/A-CB',started:true,intro:false,owned:0,mute:true,day:true
    }))""")
    page.goto(url)
    page.click('#resume')
    assert page.get_attribute('html','data-theme') == 'day'
    assert page.evaluate("key => JSON.parse(localStorage.getItem(key)).code", "return2127." + version) == '0.3.1/2127001/0/0/1/A-CB'
    page.click('#settings')
    page.fill('#replay',old)
    page.click('#watch')
    assert page.input_value('#code') == old
    assert '抵达地球' in page.inner_text('#panel')
    assert '拿重量底联对封签' not in page.inner_text('#panel')
    assert not errors, errors
    print('v0.3.1 saved run and replay PASS')
    browser.close()
