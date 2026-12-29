(()=>{
'use strict';
if(top!==self){document.body.textContent='Affichage dans un cadre refusé.';return}
const $=id=>document.getElementById(id),V='plan-vault',enc=new TextEncoder();
const b64=u=>{let s='';new Uint8Array(u).forEach(c=>s+=String.fromCharCode(c));return btoa(s)};
const un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const derive=async(pw,salt)=>crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},
  await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const open=async(v,k)=>JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(v.iv)},k,un(v.data))));
let key,salt,mem={},queue=Promise.resolve(),fails=0;
const persist=()=>queue=queue.then(async()=>{
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(mem)));
  localStorage.setItem(V,JSON.stringify({salt:b64(salt),iv:b64(iv),data:b64(data)}));
}).catch(()=>alert('Enregistrement impossible sur cet appareil.'));
window.store={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v);if(k!=='plan-test')persist()},removeItem:k=>{delete mem[k]}};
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
    }else{const v=JSON.parse(saved());salt=un(v.salt);key=await derive(pw,salt);mem=await open(v,key)}
  }catch(err){
    await new Promise(r=>setTimeout(r,Math.min(30000,1000*2**fails++)));
    btn.disabled=false;$('lmsg').textContent='Mot de passe incorrect.';return;
  }
  e.target.reset();$('lock').hidden=true;document.querySelector('main').hidden=false;
  const s=document.createElement('script');s.src='app.js';document.body.append(s);
  watch();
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
let sure=false;$('bk').oninput=()=>sure=false;
$('bkload').onclick=async()=>{
  let o;
  try{
    o=JSON.parse($('bk').value);
    if(o.data){const m=await open(o,await derive($('bkpw').value,un(o.salt)));o={plan:JSON.parse(m.plan||'[]'),budget:JSON.parse(m['plan-budget']||'{}')}}
    o=clean(o);if(!valid(o))throw 0;
  }catch(e){$('bkmsg').textContent='Sauvegarde illisible : vérifiez le texte et le mot de passe.';return}
  if(!sure){sure=true;$('bkmsg').textContent='Vos données actuelles seront remplacées. Touchez encore pour confirmer.';return}
  mem.plan=JSON.stringify(o.plan);mem['plan-budget']=JSON.stringify(o.budget);await persist();location.reload();
};
let prompt_;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt_=e;$('install').hidden=false});
$('install').onclick=()=>{prompt_?.prompt();$('install').hidden=true};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
