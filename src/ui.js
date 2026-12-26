/* ===== 12/26/2026 layout: Home = the current job. Settings behind the gear. Field measure under Plan.
   Inventory + Shopping under Office. Next-step button, stage dates, Ask Claude. ===== */
const NEXTGO=[['price','Price it'],['frames','Face frame cut list'],['frames','Cut list'],['layout','Frame layouts'],['plan','Floor plan']];
function nextBtn(){ const g=NEXTGO[stageOf(JOB)]; return g&&db?`<button class="nextgo" data-go="${g[0]}">${g[1]}<span aria-hidden="true">›</span></button>`:''; }

/* Stage dates: the app notes the day each stage is tapped (job.stageDates), so days per stage show without a timer. */
const dayN=s=>{ const m=/^(\d+)-(\d+)-(\d+)$/.exec(s||''); return m?Date.UTC(+m[1],m[2]-1,+m[3])/864e5:null; };
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
function stageDays(j){
  const sd=j.stageDates||{}, cur=stageOf(j), today=dayN(localDay());
  const got=STAGES.map((s,k)=>({s,k,d:dayN(sd[s])})).filter(x=>x.d!=null&&x.k<=cur);
  return got.filter(x=>x.k<DONE).map((x,n)=>{ const nx=got[n+1], end=nx?nx.d:(x.k===cur?today:null); if(end==null) return '';
    return x.s+' '+plural(Math.max(0,Math.round(end-x.d)),'day')+(!nx?' so far':''); }).filter(Boolean).join(' · ');
}
function doneNote(j){ const sd=j.stageDates||{}, ds=STAGES.map(s=>dayN(sd[s])).filter(x=>x!=null), end=dayN(sd.Done);
  if(end==null) return ''; const first=Math.min(...ds); return 'Done '+shDay(sd.Done)+(end>first?' · '+plural(Math.round(end-first),'day')+' from '+STAGES.find(s=>dayN(sd[s])===first):''); }

/* Field measure lives under Plan now. */
function measureView(){
  const n=JOB&&JOB.measure?(JOB.measure.rooms||[]).length:0;
  main.innerHTML=`<div class="tip">Measure a room on site: walls, doors, windows, outlets and checks, one question at a time. Start a new job for it, or add to ${JOB?esc(JOB.name):'a job'}.</div>
    <button class="sawbtn" id="msGo">${n?'Field measure — '+plural(n,'room')+' on '+esc(JOB.name):'Start a field measure'}</button>`;
  document.getElementById('msGo').onclick=openMeasure;
}

/* Settings: the things used now and then. */
const CP_DEF='https://claude.ai/project/01a1e48a-a545-722a-93d1-248bd1df09fb';
const cpLink=()=>{ const v=String(lsGet('dsf-claude-link','')||'').trim(); return /^https:\/\/claude\.ai\//.test(v)?v:CP_DEF; };
function settingsView(){
  const done=JOBS.filter(isDone), who=AUTH&&AUTH.currentUser?AUTH.currentUser.email:'';
  main.innerHTML=`<div class="setsec"><div class="banner"><span>Jobs files</span></div>
      <div class="acct"><button id="expBtn">Back up jobs</button><button id="impBtn">Import jobs file</button></div>
      <div class="acctmsg setmsg" id="acctmsg">${esc(acctNote)}</div><input type="file" id="impFile" accept=".json,application/json" hidden></div>
    <div class="setsec"><div class="banner"><span>Finished jobs</span><span>${done.length}</span></div>
      ${done.length?`<div class="donelist">${done.map(j=>`<button class="donerow" data-job="${esc(j.id)}"><b>${esc(j.name)}</b>${doneNote(j)?`<small>${esc(doneNote(j))}</small>`:''}</button>`).join('')}</div>`:'<div class="tip">None yet. Tap ✓ on a job when it\'s finished and it moves here.</div>'}</div>
    <div class="setsec"><div class="banner"><span>Ask Claude</span></div>
      <label class="edf">Where "Copy and open Claude" goes<input class="edin" id="cpIn" autocomplete="off" inputmode="url" value="${esc(cpLink())}"></label>
      <div class="tip">If it opens the wrong place, open your Cabinet Design Software project in Chrome, copy the address and paste it here.</div></div>
    <div class="setsec"><div class="banner"><span>Account</span></div><div class="tip">Signed in as ${esc(who)}</div><div class="acct"><button id="outBtn">Sign out</button></div></div>`;
  bindAcct();
  main.querySelectorAll('.donerow').forEach(b=>b.onclick=()=>{ const j=JOBS.find(x=>x.id===b.dataset.job); if(j){ openJob(j); location.hash='home'; } });
  document.getElementById('cpIn').onchange=e=>{ const v=e.target.value.trim(); if(v&&!/^https:\/\/claude\.ai\//.test(v)){ alertMsg('That needs to be a claude.ai address.'); e.target.value=cpLink(); return; } lsSet('dsf-claude-link',v); alertMsg('Saved.'); };
}

/* Ask Claude: type the question here, the app adds what you're looking at, copies it all and opens Claude. */
function askCtx(){
  const v=curView(), L=[], tabs=VIEWS[v][2], tab=tabs&&tabs.find(t=>t[0]===v);
  if(JOB&&!FREE.has(v)) L.push('Job: '+JOB.name+' ('+STAGES[stageOf(JOB)]+', '+plural(JOB.cabs.length,'cabinet')+')');
  if(!SAW) L.push('Screen: '+VIEWS[v][1]+(tab&&tab[1]!==VIEWS[v][1]?' › '+tab[1]:''));
  if(SAW&&SAW.steps[SAW.i]){ const s=SAW.steps[SAW.i]; L.push('Saw mode, '+s.sec+': '+s.big+(s.big2?' × '+s.big2:'')+(s.qty?' (× '+s.qty+')':'')+(s.sub?' — '+s.sub:'')); }
  else if(ED&&ED.c){ const c=ED.c; L.push('Editing cabinet '+c.id+' · '+c.name+' · '+frac(c.stated[0])+' W × '+frac(c.stated[1])+' H × '+frac(c.D)+' D'); }
  return L;
}
function askOpen(){
  document.getElementById('askc')?.remove();
  const ctx=askCtx(), el=document.createElement('div'); el.id='askc'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Ask Claude');
  el.innerHTML=`<div class="mtop"><b>Ask Claude</b><button class="sawx" data-x aria-label="Close">✕</button></div>
    <label class="edf">What's your question?<textarea id="askQ" rows="4" placeholder="Type it or use the mic on the keyboard"></textarea></label>
    <div class="edlab">Claude also gets</div><ul class="askctx">${ctx.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
    <div class="edrow" style="margin-top:18px"><button class="edbtn" id="askGo">Copy and open Claude</button><button class="edbtn ghost" data-x>Cancel</button></div>
    <div class="tip">In Claude, long-press the message box and tap Paste.</div>`;
  document.body.appendChild(el);
  const q=el.querySelector('#askQ'); setTimeout(()=>q.focus(),50);
  el.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>el.remove());
  el.querySelector('#askGo').onclick=()=>{
    const txt=(q.value.trim()||'(question)')+'\n\n— From the DSF app —\n'+ctx.join('\n');
    let p; try{ p=navigator.clipboard.writeText(txt); }catch(e){ p=Promise.reject(e); }
    window.open(cpLink(),'_blank','noopener'); el.remove();
    p.then(()=>alertMsg('Copied. Paste it into Claude.'),()=>alertMsg("Couldn't copy on this device."));
  };
}
