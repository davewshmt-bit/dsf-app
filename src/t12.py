import asyncio,os
from playwright.async_api import async_playwright
U='file://'+os.path.abspath('index.html')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':360,'height':780},device_scale_factor=2,has_touch=False)
    await ctx.grant_permissions(['clipboard-read','clipboard-write'])
    pg=await ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.route('**/*', lambda r: r.abort() if not r.request.url.startswith('file:') else r.continue_())
    await pg.add_init_script(path='mock.js')
    await pg.goto(U); await pg.wait_for_timeout(300); await pg.click('#signinBtn'); await pg.wait_for_timeout(200)
    await pg.set_input_files('#impFile','/tmp/test-jobs.json'); await pg.wait_for_timeout(500)
    await pg.evaluate("location.hash='measure'"); await pg.wait_for_timeout(300); await pg.click('#msGo'); await pg.wait_for_timeout(200)
    await pg.fill('#mJobName','Basement'); await pg.click('#mJobGo'); await pg.wait_for_timeout(300)
    print('job:',await pg.text_content('.mjob b'))
    await pg.fill('#mRoomName','Big room'); await pg.click('#mAddRoom'); await pg.wait_for_timeout(300)
    box=await pg.locator('#skC').bounding_box(); F=box['width']/20
    async def drag(a,c):
      await pg.mouse.move(box['x']+a[0]*F, box['y']+a[1]*F); await pg.mouse.down()
      await pg.mouse.move(box['x']+(a[0]+c[0])/2*F, box['y']+(a[1]+c[1])/2*F); await pg.mouse.move(box['x']+c[0]*F, box['y']+c[1]*F); await pg.mouse.up(); await pg.wait_for_timeout(60)
    for a,c in [((2,2),(18,2)),((18,2),(18,14)),((18,14),(2,14)),((2,14),(2,2))]: await drag(a,c)
    await pg.click('[data-skm="door"]'); await drag((18,6),(18,9))
    await pg.click('#skN'); await pg.wait_for_timeout(300)
    async def num(v):
      await pg.fill('.mnum',v); await pg.click('#mNext'); await pg.wait_for_timeout(80)
    qs=[]
    async def q(): t=await pg.text_content('.mq'); qs.append(t); return t
    await q(); await pg.fill('.mtext','Main room, stairs come down on wall 4'); await pg.click('#mNext'); await pg.wait_for_timeout(80)
    await q(); await pg.screenshot(path='/tmp/m_num.png') # ceiling via keypad
    for k in ['9','1',' 1/2']: await pg.click(f'.mk[data-k="{k}"]')
    print('keypad shows',await pg.text_content('.mval')); await pg.click('#mNext'); await pg.wait_for_timeout(80)
    vals={'Wall 1':"16' 2", 'Wall 2':'144 1/4','Wall 3':'194','Wall 4':'144 1/4'}
    for _ in range(12):
      t=await q()
      if t.startswith('Wall'): await num(vals[t.split(' —')[0]])
      elif 'left edge' in t: await num('48')
      elif t=='Door width': await num('32')
      elif t=='Door height': await num('80')
      else: break
    print('at:',t)
    await pg.screenshot(path='/tmp/m_walk.png'); await pg.click('#mAddIt'); await pg.click('[data-t="fdrain"]'); await pg.click('[data-w="1"]')
    await pg.fill('[data-f="s"]','60'); await pg.fill('[data-f="d"]','40'); await pg.click('#mItMore'); await pg.wait_for_timeout(100)
    await pg.click('[data-t="beam"]'); await pg.fill('[data-f="s"]','97'); await pg.fill('[data-f="h"]','84 1/2'); await pg.fill('[data-f="w"]','8'); await pg.fill('#mItNote','runs wall 1 to wall 3')
    await pg.screenshot(path='/tmp/m_item.png'); await pg.click('#mItSave'); await pg.wait_for_timeout(100)
    print('items:',await pg.eval_on_selector_all('.mitem','e=>e.map(x=>x.textContent)'))
    await pg.click('#mNext'); await pg.wait_for_timeout(80)
    await q(); await pg.click('[data-cho="Good"]'); await pg.wait_for_timeout(60)
    await q(); await pg.fill('.mtext1','wall 2 bows in 1/4"'); await pg.click('[data-cho="A little off"]'); await pg.wait_for_timeout(60)
    await q(); await pg.click('#mSkip'); await pg.wait_for_timeout(60)
    await q(); await pg.fill('.mtext','some efflorescence on wall 3'); await pg.click('#mNext'); await pg.wait_for_timeout(100)
    print('done screen:',await pg.text_content('.mq'), '|', await pg.text_content('.mhint'))
    await pg.screenshot(path='/tmp/m_done.png')
    await pg.click('#mRooms'); await pg.wait_for_timeout(100)
    await pg.screenshot(path='/tmp/m_list.png')
    await pg.fill('#mNotes','Bedroom, bathroom, wet/coffee bar tied into the stove area')
    await pg.click('#mSend'); await pg.wait_for_timeout(100); await pg.click('#mCopy'); await pg.wait_for_timeout(100)
    print(await pg.evaluate('navigator.clipboard.readText()'))
    saved=await pg.evaluate("Object.keys(window.__data.jobs).filter(k=>k.startsWith('basement'))")
    print('saved job',saved, 'has measure', await pg.evaluate(f"JSON.parse(window.__data.jobs['{saved[0]}'].json).measure.rooms[0].m.items.length"))
    print('questions',qs)
    print('ERR',errs); await b.close()
asyncio.run(main())
