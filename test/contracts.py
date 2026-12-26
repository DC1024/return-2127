"""Run only in disposable browser contexts. Optional PLAYTEST_URL selects the public build."""
import os, json, re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
version=json.loads((root/'package.json').read_text())['version']
target=os.getenv('PLAYTEST_URL') or Path(os.getenv('HTML',root/'docs/index.html')).resolve().as_uri()
slot='return2127.'+version

def run(b,width,height):
    p=b.new_page(viewport=dict(width=width,height=height),has_touch=width<500,reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(8000)
    p.set_default_navigation_timeout(90000)
    def hit(sel):
        control=p.locator(sel)
        control.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        if width<500:
            p.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))")
            # Real touch double-taps are suppressed by the game's committedClick guard.
            p.wait_for_timeout(450)
            control.tap()
        else:control.click()
    loc=p.locator
    def fits():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width,loc('h1').inner_text())
    def read(k=slot):
        return p.evaluate('k=>JSON.parse(localStorage.getItem(k))',k)
    def reset(items):
        p.evaluate("""d=>{localStorage.clear();localStorage.setItem("return2127.diceMotion","instant")
          localStorage.setItem("return2127.textSize","large")
          for(let [k,v] of Object.entries(d))localStorage.setItem(k,JSON.stringify(v))}""",items)
        p.reload()
    def play(keys):
        for k in re.findall(':.{2}|.',keys):
            before=read()['code']
            if k.islower() or k.startswith(':'):
                sel=f'[data-task="{k}"]'
                if not p.is_visible(sel):hit('#next-work')
                hit(sel)
            else:
                if p.is_visible('#defer-work'):hit('#defer-work')
                if p.is_visible('#wake'):hit('#wake')
                hit('#depart' if k=='-' else f'#choices [data-key="{k}"]')
                loc('.rolling').wait_for(state='detached')
            p.wait_for_function('([name,code])=>JSON.parse(localStorage.getItem(name)).code===code',arg=[slot,before+k])
    def photo(name):
        if width==1280 and os.getenv('PROOF_DIR'):
            p.screenshot(path=str(Path(os.environ['PROOF_DIR'])/(name+'.png')),full_page=True)
    resp=p.goto(target)
    if target.startswith('https:'):
        assert resp.ok and p.url==target
    assert version in p.title()
    for k,word in [('i','机房录音'),(':iC','照片')]:
        reset({})
        hit('#begin')
        hit('#skip')
        play('C-BC-cfBCA-')
        expect(loc('[data-task=":iC"]')).to_contain_text('供水机')
        fits()
        play(k+'CB-mnBBB-')
        expect(loc('#content')).to_contain_text(word)
        fits()
        p.reload()
        hit('#resume')
        assert read()['code'].endswith(k+'CB-mnBBB-')
        play('BABB-RB-CC-BAAA')
        expect(loc('.report-cause')).to_contain_text('录音' if k=='i' else '照片')
        assert len((read('return2127.account.v1') or {}).get('paid',{}))==int(k=='i')
        fits()
        if k=='i':photo('pump-report')
    reset({'return2127.navigation.v1':['W']})
    hit('#loadout')
    hit('[data-nav-skill=W]')
    hit('#nav-save')
    hit('#begin')
    hit('#skip')
    play('A-AA-A')
    if p.is_visible('#defer-work'):hit('#defer-work')
    expect(loc('[data-key=D]')).to_contain_text('现场开箱')
    fits()
    photo('badge')
    energy=int(loc('#energy b').inner_text())
    play('D')
    assert int(loc('#energy b').inner_text())==energy-1
    play('B-BA-BCB-B-RB-')
    if p.is_visible('#defer-work'):hit('#defer-work')
    expect(loc('[data-key=Z]')).to_be_visible()
    for old,expected in [('0.3.16',4),(version,5)]:
        prefix=old+'/2/0/0/1/0000024--/A-CAB-ACA-CBA-BBA'
        saved=dict(version=old,code=prefix,owned=0,started=True,intro=False,runId='b'*32)
        reset({'return2127.'+old:saved})
        hit('#resume')
        play('-')
        assert read()['code']==prefix+'-' and int(loc('#fuel b').inner_text())==expected
        if old!=version:assert read('return2127.'+old)==saved
    assert not errors,errors
    p.context.close()
    print('PASS pump, shared valve, report, badge, Z, v16 migration and unload',width,flush=True)

with sync_playwright() as pw:
    for engine in os.getenv('ENGINES','chromium webkit').split():
        browser=getattr(pw,engine).launch(executable_path=os.getenv('CHROME' if engine=='chromium' else 'WEBKIT_EXECUTABLE'))
        print(engine,browser.version,flush=True)
        for w,h in [(1280,800),(320,568),(375,812)]:run(browser,w,h)
        browser.close()
