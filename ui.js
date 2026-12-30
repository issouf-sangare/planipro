// Préférences d'affichage (aucune donnée financière ici)
(()=>{
const $=id=>document.getElementById(id),R=document.documentElement,K='plan-ui';
const OPT=[['size','Taille des onglets',[['s','Petite'],['m','Moyenne'],['l','Grande']]],['view','Disposition',[['grid','Mosaïque'],['list','Liste']]],['font','Taille du texte',[['s','Petit'],['m','Normal'],['l','Grand']]],['theme','Thème',[['auto','Automatique'],['light','Clair'],['dark','Sombre']]],['hide','Montants',[['no','Visibles'],['yes','Masqués']]]];
const DEF={size:'m',view:'grid',font:'m',theme:'auto',hide:'no'};
let p={...DEF};try{Object.assign(p,JSON.parse(localStorage.getItem(K)))}catch(e){}
const apply=()=>{for(const k in DEF)R.dataset[k]=p[k];if(p.theme==='auto')delete R.dataset.theme};
const save=()=>{apply();try{localStorage.setItem(K,JSON.stringify(p))}catch(e){}};
apply();
const box=$('uiset');
const build=()=>{box.replaceChildren();
  OPT.forEach(([k,label,list])=>{const l=document.createElement('label'),s=document.createElement('select');l.textContent=label;
    list.forEach(([v,t])=>s.add(new Option(t,v)));s.value=p[k];s.onchange=()=>{p[k]=s.value;save()};l.append(s);box.append(l)});
  const r=document.createElement('button');r.type='button';r.textContent='Réinitialiser l’affichage';r.onclick=()=>{p={...DEF};save();build()};box.append(r);
};
build();
$('uibtn').onclick=()=>$('savc').querySelector('summary').click();
})();
