# Shop lists, backup before import. Uses made-up items (this repo is public).
import asyncio,os,json,tempfile
from playwright.async_api import async_playwright
U='file://'+os.path.abspath('index.html'); T=tempfile.mkdtemp()
cab={"id":"#2","kind":"base","name":"3-drawer base","room":"Kitchen","D":24,"shelves":0,"stated":[16,31.25],"kick":3.25,"frame":{"br":1.4375,"tr":1.4375,"ls":1.5,"rs":1.5,"cols":[{"w":13,"ops":[5,9.875,10.625],"types":["drawer"]*3}]}}
def f(n,o): p=T+'/'+n; open(p,'w').write(o if isinstance(o,str) else json.dumps(o)); return p
jobs=f('jobs.json',{"jobs":[{"id":"test","name":"Test Kitchen","cabs":[cab]}],"checks":{"test":{"fa:#2":True}}})
lists=f('lists.json',{"addOnly":True,"shopping":[{"id":"a","name":"Test blade <b>","model":"AB-1","price":10,"group":"next","order":0},{"id":"b","name":"Big saw","price":5000,"group":"saving","order":0},{"id":"c","name":"Rule","group":"next","order":1}],
 "inventory":[{"id":"s","name":"Slides","model":"X21","qty":2,"unit":"pair","cat":"slides","order":0},{"id":"n","name":"Uncounted","qty":None,"cat":"slides","order":1}]})
bad=f('bad.json',{"jobs":[{"id":"x","name":"ok","cabs":[]},{"id":"y"}]})
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    ctx=await b.new_context(viewport={'width':360,'height':780},device_scale_factor=2,accept_downloads=True); pg=await ctx.new_page()
    errs=[]; dl=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('download',lambda d:dl.append(d))
    await pg.route('**/*', lambda r: r.abort() if not r.request.url.startswith(('file:','blob:')) else r.continue_())
    await pg.add_init_script(path='mock.js'); w=lambda n=250: pg.wait_for_timeout(n)
    data=lambda e: pg.evaluate('()=>window.__data.'+e); msg=lambda: pg.text_content('#acctmsg')
    async def imp(x): await pg.evaluate("location.hash='settings'"); await w(); await pg.set_input_files('#impFile',x); await w(400); return await msg()
    await pg.goto(U); await w(); await pg.click('#signinBtn'); await w()
    print('first import, empty app:',await imp(jobs),'| downloads',len(dl)); assert len(dl)==0
    print('buttons:',await pg.eval_on_selector_all('.acct button','e=>e.map(x=>x.textContent)'), 'shop tiles',await pg.locator('[data-shop]').count())
    await pg.evaluate('window.__offline=true'); print('offline:',await imp(lists)); assert not await data('shopping.a') and len(dl)==0
    await pg.evaluate('window.__offline=false'); print('bad file:',await imp(bad)); assert not await data('jobs.x') and len(dl)==0
    print('lists:',await imp(lists)); assert len(dl)==1
    bk=json.load(open(await dl[0].path())); print(dl[0].suggested_filename,{k:len(v) for k,v in bk.items()}); assert bk['jobs'][0]['id']=='test' and bk['shopping']==[]
    await pg.screenshot(path=T+'/home.png',full_page=True)
    await pg.evaluate("location.hash='inventory'"); await w(500); assert (await pg.evaluate('location.hash'))=='#inventory'
    await pg.screenshot(path=T+'/inv0.png')
    for _ in range(3): await pg.click('[data-a=less]')
    await w(); assert await data('inventory.s.qty')==0
    for _ in range(5): await pg.click('[data-a=more]')
    await w(); assert await data('inventory.s.qty')==5
    await pg.click('.shopen >> nth=0'); await w(); await pg.fill('[data-f=low]','6'); await pg.click('[data-save]'); await w()
    assert await pg.locator('.shlow').count()==1 and await data('inventory.s.qty')==5
    print('again:',end=' '); await pg.click('#bnav [data-g=home]'); await w(); print(await imp(lists)); assert await data('inventory.s.qty')==5
    await pg.evaluate("location.hash='inventory'"); await w(); await pg.click('#tabs [data-k=shopping]'); await w(400)
    await pg.fill('#shNew','half typed'); await pg.evaluate("firebase.firestore().doc('jobs/test').update({order:3})"); await w(); assert await pg.input_value('#shNew')=='half typed'
    await pg.click('.shgo'); await w(); assert any(x['name']=='half typed' for x in (await data('shopping')).values())
    await pg.click('[data-i=a] [data-a=tick]'); await w(); assert await data('shopping.a.group')=='bought'
    await pg.click('.shund button'); await w(); assert await data('shopping.a.group')=='next'
    await pg.click('[data-i=a] .shopen'); await w(); await pg.click('[data-mv="1"]'); await w(); assert await data('shopping.a.order')==1
    await pg.screenshot(path=T+'/edit.png')
    await pg.click('[data-del]'); await pg.click('[data-del]'); await w(); assert not await data('shopping.a')
    await pg.click('.shund button'); await w(); assert await data('shopping.a.name')=='Test blade <b>'
    await pg.fill('#shFind','saw'); await w(); assert await pg.locator('.shit').count()==1; await pg.fill('#shFind','')
    print(await pg.evaluate('document.documentElement.scrollWidth')); 
    await pg.evaluate("location.hash='settings'"); await w(); await pg.click('#expBtn'); await w(400); bk=json.load(open(await dl[-1].path())); print('manual:',await msg(),{k:len(v) for k,v in bk.items()}); assert len(bk['inventory'])==2
    full=await dl[-1].path(); import shutil; shutil.copy(full,T+'/full.json'); await pg.evaluate("window.__data.inventory={}"); print('restore:',await imp(T+'/full.json')); assert await data('inventory.s.qty')==5
    for v in ['plan','frames','sheets','layout','office','mm','price']:
      await pg.evaluate('v=>location.hash=v',v); await w(120); assert len(await pg.text_content('#main'))>20,v
    if os.environ.get('REAL'):
      await pg.evaluate("window.__data.inventory={};window.__data.shopping={};location.hash='home'"); await w(); print('REAL:',await imp(os.environ['REAL']))
      for v in ['inventory','shopping']:
        await pg.evaluate('v=>location.hash=v',v); await w(500); await pg.screenshot(path=T+f'/{v}.png'); await pg.screenshot(path=T+f'/{v}_full.png',full_page=True); print(v,await pg.locator('.shit').count(),await pg.evaluate('document.documentElement.scrollWidth'))
      await pg.emulate_media(color_scheme='dark'); await w(); await pg.screenshot(path=T+'/dark.png')
    print('errors',errs,T); assert not errs; await b.close()
asyncio.run(main())
