import re,sys
s=open('src.html').read()
def rep(old,new,count=1):
    global s
    assert s.count(old)>=1, old[:80]
    s=s.replace(old,new,count)

# head: PWA + firebase
rep('<meta name="theme-color" content="#3a2a1e">',
'''<meta name="theme-color" content="#3a2a1e">
<link rel="manifest" href="manifest.json">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
<meta name="mobile-web-app-capable" content="yes">
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"></script>''')

# css
rep('</style>','''.acct{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 6px}
.acct button,.signin{font:600 14px Manrope,system-ui,sans-serif;border:1px solid var(--line,#d8cbb8);background:var(--card);color:var(--ink);border-radius:12px;padding:10px 14px;cursor:pointer}
.signin{background:#c98a3c;color:#fff;border-color:#c98a3c;font-size:16px;padding:14px 20px;margin-top:14px}
.acctmsg{margin-bottom:110px;font-size:13px;color:var(--mut,#7a6a5a);min-height:18px}
</style>''')

# home messages
rep('''    const msg = dbState==='off' ? 'Saved jobs need you signed in to Claude. Open this page from the Claude app or claude.ai.'
      : dbState==='slow' ? "Can't reach your saved jobs yet — check the Wi-Fi. They'll show up on their own."
      : dbState==='empty' ? 'No jobs saved yet. Design one with Claude and it lands here.' : 'Opening your jobs…';
    main.innerHTML=`<div class="hello"><h2>${hi}, David.</h2><p>${esc(msg)}</p></div>`; return;''',
'''    const msg = dbState==='off' ? "Couldn't load the app's database. Check the Wi-Fi and reopen the app."
      : dbState==='signin' ? 'Sign in with your Google account to open your jobs.'
      : dbState==='wrong' ? 'This account isn\\'t allowed. Sign out and use davewshmt@gmail.com.'
      : dbState==='slow' ? "Can't reach your saved jobs yet — check the Wi-Fi. They'll show up on their own."
      : dbState==='empty' ? 'No jobs saved yet. Import the jobs file Claude gave you.' : 'Opening your jobs…';
    main.innerHTML=`<section class="hero"><div class="hello"><h2>${hi}, David.</h2><p>${esc(msg)}</p>
      ${dbState==='signin'?'<button class="signin" id="signinBtn">Sign in with Google</button>':''}</div></section>
      ${dbState==='signin'?'<div class="acctmsg" id="acctmsg"></div>':acctBar()}`;
    bindAcct(); return;''')
rep('''  main.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>location.hash=b.dataset.go);
  main.querySelectorAll('[data-job]')''','''  main.insertAdjacentHTML('beforeend', acctBar()); bindAcct();
  main.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>location.hash=b.dataset.go);
  main.querySelectorAll('[data-job]')''')

# downloads -> blob
rep('''    let dl=null; try{ dl=window.claude? await window.claude.use('downloads') : null; }catch(e){}
    if(!dl){ msg.textContent="Downloads aren't available here — open the app in Chrome or on the computer."; return; }
    const sfx=o.files.length>1?' - '+fl.wood.split(' - ')[0]:'';
    try{ await dl.save({filename:JOB.name.replace(/[^A-Za-z0-9 _.-]/g,'')+' - Mid Michigan'+sfx+'.csv', data:fl.csv}); msg.textContent='Saved to your Downloads.'; }
    catch(e){ msg.textContent = e&&e.code==='declined' ? '' : e&&e.code==='host_unavailable' ? "This app can't save files — open the page in Chrome to download it." : "Couldn't save the file — try again."; }''',
'''    const sfx=o.files.length>1?' - '+fl.wood.split(' - ')[0]:'';
    try{ saveFile(JOB.name.replace(/[^A-Za-z0-9 _.-]/g,'')+' - Mid Michigan'+sfx+'.csv', fl.csv, 'text/csv'); msg.textContent='Saved to your Downloads.'; }
    catch(e){ msg.textContent="Couldn't save the file — try again."; }''')

exec(open('hooks.py').read())
# shop lists (12/24/2026): Inventory + Shopping behind one Home tile
rep('</style>',open('shop.css').read()+'</style>')
rep("""'Price','Quote + ballpark')}""","""'Price','Quote + ballpark')}
      ${shopTile()}""")
rep("""bindAcct(); bindStages(); bindChips();""","""bindAcct(); bindStages(); bindChips(); bindShopTile();""")
rep("""':acctBar()}`;
    bindAcct(); return;""","""':(dbState==='empty'?`<div class="tiles">${shopTile()}</div>`:'')+acctBar()}`;
    bindAcct(); bindShopTile(); return;""")
rep("""layout:[layouts,'Build',null]};""","""layout:[layouts,'Build',null],
  inventory:[inventory,'Shop',LISTTABS],shopping:[shopping,'Shop',LISTTABS]};""")
rep("const VIEWS={","const LISTTABS=[['inventory','Inventory'],['shopping','Shopping']];\nconst VIEWS={")
rep("price:'office'};","price:'office',inventory:'shop',shopping:'shop'};")
rep("if(!JOB && v!=='home') v='home';","if(!JOB && v!=='home' && !(db && GROUP[v]==='shop')) v='home';")
rep("v==='home'||!JOB?'':JOB.name;","v==='home'||GROUP[v]==='shop'||!JOB?'':JOB.name;")

# connect block -> firebase
i=s.index('/* ---- connect to the database ---- */'); j=s.index('})();',i)+len('})();')
s=s[:i]+open('editor.js').read()+'\n'+open('saw.js').read()+'\n'+open('newjob.js').read()+'\n'+open('layout.js').read()+'\n'+open('sketch.js').read()+'\n'+open('measure.js').read()+'\n'+open('shop.js').read()+'\n'+open('ui.js').read()+'\n'+open('connect.js').read()+s[j:]
exec(open('ui.py').read())
open('index.html','w').write(s)
print('ok',len(s))
