/* ===== Walls → floor plan (typed from the field measure); cabinets snap onto walls ===== */
const SHAPES={rect:['Rectangle room',['Back wall','Right wall','Front wall','Left wall']],one:['One wall',['Back wall']],L:['L-shape',['Left wall','Back wall']],U:['U-shape',['Left wall','Back wall','Right wall']],galley:['Galley',['Wall A','Wall B']]};
const OPEN_T={window:'Window',door:'Door',range:'Range',fridge:'Fridge',dw:'Dishwasher',appl:'Other appliance'};
const lvl=c=>c.kind==='upper'?'up':(c.kind==='tall'||c.kind==='fridge')?'both':'floor';
function wallGeom(L){
  if(L.shape==='draw') return drawGeom(L);
  const w=L.walls.map(x=>+x.len||0), G=(+L.aisle||42)+48;
  if(L.shape==='one') return [{o:[0,0],u:[1,0],n:[0,1]}];
  if(L.shape==='rect') return [{o:[0,0],u:[1,0],n:[0,1]},{o:[w[0],0],u:[0,1],n:[-1,0]},{o:[w[0],w[1]],u:[-1,0],n:[0,-1]},{o:[0,w[1]],u:[0,-1],n:[1,0]}];
  if(L.shape==='L') return [{o:[0,w[0]],u:[0,-1],n:[1,0]},{o:[0,0],u:[1,0],n:[0,1]}];
  if(L.shape==='U') return [{o:[0,w[0]],u:[0,-1],n:[1,0]},{o:[0,0],u:[1,0],n:[0,1]},{o:[w[1],0],u:[0,1],n:[-1,0]}];
  return [{o:[0,0],u:[1,0],n:[0,1]},{o:[0,G],u:[1,0],n:[0,-1]}];
}
const wP=(g,s,d)=>[r16(g.o[0]+g.u[0]*s+g.n[0]*d), r16(g.o[1]+g.u[1]*s+g.n[1]*d)];
const wRect=(g,s,w,d0,d1)=>[wP(g,s,d0),wP(g,s+w,d0),wP(g,s+w,d1),wP(g,s,d1)];
const ADJ={one:[],galley:[],L:[[0,1]],U:[[0,1],[1,2]],rect:[[0,1],[1,2],[2,3],[3,0]]};
const lvMatch=(c,level)=>{ const l=lvl(c); return l==='both'||level==='both'||l===level; };
function cornerBlocks(room,wi,level,skip){ // a cabinet in a corner blocks the neighboring wall's end of that corner
  const L=JOB.layouts[room], out=[], LD=level==='up'?12:24, len=w=>+L.walls[w].len;
  const cabs=w=>JOB.cabs.filter(c=>c.room===room&&c.wall===w&&c.at!=null&&c.id!==skip&&lvMatch(c,level));
  adjOf(L).forEach(([a,b])=>{
    if(b===wi) cabs(a).forEach(c=>{ if(c.at+c.stated[0]>len(a)-LD+1e-6) out.push({s:0,e:c.D||LD}); });
    if(a===wi) cabs(b).forEach(c=>{ if(c.at<LD-1e-6) out.push({s:len(wi)-(c.D||LD),e:len(wi)}); });
  });
  return out;
}
function blockers(room,wi,level,skipId){
  const L=JOB.layouts[room], out=cornerBlocks(room,wi,level,skipId);
  (L.openings||[]).filter(o=>+o.wall===wi).forEach(o=>{ const t=o.t, s=+o.s, e=s+(+o.w);
    if(t==='door'||t==='fridge'||(t==='window'&&level==='up')||(t==='range')||(level==='floor'&&(t==='dw'||t==='appl'))) out.push({s,e}); });
  JOB.cabs.filter(c=>c.room===room&&c.wall===wi&&c.id!==skipId&&c.at!=null).forEach(c=>{ const l=lvl(c);
    if(l==='both'||l===level||level==='both') out.push({s:c.at,e:c.at+c.stated[0]}); });
  return out.sort((a,b)=>a.s-b.s);
}
function placeNext(room,wi,kind,w,skip){
  const level=kind==='upper'?'up':(kind==='tall'||kind==='fridge')?'both':'floor'; let s=0;
  const L=JOB.layouts[room], len=+L.walls[wi].len, bl=blockers(room,wi,level,skip);
  if((L.shape==='L'||L.shape==='U')&&wi===0){ // first wall fills from its corner (right end) back toward the open end
    let e=len; for(const b of bl.slice().sort((a,b)=>b.e-a.e)) if(e-w<b.e-1e-6 && e>b.s+1e-6) e=b.s;
    return {at:r16(e-w), over:r16(Math.max(0,w-e)), left:r16(e-w)}; }
  for(const b of bl) if(s+w>b.s+1e-6 && s<b.e-1e-6) s=b.e;
  return {at:r16(s), over:r16(s+w-len), left:r16(len-s-w)};
}
function layoutPlan(room){
  const L=JOB.layouts[room], G=wallGeom(L), items=[], walls=[], names=[], warn=[];
  L.walls.forEach((wl,i)=>{ const g=G[i], a=wP(g,0,0), b=wP(g,+wl.len,0); walls.push([a[0],a[1],b[0],b[1]]);
    const m=wP(g,wl.len/2,-9); let ang=Math.atan2(g.u[1],g.u[0])*180/Math.PI; if(ang>90) ang-=180; if(ang<=-90) ang+=180; names.push([m[0],m[1],wl.name+' '+frac(+wl.len),Math.round(ang)]); });
  (L.openings||[]).forEach(o=>{ const g=G[+o.wall]; if(!g) return; const s=+o.s, w=+o.w;
    if(o.t==='window') items.push({lab:'',pts:wRect(g,s,w,-3,0),t:'window',w,lp:wP(g,s+w/2,-6)});
    else if(o.t==='door') items.push({lab:'door',pts:wRect(g,s,w,-4,0),t:'door',w,lp:wP(g,s+w/2,8)});
    else { const d=o.t==='fridge'?30:24; items.push({lab:o.lab||OPEN_T[o.t],pts:wRect(g,s,w,0,d),t:'appl',w,lp:wP(g,s+w/2,d*0.6)}); } });
  JOB.cabs.filter(c=>c.room===room&&c.wall!=null&&c.at!=null&&G[c.wall]).forEach(c=>{ const g=G[c.wall], w=c.stated[0], d=c.D||24, l=lvl(c);
    items.push({id:c.id,lab:c.id,pts:wRect(g,c.at,w,0,d),t:l==='up'?'upper':l==='both'?'tall':'base',w,lp:wP(g,c.at+w/2,l==='up'?d*0.45:d*0.75)});
    const len=+L.walls[c.wall].len; if(c.at<-1e-6) warn.push(`${c.id} runs ${frac(-c.at)} past the open end of the ${L.walls[c.wall].name.toLowerCase()}`); if(c.at+w>len+1e-6) warn.push(`${c.id} runs ${frac(c.at+w-len)} past the end of the ${L.walls[c.wall].name.toLowerCase()}`); });
  return {name:room, items, walls, wallNames:names, warn};
}
/* ---- walls editor ---- */
let WL=null;
function openWalls(room){ const cur=(JOB.layouts||{})[room];
  WL={room, gap:0, L: cur?JSON.parse(JSON.stringify(cur)) : {shape:'rect', walls:SHAPES.rect[1].map(n=>({name:n,len:''})), aisle:42, openings:[]}, add:{t:'window',wall:0,s:'',w:''}};
  wallsView(); window.scrollTo(0,0); }
function wlPreview(){
  const {room,L,add}=WL; if(!L.walls.every(w=>+w.len>0)) return '<div class="tip">Type the wall lengths to see the plan.</div>';
  const s=parseIn(add.s), w=parseIn(add.w), ghost=(s>=0&&w>0)?{t:add.t,wall:+add.wall,s:r16(s),w:r16(w)}:null;
  const was=JOB.layouts; JOB.layouts={...(was||{}),[room]:{...L,openings:[...(L.openings||[]),...(ghost?[ghost]:[])]}};
  let svg=''; try{ svg=planSVG(layoutPlan(room)); }catch(e){} JOB.layouts=was;
  return `<div class="lay">${svg}</div>`;
}
function wallsView(){
  const {room,L,add}=WL, ok=L.walls.every(w=>+w.len>0), what=OPEN_T[add.t].toLowerCase(), wn=L.walls[+add.wall]?L.walls[+add.wall].name:'wall';
  document.getElementById('tabs').hidden=true;
  main.innerHTML=`<div class="cab ed"><div class="room">FLOOR PLAN · ${esc(JOB.name)}</div><h3>${esc(room)} walls</h3>
    ${L.shape==='draw'?`<div class="edrow"><button class="edbtn ghost" id="wlRedraw">Redraw the room</button></div><div class="tip" style="margin-top:8px">Type each wall's real length. The plan redraws to the true size.</div>`
      :`<div class="edlab">Shape</div><div class="edchips">${Object.entries(SHAPES).map(([k,v])=>`<button class="edchip${L.shape===k?' on':''}" data-shape="${k}">${v[0]}</button>`).join('')}</div>`}
    ${L.shape==='rect'?`<div class="wlrow"><label class="edf" style="flex:1;margin:0">Width (back + front walls)<input class="edin" id="rW" inputmode="decimal" value="${L.walls[0].len?esc(frac(+L.walls[0].len)):''}"></label><label class="edf" style="flex:1;margin:0">Depth (left + right walls)<input class="edin" id="rD" inputmode="decimal" value="${L.walls[1].len?esc(frac(+L.walls[1].len)):''}"></label></div>
      <div class="edlab">Wall names</div>${L.walls.map((w,i)=>`<div class="wlrow"><input class="edin" data-wn="${i}" value="${esc(w.name)}"></div>`).join('')}`
    : L.walls.map((w,i)=>`<div class="wlrow"><input class="edin" data-wn="${i}" value="${esc(w.name)}"><input class="edin num" data-wl="${i}" inputmode="decimal" placeholder="length" value="${w.len?esc(frac(+w.len)):''}"></div>`).join('')}
    ${L.shape==='draw'&&WL.gap>0.5?`<div class="check bad" style="margin-top:8px">✗ Two walls end ${esc(frac(WL.gap))} apart where they should meet — check a length.</div>`:''}
    ${L.shape==='galley'?`<label class="edf">Space between the walls' cabinets (aisle)<input class="edin" id="wlAisle" inputmode="decimal" value="${esc(frac(+L.aisle||42))}"></label>`:''}
    ${ok?'':'<div id="wlPrev">'+wlPreview()+'</div>'}
    ${(L.openings||[]).length?`<div class="edlab">On the plan</div>`+L.openings.map((o,i)=>`<div class="olist"><span style="flex:1.3"><b>${esc(o.lab||OPEN_T[o.t])}</b><br><small>${esc(L.walls[o.wall]?L.walls[o.wall].name:'?')}</small></span><label class="oin">from left<input class="edin" data-ops="${i}" inputmode="decimal" value="${esc(frac(+o.s))}"></label><label class="oin">wide<input class="edin" data-opw="${i}" inputmode="decimal" value="${esc(frac(+o.w))}"></label><button class="edbtn ghost" data-odel="${i}">✕</button></div>`).join(''):''}
    ${ok?`<div class="addo"><div class="addh">Add a window, door or appliance</div>
      <div class="edlab">1 · What is it?</div><div class="edchips">${Object.entries(OPEN_T).map(([k,t])=>`<button class="edchip${add.t===k?' on':''}" data-ot="${k}">${t}</button>`).join('')}</div>
      <div class="edlab">2 · Which wall is it on?</div><div class="edchips">${L.walls.map((w,i)=>`<button class="edchip${+add.wall===i?' on':''}" data-ow="${i}">${esc(w.name)}</button>`).join('')}</div>
      <div class="edlab">3 · Where is it?</div><div class="tip" style="margin:0 0 8px">Stand in the room facing the ${esc(wn.toLowerCase())}. Measure from its <b>left corner</b> to the near edge of the ${esc(what)}${add.t==='window'||add.t==='door'?' (outside of the trim)':''}.</div>
      <div class="wlrow"><label class="edf" style="flex:1;margin:0">From left corner<input class="edin" id="oS" inputmode="decimal" placeholder="e.g. 32" value="${esc(add.s)}"></label><label class="edf" style="flex:1;margin:0">${esc(OPEN_T[add.t])} width<input class="edin" id="oW" inputmode="decimal" placeholder="e.g. 36" value="${esc(add.w)}"></label></div>
      <div id="wlPrev">${wlPreview()}</div>
      <button class="sawbtn" id="oAdd" style="margin:12px 0 0">Add ${esc(what)}</button></div>`:''}
    <div class="edrow" style="margin:18px 0 110px"><button class="edbtn" id="wlSave" ${ok?'':'disabled'}>Save walls</button><button class="edbtn ghost" id="wlCancel">Cancel</button></div></div>`;
  const q=i=>document.getElementById(i), prev=()=>{ if(q('wlPrev')) q('wlPrev').innerHTML=wlPreview(); };
  main.querySelectorAll('[data-shape]').forEach(b=>b.onclick=()=>{ const k=b.dataset.shape, nm=SHAPES[k][1];
    L.walls=nm.map((n,i)=>({name:(L.walls[i]&&!Object.values(SHAPES).some(s=>s[1].includes(L.walls[i].name)))?L.walls[i].name:n, len:L.walls[i]?L.walls[i].len:''})); L.shape=k;
    L.openings=(L.openings||[]).filter(o=>+o.wall<nm.length); if(+add.wall>=nm.length) add.wall=0; wallsView(); });
  main.querySelectorAll('[data-wn]').forEach(i=>i.onchange=e=>{ L.walls[+i.dataset.wn].name=e.target.value||'Wall'; wallsView(); });
  main.querySelectorAll('[data-wl]').forEach(i=>i.onchange=e=>{ const v=parseIn(e.target.value), k=+i.dataset.wl;
    if(L.shape==='draw'){ if(!(v>0)) return wallsView(); const lens=L.walls.map(w=>+w.len); lens[k]=r16(v); const r=solveWalls(L.walls,lens); L.walls=r.walls; WL.gap=r.gap; return wallsView(); }
    L.walls[k].len=v>0?r16(v):''; wallsView(); });
  if(q('wlRedraw')) q('wlRedraw').onclick=()=>{ const room=WL.room; JOB.layouts={...(JOB.layouts||{}),[room]:L}; WL=null; openSketch(room); };
  if(q('rW')) q('rW').onchange=e=>{ const v=parseIn(e.target.value); L.walls[0].len=L.walls[2].len=v>0?r16(v):''; wallsView(); };
  if(q('rD')) q('rD').onchange=e=>{ const v=parseIn(e.target.value); L.walls[1].len=L.walls[3].len=v>0?r16(v):''; wallsView(); };
  if(q('wlAisle')) q('wlAisle').onchange=e=>{ const v=parseIn(e.target.value); if(v>0) L.aisle=r16(v); wallsView(); };
  main.querySelectorAll('[data-ot]').forEach(b=>b.onclick=()=>{ add.t=b.dataset.ot; wallsView(); });
  main.querySelectorAll('[data-ow]').forEach(b=>b.onclick=()=>{ add.wall=+b.dataset.ow; wallsView(); });
  if(q('oS')){ q('oS').oninput=e=>{ add.s=e.target.value; prev(); }; q('oW').oninput=e=>{ add.w=e.target.value; prev(); };
    q('oAdd').onclick=()=>{ const s=parseIn(add.s), w=parseIn(add.w); if(!(s>=0)||!(w>0)){ alertMsg('Type both numbers: from the left corner, and the width.'); return; }
      L.openings=[...(L.openings||[]), {t:add.t, wall:+add.wall, s:r16(s), w:r16(w)}]; add.s=''; add.w=''; alertMsg(OPEN_T[add.t]+' added — tap Save walls when you\'re done'); wallsView(); }; }
  main.querySelectorAll('[data-ops]').forEach(i=>i.onchange=e=>{ const v=parseIn(e.target.value); if(v>=0) L.openings[+i.dataset.ops].s=r16(v); wallsView(); });
  main.querySelectorAll('[data-opw]').forEach(i=>i.onchange=e=>{ const v=parseIn(e.target.value); if(v>0) L.openings[+i.dataset.opw].w=r16(v); wallsView(); });
  main.querySelectorAll('[data-odel]').forEach(b=>b.onclick=()=>{ L.openings.splice(+b.dataset.odel,1); wallsView(); });
  q('wlCancel').onclick=()=>{ WL=null; route(); };
  q('wlSave').onclick=async()=>{ const layouts={...(JOB.layouts||{}),[room]:L}; JOB.layouts=layouts; WL=null; route();
    try{ await db.doc('jobs/'+JOB.id).update({layouts}); alertMsg(room+' walls saved'); }catch(e){ alertMsg("Couldn't save — check the Wi-Fi."); } };
}
function planView(){
  const lays=JOB.layouts||{}, rooms=[...new Set([...(JOB.rooms||[]),...JOB.cabs.map(c=>c.room)].filter(Boolean))];
  const hand=(JOB.plans||[]).filter(p=>!lays[p.name]);
  let h=`<div class="tip">Looking down, walls in dark. Dashed = uppers; blue = window. Tap a cabinet to see its frame.</div>`;
  hand.forEach(pl=>{ h+=`<div class="banner" style="background:var(--walnut)"><span class="num">${esc(pl.name)}</span><span></span></div><div class="lay">${planSVG(pl)}</div>`; });
  rooms.forEach(r=>{ if(lays[r]){ const pl=layoutPlan(r);
      h+=`<div class="banner" style="background:var(--walnut)"><span class="num">${esc(r)}</span><span></span></div>${pl.warn.map(w=>`<div class="check bad">✗ ${esc(w)}</div>`).join('')}<div class="lay">${planSVG(pl)}</div>${db?`<div class="edrow" style="margin:0 0 14px"><button class="edbtn ghost" data-walls="${esc(r)}">Edit ${esc(r)} walls</button>${lays[r].shape==='draw'?`<button class="edbtn ghost" data-sketch="${esc(r)}">Redraw</button>`:''}</div>`:''}`; }
    else if(!hand.some(p=>p.name===r) && db) h+=`<div class="banner" style="background:var(--walnut)"><span class="num">${esc(r)}</span><span></span></div><button class="sawbtn" data-sketch="${esc(r)}">Draw the ${esc(r.toLowerCase())}</button><button class="edbtn ghost" data-walls="${esc(r)}" style="margin:-4px 0 14px">Or pick a simple shape</button>`; });
  if(!hand.length && !rooms.length) h+=`<div class="tip">No rooms yet.</div>`;
  main.innerHTML=h+'<div style="height:100px"></div>';
  main.querySelectorAll('[data-cab]').forEach(p=>p.addEventListener('click',()=>{ jumpTo=p.dataset.cab; location.hash='layout'; }));
  main.querySelectorAll('[data-walls]').forEach(b=>b.onclick=()=>openWalls(b.dataset.walls));
  main.querySelectorAll('[data-sketch]').forEach(b=>b.onclick=()=>openSketch(b.dataset.sketch));
}
