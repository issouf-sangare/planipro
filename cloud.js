// Synchronisation Firebase : seul le coffre déjà chiffré est envoyé.
(()=>{
'use strict';
const KEY='AIzaSyC2NZlG4WYAWoSIv5n5RiUcXZzHYhXM4MI',PROJECT='planipro',SEEN='plan-cloud-seen';
const $=id=>document.getElementById(id),msg=t=>$('cmsg').textContent=t;
let token,uid,force=false;
const doc=()=>`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/vaults/${uid}`;
async function auth(action){
  const email=$('cmail').value.trim(),password=$('cpw').value;
  if(!email||password.length<8){msg('Saisissez un e-mail et un mot de passe de 8 caractères minimum.');return}
  const r=await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${action}?key=${KEY}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
  const j=await r.json();
  if(!r.ok){msg(action==='signUp'?'Création impossible (compte existant ou inscriptions désactivées).':'Connexion refusée : vérifiez l’e-mail et le mot de passe.');return}
  token=j.idToken;uid=j.localId;$('cpw').value='';$('csync').hidden=false;msg('Connecté.');
}
async function remote(){
  const r=await fetch(doc(),{headers:{Authorization:'Bearer '+token}});
  if(r.status===404)return null;
  if(!r.ok)throw 0;
  return r.json();
}
async function push(auto){
  if(!token)return;
  const d=await remote();
  if(d&&d.updateTime!==localStorage.getItem(SEEN+uid)&&!force){if(auto!==true)force=true;msg('La version en ligne vient d’ailleurs. Recevez-la d’abord, ou touchez encore « Envoyer » pour l’écraser.');return}
  const cond=d?'currentDocument.updateTime='+encodeURIComponent(d.updateTime):'currentDocument.exists=false';
  const r=await fetch(doc()+'?'+cond,{method:'PATCH',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({fields:{vault:{stringValue:localStorage.getItem('plan-vault')}}})});
  if(!r.ok)throw 0;
  localStorage.setItem(SEEN+uid,(await r.json()).updateTime);force=false;localStorage.setItem('plan-lastbk',Date.now());msg('Données chiffrées envoyées.');
}
async function pull(){
  const d=await remote();
  if(!d){msg('Aucune donnée en ligne.');return}
  $('bk').value=d.fields.vault.stringValue;$('bk').dispatchEvent(new Event('input'));
  localStorage.setItem('plan-pend',JSON.stringify([SEEN+uid,d.updateTime,d.fields.vault.stringValue]));
  $('cauto').checked=false;
  msg('Reçu. Saisissez le mot de passe de chiffrement ci-dessous, puis touchez deux fois « Restaurer la sauvegarde ».');
}
$('cauto').checked=localStorage.getItem('plan-auto')==='1';
$('cauto').onchange=()=>localStorage.setItem('plan-auto',$('cauto').checked?'1':'0');
let timer,chain=Promise.resolve();
addEventListener('vaultsaved',()=>{if(!token||!$('cauto').checked)return;clearTimeout(timer);timer=setTimeout(()=>chain=chain.then(()=>push(true)).catch(()=>msg('Envoi automatique impossible : reconnectez-vous.')),2000)});
const run=(id,f)=>$(id).onclick=()=>f().catch(()=>msg('Échec : vérifiez la connexion Internet et les règles Firestore.'));
run('cin',()=>auth('signInWithPassword'));run('cup',()=>auth('signUp'));run('cpush',()=>push());run('cpull',pull);
})();
