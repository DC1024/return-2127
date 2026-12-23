"""Verify temporary simulations through the offline player UI."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
slot = 'return2127.' + json.loads((root/'package.json').read_text())['version']
keys = ['ArrowUp']*2 + ['ArrowDown']*2 + ['ArrowLeft','ArrowRight']*2 + ['b','a','Enter']
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    p = browser.new_page(offline=True, reduced_motion='reduce', viewport={'width':375,'height':740})
    p.set_default_timeout(5000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.goto((root/'docs/index.html').as_uri())
    def press(seq):
        for key in seq:
            p.keyboard.press(key)
    def play(path):
        for key in path:
            if p.is_visible('#defer-work'): p.click('#defer-work')
            p.click('#depart' if key == '-' else '[data-key='+key+']')
            p.locator('.rolling').wait_for(state='detached')
    def saved():
        return p.evaluate('key=>localStorage.getItem(key)', slot)
    def seeded():
        p.click('#preferences')
        p.fill('#seed','2127001')
        p.click('#restart')
        p.click('#skip')

    press(keys[:-3]+['a','b','Enter'])
    assert not p.is_visible('#simulation')
    p.keyboard.down('ArrowUp')
    p.keyboard.down('ArrowUp')
    p.keyboard.up('ArrowUp')
    press(keys[2:])
    assert not p.is_visible('#simulation')
    p.click('#preferences')
    p.focus('#replay')
    press(keys)
    assert not p.locator('#sim-save').count()
    p.click('#close')
    p.click('#begin')
    p.click('#skip')
    play('A-A')
    assert '成功率' in p.inner_text('[data-key=A]')
    ordinary = saved()
    # While flying, the direction keys are not a title-screen prefix.
    press(keys[:8])
    p.click('#home')
    p.evaluate('document.activeElement.blur()')
    press(keys[8:])
    assert not p.is_visible('#simulation')
    press(keys)
    assert p.inner_text('#panel-title') == '模拟航程'
    for control in ['enabled','refill','pass']:
        assert not p.is_checked('#sim-'+control)
        p.check('#sim-'+control)
    p.click('#back')
    assert p.inner_text('#begin') == '开始游戏'
    p.click('#simulation')
    for control in ['enabled','refill','pass']:
        assert not p.is_checked('#sim-'+control)
        p.check('#sim-'+control)
    p.click('#sim-save')
    p.reload()
    assert p.inner_text('#begin') == '新模拟航程'
    p.click('#resume')
    assert not p.is_visible('#sim-bar') and not p.is_visible('#panel')
    assert '成功率' in p.inner_text('[data-key=A]') and saved() == ordinary
    p.click('#home')
    p.click('#begin')
    p.click('#skip')
    assert p.is_visible('#sim-bar')
    play('A-C')
    assert int(p.inner_text('#energy b')) < 6
    p.click('#refill')
    assert p.inner_text('#fuel b') == '8' and p.inner_text('#energy b') == '6'
    p.click('#settings')
    assert not p.locator('#log,#code,#last').count()
    p.click('#toMenu')
    assert saved() == ordinary
    print('PASS title gate, cancel, preferences, normal resume, manual refill')
    seeded()
    play('A-A')
    assert '模拟必过' in p.inner_text('[data-key=A]')
    play('A-AA')
    assert '模拟检定通过' in p.inner_text('#content')
    p.click('#home')
    seeded()
    play('C-BC-BCA-CB-A')
    assert not p.is_visible('#nav-notice')
    play('AA-AC')
    assert '模拟航程' in p.inner_text('.epilogue')
    assert not p.locator('.report,#review,#code').count()
    p.click('#new')
    assert saved() == ordinary
    assert not p.evaluate("localStorage.getItem('return2127.navigation.v1')")
    p.click('#resume')
    assert '成功率' in p.inner_text('[data-key=A]') and saved() == ordinary
    p.click('#home')
    seeded()
    play('A-BB-ACB-BAA-RCC-C-BB-AC-BA')
    assert p.get_attribute('#content','data-event') == 'MAIN-03'
    play('A')
    assert '模拟航程' in p.inner_text('.epilogue')
    assert not p.locator('.report,#review,#code').count()
    p.click('#new')
    assert not p.evaluate("localStorage.getItem('return2127.navigation.v1')")
    assert saved() == ordinary
    p.click('#simulation')
    p.uncheck('#sim-enabled')
    p.click('#sim-save')
    assert p.inner_text('#begin') == '开始游戏'
    p.click('#simulation')
    p.check('#sim-enabled')
    p.uncheck('#sim-refill')
    p.uncheck('#sim-pass')
    p.click('#sim-save')
    assert p.inner_text('#begin') == '开始游戏'
    assert saved() == ordinary and not errors, errors
    print('PASS simulation checks, isolated loss, unlock suppression, restored archive, master and individual switches')
    p.click('#lessons')
    assert not p.locator('.gear-icon').count()
    p.click('#back')
    p.click('#loadout')
    assert p.locator('.gear-icon').count()==3
    p.click('#back')
    p.click('#preferences')
    p.click('#awards')
    assert p.locator('.badge-entry.locked').count()==7
    browser.close()
