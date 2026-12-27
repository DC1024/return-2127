"""Test settings order, starlight preference and the one-time import in a clean profile."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
target = os.getenv('READING_URL') or Path(os.getenv('HTML', root / 'docs/index.html')).resolve().as_uri()


def settings(browser, width, height):
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=width < 500,
                            reduced_motion='reduce')
    page.set_default_timeout(7500)
    page.set_default_navigation_timeout(90000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    response = page.goto(target)
    if target.startswith('https:'):
        assert response.ok and page.url == target and '2127' in page.title()
    hit = page.tap if width < 500 else page.click
    loc = page.locator
    hit('#preferences')
    expect(loc('[name=star-mode][value=auto]')).to_be_checked()
    assert loc('.reading legend').evaluate_all("els=>els.map(e=>e.firstChild.data)") == [
        '字号', '掷骰动画', '星光闪烁']
    expect(loc('.reading').last).to_contain_text('系统当前为静止')
    expect(loc('#transfer')).to_have_count(1)
    expect(loc('#transfer')).to_be_enabled()
    buttons = loc('.voyage-actions').first.locator('button')
    assert buttons.evaluate_all('els=>els.map(e=>e.id)') == ['log','awards','transfer','loadout-next']
    for size in ('small','medium','large'):
        hit(f'[name=text-size][value={size}]')
        assert buttons.evaluate_all("""els=>{
          const [a,b,c,d] = els.map(e=>e.getBoundingClientRect())
          return a.top===b.top && c.top===d.top && a.bottom<c.top && a.left===c.left &&
                 b.left===d.left && a.right<b.left && c.right<d.left
        }"""), (width, size)
        assert loc('#panel').evaluate("""e=>e.scrollWidth<=e.clientWidth &&
          [...e.querySelectorAll('.reading span,.voyage-actions button,#transfer')].every(b=>
            b.scrollWidth<=b.clientWidth && b.scrollHeight<=b.clientHeight && b.offsetHeight>=44)
        """), (width, size)
    for value in ('on','off'):
        hit(f'[name=star-mode][value={value}]')
        assert page.evaluate("localStorage.getItem('return2127.starMotion')") == value
        expect(loc('[name=dice-mode][value=auto]')).to_be_checked()
        if width == 1280:
            page.wait_for_timeout(230)
            frame = loc('#starlight').evaluate('el=>el.toDataURL()')
            page.wait_for_timeout(320)
            assert (frame != loc('#starlight').evaluate('el=>el.toDataURL()')) == (value == 'on')
    page.reload()
    hit('#preferences')
    expect(loc('[name=star-mode][value=off]')).to_be_checked()
    expect(loc('[name=text-size][value=large]')).to_be_checked()
    for button in ('log','awards','loadout-next'):
        hit('#'+button)
        expect(loc('#panel-title')).not_to_have_text('航程设置')
        hit('#close')
        hit('#preferences')
    for action in ('back','import'):
        hit('#transfer')
        page.fill('#legacy','0.1.1/2126/2/CABC')
        hit('#inspect')
        expect(loc('#panel-title')).to_have_text('核对旧档')
        expect(loc('#import')).to_have_text('确认迁移')
        hit('#'+action)
        if action == 'import':
            expect(loc('#panel')).to_contain_text('成长已迁入')
            expect(loc('#panel-title')).to_have_text('迁移完成')
            hit('#close')
        hit('#preferences')
        expect(loc('#transfer')).to_have_count(1)
        assert loc('#transfer').is_disabled() == (action == 'import')
    page.reload()
    hit('#lessons')
    expect(loc('#panel')).to_contain_text('已学专长 2/3')
    expect(loc('.lesson .requirement')).to_have_count(1)
    hit('#back')
    hit('#preferences')
    expect(loc('#transfer')).to_be_disabled()
    assert not errors, errors
    page.close()
    print('PASS layout, starlight, four buttons, cancel and confirm import', width, flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        for engine in os.getenv('ENGINES', 'chromium webkit').split():
            executable = os.getenv('CHROME' if engine == 'chromium' else 'WEBKIT_EXECUTABLE')
            browser = getattr(pw, engine).launch(executable_path=executable)
            print(engine, browser.version, flush=True)
            for viewport in [(320,568), (375,812), (1280,800)]:
                settings(browser, *viewport)
            browser.close()
