rep("""      else if(t==='trash'){ front(1,fw,fh,c.id+' trash'); box(1,bw(ow),op.boxH||14,dep,false); }""",
"""      else if(t==='trash'){ front(1,fw,fh,c.id+' trash'); box(1,bw(ow),op.boxH||14,dep,false); }
      else if(t==='pullout') front(1,fw,fh,c.id+' pull-out');""")
rep("""      else if(t==='drawer'||t==='trash'||t==='slab') hw+=""","""      else if(t==='pullout') hw+=PR.slide21+PR.lockIn;
      else if(t==='drawer'||t==='trash'||t==='slab') hw+=""")
rep("""  if(job.cabs.some(c=>(c.frame&&c.frame.cols||[]).some(k=>(k.types||[]).includes('pocket')))) guess.push""","""  if(job.cabs.some(c=>(c.frame&&c.frame.cols||[]).some(k=>(k.types||[]).includes('pullout')))) guess.push('Pull-out: shop-built shelves/box not priced (front + slides are)');
  if(job.cabs.some(c=>(c.frame&&c.frame.cols||[]).some(k=>(k.types||[]).includes('pocket')))) guess.push""")
rep("""      : f.cols.map((k,i)=>`<li>${f.cols.length>1?'Section '+(i+1)+': ':''}${k.ops.map(o=>frac(k.w)+' × '+frac(o)).join(', ')}</li>`).join('');""",
"""      : f.cols.map((k,i)=>`<li>${f.cols.length>1?'Section '+(i+1)+': ':''}${k.ops.map((o,j)=>frac(k.w)+' × '+frac(o)+(k.types&&k.types[j]?' '+(TN[k.types[j]]||k.types[j]):'')).join(', ')}</li>`).join('');""")
i=s.index("<div class=\"check ${ok?'good':'bad'}\">"); j=s.index("main.innerHTML=h;",i)+len("main.innerHTML=h;")
seg=s[i:j]
new=seg.replace("</div></div>`;\n  });\n  main.innerHTML=h;","""</div>
      ${db?`<div class="edrow">${canEdit(c)?`<button class="edbtn" data-edit="${esc(c.id)}">Edit</button>`:''}${(JOB.history||[]).some(x=>hid(x)===c.id)?`<button class="edbtn ghost" data-undo="${esc(c.id)}">Undo last change</button>`:''}<button class="edbtn ghost del" data-del="${esc(c.id)}">Delete</button></div>`:''}</div>`;
  });
  if(db){ const gone=(JOB.history||[]).filter(x=>x.cab&&!JOB.cabs.some(c=>c.id===hid(x))).filter((x,i,a)=>a.findIndex(y=>hid(y)===hid(x))===i);
    if(gone.length) h=`<div class="edrow" style="flex-wrap:wrap;margin-bottom:6px">${gone.map(x=>`<button class="edbtn ghost" data-undo="${esc(hid(x))}">Undo delete ${esc(hid(x))}</button>`).join('')}</div>`+h;
    h+=`<button class="sawbtn" id="addCab" style="margin:18px 0 8px">+ Add cabinet</button><button class="reset" id="delJob" style="margin:30px 0 110px">Delete this job</button>`; }
  main.innerHTML=h;
  if(document.getElementById('addCab')) document.getElementById('addCab').onclick=openAdd;
  if(document.getElementById('delJob')) document.getElementById('delJob').onclick=e=>deleteJob(e.currentTarget);
  main.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>deleteCab(b.dataset.del,b));
  main.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openEditor(b.dataset.edit));
  main.querySelectorAll('[data-undo]').forEach(b=>b.onclick=()=>undoCab(b.dataset.undo));""")
assert new!=seg
s=s[:i]+new+s[j:]
rep('</style>',open('editor.css').read()+'</style>')
rep("""  h+=resetBtn('^ff:','Clear face frame checkmarks');""","""  h=`<button class="sawbtn" id="sawGoBtn">🪚 Saw mode</button>`+h;
  h+=resetBtn('^ff:','Clear face frame checkmarks');""")
rep("""  h+=resetBtn('^(rip|side|p|kick):','Clear sheet goods checkmarks');
  main.innerHTML=h; bindCards();""","""  h=`<button class="sawbtn" id="sawGoBtn">🪚 Saw mode</button>`+h;
  h+=resetBtn('^(rip|side|p|kick):','Clear sheet goods checkmarks');
  main.innerHTML=h; bindCards(); document.getElementById('sawGoBtn').onclick=()=>sawStart('Sheet goods');""")
rep("""  h+=resetBtn('^ff:','Clear face frame checkmarks');
  main.innerHTML=h; bindCards();""","""  h+=resetBtn('^ff:','Clear face frame checkmarks');
  main.innerHTML=h; bindCards(); document.getElementById('sawGoBtn').onclick=()=>sawStart('Face frames');""")
rep('</style>',open('saw.css').read()+'</style>')
# ---- multi-section standard (12/13/2026): one full-width bottom/back, two partitions behind each mullion ----
rep("""    const secs = muls.length ? f.cols.map((k,i)=>{""","""    if(muls.length && !(c.blind||[]).length){
      const w=W-f.ls-f.rs, nP=muls.length*2, partH=r16(sideH-f.br-(tall?T:0));
      add('34', sd, sd, sideH, 2, 'side ×2', 'side', c.boxNote||'');
      add('34', sd, sd, partH, nP, 'partitions ×'+nP, 'side', 'Two back to back behind each mullion · sit on the bottom'+(tall?', under the top':'')+' · flush with the mullion edges');
      add('34', sd, sd, r16(w), tall?2:1, (tall?'top + bottom':'bottom')+' (full width)', 'part', tall?(c.crownToCeiling?'Top sits flush with bottom of the top rail':'Top flush with top of cabinet'):'One piece under every section');
      add('12', null, sideH, r16(w+2*T), 1, 'back (full width)', 'back');
      if(!c.noFeet && c.D>=20){ const n=(c.stated[0]>=36?6:4)/2;
        add('34', null, 3, sd, n, 'runner pads ×'+n, 'pad', '3" wide from rip offcuts · glue + screw under the bottom · Axilo plates screw to them'); }
      if(c.shelves){ const bays=f.cols.map((k,i)=>({i,w:k.w,door:(k.types||[]).some(t=>/door|pair|glass/.test(t))})); const sel=bays.filter(b=>b.door); (sel.length?sel:[bays[0]]).forEach(b=>
        add('34', sd, sd-0.125, r16(b.w-0.125), c.shelves, 'shelf'+(c.shelves>1?' ×'+c.shelves:'')+(f.cols.length>1?' — section '+(b.i+1):''), 'shelf', 'Band front edge · rip 1/8" off the strip')); }
      return P;
    }
    const secs = muls.length ? f.cols.map((k,i)=>{""")
rep("""    add('34', sd, sd, sh, 2, 'side ×2', 'side');
    add('34', sd, sd, r16(w), 2, 'top + bottom', 'part', c.crownToCeiling?'Top sits flush with bottom of the top rail':'Top flush with top of cabinet');""","""    add('34', sd, sd, sh, 2, 'side ×2', 'side');
    if((f.muls||[]).length){ const nP=f.muls.length*2; add('34', sd, sd, r16(sh-2*T), nP, 'partitions ×'+nP, 'side', 'Two back to back behind each mullion · between the top and bottom'); }
    add('34', sd, sd, r16(w), 2, 'top + bottom', 'part', c.crownToCeiling?'Top sits flush with bottom of the top rail':'Top flush with top of cabinet');""")
rep('<div class="prog">${pr}</div>','<div class="prog">${pr}</div>${stageBar()}')
rep("""  main.insertAdjacentHTML('beforeend', acctBar()); bindAcct();""","""  main.insertAdjacentHTML('beforeend', acctBar()+doneBlock()); bindAcct(); bindStages(); bindChips();""")
rep("""${JOBS.length>1?`<div class="jobs">${JOBS.map(j=>`<button class="jobchip${j.id===JOB.id?' on':''}" data-job="${esc(j.id)}">${esc(j.name)}</button>`).join('')}</div>`:''}""","""${jobChips()}""")

rep("const ow=op.w, oh=op.h, fw=r16(ow-0.1875), fh=r16(oh-0.1875), pw=r16((ow-0.25)/2), boxH=op.boxH||bh(oh);",
"const ov=(job.price&&job.price.style)==='overlay', ow=op.w, oh=op.h, fw=r16(ov?ow+1:ow-0.1875), fh=r16(ov?oh+1:oh-0.1875), pw=r16(ov?(ow+0.875)/2:(ow-0.25)/2), boxH=op.boxH||bh(oh);")

rep("plan:[plan,'Floor plan',null]","plan:[planView,'Floor plan',null]")
rep("const order={chase:0,window:1,base:2,","const order={chase:0,window:1,door:1,base:2,")

# decimal second number on cut-list cards and face-frame headers
rep("""    <div class="len num">${esc(big)}</div>""","""    <div class="len num">${esc(big)}${decOf(big)?`<div class="dec">${decOf(big)}</div>`:''}</div>""")
rep("""return (sp?sp+' · ':'')+frac(+w); };""","""return (sp?sp+' · ':'')+frac(+w)+decP(w); };""")
