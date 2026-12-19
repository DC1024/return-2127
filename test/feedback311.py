"""Offline interception and training feedback at the player entry points."""
import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
url=(Path(__file__).resolve().parents[1]/'docs/index.html').as_uri()
account='return2127.account.v1'
def profile(total,level):
    return dict(levels=[level,0,0],paid={f'{i:032x}':0 for i in range(total)},reviews=[],trained=0,hints=0,last=-1,offers='')
def page(width,code='',total=0,level=0):
    p=b.new_page(offline=True,is_mobile=True,has_touch=True,viewport=dict(width=width,height=640),reduced_motion='reduce')
    p.set_default_timeout(5000)
    values={account:json.dumps(profile(total,level)),'return2127.diceMotion':'instant'}
    if code:
        v=code.split('/')[0]
        values['return2127.'+v]=json.dumps(dict(version=v,code=code,owned=0,started=True,intro=False,mute=True,runId='a'*32))
    p.add_init_script("if(!localStorage.length)for(const [k,v] of Object.entries("+json.dumps(values)+"))localStorage.setItem(k,v)")
    p.goto(url)
    p.tap('#resume' if code else '#loadout')
    return p
def warning(p,scope,n=1):
    items=p.locator(scope+' .intercept-warning')
    items.first.wait_for()
    assert items.count()==n
    for el in items.all():
        assert el.inner_text()=='我的呼号被抄进了拦截名单。'
        assert el.evaluate("e=>getComputedStyle(e).color==='rgb(255, 128, 128)' && getComputedStyle(e.parentNode).color!==getComputedStyle(e).color")
        assert el.bounding_box()['x']>=0
def balance(p):
    return p.evaluate('k=>JSON.parse(localStorage.getItem(k)).levels',account)
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('CHROME'))
    for width in [320,393]:
        for v,path,scope in [('0.3.6','C-ABB-BA','#story'),('0.3.10','C-ABB-BAB-','.recap'),('0.3.11','C-ABB-BAB-BBC-RCR-BCA-BC-','.epilogue')]:
            code=v+'/20/0/0/1/0000024--/'+path
            p=page(width,code)
            assert not p.locator('.intercept-warning').count()
            p.wait_for_timeout(500)
            p.tap('[data-key=B]')
            warning(p,scope)
            if v=='0.3.6':
                p.tap('#field')
                warning(p,'dialog')
            if v=='0.3.11':
                p.tap('#review')
                warning(p,'dialog',3)
            p.close()
        p=page(width)
        p.tap('#back')
        p.tap('#preferences')
        p.fill('#replay',code+'B')
        p.tap('#watch')
        warning(p,'dialog',3)
        p.close()
        for total,level in [(0,0),(2,1),(5,2),(6,3),(3,1)]:
            p=page(width,total=total,level=level)
            plus=p.locator('[data-nav-plus="0"]')
            if level==3:
                assert plus.is_disabled() and not p.inner_text('#training-notice')
            elif total==3:
                plus.tap()
                p.tap('#nav-save')
                assert balance(p)==[1,0,0]
                p.tap('#begin')
                assert balance(p)==[2,0,0]
                p.reload()
                assert balance(p)==[2,0,0]
            else:
                plus.focus()
                top=p.eval_on_selector('#panel','e=>e.scrollTop')
                plus.press('Enter')
                notice=p.locator('#training-notice')
                p.locator('#training-notice',has_text='还差 1 点').wait_for()
                assert notice.get_attribute('role')=='status' and plus.evaluate('e=>e===document.activeElement')
                assert p.eval_on_selector('#panel','e=>e.scrollTop')==top
                assert notice.evaluate('e=>e.scrollHeight<=e.clientHeight')
                if total==0:
                    for i in range(3):
                        p.tap(f'[data-nav-plus="{i}"]')
                        p.locator('#training-notice',has_text='当前 0 点').wait_for()
                assert balance(p)==[level,0,0]
            p.close()
        p=page(width,total=1)
        p.tap('[data-nav-plus="0"]')
        p.evaluate('([k,a])=>localStorage.setItem(k,JSON.stringify(a))',[account,profile(0,0)])
        p.tap('#nav-save')
        p.locator('#training-notice',has_text='已更新').wait_for()
        assert balance(p)==[0,0,0]
        p.close()
        print('PASS interception and training',width)
    b.close()
