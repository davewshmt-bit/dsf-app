# 12/26 layout: Home = job only, Settings, lists under Office, Field measure under Plan, stage dates, Ask Claude. Made-up data.
import asyncio,os,json,tempfile
from playwright.async_api import async_playwright
U='file://'+os.path.abspath('index.html'); T=tempfile.mkdtemp()
cab={"id":"#2","kind":"base","name":"3-drawer base","room":"Kitchen","D":24,"shelves":0,"stated":[16,31.25],"kick":3.25,"frame":{"br":1.4375,"tr":1.4375,"ls":1.5,"rs":1.5,"cols":[{"w":13,"ops":[5,9.875,10.625],"types":["drawer"]*3}]}}
p=T+'/j.json'; json.dump({"jobs":[{"id":"test","name":"Test Kitchen","cabs":[cab],"status":"Ordered","stageDates":{"Design":"2026-12-01","Ordered":"2026-12-10"}},
  {"id":"two","name":"Second Job","cabs":[cab],"status":"Design"},{"id":"old","name":"Old Job","cabs":[cab],"status":"Done","stageDates":{"Design":"2026-11-01","Done":"2026-11-30"}}],"shopping":[{"id":"a","name":"Rule","price":45,"group":"next","order":0}]},open(p,'w'))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(); ctx=await b.new_context(viewport={'width':360,'height':780},device_scale_factor=2)
    await ctx.grant_permissions(['clipboard-read','clipboard-write']); pg=await ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pops=[]; ctx.on('page',lambda q:pops.append(q))
    await pg.route('**/*', lambda r: r.abort() if not r.request.url.startswith(('file:','blob:')) else r.continue_())
    await pg.add_init_script(path='mock.js'); w=lambda n=250: pg.wait_for_timeout(n)
    job=lambda i: pg.evaluate(f"JSON.parse(window.__data.jobs['{i}'].json)")
    await pg.goto(U); await w(); assert await pg.is_hidden('#askBtn') and await pg.is_hidden('#gearBtn')
    await pg.click('#signinBtn'); await w(); await pg.set_input_files('#impFile',p); await w(600)
    # Home: job card + next step + chips + New job; no tiles, no account row, no finished list
    assert await pg.locator('.tiles').count()==0 and await pg.locator('#impBtn').count()==0 and await pg.locator('#doneTog').count()==0 and await pg.locator('#msBtn').count()==0
    assert await pg.locator('#newJob').count()==1 and await pg.is_visible('#gearBtn') and await pg.is_visible('#askBtn')
    print('next:',await pg.text_content('.nextgo'),'| days:',await pg.text_content('.stdays'))
    await pg.screenshot(path=T+'/home.png',full_page=True)
    await pg.click('.nextgo'); await w(); assert await pg.evaluate('location.hash')=='#frames'
    await pg.click('#bnav [data-g=home]'); await w()
    # stage tap records today's date
    today=await pg.evaluate('localDay()'); await pg.click('[data-stage="2"]'); await w(400)
    j=await job('test'); assert j['status']=='Cutting' and j['stageDates']['Cutting']==today and j['stageDates']['Design']=='2026-12-01', j
    assert 'Ordered' in await pg.text_content('.stdays') and 'so far' in await pg.text_content('.stdays')
    # gear -> settings
    await pg.click('#gearBtn'); await w(); assert await pg.evaluate('location.hash')=='#settings' and await pg.is_hidden('#gearBtn')
    t=await pg.text_content('#main'); print('settings:',t[:200]); assert 'Old Job' in t and 'Done 11/30/2026' in t and 'Back up jobs' in t and 'Sign out' in t
    await pg.screenshot(path=T+'/settings.png',full_page=True)
    await pg.click('.donerow'); await w(); assert await pg.evaluate('location.hash')=='#home' and 'Old Job' in await pg.text_content('.jobcard h3')
    # finishing a job: date recorded, moves to Settings
    await pg.click('.jobchip >> text=Test Kitchen'); await w(); await pg.click('[data-stage="5"]'); await w(500)
    j=await job('test'); assert j['status']=='Done' and j['stageDates']['Done']==today
    # Office has the lists; Plan has Field measure
    await pg.click('#bnav [data-g=office]'); await w(); tabs=await pg.eval_on_selector_all('#tabs button','e=>e.map(x=>x.textContent)'); print(tabs); assert tabs[-2:]==['Inventory','Shopping']
    await pg.click('#tabs [data-k=shopping]'); await w(400); assert 'Rule' in await pg.text_content('#main') and await pg.evaluate("document.querySelector('#bnav .on').dataset.g")=='office'
    await pg.click('#bnav [data-g=plan]'); await w(); tabs=await pg.eval_on_selector_all('#tabs button','e=>e.map(x=>x.textContent)'); assert tabs==['Floor plan','Field measure']
    await pg.click('#tabs [data-k=measure]'); await w(); await pg.click('#msGo'); await w(); assert await pg.locator('#ms').count()==1
    await pg.keyboard.press('Escape'); await pg.evaluate("msClose()"); await w()
    # new job gets a Design date
    await pg.click('#bnav [data-g=home]'); await w()
    # Ask Claude from the cut list
    await pg.evaluate("location.hash='frames'"); await w(); await pg.click('#askBtn'); await w()
    ctxt=await pg.text_content('.askctx'); print('ask ctx:',ctxt); assert 'Job:' in ctxt and 'Cut list' in ctxt
    await pg.screenshot(path=T+'/ask.png')
    await pg.fill('#askQ','Is the 5" drawer right?'); await pg.click('#askGo'); await w(500)
    clip=await pg.evaluate('navigator.clipboard.readText()'); print(clip); assert clip.startswith('Is the 5" drawer right?') and 'From the DSF app' in clip and len(pops)==1
    print('opened:',pops[0].url)
    # saw mode has its own Ask button with the cut in it
    await pg.click('#sawGoBtn'); await w(); await pg.click('#sawAsk'); await w(); c2=await pg.text_content('.askctx'); print('saw ctx:',c2); assert 'Saw mode' in c2
    await pg.screenshot(path=T+'/sawask.png'); await pg.click('#askc [data-x]'); await pg.click('#sawX'); await w()
    # Hardware tab + two-row Office tabs
    await pg.evaluate("location.hash='hardware'"); await w()
    rows=await pg.eval_on_selector_all('.tabrow small','e=>e.map(x=>x.textContent)'); print('tab rows:',rows); assert rows[1]=='Shop (all jobs)'
    big=await pg.eval_on_selector_all('.hwbig b','e=>e.map(x=>x.textContent)'); print('hw:',big, await pg.text_content('.hwcard >> nth=1'))
    await pg.screenshot(path=T+'/hardware.png',full_page=True)
    await pg.click('#hwCopy'); await w(); clip=await pg.evaluate('navigator.clipboard.readText()'); print(clip); assert 'need pulls or knobs' in clip and 'slides' not in clip
    n=await pg.evaluate("hwCount({name:'x',cabs:[{kind:'base',D:24,stated:[36,31.25],frame:{cols:[{w:30,ops:[5,20],types:['false','pair']}]}},{kind:'upper',stated:[30,42],frame:{cols:[{w:27,ops:[40],types:['glasspair']}]}},{kind:'base',stated:[18,31.25],frame:{cols:[{w:15,ops:[5,10,10],types:['drawer','drawer','trash']}]}},{kind:'tall',stated:[24,84],frame:{cols:[{w:21,ops:[60],types:['pocket']}]}}]})")
    print(n); assert n['drawers']==4 and n['doors']==4 and n['hinges']==8 and n['s21']==3 and n['bins']==1 and n['tips']==1
    await pg.emulate_media(color_scheme='dark'); await pg.click('#bnav [data-g=home]'); await w(); await pg.screenshot(path=T+'/home_dark.png',full_page=True)
    for v in ['hardware','plan','frames','sheets','layout','office','mm','price','inventory','shopping','measure','settings']:
      await pg.evaluate('v=>location.hash=v',v); await w(150); assert len(await pg.text_content('#main'))>20,v
    print('width',await pg.evaluate('document.documentElement.scrollWidth'),'errors',errs,T); assert not errs; await b.close()
asyncio.run(main())
