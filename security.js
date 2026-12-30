(()=>{
'use strict';
if(top!==self){document.body.textContent='Affichage dans un cadre refusé.';return}
const $=id=>document.getElementById(id),V='plan-vault',enc=new TextEncoder();
const b64=u=>{let s='';new Uint8Array(u).forEach(c=>s+=String.fromCharCode(c));return btoa(s)};
const un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const derive=async(pw,salt)=>crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},
  await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},true,['encrypt','decrypt']);
const open=async(v,k)=>JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(v.iv)},k,un(v.data))));
const RK=/^([0-9A-F]{4}-){9}[0-9A-F]{4}$/,norm=t=>(t.toUpperCase().replace(/[^0-9A-F]/g,'').match(/.{1,4}/g)||[]).join('-');
const rkey=async c=>crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode(c)),'AES-GCM',false,['encrypt','decrypt']);
const wrap=async c=>{const iv=crypto.getRandomValues(new Uint8Array(12));return{iv:b64(iv),data:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},await rkey(c),await crypto.subtle.exportKey('raw',key)))}};
const unwrap=async(rec,c)=>crypto.subtle.importKey('raw',await crypto.subtle.decrypt({name:'AES-GCM',iv:un(rec.iv)},await rkey(c),un(rec.data)),'AES-GCM',true,['encrypt','decrypt']);
let rec,key,salt,mem={},queue=Promise.resolve(),fails=0;
let pending=false;
const persist=()=>{if(pending)return queue;pending=true;return queue=queue.then(async()=>{
  pending=false;
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(mem)));
  localStorage.setItem(V,JSON.stringify({salt:b64(salt),iv:b64(iv),data:b64(data),rec}));
  dispatchEvent(new Event('vaultsaved'));
}).catch(()=>alert('Enregistrement impossible sur cet appareil.'))};
window.store={getItem:k=>mem[k]??null,setItem:(k,v)=>{if(mem[k]===String(v))return;mem[k]=String(v);if(k!=='plan-test')persist()},removeItem:k=>{delete mem[k]}};
// Validation des données restaurées : seuls les types attendus sont gardés
const clean=(x,d=0)=>{
  if(d>6)throw 0;
  if(Array.isArray(x))return x.slice(0,2000).map(y=>clean(y,d+1));
  if(x&&typeof x==='object')return Object.fromEntries(Object.entries(x).filter(([k])=>!['__proto__','constructor','prototype'].includes(k)).map(([k,y])=>[k,clean(y,d+1)]));
  return typeof x==='string'?x.slice(0,200):typeof x==='number'&&Number.isFinite(x)?x:null;
};
const valid=o=>o&&Array.isArray(o.plan)&&o.plan.every(p=>p&&typeof p.name==='string'&&Number.isFinite(p.id)&&Array.isArray(p.tasks))&&o.budget&&typeof o.budget==='object'&&['src','secs','invs','avs'].every(k=>o.budget[k]===undefined||Array.isArray(o.budget[k]));
const saved=()=>localStorage.getItem(V);
const first=!saved();
$('pw2').hidden=!first;$('pw2').required=first;$('wipe').hidden=first;
$('lmsg').textContent=first?'Créez un mot de passe (8 caractères minimum). Il chiffre vos données et ne peut pas être récupéré.':'Saisissez votre mot de passe.';
$('lf').onsubmit=async e=>{
  e.preventDefault();const pw=$('pw').value,btn=e.target.querySelector('button');
  if(first&&(pw.length<8||pw!==$('pw2').value)){$('lmsg').textContent='Il faut 8 caractères minimum, identiques dans les deux champs.';return}
  btn.disabled=true;
  try{
    if(first){
      salt=crypto.getRandomValues(new Uint8Array(16));key=await derive(pw,salt);
      for(const k of ['plan','plan-budget']){const v=localStorage.getItem(k);if(v)mem[k]=v}
      await persist();if(saved()){localStorage.removeItem('plan');localStorage.removeItem('plan-budget')}
    }else{const v=JSON.parse(saved());salt=un(v.salt);rec=v.rec;key=await derive(pw,salt);mem=await open(v,key)}
  }catch(err){
    await new Promise(r=>setTimeout(r,Math.min(30000,1000*2**fails++)));
    btn.disabled=false;$('lmsg').textContent='Mot de passe incorrect.';return;
  }
  e.target.reset();enter();
};
const enter=()=>{
  $('lock').hidden=true;document.querySelector('main').hidden=false;
  const s=document.createElement('script');s.src='app.js';s.onload=()=>{const x=document.createElement('script');x.src='extra.js';document.body.append(x)};document.body.append(s);
  watch();
};
$('forgot').hidden=first;
$('forgot').onclick=()=>{$('rf').hidden=!$('rf').hidden};
$('rf').onsubmit=async e=>{
  e.preventDefault();const c=norm($('rk').value),pw=$('npw').value,say=t=>$('lmsg').textContent=t;
  if(pw.length<8||pw!==$('npw2').value){say('Nouveau mot de passe : 8 caractères minimum, identiques.');return}
  const v=JSON.parse(saved());
  if(!v.rec){say('Aucune clé de secours n’a été créée sur cet appareil.');return}
  try{mem=await open(v,await unwrap(v.rec,c))}catch(err){say('Clé de secours incorrecte.');return}
  salt=crypto.getRandomValues(new Uint8Array(16));key=await derive(pw,salt);rec=await wrap(c);await persist();
  e.target.reset();enter();
};
$('mkrk').onclick=async()=>{
  const c=norm([...crypto.getRandomValues(new Uint8Array(20))].map(x=>x.toString(16).padStart(2,'0')).join(''));
  rec=await wrap(c);await persist();
  $('rkout').textContent=c;$('rkmsg').textContent='Notez cette clé sur papier maintenant : elle ne sera plus affichée. Elle remplace toute clé précédente.';
};
let armed=false;
$('wipe').onclick=()=>{if(!armed){armed=true;$('wipe').textContent='Confirmer : toutes les données seront perdues';return}localStorage.removeItem(V);location.reload()};
const lock=()=>queue.then(()=>location.reload());
function watch(){
  let t,hidden=0;const reset=()=>{clearTimeout(t);t=setTimeout(lock,180000)};
  ['pointerdown','keydown','input','scroll'].forEach(n=>addEventListener(n,reset,true));reset();
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hidden=Date.now();else if(hidden&&Date.now()-hidden>60000)lock()});
}
$('lockbtn').onclick=lock;
$('bkshow').onclick=async()=>{
  await queue;$('bk').value=saved();$('bk').select();
  try{await navigator.clipboard.writeText(saved());$('bkmsg').textContent='Sauvegarde chiffrée copiée.'}catch(e){$('bkmsg').textContent='Sélectionnez le texte et copiez-le.'}
};
$('bkdl').onclick=async()=>{
  await queue;const a=document.createElement('a'),u=URL.createObjectURL(new Blob([saved()],{type:'application/octet-stream'}));
  a.href=u;a.download='planificateur-sauvegarde-'+new Date().toISOString().slice(0,10)+'.planif';document.body.append(a);a.click();a.remove();localStorage.setItem('plan-lastbk',Date.now());
  setTimeout(()=>URL.revokeObjectURL(u),10000);$('bkmsg').textContent='Fichier chiffré téléchargé.';
};
$('bkfile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  if(f.size>5e6){$('bkmsg').textContent='Fichier trop volumineux.';return}
  $('bk').value=await f.text();sure=false;e.target.value='';
  $('bkmsg').textContent='Fichier chargé. Saisissez son mot de passe ou sa clé de secours, puis touchez deux fois « Restaurer la sauvegarde ».';
};
let sure=false;$('bk').oninput=()=>sure=false;
$('bkload').onclick=async()=>{
  let o;
  try{
    o=JSON.parse($('bk').value);
    if(o.data){const t=$('bkpw').value,n=norm(t);const m=await open(o,o.rec&&RK.test(n)?await unwrap(o.rec,n):await derive(t,un(o.salt)));o={plan:JSON.parse(m.plan||'[]'),budget:JSON.parse(m['plan-budget']||'{}')}}
    o=clean(o);if(!valid(o))throw 0;
  }catch(e){$('bkmsg').textContent='Sauvegarde illisible : vérifiez le texte et le mot de passe.';return}
  if(!sure){sure=true;$('bkmsg').textContent='Vos données actuelles seront remplacées. Touchez encore pour confirmer.';return}
  mem.plan=JSON.stringify(o.plan);mem['plan-budget']=JSON.stringify(o.budget);await persist();
  const q=JSON.parse(localStorage.getItem('plan-pend')||'null');if(q&&q[2]===$('bk').value)localStorage.setItem(q[0],q[1]);
  location.reload();
};
let prompt_;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt_=e;$('install').hidden=false});
$('install').onclick=()=>{prompt_?.prompt();$('install').hidden=true};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
