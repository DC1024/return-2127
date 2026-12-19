"""Exercise the scorecard and unchanged log entry point from offline HTML."""
from pathlib import Path
import os
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
url = Path(os.environ.get('HTML', root/'docs/index.html')).resolve().as_uri()
cases = [
    ('A-BB-ACB-BAA-RCC-C-BB-AC-BA', '你收下了签回的工票', '只结了自己的床位费', '航程战报'),
    ('A-BB-ACB-BAA-RCC-C-BB-BC-BA', '你把无标箱交去冷库复检', '柜台把箱号写回交接簿', '航程战报'),
    ('A-BB-ACB-BAA-RCC-C-BB-CC-BA', '你收下了签回的工票', '没有用这份凭据', '航程战报'),
    ('A-BB-ACB-BAA-BBB-A-ABC-RB-B', '你收下了签回的工票', '你撤掉了联运预订', '航程战报'),
    ('A-BB-ACB-BAA-AAA', '你收下了签回的工票', '航程中断前，这份凭据没有用上', '航程战报'),
    ('A-AB-ABB-BC-CCB--BC-CB-AA', None, None, '航程战报'),
]
with sync_playwright() as pw:
    for engine in os.environ.get('ENGINES', 'chromium webkit').split():
        executable = os.environ.get('CHROME' if engine == 'chromium' else 'WEBKIT_EXECUTABLE')
        browser = getattr(pw,engine).launch(**({'executable_path': executable} if executable else {}))
        for index,(moves, action, result, heading) in enumerate(cases):
            width,height = (1280,800) if index==1 else (320,568)
            page = browser.new_page(viewport={'width':width,'height':height}, has_touch=width<500,
                                    offline=engine=='chromium', reduced_motion='reduce')
            errors = []
            page.on('pageerror', lambda err: errors.append(str(err)))
            page.goto(url)
            version = '0.3.12' if index == 0 else '0.3.14'
            prefix = version+'/2127001/0/0/1/0000024--/'
            data = {'version':version,'code':prefix+moves[:-1],'started':True,
                    'intro':False,'owned':0,'mute':True}
            page.evaluate("""data=>{localStorage.clear();
               localStorage.setItem('return2127.'+data.version,JSON.stringify(data));
               localStorage.setItem('return2127.diceMotion','instant')}""",data)
            page.reload()
            page.click('#resume')
            page.click('[data-key='+moves[-1]+']')
            expect(page.get_by_role('region',name=heading)).to_be_visible()
            causes = page.locator('.report-cause')
            expect(causes).to_have_count(1 if action else 0)
            if action:
                expect(causes).to_contain_text(action)
                expect(causes).to_contain_text(result)
                assert causes.evaluate('e=>e.getBoundingClientRect().bottom < e.nextElementSibling.getBoundingClientRect().bottom')
                page.locator('.report h1').scroll_into_view_if_needed()
                assert causes.evaluate('e=>e.getBoundingClientRect().top < innerHeight')
                assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
            page.click('#review')
            expect(page.locator('#code')).to_have_value(prefix+moves)
            assert not errors, errors
            page.close()
        browser.close()
        print('PASS offline voyage report, narrow viewport, original log and replay code on',engine)
