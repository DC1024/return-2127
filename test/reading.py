"""Offline Android-sized Chromium. Use touch input and saved player codes."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME'))
 def game(path,version='0.3.7',difficulty=1,width=360,seed=2127001):
  p=b.new_page(is_mobile=True,has_touch=True,viewport={'width':width,'height':688},offline=True,reduced_motion='reduce',user_agent='Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36')
  p.set_default_timeout(5000)
  code=f'{version}/{seed}/0/0/{difficulty}/'+('0000024--/' if version in ['0.3.7','0.3.8','0.3.9','0.3.10','0.3.11'] else '')+path
  data=dict(version=version,code=code,owned=0,started=True,intro=False,mute=True,runId='a'*32)
  p.add_init_script("if(!localStorage.length)localStorage.setItem('return2127."+version+"',JSON.stringify("+json.dumps(data)+"))")
  p.goto((Path(__file__).resolve().parents[1]/'docs/index.html').as_uri())
  p.tap('#resume')
  return p
 def swipe(p):
  session=p.context.new_cdp_session(p)
  for action,y in [('touchStart',590),('touchMove',410),('touchMove',180),('touchMove',60),('touchEnd',0)]:
   session.send('Input.dispatchTouchEvent',dict(type=action,touchPoints=[dict(x=145,y=y)] if y else []))
   p.wait_for_timeout(45)
  p.wait_for_timeout(450)
  session.detach()
 for width in [320,393]:
  p=game('C-ABB-BA','0.3.11',width=width,seed=20)
  p.tap('#defer-work')
  p.wait_for_timeout(500)
  assert p.locator('header .stat svg:visible').count()==3
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  swipe(p)
  assert p.locator('#compact span svg:visible').count()==3
  assert p.eval_on_selector('#compact','e=>e.scrollWidth<=e.clientWidth')
  p.tap('[data-key=B]')
  p.wait_for_selector('#banner-back')
  assert not p.is_visible('.scene')
  p.tap('#settings')
  p.tap('#close')
  p.tap('#depart')
  p.wait_for_timeout(600)
  if p.is_visible('#defer-work'):p.tap('#defer-work')
  p.wait_for_selector('#compact')
  assert 40<=p.locator('#content').bounding_box()['y']<=52
  p.mouse.wheel(0,-1500)
  p.wait_for_timeout(350)
  assert p.is_visible('#settings') and p.is_visible('.scene')
  p.close()
  p=game('C-ABB-BA','0.3.11',width=width,seed=20)
  p.tap('#defer-work')
  p.wait_for_timeout(500)
  swipe(p)
  p.tap('[data-key=B]')
  p.tap('#banner-back')
  assert p.is_visible('.scene')
  p.tap('#depart')
  assert not p.is_visible('#compact') and p.evaluate('scrollY')==0
  p.close()
  for path in ['', 'cf','fc']:
   p=game('A-CA-AAA','0.3.11',width=width,seed=31)
   p.wait_for_timeout(450)
   assert '渗水' in p.inner_text('#content') and not p.locator('#depart').count()
   if not path:p.tap('#defer-work')
   if path=='fc':p.tap('#next-work')
   assert '站内操作' not in p.inner_text('#content')
   for k in path:
    p.wait_for_timeout(550)
    target=p.locator('[data-task='+k+']')
    if path=='cf':target.press('Enter')
    else:target.tap()
    assert target.count()==0
   p.wait_for_timeout(550)
   assert '准备离港' in p.inner_text('#depart')
   p.tap('#depart')
   if p.is_visible('#defer-work'):p.tap('#defer-work')
   assert p.get_attribute('#content','data-event')=='RES-04'
   assert p.evaluate("JSON.parse(localStorage.getItem('return2127.0.3.11')).code").endswith('AAA'+path+'-')
   assert not p.locator('.pier-scene').count()
   p.close()
  print('PASS reading, compact icons, settings, restore and pier',width)
  p=game('A-CB-AAC-BC-BCC--RB-C','0.3.1',2,width)
  p.wait_for_timeout(500)
  swipe(p)
  for key in ['C','-','A','A']:
   p.tap('#depart' if key=='-' else '[data-key='+key+']')
   p.wait_for_timeout(600)
   if key=='C': assert p.is_visible('#banner-back')
  assert p.is_visible('.report') and p.is_visible('#compact')
  assert p.evaluate("""()=>{
    const bar=document.querySelector('#compact').getBoundingClientRect()
    const notice=document.querySelector('#award-notice').getBoundingClientRect()
    return notice.top>=bar.bottom && document.querySelector('.report h1').getBoundingClientRect().top>notice.bottom
  }""")
  p.locator('#award-notice strong',has_text='逆风返航').wait_for(timeout=7500)
  p.close()
  print('PASS reading through queued ending awards',width)
 b.close()
