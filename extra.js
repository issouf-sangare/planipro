// Alertes, journal et rapport mensuel, dépenses par catégorie
(()=>{
const CATS=['Nourriture','Santé','Transport','Logement','Éducation','Autre'];
bud.exp||=[];bud.depb||=[];bud.lim||={};bud.cats||=[];
const cats=()=>[...CATS.slice(0,-1),...bud.cats,'Autre'];
const opts=(sel,list)=>{const old=sel.value;sel.replaceChildren(...list.map(([t,v])=>new Option(t,v)));if(list.some(x=>x[1]===old))sel.value=old};
const fillCats=()=>{
  opts($('xc'),cats().map(c=>[c,c]));
  opts($('rdc'),[...cats().map(c=>[c,c]),['+ Créer une catégorie…','+']]);
  opts($('rds'),[['Épargne générale ('+money(sum(bud.gen))+')','G'],['Épargne de sécurité ('+money(sum(bud.secs))+')','S']]);
  $('rdnew').hidden=$('rdc').value!=='+';
};
const box=document.createElement('section');document.querySelector('.mosaic').before(box);
box.innerHTML=`<div id="alerts" role="status"></div>`;
$('xd').value=today();$('jm').value=today().slice(0,7);
const rows=m=>{
  const out=[],add=(o,type,label,link)=>{if(o.d&&o.d.startsWith(m)&&!(o.x&&(type==='EpG'||type==='EpSec')))out.push({d:o.d,type,label:label||'',m:o.m,link})};
  [['EpG',bud.gen],['EpSec',bud.secs],['Avoirs',bud.avs],['Investissement',bud.invs]].forEach(([t,l])=>l.forEach(o=>{if(!(o.r&&o.m>0))add(o,t,o.n,!!o.r)}));
  bud.depb.forEach(o=>add(o,'Budget dépenses',o.n,!!o.x));
  data.forEach(p=>(p.apports||[]).forEach(o=>{if(!o.r)add(o,'Projet '+p.name,o.l||'Argent nouveau')}));
  bud.exp.forEach(o=>add({d:o.d,m:-o.m},'Dépense '+o.cat,o.n));
  return out.sort((a,b)=>b.d.localeCompare(a.d));
};
const row=(a,b)=>{const d=el('div','','row');d.append(el('span',a),el('b',b));return d};
function draw(){
  fillCats();
  const al=[];
  data.forEach(p=>{if(!p.due||(cost(p)&&got(p)>=cost(p)))return;const n=Math.round((new Date(p.due)-new Date(today()))/864e5);if(n<=30)al.push(p.name+(n<0?' : échéance dépassée':' : échéance dans '+n+' jour(s)'))});
  const last=+localStorage.getItem('plan-lastbk');
  if(Date.now()-last>7*864e5)al.push('Pensez à sauvegarder : '+(last?'dernière sauvegarde il y a plus de 7 jours.':'aucune sauvegarde récente sur cet appareil.'));
  $('alerts').replaceChildren(...al.map(t=>el('p',t,'late')));
  const month=today().slice(0,7);
  $('cats').replaceChildren(...cats().map(c=>{
    const spent=sum(bud.exp.filter(o=>o.cat===c&&o.d.startsWith(month))),lim=bud.lim[c]||0;
    const d=el('div'),r=row(c+' (ce mois)',money(spent)+(lim?' / '+money(lim):'')),i=el('input');
    if(lim&&spent>lim)r.className='row late';
    i.type='number';i.min=0;i.placeholder='Budget mensuel';i.setAttribute('aria-label','Budget '+c);i.value=lim||'';
    i.onchange=()=>{bud.lim[c]=Math.max(0,Math.round(+i.value)||0);saveBud()};d.append(r,i);return d}));
  $('bbal').textContent='Budget dépenses disponible : '+money(bal('B'));
  $('dl2').replaceChildren(...bud.depb.map(o=>{const li=el('li'),b=el('button','Supprimer','edit');b.type='button';
    li.append(el('span',frDate(o.d)+' · '+o.n),el('b',money(o.m)),more(o.n,[['Supprimer',()=>{b.dataset.sure=1;b.onclick()},true]]));
    b.onclick=()=>{if(bal('B')<o.m){$('xmsg').textContent='Ce montant a déjà été dépensé.';return}if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Confirmer';return}bud.depb.splice(bud.depb.indexOf(o),1);if(o.x)unlink(o.x);done()};return li}));
  $('kjour').textContent=rows(today().slice(0,7)).length+' opération(s) ce mois';
  const list=rows($('jm').value),real=list.filter(x=>!x.link);
  $('jsum').replaceChildren(row('Entrées',money(sum(real.filter(x=>x.m>0)))),row('Sorties',money(-sum(real.filter(x=>x.m<0)))),row('Solde du mois',money(sum(real))));
  $('jl').replaceChildren(...list.map(x=>{const li=el('li'),t=el('span',frDate(x.d)+' · '+(x.link?'Virement ':'')+x.type+' · '+x.label);li.append(t,el('b',money(x.link?Math.abs(x.m):x.m)));
    const e=bud.exp.find(o=>'Dépense '+o.cat===x.type&&o.n===x.label&&o.d===x.d&&-o.m===x.m);
    if(e){const b=el('button','Supprimer','edit');b.type='button';b.onclick=()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Confirmer';return}bud.exp.splice(bud.exp.indexOf(e),1);if(e.x)unlink(e.x);done()};li.append(more(x.label,[['Supprimer',()=>{b.dataset.sure=1;b.onclick()},true]]))}
    return li}));
}
const bal=s=>s==='G'?sum(bud.gen):s==='S'?sum(bud.secs):sum(bud.depb)-sum(bud.exp.filter(o=>o.src==='B'));
const unlink=x=>['gen','secs'].forEach(k=>bud[k]=bud[k].filter(o=>o.x!==x));
const done=()=>{saveBud();render()};
const short=(s,m)=>{const no=m>bal(s);$('xmsg').textContent=no?'Solde insuffisant : '+money(bal(s))+' disponibles.':'';return no};
$('fd').onsubmit=e=>{e.preventDefault();const m=Math.round(+$('dm').value),g=$('ds').value==='G';if(!(m>0)||(g&&short('G',m)))return;
  const x=g?Date.now():undefined;if(g)bud.gen.push({n:'Vers budget dépenses',m:-m,d:today(),x});
  bud.depb.push({n:g?'Depuis l’épargne générale':'Argent nouveau',m,d:today(),x});e.target.reset();done()};
$('fx').onsubmit=e=>{e.preventDefault();const m=Math.round(+$('xm').value),n=$('xn').value.trim();const s=$('xs').value;if(!n||!(m>0)||short(s,m))return;const d=$('xd').value,x=s==='B'?undefined:Date.now();
  if(x)bud[s==='G'?'gen':'secs'].push({n:'Dépense : '+n,m:-m,d,x});
  bud.exp.push({cat:$('xc').value,n,m,d,src:s,x});$('xn').value=$('xm').value='';done()};
$('rdc').onchange=()=>{const n=$('rdc').value==='+';$('rdnew').hidden=!n;if(n)$('rdnew').focus()};
$('rd').onsubmit=e=>{
  e.preventDefault();const s=$('rds').value,n=$('rdn').value.trim(),m=Math.round(+$('rdm').value),msg=$('rdmsg');
  let cat=$('rdc').value;
  if(!n||!(m>0)){msg.textContent='Saisissez un motif et un montant.';return}
  if(m>bal(s)){msg.textContent='Solde insuffisant : '+money(bal(s))+' disponibles.';return}
  if(cat==='+'){const v=$('rdnew').value.trim();if(!v){msg.textContent='Nommez la nouvelle catégorie.';return}
    cat=cats().find(c=>c.toLowerCase()===v.toLowerCase())||v;if(!cats().includes(cat))bud.cats.push(cat)}
  const x=Date.now(),d=today();
  bud[s==='G'?'gen':'secs'].push({n:'Dépense : '+n,m:-m,d,x});
  bud.exp.push({cat,n,m,d,src:s,x});
  $('rdn').value=$('rdm').value=$('rdnew').value='';done();
  $('rdc').value=cat;$('rdnew').hidden=true;msg.textContent=money(m)+' retirés et enregistrés dans « '+cat+' ».';
};
$('jm').onchange=draw;
$('csv').onclick=()=>{
  const q=v=>'"'+String(v).replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';
  const text='\ufeffDate;Type;Libellé;Montant\n'+rows($('jm').value).map(x=>[q(x.d),q((x.link?'Virement ':'')+x.type),q(x.label),x.link?Math.abs(x.m):x.m].join(';')).join('\n');
  const a=el('a'),u=URL.createObjectURL(new Blob([text],{type:'text/csv'}));a.href=u;a.download='rapport-'+$('jm').value+'.csv';document.body.append(a);a.click();a.remove();
};
$('pdf').onclick=()=>{$('jour').open=true;print()};
const csv=$('csv'),pdf=$('pdf');csv.hidden=pdf.hidden=true;
const jm=more('Journal',[['Exporter pour Excel (CSV)',()=>csv.onclick()],['Imprimer ou PDF',()=>pdf.onclick()]]);jm.textContent='⋮ Actions';jm.className='';csv.before(jm);
addEventListener('vaultsaved',draw);draw();
})();

// Raccourcis de l’accueil
(()=>{
  const nav=el('div','','quick');
  [['➕ Dépense','dep','#xn'],['💰 Épargner','bud','#gn'],['🛟 Sauvegarder','savc','#bkdl']].forEach(([t,id,field])=>{
    const b=el('button',t);b.type='button';b.onclick=()=>{$(id).querySelector('summary').click();setTimeout(()=>{const f=document.querySelector(field);f.scrollIntoView({block:'center'});f.focus()},150)};nav.append(b)});
  document.querySelector('.hero').after(nav);
})();

// Score financier, prochaine action et total animé
(()=>{
  const card=el('section','','score'),ring=el('div','','ring'),txt=el('div'),title=el('b'),tip=el('p','','mut'),go=el('button');
  go.type='button';ring.setAttribute('aria-hidden','true');txt.append(title,tip,go);card.append(ring,txt);
  document.querySelector('.hero').after(card);
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  let shown=0,frame=0;
  function update(){
    const goal=+bud.goal||0,projs=data.filter(p=>cost(p)>0),alloc=sum(bud.depb||[]);
    const crit=[
      [bud.rev>0?Math.min(1,bud.ep/20):0,'Renseignez vos revenus et visez au moins 20 % d’épargne.','bud'],
      [goal?Math.min(1,sum(bud.secs)/goal):0,goal?'Renforcez votre épargne de sécurité.':'Fixez un objectif d’épargne de sécurité.','bud'],
      [projs.length?projs.reduce((n,p)=>n+Math.min(1,got(p)/cost(p)),0)/projs.length:0,projs.length?'Ajoutez un apport à un projet.':'Créez un projet avec son coût.','projc'],
      [alloc?(depLeft()>=0?1:0):0,alloc?'Vos dépenses dépassent le budget : ajustez-le.':'Alimentez votre budget dépenses.','dep']
    ];
    const score=Math.round(crit.reduce((n,c)=>n+Math.max(0,c[0])*25,0)),low=crit.reduce((a,c)=>c[0]<a[0]?c:a);
    ring.style.setProperty('--p',score);ring.dataset.v=score;
    title.textContent='Score financier : '+score+' sur 100';
    tip.textContent=low[0]>=1?'Excellent, tous vos repères sont au vert.':low[1];
    go.textContent='Agir maintenant';go.hidden=low[0]>=1;go.onclick=()=>$(low[2]).querySelector('summary').click();
    // total animé
    const end=Number($('ctot').textContent.replace(/[^\d-]/g,''))||0,from=shown,t0=performance.now();
    shown=end;cancelAnimationFrame(frame);
    if(calm.matches||from===end)return;
    const step=t=>{const k=Math.max(0,Math.min(1,(t-t0)/600));$('ctot').textContent=money(Math.round(from+(end-from)*(1-(1-k)**3)));if(k<1)frame=requestAnimationFrame(step)};
    $('ctot').textContent=money(from);frame=requestAnimationFrame(step);
  }
  new MutationObserver(update).observe($('etot'),{childList:true});
  update();
})();
