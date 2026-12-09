/* =====================================================================
   GELÄNDE – jede Karte hat ein eigenes Thema: gemalter Boden ohne Felder, Hindernisse (Felsen, Bäume, Wasser,
   Ruinen), Kleinkram auf dem Feld und eine passende Umgebung. terrainTick() bewegt Bäume, Wasser, Vögel und Rauch.
   Die Spiel-Logik bleibt bei rock[] (gesperrt) und walk[] (Strecke) – hier wird nur gezeichnet.
   ===================================================================== */
const MAP_THEMES = {
  wiese:  { g:['#5f7d3a','#6f8f45','#4d6a30'], road:'#9a8358', edge:'#6b5a3a', env:0x4c6a30, bg:0x18210f, obs:'rock',  out:['leaf','leaf','pine','bush','rock','hay'],        deco:['tuft','tuft','flower','pebble'] },
  wald:   { g:['#3f5a2c','#4b6934','#324a24'], road:'#7d6a48', edge:'#55462e', env:0x2f4622, bg:0x11180c, obs:'tree',  out:['pine','pine','pine','leaf','stump','bush'],      deco:['tuft','fern','mush','pebble'] },
  wueste: { g:['#b3935a','#c2a36a','#a08048'], road:'#8a6c42', edge:'#614a2c', env:0xa5864f, bg:0x241c10, obs:'mesa',  out:['cactus','cactus','palm','dead','mesa','rock'],   deco:['pebble','bone','dry','dry'] },
  winter: { g:['#8e9ba8','#a0adb9','#7d8a97'], road:'#5c666c', edge:'#3f484e', env:0x86939f, bg:0x1a2129, obs:'ice',   out:['snowpine','snowpine','snowpine','rocksnow','dead'], deco:['snowm','snowm','pebble'] },
  see:    { g:['#5c7b3c','#6c8c47','#4b6830'], road:'#978258', edge:'#6a5a3b', env:0x48672f, bg:0x152010, obs:'water', out:['leaf','leaf','bush','pine','rock','reed'],       deco:['tuft','flower','reed','pebble'] },
  ruine:  { g:['#6d6e66','#7b7c72','#5a5b54'], road:'#4e4d47', edge:'#35342f', env:0x4d4e47, bg:0x141513, obs:'ruin',  out:['ruin','ruin','dead','wreck','rubble','lamp'],    deco:['rubble','rubble','pebble','tuft'] },
  fels:   { g:['#6a715a','#778066','#586049'], road:'#8c7b5b', edge:'#60533b', env:0x4f5843, bg:0x151812, obs:'rock',  out:['rock','rock','pine','pine','bush','mesa'],       deco:['pebble','pebble','tuft','moss'] },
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
  stroke(1.12,'#000',.13); stroke(1.0,T.edge,.95); stroke(.86,T.road,1); stroke(.42,'#fff',.07);
  for(const L of lines) for(let k=0;k<L.length-1;k++){ const a=L[k], b=L[k+1], n=Math.hypot(b[0]-a[0],b[1]-a[1])*9; for(let j=0;j<n;j++){ const t=rnd(), ox=(rnd()-.5)*.74, oy=(rnd()-.5)*.74;
      x.fillStyle=rnd()<.5?'rgba(0,0,0,.13)':'rgba(255,255,255,.1)'; x.fillRect(px(a[0]+(b[0]-a[0])*t+ox),px(a[1]+(b[1]-a[1])*t+oy),2+rnd()*2.5,1.5+rnd()*2); } }                                                                        // Steinchen auf dem Weg
  if(m.mode==='maze'){ const g=x.createRadialGradient(px(GOAL.c),px(GOAL.r),0,px(GOAL.c),px(GOAL.r),ppc*1.1); g.addColorStop(0,T.road); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(px(GOAL.c)-ppc*1.2,px(GOAL.r)-ppc*1.2,ppc*2.4,ppc*2.4); }
  /* Hindernisse: Wasser als Teich mit Ufer, sonst ein dunkler Fleck unter Felsen und Bäumen */
  const rocks=m.rocks||[];
  if(T.obs==='water'){ const W8=new Set(rocks.map(q=>q[0]+','+q[1])), nb=(c,r)=>W8.has((c+1)+','+r)||W8.has((c-1)+','+r)||W8.has(c+','+(r+1))||W8.has(c+','+(r-1));
    const blob=(grow,col)=>{ x.fillStyle=x.strokeStyle=col; x.lineJoin='round'; for(const [c,r] of rocks){ if(nb(c,r)){ x.lineWidth=(grow+.2)*2*ppc; x.fillRect(px(c)-ppc*.5,px(r)-ppc*.5,ppc,ppc); x.strokeRect(px(c)-ppc*.3,px(r)-ppc*.3,ppc*.6,ppc*.6); } else { x.beginPath(); x.arc(px(c),px(r),ppc*(.56+grow),0,7); x.fill(); } } };
    blob(.24,'#b9a676'); blob(.13,'#3f86a6');                                                                    // zusammenhängende Felder verschmelzen zu einem See mit Ufer
    for(const [c,r] of rocks){ const g=x.createRadialGradient(px(c),px(r),0,px(c),px(r),ppc*.75); g.addColorStop(0,'rgba(20,60,95,.6)'); g.addColorStop(1,'rgba(20,60,95,0)'); x.fillStyle=g; x.fillRect(px(c)-ppc,px(r)-ppc,2*ppc,2*ppc); } }
  else for(const [c,r] of rocks){ const g=x.createRadialGradient(px(c),px(r),0,px(c),px(r),ppc*.7); g.addColorStop(0,'rgba(0,0,0,.34)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(px(c)-ppc,px(r)-ppc,2*ppc,2*ppc); }
  /* Bonuszonen und Tore */
  for(const [c,r,k] of m.bonus||[]){ const col=k==='dmg'?'255,120,100':'110,235,170', g=x.createRadialGradient(px(c),px(r),0,px(c),px(r),ppc*.56); g.addColorStop(0,`rgba(${col},.5)`); g.addColorStop(.8,`rgba(${col},.22)`); g.addColorStop(1,`rgba(${col},0)`); x.fillStyle=g; x.fillRect(px(c)-ppc,px(r)-ppc,2*ppc,2*ppc); }
  const pad=(c,r,col)=>{ const g=x.createRadialGradient(px(c),px(r),0,px(c),px(r),ppc*.62); g.addColorStop(0,col); g.addColorStop(.75,col); g.addColorStop(1,'rgba(0,0,0,0)'); x.globalAlpha=.55; x.fillStyle=g; x.fillRect(px(c)-ppc,px(r)-ppc,2*ppc,2*ppc); x.globalAlpha=1; };
  for(const s of SPAWNS) pad(s.c,s.r,'#5a211a'); pad(GOAL.c,GOAL.r,'#1f3f66');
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
    lamp:M(0x3a3d38,{metalness:.5,roughness:.5}), glow:M(0xffe9a8,{emissive:0xffd070,emissiveIntensity:1.2}) }); }
function prop(kind,rnd,small){                    // ein Element der Landschaft; gibt eine Gruppe zurück
  terMat(); const g=new THREE.Group(), add=(geo,mat,x,y,z,cast)=>{ const m=mesh(geo,mat,x,y,z); if(cast===false||small) m.castShadow=false; g.add(m); return m; }, ico=(r)=>new THREE.IcosahedronGeometry(r,0), dod=r=>new THREE.DodecahedronGeometry(r,0);
  if(kind==='pine'||kind==='snowpine'){ const h=.9+rnd()*.5, P=rnd()<.5?TM.pine:TM.pine2; add(cyl(.07,.1,.5,6),TM.trunk,0,.25,0); for(let i=0;i<3;i++){ add(cone(.46-i*.11,.62,7),P,0,.6+i*.36*h,0); if(kind==='snowpine') add(cone(.3-i*.07,.3,7),TM.snow,0,.82+i*.36*h,0,false); } g.userData.sway=1; }
  else if(kind==='leaf'){ add(cyl(.07,.11,.7,6),TM.trunk,0,.35,0); const L=rnd()<.5?TM.leaf:TM.leaf2; add(ico(.46),L,0,.98,0).scale.y=.85; add(ico(.32),L,.28,.82,.1); add(ico(.3),L,-.24,.86,-.14); add(ico(.26),L,.02,1.28,.05); g.userData.sway=1; }
  else if(kind==='tree'){ return prop(rnd()<.6?'pine':'leaf',rnd,small); }
  else if(kind==='bush'){ add(ico(.26),TM.bush,0,.18,0).scale.y=.8; add(ico(.2),TM.bush,.22,.14,.08); add(ico(.17),TM.leaf,-.18,.12,-.1); }
  else if(kind==='stump'){ add(cyl(.15,.19,.24,7),TM.trunk,0,.12,0); add(cyl(.13,.13,.02,7),TM.hay,0,.245,0,false); }
  else if(kind==='rock'||kind==='rocksnow'){ const a=add(dod(.34+rnd()*.14),TM.rock,0,.2,0); a.rotation.set(rnd()*3,rnd()*3,rnd()*3); a.scale.y=.75+rnd()*.5; const b=add(dod(.18+rnd()*.08),TM.rock2,.3,.1,-.18); b.rotation.set(rnd()*3,rnd()*3,0); if(rnd()<.6) add(dod(.12),TM.rock,-.3,.07,.2);
    if(kind==='rocksnow'){ const s=add(dod(.3),TM.snow,0,.38,0,false); s.scale.y=.35; } }
  else if(kind==='mesa'){ let y=0; for(let i=0;i<3;i++){ const r=.44-i*.1+rnd()*.05, h=.16+rnd()*.12; const s=add(cyl(r*.92,r,h,7),i%2?TM.sandst2:TM.sandst,(rnd()-.5)*.06,y+h/2,(rnd()-.5)*.06); s.rotation.y=rnd()*3; y+=h; } add(dod(.13),TM.sandst,.36,.08,.22); }
  else if(kind==='ice'){ for(let i=0;i<4;i++){ const s=add(new THREE.OctahedronGeometry(.2+rnd()*.14,0),TM.ice,(rnd()-.5)*.4,.24+rnd()*.1,(rnd()-.5)*.4); s.scale.y=1.5+rnd()*.9; s.rotation.set((rnd()-.5)*.5,rnd()*3,(rnd()-.5)*.5); } const sn=add(dod(.4),TM.snow,0,.02,0,false); sn.scale.y=.25; }
  else if(kind==='cactus'){ add(cyl(.09,.1,.7,7),TM.cactus,0,.35,0); add(ball(.09),TM.cactus,0,.7,0); for(const sx of [-1,1]){ if(rnd()<.25) continue; const y=.28+rnd()*.2; const a=add(cyl(.05,.05,.2,6),TM.cactus,sx*.17,y,0); a.rotation.z=H; add(cyl(.05,.055,.24,6),TM.cactus,sx*.26,y+.11,0); add(ball(.05),TM.cactus,sx*.26,y+.23,0); } }
  else if(kind==='palm'){ let px=0, py=0; for(let i=0;i<4;i++){ const s=add(cyl(.055,.07,.34,6),TM.trunk,px,py+.17,0); s.rotation.z=-.12*i; px+=.05*i; py+=.32; } for(let i=0;i<6;i++){ const l=add(cone(.1,.62,4),TM.palm,px,py+.02,0,false); l.rotation.set(0,i*1.05,1.95); l.position.x+=Math.cos(-i*1.05)*.26; l.position.z+=Math.sin(-i*1.05)*.26; l.scale.z=.35; } g.userData.sway=1; }
  else if(kind==='dead'){ add(cyl(.05,.09,.8,5),TM.dead,0,.4,0); for(let i=0;i<3;i++){ const b=add(cyl(.02,.035,.4,4),TM.dead,(i-1)*.12,.62+i*.08,(i%2-.5)*.1); b.rotation.set((i%2-.5)*.6,0,(i-1)*-.9); } }
  else if(kind==='ruin'){ const w=.5+rnd()*.3; for(let i=0;i<4;i++){ const h=.25+rnd()*.7; add(box(w/4+.01,h,.16),i%2?TM.conc:TM.conc2,-w/2+w/8+i*w/4,h/2,0); } const sd=add(box(.16,.3+rnd()*.3,.4),TM.brick,-w/2,.2,.2); add(box(.2,.08,.26),TM.conc2,.1,.04,.28,false).rotation.y=.4; add(box(.12,.1,.12),TM.brick,-.05,.05,-.25,false); }
  else if(kind==='rubble'){ for(let i=0;i<4;i++){ const b=add(box(.1+rnd()*.12,.06+rnd()*.08,.1+rnd()*.1),i%2?TM.conc:TM.brick,(rnd()-.5)*.36,.04,(rnd()-.5)*.36,false); b.rotation.set(rnd()*.5,rnd()*3,rnd()*.5); } }
  else if(kind==='wreck'){ add(box(.9,.26,.44),TM.rust,0,.25,0); add(box(.44,.2,.4),TM.dark,-.08,.47,0); for(const sx of [-1,1]) for(const sz of [-1,1]) add(cyl(.11,.11,.07,8),TM.dark,sx*.28,.11,sz*.24).rotation.x=H; g.userData.smoke=1; }
  else if(kind==='lamp'){ add(cyl(.025,.035,1.3,6),TM.lamp,0,.65,0); const a=add(box(.3,.03,.03),TM.lamp,.14,1.29,0); add(box(.1,.035,.06),TM.glow,.26,1.27,0,false); g.rotation.z=(rnd()-.5)*.25; }
  else if(kind==='hay'){ const b=add(cyl(.24,.24,.36,10),TM.hay,0,.24,0); b.rotation.z=H; }
  else if(kind==='reed'){ for(let i=0;i<5;i++){ const x=(rnd()-.5)*.26, z=(rnd()-.5)*.26, h=.3+rnd()*.25; add(cyl(.008,.012,h,4),TM.reed,x,h/2,z,false); if(i%2) add(cyl(.02,.02,.09,5),TM.reedT,x,h,z,false); } g.userData.sway=2; }
  else if(kind==='tuft'||kind==='dry'||kind==='fern'){ const Mt=kind==='dry'?TM.dry:kind==='fern'?TM.fern:TM.leaf; for(let i=0;i<4;i++){ const b=add(cone(.03,.12+rnd()*.1,4),Mt,(rnd()-.5)*.14,.07,(rnd()-.5)*.14,false); b.rotation.set((rnd()-.5)*.6,0,(rnd()-.5)*.6); } }
  else if(kind==='flower'){ const Fm=[TM.flowA,TM.flowB,TM.flowC][(rnd()*3)|0]; for(let i=0;i<3;i++){ const x=(rnd()-.5)*.2, z=(rnd()-.5)*.2; add(cyl(.006,.006,.1,4),TM.fern,x,.05,z,false); add(ico(.028),Fm,x,.11,z,false); } }
  else if(kind==='pebble'){ for(let i=0;i<3;i++){ const b=add(dod(.035+rnd()*.035),i%2?TM.rock:TM.rock2,(rnd()-.5)*.22,.025,(rnd()-.5)*.22,false); b.scale.y=.6; } }
  else if(kind==='mush'){ for(let i=0;i<2;i++){ const x=(rnd()-.5)*.14; add(cyl(.012,.015,.06,5),TM.flowB,x,.03,0,false); add(cone(.04,.04,6),TM.mush,x,.075,0,false); } }
  else if(kind==='moss'){ const b=add(ico(.12),TM.moss,0,.01,0,false); b.scale.y=.18; }
  else if(kind==='bone'){ const b=add(cyl(.012,.012,.2,4),TM.bone,0,.02,0,false); b.rotation.set(H,rnd()*3,0); add(ico(.022),TM.bone,.1,.02,0,false); }
  else if(kind==='snowm'){ const b=add(ico(.16+rnd()*.12),TM.snow,0,.0,0,false); b.scale.y=.3; }
  return g;
}
const WATER_MAT = new THREE.MeshStandardMaterial({color:0x4f9ec4,roughness:.12,metalness:.35,transparent:true,opacity:.38,emissive:0x2a6a8a,emissiveIntensity:.25,depthWrite:false});
const WATER_J = new THREE.MeshStandardMaterial({color:0x4f9ec4,roughness:.12,metalness:.35,transparent:true,opacity:.22,emissive:0x2a6a8a,emissiveIntensity:.25,depthWrite:false});      // Seefelder überlappen, darum schwächer
const RIPPLE_MAT = new THREE.MeshBasicMaterial({color:0xdff3ff,transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide});
function obstacle(kind,p,rnd,joined){             // was auf einem gesperrten Feld steht
  if(kind==='water'){ const g=new THREE.Group(); g.position.set(p.x,0,p.z); const w=new THREE.Mesh(new THREE.CircleGeometry(joined?.5:.69,22),joined?WATER_J:WATER_MAT); w.rotation.x=-H; w.position.y=.006; g.add(w);
    const rp=new THREE.Mesh(new THREE.RingGeometry(.16,.19,20),RIPPLE_MAT.clone()); rp.userData.own=true; rp.rotation.x=-H; rp.position.set((rnd()-.5)*.4,.01,(rnd()-.5)*.4); g.add(rp); TER.water.push({w,rp,ph:rnd()*6});
    if(rnd()<.6){ terMat(); const l=mesh(cyl(.09,.09,.012,8),TM.lily,(rnd()-.5)*.6,.014,(rnd()-.5)*.6); l.castShadow=false; g.add(l); if(rnd()<.5){ const f=mesh(new THREE.IcosahedronGeometry(.03,0),TM.flowC,l.position.x,.035,l.position.z); f.castShadow=false; g.add(f); } }
    if(rnd()<.45){ const r=prop('reed',rnd); r.position.set((rnd()<.5?-1:1)*.42,0,(rnd()-.5)*.6); g.add(r); TER.sway.push({o:r,ph:rnd()*6,k:2}); }
    return g; }
  const g=prop(kind==='tree'?(rnd()<.65?'pine':'leaf'):kind,rnd); g.position.set(p.x+(rnd()-.5)*.08,0,p.z+(rnd()-.5)*.08); g.rotation.y=rnd()*TAU; g.scale.setScalar(kind==='tree'?.95+rnd()*.25:1.05+rnd()*.2);
  if(g.userData.sway) TER.sway.push({o:g,ph:rnd()*6,k:1}); return g;
}

/* ---------- Karte aufbauen ---------- */
function buildTerrain(m,group){
  const T=themeOf(m), P=TER.pad, rnd=rnd32(seedOf(m.id)*3+1); TER.sway=[]; TER.water=[]; TER.smoke=[]; TER.theme=T;
  scene.background.setHex(T.bg); scene.fog.color.setHex(T.bg);
  /* Boden */
  if(!TER.ground){ TER.ground=new THREE.Mesh(new THREE.PlaneGeometry(COLS+2*P,ROWS+2*P),new THREE.MeshStandardMaterial({roughness:1,metalness:0})); TER.ground.rotation.x=-H; TER.ground.position.y=0; TER.ground.receiveShadow=true; scene.add(TER.ground);
    TER.far=new THREE.Mesh(new THREE.CircleGeometry(120,48),new THREE.MeshStandardMaterial({roughness:1})); TER.far.rotation.x=-H; TER.far.position.y=-.02; TER.far.receiveShadow=true; scene.add(TER.far); }
  if(TER.ground.material.map) TER.ground.material.map.dispose(); TER.ground.material.map=paintGround(m,T); TER.ground.material.needsUpdate=true; TER.far.material.color.setHex(T.env);
  /* Hindernisse auf gesperrten Feldern */
  for(let i=0;i<N;i++) if(rock[i]){ const c=i%COLS, r=(i/COLS)|0, jn=(c>0&&rock[i-1])||(c<COLS-1&&rock[i+1])||(r>0&&rock[i-COLS])||(r<ROWS-1&&rock[i+COLS]); group.add(obstacle(T.obs,cellPos(c,r),rnd,jn)); }
  /* Kleinkram auf dem Feld: flach und nur Zierde, Türme dürfen darauf stehen */
  const nDeco=HI?150:50; for(let i=0;i<nDeco;i++){ const c=rnd()*(COLS-1), r=rnd()*(ROWS-1), j=idx(Math.round(c),Math.round(r)); if(walk[j]&&m.mode==='track' || rock[j] || isPortal(Math.round(c),Math.round(r))) continue;
    const o=prop(T.deco[(rnd()*T.deco.length)|0],rnd,true), p=cellPos(c,r); o.position.set(p.x,0,p.z); o.rotation.y=rnd()*TAU; if(o.userData.sway) TER.sway.push({o,ph:rnd()*6,k:2}); group.add(o); }
  /* Umgebung rund ums Feld */
  disposeGroup(TER.env); while(TER.env.children.length) TER.env.remove(TER.env.children[0]);
  const hw=COLS/2+.9, hd=ROWS/2+.9, nOut=HI?190:70, road=(x,z)=>{ for(let i=0;i<ENTRIES.length;i++){ const e=ENTRIES[i], d=EDIRS[i]; if(d[0]?(Math.abs(z-e.z)<1.3 && (x-e.x)*d[0]>-1):(Math.abs(x-e.x)<1.3 && (z-e.z)*d[1]>-1)) return true; } return false; };
  for(let i=0;i<nOut;i++){ const a=rnd()*TAU, rr=6.5+Math.pow(rnd(),1.6)*30, x=Math.cos(a)*rr*1.3, z=Math.sin(a)*rr; if((Math.abs(x)<hw&&Math.abs(z)<hd) || road(x,z)) continue;
    const kind=T.out[(rnd()*T.out.length)|0], o=prop(kind,rnd); o.position.set(x,0,z); o.rotation.y=rnd()*TAU; o.scale.setScalar((.9+rnd()*.9)*(kind==='mesa'||kind==='ruin'?1.5:1.15));
    if(o.userData.sway && TER.sway.length<(HI?70:20)) TER.sway.push({o,ph:rnd()*6,k:1});
    if(o.userData.smoke && TER.smoke.length<3){ const puffs=[]; for(let k=0;k<4;k++){ const s=new THREE.Mesh(new THREE.IcosahedronGeometry(.16,0),new THREE.MeshBasicMaterial({color:0x2a2a2a,transparent:true,opacity:.4,depthWrite:false})); s.userData.own=true; o.add(s); puffs.push(s); } TER.smoke.push({puffs,ph:rnd()*4}); }
    TER.env.add(o); }
  if(T.obs==='water'||MAP_THEME_OF[m.id]==='wiese'){ const lk=new THREE.Mesh(new THREE.CircleGeometry(5.5,36),WATER_MAT); lk.rotation.x=-H; lk.scale.set(1.5,.8,1); lk.position.set(-3,.004,-(ROWS/2+8.5)); TER.env.add(lk);      // See im Hintergrund
    const sh=new THREE.Mesh(new THREE.CircleGeometry(6,36),new THREE.MeshStandardMaterial({color:0xb9a676,roughness:1})); sh.userData.own=true; sh.rotation.x=-H; sh.scale.set(1.5,.8,1); sh.position.set(-3,-.004,-(ROWS/2+8.5)); TER.env.add(sh); }
  /* Vögel */
  if(!TER.birds.length){ const bm=new THREE.MeshBasicMaterial({color:0x1c1c1c,side:THREE.DoubleSide}); for(let i=0;i<5;i++){ const b=new THREE.Group(), tri=()=>{ const s=new THREE.Shape(); s.moveTo(0,0); s.lineTo(.22,.05); s.lineTo(.2,-.05); return new THREE.Mesh(new THREE.ShapeGeometry(s),bm); };
      const L=tri(), R=tri(); R.scale.x=-1; L.rotation.x=R.rotation.x=-H; b.add(L,R); b.userData={L,R,ph:i*1.3,r:7+i*1.6,h:5.5+i*.5,sp:.16+i*.02}; scene.add(b); TER.birds.push(b); } }
}
/* Punkte im Labyrinth: zeigen beim Bauen, wo Türme einrasten – sonst unsichtbar */
function gridDots(show){
  if(!TER.dots){ const geo=new THREE.CircleGeometry(.05,8); geo.rotateX(-H); TER.dots=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.3,depthWrite:false}),N); TER.dots.frustumCulled=false; scene.add(TER.dots); }
  const on=!!show && !!MAP && MAP.mode==='maze'; TER.dots.visible=on; if(!on) return;
  const mx=new THREE.Matrix4(); let n=0; for(let i=0;i<N;i++){ if(rock[i] || grid[i] || isPortal(i%COLS,(i/COLS)|0)) continue; const p=cellPos(i%COLS,(i/COLS)|0); mx.makeTranslation(p.x,.013,p.z); TER.dots.setMatrixAt(n++,mx); }
  TER.dots.count=n; TER.dots.instanceMatrix.needsUpdate=true;
}
function terrainTick(t){
  for(const s of TER.sway){ const a=Math.sin(t*1.25+s.ph)*.028*s.k; s.o.rotation.z=a; s.o.rotation.x=Math.cos(t*.9+s.ph)*.018*s.k; }
  for(const w of TER.water){ const u=(t*.45+w.ph)%1; w.rp.scale.setScalar(.6+u*2.2); w.rp.material.opacity=.4*(1-u); }
  WATER_J.emissiveIntensity=WATER_MAT.emissiveIntensity=.22+.1*Math.sin(t*1.7);
  for(const b of TER.birds){ const u=b.userData, a=t*u.sp+u.ph; b.position.set(Math.cos(a)*u.r*1.3,u.h+Math.sin(a*2.3)*.4,Math.sin(a)*u.r); b.rotation.y=-a; const f=Math.sin(t*7+u.ph)*.6; u.L.rotation.z=f; u.R.rotation.z=-f; }
  for(const s of TER.smoke) s.puffs.forEach((p,i)=>{ const u=((t*.25+s.ph+i/s.puffs.length)%1); p.position.set(.1*Math.sin(u*5+i),.55+u*1.6,0); p.scale.setScalar(.6+u*1.6); p.material.opacity=.42*(1-u); });
}
