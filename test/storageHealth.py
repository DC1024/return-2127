"""Exercise the real menu using fresh storage for every failure mode."""
import os, json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
target = os.getenv('READING_URL') or Path(os.getenv('HTML', root/'docs/index.html')).resolve().as_uri()
slot = 'return2127.' + json.loads((root/'package.json').read_text())['version']

def exercise(b):
    ctx = b.new_context(viewport={'width':320,'height':568},reduced_motion='reduce')
    p = ctx.new_page()
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(7500)
    p.set_default_navigation_timeout(90000)
    r = p.goto(target)
    if target.startswith('https:'): assert r.ok and p.url == target
    def raw(): return p.evaluate('k=>localStorage.getItem(k)',slot)
    def replace(value):
        p.evaluate('(a)=>localStorage.setItem(...a)',[slot,value])
    def fits():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    click = p.click
    p.evaluate("localStorage.setItem('return2127.textSize','large')")
    click('#begin')
    click('#skip')
    click('[data-key=A]')
    good = raw()
    assert json.loads(good)['code'].endswith('/A')
    for bad in ('{invalid','{}'):
        replace(bad)
        p.reload()
        expect(p.locator('#hint')).to_contain_text('存档损坏')
        click('#begin')
        expect(p.locator('#panel')).to_contain_text('存档已保护')
        expect(p.locator('#panel')).not_to_contain_text('其他标签页')
        fits()
        click('#close')
        click('#preferences')
        assert p.is_disabled('#transfer') and raw()==bad
    replace(good)
    p.reload()
    click('#resume')
    assert raw()==good
    # A transient failed write must not advance the compare-and-save snapshot.
    p.evaluate("""k=>{
        const put=Storage.prototype.setItem
        Storage.prototype.setItem=function(key,v){
          if(key===k)throw new DOMException('quota','QuotaExceededError')
          return put.call(this,key,v)
        }
        window.restorePut=()=>{Storage.prototype.setItem=put}
    }""",slot)
    click('#depart')
    expect(p.locator('#save-warning')).to_contain_text('无法写入')
    assert raw()==good
    fits()
    p.evaluate('restorePut()')
    click('#settings')
    click('#sound')
    expect(p.locator('#save-warning')).to_be_hidden()
    assert json.loads(raw())['code'].endswith('/A-')
    good = raw()
    # A failed initial read locks writes even after permission returns mid-page.
    p.add_init_script("""(()=>{
      const get=Storage.prototype.getItem
      Storage.prototype.getItem=function(k){
        if(k===%s && !sessionStorage.getItem('ok'))throw new DOMException('blocked','SecurityError')
        return get.call(this,k)
      }
    })()""" % json.dumps(slot))
    p.reload()
    expect(p.locator('#hint')).to_contain_text('无法读取')
    click('#begin')
    click('#skip')
    p.evaluate("sessionStorage.setItem('ok','1')")
    click('[data-key=B]')
    assert raw()==good
    expect(p.locator('#save-warning')).to_contain_text('无法读取')
    expect(p.locator('#status')).to_contain_text('仅本页保存')
    fits()
    p.reload()
    click('#resume')
    assert json.loads(raw())['code'].endswith('/A-')
    assert not errors, errors
    ctx.close()
    for failure in ('read','damaged'):
        p = b.new_page()
        p.set_default_timeout(8000)
        p.set_default_navigation_timeout(90000)
        p.goto(target)
        p.click('#preferences')
        p.click('#transfer')
        p.fill('#legacy','0.1.1/2126/2/CABC')
        p.click('#inspect')
        if failure=='damaged':
            replace('{invalid')
        else:
            p.evaluate("""k=>{
                const get=Storage.prototype.getItem
                Storage.prototype.getItem=function(key){
                  if(key===k)throw new DOMException('blocked','SecurityError')
                  return get.call(this,key)
                }
                window.allowRead=()=>{Storage.prototype.getItem=get}
            }""",slot)
        p.click('#import')
        expect(p.locator('#import-error')).to_contain_text('无法读取' if failure=='read' else '存档损坏')
        expect(p.locator('#panel')).not_to_contain_text('成长已迁入')
        if failure=='read':
            p.evaluate('allowRead()')
            assert raw() is None
            p.click('#import')
            expect(p.locator('#panel')).to_contain_text('成长已迁入')
            p.reload()
            assert json.loads(raw())['imported']=='0.1.1'
        else:
            assert raw()=='{invalid'
        p.context.close()
    print('PASS interrupted import and retry',flush=True)
    print('PASS damage, invalid structure, read lock, quota, recovery, 320 large',flush=True)

with sync_playwright() as pw:
    for engine in os.getenv('ENGINES','chromium webkit').split():
        b=getattr(pw,engine).launch(executable_path=os.getenv('CHROME' if engine=='chromium' else 'WEBKIT_EXECUTABLE'))
        print(engine,b.version,flush=True)
        exercise(b)
        b.close()
