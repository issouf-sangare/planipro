// Alertes, journal et rapport mensuel, dépenses par catégorie
(()=>{
const CATS=['Nourriture','Santé','Transport','Logement','Éducation','Autre'];
bud.exp||=[];bud.depb||=[];bud.lim||={};
const box=document.createElement('section');document.querySelector('.mosaic').before(box);
box.innerHTML=`<div id="alerts" role="status"></div>`;
CATS.forEach(c=>$('xc').add(new Option(c)));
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
  const al=[];
  data.forEach(p=>{if(!p.due||(cost(p)&&got(p)>=cost(p)))return;const n=Math.round((new Date(p.due)-new Date(today()))/864e5);if(n<=30)al.push(p.name+(n<0?' : échéance dépassée':' : échéance dans '+n+' jour(s)'))});
  const last=+localStorage.getItem('plan-lastbk');
  if(Date.now()-last>7*864e5)al.push('Pensez à sauvegarder : '+(last?'dernière sauvegarde il y a plus de 7 jours.':'aucune sauvegarde récente sur cet appareil.'));
  $('alerts').replaceChildren(...al.map(t=>el('p',t,'late')));
  const month=today().slice(0,7);
  $('cats').replaceChildren(...CATS.map(c=>{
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
