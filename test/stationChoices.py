"""Serialized continuation fixtures, no game hooks. Test all 39 station actions."""
import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright

url=Path(os.getenv('HTML',Path(__file__).resolve().parents[1]/'docs/index.html')).resolve().as_uri()
cases={
 'a':(2127001,'A-'),'c':(31,'A-CA-AAA'),'d':(4,'B-BCBC-'),'u':(1,'B-AABA-ACB-'),
 'f':(31,'A-CA-AAA'),'h':(17,'A-aCCA-CBB-'),'i':(4,'B-BCBC-dAAB-'),
 'm':(31,'A-CA-AAAf-AAA-AA'),'n':(31,'A-CA-AAAf-AAA-AAm'),
 'o':(1,'C-AA-cfBBC-iB-RC','F002024--'),'p':(2127001,'C-BC-cfBCA-jCB-mnBBB-'),
 's':(2127001,'A-aBB-ACB-BAA-RCC-C-BB-A')}
slot='return2127.0.3.15'
def get(p,name=slot):
    return p.evaluate('k=>JSON.parse(localStorage.getItem(k))',name)
def load(p,k,mask=0,fixture=None):
    seed,path,*plan=fixture or cases[k]
    raw=dict(version='0.3.15',code=f'0.3.15/{seed}/0/{mask}/1/{plan[0] if plan else "0000024--"}/{path}',
             owned=mask,started=True,intro=False,mute=True,runId='b'*32)
    p.evaluate("""([slot,data])=>{localStorage.clear();localStorage.setItem(slot,JSON.stringify(data));
        localStorage.setItem('return2127.diceMotion','instant')}""",[slot,raw])
    p.reload()
    p.tap('#resume')
    if not p.is_visible('[data-task='+k+']'):p.locator('#next-work').press('Enter')
    assert p.is_visible('[data-task='+k+']')
    assert not p.locator('[data-key],#depart').count()
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    return raw
def paid(p):
    return len((get(p,'return2127.account.v1') or {}).get('paid',{}))
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('CHROME'))
    p=b.new_page(viewport=dict(width=320,height=700),has_touch=True,is_mobile=True,offline=True,reduced_motion='reduce')
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    for i,k in enumerate(cases):
        p.set_viewport_size(dict(width=320 if i%2==0 else 393,height=700))
        for l in ('ABCD' if k in 'hin' else 'ABC'):
            mask={'h':1,'i':2,'n':4}.get(k,0) if l=='D' else 0
            raw=load(p,k,mask)
            assert p.locator('[data-local]').evaluate_all("els=>els.map(e=>e.dataset.local).join('')")==('ABCD' if mask else 'ABC')
            assert p.inner_text('.optional-task')=='可选任务'
            action=p.locator('[data-local='+l+']')
            hint=action.locator('.station-preview').inner_text()
            assert hint and 'undefined' not in hint and '燃油' not in hint
            assert action.evaluate("e=>e.scrollWidth<=e.clientWidth && e.querySelector('small').getBoundingClientRect().top>=e.querySelector('.action-text').getBoundingClientRect().bottom")
            def resources():
                return [int(p.inner_text('#'+x+' b')) for x in ('energy','money','fuel')]
            start=resources()
            if l=='D':
                skill={'h':'航港调度','i':'简易维修','n':'盲区导航'}[k]
                d=p.locator('[data-local=D]')
                assert d.inner_text().count(skill)==1
                assert d.locator('.action-text').inner_text().endswith('（'+skill+'）')
                assert '信用点 −1' in d.inner_text()
                assert d.evaluate("""e=>{
                    const a=document.querySelector('[data-local=A]')
                    const styles=n=>[n,n.querySelector('b'),n.querySelector('.action-text')].map(el=>{
                        const s=getComputedStyle(el)
                        return [s.color,s.backgroundColor,s.borderColor,s.fontWeight,s.fontSize]
                    })
                    return e.scrollWidth<=e.clientWidth && JSON.stringify(styles(e))===JSON.stringify(styles(a))
                }""")
            if not mask:
                p.keyboard.press('d')
                assert get(p)['code']==raw['code']
            if l in 'AC':p.keyboard.press(l.lower())
            else:
                p.wait_for_timeout(550)
                p.tap('[data-local='+l+']')
            token=k if l=='A' else 'j' if k=='i' and l=='B' else ':'+k+l
            assert get(p)['code']==raw['code']+token,(k,l,get(p))
            assert p.is_visible('#nav-notice')
            assert paid(p)==int((k=='h' and l in 'AD') or (k=='i' and l in 'ABD'))
            assert ('成长点 +1' in hint)==bool(paid(p))
            assert [a-b for a,b in zip(start,resources())]==[int('体力 −1' in hint),int('信用点 −1' in hint),0],(k,l,hint)
            if k in 'ps':
                assert bool(get(p,'return2127.navigation.v1'))==(l=='A')
            if l=='D' or (k=='i' and l=='C'):
                before=get(p)
                p.reload()
                p.click('#resume')
                assert not p.locator('[data-task='+k+']').count()
                assert get(p)['code']==before['code']
                if l=='D' and k in 'ih':
                    p.evaluate('([slot,data])=>localStorage.setItem(slot,JSON.stringify(data))',[slot,raw])
                    p.reload()
                    p.click('#resume')
                    assert '成长点' not in p.inner_text('[data-local=D]')
                    p.keyboard.press('d')
                    assert paid(p)==1 and '成长点 +1' not in p.inner_text('#nav-notice')
        print('PASS',k,flush=True)
    load(p,'i',2,(16,'B-CCBC-dCBC-'))
    assert p.is_disabled('[data-local=D]') and '信用点不足' in p.inner_text('[data-local=D]')
    assert '成长点' not in p.inner_text('[data-local=D]')
    load(p,'n',4,(31,'A-CA-AAAf-AAA-ABm'))
    assert p.is_disabled('[data-local=A]') and p.is_enabled('[data-local=D]')
    p.keyboard.press('d')
    assert p.is_visible('[data-key=A]') and p.inner_text('#energy b')=='0'
    raw=load(p,'c')
    p.locator('#defer-work').press('Enter')
    assert get(p)['code']==raw['code']
    p.reload()
    p.click('#resume')
    assert p.is_visible('#depart')
    p.click('#return-work')
    assert p.locator('[data-local]').count()==3
    # Dual-copy handoff above Mihe, matching the reported result.
    for width,height in [(320,700),(393,740),(815,900),(985,900),(815,650)]:
        p.set_viewport_size(dict(width=width,height=height))
        load(p,'h',1,(1,'A-aAB-AAA-'))
        p.keyboard.press('d')
        assert '我核清了每一箱。两张联单分开走纸' in p.inner_text('#nav-notice')
        assert '成长点 +1' in p.inner_text('#nav-notice')
        assert p.locator('#nav-notice > .recap').evaluate("""e=>{
          const r=e.getBoundingClientRect(), head=document.querySelector('#face').getBoundingClientRect()
          return getComputedStyle(e).backgroundColor==='rgb(32, 42, 57)' &&
            Math.abs(r.left-head.left)<1 && r.bottom<head.top && e.scrollWidth<=e.clientWidth &&
            e.querySelector('span').getBoundingClientRect().left>r.left+20
        }""")
        if os.getenv('SHOT_DIR'):
            p.locator('article').screenshot(path=os.path.join(os.environ['SHOT_DIR'],f'notice-{width}-{height}.png'))
    assert not errors,errors
    print('PASS credits, stamina, defer, resume and no duplicate payment')
