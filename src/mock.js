(()=>{
 const data={jobs:{}, checks:{}, shopping:{}, inventory:{}}; window.__data=data; let user=null; const authL=[]; const L=[];
 const fire=()=>L.forEach(f=>f());
 const docRef=p=>{ const [c,id]=p.split('/'); return {
   onSnapshot(ok){ const f=()=>ok({exists:!!data[c][id],data:()=>data[c][id]}); L.push(f); f(); return ()=>{}; },
   async get(){ return {data:()=>data[c][id]}; }, async delete(){ delete data[c][id]; fire(); }, get id(){return id;}, async update(o){ if(!data[c][id]) throw {code:'not-found'}; const n={...data[c][id]}; for(const k in o) n[k]=o[k]&&o[k].__inc!=null?(n[k]||0)+o[k].__inc:JSON.parse(JSON.stringify(o[k])); data[c][id]=n; fire(); }, async set(o,opt){ const nested=v=>Array.isArray(v)?v.some(x=>Array.isArray(x)||nested(x)):(v&&typeof v==='object'?Object.values(v).some(nested):false); if(nested(o)) throw {code:'invalid-argument'}; if(opt&&opt.merge){ const cur=data[c][id]||{}; for(const k in o){ cur[k]= (typeof o[k]==='object'&&!Array.isArray(o[k])&&cur[k]&&typeof cur[k]==='object')?{...cur[k],...o[k]}:o[k]; } data[c][id]=cur; } else data[c][id]=JSON.parse(JSON.stringify(o)); fire(); } }; };
 const coll=c=>({ onSnapshot(ok){ const f=()=>ok({docs:Object.keys(data[c]).map(id=>({id,data:()=>data[c][id]}))}); L.push(f); f(); return ()=>{}; },
   async get(opt){ if(opt&&opt.source==='server'&&window.__offline) throw {code:'unavailable'}; return {docs:Object.keys(data[c]).map(id=>({id,data:()=>data[c][id]}))}; } });
 const auth={ get currentUser(){return user;}, onAuthStateChanged(f){authL.push(f); setTimeout(()=>f(user),0);}, async getRedirectResult(){},
   async signInWithPopup(){ user={email:'davewshmt@gmail.com'}; authL.forEach(f=>f(user)); }, async signOut(){ user=null; authL.forEach(f=>f(null)); } };
 const fa=()=>auth; fa.GoogleAuthProvider=function(){};
 window.firebase={initializeApp(){}, auth:fa, firestore:Object.assign(()=>({doc:docRef, collection:coll, enablePersistence:async()=>{}}),{FieldValue:{increment:n=>({__inc:n})}})};
})();
