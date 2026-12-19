"""Offline Chromium player paths. Fixtures are serialized saves, no game internals."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
version = json.loads((root / 'package.json').read_text())['version']
url = (root / 'docs/index.html').as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    errors = []
    def open_game(raw=None, rules='0.3.5'):
        p = browser.new_page(offline=True, reduced_motion='reduce', viewport={'width':390,'height':780})
        p.on('pageerror', lambda error: errors.append(str(error)))
        p.set_default_timeout(8000)
        if raw:
            data = dict(version=rules, code=rules+'/'+raw, owned=0, started=True, intro=False, mute=True)
            p.add_init_script("if(!localStorage.length)localStorage.setItem('return2127." + rules +
                              "',JSON.stringify(" + json.dumps(data) + "))")
        p.goto(url)
        if raw:
            p.click('#resume')
        else:
            p.click('#begin')
            p.click('#skip')
        return p

    def play(keys):
        for key in keys:
            p.click('#depart' if key == '-' else '[data-key='+key+']')
            p.locator('.rolling').wait_for(state='detached')

    p = open_game('2127001/0/0/1/0002/C-BC-BCA-CB-')
    play('A')
    assert '旧式辨频仪' in p.inner_text('#nav-notice')
    play('A')
    assert not p.locator('[data-key=X]').count()
    play('A-AA-C')
    assert '恭喜通关' not in p.inner_text('.report')
    p.reload()
    p.click('#loadout')
    assert not p.locator('[data-nav-skill=W]').count()
    p.click('[data-nav-skill=F]')
    assert not p.locator('[data-nav-preset]').count()
    p.click('#nav-save')
    p.click('#begin')
    assert '/F000024--/' in p.evaluate("JSON.parse(localStorage.getItem('return2127."+version+"')).code")
    p.close()
    print('PASS live unlock, loss, reload, equip', flush=True)

    p = open_game('2127001/0/0/1/0002/A-BB-ACB-BAA-RCC-C-BB-')
    play('A')
    assert '盖章调度牌' in p.inner_text('#nav-notice')
    p.close()
    for raw, key, attr, result in [
        ('17/0/0/1/F200/A-CCA-CBB-AB-AB','X','技术','成功'),
        ('3/0/0/1/0002/C-BAC-ABC-BC-B','Y','耐力','失败'),
        ('17/0/0/1/W020/A-CCA-CBB-AB-ABC-BC-BC-','Z','交涉','失败'),
        ('28/0/0/1/W020/A-CB-ABC-BCA-CAB-ABC-BA-','Z','交涉','成功'),
    ]:
        p = open_game(raw)
        assert attr+' +2' in p.inner_text('[data-key='+key+']')
        play(key)
        assert result in p.inner_text('.verdict') and attr in p.inner_text('.verdict')
        p.reload()
        p.click('#resume')
        assert not p.locator('[data-key='+key+']').count()
        if key == 'X':
            play('C-BC-BC-V')
            assert '备用闸口' in p.inner_text('#content')
        elif result == '失败':
            play('C')
        print(key, result, 'PASS', flush=True)
        p.close()
    for difficulty in range(3):
        for rules in ('0.3.4', '0.3.5'):
            raw = f'259/0/0/{difficulty}/F200/C-BBC-BCA-CA-'
            p = open_game(raw, rules)
            dc = 11 if rules == '0.3.4' else 10 + difficulty
            label = p.inner_text('[data-key=X]')
            assert 'd20' not in label and '成功率' in label and f'{(23-dc)*5}%' in label, label
            play('X')
            p.reload()
            p.click('#resume')
            verdict = p.inner_text('.verdict')
            assert f'≥{dc}' in verdict
            assert ('成功' if dc <= 10 else '失败') in verdict, verdict
            saved = p.evaluate("key => JSON.parse(localStorage.getItem(key))", 'return2127.' + version)
            assert saved['code'] == rules + '/' + raw + 'X'
            if rules == '0.3.4':
                original = p.evaluate("JSON.parse(localStorage.getItem('return2127.0.3.4'))")
                assert original['code'] == rules + '/' + raw
            print(rules, difficulty, dc, 'PASS', flush=True)
            p.close()
    assert not errors, errors
    browser.close()
