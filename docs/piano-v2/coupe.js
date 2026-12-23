// Poses éditoriales et interpolation schématique. Aucune géométrie de production.
const phases = [
  [0,'Repos','Posez le doigt sur la touche. Le bâton d’échappement se trouve sous le rouleau du marteau.','Enfoncer la touche','Repos'],
  [21,'Transmission','La touche bascule. Son arrière soulève le chevalet de mécanique. Le bâton pousse le rouleau du marteau.','Suivre le bâton','Transmission'],
  [34,'Échappement','Le bâton se dérobe sous le rouleau. Le marteau poursuit seul sa course vers les cordes, même si la touche reste enfoncée.','Voir la frappe','Échappement'],
  [44,'Frappe','Le feutre du marteau touche les cordes horizontales. La note commence ici, après le retrait du bâton.','Voir le rebond','Frappe'],
  [54,'Rebond','Le marteau s’écarte des cordes. L’attrape le retient pour éviter une seconde frappe. Les cordes vibrent librement.','Maintenir la touche','Rebond'],
  [65,'Touche maintenue','Gardez la touche au fond. Le marteau reste à distance et l’étouffoir reste levé. Le son décroît.','Relever un peu','Tenue'],
  [79,'Relâchement partiel','Le levier de répétition soutient le marteau. Le bâton se replace avant la remontée complète de la touche.','Relâcher la touche','Retour partiel'],
  [100,'Relâchement complet','Sans pédale forte, l’étouffoir freine les cordes du Do4. Le marteau est prêt pour une nouvelle frappe.','Revenir au clavier','Repos final']
];
function sample(p,values){
  const next=phases.findIndex(row=>row[0]>p);
  if(next<0)return values.at(-1);
  const a=phases[next-1][0],b=phases[next][0];
  return values[next-1]+(values[next]-values[next-1])*(p-a)/(b-a);
}
function diagram(p,detail=false){
  const compact=document.querySelector('#stage').clientWidth<600;
  const k=sample(p,[0,.51,.83,1,1,1,.6,0]);
  const h=sample(p,[0,.39,.77,1,.59,.59,.41,0]);
  const j=sample(p,[0,0,1,1,1,1,0,0]);
  const up=Math.min(1,Math.max(0,Math.min((p-8)/18,(95-p)/20)));
  const lift=6.7*k, turn=-9.45*h;
  const rad=Math.PI/180;
  const rollerX=355+131*Math.cos(turn*rad)-23*Math.sin(turn*rad);
  const rollerY=196+131*Math.sin(turn*rad)+23*Math.cos(turn*rad);
  const jackX=705-219*Math.cos(lift*rad)+10*Math.sin(lift*rad);
  const jackY=305-219*Math.sin(lift*rad)-10*Math.cos(lift*rad);
  const tipX=rollerX-43*j,tipY=rollerY+15-j*6;
  const headX=355+359*Math.cos(turn*rad)+72*Math.sin(turn*rad), headY=196+359*Math.sin(turn*rad)-72*Math.cos(turn*rad);
  const active=p<21?'key':p<34?'lever':p<44?'jack':p<65?'hammer':p<79?'string':p<100?'jack':'key';
  const hi=x=>active===x?'var(--accent)':'var(--outline)';
  const weight=x=>active===x?3.5:1.75;
  const pin=(x,y,r=5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="var(--brass)" stroke="var(--outline)" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="${r/3}" fill="var(--outline)" stroke="none"/>`;
  function leader(id,label,x,y,X,Y,right=false){
    const c=active===id?'var(--accent)':'var(--ink)';
    return `<g fill="${c}" class="ref"><path d="M${x} ${y} L${X+(right?-28:28)} ${Y-5} H${X+(right?-9:9)}" stroke="${c}" stroke-width="1.45" fill="none"/>
    <circle cx="${x}" cy="${y}" r="4.25" stroke="var(--base)" stroke-width="1.3"/>
    <text x="${X}" y="${Y}" text-anchor="${right?'start':'end'}" class="${active===id?'chosen':''}">${label}</text></g>`
  }
  return `<svg viewBox="${detail?'260 119 452 239':'0 0 900 476'}" role="img" aria-label="${detail?'Détail du bâton et du rouleau':'Coupe simplifiée du piano à queue'}. ${phases.findLast(([n])=>p>=n)[1]}. ${j>.5?'Le bâton est écarté du rouleau.':'Le bâton se trouve sous le rouleau.'}">
  <defs>
    <pattern id="bois" width="54" height="8" patternUnits="userSpaceOnUse"><rect width="54" height="8" fill="var(--wood)"/><path d="M0 3Q13 1 32 3T54 3M5 6H29" fill="none" stroke="var(--outline)" stroke-width=".55" opacity=".13"/></pattern>
    <pattern id="coupe" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v6" stroke="var(--muted)" stroke-width="1.2"/></pattern>
    <marker id="fleche" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto-start-reverse"><path d="M0 0L6 3L0 6Z" fill="var(--accent)"/></marker>
  </defs>
  <g stroke="var(--outline)" stroke-linejoin="round" stroke-width="1.8" fill="url(#bois)">
  <!-- Plan de cordes, étouffoir -->
  <path d="M322 66H843" stroke="${hi('string')}" stroke-width="4"/><path d="M322 65H843" stroke="var(--brass)" stroke-width="1.8"/>
  ${p>=44&&p<94?`<path d="M345 66Q570 ${66-(94-p)*.51} 835 66Q570 ${66+(94-p)*.51} 345 66" fill="none" stroke="var(--accent)" stroke-width="1.6"/>`:''}
  <g transform="translate(0 ${-up*23})"><path d="M762 51h44l-5 13h-34z" fill="var(--felt)"/><rect x="756" y="35" width="54" height="16" rx="3" fill="var(--ebony)"/><path d="M809 46h8v153" fill="none" stroke="var(--brass)" stroke-width="4"/></g>
  <!-- Supports et axe -->
  <path d="M60 406H842v14H60z" fill="url(#coupe)"/>
  <path d="M310 405l17-21h16l17 21ZM690 304l20-13h34v27h-54ZM315 188h41v17h-41z" fill="var(--brass)"/>
  <path d="M310 185h-32v34h32zM744 284h48v47h-48z" fill="url(#coupe)"/>
  <path d="M110 389h68v16h-68M685 390h50v15h-50" fill="var(--felt)"/>
  <!-- Touche et pilote -->
  <g transform="rotate(${-2.85*k} 335 370)" stroke="${hi('key')}" stroke-width="${weight('key')}">
  <path d="M75 354H758v29H75z"/><path d="M72 345h203v9H82v29H72z" fill="var(--ivory)"/>
  <path d="M589 354v-31h14v31M584 325q1-11 12-11t12 11z" fill="var(--brass)"/>
  <path d="M190 362h117m59 0h185M188 376h91" opacity=".5" stroke-width="1"/>
  ${pin(335,370,7)}
  <path d="M728 354l38-113" stroke="var(--brass)" stroke-width="5"/><path d="M763 239l-7-34 19-4 9 36z" fill="var(--felt)"/>
  </g>
  <!-- Chevalet de mécanique -->
  <g transform="rotate(${lift} 705 305)" stroke="${hi('lever')}" stroke-width="${weight('lever')}">
  <path d="M476 284h22l12 10h130l16-10h18l12 10h18q11 0 11 11t-11 10H477Z"/>
  <path d="M549 294v-40h25v40M583 314h26" stroke-width="3"/>
  ${pin(705,305,7)}
  </g>
  <!-- Levier de répétition, interrompu visuellement au droit du bâton -->
  <path d="M496 ${rollerY+13}L${561+lift} ${255-16*k}l40 1" stroke="var(--outline)" stroke-width="11" fill="none"/>
  <path d="M505 ${rollerY+13}L${561+lift} ${255-16*k}l40 1" stroke="var(--wood)" stroke-width="7" fill="none"/>
  ${pin(561+lift,255-16*k)}
  <!-- Bâton et rouleau -->
  <path d="M${jackX-8} ${jackY+3} L${tipX-7} ${tipY} h14 L${jackX+9} ${jackY-11}v14Z" stroke="${hi('jack')}" stroke-width="${weight('jack')}"/>
  <path d="M${jackX} ${jackY}l-42 ${j*8-5}" stroke="var(--outline)" stroke-width="9"/>
  ${pin(jackX,jackY)}
  <g transform="rotate(${turn} 355 196)" stroke="${hi('hammer')}" stroke-width="${weight('hammer')}">
  <path d="M351 188h338l42-4v24l-42-5H351q-8-7 0-15Z"/>
  <rect x="478" y="203" width="16" height="13"/>
  <circle cx="486" cy="219" r="15" fill="var(--ivory)"/>${pin(486,219,8)}
  <path d="M696 195C690 183 676 163 680 147C685 118 737 114 746 146Q752 168 733 194Z" fill="var(--ivory)"/>
  <path d="M702 194Q672 143 714 141T727 194Z" fill="var(--felt)"/>
  <path d="M703 202Q684 151 714 151T725 202Z"/>
  ${pin(355,196,7)}${pin(714,194)}
  </g>
  </g>
  <!-- Trajectoires du geste et du marteau -->
  <g stroke="var(--accent)" stroke-width="3" fill="none" marker-end="url(#fleche)">
  <path d="${p<79||p===100?'M143 263v66':'M143 329v-66'}"/>
  ${p<44?'<path d="M638 150q-8-26-8-62"/>':p<79?'<path d="M638 85q0 26 8 52"/>':''}
  ${active==='jack'&&j>.5?`<path d="M468 ${tipY-16}h-48"/>`:''}
  </g>
  ${p>=28&&p<44?`<circle cx="466" cy="${rollerY+11}" r="53" fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="4 5"/>`:''}
  ${leader('string','Cordes',436,66,286,72)}
  ${leader('hammer','Marteau',headX-16,headY+27,596,36)}
  ${leader('jack',compact?'Bâton':'Bâton d’échappement',tipX+6,tipY+11,361,272)}
  ${leader('lever',compact?'Chevalet':'Chevalet de mécanique',645,305-lift,622,452,true)}
  ${leader('key','Touche',215,369+k*5,187,451)}
  <text class="instruction chosen" x="106" y="221" text-anchor="middle" fill="var(--accent)">${p<44?'Appuyer':p<79?'Tenir':p<100?'Relâcher':'Rejouer'}</text>
  ${detail?detailLabels(rollerX,rollerY,tipX,tipY,lift,k):''}
  </svg>`;
}
const layerNames=['Meuble','Cadre','Cordes','Table d’harmonie','Clavier et mécanique'];
function exploded(amount,masks,isolated){
  const split=Math.max(0,(amount-25)/75), remove=Math.min(1,split*75/35);
  const shape='M0 0H323V-208C323-330 220-267 174-342C105-451 0-400 0-305Z';
  const caseShape=`<path d="${shape}" stroke-width="15" stroke="var(--ebony)" fill="var(--wash)"/><path d="${shape}" fill="none" stroke="var(--brass)" stroke-width="2"/>`;
  const frame=`<path d="${shape}" fill="none" stroke="var(--brass)" stroke-width="14"/><path d="M8-98L191-320M113 0L261-252M239-5L312-178M6-71H320" stroke-width="11" fill="none" stroke="var(--brass)"/>`;
  const strings=Array.from({length:44},(_,i)=>`<path d="M${7+i*7}-12l${i<13?82:-8} -${i<13?300:319-i*3}" stroke="${i<13?'#b37139':'var(--muted)'}" stroke-width="${i<13?3:2}"/>`).join('');
  const board=`<path d="${shape}" fill="var(--wood)"/><path d="M20-210Q190-172 292-102M30-258l110-8" stroke="var(--outline)" fill="none" stroke-width="9"/>`;
  const keys=Array.from({length:28},(_,i)=>`<path d="M${i*11} 0v-97h11v97z" fill="var(--ivory)"/>${[1,2,4,5,6].includes(i%7)?`<rect x="${i*11-3}" y="-98" width="7" height="57" fill="var(--ebony)"/>`:''}`).join('');
  const elements=[caseShape,frame,strings,board,keys];
  const y=[265-158*remove,275-77*split,285+3*split,295+78*split,320+115*remove];
  const short=document.querySelector('#stage').clientWidth<590;
  const labels=short?['Meuble','Cadre','Cordes','Table','Clavier']:layerNames;
  const x=[315+32*remove,315,315,315,315-57*remove];
  return `<svg viewBox="0 0 900 510" role="img" aria-label="Configuration schématique du piano par famille">
  <g stroke="var(--muted)" stroke-dasharray="4 7" opacity=".5" fill="none"><path d="M315 88v295M605 105v309M315 380l-60 55"/></g>
  ${[3,2,1,0,4].map(i=>{
    const state=isolated?(isolated===i+1?0:2):masks[i];
    if(state===2)return '';
    const X=isolated?330:x[i],Y=isolated?300:y[i];
    const left=i===0||i===3||i===4;
    const ty=isolated?280:[86,164,250,343,424][i];
    return `<g opacity="${state===1?.33:1}"><g transform="matrix(.94 .085 .21 .21 ${X} ${Y})" stroke="var(--outline)" stroke-width="2.1" stroke-linejoin="round">${elements[i]}</g>
    <path d="M${left?209:708} ${ty}L${left?X+13:X+278} ${Y+(left?-3:11)}" stroke="var(--ink)"/>
    <text x="${left?200:718}" y="${ty+5}" text-anchor="${left?'end':'start'}" fill="var(--ink)">${labels[i]}</text></g>`
  }).join('')}
  <text x="450" y="492" text-anchor="middle" fill="var(--muted)">${isolated?'Famille isolée':amount===60?'Démonté':amount===100?'Éclaté':'Configuration'} · schéma hors échelle</text></svg>`
}

// Deux lectures du même instant. Aucun calcul de mouvement 3D.
function detailLabels(rx,ry,tx,ty,lift,k){
 const leverY=(ry+13+255-16*k)/2;
 const leverX=(496+561+lift)/2;
 return `<g class="macroLegend" fill="var(--outline)">
 <path d="M${rx+10} ${ry-5} L535 140 H560" stroke="var(--outline)" fill="none" stroke-width="1"/>
 <circle cx="${rx+10}" cy="${ry-5}" r="2.8" stroke="var(--base)"/>
 <text x="567" y="145">Rouleau</text>
 <path d="M${tx+2} ${ty+13} L395 252 H378" stroke="var(--accent)" fill="none" stroke-width="1"/>
 <circle cx="${tx+2}" cy="${ty+13}" r="2.8" fill="var(--accent)" stroke="var(--base)"/>
 <text x="372" y="257" text-anchor="end" fill="var(--accent)">Bâton</text>
 <path d="M${leverX} ${leverY} L589 267 H596" fill="none" stroke="var(--outline)"/>
 <circle cx="${leverX}" cy="${leverY}" r="2.8" stroke="var(--base)"/>
 <text x="602" y="272">Levier</text>
 </g>`;
}
function comparison(p){
 const compact=document.querySelector('#stage').clientWidth<590;
 const step=phases.findLast(([n])=>p>=n)[1];
 const angle=(a,b,c)=>(Math.asin(c/Math.hypot(a,b))-Math.atan2(b,a))*180/Math.PI;
 const f=sample(p,[0,.39,.77,1,.59,.59,.41,0]);
 const u=sample(p,[0,.39,.77,1,.47,.47,.12,0]);
 const head=(x,y,r,X,Y)=>`<g transform="translate(${x} ${y}) rotate(${r})" stroke="var(--outline)" stroke-width="3">
   <path d="M0 0 L${X} ${Y}" stroke-width="17"/><path d="M0 0 L${X} ${Y}" stroke="var(--wood)" stroke-width="11"/>
   <circle r="13" fill="var(--brass)"/><circle r="5" fill="var(--base)"/>
   <g transform="translate(${X} ${Y})"><circle r="29" fill="var(--ivory)" stroke="var(--accent)" stroke-width="4"/><circle r="18" fill="var(--felt)"/><circle r="10" fill="var(--wood)"/></g>
 </g>`;
 return `<svg class="pairDiagram" viewBox="0 0 900 476" role="img" aria-label="${step}. À gauche le piano à queue frappe vers le haut. À droite le piano droit frappe en avant. Schéma de principe.">
 <defs><marker id="tip" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto-start-reverse"><path d="M0 0L6 3L0 6Z" fill="var(--accent)"/></marker></defs>
 <path d="M450 36v407" stroke="var(--rule)" stroke-width="1.5"/>
 <g text-anchor="middle" fill="var(--ink)">
   <text x="225" y="57" class="pairTitle">Piano à queue</text>
   <text x="675" y="57" class="pairTitle">Piano droit</text>
   <text x="225" y="100">Cordes horizontales</text>
   <text x="675" y="100">Cordes verticales</text>
   <text x="225" y="451" class="return">${compact?'Retour par gravité':'Retour surtout par gravité'}</text>
   <text x="675" y="451" class="return">Ressort et lanière</text>
 </g>
 <path d="M43 125H405M830 119V384" fill="none" stroke="var(--outline)" stroke-width="4"/>
 <path d="M43 125H405M830 119V384" fill="none" stroke="var(--brass)" stroke-width="1.7"/>
 ${p>=44&&p<94?`<path d="M43 125Q218 ${125-(94-p)*.51} 405 125Q218 ${125+(94-p)*.51} 43 125M830 119Q${830-(94-p)*.46} 235 830 384Q${830+(94-p)*.46} 235 830 119" fill="none" stroke="var(--accent)" stroke-width="2"/>`:''}
 ${head(78,333,-angle(247,53,179)*f,247,-53)}
 ${head(606,378,angle(219,53,195)*u,53,-219)}
 <g stroke="var(--accent)" stroke-width="4" fill="none" marker-end="url(#tip)">
 <path d="${p<=44||p===100?'M385 279V168':'M385 168V279'}"/>
 <path d="${p<=44||p===100?'M701 329H798':'M798 329H701'}"/>
 </g>
 <g fill="var(--accent)" text-anchor="middle"><text x="225" y="413">${p<44||p===100?'Vers le haut':p===44?'Contact':'Vers le bas'}</text>
 <text x="675" y="413">${p<44||p===100?'Vers l’avant':p===44?'Contact':'Vers l’arrière'}</text></g>
 </svg>`;
}
