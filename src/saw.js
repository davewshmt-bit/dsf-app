/* ===== Saw mode: one cut at a time, big numbers, read aloud ===== */
const FW={2:'a half',4:'a quarter'}; 
function sayIn(x){ const n=Math.round(x*16), whole=Math.floor(n/16); let num=n%16, den=16; while(num&&num%2===0&&den>1){ num/=2; den/=2; }
  if(!num) return String(whole);
  const fr = den===2?'a half' : den===4?(num===1?'a quarter':'three quarters') : num+' '+(den===8?'eighth':'sixteenth')+(num>1?'s':'');
  return whole? whole+' and '+fr : fr; }
const inch=x=>sayIn(x)+(Math.abs(x-1)<1e-6?' inch':' inches');
const pcs=q=>q+(q===1?' piece':' pieces');
function sawSteps(){
  const out=[];
  // face frames: rip each width, then crosscut longest → shortest
  const all=JOB.cabs.flatMap(frameParts), key=p=>(p.sp||'')+'|'+p.w;
  const groups=[...new Set(all.map(key))].sort((x,y)=>{ const [sa,wa]=x.split('|'),[sb,wb]=y.split('|'); return sa.localeCompare(sb)||(+wb)-(+wa); });
  groups.forEach(g=>{ const ps=all.filter(p=>key(p)===g), w=+g.split('|')[1], sp=g.split('|')[0], tot=ps.reduce((s,p)=>s+p.L,0), ft=Math.ceil(tot*1.15/12);
    const sec='Face frames · '+(sp?sp+' · ':'')+frac(w)+decP(w);
    out.push({id:'ffrip:'+(sp?sp+':':'')+w, sec, big:frac(w), unit:'RIP', qty:null, sub:`Frame stock · about ${ft} ft (with 15% extra)`, say:`Rip ${inch(w)}. About ${ft} feet.`});
    [...new Set(ps.map(p=>r16(p.L)))].sort((a,b)=>b-a).forEach(L=>{ const gg=ps.filter(p=>r16(p.L)===L), counts={};
      gg.forEach(p=>{ const k=p.cab+' '+p.label; counts[k]=(counts[k]||0)+1; });
      out.push({id:'ff:'+(sp?sp+':':'')+w+':'+L, sec, big:frac(L), qty:gg.length, sub:Object.entries(counts).map(([k,n])=>n>1?k+' ×'+n:k).join(' · '), say:`${inch(L)}. ${pcs(gg.length)}.`}); });
  });
  // sheet goods: rip strips, standard sides, then each cabinet's parts
  const bp=JOB.cabs.flatMap(boxParts), st=strips(bp);
  st.res.forEach(r=>out.push({id:'rip:'+r.w, sec:'Sheet goods · rip', big:frac(r.w), unit:'RIP', qty:r.strips.length, sub:'3/4" UV birch × 96" strips · add a spare', say:`Rip ${inch(r.w)}. ${r.strips.length} strip${r.strips.length>1?'s':''}.`}));
  const sides=bp.filter(isStd), keys=[...new Set(sides.map(p=>p.strip+'|'+r16(p.L)))].sort((a,b)=>{const[x1,y1]=a.split('|').map(Number),[x2,y2]=b.split('|').map(Number);return x2-x1||y2-y1;});
  keys.forEach(k=>{ const [wd,L]=k.split('|').map(Number), g=sides.filter(p=>p.strip===wd&&r16(p.L)===L), q=g.reduce((s,p)=>s+p.qty,0);
    out.push({id:'side:'+k, sec:'Sheet goods · standard sides', big:frac(L), qty:q, sub:'off the '+frac(wd)+' strips · '+g.map(p=>p.cab+' ×'+p.qty).join(' · '), say:`${inch(L)}. ${pcs(q)}.`}); });
  JOB.cabs.forEach(c=>boxParts(c).filter(p=>!isStd(p)&&!p.tbd).forEach(p=>out.push({id:'p:'+c.id+':'+p.label, sec:'Sheet goods · '+c.id+' '+c.name,
    big:frac(p.L), big2:frac(p.rip), qty:p.qty, sub:p.label+' · '+(MATS[p.mat]||p.mat)+(p.note?' · '+p.note:''), say:`${inch(p.L)} by ${inch(p.rip)}. ${pcs(p.qty)}.`})));
  return out;
}
let SAW=null;
function sawStart(section){
  const steps=sawSteps(); if(!steps.length) return;
  let i=steps.findIndex(s=>s.sec.startsWith(section)&&!store[s.id]); if(i<0) i=steps.findIndex(s=>s.sec.startsWith(section)); if(i<0) i=0;
  SAW={steps,i,sound:lsGet('dsf-saw-sound',true),voice:false,rec:null,lock:null};
  const el=document.createElement('div'); el.id='saw'; document.body.appendChild(el); document.body.style.overflow='hidden';
  try{ navigator.wakeLock&&navigator.wakeLock.request('screen').then(l=>{ if(SAW) SAW.lock=l; }).catch(()=>{}); }catch(e){}
  sawDraw(true);
}
function sawSpeak(){ if(!SAW||!SAW.sound||!window.speechSynthesis) return; const s=SAW.steps[SAW.i]; if(!s) return;
  speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(s.say); u.rate=0.95; u.lang='en-US'; speechSynthesis.speak(u); }
function sawDraw(speak){
  const el=document.getElementById('saw'); if(!el||!SAW) return; const n=SAW.steps.length;
  if(SAW.i>=n){ el.innerHTML=`<div class="sawtop"><span>All cuts done</span><button class="sawx" id="sawX">✕</button></div>
      <div class="sawmain"><div class="sawbig">✓</div><div class="sawsub">That's the whole list for ${esc(JOB.name)}.</div></div>
      <div class="sawbar"><button id="sawB">◀ Back</button><button id="sawX2">Exit</button></div>`;
    el.querySelector('#sawX').onclick=sawExit; el.querySelector('#sawX2').onclick=sawExit; el.querySelector('#sawB').onclick=()=>{ SAW.i=n-1; sawDraw(true); };
    if(speak&&SAW.sound&&window.speechSynthesis){ speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance('All cuts done.')); } return; }
  const s=SAW.steps[SAW.i], done=!!store[s.id], left=SAW.steps.filter(x=>!store[x.id]).length;
  el.innerHTML=`<div class="sawtop"><span>${esc(s.sec)}</span><button class="sawx" id="sawX" aria-label="Exit saw mode">✕</button></div>
    <div class="sawprog"><i style="width:${Math.round((n-left)/n*100)}%"></i></div><div class="sawcount">${n-left} of ${n} cut · ${left} left</div>
    <button class="sawmain" id="sawGo">
      ${s.unit?`<div class="sawunit">${s.unit}</div>`:''}
      <div class="sawbig num">${esc(s.big)}${s.big2?`<span class="sawby"> × ${esc(s.big2)}</span>`:''}</div>${s.big!=='✓'&&decOf(s.big)?`<div class="sawdec">${decOf(s.big)}${s.big2?' × '+decOf(s.big2):''}</div>`:''}
      ${s.qty?`<div class="sawqty num">× ${s.qty}</div>`:''}
      <div class="sawsub">${esc(s.sub)}</div>
      <div class="sawgo${done?' was':''}">${done?'✓ Already cut — tap for next':'Tap when cut'}</div>
    </button>
    <div class="sawbar"><button id="sawB" ${SAW.i?'':'disabled'}>◀ Back</button><button id="sawR">🔊 Say again</button><button id="sawS">Skip ▶</button></div>
    <div class="sawopts"><label><input type="checkbox" id="sawSnd" ${SAW.sound?'checked':''}> Read cuts aloud</label>
      ${(window.SpeechRecognition||window.webkitSpeechRecognition)?`<label><input type="checkbox" id="sawVo" ${SAW.voice?'checked':''}> Say "next" (try it)</label>`:''}</div>`;
  const $s=i=>el.querySelector(i);
  $s('#sawX').onclick=sawExit;
  $s('#sawGo').onclick=()=>sawNext(true);
  $s('#sawB').onclick=()=>{ if(SAW.i>0){ SAW.i--; sawDraw(true); } };
  $s('#sawR').onclick=sawSpeak;
  $s('#sawS').onclick=()=>sawNext(false);
  $s('#sawSnd').onchange=e=>{ SAW.sound=e.target.checked; lsSet('dsf-saw-sound',SAW.sound); if(!SAW.sound&&window.speechSynthesis) speechSynthesis.cancel(); else sawSpeak(); };
  if($s('#sawVo')) $s('#sawVo').onchange=e=>sawVoice(e.target.checked);
  if(speak) sawSpeak();
}
function sawNext(mark){
  const s=SAW.steps[SAW.i]; if(mark&&s&&!store[s.id]) setMark(s.id,true);
  if(navigator.vibrate&&mark) navigator.vibrate(30);
  let j=SAW.i+1; while(j<SAW.steps.length && store[SAW.steps[j].id]) j++;
  SAW.i=j; sawDraw(true);
}
function sawVoice(on){
  SAW.voice=on;
  if(!on){ if(SAW.rec){ const r=SAW.rec; SAW.rec=null; try{ r.stop(); }catch(e){} } return; }
  const R=window.SpeechRecognition||window.webkitSpeechRecognition; if(!R) return;
  const r=new R(); r.lang='en-US'; r.continuous=true; r.interimResults=false; SAW.rec=r;
  r.onresult=ev=>{ const t=ev.results[ev.results.length-1][0].transcript.toLowerCase().trim();
    if(/\b(next|done|cut)\b/.test(t)) sawNext(true); else if(/\b(back|previous)\b/.test(t)){ if(SAW.i>0){ SAW.i--; sawDraw(true); } } else if(/\b(again|repeat|what)\b/.test(t)) sawSpeak(); };
  r.onend=()=>{ if(SAW&&SAW.voice&&SAW.rec===r){ try{ r.start(); }catch(e){} } };
  r.onerror=e=>{ if(e.error==='not-allowed'||e.error==='service-not-allowed'){ SAW.voice=false; SAW.rec=null; sawDraw(false); alertMsg('The mic is blocked — allow it for DSF Shop to use voice.'); } };
  try{ r.start(); }catch(e){}
}
function sawExit(){
  if(!SAW) return; sawVoice(false); if(window.speechSynthesis) speechSynthesis.cancel();
  try{ SAW.lock&&SAW.lock.release(); }catch(e){}
  SAW=null; const el=document.getElementById('saw'); if(el) el.remove(); document.body.style.overflow=''; route(true);
}
document.addEventListener('visibilitychange',()=>{ if(SAW&&document.visibilityState==='visible'&&navigator.wakeLock) navigator.wakeLock.request('screen').then(l=>{ if(SAW) SAW.lock=l; }).catch(()=>{}); });
