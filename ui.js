// Préférences d'affichage (aucune donnée financière ici)
(()=>{
const $=id=>document.getElementById(id),R=document.documentElement,K='plan-ui';
const OPT=[['size','Taille des onglets',[['s','Petite'],['m','Moyenne'],['l','Grande']]],['view','Disposition',[['grid','Mosaïque'],['list','Liste']]],['font','Taille du texte',[['s','Petit'],['m','Normal'],['l','Grand']]],['theme','Thème',[['auto','Automatique'],['light','Clair'],['dark','Sombre']]],['hide','Montants',[['no','Visibles'],['yes','Masqués']]]];
const DEF={size:'m',view:'grid',font:'m',theme:'auto',hide:'no'};
let p={...DEF};try{Object.assign(p,JSON.parse(localStorage.getItem(K)))}catch(e){}
const apply=()=>{for(const k in DEF)R.dataset[k]=p[k];if(p.theme==='auto')delete R.dataset.theme};
const save=()=>{apply();home();try{localStorage.setItem(K,JSON.stringify(p))}catch(e){}};
apply();
// Barre d’affichage de l’accueil
const vh=document.createElement('div');vh.className='vbar';vh.id='vhome';
const hb=(t,f)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=f;vh.append(b);return b};
const hl=hb('☰ Liste',()=>{p.view='list';save();build()}),hg=hb('▦ Grille',()=>{p.view='grid';save();build()});
const he=hb('👁 Montants',()=>{p.hide=p.hide==='yes'?'no':'yes';save();build()});
he.setAttribute('aria-label','Masquer ou afficher les montants');
function home(){hl.setAttribute('aria-pressed',p.view==='list');hg.setAttribute('aria-pressed',p.view==='grid')}
document.querySelector('.mosaic').before(vh);home();
const box=$('uiset');
const build=()=>{box.replaceChildren();
  OPT.forEach(([k,label,list])=>{const l=document.createElement('label'),s=document.createElement('select');l.textContent=label;
    list.forEach(([v,t])=>s.add(new Option(t,v)));s.value=p[k];s.onchange=()=>{p[k]=s.value;save()};l.append(s);box.append(l)});
  const r=document.createElement('button');r.type='button';r.textContent='Réinitialiser l’affichage';r.onclick=()=>{p={...DEF};save();build();document.querySelectorAll('details[data-l]').forEach(d=>{d.dataset.l='list';d.querySelectorAll('.vbar button').forEach((b,i)=>i<2&&b.setAttribute('aria-pressed',i===0))})};box.append(r);
};
build();
// Barre d’affichage propre à chaque rubrique
['bud','invc','avc','projc','dep','jour'].forEach(id=>{
  const d=$(id),bar=document.createElement('div');bar.className='vbar';
  const btn=(t,f)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=f;bar.append(b);return b};
  const list=btn('☰ Liste',()=>set('list')),grid=btn('▦ Grille',()=>set('grid'));
  const eye=btn('👁 Montants',()=>{p.hide=p.hide==='yes'?'no':'yes';save();build()});
  eye.setAttribute('aria-label','Masquer ou afficher les montants');
  const show=()=>{const v=p.pages?.[id]||'list';d.dataset.l=v;list.setAttribute('aria-pressed',v==='list');grid.setAttribute('aria-pressed',v==='grid')};
  const set=v=>{p.pages={...p.pages,[id]:v};save();show()};
  d.querySelector('summary').after(bar);show();
});
$('uibtn').onclick=()=>$('savc').querySelector('summary').click();
})();
