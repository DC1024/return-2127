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
                if p.is_visible('#field'): p.click('#field')
                p.click('[data-task="'+key+'"]')
            else:
                if p.is_visible('#defer-work'): p.click('#defer-work')
                p.click('#depart' if key=='-' else '[data-key='+key+']')
            p.locator('.rolling').wait_for(state='detached')
    def begin():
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
    for dismiss in ['Escape','outside','cancel']:
        p.click('#difficulty')
        assert p.get_attribute('[data-mode="1"]','aria-pressed')=='true'
        for mode in (0,1,2):
            p.click('[data-mode="%s"]'%mode)
            assert p.inner_text('#difficulty-detail').splitlines()==['随机补给机会：%s%%'%(75-25*mode),'航行属性检定：≥ %s'%(10+mode)]
            assert not p.evaluate("localStorage.getItem('return2127.difficulty')")
        if dismiss=='Escape': p.keyboard.press('Escape')
        elif dismiss=='outside': p.mouse.click(2,2)
        else: p.click('#back')
        assert p.inner_text('#difficulty')=='难度：普通'
    p.click('#loadout')
    info=p.inner_text('#panel')
    assert '已发现 0/2' in info and '旧式辨频仪' not in info and '盖章调度牌' not in info
    assert p.locator('[data-nav-plus]:enabled').count()==3
    assert p.locator('[data-job]').count()==0 and not p.locator('[data-nav-preset]').count()
    p.click('#back')
    begin()
    play('A-aCB-CAC-')
    before=get(slot)
    assert not p.is_visible('#field') and not get(account)['paid']
    other=open_page(ctx)
    other.click('#resume')
    play('h')
    assert '技能点 +1' in p.inner_text('#nav-notice')
    other.click('[data-task=h]')
    assert len(get(account)['paid'])==1
    other.close()
    p.evaluate('([key,s])=>localStorage.setItem(key,JSON.stringify(s))',[slot,before])
    p.reload()
    p.click('#resume')
    play('hBB-CCA--C')
    assert len(get(account)['paid'])==1 and p.is_visible('.report')
    p.click('#new')
    p.click('#loadout')
    assert not p.locator('[data-job="0"]').count()
    p.click('[data-nav-plus="0"]')
    p.click('#nav-save')
    p.click('#begin')
    assert '/0100024--/' in get(slot)['code']
    assert get(account)['levels']==[1,0,0]
    ctx.close()
    print('PASS empty profile, difficulty, settlement, two tabs, restored save, loss, automatic reward and permanent upgrade',flush=True)

    for path,gear,mask in [('C-BC-cfBCA-jCB-mnBBB-pBC-AR-C-CBC','旧式辨频仪',6),
                           ('A-aBB-ACB-BAA-RCC-C-BB-AsC-BA','盖章调度牌',1)]:
        ctx=context()
        p=open_page(ctx)
        begin()
        first,last=path.split('p' if mask==6 else 's')
        play(first)
        assert not p.is_visible('#field')
        assert gear not in p.inner_text('#content')
        play('p' if mask==6 else 's')
        assert gear in p.inner_text('#nav-notice')
        play(last)
        assert '地球的灯' in p.inner_text('#content')
        assert get(account)['trained']==mask and len(get(account)['paid'])==1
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
        p.wait_for_timeout(450)
        p.reload()
        p.click('#resume')
        assert p.is_visible('#skip')
        ctx.close()
        print('PASS',gear,mask,'achievement and new run',flush=True)
    ctx=context()
    old=dict(version='0.3.6',code='0.3.6/2127001/0/0/1/00000240-/A-bCB-CAC-',owned=0,runId='f'*32,started=True,intro=False)
    ctx.add_init_script("if(!localStorage.getItem('return2127.0.3.6'))localStorage.setItem('return2127.0.3.6',JSON.stringify(%s))"%json.dumps(old))
    p=open_page(ctx)
    p.click('#resume')
    assert p.is_visible('#field')
    play('hBB-CCA')
    assert '待结算' in p.inner_text('#field')
    p.reload()
    p.click('#resume')
    play('-')
    assert get(slot)['version']=='0.3.6' and len(get(account)['paid'])==1
    ctx.close()
    assert not errors,errors
    b.close()
