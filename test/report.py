"""Run with python test/report.py after npm run pages. No network or game hooks."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = (root / 'docs/index.html').as_uri()
proof = root / 'evidence'
proof.mkdir(exist_ok=True)

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROME') or None)
    for name, seq, length, stops, dice in [
        ('earth', 'B-AABA-CAA-BAC-BCR-A-AA-C-AB', 20, 9, (1, 1)),
        ('fuel', 'A-AA-AAC-C-B', 8, 4, (3, 1)),
    ]:
        ctx = b.new_context(offline=True, has_touch=True, reduced_motion='reduce')
        p = ctx.new_page()
        errors = []
        p.on('pageerror', lambda err: errors.append(str(err)))
        p.set_default_timeout(5000)
        p.goto(url)
        p.click('#begin')
        p.click('#skip')
        for k in seq:
            if p.is_visible('#defer-work'): p.click('#defer-work')
            assert not p.locator('.report').count()
            if k == '-':
                p.click('#depart')
            else:
                p.keyboard.press(k.lower())
                p.locator('.rolling').wait_for(state='detached')
        poster = p.locator('.report')
        assert p.locator('.report dd').all_inner_texts() == ['普通', str(stops), str(length), '+1']
        assert '成功 %s　失败 %s' % dice in poster.inner_text()
        assert ('恭喜通关' if name == 'earth' else '燃料耗尽') in poster.inner_text()
        assert not p.is_visible('.scene')
        print(name, poster.inner_text().split())
        for width in (1280, 390, 320):
            p.set_viewport_size({'width':width, 'height':844})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            poster.screenshot(path=proof/f'2127-{name}-{width}.png')
        p.tap('#review')
        assert p.locator('.entry').count() == length
        assert p.input_value('#code').endswith('/'+seq)
        p.tap('#back')
        original = poster.inner_text()
        p.reload()
        p.click('#preferences')
        p.click('#result')
        assert poster.inner_text() == original
        p.tap('#new')
        p.tap('#begin')
        assert not poster.count() and p.is_visible('.scene') and p.is_visible('#skip')
        assert not errors, errors
        ctx.close()

    for version, seq, reason in [('0.3.0', 'A-AA-AAC-C-C', '主动停航'),
                                 ('0.2.0', 'A-BBC-BCA-C', '主动停航')]:
        p = b.new_page(offline=True, viewport={'width':320,'height':780})
        p.add_init_script("""localStorage.setItem('return2127.%s', JSON.stringify({
            version:'%s', code:'%s/2127001/3/1/1/%s', owned:1, day:true, mute:true, intro:false}))""" %
            (version, version, version, seq))
        p.goto(url)
        p.click('#preferences')
        p.click('#result')
        text = p.inner_text('.report')
        assert reason in text and '可用航迹 3' in text and '+1' in text, text
        if version == '0.2.0':
            assert '掷骰' not in text
        print(version, text.split())
        p.close()
    # The shortcut reaches Earth without calling at station seven.
    for seed, seq, reason, stops in [
        (21, 'A-BB-AAD-CCB-RCC-CAC-ADBC', '恭喜通关', 8),
        (34, 'B-CBAB-BBC-ABB-B', '遭遇拦截', 4),
        (1, 'B-BCBA-CCB-ACA-CAR-BC-B', '航行事故', 6),
    ]:
        p = b.new_page(offline=True)
        p.add_init_script("""localStorage.setItem('return2127.0.3.1', JSON.stringify({
            version:'0.3.1', code:'0.3.1/%s/3/7/0/%s', owned:7, mute:true, intro:false}))""" % (seed, seq))
        p.goto(url)
        p.click('#preferences')
        p.click('#result')
        assert reason in p.inner_text('.report')
        assert p.locator('.report dd').all_inner_texts()[:2] == ['简单', str(stops)]
        assert p.text_content('.report dl > div:last-child') == '本局航迹 +1'
        if seed == 1:
            assert '失败' in p.inner_text('.epilogue .verdict')
        print(reason, stops, 'PASS')
        p.close()
    b.close()
