# ---- 12/26/2026 layout (runs after all the .js files are in) ----
rep('</style>',open('ui.css').read()+'</style>')
ASK='<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="M9.6 9.2a2.4 2.4 0 1 1 3.2 2.2c-.5.2-.8.6-.8 1.1v.3M12 14.6v.01"/></svg>'
GEAR='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/><circle cx="12" cy="12" r="6.5"/></svg>'
rep('<span class="job" id="jobName"></span>','<span class="job" id="jobName"></span><span class="barr"><button class="baric" id="askBtn" aria-label="Ask Claude" hidden>'+ASK+'</button><button class="baric" id="gearBtn" aria-label="Settings" hidden>'+GEAR+'</button></span>')
# Home: the job card, its next step, the job chips and New job. Tiles and the account row are gone.
i=s.index("<div class=\"tiles\">\n      ${T('frames'"); j=s.index("bindShopTile();\n  main.querySelectorAll('[data-go]')",i)+len('bindShopTile();')
s=s[:i]+'''<button class="sawbtn ghostbtn" id="newJob" style="margin:18px 0 110px">+ New job</button>`;
  bindAcct(); bindStages(); bindChips();'''+s[j:]
rep('<div class="nextl">${esc(nextLine())}</div>`;','<div class="nextl">${esc(nextLine())}</div>${nextBtn()}${stageDays(JOB)?`<div class="stdays">${esc(stageDays(JOB))}</div>`:\'\'}`;')
rep("JOB.status=s; const live=JOBS.find(x=>x.id===JOB.id); if(live) live.status=s;",
    "const sd={...(JOB.stageDates||{}),[s]:localDay()}; JOB.status=s; JOB.stageDates=sd; const live=JOBS.find(x=>x.id===JOB.id); if(live){ live.status=s; live.stageDates=sd; }")
rep("update({status:s})","update({status:s,stageDates:sd})")
rep("' is finished — it\\'s under Finished jobs at the bottom of Home.'","' is finished — it\\'s in Settings (the gear on Home) under Finished jobs.'")
rep("'Finished — filed under Finished jobs. Tap another stage to reopen it.'","'Finished — it\\'s in Settings under Finished jobs. Tap another stage to reopen it.'")
# new jobs start their Design date
rep("status:'Design', cabs:[], rooms:[],","status:'Design', stageDates:{Design:localDay()}, cabs:[], rooms:[],")
rep("status:'Design', cabs:[], rooms:n.rooms.slice(),","status:'Design', stageDates:{Design:localDay()}, cabs:[], rooms:n.rooms.slice(),")
# Routing: lists under Office, Field measure under Plan, Settings
rep("const LISTTABS=","const PLANTABS=[['plan','Floor plan'],['measure','Field measure']];\nconst FREE=new Set(['inventory','shopping','measure','settings']);   // work with no job open\nconst LISTTABS=")
rep("const OFFTABS=[['office','Cabinet list'],['mm','Mid Michigan'],['price','Price']];","const OFFTABS=[['office','Cabinets'],['mm','Mid Michigan'],['price','Price'],['hardware','Hardware'],['inventory','Inventory'],['shopping','Shopping']];")
rep("plan:[planView,'Floor plan',null]","plan:[planView,'Plan',PLANTABS],measure:[measureView,'Plan',PLANTABS],settings:[settingsView,'Settings',null],hardware:[hardwareView,'Office',OFFTABS]")
rep("inventory:[inventory,'Shop',LISTTABS],shopping:[shopping,'Shop',LISTTABS]","inventory:[inventory,'Office',OFFTABS],shopping:[shopping,'Office',OFFTABS]")
rep("inventory:'shop',shopping:'shop'};","inventory:'office',shopping:'office',measure:'plan',settings:'home',hardware:'office'};")
rep("if(!JOB && v!=='home' && !(db && GROUP[v]==='shop')) v='home';","if(!JOB && v!=='home' && !(db && FREE.has(v))) v='home'; if(FREE.has(v)&&!db) v='home';")
rep("v==='home'||GROUP[v]==='shop'||!JOB?'':JOB.name;","v==='home'||FREE.has(v)||GROUP[v]==='office'||!JOB?'':JOB.name;")
rep("document.getElementById('homeBtn').hidden= v==='home';","document.getElementById('homeBtn').hidden= v==='home';\n  document.getElementById('askBtn').hidden=!db; document.getElementById('gearBtn').hidden=!(db&&v==='home');")
rep("document.getElementById('homeBtn').onclick=()=>location.hash='home';","document.getElementById('homeBtn').onclick=()=>location.hash='home';\ndocument.getElementById('askBtn').onclick=()=>askOpen();\ndocument.getElementById('gearBtn').onclick=()=>location.hash='settings';")
# Saw mode gets its own Ask Claude button (the top bar is covered there)
rep('<span>${esc(s.sec)}</span><button class="sawx" id="sawX" aria-label="Exit saw mode">✕</button>','<span>${esc(s.sec)}</span><span class="sawtr"><button class="sawask" id="sawAsk" aria-label="Ask Claude">'+ASK+'</button><button class="sawx" id="sawX" aria-label="Exit saw mode">✕</button></span>')
rep("$s('#sawX').onclick=sawExit;\n  $s('#sawGo')","$s('#sawX').onclick=sawExit; $s('#sawAsk').onclick=askOpen;\n  $s('#sawGo')")
rep("tabsEl.innerHTML=(tabs||[]).map(([k,t])=>`<button data-k=\"${k}\" class=\"${k===v?'on':''}\">${t}</button>`).join('');","tabsEl.innerHTML=tabsHtml(tabs,v); tabsEl.classList.toggle('tabs2',tabs===OFFTABS);")
