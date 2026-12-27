"""Offline visual feedback tests using public replay codes and normal UI."""
from pathlib import Path
import os,json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
url=(root/'docs/index.html').as_uri()
version='0.3.11'
def open_game(width, seed=None, path='', version=version, dest=url):
    p=b.new_page(viewport=dict(width=width,height=720),is_mobile=width<700,has_touch=width<700,offline=True,reduced_motion='reduce')
    p.set_default_timeout(6000)
    values={'return2127.diceMotion':'instant'}
    if seed:
        code=f'{version}/{seed}/0/0/1/'+('' if version=='0.3.2' else '0000024--/')+path
        values['return2127.'+version]=json.dumps(dict(version=version,code=code,owned=0,started=True,intro=False,mute=True,runId='a'*32))
    p.add_init_script('if(!localStorage.length)Object.assign(localStorage,'+json.dumps(values)+')')
    p.goto(dest)
    if seed:
        p.click('#resume')
        p.wait_for_timeout(450)
    return p
def fits(p):
    assert p.eval_on_selector('#panel',"""e=>e.scrollWidth<=e.clientWidth && [...e.querySelectorAll('section,button,.nav-stat,p')].every(n=>n.scrollWidth<=n.clientWidth+1)""")
def cost(p):
    assert p.get_attribute('#content','data-event')=='SPC-04'
    line=p.locator('.verdict.miss + p')
    assert line.inner_text()=='本次代价为体力 −1。当前可选 B、C、R。'
    return line.evaluate("""e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return [r.y,r.y-e.previousElementSibling.getBoundingClientRect().bottom,e.nextElementSibling.getBoundingClientRect().top-r.bottom,s.color,s.font,r.height]}""")
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'))
    for width in [320,393,1280]:
        p=open_game(width)
        hit=p.tap if width<700 else p.click
        hit('#lessons')
        fits(p)
        assert p.locator('.lesson').count()==3 and p.locator('.gear-icon').count()==0
        assert not p.locator('#panel #awards,#panel #transfer').count()
        assert p.locator('.lesson').evaluate_all('els=>els.every(n=>n.querySelector("p").getBoundingClientRect().bottom<=n.querySelector(".requirement").getBoundingClientRect().top)')
        assert '辨频仪' not in p.inner_text('#panel') and '调度牌' not in p.inner_text('#panel')
        hit('#back')
        hit('#preferences')
        hit('#awards')
        fits(p)
        assert p.locator('.badge-entry.locked').count()==7
        assert p.locator('.locked svg').evaluate_all("els=>els.length===7 && els.every(e=>getComputedStyle(e).opacity==='0.45' && e.querySelector('rect').getAttribute('fill')==='#292929')")
        hit('#close')
        hit('#loadout')
        assert p.locator('.gear-icon').evaluate_all('els=>els.length===3 && els[0].outerHTML!==els[1].outerHTML')
        fits(p)
        p.close()
        p=open_game(width,6580,'B-ACAA-dB')
        p.click('[data-key=A]')
        current=cost(p)
        print('cost',width,current[:3])
        assert current[1]>0 and current[2]>=5
        p.close()
        if os.getenv('BASE_HTML'):
            p=open_game(width,6580,'B-ACAA-dBA',dest=Path(os.environ['BASE_HTML']).resolve().as_uri())
            old=cost(p)
            print('original',old[:3])
            assert old[1]-current[1]==6 and current[2]-old[2]==6 and old[3:]==current[3:]
            p.close()
        print('PASS panels',width)
    for seed,path in [(4,'B-BCBC-dAAB-'),(16,'B-CCBC-dCBC-')]:
        for key in ['','i','j']:
            p=open_game(320 if seed==4 else 393,seed,path)
            def saved():
                return p.evaluate("JSON.parse(localStorage['return2127.0.3.17']||localStorage['return2127.0.3.16']||localStorage['return2127.0.3.15']||localStorage['return2127.0.3.11'])")
            def paid():
                return p.evaluate("Object.keys(JSON.parse(localStorage['return2127.account.v1']||'{}').paid||{}).length")
            def resources():
                return [p.inner_text('#'+name+' b') for name in ('fuel','energy','money')]
            def resume():
                p.reload()
                p.click('#resume')
            before=resources()
            original=saved()['code']
            assert p.locator('.workshop button').count()==3
            assert p.locator('[data-key]').count()==0 and '弥禾' not in p.inner_text('#content')
            for k in 'abcr':
                p.keyboard.press(k)
            assert saved()['code']==original
            resume()
            assert p.get_attribute('#content','data-event')=='pump-test'
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if key=='j':
                p.focus('[data-task=j]')
                p.keyboard.press('Enter')
            else:
                p.tap('[data-task=i]' if key else '#defer-work')
            before[1]=str(int(before[1])-int(key=='i'))
            for _ in range(2):
                assert p.get_attribute('#content','data-event')=='EXL-04'
                assert '空出来的那张铺位' in p.inner_text('#content')
                assert not p.locator('.workshop,.pump-receipt,[data-task=i],[data-task=j]').count()
                assert p.locator('#choices [data-key]').count()>=3
                assert saved()['code']==original+key and resources()==before
                assert paid()==int(bool(key))
                resume()
            p.tap('[data-key=A]')
            assert p.get_attribute('#content','data-event')!='EXL-04'
            assert saved()['code']==original+key+'A' and not p.locator('.workshop').count()
            assert paid()==int(bool(key))
            after=(resources(),p.inner_text('#story'),saved()['code'])
            p.close()
            if os.getenv('R2_HTML'):
                p=open_game(320 if seed==4 else 393,seed,path,dest=Path(os.environ['R2_HTML']).resolve().as_uri())
                if key:
                    p.tap('[data-task='+key+']')
                p.tap('[data-key=A]')
                assert after==(resources(),p.inner_text('#story'),saved()['code'])
                p.close()
            print('PASS workshop',seed,key or 'skip')
    for path in ['B-BCBC-AAB-', 'B-BCBC-dAAB-i','B-BCBC-dAAB-j']:
        p=open_game(320,4,path)
        if p.is_visible('#defer-work'):
            assert p.is_visible('[data-task=u]')
            p.tap('#defer-work')
        assert p.get_attribute('#content','data-event')=='EXL-04'
        assert not p.locator('.workshop,.pump-receipt').count() and not paid()
        p.close()
    p=open_game(320,4,'B-BCBC-')
    p.tap('[data-task=d]')
    assert '阀座裂了' in p.inner_text('#nav-notice') and '站内操作' not in p.inner_text('#content')
    p.click('#settings')
    p.click('#log')
    assert '阀座裂了' in p.inner_text('#panel')
    p.click('#close')
    p.click('[data-key=A]')
    assert not p.locator('.pump-receipt').count()
    p.close()
    print('PASS pump and independent travel')
    for key,path in [('p','C-BC-cfBCA-jCB-mnBBB-'),('s','A-aBB-ACB-BAA-RCC-C-BB-A')]:
        p=open_game(320,2127001,path,'0.3.10')
        p.click('#settings')
        p.click('#loadout-next')
        assert p.locator('.gear-entry [data-nav-skill]').count()==0
        p.click('#close')
        p.click('[data-task='+key+']')
        p.reload()
        p.click('#loadout')
        fits(p)
        assert p.locator('.gear-entry [data-nav-skill][aria-pressed=false]').count()==1
        assert p.locator('.gear-icon').evaluate_all('els=>els[0].outerHTML!==els[1].outerHTML')
        p.close()
    print('PASS actual first gear handoffs and reload without equipment')
    p=open_game(393,2127001,'A-CB-BBB-C-BCC-A-AB-','0.3.2')
    assert not p.locator('#award-notice svg').count()
    p.tap('[data-key=B]')
    p.wait_for_selector('#award-notice svg')
    assert p.locator('#award-notice svg').evaluate('e=>getComputedStyle(e).filter')=='none'
    p.reload()
    p.click('#preferences')
    p.click('#awards')
    assert p.locator('.badge-entry:not(.locked)',has_text='底联还在').count()==1
    assert p.locator('.badge-entry:not(.locked) svg').evaluate('e=>getComputedStyle(e).filter')=='none'
    assert p.locator('.badge-entry.locked').count()==6
    assert not p.is_visible('#award-notice')
    p.close()
    print('PASS actual first achievement from an old voyage and no duplicate notice')
    b.close()
