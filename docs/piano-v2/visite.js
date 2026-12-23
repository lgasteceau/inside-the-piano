'use strict';
// État de visite de la maquette. La phase du geste et la configuration du meuble sont indépendantes.
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const root=document.documentElement;
const query=new URLSearchParams(location.search);
const clamp=(v,min=0,max=100)=>Math.max(min,Math.min(max,v));
const choose=(v,allowed,otherwise)=>allowed.includes(v)?v:otherwise;
const num=(v,d=0)=>Number.isFinite(Number(v??d))?Number(v??d):d;
const percent=(v,d=0)=>clamp(Math.round(num(v,d)));
const key=n=>String(n).padStart(2,'0');
const press=(el,on)=>el.setAttribute('aria-pressed',String(!!on));
const click=(q,f)=>$(q).addEventListener('click',f);
const icon=(name,text)=>icons[name]+(text||'');
const stops={0:'Fermé',25:'Ouvert',60:'Démonté',100:'Éclaté'};
const parts={
 keys:['Clavier','Chaque touche est un levier. Quand le doigt enfonce l’avant, l’arrière se soulève et entraîne la mécanique.','keys',4],
 strings:['Cordes','Les cordes reposent sur les chevalets. Leur vibration passe à la table d’harmonie, qui met l’air en mouvement.','strings',2],
 cover:['Couvercle','Le couvercle pivote sur ses charnières. La béquille le tient ouvert et laisse voir le plan des cordes.','hinge',0],
 lyre:['Pédales','À droite, la pédale forte soulève les étouffoirs. À gauche, la pédale douce décale la mécanique du piano à queue.','lyre',4],
 frame:['Cadre en fonte','Le cadre résiste à la tension des cordes. Ses traverses laissent voir les différents registres.','fonte',1],
 pins:['Chevilles','Chaque corde s’enroule autour d’une cheville. L’accordeur la tourne pour régler sa tension.','pins',1],
 board:['Table d’harmonie','Les chevalets transmettent les vibrations des cordes à cette grande surface de bois. Elle fait vibrer l’air autour du piano.','table',3]
};
const serial=id=>key(Object.keys(parts).indexOf(id)+1);
const presets={open:'Vue 3/4',side:'Profil',top:'Dessus'};
let learn=query.get('mode')==='comprendre',phase=percent(query.get('phase'),learn?34:0);
let amount=percent(query.get('configuration')??query.get('ouverture'),25);
let view=choose(query.get('vue'),Object.keys(presets),'open'), part=choose(query.get('piece'),Object.keys(parts),'keys');
let plan=choose(query.get('plan'),['coupe','detail','paire'],'coupe');
let zoom=clamp(num(query.get('zoom'),1),.8,1.8),detailZoom=clamp(num(query.get('zoomDetail'),1),.8,1.8);
let loupe=query.get('loupe')==='1', rep=query.get('reperes')!=='0', muted=query.get('son')==='0';
let focus=query.get('macro')==='1', isolated=query.get('isoler')==='1', full=query.get('grand')==='1';
let masks=/^[012]{5}$/.test(query.get('calques'))?[...query.get('calques')].map(Number):[0,0,0,0,0];
let lensX=clamp(num(query.get('x'),.5),.02,.98),lensY=clamp(num(query.get('y'),.54),.02,.98);
let timer=null,toast,pendingUrl,drag=null,rangeDrag=null;
const panel=$('#panel'), stage=$('#stage');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const audio=new Audio('assets/audio/C4.mp3');audio.volume=.55;
const phaseIndex=()=>phases.findLastIndex(([n])=>phase>=n);
const activeZoom=()=>focus?detailZoom:zoom;
const schema=()=>!focus&&(amount>25||isolated||masks.some(Boolean));
for(const el of $$('[data-icon]'))el.insertAdjacentHTML('afterbegin',icons[el.dataset.icon]);
function say(message){
 $('#status').textContent=message;
 clearTimeout(toast);toast=setTimeout(()=>$('#status').textContent='',2400)
}
function silence(){audio.pause();audio.currentTime=0}
function note(){
 if(muted){say('Son coupé. Utilisez le haut-parleur pour le réactiver.');return}
 silence();audio.play().catch(e=>{if(e.name!=='AbortError')say('Audio indisponible. Le geste reste accessible.')})
}
function sync(){
 const mode=learn?'comprendre':'observer';
 root.dataset.mode=mode;root.dataset.plan=plan;
 document.title=(learn?'De la touche au marteau':'Piano à queue')+' · Ivoire & Papier';
 press($('#observe'),!learn);press($('#understand'),learn);
 const params=new URLSearchParams({mode,phase,configuration:amount});
 const optional={plan:plan!=='coupe'&&plan,vue:view!=='open'&&view,piece:part!=='keys'&&part,calques:masks.some(Boolean)&&masks.join(''),zoom:zoom!==1&&zoom,zoomDetail:detailZoom!==1&&detailZoom,grand:full&&1,macro:focus&&1,isoler:isolated&&1,loupe:loupe&&1,x:loupe&&lensX.toFixed(3),y:loupe&&lensY.toFixed(3),son:muted?0:false,reperes:rep?false:0};
 for(const [k,v] of Object.entries(optional))if(v!==false)params.set(k,v);
 if(location.protocol==='file:')return;
 clearTimeout(pendingUrl);const target='?'+params;
 if(location.search===target)return;
 const apply=()=>history.replaceState(null,'',target);
 if(drag||rangeDrag||loupe)pendingUrl=setTimeout(apply,160);else apply()
}
function audioUI(){
 const el=$('#sound');
 el.innerHTML=muted?icons.VolumeX:icons.Volume2;
 el.title=el.ariaLabel=muted?'Activer le son':'Couper le son';
 $('#note').innerHTML=icon(muted?'VolumeX':'Volume2',muted?'Activer le son':'Écouter Do4')
}
function announcePart(){
 const [name,body,src]=parts[part];
 $('#serial').textContent=serial(part);$('#partTitle').textContent=name;$('#partText').textContent=body;
 if($('#closeup').getAttribute('src')!==studio.photo(src))$('#closeup').src=studio.photo(src);
 $('#focus').innerHTML=icon(focus?'ArrowLeft':'Target',focus?'Retour à la vue':'Centrer');
 $('#isolate').innerHTML=icon('Scan',isolated?'Tout voir':'Isoler');
 $('#isolate').ariaLabel=isolated?'Tout voir, quitter l’isolement':'Isoler la famille dans le schéma';
 $('#isolate').title=$('#isolate').ariaLabel;
 press($('#isolate'),isolated);
 $('#start').innerHTML=(phase?('Retrouver le geste · '+phase+' %'):'De la touche au marteau')+icons.ArrowRight;
 $('#understand').title=phase?'Revenir à '+phases[phaseIndex()][1]+' · '+phase+' %':'De la touche au marteau'
}
function selectPart(id){
 part=id;focus=false;loupe=false;detailZoom=1;
 observe();
 if(!small()||full)say(parts[id][0]+' · fiche actualisée')
}
function photos(){
 const sourceKey=focus?parts[part][2]:amount<13?'closed':view;
 const draw=schema();
 const image=$('#piano'),photo=$('.photo');
 $('.panorama').classList.toggle('drawing',draw);
 $('.work').classList.toggle('drawing',draw);
 photo.hidden=draw;$('#layers').hidden=!draw;
 $('.plinth').hidden=draw||focus;
 $('#returnPhoto').hidden=$('#layersButton').hidden=!draw;
 $('#leaveDetail').hidden=!focus;
 $('#views').hidden=draw||focus;
 $('#zooms').hidden=draw||loupe;
 $('#markers').hidden=draw;
 $('#pins').hidden=focus||loupe;
 const short=small();
 const fact=draw?(isolated?'Choisissez Tout voir pour retrouver les autres familles.':masks.some(Boolean)?'Calques actifs · réglez leur visibilité dans Calques.':'Déplacez le curseur pour séparer les familles.'):
  loupe?'Déplacez la loupe au doigt ou avec les flèches.':
  focus?'Détail photographique · '+parts[part][0]:
  amount>0&&amount<25?'Ouverture illustrée par deux prises fixes.':
  'Glissez pour changer de vue ou choisissez un repère.';
 const hint=$('#gesture');
 const resume=phase?'<button id="resume" class="selected">'+icons.CornerDownLeft+' Geste à '+phase+' %</button>':'';
 hint.innerHTML=short&&!draw&&!focus&&!loupe?'<button id="selected" class="selected">'+serial(part)+' · '+parts[part][0]+icons.ChevronRight+'</button>'+resume:phase&&!draw&&!focus&&!loupe?'Do4 en pause · '+phases[phaseIndex()][1]+' à '+phase+' %':fact;
 if(draw){
  loupe=false;$('#tags').replaceChildren();
  $('#layers').innerHTML=masks.every(x=>x===2)&&!isolated?'<p class="empty">Toutes les familles sont masquées. Utilisez Calques ou retrouvez la photo.</p>':exploded(amount,masks,isolated?parts[part][3]+1:0);
  return
 }
 const source=studio.photo(sourceKey);
 if(image.getAttribute('src')!==source)image.src=source;
 photo.dataset.key=sourceKey;
 image.alt=focus?'Détail · '+parts[part][0]:'Piano à queue noir '+studio.views[sourceKey];
 photo.classList.toggle('detail-view',focus);photo.style.setProperty('--zoom',activeZoom());
 $('#currentView').textContent=sourceKey==='closed'?'Vue fermée':presets[view];
 $('#less').disabled=activeZoom()<=.8;$('#more').disabled=activeZoom()>=1.8;
 $('#center').hidden=activeZoom()===1;$('#center').textContent=Math.round(100*activeZoom())+' %';
 press($('#lens'),loupe);press($('#pins'),rep);
 $('.lens').hidden=!loupe;$('.lens').style.backgroundImage='url("'+source+'")';
 positionLens();markers()
}
function markers(){
 const holder=$('#tags'),picture=$('#piano');
 const bounds=picture.getBoundingClientRect(),area=holder.getBoundingClientRect();
 const pose=amount<13?'closed':view;
 if(!bounds.width||!area.width||!rep||focus||loupe||learn||schema()){holder.replaceChildren();return}
 const targets=studio.points[pose].map(([id,x,y])=>{
  const X=bounds.left-area.left+bounds.width*x/1440,Y=bounds.top-area.top+bounds.height*y/900;
  if(X<9||X>area.width-9||Y<9||Y>area.height-9)return '';
  const left=id==='keys'||id==='cover', dist=left?X:area.width-X;
  const label=parts[id][0];
  const length=dist-(area.width<740?6:20);
  const compact=area.width<590||length<148;
  const offset=id==='cover'?12:id==='strings'?-32:id==='keys'?33:id==='lyre'?0:-16;
  const dy=clamp(offset,25-Y,area.height-Y-25);
  const reach=length-80;
  const line=compact?'':`<svg class="lead" width="${reach}" height="92" aria-hidden="true"><path d="M0 46L${Math.abs(dy)+7} ${46+dy}H${reach}"/></svg>`;
  const caption=`<span class="caption"><b>${serial(id)}</b> <span>${label}</span></span>`;
  return `<button class="tag ${left?'left':'right'}${compact?' compact':''}" data-part="${id}" aria-pressed="${part===id}" aria-label="${serial(id)} ${label}" style="left:${X}px;top:${Y}px;--reach:${length}px;--dy:${dy}px"><i>${compact?serial(id):''}</i>${line}${compact?'':caption}</button>`
 });
 const html=targets.join('');
 if(holder.dataset.current!==html||holder.childElementCount===0){
  const was=holder.contains(document.activeElement)?document.activeElement.dataset.part:null;
  holder.innerHTML=html;holder.dataset.current=html;
  if(was)holder.querySelector('[data-part="'+was+'"]')?.focus({preventScroll:true})
 }
}
function observe(){
 const between=amount<25?'Ouverture':amount<60?'Démontage':'Séparation';
 const position=(stops[amount]||between)+' · '+amount+' %';
 setRange('opening',amount,position);$('#percentage').textContent=position;
 for(const el of $$('[data-stop]'))press(el,Number(el.dataset.stop)===amount);
 announcePart();photos();sync()
}
function opening(n){amount=percent(n);focus=false;loupe=false;observe()}
function reset(){
 view='open';focus=false;zoom=detailZoom=1;loupe=isolated=false;
 masks.fill(0);amount=25;rep=true;observe()
}
function changeView(id){
 if(!Object.hasOwn(presets,id))return;
 view=id;zoom=1;loupe=false;focus=false;
 if(amount<13){amount=25;say('Le piano est ouvert pour cette vue.')}
 observe()
}
function changeZoom(n){
 const z=n===0?1:clamp(Math.round((activeZoom()+n)*10)/10,.8,1.8);
 if(focus)detailZoom=z;else zoom=z;
 photos();sync();say('Zoom '+Math.round(z*100)+' %')
}
function positionLens(x=lensX,y=lensY){
 const box=$('.photo'),glass=$('.lens'),w=box.offsetWidth,h=box.offsetHeight;
 if(!w||!loupe||learn)return;
 lensX=clamp(x,.02,.98);lensY=clamp(y,.02,.98);
 glass.style.left=lensX*100+'%';glass.style.top=lensY*100+'%';
 const photo=$('#piano'),r=photo.naturalWidth/(photo.naturalHeight||1)||1.6;
 const width=focus?Math.min(w,h*r):w,height=focus?width/r:h;
 glass.style.backgroundSize=2*width+'px '+2*height+'px';
 glass.style.backgroundPosition=(glass.clientWidth/2-lensX*2*w+(w-width))+'px '+(glass.clientHeight/2-lensY*2*h+(h-height))+'px'
}


// Les crans ont autant de place sur l’écran. La valeur de l’entrée reste le pourcentage pédagogique.
const axes={opening:[0,25,60,100],progress:phases.map(row=>row[0])};
const small=()=>matchMedia('(max-width:880px)').matches;
const shortTitles=['Repos','Appui','Retrait','Frappe','Rebond','Tenue','Partiel','Relâché'];
function scalePosition(id,v){
 const a=axes[id],i=Math.min(a.length-2,a.findLastIndex(n=>v>=n));
 return (i+(v-a[i])/(a[i+1]-a[i]))/(a.length-1)
}
function setRange(id,value,text){
 const el=$('#'+id);el.value=value;el.setAttribute('aria-valuetext',text);
 const line=el.previousElementSibling;
 line.style.setProperty('--at',scalePosition(id,value)*100+'%');
 for(const tick of line.querySelectorAll('i')){
  tick.classList.toggle('exact',+tick.dataset.n===value);
  tick.classList.toggle('past',+tick.dataset.n<value)
 }
}
for(const [id,a] of Object.entries(axes)){
 const input=$('#'+id),line=input.previousElementSibling;
 line.innerHTML=a.map((n,i)=>'<i data-n="'+n+'" style="left:'+(i*100/(a.length-1))+'%"></i>').join('')+'<b></b>';
 const adjust=n=>id==='opening'?opening(n):seek(n);
 const follow=e=>{
  const r=line.getBoundingClientRect(),at=clamp((e.clientX-r.left)/r.width,0,1)*(a.length-1),index=Math.min(a.length-2,Math.floor(at));
  const val=Math.round(a[index]+(a[index+1]-a[index])*(at-index));
  if(val!==input.valueAsNumber)adjust(val)
 };
 input.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  e.preventDefault();input.focus({preventScroll:true});input.setPointerCapture(e.pointerId);
  rangeDrag=e.pointerId;if(learn)pause();follow(e)
 };
 input.onpointermove=e=>{if(rangeDrag===e.pointerId)follow(e)};
 input.onpointerup=e=>{if(rangeDrag===e.pointerId){follow(e);rangeDrag=null;sync()}};
 input.onlostpointercapture=input.onpointercancel=()=>{rangeDrag=null;sync()};
 input.oninput=()=>adjust(input.valueAsNumber);
 input.onkeydown=e=>{
  if(!['PageUp','PageDown'].includes(e.key))return;
  e.preventDefault();const v=input.valueAsNumber;
  const n=e.key==='PageUp'?a.find(n=>n>v):a.findLast(n=>n<v);
  if(n!==undefined)adjust(n)
 };
}
function labelPhases(){
 const narrow=(window.innerWidth<1250&&!full)||window.innerWidth<=1050;
 const prev=$('#phases').contains(document.activeElement)?document.activeElement.dataset.phase:null;
 const html=phases.map(([n,title,,,short],i)=>{
  const label=narrow?shortTitles[i]:short;
  return `<button data-phase="${n}" title="${title} · ${n} %" aria-label="${key(i+1)} ${label}${title===label?'':' · '+title}"><span>${key(i+1)}</span> ${label}</button>`
 }).join('');
 const holder=$('#phases');
 if(holder.dataset.narrow===String(narrow))return;
 holder.dataset.narrow=String(narrow);holder.innerHTML=html;
 if(prev)holder.querySelector('[data-phase="'+prev+'"]')?.focus({preventScroll:true})
}
const plans={coupe:'Coupe',detail:'Détail',paire:'Comparer'};
const pairNotes=[
 'Suivez le feutre face à sa corde. Elle est horizontale sur le piano à queue et verticale sur le droit.',
 'Les deux marteaux accélèrent. Celui du piano à queue monte, celui du droit avance vers les cordes.',
 'Sur les deux pianos, le marteau termine sa course librement. Le retrait du bâton se voit dans la coupe.',
 'Les deux marteaux touchent les cordes. Un seul Do4 sert de référence pour cette frappe commune.',
 'Les marteaux s’écartent. La gravité aide le retour sur le piano à queue, un ressort et une lanière sur le droit.',
 'La touche reste enfoncée. Aucun des deux marteaux ne reste contre la corde.',
 'Sur le piano à queue, le levier facilite la répétition. Le droit demande de relâcher davantage la touche.',
 'Les deux marteaux ont retrouvé leur repos. Revenez dans la coupe pour suivre le bâton.'
];
function paintPhase(){
 const index=phaseIndex(),row=phases[index];
 const val=row[1]+' · '+phase+' %';
 setRange('progress',phase,'Phase '+(index+1)+' sur 8 · '+val);$('#position').textContent=val;
 $('#action').innerHTML=plan==='paire'?comparison(phase):diagram(phase,plan==='detail');
 for(const item of $$('[data-rep]'))press(item,item.dataset.rep===plan);
 $('#guide').textContent=small()?({paire:'Do4 · deux sens de frappe · schémas de principe',detail:'Do4 · bâton et rouleau · détail hors échelle',coupe:'Do4 · coupe hors échelle · glissez sur le dessin.'})[plan]:plan==='paire'?'Do4 · même instant, deux directions de frappe · schémas de principe':plan==='detail'?'Bâton et rouleau · détail de la coupe hors échelle':'Do4 · coupe hors échelle · glissez pour suivre le geste.';
 $('#before').disabled=phase===0;$('#after').disabled=phase===100;
 const count='Phase '+key(index+1)+' / 08';
 const prose=plan==='paire'?pairNotes[index]:row[2];
 if($('#phaseCount').textContent!==count||$('#phaseText').textContent!==prose){
  $('#phaseCount').textContent=count;
  $('.summary').innerHTML='<b>'+row[1]+'</b> '+prose;
  $('#phaseTitle').textContent=row[1];$('#phaseText').textContent=prose;
  $('#next').innerHTML=row[3]+icons.ArrowRight
 }
 for(const el of $$('[data-phase]')){
  press(el,Number(el.dataset.phase)===row[0]);
  el.classList.toggle('past',Number(el.dataset.phase)<row[0])
 }
 const title=timer?'Pause':motion.matches?(phase===100?'Au repos':'Avancer'):phase===100?'Rejouer':phase?'Reprendre':'Lire le geste';
 if($('#play').textContent!==title)$('#play').innerHTML=icon(timer?'Pause':'Play',title)
}
function pause(){
 const running=timer!==null;clearInterval(timer);timer=null;
 silence();if(running){paintPhase();sync()}
}
function seek(n,read=false){
 if(!read)pause();
 const last=phase;phase=percent(n);
 if(phase===100&&timer)pause();
 if(read&&last<44&&phase>=44&&!muted)note();
 if(phase>=93&&read)silence();
 paintPhase();if(!timer)sync()
}
function step(dir){
 const row=dir>0?phases.find(([p])=>p>phase):phases.findLast(([p])=>p<phase);
 if(row)seek(row[0])
}
function toggle(){
 if(timer){pause();return}
 if(phase===100){seek(0);if(motion.matches)return}
 if(motion.matches){step(1);if(phase===44&&!muted)note();return}
 timer=setInterval(()=>seek(phase+1,true),70);paintPhase()
}
function mode(next,representation=plan){
 pause();learn=next;plan=representation;sync();
 if(next)paintPhase();else observe();
 if(!document.activeElement.getClientRects().length||document.activeElement===document.body)(learn?$('#understand'):$('#observe')).focus({preventScroll:true});
 window.scrollTo(0,0)
}
function setFull(newValue){
 full=newValue;root.classList.toggle('immersive',full);
 $('#full').innerHTML=full?icons.Minimize:icons.Maximize;
 $('#full').title=$('#full').ariaLabel=full?'Rétablir la notice':'Agrandir la scène';
 labelPhases();sync();if(learn)paintPhase();else observe()
}
function dialog(title,content){
 pause();$('#dialogTitle').textContent=title;$('#body').innerHTML=content;
 if(!panel.open)panel.showModal();panel.scrollTop=0;$('#close').focus()
}
const limits=`<p>Les prises D55 montrent le piano à queue. Le couvercle passe de la vue fermée à la vue ouverte à 13 %. Après 25 %, un dessin montre la séparation progressive des familles. Les calques et l’isolement utilisent aussi ce dessin.</p>
<p>La phase de Do4 reste en mémoire pendant l’observation. Les photos ne peuvent montrer ni la course de la touche ni la position du marteau. Revenez dans Comprendre pour retrouver le geste en pause.</p>
<p>Coupe et Détail partagent le même schéma. Comparer illustre les deux directions de frappe. Le temps est ralenti et les déplacements amplifiés. Un seul Do4 sert de référence sonore.</p>
<p>La mécanique 3D, le piano droit photoréaliste, les cinq autres parcours, les pédales actives, le MIDI et les langues restent hors de cette maquette.</p><a href="README.md">Consulter la feuille de route</a>`;

const exercises=[
['De la touche au marteau','Pourquoi le marteau peut-il repartir si la touche reste enfoncée ?'],
['Vibration des cordes','Pourquoi le grave tient-il dans la caisse ? Comparer les cordes filées et les unissons.'],
['Résonance et table','Suivre la vibration au chevalet, puis à la table d’harmonie.'],
['Silence et pédales','Relâcher avec et sans pédale forte, puis essayer une note sans étouffoir.'],
['Nuances','Comparer le décalage latéral et la réduction de la course du marteau.'],
['Répétition et comparaison synchronisée','Rejouer les deux pianos après un même relâchement partiel.']
];
function atlas(){
  const children=[['cover'],['frame','pins'],['strings'],['board'],['keys','lyre']];
  dialog('Anatomie','<p>Choisissez un détail ou réglez les familles du schéma. La photo reste intacte.</p>'+layerNames.map((name,i)=>
   '<section class="family"><h3>'+name+'</h3><div class="visibility">'+['Visible','Fantôme','Masqué'].map((s,v)=>'<button data-mask="'+i+'-'+v+'" aria-pressed="'+(masks[i]===v)+'">'+s+'</button>').join('')+'</div><div class="links">'+children[i].map(id=>'<button data-select="'+id+'">'+serial(id)+' · '+parts[id][0]+icons.ChevronRight+'</button>').join('')+'</div></section>').join('')+'<button class="cta" id="showall">Rétablir la photo</button>')
}
function reveal(){
 if(small())stage.scrollIntoView({block:'center'})
}
function goToPart(){
 if(full)setFull(false);
 $('#partTitle').setAttribute('tabindex','-1');$('#partTitle').focus({preventScroll:true});
 $('.notice').scrollIntoView({block:'center'})
}
function showMenu(){
 const jump=['coupe','detail','paire'].map((id,i)=>'<button data-go="'+id+'">'+['Coupe','Détail','Comparer'][i]+'</button>').join('');
 dialog('Aide et réglages',`<p>${learn?'Glissez sur la coupe ou choisissez une phase.':'Touchez un repère pour choisir une pièce. Glissez sur le piano pour changer d’angle.'}</p>
 <div class="links"><button id="manual">${icons.CircleHelp}Guide et raccourcis</button><button id="settings">${icons.SlidersHorizontal}Réglages</button></div>
 <h3>Geste de Do4 · ${phase} %</h3><div class="visibility">${jump}</div>
 <h3>Instrument</h3><div class="links"><button id="resumeObserver">${icons.Eye}Retrouver ma vue</button><button id="resetView">${icons.RotateCcw}Vue initiale</button></div>
 <h3>Revue de la maquette</h3><div class="links"><button id="capacity">Ce qui fonctionne</button><a href="README.md">Feuille de route</a></div>`)
}
function showViews(){
 const cards=Object.entries(presets).map(([v,t])=>`<button data-view="${v}" aria-pressed="${amount>=13&&view===v}"><img src="${studio.photo(v)}" width="1440" height="900" alt="">${t}</button>`).join('');
 dialog('Point de vue',`<div class="cameras">${cards}</div><p>${amount<13?'Ces angles montrent le piano ouvert.':'Glissez horizontalement sur l’instrument pour parcourir les trois vues.'}</p><button class="sub" id="resetView">${icons.RotateCcw}Rétablir la vue initiale</button>`)
}
const help=`<h3>Observer</h3><p>Choisissez une pièce sur le piano ou dans Anatomie. Centrer ouvre une vue rapprochée. Les calques et Isoler passent au schéma. Les boutons + et − règlent le zoom. Les flèches déplacent la loupe.</p>
<h3>Comprendre</h3><p>Les flèches gauche et droite changent de phase. Espace lance ou suspend la lecture. Les curseurs restent silencieux. Le son commence au passage de la frappe en lecture.</p>
<h3>Reprendre</h3><p>O rejoint Observer et C rejoint Comprendre. 1, 2 et 3 affichent la coupe, le détail et la comparaison. Chaque bascule conserve l’instant et met la lecture en pause. Le bouton de retour au repos est la seule remise à zéro du geste en cours.</p>
<h3>Au clavier</h3><p>F agrandit la scène. Échap ferme d’abord le panneau ou l’outil courant. Sur un curseur, les flèches avancent de 1 % et les touches de page changent de repère. Les commandes focalisées gardent la priorité.</p>`;
const settings=`<h3>Son</h3><p>Le haut-parleur de l’en-tête coupe ou réactive le Do4. Le son reste commun aux deux schémas.</p>
<h3>Animation</h3><p>La préférence de mouvement réduit du système est respectée. Avancer montre alors une pose à la fois.</p>
<h3>Fonctions de la V1</h3><p>Cette maquette est en français. L’anglais, le MIDI, le volume, les profils AZERTY et QWERTY et les raccourcis personnalisés restent prévus pour la V2.</p>`;
const notes=`<p>Cette étude fait entendre une seule note, Do4. La1 et Do7 sont prévus dans Observer.</p>
 <button class="play" id="sample">${icons.Volume2}Écouter Do4</button>
 <h3>De la corde à la table</h3><p>Le chevalet transmet les vibrations des cordes à la table d’harmonie qui fait vibrer l’air.</p>
 <h3>Modifier la résonance</h3><p>À droite, la pédale forte libère les cordes amorties. À gauche, la pédale douce modifie la frappe. Leur action sera manipulable dans les parcours 4 et 5.</p>
 <button class="cta" id="pedals">Voir les pédales${icons.ArrowRight}</button>`;
click('#atlas',atlas);click('#layersButton',atlas);click('#help',showMenu);click('#chooseView',showViews);
click('#limits',()=>dialog('Ce qui fonctionne',limits));
click('#notes',()=>dialog('Notes et pédales',notes));
click('#compare',()=>mode(true,'paire'));
click('#lessons',()=>dialog('Six parcours',exercises.map(([name,body],i)=>'<section class="family"><h3>'+(i+1)+'. '+name+'</h3><p>'+body+'</p>'+(i?'<small>Parcours prévu</small>':'<button id="chapter1" class="cta">Retrouver le geste · '+phase+' %'+icons.ArrowRight+'</button>')+'</section>').join('')));
function closePanel(){
 panel.close();
 if(!document.activeElement.getClientRects().length||document.activeElement===document.body)(learn?$('#understand'):full?(schema()?$('#layersButton'):$('#chooseView')):$('#atlas')).focus({preventScroll:true})
}
click('#body',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.mask){
  const [i,v]=b.dataset.mask.split('-').map(Number);
  masks[i]=v;focus=isolated=loupe=false;
  for(const el of b.parentNode.children)press(el,b===el);
  observe();return
 }
 if(b.id==='capacity')return dialog('Ce qui fonctionne',limits);
 if(b.id==='manual')return dialog('Guide et raccourcis',help);
 if(b.id==='settings')return dialog('Réglages',settings);
 closePanel();
 if(b.dataset.select){selectPart(b.dataset.select);reveal()}
 else if(b.dataset.view)changeView(b.dataset.view);
 else if(b.dataset.go)mode(true,b.dataset.go);
 else if(b.id==='showall'||b.id==='resetView'){if(learn)mode(false);reset()}
 else if(b.id==='chapter1')mode(true);
 else if(b.id==='resumeObserver')mode(false);
 else if(b.id==='pedals'){selectPart('lyre');focus=true;observe();reveal()}
 else if(b.id==='sample')note()
});
click('#close',closePanel);panel.oncancel=e=>{e.preventDefault();closePanel()};

click('#toBoard',()=>{pause();sync()});
click('#sound',()=>{muted=!muted;silence();audioUI();sync()});
click('#note',()=>{if(muted){muted=false;audioUI();sync()}note();say('Do4 · corde, chevalet, table d’harmonie')});
click('#full',()=>setFull(!full));
click('#observe',()=>mode(false));click('#understand',()=>mode(true));click('#start',()=>mode(true,phase?plan:'coupe'));
click('#play',toggle);
click('#next',()=>phase===100?mode(false):step(1));
click('#replay',()=>seek(0));click('#after',()=>step(1));click('#before',()=>step(-1));
click('#focus',()=>{focus=!focus;loupe=false;observe();reveal()});
click('#isolate',()=>{isolated=!isolated;focus=loupe=false;observe();reveal()});
click('#center',()=>{changeZoom(0);$('#more').focus({preventScroll:true})});
click('#returnPhoto',()=>{reset();$('#chooseView').focus({preventScroll:true})});
click('#leaveDetail',()=>{focus=loupe=false;observe();(schema()?$('#layersButton'):$('#chooseView')).focus({preventScroll:true})});
click('#more',()=>changeZoom(.2));click('#less',()=>changeZoom(-.2));
click('#lens',()=>{loupe=!loupe;photos();sync()});click('#pins',()=>{rep=!rep;photos();sync()});
click('#gesture',e=>{if(e.target.closest('#selected'))goToPart();else if(e.target.closest('#resume'))mode(true)});
click('#phases',e=>{const b=e.target.closest('[data-phase]');if(b)seek(+b.dataset.phase)});
for(const el of $$('[data-stop]'))el.onclick=()=>opening(+el.dataset.stop);
for(const el of $$('[data-rep]'))el.onclick=()=>{pause();plan=el.dataset.rep;sync();paintPhase()};
click('#tags',e=>{const el=e.target.closest('[data-part]');if(el)selectPart(el.dataset.part)});
function pointLens(e){
 const rect=$('.photo').getBoundingClientRect();
 positionLens((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);sync()
}
stage.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||e.target.closest('button')||(!learn&&schema()))return;
 stage.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,p:phase};if(learn)pause();else if(loupe)pointLens(e)
};
stage.onpointermove=e=>{
 if(loupe&&!learn)pointLens(e);
 else if(drag&&learn)seek(drag.p+Math.round(130*(e.clientX-drag.x)/stage.clientWidth))
};
stage.onpointercancel=()=>{drag=null;sync()};
stage.onpointerup=e=>{
 if(drag&&!learn&&!loupe&&!focus&&Math.abs(e.clientX-drag.x)>36){
  const views=Object.keys(presets);
  changeView(views[(views.indexOf(view)+(e.clientX>drag.x?1:2))%3])
 }
 drag=null;sync()
};
window.onkeydown=e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||panel.open||e.defaultPrevented)return;
 const k=e.key.toLowerCase();
 if(k==='escape'){
  if(full)setFull(false);
  else if(learn&&plan!=='coupe'){pause();plan='coupe';sync();paintPhase()}
  else if(learn)mode(false);
  else if(loupe||focus||isolated){
   if(loupe)loupe=false;else if(focus)focus=false;else isolated=false;
   observe()
  }else if(activeZoom()!==1)changeZoom(0);
  else reset();
  return
 }
 if(k==='f'){setFull(!full);return}
 if(k==='o'||k==='c'){mode(k==='c');return}
 if(['1','2','3'].includes(k)){mode(true,Object.keys(plans)[Number(k)-1]);return}
 if(e.target.matches('input')||(k===' '&&e.target.closest('button,a')))return;
 if(!learn&&loupe&&k.startsWith('arrow')){
  e.preventDefault();positionLens(lensX+(k==='arrowright'?.03:k==='arrowleft'?-.03:0),lensY+(k==='arrowdown'?.03:k==='arrowup'?-.03:0));sync()
 }else if(learn&&['arrowleft','arrowright'].includes(k)){e.preventDefault();step(k==='arrowleft'?-1:1)}
 else if(k===' '&&!e.repeat){e.preventDefault();learn?toggle():note()}
 else if(!learn&&['+','=','-'].includes(k)&&!schema()&&!loupe){e.preventDefault();changeZoom(k==='-'?-.2:.2)}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
motion.addEventListener('change',()=>{pause();paintPhase()});
new ResizeObserver(()=>{labelPhases();if(learn)paintPhase();else photos()}).observe(stage);
$('#piano').onload=()=>{markers();positionLens()};
for(const el of $$('button[aria-label]'))el.title=el.ariaLabel;
audioUI();labelPhases();setFull(full);observe();paintPhase();
