"""SPC-06, from learning navigation to the public choice, save and replay."""
import json
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
url = Path(os.environ.get('HTML', root / 'docs/index.html')).resolve().as_uri()
version = json.loads((root / 'package.json').read_text())['version']
slot = 'return2127.' + version
paths = {1: 'C-CB-fACB-B-mn', 7: 'A-ABB-BAC-CAA-BBB-B-R', 42: 'A-ABB-BAC-CAB-RBC-B-A'}
destination = '成功：直达第 8 站「星图外缘」'


def exercise(browser, width, height, target=url, capture=None):
    page = browser.new_page(viewport=dict(width=width, height=height),
                            has_touch=width < 500, reduced_motion='reduce')
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    response = page.goto(target)
    if target.startswith('https:'):
        assert response.status == 200 and page.url == target
        assert version in page.title()
    click = page.click
    loc = page.locator

    def saved():
        return page.evaluate('k => JSON.parse(localStorage.getItem(k)).code', slot)

    def play(keys):
        for key in keys:
            if key.islower():
                if not page.is_visible(f'[data-task="{key}"]'):
                    click('#next-work')
                click(f'[data-task="{key}"]')
            else:
                if page.is_visible('#defer-work'):
                    click('#defer-work')
                if page.is_visible('#wake'):
                    click('#wake')
                click('#depart' if key == '-' else f'#choices [data-key="{key}"]')
                loc('.rolling').wait_for(state='detached')

    def start(seed):
        click('#preferences' if page.is_visible('#preferences') else '#settings')
        page.fill('#seed', str(seed))
        click('#restart')
        click('#confirm')
        click('#skip')
        play(paths[seed])

    def resume():
        raw = saved()
        page.reload()
        click('#resume')
        assert saved() == raw

    def balances():
        return [loc('#' + key + ' b').inner_text() for key in ('fuel', 'energy', 'money')]

    def preview():
        expect(loc('#content')).to_have_attribute('data-event', 'SPC-06')
        expect(loc('.route-preview')).to_have_count(1)
        choice = loc('#choices [data-key=D]')
        for badge in ['成功率 80%', '体力 −1', '失败燃料 −1']:
            expect(choice).to_contain_text(badge)
        note = choice.locator('.route-preview')
        assert note.inner_text() == destination
        assert '第 7 站' not in choice.inner_text()
        assert note.evaluate('e => !e.childElementCount && Math.abs(e.clientHeight - parseFloat(getComputedStyle(e).lineHeight)) < 1')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

    start(7)
    expect(loc('#content')).to_have_attribute('data-event', 'SPC-06')
    assert not loc('[data-key=D], .route-preview').count()
    play('A-')
    expect(loc('#stations')).to_have_accessible_name('第 7 站')
    assert not loc('.skipped').count()
    print('PASS locked and normal arrival', width, flush=True)
    start(1)
    expect(loc('#nav-notice')).to_contain_text('盲区导航')
    for seed in (7, 42):
        start(seed)
        preview()
        before = saved()
        assert before == f'{version}/{seed}/0/4/1/0000024--/{paths[seed]}'
        resume()
        preview()
        if capture and seed == 7:
            capture(page)
        success = seed == 7
        # Seed 7 drops the ore at CAR-05 B, saving two legs of overload from v0.3.17.
        assert balances() == (['5', '5', '5'] if success else ['3', '4', '5'])
        play('D')
        assert saved() == before + 'D'
        outcome = '经静默航路直达第 8 站「星图外缘」，略过了第 7 站「最后的转运港」' if success else '没走成捷径。修正方向耗掉一格油'
        expect(loc('#content')).to_contain_text(outcome)
        expect(loc('.verdict')).to_contain_text('成功' if success else '失败')
        resume()
        assert balances() == (['5', '4', '5'] if success else ['2', '3', '5'])
        if success:
            expect(loc('#stations')).to_have_accessible_name('第 8 站，第 7 站「最后的转运港」已略过')
            expect(loc('#stations .skipped')).to_have_text('7 略过')
            assert loc('#stations').bounding_box()['x'] >= 0
        else:
            expect(loc('#stations')).to_have_accessible_name('第 6 站')
            assert not loc('.skipped').count()
            play('-')
            expect(loc('#stations')).to_have_accessible_name('第 7 站')
        storage = page.evaluate('() => JSON.stringify(localStorage)')
        click('#settings')
        page.fill('#replay', before + 'D')
        click('#watch')
        expect(loc('#inner')).to_contain_text(outcome)
        expect(loc('#code')).to_have_value(before + 'D')
        click('#close')
        assert page.evaluate('() => JSON.stringify(localStorage)') == storage
        print('PASS learned navigation, preview, outcome, resources, reload, replay', width, seed, flush=True)
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        for engine in os.environ.get('ENGINES', 'chromium webkit').split():
            executable = os.environ.get('CHROME' if engine == 'chromium' else 'WEBKIT_EXECUTABLE')
            browser = getattr(pw, engine).launch(**({'executable_path': executable} if executable else {}))
            for size in [(1280, 800), (320, 568)]:
                exercise(browser, *size)
            browser.close()
