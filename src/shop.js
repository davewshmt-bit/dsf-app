/* ===== Shop lists: Inventory + Shopping (inventory/<id>, shopping/<id>). The items live in Firestore only, never in this public repo. ===== */
var SHOP={
  shopping:{key:'group', cls:'shbuy', first:'next', add:'Add something to buy', groups:[['next','Buy next'],['saving','Saving for'],['hold','On hold or undecided'],['someday','Someday'],['bought','Bought']]},
  inventory:{key:'cat', cls:'shinv', first:'other', add:'Add something in stock', groups:[['slides','Drawer slides'],['hinges','Hinges and plates'],['level','Levelers'],['sheets','Sheet goods'],['other','Other']]}
};
var shData={shopping:null,inventory:null}, shErr={}, shTxt={shopping:{},inventory:{}}, shUnsub=[], shToastT=null;
var shNum=v=>{ const s=String(v??'').replace(/[^0-9.]/g,''); return s===''||isNaN(+s)?null:+s; };
var shIsN=v=>typeof v==='number'&&isFinite(v);
var shQ=x=>shIsN(x.qty)&&x.qty>=1?x.qty:1;   // shopping quantity, 1 when not set
var shTot=x=>shIsN(x.price)?x.price*shQ(x):null;   // price is per item
var shMoney=n=>'$'+n.toLocaleString('en-US',{maximumFractionDigits:2});
var localDay=()=>{ const d=new Date(), p=n=>String(n).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); };
var shDay=s=>{ const m=/^(\d+)-(\d+)-(\d+)$/.exec(s||''); return m?`${+m[2]}/${+m[3]}/${m[1]}`:''; };
var shRef=(t,id)=>FS.doc(t+'/'+id);
var shIn=(t,g)=>(shData[t]||[]).filter(x=>x[SHOP[t].key]===g).sort((a,b)=>g==='bought'?String(b.boughtOn||'').localeCompare(a.boughtOn||''):(a.order??0)-(b.order??0));
var shEnd=(t,g)=>Math.max(-1,...shIn(t,g).map(x=>x.order??0))+1;
/* Only known fields go in, and a stray group lands somewhere visible. */
function shClean(t,x){
  const c=SHOP[t], s=k=>String(x[k]??'').trim(), o={name:s('name'),model:s('model'),note:s('note'),order:shIsN(x.order)?x.order:0};
  o[c.key]=c.groups.some(g=>g[0]===x[c.key])?x[c.key]:c.first;
  if(t==='shopping'){ o.price=shIsN(x.price)?x.price:null; o.qty=shIsN(x.qty)&&x.qty>=1?Math.round(x.qty):1; o.boughtOn=s('boughtOn'); o.was=s('was'); }
  else { o.qty=shIsN(x.qty)?x.qty:null; o.unit=s('unit')||'each'; o.low=shIsN(x.low)?x.low:null; o.approx=!!x.approx; }
  return o;
}
/* Writes show on screen right away and sync when there's Wi-Fi, so nothing here waits on the network. */
function shWrite(p){ p.catch(()=>alertMsg("That didn't save. Try again.")); }
function shToast(t,undo){
  document.querySelectorAll('.shund').forEach(x=>x.remove()); clearTimeout(shToastT);
  const m=document.createElement('div'); m.className='toast shund'; m.setAttribute('role','status'); m.innerHTML=`<span>${esc(t)}</span><button>Undo</button>`;
  m.lastChild.onclick=()=>{ m.remove(); undo(); }; document.body.appendChild(m); shToastT=setTimeout(()=>m.remove(),6000);
}
function listenShop(){
  stopShop();
  shUnsub=Object.keys(SHOP).map(t=>FS.collection(t).onSnapshot(sn=>{
    if(sn.metadata&&sn.metadata.fromCache&&!sn.docs.length&&!shData[t]) return;
    shErr[t]=''; shData[t]=sn.docs.map(d=>({...d.data(),id:d.id})); if(curView()===t) shList(t);
  }, ()=>{ shErr[t]="Couldn't open this list. Check the Wi-Fi and reopen the app. If it keeps doing it, tell Claude."; if(curView()===t) shList(t); }));
}
function stopShop(){ shUnsub.forEach(f=>f()); shUnsub=[]; shData={shopping:null,inventory:null}; shErr={}; shClose(); }
function shopTile(){ return `<button class="tile wide" data-shop><svg viewBox="0 0 24 24"><path d="M3 8l9-5 9 5v13H3zM7 21v-9h10v9M7 15h10M7 18h10"/></svg><div><b>Shop</b><span>Inventory + Shopping</span></div></button>`; }
function bindShopTile(){ const b=main.querySelector('[data-shop]'); if(b) b.onclick=()=>{ const v=lsGet('dsf-last-shop',null); location.hash=SHOP[v]?v:'inventory'; }; }

function inventory(){ shopView('inventory'); }
function shopping(){ shopView('shopping'); }
function shopView(t){
  const c=SHOP[t], tx=shTxt[t];
  if(main.querySelector('#shL')?.dataset.t===t){ shList(t); return; }   // a sync must not wipe what's being typed
  main.innerHTML=`<div class="${c.cls}"><form class="shadd" id="shAdd"><input class="edin" id="shNew" autocomplete="off" aria-label="${c.add}" placeholder="${c.add}" value="${esc(tx.add)}"><button class="shgo">Add</button></form>
    <input class="edin shfind" id="shFind" type="search" autocomplete="off" aria-label="Search" placeholder="Search" value="${esc(tx.find)}">
    <button class="reset shpbtn" id="shPaste">Paste from Claude</button><div id="shL" data-t="${t}"></div><button class="reset" id="shCopy">Copy both lists for Claude</button></div>`;
  const q=i=>document.getElementById(i);
  q('shNew').oninput=e=>tx.add=e.target.value;
  q('shFind').oninput=e=>{ tx.find=e.target.value; shList(t); };
  q('shAdd').onsubmit=e=>{ e.preventDefault(); const name=q('shNew').value.trim(); if(!name) return;
    if(!shData[t]){ alertMsg('Still loading. Try again in a second.'); return; }
    const id='i'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    shWrite(shRef(t,id).set(shClean(t,{name,[c.key]:c.first,order:shEnd(t,c.first),qty:1})));
    q('shNew').value=tx.add=''; alertMsg(t==='shopping'?'Added to Buy next. Tap it for details.':'Added under Other. Tap it to set the count.'); };
  q('shCopy').onclick=()=>shCopyText(shText(),'Copied. Paste it into Claude.');
  q('shPaste').onclick=()=>shPaste(t);
  shList(t);
}
function shCopyText(s,ok){ const no=()=>alertMsg("Couldn't copy on this device."); try{ navigator.clipboard.writeText(s).then(()=>alertMsg(ok),no); }catch(e){ no(); } }
function shText(){
  return ['inventory','shopping'].map(t=>(t==='inventory'?'INVENTORY':'SHOPPING')+(shData[t]?'':' (not loaded)')+'\n'+SHOP[t].groups.map(([g,n])=>{ const r=shIn(t,g); return r.length?n+':\n'+r.map(x=>'- '+[x.name,x.model,
    t==='shopping'?[shQ(x)>1?'qty '+shQ(x):'',shIsN(x.price)?'about '+shMoney(x.price)+(shQ(x)>1?' each':''):''].filter(Boolean).join(' | '):(shIsN(x.qty)?(x.approx?'about ':'')+x.qty+' '+x.unit:'not counted'),x.boughtOn?'bought '+shDay(x.boughtOn):'',x.note].filter(Boolean).join(' | ')).join('\n'):''; }).filter(Boolean).join('\n')).join('\n\n');
}
function shRow(t,x){
  const got=x.group==='bought'&&t==='shopping', low=t==='inventory'&&shIsN(x.low)&&shIsN(x.qty)&&x.qty<=x.low;
  const right=t==='shopping'?`${shIsN(x.price)?`<span class="num">${shMoney(shTot(x))}</span>`:''}<button class="shtick" data-a="tick" aria-label="${got?'Put back on the list':'Mark bought'}: ${esc(x.name)}">✓</button>`
    : shIsN(x.qty)?`<div class="shstep"><button data-a="less" aria-label="One less ${esc(x.name)}">−</button><div><b class="num">${x.qty.toLocaleString('en-US')}</b><small>${x.approx?'about, ':''}${esc(x.unit||'each')}</small></div><button data-a="more" aria-label="One more ${esc(x.name)}">+</button></div>`
    : `<button class="edbtn ghost" data-a="open">Count it</button>`;
  return `<div class="shit${got?' got':''}" data-i="${esc(x.id)}"><button class="shopen" data-a="open"><b>${esc(x.name)}${t==='shopping'&&shQ(x)>1?` <span class="shq">× ${shQ(x)}</span>`:''}</b>${t==='shopping'&&shQ(x)>1&&shIsN(x.price)?`<span>${shMoney(x.price)} each</span>`:''}${low?'<span class="shlow">Running low</span>':''}${got&&x.boughtOn?`<span>Bought ${shDay(x.boughtOn)}</span>`:''}${x.note?`<span>${esc(x.note)}</span>`:''}</button><div class="shright">${right}</div>
    ${x.model?`<button class="shcopy" data-a="copy">${esc(x.model)}<i>Copy</i></button>`:''}</div>`;
}
function shList(t){
  const L=document.getElementById('shL'); if(!L||L.dataset.t!==t) return;
  const rows=shData[t], q=(shTxt[t].find||'').trim().toLowerCase();
  if(!rows){ L.innerHTML=`<div class="tip">${esc(shErr[t]||'Opening your list…')}</div>`; return; }
  L.innerHTML=SHOP[t].groups.map(([g,n])=>{
    const r=shIn(t,g).filter(x=>!q||[x.name,x.model,x.note].join(' ').toLowerCase().includes(q)); if(!r.length) return '';
    let s=''; if(t==='shopping'&&g!=='bought'){ const p=r.filter(x=>shIsN(x.price)), m=r.length-p.length; s=[p.length?'About '+shMoney(p.reduce((a,x)=>a+shTot(x),0)):'',m?m+' with no price':''].filter(Boolean).join(' + '); }
    return `<section class="shsec"><div class="banner"><span>${n}</span><span>${s}</span></div>${r.map(x=>shRow(t,x)).join('')}</section>`;
  }).join('')||`<div class="tip">${q?'Nothing matches that search.':'Nothing here yet. Add something above, or import the lists file Claude gave you from Home.'}</div>`;
  L.onclick=e=>{ const b=e.target.closest('[data-a]'); if(!b) return; const x=rows.find(y=>y.id===b.closest('[data-i]').dataset.i), a=b.dataset.a; if(!x) return;
    if(a==='open') shEdit(t,x);
    if(a==='copy') shCopyText(x.model,'Copied '+x.model);
    if(a==='more'||a==='less'){ const d=a==='more'?1:-Math.min(1,x.qty); if(d) shWrite(shRef(t,x.id).update({qty:firebase.firestore.FieldValue.increment(d)})); }
    if(a==='tick'){ const back=x.group==='bought', g=back?(x.was&&x.was!=='bought'?x.was:'next'):'bought', old={group:x.group,was:x.was||'',boughtOn:x.boughtOn||''};
      shWrite(shRef(t,x.id).update(back?{group:g,boughtOn:''}:{group:g,was:x.group,boughtOn:localDay()}));
      shToast(back?'Back on the list.':'Marked bought.',()=>shWrite(shRef(t,x.id).update(old))); }
  };
}
function shClose(){ document.getElementById('she')?.remove(); }
function shEdit(t,x){
  shClose(); const c=SHOP[t]; let g=x[c.key], arm=false;
  const el=document.createElement('div'); el.id='she'; el.className='ed '+c.cls; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Edit item');
  const inp=(k,l,extra)=>`<label class="edf">${l}<input data-f="${k}" autocomplete="off" value="${esc(x[k])}" ${extra||''}></label>`;
  el.innerHTML=`<div class="mtop"><b>Edit item</b><button class="sawx" data-x aria-label="Close">✕</button></div>${inp('name','Name')}${inp('model','Model number')}
    ${t==='shopping'?`<div class="shtwo">${inp('price','Rough price, each','inputmode="decimal" placeholder="$"')}<label class="edf">Quantity<input data-f="qty" autocomplete="off" inputmode="numeric" value="${shQ(x)}"></label></div>`:`<div class="shtwo">${inp('qty','Count','inputmode="decimal"')}${inp('unit','Unit','placeholder="each, pair, sheets"')}</div>${inp('low','Running low at or under','inputmode="decimal" placeholder="Leave blank to skip"')}`}
    <div class="edlab">Group</div><div class="edchips">${c.groups.map(([k,n])=>`<button class="edchip${k===g?' on':''}" data-g="${k}">${n}</button>`).join('')}</div>
    <label class="edf">Note<textarea data-f="note" rows="3">${esc(x.note)}</textarea></label>
    ${g==='bought'?'':'<div class="edrow"><button class="edbtn ghost" data-mv="-1">Move up</button><button class="edbtn ghost" data-mv="1">Move down</button></div>'}
    <div class="edrow" style="margin-top:22px"><button class="edbtn" data-save>Save</button><button class="edbtn ghost" data-x>Cancel</button><button class="edbtn ghost del" data-del>Delete</button></div>`;
  document.body.appendChild(el);
  const v=k=>el.querySelector(`[data-f="${k}"]`).value.trim(), $=s=>el.querySelector(s);
  el.querySelectorAll('[data-x]').forEach(b=>b.onclick=shClose);
  el.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{ g=b.dataset.g; el.querySelectorAll('[data-g]').forEach(z=>z.classList.toggle('on',z===b)); });
  el.querySelectorAll('[data-mv]').forEach(b=>b.onclick=()=>{ const d=+b.dataset.mv, r=shIn(t,x[c.key]), i=r.findIndex(y=>y.id===x.id), j=i+d;
    if(i<0||j<0||j>=r.length){ alertMsg(d<0?'Already at the top.':'Already at the bottom.'); return; }
    [r[i],r[j]]=[r[j],r[i]]; r.forEach((y,n)=>{ if(y.order!==n) shWrite(shRef(t,y.id).update({order:n})); }); alertMsg(d<0?'Moved up.':'Moved down.'); });
  $('[data-save]').onclick=()=>{ if(!v('name')){ $('[data-f="name"]').focus(); return; }
    const p={name:v('name'),model:v('model'),note:v('note')};
    if(g!==x[c.key]){ p[c.key]=g; p.order=shEnd(t,g); if(t==='shopping'){ p.boughtOn=g==='bought'?localDay():''; if(g==='bought') p.was=x.group; } }
    if(t==='shopping'){ p.price=shNum(v('price')); const n=shNum(v('qty')); p.qty=n>=1?Math.round(n):1; }
    else { p.unit=v('unit')||'each'; p.low=shNum(v('low')); if(v('qty')!==String(x.qty??'')){ p.qty=shNum(v('qty')); p.approx=false; } }   // an untouched count is left alone
    shWrite(shRef(t,x.id).update(p)); shClose(); };
  $('[data-del]').onclick=e=>{ const b=e.currentTarget; if(!arm){ arm=true; b.classList.add('arm'); b.textContent='Tap again to delete'; setTimeout(()=>{ arm=false; b.classList.remove('arm'); b.textContent='Delete'; },3000); return; }
    const {id,...old}=(shData[t]||[]).find(y=>y.id===x.id)||x; shWrite(shRef(t,id).delete()); shClose(); shToast('Deleted '+x.name+'.',()=>shWrite(shRef(t,id).set(old))); };
}
/* ===== Paste from Claude: reads the same text "Copy both lists for Claude" makes, and only ADDS items.
   "SHOPPING"/"INVENTORY" picks the list, "Buy next:" etc. picks the group, "- name | model | about $499 | note" is an item.
   With no headers, items go to the first group of the list on screen. Names already on that list are skipped. ===== */
function shParse(s,t0){
  let t=t0, g=SHOP[t0].first; const out=[];
  const lists={shopping:'shopping',inventory:'inventory'}, low=x=>x.toLowerCase();
  for(let line of String(s||'').replace(/\r/g,'').split('\n')){
    line=line.trim(); if(!line) continue;
    const head=low(line).replace(/\(not loaded\)/,'').replace(/:$/,'').trim();
    if(lists[head]){ t=lists[head]; g=SHOP[t].first; continue; }
    const grp=SHOP[t].groups.find(([,n])=>low(n)===head); if(grp&&!line.includes('|')){ g=grp[0]; continue; }
    if(/:$/.test(line)&&!line.includes('|')) continue;   // some other heading
    const f=line.replace(/^[-*•]\s*/,'').split('|').map(x=>x.trim()).filter(Boolean); if(!f.length||!f[0]) continue;
    const x={name:f[0],model:'',note:'',[SHOP[t].key]:g}, rest=[]; let i=1;
    const isMoney=v=>/^(about\s+)?\$\s*[\d,]+(\.\d+)?(\s+each)?$/i.test(v), isQs=v=>/^(qty|quantity)\s*:?\s*\d+$/i.test(v), isQty=v=>/^(about\s+)?[\d,]+(\.\d+)?(\s+[a-z]+){0,2}$/i.test(v)||/^not counted$/i.test(v), isBought=v=>/^bought\s+\d+\/\d+\/\d+$/i.test(v);
    if(f[1]&&!isMoney(f[1])&&!isBought(f[1])&&!(t==='shopping'&&isQs(f[1]))&&!(t==='inventory'&&isQty(f[1]))&&f[1].length<=32&&!/\.$/.test(f[1])&&/\d/.test(f[1])){ x.model=f[1]; i=2; }
    for(;i<f.length;i++){ const v=f[i];
      if(t==='shopping'&&x.price==null&&isMoney(v)) x.price=shNum(v.replace(/about|each/ig,''));
      else if(t==='shopping'&&x.qty===undefined&&isQs(v)) x.qty=shNum(v);
      else if(t==='inventory'&&x.qty===undefined&&isQty(v)){ if(/^not counted$/i.test(v)) x.qty=null; else { const m=/^(about\s+)?([\d,.]+)\s*(.*)$/i.exec(v); x.approx=!!m[1]; x.qty=shNum(m[2]); x.unit=m[3]||'each'; } }
      else if(t==='shopping'&&isBought(v)){ const m=/(\d+)\/(\d+)\/(\d+)/.exec(v), p=n=>String(n).padStart(2,'0'); x.boughtOn=`${m[3]}-${p(m[1])}-${p(m[2])}`; }
      else rest.push(v); }
    x.note=rest.join(' '); if(t==='shopping'&&g==='bought'&&!x.boughtOn) x.boughtOn=localDay();
    out.push({t,x});
  }
  return out;
}
function shPaste(t0){
  shClose(); if(!shData.shopping||!shData.inventory){ alertMsg('Still loading. Try again in a second.'); return; }
  const el=document.createElement('div'); el.id='she'; el.className='ed '+SHOP[t0].cls; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Paste from Claude');
  el.innerHTML=`<div class="mtop"><b>Paste from Claude</b><button class="sawx" data-x aria-label="Close">✕</button></div>
    <label class="edf">Copy the box Claude gave you, then paste it here<textarea id="shPt" rows="6" placeholder="Long-press here and tap Paste"></textarea></label>
    <div id="shPv" class="shpv"></div>
    <div class="edrow" style="margin-top:18px"><button class="edbtn" id="shPgo" disabled>Add</button><button class="edbtn ghost" data-x>Cancel</button></div>`;
  document.body.appendChild(el);
  const ta=el.querySelector('#shPt'), pv=el.querySelector('#shPv'), go=el.querySelector('#shPgo'); let todo=[];
  el.querySelectorAll('[data-x]').forEach(b=>b.onclick=shClose);
  const name=(t,g)=>(t==='shopping'?'Shopping':'Inventory')+' › '+SHOP[t].groups.find(z=>z[0]===g)[1];
  const show=()=>{
    const all=shParse(ta.value,t0), have=t=>new Set((shData[t]||[]).map(y=>y.name.trim().toLowerCase())), seen={shopping:have('shopping'),inventory:have('inventory')}, skip=[];
    todo=all.filter(({t,x})=>{ const k=x.name.toLowerCase(); if(seen[t].has(k)){ skip.push(x.name); return false; } seen[t].add(k); return true; });
    pv.innerHTML=!ta.value.trim()?'':(todo.length?`<div class="edlab">Will add ${todo.length===1?'1 item':todo.length+' items'}</div>`+todo.map(({t,x})=>{ const k=SHOP[t].key;
        return `<div class="shit"><div class="shopen"><b>${esc(x.name)}</b><span>${esc(name(t,x[k]))}${x.model?' · '+esc(x.model):''}${t==='shopping'&&shQ(x)>1?' · qty '+shQ(x):''}${shIsN(x.price)?' · '+shMoney(x.price)+(t==='shopping'&&shQ(x)>1?' each':''):''}${t==='inventory'&&shIsN(x.qty)?' · '+(x.approx?'about ':'')+x.qty+' '+esc(x.unit):''}</span>${x.note?`<span>${esc(x.note)}</span>`:''}</div></div>`; }).join('')
      :'<div class="tip">Nothing new to add in that text.</div>')+(skip.length?`<div class="tip">Already on your list, so skipped: ${esc(skip.join(', '))}</div>`:'');
    go.disabled=!todo.length; go.textContent=todo.length>1?`Add ${todo.length} items`:'Add';
  };
  ta.oninput=show;
  try{ navigator.clipboard.readText().then(s=>{ if(s&&!ta.value){ ta.value=s; show(); } },()=>{}); }catch(e){}
  go.onclick=()=>{ if(!todo.length) return; const ids=[], end={};
    todo.forEach(({t,x},n)=>{ const k=SHOP[t].key, key=t+x[k]; end[key]=end[key]??shEnd(t,x[k]);
      const id='i'+Date.now().toString(36)+n+Math.random().toString(36).slice(2,6); ids.push([t,id]);
      shWrite(shRef(t,id).set(shClean(t,{...x,order:end[key]++}))); });
    shClose(); shToast(todo.length===1?'Added '+todo[0].x.name+'.':'Added '+todo.length+' items.',()=>ids.forEach(([t,id])=>shWrite(shRef(t,id).delete()))); };
}
