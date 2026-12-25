/* =====================================================================
   SPIELZUSTAND
   ===================================================================== */
const grid = new Array(N).fill(null);
const towers = [], enemies = [], shots = [], fx = [], spawnQueue = [], undo = [], mines = [];
let dist = null, bdist = null, breakWalls = [], hero = null, me = null, heroes = [], players = [], uid = 0;
/* hero = der Spezialist, der gerade handelt (im Einzelspieler immer der eigene); me = eigener Spezialist; heroes = alle Spezialisten im Match */
const NET = { on:false, host:false, client:false, pid:0, code:'', link:null, evq:[], acc:0, lobby:null, last:0, rtt:-1, lost:0, lostAt:0, first:false };
const PCOL = [0xffc23d,0x4da3ff,0x7ddc5a,0xff5a8a];
const near = (h,x,z,r) => { const dx=x-h.t.x, dz=z-h.t.z; r*=h.am||1; return dx*dx+dz*dz<=r*r; };      // h.am: Wirkbereich durch Artefakte
const HG = id => heroes.find(h=>h.id===id);
const HN = (id,x,z,r) => heroes.some(h=>h.id===id&&h.placed&&near(h,x,z,r));
/* Gold: im Koop bekommen alle Spieler Abschuss- und Wellengold in voller Höhe, Bank und Verkauf gehören dem Besitzer */
const gain = g => { if(NET.host){ players[0].gold=state.gold; for(const p of players) p.gold+=g; state.gold=players[0].gold; } else state.gold+=g; };
const gainTo = (pid,g) => { if(NET.host && pid){ if(players[pid]) players[pid].gold+=g; } else state.gold+=g; };
const goldOf = pid => NET.host && pid ? (players[pid]?players[pid].gold:0) : state.gold;
function asPlayer(pid,fn){          // Ersteller führt die Aktion eines Mitspielers mit dessen Gold und Spezialist aus
  if(!pid) return fn();
  const P=players[pid], g0=state.gold, b0=state.build, h0=hero;
  state.gold=P.gold; hero=P.hero; state.acting=pid;
  try{ fn(); } finally { P.gold=state.gold; state.gold=g0; state.build=b0; hero=h0; state.acting=0; }
}
const emit = ev => { if(NET.host) NET.evq.push(ev); };
const SPEEDS = [1,1.5,2,3];
const state = { gold:START_GOLD, lives:START_LIVES, wave:0, time:0, speed:1, paused:false, over:false, started:false, menu:true,
  auto:false, autoTimer:0, pendingBonus:0, hadWave:false, build:null, sel:null, hover:null, touch:false, fuse:null, aim:false, fitDist:30, diff:'mid', won:false, tab:'w' };
let prefs = {mode:'maze', map:'feld', hero:'cmd', auto:false, diff:'mid'}, bests = {}, wins = {}, seen = {};
try{ Object.assign(prefs,JSON.parse(localStorage.getItem('td_prefs')||'{}')); bests = JSON.parse(localStorage.getItem('td_bests')||'{}');
  wins = JSON.parse(localStorage.getItem('td_wins')||'{}'); seen = JSON.parse(localStorage.getItem('td_seen')||'{}'); }catch(e){}
if(!DIFFS[prefs.diff]) prefs.diff='mid';
const coarse = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
autoDetail = prefs.detail===undefined;      // noch nie gewählt: schwächere Handys starten mit weniger Details
HI = autoDetail ? !(coarse && ((navigator.hardwareConcurrency||8)<=4 || (navigator.deviceMemory||8)<=3)) : prefs.detail!=='low';
const buzz = p => { try{ if(state.touch && !state.acting && navigator.vibrate) navigator.vibrate(p); }catch(e){} };
let wakeL=null;
async function wake(on){ try{ if(on){ if(!wakeL && navigator.wakeLock && !document.hidden){ wakeL=await navigator.wakeLock.request('screen'); wakeL.addEventListener('release',()=>{ wakeL=null; }); } } else if(wakeL){ const w=wakeL; wakeL=null; w.release(); } }catch(e){} }
document.addEventListener('visibilitychange',()=>{ if(!document.hidden && state.started && !state.over) wake(true); });
/* ---------- Fortschritt über Matches hinweg: Erfahrung und Rang, Medaillen, Freischaltungen, Spezialisten-Meisterschaft ---------- */
const RANKS = ['Rekrut','Soldat','Gefreiter','Korporal','Wachtmeister','Feldweibel','Leutnant','Oberleutnant','Hauptmann','Major','Oberst','Brigadier','General'];
const RANK_XP = [0,40,100,180,280,400,560,760,1000,1300,1700,2200,3000];
const HERO_RANK = {smith:3, scout:6, eng:9, trade:12};                // Spezialist ab diesem Rang (Index in RANKS): immer zwei Ränge ohne Spezialist dazwischen
const RANK_GOLD = 10, GOLD_RANKS = [1,4,7,10];                                                  // jeder erreichte Rang ohne Spezialist gibt so viel Startgold (nur Einzelspiel)
const MAP_MEDALS = {mittel:1, schwer:3};                               // Karten dieser Stufe brauchen so viele Medaillen
const MASTER_XP = [0,30,80,160,280], XP_MUL = {easy:1, mid:1.5, hard:2, extreme:3}, MEDAL = {easy:['Bronze','#b9733a'], mid:['Silber','#c9d1d9'], hard:['Gold','#ffd23f'], extreme:['Platin','#9fe8ff']};
/* Darf diese Schwierigkeit auf dieser Karte gespielt werden? Extrem braucht dort Gold auf Schwer. */
const diffOpen = (k,mapId) => !DIFFS[k].needs || (wins[mapId]||[]).includes(DIFFS[k].needs);
let prog = null;
try{ prog = JSON.parse(localStorage.getItem('td_prog')||'null'); }catch(e){}
const medals = () => Object.values(wins).reduce((a,w)=>a+w.filter(d=>DIFFS[d]&&!DIFFS[d].extra).length,0);      // Platin zählt nicht für das Freischalten von Karten
if(!prog){ prog = {xp:0, hero:{}}; for(const k in bests) prog.xp+=Math.round(bests[k]*1.5); prog.xp+=25*medals(); }      // bisherige Bestleistungen zählen
prog.hero = prog.hero||{};
const rankOf = xp => { let r=0; while(r<RANK_XP.length-1 && xp>=RANK_XP[r+1]) r++; return r; };
const mastery = id => { const x=prog.hero[id]||0; let l=1; while(l<MASTER_XP.length && x>=MASTER_XP[l]) l++; return l; };
const heroOpen = id => rankOf(prog.xp)>=(HERO_RANK[id]||0);
const mapOpen = m => medals()>=(MAP_MEDALS[m.level]||0) || !!bests[m.id];
const rankHero = r => HERO_KEYS.find(k=>HERO_RANK[k]===r);
const rankGold = () => GOLD_RANKS.filter(r=>r<=rankOf(prog.xp)).length*RANK_GOLD;
const rankGives = r => [rankHero(r)?'Spezialist '+HEROES[rankHero(r)].name:'', GOLD_RANKS.includes(r)?`+${RANK_GOLD} Startgold`:'', ART_RANK[r]!==undefined?`Artefakt (${RARITY[ART_RANK[r]].name})`:''].filter(Boolean).join(' und ');
/* Rangabzeichen, je höher desto prunkvoller:
   Mannschaft = schlichte Winkel · Unteroffiziere = Winkel mit Bogen und Raute · Offiziere = Schulterstück mit Balken ·
   Stabsoffiziere = doppelt gefasstes Schulterstück mit Eichenlaub · Generäle = Sterne im Lorbeerkranz, der General mit Strahlen und Krone */
let rbN = 0;
function rankBadge(r,h){
  h=h||18; const id='rb'+(++rbN), w=h*(r>=11?2.5:r>=9?2:r>=6?1.7:1.5), cx=w/2, cy=h/2, f=v=>(+v).toFixed(1); let s='', defs='';
  defs=`<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#b9831c"/></linearGradient>`
      +`<linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${r>=11?'#7a1f2b':r>=9?'#2b3f6b':'#3f4a2c'}"/><stop offset="1" stop-color="${r>=11?'#3d0f16':r>=9?'#16223d':'#20281a'}"/></linearGradient>`;
  const G=`url(#${id}g)`, star=(x,y,R)=>{ let d=''; for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, q=i%2?R*.42:R; d+=(i?'L':'M')+f(x+Math.cos(a)*q)+' '+f(y+Math.sin(a)*q); } return `<path d="${d}Z" fill="${G}" stroke="#7a5510" stroke-width="${f(h*.03)}"/>`; };
  const leaves=(x0,dir,n,R)=>{ let o=''; for(let i=0;i<n;i++){ const a=Math.PI*.5+dir*(.35+i*(1.9/n)), x=x0+Math.cos(a)*R, y=cy+Math.sin(a)*R*.92, rot=a*180/Math.PI+dir*62;
      o+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(h*.13)}" ry="${f(h*.055)}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})" fill="${G}"/>`; } return o; };
  if(r===0) s=`<rect x="${f(cx-h*.28)}" y="${f(cy-h*.09)}" width="${f(h*.56)}" height="${f(h*.18)}" rx="${f(h*.09)}" fill="#ffffff40"/>`;
  else if(r<=5){                                    // Winkel; ab Korporal Bogen darunter, ab Wachtmeister Raute, Feldweibel mit Stern
    const n=Math.min(r,3), top=r>=5?h*.34:r>=4?h*.26:h*.08, st=(h*.6)/(n+.6), sw=Math.max(1.5,st*.4);
    for(let i=0;i<n;i++){ const y=top+st*(i+1); s+=`<path d="M${f(cx-h*.5)} ${f(y-st*.75)} L${f(cx)} ${f(y)} L${f(cx+h*.5)} ${f(y-st*.75)}" fill="none" stroke="${G}" stroke-width="${f(sw)}" stroke-linecap="round" stroke-linejoin="round"/>`; }
    if(r>=3) s+=`<path d="M${f(cx-h*.5)} ${f(h*.8)} Q${f(cx)} ${f(h*1.06)} ${f(cx+h*.5)} ${f(h*.8)}" fill="none" stroke="${G}" stroke-width="${f(sw*.8)}" stroke-linecap="round"/>`;
    if(r===4) s+=`<path d="M${f(cx)} ${f(h*.02)} L${f(cx+h*.12)} ${f(h*.14)} L${f(cx)} ${f(h*.26)} L${f(cx-h*.12)} ${f(h*.14)}Z" fill="${G}"/>`;
    if(r===5) s+=star(cx,h*.17,h*.17);
  } else {                                          // Schulterstück
    const pw=w*(r>=11?.62:.8), px=cx-pw/2, py=h*.08, ph=h*.84, rx=h*.2;
    if(r>=12){ for(let i=0;i<16;i++){ const a=i*Math.PI/8; s+=`<path d="M${f(cx)} ${f(cy)} L${f(cx+Math.cos(a-.07)*w*.52)} ${f(cy+Math.sin(a-.07)*h*.62)} L${f(cx+Math.cos(a+.07)*w*.52)} ${f(cy+Math.sin(a+.07)*h*.62)}Z" fill="#ffd23f" opacity=".3"/>`; } }
    if(r>=11) s+=leaves(cx-pw*.5-h*.05,1,r>=12?6:5,h*.44)+leaves(cx+pw*.5+h*.05,-1,r>=12?6:5,h*.44);
    s+=`<rect x="${f(px)}" y="${f(py)}" width="${f(pw)}" height="${f(ph)}" rx="${f(rx)}" fill="url(#${id}p)" stroke="${G}" stroke-width="${f(h*.07)}"/>`;
    if(r>=9) s+=`<rect x="${f(px+h*.11)}" y="${f(py+h*.11)}" width="${f(pw-h*.22)}" height="${f(ph-h*.22)}" rx="${f(rx*.6)}" fill="none" stroke="${G}" stroke-width="${f(h*.035)}" opacity=".85"/>`;
    if(r<=8){ const n=r-5, bw=h*.11, gap=h*.2; for(let i=0;i<n;i++) s+=`<rect x="${f(cx-((n-1)*gap)/2+i*gap-bw/2)}" y="${f(h*.24)}" width="${f(bw)}" height="${f(h*.52)}" rx="${f(bw*.4)}" fill="${G}"/>`; }
    else if(r<=10){ const n=r-8, bw=h*.2, gap=h*.34; for(let i=0;i<n;i++) s+=`<rect x="${f(cx-((n-1)*gap)/2+i*gap-bw/2)}" y="${f(h*.26)}" width="${f(bw)}" height="${f(h*.48)}" rx="${f(bw*.3)}" fill="${G}" stroke="#7a5510" stroke-width="${f(h*.025)}"/>`;
      for(const sx of [-1,1]) s+=`<circle cx="${f(cx+sx*(pw/2-h*.24))}" cy="${f(cy)}" r="${f(h*.055)}" fill="${G}"/>`; }
    else { const n=r-10, gap=h*.42; for(let i=0;i<n;i++) s+=star(cx-((n-1)*gap)/2+i*gap,cy+(r>=12?h*.06:0),h*(r>=12?.2:.26));
      if(r>=12){ const y=h*.2, c=h*.09; s+=`<path d="M${f(cx-c*2)} ${f(y+c)} L${f(cx-c*2)} ${f(y-c*.6)} L${f(cx-c)} ${f(y+c*.2)} L${f(cx)} ${f(y-c)} L${f(cx+c)} ${f(y+c*.2)} L${f(cx+c*2)} ${f(y-c*.6)} L${f(cx+c*2)} ${f(y+c)}Z" fill="${G}" stroke="#7a5510" stroke-width="${f(h*.02)}"/><circle cx="${f(cx)}" cy="${f(y+c*.45)}" r="${f(c*.32)}" fill="#e23b4e"/>`; } }
  }
  return `<svg class="rb ${r>=11?'rb3':r>=6?'rb2':''}" width="${f(w)}" height="${f(h)}" viewBox="0 0 ${f(w)} ${f(h)}" aria-hidden="true"><defs>${defs}</defs>${s}</svg>`;
}
function award(win){                                 // Erfahrung für neu geschaffte Wellen dieses Matches; gibt zurück, was dazukam
  const dw=Math.max(0,state.wave-(state.xpW||0)), mul=XP_MUL[state.diff]||1, r0=rankOf(prog.xp), open0=HERO_KEYS.filter(heroOpen), maps0=MAPS.filter(mapOpen), gainX=Math.round(dw*mul+(win?25*mul:0));
  state.xpW=state.wave; if(!gainX){ const it=lootRoll(win); return it?{gainX:0,news:[lootNews(it,'Artefakt gefunden')]}:null; }
  const hid=me?me.id:prefs.hero, m0=mastery(hid); prog.xp+=gainX; prog.hero[hid]=(prog.hero[hid]||0)+Math.round(dw*mul);
  saveProg();
  const news=[]; for(let r=r0+1;r<=rankOf(prog.xp);r++) news.push(`Neuer Rang: ${RANKS[r]}${GOLD_RANKS.includes(r)?` · +${RANK_GOLD} Startgold`:''}`);
  for(const it of rankArts()) news.push(lootNews(it,'Artefakt zum Rang'));
  { const it=lootRoll(win); if(it) news.push(lootNews(it,'Artefakt gefunden')); }
  for(const k of HERO_KEYS) if(heroOpen(k)&&!open0.includes(k)) news.push('Neuer Spezialist: '+HEROES[k].name);
  for(const m of MAPS) if(mapOpen(m)&&!maps0.includes(m)) news.push('Neue Karte: '+m.name);
  if(mastery(hid)>m0) news.push(`${HEROES[hid].name} ist jetzt Meisterstufe ${mastery(hid)}`);
  return {gainX,news};
}
function rankBar(){ const r=rankOf(prog.xp), a=RANK_XP[r], b=RANK_XP[r+1]; return `<div class="rank"><b>${rankBadge(r,26)}${RANKS[r]}</b><span class="xpb"><i style="width:${b?Math.round((prog.xp-a)/(b-a)*100):100}%"></i></span><small>${b?`${prog.xp} / ${b} Erfahrung · nächster Rang: ${RANKS[r+1]} (${rankGives(r+1)})`:`${prog.xp} Erfahrung · höchster Rang`} · ${medals()} ${medals()===1?'Medaille':'Medaillen'}${rankGold()?` · Startgold +${rankGold()}`:''}</small></div>`; }
function awardHtml(a){ return a?`<p class="sub" style="margin-top:10px">+${a.gainX} Erfahrung</p>${a.news.map(n=>`<p class="news">${n}</p>`).join('')}${rankBar()}`:rankBar(); }
/* ---------- Sicheres Speichern ----------
   Vor jedem Schreiben wird der Stand im Speicher mit dem zusammengeführt, was dort schon liegt (zweites Fenster, andere Version):
   Medaillen, Bestwerte, Orden und Erfahrung können so nie mehr kleiner werden. */
let saveFail = false;
const lsGet = k => { try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } };
const lsSet = (k,v) => { try{ localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v)); return true; }catch(e){ saveWarn(); return false; } };
function saveWarn(){ if(saveFail) return; saveFail=true; setTimeout(()=>{ if(typeof toast==='function') toast('Achtung: Der Spielstand lässt sich nicht speichern (Speicher gesperrt oder voll). Fortschritt geht beim Schliessen verloren.',9000); },50); }
function mergeWins(o){ if(!o||typeof o!=='object') return; for(const k in o) for(const d of (Array.isArray(o[k])?o[k]:[])) if(DIFFS[d] && !(wins[k]||[]).includes(d)) wins[k]=(wins[k]||[]).concat(d); }
function mergeBests(o){ if(!o||typeof o!=='object') return; for(const k in o) if(+o[k]>(bests[k]||0)) bests[k]=+o[k]; }
function mergeSeen(o){ if(!o||typeof o!=='object') return; for(const k in o) if(o[k]&&!seen[k]) seen[k]=o[k]; }
function mergeProg(o,full){ if(!o||typeof o!=='object') return; prog.xp=Math.max(prog.xp||0,+o.xp||0);
  for(const k in o.hero||{}) prog.hero[k]=Math.max(prog.hero[k]||0,+o.hero[k]||0);
  if(o.boss){ prog.boss=prog.boss||{}; for(const k in o.boss) prog.boss[k]=Math.max(prog.boss[k]||0,+o.boss[k]||0); }
  if(full && (o.uid||0)>(prog.uid||0)){ prog.inv=o.inv||[]; prog.eq=o.eq||{}; prog.pity=o.pity||0; prog.uid=o.uid; }
  prog.rk=Math.max(prog.rk||0,o.rk||0); }
const saveProg = () => { mergeProg(lsGet('td_prog'),false); return lsSet('td_prog',prog); };
const save = () => { mergeWins(lsGet('td_wins')); mergeBests(lsGet('td_bests')); mergeSeen(lsGet('td_seen'));
  let ok=lsSet('td_prefs',prefs); ok=lsSet('td_bests',bests)&&ok; ok=lsSet('td_wins',wins)&&ok; ok=lsSet('td_seen',seen)&&ok; lsSet('td_mute',muted?'1':'0'); return ok; };
/* ist die Medaille wirklich im Speicher angekommen? */
const savedLine = (id,d) => { const w=lsGet('td_wins'); return w&&Array.isArray(w[id])&&w[id].includes(d) ? '<p class="sub" style="margin-top:8px">✓ Spielstand gespeichert</p>' : '<p class="news" style="color:#ff8a70">⚠ Spielstand konnte nicht gespeichert werden – die Medaille geht beim Schliessen verloren.</p>'; };
window.addEventListener('storage',e=>{ let v=null; try{ v=JSON.parse(e.newValue||'null'); }catch(x){}                 // ein anderes Fenster hat gespeichert: hier nachführen
  if(e.key==='td_wins') mergeWins(v); else if(e.key==='td_bests') mergeBests(v); else if(e.key==='td_seen') mergeSeen(v); else if(e.key==='td_prog') mergeProg(v,true); });

const DIRS = [[1,0],[-1,0],[0,1],[0,-1]];
function computeDist(extra){
  const d=new Float32Array(N).fill(Infinity), q=new Int32Array(N); let h=0,tl=0;
  const g=idx(GOAL.c,GOAL.r); d[g]=0; q[tl++]=g;
  while(h<tl){ const i=q[h++], c=i%COLS, r=(i/COLS)|0;
    for(const [dc,dr] of DIRS){ const nc=c+dc, nr=r+dr; if(!inside(nc,nr)) continue; const j=idx(nc,nr);
      if(d[j]!==Infinity || !walk[j] || grid[j] || j===extra) continue; d[j]=d[i]+1; q[tl++]=j; } }
  return d;
}
/* Weg des Brechers: Mauern sind passierbar, kosten aber BREAK_COST Felder Umweg */
function computeBDist(){
  const d=new Float32Array(N).fill(Infinity), done=new Uint8Array(N); d[idx(GOAL.c,GOAL.r)]=0;
  for(;;){ let u=-1, bv=Infinity; for(let i=0;i<N;i++) if(!done[i]&&d[i]<bv){ bv=d[i]; u=i; } if(u<0) break; done[u]=1;
    const c=u%COLS, r=(u/COLS)|0, cost=grid[u]&&grid[u].type==='wall'?1+BREAK_COST:1;
    for(const [dc,dr] of DIRS){ const nc=c+dc, nr=r+dr; if(!inside(nc,nr)) continue; const j=idx(nc,nr);
      if(done[j] || !walk[j] || (grid[j]&&grid[j].type!=='wall')) continue; if(bv+cost<d[j]) d[j]=bv+cost; } }
  return d;
}
function bestNeighbor(c,r,d){
  d=d||dist; let best=null, bv=d[idx(c,r)];
  for(const [dc,dr] of DIRS){ const nc=c+dc, nr=r+dr; if(!inside(nc,nr)) continue; const v=d[idx(nc,nr)]; if(v<bv){bv=v;best={c:nc,r:nr};} }
  return best;
}
function recomputePaths(){
  recalcAll(); dist = computeDist(-1);
  paths = SPAWNS.map((sp,i)=>{ const pts=[ENTRIES[i].clone(),cellPos(sp.c,sp.r)]; let cur={...sp}, guard=0;
    while(!same(cur,GOAL) && guard++<N){ const nx=bestNeighbor(cur.c,cur.r); if(!nx) break; pts.push(cellPos(nx.c,nx.r)); cur=nx; } return pts; });
  breakWalls = [];
  if(MAP.mode==='maze'){
    bdist = computeBDist();
    for(const sp of SPAWNS){ let cur={...sp}, guard=0;
      while(!same(cur,GOAL) && guard++<N){ const nx=bestNeighbor(cur.c,cur.r,bdist); if(!nx) break; const o=grid[idx(nx.c,nx.r)]; if(o&&o.type==='wall'&&!breakWalls.includes(o)) breakWalls.push(o); cur=nx; } }
  } else bdist = dist;
  warnShow();
}
/* Mauern blinken nur, wenn der Räumpanzer wirklich kommt: in der nächsten Welle oder schon unterwegs */
function breakerDue(){ return MAP.mode==='maze' && (nextBreakerWave()===state.wave+1 || enemies.some(e=>e.type==='breaker'&&!e.dead) || spawnQueue.some(q=>q.type==='breaker')); }
function warnShow(){ const on=breakerDue(); state.warnOn=on; warnPool.show(on?breakWalls:[],(o,t)=>o.position.set(t.x,1.05,t.z)); }
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v4 = new THREE.Vector3(), one = new THREE.Vector3(1,1,1);
function drawFlow(clock){
  let n=0;
  for(const pts of paths){ const segs=pts.length-1, cnt=Math.floor(segs/.8);
    for(let i=0;i<cnt&&n<flow.instanceMatrix.count;i++){
      const s=(i*.8+clock*1.3)%segs, k=Math.floor(s), a=pts[k], b=pts[k+1];
      v4.lerpVectors(a,b,s-k); v4.y=.025; q4.setFromAxisAngle(UP,Math.atan2(b.x-a.x,b.z-a.z)); m4.compose(v4,q4,one); flow.setMatrixAt(n++,m4); } }
  flow.count=n; flow.instanceMatrix.needsUpdate=true;
}
/* ---------- Freies Platzieren (Modus «Strecke») ----------
   Im Labyrinth rasten Türme auf Feldern ein, weil die Gegner ihren Weg über Felder suchen. Auf festen Strecken stehen Türme
   frei: c und r sind dann Kommazahlen, das Feld-Raster grid[] bleibt leer und «besetzt» heisst «zu nah an etwas». */
const FREE = () => !!MAP && MAP.mode==='track';
const isCell = (c,r) => Number.isInteger(c) && Number.isInteger(r);
const gset = (c,r,v) => { if(!FREE() && isCell(c,r)) grid[idx(c,r)]=v; };
const gget = (c,r) => (!FREE() && isCell(c,r) && inside(c,r)) ? grid[idx(c,r)] : null;
const bonusAt = (c,r) => { const a=Math.round(c), b=Math.round(r); return inside(a,b) ? bonus[idx(a,b)] : undefined; };
const TOWER_GAP = .9, ROAD_GAP = .84, ROCK_GAP = .8;
function unitNear(x,z,rad,skip){                    // nächster Turm, Fusions-Sockel oder Spezialist im Umkreis
  let best=null, bd=rad; const chk=(o,c,r)=>{ if(o===skip) return; const p=cellPos(c,r), d=Math.hypot(p.x-x,p.z-z); if(d<bd){ bd=d; best=o; } };
  for(const t of towers) for(const m of t.members||[t]) chk(t,m.c,m.r);
  for(const h of heroes) if(h.placed) chk(h.t,h.t.c,h.t.r);
  return best;
}
function placeCheck(c,r){
  if(TOWERS[state.build] && TOWERS[state.build].water){            // Boote: nur auf Wasserfeldern, eines pro Feld
    const c0=Math.round(c), r0=Math.round(r); if(!inside(c0,r0)) return 'Ausserhalb'; if(!water[idx(c0,r0)]) return 'Nur auf Wasser'; const p=cellPos(c0,r0); if(unitNear(p.x,p.z,.6)) return 'Hier liegt schon ein Boot'; return null; }
  if(state.build==='wire'){                          // Stacheldraht liegt auf dem Weg, blockiert nichts
    const c0=Math.round(c), r0=Math.round(r); if(!inside(c0,r0)) return 'Ausserhalb'; const i=idx(c0,r0);
    if(rock[i] || isPortal(c0,r0)) return 'Hier kann nicht gebaut werden';
    if(FREE()){ if(!walk[i]) return 'Stacheldraht gehört auf die Strecke'; } else if(grid[i]) return 'Feld ist besetzt';
    const p=cellPos(FREE()?c:c0,FREE()?r:r0); if(mines.some(m=>Math.hypot(m.x-p.x,m.z-p.z)<.7)) return 'Hier liegt schon etwas';
    return null;
  }
  if(FREE()){
    if(!(c>=0 && r>=0 && c<=COLS-1 && r<=ROWS-1)) return 'Ausserhalb';
    const c0=Math.round(c), r0=Math.round(r);
    for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++){ const a=c0+dc, b=r0+dr; if(!inside(a,b)) continue; const i=idx(a,b), ex=Math.abs(a-c), ez=Math.abs(b-r);
      if(rock[i] && ex<ROCK_GAP && ez<ROCK_GAP) return 'Hier ist kein Platz';
      if(walk[i] && ex<ROAD_GAP && ez<ROAD_GAP) return 'Zu nah an der Strecke'; }
    const p=cellPos(c,r); if(inPond(p.x,p.z,.3)) return 'Hier ist Wasser';
    if(unitNear(p.x,p.z,TOWER_GAP,state.build==='hero'&&hero?hero.t:null)) return 'Zu nah an einem anderen Turm';
    return null;
  }
  if(!inside(c,r)) return 'Ausserhalb';
  const i=idx(c,r);
  if(rock[i]) return 'Hier liegt ein Felsen';
  if(isPortal(c,r)) return 'Hier kann nicht gebaut werden';
  if(grid[i]) return 'Feld ist besetzt';
  if(MAP.mode==='track') return walk[i]?'Auf der Strecke kann nicht gebaut werden':null;
  for(const e of enemies) if(!e.air && !e.dead && (idx(e.cell.c,e.cell.r)===i || idx(e.target.c,e.target.r)===i)) return 'Ein Gegner steht im Weg';
  const d=computeDist(i);
  for(const s of SPAWNS) if(d[idx(s.c,s.r)]===Infinity) return 'Der Weg darf nicht ganz blockiert werden!';
  for(const e of enemies) if(!e.air && !e.dead && e.type!=='breaker' && d[idx(e.target.c,e.target.r)]===Infinity) return 'Der Weg darf nicht ganz blockiert werden!';
  return null;
}
const waveRunning = () => NET.client ? !!state.netRun : spawnQueue.length>0 || enemies.length>0;
const price = x => { let f=1; if(hero){ if(hero.id==='eng') f*=.88; if(hero.art.price) f*=1-hero.art.price; } return f<1?Math.max(1,Math.round(x*f)):x; };
const heroLvl = () => 1+Math.floor(state.wave/5);
/* Baupreis eines Turms. Auf Extrem kostet jeder weitere eigene Turm desselben Typs mehr (Mauern und Minen ausgenommen). */
const dupN = type => { let n=0; for(const t of towers) if(t.type===type && !t.owner) n++; return n; };
const buildCost = type => { const d=TOWERS[type], k=DIFFS[state.diff].dup; return price(k && type!=='wall' && !d.wire ? Math.round(d.cost*Math.pow(1+k,dupN(type))) : d.cost); };
const tierCost = (type,tier) => price(Math.round((TOWERS[type].cost*.85+12)*TIER_COST[tier-1]/5)*5);      // fester Sockel: Ausbauten billiger Waffen sind nicht mehr fast gratis

const upCost = (t,tier) => { const c=tierCost(t.type,tier); return t.disc ? Math.max(5,Math.round(c*(1-t.disc)/5)*5) : c; };

/* ---------- Türme ----------
   Ein Turm hat members: [{lv:[a,b,c,d], spent, c, r}]. Normal ist es einer; bei einer Fusion sind es mehrere,
   und jeder ausser dem ersten hat auf seinem alten Feld (c,r) ein Fundament. */
const tmpBox = new THREE.Box3();
const mMask = m => m.lv.reduce((s,v,i)=>s|(v?1<<i:0),0);
const mMain = m => { let b=-1, bv=0; m.lv.forEach((v,i)=>{ if(v>bv){ bv=v; b=i; } }); return b; };
const lvOf = t => { const lv=[0,0,0,0]; for(const m of t.members) m.lv.forEach((v,i)=>{ if(v>lv[i]) lv[i]=v; }); return lv; };      // je Pfad zählt die höchste Stufe aller verschmolzenen Türme
const maskOf = t => t.members.reduce((s,m)=>s|mMask(m),0);
const mainMask = t => t.members.reduce((s,m)=>s|(1<<mMain(m)),0);      // Fusion zählt nur die Hauptpfade; Nebenpfade dürfen sich überschneiden
const upMember = (t,p) => t.members.length>1 ? (t.members.find(x=>x.lv[p]>0&&canUp(t,x,p)) || t.members.filter(x=>x.lv[p]>0).sort((a,b)=>b.lv[p]-a.lv[p])[0]) : t.members[0];      // sonst der Turm mit der höchsten Stufe in diesem Pfad
const spentOf = t => t.members.reduce((s,m)=>s+m.spent,0);
function towerName(t){
  if(t.members.length>1) return FUSION[t.type][mainMask(t)];
  const m=t.members[0], p=mMain(m); return p>=0 ? PATHS[t.type][p].names[m.lv[p]-1] : TOWERS[t.type].name;
}
function calcStats(t){
  const s = fuseStats(t.type,t.members), b = bonusAt(t.c,t.r);
  if(b==='dmg') s.dmg*=1.25; if(b==='range') s.range*=1.2; s.frosty = t.type==='frost'; return s;
}
/* Werte aller Türme neu rechnen (nötig wegen «Nachbartürme stärker») */
function recalcAll(){
  for(const t of towers){ if(!TOWERS[t.type].wall) t.stats = calcStats(t); t.buffed = 0; t.rb = 0; t.rr = 0; t.rc = 0; t.rs = 0; t.ra = 0; t.disc = 0; t.discBy = null; t.sellUp = 0; }
  for(const t of towers){ const s=t.stats; if(!s || !s.disc) continue;                                  // Bank, Pfad Handel: Rabatt und besserer Verkauf im Umkreis (der beste zählt)
    for(const o of towers){ if(o===t || !o.members || TOWERS[o.type].wall) continue; const dx=o.x-t.x, dz=o.z-t.z; if(dx*dx+dz*dz>s.range*s.range) continue;
      if(s.disc>o.disc){ o.disc=s.disc; o.discBy=t; } o.sellUp=Math.max(o.sellUp,s.sellUp||0); } }
  for(const t of towers){ const s=t.stats; if(!s) continue;
    if(TOWERS[t.type].support){ for(const o of towers){ if(o===t || !o.stats || !o.stats.dmg) continue; const dx=o.x-t.x, dz=o.z-t.z; if(dx*dx+dz*dz>s.range*s.range) continue;        // Radarturm: wirkt im Umkreis
        o.buffed=Math.max(o.buffed,s.buff); o.rb=Math.max(o.rb,s.supRange); o.rr=Math.max(o.rr,s.supRate); o.rc=Math.max(o.rc,s.supCrit); o.rs=1; o.ra=Math.max(o.ra,s.supAp); } }
    else if(s.buff) for(const o of towers) if(o!==t && o.stats && o.stats.dmg && Math.abs(o.c-t.c)<=1 && Math.abs(o.r-t.r)<=1) o.buffed = Math.max(o.buffed,s.buff); }
  for(const t of towers){ const s=t.stats; if(!s || !s.dmg) continue;
    if(t.buffed) s.dmg *= 1+t.buffed; if(t.rb) s.range *= 1+t.rb; if(t.rr) s.rate *= 1-t.rr; if(t.rc) s.crit = Math.max(s.crit,t.rc); if(t.rs) s.see = 1; if(t.ra) s.ap = 1; }
}
/* Mauern verbinden sich mit Nachbarmauern: Bit 0 Nord (r-1), 1 Ost (c+1), 2 Süd (r+1), 3 West (c-1) */
function wallMask(t){ let k=0;                                                      // nach Lage, damit es auch auf Karten mit freiem Bauen stimmt
  for(const o of towers){ if(o===t || o.type!==t.type) continue; const dx=o.x-t.x, dz=o.z-t.z, ax=Math.abs(dx), az=Math.abs(dz);
    if(ax<.3 && az>.8 && az<1.2) k|=dz<0?1:4; else if(az<.3 && ax>.8 && ax<1.2) k|=dx>0?2:8; }
  return k; }
function wallLinks(){ for(const t of towers) if(TOWERS[t.type].wall && t.group && wallMask(t)!==t.link){ const p=t.pop; buildTowerMesh(t); t.pop=p===undefined?1:Math.max(p,.6); } }
function buildTowerMesh(t){
  if(t.group){ scene.remove(t.group); disposeGroup(t.group); }
  let b;
  if(t.type==='hero'){ const hh=t.h, hb=BUILD.hero(hh.id,{rank:NET.on?(players[hh.pid]&&players[hh.pid].rk)|0:rankOf(prog.xp), glow:hh.art&&hh.art.top>=3?parseInt(RARITY[hh.art.top].col.slice(1),16):0}); t.h.rig=hb; b={group:hb.group,head:null,muzzleY:1,mlen:0,mx:0}; }
  else if(TOWERS[t.type].wall){ t.link=wallMask(t); b = BUILD.tower(t.type,null,{link:t.link}); }
  else b = BUILD.tower(t.type,lvOf(t));
  t.group=b.group; t.head=b.head; t.muzzleY=b.muzzleY; t.mlen=b.mlen; t.offs=b.offs||null; t.mx=b.mx||0;
  t.group.position.set(t.x,0,t.z); if(t.head && TOWERS[t.type].dmg) t.head.rotation.y=t.yaw||0; t.pop=0;
  t.group.updateMatrixWorld(true); t.topY=tmpBox.setFromObject(t.group).max.y;
  if(NET.on){ const oc=PCOL[(t.type==='hero'?t.h.pid:t.owner)||0], fl=new THREE.Mesh(new THREE.RingGeometry(.4,.47,4,1),new THREE.MeshBasicMaterial({color:oc,transparent:true,opacity:.85,depthWrite:false}));
    fl.rotation.x=-H; fl.rotation.z=Math.PI/4; fl.position.y=.012; fl.userData.own=true; t.group.add(fl); }                      // Rahmen in der Farbe des Besitzers
  scene.add(t.group); if(t.members && !TOWERS[t.type].wall) t.stats=calcStats(t);
  if(TOWERS[t.type] && TOWERS[t.type].craft) craftMesh(t);
}
function newTower(type,c,r,member){
  const p=cellPos(c,r), t={id:++uid,owner:state.acting||0,type,c,r,x:p.x,z:p.z,members:[member],mode:'first',cd:0,yaw:0,buffed:0};
  buildTowerMesh(t); gset(c,r,t); towers.push(t); return t;
}
/* gibt null zurück wenn gebaut, sonst den Grund */
function place(c,r){
  if(TOWERS[state.build] && TOWERS[state.build].water){ c=Math.round(c); r=Math.round(r); }
  const why=placeCheck(c,r); if(why) return why;
  if(NET.client){                                   // Mitspieler: Wunsch an den Ersteller schicken, der Turm kommt mit dem nächsten Stand
    if(state.build!=='hero' && state.gold<buildCost(state.build)) return 'Nicht genug Gold';
    if(state.build==='hero' && hero.placed && waveRunning()) return 'Versetzen geht nur zwischen den Wellen';
    netSend({t:'cmd',a:'place',k:state.build,c,r}); sfx('build'); buzz(12); if(state.build==='hero') setBuild(null); return null; }
  if(state.build==='hero'){
    const ht=hero.t, p=cellPos(c,r);
    if(hero.placed) gset(ht.c,ht.r,null);
    Object.assign(ht,{c,r,x:p.x,z:p.z}); gset(c,r,ht); hero.placed=true; buildTowerMesh(ht);
    sfx('build'); buzz(12); column(p,THEME.heroes[hero.id]); if(!state.acting) setBuild(null); recomputePaths(); updateUI(); return null;
  }
  const def=TOWERS[state.build], cost=buildCost(state.build);
  if(state.gold<cost) return 'Nicht genug Gold';
  state.gold-=cost;
  if(def.wire){ const p=FREE()?cellPos(c,r):cellPos(Math.round(c),Math.round(r)); addMine(p.x,p.z,{dmg:def.dmg,slow:def.slow,uses:def.uses},null,0x8a8f88,true); sfx('build'); buzz(12); updateGhost(); updateUI(); return null; }
  { const p=cellPos(c,r); for(let i=mines.length-1;i>=0;i--) if(Math.abs(mines[i].x-p.x)<.1&&Math.abs(mines[i].z-p.z)<.1) dropMine(i); }
  const t=newTower(state.build,c,r,{lv:[0,0,0,0],spent:cost,c,r}); undo.push(t); sfx('build'); buzz(12);
  recomputePaths(); updateGhost(); updateUI();
  if(t.type==='heli') routeAsk(t); else if(t.type==='air'){ routeFlash(t,4500); toast('So kreist das Flugzeug. Andere Flugbahnen kommen mit den Ausbauten.',3800); }      // Heliport: gleich den Schwebepunkt wählen lassen. Flugplatz: Bahn kurz zeigen
  return null;
}
function tryPlace(c,r){ const why=place(c,r); if(why) toast(why); }
/* Regel: ein Hauptpfad bis V, ein Nebenpfad bis II. In einer Fusion kommen keine neuen Pfade dazu. */
function canUp(t,m,p){
  if(!PATHS[t.type] || !PATHS[t.type][p]) return false;
  const tier=m.lv[p], others=m.lv.filter((v,i)=>i!==p&&v>0);
  if(tier>=MAX_TIER) return false;
  if(tier===0 && (t.members.length>1 || others.length>=2)) return false;
  if(tier+1>SIDE_TIER && others.some(v=>v>SIDE_TIER)) return false;
  return true;
}
function upgrade(t,path){
  if(!t.members || TOWERS[t.type].wall) return;
  if(NET.client){ const m0=upMember(t,path); if(m0&&canUp(t,m0,path)){ if(state.gold<upCost(t,m0.lv[path]+1)) toast('Nicht genug Gold'); else { netSend({t:'cmd',a:'up',id:t.id,p:path}); buzz(20); } } return; }
  const m = upMember(t,path);
  if(!m || !canUp(t,m,path)) return;
  const cost=upCost(t,m.lv[path]+1); if(state.gold<cost){ toast('Nicht genug Gold'); return; }
  if(t.discBy) t.discBy.saved=(t.discBy.saved||0)+tierCost(t.type,m.lv[path]+1)-cost;
  state.gold-=cost; m.spent+=cost; m.lv[path]++; buildTowerMesh(t); recalcAll();
  const col=THEME.pathColors[path], p=new THREE.Vector3(t.x,0,t.z), tier=m.lv[path];
  emit({k:'col',x:t.x,z:t.z,c:col}); column(p,col,tier>=4?1.5:1); pulse(p,col,1+tier*.25); burst(new THREE.Vector3(t.x,t.topY,t.z),col,10+tier*4); sfx('up'); buzz(tier>=4?[20,40,30]:20);
  showSel(); updateUI();
}
const refund = t => waveRunning()&&!(hero&&hero.id==='trade')?Math.floor(spentOf(t)*Math.min(1,(DIFFS[state.diff].sellW||.7)+(t.sellUp||0))):spentOf(t);
function removeTower(t){
  craftDrop(t);
  scene.remove(t.group); disposeGroup(t.group); gset(t.c,t.r,null); const i=towers.indexOf(t); if(i>=0) towers.splice(i,1);
  for(const m of t.members.slice(1)) dropBase(m);
  for(let i=mines.length-1;i>=0;i--) if(mines[i].owner===t) dropMine(i);
  if(state.sel===t) state.sel=null; if(state.fuse===t) state.fuse=null;
}
function sell(t,quiet,full){
  if(t.type==='hero') return;
  if(NET.client){ netSend({t:'cmd',a:'sell',id:t.id}); if(state.sel===t){ state.sel=null; showSel(); updateUI(); } return; }
  const g=full?spentOf(t):refund(t); state.gold+=g; floatText(new THREE.Vector3(t.x,t.topY+.2,t.z),'+'+g,THEME.gold,1.1);
  removeTower(t); if(!quiet) sfx('sell');
  showSel(); recomputePaths(); updateGhost(); updateUI();
}
/* ---------- Fusion ---------- */
/* Regel: gleiche Waffe, jeder Turm mit einem Hauptpfad auf Stufe V, verschiedene Hauptpfade, höchstens FUSE_MAX Türme. Preis je Waffe: FUSE_PRICE. */
const fuseCostOf = (type,n) => price(FUSE_PRICE[type][Math.max(0,Math.min(1,n-2))]);      // n = Türme nach der Fusion
const nextFuseCost = t => fuseCostOf(t.type,t.members.length+1);
const hasPaths = t => !!t.members && !!FUSION[t.type] && t.members.every(m=>m.lv.some(v=>v>=MAX_TIER));
const canFuse = (a,b) => a!==b && a.type===b.type && hasPaths(a) && hasPaths(b) && !(mainMask(a)&mainMask(b)) && a.members.length+b.members.length<=FUSE_MAX;
function addBase(owner,m){
  const g=BUILD.base(THEME.pathColors[mMain(m)]), p=cellPos(m.c,m.r); g.position.copy(p); scene.add(g);
  { const dx=owner.x-p.x, dz=owner.z-p.z, L=Math.hypot(dx,dz); if(L>.9){ const cb=mesh(box(.04,.025,L-.7),M(0x1c1d1a,{roughness:.8}),dx/2,.014,dz/2); cb.rotation.y=Math.atan2(dx,dz); cb.castShadow=false; g.add(cb); } }      // Kabel zum Hauptturm
  m.base=g; gset(m.c,m.r,{type:'base',owner,c:m.c,r:m.r,x:p.x,z:p.z});
}
function dropBase(m){ if(m.base){ scene.remove(m.base); disposeGroup(m.base); m.base=null; } gset(m.c,m.r,null); }
function fuse(a,b){
  if(!canFuse(a,b)) return false;
  const fc=fuseCostOf(a.type,a.members.length+b.members.length);
  if(state.gold<fc){ toast(`Die Fusion kostet ${fc} Gold`); return false; }
  if(NET.client){ netSend({t:'cmd',a:'fuse',id:a.id,id2:b.id}); return true; }
  state.gold-=fc; a.earned=(a.earned||0)+(b.earned||0); a.saved=(a.saved||0)+(b.saved||0);
  scene.remove(b.group); disposeGroup(b.group); towers.splice(towers.indexOf(b),1);
  for(const m of b.members){ if(m.base){ const o=gget(m.c,m.r); if(o) o.owner=a; } else addBase(a,m); a.members.push(m); }
  buildTowerMesh(a); recalcAll();
  fuseShow(a); emit({k:'fuse',id:a.id}); sfx('fuse');
  recomputePaths(); showSel(); updateUI(); return true;
}
/* Münzen springen aus der Bank, wenn sie auszahlt */
function coinPop(t,gold){
  if(!t || fx.length>200 || !gold) return; const n=Math.min(HI?9:4,2+Math.round(gold/25)), mat=M(THEME.gold,{metalness:.7,roughness:.3,emissive:THEME.gold,emissiveIntensity:.3});
  for(let i=0;i<n;i++){ const m=new THREE.Mesh(coinGeo,mat), a=Math.random()*TAU, v=.5+Math.random()*.9; m.position.set(t.x,(t.topY||.8)+.05,t.z); m.rotation.set(Math.random()*3,Math.random()*3,0); scene.add(m); fx.push({m,v:new THREE.Vector3(Math.cos(a)*v,3.2+Math.random()*1.6,Math.sin(a)*v),life:.75,max:.75,kind:'p'}); }
}
/* Vorschau vor dem Kauf: was eine Fusion mit jedem möglichen Partner bringt */
function fuseInfo(t){
  const ps=towers.filter(o=>canFuse(t,o)).slice(0,3); if(!ps.length) return '';
  const dps=s=>s&&s.dmg?s.dmg/s.rate:0, base=o=>o.members.length>1?fuseStats(o.type,o.members):lvStats(o.type,o.members[0].lv), bank=TOWERS[t.type].bank;
  return '<div class="fprev">'+ps.map(o=>{ const all=t.members.concat(o.members), f=fuseStats(t.type,all), nm=(FUSION[t.type]||{})[all.reduce((k,m)=>k|1<<mMain(m),0)]||'Fusion', cost=fuseCostOf(t.type,all.length);
    const a=bank?base(t).income+base(o).income:dps(base(t))+dps(base(o)), b=bank?f.income:dps(f);
    return `<div><b>${nm}</b> · ${cost} Gold<br>${a?`${bank?'Einkommen':'Schaden/s'}: ${Math.round(a)} → <b>${Math.round(b)}</b> (+${Math.round((b/a-1)*100)} %)`:`Wirkung +${pct((f.fuseMul-1)/2)} %`}</div>`; }).join('')+'<small>Tippe den Partner auf der Karte an.</small></div>';
}
/* ---------- Fusions-Auftritt: Aufladen, dann Lichtsäule, Schockwellen und Schriftzug ---------- */
const fuseAnims = [];
function fuseShow(t){
  if(!t || !t.members) return; const n=t.members.length, tri=n>=3, col=tri?THEME.gold:THEME.select;
  const orb=new THREE.Mesh(boomGeo,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false})); orb.position.set(t.x,1.1,t.z); orb.scale.setScalar(.05); scene.add(orb);
  fuseAnims.push({t,tri,col,orb,time:0,dur:tri?2:1.5,next:0,after:[]});
}
function fuseTick(dt){
  for(let i=fuseAnims.length-1;i>=0;i--){ const a=fuseAnims[i], t=a.t; a.time+=dt;
    if(!towers.includes(t)){ if(a.orb) scene.remove(a.orb); fuseAnims.splice(i,1); continue; }
    const P=new THREE.Vector3(t.x,1.1,t.z);
    if(a.orb){ const k=Math.min(1,a.time/a.dur); t.group.visible=false; a.orb.scale.setScalar(.08+k*k*(a.tri?.6:.42)+Math.sin(a.time*40)*.012); a.orb.position.y=1.1+k*.5; P.y=a.orb.position.y;
      if(a.time>=a.next){ a.next=a.time+Math.max(.05,.16-k*.1);                                                  // Energie strömt aus allen Fundamenten in die Kugel, immer schneller
        for(const m of t.members){ const c=cellPos(m.c,m.r), from=new THREE.Vector3(c.x+(Math.random()-.5)*.5,.15,c.z+(Math.random()-.5)*.5); beam(from,P,k>.6?0xffffff:a.col,.02+k*.05,.14); if(Math.random()<.5) burst(from,a.col,2); }
        pulse(new THREE.Vector3(t.x,0,t.z),a.col,.6+k*1.6); if(k>.5) shake(2+k*3); }
      if(k>=1){ scene.remove(a.orb); a.orb=null; t.group.visible=true; t.pop=0;                                    // Entladung
        const G=new THREE.Vector3(t.x,0,t.z), T=new THREE.Vector3(t.x,t.topY||1,t.z);
        blast(P,a.tri?4.6:3.2); column(G,0xffffff,a.tri?3.2:2.2); column(G,a.col,a.tri?4.4:3); burst(T,a.col,a.tri?70:40); burst(T,0xffffff,a.tri?30:16); shake(a.tri?20:13); buzz(a.tri?[40,60,40,60,80]:[30,50,60]);
        for(let r=0;r<(a.tri?5:3);r++) a.after.push({at:a.time+r*.13,f:()=>pulse(G,r%2?0xffffff:a.col,2.2+r*1.5)});
        if(a.tri) for(let q=0;q<8;q++){ const an=q/8*TAU; a.after.push({at:a.time+.12+q*.05,f:()=>{ const c=new THREE.Vector3(t.x+Math.sin(an)*1.7,0,t.z+Math.cos(an)*1.7); column(c,a.col,1.3); blast(new THREE.Vector3(c.x,.4,c.z),1.3); }}); }
        fuseBanner(towerName(t),a.tri); a.end=a.time+(a.tri?1.1:.7); }
    } else { for(let q=a.after.length-1;q>=0;q--) if(a.time>=a.after[q].at){ a.after[q].f(); a.after.splice(q,1); } if(a.time>=a.end && !a.after.length) fuseAnims.splice(i,1); } }
}
function fuseBanner(name,tri){
  if(typeof document==='undefined' || state.acting) return; let el=document.getElementById('fban'); if(!el){ el=document.createElement('div'); el.id='fban'; document.body.appendChild(el); }
  el.className=''; el.innerHTML=`<small>${tri?'DREIFACH-FUSION':'FUSION'}</small><b>${name}</b>`; void el.offsetWidth; el.className=tri?'on tri':'on';
}
function split(a){
  if(a.members.length<2) return;
  if(NET.client){ netSend({t:'cmd',a:'split',id:a.id}); return; }
  const rest=a.members.slice(1); a.members=[a.members[0]];
  for(const m of rest){ dropBase(m); const t=newTower(a.type,m.c,m.r,m); column(new THREE.Vector3(t.x,0,t.z),THEME.pathColors[mMain(m)]); }
  buildTowerMesh(a); sfx('sell'); state.fuse=null; recomputePaths(); showSel(); updateUI();
}

/* ---------- Gegner ---------- */
const barBgGeo=new THREE.PlaneGeometry(1,.08), barFgGeo=new THREE.PlaneGeometry(1,.08); barFgGeo.translate(.5,0,0);
const barBgMat=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.55,depthWrite:false});
function makeBar(w){
  const g=new THREE.Group(), bg=new THREE.Mesh(barBgGeo,barBgMat); bg.scale.x=w+.04; bg.scale.y=1.5; g.add(bg);
  const fg=new THREE.Mesh(barFgGeo,new THREE.MeshBasicMaterial({color:THEME.ok})); fg.position.set(-w/2,0,.002); fg.scale.x=w; g.add(fg);
  g.userData={fg,w}; g.visible=false; scene.add(g); return g;
}
function spawnEnemy(q){
  const def=ENEMIES[q.type], b=BUILD.enemy(q.type), from=q.from, sp=(q.sp||0)%SPAWNS.length;
  const e={id:++uid,type:q.type,def,mul:q.hpMul,hp:def.hp*q.hpMul,maxHp:def.hp*q.hpMul,air:!!def.air,camo:!!def.camo,armor:!!def.armor,frostImm:!!def.frostImm,
    pos:from?from.pos.clone():ENTRIES[sp].clone(),cell:from?{...from.cell}:{...SPAWNS[sp]},target:from?{...from.target}:{...SPAWNS[sp]},
    group:b.group,height:b.height,bar:makeBar(b.barW),slowF:1,slowT:0,burn:0,burnT:0,burnB:0,pois:0,poisT:0,mark:0,markT:0,stunT:0,kbT:0,kb:0,immT:0,
    smash:0,vx:0,vz:0,dx:1,dz:0,bob:Math.random()*6,remaining:99,dead:false,yaw:H,
    sh:def.shield?def.hp*q.hpMul*def.shield:0,charge:def.revive?1:0,fogT:0,phase:0,empT:state.time+3};
  if(from){ e.pos.x+=(Math.random()-.5)*.3; e.pos.z+=(Math.random()-.5)*.3; }
  e.group.position.copy(e.pos); scene.add(e.group); enemies.push(e);
  if(def.final){ toast(`Endboss: ${def.name}!`,4200); sfx('boom2'); shake(6); bossBar(e); }
  if(!seen[q.type]){ seen[q.type]=1; save(); if(state.wave>1 && !state.tut && !q.from) toast(`Neu: ${def.name} – ${def.info}`,5200); }       // erstes Auftreten: kurz vorstellen
}
/* Lebensbalken des Endbosses oben am Bildschirm */
let bossEl=null, bossOf=null;
function bossBar(e){ if(!bossEl){ bossEl=document.createElement('div'); bossEl.id='bossbar'; bossEl.innerHTML='<b></b><span><i></i><u></u></span>'; document.body.appendChild(bossEl); } bossOf=e; bossEl.querySelector('b').textContent=e.def.name; bossEl.classList.add('on'); }
function bossTick(){ if(!bossEl) return; const e=bossOf; if(!e || e.dead || !enemies.includes(e)){ bossEl.classList.remove('on'); bossOf=null; return; }
  { const pl=document.getElementById('plist'), pb=pl&&!pl.hidden?pl.getBoundingClientRect().bottom:0; bossEl.style.top=(Math.max(topEl.getBoundingClientRect().bottom,pb)+8)+'px'; } bossEl.querySelector('i').style.width=Math.max(0,e.hp/e.maxHp*100)+'%'; bossEl.querySelector('u').style.width=Math.min(100,e.sh/(e.maxHp*.07)*100)+'%'; }
/* Mitspieler: Abschuss sichtbar machen (Explosion, Rauch, Wrack), wenn ein Gegner aus dem Spielstand verschwindet */
function clientDie(e,lostLife){ if(e.remaining<1.3 && (lostLife || e.hp>e.maxHp*.05)){ removeEnemy(e); return; }                    // am Ziel durchgekommen: kein Abschuss
  const hp=hitPoint(e); burst(hp,THEME.enemies[e.type].color,isBoss(e)?26:10); smoke(hp,isBoss(e)?2.2:BIGS[e.type]?1.4:.8); if(isBoss(e)){ sfx('boom2'); blast(hp,2.4); shake(13); } else { if(BIGS[e.type]) blast(hp,1); sfx('kill'); }
  if(e.def.boom){ blast(hp,e.def.boom*.8); pulse(e.pos,0xff8a3a,e.def.boom); }
  if(e.def.final){ state.bossKill=e.type; prog.boss=prog.boss||{}; prog.boss[e.type]=(prog.boss[e.type]||0)+1; saveProg(); toast(`${e.def.name} besiegt – Orden erhalten!`,4200); blast(hp,3.4); shake(18); for(let i=0;i<4;i++) blast(new THREE.Vector3(hp.x+(Math.random()-.5)*1.6,hp.y,hp.z+(Math.random()-.5)*1.6),1.6); }
  const wreck = HI && !e.air && e.type!=='ghost' && fx.length<200; removeEnemy(e,wreck);
  if(wreck){ const wm=new THREE.MeshStandardMaterial({color:0x1b1a17,roughness:1,transparent:true}), gr=e.group; if(gr.userData.shield) gr.remove(gr.userData.shield);
    gr.traverse(o=>{ if(o.isMesh){ if(o.userData.own && o.material) o.material.dispose(); o.userData.own=false; o.material=wm; o.castShadow=false; } });
    gr.rotation.z=(Math.random()-.5)*.25; gr.rotation.x=(Math.random()-.5)*.18; gr.position.y=-THEME.enemies[e.type].size*.12; fx.push({m:gr,mat:wm,life:3.4,max:3.4,kind:'wreck'}); } }
/* ---------- Flugzeuge und Hubschrauber: starten von ihrer Basis, fliegen eine Bahn und greifen an, was darunter liegt ---------- */
const ORBIT={circle:2.2,big:4.2,eight:2.6};
function routesOf(t){ if(t.type!=='air') return []; const lv=lvOf(t), o=['circle']; if(lv[0]>=2) o.push('eight'); if(lv[1]>=2) o.push('line'); if(lv[2]>=2) o.push('big'); return o; }
function routeAt(t,a){ if(t.route==='eight') return [t.x+Math.sin(a)*3.1, t.z+Math.sin(a)*Math.cos(a)*2.5]; const R=ORBIT[t.route]||2.2; return [t.x+Math.sin(a)*R, t.z+Math.cos(a)*R]; }
/* Wo ist der Gegner in T Sekunden? Bodenfahrzeuge folgen der Strasse, also dem Weg entlang vorhalten statt geradeaus. So trifft die Artillerie auch hinter einer Kurve */
function aheadPos(e,T){ const v=Math.hypot(e.vx||0,e.vz||0); if(e.air || !e.target || v<1e-3) return new THREE.Vector3(e.pos.x+(e.vx||0)*T,0,e.pos.z+(e.vz||0)*T);
  let left=v*T, x=e.pos.x, z=e.pos.z, cur=e.target, g=0;
  while(left>0 && g++<80){ const p=cellPos(cur.c,cur.r), d=Math.hypot(p.x-x,p.z-z); if(d>=left){ if(d>1e-6){ x+=(p.x-x)/d*left; z+=(p.z-z)/d*left; } break; } x=p.x; z=p.z; left-=d; if(same(cur,GOAL)) break; const nx=bestNeighbor(cur.c,cur.r); if(!nx) break; cur=nx; }
  return new THREE.Vector3(x,0,z); }
function craftDrop(t){ for(const c of t.crafts||[]) if(c.m){ scene.remove(c.m); disposeGroup(c.m); c.m=null; } }
function craftMesh(t){ const lv=lvOf(t), n=t.type==='air'&&Math.max(...lv)>=4?2:1; t.crafts=t.crafts||[]; craftDrop(t);
  while(t.crafts.length<n) t.crafts.push({x:t.x,z:t.z,y:.2,yaw:0,cd:0,a:t.crafts.length*Math.PI,land:true}); t.crafts.length=n;
  for(const c of t.crafts){ c.m=BUILD.craft(t.type,lv).group; c.m.position.set(c.x,c.y,c.z); c.m.rotation.y=c.yaw; scene.add(c.m); }
  if(t.type==='air' && !routesOf(t).includes(t.route)) t.route='circle';
  if(t.type==='heli' && t.rx===undefined){ let bd=1e9; t.rx=t.x; t.rz=t.z+1.3; for(let i=0;i<N;i++) if(walk[i] && MAP.mode==='track'){ const p=cellPos(i%COLS,(i/COLS)|0), dq=(p.x-t.x)**2+(p.z-t.z)**2; if(dq<bd){ bd=dq; t.rx=p.x; t.rz=p.z; } } }      // schwebt zuerst über dem nächsten Stück Strecke
  if(t.group.userData.parked) t.group.userData.parked.visible=false; }
/* Hubschrauber ab Stufe III: Schweben, Verfolgung (hängt sich an den vordersten Gegner) oder Pendeln zwischen Punkt A und B */
const HELI_MODES = [['hover','Schweben'],['hunt','Verfolgung'],['patrol','Pendeln']];
const heliModes = t => Math.max.apply(null,lvOf(t))>=3 ? ['hover','hunt','patrol'] : ['hover'];
const heliMode = t => heliModes(t).includes(t.route) ? t.route : 'hover';
function setRoute(t,route,x,z,w){ if(t.type==='air' && routesOf(t).includes(route)) t.route=route; if(t.type==='heli' && heliModes(t).includes(route)) t.route=route;
  if(x!==undefined && isFinite(x) && isFinite(z)){ let dx=x-t.x, dz=z-t.z; const L=Math.hypot(dx,dz), mxL=7; if(L>mxL){ dx*=mxL/L; dz*=mxL/L; } const X=Math.max(-COLS/2,Math.min(COLS/2,t.x+dx)), Z=Math.max(-ROWS/2,Math.min(ROWS/2,t.z+dz));
    if(w===2 && t.type==='heli'){ t.qx=X; t.qz=Z; } else { t.rx=X; t.rz=Z; } }
  for(const c of t.crafts||[]) c.leg=undefined; if(typeof routeShow==='function') routeShow(state.sel); }
function craftStep(t,dt){ const idle=!(waveRunning()||enemies.length>0), heli=t.type==='heli', lv=lvOf(t), n=(t.crafts||[]).length, slow=idle?.55:1; let k=0;      // immer in der Luft: zwischen den Wellen langsamer und höher, gelandet wird nur zur Reparatur
  for(const c of t.crafts||[]){ if(!c.m) continue; const down=c.downT>state.time, home=down; let px, pz;
    if(home){ px=t.x+(heli?0:.12); pz=t.z+(heli||n<2?0:(k?.25:-.25)); }                                                   // eigener Stellplatz je Flugzeug auf der Piste
    else if(heli){ px=t.rx; pz=t.rz; const md=heliMode(t);
      if(md==='hunt'){ let tg=null; for(const e of enemies){ if(e.dead || (e.pos.x-t.x)**2+(e.pos.z-t.z)**2>64) continue; if(!tg||e.remaining<tg.remaining) tg=e; }      // Verfolgung: bleibt am vordersten Gegner im Einsatzgebiet
        if(tg){ let ex=tg.pos.x-t.x, ez=tg.pos.z-t.z; const L=Math.hypot(ex,ez); if(L>7){ ex*=7/L; ez*=7/L; } px=t.x+ex; pz=t.z+ez; } }
      else if(md==='patrol' && t.qx!==undefined){ if(c.leg===undefined) c.leg=0; const ex=c.leg?t.qx:t.rx, ez=c.leg?t.qz:t.rz;                                          // Pendeln: kurz über dem Punkt verweilen, dann zum anderen
        if((ex-c.x)**2+(ez-c.z)**2<.03){ c.wait=(c.wait||0)+dt; if(c.wait>.8){ c.leg=1-c.leg; c.wait=0; } } px=c.leg?t.qx:t.rx; pz=c.leg?t.qz:t.rz; } }
    else { let tg=null; if(lv[0]>=4) for(const e of enemies){ if(e.dead || (e.pos.x-t.x)**2+(e.pos.z-t.z)**2>42) continue; if(!tg||e.remaining<tg.remaining) tg=e; }      // Jagdflieger ab Stufe IV: löst sich von der Bahn
      if(tg){ px=tg.pos.x; pz=tg.pos.z; }
      else if(t.route==='line' && t.rx!==undefined){ if(c.leg===undefined) c.leg=k%2; const ex=c.leg?t.rx:t.x, ez=c.leg?t.rz:t.z; if((ex-c.x)**2+(ez-c.z)**2<.6) c.leg=1-c.leg; px=c.leg?t.rx:t.x; pz=c.leg?t.rz:t.z; }
      else { c.a+=dt*2.8*slow/(ORBIT[t.route]||2.2); const q=routeAt(t,c.a); px=q[0]; pz=q[1]; } }
    const dx=px-c.x, dz=pz-c.z, d=Math.hypot(dx,dz);
    if(heli){ const v=Math.min(2.4*dt,d); if(d>.03){ c.x+=dx/d*v; c.z+=dz/d*v; if(d>.3) c.yaw=lerpAngle(c.yaw,Math.atan2(dx,dz),Math.min(1,dt*5)); } c.land=home&&d<.08; if(c.aimT>state.time && d<=.3) c.yaw=lerpAngle(c.yaw,c.aim,Math.min(1,dt*8));
      c.y+=((c.land?.2:(idle?1.5:1.25)+Math.sin(state.time*2+k)*.04)-c.y)*Math.min(1,dt*2.5); c.m.rotation.set(d>.3&&!c.land?.18:0,c.yaw,0,'YXZ'); }
    else if(home && d<.9){ c.land=c.y<.3; const q=Math.min(1,dt*3); c.x+=dx*q; c.z+=dz*q; c.y+=(.14-c.y)*Math.min(1,dt*3); c.bank=0; c.yaw=lerpAngle(c.yaw,0,Math.min(1,dt*4)); c.m.rotation.set(0,c.yaw,0,'YXZ'); }
    else { c.land=false; let dy=Math.atan2(dx,dz)-c.yaw; dy=Math.atan2(Math.sin(dy),Math.cos(dy)); const turn=Math.max(-3.4*dt,Math.min(3.4*dt,dy)); c.yaw+=turn; const v=2.8*(home&&d<2?.65:slow); c.x+=Math.sin(c.yaw)*v*dt; c.z+=Math.cos(c.yaw)*v*dt;
      c.y+=((home&&d<1.8?.4:idle?1.9:1.5)-c.y)*Math.min(1,dt*1.8); c.bank=(c.bank||0)+((-turn/Math.max(dt,.001)*.2)-(c.bank||0))*Math.min(1,dt*6); c.m.rotation.set(0,c.yaw,c.bank,'YXZ'); }
    c.m.position.set(c.x,c.y,c.z); const ud=c.m.userData; if(ud.rotor) ud.rotor.rotation.y+=dt*(c.land?5:32); for(const p of ud.props||[]) p.rotation.y+=dt*40;
    if(down && HI && Math.random()<dt*8) puff(new THREE.Vector3(c.x,c.y,c.z),.6,0x2a2a2a);                     // angeschossen: zieht eine Rauchfahne zur Basis
    k++; } }
/* Flakpanzer trifft ein Flugzeug: es muss zur Reparatur zurück */
function aaFx(e,t,i){ const c=(t.crafts||[])[i]; if(!c) return; c.downT=state.time+5; const a=hitPoint(e), b=new THREE.Vector3(c.x,c.y,c.z); a.y+=.2; beam(a,b,0xffe9a0,.012,.12); beam(a,b,0xffb347,.03,.25); puff(b,1.4,0x26262a); glow(b,0xffd27a,.6,.12); burst(b,0xffc46b,5); floatText(new THREE.Vector3(b.x,b.y+.3,b.z),'getroffen',0xff9d7a,.9); sfx('shot'); }
function removeEnemy(e,keep){
  unflash(e); e.dead=true; scene.remove(e.bar); if(!keep){ scene.remove(e.group); disposeGroup(e.group); } e.bar.userData.fg.material.dispose();
}
const hitPoint = e => new THREE.Vector3(e.pos.x, (e.air?1.1:0)+e.height*.55, e.pos.z);
/* Panzerung und Tarnung abreissen */
function reveal(e){
  if(!e.camo && !e.armor) return;
  unflash(e); const hp=hitPoint(e);
  if(e.camo){ e.camo=false; const b=e.group.userData.body; if(b) b.material=M(THEME.enemies[e.type].color); floatText(hp,'enttarnt',0xffffff,1.1); }
  if(e.armor){ e.armor=false; const a=e.group.userData.armor; if(a){ e.group.remove(a); disposeGroup(a); } burst(hp,THEME.steel,8); floatText(hp,'Panzer weg',0xffffff,1.1); }
}
const WHITE = new THREE.MeshBasicMaterial({color:0xfff4d6});
function flashEnemy(e){                             // Gegner blitzt beim Treffer kurz hell auf
  const now=performance.now(); if(!e.wh){ if(!HI && enemies.length>45) return; e.mats=[]; e.group.traverse(o=>{ if(o.isMesh && o.material!==WHITE){ e.mats.push(o,o.material); o.material=WHITE; } }); }
  e.wh=now+65;
}
function unflash(e){ if(!e.wh) return; e.wh=0; for(let i=0;i<e.mats.length;i+=2) e.mats[i].material=e.mats[i+1]; e.mats=null; }
const fmtDmg = n => n>=10000?Math.round(n/1000)+'k':n>=1000?(n/1000).toFixed(1)+'k':n>=100?String(Math.round(n/10)*10):String(Math.round(n));
function hitFx(e,dmg,dot){
  if(!dot) flashEnemy(e);
  e.dAcc=(e.dAcc||0)+dmg; if(prefs.dmgNum===false || state.time<(e.dT||0) || e.dAcc<1) return;
  const p=hitPoint(e); p.x+=(Math.random()-.5)*.35; p.y+=.25; floatText(p,fmtDmg(e.dAcc),e.dCrit?0xffd23f:dot?0xffa45c:0xffffff,e.dCrit?1:.72+Math.min(.3,e.dAcc/400));
  e.dAcc=0; e.dCrit=false; e.dT=state.time+(dot?.6:.32);
}
function damage(e,dmg,bonusGold,dot){
  if(e.dead || NET.client) return; if(e.markT>state.time) dmg*=1+e.mark;
  if(e.sh>0){ const k=e.shx||1, a=Math.min(e.sh,dmg*k); e.sh-=a; dmg-=a/k; e.shx=1;                                             // Schild fängt Schaden ab, bis er aufgebraucht ist
    if(e.sh<=0){ const b=e.group.userData.shield; if(b) b.visible=false; floatText(hitPoint(e),'Schild weg',0x7fe0f0,1); pulse(e.pos,0x7fe0f0,.9); }
    else if(state.time>e.immT){ e.immT=state.time+1; floatText(hitPoint(e),'Schild',0x7fe0f0,.8); }
    if(dmg<=0) return; }
  e.hp-=dmg; if(e.hp>0) hitFx(e,dmg,dot);
  if(e.def.phases && e.hp>0 && e.phase<e.def.phases.length && e.hp<=e.maxHp*e.def.phases[e.phase]){ e.phase++;                     // Endboss wechselt die Phase: Schild und Begleiter
    e.sh=e.maxHp*.07; e.burnT=e.poisT=0; pulse(e.pos,THEME.enemies[e.type].accent,3); column(e.pos,THEME.enemies[e.type].accent,2); shake(9); sfx('boom2'); toast(`${e.def.name}: Phase ${e.phase+1} – Schild aufgeladen, Verstärkung!`,3600);
    emit({k:'toast',m:`${e.def.name}: Phase ${e.phase+1} – Schild aufgeladen, Verstärkung!`}); emit({k:'phase',id:e.id});
    for(const tp of e.def.escort||[]) spawnEnemy({type:tp,hpMul:e.mul,from:e}); }
  if(e.hp<=0){
    if(!e.revived && e.type!=='boss' && e.type!=='arv' && e.type!=='mini'){                           // Bergepanzer stellt ein Fahrzeug in seiner Nähe einmal wieder her
      const R=ENEMIES.arv.revive, rv=enemies.find(a=>a.type==='arv'&&!a.dead&&a.charge>0&&(a.pos.x-e.pos.x)**2+(a.pos.z-e.pos.z)**2<=R*R);
      if(rv){ rv.charge--; e.revived=true; e.hp=e.maxHp*.5; e.burnT=e.poisT=0; floatText(hitPoint(e),'geborgen',0xffb300,1.1); column(e.pos,0xffb300,.8); beam(hitPoint(rv),hitPoint(e),0xffb300,.02,.4); return; } }
    let g=Math.max(1,Math.round(e.def.bounty*(DIFFS[state.diff].bounty||1)))+(bonusGold||0)+(HG('hunt')?1+Math.floor(heroLvl()/2):0); const hp=hitPoint(e);
    for(const t of towers){ const s=t.stats; if(s&&s.supBounty){ const dx=e.pos.x-t.x, dz=e.pos.z-t.z; if(dx*dx+dz*dz<=s.range*s.range){ g+=s.supBounty; t.earned=(t.earned||0)+s.supBounty; break; } } }
    if(isBoss(e)) for(const t of towers){ const s=t.stats; if(s&&s.bossGold){ gainTo(t.owner,s.bossGold); t.earned=(t.earned||0)+s.bossGold; floatText(new THREE.Vector3(t.x,t.topY+.3,t.z),'Prämie +'+s.bossGold,THEME.gold,1.5); } }
    gain(g); floatText(hp,'+'+g,THEME.gold,isBoss(e)?1.8:1);
    { const hh=HG('hunt'); if(hh&&hh.placed) fly(hp,new THREE.Vector3(hh.t.x,.9,hh.t.z)); }
    burst(hp,bonusGold?THEME.gold:THEME.enemies[e.type].color,isBoss(e)?26:10);
    smoke(hp,isBoss(e)?2.2:BIGS[e.type]?1.4:.8); if(isBoss(e)){ sfx('boom2'); blast(hp,2.4); shake(13); } else { if(BIGS[e.type]) blast(hp,1); sfx('kill'); }
    const wreck = HI && !e.air && e.type!=='ghost' && fx.length<200;                                     // ausgebranntes Wrack: das Fahrzeug selbst, geschwärzt, bleibt kurz liegen
    if(e.def.final){ state.bossKill=e.type; if(!state.tut){ prog.boss=prog.boss||{}; prog.boss[e.type]=(prog.boss[e.type]||0)+1; saveProg(); toast(`${e.def.name} besiegt – Orden erhalten!`,4200); } blast(hp,3.4); shake(18); for(let i=0;i<4;i++) blast(new THREE.Vector3(hp.x+(Math.random()-.5)*1.6,hp.y,hp.z+(Math.random()-.5)*1.6),1.6); }
    removeEnemy(e,wreck);
    if(wreck){ const wm=new THREE.MeshStandardMaterial({color:0x1b1a17,roughness:1,transparent:true}), gr=e.group; if(gr.userData.shield) gr.remove(gr.userData.shield);
      gr.traverse(o=>{ if(o.isMesh){ if(o.userData.own && o.material) o.material.dispose(); o.userData.own=false; o.material=wm; o.castShadow=false; } });
      gr.rotation.z=(Math.random()-.5)*.25; gr.rotation.x=(Math.random()-.5)*.18; gr.position.y=-THEME.enemies[e.type].size*.12; fx.push({m:gr,mat:wm,life:3.4,max:3.4,kind:'wreck'}); }
    if(e.type==='splitter') for(let i=0;i<3;i++) spawnEnemy({type:'mini',hpMul:e.mul,from:e});
    if(e.def.boom){ const R=e.def.boom; blast(hp,1.6); shake(5); sfx('boom'); for(const o of enemies.slice()){ if(o.dead||o.air) continue; if((o.pos.x-e.pos.x)**2+(o.pos.z-e.pos.z)**2<=R*R) damage(o,e.maxHp*.6,0); } }      // Tankwagen reisst Nachbarn mit
    updateUI();
  }
}
function leak(e){
  state.lives=Math.max(0,state.lives-e.def.lives); if(e.def.final && e.def.lives>=99) toast(`${e.def.name} ist durchgebrochen!`,4000); removeEnemy(e); sfx('leak'); shake(8);
  flashEl.style.transition='none'; flashEl.style.opacity=1; requestAnimationFrame(()=>{flashEl.style.transition='opacity .6s';flashEl.style.opacity=0;});
  updateUI(); if(state.lives<=0) gameOver();
}

/* ---------- Effekte ---------- */
const pGeo=box(.08,.08,.08), shotGeo=new THREE.SphereGeometry(.07,8,6), basicCache={};
const B = c => basicCache[c] || (basicCache[c]=new THREE.MeshBasicMaterial({color:c}));
function burst(pos,color,n){
  for(let i=0;i<n;i++){ const m=new THREE.Mesh(pGeo,B(color)); m.position.copy(pos); scene.add(m);
    fx.push({m,v:new THREE.Vector3((Math.random()-.5)*3,Math.random()*3+1,(Math.random()-.5)*3),life:.5,max:.5,kind:'p'}); }
}
function pulse(pos,color,r){
  const m=new THREE.Mesh(new THREE.RingGeometry(.85,1,32),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.8,depthWrite:false}));
  m.rotation.x=-H; m.position.set(pos.x,.05,pos.z); scene.add(m); fx.push({m,life:.35,max:.35,r,kind:'ring'});
}
function beam(a,b,color,w,life){
  const len=a.distanceTo(b)||.01, m=new THREE.Mesh(new THREE.CylinderGeometry(w||.02,w||.02,len,6),new THREE.MeshBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  m.position.lerpVectors(a,b,.5); m.quaternion.setFromUnitVectors(UP,b.clone().sub(a).normalize()); scene.add(m); fx.push({m,life:life||.16,max:life||.16,kind:'line'});
}
function column(pos,color,k){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,7,16,1,true),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
  m.position.set(pos.x,3.5,pos.z); scene.add(m); fx.push({m,life:.7,max:.7,kind:'col',k:k||1});
}

const boomGeo = new THREE.SphereGeometry(1,14,10);
function blast(pos,r){                               // Feuerball einer Explosion
  if(r>=1.6 && typeof birdScare==='function') birdScare(pos,r);
  if(fx.length>240) return;
  const m=new THREE.Mesh(boomGeo,new THREE.MeshBasicMaterial({color:0xffc46b,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  m.position.set(pos.x,Math.max(.25,pos.y||0),pos.z); m.scale.setScalar(r*.3); scene.add(m); fx.push({m,life:.24,max:.24,kind:'boom',r});
  if(HI){ const c=new THREE.Mesh(boomGeo,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); c.position.copy(m.position); scene.add(c); fx.push({m:c,life:.1,max:.1,kind:'boom',r:r*.55}); }
}
/* ---------- Geschosse: jede Waffe hat ihre eigene Form; Spitze zeigt nach +z, damit lookAt() sie in Flugrichtung dreht ---------- */
const lathe = (pts,n) => { const geo=new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),n||8); geo.rotateX(H); return geo; };
const PGEO = { tracer:(()=>{ const q=new THREE.BoxGeometry(.022,.022,.36); q.translate(0,0,-.1); return q; })(),
  shell:lathe([[0,-.09],[.034,-.09],[.034,.03],[.022,.075],[0,.11]]), bomb:lathe([[0,-.11],[.012,-.11],[.016,-.05],[.028,0],[.038,.045],[.036,.075],[.022,.105],[.008,.125],[0,.14]]), band:lathe([[.0385,.03],[.0395,.05]]), bfin:new THREE.BoxGeometry(.085,.005,.06),      // Mörsergranate: schlanker Tropfen, hinten Leitwerk
  
  dart:lathe([[0,-.17],[.011,-.17],[.013,-.02],[.013,.1],[0,.23]],6), dfin:new THREE.BoxGeometry(.07,.004,.07), dglow:(()=>{ const q=new THREE.BoxGeometry(.03,.03,.6); q.translate(0,0,-.22); return q; })(),      // Pak: Pfeilgeschoss mit Leuchtspur
  fshell:lathe([[0,-.055],[.03,-.055],[.032,.01],[.02,.055],[0,.075]]), ftail:(()=>{ const q=new THREE.BoxGeometry(.028,.028,.3); q.translate(0,0,-.2); return q; })(),                                                    // Flak: kurze, dicke Granate
  rocket:lathe([[0,-.15],[.028,-.15],[.028,.07],[.016,.12],[0,.15]]), fin:new THREE.BoxGeometry(.11,.006,.07), flame:(()=>{ const q=new THREE.ConeGeometry(.03,.2,6); q.rotateX(-H); q.translate(0,0,-.25); return q; })(),
  stick:(()=>{ const q=new THREE.CylinderGeometry(.017,.017,.16,6); q.rotateX(H); return q; })(), strap:new THREE.BoxGeometry(.12,.06,.02), wr1:new THREE.BoxGeometry(.03,.014,.2), wr2:new THREE.TorusGeometry(.03,.012,4,8,4.4),
  wave:new THREE.TorusGeometry(.1,.016,5,18), cone:(()=>{ const q=new THREE.ConeGeometry(.07,.36,6); q.rotateX(H); q.translate(0,0,.18); return q; })(), disc:new THREE.CylinderGeometry(.13,.15,.05,10), mark:(()=>{ const q=new THREE.RingGeometry(.5,.62,28); q.rotateX(-H); return q; })() };
const PMAT = { tracerRed:new THREE.MeshBasicMaterial({color:0xff4a3a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}), tracer:new THREE.MeshBasicMaterial({color:0xffe9a0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}), tracerHot:new THREE.MeshBasicMaterial({color:0xff8a3a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),
  flame:new THREE.MeshBasicMaterial({color:0xffa040,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}), wave:new THREE.MeshBasicMaterial({color:0x8fd0ff,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}) };
function projMesh(kind,big,s){                       // gibt {m, trail: Sekunden zwischen Rauchwölkchen, tk: deren Grösse, grow, wob} zurück
  const brass=M(0xb8923c,{metalness:.7,roughness:.35}), steel=M(0x3b3f3a,{metalness:.5,roughness:.5}), olive=M(0x55624a,{roughness:.7}), red=M(0xa23a2c,{roughness:.6});
  if(kind==='tracer'){ const m=new THREE.Mesh(PGEO.tracer,s.trc?PMAT.tracerRed:s.burn?PMAT.tracerHot:PMAT.tracer); m.scale.set(big*(s.trc?1.25:1),big*(s.trc?1.25:1),(.8+big*.25)*(s.trc?1.7:1)); return {m}; }      // jede fünfte Kugel ist eine rote Leuchtspur
  if(kind==='dart'){ const m=new THREE.Group(), hot=s.mxv>=3; m.add(new THREE.Mesh(PGEO.dart,M(0x2c302c,{metalness:.7,roughness:.3}))); for(let i=0;i<2;i++){ const f=new THREE.Mesh(PGEO.dfin,steel); f.position.z=-.14; f.rotation.z=i*H+H/2; m.add(f); }
    const gl=new THREE.Mesh(PGEO.dglow,hot?PMAT.tracerHot:PMAT.tracer); gl.scale.set(1,1,hot?1.5:1); m.add(gl); const tip=new THREE.Mesh(shotGeo,PMAT.tracer); tip.position.z=.2; tip.scale.setScalar(hot?.55:.38); m.add(tip); m.scale.setScalar(1.25*big); return {m,trail:.03,tk:.28*big}; }
  if(kind==='flak'){ const m=new THREE.Group(), n=s.mxv>=3?2:1; for(let i=0;i<n;i++){ const x=n>1?(i-.5)*.1:0, b=new THREE.Mesh(PGEO.fshell,steel), bd=new THREE.Mesh(PGEO.band,M(0xd9b23a,{roughness:.6,side:THREE.DoubleSide})), tl=new THREE.Mesh(PGEO.ftail,PMAT.tracer); b.position.x=bd.position.x=tl.position.x=x; bd.position.z=-.035; bd.scale.set(.8,.8,1); m.add(b,bd,tl); }
    m.scale.setScalar(1.1*big); return {m}; }                                                                                                                  // ab Stufe III zwei Granaten nebeneinander
  if(kind==='shell'){ if(s.mxv>=3){ const m=new THREE.Group(); m.add(new THREE.Mesh(PGEO.shell,steel)); const bd=new THREE.Mesh(PGEO.band,brass); bd.position.z=-.07; m.add(bd);      // Kanone ab Stufe III: Granate mit Führungsband und Leuchtspur
      const gl=new THREE.Mesh(shotGeo,PMAT.tracerHot); gl.position.z=-.13; gl.scale.set(.75,.75,s.mxv>=5?2.6:1.8); m.add(gl); m.scale.setScalar((1.15+(s.mxv>=5?.2:0))*big); return {m,trail:.07,tk:.4*big}; }
    const m=new THREE.Mesh(PGEO.shell,brass); m.scale.setScalar(.95*big); return {m,trail:.055,tk:.45*big}; }
  if(kind==='mortar'){ const m=new THREE.Group(); m.add(new THREE.Mesh(PGEO.bomb,olive)); m.add(new THREE.Mesh(PGEO.band,M(0xd9b23a,{roughness:.6,side:THREE.DoubleSide}))); for(let i=0;i<2;i++){ const f=new THREE.Mesh(PGEO.bfin,steel); f.position.z=-.085; f.rotation.z=i*H; m.add(f); } m.scale.setScalar(1.25*big); return {m,trail:.075,tk:.3*big,tcol:0x8a8a82}; }
  if(kind==='arty'){ const m=new THREE.Group(), cl=s.cluster>0;                                              // schwere Granate: Körper mit Führungsbändern, glühendes Heck; Streumunition mit gelbem Kopf
    m.add(new THREE.Mesh(PGEO.shell,cl?olive:steel)); for(const z of [-.06,-.035]){ const bd=new THREE.Mesh(PGEO.band,brass); bd.position.z=z-.04; bd.scale.set(.9,.9,1); m.add(bd); }
    if(cl){ const tp=new THREE.Mesh(PGEO.shell,M(0xe0b23a,{roughness:.5})); tp.scale.set(.72,.72,.5); tp.position.z=.06; m.add(tp); }
    const gl=new THREE.Mesh(shotGeo,PMAT.tracerHot); gl.position.z=-.12; gl.scale.set(.9,.9,2.2); m.add(gl); const g2=new THREE.Mesh(shotGeo,PMAT.tracer); g2.position.z=-.1; g2.scale.setScalar(.6); m.add(g2);
    m.scale.setScalar(3.1*big); return {m,trail:.04,tk:1.1*big}; }
  if(kind==='wave'){ const m=new THREE.Mesh(PGEO.wave,PMAT.wave); m.scale.setScalar(.7*big); return {m,grow:3.2}; }
  if(kind==='dyn'){ const m=new THREE.Group(); for(let i=0;i<3;i++){ const st=new THREE.Mesh(PGEO.stick,red); st.position.set((i-1)*.036,i===1?.03:0,0); m.add(st); } m.add(new THREE.Mesh(PGEO.strap,steel)); const sp=new THREE.Mesh(shotGeo,PMAT.tracer); sp.position.set(0,.03,.1); sp.scale.setScalar(.45); m.add(sp); m.scale.setScalar(big); return {m,tumble:9,trail:.07,tk:.3}; }
  if(kind==='wrench'){ const m=new THREE.Group(), st=M(THEME.steel,{metalness:.6,roughness:.35}); m.add(new THREE.Mesh(PGEO.wr1,st)); for(const z of [-.1,.1]){ const r=new THREE.Mesh(PGEO.wr2,st); r.position.z=z; m.add(r); } m.scale.setScalar(big); return {m,tumble:14}; }
  if(kind==='coin'){ const m=new THREE.Mesh(coinGeo,M(THEME.gold,{metalness:.7,roughness:.3})); m.scale.setScalar(.9*big); return {m,tumble:16}; }
  if(kind==='bolt'){ const m=new THREE.Mesh(PGEO.shell,M(THEME.steel,{metalness:.6,roughness:.35})); m.scale.set(.5*big,.5*big,.9*big); return {m}; }
  if(kind==='flare'){ const c=s.fcol||0xffffff, mat=PMAT['f'+c]||(PMAT['f'+c]=new THREE.MeshBasicMaterial({color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})), m=new THREE.Group(), a=new THREE.Mesh(shotGeo,mat), t=new THREE.Mesh(PGEO.tracer,mat); a.scale.setScalar(.9); m.add(a,t); m.scale.setScalar(big); return {m}; }
  const m=new THREE.Group(), b=new THREE.Mesh(PGEO.rocket,olive); m.add(b); for(let i=0;i<2;i++){ const f=new THREE.Mesh(PGEO.fin,red); f.position.z=-.12; f.rotation.z=i*H; m.add(f); } m.add(new THREE.Mesh(PGEO.flame,PMAT.flame)); m.scale.setScalar(big); return {m,trail:.028,tk:.85*big,wob:1.6,tcol:0xe6e6e0,tlife:.95};      // Rakete: dichte weisse Rauchfahne, die kurz stehen bleibt
}
function glow(pos,col,r,life){ if(fx.length>220) return; const m=new THREE.Mesh(boomGeo,new THREE.MeshBasicMaterial({color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); m.position.copy(pos); m.scale.setScalar(r*.3); scene.add(m); fx.push({m,life,max:life,kind:'boom',r}); }      // kurzes Aufleuchten
function puff(pos,k,col,life){                       // ein einzelnes Rauch- oder Staubwölkchen
  if(fx.length>200) return; life=life||.5; const m=new THREE.Mesh(shotGeo,new THREE.MeshBasicMaterial({color:col||0x5a5a54,transparent:true,opacity:.45,depthWrite:false}));
  m.position.copy(pos); scene.add(m); fx.push({m,life,max:life,kind:'smoke',k:(k||1)*1.6});
}
const DUST = { wueste:0xc8a66a, winter:0xe6edf2, ruine:0x7c7c74 };
const dustCol = () => DUST[MAP&&MAP_THEME_OF[MAP.id]] || 0x7a6848;
function dust(at,n,k){                               // Einschlag je Untergrund: Staub, Schnee oder Wasserspritzer
  const c=Math.round(at.x+(COLS-1)/2), r=Math.round(at.z+(ROWS-1)/2), wet=inside(c,r) && water[idx(c,r)], col=wet?0xbfe6ff:dustCol();
  for(let i=0;i<n;i++){ const m=new THREE.Mesh(pGeo,B(col)); m.position.set(at.x,.08,at.z); m.scale.setScalar(.7); scene.add(m); fx.push({m,v:new THREE.Vector3((Math.random()-.5)*2.4*k,(wet?3:1.6)*k+Math.random()*1.5,(Math.random()-.5)*2.4*k),life:.42,max:.42,kind:'p'}); }
  if(HI && n>2) puff(new THREE.Vector3(at.x,.18,at.z),k*1.3,col);
}
const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function shake(px){ if(prefs.shake===false || calm || state.acting) return; view.shk=Math.max(view.shk,px); }
function flash(pos,k,yaw,heavy){                     // Mündungsfeuer: heller Kern, dazu eine Stichflamme in Schussrichtung; schwere Waffen rauchen
  const mk=(geo,col)=>{ const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); m.position.copy(pos); scene.add(m); return m; };
  fx.push({m:mk(shotGeo,0xfff3c8),life:.06,max:.06,kind:'flash',k:k*(heavy?.9:.55)});
  if(yaw!=null){ const c=mk(PGEO.cone,heavy?0xffb050:0xffd070); c.rotation.y=yaw; fx.push({m:c,life:heavy?.09:.05,max:heavy?.09:.05,kind:'flash',k:k*(heavy?.75:.42)}); }
  if(heavy && HI) puff(pos,k*.9);
}
function smoke(pos,k){                               // Rauchwolke
  if(fx.length>220) return;
  for(let i=0;i<3;i++){ const m=new THREE.Mesh(shotGeo,new THREE.MeshBasicMaterial({color:0x4a4a44,transparent:true,opacity:.5,depthWrite:false}));
    m.position.set(pos.x+(Math.random()-.5)*.3,(pos.y||.2)+Math.random()*.2,pos.z+(Math.random()-.5)*.3); scene.add(m); fx.push({m,life:.8,max:.8,kind:'smoke',k:(k||1)*(2+Math.random()*2)}); }
}
const ftCache = {}; let ftN = 0;
function floatText(pos,text,color,size){            // schwebende Zahl, z.B. «+3» Gold
  if(fx.length>260) return;
  const key=text+'|'+color; let tex=ftCache[key];
  if(!tex && ++ftN>420){ ftN=0; for(const k in ftCache){ if(!fx.some(f=>f.kind==='txt'&&f.m.material.map===ftCache[k])){ ftCache[k].dispose(); delete ftCache[k]; } } }
  if(!tex){ const cv=document.createElement('canvas'); cv.width=192; cv.height=64; const x=cv.getContext('2d');
    x.font='800 40px Rubik, system-ui, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
    x.lineWidth=8; x.strokeStyle='#0b0f16'; x.strokeText(text,96,34); x.fillStyle=hex(color); x.fillText(text,96,34); tex=ftCache[key]=new THREE.CanvasTexture(cv); }
  const k=size||1, m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
  m.scale.set(1.2*k,.4*k,1); m.position.copy(pos); m.renderOrder=7; scene.add(m); fx.push({m,life:1,max:1,kind:'txt'});
}
const coinGeo = new THREE.CylinderGeometry(.08,.08,.03,10);
function fly(a,b){ const m=new THREE.Mesh(coinGeo,B(THEME.gold)); m.position.copy(a); scene.add(m); fx.push({m,a:a.clone(),b,life:.55,max:.55,kind:'fly'}); }

/* ---------- Schiessen ---------- */
function muzzle(t){ const y=t.yaw; if(t.offs && t.offs.length){ const o=t.offs[t.mzI=((t.mzI||0)+1)%t.offs.length]; return new THREE.Vector3(t.x+Math.sin(y)*o.l+Math.cos(y)*o.x,o.y,t.z+Math.cos(y)*o.l-Math.sin(y)*o.x); }      // Fusion: reihum aus jedem Lauf
  const l=t.mlen||.3; return new THREE.Vector3(t.x+Math.sin(y)*l,t.muzzleY,t.z+Math.cos(y)*l); }
/* Ein Treffer: prüft Panzerung, rechnet Boni und wendet alle Effekte des Turms an */
function hit(e,s,area,mult){
  if(e.dead || NET.client) return;
  if(e.armor && !s.ap && !area){
    if(s.shred) reveal(e);
    else { if(state.time>e.immT){ e.immT=state.time+1.2; floatText(hitPoint(e),'Panzer!',0xb8c0cc,.9); } return; } }
  let d=s.dmg*(mult||1);
  if(s.big && BIGS[e.type]) d*=s.big;
  if(s.crit && Math.random()<s.crit){ d*=3; e.dCrit=true; e.dT=0; burst(hitPoint(e),0xffffff,3); }
  applyEffects(e,s); e.shx=s.shieldX||1; damage(e,d,s.bounty);
  if(s.exec && !e.dead && e.type!=='boss' && e.hp<e.maxHp*s.exec){ floatText(hitPoint(e),'erledigt',THEME.bad,1); damage(e,e.hp*2+1,s.bounty); }
}
function applyEffects(e,s){
  const cold = !e.frostImm || !s.frosty;
  if(s.slow && !e.frostImm){ e.slowF=Math.min(e.slowF,1-s.slow); e.slowT=state.time+s.dur; }
  if(s.stun && cold && !e.def.final && state.time>e.stunT+1.5 && Math.random()<s.stun) e.stunT=state.time+(isBoss(e)?.3:1);   // nach einer Betäubung kurz immun
  if(s.burn){ e.burn=Math.max(e.burnT>state.time?e.burn:0,s.burn); e.burnT=state.time+2.5; e.burnB=s.bounty; }
  if(s.pois){ e.pois=Math.max(e.poisT>state.time?e.pois:0,s.pois); e.poisT=state.time+4; }
  if(s.mark){ e.mark=Math.max(e.markT>state.time?e.mark:0,s.mark); e.markT=state.time+3; }
  if(s.knock && !e.air && !BIGS[e.type] && state.time>e.kbT+1.5){ e.kbT=state.time+.2; e.kb=s.knock; }                // grosse Gegner sind standfest
  if(s.shred) reveal(e);
}
/* ---------- Streubomben: sichtbare Bomblets fliegen im Bogen auseinander und schlagen einzeln ein ---------- */
const bomblets = [], blGeo = new THREE.SphereGeometry(.055,7,5), blMat = new THREE.MeshBasicMaterial({color:0xffc24a}), blMat2 = new THREE.MeshBasicMaterial({color:0x2a2c28});
/* Effekt-Budget: je mehr gleichzeitig fliegt, desto sparsamer wird die Optik. 0 = alles, 1 = ohne Rauch und Funken, 2 = nur noch das Nötigste. Der Schaden bleibt immer gleich. */
const fxLoad = () => { if(window.fxLoad0) return 0; const n=shots.length+bomblets.length*.5+fx.length*.5; return n>150?2:n>80?1:0; };
function clusterBurst(at,s,col,mult){
  const n=s.cluster|0; if(fxLoad()>=2 || bomblets.length>40){ if(!NET.client) for(let i=0;i<n;i++){ const an=i/n*TAU+Math.random(), r=.7+Math.random()*.5; for(const e of enemies){ if(e.dead || (e.air&&!s.air)) continue; const dx=e.pos.x-(at.x+Math.cos(an)*r), dz=e.pos.z-(at.z+Math.sin(an)*r); if(dx*dx+dz*dz<=.49) hit(e,s,true,mult); } }
    pulse(at,col,1.6); blast(new THREE.Vector3(at.x,.2,at.z),1.3); return; }                                                                                     // sehr viel los: ein gemeinsamer Einschlag statt einzelner Bomblets glow(new THREE.Vector3(at.x,.5,at.z),0xffd27a,.5,.1);
  for(let i=0;i<n;i++){ const an=i/n*TAU+Math.random()*.5, r=.75+Math.random()*.55, m=new THREE.Group(), b=new THREE.Mesh(blGeo,blMat2), c=new THREE.Mesh(blGeo,blMat); c.scale.set(1.08,.4,1.08); m.add(b,c); m.position.set(at.x,.35,at.z); scene.add(m);
    bomblets.push({m,x0:at.x,z0:at.z,x1:at.x+Math.cos(an)*r,z1:at.z+Math.sin(an)*r,t:0,T:.38+Math.random()*.22,h:.9+Math.random()*.5,s,col,mult,tt:0}); }
}
function bombletTick(dt){
  for(let i=bomblets.length-1;i>=0;i--){ const b=bomblets[i]; b.t+=dt; const u=Math.min(1,b.t/b.T); b.m.position.set(b.x0+(b.x1-b.x0)*u,.35*(1-u)+4*b.h*u*(1-u),b.z0+(b.z1-b.z0)*u); b.m.rotation.x+=dt*14; b.m.rotation.z+=dt*9;
    if(HI && !fxLoad() && (b.tt-=dt)<=0){ b.tt=.05; puff(b.m.position.clone(),.35,0xd8c8a8); }
    if(u>=1){ const p=new THREE.Vector3(b.x1,0,b.z1); if(!NET.client) splashAt(p,.7,b.s,b.col,b.mult); else pulse(p,b.col,.7); blast(new THREE.Vector3(b.x1,.2,b.z1),.8); if(!fxLoad()){ glow(p,0xffb347,.45,.1); if(HI) dust(p,2,.6); }
      scene.remove(b.m); bomblets.splice(i,1); } }
}
/* Brandfleck am Boden, der langsam verblasst */
function scorch(at,r){ if(fxLoad()) return; const m=new THREE.Mesh(new THREE.CircleGeometry(1,18),new THREE.MeshBasicMaterial({color:0x14100a,transparent:true,opacity:.5,depthWrite:false})); m.rotation.x=-H; m.position.set(at.x,.022,at.z); m.scale.setScalar(r); scene.add(m); fx.push({m,life:6,max:6,kind:'scorch'}); }
function splashAt(at,rad,s,col,mult){
  for(const e of enemies){ if(e.dead || (e.air&&!s.air) || (s.airOnly&&!e.air)) continue;
    const dx=e.pos.x-at.x, dz=e.pos.z-at.z; if(dx*dx+dz*dz<=rad*rad) hit(e,s,true,mult); }
  pulse(at,col,rad);
}
function chainFrom(e,s,mult){
  let last=e; const used=[e];
  for(let i=0;i<s.chain;i++){ let best=null, bd=2.9;
    for(const o of enemies){ if(o.dead||used.includes(o)||(o.air&&!s.air)) continue; const dx=o.pos.x-last.pos.x, dz=o.pos.z-last.pos.z, d=dx*dx+dz*dz; if(d<bd){ bd=d; best=o; } }
    if(!best) break; beam(hitPoint(last),hitPoint(best),0x9fd8ff,.03,.2); hit(best,s,false,(mult||1)*.5); used.push(best); last=best; }
}
function fire(t,e,o){
  const cr=!!o&&o!==t, d=TOWERS[t.type], s=t.stats, col=THEME.towers[t.type].shot, from=cr?new THREE.Vector3(o.x,o.y-.06,o.z):muzzle(t), big=1+t.mx*.16+(t.members.length-1)*.2, fy=cr?Math.atan2(e.pos.x-o.x,e.pos.z-o.z):t.yaw;
  if(cr){ o.aim=fy; o.aimT=state.time+.5; } if(t.type==='sub') t.surfT=state.time+1.6;
  const heavy=t.type==='gun'||t.type==='mortar'||t.type==='arty'||t.type==='rocket'||t.type==='sniper'||t.type==='pak';
  let mult=1; if(!d.cone && t.type!=='frost' && t.type!=='tesla') flash(from,cr?big*.7:big,fy,heavy); t.kick=1;
  if(t.type==='mortar'){ const up=from.clone(); up.y+=.18; flash(up,big*.8,null,true); smoke(from,.45*big); if(HI){ for(let i=0;i<4;i++){ const an=i*H+t.yaw; puff(new THREE.Vector3(t.x+Math.sin(an)*.3,.06,t.z+Math.cos(an)*.3),.8); } } }      // Mörser: Stichflamme nach oben, Rauch aus dem Rohr, Staub um die Bodenplatte
  if(HI&&t.type==='rapid'&&Math.random()<.6){ const m=new THREE.Mesh(pGeo,B(0xc9a23c)), a=t.yaw+H; m.position.set(t.x,t.muzzleY,t.z); m.scale.set(.35,.35,.7); scene.add(m); fx.push({m,v:new THREE.Vector3(Math.sin(a)*1.6,2.2+Math.random(),Math.cos(a)*1.6),life:.45,max:.45,kind:'p'}); }      // Hülse fliegt seitlich weg
  { const sm=heroes.find(h=>h.id==='smith'&&h.placed&&near(h,t.x,t.z,HERO_AURA)); if(sm){ mult*=1.15+.02*heroLvl(); if(sm.buffT>state.time) mult*=2; } }
  for(const h of heroes) if(h.art.tdmg && h.placed && near(h,t.x,t.z,HERO_AURA)){ mult*=1+h.art.tdmg; break; }      // Set Artillerist      // Waffenmeisterin
  if(s.ramp){ if(t.rampE===e) t.rampV=Math.min(s.ramp,(t.rampV||0)+s.ramp/12); else { t.rampE=e; t.rampV=0; } mult+=t.rampV; }
  if(d.cone){                                              // Flammenwerfer: trifft alles im Kegel vor der Düse
    const half=d.cone+(s.wide||0), fx_=Math.sin(t.yaw), fz=Math.cos(t.yaw);
    for(const o of enemies){ if(o.dead || (o.air&&!s.air)) continue; const dx=o.pos.x-t.x, dz=o.pos.z-t.z, dd=Math.hypot(dx,dz); if(dd>s.range+.2) continue;
      if(dd<.3 || Math.acos(Math.max(-1,Math.min(1,(dx*fx_+dz*fz)/dd)))<=half) hit(o,s,true,mult); }
    if(s.chain && !e.dead) chainFrom(e,s,mult);
    for(let i=0;i<(HI?5:2);i++){ const m=new THREE.Mesh(shotGeo,new THREE.MeshBasicMaterial({color:0xffd060,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})), an=t.yaw+(Math.random()-.5)*half*1.5, sp=s.range*(2.2+Math.random()*1.4); m.position.copy(from); scene.add(m);
      fx.push({m,v:new THREE.Vector3(Math.sin(an)*sp,.5+Math.random()*.8,Math.cos(an)*sp),life:.36,max:.36,kind:'flame',k:1+big*.5+Math.random()*.6}); }                                       // Feuerstrahl: Flammen werden grösser und dunkler
    sfx('flame'); return;
  }
  if(d.hitscan){
    let end=hitPoint(e); const first=end.clone(); hit(e,s,false,mult);
    if(s.pierce){
      const dx=e.pos.x-t.x, dz=e.pos.z-t.z, L=Math.hypot(dx,dz)||1, ux=dx/L, uz=dz/L, maxL=s.range*1.3; let n=0;
      for(const o of enemies){ if(n>=s.pierce) break; if(o===e||o.dead) continue;
        const px=o.pos.x-t.x, pz=o.pos.z-t.z, al=px*ux+pz*uz; if(al<0||al>maxL) continue;
        if(Math.abs(px*uz-pz*ux)<.45){ hit(o,s,false,mult); n++; } }
      end=new THREE.Vector3(t.x+ux*maxL,end.y,t.z+uz*maxL);
    }
    if(s.splash) splashAt(first,s.splash,s,THEME.towers[t.type].color,mult*.5);
    if(s.chain) chainFrom(e,s,mult);
    if(t.type==='tesla'){ let p0=from.clone(); const n=HI?5:3; for(let i=1;i<=n;i++){ const p1=from.clone().lerp(end,i/n); if(i<n){ p1.x+=(Math.random()-.5)*.28; p1.y+=(Math.random()-.5)*.22; p1.z+=(Math.random()-.5)*.28; } beam(p0,p1,0xdff3ff,.012+.006*big,.11); beam(p0,p1,0x6fc8ff,.03+.01*big,.2); p0=p1; }      // gezackter Blitz
      if(t.mx>=3 && HI){ const mid=from.clone().lerp(end,.5), f1=mid.clone().add(new THREE.Vector3((Math.random()-.5)*.7,.1+Math.random()*.4,(Math.random()-.5)*.7)); beam(mid,f1,0x9fd8ff,.012,.12); }      // ab Stufe III ein Seitenast
      glow(from,0xbfe8ff,.32+.06*big,.1); burst(from,0xdff3ff,HI?2:1); glow(end,0x8fd0ff,.5,.14); burst(end,0xbfe8ff,HI?3:1); sfx('zap'); return; }
    beam(from,end,0xfff6d8,.006+.004*big,.09); beam(from,end,0xffd890,.014+.01*big,.34); dust(first,HI?3:1,.8); if(!fxLoad()){ glow(first,0xfff2c0,.34+.05*big,.1); glow(from,0xffe2a0,.22,.07); } sfx('zap'); return;      // heller Strich mit Nachleuchten
  }
  const kind = d.arc ? (t.type==='sub'?'rocket':d.flight?'arty':'mortar') : cr ? (s.ap?'rocket':s.splash?'mortar':'tracer') : t.type==='rocket'?'rocket' : t.type==='frost'?'wave' : t.type==='pak'?'dart' : t.type==='flak'?'flak' : (t.type==='mg'||t.type==='rapid')?'tracer' : 'shell';
  s.mxv=t.mx; s.trc=kind==='tracer'&&!cr&&((t.shotN=(t.shotN||0)+1)%5===0)?1:0; const P=projMesh(kind,cr?big*.8:big,s), m=P.m; m.position.copy(from); m.rotation.y=fy; scene.add(m);
  const sh={m,s,col:dustCol(),big,mult,aim:true,trail:HI?P.trail:0,tk:P.tk,tcol:P.tcol,tlife:P.tlife,grow:P.grow,wob:P.wob,kind};
  if(d.arc){ const T=d.flight||.85; Object.assign(sh,{arc:true,from,to:aheadPos(e,T),t:0,T,h:t.type==='sub'?2.6:d.flight?4.2:1.6}); sfx(d.flight&&t.type!=='sub'?'gl2':'gl');
    if(d.flight && t.type!=='sub'){ const mk=new THREE.Mesh(PGEO.mark.clone(),new THREE.MeshBasicMaterial({color:0x1a1208,transparent:true,opacity:0,depthWrite:false})); mk.position.set(sh.to.x,.02,sh.to.z); scene.add(mk); fx.push({m:mk,life:T,max:T,kind:'aim',k:.7+s.splash*.5});
      const m2=new THREE.Mesh(PGEO.mark.clone(),new THREE.MeshBasicMaterial({color:0xff7a3a,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); m2.position.set(sh.to.x,.03,sh.to.z); scene.add(m2); fx.push({m:m2,life:T,max:T,kind:'aim',k:.45+s.splash*.3}); }
    else if(t.type!=='sub' && !fxLoad()){ const mk=new THREE.Mesh(PGEO.mark.clone(),new THREE.MeshBasicMaterial({color:0x1a1208,transparent:true,opacity:0,depthWrite:false})); mk.position.set(sh.to.x,.02,sh.to.z); scene.add(mk); fx.push({m:mk,life:T,max:T,kind:'aim',k:.3+(s.splash||1)*.3}); } }   // Schatten kündigt den Einschlag an, beim Mörser kleiner
  else { Object.assign(sh,{target:e,last:hitPoint(e),speed:d.speed}); sfx(t.type==='gun'&&t.mx>=3?'heavy':(t.type==='mg'||t.type==='rapid'||cr)?'ak':t.type==='rocket'?'gl':'shot'); }
  shots.push(sh);
}
function impact(sh,at){
  if(sh.kind==='flak'){ puff(at,1.5,0x26262a); if(HI) puff(new THREE.Vector3(at.x+.15,at.y+.1,at.z-.1),1.1,0x3a3a3e); glow(at,0xffd27a,.5,.1);       // Sprengwolke der Flak mit Splittern nach allen Seiten
    for(let i=0;i<(HI?7:3);i++){ const q=new THREE.Mesh(pGeo,B(0xffc46b)), a=Math.random()*TAU, u=Math.random()*2-1, r=Math.sqrt(1-u*u), v=2.2+Math.random()*1.6; q.position.copy(at); q.scale.setScalar(.5); scene.add(q); fx.push({m:q,v:new THREE.Vector3(Math.cos(a)*r*v,u*v+1,Math.sin(a)*r*v),life:.3,max:.3,kind:'p'}); } }
  if(sh.kind==='dart'){ const dir=new THREE.Vector3(0,0,1).applyQuaternion(sh.m.quaternion); glow(at,0xfff0c0,.45+.1*sh.big,.09);                                 // Pak: Funkenfächer in Schussrichtung
    for(let i=0;i<(HI?8:3);i++){ const q=new THREE.Mesh(pGeo,B(i%3?0xffd27a:0xffffff)), v=2.5+Math.random()*3; q.position.copy(at); q.scale.set(.4,.4,1.2); scene.add(q); fx.push({m:q,v:new THREE.Vector3(dir.x*v+(Math.random()-.5)*2.2,1+Math.random()*2.2,dir.z*v+(Math.random()-.5)*2.2),life:.32,max:.32,kind:'p'}); } }
  const s=sh.s;
  if(s.splash){
    splashAt(at,s.splash,s,sh.col,sh.mult); if(s.splash>=.8) blast(at,Math.min(1.7,s.splash*.6)); if(sh.arc) shake(sh.h>3?7:2+sh.big*1.5); if(sh.arc) smoke(new THREE.Vector3(at.x,.2,at.z),sh.big); dust(at,HI?5:2,Math.min(1.6,.7+s.splash*.4)); if(sh.big>1.4 && sh.arc) sfx('boom');
    if(sh.arc && sh.h>3){ pulse(at,0xffffff,s.splash*1.5+.4); glow(at,0xffe2a0,1.1+s.splash*.5,.14); scorch(at,.5+s.splash*.45);                       // Artillerie: Druckwelle, Erdfontäne, Brandfleck
      if(!fxLoad()) for(let i=0;i<(HI?7:3);i++){ const q=new THREE.Mesh(pGeo,B(i%2?0x5a4a34:0x8a7650)), a=Math.random()*TAU, v=1.2+Math.random()*1.6; q.position.set(at.x,.1,at.z); q.scale.setScalar(1.6+Math.random()); scene.add(q); fx.push({m:q,v:new THREE.Vector3(Math.cos(a)*v,3.5+Math.random()*3,Math.sin(a)*v),life:.6,max:.6,kind:'p'}); } }
    if(s.cluster) clusterBurst(at,s,sh.col,sh.mult*.45);
  } else if(sh.target && !sh.target.dead){ hit(sh.target,s,false,sh.mult); if(s.chain) chainFrom(sh.target,s,sh.mult); if(HI && sh.kind==='shell') dust(at,2,.6); }
}

/* ---------- Spezialist ---------- */
function makeHero(id,pid,auto,art){
  const h = { id, pid, art:art||NO_ART(), am:1+(art?art.aura:0), def:HEROES[id], placed:false, cd:0, auto:!!auto, buffT:0, gest:0, rec:0, yaw:0, yawT:0, acd:0, lvl:1, rig:null, t:{type:'hero',c:-1,r:-1,x:0,z:0,group:null} };
  h.t.h = h; return h;
}
function nearHero(x,z,r){ if(!hero||!hero.placed) return false; const dx=x-hero.t.x, dz=z-hero.t.z; return dx*dx+dz*dz<=r*r; }
const heroPower = () => 1+.35*(heroLvl()-1);
/* Der Spezialist greift selbst an: schwach, aber er sieht Getarnte und durchschlägt Panzerung */
function heroAttack(dt){
  if(!hero.placed) return; hero.acd-=dt;
  let best=null; for(const e of enemies){ if(e.dead||!nearHero(e.pos.x,e.pos.z,HERO_RANGE)) continue; if(!best||e.remaining<best.remaining) best=e; }
  if(!best) return;
  hero.yawT=Math.atan2(best.pos.x-hero.t.x,best.pos.z-hero.t.z);
  if(hero.acd>0) return;
  const hunt=hero.id==='hunt', ice=hero.id==='ice', col=THEME.heroes[hero.id], from=new THREE.Vector3(hero.t.x,.8,hero.t.z);
  const s={dmg:(hunt?14:hero.id==='demo'?9:6)*heroPower()*(1+hero.art.dmg),ap:1,see:1,air:1,bounty:0,slow:ice?.2:0,dur:1,frosty:ice,splash:hero.id==='demo'?1:0,cluster:0};
  hero.acd=(hunt?1.6:1.1)*(1-hero.art.rate); hero.rec=.3;
  if(hunt){ const hp=hitPoint(best); beam(from,hp,0xfff6d8,.008,.09); beam(from,hp,0xffd890,.018,.32); flash(from,.9,hero.yawT,false); hit(best,s,false,1); sfx('zap'); }
  else { const K={demo:'dyn',cmd:'flare',ice:'wave',smith:'wrench',scout:'flare',eng:'bolt',trade:'coin'}[hero.id]||'tracer'; s.fcol=hero.id==='scout'?0x9dff7a:0x7fb0ff;
    const P=projMesh(K,K==='wave'?.6:1.1,s), m=P.m; m.position.copy(from); scene.add(m);
    shots.push({m,s,col:dustCol(),big:1,mult:1,aim:!P.tumble,tumble:P.tumble,grow:P.grow,trail:HI?P.trail:0,tk:P.tk,kind:K,target:best,last:hitPoint(best),speed:hero.id==='scout'?16:K==='wave'?9:11}); sfx('shot'); }
}
function useAbility(target){
  if(!hero || hero.cd>0 || state.over) return false;
  if(NET.client){ if(hero.id==='cmd'&&!target) return false; netSend({t:'cmd',a:'abil',x:target?target.x:null,z:target?target.z:null}); return true; }
  const L=heroLvl(), k=heroPower()*(1+hero.art.abil), col=THEME.heroes[hero.id];
  if(hero.id==='cmd'){
    if(!target) return false;
    for(const e of enemies){ if(e.dead) continue; const dx=e.pos.x-target.x, dz=e.pos.z-target.z; if(dx*dx+dz*dz<=3.6) damage(e,170*k); }
    column(target,col,2.2); pulse(target,col,1.9); pulse(target,0xffffff,1.2); burst(new THREE.Vector3(target.x,.4,target.z),0xffb347,30); blast(target,2); shake(10); sfx('boom2');
    if(hero.placed) hero.yawT=Math.atan2(target.x-hero.t.x,target.z-hero.t.z);
  }
  if(hero.id==='eng'){
    if(!hero.placed){ toast('Platziere zuerst den Ingenieur'); return false; }
    hero.buffT=state.time+6+L*.5; pulse(new THREE.Vector3(hero.t.x,0,hero.t.z),col,3.2); column(new THREE.Vector3(hero.t.x,0,hero.t.z),col,1.5);
    for(const t of towers) if(t.stats&&t.stats.dmg&&nearHero(t.x,t.z,3.2)) column(new THREE.Vector3(t.x,0,t.z),col,.7);
  }
  if(hero.id==='ice'){
    for(const e of enemies){ if(e.dead||e.frostImm||e.def.final) continue; e.stunT=Math.max(e.stunT,state.time+(isBoss(e)?.8:2.5+.2*L)); pulse(e.pos,col,.6); }
    if(hero.placed) column(new THREE.Vector3(hero.t.x,0,hero.t.z),col,2);
  }
  if(hero.id==='hunt'){
    let best=null; for(const e of enemies) if(!e.dead && (!best||e.hp>best.hp)) best=e;
    if(!best) return false;
    const hp=hitPoint(best), from=hero.placed?new THREE.Vector3(hero.t.x,.8,hero.t.z):new THREE.Vector3(hp.x,9,hp.z);
    if(hero.placed) hero.yawT=Math.atan2(hp.x-hero.t.x,hp.z-hero.t.z);
    beam(from,hp,THEME.gold,.07,.35); burst(hp,THEME.gold,18); damage(best,460*k,5);
  }
  if(hero.id==='smith'){
    if(!hero.placed){ toast('Platziere zuerst die Waffenmeisterin'); return false; }
    hero.buffT=state.time+6+L*.5; pulse(new THREE.Vector3(hero.t.x,0,hero.t.z),col,HERO_AURA); column(new THREE.Vector3(hero.t.x,0,hero.t.z),col,1.5);
    for(const t of towers) if(t.stats&&t.stats.dmg&&nearHero(t.x,t.z,HERO_AURA)) column(new THREE.Vector3(t.x,0,t.z),col,.7);
  }
  if(hero.id==='scout'){
    for(const e of enemies){ if(e.dead) continue; if(e.camo){ const a=e.armor; e.armor=false; reveal(e); e.armor=a; }
      e.mark=Math.max(e.markT>state.time?e.mark:0,.4); e.markT=state.time+6+L*.5; pulse(e.pos,col,.5); }
    if(hero.placed) column(new THREE.Vector3(hero.t.x,0,hero.t.z),col,2);
  }
  if(hero.id==='demo'){
    if(!hero.placed){ if(!hero.auto) toast('Platziere zuerst den Sprengmeister'); return false; }
    if(!layMines(5+Math.floor(L/2),150*k)){ if(!hero.auto) toast('Kein freier Weg in Reichweite'); return false; }                 // nichts gelegt: Fähigkeit bleibt bereit
  }
  if(hero.id==='trade'){ const g=40+12*state.wave; gainTo(hero.pid,g);
    floatText(hero.placed?new THREE.Vector3(hero.t.x,1.7,hero.t.z):new THREE.Vector3(camTarget.x,1.5,camTarget.z),'+'+g,THEME.gold,1.9); if(hero.placed) column(new THREE.Vector3(hero.t.x,0,hero.t.z),THEME.gold,1.6); }
  emit({k:'abil',pid:hero.pid,x:target?target.x:null,z:target?target.z:null}); hero.cd=hero.def.cd*(NET.on?1:1-.04*(mastery(hero.id)-1))*(1-hero.art.cd); hero.gest=1; sfx('abil'); updateUI(); return true;
}
function autoAbility(){
  if(!enemies.length) return;
  const id=hero.id, boss=enemies.some(e=>isBoss(e)&&!e.dead);
  if(id==='cmd'){ let best=null, bc=0;
    for(const e of enemies){ if(e.dead) continue; let c=isBoss(e)?4:0; for(const o of enemies){ if(o.dead) continue; const dx=o.pos.x-e.pos.x, dz=o.pos.z-e.pos.z; if(dx*dx+dz*dz<3.2) c++; } if(c>bc){bc=c;best=e;} }
    if(best && bc>=4) useAbility(best.pos.clone()); }
  if(id==='eng' && hero.placed && (boss || enemies.filter(e=>nearHero(e.pos.x,e.pos.z,4.5)).length>=4)) useAbility();
  if(id==='ice' && (enemies.length>=8 || enemies.some(e=>e.remaining<4))) useAbility();
  if(id==='hunt'){ const dm=460*heroPower(); if(enemies.some(e=>!e.dead&&(e.hp>dm*.4||e.remaining<4))) useAbility(); }
  if(id==='smith' && hero.placed && (boss || enemies.filter(e=>nearHero(e.pos.x,e.pos.z,4.5)).length>=4)) useAbility();
  if(id==='scout' && (enemies.length>=6 || boss || enemies.some(e=>e.camo))) useAbility();
  if(id==='demo' && enemies.filter(e=>!e.air).length>=3) useAbility();
  if(id==='trade') useAbility();
}
/* Minen: liegen auf dem Weg und explodieren, sobald ein Gegner darüberfährt. Vom Sprengmeister (owner null) oder von Minenlegern. */
function addMine(x,z,s,owner,col,wire){
  let m; if(wire){ m=BUILD.wire(); m.rotation.y=(x*7+z*3)%3; } else { m=new THREE.Group(); m.add(mesh(cyl(.17,.21,.08,10),M(0x1c1f1a),0,.04,0)); m.add(mesh(ball(.05),M(col,{emissive:col,emissiveIntensity:.9}),0,.11,0)); }
  m.position.set(x,0,z); scene.add(m); mines.push({x,z,m,s,owner,col,wire:!!wire,uses:s.uses||0}); pulse(m.position,col,.5);
}
function layMines(n,dmg){                                 // Sprengmeister: Minen nur auf Wegstücke in seinem Umkreis, zuerst dort, wo die Gegner als Nächstes durchkommen
  const hx=hero.t.x, hz=hero.t.z, R=HERO_RANGE, cand=[];
  let lead=null; for(const e of enemies) if(!e.dead&&!e.air&&(!lead||e.remaining<lead.remaining)) lead=e;
  for(const pts of paths){ let li=0; if(lead){ let bd=1e9; pts.forEach((p,i)=>{ const d=(p.x-lead.pos.x)**2+(p.z-lead.pos.z)**2; if(d<bd){ bd=d; li=i; } }); }
    for(let i=1;i<pts.length-1;i++){ const p=pts[i], dx=p.x-hx, dz=p.z-hz; if(dx*dx+dz*dz>R*R) continue;
      if(mines.some(m=>Math.abs(m.x-p.x)<.1&&Math.abs(m.z-p.z)<.1) || cand.some(c=>Math.abs(c.p.x-p.x)<.1&&Math.abs(c.p.z-p.z)<.1)) continue;
      cand.push({p,k:i>=li?i-li:1000+li-i}); } }
  cand.sort((a,b)=>a.k-b.k); const pick=cand.slice(0,n);
  for(const c of pick){ addMine(c.p.x,c.p.z,{dmg,ap:1,air:0,splash:1.4,cluster:0},null,THEME.heroes.demo);
    const mn=mines[mines.length-1], d=new THREE.Mesh(PGEO.disc,M(0x1c1f1a)); mn.m.visible=false; d.position.set(hx,.9,hz); scene.add(d); fx.push({m:d,a:d.position.clone(),b:new THREE.Vector3(c.p.x,.04,c.p.z),life:.5,max:.5,kind:'fly',end:()=>{ mn.m.visible=true; }}); }   // Mine fliegt sichtbar an ihren Platz
  return pick.length;
}
function mineLayer(t,dt){                                // Minenleger: legt Minen auf Wegfelder in seinem Umkreis
  const s=t.stats; t.cd-=dt; if(t.cd>0) return;
  if(mines.filter(m=>m.owner===t).length>=s.cap){ t.cd=.5; return; }
  const cells=[];
  for(const pts of paths) for(let i=1;i<pts.length-1;i++){ const p=pts[i], dx=p.x-t.x, dz=p.z-t.z;
    if(dx*dx+dz*dz<=s.range*s.range && !mines.some(m=>Math.abs(m.x-p.x)<.1&&Math.abs(m.z-p.z)<.1)) cells.push(p); }
  if(!cells.length){ t.cd=1; return; }
  const p=cells[(Math.random()*cells.length)|0]; addMine(p.x,p.z,s,t,THEME.towers.miner.color); t.cd=s.rate; t.kick=1;
  { const mn=mines[mines.length-1], d=new THREE.Mesh(PGEO.disc,M(0x1c1f1a)); mn.m.visible=false; d.position.set(t.x,t.muzzleY||.6,t.z); scene.add(d); fx.push({m:d,a:d.position.clone(),b:new THREE.Vector3(p.x,.04,p.z),life:.5,max:.5,kind:'fly',end:()=>{ mn.m.visible=true; }}); }
}
function dropMine(i){ const mn=mines[i]; scene.remove(mn.m); disposeGroup(mn.m); mines.splice(i,1); }
function updateMines(dt){
  for(let i=mines.length-1;i>=0;i--){ const mn=mines[i], s=mn.s;
    if(mn.wire){ for(const e of enemies){ if(e.dead||e.air||Math.abs(e.pos.x-mn.x)>.55||Math.abs(e.pos.z-mn.z)>.55) continue;                 // Stacheldraht: bremsen, Schaden, Abnutzung
        e.slowF=Math.min(e.slowF,1-s.slow); e.slowT=Math.max(e.slowT,state.time+.2); damage(e,s.dmg*(e.mul||1)*dt,0,true); mn.uses-=dt*(BIGS[e.type]?3:1); if(HI&&Math.random()<dt*5) burst(new THREE.Vector3(mn.x,.2,mn.z),0xb8bdb6,1); }
      mn.m.scale.setScalar(.6+.4*Math.max(0,mn.uses)/(s.uses||1)); if(mn.uses<=0){ burst(new THREE.Vector3(mn.x,.2,mn.z),0x8a8f88,8); sfx('sell'); dropMine(i); } continue; }
    if(!enemies.some(e=>!e.dead&&(!e.air||s.air)&&Math.abs(e.pos.x-mn.x)<.5&&Math.abs(e.pos.z-mn.z)<.5)) continue;
    const p=new THREE.Vector3(mn.x,0,mn.z); splashAt(p,s.splash||1.2,s,mn.col,1);
    if(s.cluster) clusterBurst(new THREE.Vector3(p.x,0,p.z),s,mn.col,.45);
    burst(new THREE.Vector3(mn.x,.3,mn.z),0xffb347,14); smoke(p,1.6); blast(p,1.1); shake(3); sfx('boom'); dropMine(i); }
}
