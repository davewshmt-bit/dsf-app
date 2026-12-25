/* ---- connect to Firebase (sign-in + database) ---- */
const OWNER='davewshmt@gmail.com';
const CFG={apiKey:"AIzaSyDGO1eewjeao061-Q_XmP711mF4sUoCriU",authDomain:"dsf-app-6a8f1.firebaseapp.com",projectId:"dsf-app-6a8f1",storageBucket:"dsf-app-6a8f1.firebasestorage.app",messagingSenderId:"784692220721",appId:"1:784692220721:web:99d8b4542b8236dfe55610"};
var FS=null, AUTH=null, unsubJobs=null, acctNote='';
function saveFile(name,data,type){
  const url=URL.createObjectURL(new Blob([data],{type:type||'application/octet-stream'}));
  const a=document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}
const packJob=j=>{ const {id,...rest}=j; return {json:JSON.stringify(rest), name:rest.name||id, order:rest.order??99}; };
const unpackJob=(id,d)=>{ try{ return d&&d.json ? {id,...JSON.parse(d.json)} : {id,...d}; }catch(e){ return {id}; } };
function adapt(fs){
  const doc=p=>{ const r=fs.doc(p);
    if(p.startsWith('jobs/')) return { update:async o=>{ const sn=await r.get(); const cur=unpackJob(r.id,sn.data()); await r.set(packJob({...cur,...o})); } };
    return {
    onSnapshot:(ok,err)=>r.onSnapshot(sn=>ok({exists:sn.exists,data:()=>sn.data()}),err),
    update:o=>r.set(o,{merge:true}), set:o=>r.set(o) }; };
  return {doc, collection:p=>({onSnapshot:(ok,err)=>fs.collection(p).onSnapshot(sn=>ok({docs:sn.docs.map(d=>({id:d.id,data:()=>d.data()}))}),err)})};
}
function acctBar(){
  if(!AUTH||!AUTH.currentUser) return '';
  return `<button class="sawbtn" id="newJob" style="margin-top:18px">+ New job</button><button class="sawbtn ghostbtn" id="msBtn">Field measure (beta)</button><div class="acct"><button id="expBtn">Back up jobs</button><button id="impBtn">Import jobs file</button><button id="outBtn">Sign out</button></div><div class="acctmsg" id="acctmsg">${esc(acctNote)}</div>
    <input type="file" id="impFile" accept=".json,application/json" hidden>`;
}
function bindAcct(){
  { const mb=document.getElementById('msBtn'); if(mb) mb.onclick=openMeasure; }
  const $i=id=>document.getElementById(id), say=t=>{ acctNote=t; const m=$i('acctmsg'); if(m) m.textContent=t; };
  if($i('signinBtn')) $i('signinBtn').onclick=async()=>{
    const p=new firebase.auth.GoogleAuthProvider(); say('');
    try{ await AUTH.signInWithPopup(p); }
    catch(e){ if(e&&/popup|operation-not-supported/.test(e.code||'')){ try{ await AUTH.signInWithRedirect(p); }catch(e2){ say("Couldn't sign in — try again."); } }
      else if(!(e&&e.code==='auth/cancelled-popup-request')) say("Couldn't sign in — try again."); }
  };
  if($i('outBtn')) $i('outBtn').onclick=()=>AUTH.signOut();
  if($i('newJob')) $i('newJob').onclick=openNewJob;
  if($i('impBtn')) $i('impBtn').onclick=()=>$i('impFile').click();
  if($i('impFile')) $i('impFile').onchange=async ev=>{
    const f=ev.target.files[0]; ev.target.value=''; if(!f) return; say('Checking the file…');
    let d,jobs,lists; const bad=e=>"That file didn't import ("+((e&&(e.code||e.message))||'unknown')+"). Send Claude a screenshot.";
    try{
      d=JSON.parse(await f.text()); jobs=d.jobs||(d.cabs?[d]:[]); lists=Object.keys(SHOP).filter(t=>Array.isArray(d[t])&&d[t].length);
      const okId=x=>x&&typeof x.id==='string'&&x.id&&!x.id.includes('/');
      if((!jobs.length&&!lists.length) || jobs.some(j=>!okId(j)||!Array.isArray(j.cabs)) || lists.some(t=>d[t].some(x=>!okId(x)||!x.name))) throw new Error('not a jobs file');
    }catch(e){ say(bad(e)+' Nothing was changed.'); return; }
    // Back up first. If that can't be done, nothing gets imported.
    let now, backed=''; say('Backing up first…');
    try{ now=await readAll({source:'server'}); if(now.jobs.length||Object.keys(SHOP).some(t=>now[t].length)){ saveBackup(now,' before import'); backed='Backup sent to your Downloads. '; } }
    catch(e){ say("Couldn't back up first, so nothing was imported. Check the Wi-Fi and try again."); return; }
    say(backed+'Importing…');
    try{
      const did=[];
      for(const j of jobs) await FS.doc('jobs/'+j.id).set(packJob(j));
      for(const [id,marks] of Object.entries(d.checks||{})) await FS.doc('checks/'+id).set({marks},{merge:true});
      if(jobs.length) did.push(jobs.map(j=>j.name||j.id).join(', '));
      for(const t of lists){ // a starter file only adds, so importing it twice can't reset the counts
        const have=new Set(now[t].map(x=>x.id)), add=d[t].filter(x=>!(d.addOnly&&have.has(x.id)));
        await Promise.all(add.map(x=>FS.doc(t+'/'+x.id).set(shClean(t,x))));
        did.push(add.length+' '+t+' items'+(add.length<d[t].length?' ('+(d[t].length-add.length)+' already there, left alone)':''));
      }
      say(backed+'Imported '+did.join(', ')+'.');
    }catch(e){ say(backed+bad(e)); }
  };
  if($i('expBtn')) $i('expBtn').onclick=async()=>{
    try{ saveBackup(await readAll(),''); say('Backup saved to your Downloads.'); }
    catch(e){ say("Couldn't make the backup — try again."); }
  };
}
/* Everything in the app: jobs, checkmarks, inventory and shopping. The file goes back in through Import jobs file. */
async function readAll(opt){
  const [js,cs,...ls]=await Promise.all(['jobs','checks',...Object.keys(SHOP)].map(c=>FS.collection(c).get(opt).catch(e=>{ if(SHOP[c]&&e&&e.code==='permission-denied') return {docs:[]}; throw e; })));
  const out={jobs:js.docs.map(d=>unpackJob(d.id,d.data())), checks:Object.fromEntries(cs.docs.map(d=>[d.id,d.data().marks||{}]))};
  Object.keys(SHOP).forEach((t,i)=>out[t]=ls[i].docs.map(d=>({...d.data(),id:d.id})));
  return out;
}
function saveBackup(out,tag){
  const d=new Date(), p=n=>String(n).padStart(2,'0');
  saveFile('DSF jobs backup'+tag+' '+localDay()+' '+p(d.getHours())+p(d.getMinutes())+'.json', JSON.stringify(out,null,1), 'application/json');
}
function listenJobs(){
  const timer=setTimeout(()=>{ if(!JOB){ dbState='slow'; route(true); } },10000);
  unsubJobs=FS.collection('jobs').onSnapshot(sn=>{
    clearTimeout(timer);
    JOBS=sn.docs.map(d=>unpackJob(d.id,d.data())).filter(j=>Array.isArray(j.cabs)).sort((a,b)=>(a.order??99)-(b.order??99)||String(a.name).localeCompare(String(b.name)));
    if(!JOBS.length){ JOB=null; dbState='empty'; route(true); return; }
    dbState='ok';
    const want=(JOB&&JOB.id)||lsGet('dsf-job',null), j=JOBS.find(x=>x.id===want)||JOBS.find(x=>!isDone(x))||JOBS[0];
    if(MS && JOB && j.id===JOB.id && JOB.measure) j.measure=JOB.measure;
    if(!JOB || JOB.id!==j.id) openJob(j); else JOB=j;
    if(!ED&&!AD&&!SAW&&!NJ&&!WL&&!SK&&!MS) route(true);
  }, ()=>{ clearTimeout(timer); if(!JOB){ dbState='slow'; route(true); } });
}
(()=>{
  if(!window.firebase){ dbState='off'; route(true); return; }
  firebase.initializeApp(CFG); AUTH=firebase.auth(); FS=firebase.firestore();
  FS.enablePersistence({synchronizeTabs:true}).catch(()=>{});
  AUTH.getRedirectResult().catch(()=>{});
  AUTH.onAuthStateChanged(u=>{
    if(unsubJobs){ unsubJobs(); unsubJobs=null; } if(unsubChk){ unsubChk(); unsubChk=null; } stopShop(); acctNote='';
    if(!u){ db=null; JOB=null; JOBS=[]; dbState='signin'; location.hash='home'; route(true); return; }
    if((u.email||'').toLowerCase()!==OWNER){ db=null; JOB=null; dbState='wrong'; route(true); return; }
    db=adapt(FS); dbState='loading'; route(true); listenJobs(); listenShop();
  });
})();
if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(()=>{});
addEventListener('hashchange',()=>{ ED=null; AD=null; NJ=null; WL=null; acctNote=''; shClose(); });
