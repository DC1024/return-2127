"""Browser-level checks for the self-contained build. Run after npm run pages."""
import os, json
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
proof = root/'evidence'
proof.mkdir(exist_ok=True)
url = Path(os.environ.get('HTML', root/'docs/index.html')).resolve().as_uri()
current = json.loads((root/'package.json').read_text())['version']
key = 'return2127.' + current
def center(p, selector):
    r = p.locator(selector).bounding_box()
    return r['x'] + r['width']/2, r['y'] + r['height']/2

def check(p, width, height):
    p.set_viewport_size(dict(width=width, height=height))
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
    x = [center(p, selector)[0] for selector in ['#begin','#resume','#checkpoint i']]
    y = [center(p, selector)[1] for selector in ['#checkpoint span:first-child','#checkpoint i','#checkpoint span:last-child']]
    assert max(x)==min(x) and max(y)==min(y), (width,x,y)
    if width < 760:
        assert center(p,"#mast")==center(p,".portview")
    print(width, height, 'axis', x, 'line', y)

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    errors = []
    def open_page(save=None, version='0.3.2'):
        page = b.new_page(offline=True, has_touch=True, reduced_motion='reduce')
        page.set_default_timeout(4500)
        page.on('pageerror',lambda e:errors.append(str(e)))
        if save:
            page.add_init_script("if(!localStorage.length) localStorage.setItem('return2127.%s',JSON.stringify(%s))" % (version,json.dumps(dict(save,version=version))))
        page.goto(url)
        return page
    p=open_page(dict(code='0.3.2/2127001/0/0/1/A-AA-AAC-C-', owned=0, intro=False))
    for w,h in [(1440,810),(390,844),(320,568),(1366,768),(375,667),(768,1024)]:
        check(p,w,h)
        p.screenshot(path=proof/f'2127-menu-{w}.png',full_page=True)
        print('height',p.evaluate('document.documentElement.scrollHeight'))
        p.eval_on_selector('#checkpoint span','e=>e.textContent="第 12345 站"')
        p.eval_on_selector('#checkpoint span:last-child','e=>e.textContent="困难"')
        check(p,w,h)
        p.reload()
    p.close()

    def raw():
        return p.evaluate("key=>localStorage.getItem(key)",key)
    def state():
        return json.loads(raw())
    def locked(entry):
        before=raw()
        p.tap(entry)
        assert not p.locator('[data-learn]').count() and p.locator('.lesson').count()==3
        assert '已学专长' in p.inner_text('#panel')
        assert '仅可查看' in p.inner_text('#panel')
        p.tap('#close')
        assert raw()==before

    p=open_page()
    assert p.is_disabled('#resume')
    p.tap('#preferences')
    p.tap('#theme')
    p.tap('#sound')
    p.reload()
    assert state()['day'] and state()['mute'] and p.is_disabled('#resume')
    p.tap('#begin')
    assert state()['started'] and state()['intro']
    p.reload()
    p.tap('#resume')
    assert p.is_visible('#skip')
    p.close()
    print('PASS empty slot, theme, sound, start and reload before skipping intro')

    p=open_page(dict(code='0.3.2/42/4/0/1/',owned=0,intro=True,started=False,mute=True))
    p.set_viewport_size(dict(width=320,height=568))
    p.tap('#lessons')
    assert not p.locator('[data-learn]').count()
    assert '已学专长 0/3' in p.inner_text('#panel')
    p.tap('#close')
    p.tap('#difficulty')
    p.tap('[data-mode="2"]')
    p.tap('#save-mode')
    p.tap('#begin')
    assert state()['started'] and state()['code']==current+'/42/4/0/2/0000024--/'
    assert not p.locator('#training').count()
    p.tap('#skip')
    assert p.get_attribute('#content','data-event')=='MAIN-01'
    choices=p.locator('[data-key]').all_inner_texts()
    assert len(choices)>=3
    original=raw()
    assert p.locator('#skills').evaluate('e=>e.tagName==="SPAN"')
    p.tap('#settings')
    assert not p.locator('#manage').count() and p.is_disabled('#transfer')
    p.tap('#close')
    p.tap('#home')
    p.tap('#difficulty')
    p.tap('[data-mode="0"]')
    p.tap('#save-mode')
    locked('#lessons')
    p.tap('#preferences')
    assert not p.locator('#manage').count() and p.is_disabled('#transfer')
    p.tap('#close')
    assert '困难' in p.inner_text('#checkpoint')
    p.keyboard.press('a')
    p.tap('#begin')
    assert '覆盖' in p.inner_text('#panel')
    p.tap('#back')
    assert raw()==original
    p.tap('#resume')
    assert p.locator('[data-key]').all_inner_texts()==choices and raw()==original
    p.tap('#settings')
    p.tap('#toMenu')
    p.locator('#resume:enabled').wait_for(state='visible')
    assert raw() == original
    p.reload()
    p.tap('#resume')
    assert raw()==original and p.locator('[data-key]').all_inner_texts()==choices
    p.tap('#settings')
    p.tap('#log')
    assert '42' in p.inner_text('#panel')
    p.tap('#close')
    p.tap('#home')
    p.tap('#difficulty')
    p.tap('[data-mode="0"]')
    p.tap('#save-mode')
    p.tap('#begin')
    p.tap('#confirm')
    assert state()['code'].endswith('/4/0/0/0000024--/') and state()['intro']
    p.close()
    print('PASS preflight training, lock every entry, cancel, continue, log and confirmed overwrite')

    old='0.3.0/2127001/3/1/1/B-CA'
    p=open_page(dict(code=old,owned=3,intro=False,mute=True),'0.3.0')
    p.tap('#resume')
    assert state()['code']==old and state()['owned']==3
    assert p.get_attribute('#content','data-event')!='intro'
    p.tap('#home')
    p.tap('#lessons')
    assert not p.locator('[data-learn]').count() and p.locator('.lesson').count()==3
    assert '本局已锁定：航港调度。' in p.inner_text('#panel')
    p.close()
    assert not errors,errors
    print('PASS legacy active save retains its own skill snapshot')
    b.close()
