"""Focused offline checks for the ambient sky and d20 feedback. Run after npm run pages."""
import os, json
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
version = json.loads((root / 'package.json').read_text())['version']
url = Path(os.environ.get('HTML', root / 'docs/index.html')).resolve().as_uri()
proof = root / 'evidence'
proof.mkdir(exist_ok=True)

def visible(p, selector):
    p.wait_for_function("""sel => {
      const el = document.querySelector(sel)
      if (!el) return false
      const r = el.getBoundingClientRect()
      return r.height > 0 && r.top >= -1 && r.bottom <= innerHeight+1 &&
        el.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2))
    }""", arg=selector, timeout=3000)

def sky(p):
    # Sparse pixel positions and alpha levels, independent of the game's saved state.
    return p.eval_on_selector('#starlight', """el => {
      const a=el.getContext('2d').getImageData(0,0,el.width,el.height).data, pixels={}
      for(let i=3;i<a.length;i+=4) if(a[i]) pixels[i]=a[i]
      return pixels
    }""")

def roll(p, mode, key, expect, reduced=False, stall=0):
    target = '[data-key='+key+']'
    assert '成功率' in p.inner_text(target) and 'd20' not in p.inner_text(target)
    # Observe the frames between input and reveal, not just the presence of SVG.
    p.evaluate("""stall => {
        const frames = window.framesSeen = []
        const record = () => {
            const svg=document.querySelector('.rolling svg')
            if (!svg) return
            frames.push([performance.now(),getComputedStyle(svg).transform,
                document.querySelectorAll('.pips .lit').length])
            requestAnimationFrame(record)
        }
        const observer = new MutationObserver(() => {
            if(!document.querySelector('.rolling')) return
            observer.disconnect()
            const start = performance.now()
            while (performance.now()-start < stall) {}
            requestAnimationFrame(record)
        })
        observer.observe(document.querySelector('#content'), {childList:true})
    }""",stall)
    if mode=='key':
        p.keyboard.press(key.lower())
    else:
        getattr(p, mode)(target)
    visible(p, '.rolling svg')
    visible(p, '.rolling span')
    p.keyboard.press('b')
    p.locator('.rolling').wait_for(state='detached')
    frames = p.evaluate('window.framesSeen')
    assert len(frames) >= 10 and frames[-1][0]-frames[0][0] >= 680
    poses = len(set(f[1] for f in frames))
    assert (poses == 1 if reduced else poses >= 8), poses
    assert {f[2] for f in frames} >= {1,2,3,4,5}
    visible(p, '.verdict')
    assert p.inner_text('.verdict').split()==expect.split()
    print(mode, p.viewport_size, 'reduced' if reduced else 'animated', expect)

with sync_playwright() as pw:
    engine=os.environ.get('ENGINE','chromium')
    b=getattr(pw,engine).launch(executable_path=os.getenv('CHROME') if engine=='chromium' else None)
    errors=[]
    def load(w,h,save=None,reduced=False):
        p=b.new_page(offline=engine=='chromium', viewport=dict(width=w,height=h), has_touch=True,
                     reduced_motion='reduce' if reduced else 'no-preference')
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_default_timeout(5000)
        if save:
            p.add_init_script("""if(!localStorage.length) localStorage.setItem('return2127.0.3.1',
                JSON.stringify({version:'0.3.1', code:'0.3.1/%s', owned:7, mute:true, intro:false}))""" % save)
        p.route('http**://**',lambda route:route.abort())
        p.goto(url,timeout=30000)
        if save: p.click('#resume')
        return p

    p=load(1440,810)
    assert p.is_disabled('#resume')
    p.click('#begin')
    p.click('#skip')
    p.keyboard.press('b')
    assert not p.locator('.rolling,.verdict').count()
    p.click('#depart')
    p.keyboard.press('a')
    p.locator('.rolling').wait_for(state='detached')
    p.wait_for_timeout(170)
    a=sky(p)
    p.wait_for_timeout(800)
    c=sky(p)
    assert len(a)>100 and a.keys()==c.keys()
    assert sum(c[i]>a[i] for i in a)>30 and sum(c[i]<a[i] for i in a)>30
    assert p.eval_on_selector('#starlight','el=>getComputedStyle(el).pointerEvents')=='none'
    p.screenshot(path=proof/'2127-starlight.png')
    p.click('#settings')
    p.click('#theme')
    p.click('#close')
    assert p.get_attribute('html','data-theme')=='day'
    roll(p,'click','C','掷出 3 加成 +0 · 需要 ≥5 失败')
    p.close()

    for reduced in (False,True):
        p=load(680,320,'2127001/3/7/1/A-AA-AAA-',reduced)
        assert '废料分拣' in p.inner_text('h1')
        if reduced:
            p.wait_for_timeout(200)
            a=sky(p)
            p.wait_for_timeout(400)
            assert a and a==sky(p)
        roll(p,'key' if reduced else 'tap','A','掷出 15 加成 +0 · 需要 ≥5 成功',reduced)
        assert p.evaluate("key => JSON.parse(localStorage.getItem(key)).code", 'return2127.' + version).endswith('/A-AA-AAA-A')
        p.close()

    for setting in ['full','instant']:
        p=load(320,568,'2127001/3/7/1/A-AA-AAA-',True)
        p.click('#settings')
        p.check(f'[name=dice-mode][value={setting}]')
        assert p.evaluate("localStorage.getItem('return2127.diceMotion')")==setting
        assert p.eval_on_selector('#panel','el=>el.scrollWidth<=el.clientWidth')
        p.click('#close')
        p.reload()
        p.click('#resume')
        p.click('#settings')
        assert p.is_checked(f'[name=dice-mode][value={setting}]')
        p.click('#close')
        if setting=='full':
            roll(p,'click','A','掷出 15 加成 +0 · 需要 ≥5 成功',stall=820)
        else:
            p.keyboard.press('a')
            assert not p.locator('.rolling').count()
            assert '掷出 15' in p.inner_text('.verdict')
        p.close()

    for w,h in [(320,568),(1280,720)]:
        p=load(w,h,'1/3/7/0/B-BCBA-CCB-ACA-CAR-BC-')
        roll(p,'key','B','掷出 2 加成 +0 · 需要 ≥6 失败')
        assert p.eval_on_selector('.report dl','el=>getComputedStyle(el).display')=='grid'
        assert '航行事故' in p.inner_text('.report')
        if w==320: p.screenshot(path=proof/'2127-dice-result.png')
        p.close()
    assert not errors,errors
    b.close()
