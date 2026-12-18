"""Offline end-to-end profile and migration tests."""
from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = Path(os.environ.get('HTML',root/'docs/index.html')).resolve().as_uri()
version = json.loads((root/'package.json').read_text())['version']
slot = 'return2127.'+version
account = 'return2127.account.v1'
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    errors = []
    def open_page(ctx, width=375):
        p = ctx.new_page()
        p.set_viewport_size({'width':width,'height':760})
        p.set_default_timeout(7000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url)
        return p
    def context():
        ctx = b.new_context(offline=True, reduced_motion='reduce')
        ctx.add_init_script("localStorage.setItem('return2127.diceMotion','instant')")
        return ctx
    def get(name):
        return p.evaluate('k=>JSON.parse(localStorage.getItem(k))',name)
    def play(path):
        for key in path:
            if key.islower() or key.isdigit():
                p.click('#field')
                p.click('[data-task="'+key+'"]')
            else:
                p.click('#depart' if key=='-' else '[data-key='+key+']')
            p.locator('.rolling').wait_for(state='detached')
    def begin(job=None):
        if job:
            p.click('#loadout')
            p.click('[data-job="'+job+'"]')
            p.click('#nav-save')
        p.click('#begin')
        p.click('#skip')
    ctx=context()
    p=open_page(ctx,320)
    assert p.inner_text('#difficulty')=='难度：普通'
    for width in [320,390,1280]:
        p.set_viewport_size({'width':width,'height':740})
        assert p.locator('.utilities button').count()==4
        assert p.locator('.utilities button').evaluate_all('els=>els.every(e=>e.scrollWidth<=e.clientWidth)')
        p.click('#difficulty')
        p.keyboard.press('Escape')
        p.wait_for_function("document.activeElement.id==='difficulty'")
    p.click('#difficulty')
    p.mouse.click(2,2)
    assert not p.is_visible('#panel')
    p.click('#loadout')
    info=p.inner_text('#panel')
    assert '已发现 0/2' in info and '旧式辨频仪' not in info and '盖章调度牌' not in info
    assert p.locator('[data-nav-plus]:disabled').count()==3
    assert p.locator('[data-job]').count()==4 and not p.locator('[data-nav-preset]').count()
    p.click('#back')
    begin('0')
    play('A-bCB-CAC-hBB-CCA')
    before=get(slot)
    assert '待结算' in p.inner_text('#field') and not get(account)['paid']
    other=open_page(ctx)
    other.click('#resume')
    play('-')
    assert '技能点 +1' in p.inner_text('#nav-notice')
    other.click('#depart')
    assert len(get(account)['paid'])==1
    other.close()
    p.evaluate('([key,s])=>localStorage.setItem(key,JSON.stringify(s))',[slot,before])
    p.reload()
    p.click('#resume')
    play('--C')
    assert len(get(account)['paid'])==1 and p.is_visible('.report')
    p.click('#new')
    p.click('#loadout')
    assert not p.locator('[data-job="0"]').count()
    p.click('[data-nav-plus="0"]')
    p.click('#nav-save')
    p.click('#begin')
    assert '/0100135--/' in get(slot)['code']
    assert get(account)['levels']==[1,0,0]
    ctx.close()
    print('PASS empty profile, difficulty, settlement, two tabs, restored save, loss, rotation and permanent upgrade',flush=True)

    for path,gear,mask in [('C-BC-cfBCA-jCB-mnABB-pBC-AR-C-CBC','旧式辨频仪',6),
                           ('A-aBB-ACB-BAA-RCC-C-BB-AsC-BA','盖章调度牌',1)]:
        ctx=context()
        p=open_page(ctx)
        begin()
        first,last=path.split('p' if mask==6 else 's')
        play(first)
        p.click('#field')
        assert gear not in p.inner_text('#panel')
        p.click('#back')
        play('p' if mask==6 else 's')
        assert gear in p.inner_text('#nav-notice')
        play(last)
        assert '地球的灯' in p.inner_text('#content')
        assert get(account)['trained']==mask and not get(account)['paid']
        p.click('#awards')
        assert '第一次在舷窗外' in p.inner_text('#panel') and 'cargo' not in p.inner_text('#panel')
        p.click('#back')
        p.click('#new')
        p.click('#loadout')
        assert gear in p.inner_text('#panel')
        p.click('[data-nav-skill='+('F' if mask==6 else 'W')+']')
        p.click('#nav-save')
        p.click('#begin')
        assert get(slot)['owned']==mask
        p.reload()
        p.click('#resume')
        assert p.is_visible('#skip')
        ctx.close()
        print('PASS',gear,mask,'achievement and new run',flush=True)
    assert not errors,errors
    b.close()
