/* ===== Cabinet editor (base + upper): layout presets, width, shelves, name, undo ===== */
const TN={door:'door',pair:'pair',drawer:'drawer',false:'false front',trash:'trash',tray:'tray',glass:'glass door',glasspair:'glass pair',pocket:'pocket doors',appl:'appliance',open:'open',slab:'slab drawer',falseslab:'false slab',falsedoor:'false door',pullout:'pull-out'};
const PRESETS={
  base:[['Drawer over door',['drawer','door'],[5,'r']],['Drawer over pair',['drawer','pair'],[5,'r']],['2 drawers',['drawer','drawer'],['r','r']],
        ['3 drawers',['drawer','drawer','drawer'],[5,'r','r']],['4 drawers',['drawer','drawer','drawer','drawer'],[5,'r','r','r']],
        ['Door',['door'],['r']],['Pair of doors',['pair'],['r']],['Pull-out',['pullout'],['r']],['Trash pull-out',['trash'],['r']],['Sink (false front + pair)',['false','pair'],[5,'r']]],
  upper:[['Door',['door'],['r']],['Pair of doors',['pair'],['r']],['Glass door',['glass'],['r']],['Glass pair',['glasspair'],['r']]]
};
const canEdit=c=>c.frame&&c.frame.cols&&(c.kind==='base'||c.kind==='upper');
const f16=x=>Math.floor(x*16+1e-6)/16;
function parseIn(s){ s=String(s).trim().replace(/"/g,''); const m=s.match(/^(\d+(?:\.\d+)?)(?:[\s-]+(\d+)\/(\d+))?$|^(\d+)\/(\d+)$/); if(!m) return NaN;
  if(m[4]) return +m[4]/+m[5]; return +m[1]+(m[2]?+m[2]/+m[3]:0); }
function splitOps(c,k,spec){
  const f=c.frame, H=c.stated[1], A=H-f.tr-f.br-(spec.length-1)*I;
  // 3-1/4" kick: the bottom opening takes the extra 3/4", so upper rails still line up across the run
  const fixed=spec.filter(x=>x!=='r').reduce((s,x)=>s+x,0), n=spec.filter(x=>x==='r').length, each=f16((A-fixed-(c.kind==='base'&&c.kick===S.KICK?0.75:0))/n);
  let left=A-fixed-each*(n-1), seen=0;
  return spec.map(x=>x!=='r'?x:(++seen===n?r16(left):each));
}
function layoutName(k){ const key=JSON.stringify(k.types||[]); for(const list of Object.values(PRESETS)) for(const p of list) if(JSON.stringify(p[1])===key) return p[0]; return (k.types||[]).map(t=>TN[t]||t).join(' + '); }
function frontSvg(c){
  const f=c.frame, W=c.stated[0], H=c.stated[1], s=Math.min(260/W,200/H), w=W*s, h=H*s; let x=f.ls, g='';
  f.cols.forEach((k,ci)=>{ let y=k.open?0:f.tr; const rails=k.rails||Array(k.ops.length-1).fill(I);
    k.ops.forEach((o,j)=>{ const t=k.types[j];
      g+=`<rect x="${x*s}" y="${y*s}" width="${k.w*s}" height="${o*s}" class="edop" rx="2"/>`;
      if(o*s>14) g+=`<text x="${(x+k.w/2)*s}" y="${(y+o/2)*s+4}" text-anchor="middle" class="edt">${esc(TN[t]||t)}</text>`;
      if(t==='pair'||t==='glasspair') g+=`<line x1="${(x+k.w/2)*s}" y1="${y*s}" x2="${(x+k.w/2)*s}" y2="${(y+o)*s}" class="edl"/>`;
      y+=o+(rails[j]||0); });
    x+=k.w+((f.muls||[])[ci]||0); });
  return `<svg viewBox="-4 -4 ${w+8} ${h+8}" width="${w+8}" class="edsvg"><rect x="0" y="0" width="${w}" height="${h}" class="edfr" rx="3"/>${g}</svg>`;
}
let ED=null;
function openEditor(id){
  const c=JOB.cabs.find(x=>x.id===id); if(!c||!canEdit(c)) return;
  ED={id, sec:0, c:JSON.parse(JSON.stringify(c)), msg:''}; edView();; window.scrollTo(0,0);
}
function edView(){
  const c=ED.c, k=c.frame.cols[ED.sec], presets=PRESETS[c.kind]||[], cur=JSON.stringify(k.types);
  const fits=p=>{ const ops=splitOps(c,k,p[2]); return ops.every(o=>o>=3); };
  document.getElementById('tabs').hidden=true;
  main.innerHTML=`<div class="cab ed"><div class="room">EDIT CABINET · ${esc(JOB.name)}</div><h3>${esc(c.id)}</h3>
    <label class="edf">Name<input id="edName" value="${esc(c.name)}"></label>
    <label class="edf">Width (inches)<input id="edW" inputmode="decimal" value="${esc(frac(c.stated[0]))}"></label>
    ${c.frame.cols.length>1?`<div class="edlab">Section to change${c.frame.cols.length>1?' (width changes go here too)':''}</div><div class="edchips">${c.frame.cols.map((s,i)=>`<button class="edchip${i===ED.sec?' on':''}" data-sec="${i}">${i+1} · ${esc(frac(s.w))}</button>`).join('')}</div>`:''}
    <div class="edlab">Layout</div><div class="edchips">${presets.map((p,i)=>`<button class="edchip${JSON.stringify(p[1])===cur?' on':''}" data-p="${i}" ${fits(p)?'':'disabled'}>${esc(p[0])}</button>`).join('')}</div>
    ${(JOB.layouts||{})[c.room]?(()=>{ const lay=JOB.layouts[c.room]; return `<div class="edlab">Wall</div><div class="edchips">${lay.walls.map((w,i)=>`<button class="edchip${c.wall===i?' on':''}" data-ewall="${i}">${esc(w.name)}</button>`).join('')}</div>
      <label class="edf">From the left end of the wall (inches)<input id="edAt" inputmode="decimal" value="${c.at!=null?esc(frac(c.at)):''}"></label>`; })():''}
    <div class="edlab">Shelves</div><span class="step"><button id="shM">−</button><b class="num">${c.shelves||0}</b><button id="shP">+</button></span>
    <div class="lay">${frontSvg(c)}<div class="tip">${c.frame.cols.map((s,i)=>`${c.frame.cols.length>1?'Section '+(i+1)+': ':''}${esc(frac(s.w))} wide · ${s.ops.map((o,j)=>frac(o)+' '+(TN[s.types[j]]||'')).join(' · ')}`).join('<br>')}</div></div>
    <div class="acctmsg" id="edMsg" style="margin-bottom:8px">${esc(ED.msg)}</div>
    <div class="edrow" style="margin-bottom:110px"><button class="edbtn" id="edSave">Save</button><button class="edbtn ghost" id="edCancel">Cancel</button></div></div>`;
  const $e=i=>document.getElementById(i);
  $e('edName').oninput=e=>{ c.name=e.target.value; };
  $e('edW').onchange=e=>{ const v=parseIn(e.target.value); if(!(v>0)){ ED.msg='Type a width like 13 or 16-1/2.'; return edView(); }
    const d=v-c.stated[0], nk=c.frame.cols[ED.sec].w+d; if(nk<3){ ED.msg='Too narrow for that section.'; return edView(); }
    c.frame.cols[ED.sec].w=r16(nk); c.stated[0]=r16(v); ED.msg=''; edView(); };
  main.querySelectorAll('[data-sec]').forEach(b=>b.onclick=()=>{ ED.sec=+b.dataset.sec; edView(); });
  main.querySelectorAll('[data-ewall]').forEach(b=>b.onclick=()=>{ c.wall=+b.dataset.ewall; c.at=placeNext(c.room,c.wall,c.kind,c.stated[0],c.id).at; edView(); });
  if($e('edAt')) $e('edAt').onchange=e=>{ const v=parseIn(e.target.value); if(v>=0){ c.at=r16(v); if(c.wall==null) c.wall=0; } edView(); };
  main.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{ const p=presets[+b.dataset.p], s=c.frame.cols[ED.sec];
    s.types=p[1].slice(); delete s.open; delete s.rails; delete s.names; delete s.boxH; s.ops=splitOps(c,s,p[2]);
    if(c.kind==='base'&&p[1].every(t=>t==='drawer'||t==='pullout'||t==='trash')&&c.frame.cols.every(x=>x.types.every(t=>t!=='door'&&t!=='pair'))) c.shelves=0;
    ED.msg=''; edView(); });
  $e('shM').onclick=()=>{ c.shelves=Math.max(0,(c.shelves||0)-1); edView(); };
  $e('shP').onclick=()=>{ c.shelves=Math.min(6,(c.shelves||0)+1); edView(); };
  $e('edCancel').onclick=()=>{ ED=null; route(); };
  $e('edSave').onclick=async()=>{
    const old=JOB.cabs.find(x=>x.id===ED.id), cabs=JOB.cabs.map(x=>x.id===ED.id?c:x);
    const history=[{at:new Date().toISOString(), id:ED.id, cab:old}, ...(JOB.history||[])].slice(0,20);
    JOB.cabs=cabs; JOB.history=history; const id=ED.id; ED=null; route();
    try{ await db.doc('jobs/'+JOB.id).update({cabs, history}); }catch(e){ alertMsg("Couldn't save — check the Wi-Fi and try again."); }
    flashCab(id,'Saved');
  };
}
function alertMsg(t){ const m=document.createElement('div'); m.className='toast'; m.textContent=t; document.body.appendChild(m); setTimeout(()=>m.remove(),3500); }
function flashCab(id,t){ alertMsg(id+' · '+t); }
const hid=h=>h.id||(h.cab&&h.cab.id);
async function saveCabs(cabs, entry, msg){
  const history=[{at:new Date().toISOString(), ...entry}, ...(JOB.history||[])].slice(0,20);
  JOB.cabs=cabs; JOB.history=history; route();
  try{ await db.doc('jobs/'+JOB.id).update({cabs, history}); if(msg) alertMsg(msg); }catch(e){ alertMsg("Couldn't save — check the Wi-Fi and try again."); }
}
async function undoCab(id){
  const i=(JOB.history||[]).findIndex(h=>hid(h)===id); if(i<0) return;
  const h=JOB.history[i]; let cabs=JOB.cabs.slice(); const at=cabs.findIndex(x=>x.id===id);
  if(!h.cab) cabs=cabs.filter(x=>x.id!==id);
  else if(at>=0) cabs[at]=h.cab;
  else cabs.splice(Math.min(h.idx??cabs.length,cabs.length),0,h.cab);
  const history=JOB.history.filter((_,j)=>j!==i);
  JOB.cabs=cabs; JOB.history=history; route();
  try{ await db.doc('jobs/'+JOB.id).update({cabs, history}); alertMsg(id+' · change undone'); }catch(e){ alertMsg("Couldn't undo — check the Wi-Fi."); }
}
function deleteCab(id,btn){
  if(!btn.dataset.arm){ btn.dataset.arm=1; btn.textContent='Tap again to delete'; btn.classList.add('arm'); setTimeout(()=>{ if(btn.isConnected){ delete btn.dataset.arm; btn.textContent='Delete'; btn.classList.remove('arm'); } },3000); return; }
  const idx=JOB.cabs.findIndex(x=>x.id===id); if(idx<0) return;
  saveCabs(JOB.cabs.filter(x=>x.id!==id), {id, cab:JOB.cabs[idx], idx}, id+' deleted');
}
/* ---- Add a cabinet (base or upper) from DSF Standard defaults ---- */
const STILES=[['std','1-1/2"',1.5],['scribe','Scribe',null],['corner','Corner 3"',3],['filler','Filler 2"',2]];
let AD=null;
function nextId(){ const n=JOB.cabs.map(c=>+(String(c.id).match(/^#(\d+)$/)||[])[1]).filter(x=>x); return '#'+((n.length?Math.max(...n):0)+1); }
function upperDefaults(){ const u=JOB.cabs.filter(c=>c.kind==='upper'&&c.frame&&c.frame.cols); const cnt={};
  u.forEach(c=>{ cnt[c.stated[1]]=(cnt[c.stated[1]]||0)+1; }); const H=+(Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0]||[30])[0];
  const like=u.find(c=>c.stated[1]===H);
  if(!u.length) return {H:JOB.upperH||30, crown:JOB.crownToCeiling??true};
  return {H, crown:like?!!like.crownToCeiling:true}; }
function buildCab(){
  const a=AD, W=a.w, scribeW=(JOB.price&&JOB.price.style)==='overlay'?2:1.75, sw=k=>k==='scribe'?scribeW:STILES.find(s=>s[0]===k)[2];
  const ls=sw(a.ls), rs=sw(a.rs), n=W>36?Math.ceil(W/36):1, muls=Array(n-1).fill(I), open=W-ls-rs-sum(muls);
  const each=Math.floor(open/n*8)/8, cols=Array.from({length:n},(_,i)=>({w:i<n-1?each:r16(open-each*(n-1))}));
  const up=a.kind==='upper', ud=upperDefaults(), H=up?ud.H:S.BASE_H;
  const c={id:a.id, kind:a.kind, ...(JOB.ffSpecies?{ffSpecies:JOB.ffSpecies}:{}), name:a.name||(up?'Upper':'Base'), room:a.room||'Kitchen', D:up?12:24, ...(up?{}:{kick:S.KICK}), stated:[W,H], shelves:0,
    frame:{ls, rs, tr:up?2.5:I, br:I, cols}};
  if(muls.length) c.frame.muls=muls;
  if(up) c.crownToCeiling=ud.crown;
  const sc=[a.ls==='scribe'?'ls':null,a.rs==='scribe'?'rs':null].filter(Boolean); if(sc.length) c.frame.scribe=sc.length===2?'both':sc[0];
  if(a.ls==='corner') c.frame.lsNote='3" corner stile'; if(a.rs==='corner') c.frame.rsNote='3" corner stile';
  if(a.ls==='filler') c.frame.lsNote='2" filler'; if(a.rs==='filler') c.frame.rsNote='2" filler';
  const p=(PRESETS[a.kind]||[])[a.p]||PRESETS[a.kind][0];
  c.frame.cols.forEach(k=>{ k.types=p[1].slice(); k.ops=splitOps(c,k,p[2]); });
  const doors=c.frame.cols.some(k=>k.types.some(t=>/door|pair|glass/.test(t)));
  c.shelves= up ? (H<=30?2:3) : (doors?1:0);
  return c;
}
function addView(){
  const a=AD, rooms=[...new Set([...(JOB.rooms||[]),...JOB.cabs.map(c=>c.room)].filter(Boolean))], presets=PRESETS[a.kind];
  let c=null, err=''; if(a.w>0){ try{ c=buildCab(); if(c.frame.cols.some(k=>k.w<3)) err='Too narrow for those stiles.'; else if(c.frame.cols.some(k=>k.ops.some(o=>o<3))) err='That layout doesn\'t fit.'; }catch(e){ err='Check the width.'; } }
  const lay=(JOB.layouts||{})[a.room]; let fit='';
  if(lay){ if(a.wall==null||a.wall>=lay.walls.length) a.wall=0;
    if(c&&!err){ const pn=placeNext(a.room,a.wall,a.kind,a.w); c.wall=a.wall; c.at=pn.at;
      const wn=lay.walls[a.wall].name.toLowerCase(), fromC=(lay.shape==='L'||lay.shape==='U')&&a.wall===0;
      fit = pn.over>1e-6 ? `Doesn't fit on the ${wn} — ${frac(pn.over)} too long for the space left.` : `Goes on the ${wn} at ${frac(pn.at)} from the left${fromC?' (filling out from the corner)':''} · ${frac(pn.left)} of open wall left${fromC?' before it':' after it'}.`; } }
  const n=c?c.frame.cols.length:1, odd=c&&c.frame.cols.some(k=>k.types.some(t=>t==='pair'||t==='glasspair')&&Math.abs(((k.w-0.25)/2*16)%1)>1e-6);
  document.getElementById('tabs').hidden=true;
  main.innerHTML=`<div class="cab ed"><div class="room">ADD CABINET · ${esc(JOB.name)}</div><h3>${esc(a.id)}</h3>
    <div class="edlab">Type</div><div class="edchips">${[['base','Base'],['upper','Upper']].map(([k,t])=>`<button class="edchip${a.kind===k?' on':''}" data-kind="${k}">${t}</button>`).join('')}</div>
    <label class="edf">Width (inches)<input id="adW" inputmode="decimal" placeholder="e.g. 18 or 16-1/2" value="${a.w?esc(frac(a.w)):''}"></label>
    <div class="edlab">Layout${n>1?' (each of the '+n+' sections — change one later with Edit)':''}</div><div class="edchips">${presets.map((p,i)=>`<button class="edchip${a.p===i?' on':''}" data-p="${i}">${esc(p[0])}</button>`).join('')}</div>
    <div class="edlab">Left stile</div><div class="edchips">${STILES.map(s=>`<button class="edchip${a.ls===s[0]?' on':''}" data-ls="${s[0]}">${s[1]}</button>`).join('')}</div>
    <div class="edlab">Right stile</div><div class="edchips">${STILES.map(s=>`<button class="edchip${a.rs===s[0]?' on':''}" data-rs="${s[0]}">${s[1]}</button>`).join('')}</div>
    <div class="edlab">Room</div><div class="edchips">${rooms.map(r=>`<button class="edchip${a.room===r?' on':''}" data-room="${esc(r)}">${esc(r)}</button>`).join('')}</div>
    ${lay?`<div class="edlab">Wall</div><div class="edchips">${lay.walls.map((w,i)=>`<button class="edchip${a.wall===i?' on':''}" data-wall="${i}">${esc(w.name)}</button>`).join('')}</div>${fit?`<div class="tip" style="margin-top:6px">${esc(fit)}</div>`:''}`:''}
    <label class="edf">Name<input id="adName" placeholder="${a.kind==='upper'?'e.g. Upper left of window':'e.g. Spice pull-out'}" value="${esc(a.name||'')}"></label>
    ${c&&!err?`<div class="lay">${frontSvg(c)}<div class="tip">${frac(c.stated[0])} × ${frac(c.stated[1])} × ${frac(c.D)} deep${n>1?' · '+n+' sections, mullion between':''} · ${c.shelves} shelf${c.shelves===1?'':'s'}${c.kind==='upper'?' · height matches the job\'s uppers':''}<br>${c.frame.cols.map(k=>frac(k.w)+' wide: '+k.ops.map((o,j)=>frac(o)+' '+TN[k.types[j]]).join(' · ')).join('<br>')}</div></div>`:''}
    <div class="acctmsg" style="margin-bottom:8px">${esc(err|| (odd?'Heads up: the pair of doors won\'t land on 1/16" — nudge the width 1/16".':'') || (a.w?'':'Type a width to see it.'))}</div>
    <div class="edrow" style="margin-bottom:110px"><button class="edbtn" id="adSave" ${c&&!err?'':'disabled'}>Add ${esc(a.id)}</button><button class="edbtn ghost" id="adCancel">Cancel</button></div></div>`;
  const q=i=>document.getElementById(i);
  main.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{ a.kind=b.dataset.kind; a.p=0; addView(); });
  main.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{ a.p=+b.dataset.p; addView(); });
  main.querySelectorAll('[data-ls]').forEach(b=>b.onclick=()=>{ a.ls=b.dataset.ls; addView(); });
  main.querySelectorAll('[data-rs]').forEach(b=>b.onclick=()=>{ a.rs=b.dataset.rs; addView(); });
  main.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>{ a.room=b.dataset.room; a.wall=null; addView(); });
  main.querySelectorAll('[data-wall]').forEach(b=>b.onclick=()=>{ a.wall=+b.dataset.wall; addView(); });
  q('adW').onchange=e=>{ const v=parseIn(e.target.value); a.w=v>0?r16(v):0; addView(); };
  q('adName').oninput=e=>{ a.name=e.target.value; };
  q('adCancel').onclick=()=>{ AD=null; route(); };
  q('adSave').onclick=()=>{ const nc=buildCab(); if(lay){ nc.wall=a.wall; nc.at=placeNext(a.room,a.wall,a.kind,a.w).at; lsSet('dsf-wall-'+JOB.id+'-'+a.room,a.wall); } AD=null; saveCabs([...JOB.cabs, nc], {id:nc.id, cab:null}, nc.id+' added — it\'s at the bottom of the list'); };
}
function openAdd(){ const rooms=[...new Set([...(JOB.rooms||[]),...JOB.cabs.map(c=>c.room)].filter(Boolean))];
  const rm=rooms[0]||'Kitchen'; AD={id:nextId(), kind:'base', w:0, p:0, ls:'std', rs:'std', room:rm, name:'', wall:lsGet('dsf-wall-'+JOB.id+'-'+rm,0)}; addView(); window.scrollTo(0,0); }
/* ===== Job status on Home ===== */
const STAGES=['Design','Ordered','Cutting','Building','Install','Done'];
const DONE=STAGES.length-1, isDone=j=>stageOf(j)===DONE;
function stageOf(j){ const s=String(j.status||'').toLowerCase(); const i=STAGES.findIndex(x=>x.toLowerCase()===s); return i<0?0:i; }
function nextLine(){
  const i=stageOf(JOB), pr=progress(), left=([,d,n])=>n-d;
  if(i===0) return 'Next: finish the design, price it, send the quote.';
  if(i===1) return 'Next: Mid Michigan is ordered — rip frame stock and start cutting.';
  if(i===2){ const a=left(pr[0]), b=left(pr[2]); return a||b ? `Next: ${a} frame part${a===1?'':'s'} and ${b} box part${b===1?'':'s'} left to cut.` : 'Everything is cut — move it to Building.'; }
  if(i===3){ const a=left(pr[1]); return a ? `Next: ${a} frame${a===1?'':'s'} left to build, then boxes and finish.` : 'Frames are built — boxes, finish, then install.'; }
  if(i===4) return 'Install — levelers, level, kicks, then crown. Check Install notes.';
  return 'Finished — filed under Finished jobs. Tap another stage to reopen it.';
}
function stageBar(){
  const i=stageOf(JOB);
  return `<div class="stages">${STAGES.map((s,k)=>`<button class="stg${k<i?' past':''}${k===i?' on':''}${k===DONE?' stdone':''}" data-stage="${k}"${db?'':' disabled'} aria-label="${s}">${k===DONE?'✓':s}</button>`).join('')}</div><div class="nextl">${esc(nextLine())}</div>`;
}
function bindStages(){
  main.querySelectorAll('[data-stage]').forEach(b=>b.onclick=async()=>{ const s=STAGES[+b.dataset.stage]; if(JOB.status===s) return;
    JOB.status=s; const live=JOBS.find(x=>x.id===JOB.id); if(live) live.status=s;
    const nm=JOB.name, nxt=s===STAGES[DONE]&&JOBS.find(x=>!isDone(x)&&x.id!==JOB.id);
    if(nxt){ openJob(nxt); alertMsg(nm+' is finished — it\'s under Finished jobs at the bottom of Home.'); }
    home(); try{ await db.doc('jobs/'+(live?live.id:JOB.id)).update({status:s}); }catch(e){ alertMsg("Couldn't save the status — check the Wi-Fi."); } });
}

/* ===== Job chips: active jobs only; finished jobs live at the bottom of Home ===== */
let SHOWDONE=false;
const chipOf=j=>`<button class="jobchip${j.id===JOB.id?' on':''}" data-job="${esc(j.id)}">${esc(j.name)}<small class="chipst">${STAGES[stageOf(j)]}</small></button>`;
function jobChips(){
  const act=JOBS.filter(j=>!isDone(j)||j.id===JOB.id);
  return act.length>1?`<div class="jobs">${act.map(chipOf).join('')}</div>`:'';
}
function doneBlock(){
  const done=JOBS.filter(j=>isDone(j)&&j.id!==JOB.id); if(!done.length) return '';
  return `<button class="donetog" id="doneTog">${SHOWDONE?'▾':'▸'} Finished jobs (${done.length})</button>`+(SHOWDONE?`<div class="donelist">${done.map(j=>`<button class="donerow" data-job="${esc(j.id)}">${esc(j.name)}</button>`).join('')}</div>`:'');
}
function bindChips(){
  const t=document.getElementById('doneTog'); if(t) t.onclick=()=>{ SHOWDONE=!SHOWDONE; home(); setTimeout(()=>window.scrollTo(0,document.body.scrollHeight),30); };
  main.querySelectorAll('.donerow').forEach(b=>b.onclick=()=>{ const j=JOBS.find(x=>x.id===b.dataset.job); if(j){ openJob(j); SHOWDONE=false; home(); window.scrollTo(0,0); } });
}

/* ===== Decimal inches as a second number (fractions stay primary) ===== */
function dec(x,p){ x=+x; if(p==null) p=x<2?3:2; return x.toFixed(p); }
function decOf(s){ // '24-1/2" × 22-3/4"' -> '24.50 × 22.75'
  const out=[]; String(s).replace(/(\d+)(?:-(\d+)\/(\d+))?"|(\d+)\/(\d+)"/g,(m,w,n,d,n2,d2)=>{ const v=n2?+n2/+d2:(+w+(n?+n/+d:0)); out.push(Number.isInteger(v)?null:dec(v)); out.v=(out.v||[]).concat(v); return m; });
  if(!out.length||out.every(x=>x===null)) return '';
  return out.map((x,i)=>x===null?String(out.v[i]):x).join(' × ');
}
const decP=w=>Number.isInteger(+w)?'':' ('+dec(w)+')';
