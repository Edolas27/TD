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

const board = mesh(box(COLS+.7,.5,ROWS+.7),M(THEME.board),0,-.46,0); board.castShadow=false; scene.add(board);
{ const F = M(THEME.frame,{roughness:.95}), W = COLS/2+.5, D = ROWS/2+.5;                      // Betonrahmen mit Eckpfosten
  for(const sz of [-1,1]){ const b=mesh(box(COLS+1.3,.34,.3),F,0,-.17,sz*D); b.castShadow=false; scene.add(b); }
  for(const sx of [-1,1]){ const b=mesh(box(.3,.34,ROWS+1.3),F,sx*W,-.17,0); b.castShadow=false; scene.add(b); }
  for(const sx of [-1,1]) for(const sz of [-1,1]){ scene.add(mesh(box(.42,.6,.42),F,sx*W,.05,sz*D)); scene.add(mesh(box(.2,.1,.2),M(0xffb300,{emissive:0xffb300,emissiveIntensity:.8}),sx*W,.4,sz*D)); } }
/* Kacheln mit abgeschrägten Kanten und leichter Höhenvariation */
const tileGeo = new THREE.CylinderGeometry(.6,.665,.2,4,1); tileGeo.rotateY(Math.PI/4);
const tiles = new THREE.InstancedMesh(tileGeo, new THREE.MeshStandardMaterial({color:0xffffff,roughness:.92,flatShading:true}), N);
tiles.receiveShadow = true;
const tileJit = new Float32Array(N);
{ const m=new THREE.Matrix4(); let sd=5; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){ const p=cellPos(c,r), j=rnd(); tileJit[idx(c,r)]=j; m.makeTranslation(p.x,-.1-j*.025,p.z); tiles.setMatrixAt(idx(c,r),m); } }
scene.add(tiles);
/* Umgebung rund ums Brett: Boden, Bäume, Felsen, Sandsäcke, Kisten, Panzersperren */
{ const env = new THREE.Group(); let sd = 11; const rnd = () => (sd=(sd*16807)%2147483647)/2147483647;
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(120,48),new THREE.MeshStandardMaterial({color:THEME.ground,roughness:1})); gnd.rotation.x=-H; gnd.position.y=-.72; gnd.receiveShadow=true; env.add(gnd);
  const hw = COLS/2+3.4, hd = ROWS/2+3.4, Tr = M(THEME.tree,{roughness:1}), Tk = M(THEME.trunk,{roughness:1}), Rk = M(THEME.rock,{roughness:.95}), Sa = M(THEME.sand,{roughness:1,tex:'fabric'}), Cr = M(THEME.crate,{roughness:.9,tex:'wood'}), St = M(0x3a3d38,{roughness:.8});
  for(let i=0;i<170;i++){ const a=rnd()*TAU, r=7+rnd()*30, x=Math.cos(a)*r*1.25, z=Math.sin(a)*r; if(Math.abs(x)<hw&&Math.abs(z)<hd) continue;
    const k=rnd(), o=new THREE.Group(), sc=.8+rnd()*.9; o.position.set(x,-.72,z); o.rotation.y=rnd()*TAU;
    if(k<.52){ o.add(mesh(cyl(.09,.13,.7,6),Tk,0,.35,0)); o.add(mesh(cone(.6,1.1,7),Tr,0,1.1,0)); o.add(mesh(cone(.45,.9,7),Tr,0,1.7,0)); o.add(mesh(cone(.28,.7,7),Tr,0,2.25,0)); }
    else if(k<.72){ const rk=mesh(new THREE.DodecahedronGeometry(.5,0),Rk,0,.25,0); rk.scale.y=.6+rnd()*.5; o.add(rk); o.add(mesh(new THREE.DodecahedronGeometry(.22,0),Rk,.5,.1,.2)); }
    else if(k<.86){ for(let j=0;j<5;j++) o.add(mesh(box(.5,.2,.28),Sa,(j%3-1)*.52+(j>2?.26:0),.1+(j>2?.2:0),0)); }
    else if(k<.94){ o.add(mesh(box(.6,.6,.6),Cr,0,.3,0)); o.add(mesh(box(.45,.45,.45),Cr,.6,.22,.15)); }
    else { for(let j=0;j<3;j++){ const b=mesh(box(.12,1.3,.12),St,0,.4,0); b.rotation.set(j===0?.9:0,j*1.05,j===0?0:.9); o.add(b); } }
    o.scale.setScalar(sc); env.add(o); }
  scene.add(env); }
const mapGroup = new THREE.Group(); scene.add(mapGroup);

function label(text,color){
  const cv=document.createElement('canvas'); cv.width=256; cv.height=96; const x=cv.getContext('2d');
  x.font='800 56px Rubik, system-ui, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
  x.lineWidth=12; x.strokeStyle='#0b0f16'; x.strokeText(text,128,50); x.fillStyle=hex(color); x.fillText(text,128,50);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),depthTest:false,transparent:true}));
  sp.scale.set(1.5,.56,1); sp.renderOrder=5; sp.userData.own=true; return sp;
}

/* ---------- Karte laden ---------- */
let MAP = null, walk = new Uint8Array(N), rock = new Uint8Array(N), bonus = {}, SPAWNS = [], GOAL = {c:0,r:0}, ENTRIES = [];
let portalRings = [], spawnArrows = [], EDIRS = [];
function loadMap(m){
  MAP = m; walk.fill(0); rock.fill(0); bonus = {};
  for(const [c,r] of m.rocks||[]) rock[idx(c,r)] = 1;
  if(m.mode==='maze'){
    for(let i=0;i<N;i++) walk[i] = rock[i]?0:1;
    SPAWNS = m.spawns.map(([c,r])=>({c,r})); GOAL = {c:m.goal[0],r:m.goal[1]};
  } else {
    for(const way of m.ways) for(let k=0;k<way.length-1;k++){ let [c,r]=way[k]; const [c2,r2]=way[k+1];
      for(;;){ walk[idx(c,r)]=1; if(c===c2&&r===r2) break; c+=Math.sign(c2-c); r+=Math.sign(r2-r); } }
    SPAWNS = m.ways.map(w=>({c:w[0][0],r:w[0][1]})); const g=m.ways[0][m.ways[0].length-1]; GOAL = {c:g[0],r:g[1]};
  }
  for(const [c,r,k] of m.bonus||[]) bonus[idx(c,r)] = k;
  EDIRS = SPAWNS.map(s=> s.c===0?[-1,0] : s.r===0?[0,-1] : s.r===ROWS-1?[0,1] : [-1,0]);      // aus welcher Richtung der Eingang kommt
  ENTRIES = SPAWNS.map((s,i)=>{ const p=cellPos(s.c,s.r); p.x+=EDIRS[i][0]; p.z+=EDIRS[i][1]; return p; });
  setBounds(EDIRS.some(d=>d[0]<0),EDIRS.some(d=>d[1]<0),EDIRS.some(d=>d[1]>0));
  const col = new THREE.Color();
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){ const i=idx(c,r);
    col.setHex((c+r)%2?THEME.tileA:THEME.tileB);
    if(m.mode==='track' && walk[i]) col.setHex(THEME.road);
    col.multiplyScalar(.9+tileJit[i]*.16);
    if(rock[i]) col.multiplyScalar(.6);
    if(bonus[i]) col.setHex(bonus[i]==='dmg'?THEME.bonusDmg:THEME.bonusRange);
    if(SPAWNS.some(s=>s.c===c&&s.r===r)) col.setHex(THEME.spawn).multiplyScalar(.5);
    if(c===GOAL.c&&r===GOAL.r) col.setHex(THEME.goal).multiplyScalar(.5);
    tiles.setColorAt(i,col); }
  tiles.instanceColor.needsUpdate = true;
  disposeGroup(mapGroup); while(mapGroup.children.length) mapGroup.remove(mapGroup.children[0]);
  portalRings = []; spawnArrows = [];
  const portal = (cell,color,text) => {
    const g=new THREE.Group(); g.position.copy(cellPos(cell.c,cell.r));
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.36,.06,8,24),M(color,{emissive:color,emissiveIntensity:.8})); ring.position.y=.5; ring.rotation.y=H; g.add(ring);
    const glow=new THREE.Mesh(new THREE.CircleGeometry(.4,24),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.45})); glow.rotation.x=-H; glow.position.y=.01; glow.userData.own=true; g.add(glow);
    const l=label(text,color); l.position.y=1.45; g.add(l); mapGroup.add(g); portalRings.push(ring); return g; };
  SPAWNS.forEach((s,i)=>{ portal(s,THEME.spawn,THEME.spawnLabel);
    const e=ENTRIES[i], d=EDIRS[i], hz=d[0]!==0, bx=e.x+d[0]*.1, bz=e.z+d[1]*.1;
    const ramp=mesh(box(hz?1.5:1.3,.5,hz?1.3:1.5),M(THEME.board),bx,-.46,bz); ramp.castShadow=false; mapGroup.add(ramp);
    const tp=mesh(box(hz?1.05:.94,.2,hz?.94:1.05),M(new THREE.Color(THEME.spawn).multiplyScalar(.4).getHex(),{roughness:.9}),e.x+d[0]*.05,-.1,e.z+d[1]*.05); tp.castShadow=false; mapGroup.add(tp);
    for(const sd of [-1,1]) mapGroup.add(mesh(box(.16,.9,.16),M(0x3a3d38),e.x+(hz?0:sd*.62),.3,e.z+(hz?sd*.62:0)));         // Torpfosten
    const ar=new THREE.Group(), mat=M(THEME.spawn,{emissive:THEME.spawn,emissiveIntensity:.7});
    const shaft=mesh(box(.5,.14,.2),mat,-.2,0,0), tip=mesh(cone(.26,.42,4),mat,.25,0,0); tip.rotation.z=-H; tip.rotation.x=Math.PI/4; shaft.castShadow=tip.castShadow=false;
    ar.add(shaft,tip); ar.position.set(bx,.95,bz); ar.rotation.y=Math.atan2(d[1],-d[0]); ar.userData={bx,bz,ix:-d[0],iz:-d[1]}; mapGroup.add(ar); spawnArrows.push(ar); });
  { const g=portal(GOAL,THEME.goal,THEME.goalLabel);                                                                          // Fahne an der Basis
    g.add(mesh(cyl(.02,.02,1.2),M(THEME.steel),.34,.6,-.34)); g.add(mesh(box(.36,.22,.02),M(THEME.goal,{emissive:THEME.goal,emissiveIntensity:.5}),.53,1.07,-.34)); }
  let seed = 7; const rnd = () => (seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<N;i++){ const p=cellPos(i%COLS,(i/COLS)|0);
    if(rock[i]){ const k=mesh(new THREE.DodecahedronGeometry(.34+rnd()*.12,0),M(THEME.rock,{roughness:.95}),p.x+(rnd()-.5)*.1,.22,p.z+(rnd()-.5)*.1); k.rotation.set(rnd()*3,rnd()*3,rnd()*3); k.scale.y=.8+rnd()*.5; mapGroup.add(k);
      if(rnd()>.4) mapGroup.add(mesh(new THREE.DodecahedronGeometry(.16,0),M(THEME.rock,{roughness:.95}),p.x+.25,.1,p.z-.22)); }
    if(bonus[i]){ const c=bonus[i]==='dmg'?0xff9d9d:0x9dffca, rg=new THREE.Mesh(new THREE.RingGeometry(.28,.38,bonus[i]==='dmg'?3:24),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.8,depthWrite:false}));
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
const cellMark = new THREE.Mesh(new THREE.PlaneGeometry(.94,.94),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,depthWrite:false}));
cellMark.rotation.x=-H; cellMark.position.y=.015; cellMark.visible=false; scene.add(cellMark);
const selFrame = new THREE.Mesh(new THREE.RingGeometry(.5,.7,4,1),new THREE.MeshBasicMaterial({color:THEME.select,transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide}));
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
