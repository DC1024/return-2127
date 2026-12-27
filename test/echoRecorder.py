"""Play the built offline page through the public controls, including reloads."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
url = Path(os.environ.get('HTML', root / 'docs/index.html')).resolve().as_uri()
version = json.loads((root / 'package.json').read_text())['version']
slot = 'return2127.' + version
catalog = 'return2127.navigation.v1'
award = 'return2127.achievement.5'
first = 'A-CB-CAB-BAC-BXCB-BA-AA-VC-BAAA'
second = 'A-CAC-CBC-ABB-YBC-BA-BA-V-BAAA'
f_code = version + '/35/0/0/1/F000024--/' + first
e_code = version + '/47/1/0/1/E000024--/' + second


def exercise(browser, engine, width, height):
    page = browser.new_page(viewport=dict(width=width, height=height),
                            has_touch=width < 500, reduced_motion='reduce',
                            offline=engine == 'chromium')
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    click = page.click

    def reset(items):
        page.evaluate("""items => {
          localStorage.clear()
          localStorage.setItem('return2127.diceMotion','instant')
          for (const [k,v] of Object.entries(items)) localStorage.setItem(k,JSON.stringify(v))
        }""", items)
        page.reload()

    def read(key):
        return page.evaluate('key=>JSON.parse(localStorage.getItem(key))', key)

    def snapshot():
        return page.evaluate('()=>Object.fromEntries(Object.entries(localStorage))')

    def event(name):
        expect(page.locator('#content')).to_have_attribute('data-event', name)

    def play(moves):
        for key in moves:
            if page.is_visible('#defer-work'):
                click('#defer-work')
            click('#depart' if key == '-' else f'#choices [data-key="{key}"]')
            page.locator('.rolling').wait_for(state='detached')

    def start(skill, seed, simulated=False):
        click('#loadout')
        click(f'[data-nav-skill="{skill}"]')
        click('#nav-save')
        click('#preferences')
        page.fill('#seed', str(seed))
        click('#restart')
        if not simulated:
            click('#confirm')
        click('#skip')
        event('MAIN-01')

    def resume():
        saved = read(slot)
        page.reload()
        click('#resume')
        assert read(slot)['code'] == saved['code']

    def log_has(phrase):
        click('#settings')
        click('#log')
        expect(page.locator('#inner')).to_contain_text(phrase)
        click('#close')

    reset({catalog: ['F']})
    click('#loadout')
    expect(page.locator('#inner')).to_contain_text('1/3')
    locked = page.locator('.gear-entry').last
    expect(locked).to_contain_text('货运凭据')
    expect(locked).not_to_contain_text('回声记录匣')
    click('#close')
    start('F', 35)
    play(first.split('X')[0])
    event('FRT-04')
    play('X')
    event('FRT-04')
    expect(page.locator('.verdict')).to_contain_text('成功')
    log_has('有效，可在转运港')
    play('CB-BA-AA-')
    event('CAR-07')
    play('V')
    assert read(award) == 1 and read(catalog) == ['F']
    play('C-BAAA')
    event('MAIN-04')
    assert read(slot)['code'] == f_code
    expect(page.locator('#nav-notice')).to_be_visible()
    expect(page.locator('#nav-notice')).to_contain_text('获得 回声记录匣')
    assert read(catalog) == ['E', 'F']
    page.reload()
    click('#loadout')
    expect(page.locator('#inner')).to_contain_text('2/3')
    expect(page.locator('[data-nav-skill=E]')).to_be_visible()
    click('#close')
    print('PASS live F seed 35 X, V, Earth unlock and reload', engine, width, flush=True)

    start('E', 47)
    assert read(slot)['code'] == version + '/47/1/0/1/E000024--/'
    play(second.split('Y')[0])
    resume()
    event('FRT-04')
    assert not page.locator('[data-key=X]').count()
    y = page.locator('[data-key=Y]')
    for phrase in ['50%', '耐力 +0', '留存回波']:
        expect(y).to_contain_text(phrase)
    play('Y')
    event('FRT-03')
    expect(page.locator('.verdict')).to_contain_text('成功')
    resume()
    log_has('有效，可在转运港')
    play('BC-BA-BA-')
    event('CAR-07')
    expect(page.locator('[data-key=V]')).to_contain_text('回声记录匣')
    balances = lambda: page.locator('#fuel b,#money b,#energy b').all_text_contents()
    before = balances()
    play('V')
    assert balances() == before
    resume()
    log_has('记录已交出')
    saved = snapshot()
    page.keyboard.press('v')
    assert not page.locator('[data-key=V]').count() and snapshot() == saved
    play('-BAAA')
    event('MAIN-04')
    assert read(slot)['code'] == e_code and read(catalog) == ['E','F']
    assert read(slot)['awards'] == []
    assert not page.is_visible('#nav-notice')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    print('PASS live E seed 47 start, 3 resumes, Y, V once, Earth', engine, width, flush=True)

    # No entitlement or personal save is required to read a shared code.
    reset({})
    saved = snapshot()
    for raw in [e_code, f_code]:
        click('#preferences')
        page.fill('#replay',raw)
        click('#watch')
        expect(page.locator('#panel-title')).to_have_text('航程复盘')
        expect(page.locator('#code')).to_have_value(raw)
        click('#close')
        assert snapshot() == saved
    for raw in [e_code.replace('E000','Q000'),e_code.replace('V-', 'VV-'),e_code.replace(version,'0.3.15')]:
        click('#preferences')
        page.fill('#replay', raw)
        click('#watch')
        expect(page.locator('#err')).to_contain_text('无法回放')
        click('#close')
        assert snapshot() == saved

    old_slot = 'return2127.0.3.15'
    old = dict(version='0.3.15', code=f_code.replace(version,'0.3.15').split('V')[0],
               owned=0, started=True, intro=False, mute=True)
    reset({old_slot: old})
    click('#resume')
    event('CAR-07')
    play('V')
    resume()
    assert read(slot)['version'] == '0.3.15'
    assert read(slot)['code'] == old['code'] + 'V' and read(old_slot) == old
    print('PASS 0.3.15 migration, read-only replays and invalid codes', engine, width, flush=True)

    reset({catalog:['E']})
    start('E',3)
    play('C-BAC-ABC-BC-BY')
    event('FRT-04')
    expect(page.locator('.verdict')).to_contain_text('失败')
    assert page.inner_text('#energy b') == '2'
    assert not page.locator('[data-key=Y],[data-key=X]').count()
    click('#settings')
    click('#log')
    assert '回波记录｜' not in page.inner_text('#inner')
    click('#close')

    reset({catalog:['F']})
    start('F',35)
    play(first.replace('VC-', 'CC-'))
    event('MAIN-04')
    assert read(catalog) == ['F'] and read(award) is None
    reset({catalog:['F']})
    start('F',35)
    play('A-CB-CAB-BAC-BXCB-BB-BB-VB-C')
    event('FAIL-01')
    assert read(award) == 1 and read(catalog) == ['F']
    page.reload()
    click('#loadout')
    assert not page.locator('[data-nav-skill=E]').count()
    click('#close')

    reset({catalog:['F'], 'return2127.simulation.v1':{'enabled': True, 'refill': False, 'pass': True}})
    saved = snapshot()
    start('F',35,simulated=True)
    expect(page.locator('#sim-bar')).to_be_visible()
    play(first)
    event('MAIN-04')
    assert '模拟航程' in page.inner_text('#content')
    assert snapshot() == saved
    assert not errors, errors
    page.close()
    print('PASS failed Y, unfiled Earth, loss after V, no backfill, simulation isolation', engine, width, flush=True)


with sync_playwright() as pw:
    for engine in os.environ.get('ENGINES','chromium webkit').split():
        executable = os.environ.get('CHROME' if engine == 'chromium' else 'WEBKIT_EXECUTABLE')
        browser = getattr(pw,engine).launch(**({'executable_path':executable} if executable else {}))
        for width, height in [(1280,800),(320,568)]:
            exercise(browser, engine, width, height)
        browser.close()
