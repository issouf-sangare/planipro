
const $=id=>document.getElementById(id);
let data=[],cur=null;
try{data=JSON.parse(store.getItem('plan'))||[]}catch(e){}
const money=v=>v.toLocaleString('fr-FR')+' FCFA';
let bud={rev:0,ep:0,pr:0,inv:0};
try{Object.assign(bud,JSON.parse(store.getItem('plan-budget')))}catch(e){}
bud.sec??=Math.max(0,100-bud.pr-bud.inv);
if(bud.pr+bud.inv>100){bud.pr=Math.floor(bud.pr*100/(bud.pr+bud.inv));bud.inv=100-bud.pr}
bud.sec=Math.min(bud.sec,100-bud.pr-bud.inv);
const tot0=data.reduce((n,p)=>n+(p.part||0),0);if(tot0>100)data.forEach(p=>p.part=Math.floor((p.part||0)*100/tot0));
const cap=(k,v)=>k==='ep'?v:Math.min(v,Math.max(0,100-['sec','pr','inv'].filter(x=>x!==k).reduce((n,x)=>n+bud[x],0)));
const capPart=(p,v)=>Math.min(v,Math.max(0,100-data.reduce((n,x)=>n+(x===p?0:x.part||0),0)));
bud.src||=bud.rev?[{n:'Revenu principal',m:bud.rev}]:[];
bud.invs||=[];
bud.secs||=[];
bud.gen||=[];
bud.avs||=[];
const sum=a=>a.reduce((n,o)=>n+o.m,0);
bud.rev=sum(bud.src);
const items=(id,list,sign,empty)=>{
  $(id).replaceChildren(...list.map((o,k)=>{const li=el('li'),box=el('div'),x={};
    box.append(el('b',o.n));if(o.d)box.append(el('br'),el('span',o.d.split('-').reverse().join('/'),'mut'));
    x.onclick=()=>{const same=list===bud.secs||list===bud.gen?list:list===bud.avs?list.filter(a=>a.t===o.t):null;
      if((same&&o.m>0&&sum(same)<o.m)||(o.r&&o.m<0&&bud.secs.some(x=>x.r===o.r&&x.m>0&&sum(bud.secs)<x.m))){alertMsg(list===bud.secs?'rsmsg':'ramsg','Annulez d’abord un retrait : ce montant a déjà été utilisé.');return}
      list.splice(k,1);if(o.r){dropRef(o.r);save()}bud.rev=sum(bud.src);saveBud();render()};
    li.append(box,el('b',(o.m<0?'':sign)+money(o.m)));if(!o.x)li.append(more(o.n,[['Modifier',()=>editItem(list,o)],['Supprimer',x.onclick,true]]));return li}));
  if(!list.length)$(id).append(el('p',empty,'mut'));
};
const saveBud=()=>{try{store.setItem('plan-budget',JSON.stringify(bud))}catch(e){}};
const pct=v=>Math.min(100,Math.max(0,+v||0));
const monthly=p=>p.sec?Math.floor(bud.rev*bud.ep*bud.sec/10000):Math.floor(bud.rev*bud.ep*bud.pr*(p.part||0)/1000000);
// Projet lié : son « épargné » est le solde de l’épargne de sécurité (aucune copie, donc aucun double compte)
const got=p=>p.sec?sum(bud.secs):sum(p.apports||[]);
const shared=()=>data.filter(p=>!p.sec);
let sig=null;
const alertMsg=(id,t)=>{$(id).textContent=t};
const balance=t=>t==='Générale'?sum(bud.gen):t==='Sécurité'?sum(bud.secs):sum(bud.avs.filter(o=>o.t===t));
function fill(id,types){
  const f=$(id);if(!f.elements)return;
  const set=(sel,list)=>{const old=sel.value;sel.replaceChildren(...list.map(([t,v])=>new Option(t,v)));if(list.some(x=>String(x[1])===old))sel.value=old};
  set(f.elements.src,types.map(t=>[t+' ('+money(balance(t))+')',t]));
  set(f.elements.proj,[...shared().map(p=>[p.name,p.id]),...(id==='rs'?[['Épargne de sécurité','sec']]:shared().length?[]:[['Aucun projet','']])]);
}
['rs','ra'].forEach(id=>$(id).onsubmit=e=>{
  e.preventDefault();
  const f=e.target.elements,t=f.src.value,toSec=f.proj.value==='sec',p=data.find(p=>String(p.id)===f.proj.value),m=Math.round(+f.m.value),msg=$(id+'msg');
  if(!p&&!toSec){msg.textContent='Créez d’abord un projet dans Mes projets.';return}
  if(toSec&&t==='Sécurité'){msg.textContent='Choisissez un projet comme destination.';return}
  if(!(m>0)||m>balance(t)){msg.textContent='Montant supérieur au solde disponible : '+money(balance(t))+'.';return}
  const ref=Date.now(),name=toSec?'Épargne de sécurité':p.name,o={n:'Retrait pour '+name,m:-m,d:today(),r:ref};
  if(t==='Générale')bud.gen.push(o);else if(t==='Sécurité')bud.secs.push(o);else bud.avs.push({...o,n:t+' : retrait pour '+name,t});
  if(toSec)bud.secs.push({n:'Depuis : '+t,m,d:today(),r:ref});else(p.apports||=[]).push({m,l:'Retrait : '+t,d:today(),r:ref});
  msg.textContent=money(m)+' affectés à '+name+'.';f.m.value='';save();saveBud();render();
});
function renderBud(){
  const key=data.map(p=>p.id+(p.sec?'s':'')).join();
  if(key!==sig){sig=key;
    $('parts').replaceChildren(...shared().map(p=>{
      const l=el('label'),t=el('span',p.name),i=el('input'),g=el('input');g.type='range';g.min=0;g.max=100;g.value=p.part||0;g.setAttribute('aria-label','Curseur '+p.name);t.append(el('small'));
      i.type='number';i.min=0;i.max=100;i.inputMode='decimal';i.value=p.part||'';i.placeholder='%';
      i.oninput=()=>{p.part=capPart(p,pct(i.value));if(+i.value>p.part)i.value=p.part;g.value=p.part;save();soon()};
      g.oninput=()=>{p.part=capPart(p,+g.value);g.value=i.value=p.part;save();soon()};
      l.append(t,i,g);return l}));
    if(!shared().length)$('parts').append(el('p','Créez un projet pour lui attribuer une part.','mut'));
  }
  shared().forEach((p,k)=>$('parts').children[k].querySelector('small').textContent=money(monthly(p))+' par mois');
  const row=(k,v,late)=>{const d=el('div','','row');d.append(el('span',k),el('b',v,late?'late':''));return d};
  items('srcs',bud.src,'','Ajoutez votre première source de revenus.');
  items('invs',bud.invs,'','Aucun investissement enregistré.');
  const iv=Math.floor(bud.rev*bud.ep*bud.inv/10000),ir=el('div','','row'),it=el('div','','row big');
  ir.append(el('span','Prévu par mois'),el('b',money(iv)));it.append(el('span','Total investi'),el('b',money(sum(bud.invs))));
  $('isum').replaceChildren(ir);
  $('kinv').textContent=money(sum(bud.invs));items('secs',bud.secs,'+ ','Aucun dépôt de sécurité.');
  const saved=data.reduce((n,p)=>n+sum(p.apports||[]),0),total=sum(bud.gen)+sum(bud.secs)+saved+sum(bud.invs);
  const tl=(t,v,c)=>{const d=el('div','','row '+(c||''));d.append(el('span',t),el('b',money(v)));return d};
  $('etot').replaceChildren(tl('Épargne totale',total,'big'),tl('Épargne générale',sum(bud.gen)),tl('Épargne de sécurité',sum(bud.secs)),tl('Projets',saved),tl('Investissement',sum(bud.invs)));
  $('ptot').replaceChildren(tl('Coût total',data.reduce((n,p)=>n+cost(p),0),'big'),tl('Total épargné',data.reduce((n,p)=>n+got(p),0)));
  kv('kbud',[['Total',sum(bud.gen)+sum(bud.secs)],['EpG',sum(bud.gen)],['EpSec',sum(bud.secs)]]);
  items('avs',bud.avs,'','Aucun avoir enregistré.');
  fill('rs',['Générale','Sécurité']);fill('ra',['Rendement d’investissement','Terrain acquis','Autre']);
  const by=t=>sum(bud.avs.filter(o=>o.t===t)),assets=sum(bud.gen)+sum(bud.secs)+sum(bud.avs)+saved+sum(bud.invs)+depLeft();
  $('ctot').textContent=money(assets);$('kav').textContent=money(sum(bud.avs));{const al=sum(bud.depb||[]),left=depLeft();kv('kdep',[['Reste',left],['Alloué',al],['Dépensé',sum(bud.exp||[])]]);meter('kdep',al-left,al,'du budget utilisé')}
  heroParts([['Épargne générale (EpG)',sum(bud.gen),1],['Épargne de sécurité (EpSec)',sum(bud.secs),1],['Projets',saved,1],['Budget dépenses',depLeft(),1],['Rendement (RI)',by('Rendement d’investissement'),1],['Investissements',sum(bud.invs)],['Terrains',by('Terrain acquis')],['Autres',by('Autre')]].filter(x=>x[1]>0),assets);
  items('gens',bud.gen,'+ ','Aucun dépôt d’épargne générale.');
  const g=+bud.goal||0,sv=sum(bud.secs);$('sgoal').value=g||'';
  $('sprog').textContent=g?percent(sv,g)+' % atteint, reste '+money(Math.max(0,g-sv))+'.':'';
  const ep=Math.floor(bud.rev*bud.ep/100),pr=Math.floor(bud.rev*bud.ep*bud.pr/10000),free=bud.rev-ep,sec=Math.floor(bud.rev*bud.ep*bud.sec/10000),left=ep-sec-pr-iv,over=bud.sec+bud.pr+bud.inv>100;
  const e=bud.ep,x=Math.min(e,e*bud.pr/100),y=Math.min(e,x+e*bud.inv/100),z=Math.min(e,y+e*bud.sec/100);
  $('donut').style.background=`conic-gradient(var(--acc) 0 ${x}%,var(--inv) ${x}% ${y}%,var(--ok) ${y}% ${z}%,var(--mut) ${z}% ${e}%,var(--line) ${e}% 100%)`;
  $('donut').setAttribute('aria-label',`Épargne ${bud.ep} % du revenu, dont sécurité ${bud.sec} %, projets ${bud.pr} % et investissement ${bud.inv} %`);
  $('dl').textContent='Dépenses';$('dv').textContent=money(free);
  $('bsum').replaceChildren(row('Épargne par mois',money(ep)),row('Sécurité par mois',money(sec)),row('Projets par mois',money(pr)),row('Investissement par mois',money(iv)),...(left>0?[row('Épargne non affectée',money(left))]:[]),row(over?'La répartition dépasse l’épargne de':'Reste pour les dépenses',money(over?-left:free),over));
  const tot=Math.round(data.reduce((n,p)=>n+(p.part||0),0)*100)/100;
  $('pmsg').textContent=shared().length?(tot>100?'Total des parts : '+tot+' %. Retirez '+Math.round((tot-100)*100)/100+' %.':'Total des parts : '+tot+' %, il reste '+Math.round((100-tot)*100)/100+' % à répartir.'):'';
  $('pmsg').className=tot>100?'late':'mut';
  $('beq').hidden=!shared().length;
}
[['pep','ep'],['psec','sec'],['ppr','pr'],['pin','inv']].forEach(([id,k])=>{const i=$(id);i.value=bud[k]||'';const g=$(id+'r');if(g){g.value=bud[k];g.oninput=()=>{bud[k]=cap(k,+g.value);g.value=i.value=bud[k];saveBud();soon()}}i.oninput=()=>{bud[k]=cap(k,pct(i.value));if(+i.value>bud[k])i.value=bud[k];if(g)g.value=bud[k];saveBud();soon()}});
const add=(form,n,m,list,date)=>$(form).onsubmit=e=>{e.preventDefault();const name=$(n).value.trim(),v=Math.round(+$(m).value);if(!name||!(v>0))return;list().push(date?{n:name,m:v,d:today()}:{n:name,m:v});bud.rev=sum(bud.src);e.target.reset();saveBud();render()};
add('fs','sn','sm',()=>bud.src);add('fe','en','em',()=>bud.secs,true);add('fg','gn','gm',()=>bud.gen,true);
$('sgoal').onchange=e=>{bud.goal=Math.max(0,Math.round(+e.target.value)||0);saveBud();render()};
$('fa').onsubmit=e=>{e.preventDefault();const n=$('an').value.trim(),m=Math.round(+$('av').value);if(!n||!(m>0))return;bud.avs.push({n:$('at').value+' : '+n,m,t:$('at').value});e.target.reset();saveBud();render()};add('fi','in','im',()=>bud.invs,true);
$('beq').onclick=()=>{const n=shared().length,base=Math.floor(100/n);shared().forEach((p,k)=>p.part=base+(k<100-base*n?1:0));sig=null;save();render()};
let frame=0;
const soon=()=>{frame||=requestAnimationFrame(()=>{frame=0;render()})};
const save=()=>{try{store.setItem('plan',JSON.stringify(data))}catch(e){}};
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
function render(){
  if(!data.some(p=>p.id===cur))cur=data[0]?.id??null;
  const all=data.reduce((n,p)=>n+(p.apports||[]).reduce((m,o)=>m+o.m,0),0),goal=data.reduce((n,p)=>n+cost(p),0);
  {const s=data.reduce((n,p)=>n+got(p),0);kv('kproj',[['Épargné',s],['Coût total',goal]]);meter('kproj',s,goal,'financé')}
  renderBud();
  $('psw').hidden=data.some(p=>p.sec);
  const sx=$('tabs').scrollLeft;
  $('tabs').replaceChildren(...data.map(p=>{const b=el('button','','tb');b.type='button';
    const s=got(p),c=cost(p),pct=c?Math.floor(s/c*100):0,bar=el('span','','mini'),fill=el('i'),info=el('span');
    fill.style.width=Math.min(100,pct)+'%';bar.append(fill);info.append(el('small',money(s)+' sur '+money(c)),el('small',p.due?'Échéance : '+frDate(p.due):''),bar,el('small',percent(s,c)+' % épargné'));b.append(el('b',p.name),badge(p),info);b.setAttribute('aria-pressed',p.id===cur);b.onclick=()=>{cur=p.id;render()};
    const w=el('div','','tabw');w.append(b,more(p.name,projActs(p)));return w}));
  $('tabs').scrollLeft=sx;
  const p=data.find(p=>p.id===cur);
  $('proj').hidden=!p;$('empty').hidden=!!p;
  if(!p)return;
  renderFin(p);
  $('pst').value=statut(p);$('pst').className='s'+STATUTS.indexOf(statut(p));
  renderDue(p);
  const m=monthly(p),left=cost(p)-got(p),parts=data.reduce((n,x)=>n+(x.part||0),0);
  $('plan').textContent=bud.sec+bud.pr+bud.inv>100||parts>100?'Votre répartition dépasse 100 % : corrigez-la dans « Épargne ».':p.sec?'Lié à l’épargne de sécurité'+(m?', prévu : '+money(m)+' par mois.':'.'):m?'Prévu : '+money(m)+' par mois ('+p.part+' % de l’enveloppe projets)'+'.':'Définissez votre revenu et la part de ce projet dans « Épargne ».';
  $('vt').textContent='Tâches ('+p.tasks.length+')';
  const n=p.tasks.length,done=p.tasks.filter(t=>t.s==='Terminé').length,late=p.tasks.filter(t=>t.d&&t.d<today()&&t.s!=='Terminé').length,pc=n?Math.round(done/n*100):0;
  $('fill').style.width=pc+'%';
  $('stats').textContent=`${pc} % terminé, ${done} sur ${n} tâche(s), ${late} en retard`;
  const sorted=[...p.tasks].sort((a,b)=>(a.s==='Terminé')-(b.s==='Terminé')||(a.d||'9999').localeCompare(b.d||'9999')||a.p-b.p);
  $('list').replaceChildren(...sorted.map(t=>{
    const li=el('li','',t.s==='Terminé'?'done':''),box=el('div'),isLate=t.d&&t.d<today()&&t.s!=='Terminé';
    box.append(el('b',t.n),el('br'),el('span',(t.d?'Échéance : '+t.d.split('-').reverse().join('/'):'Sans échéance')+(isLate?' (en retard)':'')+', priorité '+['haute','normale','basse'][t.p-1],isLate?'late':'mut'));
    box.append(el('br'),el('span','Statut : '+t.s,'mut'));
    const set=v=>()=>{t.s=v;save();render()};
    li.append(box,more(t.n,[...['À faire','En cours','Terminé'].filter(v=>v!==t.s).map(v=>['Passer à « '+v+' »',set(v)]),['Modifier',()=>editTask(t)],['Supprimer',()=>{p.tasks=p.tasks.filter(k=>k!==t);save();render()},true]]));
    return li}));
  if(!n)$('list').append(el('p','Aucune tâche. Ajoutez la première ci-dessus.','mut'));
}
const STATUTS=['Non démarré','En cours','Suspendu','Terminé'];
const statut=p=>STATUTS.includes(p.st)?p.st:STATUTS[0];
const badge=p=>el('span',statut(p),'st s'+STATUTS.indexOf(statut(p)));
const percent=(a,c)=>c?(Math.floor(a/c*1000)/10).toLocaleString('fr-FR'):'0';
const cost=p=>p.sec?+bud.goal||0:p.cost??p.budget??0;
function renderFin(p){
  const a=p.apports||[],total=got(p),c=cost(p),pct=c?Math.floor(total/c*100):0;
  $('bv').value=c;
  $('bfill').style.width=Math.min(100,pct)+'%';
  const row=(k,v,cl)=>{const d=el('div','','row '+(cl||''));d.append(el('span',k),el('b',v));return d};
  $('fin').replaceChildren(row(c&&total>=c?(total>c?'Coût couvert, surplus':'Coût couvert'):'Reste à épargner',c?money(Math.abs(c-total)):'Coût à définir','big'),row('Coût du projet',money(c)),row('Épargné'+(c?' ('+percent(total,c)+' %)':''),money(total)));
  if(p.sec){items('ops',bud.secs,'+ ','Aucun dépôt de sécurité.');return}
  $('ops').replaceChildren(...a.map(o=>{
    const li=el('li'),box=el('div'),x={};
    box.append(el('b',o.l||'Apport'),el('br'),el('span',o.d.split('-').reverse().join('/'),'mut'));
    x.onclick=()=>{p.apports=p.apports.filter(k=>k!==o);if(o.r){dropRef(o.r);saveBud()}save();render()};
    li.append(box,el('b','+ '+money(o.m)),more(o.l||'Apport',[['Modifier',()=>editApport(p,o)],['Supprimer',x.onclick,true]]));return li}));
  if(!a.length)$('ops').append(el('p','Aucun apport pour le moment.','mut'));
}
$('fb').onsubmit=e=>{e.preventDefault();const p=data.find(p=>p.id===cur),c=Math.round(+$('bv').value)||0;if(p.sec){bud.goal=c;saveBud()}else p.cost=c;save();render()};
$('fo').onsubmit=e=>{e.preventDefault();const m=Math.round(+$('om').value);if(!(m>0))return;const p=data.find(p=>p.id===cur),l=$('ol').value.trim();if(p.sec){bud.secs.push({n:l||'Dépôt depuis le projet',m,d:today()});saveBud()}else(p.apports||=[]).push({m,l,d:today()});e.target.reset();save();render()};
$('fp').onsubmit=e=>{e.preventDefault();const name=$('pn').value.trim();if(!name)return;cur=Date.now();const c=Math.round(+$('pc').value)||0,sec=$('psl').checked&&!data.some(p=>p.sec);if(sec&&c){bud.goal=c;saveBud()}data.push({id:cur,name,st:$('pns').value,cost:c,due:$('pdue').value,tasks:[],...(sec&&{sec:true})});e.target.reset();$('pc').required=true;$('new').open=false;save();render()};
$('ft').onsubmit=e=>{e.preventDefault();const n=$('tn').value.trim();if(!n)return;data.find(p=>p.id===cur).tasks.push({n,d:$('td').value,p:+$('tp').value,s:'À faire'});e.target.reset();save();render()};
function delProject(id){
  const refs=(data.find(p=>p.id===id)?.apports||[]).map(a=>a.r).filter(Boolean);
  ['gen','secs','avs'].forEach(k=>bud[k]=bud[k].filter(o=>!refs.includes(o.r)));
  data=data.filter(p=>p.id!==id);save();saveBud();render();
}
$('psl').onchange=e=>{const on=e.target.checked;$('pc').required=!on;if(on){$('pn').value||='Épargne de sécurité';$('pc').value||=bud.goal||''}};
$('pst').onchange=e=>{data.find(p=>p.id===cur).st=e.target.value;save();render()};
const view=e=>{$('pe').hidden=!e;$('pt').hidden=e;$('ve').setAttribute('aria-pressed',e);$('vt').setAttribute('aria-pressed',!e)};
$('ve').onclick=()=>view(true);$('vt').onclick=()=>view(false);
render();
try{store.setItem('plan-test','1');store.removeItem('plan-test')}
catch(e){$('tsub').textContent='Attention : vos saisies ne sont pas enregistrées dans ce lecteur.'}
const pages=[...document.querySelectorAll('.mosaic>details')];
pages.forEach(d=>d.addEventListener('toggle',()=>{
  try{
    if(d.open){pages.forEach(o=>{if(o!==d)o.open=false});d.scrollTop=0;if(history.state?.p!==d.id)history.pushState({p:d.id},'')}
    else if(history.state?.p===d.id)history.back();
  }catch(e){}
  document.documentElement.style.overflow=pages.some(o=>o.open)?'hidden':'';
}));
addEventListener('popstate',()=>pages.forEach(d=>d.open=d.id===history.state?.p));

// ---- Modification ----
// Un seul bouton épinglé : ses actions s’ouvrent dans un panneau
function more(title,acts){
  const b=el('button','⋮','more');b.type='button';b.setAttribute('aria-label','Actions : '+title);b.title='Actions';
  b.onclick=()=>{
    const d=el('dialog','','acts');d.append(el('h2',title));
    acts.forEach(([label,run,danger])=>{const x=el('button',label,danger?'late':'');x.type='button';
      x.onclick=()=>{if(danger&&!x.dataset.sure){x.dataset.sure=1;x.textContent='Confirmer : '+label.toLowerCase();return}d.close();d.remove();run()};d.append(x)});
    const c=el('button','Annuler');c.type='button';c.onclick=()=>d.close();d.append(c);
    d.onclose=()=>d.remove();document.body.append(d);d.showModal();
  };
  return b;
}
function projActs(p){
  const go=(tab,field)=>()=>{cur=p.id;render();view(tab);const f=$(field);f.scrollIntoView({block:'center'});f.focus()};
  return [['Ajouter de l’argent',go(true,'om')],['Ajouter une tâche',go(false,'tn')],['Modifier le projet',()=>editProject(p)],['Supprimer le projet',()=>delProject(p.id),true]];
}
function editBox(title,fields,ok){
  const d=el('dialog'),f=el('form'),msg=el('p','','late'),inputs={};
  f.append(el('h2',title));
  fields.forEach(([k,label,type,value,options])=>{
    const l=el('label',label),i=el(options?'select':'input');
    if(options)options.forEach(o=>i.add(new Option(o[0],o[1])));
    else{i.type=type;if(type==='number'){i.min=0;i.step=1;i.required=true}if(type==='text')i.maxLength=100}
    i.value=value??'';l.append(i);f.append(l);inputs[k]=i});
  const cancel=el('button','Annuler');cancel.type='button';cancel.onclick=()=>d.close();
  f.append(msg,el('button','Enregistrer','go'),cancel);
  f.onsubmit=e=>{e.preventDefault();
    const v=Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,i.type==='number'?Math.round(+i.value):i.value.trim()]));
    const error=ok(v);if(error){msg.textContent=error;return}
    d.close();bud.rev=sum(bud.src);sig=null;save();saveBud();render()};
  d.onclose=()=>d.remove();d.append(f);document.body.append(d);d.showModal();
}
// Un retrait existe en double (solde débité et apport au projet) : les deux sont modifiés ensemble
function dropRef(r){
  ['gen','secs','avs'].forEach(k=>bud[k]=bud[k].filter(o=>o.r!==r));
  data.forEach(p=>p.apports=(p.apports||[]).filter(a=>a.r!==r));
}
function setLinked(r,m){
  const w=[...bud.gen,...bud.secs,...bud.avs].find(o=>o.r===r&&o.m<0),c=bud.secs.find(o=>o.r===r&&o.m>0);
  if(w){const src=w.t||(bud.gen.includes(w)?'Générale':'Sécurité'),max=balance(src)-w.m;if(m>max)return 'Solde disponible : '+money(max)+'.'}
  if(c&&sum(bud.secs)-c.m+m<0)return 'Ce montant a déjà été en partie utilisé.';
  if(w)w.m=-m;if(c)c.m=m;
  data.forEach(p=>(p.apports||[]).forEach(a=>{if(a.r===r)a.m=m}));
}
function editItem(list,o){
  if(o.r)return editBox('Modifier le retrait',[['m','Montant (FCFA)','number',Math.abs(o.m)]],v=>v.m>0?setLinked(o.r,v.m):'Montant invalide.');
  if(o.m<0)return editBox('Modifier le retrait',[['n','Motif','text',o.n.replace('Retrait : ','')],['m','Montant (FCFA)','number',-o.m]],v=>{
    const max=sum(list)-o.m;if(!v.n||!(v.m>0))return 'Saisissez un motif et un montant.';if(v.m>max)return 'Solde disponible : '+money(max)+'.';
    o.n='Retrait : '+v.n;o.m=-v.m});
  const asset=list===bud.avs,name=asset?o.n.slice(o.n.indexOf(' : ')+3):o.n;
  const fields=[['n','Nom','text',name],['m','Montant (FCFA)','number',o.m]];
  if(asset)fields.push(['t','Type','',o.t,['Rendement d’investissement','Terrain acquis','Autre'].map(t=>[t,t])]);
  editBox('Modifier',fields,v=>{
    if(!v.n||!(v.m>0))return 'Saisissez un nom et un montant.';
    if((list===bud.secs||list===bud.gen)&&sum(list)-o.m+v.m<0)return 'Ce montant a déjà été en partie utilisé.';
    if(asset&&balance(o.t)-o.m+(v.t===o.t?v.m:0)<0)return 'Ce montant a déjà été en partie utilisé.';
    o.m=v.m;o.n=asset?v.t+' : '+v.n:v.n;if(asset)o.t=v.t});
}
function editApport(p,o){
  const fields=[['m','Montant (FCFA)','number',o.m]];if(!o.r)fields.push(['l','Note','text',o.l]);
  editBox('Modifier l’apport',fields,v=>{
    if(!(v.m>0))return 'Montant invalide.';
    if(o.r)return setLinked(o.r,v.m);
    o.m=v.m;o.l=v.l});
}
function editTask(t){
  editBox('Modifier la tâche',[['n','Tâche','text',t.n],['d','Échéance','date',t.d],['p','Priorité','',t.p,[['Haute',1],['Normale',2],['Basse',3]]]],v=>{
    if(!v.n)return 'Saisissez le nom de la tâche.';t.n=v.n;t.d=v.d;t.p=+v.p});
}
function editProject(p){
  editBox('Modifier le projet',[['n','Nom','text',p.name],['c','Coût (FCFA)','number',cost(p)],['due','Échéance','date',p.due],['link','Lié à l’épargne de sécurité','',p.sec?'1':'0',[['Non','0'],['Oui','1']]]],v=>{
    if(!v.n)return 'Saisissez un nom.';
    if(v.link==='1'&&data.some(x=>x!==p&&x.sec))return 'Un autre projet est déjà lié.';
    if(v.link==='1'&&sum(p.apports||[]))return 'Supprimez d’abord les apports de ce projet pour le lier.';
    const refs=(p.apports||[]).map(a=>a.r).filter(Boolean);
    [...bud.gen,...bud.secs,...bud.avs].forEach(o=>{if(refs.includes(o.r))o.n=o.n.replace('pour '+p.name,()=>'pour '+v.n)});
    p.name=v.n;p.cost=v.c;p.due=v.due;if(p.sec)bud.goal=v.c;
    if(v.link==='1'){p.sec=true;p.part=0;if(v.c)bud.goal=v.c}else delete p.sec})}

function frDate(d){return d.split('-').reverse().join('/')}
function renderDue(p){
  const e=$('due'),left=cost(p)-got(p);e.className='';
  if(!p.due){e.textContent='';return}
  const days=Math.round((new Date(p.due)-new Date(today()))/86400000);
  let t='Échéance : '+frDate(p.due);
  if(cost(p)&&left<=0)t+='. Projet financé.';
  else if(days<0){t+=', dépassée.';e.className='late'}
  else{t+=', dans '+days+' jour(s).';if(left>0)t+=' À épargner : '+money(Math.ceil(left/Math.max(1,Math.ceil(days/30.44))))+' par mois.'}
  e.textContent=t;
}

$('fw').onsubmit=e=>{
  e.preventDefault();const m=Math.round(+$('wm').value),n=$('wn').value.trim();
  if(!n||!(m>0)||m>sum(bud.secs)){$('wmsg').textContent='Solde disponible : '+money(sum(bud.secs))+'.';return}
  bud.secs.push({n:'Retrait : '+n,m:-m,d:today()});e.target.reset();$('wmsg').textContent=money(m)+' retirés de la sécurité.';saveBud();render();
};
function depLeft(){return sum(bud.depb||[])-sum((bud.exp||[]).filter(o=>o.src==='B'))}
function kv(id,list){$(id).replaceChildren(...list.map(([t,v])=>{const s=el('div','','kv');const b=el('b',money(v).replace(/\s*FCFA$/,''));b.append(el('i',' FCFA'));s.append(el('em',t),b);return s}))}
function heroParts(list,total){
  const colors=['#8fa2ff','#5fd3a0','#c9a2ff','#ff9aa8','#ffd36b','#6fd6e6','#f0a868','#cfd4e6'];
  const bar=el('div','','hbar');bar.setAttribute('aria-hidden','true');
  const rows=list.map((x,k)=>{const part=el('i');part.style.width=(x[1]/total*100)+'%';part.style.background=colors[k%8];bar.append(part);
    const r=el('div','','hrow'),dot=el('i');dot.style.background=colors[k%8];
    r.append(dot,el('small',x[0]),el('em',Math.round(x[1]/total*100)+' %'),el('strong',money(x[1])));return r});
  $('tsub').replaceChildren(...(list.length?[bar,...rows]:[el('small','Ajoutez un premier dépôt dans « Épargne » pour commencer.')]));
}
function meter(id,part,total,label){
  if(!(total>0))return;const n=Math.round(part/total*100),m=el('div','','meter'),f=el('i');
  f.style.width=Math.min(100,Math.max(0,n))+'%';m.append(f);$(id).append(m,el('div',n+' % '+label,'mlab'));
}

// Liste, grille et montants regroupés en un bouton
document.querySelectorAll('.vbar').forEach(bar=>{
  const [list,grid,eye]=bar.querySelectorAll('button'),b=el('button','⋮ Affichage');b.type='button';
  [list,grid,eye].forEach(x=>x.hidden=true);bar.append(b);
  b.onclick=()=>{const on=x=>x.getAttribute('aria-pressed')==='true'?' ✓':'';
    more('Affichage',[['☰ Liste'+on(list),()=>list.click()],['▦ Grille'+on(grid),()=>grid.click()],[document.documentElement.dataset.hide==='yes'?'👁 Afficher les montants':'👁 Masquer les montants',()=>eye.click()]]).click()};
});
