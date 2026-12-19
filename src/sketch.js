/* ===== Draw the room (sketch) → walls of any shape ===== */
const vsub=(a,b)=>[a[0]-b[0],a[1]-b[1]], vadd=(a,b)=>[a[0]+b[0],a[1]+b[1]], vmul=(a,k)=>[a[0]*k,a[1]*k], vlen=a=>Math.hypot(a[0],a[1]);
const pkey=p=>Math.round(p[0])+','+Math.round(p[1]);
function wallsClosed(walls){ const d={}; walls.forEach(w=>{ [pkey(w.a),pkey(w.b)].forEach(k=>d[k]=(d[k]||0)+1); }); return walls.length>2 && Object.values(d).every(n=>n===2); }
function insidePt(walls,p){ let c=false; walls.forEach(w=>{ const [x1,y1]=w.a,[x2,y2]=w.b; if((y1>p[1])!==(y2>p[1]) && p[0]<(x2-x1)*(p[1]-y1)/(y2-y1)+x1) c=!c; }); return c; }
function drawGeom(L){
  const W=L.walls, closed=wallsClosed(W), pts=W.flatMap(w=>[w.a,w.b]), cen=[pts.reduce((s,p)=>s+p[0],0)/pts.length, pts.reduce((s,p)=>s+p[1],0)/pts.length];
  return W.map(w=>{ const d=vsub(w.b,w.a), len=vlen(d)||1, t=vmul(d,1/len); let n=[-t[1],t[0]];
    const mid=vmul(vadd(w.a,w.b),.5), probe=vadd(mid,vmul(n,6));
    const ok = closed ? insidePt(W,probe) : (vlen(vsub(probe,cen))<vlen(vsub(vadd(mid,vmul(n,-6)),cen)));
    if(!ok) n=[-n[0],-n[1]];
    const u=[n[1],-n[0]], o = (d[0]*u[0]+d[1]*u[1])>0 ? w.a : w.b;
    return {o, u, n}; });
}
function adjOf(L){
  if(L.shape!=='draw') return ADJ[L.shape]||[];
  const G=drawGeom(L), out=[];
  G.forEach((g,i)=>{ const end=vadd(g.o,vmul(g.u,+L.walls[i].len)); G.forEach((h,j)=>{ if(i!==j && vlen(vsub(end,h.o))<1.5) out.push([i,j]); }); });
  return out;
}
function solveWalls(walls, lens){ // keep each wall's direction, apply typed lengths, chain from shared corners
  const orig={}, pos={}, deg={}; walls.forEach(w=>{ [w.a,w.b].forEach(p=>{ const k=pkey(p); orig[k]=p; deg[k]=(deg[k]||0)+1; }); });
  const done=new Set(); let gap=0;
  while(done.size<walls.length){
    let i=walls.findIndex((w,ix)=>!done.has(ix)&&(pos[pkey(w.a)]||pos[pkey(w.b)]));
    if(i<0){ i=walls.findIndex((w,ix)=>!done.has(ix)&&deg[pkey(w.a)]===1); if(i<0) i=walls.findIndex((_,ix)=>!done.has(ix)); pos[pkey(walls[i].a)]=walls[i].a; }
    const w=walls[i], ka=pkey(w.a), kb=pkey(w.b), K=pos[ka]?ka:kb, O=K===ka?kb:ka, d=vsub(orig[O],orig[K]), dl=vlen(d)||1, np=vadd(pos[K],vmul(d,lens[i]/dl));
    if(pos[O]) gap=Math.max(gap,vlen(vsub(pos[O],np))); else pos[O]=np;
    done.add(i);
  }
  return {walls:walls.map(w=>({...w, a:pos[pkey(w.a)].map(r16), b:pos[pkey(w.b)].map(r16), len:r16(vlen(vsub(pos[pkey(w.b)],pos[pkey(w.a)])))})), gap:r16(gap)};
}
/* ---- the sketch screen ---- */
let SK=null;
function openSketch(room,opts={}){
  const cur=opts.L||(opts.onDone?null:(JOB.layouts||{})[room]), walls=cur&&cur.shape==='draw' ? cur.walls.map(w=>({a:vmul(w.a,1/12),b:vmul(w.b,1/12),name:w.name})) : [];
  let ops=[]; if(cur&&cur.shape==='draw') ops=(cur.openings||[]).map(o=>({...o}));
  SK={room, walls, ops, mode:'wall', drag:null, cols:lsGet('dsf-sk-cols',20), onDone:opts.onDone};
  const el=document.createElement('div'); el.id='sk'; document.body.appendChild(el); document.body.style.overflow='hidden'; skDraw();
}
function skClose(){ const el=document.getElementById('sk'); if(el) el.remove(); document.body.style.overflow=''; SK=null; }
function skDraw(){
  const el=document.getElementById('sk'); if(!el||!SK) return;
  el.innerHTML=`<div class="sktop"><b>Draw the ${esc(SK.room.toLowerCase())}</b><button class="sawx" id="skX" aria-label="Close">✕</button></div>
    <div class="skbar">${[['wall','Wall'],['window','Window'],['door','Door']].map(([k,t])=>`<button class="${SK.mode===k?'on':''}" data-skm="${k}">${t}</button>`).join('')}<button data-skz="1">${SK.cols===20?'Bigger room':'Smaller room'}</button></div>
    <div class="skhint" id="skHint">${SK.mode==='wall'?'Drag each wall. Ends snap together. Rough is fine — you type the real lengths next.':'Drag along a wall where the '+SK.mode+' is. It snaps onto the wall.'}</div>
    <div class="skwrap" id="skWrap"><canvas id="skC"></canvas></div>
    <div class="skbar"><button id="skU">Undo</button><button id="skClr">Clear</button><button id="skN" class="go">${SK.onDone?'Done drawing ›':'Next: real lengths ›'}</button></div>`;
  const q=i=>el.querySelector(i);
  q('#skX').onclick=skClose;
  el.querySelectorAll('[data-skm]').forEach(b=>b.onclick=()=>{ SK.mode=b.dataset.skm; skDraw(); });
  q('[data-skz]').onclick=()=>{ SK.cols=SK.cols===20?30:20; lsSet('dsf-sk-cols',SK.cols); skDraw(); };
  q('#skU').onclick=()=>{ const last=SK.hist&&SK.hist.pop(); if(last==='op') SK.ops.pop(); else if(last==='wall'){ SK.walls.pop(); const n=SK.walls.length; SK.ops=SK.ops.filter(o=>o.wall<n); } skPaint(); };
  q('#skClr').onclick=e=>{ const b=e.currentTarget; if(!b.dataset.arm){ b.dataset.arm=1; b.textContent='Tap again'; setTimeout(()=>{ if(b.isConnected){ delete b.dataset.arm; b.textContent='Clear'; } },2500); return; } SK.walls=[]; SK.ops=[]; SK.hist=[]; skPaint(); b.textContent='Clear'; delete b.dataset.arm; };
  q('#skN').onclick=()=>{ if(SK.walls.length<1){ q('#skHint').textContent='Draw at least one wall first.'; return; } skToDims(); };
  const C=q('#skC'), wrap=q('#skWrap');
  const size=()=>{ if(!SK||!wrap.isConnected) return; const s=Math.min(wrap.clientWidth, wrap.clientHeight), FT=s/SK.cols, d=window.devicePixelRatio||1; SK.FT=FT; C.style.width=C.style.height=s+'px'; C.width=C.height=Math.round(s*d); SK.ctx=C.getContext('2d'); SK.ctx.setTransform(d,0,0,d,0,0); skPaint(); };
  const pt=e=>{ const r=C.getBoundingClientRect(); return [Math.round((e.clientX-r.left)/SK.FT*2)/2, Math.round((e.clientY-r.top)/SK.FT*2)/2]; };
  const snapEnd=p=>{ let best=null,bd=0.75; SK.walls.forEach(w=>[w.a,w.b].forEach(q=>{ const d=vlen(vsub(p,q)); if(d<bd){ bd=d; best=q; } })); return best?best.slice():p; };
  const ortho=(a,p)=>{ const dx=p[0]-a[0], dy=p[1]-a[1], ang=Math.atan2(dy,dx), L=Math.hypot(dx,dy), st=Math.PI/4, sa=Math.round(ang/st)*st; return Math.abs(ang-sa)<0.12 ? [Math.round((a[0]+Math.cos(sa)*L)*2)/2, Math.round((a[1]+Math.sin(sa)*L)*2)/2] : p; };
  C.onpointerdown=e=>{ e.preventDefault(); C.setPointerCapture(e.pointerId); const p=SK.mode==='wall'?snapEnd(pt(e)):pt(e); SK.drag={a:p,b:p}; skPaint(); };
  C.onpointermove=e=>{ if(!SK.drag) return; e.preventDefault(); let p=pt(e); if(SK.mode==='wall'){ p=snapEnd(p); if(p!==SK.drag.b) p=ortho(SK.drag.a,p); } SK.drag.b=p; skPaint(); };
  C.onpointerup=C.onpointercancel=()=>{ const d=SK.drag; SK.drag=null; if(!d||vlen(vsub(d.a,d.b))<0.5){ skPaint(); return; } SK.hist=SK.hist||[];
    if(SK.mode==='wall'){ SK.walls.push({a:d.a,b:d.b}); SK.hist.push('wall'); }
    else { const hit=skProject(d); if(hit){ SK.ops.push({t:SK.mode, ...hit}); SK.hist.push('op'); } else q('#skHint').textContent='Draw it right along a wall.'; }
    skPaint(); };
  addEventListener('resize',size,{once:true}); size();
}
function skProject(d){ // put a drawn window/door onto the nearest wall (sketch units: feet)
  const tmp={shape:'draw',walls:SK.walls.map(w=>({a:vmul(w.a,12),b:vmul(w.b,12),len:vlen(vsub(w.b,w.a))*12}))}, G=drawGeom(tmp);
  let best=null;
  SK.walls.forEach((w,i)=>{ const g=G[i], A=vmul(d.a,12), B=vmul(d.b,12), sA=(A[0]-g.o[0])*g.u[0]+(A[1]-g.o[1])*g.u[1], sB=(B[0]-g.o[0])*g.u[0]+(B[1]-g.o[1])*g.u[1];
    const off=Math.max(Math.abs((A[0]-g.o[0])*g.n[0]+(A[1]-g.o[1])*g.n[1]), Math.abs((B[0]-g.o[0])*g.n[0]+(B[1]-g.o[1])*g.n[1]));
    const L=tmp.walls[i].len, s=Math.max(0,Math.min(sA,sB)), e=Math.min(L,Math.max(sA,sB));
    if(off<18 && e-s>6 && (!best||off<best.off)) best={off, wall:i, s:r16(Math.round(s)), w:r16(Math.round(e-s))}; });
  return best&&{wall:best.wall,s:best.s,w:best.w};
}
function skPaint(){
  if(!SK||!SK.ctx) return; const c=SK.ctx, F=SK.FT, N=SK.cols, css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim()||'#888';
  c.clearRect(0,0,F*N,F*N); c.strokeStyle='rgba(150,130,110,.14)'; c.lineWidth=1;
  for(let i=0;i<=N;i++){ c.beginPath(); c.moveTo(i*F,0); c.lineTo(i*F,F*N); c.stroke(); c.beginPath(); c.moveTo(0,i*F); c.lineTo(F*N,i*F); c.stroke(); }
  const ft=v=>{ const t=Math.round(v*12), f=Math.floor(t/12), i=t%12; return f+"'"+(i?i+'"':''); }, fs=Math.max(11,F*.5);
  const seg=(a,b,col,wd,lab)=>{ c.strokeStyle=col; c.lineWidth=wd; c.lineCap='round'; c.beginPath(); c.moveTo(a[0]*F,a[1]*F); c.lineTo(b[0]*F,b[1]*F); c.stroke();
    if(lab){ c.fillStyle=col; c.font='700 '+fs+'px system-ui'; c.textAlign='center'; const m=vmul(vadd(a,b),.5); c.fillText(lab,m[0]*F+(Math.abs(b[0]-a[0])<Math.abs(b[1]-a[1])?fs*1.3:0),m[1]*F-(Math.abs(b[0]-a[0])>=Math.abs(b[1]-a[1])?fs*.5:-fs*.35)); } };
  const dark=matchMedia('(prefers-color-scheme: dark)').matches, ink=dark?'#f4e9d8':'#2b2018';
  SK.walls.forEach((w,i)=>seg(w.a,w.b,ink,Math.max(4,F*.25)));
  if(SK.walls.length){ const tmp={shape:'draw',walls:SK.walls.map(w=>({a:vmul(w.a,12),b:vmul(w.b,12),len:vlen(vsub(w.b,w.a))*12}))}, G=drawGeom(tmp);
    SK.ops.forEach(o=>{ const g=G[o.wall]; if(!g) return; const a=vmul(vadd(g.o,vmul(g.u,o.s)),1/12), b=vmul(vadd(g.o,vmul(g.u,o.s+o.w)),1/12); seg(a,b,o.t==='window'?'#378ADD':'#D85A30',Math.max(6,F*.35)); }); }
  if(SK.drag) seg(SK.drag.a,SK.drag.b,SK.mode==='wall'?'#c98a3c':SK.mode==='window'?'#378ADD':'#D85A30',Math.max(4,F*.25));
  SK.walls.forEach(w=>[w.a,w.b].forEach(p=>{ c.fillStyle='#c98a3c'; c.beginPath(); c.arc(p[0]*F,p[1]*F,Math.max(3,F*.18),0,7); c.fill(); }));
}
function skToDims(){
  const room=SK.room, walls=SK.walls.map((w,i)=>({a:vmul(w.a,12).map(r16), b:vmul(w.b,12).map(r16), name:w.name||('Wall '+(i+1))}));
  walls.forEach(w=>w.len=r16(vlen(vsub(w.b,w.a))));
  const L={shape:'draw', walls, openings:SK.ops.map(o=>({t:o.t,wall:o.wall,s:o.s,w:o.w}))};
  if(SK.onDone){ const cb=SK.onDone; skClose(); cb(L); return; }
  skClose(); WL={room, L, add:{t:'window',wall:0,s:'',w:''}, typed:walls.map(w=>w.len), gap:0}; wallsView(); window.scrollTo(0,0);
}
