/* ===== New job ===== */
const WOODS=['White Oak - Select','Red Oak - Select','Cherry - Select','Walnut - Select','Hickory - Select','Maple - Select','White Oak - Rift'];
let NJ=null;
function openNewJob(){ NJ={name:'',style:'overlay',painted:true,wood:'White Oak - Select',ceil:'96',vault:false,top:'',rooms:['Kitchen'],newRoom:''}; njView(); window.scrollTo(0,0); }
function njCalc(){ const n=NJ; let top;
  if(n.vault){ top=parseIn(n.top); if(!(top>54)) return null; } else { const c=parseIn(n.ceil); if(!(c>56)) return null; top=c-1.5; }
  return {top:r16(top), H:r16(top-54)}; }
function njView(){
  const n=NJ, calc=njCalc(), ok=n.name.trim()&&calc&&calc.H>=12;
  document.getElementById('tabs').hidden=true;
  main.innerHTML=`<div class="cab ed"><div class="room">NEW JOB</div><h3>${esc(n.name||'Untitled job')}</h3>
    <label class="edf">Job name<input id="njName" placeholder="e.g. Smith Kitchen" value="${esc(n.name)}"></label>
    <div class="edlab">Door style</div><div class="edchips"><button class="edchip${n.style==='overlay'?' on':''}" data-st="overlay">1/2" overlay</button><button class="edchip${n.style==='inset'?' on':''}" data-st="inset">Inset</button></div>
    <div class="edlab">Finish</div><div class="edchips"><button class="edchip${n.painted?' on':''}" data-pt="1">Painted</button><button class="edchip${!n.painted?' on':''}" data-pt="0">Stained / clear</button></div>
    ${n.painted?`<div class="tip" style="margin-top:8px">Soft maple frames · Mid Michigan Maple - Select, 3/8" MDF panels · +10% paint upcharge.</div>`
      :`<div class="edlab">Wood (frames and doors)</div><div class="edchips">${WOODS.map(w=>`<button class="edchip${n.wood===w?' on':''}" data-wd="${esc(w)}">${esc(w.replace(' - Select',''))}</button>`).join('')}</div>`}
    <div class="edlab">Uppers</div>
    ${n.vault?`<label class="edf">Top of uppers from the floor (inches)<input id="njTop" inputmode="decimal" placeholder="e.g. 96" value="${esc(n.top)}"></label>`
      :`<label class="edf">Ceiling height (inches)<input id="njCeil" inputmode="decimal" value="${esc(n.ceil)}"></label>`}
    <label class="edchk"><input type="checkbox" id="njVault" ${n.vault?'checked':''}> Vaulted / no ceiling limit</label>
    <div class="tip">${calc?`Uppers ${frac(calc.H)} tall · tops at ${frac(calc.top)}${n.vault?' · crown not tight to a ceiling':' (1-1/2" left for crown)'} · bottoms at 54".`:'Type a height.'}</div>
    <div class="edlab">Rooms</div><div class="edchips">${n.rooms.map((r,i)=>`<button class="edchip on" data-rm="${i}">${esc(r)} ✕</button>`).join('')}</div>
    <div class="edrow" style="margin-top:8px"><input id="njRoom" class="edin" placeholder="Add a room (Bath, Laundry…)" value="${esc(n.newRoom)}"><button class="edbtn ghost" id="njAddRoom">Add</button></div>
    <div class="edrow" style="margin:22px 0 110px"><button class="edbtn" id="njSave" ${ok?'':'disabled'}>Create job</button><button class="edbtn ghost" id="njCancel">Cancel</button></div></div>`;
  const q=i=>document.getElementById(i);
  q('njName').oninput=e=>{ n.name=e.target.value; q('njSave').disabled=!(n.name.trim()&&njCalc()); main.querySelector('h3').textContent=n.name||'Untitled job'; };
  main.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{ n.style=b.dataset.st; njView(); });
  main.querySelectorAll('[data-pt]').forEach(b=>b.onclick=()=>{ n.painted=b.dataset.pt==='1'; njView(); });
  main.querySelectorAll('[data-wd]').forEach(b=>b.onclick=()=>{ n.wood=b.dataset.wd; njView(); });
  main.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{ if(n.rooms.length>1){ n.rooms.splice(+b.dataset.rm,1); njView(); } });
  if(q('njTop')) q('njTop').onchange=e=>{ n.top=e.target.value; njView(); };
  if(q('njCeil')) q('njCeil').onchange=e=>{ n.ceil=e.target.value; njView(); };
  q('njVault').onchange=e=>{ n.vault=e.target.checked; njView(); };
  q('njRoom').oninput=e=>{ n.newRoom=e.target.value; };
  q('njAddRoom').onclick=()=>{ const r=n.newRoom.trim(); if(r&&!n.rooms.includes(r)){ n.rooms.push(r); } n.newRoom=''; njView(); };
  q('njCancel').onclick=()=>{ NJ=null; route(); };
  q('njSave').onclick=async()=>{
    const c=njCalc(); if(!n.name.trim()||!c) return;
    const id=n.name.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)+'-'+Date.now().toString(36).slice(-4);
    const wood=n.painted?'Maple - Select':n.wood, sp=n.painted?null:wood.split(' - ')[0];
    const job={id, name:n.name.trim(), note:(n.style==='inset'?'Inset':'1/2" overlay')+', '+(n.painted?'painted · soft maple frames':'stained · '+sp.toLowerCase()+' frames'),
      order:Math.max(0,...JOBS.map(j=>j.order||0))+1, status:'Design', cabs:[], rooms:n.rooms.slice(),
      mm:{wood, panel:n.painted?'3/8" MDF':'3/8" Solid'}, price:{mult:2.7,cont:0,painted:n.painted,style:n.style},
      upperH:c.H, crownToCeiling:!n.vault, crownLF:0, endPanels:[], mmNotes:[], plans:[], renders:[], created:new Date().toISOString()};
    if(sp) job.ffSpecies=sp;
    NJ=null; JOBS=[...JOBS,job]; openJob(job); location.hash='office'; route();
    try{ await FS.doc('jobs/'+id).set(packJob(job)); alertMsg(job.name+' created — add your first cabinet'); }catch(e){ alertMsg("Couldn't save the job — check the Wi-Fi."); }
  };
}
async function deleteJob(btn){
  if(!btn.dataset.arm){ btn.dataset.arm=1; btn.textContent='Tap again to delete '+JOB.name; btn.classList.add('arm'); setTimeout(()=>{ if(btn.isConnected){ delete btn.dataset.arm; btn.textContent='Delete this job'; btn.classList.remove('arm'); } },3000); return; }
  const id=JOB.id, name=JOB.name;
  try{ await FS.doc('jobs/'+id).delete(); await FS.doc('checks/'+id).delete().catch(()=>{}); JOB=null; lsSet('dsf-job',null); location.hash='home'; alertMsg(name+' deleted'); }
  catch(e){ alertMsg("Couldn't delete — check the Wi-Fi."); }
}
