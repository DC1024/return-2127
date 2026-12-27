"""Keyboard, colour contrast and in-place updates in disposable player profiles."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
target = os.getenv('READING_URL') or Path(os.getenv('HTML',root/'docs/index.html')).resolve().as_uri()
colors = {
    'day': ('rgb(32, 101, 158)', 'rgb(255, 218, 112)', 'rgb(172, 53, 66)'),
    'night': ('rgb(139, 197, 255)', 'rgb(255, 218, 112)', 'rgb(255, 145, 136)'),
}


def luminance(color):
    def linear(x):
        return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
    return sum(w*linear(int(v)/255) for w,v in zip((.2126,.7152,.0722),color[4:-1].split(',')))


def settings(page, size, palette):
    page.click('#preferences')
    if page.locator('html').get_attribute('data-theme') != palette:
        page.click('#theme')
    page.check('[name=text-size][value='+size+']')
    for name in ('dice-mode','star-mode'):
        inputs = page.locator('[name='+name+']')
        inputs.first.check()
        inputs.first.focus()
        for i in range(3):
            if i:
                page.keyboard.press('ArrowRight')
            expect(inputs.nth(i)).to_be_checked()
            state = inputs.evaluate_all("""els=>els.map(el=>{
              const span=el.nextElementSibling, s=getComputedStyle(span)
              return [s.backgroundColor,s.color,getComputedStyle(span,'::after').content,
                      s.outlineStyle,span.scrollWidth<=span.clientWidth+1]
            })""")
            for j,(bg,ink,mark,outline,fits) in enumerate(state):
                assert fits
                if j!=i:
                    assert bg=='rgba(0, 0, 0, 0)' and mark=='none', state
                    continue
                assert bg==colors[palette][i] and mark!='none', state
                assert not i or outline!='none', state
                low,high=sorted([luminance(ink),luminance(bg)])
                assert (high+.05)/(low+.05)>=4.5, state
    assert page.locator('[name=text-size]:checked+span').evaluate(
        'e=>getComputedStyle(e).backgroundColor') not in colors[palette]
    page.click('#close')


def loadout(page, engine):
    loc, key = page.locator, page.keyboard.press
    def check_open(*states):
        assert loc('.loadout-section').evaluate_all('els=>els.map(e=>e.open)')==list(states)
        assert loc('#panel').evaluate("""p=>p.scrollWidth<=p.clientWidth &&
          [...p.querySelectorAll('summary,.nav-stat,.nav-stat b,button,.gear-entry,.growth-line')]
          .every(e=>!e.clientWidth || e.scrollWidth<=e.clientWidth+1)""")
    def press(sel, after=None):
        control=loc(sel)
        control.focus()
        # WebKit can finish scrolling a newly focused control on the next frame.
        control.scroll_into_view_if_needed()
        def scroll_top():
            return loc('#panel').evaluate("""p=>new Promise(resolve=>requestAnimationFrame(()=>
              requestAnimationFrame(()=>resolve(p.scrollTop))))""")
        top=scroll_top()
        key('Enter')
        expect(loc(after or sel)).to_be_focused()
        assert abs(scroll_top()-top)<=1, sel

    loc('#loadout').press('Enter')
    check_open(True,True,False)
    expect(loc('#growth-history summary')).to_have_text('成长记录')
    expect(loc('.nav-stat b svg[aria-hidden=true]')).to_have_count(3)
    assert len(set(loc('svg.attribute-icon path').evaluate_all("els=>els.map(e=>e.getAttribute('d'))")))==3
    if engine=='chromium':
        key('Tab')
        expect(loc('#flight-stats summary')).to_be_focused()
    else:
        loc('#flight-stats summary').focus()
    key('Space')
    check_open(False,True,False)
    key('Enter')
    gear=loc('#gear-catalog summary')
    gear.click(position=dict(x=gear.bounding_box()['width']-6,y=20))
    loc('#growth-history summary').press('Space')
    check_open(True,False,True)
    expect(loc('.growth-line')).to_have_count(20)
    plus,minus='[data-nav-plus="0"]','[data-nav-minus="0"]'
    press(plus,minus)
    press('[data-review="1"]')
    expect(loc('#points-left')).to_have_text('0')
    check_open(True,False,True)
    press(minus,plus)
    expect(loc('#review-options')).to_be_hidden()
    expect(loc('#points-left')).to_have_text('5')
    check_open(True,False,True)
    gear.press('Enter')
    loc('#flight-stats summary').press('Enter')
    for gear_id in ('F','','E'):
        selector='[data-nav-skill="'+gear_id+'"]'
        press(selector)
        expect(loc(selector)).to_have_attribute('aria-pressed','true')
        check_open(False,True,True)
    loc('#nav-save').press('Space')
    loc('#loadout').press('Enter')
    check_open(True,True,False)
    expect(loc('[data-nav-skill="E"]')).to_have_attribute('aria-pressed','true')
    loc('#back').press('Enter')


def exercise(browser,engine,width,height):
    p=browser.new_page(viewport=dict(width=width,height=height),has_touch=width<500)
    p.set_default_navigation_timeout(90000)
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))
    response=p.goto(target)
    if target.startswith('https:'):
        assert response.ok and p.url==target
    p.click('#loadout')
    p.locator('#gear-catalog summary').press('Enter')
    p.locator('#growth-history summary').press('Enter')
    plus=p.locator('[data-nav-plus="0"]')
    plus.press('Enter')
    expect(p.locator('#training-notice')).to_contain_text('还差')
    expect(plus).to_be_focused()
    assert p.locator('#growth-history[open],#gear-catalog:not([open])').count()==2
    p.click('#back')
    p.evaluate("""() => {
      const paid=Object.fromEntries(Array.from({length:20},(_,i)=>[i.toString(16).padStart(32,'0'),i%6]))
      localStorage.setItem('return2127.account.v1',JSON.stringify({
        levels:[2,3,3],paid,reviews:[],trained:1,hints:0,offers:'',last:-1}))
      localStorage.setItem('return2127.navigation.v1',JSON.stringify(['F','E']))
    }""")
    p.reload()
    for size in ('small','medium','large'):
        for palette in ('night','day'):
            settings(p,size,palette)
            loadout(p,engine)
    p.reload()
    p.click('#preferences')
    for name,value in [('text-size','large'),('dice-mode','instant'),('star-mode','off')]:
        expect(p.locator('[name='+name+'][value='+value+']')).to_be_checked()
    assert not errors,errors
    p.context.close()
    print('PASS',engine,width,height,'three sizes, both themes, keyboard, focus, scroll and save',flush=True)


with sync_playwright() as pw:
    for name in os.getenv('ENGINES','chromium webkit').split():
        exe=os.getenv('CHROME' if name=='chromium' else 'WEBKIT_EXECUTABLE')
        browser=getattr(pw,name).launch(executable_path=exe)
        print(name,browser.version,flush=True)
        for dims in [(320,568),(375,812),(1280,800)]:
            exercise(browser,name,*dims)
        browser.close()
