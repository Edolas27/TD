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
  { const R=m.rocks||[], wet=themeOf(m).obs==='water'; R.forEach(([c,r],k)=>{ if(wet || k===0 || (R.length>2 && k===R.length-1)) water[idx(c,r)]=1; }); }      // jede Karte hat Wasser: auf Seekarten alle Hindernisse, sonst ein bis zwei Teiche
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
  disposeGroup(mapGroup); while(mapGroup.children.length) mapGroup.remove(mapGroup.children[0]);
  portalRings = []; spawnArrows = [];
  const portal = (cell,color,text) => {
    const g=new THREE.Group(); g.position.copy(cellPos(cell.c,cell.r));
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.36,.06,8,24),M(color,{emissive:color,emissiveIntensity:.8})); ring.position.y=.5; ring.rotation.y=H; g.add(ring);
    const glow=new THREE.Mesh(new THREE.CircleGeometry(.4,24),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.45})); glow.rotation.x=-H; glow.position.y=.01; glow.userData.own=true; g.add(glow);
    const l=label(text,color); l.position.y=1.45; g.add(l); mapGroup.add(g); portalRings.push(ring); return g; };
  SPAWNS.forEach((s,i)=>{ portal(s,THEME.spawn,THEME.spawnLabel);
    const e=ENTRIES[i], d=EDIRS[i], hz=d[0]!==0, bx=e.x+d[0]*.1, bz=e.z+d[1]*.1;
    for(const sd of [-1,1]) mapGroup.add(mesh(box(.16,.9,.16),M(0x3a3d38),e.x+(hz?0:sd*.62),.3,e.z+(hz?sd*.62:0)));         // Torpfosten
    const ar=new THREE.Group(), mat=M(THEME.spawn,{emissive:THEME.spawn,emissiveIntensity:.7});
    const shaft=mesh(box(.5,.14,.2),mat,-.2,0,0), tip=mesh(cone(.26,.42,4),mat,.25,0,0); tip.rotation.z=-H; tip.rotation.x=Math.PI/4; shaft.castShadow=tip.castShadow=false;
    ar.add(shaft,tip); ar.position.set(bx,.95,bz); ar.rotation.y=Math.atan2(d[1],-d[0]); ar.userData={bx,bz,ix:-d[0],iz:-d[1]}; mapGroup.add(ar); spawnArrows.push(ar); });
  { const g=portal(GOAL,THEME.goal,THEME.goalLabel);                                                                          // Fahne an der Basis
    g.add(mesh(cyl(.02,.02,1.2),M(THEME.steel),.34,.6,-.34)); g.add(mesh(box(.36,.22,.02),M(THEME.goal,{emissive:THEME.goal,emissiveIntensity:.5}),.53,1.07,-.34)); }
  buildTerrain(m,mapGroup);
  for(let i=0;i<N;i++){ const p=cellPos(i%COLS,(i/COLS)|0);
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
