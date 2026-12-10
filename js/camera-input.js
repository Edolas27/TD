/* =====================================================================
   KAMERA – passt das Feld immer zwischen die Leisten ein (Hoch- und Querformat)
   ===================================================================== */
const $=id=>document.getElementById(id), topEl=$('top'), botEl=$('bottom'), flashEl=$('flash'), infoEl=$('info'), selEl=$('panel');
const camTarget=new THREE.Vector3(), corners=[], camDir=new THREE.Vector3(0,.88,.47), bnd={hx:9,hz:6};
const ZMAX=3.2, view={zoom:1,x:0,z:0,to:null,lift:0,liftT:0,ox:0,oy:0,shk:0,sx:0,sy:0}, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function setBounds(left,top,bottom){            // sichtbarer Bereich: Brett plus Rampen der Eingänge
  const x0=-(COLS/2+(left?1.75:.35)), x1=COLS/2+.35, z0=-(ROWS/2+(top?1.75:.35)), z1=ROWS/2+(bottom?1.75:.35);
  bnd.hx=(x1-x0)/2; bnd.hz=(z1-z0)/2;
  camTarget.set((x0+x1)/2,0,(z0+z1)/2); corners.length=0;
  for(const y of [0,1.3]) for(const x of [x0,x1]) for(const z of [z0,z1]) corners.push(new THREE.Vector3(x,y,z));
}
/* Zoom und Verschieben: die Kamera rückt entlang ihrer Blickrichtung näher, das Ziel wandert übers Brett */
const vT=new THREE.Vector3();
function applyView(){
  const k=1-1/view.zoom; view.x=clamp(view.x,-bnd.hx*k,bnd.hx*k); view.z=clamp(view.z,-bnd.hz*k,bnd.hz*k);
  vT.set(camTarget.x+view.x,0,camTarget.z+view.z);
  camera.position.copy(camDir).multiplyScalar(state.fitDist/view.zoom).add(vT); camera.lookAt(vT); camera.updateMatrixWorld();
  const bc=$('bCenter'), hid=view.zoom<1.03||state.menu||!state.started; if(bc.hidden!==hid) bc.hidden=hid;
}
function setOffset(){ camera.setViewOffset(innerWidth,innerHeight,view.ox+view.sx,view.oy+view.lift+view.sy,innerWidth,innerHeight); camera.updateProjectionMatrix(); }
function viewTo(zoom,x,z){ view.to={zoom,x,z}; glide=null; }
function resetView(){ glide=null; edge=null; view.zoom=1; view.x=view.z=0; view.to=null; view.lift=view.liftT=0; }
function anchorTo(A,x,y){ if(!A) return; const P=pointAt(x,y); if(!P) return; view.x+=A.x-P.x; view.z+=A.z-P.z; applyView(); liftSel(); }
function liftSel(){               // am Handy: gewählten Turm über das Blatt heben
  let L=0; const t=state.sel;
  if(PHONE && t && !selEl.hidden){ const v=new THREE.Vector3(t.x,.5,t.z).project(camera), y=(1-v.y)/2*innerHeight+view.lift;
    const lim=innerHeight-selEl.offsetHeight-34, topLim=topEl.getBoundingClientRect().bottom+44; L=Math.max(0,Math.min(y-lim,y-topLim)); }
  view.liftT=L;
}
let turnPaused=false;
let fold=!!prefs.fold;                                  // Handy: Bauleiste eingeklappt (nur eine schmale Zeile mit Hinweis, Fähigkeit und Welle)
function setFold(v,temp){ fold=!!v; if(!temp){ prefs.fold=fold; save(); } lastInfo=''; fitCamera(); if(MAP&&state.started) updateUI(); }
$('bFold').addEventListener('click',()=>{ setFold(!fold); sfx('ui'); });
{ let sw=null; botEl.addEventListener('touchstart',e=>{ const t=e.touches[0]; sw={x:t.clientX,y:t.clientY}; },{passive:true});      // nach oben wischen klappt auf, nach unten zu
  botEl.addEventListener('touchend',e=>{ if(!sw||!PHONE) return; const t=e.changedTouches[0], dx=t.clientX-sw.x, dy=t.clientY-sw.y; sw=null; if(Math.abs(dy)>28 && Math.abs(dy)>Math.abs(dx)*1.5 && !document.body.classList.contains('rail')){ if(dy<0&&fold) setFold(false); else if(dy>0&&!fold) setFold(true); } },{passive:true}); }
function layout(){                // Handy-Layout, Schiene und Dreh-Hinweis an die Fenstergrösse anpassen
  const W=innerWidth, Hh=innerHeight, ph=Hh<=520||W<=700, rail=ph&&!!prefs.rail&&W>Hh*1.3&&!fold, cl=document.body.classList;
  cl.toggle('fold',fold&&ph); if($('bFold')) $('bFold').textContent=fold?'▲ Bauen':'▼';
  const turn=coarse && W<Hh && Math.min(W,Hh)<560 && state.started && !state.menu && !state.over;
  if(ph!==PHONE || rail!==cl.contains('rail')){ PHONE=ph; cl.toggle('phone',ph); cl.toggle('rail',rail); lastSel=''; lastInfo=''; $('more').hidden=true; if(MAP&&state.started) updateUI(); }
  if(turn!==cl.contains('turn')){ cl.toggle('turn',turn);
    if(turn){ $('rotS').textContent=NET.on?'Das Match läuft weiter.':'Das Spiel ist pausiert.'; if(!NET.on&&!state.paused){ state.paused=true; turnPaused=true; } }
    else if(turnPaused){ turnPaused=false; if(ov.classList.contains('hide')) state.paused=false; } }
}
function fitCamera(){
  layout();
  const W=innerWidth, Hh=innerHeight; renderer.setSize(W,Hh); camera.aspect=W/Hh;
  const rail=document.body.classList.contains('rail'), br=botEl.getBoundingClientRect(), tb=topEl.getBoundingClientRect().bottom;
  const top=tb+8, bot=(rail?infoEl.getBoundingClientRect().top:br.top)-8, cy=(top+bot)/2, x0=6, x1=(rail?br.left:W)-6, cx=(x0+x1)/2, rs=document.documentElement.style;
  rs.setProperty('--pt',(top+2)+'px'); rs.setProperty('--pb',(Hh-bot+2)+'px'); rs.setProperty('--th',tb+'px'); rs.setProperty('--rw',(rail?W-br.left:0)+'px');
  view.ox=W/2-cx; view.oy=Hh/2-cy; view.lift=0; view.area={x0,x1,y0:top,y1:bot}; setOffset();
  const portrait=W<Hh*.9, a=THREE.MathUtils.degToRad(62);
  const dir=portrait?new THREE.Vector3(Math.cos(a),Math.sin(a),0):new THREE.Vector3(0,Math.sin(a),Math.cos(a));
  const v=new THREE.Vector3();
  const fits=d=>{ camera.position.copy(dir).multiplyScalar(d).add(camTarget); camera.lookAt(camTarget); camera.updateMatrixWorld();
    for(const c of corners){ v.copy(c).project(camera); const x=(v.x+1)/2*W, y=(1-v.y)/2*Hh; if(x<x0||x>x1||y<top||y>bot) return false; } return true; };
  let lo=3,hi=150; for(let i=0;i<32;i++){ const m=(lo+hi)/2; if(fits(m)) hi=m; else lo=m; } fits(hi); state.fitDist=hi; scene.fog.near=hi*1.25; scene.fog.far=hi*3.4;
  camDir.copy(dir); applyView(); liftSel(); view.lift=view.liftT; setOffset();
}
addEventListener('resize',fitCamera); const fitRO=new ResizeObserver(fitCamera); fitRO.observe(botEl);

/* =====================================================================
   EINGABE
   ===================================================================== */
const ray=new THREE.Raycaster(), ground=new THREE.Plane(UP,0), hitP=new THREE.Vector3();
function pointAt(x,y){ ray.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,-(y/innerHeight)*2+1),camera); return ray.ray.intersectPlane(ground,hitP)?hitP.clone():null; }
function cellAt(x,y){ const p=pointAt(x,y); if(!p) return null; let c=p.x+(COLS-1)/2, r=p.z+(ROWS-1)/2;
  if(FREE()){ if(!(c>-.5 && r>-.5 && c<COLS-.5 && r<ROWS-.5)) return null;                       // freies Platzieren: Position auf 5 cm genau, am Rand eingefangen
    return {c:Math.min(COLS-1,Math.max(0,Math.round(c*20)/20)), r:Math.min(ROWS-1,Math.max(0,Math.round(r*20)/20))}; }
  c=Math.round(c); r=Math.round(r); return inside(c,r)?{c,r}:null; }
const nearCell = (a,b) => !!a && !!b && (FREE() ? Math.hypot(a.c-b.c,a.r-b.r)<.5 : same(a,b));
function lineCells(a,b){      // Felder zwischen zwei Zellen, ohne diagonale Lücken
  if(!isCell(a.c,a.r) || !isCell(b.c,b.r)) return [b];
  const out=[]; let c=a.c, r=a.r;
  while(c!==b.c||r!==b.r){ const dc=b.c-c, dr=b.r-r; if(Math.abs(dc)>=Math.abs(dr)) c+=Math.sign(dc); else r+=Math.sign(dr); out.push({c,r}); }
  return out;
}
const occAt = cell => { if(!cell) return null; if(FREE()){ const p=cellPos(cell.c,cell.r); return unitNear(p.x,p.z,.55); } const o=grid[idx(cell.c,cell.r)]; return o&&o.type==='base'?o.owner:o; };
function razeAt(cell){ const o=cell&&gget(cell.c,cell.r); if(o&&o.type==='wall'){ sell(o,true); return true; } return false; }
let ghost=null;
/* ---------- Entwurf am Handy: Mauern und Stacheldraht erst mit dem Finger zeichnen, dann mit «Bauen» bestätigen ---------- */
const draft={add:[],del:[],grp:null,cost:0,back:0,bad:0};
const draftOn = () => state.touch && (state.build==='wall'||state.build==='wire');
const draftGap = () => state.build==='wire' ? .72 : FREE() ? TOWER_GAP+.02 : 0;
const draftFind = (c,rad) => draft.add.findIndex(k => draftGap() ? Math.hypot(k.c-c.c,k.r-c.r)<(rad||draftGap()) : same(k,c));
function builtWall(c){ if(state.build!=='wall') return null; if(!FREE()){ const o=gget(c.c,c.r); return o&&o.type==='wall'?o:null; } const p=cellPos(c.c,c.r), o=unitNear(p.x,p.z,.5); return o&&o.type==='wall'?o:null; }
function draftOp(c,op,tap){                              // ein Feld bearbeiten; die erste Berührung legt fest, ob gezeichnet, weggenommen oder zum Abriss markiert wird
  if(!c) return op; const i=draftFind(c,draftGap()?draftGap()*.55:0), w=builtWall(c);
  if(!op) op = i>=0 ? 'rem' : w ? (draft.del.includes(w)?'unmark':'mark') : 'add';
  if(op==='rem'){ if(i>=0) draft.add.splice(i,1); }
  else if(op==='mark'){ if(w && !draft.del.includes(w)) draft.del.push(w); }
  else if(op==='unmark'){ const j=draft.del.indexOf(w); if(j>=0) draft.del.splice(j,1); }
  else if(!w && draftFind(c)<0){ const why=placeCheck(c.c,c.r); if(!why || /blockiert|Gegner/.test(why)) draft.add.push({c:c.c,r:c.r}); else if(tap) toast(why); }
  return op;
}
function draftEval(){                                    // der Reihe nach prüfen, als wären die früheren Stücke schon gebaut; was nicht geht oder zu teuer ist, wird rot
  const b=state.build, one=b&&TOWERS[b]?price(TOWERS[b].cost):0, tmp=[]; let gold=state.gold; draft.back=0; draft.cost=0; draft.bad=0;
  draft.del=draft.del.filter(t=>towers.includes(t)); for(const t of draft.del){ draft.back+=refund(t); } gold+=draft.back;
  for(const t of draft.del) gset(t.c,t.r,null);
  for(const k of draft.add){ const why=placeCheck(k.c,k.r); k.ok=!why && gold>=one; k.why=why||(gold<one?'Nicht genug Gold':null); if(k.ok){ gold-=one; draft.cost+=one; if(b==='wall'&&!FREE()){ gset(k.c,k.r,{type:'wall',tmp:1}); tmp.push(k); } } else draft.bad++; }
  for(const k of tmp) gset(k.c,k.r,null); for(const t of draft.del) gset(t.c,t.r,t);
  if(draft.grp){ scene.remove(draft.grp); disposeGroup(draft.grp,true); draft.grp=null; }
  if(!draft.add.length && !draft.del.length) return; const g=draft.grp=new THREE.Group(), wire=b==='wire';
  const mk=(c,r,col,del)=>{ const p=cellPos(c,r), m=new THREE.Mesh(new THREE.BoxGeometry(del?1:wire?.8:.86,del?.7:wire?.14:.46,del?1:wire?.5:.86),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:del?.42:.6,depthWrite:false})); m.position.set(p.x,del?.36:wire?.08:.24,p.z);
    const ed=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),new THREE.LineBasicMaterial({color:col})); m.add(ed); g.add(m); };
  for(const k of draft.add) mk(k.c,k.r,k.ok?0xe9e4cf:THEME.bad); for(const t of draft.del) mk(t.c,t.r,THEME.bad,true); scene.add(g);
}
function draftClear(){ draft.add.length=0; draft.del.length=0; if(draft.grp){ scene.remove(draft.grp); disposeGroup(draft.grp,true); draft.grp=null; } draft.cost=draft.back=draft.bad=0; }
function draftBuild(){ draftEval(); const del=draft.del.slice(), add=draft.add.filter(k=>k.ok), skip=draft.add.length-add.length; let n=0;
  for(const t of del) sell(t,true); for(const k of add) if(!place(k.c,k.r)) n++;
  draftClear(); if(del.length) sfx('sell'); if(skip||n<add.length) toast(`${n} gebaut, ${skip+add.length-n} ging${skip+add.length-n===1?'':'en'} nicht`); updateUI(); }
function setBuild(key){
  state.build = (!key||state.build===key)?null:key; draftClear(); if(!state.build && PHONE && fold!==!!prefs.fold) setTimeout(()=>{ if(!state.build) setFold(prefs.fold,true); },0); state.sel=null; state.fuse=null; state.aim=false; showSel(); if(state.touch) state.hover=null;
  if(ghost){ scene.remove(ghost); disposeGroup(ghost,true); ghost=null; }
  if(state.build && state.build!=='raze'){ ghost = state.build==='hero' ? BUILD.hero(hero.id).group : BUILD.tower(state.build).group;
    ghost.traverse(o=>{ if(o.material){ o.material=o.material.clone(); o.material.transparent=true; o.material.opacity=.55; o.castShadow=false; } });
    scene.add(ghost); }
  updateGhost(); updateUI();
}
function updateGhost(){
  const h=state.hover, b=state.build, show=!!(b && h);
  gridDots(b && b!=='raze');
  if(ghost) ghost.visible=show; cellMark.visible=show;
  const rng = b==='hero' ? (['cmd','ice','smith','scout'].includes(hero.id)?HERO_AURA:HERO_RANGE) : b&&TOWERS[b]&&!TOWERS[b].wall ? (b==='air'?ORBIT.circle:b==='heli'?0:(TOWERS[b].range||0)*((h&&bonusAt(h.c,h.r))==='range'?1.2:1)) : 0;
  ringGhost.visible=show && rng>0 && rng<15;
  if(!show) return;
  const p=cellPos(h.c,h.r); let ok;
  if(b==='raze'){ const o=gget(h.c,h.r); ok=!(o&&o.type==='wall'); }
  else ok=!placeCheck(h.c,h.r) && (b==='hero' || state.gold>=price(TOWERS[b].cost));
  const col=ok?THEME.ok:THEME.bad;
  if(ghost) ghost.position.copy(p); cellMark.position.set(p.x,.015,p.z); cellMark.material.color.setHex(col);
  ringGhost.position.set(p.x,.03,p.z); ringGhost.scale.setScalar(rng||1);
  ringGhost.userData.edge.material.color.setHex(col); ringGhost.userData.fill.material.color.setHex(col);
}
const rangeOf = t => !t ? 0 : t.type==='hero' ? (t.h.id==='eng'?3.2*t.h.am:['cmd','ice','smith','scout'].includes(t.h.id)?HERO_AURA*t.h.am:HERO_RANGE) : t.stats ? t.stats.range : 0;
/* Flugbahn des gewählten Flugplatzes oder Schwebepunkt des Hubschraubers als Linie auf der Karte */
let routeL=null;
function routeShow(t){ if(routeL){ scene.remove(routeL); routeL.geometry.dispose(); routeL.material.dispose(); routeL=null; } if(!t || !t.crafts || !towers.includes(t)) return; const pts=[], Y=.06;
  if(t.type==='heli'){ pts.push(new THREE.Vector3(t.x,Y,t.z)); const R=t.stats?t.stats.range:2; for(let i=0;i<=40;i++){ const a=i/40*TAU+Math.atan2(t.x-t.rx,t.z-t.rz); pts.push(new THREE.Vector3(t.rx+Math.sin(a)*R,Y,t.rz+Math.cos(a)*R)); } }
  else if(t.route==='line' && t.rx!==undefined){ pts.push(new THREE.Vector3(t.x,Y,t.z),new THREE.Vector3(t.rx,Y,t.rz)); }
  else for(let i=0;i<=72;i++){ const q=routeAt(t,i/72*TAU); pts.push(new THREE.Vector3(q[0],Y,q[1])); }
  routeL=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xfff2b0,transparent:true,opacity:.9,depthTest:false})); routeL.renderOrder=5; scene.add(routeL); }
function showRing(t){ routeShow(t); if(t && t.crafts){ ringSel.visible=false; return; } const rng=rangeOf(t); ringSel.visible=rng>0&&rng<15; if(rng){ ringSel.position.set(t.x,.03,t.z); ringSel.scale.setScalar(rng); } }
function showSel(){
  const t=state.sel; selFrame.visible=selArrow.visible=!!t;
  if(t){ selFrame.position.set(t.x,.02,t.z); selArrow.position.set(t.x,t.topY+.45,t.z); }
  showRing(t);
  if(t){ const v=new THREE.Vector3(t.x,0,t.z).project(camera);          // Fenster weicht dem gewählten Turm aus, wie in Bloons
    selEl.classList.toggle('left',(v.x+1)/2>.55); selEl.classList.toggle('up',(1-v.y)/2>.45); }
  else view.liftT=0;
  const list = state.fuse ? towers.filter(o=>canFuse(state.fuse,o)) : [];
  fusePool.show(list,(o,x)=>{ o.position.set(x.x,x.topY+.5,x.z); o.userData.t=x; });
}
function select(t){ if(state.build) setBuild(null); state.fuse=null; state.sel=t; showSel(); updateUI(); }
function deselect(){ state.sel=null; state.fuse=null; showSel(); updateUI(); }

let down=null, drag=null;
const ptrs=new Map(); let pinch=null, gest=false, pan=null, lastTap=null, peekT=0, peek=false;
const mid2 = () => { const [a,b]=[...ptrs.values()]; return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)||1}; };
const endPeek = () => { clearTimeout(peekT); peekT=0; if(peek){ peek=false; showSel(); } };
canvas.addEventListener('wheel',e=>{ if(!state.started||state.menu||state.over) return; e.preventDefault(); view.to=null;
  const A=pointAt(e.clientX,e.clientY); view.zoom=clamp(view.zoom*Math.exp(-(e.deltaMode?e.deltaY*30:e.deltaY)*.0016),1,ZMAX); applyView(); anchorTo(A,e.clientX,e.clientY); },{passive:false});
canvas.addEventListener('pointerdown',e=>{
  state.touch=e.pointerType!=='mouse'; down={x:e.clientX,y:e.clientY}; drag=null; ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(!state.started||state.over||state.menu) return;
  try{ canvas.setPointerCapture(e.pointerId); }catch(err){}
  if(state.touch && ptrs.size>=2){               // zwei Finger: zoomen und verschieben, der Bau-Finger ist damit abgebrochen
    endPeek(); drag=null; down=null; gest=true; view.to=null; pan=null; glide=null; edge=null; if(ptrs.size===2){ const m=mid2(); pinch={d:m.d,z:view.zoom,A:pointAt(m.x,m.y)}; } return; }
  const c=cellAt(e.clientX,e.clientY), b=state.build;
  const raze = b==='raze' || (e.button===2 && (b==='wall'||!b) && MAP.mode==='maze');
  if(e.button===1 || (e.button===2 && !raze)){ if(e.button===1) e.preventDefault(); pan={A:pointAt(e.clientX,e.clientY)}; view.to=null; if(e.button===1) down=null; return; }
  glide=null;
  if(state.touch && b && b!=='raze' && b!=='wall' && b!=='wire'){       // Bauen am Handy: die Vorschau bleibt stehen. Nur wer sie selbst anfasst, verschiebt sie, sonst wandert die Karte
    const g=ghostScr(); if(g && (Math.hypot(g.x-e.clientX,g.y-e.clientY)<40 || nearCell(state.hover,c))){ drag={mode:'ghost',ox:g.x-e.clientX,oy:g.y-e.clientY,moved:false}; return; }
    if(view.zoom>1.02){ pan={A:pointAt(e.clientX,e.clientY),one:true,active:false,vx:0,vz:0,t:performance.now()}; view.to=null; }
    return; }
  if(e.button===0 && !b && view.zoom>1.02){ pan={A:pointAt(e.clientX,e.clientY),one:true,active:false,vx:0,vz:0,t:performance.now()}; view.to=null; }     // ein Finger (oder linke Maustaste) verschiebt, solange gezoomt ist und nichts gebaut wird
  if(!c) return;
  if(state.touch && !b && !state.aim && !state.fuse && !state.pingMode){ const o=occAt(c);       // lange drücken: Reichweite und Kurzinfo, ohne das Fenster zu öffnen
    if(o){ clearTimeout(peekT); peekT=setTimeout(()=>{ peekT=0; if(!down||gest) return; peek=true; showRing(o); buzz(8); toast(peekText(o),2600); },430); } }
  if(e.button===2 && !raze) return;
  if(raze){ drag={mode:'raze',start:c,last:c,n:0,active:!state.touch||false,moved:false,right:e.button===2};
    if(drag.active && !drag.right && razeAt(c)) drag.n++; }
  else if(state.touch && (b==='wall'||b==='wire')) drag={mode:'draft',start:c,last:c,op:null,active:false,moved:false};
  else if(b==='wall'){ drag={mode:'wall',start:c,last:c,n:0,active:false,moved:false,why:null};
    if(!state.touch){ drag.active=true; drag.why=place(c.c,c.r); if(!drag.why) drag.n++; } }
});
let glide=null, edge=null;
function ghostScr(){ const h=state.hover; if(!h||!state.build) return null; const v=cellPos(h.c,h.r).clone().project(camera); return {x:(v.x+1)/2*innerWidth,y:(1-v.y)/2*innerHeight}; }
function ghostTo(x,y){ const c2=cellAt(x+drag.ox,y+drag.oy); if(c2 && !same(c2,state.hover)){ state.hover=c2; updateGhost(); updateUI(); } }
function ghostFetch(){ const a=view.area, c=a?cellAt((a.x0+a.x1)/2,(a.y0+a.y1)/2):cellAt(innerWidth/2,innerHeight/2); if(c){ state.hover=c; updateGhost(); updateUI(); buzz(8); } }
/* Bauen per Fingertipp: danach rückt die Vorschau auf ein freies Nachbarfeld, damit man gleich weiterbauen kann */
function touchPlace(){ const h=state.hover, b=state.build; if(!h||!b) return; const why=place(h.c,h.r); if(why){ toast(why); return; }
  if(state.build===b && b!=='hero'){ for(const [dc,dr] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){ const c=h.c+dc, r=h.r+dr; if(!placeCheck(c,r)){ state.hover={c,r}; break; } } updateGhost(); updateUI(); } }
function previewTo(x,y){ const c2=cellAt(x,y-Math.min(64,innerHeight*.13)); if(c2 && !same(c2,state.hover)){ state.hover=c2; updateGhost(); updateUI(); } }
function dragTo(c){
  if(drag.mode==='ghost'){ if(edge) ghostTo(edge.x,edge.y); return; }
  if(drag.mode==='draft'){ if(!c) return; if(!drag.active){ drag.active=true; drag.op=draftOp(drag.start,null); } else if(nearCell(c,drag.last)&&same(c,drag.last)) return;
    for(const k of lineCells(drag.last,c)) draftOp(k,drag.op); drag.last=c; drag.moved=true; draftEval(); updateUI(); return; }
  if(c && !same(c,drag.last)){
    const act = k => { if(drag.mode==='raze'){ if(razeAt(k)) drag.n++; } else { const why=place(k.c,k.r); if(!why) drag.n++; else if(why==='Nicht genug Gold') drag.poor=true; } };
    if(!drag.moved && (drag.right || !drag.active)){ drag.active=true; act(drag.start); }
    for(const k of lineCells(drag.last,c)) act(k);
    drag.last=c; drag.moved=true; state.hover=c; updateGhost();
  }
}
/* Rand-Schieben: beim Bauen an den Bildschirmrand ziehen lässt die Karte langsam mitwandern */
function edgeStep(dt){
  if(!edge || view.zoom<=1.02 || !view.area) return; const a=view.area, m=46;
  const dx=edge.x<a.x0+m?-1:edge.x>a.x1-m?1:0, dy=edge.y<a.y0+m?-1:edge.y>a.y1-m?1:0; if(!dx&&!dy) return;
  const cx=(a.x0+a.x1)/2, cy=(a.y0+a.y1)/2, A=pointAt(cx,cy), x0=view.x, z0=view.z; anchorTo(A,cx-dx*300*dt,cy-dy*300*dt);
  if(x0===view.x && z0===view.z) return;
  if(drag) dragTo(cellAt(edge.x,edge.y)); else if(state.build) previewTo(edge.x,edge.y);
}
canvas.addEventListener('pointermove',e=>{
  const pp=ptrs.get(e.pointerId); if(pp){ pp.x=e.clientX; pp.y=e.clientY; }
  if(pinch){ if(ptrs.size>=2){ const m=mid2(); view.zoom=clamp(pinch.z*m.d/pinch.d,1,ZMAX); applyView(); anchorTo(pinch.A,m.x,m.y); } return; }
  if(gest) return;
  if(peekT && down && Math.hypot(e.clientX-down.x,e.clientY-down.y)>10){ clearTimeout(peekT); peekT=0; }
  if(pan){
    if(!e.buttons && e.pointerType==='mouse'){ pan=null; return; }
    if(pan.one && !pan.active){ if(down && Math.hypot(e.clientX-down.x,e.clientY-down.y)>10 && !peek) pan.active=true; else return; }
    const x0=view.x, z0=view.z, nowT=performance.now(), dtp=Math.max(.008,(nowT-pan.t)/1000); pan.t=nowT;
    anchorTo(pan.A,e.clientX,e.clientY); pan.vx=pan.vx*.5+(view.x-x0)/dtp*.5; pan.vz=pan.vz*.5+(view.z-z0)/dtp*.5; return; }
  if(drag && drag.mode==='ghost'){ if(drag.moved || (down && Math.hypot(e.clientX-down.x,e.clientY-down.y)>12)){ drag.moved=true; edge={x:e.clientX,y:e.clientY}; ghostTo(e.clientX,e.clientY); } return; }
  const c=cellAt(e.clientX,e.clientY);
  if(drag){ if(drag.mode==='draft' && !drag.active && down && Math.hypot(e.clientX-down.x,e.clientY-down.y)<12) return; edge={x:e.clientX,y:e.clientY}; dragTo(c); return; }
  if(e.pointerType!=='mouse') return;
  const h=state.hover; if(same(c,h)||(!c&&!h)) return; state.hover=c; updateGhost();
  if(state.fuse){ const o=occAt(c); if(o&&o.members&&canFuse(state.fuse,o)){ const lv=lvOf(state.fuse); lvOf(o).forEach((v,i)=>{ if(v) lv[i]=v; }); setBig(state.fuse.type,lv,FUSION[o.type][mainMask(state.fuse)|mainMask(o)]); } else setSel(true); }
});
canvas.addEventListener('pointerleave',e=>{ if(e.pointerType==='mouse'&&!drag){ state.hover=null; updateGhost(); } });
canvas.addEventListener('pointercancel',e=>{ ptrs.delete(e.pointerId); if(ptrs.size<2) pinch=null; if(!ptrs.size) gest=false; pan=null; edge=null; endPeek(); down=null; drag=null; });
canvas.addEventListener('auxclick',e=>e.preventDefault());
canvas.addEventListener('pointerup',e=>{
  ptrs.delete(e.pointerId); if(ptrs.size<2) pinch=null; const pn=pan; pan=null; edge=null;
  if(pn && pn.one && pn.active && !gest){ if(performance.now()-pn.t<90 && Math.hypot(pn.vx,pn.vz)>.8) glide={vx:pn.vx,vz:pn.vz}; down=null; drag=null; endPeek(); return; }     // Nachgleiten
  if(gest){ if(!ptrs.size) gest=false; down=null; drag=null; return; }
  if(peek){ endPeek(); down=null; drag=null; return; } endPeek();
  if(!down) return; const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y); down=null;
  const dg=drag; drag=null;
  if(dg && dg.mode==='ghost'){ if(!dg.moved && moved<=14) touchPlace(); return; }
  if(dg && dg.mode==='draft'){ if(!dg.active && moved<=14) draftOp(dg.start,null,true); draftEval(); updateUI(); return; }
  if(dg && dg.active && (dg.moved || !dg.right)){
    if(dg.mode==='raze'){ if(dg.n) sfx('sell'); }
    else if(dg.poor) toast('Nicht genug Gold'); else if(!dg.moved && dg.why) toast(dg.why);
    if(state.touch){ state.hover=null; updateGhost(); }
    return;
  }
  if(moved>14 || state.over || !state.started || state.menu) return;
  if(e.button===2){ if(state.build) setBuild(null); else if(state.aim){ state.aim=false; updateUI(); } else deselect(); return; }
  const cell=cellAt(e.clientX,e.clientY), b=state.build;
  if(state.setPt){ const t=state.setPt, p=pointAt(e.clientX,e.clientY); state.setPt=null; if(p && towers.includes(t)){ if(NET.client){ netSend({t:'cmd',a:'route',id:t.id,r:t.route||'circle',x:p.x,z:p.z}); t.rx=p.x; t.rz=p.z; } else setRoute(t,t.route,p.x,p.z); buzz(12); sfx('ui'); } routeShow(state.sel); updateUI(); return; }      // Schwebepunkt oder Flugstrecke setzen
  if(state.pingMode){ state.pingMode=false; const p=pointAt(e.clientX,e.clientY); if(p) netPing(p.x,p.z); return; }
  if(state.aim){ const p=pointAt(e.clientX,e.clientY); state.aim=false; if(p&&cell){ p.y=0; useAbility(p); } updateUI(); return; }
  if(state.fuse){ const o=occAt(cell); if(o&&canFuse(state.fuse,o)){ const a=state.fuse; fuse(a,o); if(!towers.some(x=>canFuse(a,x))) state.fuse=null; showSel(); updateUI(); } else { state.fuse=null; showSel(); updateUI(); } return; }
  if(b==='raze'){ if(!cell) setBuild(null); else if(razeAt(cell)) sfx('sell'); return; }
  if(b){
    if(e.pointerType!=='mouse'){ if(!state.hover && cell){ state.hover=cell; updateGhost(); updateUI(); } return; }      // Touch: nur der erste Tipp setzt die Vorschau, danach bleibt sie stehen
    if(!cell){ setBuild(null); return; }
    tryPlace(cell.c,cell.r);
    return;
  }
  const t=occAt(cell); if(t){ lastTap=null; select(t); return; }
  const nowT=performance.now(), hadSel=!!state.sel; deselect();
  if(lastTap && nowT-lastTap.t<360 && Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<36){ lastTap=null;      // Doppeltipp auf freies Feld: dorthin zoomen, nochmals: ganze Karte
    const p=pointAt(e.clientX,e.clientY); if(view.zoom>1.35||!p) viewTo(1,0,0); else viewTo(2.2,p.x-camTarget.x,p.z-camTarget.z); }
  else lastTap=hadSel?null:{t:nowT,x:e.clientX,y:e.clientY};
});
function peekText(o){
  if(o.type==='hero') return `${o.h.def.name} · ${o.h.def.abil}`;
  const s=o.stats, d=TOWERS[o.type]; if(d.wall||!s) return towerName(o);
  return `${towerName(o)} · ${s.dmg?`Schaden ${f1(s.dmg)}${d.mine?'':` · ${f1(1/s.rate)}/s`} · `:''}Reichweite ${s.range>15?'ganze Karte':f1(s.range)}`;
}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{
  if(!state.started||state.menu) return;
  const k=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&k==='z'&&!NET.on){ e.preventDefault(); let t; while((t=undo.pop())){ if(towers.includes(t)&&t.members.length===1&&t.members[0].lv.every(v=>!v)){ sell(t,false,true); break; } } return; }
  if(k==='p'){ state.paused?resume():showPause(); return; }
  if(state.paused) return;
  const keys=barKeys(), n=parseInt(e.key,10); if(n>=1&&n<=keys.length){ setBuild(keys[n-1]); return; }
  if(k==='escape'){ if(state.build) setBuild(null); else if(state.aim||state.fuse){ state.aim=false; state.fuse=null; showSel(); updateUI(); } else deselect(); }
  if(k===' '){ e.preventDefault(); startWave(); }
  if(k==='x' && MAP.mode==='maze') setBuild('raze');
  if(k==='tab'){ e.preventDefault(); state.tab=state.tab==='w'?'b':'w'; buildBar(); updateUI(); }
  if(k==='q') abilClick();
  if(k==='g' && NET.on && state.hover){ const p=cellPos(state.hover.c,state.hover.r); netPing(p.x,p.z); }
  if(k==='+'||k==='=') setSpeed(1); if(k==='-') setSpeed(-1);
  const s=state.sel;
  if(k==='u'&&s&&s.members){ const u=selEl.querySelectorAll('.ub[data-p]'); if(u.length===1) upgrade(s,+u[0].dataset.p); }
  const pk=['m',',','.','-'].indexOf(k); if(pk>=0&&s&&s.members&&!TOWERS[s.type].wall) upgrade(s,pk);       // Pfad 1–4
  if((k==='delete'||k==='backspace')&&s&&s.type!=='hero') sell(s);
});
