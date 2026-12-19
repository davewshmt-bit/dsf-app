import asyncio,os
from playwright.async_api import async_playwright
U='file://'+os.path.abspath('index.html')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':400,'height':860})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.route('**/*', lambda r: r.abort() if not r.request.url.startswith('file:') else r.continue_())
    await pg.add_init_script(path='mock.js')
    await pg.goto(U); await pg.wait_for_timeout(300); await pg.click('#signinBtn'); await pg.wait_for_timeout(200)
    await pg.set_input_files('#impFile','/tmp/test-jobs.json'); await pg.wait_for_timeout(500)
    chips=lambda: pg.eval_on_selector_all('.jobs:not(.donejobs) .jobchip','e=>e.map(x=>x.textContent)')
    print('before',await chips())
    await pg.click('.stg.stdone'); await pg.wait_for_timeout(300)
    print('nextl',await pg.text_content('.nextl'))
    # switch to another job: the done one should drop into the finished list
    await pg.click('.jobs .jobchip:not(.on)'); await pg.wait_for_timeout(300)
    print('active',await chips()); print('tog',await pg.text_content('#doneTog'))
    await pg.click('#doneTog'); await pg.wait_for_timeout(200)
    print('finished',await pg.eval_on_selector_all('.donejobs .jobchip','e=>e.map(x=>x.textContent)'))
    await pg.screenshot(path='/tmp/done1.png')
    await pg.click('.donejobs .jobchip'); await pg.wait_for_timeout(300)
    await pg.click('.stg:has-text("Install")'); await pg.wait_for_timeout(300)
    await pg.click('.jobs .jobchip:not(.on)'); await pg.wait_for_timeout(300)
    print('reopened',await chips(), await pg.query_selector('#doneTog'))
    print(errs); await b.close()
asyncio.run(main())
