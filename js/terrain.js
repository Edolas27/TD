/* =====================================================================
   GELÄNDE – jede Karte hat ein eigenes Thema: gemalter Boden ohne Felder, Hindernisse (Felsen, Bäume, Wasser,
   Ruinen), Kleinkram auf dem Feld und eine passende Umgebung. terrainTick() bewegt Bäume, Wasser, Vögel und Rauch.
   Die Spiel-Logik bleibt bei rock[] (gesperrt) und walk[] (Strecke) – hier wird nur gezeichnet.
   ===================================================================== */
const MAP_THEMES = {
  wiese:  { g:['#5f7d3a','#6f8f45','#4d6a30'], road:'#9a8358', edge:'#6b5a3a', env:0x4c6a30, bg:0x18210f, obs:'rock',  out:['leaf','leaf','pine','bush','rock','hay','fence','fence','barrel'],        deco:['tuft','tuft','flower','pebble'] },
  wald:   { g:['#3f5a2c','#4b6934','#324a24'], road:'#7d6a48', edge:'#55462e', env:0x2f4622, bg:0x11180c, obs:'tree',  out:['pine','pine','pine','leaf','stump','bush','logs','tent'],      deco:['tuft','fern','mush','pebble'] },
  wueste: { g:['#b3935a','#c2a36a','#a08048'], road:'#8a6c42', edge:'#614a2c', env:0xa5864f, bg:0x241c10, obs:'mesa',  out:['cactus','cactus','palm','dead','mesa','rock','barrel','bunker','barbed'],   deco:['pebble','bone','dry','dry','dry'] },
  winter: { g:['#8e9ba8','#a0adb9','#7d8a97'], road:'#5c666c', edge:'#3f484e', env:0x86939f, bg:0x1a2129, obs:'ice',   out:['snowpine','snowpine','snowpine','rocksnow','dead','fence','tent','bunker'], deco:['snowm','pebble','pebble','dry'] },
  see:    { g:['#5c7b3c','#6c8c47','#4b6830'], road:'#978258', edge:'#6a5a3b', env:0x48672f, bg:0x152010, obs:'water', out:['leaf','leaf','bush','pine','rock','reed','fence','logs'],       deco:['tuft','flower','reed','pebble'] },
  ruine:  { g:['#6d6e66','#7b7c72','#5a5b54'], road:'#4e4d47', edge:'#35342f', env:0x4d4e47, bg:0x141513, obs:'ruin',  out:['ruin','ruin','dead','wreck','rubble','lamp','barbed','barbed','bunker','barrel'],    deco:['rubble','rubble','pebble','tuft'] },
  fels:   { g:['#6a715a','#778066','#586049'], road:'#8c7b5b', edge:'#60533b', env:0x4f5843, bg:0x151812, obs:'rock',  out:['rock','rock','pine','pine','bush','crag','crag','bunker','barbed','tent'],       deco:['pebble','pebble','tuft','moss'] },
};
const MAP_THEME_OF = { feld:'wiese', flasche:'wueste', engpass:'winter', felsen:'fels', insel:'see', tore:'ruine', kreuzung:'wald',
                       spirale:'wueste', schlange:'see', zickzack:'winter', hufeisen:'wiese', gabel:'wald', doppel:'ruine' };
const themeOf = m => MAP_THEMES[MAP_THEME_OF[m.id]] || MAP_THEMES.wiese;
const TER = { pad:3, sway:[], water:[], birds:[], smoke:[], ground:null, far:null, env:new THREE.Group(), dots:null };
scene.add(TER.env);
const rnd32 = seed => () => (seed=(seed*16807)%2147483647)/2147483647;
const seedOf = id => { let s=7; for(const ch of id) s=(s*31+ch.charCodeAt(0))%2147483647; return s||7; };

/* ---------- Boden: eine gemalte Fläche über Feld und Rand ---------- */
function paintGround(m,T){
  const P=TER.pad, ppc=HI?52:30, W=(COLS+2*P)*ppc, Hh=(ROWS+2*P)*ppc, cv=document.createElement('canvas'); cv.width=W; cv.height=Hh; const x=cv.getContext('2d'), rnd=rnd32(seedOf(m.id));
  const px=(c)=>(c+P+.5)*ppc, env='#'+new THREE.Color(T.env).getHexString(), th=MAP_THEME_OF[m.id];
  x.fillStyle=T.g[0]; x.fillRect(0,0,W,Hh);
  for(let i=0;i<(HI?420:200);i++){ const r=(.4+rnd()*1.6)*ppc, cx=rnd()*W, cy=rnd()*Hh, g=x.createRadialGradient(cx,cy,0,cx,cy,r); g.addColorStop(0,T.g[1+(i&1)]); g.addColorStop(1,'rgba(0,0,0,0)'); x.globalAlpha=.1+rnd()*.14; x.fillStyle=g; x.fillRect(cx-r,cy-r,2*r,2*r); }   // weiche Flecken
  x.globalAlpha=1;
  for(let i=0;i<(HI?5000:1800);i++){ x.fillStyle=rnd()<.5?'rgba(0,0,0,.09)':'rgba(255,255,255,.07)'; x.fillRect(rnd()*W,rnd()*Hh,1+rnd()*1.6,1+rnd()*1.6); }                                                                                                     // Körnung
  if(th==='wueste'){ x.strokeStyle='rgba(120,90,40,.13)'; x.lineWidth=1.3; for(let i=0;i<110;i++){ const cx=rnd()*W, cy=rnd()*Hh, l=(.6+rnd()*1.6)*ppc; x.beginPath(); x.moveTo(cx,cy); x.quadraticCurveTo(cx+l/2,cy-5-rnd()*5,cx+l,cy); x.stroke(); } }                     // Sandrippel
  if(th==='winter'){ for(let i=0;i<70;i++){ const cx=rnd()*W, cy=rnd()*Hh, r=(.5+rnd()*1.2)*ppc, g=x.createRadialGradient(cx,cy,0,cx,cy,r); g.addColorStop(0,'rgba(150,180,215,.22)'); g.addColorStop(1,'rgba(150,180,215,0)'); x.fillStyle=g; x.fillRect(cx-r,cy-r,2*r,2*r); } } // bläuliche Mulden
  if(th==='ruine'){ x.strokeStyle='rgba(20,20,18,.3)'; x.lineWidth=1.2; for(let i=0;i<60;i++){ let cx=rnd()*W, cy=rnd()*Hh; x.beginPath(); x.moveTo(cx,cy); for(let k=0;k<4;k++){ cx+=(rnd()-.5)*ppc*1.2; cy+=(rnd()-.5)*ppc*1.2; x.lineTo(cx,cy); } x.stroke(); } }           // Risse
  if(th==='wald'||th==='wiese'||th==='see'||th==='fels'){ x.strokeStyle='rgba(30,50,15,.22)'; x.lineWidth=1; for(let i=0;i<(HI?1500:500);i++){ const cx=rnd()*W, cy=rnd()*Hh; x.beginPath(); x.moveTo(cx,cy); x.lineTo(cx+(rnd()-.5)*3,cy-3-rnd()*4); x.stroke(); } }      // Halme
  /* Strecke: glatt gezogener Weg vom Rand bis zur Basis; im Labyrinth nur die Zufahrt */
  const lines=[]; x.lineJoin='round'; x.lineCap='round';
  if(m.mode==='track') m.ways.forEach((way,i)=>{ const d=EDIRS[i], a=way[0]; lines.push([[a[0]+d[0]*(P+1),a[1]+d[1]*(P+1)],...way]); });
  else SPAWNS.forEach((s,i)=>{ const d=EDIRS[i]; lines.push([[s.c+d[0]*(P+1),s.r+d[1]*(P+1)],[s.c,s.r]]); });
  const stroke=(w,col,al)=>{ x.globalAlpha=al; x.strokeStyle=col; x.lineWidth=w*ppc; for(const L of lines){ x.beginPath(); L.forEach((q,k)=>k?x.lineTo(px(q[0]),px(q[1])):x.moveTo(px(q[0]),px(q[1]))); x.stroke(); } x.globalAlpha=1; };
  stroke(1.12,'#000',.13); stroke(1.0,T.edge,.95); stroke(.86,T.road,1); stroke(.56,'#000',.13); stroke(.42,T.road,1); stroke(.2,'#000',.05); stroke(.13,T.road,1);      // zwei Fahrspuren mit Mittelrille
  for(const L of lines) for(let k=0;k<L.length-1;k++){ const a=L[k], b=L[k+1], n=Math.hypot(b[0]-a[0],b[1]-a[1])*9; for(let j=0;j<n;j++){ const t=rnd(), ox=(rnd()-.5)*.74, oy=(rnd()-.5)*.74;
      x.fillStyle=rnd()<.5?'rgba(0,0,0,.13)':'rgba(255,255,255,.1)'; x.fillRect(px(a[0]+(b[0]-a[0])*t+ox),px(a[1]+(b[1]-a[1])*t+oy),2+rnd()*2.5,1.5+rnd()*2); } }                                                                        // Steinchen auf dem Weg
  if(m.mode==='maze'){ const g=x.createRadialGradient(px(GOAL.c),px(GOAL.r),0,px(GOAL.c),px(GOAL.r),ppc*1.1); g.addColorStop(0,T.road); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(px(GOAL.c)-ppc*1.2,px(GOAL.r)-ppc*1.2,ppc*2.4,ppc*2.4); }
  /* Hindernisse: Wasser als Teich mit Ufer, sonst ein dunkler Fleck unter Felsen und Bäumen */
  const rocks=m.rocks||[];
  for(const [c,r] of rocks){ if(water[idx(c,r)]) continue; const g=x.createRadialGradient(px(c),px(r),0,px(c),px(r),ppc*.7); g.addColorStop(0,'rgba(0,0,0,.34)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(px(c)-ppc,px(r)-ppc,2*ppc,2*ppc); }
  { const path=(P,grow)=>{ x.beginPath(); for(let k=0;k<=NP;k++){ const a=(k%NP)/NP*TAU, rr=P.rr[k%NP]+grow, X=px(P.c+Math.sin(a)*rr), Y=px(P.r+Math.cos(a)*rr); if(k) x.lineTo(X,Y); else x.moveTo(X,Y); } x.closePath(); }, ps=Object.values(PONDS);
    for(const [grow,key] of [[.13,'shore'],[0,'water']]) for(const P of ps){ const L=POND_LOOK[P.th]||POND_LOOK.wiese; x.fillStyle=x.strokeStyle=L[key]; x.lineJoin='round'; x.lineWidth=ppc*.06; path(P,grow); x.fill(); x.stroke(); }      // erst alle Ufer, dann alles Wasser: benachbarte Felder verschmelzen zum See
    for(const P of ps){ const L=POND_LOOK[P.th]||POND_LOOK.wiese; x.save(); path(P,-.02); x.clip(); const g=x.createRadialGradient(px(P.c),px(P.r),0,px(P.c),px(P.r),ppc*(P.mean+.15)); g.addColorStop(0,`rgba(${L.deep},.62)`); g.addColorStop(.75,`rgba(${L.deep},.18)`); g.addColorStop(1,`rgba(${L.deep},0)`); x.fillStyle=g; x.fillRect(px(P.c)-ppc*2,px(P.r)-ppc*2,ppc*4,ppc*4);
      if(P.th==='winter'){ let sd=P.seed; const rn=()=>(sd=(sd*16807+11)%2147483647)/2147483647; x.fillStyle='rgba(240,247,252,.85)'; for(let k=0;k<5;k++){ const a=rn()*TAU, d=rn()*P.mean*.75; x.beginPath(); x.ellipse(px(P.c+Math.sin(a)*d),px(P.r+Math.cos(a)*d),ppc*(.08+rn()*.1),ppc*(.05+rn()*.07),rn()*3,0,TAU); x.fill(); } }      // Eisschollen
      x.restore(); } }
  for(const [c,r,k] of m.bonus||[]){ const col=k==='dmg'?'255,120,100':'110,235,170', g=x.createRadialGradient(px(c),px(r),0,px(c),px(r),ppc*.44);      /* bleibt mit Abstand neben der Strecke */ g.addColorStop(0,`rgba(${col},.5)`); g.addColorStop(.8,`rgba(${col},.22)`); g.addColorStop(1,`rgba(${col},0)`); x.fillStyle=g; x.fillRect(px(c)-ppc,px(r)-ppc,2*ppc,2*ppc); }
  const pad=(c,r,col)=>{ const g=x.createRadialGradient(px(c),px(r),0,px(c),px(r),ppc*.62); g.addColorStop(0,col); g.addColorStop(.75,col); g.addColorStop(1,'rgba(0,0,0,0)'); x.globalAlpha=.55; x.fillStyle=g; x.fillRect(px(c)-ppc,px(r)-ppc,2*ppc,2*ppc); x.globalAlpha=1; };
  if(m.mode==='maze'){ for(const s of SPAWNS) pad(s.c,s.r,T.edge); }                                              // keine farbigen Portalflecken mehr; im Labyrinth nur ein dunkler Fahrfleck am Eingang
  /* Rand läuft in die Umgebung aus */
  const f=ppc*2.2, fade=(x0,y0,x1,y1,rx,ry,rw,rh)=>{ const g=x.createLinearGradient(x0,y0,x1,y1); g.addColorStop(0,env); g.addColorStop(1,env+'00'); x.fillStyle=g; x.fillRect(rx,ry,rw,rh); };
  fade(0,0,f,0,0,0,f,Hh); fade(W,0,W-f,0,W-f,0,f,Hh); fade(0,0,0,f,0,0,W,f); fade(0,Hh,0,Hh-f,0,Hh-f,W,f);
  const tex=new THREE.CanvasTexture(cv); tex.anisotropy=HI?4:1; if(THREE.sRGBEncoding && renderer.outputEncoding===THREE.sRGBEncoding) tex.encoding=THREE.sRGBEncoding; return tex;
}

/* ---------- Bausteine ---------- */
const TM = { };
function terMat(){ if(TM.done===HI) return; TM.done=HI;
  const R=c=>M(c,{roughness:1}); Object.assign(TM,{ trunk:R(0x4a3b28), pine:R(0x2f4a2a), pine2:R(0x3a5a30), leaf:R(0x4f7a34), leaf2:R(0x66913d), bush:R(0x3f6a2e), snow:R(0xcfd8e0), rock:M(0x7c7f78,{roughness:.95}), rock2:M(0x8d8f86,{roughness:.95}),
    sandst:M(0xb98a52,{roughness:1}), sandst2:M(0xcda066,{roughness:1}), ice:M(0xbfe3f5,{roughness:.2,metalness:.1,emissive:0x3a7aa0,emissiveIntensity:.25}), cactus:R(0x4f8046), palm:R(0x5a8a3a), dead:R(0x5a4a3a),
    conc:M(0x8a8a80,{roughness:.95,tex:'concrete'}), conc2:M(0x6a6a62,{roughness:.95,tex:'concrete'}), brick:M(0x8a4a38,{roughness:1}), rust:M(0x6a4030,{roughness:.9,metalness:.3}), dark:R(0x24262a), bone:R(0xe6dfc8), dry:R(0xb89a52),
    flowA:M(0xffd84d,{roughness:.8}), flowB:M(0xf2f2ee,{roughness:.8}), flowC:M(0xe86a8a,{roughness:.8}), mush:M(0xc8442e,{roughness:.8}), moss:R(0x5d7a3a), fern:R(0x3f7034), reed:R(0x7a8a3a), reedT:R(0x5a3a22), lily:R(0x3f8a4a), hay:R(0xc9a94e),
    wood:R(0x6b5236), wood2:R(0x57432c), canvas:R(0x5d6a45), canvas2:R(0x8a8468), drum:M(0x4d5a3c,{roughness:.7,metalness:.3}), drum2:M(0x8a3a2a,{roughness:.7,metalness:.3}), wire:M(0x2a2c2a,{roughness:.6,metalness:.6}), sign:R(0xd8d2b8), crack:R(0x2c2e2a), earth:R(0x5a4a34),
    lamp:M(0x3a3d38,{metalness:.5,roughness:.5}), glow:M(0xffe9a8,{emissive:0xffd070,emissiveIntensity:1.2}) }); }
/* Viele kleine unbewegte Netze zu einem Netz pro Material zusammenfassen */
function mergeStatic(root){ root.updateMatrixWorld(true); const by=new Map(), v=new THREE.Vector3(), nm=new THREE.Matrix3();
  root.traverse(o=>{ if(!o.isMesh) return; const g0=o.geometry.index?o.geometry.toNonIndexed():o.geometry, P=g0.attributes.position, Nn=g0.attributes.normal, Uv=g0.attributes.uv; let e=by.get(o.material); if(!e){ e={pos:[],nor:[],uv:[]}; by.set(o.material,e); } nm.getNormalMatrix(o.matrixWorld);
    for(let k=0;k<P.count;k++){ v.fromBufferAttribute(P,k).applyMatrix4(o.matrixWorld); e.pos.push(v.x,v.y,v.z); if(Uv) e.uv.push(Uv.getX(k),Uv.getY(k)); else e.uv.push(0,0); if(Nn){ v.fromBufferAttribute(Nn,k).applyMatrix3(nm).normalize(); e.nor.push(v.x,v.y,v.z); } else e.nor.push(0,1,0); } if(g0!==o.geometry) g0.dispose(); });
  const out=[]; for(const [mat,e] of by){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(e.pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(e.nor,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(e.uv,2)); const q=new THREE.Mesh(g,mat); q.receiveShadow=true; q.castShadow=false; out.push(q); }
  root.traverse(o=>{ if(o.isMesh && o.geometry && !Object.values(TG).includes(o.geometry)) o.geometry.dispose(); }); return out; }
const TG={};
function prop(kind,rnd,small){                    // ein Element der Landschaft; gibt eine Gruppe zurück
  terMat(); const g=new THREE.Group(), add=(geo,mat,x,y,z,cast)=>{ const m=mesh(geo,mat,x,y,z); if(cast===false||small) m.castShadow=false; g.add(m); return m; }, ico=(r)=>new THREE.IcosahedronGeometry(r,0), dod=r=>new THREE.DodecahedronGeometry(r,0);
  const roots=r=>{ for(let i=0;i<4;i++){ const a=i*1.57+rnd()*.8, rt=add(cone(.045,.24,4),TM.trunk,Math.cos(a)*(r+.05),.04,Math.sin(a)*(r+.05),false); rt.rotation.set(Math.sin(a)*1.25,0,-Math.cos(a)*1.25); } };
  if(kind==='pine'||kind==='snowpine'){ const h=.9+rnd()*.5, P=rnd()<.5?TM.pine:TM.pine2; add(cyl(.07,.1,.5,6),TM.trunk,0,.25,0); for(let i=0;i<3;i++){ add(cone(.46-i*.11,.62,7),P,0,.6+i*.36*h,0); if(kind==='snowpine'){ const Sn=TM.snowS||(TM.snowS=M(0xe6edf3,{roughness:1,flatShading:false})), R0=.46-i*.11, rr=R0*.72; add(cone(R0*.69*1.07,.44,10),Sn,0,.6+i*.36*h+.1,0,false); for(let k=0;k<3;k++){ const a=k*2.1+i, lp=add(ball(.05+rnd()*.03),Sn,Math.cos(a)*rr,.6+i*.36*h-.1,Math.sin(a)*rr,false); lp.scale.set(1.5,.55,1.2); lp.rotation.y=-a; } } }      /* Schneehaube auf jeder Astlage, Polster hängen über den Rand */  if(HI&&!small){ roots(.1); const br=add(cyl(.012,.02,.26,4),TM.trunk,.13,.42,0,false); br.rotation.z=-1.1; } g.userData.sway=1; }
  else if(kind==='leaf'){ add(cyl(.07,.11,.7,6),TM.trunk,0,.35,0); const L=rnd()<.5?TM.leaf:TM.leaf2; add(ico(.46),L,0,.98,0).scale.y=.85; add(ico(.32),L,.28,.82,.1); add(ico(.3),L,-.24,.86,-.14); add(ico(.26),L,.02,1.28,.05); if(HI&&!small){ roots(.11); const br=add(cyl(.02,.035,.36,5),TM.trunk,-.14,.56,.04,false); br.rotation.z=.9; add(ico(.13),L,-.3,.7,.05,false); } g.userData.sway=1; }
  else if(kind==='tree'){ return prop(rnd()<.6?'pine':'leaf',rnd,small); }
  else if(kind==='bush'){ add(ico(.26),TM.bush,0,.18,0).scale.y=.8; add(ico(.2),TM.bush,.22,.14,.08); add(ico(.17),TM.leaf,-.18,.12,-.1); }
  else if(kind==='stump'){ add(cyl(.15,.19,.24,7),TM.trunk,0,.12,0); add(cyl(.13,.13,.02,7),TM.hay,0,.245,0,false); }
  else if(kind==='rock'||kind==='rocksnow'){ const a=add(dod(.34+rnd()*.14),TM.rock,0,.2,0); a.rotation.set(rnd()*3,rnd()*3,rnd()*3); a.scale.y=.75+rnd()*.5; const b=add(dod(.18+rnd()*.08),TM.rock2,.3,.1,-.18); b.rotation.set(rnd()*3,rnd()*3,0); if(rnd()<.6) add(dod(.12),TM.rock,-.3,.07,.2);
    if(HI&&!small){ const ck=add(box(.012,.3,.5),TM.crack,(rnd()-.5)*.2,.24,0,false); ck.rotation.set((rnd()-.5)*.5,rnd()*3,(rnd()-.5)*.6); for(let i=0;i<3;i++){ const a=rnd()*6.3, p=add(dod(.04+rnd()*.03),i%2?TM.rock:TM.rock2,Math.cos(a)*.48,.03,Math.sin(a)*.48,false); p.scale.y=.6; }
      if(kind==='rock'&&rnd()<.7){ const ms=add(ico(.22),TM.moss,(rnd()-.5)*.16,.36,(rnd()-.5)*.16,false); ms.scale.set(1,.3,.8); if(rnd()<.5){ const m2=add(ico(.14),TM.moss,-.3,.14,.18,false); m2.scale.y=.35; } } }
    if(kind==='rocksnow'){ const s=add(dod(.3),TM.snow,0,.38,0,false); s.scale.y=.35; } }
  else if(kind==='crag'){ let y=0; for(let i=0;i<3;i++){ const r=.42-i*.11+rnd()*.06, h=.2+rnd()*.16; const s=add(dod(r),i%2?TM.rock2:TM.rock,(rnd()-.5)*.1,y+h*.6,(rnd()-.5)*.1); s.scale.y=.8; s.rotation.set(rnd()*3,rnd()*3,rnd()*3); y+=h; } add(dod(.15),TM.rock2,.38,.08,.2); add(dod(.1),TM.rock,-.34,.05,-.22); if(rnd()<.5){ const ms=add(ico(.2),TM.moss,0,y*.55,.1,false); ms.scale.set(1,.3,.8); } }      // grauer Felsstock
  else if(kind==='mesa'){ let y=0; for(let i=0;i<3;i++){ const r=.44-i*.1+rnd()*.05, h=.16+rnd()*.12; const s=add(cyl(r*.92,r,h,7),i%2?TM.sandst2:TM.sandst,(rnd()-.5)*.06,y+h/2,(rnd()-.5)*.06); s.rotation.y=rnd()*3; y+=h; } add(dod(.13),TM.sandst,.36,.08,.22); }
  else if(kind==='ice'){ for(let i=0;i<4;i++){ const s=add(new THREE.OctahedronGeometry(.2+rnd()*.14,0),TM.ice,(rnd()-.5)*.4,.24+rnd()*.1,(rnd()-.5)*.4); s.scale.y=1.5+rnd()*.9; s.rotation.set((rnd()-.5)*.5,rnd()*3,(rnd()-.5)*.5); } const sn=add(dod(.4),TM.snow,0,.02,0,false); sn.scale.y=.25; }
  else if(kind==='cactus'){ add(cyl(.09,.1,.7,7),TM.cactus,0,.35,0); add(ball(.09),TM.cactus,0,.7,0); for(const sx of [-1,1]){ if(rnd()<.25) continue; const y=.28+rnd()*.2; const a=add(cyl(.05,.05,.2,6),TM.cactus,sx*.17,y,0); a.rotation.z=H; add(cyl(.05,.055,.24,6),TM.cactus,sx*.26,y+.11,0); add(ball(.05),TM.cactus,sx*.26,y+.23,0); } }
  else if(kind==='palm'){ let px=0, py=0; for(let k=0;k<5;k++){ const s=add(cyl(.05-k*.004,.062-k*.004,.3,6),TM.trunk,px,py+.15,0); s.rotation.z=-.09*k; add(cyl(.064-k*.004,.064-k*.004,.02,6),TM.dead,px,py+.02,0,false).rotation.z=-.09*k; px+=.045*k; py+=.28; }
    if(!TG.frond){ const q=new THREE.PlaneGeometry(.7,.17,6,2), p=q.attributes.position; for(let k=0;k<p.count;k++){ const x=p.getX(k)+.35, u=x/.7, z=p.getY(k); p.setXYZ(k,x,.12*Math.sin(u*2.2)-.42*u*u-Math.abs(z)*1.1*(.3+u),z*(1-u*.75)); } q.computeVertexNormals(); TG.frond=q; }      // Wedel: steigt kurz an, hängt dann durch, läuft spitz zu
    const Pm=TM.palm2||(TM.palm2=M(0x74ad46,{roughness:1,side:THREE.DoubleSide,flatShading:false,emissive:0x1c3a10,emissiveIntensity:.5})), Pd=TM.palm3||(TM.palm3=M(0x97b550,{roughness:1,side:THREE.DoubleSide,flatShading:false,emissive:0x2a3a10,emissiveIntensity:.5}));
    for(let k=0;k<9;k++){ const f=new THREE.Mesh(TG.frond,k%4===3?Pd:Pm); f.position.set(px,py+.02,0); f.rotation.set((rnd()-.5)*.3,k*.7+rnd()*.3,(rnd()-.5)*.25-.1,'YZX'); f.scale.setScalar(.85+rnd()*.3); f.castShadow=false; f.userData.noShadow=true; g.add(f); } add(ball(.07),TM.trunk,px,py,0,false); for(let k=0;k<3;k++) add(ball(.035),TM.dead,px+Math.cos(k*2.1)*.06,py-.06,Math.sin(k*2.1)*.06,false); g.userData.sway=1; }
  else if(kind==='dead'){ add(cyl(.05,.09,.8,5),TM.dead,0,.4,0); for(let i=0;i<3;i++){ const b=add(cyl(.02,.035,.4,4),TM.dead,(i-1)*.12,.62+i*.08,(i%2-.5)*.1); b.rotation.set((i%2-.5)*.6,0,(i-1)*-.9); } }
  else if(kind==='ruin'){ const w=.5+rnd()*.3; for(let i=0;i<4;i++){ const h=.25+rnd()*.7; add(box(w/4+.01,h,.16),i%2?TM.conc:TM.conc2,-w/2+w/8+i*w/4,h/2,0); } const sd=add(box(.16,.3+rnd()*.3,.4),TM.brick,-w/2,.2,.2); add(box(.2,.08,.26),TM.conc2,.1,.04,.28,false).rotation.y=.4; add(box(.12,.1,.12),TM.brick,-.05,.05,-.25,false);
    if(HI&&!small){ add(box(w/4-.06,.16,.18),TM.crack,-w/2+w/8,.2,0,false); add(box(w/4-.06,.14,.18),TM.crack,-w/2+w/8+w/2,.16,0,false); for(let i=0;i<3;i++){ const rb=add(cyl(.008,.008,.22+rnd()*.14,4),TM.rust,-w/2+rnd()*w,.5+rnd()*.3,(rnd()-.5)*.08,false); rb.rotation.set((rnd()-.5)*.7,0,(rnd()-.5)*.7); }
      const bm=add(box(.05,.05,.6),TM.wood2,.18,.14,.12,false); bm.rotation.set(.35,.6,0); } }
  else if(kind==='rubble'){ for(let i=0;i<4;i++){ const b=add(box(.1+rnd()*.12,.06+rnd()*.08,.1+rnd()*.1),i%2?TM.conc:TM.brick,(rnd()-.5)*.36,.04,(rnd()-.5)*.36,false); b.rotation.set(rnd()*.5,rnd()*3,rnd()*.5); } }
  else if(kind==='wreck'){ add(box(.9,.26,.44),TM.rust,0,.25,0); add(box(.44,.2,.4),TM.dark,-.08,.47,0); for(const sx of [-1,1]) for(const sz of [-1,1]) add(cyl(.11,.11,.07,8),TM.dark,sx*.28,.11,sz*.24).rotation.x=H; g.userData.smoke=1; }
  else if(kind==='fence'){ const n=3+((rnd()*2)|0), brk=rnd()<.4; for(let i=0;i<n;i++){ const p=add(box(.05,.36+rnd()*.06,.05),TM.wood,(i-(n-1)/2)*.42,.18,0); p.rotation.z=(rnd()-.5)*.14; } for(const y of [.14,.28]){ const l=(n-1)*.42-(brk&&y>.2?.42:0); const r=add(box(l,.035,.025),TM.wood2,-(brk&&y>.2?.21:0),y,.03,false); r.rotation.z=(rnd()-.5)*.03; } if(brk){ const r=add(box(.4,.035,.025),TM.wood2,(n-1)*.21-.1,.06,.12,false); r.rotation.set(0,.5,.25); } }
  else if(kind==='sign'){ const p=add(box(.045,.62,.045),TM.wood,0,.31,0); p.rotation.z=(rnd()-.5)*.12; add(box(.36,.12,.025),TM.sign,.04,.52,.03,false).rotation.z=.04; add(box(.3,.1,.025),TM.wood2,-.03,.38,.03,false).rotation.z=-.06; const ar=add(cone(.07,.1,3),TM.sign,.25,.52,.03,false); ar.rotation.set(H,0,-H); }
  else if(kind==='barbed'){ for(const sx of [-1,0,1]){ for(const k of [-1,1]){ const p=add(box(.035,.42,.035),TM.wood2,sx*.5,.17,0,false); p.rotation.x=k*.6; } } for(let i=0;i<3;i++){ const w=add(cyl(.006,.006,1.04,4),TM.wire,0,.1+i*.1,(i-1)*.09,false); w.rotation.z=H; } for(let i=0;i<5;i++){ const c=add(new THREE.TorusGeometry(.1,.006,4,10),TM.wire,-.4+i*.2,.33,0,false); c.rotation.y=H+.3; } }
  else if(kind==='barrel'){ const n=1+((rnd()*3)|0); for(let i=0;i<n;i++){ const Dm=rnd()<.3?TM.drum2:TM.drum, x=(i-.5*(n-1))*.25, z=(rnd()-.5)*.12; if(i===n-1&&n>1&&rnd()<.6){ const b=add(cyl(.1,.1,.3,9),Dm,x+.08,.1,z+.2); b.rotation.set(H,0,rnd()*3); } else { add(cyl(.1,.1,.3,9),Dm,x,.15,z); add(cyl(.104,.104,.02,9),TM.dark,x,.1,z,false); add(cyl(.104,.104,.02,9),TM.dark,x,.22,z,false); } } if(rnd()<.5) add(box(.24,.2,.24),TM.wood,-.32,.1,.1).rotation.y=.4; }
  else if(kind==='tent'){ const Cv=rnd()<.5?TM.canvas:TM.canvas2, tn=add(cyl(.34,.34,.8,3),Cv,0,.17,0); tn.rotation.set(H,0,H); tn.scale.x=.75; add(box(.03,.5,.03),TM.wood2,0,.25,.41,false); add(box(.2,.3,.01),TM.crack,0,.15,.405,false); for(const sx of [-1,1]) for(const sz of [-1,1]){ const r=add(cyl(.004,.004,.3,3),TM.wire,sx*.36,.1,sz*.32,false); r.rotation.z=sx*.9; add(box(.02,.06,.02),TM.wood,sx*.47,.03,sz*.32,false); } if(rnd()<.6){ add(box(.2,.14,.14),TM.wood,.5,.07,-.1); add(cyl(.07,.07,.04,8),TM.dark,.42,.02,.35,false); add(cone(.05,.09,5),TM.wood2,.42,.07,.35,false); } }
  else if(kind==='bunker'){ const b=add(box(.9,.34,.7),TM.conc,0,.17,0); add(box(1,.07,.8),TM.conc2,0,.36,0); add(box(.5,.07,.03),TM.crack,0,.24,.352,false); const e1=add(ico(.36),TM.earth,-.5,.02,-.1,false); e1.scale.y=.45; const e2=add(ico(.3),TM.earth,.5,.02,.05,false); e2.scale.y=.4; if(rnd()<.6){ const ck=add(box(.012,.3,.02),TM.crack,.28,.18,.352,false); ck.rotation.z=.5; } for(let i=0;i<3;i++) add(cyl(.07,.07,.2,6),TM.canvas2,-.24+i*.22,.44,.3,false).rotation.z=H; if(rnd()<.5){ const rb=add(cyl(.008,.008,.3,4),TM.rust,.4,.5,-.3,false); rb.rotation.z=.4; } }
  else if(kind==='logs'){ for(let i=0;i<3;i++){ const l=add(cyl(.07,.08,.8,7),TM.trunk,0,.08+(i===2?.13:0),(i===2?0:(i-.5)*.17)); l.rotation.z=H; add(cyl(.06,.06,.005,7),TM.hay,.402,.08+(i===2?.13:0),(i===2?0:(i-.5)*.17),false).rotation.z=H; } const ax=add(box(.03,.3,.03),TM.wood,-.55,.15,.1,false); ax.rotation.z=.5; add(box(.1,.06,.02),TM.lamp,-.62,.27,.1,false).rotation.z=.5; }
  else if(kind==='pole'){ add(cyl(.035,.05,1.9,6),TM.wood2,0,.95,0); add(box(.6,.045,.045),TM.wood2,0,1.72,0,false); for(const sx of [-1,1]) add(cyl(.02,.025,.07,5),TM.sign,sx*.25,1.78,0,false); const st=add(cyl(.012,.012,.7,4),TM.wood,.16,.3,0,false); st.rotation.z=.5; }
  else if(kind==='jetty'){ for(let i=0;i<5;i++){ const pl=add(box(.3,.025,.1),i%2?TM.wood:TM.wood2,0,.09,-.24+i*.12,false); pl.rotation.y=(rnd()-.5)*.08; } for(const sx of [-1,1]) for(const sz of [-.22,.24]) add(cyl(.022,.022,.22,5),TM.wood2,sx*.13,.07,sz,false); add(cyl(.02,.02,.14,5),TM.wood2,.13,.18,.24,false); }
  else if(kind==='lamp'){ add(cyl(.025,.035,1.3,6),TM.lamp,0,.65,0); const a=add(box(.3,.03,.03),TM.lamp,.14,1.29,0); add(box(.1,.035,.06),TM.glow,.26,1.27,0,false); g.rotation.z=(rnd()-.5)*.25; }
  else if(kind==='hay'){ const b=add(cyl(.24,.24,.36,10),TM.hay,0,.24,0); b.rotation.z=H; }
  else if(kind==='reed'){ for(let i=0;i<5;i++){ const x=(rnd()-.5)*.26, z=(rnd()-.5)*.26, h=.3+rnd()*.25; add(cyl(.008,.012,h,4),TM.reed,x,h/2,z,false); if(i%2) add(cyl(.02,.02,.09,5),TM.reedT,x,h,z,false); } g.userData.sway=2; }
  else if(kind==='tuft'||kind==='dry'||kind==='fern'){ const Mt=kind==='dry'?TM.dry:kind==='fern'?TM.fern:TM.leaf, n=kind==='fern'?7:6, w=kind==='fern'?.05:.032; for(let i=0;i<n;i++){ const a=i/n*TAU+rnd(), rr=.03+rnd()*.07, b=add(cone(w,.2+rnd()*.16,4),i%3?Mt:(kind==='dry'?TM.hay:TM.leaf2),Math.cos(a)*rr,.1,Math.sin(a)*rr,false); b.rotation.set(Math.sin(a)*(kind==='fern'?.9:.5),0,-Math.cos(a)*(kind==='fern'?.9:.5)); if(kind==='fern') b.scale.z=.35; } }
  else if(kind==='flower'){ const Fm=[TM.flowA,TM.flowB,TM.flowC][(rnd()*3)|0]; for(let i=0;i<5;i++){ const x=(rnd()-.5)*.3, z=(rnd()-.5)*.3, hh=.12+rnd()*.08; add(cyl(.008,.008,hh,4),TM.fern,x,hh/2,z,false); add(ico(.045),Fm,x,hh+.02,z,false); if(i<2) add(cone(.03,.1,4),TM.leaf,x+.04,.05,z,false).rotation.z=-.6; } }
  else if(kind==='pebble'){ for(let i=0;i<3;i++){ const b=add(dod(.035+rnd()*.035),i%2?TM.rock:TM.rock2,(rnd()-.5)*.22,.025,(rnd()-.5)*.22,false); b.scale.y=.6; } }
  else if(kind==='mush'){ for(let i=0;i<2;i++){ const x=(rnd()-.5)*.14; add(cyl(.012,.015,.06,5),TM.flowB,x,.03,0,false); add(cone(.04,.04,6),TM.mush,x,.075,0,false); } }
  else if(kind==='moss'){ const b=add(ico(.12),TM.moss,0,.01,0,false); b.scale.y=.18; }
  else if(kind==='bone'){ const b=add(cyl(.012,.012,.2,4),TM.bone,0,.02,0,false); b.rotation.set(H,rnd()*3,0); add(ico(.022),TM.bone,.1,.02,0,false); }
  else if(kind==='snowm'){ const Sn=TM.snowS||(TM.snowS=M(0xd3dce4,{roughness:1,flatShading:false})), geo=TG.drift||(TG.drift=new THREE.SphereGeometry(1,12,8)); for(let i=0;i<2+((rnd()*2)|0);i++){ const b=add(geo,Sn,(rnd()-.5)*.36,.0,(rnd()-.5)*.36,false); b.scale.set(.14+rnd()*.14,.03+rnd()*.02,.11+rnd()*.11); b.rotation.y=rnd()*3; } }
  return g;
}
const WATER_MAT = new THREE.MeshStandardMaterial({color:0x4f9ec4,roughness:.12,metalness:.35,transparent:true,opacity:.38,emissive:0x2a6a8a,emissiveIntensity:.25,depthWrite:false});
const WATER_J = new THREE.MeshStandardMaterial({color:0x4f9ec4,roughness:.12,metalness:.35,transparent:true,opacity:.22,emissive:0x2a6a8a,emissiveIntensity:.25,depthWrite:false});      // Seefelder überlappen, darum schwächer
const RIPPLE_MAT = new THREE.MeshBasicMaterial({color:0xdff3ff,transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide});
function obstacle(kind,p,rnd,joined){             // was auf einem gesperrten Feld steht
  if(kind==='water'){ const g=new THREE.Group(); g.position.set(p.x,0,p.z); const P=PONDS[idx(Math.round(p.x+(COLS-1)/2),Math.round(p.z+(ROWS-1)/2))], R=a=>P?pondR(P,a):.6, th=P?P.th:'wiese', at=(a,f)=>[Math.sin(a)*R(a)*f,Math.cos(a)*R(a)*f];
    const sh=new THREE.Shape(); for(let k=0;k<NP;k++){ const a=k/NP*TAU, rr=R(a)*.97, X=Math.sin(a)*rr, Y=-Math.cos(a)*rr; if(k) sh.lineTo(X,Y); else sh.moveTo(X,Y); } const w=new THREE.Mesh(new THREE.ShapeGeometry(sh),P&&P.joined?WATER_J:WATER_MAT); w.rotation.x=-H; w.position.y=.006; g.add(w);
    const rp=new THREE.Mesh(new THREE.RingGeometry(.16,.19,20),RIPPLE_MAT.clone()); rp.userData.own=true; rp.rotation.x=-H; rp.position.set((rnd()-.5)*.4,.01,(rnd()-.5)*.4); g.add(rp); TER.water.push({w,rp,ph:rnd()*6}); terMat();
    const big=P&&P.mean>.8, onRim=(o,a,f)=>{ const q=at(a,f); o.position.set(q[0],0,q[1]); g.add(o); };
    if(th!=='winter'&&th!=='wueste'&&th!=='ruine') for(let i=0;i<(big?3:1);i++) if(rnd()<.7){ const q=at(rnd()*TAU,.25+rnd()*.5), l=mesh(cyl(.09,.09,.012,8),TM.lily,q[0],.014,q[1]); l.castShadow=false; g.add(l); if(rnd()<.5){ const f=mesh(new THREE.IcosahedronGeometry(.03,0),TM.flowC,q[0],.035,q[1]); f.castShadow=false; g.add(f); } }      // Seerosen
    if(th!=='winter'&&th!=='ruine') for(let i=0;i<(big?4:2);i++) if(rnd()<.7){ const r=prop('reed',rnd); onRim(r,rnd()*TAU,.9); TER.sway.push({o:r,ph:rnd()*6,k:2}); }                                                        // Schilf am Ufer
    if(HI){ for(let i=0;i<(big?7:4);i++){ const a=rnd()*TAU, st=mesh(new THREE.DodecahedronGeometry(.05+rnd()*.06,0),i%2?TM.rock:TM.rock2,0,.03,0); st.scale.y=.55; st.castShadow=false; onRim(st,a,1.03); }                                // Ufersteine
      if(th==='wueste'){ for(let i=0;i<(big?3:2);i++){ const a=rnd()*TAU, pl=prop('palm',rnd); pl.scale.setScalar(.55+rnd()*.2); pl.rotation.y=rnd()*TAU; const q=at(a,1); pl.position.set(q[0]+Math.sin(a)*.18,0,q[1]+Math.cos(a)*.18); g.add(pl); TER.sway.push({o:pl,ph:rnd()*6,k:1}); } for(let i=0;i<3;i++){ const tf=prop('tuft',rnd,true); onRim(tf,rnd()*TAU,1.08); } }      // Oase: Palmen und Gras
      else if(th==='winter'){ for(let i=0;i<(big?5:3);i++){ const q=at(rnd()*TAU,.2+rnd()*.6), fl=mesh(new THREE.CylinderGeometry(.1+rnd()*.1,.1+rnd()*.1,.03,6),TM.snowS||(TM.snowS=M(0xe6edf3,{roughness:1,flatShading:false})),q[0],.02,q[1]); fl.scale.z=.6+rnd()*.4; fl.rotation.y=rnd()*3; fl.castShadow=false; g.add(fl); } }                // Eisloch: Schollen
      else if(th==='ruine'){ for(let i=0;i<3;i++){ const q=at(rnd()*TAU,.3+rnd()*.5), b=mesh(new THREE.BoxGeometry(.14,.1,.2),i%2?TM.brick:TM.conc,q[0],.02,q[1]); b.rotation.set(rnd(),rnd()*3,rnd()); b.castShadow=false; g.add(b); } { const q=at(rnd()*TAU,.5), d=mesh(cyl(.09,.09,.26,8),TM.drum,q[0],.05,q[1]); d.rotation.set(H*.8,rnd()*3,0); g.add(d); } }      // Tümpel: Trümmer und ein Fass
      else if(th==='fels'){ for(let i=0;i<3;i++){ const q=at(rnd()*TAU,.4+rnd()*.5), b=mesh(new THREE.DodecahedronGeometry(.1+rnd()*.08,0),i%2?TM.rock:TM.rock2,q[0],.05,q[1]); b.rotation.set(rnd()*3,rnd()*3,0); g.add(b); } }
      else if(rnd()<.55 && !(P&&P.joined)){ let ba=0, br=0; for(let k=0;k<NP;k++) if(P&&P.rr[k]>br){ br=P.rr[k]; ba=k/NP*TAU; } const j=prop('jetty',rnd,true); onRim(j,ba,.72); j.rotation.y=ba; }                                             // Steg an der breitesten Stelle
      if(big && th!=='winter' && rnd()<.6){ let ba=0, br=0; for(let k=0;k<NP;k++) if(P.rr[k]>br){ br=P.rr[k]; ba=k/NP*TAU+Math.PI*.6; } const q=at(ba,.55), isl=mesh(new THREE.SphereGeometry(.16,8,6),TM.sandbag||M(0xb59a66,{roughness:1}),q[0],.0,q[1]); isl.scale.set(1.2,.3,.9); isl.castShadow=false; g.add(isl); const bs=prop(th==='wueste'?'tuft':'bush',rnd,true); bs.scale.setScalar(.5); bs.position.set(q[0],.03,q[1]); g.add(bs); } }      // kleine Insel
    return g; }
  const g=prop(kind==='tree'?(rnd()<.65?'pine':'leaf'):kind,rnd); g.position.set(p.x+(rnd()-.5)*.08,0,p.z+(rnd()-.5)*.08); g.rotation.y=rnd()*TAU; g.scale.setScalar(kind==='tree'?.95+rnd()*.25:1.05+rnd()*.2);
  if(g.userData.sway) TER.sway.push({o:g,ph:rnd()*6,k:1}); return g;
}

/* ---------- Karte aufbauen ---------- */
/* Teiche: jede Wasserfläche bekommt eine eigene, unregelmässige Form. Sie wächst so weit, wie Platz ist, und hält Abstand zu Strecke, Bonusfeldern und Felsen. */
const NP=32; let PONDS={};
function pondBuild(m){ PONDS={}; const segs=[], maze=m.mode==='maze', th=MAP_THEME_OF[m.id]||'wiese';
  if(!maze){ for(const w of m.ways) for(let i=0;i+1<w.length;i++){ const a=cellPos(w[i][0],w[i][1]), b=cellPos(w[i+1][0],w[i+1][1]); segs.push([a.x,a.z,b.x,b.z]); } SPAWNS.forEach((s,i)=>{ const a=cellPos(s.c,s.r), e=ENTRIES[i]; segs.push([a.x,a.z,e.x+EDIRS[i][0]*4,e.z+EDIRS[i][1]*4]); }); }
  const dRoad=(x,z)=>{ let d=99; for(const [ax,az,bx,bz] of segs){ const vx=bx-ax, vz=bz-az, L=vx*vx+vz*vz||1, u=Math.max(0,Math.min(1,((x-ax)*vx+(z-az)*vz)/L)); d=Math.min(d,Math.hypot(x-ax-vx*u,z-az-vz*u)); } return d; };
  const block=[]; for(const [c,r] of m.bonus||[]){ const p=cellPos(c,r); block.push([p.x,p.z,.66]); } for(const [c,r] of m.rocks||[]) if(!water[idx(c,r)]){ const p=cellPos(c,r); block.push([p.x,p.z,.6]); } { const p=cellPos(GOAL.c,GOAL.r); block.push([p.x,p.z,1.1]); } for(const s of SPAWNS){ const p=cellPos(s.c,s.r); block.push([p.x,p.z,1.1]); }
  const cells=(m.rocks||[]).filter(q=>water[idx(q[0],q[1])]);
  for(const [c,r] of cells){ const p=cellPos(c,r), rnd=rnd32(c*7919+r*104729+seedOf(m.id)), nbw=(dc,dr)=>inside(c+dc,r+dr)&&water[idx(c+dc,r+dr)], joined=nbw(1,0)||nbw(-1,0)||nbw(0,1)||nbw(0,-1);
    const R=maze?(joined?.6:.5):(.85+rnd()*.4), f1=rnd()*TAU, f2=rnd()*TAU, f3=rnd()*TAU, a1=.1+rnd()*.16, a2=.08+rnd()*.14, a3=.03+rnd()*.07, rr=new Float32Array(NP);
    for(let k=0;k<NP;k++){ const a=k/NP*TAU, want=R*(1+a1*Math.cos(a-f1)+a2*Math.cos(2*a-f2)+a3*Math.cos(3*a-f3)), sx=Math.sin(a), sz=Math.cos(a); let d=.28;
      for(;d<want;d+=.04){ const x=p.x+sx*(d+.04), z=p.z+sz*(d+.04); if(Math.abs(x)>COLS/2+.1||Math.abs(z)>ROWS/2+.1) break; if(!maze && dRoad(x,z)<.43+.2) break; let hit=false; for(const b of block) if((x-b[0])**2+(z-b[1])**2<b[2]*b[2]){ hit=true; break; } if(hit) break;
        if(maze){ const cc=Math.round(x+(COLS-1)/2), cr=Math.round(z+(ROWS-1)/2); if((cc!==c||cr!==r) && !(inside(cc,cr)&&water[idx(cc,cr)])) break; } }
      rr[k]=d; }
    for(let it=0;it<2;it++){ const o=Float32Array.from(rr); for(let k=0;k<NP;k++) rr[k]=Math.min(o[k],(o[(k+NP-1)%NP]+o[k]*2+o[(k+1)%NP])/4+.02); }      // glätten, ohne über die Grenze zu wachsen
    let mean=0; for(let k=0;k<NP;k++) mean+=rr[k]/NP; PONDS[idx(c,r)]={x:p.x,z:p.z,c,r,rr,mean,joined,th,seed:c*31+r*17}; } }
function pondR(P,a){ const u=((a%TAU)+TAU)%TAU/TAU*NP, k=Math.floor(u)%NP, f=u-Math.floor(u); return P.rr[k]*(1-f)+P.rr[(k+1)%NP]*f; }
function inPond(x,z,margin){ for(const i in PONDS){ const P=PONDS[i], dx=x-P.x, dz=z-P.z, d=Math.hypot(dx,dz); if(d<P.mean*1.6+margin && d<pondR(P,Math.atan2(dx,dz))+margin) return true; } return false; }
const POND_LOOK={ wiese:{shore:'#b9a676',water:'#3f86a6',deep:'20,60,95'}, wald:{shore:'#6f6a4a',water:'#3a7a8c',deep:'18,52,70'}, see:{shore:'#b9a676',water:'#3f86a6',deep:'20,60,95'}, wueste:{shore:'#7fa64e',water:'#39a6b4',deep:'16,84,110'}, winter:{shore:'#eef4f8',water:'#7fb6cf',deep:'60,120,160'}, ruine:{shore:'#56564c',water:'#50705c',deep:'34,60,46'}, fels:{shore:'#8c8c82',water:'#2f6f95',deep:'14,44,80'} };
function buildTerrain(m,group){
  pondBuild(m);
  const T=themeOf(m), P=TER.pad, rnd=rnd32(seedOf(m.id)*3+1); TER.sway=[]; TER.water=[]; TER.smoke=[]; TER.theme=T;
  scene.background.setHex(T.bg); scene.fog.color.setHex(T.bg);
  /* Boden */
  if(!TER.ground){ TER.ground=new THREE.Mesh(new THREE.PlaneGeometry(COLS+2*P,ROWS+2*P),new THREE.MeshStandardMaterial({roughness:1,metalness:0})); TER.ground.rotation.x=-H; TER.ground.position.y=0; TER.ground.receiveShadow=true; scene.add(TER.ground);
    TER.far=new THREE.Mesh(new THREE.CircleGeometry(120,48),new THREE.MeshStandardMaterial({roughness:1})); TER.far.rotation.x=-H; TER.far.position.y=-.02; TER.far.receiveShadow=true; scene.add(TER.far); }
  if(TER.ground.material.map) TER.ground.material.map.dispose(); TER.ground.material.map=paintGround(m,T); TER.ground.material.needsUpdate=true; TER.far.material.color.setHex(T.env);
  /* Hindernisse auf gesperrten Feldern */
  for(let i=0;i<N;i++) if(rock[i]){ const c=i%COLS, r=(i/COLS)|0, jn=(c>0&&rock[i-1])||(c<COLS-1&&rock[i+1])||(r>0&&rock[i-COLS])||(r<ROWS-1&&rock[i+COLS]); group.add(obstacle(water[i]?'water':T.obs,cellPos(c,r),rnd,water[i]?(T.obs==='water'&&jn):jn)); }
  /* Kleinkram auf dem Feld: flach und nur Zierde, Türme dürfen darauf stehen */
  const decoG=new THREE.Group(); const nDeco=HI?150:50; for(let i=0;i<nDeco;i++){ const c=rnd()*(COLS-1), r=rnd()*(ROWS-1), j=idx(Math.round(c),Math.round(r)); if(walk[j]&&m.mode==='track' || rock[j] || isPortal(Math.round(c),Math.round(r))) continue;
    const o=prop(T.deco[(rnd()*T.deco.length)|0],rnd,true), p=cellPos(c,r); o.position.set(p.x,0,p.z); o.rotation.y=rnd()*TAU; if(o.userData.sway){ TER.sway.push({o,ph:rnd()*6,k:2}); group.add(o); } else decoG.add(o); }
  for(const q of mergeStatic(decoG)) group.add(q);                                                              // Kleinkram zu wenigen Netzen verschmolzen: viel weniger Zeichenaufrufe
  /* Umgebung rund ums Feld */
  disposeGroup(TER.env); while(TER.env.children.length) TER.env.remove(TER.env.children[0]);
  const envG=new THREE.Group(), envNear=new THREE.Group(); const hw=COLS/2+.9, hd=ROWS/2+.9, nOut=HI?190:70, road=(x,z)=>{ for(let i=0;i<ENTRIES.length;i++){ const e=ENTRIES[i], d=EDIRS[i]; if(d[0]?(Math.abs(z-e.z)<1.3 && (x-e.x)*d[0]>-1):(Math.abs(x-e.x)<1.3 && (z-e.z)*d[1]>-1)) return true; } return false; };
  for(let i=0;i<nOut;i++){ const a=rnd()*TAU, rr=6.5+Math.pow(rnd(),1.6)*30, x=Math.cos(a)*rr*1.3, z=Math.sin(a)*rr; if((Math.abs(x)<hw&&Math.abs(z)<hd) || road(x,z)) continue;
    const kind=T.out[(rnd()*T.out.length)|0], o=prop(kind,rnd); o.position.set(x,0,z); o.rotation.y=rnd()*TAU; o.scale.setScalar((.9+rnd()*.9)*(kind==='mesa'||kind==='ruin'?1.5:1.15));
    let live=false; if(o.userData.sway && TER.sway.length<(HI?70:20)){ TER.sway.push({o,ph:rnd()*6,k:1}); live=true; }
    if(o.userData.smoke && TER.smoke.length<3){ const puffs=[]; for(let k=0;k<4;k++){ const s=new THREE.Mesh(new THREE.IcosahedronGeometry(.16,0),new THREE.MeshBasicMaterial({color:0x2a2a2a,transparent:true,opacity:.4,depthWrite:false})); s.userData.own=true; o.add(s); puffs.push(s); } TER.smoke.push({puffs,ph:rnd()*4}); live=true; }
    (live?TER.env:(Math.abs(x)<hw+2.4&&Math.abs(z)<hd+2.4?envNear:envG)).add(o); }
  { const th=MAP_THEME_OF[m.id], put=(k,x,z,ry,sc)=>{ const o=prop(k,rnd); o.position.set(x,0,z); o.rotation.y=ry; o.scale.setScalar(sc||1.15); envG.add(o); return o; };
    ENTRIES.forEach((e,i)=>{ const d=EDIRS[i], nx=-d[1], nz=d[0], side=rnd()<.5?1:-1; put('sign',e.x+d[0]*1.3+nx*side*1.05,e.z+d[1]*1.3+nz*side*1.05,Math.atan2(d[0],d[1])+H,1.25);                         // Wegweiser an jeder Zufahrt
      if(HI) for(let k=0;k<3;k++){ const q=2.6+k*1.75; put(th==='ruine'||th==='wueste'||th==='fels'?'barbed':'fence',e.x+d[0]*q-nx*side*1.15,e.z+d[1]*q-nz*side*1.15,Math.atan2(d[0],d[1])+H+(rnd()-.5)*.12,1.2); } });
    if(HI){ const zr=-(hd+2.2), n=6, pts=[]; for(let i=0;i<n;i++){ const x=-hw-3+i*(2*hw+6)/(n-1), o=put('pole',x,zr+(rnd()-.5)*.3,(rnd()-.5)*.2,1.25); if(th==='ruine') o.rotation.z=(rnd()-.5)*.22; pts.push(o.position); }           // Strommasten hinter dem Feld
      const wm=new THREE.LineBasicMaterial({color:0x1c1d1c,transparent:true,opacity:.75}); for(let i=0;i<n-1;i++) for(const sx of [-.31,.31]){ if(th==='ruine'&&i===2&&sx>0) continue; const a=pts[i], b=pts[i+1], v=[]; for(let k=0;k<=8;k++){ const u=k/8; v.push(new THREE.Vector3(a.x+(b.x-a.x)*u+sx,2.22-Math.sin(u*Math.PI)*.32,a.z+(b.z-a.z)*u)); }
        const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints(v),wm); ln.userData.own=true; TER.env.add(ln); } } }
  if(T.obs==='water'||MAP_THEME_OF[m.id]==='wiese'){ const lk=new THREE.Mesh(new THREE.CircleGeometry(5.5,36),WATER_MAT); lk.rotation.x=-H; lk.scale.set(1.5,.8,1); lk.position.set(-3,.004,-(ROWS/2+8.5)); TER.env.add(lk);      // See im Hintergrund
    const sh=new THREE.Mesh(new THREE.CircleGeometry(6,36),new THREE.MeshStandardMaterial({color:0xb9a676,roughness:1})); sh.userData.own=true; sh.rotation.x=-H; sh.scale.set(1.5,.8,1); sh.position.set(-3,-.004,-(ROWS/2+8.5)); TER.env.add(sh); }
  for(const q of mergeStatic(envG)) TER.env.add(q); for(const q of mergeStatic(envNear)){ q.castShadow=true; TER.env.add(q); }      // nur was nah am Feld steht, wirft Schatten                                       // unbewegte Umgebung verschmolzen
  /* Vögel: Art je nach Karte */
  for(const b of TER.birds){ scene.remove(b); scene.remove(b.userData.sh); b.userData.sh.geometry.dispose(); disposeGroup(b); } TER.birds.length=0;
  { const th=MAP_THEME_OF[m.id]||'wiese', SP = th==='see' ? {n:4,body:0xf2f2ee,tip:0x8a8f96,size:.85,h:5.2,r:7,sp:.17,glide:.55} : th==='wueste' ? {n:3,body:0x4a3c32,tip:0x241d18,size:1.15,h:6.5,r:5,sp:.08,glide:.9} : {n:th==='wiese'||th==='wald'?5:3,body:0x1c1c1e,tip:0x101012,size:.8,h:5.6,r:8,sp:.16,glide:.3};
    const Bm=new THREE.MeshStandardMaterial({color:SP.body,roughness:.9,flatShading:true}), Tm=new THREE.MeshStandardMaterial({color:SP.tip,roughness:.9,flatShading:true,side:THREE.DoubleSide}), shM=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.16,depthWrite:false});
    for(let i=0;i<SP.n;i++){ const b=new THREE.Group(), ad=(geo,mt,x,y,z)=>{ const q=new THREE.Mesh(geo,mt); q.position.set(x,y,z); q.userData.own=i===0; b.add(q); return q; };
      ad(new THREE.IcosahedronGeometry(.05,0),Bm,0,0,0).scale.set(.8,.7,2.2); ad(new THREE.IcosahedronGeometry(.032,0),Bm,0,.02,.12); ad(new THREE.ConeGeometry(.012,.05,4),Tm,0,.015,.17).rotation.x=H; { const tl=ad(new THREE.BoxGeometry(.07,.006,.09),Tm,0,0,-.13); tl.scale.x=1.2; }
      const W=sx=>{ const inr=new THREE.Group(); inr.position.set(sx*.03,.01,.01); const a=new THREE.Mesh(new THREE.BoxGeometry(.15,.007,.1),Bm); a.position.x=sx*.075; inr.add(a); const out=new THREE.Group(); out.position.x=sx*.15; const o=new THREE.Mesh(new THREE.BoxGeometry(.16,.006,.075),Tm); o.position.set(sx*.08,0,-.012); o.rotation.y=-sx*.25; out.add(o); inr.add(out); b.add(inr); return {inr,out,sx}; };
      const sh=new THREE.Mesh(new THREE.CircleGeometry(.13*SP.size,10),shM); sh.rotation.x=-H; sh.userData.own=i===0; scene.add(sh);
      b.scale.setScalar(SP.size); b.userData={w:[W(-1),W(1)],sh,ph:i*.33+(i%2)*.12,r:SP.r+(i%3)*.7,h:SP.h+i*.22,sp:SP.sp,glide:SP.glide,sc:0}; scene.add(b); TER.birds.push(b); } }
  /* Steppenläufer in der Wüste */
  for(const s of TER.tumble||[]){ scene.remove(s); disposeGroup(s); } TER.tumble=[];
  if(MAP_THEME_OF[m.id]==='wueste') for(let i=0;i<(HI?3:1);i++){ const s=new THREE.Mesh(new THREE.IcosahedronGeometry(.16,1),new THREE.MeshBasicMaterial({color:0x8a6a3a,wireframe:true})); s.userData.own=true; s.userData.z=(rnd()-.5)*ROWS; s.userData.ph=rnd()*30; scene.add(s); TER.tumble.push(s); }
}
/* Punkte im Labyrinth: zeigen beim Bauen, wo Türme einrasten – sonst unsichtbar */
function gridDots(show){
  if(!TER.dots){ const geo=new THREE.CircleGeometry(.05,8); geo.rotateX(-H); TER.dots=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.3,depthWrite:false}),N); TER.dots.frustumCulled=false; scene.add(TER.dots); }
  const on=!!show && !!MAP && MAP.mode==='maze'; TER.dots.visible=on; if(!on) return;
  const mx=new THREE.Matrix4(); let n=0; for(let i=0;i<N;i++){ if(rock[i] || grid[i] || isPortal(i%COLS,(i/COLS)|0)) continue; const p=cellPos(i%COLS,(i/COLS)|0); mx.makeTranslation(p.x,.013,p.z); TER.dots.setMatrixAt(n++,mx); }
  TER.dots.count=n; TER.dots.instanceMatrix.needsUpdate=true;
}
function birdScare(pos,r){ for(const b of TER.birds){ if((b.position.x-pos.x)**2+(b.position.z-pos.z)**2<(r+5)*(r+5)) b.userData.sc=(TER.clock||0)+3.5; } }      // grosse Explosion: Vögel in der Nähe fliegen auf
function terrainTick(t){
  for(const s of TER.sway){ const a=Math.sin(t*1.25+s.ph)*.028*s.k; s.o.rotation.z=a; s.o.rotation.x=Math.cos(t*.9+s.ph)*.018*s.k; }
  for(const w of TER.water){ const u=(t*.45+w.ph)%1; w.rp.scale.setScalar(.6+u*2.2); w.rp.material.opacity=.4*(1-u); }
  WATER_J.emissiveIntensity=WATER_MAT.emissiveIntensity=.22+.1*Math.sin(t*1.7);
  TER.clock=t;
  for(const f of TER.flags||[]){ const p=f.p, b=f.base; for(let k=0;k<p.count;k++){ const x=b[k*3], u=x/.42; p.setXYZ(k,x,b[k*3+1]-u*u*.03+Math.sin(u*5-t*4+f.ph)*.012*u,Math.sin(u*6-t*5+f.ph)*.05*u); } p.needsUpdate=true; f.geo.computeVertexNormals(); }      // Fahnen wehen
  for(const b of TER.birds){ const u=b.userData, scared=u.sc>t, a=t*u.sp*(scared?2.2:1)+u.ph+(u.off||0); if(scared) u.off=(u.off||0)+.0; const lift=scared?Math.min(1,(u.sc-t))*2.2:0;
    b.position.set(Math.cos(a)*u.r*1.3,u.h+Math.sin(a*2.3)*.4+lift,Math.sin(a)*u.r); b.rotation.y=-a+Math.PI; b.rotation.z=-.25;                                    // fliegt in Kreisrichtung, leicht in die Kurve gelegt
    const gl=!scared && Math.sin(t*.35+u.ph*5)<u.glide*2-1, amp=gl?.08:.75, fl=Math.sin(t*(scared?13:8.5)+u.ph*9); for(const w of u.w){ w.inr.rotation.z=w.sx*(fl*amp+(gl?.12:0)); w.out.rotation.z=w.sx*(Math.sin(t*(scared?13:8.5)+u.ph*9-.9)*amp*1.25); }
    u.sh.position.set(b.position.x,.03,b.position.z); }
  for(const s of TER.tumble||[]){ const u=s.userData, x=((t*.9+u.ph)%30)/30*(COLS+14)-(COLS+14)/2; s.position.set(x,.16+Math.abs(Math.sin(t*3+u.ph))*.1,u.z+Math.sin(t*.3+u.ph)*1.2); s.rotation.z=-t*2.4; s.rotation.x=t*.7; }
  for(const s of TER.smoke) s.puffs.forEach((p,i)=>{ const u=((t*.25+s.ph+i/s.puffs.length)%1); p.position.set(.1*Math.sin(u*5+i),.55+u*1.6,0); p.scale.setScalar(.6+u*1.6); p.material.opacity=.42*(1-u); });
}
