/* =====================================================================
   RENDERER / SZENE
   ===================================================================== */
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const canvas = renderer.domElement;
const scene = new THREE.Scene(); scene.background = new THREE.Color(THEME.background);
const camera = new THREE.PerspectiveCamera(38,1,.1,300);
scene.fog = new THREE.Fog(THEME.background,40,110);
scene.add(new THREE.HemisphereLight(THEME.hemiSky,THEME.hemiGround,.62));
{ const fill = new THREE.DirectionalLight(0x9fc0ff,.22); fill.position.set(-6,5,-8); scene.add(fill); }
const sun = new THREE.DirectionalLight(THEME.sun,1); sun.position.set(6,12,5); sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.radius = 3; Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:40}); sun.shadow.bias=-.0015;
scene.add(sun);

const idx = (c,r) => r*COLS+c;
const cellPos = (c,r) => new THREE.Vector3(c-(COLS-1)/2,0,r-(ROWS-1)/2);
const inside = (c,r) => c>=0 && r>=0 && c<COLS && r<ROWS;
const same = (a,b) => !!a&&!!b&&a.c===b.c&&a.r===b.r;

/* Boden, Hindernisse und Umgebung baut js/terrain.js je Karte (buildTerrain) */
const mapGroup = new THREE.Group(); scene.add(mapGroup);

const entryName = i => { const d=EDIRS[i]||[0,0]; return d[0]<0?'links':d[0]>0?'rechts':d[1]<0?'oben':'unten'; };
function label(text,color){
  const cv=document.createElement('canvas'); cv.width=256; cv.height=96; const x=cv.getContext('2d');
  x.font='800 56px Rubik, system-ui, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
  x.lineWidth=12; x.strokeStyle='#0b0f16'; x.strokeText(text,128,50); x.fillStyle=hex(color); x.fillText(text,128,50);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),depthTest:false,transparent:true}));
  sp.scale.set(1.5,.56,1); sp.renderOrder=5; sp.userData.own=true; return sp;
}

/* ---------- Karte laden ---------- */
let MAP = null, walk = new Uint8Array(N), rock = new Uint8Array(N), water = new Uint8Array(N), bonus = {}, SPAWNS = [], GOAL = {c:0,r:0}, ENTRIES = [];
let portalRings = [], spawnArrows = [], EDIRS = [];
function loadMap(m){
  MAP = m; walk.fill(0); rock.fill(0); bonus = {};
  water.fill(0); for(const [c,r] of m.rocks||[]) rock[idx(c,r)] = 1;
  { const R=m.rocks||[], wet=themeOf(m).obs==='water'; if(m.wet) for(const [c,r] of m.wet) water[idx(c,r)]=1; else R.forEach(([c,r],k)=>{ if(wet || k===0 || (R.length>2 && k===R.length-1)) water[idx(c,r)]=1; }); }      // jede Karte hat Wasser: auf Seekarten alle Hindernisse, sonst ein bis zwei Teiche
  if(m.mode==='maze'){
    for(let i=0;i<N;i++) walk[i] = rock[i]?0:1;
    SPAWNS = m.spawns.map(([c,r])=>({c,r})); GOAL = {c:m.goal[0],r:m.goal[1]};
  } else {
    for(const way of m.ways) for(let k=0;k<way.length-1;k++){ let [c,r]=way[k]; const [c2,r2]=way[k+1];
      for(;;){ walk[idx(c,r)]=1; if(c===c2&&r===r2) break; c+=Math.sign(c2-c); r+=Math.sign(r2-r); } }
    SPAWNS = m.ways.map(w=>({c:w[0][0],r:w[0][1]})); const g=m.ways[0][m.ways[0].length-1]; GOAL = {c:g[0],r:g[1]};
  }
  for(const [c,r,k] of m.bonus||[]) bonus[idx(c,r)] = k;
  EDIRS = SPAWNS.map(s=> s.c===0?[-1,0] : s.c===COLS-1?[1,0] : s.r===0?[0,-1] : s.r===ROWS-1?[0,1] : [-1,0]);      // aus welcher Richtung der Eingang kommt
  ENTRIES = SPAWNS.map((s,i)=>{ const p=cellPos(s.c,s.r); p.x+=EDIRS[i][0]; p.z+=EDIRS[i][1]; return p; });
  setBounds(EDIRS.some(d=>d[0]<0),EDIRS.some(d=>d[1]<0),EDIRS.some(d=>d[1]>0));
  disposeGroup(mapGroup); while(mapGroup.children.length) mapGroup.remove(mapGroup.children[0]);
  portalRings = []; spawnArrows = [];
  /* Statt leuchtender Portale: ein zerschossener Kontrollposten am Eingang und ein Kommandobunker am Ziel, jeweils mit wehender Fahne */
  TER.flags=[];
  const Co=M(0x7a7d74,{tex:'concrete'}), Co2=M(0x5f625a,{tex:'concrete'}), Sand=M(0xb59a66,{roughness:1}), Dk=M(0x1c1f1a,{roughness:.9}), St=M(THEME.steel,{metalness:.5,roughness:.5});
  const flag=(g,x,y,z,color,ry)=>{ g.add(mesh(cyl(.016,.02,y,6),St,x,y/2,z)); g.add(mesh(ball(.03),St,x,y+.01,z)); const geo=new THREE.PlaneGeometry(.42,.26,6,2), f=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.25,side:THREE.DoubleSide,roughness:.8,metalness:0})); f.userData.own=true; f.castShadow=true; f.position.set(x,y-.15,z); f.rotation.y=ry||0;
    const p=geo.attributes.position, base=Float32Array.from(p.array); for(let k=0;k<p.count;k++) base[k*3]+=.21; g.add(f); TER.flags.push({geo,p,base,ph:TER.flags.length*1.7}); };
  const tag=(g,text,color,y)=>{ const l=label(text,color); l.position.y=y; l.scale.multiplyScalar(.8); g.add(l); return l; }; TER.tags=[];
  terMat(); const TH=MAP_THEME_OF[m.id]||'wiese'; let esd=seedOf(m.id)*7+3; const ernd=()=>(esd=(esd*16807)%2147483647)/2147483647;
  SPAWNS.forEach((s,i)=>{ const e=ENTRIES[i], d=EDIRS[i], g=new THREE.Group(), Rd=M(0xb3261c,{roughness:.7}), Wh=M(0xe8e4d4,{roughness:.7}), Bl=M(0x2f6f9a,{roughness:.7}), Hu=M(0x6f7264,{tex:'wood'}), Sn=M(0xe6edf3,{roughness:1,flatShading:false}), Rs=M(0x6a4a36,{roughness:.9,metalness:.3});
    g.position.set(e.x,0,e.z); g.rotation.y=Math.atan2(-d[0],-d[1]); g.scale.setScalar(1.3); mapGroup.add(g);                                                              // lokale Achse +z zeigt ins Feld, x quer zur Strasse
    const P=(k,x,z,ry,sc)=>{ const o=prop(k,ernd); o.position.set(x,0,z); o.rotation.y=ry||0; o.scale.setScalar(sc||1); g.add(o); return o; }, A=q=>{ g.add(q); return q; };
    const posts=(a,b,cap)=>{ for(const sd of [-1,1]){ A(mesh(box(.16,.8,.16),Co2,sd*.62,.4,0)); for(let k=0;k<3;k++) A(mesh(box(.17,.1,.17),k%2?a:b,sd*.62,.3+k*.2,0)); A(mesh(box(.22,.06,.22),cap||Dk,sd*.62,.83,0)); } };
    const boom=(a,b)=>{ const arm=new THREE.Group(); arm.position.set(-.62,.62,0); arm.rotation.z=1.05; for(let k=0;k<5;k++) arm.add(mesh(box(.2,.07,.07),k%2?a:b,.12+k*.2,0,.1)); g.add(arm); const br=mesh(box(.46,.07,.07),b,.25,.05,.4); br.rotation.set(0,.5,.12); g.add(br); const b2=mesh(box(.3,.07,.07),a,-.1,.05,.62); b2.rotation.y=-.7; g.add(b2); };
    const hut=(wall,roof,base)=>{ const h=new THREE.Group(); h.position.set(1.3,0,-.1); h.rotation.y=.2; h.add(mesh(box(.56,.62,.56),wall,0,.31,0)); if(base) for(let k=0;k<4;k++) h.add(mesh(box(.57,.09,.57),k%2?base[0]:base[1],0,.06+k*.09,0)); const rf=mesh(box(.74,.06,.74),roof,.05,.68,0); rf.rotation.z=-.2; h.add(rf); h.add(mesh(box(.24,.2,.02),M(0x0e0f0d),0,.45,.285)); h.add(mesh(box(.02,.34,.2),M(0x0e0f0d),-.285,.2,0)); g.add(h); return h; };
    const traps=()=>{ for(const [hx,hz] of [[-1.25,.35],[-1.7,-.2],[1.95,.5]]){ const hg=new THREE.Group(); hg.position.set(hx,.16,hz); for(let k=0;k<3;k++){ const b=mesh(box(.05,.5,.05),Rs,0,0,0); b.rotation.set(k===0?.9:k===1?-.9:0,k*1.05,k===2?.9:0); hg.add(b); } g.add(hg); } };
    const bags=(mt,n)=>{ for(let k=0;k<(n||6);k++){ const sb=mesh(ball(.11),mt,-1.0-(k%3)*.2,.07+((k/3)|0)*.11,.75+(k%2)*.05); sb.scale.set(1.3,.6,.85); g.add(sb); } };
    let fx=.62, fy=1.45;
    if(TH==='japan'){ const tr=P('torii',0,0,0,2.3); P('lantern',-1.25,.5,0,1.5); P('lantern',1.25,.5,0,1.5); P('bamboo',-1.6,-.4,0,1); P('bamboo',1.7,-.2,0,.9); fx=1.05; fy=1.7; }                                    // Japan: rotes Torii, Steinlaternen, Bambus
    else if(TH==='wald'){ for(const sd of [-1,1]){ A(mesh(cyl(.09,.11,.9,7),TM.trunk,sd*.62,.45,0)); A(mesh(cyl(.1,.1,.03,7),TM.hay,sd*.62,.91,0)); } { const lg=A(mesh(cyl(.08,.09,1.3,7),TM.trunk,-.2,.62,.02,H)); lg.rotation.set(0,0,H-.5); lg.position.set(-.3,.75,0); } { const l2=A(mesh(cyl(.07,.08,.9,7),TM.trunk,.5,.08,.55,H)); l2.rotation.y=.5; }
      P('logs',1.35,.1,.4,1); P('stump',-1.2,.45,0,1); P('tent',1.7,-.7,.6,.9); fy=1.5; }                                                                                                            // Wald: Baumstamm-Sperre
    else if(TH==='herbst'){ posts(TM.wood,TM.wood2,TM.wood2); boom(TM.wood,TM.wood2); hut(Hu,M(0x8a3a2a,{roughness:.8})); P('hay',-1.2,.5,.3,.9); P('hay',-1.55,.0,1,.9); P('pumpkin',-1.0,.9,0,1.4); P('pumpkin',1.0,.75,0,1.4); }      // Herbst: Holzgatter, Heuballen, Kürbisse
    else if(TH==='wueste'){ const Sd=M(0xc9a56a,{roughness:.9}); posts(Sd,Dk); boom(Sd,Dk); P('tent',1.45,-.15,H,1.05); P('barrel',-1.25,.2,0,1.1); P('barrel',1.2,.8,1,1); bags(Sand,9); P('barbed',-1.7,.9,.3,.8); }                    // Wüste: Sonnensegel, Fässer, Sandsackwall
    else if(TH==='winter'){ posts(Wh,Rd,Sn); boom(Wh,Rd); const h=hut(Hu,M(0x8a3a2a,{roughness:.8}),[Wh,Rd]); { const sr=mesh(box(.76,.07,.76),Sn,.05,.74,0); sr.rotation.z=-.2; h.add(sr); } for(const sd of [-1,1]){ const c=A(mesh(ball(.13),Sn,sd*.62,.88,0)); c.scale.y=.55; } bags(Sn,9); traps(); }      // Winter: Schnee auf Pfosten und Dach, Schneewall
    else if(TH==='see'){ posts(Wh,Bl); boom(Wh,Bl); hut(Wh,Bl,[Wh,Bl]); for(const [bx,bz] of [[-1.15,.3],[-1.5,.8],[1.1,.85]]){ A(mesh(ball(.12),M(0xe07a2e,{roughness:.6}),bx,.11,bz)); A(mesh(cyl(.125,.125,.04,10),Wh,bx,.12,bz)); A(mesh(cyl(.012,.012,.2,5),Dk,bx,.28,bz)); }
      for(let k=0;k<4;k++) A(mesh(cyl(.035,.045,.5,6),TM.wood2,-1.9+k*.02,.25,-.5+k*.35)); }                                                                                                          // See: Hafenschranke in Weiss-Blau, Bojen, Poller
    else if(TH==='ruine'){ for(const [bx,bz,ry] of [[-.75,.1,.2],[.8,-.05,-.35],[.25,.75,1.1]]){ const jb=A(mesh(box(.6,.3,.2),TM.conc,bx,.15,bz)); jb.rotation.y=ry; const jt=A(mesh(box(.6,.1,.12),TM.conc2,bx,.34,bz)); jt.rotation.y=ry; }
      P('barbed',-1.5,.3,.4,.9); P('barbed',1.6,.6,-.3,.9); P('wreck',1.6,-.6,.7,.8); P('rubble',-1.1,.9,0,1); fx=.9; fy=1.5; }                                                                             // Ruine: umgestossene Betonsperren, Stacheldraht, Autowrack
    else if(TH==='fels'){ P('crag',-1.15,0,.4,.95); P('crag',1.15,.05,2,.85); for(const sd of [-1,1]) A(mesh(cyl(.05,.06,.6,6),Rs,sd*.64,.3,.3)); { const ch=A(mesh(box(1.28,.035,.035),Rs,0,.5,.3)); ch.rotation.z=.05; } P('rock',-1.7,.8,1,.7); fx=.64; fy=1.5; }                          // Fels: Felspfeiler, Eisenkette
    else if(TH==='sumpf'){ for(const sd of [-1,1]){ const p=A(mesh(cyl(.06,.08,1.0,6),TM.wood2,sd*.62,.5,0)); p.rotation.z=sd*.08; A(mesh(box(.12,.12,.12),TM.glow,sd*.66,1.05,0)); A(mesh(cone(.12,.08,4),TM.wood2,sd*.66,1.15,0)); for(let k=0;k<5;k++) A(mesh(box(.5,.03,.11),k%2?TM.wood:TM.wood2,sd*.95,.03,-.3+k*.16)); }
      boom(TM.wood,TM.wood2); P('reed',-1.3,.6,0,1.3); P('reed',1.4,.3,0,1.3); P('dead',-1.7,-.3,1,.8); P('stump',1.6,.9,0,1); fy=1.6; }                                                              // Sumpf: schiefe Pfähle mit Laternen, Bohlensteg
    else { posts(Wh,Rd); boom(Wh,Rd); hut(Hu,M(0x8a3a2a,{roughness:.8}),[Wh,Rd]); traps(); bags(Sand,6); P('hay',-1.9,.9,.4,.8); }                                                                        // Wiese: Militärposten
    flag(g,fx,fy,0,THEME.spawn,H); flag(g,-fx,fy,0,THEME.spawn,H); TER.tags.push(tag(g,THEME.spawnLabel,THEME.spawn,fy+.5)); });
  { const g=new THREE.Group(), gp=cellPos(GOAL.c,GOAL.r); let dx=1, dz=0; if(m.mode!=='maze'){ const w=m.ways[0], a=w[w.length-2], b=w[w.length-1]; dx=Math.sign(b[0]-a[0]); dz=Math.sign(b[1]-a[1]); }      // Bunker: Öffnung zeigt der Strasse entgegen
    g.position.set(gp.x+dx*.18,0,gp.z+dz*.18); g.rotation.y=Math.atan2(-dx,-dz); mapGroup.add(g);
    g.add(mesh(box(.86,.34,.5),Co,0,.17,-.18)); g.add(mesh(box(.96,.08,.62),Co2,0,.38,-.18)); for(const sx of [-1,1]) g.add(mesh(box(.18,.34,.36),Co,sx*.34,.17,.2)); g.add(mesh(box(.5,.3,.02),M(0x0e0f0d),0,.15,.075));      // Betonbunker mit dunkler Einfahrt
    g.add(mesh(box(.5,.05,.02),M(0x0e0f0d),0,.27,-.18+.251)); { const an=mesh(cyl(.008,.008,.6,5),St,-.36,.72,-.36); g.add(an); g.add(mesh(ball(.022),M(THEME.goal,{emissive:THEME.goal,emissiveIntensity:1}),-.36,1.03,-.36)); }
    for(let k=0;k<9;k++){ const an=-1.9+k*.48, sb=mesh(ball(.11),Sand,Math.sin(an)*.58,.07,-.18-Math.cos(an)*.5); sb.scale.set(1.3,.6,.85); sb.rotation.y=an; g.add(sb); if(k%2){ const s2=mesh(ball(.1),Sand,Math.sin(an+.2)*.57,.17,-.18-Math.cos(an+.2)*.49); s2.scale.set(1.25,.6,.8); s2.rotation.y=an; g.add(s2); } }
    flag(g,.36,1.35,-.36,THEME.goal,H); tag(g,THEME.goalLabel,THEME.goal,1.85);
    if(TH==='japan'){ const Rf=M(0x3a3d42,{roughness:.8}), Rd2=M(0xc23a2a,{roughness:.7}); const r1=mesh(cone(.8,.26,4),Rf,0,.55,-.18); r1.rotation.y=Math.PI/4; r1.scale.set(1.15,1,.85); g.add(r1); g.add(mesh(box(.5,.14,.36),Rd2,0,.72,-.18)); const r2=mesh(cone(.5,.2,4),Rf,0,.89,-.18); r2.rotation.y=Math.PI/4; r2.scale.set(1.15,1,.85); g.add(r2); for(const sx of [-1,1]){ const l=prop('lantern',ernd); l.position.set(sx*.75,0,.45); l.scale.setScalar(1.2); g.add(l); } }      // Japan: Pagodendach und Laternen
    else if(TH==='winter'){ const sn=mesh(box(.98,.07,.64),M(0xe6edf3,{roughness:1,flatShading:false}),0,.45,-.18); g.add(sn); }
    else if(TH==='wueste'){ const aw=mesh(box(1.1,.02,.5),TM.canvas2,0,.5,.32); aw.rotation.x=.25; g.add(aw); for(const sx of [-1,1]) g.add(mesh(cyl(.012,.012,.5,4),St,sx*.5,.25,.55)); }
    else if(TH==='see'){ const lb=mesh(new THREE.TorusGeometry(.09,.03,6,12),M(0xe07a2e,{roughness:.6}),.44,.22,.21); lb.rotation.y=H; g.add(lb); }
    else if(TH==='ruine'){ const ck=mesh(box(.012,.3,.02),M(0x0e0f0d),.3,.2,.072); ck.rotation.z=.5; g.add(ck); const rb=prop('rubble',ernd); rb.position.set(-.7,0,.4); g.add(rb); }
    else if(TH==='sumpf'||TH==='wald'||TH==='herbst'){ for(let k=0;k<4;k++){ const lg=mesh(cyl(.05,.05,.98,6),TM.trunk,0,.45+k*.0,-.18,H); lg.rotation.set(0,0,H); lg.position.set(0,.45,-.4+k*.15); g.add(lg); } } }      // Balkendecke auf dem Bunker
  buildTerrain(m,mapGroup);
  for(let i=0;i<N;i++){ const p=cellPos(i%COLS,(i/COLS)|0);
    if(bonus[i]){ const c=bonus[i]==='dmg'?0xff9d9d:0x9dffca, rg=new THREE.Mesh(new THREE.RingGeometry(.22,.3,bonus[i]==='dmg'?3:24),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.8,depthWrite:false}));
      rg.rotation.x=-H; rg.position.set(p.x,.012,p.z); rg.userData.own=true; mapGroup.add(rg); } }
}
const isPortal = (c,r) => (c===GOAL.c&&r===GOAL.r) || SPAWNS.some(s=>s.c===c&&s.r===r);

/* Laufrichtung: fliessende Pfeile entlang der aktuellen Gegnerwege */
const chev = new THREE.Shape(); chev.moveTo(0,.17); chev.lineTo(.15,-.1); chev.lineTo(0,-.02); chev.lineTo(-.15,-.1); chev.closePath();
const chevGeo = new THREE.ShapeGeometry(chev); chevGeo.rotateX(H);
const flowMat = new THREE.MeshBasicMaterial({color:THEME.pathArrow,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false});
const flow = new THREE.InstancedMesh(chevGeo, flowMat, N*2+8); flow.count = 0; flow.frustumCulled=false; scene.add(flow);
let paths = [];

function rangeRing(){
  const g=new THREE.Group();
  const fill=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.1,depthWrite:false}));
  const edge=new THREE.Mesh(new THREE.RingGeometry(.97,1,64),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7,depthWrite:false}));
  fill.rotation.x=edge.rotation.x=-H; g.add(fill,edge); g.position.y=.03; g.visible=false; scene.add(g);
  g.userData={fill,edge}; return g;
}
const ringSel = rangeRing(), ringGhost = rangeRing();
const cellMark = new THREE.Mesh(new THREE.CircleGeometry(.46,28),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,depthWrite:false}));
cellMark.rotation.x=-H; cellMark.position.y=.015; cellMark.visible=false; scene.add(cellMark);
const selFrame = new THREE.Mesh(new THREE.RingGeometry(.5,.58,36,1),new THREE.MeshBasicMaterial({color:THEME.select,transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide}));
selFrame.rotation.x=-H; selFrame.rotation.z=Math.PI/4; selFrame.position.y=.02; selFrame.visible=false; scene.add(selFrame);
const selArrow = new THREE.Mesh(cone(.17,.34,4),new THREE.MeshBasicMaterial({color:THEME.select}));
selArrow.rotation.x=Math.PI; selArrow.visible=false; scene.add(selArrow);
/* Marker-Pools: Räumpanzer-Warnung (rot) und Fusions-Kandidaten (grün) */
function pool(make){ const items=[]; return { show(list,fn){ while(items.length<list.length){ const o=make(); scene.add(o); items.push(o); }
  items.forEach((o,i)=>{ o.visible=i<list.length; if(o.visible) fn(o,list[i]); }); }, items }; }
const warnTex = (()=>{ const cv=document.createElement('canvas'); cv.width=cv.height=96; const x=cv.getContext('2d');
  x.fillStyle=hex(THEME.warn); x.beginPath(); x.moveTo(48,6); x.lineTo(92,86); x.lineTo(4,86); x.closePath(); x.fill(); x.lineWidth=6; x.strokeStyle='#fff'; x.lineJoin='round'; x.stroke();
  x.fillStyle='#fff'; x.font='800 54px system-ui,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('!',48,56); return new THREE.CanvasTexture(cv); })();
const warnPool = pool(()=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:warnTex,depthTest:false,transparent:true})); s.scale.set(.6,.6,1); s.renderOrder=6; return s; });
const fusePool = pool(()=>{ const m=new THREE.Mesh(cone(.2,.4,4),new THREE.MeshBasicMaterial({color:THEME.ok})); m.rotation.x=Math.PI; return m; });
