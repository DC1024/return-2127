"""Exercise reading and roll preferences at the same check through the player UI."""
import json
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
url = os.getenv('READING_URL') or Path(os.getenv('HTML', root / 'docs/index.html')).resolve().as_uri()
version = json.loads((root / 'package.json').read_text())['version']


def exercise(browser, width, height):
    p = browser.new_page(viewport=dict(width=width, height=height), has_touch=width < 500,
                         reduced_motion='reduce')
    p.set_default_timeout(7500)
    p.set_default_navigation_timeout(90000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    response = p.goto(url)
    if url.startswith('https:'):
        assert response.status == 200 and p.url == url and version in p.title()
    click, loc = p.click, p.locator

    def fits(stage):
        bad = p.evaluate("""() => {
          const elements = document.querySelectorAll('html, body, #menu, #compact, header, #choices, .choice, .changes, .verdict, dialog, dialog *')
          return [...elements].filter(e => e.clientWidth && !e.matches('input,select,svg') &&
              e.scrollWidth > e.clientWidth + 1).map(e => e.id || e.className || e.nodeName)
        }""")
        assert not bad, (stage, width, bad)

    def font(selector):
        return loc(selector).first.evaluate('e => parseFloat(getComputedStyle(e).fontSize)')

    def prefs(size, mode):
        expect(loc(f'[name=text-size][value={size}]')).to_be_checked()
        expect(loc(f'[name=dice-mode][value={mode}]')).to_be_checked()
        assert loc('.reading span').all_text_contents() == ['小','中','大','跟随系统','完整动画','直接揭晓',
                                                           '跟随系统','开启','静止']
        expect(loc('[name=dice-mode][value=instant] + span')).to_be_in_viewport()
        fits('settings')

    click('#preferences')
    prefs('small', 'auto')
    results = []
    for size, scale, mode in [('small', 1, 'auto'), ('medium', 1.125, 'full'), ('large', 1.25, 'instant')]:
        p.check(f'[name=text-size][value={size}]')
        p.check(f'[name=dice-mode][value={mode}]')
        prefs(size, mode)
        assert abs(font('.reading span') - 15 * scale) < .02
        p.fill('#seed', '7')
        click('#restart')
        fits('confirm')
        click('#confirm')
        click('#skip')
        fits('long choices')
        if size == 'small':
            base = [font(s) for s in ('#story', '.action-text')]
        for selector, original in zip(('#story', '.action-text'), base):
            assert abs(font(selector) - original * scale) < .05
        p.reload()
        expect(loc('html')).to_have_attribute('data-size', size)
        fits('home')
        click('#loadout')
        fits('outfit')
        click('#close')
        click('#resume')
        click('#settings')
        prefs(size, mode)
        click('#close')
        if width < 500 and size == 'large':
            p.evaluate('scrollTo(0,document.body.scrollHeight)')
            expect(loc('#compact')).to_be_visible()
            fits('compact')
        for key in 'A-A':
            if p.is_visible('#defer-work'):
                click('#defer-work')
            if p.is_visible('#wake'):
                click('#wake')
            click('#depart' if key == '-' else f'#choices [data-key={key}]')
        expect(loc('#choices [data-key=C]')).to_contain_text('成功率')
        click('#choices [data-key=C]')
        if mode == 'instant':
            assert not loc('.rolling').count() and loc('.verdict').is_visible()
        else:
            expect(loc('.rolling')).to_be_visible()
            fits('rolling')
        expect(loc('.verdict')).to_be_visible()
        fits('verdict')
        results.append((loc('.verdict').text_content(), loc('header nav').text_content(),
                        p.evaluate('k => JSON.parse(localStorage.getItem(k)).code', 'return2127.' + version)))
        click('#settings')
        click('#log')
        fits('log')
        click('#close')
        click('#settings')
    assert results[0] == results[1] == results[2], results
    assert not errors, errors
    p.close()
    print('PASS sizes, resume, dice, layout', width, results[0][0], flush=True)


def legacy_report(browser):
    # Last choice in a migrated voyage. Dice mode predates the size preference.
    p = browser.new_page(viewport=dict(width=320, height=568), has_touch=True, reduced_motion='reduce')
    p.set_default_timeout(7000)
    p.goto(url)
    p.evaluate("""() => {
        localStorage.setItem('return2127.diceMotion','instant')
        localStorage.setItem('return2127.0.3.14', JSON.stringify({version:'0.3.14',started:true,
            intro:false,owned:0,mute:true,code:'0.3.14/2127001/0/0/1/0000024--/A-BB-ACB-BAA-RCC-C-BB-AC-B'}))
    }""")
    p.reload()
    p.click('#preferences')
    expect(p.locator('[name=text-size][value=small]')).to_be_checked()
    expect(p.locator('[name=dice-mode][value=instant]')).to_be_checked()
    p.check('[name=text-size][value=large]')
    p.click('#theme')
    p.click('#close')
    p.click('#resume')
    p.click('[data-key=A]')
    expect(p.get_by_role('region', name='航程战报')).to_be_visible()
    for width in (320, 375, 1280):
        p.set_viewport_size(dict(width=width, height=800))
        assert p.evaluate("""() => document.documentElement.scrollWidth <= innerWidth &&
           [...document.querySelectorAll('.report, .report dt, .report dd, .dispatch, .report button')]
              .every(e => e.scrollWidth <= e.clientWidth + 1)"""), width
    p.set_viewport_size(dict(width=320, height=568))
    assert not p.locator('#training,button#skills').count()
    p.click('#awards')
    expect(p.locator('.badge-entry')).to_have_count(7)
    p.click('#back')
    p.click('#review')
    expect(p.locator('#code')).to_have_value('0.3.14/2127001/0/0/1/0000024--/A-BB-ACB-BAA-RCC-C-BB-AC-BA')
    p.click('#close')
    p.click('#new')
    p.click('#preferences')
    expect(p.locator('.voyage-return #result')).to_be_visible()
    p.click('#result')
    expect(p.locator('#review')).to_be_visible()
    p.close()
    print('PASS old preference, large report, achievements and log', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        for engine in os.environ.get('ENGINES', 'chromium webkit').split():
            executable = os.getenv('CHROME' if engine == 'chromium' else 'WEBKIT_EXECUTABLE')
            browser = getattr(pw, engine).launch(executable_path=executable)
            print(engine, browser.version, flush=True)
            for viewport in [(320, 568), (375, 812), (1280, 800)]:
                exercise(browser, *viewport)
            if not url.startswith('https:'):
                legacy_report(browser)
            browser.close()
