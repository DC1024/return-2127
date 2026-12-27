"""Page boundaries, earned points, equipment and migration, using disposable contexts."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
target = os.getenv('READING_URL') or Path(os.getenv('HTML', root/'docs/index.html')).resolve().as_uri()
slot = 'return2127.0.3.17'
errors = []


def open_page(context):
    p = context.new_page()
    p.set_default_timeout(8000)
    p.set_default_navigation_timeout(90000)
    p.on('pageerror', lambda err: errors.append(str(err)))
    response = p.goto(target)
    if target.startswith('https:'):
        assert response.ok and p.url == target and '0.3.17' in p.title()
    return p


def roles(browser, width, height):
    ctx = browser.new_context(viewport=dict(width=width, height=height), has_touch=width<500)
    page = open_page(ctx)
    hit = page.tap if width<500 else page.click
    loc = page.locator

    def fits():
        assert loc('#panel').evaluate("""p=>p.scrollWidth<=p.clientWidth &&
          [...p.querySelectorAll('button,.lesson,.gear-entry,summary,.growth-line')]
            .every(e=>!e.clientWidth || e.scrollWidth<=e.clientWidth+1)"""), width

    for size in ('small','medium','large'):
        hit('#preferences')
        hit('[name=text-size][value='+size+']')
        hit('[name=dice-mode][value=instant]')
        assert not loc('#manage').count()
        expect(loc('#transfer')).to_be_enabled()
        hit('#awards')
        expect(loc('.badge-entry')).to_have_count(7)
        fits()
        hit('#back')
        hit('#lessons')
        expect(loc('.lesson svg')).to_have_count(3)
        expect(loc('.lesson .requirement')).to_have_count(3)
        expect(loc('#panel')).to_contain_text('已学专长 0/3')
        assert not loc('#panel :is(#awards,#transfer,.gear-entry,#growth-history)').count()
        assert '技能点' not in loc('#panel').inner_text()
        fits()
        hit('#back')
        hit('#loadout')
        expect(loc('.gear-entry')).to_have_count(3)
        expect(loc('.gear-entry').last).to_contain_text('货运凭据')
        expect(loc('#growth-history[open]')).to_have_count(0)
        assert loc('#inner').evaluate("""e=>e.querySelector('#gear-catalog')
          .nextElementSibling.id==='growth-history' && e.querySelector('#growth-history + .actions #nav-save')!==null""")
        hit('#growth-history summary')
        expect(loc('#growth-history')).to_contain_text('暂无成长记录')
        fits()
        hit('#back')
    print('PASS three sizes, home, settings, awards and locked equipment', width, flush=True)
    if width == 375:
        hit = page.click
        hit('#begin')
        assert not loc('#training,button#skills').count()
        hit('#skip')
        for key in 'A-aCB-CAC-h':
            if key.islower():
                if not page.is_visible('[data-task='+key+']'):
                    hit('#next-work')
                hit('[data-task='+key+']')
            else:
                if page.is_visible('#defer-work'):
                    hit('#defer-work')
                if page.is_visible('#wake'):
                    hit('#wake')
                hit('#depart' if key=='-' else '#choices [data-key='+key+']')
        expect(loc('#nav-notice')).to_contain_text('技能点 +1')
        hit('#settings')
        expect(loc('#transfer')).to_be_disabled()
        expect(loc('.voyage-return #toMenu')).to_be_visible()
        hit('#loadout-next')
        expect(loc('#panel')).to_contain_text('剩余技能点 1')
        hit('#growth-history summary')
        expect(loc('.growth-line')).to_have_count(1)
        expect(loc('.growth-line')).to_contain_text('把一笔货交明白')
        expect(loc('.growth-line')).to_contain_text('航次')
        hit('[data-nav-plus="0"]')
        expect(loc('#panel')).to_contain_text('剩余技能点 0')
        expect(loc('.growth-line')).to_be_visible()
        hit('[data-nav-minus="0"]')
        expect(loc('#panel')).to_contain_text('剩余技能点 1')
        hit('#back')
        hit('#settings')
        hit('#toMenu')
        hit('#loadout')
        expect(loc('#growth-history[open]')).to_have_count(0)
        hit('[data-nav-plus="0"]')
        hit('#nav-save')
        hit('#loadout')
        expect(loc('.nav-stat output').first).to_have_text('1')
        hit('#back')
        print('PASS real job, balance, history, training and return', width, flush=True)
    # Set only this test context to the full-level state needed for review.
    page.evaluate("""() => {
      const paid=Object.fromEntries(Array.from({length:20},(_,i)=>[i.toString(16).padStart(32,'0'),i%6]))
      localStorage.setItem('return2127.account.v1',JSON.stringify({
        levels:[3,3,3],paid,reviews:[],trained:1,hints:0,offers:'',last:-1}))
      localStorage.setItem('return2127.navigation.v1',JSON.stringify(['F','E']))
    }""")
    page.reload()
    hit('#loadout')
    expect(loc('#panel')).to_contain_text('剩余技能点 2')
    expect(loc('#panel')).to_contain_text('已发现 2/3')
    hit('#growth-history summary')
    expect(loc('.growth-line')).to_have_count(20)
    hit('[data-review="1"]')
    expect(loc('#panel')).to_contain_text('剩余技能点 0')
    hit('[data-nav-skill="E"]')
    expect(loc('[data-nav-skill="E"]')).to_have_attribute('aria-pressed','true')
    expect(loc('.growth-line').first).to_be_visible()
    expect(loc('#growth-history')).not_to_contain_text('剩余技能点')
    fits()
    hit('#nav-save')
    hit('#loadout')
    expect(loc('[data-review="1"]')).to_have_attribute('aria-pressed','true')
    expect(loc('[data-nav-skill="E"]')).to_have_attribute('aria-pressed','true')
    expect(loc('#growth-history[open]')).to_have_count(0)
    hit('[data-nav-skill=""]')
    hit('[data-review="-"]')
    expect(loc('#panel')).to_contain_text('剩余技能点 2')
    ctx.close()
    print('PASS history, review and owned equipment',width,flush=True)


def rejected(browser, reason):
    ctx = browser.new_context()
    page = open_page(ctx)
    click = page.click
    raw = lambda: page.evaluate('key=>localStorage.getItem(key)',slot)
    click('#preferences')
    click('#transfer')
    page.fill('#legacy','0.1.1/2126/2/CABC')
    click('#inspect')
    if reason == 'conflict':
        other = open_page(ctx)
        other.click('#begin')
        other.click('#skip')
        other.click('#choices [data-key=A]')
        page.bring_to_front()
        page.wait_for_function('key=>JSON.parse(localStorage.getItem(key))?.code.endsWith("/A")',arg=slot)
    else:
        page.evaluate("""key=>{
          const write=Storage.prototype.setItem
          Storage.prototype.setItem=function(k,v){
            if(k===key)throw new DOMException('simulated','QuotaExceededError')
            return write.call(this,k,v)
          }
        }""", slot)
    before = raw()
    click('#import')
    expect(page.locator('#import-error')).to_contain_text('迁移未完成')
    expect(page.locator('#import-error')).to_contain_text('其他标签页' if reason=='conflict' else '无法写入')
    expect(page.locator('#panel')).not_to_contain_text('成长已迁入')
    click('#back')
    click('#lessons')
    expect(page.locator('#panel')).to_contain_text('已学专长 0/3')
    assert raw() == before
    page.reload()
    assert raw() == before
    click('#preferences')
    assert page.is_disabled('#transfer') == (reason=='conflict')
    ctx.close()
    print('PASS no phantom import or overwrite', reason, flush=True)


with sync_playwright() as pw:
    for engine in os.getenv('ENGINES','chromium webkit').split():
        browser = getattr(pw,engine).launch(executable_path=os.getenv('CHROME' if engine=='chromium' else 'WEBKIT_EXECUTABLE'))
        print(engine, browser.version, flush=True)
        for size in [(375,812),(320,568),(1280,800)]:
            roles(browser,*size)
        rejected(browser,'conflict')
        rejected(browser,'quota')
        assert not errors, errors
        browser.close()
