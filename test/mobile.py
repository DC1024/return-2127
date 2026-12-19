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
  for i in range(5):
   for action,y in [('touchStart',590),('touchMove',410),('touchMove',160),('touchEnd',0)]:
    session.send('Input.dispatchTouchEvent',dict(type=action,touchPoints=[dict(x=145,y=y)] if y else []))
   p.wait_for_timeout(160)
  session.detach()
  assert p.evaluate('scrollY+innerHeight>=document.documentElement.scrollHeight-2')
  assert p.is_visible('#compact')
  assert p.locator('#compact').bounding_box()['y']==0
  assert p.locator('#choices button').last.bounding_box()['y']>48
 for width in [320,393]:
  p=game('A-CA-AAA','0.3.8',width=width,seed=31)
  assert [p.inner_text('#'+k+' b') for k in ['fuel','energy','money']]==['3','2','10']
  assert not p.is_visible('#compact')
  p.tap('#next-work')
  for key in 'fc':
   p.wait_for_timeout(550)
   p.tap('[data-task='+key+']')
   assert not p.locator('[data-task='+key+']').count()
   assert p.is_visible('#nav-notice')
  assert '下一跳｜净耗 1 格' in p.inner_text('.forecast')
  assert '未知' not in p.inner_text('.forecast')
  assert p.is_enabled('#depart')
  assert '可跳过。独立操作' not in p.inner_text('#content')
  p.set_viewport_size({'width':width,'height':365})
  p.mouse.wheel(0,1500);p.wait_for_timeout(350)
  p.wait_for_selector('#compact')
  p.tap('#depart')
  p.wait_for_timeout(650)
  if p.is_visible('#defer-work'):p.tap('#defer-work')
  p.wait_for_selector('#compact')
  assert 38<=p.locator('#content').bounding_box()['y']<=52
  assert not p.locator('.finished-task').count()
  p.evaluate('scrollTo(0,0)')
  p.wait_for_selector('#compact',state='hidden')
  assert p.is_visible('#settings')
  p.close()
  p=game('','0.3.9',width=width)
  p.tap('[data-key=A]')
  assert p.evaluate('scrollY')==0
  p.close()
  for path,energy in [('A-CA-AAAf-AAA-ABm',0),('A-CA-AAAf-AAA-AAm',1)]:
   p=game(path,width=width,seed=31)
   assert not p.locator('[data-key]').count()
   if energy:
    p.tap('[data-task=n]')
    assert not p.locator('[data-task=n]').count()
    assert '带出窄缝' in p.inner_text('#nav-notice')
    assert p.inner_text('#energy b')=='0'
    saved=p.evaluate("localStorage.getItem('return2127.0.3.12')")
    assert json.loads(saved)['code'].endswith('mn'),saved
    p.wait_for_timeout(450)
    p.reload()
    restored=p.evaluate("localStorage.getItem('return2127.0.3.12')")
    assert restored==saved,(restored,saved)
    p.tap('#resume')
    assert not p.locator('[data-task=n]').count()
   else:
    assert p.is_disabled('[data-task=n]') and '体力不足' in p.inner_text('[data-task=n]')
   if p.is_visible('#defer-work'):p.tap('#defer-work')
   assert p.get_attribute('#content','data-event')=='FRT-05'
   swipe(p)
   assert '成功率 60%' in p.inner_text('[data-key=A]') and 'd20' not in p.inner_text('#choices')
   assert not p.evaluate('document.documentElement.scrollWidth>innerWidth')
   p.tap('[data-key=R]')
   assert not p.locator('.work-result,.finished-task').count()
   p.close()
  print('PASS station work and FRT-05, swipe, exhausted and last stamina',width,flush=True)
 for version,path,difficulty,key,title in [('0.3.2','A-CB-BBB-C-BCC-A-AB-',1,'B','底联还在'),('0.3.1','A-CB-AAC-BC-BCC--RB-CC-A',2,'A','地球的灯')]:
  p=game(path,version,difficulty)
  p.mouse.wheel(0,1500);p.wait_for_timeout(350)
  p.tap('[data-key='+key+']')
  p.wait_for_selector('#award-notice .earth-light')
  assert title in p.inner_text('#award-notice')
  assert p.locator('#award-notice').bounding_box()['y']>=0
  assert p.evaluate("document.querySelector('#award-notice').getBoundingClientRect().bottom<innerHeight && document.querySelector('#award-notice').getBoundingClientRect().top>=document.querySelector('#compact').getBoundingClientRect().bottom")
  assert p.locator('#award-notice').evaluate("e=>getComputedStyle(e).pointerEvents")=='none'
  if difficulty==2:
   assert '本局解锁' in p.inner_text('#content')
   p.wait_for_timeout(3900)
   assert title in p.inner_text('#award-notice')
   p.locator('#award-notice strong',has_text='逆风返航').wait_for()
  p.reload()
  if p.is_enabled('#resume'):p.tap('#resume')
  assert not p.is_visible('#award-notice')
  p.close()
 print('PASS single and simultaneous achievement queue, reload',flush=True)
 p=game('C-BC-BCA')
 p.tap('#home')
 p.tap('#preferences')
 p.fill('#replay','0.3.1/2127001/0/0/2/A-CB-AAC-BC-BCC--RB-CC-AA')
 p.tap('#watch')
 assert p.is_visible('#code') and not p.is_visible('#award-notice')
 assert not p.evaluate("localStorage.getItem('return2127.achievement.0')")
 p.close()
 print('PASS read-only achievement replay',flush=True)

 for width in [320,393]:
  hint='错过这一班，也就错过了由它开启的后续。'
  def check_rest(page):
   r=page.locator('[data-key=R]')
   assert hint in r.inner_text() and '体力 +3' in r.inner_text()
   assert r.evaluate("e=>e.scrollWidth<=e.clientWidth && e.getBoundingClientRect().right<=innerWidth")
  def pilot(code):
   page=b.new_page(is_mobile=True,has_touch=True,viewport={'width':width,'height':690},offline=True,reduced_motion='reduce')
   page.set_default_timeout(4000)
   v=code.split('/')[0]
   data=dict(version=v,code=code,owned=0,started=True,intro=False,mute=True,runId='a'*32)
   page.add_init_script("if(!localStorage.length)localStorage.setItem('return2127."+v+"',JSON.stringify("+json.dumps(data)+"))")
   page.goto((Path(__file__).resolve().parents[1]/'docs/index.html').as_uri())
   page.tap('#resume')
   page.wait_for_timeout(600)
   if page.is_visible('#defer-work'): page.tap('#defer-work')
   assert page.get_attribute('#content','data-event')=='FRT-03'
   return page
  for v,energy in [('0.3.9','5'),('0.3.10','2')]:
   p=pilot(v+'/81/0/0/1/0200024--/B-BBBC-BAcRf-hiCCB-')
   assert (hint in p.inner_text('[data-key=R]'))==(energy=='5')
   assert ('撤离' in p.inner_text('[data-key=R]'))==(energy=='2')
   p.tap('[data-key=R]')
   assert p.inner_text('#energy b')==energy
   assert p.get_attribute('#content','data-event')=='RES-05'
   p.close()
  p=pilot('0.3.10/18/0/0/2/0300024--/B-BBBC-dACBf-iABA-mABA')
  check_rest(p)
  assert '休息不补油' in p.inner_text('[data-key=R]') and '断供' in p.inner_text('[data-key=R]')
  p.tap('[data-key=R]')
  p.wait_for_timeout(650)
  assert p.is_enabled("[data-task=n]")
  p.tap("#defer-work")
  p.wait_for_timeout(550)
  p.tap('#depart')
  p.wait_for_timeout(650)
  assert p.get_attribute('#content','data-event')=='SOS'
  p.close()
  p=pilot('0.3.10/1/0/0/1/F002024--/C-AA-cfBBC-iB-')
  assert '叠在一起' in p.inner_text('#content')
  p.tap('[data-key=R]')
  p.wait_for_timeout(650)
  check_rest(p)
  assert '电流声' in p.inner_text('#content') and '休息' in p.inner_text('[data-key=R]')
  assert not p.locator('[data-task=o]').count()
  p.wait_for_timeout(600)
  p.tap('[data-key=B]')
  if p.is_visible('#defer-work'):p.tap('#defer-work')
  p.wait_for_selector('[data-event=FRT-04]')
  assert '辨伪记录' in p.inner_text('body')
  p.tap('[data-key=C]')
  p.wait_for_timeout(600)
  p.tap('#depart')
  p.wait_for_timeout(650)
  if not p.is_visible('[data-task=p]'): p.tap('#next-work')
  p.tap('[data-task=p]')
  assert '辨频仪' in p.inner_text('body')
  p.close()
  print('PASS ice signals',width)
 b.close()
