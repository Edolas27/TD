/* =====================================================================
   OBERFLÄCHE IM SPIELSTIL
   Die Fenster und Knöpfe benutzen dieselben Texturen wie die Modelle auf dem Feld (tex() aus models.js):
   Stahl, Tarnanstrich, Beton, Sandsack-Gewebe, Holz. Hier werden sie eingefärbt und als CSS-Variablen bereitgestellt,
   css/skin.css baut daraus Platten, Kisten und Schalter. Bei Grafik-Details «niedrig» bleibt die schlichte Oberfläche.
   ===================================================================== */
/* Eigene, nahtlos kachelbare Fassungen der Feld-Texturen: gleiche Machart (Flecken, Bürstung, Körnung, Gewebe, Maserung),
   aber ohne Blechkanten und Nieten im Bild und mit Motiven, die über den Rand hinweg weiterlaufen. So sieht man auf grossen
   Flächen keine wiederholten Platten. */
function uiTex(kind,tint,light){
  const n=256, cv=document.createElement('canvas'); cv.width=cv.height=n; const x=cv.getContext('2d'); let sd=kind.length*977+kind.charCodeAt(0)*31;
  const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const wrap=draw=>{ for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ x.save(); x.translate(ox,oy); draw(); x.restore(); } };          // über alle Ränder wiederholt zeichnen
  const speck=(k,a)=>{ for(let i=0;i<k;i++){ const v=rnd()*255|0; x.fillStyle=`rgba(${v},${v},${v},${a})`; x.fillRect(rnd()*n|0,rnd()*n|0,1+(rnd()*2|0),1+(rnd()*2|0)); } };
  if(kind==='camo'){
    x.fillStyle='#f4f3e8'; x.fillRect(0,0,n,n);
    for(const col of ['#bcbca2','#8d8970','#dedcc8','#6f6b57']) for(let i=0;i<16;i++){ const cx=rnd()*n, cy=rnd()*n, pts=[]; for(let j=0;j<9;j++){ const an=j/9*TAU, r=12+rnd()*22; pts.push([cx+Math.cos(an)*r,cy+Math.sin(an)*r*.7]); }
      x.fillStyle=col; wrap(()=>{ x.beginPath(); for(const q of pts) x.lineTo(q[0],q[1]); x.fill(); }); }
    speck(2200,.06);
  }
  if(kind==='metal'){
    x.fillStyle='#d6d6d2'; x.fillRect(0,0,n,n);
    for(let i=0;i<520;i++){ const v=140+rnd()*115|0; x.fillStyle=`rgba(${v},${v},${v},.28)`; x.fillRect(0,rnd()*n|0,n,1); }                 // Bürstung läuft über die ganze Breite
    speck(900,.08);
  }
  if(kind==='concrete'){ x.fillStyle='#dcdbd3'; x.fillRect(0,0,n,n); speck(9000,.12);
    for(let i=0;i<10;i++){ const cx=rnd()*n, cy=rnd()*n, r=10+rnd()*26; x.fillStyle=`rgba(0,0,0,${.03+rnd()*.04})`; wrap(()=>{ x.beginPath(); x.arc(cx,cy,r,0,TAU); x.fill(); }); } }
  if(kind==='fabric'){ x.fillStyle='#e6e0cc'; x.fillRect(0,0,n,n); x.fillStyle='rgba(0,0,0,.11)'; for(let i=0;i<n;i+=4){ x.fillRect(i,0,1,n); x.fillRect(0,i,n,1); } x.fillStyle='rgba(255,255,255,.08)'; for(let i=2;i<n;i+=4){ x.fillRect(i,0,1,n); } speck(2000,.08); }
  if(kind==='wood'){ x.fillStyle='#e2d3b3'; x.fillRect(0,0,n,n);
    for(let i=0;i<340;i++){ const v=110+rnd()*90|0; x.fillStyle=`rgba(${v},${v*.8|0},${v*.5|0},.2)`; x.fillRect(rnd()*n|0,0,1,n); }                // Maserung läuft über die ganze Höhe
    x.fillStyle='rgba(0,0,0,.4)'; for(let i=0;i<n;i+=64) x.fillRect(i,0,2,n); x.fillStyle='rgba(255,255,255,.12)'; for(let i=2;i<n;i+=64) x.fillRect(i,0,1,n); }   // Bretterfugen in gleichem Abstand
  x.globalCompositeOperation='multiply'; x.fillStyle=tint; x.fillRect(0,0,n,n);
  if(light){ x.globalCompositeOperation='screen'; x.fillStyle=light; x.fillRect(0,0,n,n); }
  return `url(${cv.toDataURL('image/png')})`;
}
const SKIN = {
  steel:['metal','#6d756c'], 'steel-d':['metal','#3a4138'], 'steel-y':['metal','#f0b12c','#2a1c00'], 'steel-r':['metal','#a3402f'], 'steel-b':['metal','#3c5b86'],
  camo:['camo','#77834f'], 'camo-d':['camo','#3f4a2c'], concrete:['concrete','#74766c'], 'concrete-d':['concrete','#43463e'],
  sand:['fabric','#a3966c'], 'sand-d':['fabric','#5a543c'], wood:['wood','#94703d'], 'wood-d':['wood','#4f3b20'], paper:['concrete','#e9dfc2','#3a3320'],
};
function applySkin(){
  const on=true, rs=document.documentElement.style;      // Oberfläche gilt auf jeder Grafikstufe
  if(on && !applySkin.done){ applySkin.done=true; try{ for(const k in SKIN) rs.setProperty('--tx-'+k,uiTex(...SKIN[k])); }catch(e){ applySkin.fail=true; } }
  document.body.classList.toggle('skin',on && !applySkin.fail);
}
applySkin();

/* ---------- Spezialist im Startmenü als drehendes Modell ---------- */
const spin = {id:null, grp:null, a:0, ctr:new THREE.Vector3(), d:1, skip:0};
function heroSpin(dt){
  const cv=document.getElementById('heroSpin');
  if(!cv || !thumbR){ if(spin.grp){ disposeGroup(spin.grp); spin.grp=null; spin.id=null; } return; }
  if(spin.id!==cv.dataset.h){ if(spin.grp) disposeGroup(spin.grp); spin.id=cv.dataset.h; spin.rig=BUILD.hero(spin.id); spin.grp=spin.rig.group; spin.grp.updateMatrixWorld(true);
    const bx=new THREE.Box3().setFromObject(spin.grp), sz=new THREE.Vector3(); bx.getCenter(spin.ctr); bx.getSize(sz); spin.d=sz.length()*1.5; if(spin.grp.userData.frame){ spin.ctr.set(0,spin.grp.userData.frame[0],0); spin.d=spin.grp.userData.frame[1]; } }
  spin.a+=dt*1.2; if((spin.skip^=1) && cv.dataset.drawn) return; cv.dataset.drawn='1';                  // jedes zweite Bild reicht
  if(spin.rig.tick) spin.rig.tick(spin.a/1.2,0);
  spin.grp.rotation.y=spin.a; tScene.add(spin.grp); tCam.position.set(.5,.62,1).normalize().multiplyScalar(spin.d).add(spin.ctr); tCam.lookAt(spin.ctr);
  thumbR.render(tScene,tCam); tScene.remove(spin.grp);
  const x=cv.getContext('2d'); x.clearRect(0,0,cv.width,cv.height); x.drawImage(thumbR.domElement,0,0,cv.width,cv.height);
}
/* ---------- Tasten-Ton: kurzes metallisches Klicken ---------- */
SND.click = ['square',1500,650,.035,.035,3800];
addEventListener('pointerdown',e=>{ if(e.target.closest && e.target.closest('button,.opt,.pip')) sfx('click'); },true);
