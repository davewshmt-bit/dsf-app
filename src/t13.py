import asyncio,os
from playwright.async_api import async_playwright
U='file://'+os.path.abspath('index.html')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':360,'height':780},device_scale_factor=2)
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.route('**/*', lambda r: r.abort() if not r.request.url.startswith('file:') else r.continue_())
    await pg.add_init_script(path='mock.js')
    await pg.goto(U); await pg.wait_for_timeout(300); await pg.click('#signinBtn'); await pg.wait_for_timeout(200)
    await pg.set_input_files('#impFile','/tmp/test-jobs.json'); await pg.wait_for_timeout(500)
    await pg.evaluate("location.hash='frames'"); await pg.wait_for_timeout(400)
    print('cards:',await pg.eval_on_selector_all('.card .len','e=>e.slice(0,4).map(x=>x.innerText.replace(/\\n/g," | "))'))
    await pg.screenshot(path='/tmp/d_cut.png')
    await pg.click('#sawGoBtn'); await pg.wait_for_timeout(300); await pg.click('#sawGo'); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/d_saw.png'); print('saw:',await pg.inner_text('.sawmain'))
    await pg.click('#sawX'); await pg.wait_for_timeout(200); await pg.evaluate("location.hash='sheets'"); await pg.wait_for_timeout(300)
    print('sheet cards:',await pg.eval_on_selector_all('.card .len','e=>e.slice(0,3).map(x=>x.innerText.replace(/\\n/g," | "))'))
    print('ERR',errs); await b.close()
asyncio.run(main())
