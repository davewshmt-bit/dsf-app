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
  if(!SAW) L.push('Screen: '+(v==='home'?'Home':VIEWS[v][1])+(tab&&tab[1]!==VIEWS[v][1]?' › '+tab[1]:''));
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

/* Office tabs on two rows: the job's tabs (labeled with the job), then the shop-wide lists. */
function tabsHtml(tabs,v){
  const b=([k,t])=>`<button data-k="${k}" class="${k===v?'on':''}">${t}</button>`;
  if(tabs!==OFFTABS) return (tabs||[]).map(b).join('');
  const jt=OFFTABS.filter(t=>!FREE.has(t[0])), st=OFFTABS.filter(t=>FREE.has(t[0]));
  return (JOB?`<div class="tabrow"><small>${esc(JOB.name)}</small><div class="tabbtns">${jt.map(b).join('')}</div></div>`:'')
    +`<div class="tabrow"><small>Shop (all jobs)</small><div class="tabbtns">${st.map(b).join('')}</div></div>`;
}

/* Hardware per job. Pulls/knobs: every drawer front and door, false ones included (David puts hardware on those too).
   Jed's pocket doors, appliance and open spaces get none. The customer copy is only those two counts. */
const HW_DRAWER=new Set(['drawer','trash','tray','slab','pullout','false','falseslab']);
function hwOpenings(c){
  const out=[]; if(!c.frame) return out;
  if(c.frame.rows){ (c.faces||[]).forEach(fc=>{ for(let n=0;n<(c.faceQty||1);n++) c.frame.rows.forEach((r,ri)=>r.cols.forEach((w,j)=>{ const t=fc.types&&fc.types[ri]&&fc.types[ri][j]; if(t) out.push({w,h:r.h,t}); })); }); }
  else c.frame.cols.forEach(k=>(k.types||[]).forEach((t,j)=>out.push({w:k.w,h:k.ops[j],t})));
  return out;
}
function hwCount(job){
  const n={drawers:0,doors:0,hinges:0,s21:0,s18:0,m27:0,locks:0,mlocks:0,bins:0,feet:0,tips:0};
  job.cabs.forEach(c=>{ if(c.kind==='stile'||c.kind==='endframe') return; const dep=c.boxDepth||21, hg=(w,h)=>h>48&&w>13?3:2;
    hwOpenings(c).forEach(({t,w,h})=>{
      if(HW_DRAWER.has(t)) n.drawers++;
      if(t==='door'||t==='glass'||t==='falsedoor') n.doors++;
      if(t==='pair'||t==='glasspair') n.doors+=2;
      if(t==='door'||t==='glass') n.hinges+=hg(w,h);
      if(t==='pair'||t==='glasspair') n.hinges+=2*hg(w/2,h);
      if(t==='pullout'){ n.s21++; n.locks++; }
      if(t==='drawer'||t==='trash'||t==='slab'){ if(dep===27){ n.m27++; n.mlocks++; } else { dep===18?n.s18++:n.s21++; n.locks++; } }
      if(t==='trash') n.bins++;
      if((t==='false'||t==='falseslab')&&!c.noTip&&c.frame.cols) n.tips++;
    });
    n.feet+=DSF.levelers(c);
  });
  return n;
}
const hwCustomer=(job,n)=>`${job.name}: ${plural(n.drawers,'drawer front')} and ${plural(n.doors,'door')} need pulls or knobs.`;
function hardwareView(){
  const n=hwCount(JOB), inset=((JOB.price&&JOB.price.style)||'inset')==='inset';
  const row=(t,q)=>q?`<div class="hwrow"><span>${t}</span><b class="num">${q}</b></div>`:'';
  main.innerHTML=`<div class="tip">Counted from the design. False fronts and false doors get hardware too.</div>
    <div class="hwcard"><div class="room">PULLS AND KNOBS · CUSTOMER PICKS</div>
      <div class="hwbig"><div><b class="num">${n.drawers}</b><span>Drawer fronts</span></div><div><b class="num">${n.doors}</b><span>Doors</span></div></div>
      <button class="sawbtn" id="hwCopy">Copy for the customer</button></div>
    <div class="hwcard"><div class="room">SHOP HARDWARE</div>
      ${row(inset?'Inset hinges':'Overlay hinges',n.hinges)}${row(inset?'Inset plates':'Hinge plates',n.hinges)}
      ${row('Tandem 21" slides (pair)',n.s21)}${row('Tandem 18" slides (pair)',n.s18)}${row('Tandem locking devices (pair)',n.locks)}
      ${row('Movento 27" slides (pair)',n.m27)}${row('Movento locking devices (pair)',n.mlocks)}
      ${row('Trash bins',n.bins)}${row('Smile levelers',n.feet)}${row('Toe kick clips',n.feet/2)}${row('Tip-out trays',n.tips)}
      ${n.hinges||n.s21||n.s18||n.m27||n.feet?'':'<div class="tip">None in this job.</div>'}</div>
    <div class="tip" style="margin-bottom:110px">Not counted: Jed's pocket door hardware, inserts and shelf pins.</div>`;
  document.getElementById('hwCopy').onclick=()=>shCopyText(hwCustomer(JOB,n),'Copied. Paste it into your text to the customer.');
}
