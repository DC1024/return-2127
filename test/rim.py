"""Play both rim routes from the start of the offline preview; also continue a real v0.3.2 save."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
version = json.loads((root / 'package.json').read_text())['version']
url = Path(os.environ.get('HTML', root / 'docs/index.html')).resolve().as_uri()
cases = [
    ('keyboard', 'C-BC-BCA-CB-BBB-BC-AR-C-CBC', 'FRT-05', '二号民用引航码', '错引导警告', '有人肯等正确的那一盏'),
    ('touch', 'C-BB-ACB-AB-CCC-CC-AC-B-CBA', 'FRT-06', '旧零点', '实测潮窗', '够一艘船，也就够了'),
]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    errors = []
    for mode, sequence, scene, prompt, relay, callback in cases:
        mobile = mode == 'touch'
        page = browser.new_page(viewport={'width': 390 if mobile else 1280, 'height': 790}, has_touch=mobile,
                                offline=True, reduced_motion='reduce')
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url)
        assert 'v' + version in page.title()
        hit = page.tap if mobile else page.click
        hit('#begin')
        if mobile:
            page.wait_for_timeout(550)
        hit('#skip')
        seen = set()
        for key in sequence:
            if page.is_visible('#defer-work'): page.click('#defer-work')
            if mobile:
                # Intentionally distinct taps, not a double tap through re-rendered controls.
                page.wait_for_timeout(550)
            current = page.get_attribute('#content', 'data-event')
            if current == scene and current not in seen:
                # Since the ice trial, calibrated A no longer solves FRT-05.
                assert key == ('B' if scene=='FRT-05' else 'A')
                assert prompt in page.inner_text('[data-key='+key+']')
                assert not page.is_disabled('[data-key='+key+']')
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                oil = page.inner_text('#fuel b')
            if current == 'FRT-08' and current not in seen:
                assert key == 'C'
                assert relay in page.inner_text('[data-key=C]')
                assert '三格精炼油' in page.inner_text('[data-key=B]')
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                oil = page.inner_text('#fuel b')
            if key == '-':
                hit('#depart')
            elif mobile:
                hit('[data-key=' + key + ']')
            else:
                page.keyboard.press(key.lower())
            page.locator('.rolling').wait_for(state='detached')
            if current in [scene, 'FRT-08'] and current not in seen:
                seen.add(current)
                assert page.inner_text('#fuel b') == oil
        assert seen == {scene, 'FRT-08'}
        assert '恭喜通关' in page.inner_text('.report')
        story = page.inner_text('#story')
        assert callback in story and '父亲的一段录音' in story and '封条还在' in story
        if mobile:
            page.wait_for_timeout(550)
        hit('#review')
        assert page.input_value('#code') == version + '/2127001/0/0/1/0000024--/' + sequence
        print(mode, scene, relay, 'PASS', flush=True)
        page.close()

    page = browser.new_page(offline=True, reduced_motion='reduce')
    page.on('pageerror', lambda error: errors.append(str(error)))
    old_key = 'return2127.0.3.2'
    old_code = '0.3.2/2127001/0/0/1/C-BC-BCA-CB-'
    original = json.dumps({'version': '0.3.2', 'code': old_code, 'owned': 0, 'started': True, 'intro': False,
                           'mute': True, 'day': True, 'last': '', 'migrated': None})
    page.add_init_script('if (!localStorage.getItem(' + json.dumps(old_key) + ')) localStorage.setItem(' +
                         json.dumps(old_key) + ',' + json.dumps(original) + ')')
    page.goto(url)
    page.click('#resume')
    assert page.get_attribute('#content', 'data-event') == 'FRT-05'
    assert '跟着声音最稳' in page.inner_text('[data-key=A]')
    assert '校准记录' not in page.inner_text('#choices')
    page.keyboard.press('a')
    page.locator('.rolling').wait_for(state='detached')
    assert page.evaluate('key=>localStorage.getItem(key)', old_key) == original
    page.reload()
    page.click('#resume')
    page.click('#settings')
    page.click('#log')
    assert page.input_value('#code') == old_code + 'A'
    assert page.evaluate('key=>localStorage.getItem(key)', old_key) == original
    new_save = page.evaluate('key=>JSON.parse(localStorage.getItem(key))', 'return2127.' + version)
    assert new_save['version'] == '0.3.2' and new_save['code'] == old_code + 'A'
    assert not errors, errors
    print('v0.3.2 continuation uses historical decisions and preserves original slot PASS', flush=True)
    browser.close()
