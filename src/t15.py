# Paste from Claude on the Shopping/Inventory lists. Made-up items (public repo).
import asyncio,os,json,tempfile
from playwright.async_api import async_playwright
U='file://'+os.path.abspath('index.html'); T=tempfile.mkdtemp()
lists={"shopping":[{"id":"a","name":"Rule","price":45,"group":"next","order":0}],"inventory":[{"id":"s","name":"Slides","qty":2,"unit":"pair","cat":"slides","order":0}]}
p=T+'/l.json'; open(p,'w').write(json.dumps(lists))
ONE='Test Phone 10, unlocked 128GB | Phone 10 | about $499 | List $799, watch for sales. If bought, skip the battery swap.'
MANY='''SHOPPING
Buy next:
- Rule | about $45 | Already there.
- Mounts | Adjustable, not bendy. Three of them.
Saving for:
- Big Saw 8' | Saw 8' | about $5,000 | Needs a quote.
Bought:
- Handle tool | AB809 48 | about $28.09 | bought 12/15/2026 | Old order.

INVENTORY
Drawer slides:
- Slides 15" | 18 pair | 6 pair per box.
Hinges and plates:
- Overlay hinges | 71X3580 | about 110 each | From a photo.
- Locks | not counted | Problem drawers only.'''
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    ctx=await b.new_context(viewport={'width':360,'height':780},device_scale_factor=2,accept_downloads=True); pg=await ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.route('**/*', lambda r: r.abort() if not r.request.url.startswith(('file:','blob:')) else r.continue_())
    await pg.add_init_script(path='mock.js'); w=lambda n=250: pg.wait_for_timeout(n)
    data=lambda e: pg.evaluate('()=>window.__data.'+e)
    find=lambda t,n: pg.evaluate('([t,n])=>Object.values(window.__data[t]).find(x=>x.name===n)',[t,n])
    await pg.goto(U); await w(); await pg.click('#signinBtn'); await w()
    await pg.set_input_files('#impFile',p); await w(400)
    await pg.click('[data-shop]'); await w(); await pg.click('#tabs [data-k=shopping]'); await w(400)
    await pg.click('#shPaste'); await w(); assert await pg.is_disabled('#shPgo')
    await pg.fill('#shPt',ONE); await w(); print('preview:',(await pg.text_content('#shPv'))[:120])
    await pg.screenshot(path=T+'/paste1.png'); await pg.click('#shPgo'); await w()
    x=await find('shopping','Test Phone 10, unlocked 128GB'); print(x); assert x['model']=='Phone 10' and x['price']==499 and x['group']=='next' and x['order']==1 and x['note'].startswith('List $799')
    await pg.click('.shund button'); await w(); assert not await find('shopping','Test Phone 10, unlocked 128GB')
    await pg.click('#shPaste'); await w(); await pg.fill('#shPt',MANY); await w()
    print('preview2:',await pg.text_content('#shPv')); await pg.screenshot(path=T+'/paste2.png',full_page=True)
    assert 'skipped: Rule' in await pg.text_content('#shPv')
    await pg.click('#shPgo'); await w()
    m=await find('shopping','Mounts'); assert m['model']=='' and m['note'].startswith('Adjustable') and m['group']=='next'
    s=await find('shopping',"Big Saw 8'"); assert s['group']=='saving' and s['price']==5000 and s['model']=="Saw 8'"
    h=await find('shopping','Handle tool'); assert h['group']=='bought' and h['boughtOn']=='2026-12-15' and h['price']==28.09
    sl=await find('inventory','Slides 15"'); assert sl['cat']=='slides' and sl['qty']==18 and sl['unit']=='pair' and sl['note']=='6 pair per box.' and sl['model']==''
    oh=await find('inventory','Overlay hinges'); assert oh['cat']=='hinges' and oh['qty']==110 and oh['approx'] and oh['model']=='71X3580'
    lk=await find('inventory','Locks'); assert lk['qty'] is None
    assert len((await data('shopping')))==4 and len(await data('inventory'))==4
    # round trip: pasting the app's own copy text adds nothing
    txt=await pg.evaluate('shText()'); await pg.click('#shPaste'); await w(); await pg.fill('#shPt',txt); await w()
    assert await pg.is_disabled('#shPgo') and 'Nothing new' in await pg.text_content('#shPv'); await pg.click('#she [data-x]')
    # quantity: paste with qty, total shown, edit, round trip
    await pg.click('#shPaste'); await w(); await pg.fill('#shPt','- Test Mount | TM 1 | qty 3 | about $100 each | Bolt one first.'); await w()
    assert 'qty 3' in await pg.text_content('#shPv'); await pg.click('#shPgo'); await w()
    tm=await find('shopping','Test Mount'); print(tm); assert tm['qty']==3 and tm['price']==100 and tm['model']=='TM 1' and tm['note']=='Bolt one first.'
    assert '$300' in await pg.text_content('[data-i="'+tm['id']+'"]') if 'id' in tm else True
    row=pg.locator('.shit',has_text='Test Mount'); assert '$300' in await row.text_content() and '× 3' in await row.text_content() and '$100 each' in await row.text_content()
    assert 'About $345' in await pg.text_content('.shsec >> nth=0'), await pg.text_content('.shsec >> nth=0')
    await row.locator('.shopen').click(); await w(); assert await pg.input_value('[data-f=qty]')=='3'; await pg.fill('[data-f=qty]','2'); await pg.click('[data-save]'); await w()
    assert (await find('shopping','Test Mount'))['qty']==2
    txt=await pg.evaluate('shText()'); assert 'Test Mount | TM 1 | qty 2 | about $100 each | Bolt one first.' in txt, txt
    await pg.evaluate("Promise.all(Object.keys(window.__data.shopping).map(id=>firebase.firestore().doc('shopping/'+id).delete()))"); await w(); await pg.click('#shPaste'); await w(); await pg.fill('#shPt',txt); await w(); await pg.click('#shPgo'); await w()
    tm=await find('shopping','Test Mount'); assert tm['qty']==2 and tm['price']==100
    r=await find('shopping','Rule'); assert r['qty']==1
    await pg.screenshot(path=T+'/qty.png')
    await pg.screenshot(path=T+'/list.png',full_page=True)
    print('width',await pg.evaluate('document.documentElement.scrollWidth')); print('errors',errs,T); assert not errs; await b.close()
asyncio.run(main())
