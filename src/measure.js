/* ===== Field measure (beta): sketch each room, then answer one question at a time ===== */
let MS=null, msChain=Promise.resolve();
const MS_WALL_ITEMS=[['outlet','Outlet'],['switch','Switch'],['panel','Electrical panel'],['gas','Gas line'],['water','Water / drain stub'],['duct','Duct / vent'],['beam','Beam / soffit'],['stove','Gas stove'],['wwell','Window well'],['wother','Other (on a wall)']];
const MS_FLOOR_ITEMS=[['fdrain','Floor drain'],['sump','Sump pit'],['post','Post / column'],['wheater','Water heater'],['furnace','Furnace'],['tank','Softener / tank'],['fother','Other (in the room)']];
const MS_TYPE=Object.fromEntries([...MS_WALL_ITEMS,...MS_FLOOR_ITEMS]);
const msFloor=t=>MS_FLOOR_ITEMS.some(x=>x[0]===t);
const MS_CHK=[['sq','Corners square?'],['pl','Walls plumb?'],['lv','Floor level?']];
const MS_CHO=['Good','A little off','Way off',"Didn't check"];

function msData(){ if(!JOB.measure) JOB.measure={rooms:[],notes:''}; return JOB.measure; }
function msParse(s){
  s=String(s||'').toLowerCase().replace(/"|in(ches)?\b/g,'').replace(/(\d)-(\d)/g,'$1 $2').trim(); if(!s) return NaN;
  let ft=0; const fm=s.match(/^(\d+(?:\.\d+)?)\s*(?:'|ft)\s*(.*)$/); if(fm){ ft=+fm[1]; s=fm[2].trim(); if(!s) return ft*12; }
  const v=parseIn(s); return isNaN(v)?NaN:ft*12+v;
}
const msFmt=v=>v==='skip'?'skipped':v==null||v===''?'—':typeof v==='number'?frac(v):esc(v);
const msFmtT=v=>v==='skip'?'skipped':v==null||v===''?'—':typeof v==='number'?frac(v):String(v);
let msSaveN=0, msSaveSt='';
function msSaveShow(){ const e=document.getElementById('mSaved'); if(!e) return;
  e.textContent=msSaveSt==='sync'?'Saved ✓':msSaveSt==='phone'?'Saved on phone':msSaveSt==='err'?'On phone only':''; e.className='msaved '+msSaveSt; }
function msSave(){
  const id=JOB.id, m=JSON.parse(JSON.stringify(msData())), live=JOBS.find(x=>x.id===id); if(live) live.measure=m;
  lsSet('dsf-measure-'+id, m);
  const n=++msSaveN; msSaveSt='phone'; msSaveShow();
  msChain=msChain.then(()=>db.doc('jobs/'+id).update({measure:m})).then(()=>{ if(n===msSaveN){ msSaveSt='sync'; msSaveShow(); } })
    .catch(()=>{ msSaveSt='err'; msSaveShow(); alertMsg("Couldn't reach the cloud — it's kept on this phone, will retry on the next answer."); });
}
/* top bar on every screen: title · saved status · Send · close */
function msTop(title, xLabel, send=true){
  return `<div class="mtop"><b>${title}</b><div class="mtopr"><span id="mSaved" class="msaved"></span>${send&&msData().rooms.length?'<button class="mtopbtn" id="mSendTop">Send</button>':''}<button class="sawx" id="mX" aria-label="${esc(xLabel)}">✕</button></div></div>`;
}
function msToSend(ret){ MS.ret=ret; MS.view='send'; msDraw(); }

/* ---- room sketch (reuses Draw the room) ---- */
function msSketch(ri, isNew){
  const R=isNew?null:msData().rooms[ri], name=isNew?ri:R.name;
  openSketch(name, {L:R&&R.L, onDone:L=>{
    const D=msData();
    if(isNew){ D.rooms.push({name, L, m:{walls:[],ops:{},items:[],chk:{}}}); MS.ri=D.rooms.length-1; }
    else { const old=R.L.walls.length; R.L=L; if(L.walls.length!==old) alertMsg('Wall count changed — check the wall lengths again.'); }
    msSave(); MS.view='walk'; MS.step=0; msDraw(); }});
}

/* ---- the steps for one room ---- */
function msSteps(R){
  const m=R.m, S=[], W=R.L.walls, O=R.L.openings||[];
  m.walls=m.walls||[]; m.ops=m.ops||{}; m.items=m.items||[]; m.chk=m.chk||{};
  S.push({k:'text', q:'Where is this room?', hint:'e.g. "off the north end of the big room". Leave blank for the main room.', get:()=>m.conn, set:v=>m.conn=v});
  S.push({k:'num', q:'Ceiling height', hint:'Floor to the bottom of the joists or ceiling. Lower spots (beams, ducts) come later.', get:()=>m.ceil, set:v=>m.ceil=v});
  S.push({k:'wall', q:'Which wall faces north?', hint:'Rough is fine. Helps with windows, egress and which side the yard is on.', get:()=>m.north, set:v=>m.north=v});
  const seen={window:[],door:[]};
  W.forEach((w,i)=>{
    m.walls[i]=m.walls[i]||{};
    S.push({k:'num', q:`Wall ${i+1} — full length`, hint:'Corner to corner, a little above the floor. Type 0 if it\'s an extra point in the sketch.', wall:i, get:()=>m.walls[i].len, set:v=>m.walls[i].len=v});
    O.forEach((o,j)=>{ if(o.wall!==i) return; const a=m.ops[j]=m.ops[j]||{}, nm=o.t==='window'?'Window':'Door', t=o.t==='window'?'window':'door', prev=[...seen[t]];
      const cas=()=>msCas(a)==='casing', edge=()=>cas()?'outside edge of the casing':'edge of the opening', top=()=>cas()?'top of the head casing':'top of the opening';
      S.push({k:'num', first:true, prev, q:`${nm} on wall ${i+1} — left edge`, hint:()=>`From the LEFT corner (facing the wall from inside) to the ${edge()}.`, wall:i, op:j, get:()=>a.s, set:v=>a.s=v});
      S.push({k:'num', q:`${nm} width`, hint:()=>cas()?'Outside to outside of the casing.':'Edge to edge of the opening.', wall:i, op:j, get:()=>a.w, set:v=>a.w=v});
      if(o.t==='window'){
        S.push({k:'num', q:'Window — bottom', hint:()=>cas()?'Floor to the bottom of the casing (or sill/apron).':'Floor to the bottom of the opening (sill).', wall:i, op:j, get:()=>a.sill, set:v=>a.sill=v});
        S.push({k:'num', q:'Window — top', hint:()=>`Floor to the ${top()}.`, wall:i, op:j, get:()=>a.head, set:v=>a.head=v});
      } else S.push({k:'num', q:'Door height', hint:()=>`Floor to the ${top()}.`, wall:i, op:j, get:()=>a.h, set:v=>a.h=v});
      seen[t].push(j);
    });
  });
  S.push({k:'items', q:'What else is in this room?', hint:'Outlets, drains, beams, ducts, the furnace, the panel, posts — anything that affects the layout.'});
  MS_CHK.forEach(([key,q])=>S.push({k:'choice', key, q, hint:'Rough check is fine.', get:()=>m.chk[key], set:v=>m.chk[key]=v}));
  S.push({k:'text', q:'Anything else about this room?', hint:'Moisture, cracks, what stays, ideas — whatever comes to mind.', get:()=>m.notes, set:v=>m.notes=v});
  return S;
}
const msCas=a=>a.cas||msData().opMode||'casing';
const msHint=s=>typeof s.hint==='function'?s.hint():(s.hint||'');
function msAnswered(R){ const S=msSteps(R); return [S.filter(s=>s.k!=='items'&&s.get&&s.get()!=null&&s.get()!=='').length, S.filter(s=>s.k!=='items').length]; }
function msGap(R){
  const lens=(R.m.walls||[]).map(w=>w&&typeof w.len==='number'?w.len:null);
  if(R.L.walls.length<3||lens.length<R.L.walls.length||lens.some(x=>x==null)||!wallsClosed(R.L.walls)) return null;
  try{ return solveWalls(R.L.walls, lens).gap; }catch(e){ return null; }
}

/* ---- little room drawing with the current wall lit up ---- */
function msSvg(R, hl, h, VW=300){
  const W=R.L.walls; if(!W.length) return '';
  const pts=W.flatMap(w=>[w.a,w.b]), xs=pts.map(p=>p[0]), ys=pts.map(p=>p[1]), x0=Math.min(...xs), y0=Math.min(...ys), sw=Math.max(...xs)-x0||1, sh=Math.max(...ys)-y0||1;
  const pad=VW<200?22:26, S=Math.min((VW-2*pad)/sw, (h-2*pad)/sh), P=p=>[(p[0]-x0)*S+pad+((VW-2*pad)-sw*S)/2, (p[1]-y0)*S+pad+((h-2*pad)-sh*S)/2];
  const G=drawGeom(R.L); let s='';
  W.forEach((w,i)=>{ const a=P(w.a), b=P(w.b), on=hl&&hl.wall===i; s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${on?'#e3a453':'currentColor'}" stroke-width="${on?7:4}" stroke-linecap="round" opacity="${on||!hl?1:.45}"/>`;
    const g=G[i], mid=[(a[0]+b[0])/2,(a[1]+b[1])/2], t=[g.n[0]*-14,g.n[1]*-14];
    s+=`<text x="${mid[0]+t[0]}" y="${mid[1]+t[1]+4}" text-anchor="middle" font-size="13" font-weight="800" fill="${on?'#e3a453':'currentColor'}">${i+1}</text>`;
    if(on){ const o=P(g.o); s+=`<circle cx="${o[0]}" cy="${o[1]}" r="6" fill="#e3a453"/><text x="${o[0]+g.n[0]*16}" y="${o[1]+g.n[1]*16+4}" text-anchor="middle" font-size="11" font-weight="800" fill="#e3a453">L</text>`; } });
  (R.L.openings||[]).forEach((o,j)=>{ const g=G[o.wall]; if(!g) return; const a=P(vadd(g.o,vmul(g.u,o.s))), b=P(vadd(g.o,vmul(g.u,o.s+o.w))), on=hl&&hl.op===j;
    s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${o.t==='window'?'#378ADD':'#D85A30'}" stroke-width="${on?9:6}" stroke-linecap="round"/>`; });
  (R.m.items||[]).forEach(it=>{ const g=G[it.wall]; if(!g||typeof it.s!=='number') return; const p=P(vadd(vadd(g.o,vmul(g.u,it.s)),vmul(g.n,typeof it.d==='number'?it.d:0)));
    s+=`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#5d6b3a"/>`; });
  return `<svg class="mssvg" viewBox="0 0 ${VW} ${h}" style="height:${h}px${VW<200?";width:"+VW+"px":""}">${s}</svg>`;
}

/* ---- keypad (works with the T1R too: it types into the focused box) ---- */
function msPad(){
  const k=(t,v,c='')=>`<button class="mk ${c}" data-k="${esc(v??t)}">${t}</button>`;
  return `<div class="mpad">${['1/16','1/8','3/16','1/4','5/16','3/8','7/16','1/2','9/16','5/8','11/16','3/4','13/16','7/8','15/16'].map(f=>k(f,' '+f,'mf')).join('')}</div>
    <div class="mpad mpad4">${k(7)}${k(8)}${k(9)}${k('⌫','BS','mx')}${k(4)}${k(5)}${k(6)}${k("ft '","'",'mx')}${k(1)}${k(2)}${k(3)}${k('.')}${k('Clear','CLR','mx')}${k(0)}${k('space',' ','mx')}${k('n/a','NA','mx')}</div>`;
}
function msBindPad(el, onChange){
  el.querySelectorAll('[data-k]').forEach(b=>{ b.onpointerdown=e=>e.preventDefault(); b.onclick=()=>{
    const f=(document.activeElement&&document.activeElement.classList.contains('mnum'))?document.activeElement:el.querySelector('.mnum'); if(!f) return;
    const v=b.dataset.k; if(v==='BS') f.value=f.value.slice(0,-1); else if(v==='CLR') f.value=''; else if(v==='NA') f.value='n/a'; else { if(f.value==='n/a') f.value=''; f.value=(f.value+v).replace(/^ /,'').replace(/ {2,}/g,' '); }
    f.focus(); f.dispatchEvent(new Event('input')); onChange&&onChange(f); }; });
}
function msShow(f){ const o=f.parentElement.querySelector('.mval'); if(!o) return; const v=f.value.trim(); if(!v){ o.textContent=''; return; } if(v==='n/a'){ o.textContent='Not applicable'; return; } const n=msParse(v); o.textContent=isNaN(n)?'Not a number yet':'= '+frac(n)+' · '+dec(n)+(n>=24?'  ('+ftin(n)+')':''); }
const msRead=f=>{ const v=f.value.trim(); if(v==='n/a') return 'skip'; if(!v) return null; const n=msParse(v); return isNaN(n)?undefined:r16(n); };
const msInit=v=>v==='skip'?'n/a':typeof v==='number'?frac(v).replace('"',''):'';

/* ---- screens ---- */
function openMeasure(){ if(!db){ alertMsg('Sign in first.'); return; }
  const has=JOB&&JOB.measure&&(JOB.measure.rooms||[]).length;
  MS={view:has?'list':'pick'}; const el=document.createElement('div'); el.id='ms'; document.body.appendChild(el); document.body.style.overflow='hidden'; msDraw(); }
function msClose(){ const el=document.getElementById('ms'); if(el) el.remove(); document.body.style.overflow=''; MS=null; route(true); }
function msDraw(){ const el=document.getElementById('ms'); if(!el||!MS) return; ({pick:msPick, list:msList, walk:msWalk, item:msItem, send:msSend})[MS.view](el); msSaveShow(); el.scrollTop=0; }

async function msNewJob(name){
  const id=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)+'-'+Date.now().toString(36).slice(-4);
  const job={id, name, note:'Field measure', order:Math.max(0,...JOBS.map(j=>j.order||0))+1, status:'Design', cabs:[], rooms:[],
    mm:{wood:'Maple - Select', panel:'3/8" MDF'}, price:{mult:2.7,cont:0,painted:true,style:'overlay'}, upperH:42, crownToCeiling:true, crownLF:0,
    endPanels:[], mmNotes:[], plans:[], renders:[], created:new Date().toISOString(), measure:{rooms:[],notes:''}};
  JOBS=[...JOBS,job]; openJob(job); MS.view='list'; msDraw();
  try{ await FS.doc('jobs/'+id).set(packJob(job)); }catch(e){ alertMsg("Couldn't save the job — check the Wi-Fi."); }
}
/* first screen: new job, or add to the one that's open — never assume */
function msPick(el){
  const others=JOBS.filter(j=>j.id!==JOB.id&&j.status!=='Done'&&j.measure&&(j.measure.rooms||[]).length);
  el.innerHTML=`${msTop('Field measure <small>beta</small>','Close',false)}
    <div class="mq">What are you measuring?</div>
    <div class="madd"><input id="mJobName" placeholder="New job name — e.g. Basement" maxlength="40"><button class="mgo" id="mJobGo">Start new</button></div>
    <button class="sawbtn ghostbtn" id="mUseCur">Add to ${esc(JOB.name)}</button>
    ${others.map(j=>`<button class="sawbtn ghostbtn" data-job="${esc(j.id)}">Keep going: ${esc(j.name)}</button>`).join('')}`;
  const q=s=>el.querySelector(s);
  q('#mX').onclick=msClose;
  q('#mJobGo').onclick=()=>{ const n=q('#mJobName').value.trim(); if(!n){ q('#mJobName').focus(); return; } msNewJob(n); };
  q('#mJobName').onkeydown=e=>{ if(e.key==='Enter') q('#mJobGo').click(); };
  q('#mUseCur').onclick=()=>{ MS.view='list'; msDraw(); };
  el.querySelectorAll('[data-job]').forEach(b=>b.onclick=()=>{ const j=JOBS.find(x=>x.id===b.dataset.job); if(j){ openJob(j); MS.view='list'; msDraw(); } });
}

function msList(el){
  const D=msData();
  el.innerHTML=`${msTop('Field measure <small>beta</small>','Close')}
    <div class="mjob">Measuring <b>${esc(JOB.name)}</b> <button class="mlink" id="mSwitch">Change</button></div>
    <div class="mtip">Sketch each room roughly, then answer the questions one at a time. Everything saves as you go — close any time and pick up later. Take photos as you go and attach them with the summary.</div>
    ${D.rooms.map((R,i)=>{ const [a,n]=msAnswered(R), g=msGap(R);
      return `<div class="mroom">${msSvg(R,null,96,96)}<div class="mrinfo"><h3>${esc(R.name)}</h3><div class="msub">${R.L.walls.length} walls · ${a} of ${n} answered · ${(R.m.items||[]).length} items</div>
        ${g==null?'':g<=1?'<div class="mok">✓ Walls add up</div>':`<div class="mbad">Walls are off by ${frac(g)} — recheck a length or a corner</div>`}
        <div class="mrbtns"><button class="mgo" data-walk="${i}">${a?'Keep going':'Measure'}</button><button data-redraw="${i}">Redraw</button><button data-rdel="${i}">Delete</button></div></div></div>`; }).join('')}
    <div class="madd"><input id="mRoomName" placeholder="Room name — e.g. Big room" maxlength="40"><button class="mgo" id="mAddRoom">+ Add room</button></div>
    <label class="mlab">Notes for the whole job</label><textarea id="mNotes" rows="3" placeholder="What you want down here, ideas, budget…">${esc(D.notes||'')}</textarea>
    ${D.rooms.length?'<button class="sawbtn" id="mSend">Send to Claude</button>':''}`;
  const q=s=>el.querySelector(s);
  q('#mX').onclick=msClose;
  q('#mAddRoom').onclick=()=>{ const n=q('#mRoomName').value.trim(); if(!n){ q('#mRoomName').focus(); return; } msSketch(n,true); };
  q('#mNotes').onchange=e=>{ D.notes=e.target.value; msSave(); };
  if(q('#mSend')) q('#mSend').onclick=()=>{ D.notes=q('#mNotes').value; msSave(); msToSend('list'); };
  if(q('#mSendTop')) q('#mSendTop').onclick=()=>{ D.notes=q('#mNotes').value; msSave(); msToSend('list'); };
  q('#mSwitch').onclick=()=>{ MS.view='pick'; msDraw(); };
  el.querySelectorAll('[data-walk]').forEach(b=>b.onclick=()=>{ MS.ri=+b.dataset.walk; const R=D.rooms[MS.ri], S=msSteps(R); const f=S.findIndex(s=>s.k!=='items'&&s.get&&(s.get()==null||s.get()==='')); MS.step=f<0?0:f; MS.view='walk'; msDraw(); });
  el.querySelectorAll('[data-redraw]').forEach(b=>b.onclick=()=>{ MS.ri=+b.dataset.redraw; msSketch(MS.ri,false); });
  el.querySelectorAll('[data-rdel]').forEach(b=>b.onclick=()=>{ if(!b.dataset.arm){ b.dataset.arm=1; b.textContent='Tap again'; setTimeout(()=>{ if(b.isConnected){ delete b.dataset.arm; b.textContent='Delete'; } },2500); return; } D.rooms.splice(+b.dataset.rdel,1); msSave(); msDraw(); });
}

function msWalk(el){
  const R=msData().rooms[MS.ri]; if(!R){ MS.view='list'; return msDraw(); }
  const S=msSteps(R), i=Math.max(0,Math.min(MS.step,S.length)), done=i>=S.length;
  if(done){ const g=msGap(R), [a,n]=msAnswered(R);
    el.innerHTML=`${msTop(esc(R.name),'Back')}${msSvg(R,null,200)}
      <div class="mq">Room done</div><div class="mhint">${a} of ${n} answered · ${(R.m.items||[]).length} items${g==null?'':g<=1?' · ✓ walls add up':` · walls are off by ${frac(g)} — recheck a length`}</div>
      <div class="mbar"><button id="mBack">‹ Back</button><button class="mgo" id="mRooms">Back to rooms</button></div>`;
    el.querySelector('#mX').onclick=el.querySelector('#mRooms').onclick=()=>{ MS.view='list'; msDraw(); };
    if(el.querySelector('#mSendTop')) el.querySelector('#mSendTop').onclick=()=>msToSend('walk');
    el.querySelector('#mBack').onclick=()=>{ MS.step=S.length-1; msDraw(); }; return; }
  const s=S[i];
  let body='', extra='';
  if(s.first){ const a=R.m.ops[s.op], c=msCas(a), t=R.L.openings[s.op].t, nm=t==='window'?'window':'door';
    const pj=[...s.prev].reverse().find(k=>typeof (R.m.ops[k]||{}).w==='number'), p=pj!=null?R.m.ops[pj]:null;
    extra=`<div class="mchips mcas"><button class="${c==='casing'?'on':''}" data-cas="casing">Casing</button><button class="${c==='opening'?'on':''}" data-cas="opening">Opening</button>${p?`<button class="mtopbtn" id="mSame">Same as last</button>`:''}</div>`; }
  if(s.k==='num') body=`<div class="mfield"><input class="mnum big" inputmode="none" autocomplete="off" value="${esc(msInit(s.get()))}" placeholder="inches, or 10' 3"><div class="mval"></div></div>${msPad()}`;
  else if(s.k==='text') body=`<textarea class="mtext" rows="3">${esc(s.get()||'')}</textarea>`;
  else if(s.k==='wall') body=`<div class="mchips">${R.L.walls.map((w,j)=>`<button class="${s.get()===j?'on':''}" data-wl="${j}">Wall ${j+1}</button>`).join('')}<button class="${s.get()==='skip'?'on':''}" data-wl="skip">Not sure</button></div>`;
  else if(s.k==='choice') body=`<div class="mcho">${MS_CHO.map(c=>`<button class="${s.get()===c?'on':''}" data-cho="${esc(c)}">${c}</button>`).join('')}</div><input class="mtext1" placeholder="Note (optional) — e.g. back corner out 1/2&quot;" value="${esc(R.m.chk[s.key+'N']||'')}">`;
  else if(s.k==='items') body=`<div class="mitems">${(R.m.items||[]).map((it,j)=>`<button class="mitem" data-it="${j}"><b>${esc(MS_TYPE[it.t]||it.t)}</b> <span>${msItemLine(it)}</span></button>`).join('')||'<div class="mhint">Nothing yet.</div>'}</div><button class="sawbtn" id="mAddIt">+ Add something</button>`;
  el.innerHTML=`${msTop(esc(R.name)+` <small>${esc(JOB.name)}</small>`,'Save and back to rooms')}
    <div class="sawprog"><i style="width:${Math.round(i/S.length*100)}%"></i></div><div class="mcount">Question ${i+1} of ${S.length}</div>
    ${msSvg(R,{wall:s.wall,op:s.op},s.first?100:s.k==='num'?130:170)}
    <div class="mq">${esc(s.q)}</div>${extra}<div class="mhint">${esc(msHint(s))}</div>${body}
    <div class="mbar"><button id="mBack"${i?'':' disabled'}>‹ Back</button><button id="mSkip">Skip</button><button class="mgo" id="mNext">Next ›</button></div>`;
  const q=x=>el.querySelector(x), go=d=>{ MS.step=i+d; msDraw(); };
  q('#mX').onclick=()=>{ commit(); MS.view='list'; msDraw(); };
  if(q('#mSendTop')) q('#mSendTop').onclick=()=>{ commit(); msToSend('walk'); };
  el.querySelectorAll('[data-wl]').forEach(b=>b.onclick=()=>{ s.set(b.dataset.wl==='skip'?'skip':+b.dataset.wl); msSave(); go(1); });
  el.querySelectorAll('[data-cas]').forEach(b=>b.onclick=()=>{ commit(); const a=R.m.ops[s.op]; a.cas=b.dataset.cas; msData().opMode=b.dataset.cas; msSave(); msDraw(); });
  if(q('#mSame')) q('#mSame').onclick=()=>{ const v=msRead(f); if(typeof v!=='number'){ q('.mval').textContent='Type the left edge first'; q('.mval').classList.add('err'); f.focus(); return; }
    const a=R.m.ops[s.op], pj=[...s.prev].reverse().find(k=>typeof (R.m.ops[k]||{}).w==='number'), p=R.m.ops[pj];
    a.s=v; ['w','sill','head','h','cas'].forEach(k=>{ if(p[k]!=null) a[k]=p[k]; }); a.same=true; msSave();
    let n=i+1; while(n<S.length&&S[n].op===s.op) n++; MS.step=n; msDraw(); };
  const f=q('.mnum'), chkKey=s.key;
  function commit(){
    if(s.k==='num'){ const v=msRead(f); if(v===undefined) return false; if(v!==null||s.get()!=null) s.set(v); if(s.first&&v!=null){ const o=R.m.ops[s.op]; if(!o.cas) o.cas=msCas(o); } }
    else if(s.k==='text'){ s.set(q('.mtext').value.trim()); }
    else if(s.k==='choice'){ const nt=q('.mtext1').value.trim(); R.m.chk[chkKey+'N']=nt||undefined; }
    msSave(); return true; }
  if(f){ msBindPad(el, msShow); msShow(f); f.oninput=()=>msShow(f); f.onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); q('#mNext').click(); } }; setTimeout(()=>f.focus(),50); }
  el.querySelectorAll('[data-cho]').forEach(b=>b.onclick=()=>{ s.set(b.dataset.cho); commit(); go(1); });
  el.querySelectorAll('[data-it]').forEach(b=>b.onclick=()=>{ MS.itm={...R.m.items[+b.dataset.it], idx:+b.dataset.it}; MS.view='item'; msDraw(); });
  if(q('#mAddIt')) q('#mAddIt').onclick=()=>{ MS.itm={t:null, wall:(R.m.items.at(-1)||{}).wall??0}; MS.view='item'; msDraw(); };
  q('#mBack').onclick=()=>{ commit(); go(-1); };
  q('#mSkip').onclick=()=>{ if(s.k!=='items'&&s.set&&(s.get()==null||s.get()==='')) s.set('skip'); msSave(); go(1); };
  q('#mNext').onclick=()=>{ if(commit()===false){ q('.mval').textContent='Type a number like 96, 96 1/2 or 8\' 0'; q('.mval').classList.add('err'); return; } go(1); };
}
function msItemLine(it){
  const p=[]; p.push(msFloor(it.t)?`near wall ${it.wall+1}`:`wall ${it.wall+1}`);
  if(it.s!=null) p.push(msFmtT(it.s)+' from left corner'); if(msFloor(it.t)&&it.d!=null) p.push(msFmtT(it.d)+' out from wall');
  if(it.h!=null) p.push((it.t==='beam'||it.t==='duct'?'bottom ':'')+msFmtT(it.h)+' high'); if(it.w!=null) p.push(msFmtT(it.w)+' wide');
  if(it.note) p.push(it.note); return esc(p.join(' · '));
}

function msItem(el){
  const R=msData().rooms[MS.ri], it=MS.itm, fl=it.t&&msFloor(it.t);
  const chips=(list)=>list.map(([k,t])=>`<button class="${it.t===k?'on':''}" data-t="${k}">${t}</button>`).join('');
  const fld=(key,lab,hint)=>`<label class="mlab">${lab}</label><div class="mfield"><input class="mnum" data-f="${key}" inputmode="none" autocomplete="off" value="${esc(msInit(it[key]))}" placeholder="${esc(hint)}"><div class="mval"></div></div>`;
  el.innerHTML=`${msTop(`${it.idx!=null?'Edit':'Add'} — ${esc(R.name)}`,'Cancel',false)}
    <label class="mlab">What is it?</label><div class="mchips">${chips(MS_WALL_ITEMS)}</div><div class="mchips">${chips(MS_FLOOR_ITEMS)}</div>
    ${it.t?`${msSvg(R,{wall:it.wall},120)}<label class="mlab">${fl?'Nearest wall':'Which wall?'}</label><div class="mchips">${R.L.walls.map((w,i)=>`<button class="${it.wall===i?'on':''}" data-w="${i}">Wall ${i+1}</button>`).join('')}</div>
      ${fld('s','From the LEFT corner','along the wall, to its center')}
      ${fl?fld('d','Out from that wall','to its center'):fld('h',it.t==='beam'||it.t==='duct'?'Height to its bottom':'Height off the floor','optional')}
      ${fld('w',it.t==='beam'||it.t==='duct'?'Width / depth':'Width or size','optional')}
      <label class="mlab">Note</label><input class="mtext1" id="mItNote" value="${esc(it.note||'')}" placeholder="optional — e.g. runs the whole room, 240V">
      <div class="mdock">${msPad()}
      <div class="mbar">${it.idx!=null?'<button id="mItDel">Delete</button>':''}<button class="mgo" id="mItSave">Save</button><button class="mgo" id="mItMore">Save + another</button></div></div>`:'<div class="mhint">Pick what it is first.</div>'}`;
  const q=x=>el.querySelector(x), back=()=>{ MS.view='walk'; MS.itm=null; msDraw(); };
  const grab=()=>{ el.querySelectorAll('[data-f]').forEach(f=>{ const v=msRead(f); it[f.dataset.f]=v===undefined||v===null?undefined:v; }); if(q('#mItNote')) it.note=q('#mItNote').value.trim()||undefined; };
  q('#mX').onclick=back;
  el.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{ grab(); it.t=b.dataset.t; msDraw(); });
  el.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{ grab(); it.wall=+b.dataset.w; msDraw(); });
  el.querySelectorAll('.mnum,.mtext1').forEach(f=>{ if(f.classList.contains('mnum')){ msShow(f); f.oninput=()=>msShow(f); } f.addEventListener('focus',()=>setTimeout(()=>f.scrollIntoView({block:'center',behavior:'smooth'}),60)); });
  if(q('.mpad')) msBindPad(el, msShow);
  const save=more=>{ grab(); const bad=[...el.querySelectorAll('[data-f]')].find(f=>msRead(f)===undefined); if(bad){ bad.focus(); bad.parentElement.querySelector('.mval').textContent='Not a number'; return; }
    const {idx,...clean}=it; Object.keys(clean).forEach(k=>clean[k]===undefined&&delete clean[k]);
    if(idx!=null) R.m.items[idx]=clean; else R.m.items.push(clean); msSave();
    if(more){ MS.itm={t:null, wall:it.wall}; msDraw(); alertMsg((MS_TYPE[clean.t]||'Item')+' saved'); } else back(); };
  if(q('#mItSave')) q('#mItSave').onclick=()=>save(false);
  if(q('#mItMore')) q('#mItMore').onclick=()=>save(true);
  if(q('#mItDel')) q('#mItDel').onclick=e=>{ const b=e.currentTarget; if(!b.dataset.arm){ b.dataset.arm=1; b.textContent='Tap again'; return; } R.m.items.splice(it.idx,1); msSave(); back(); };
  const first=q('[data-f="s"]'); if(first&&it.s==null) setTimeout(()=>first.focus(),50);
}

function msText(){
  const D=msData(), L=[], d=new Date().toLocaleDateString();
  L.push(`DSF FIELD MEASURE — ${JOB.name} — ${d}`, `Walls are numbered in the order I sketched them. "Left corner" = the left end of a wall as you face it from inside the room. Sketch points are rough (feet); the typed numbers are real (inches).`, '');
  const num=v=>typeof v==='number';
  D.rooms.forEach(R=>{ const m=R.m||{}, G=drawGeom(R.L), g=msGap(R), W=m.walls||[];
    L.push(`== ${R.name} ==`); if(m.conn&&m.conn!=='skip') L.push(`Where: ${m.conn}`); L.push(`Ceiling: ${msFmtT(m.ceil)}`);
    if(num(m.north)) L.push(`North: wall ${m.north+1}`);
    R.L.walls.forEach((w,i)=>{ const o=G[i].o, e=vadd(o,vmul(G[i].u,w.len)), ft=p=>`(${Math.round(p[0]/12*2)/2}, ${Math.round(p[1]/12*2)/2})`, len=(W[i]||{}).len;
      L.push(`Wall ${i+1}: ${msFmtT(len)}${len===0?' (extra point in the sketch — no wall here)':''} — sketch ${ft(o)} → ${ft(e)}`); });
    const allIn=R.L.walls.every((w,i)=>num((W[i]||{}).len));
    if(g!=null) L.push(g<=1?'Check: walls add up.':`Check: walls are off by ${frac(g)} when you go around the room.`);
    else if(allIn) L.push("Check: couldn't run — a corner in the sketch doesn't meet up.");
    const ops=(R.L.openings||[]).map((o,j)=>({o,a:(m.ops||{})[j]||{}})).sort((x,y)=>x.o.wall-y.o.wall||((num(x.a.s)?x.a.s:1e9)-(num(y.a.s)?y.a.s:1e9)));
    ops.forEach(({o,a})=>{ const win=o.t==='window', p=[];
      p.push(num(a.s)?`left edge ${frac(a.s)} from left corner`:'left edge not measured');
      if(num(a.w)) p.push(`${frac(a.w)} wide`);
      if(win){ if(num(a.sill)) p.push(`bottom ${frac(a.sill)}`); if(num(a.head)) p.push(`top ${frac(a.head)}`); }
      else if(num(a.h)) p.push(`${frac(a.h)} tall`);
      if(!num(a.w)&&!num(a.sill)&&!num(a.head)&&!num(a.h)) p.push('size not measured');
      L.push(`${win?'Window':'Door'} on wall ${o.wall+1} (${msCas(a)==='casing'?'outside of casing':'opening'}${a.same?', same size as the last one':''}): ${p.join(', ')}`); });
    (m.items||[]).forEach(it=>L.push(`${MS_TYPE[it.t]||it.t}: ${msItemLine(it).replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>')}`));
    MS_CHK.forEach(([k,q])=>{ const v=(m.chk||{})[k], n=(m.chk||{})[k+'N']; if((v&&v!=='skip')||n) L.push(`${q} ${v&&v!=='skip'?v:'—'}${n?' — '+n:''}`); });
    const left=MS_CHK.filter(([k])=>{ const v=(m.chk||{})[k]; return !v||v==='skip'; }); if(left.length) L.push(`Not checked: ${left.map(x=>x[1].replace('?','').toLowerCase()).join(', ')}`);
    if(m.notes) L.push(`Notes: ${m.notes}`); L.push(''); });
  if(D.notes) L.push(`JOB NOTES: ${D.notes}`, '');
  L.push('Photos attached separately.');
  return L.join('\n');
}
function msSend(el){
  const t=msText();
  el.innerHTML=`${msTop('Send to Claude','Back',false)}
    <div class="mtip"><b>1.</b> Tap Copy &nbsp; <b>2.</b> Paste it in your Claude chat &nbsp; <b>3.</b> Tap + and attach your photos before you send.</div>
    <button class="sawbtn" id="mCopy">Copy</button><div id="mAfter"></div><textarea class="msend" readonly>${esc(t)}</textarea>`;
  el.querySelector('#mX').onclick=()=>{ MS.view=MS.ret||'list'; MS.ret=null; msDraw(); };
  const done=b=>{ b.textContent='Copied ✓'; el.querySelector('#mAfter').innerHTML='<div class="mphoto">Now paste it in Claude — and attach your photos. Check they show up before you hit send.</div>'; };
  el.querySelector('#mCopy').onclick=async e=>{ const b=e.currentTarget; try{ await navigator.clipboard.writeText(t); done(b); }catch(_){ const ta=el.querySelector('.msend'); ta.removeAttribute('readonly'); ta.select(); document.execCommand('copy'); ta.setAttribute('readonly',''); done(b); } };
}
