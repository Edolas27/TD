/* =====================================================================
   WELLEN
   ===================================================================== */
const JAM = [];                                                   // Störwagen dieser Runde
const CURVE = {a:.12,b:.008,g:1.06,air:.8,air0:.35,len:.6};      // Lebenskurve der Gegner pro Welle; air0 = Anteil Drohnen in frühen Luftwellen
/* Strecken sind unterschiedlich lang: auf langen Strecken sind Gegner zäher, auf kurzen schwächer (nur Strecken-Modus) */
function lenMul(){ if(!MAP || MAP.mode!=='track' || !dist) return 1; let L=0; for(const s of SPAWNS){ const v=dist[idx(s.c,s.r)]; if(v!==Infinity) L+=v; } L/=SPAWNS.length||1; return L?Math.max(.7,Math.min(1.5,Math.pow(L/40,CURVE.len))):1; }
function makeWave(n){
  const maze = MAP.mode==='maze', list = [], count = Math.round(8+n*1.4), DF = DIFFS[state.diff], ne = n+(DF.early||0);      // ne: auf Extrem treten Spezialgegner früher auf
  const hpMul = (1+(n-1)*CURVE.a+Math.pow(n-1,2)*CURVE.b)*Math.pow(CURVE.g,n)*DIFFS[state.diff].hp*lenMul()*(NET.on?1+.5*(players.length-1):1);
  const add = (type,k,gap) => { for(let i=0;i<k;i++) list.push({type,gap}); };
  if(n%10===0){ add('runner',Math.round(count*.6),.5); add('boss',n/10,2.5); }
  else if(DF.boss5 && n%5===0) add('boss',Math.ceil(n/10),2.5);                                       // Extrem: Zwischenboss alle 5 Wellen
  else if(n%6===0){ add('runner',Math.round(count*.5),.6); add(maze?'breaker':'tank',1+Math.floor(n/12),1.8); }
  else if(n%5===0){ add('flyer',Math.round(count*(n<10?CURVE.air0:CURVE.air)),.7); }
  else if(n%4===0){ add('fast',Math.round(count*1.2),.4); }
  else if(n%3===0){ add('runner',Math.round(count*.5),.6); add('tank',Math.max(2,Math.round(count*.35)),1.3); }
  else { add('runner',count,.65); if(ne>5) add('fast',Math.round(n/2),.45); if(ne>7) add('flyer',Math.round(n/3),.7); }
  if(n%10!==0){
    if(ne>=7 && n%2===1) add('splitter',1+Math.floor(n/7),1.2);
    if(ne>=8 && n%4===0) add('healer',1+Math.floor(n/8),1.4);
    if(ne>=9 && n%3===0) add('ghost',2+Math.floor(n/6),.9);
    if(ne>=11 && n%4===3) add('shell',2+Math.floor(n/8),1.3);
    if(ne>=13 && n%5===3) add('yeti',2+Math.floor(n/7),.8);
  }
  { const fin = n===(DIFFS[state.diff].goal0||DIFFS[state.diff].goal) ? FINAL_OF[state.diff] : n===50 ? 'cruiser' : null; if(fin){ list.push({type:fin,gap:3,hx:DF.bossHp||1}); if(DF.bossHp){ add('tank',6,1.1); add('shell',4,1.2); } if(n%10===0){ for(let i=list.length-1;i>=0;i--) if(list[i].type==='boss') list.splice(i,1); add('boss',Math.max(1,Math.floor(n/20)),2.5); } } }      // Endboss in der Zielwelle, der Landkreuzer immer in Welle 50
  const U = t => ne>=ENEMIES[t].from;
  if(n%10!==0){
    if(U('quad') && n%4===2) add('quad',Math.round(count*.6),.3);
    if(U('truck') && n%3===1) add('truck',1+Math.floor(n/9),1.6);
    if(U('heli') && n%5===2) add('heli',2+Math.floor(n/8),1.1);
    if(U('fog') && n%4===1) add('fog',1+Math.floor(n/15),1.5);
    if(U('half') && n%3===2) add('half',2+Math.floor(n/9),1);
    if(U('fuel') && n%5===4) add('fuel',1+Math.floor(n/10),1.4);
    if(U('shield') && n%4===2) add('shield',2+Math.floor(n/10),1.2);
    if(U('jam') && n%6===1) add('jam',1+Math.floor(n/14),1.5);
    if(U('aa') && n%4===2) add('aa',1+Math.floor(n/16),2);
    if(U('arv') && n%7===0) add('arv',1+Math.floor(n/20),2);
    if(U('bomber') && n%5===1) add('bomber',2+Math.floor(n/10),1);
    if(U('heavy') && n%5===0) add('heavy',1+Math.floor((n-35)/8),2.5);
  }
  for(const [t,k,gap] of [['quad',8,.3],['truck',2,1.6],['heli',3,1.1],['fog',1,1.5],['half',3,1],['fuel',2,1.4],['shield',2,1.2],['jam',1,1.5],['arv',1,2],['bomber',3,1],['heavy',1,2.5]])
    if(ne===ENEMIES[t].from && !list.some(it=>it.type===t)) add(t,k,gap);                                   // jedes neue Fahrzeug tritt in seiner ersten Welle sicher auf
  if(U('suv')){ const share=Math.min(.75,.1+(ne-2)*.035); let k=0; for(const it of list) if(it.type==='runner' && (k++%20)/20<share) it.type='suv'; }      // frühe Fahrzeuge werden seltener
  return {list,hpMul};
}
function describeWave(n){
  const cnt = {}; for(const it of makeWave(n).list) cnt[it.type]=(cnt[it.type]||0)+1;
  return Object.entries(cnt).map(([k,v])=>`${v}× ${ENEMIES[k].name}`).join(', ');
}
function nextBreakerWave(){ if(MAP.mode!=='maze') return 0; for(let n=state.wave+1;;n++) if(n%6===0&&n%10!==0) return n; }
function startWave(){
  if(state.over || !state.started) return;
  if(NET.client){ netSend({t:'cmd',a:'wave'}); return; }
  const early=waveRunning(); state.wave++; state.autoTimer=0; undo.length=0;
  const w=makeWave(state.wave); let t=state.time+.4, i=0;
  const one=MAP.alt?(state.wave-1)%SPAWNS.length:-1;                                                    // Tempelpfad: jede Welle kommt reihum aus einem anderen Eingang
  for(const it of w.list){ spawnQueue.push({type:it.type,at:t,hpMul:w.hpMul*(it.hx||1),sp:one>=0?one:i++}); t+=it.gap; }
  if(one>=0 && typeof entryMark==='function') entryMark();
  spawnQueue.sort((a,b)=>a.at-b.at);
  state.pendingBonus+=10+state.wave*2+(NET.on?0:hero?hero.art.wgold:0); state.hadWave=true; sfx('wave');
  for(const h of heroes) if(heroLvl()>h.lvl){ h.lvl=heroLvl(); if(h===me) toast(`${h.def.name} ist jetzt Stufe ${h.lvl}`);
    if(h.placed){ const p=new THREE.Vector3(h.t.x,0,h.t.z); column(p,THEME.heroes[h.id],1.8); pulse(p,THEME.heroes[h.id],2); floatText(new THREE.Vector3(h.t.x,1.6,h.t.z),'Stufe '+h.lvl,0xffffff,1.5); h.gest=1; sfx('up'); emit({k:'col',x:h.t.x,z:h.t.z,c:THEME.heroes[h.id]}); } }
  if(early){ gain(5); toast('Früh gerufen: +5 Gold'); }
  updateUI();
}

/* =====================================================================
   UPDATE-SCHLEIFE
   ===================================================================== */
const lerpAngle=(a,b,t)=>{ const d=((b-a+Math.PI)%TAU+TAU)%TAU-Math.PI; return a+d*t; };
const cand = [];
/* Endboss: Geschütztürme richten sich auf den nächsten Turm; läuft beim Ersteller und bei Mitspielern gleich */
function bossTurrets(e,dt){ const TS=e.group.userData.turrets; if(!TS) return; let near=null, nd=49; for(const t of towers){ const dq=(t.x-e.pos.x)**2+(t.z-e.pos.z)**2; if(dq<nd){ nd=dq; near=t; } }
  TS.forEach((T,i)=>{ const tg=T.userData.aim&&towers.includes(T.userData.aim)&&T.userData.aimT>state.time?T.userData.aim:near, want=tg?Math.atan2(tg.x-e.pos.x,tg.z-e.pos.z)-e.yaw:Math.sin(state.time*.5+i*2)*.5; let dy=want-T.rotation.y; dy=Math.atan2(Math.sin(dy),Math.cos(dy)); T.rotation.y+=dy*Math.min(1,dt*3);
    if(T.userData.rec>0){ T.userData.rec-=dt*3; T.position.x=-Math.sin(T.rotation.y)*Math.max(0,T.userData.rec)*.06; } }); }
/* Störimpuls: Ring, Türme lahmlegen, Störgranaten aus den Geschütztürmen */
function empFx(e,list){ const R=e.def.emp.r, TS=e.group.userData.turrets||[]; let k=0; pulse(e.pos,0xb9a0ff,R); sfx('zap');
  for(const t of list){ t.jamT=state.time+e.def.emp.dur; const top=new THREE.Vector3(t.x,t.topY||1,t.z), T=TS[k%Math.max(1,TS.length)];
    if(T && k<TS.length*2){ T.userData.aim=t; T.userData.aimT=state.time+1.2; T.userData.rec=1; const yw=Math.atan2(t.x-e.pos.x,t.z-e.pos.z), mz=new THREE.Vector3(e.pos.x+Math.sin(yw)*T.userData.len*.6,T.userData.h,e.pos.z+Math.cos(yw)*T.userData.len*.6).add(new THREE.Vector3(Math.sin(e.yaw)*T.position.z,0,Math.cos(e.yaw)*T.position.z));
      flash(mz,1.6,yw,true); const P=projMesh('flare',1.3,{fcol:0xb9a0ff}); P.m.position.copy(mz); scene.add(P.m); fx.push({m:P.m,a:mz.clone(),b:top,life:.28,max:.28,kind:'fly',flat:1,end:()=>{ burst(top,0xb9a0ff,6); glow(top,0xb9a0ff,.7,.16); }}); }      // Störgranate fliegt sichtbar zum Turm
    else burst(top,0xb9a0ff,6); k++; } }
function update(dt){
  state.time+=dt; const C=NET.client;
  while(!C && spawnQueue.length && spawnQueue[0].at<=state.time) spawnEnemy(spawnQueue.shift());
  for(const h of heroes){ hero=h; if(!C){ if(h.cd>0) h.cd=Math.max(0,h.cd-dt); if(h.auto && h.cd<=0) autoAbility(); } heroAttack(dt);      // Mitspieler sehen die Schüsse der Spezialisten auch, Schaden rechnet nur der Ersteller
    if(h.gest>0) h.gest=Math.max(0,h.gest-dt*1.5); if(h.rec>0) h.rec=Math.max(0,h.rec-dt); }
  hero=me;
  const iceAura = HG('ice')&&HG('ice').placed ? 1-(.25+.02*heroLvl()) : 0;

  JAM.length=0;
  for(const e of enemies){
    if(e.dead) continue;
    if(C){ netEnemy(e,dt); continue; }
    if(e.burnT>state.time){ damage(e,e.burn*dt,e.burnB,true); if(e.dead) continue; if(Math.random()<dt*6) burst(hitPoint(e),0xff7a2e,1); }
    if(e.poisT>state.time){ damage(e,e.pois*dt,0,true); if(e.dead) continue; if(Math.random()<dt*4) burst(hitPoint(e),0x7ddc5a,1); }
    if(state.time>=e.slowT) e.slowF=1;
    if(iceAura && !e.frostImm && HN('ice',e.pos.x,e.pos.z,HERO_AURA)){ e.slowF=Math.min(e.slowF,iceAura); e.slowT=Math.max(e.slowT,state.time+.15); }
    if(e.type==='healer') for(const o of enemies){ if(o===e||o.dead||o.hp>=o.maxHp||o.type==='healer'||o.healT===state.time) continue;      // Sanitäter reparieren sich nicht gegenseitig, und Reparaturen stapeln sich nicht
      const dx=o.pos.x-e.pos.x, dz=o.pos.z-e.pos.z; if(dx*dx+dz*dz<2.6){ o.healT=state.time; o.hp=Math.min(o.maxHp,o.hp+o.maxHp*(isBoss(o)?.02:.05)*dt);
        if(state.time>(o.healFx||0)){ o.healFx=state.time+.5; const hp=hitPoint(o); beam(hitPoint(e),hp,0x7dffb0,.016,.32); floatText(new THREE.Vector3(hp.x,hp.y+.25,hp.z),'+',0x7dffb0,.75); if(HI) burst(hp,0x7dffb0,2); }       // Reparatur sichtbar: grüner Strahl und Plus am Ziel
        if(state.time>(e.healRing||0)){ e.healRing=state.time+1.1; pulse(e.pos,0x7dffb0,1.6); } } }
    if(e.def.fog){ const R2=e.def.fog*e.def.fog; for(const o of enemies){ if(o===e||o.dead||o.def.fog) continue; const dx=o.pos.x-e.pos.x, dz=o.pos.z-e.pos.z; if(dx*dx+dz*dz<=R2) o.fogT=state.time+.3; }      // Nebelwerfer tarnt seine Nachbarn
      if(HI && Math.random()<dt*7) puff(new THREE.Vector3(e.pos.x+(Math.random()-.5)*1.6,.35+Math.random()*.4,e.pos.z+(Math.random()-.5)*1.6),1.7,0xc9ced2); }
    if(e.def.jam) JAM.push(e);
    if(e.def.aa && state.time>(e.aaT||0)){ const R2=e.def.aa*e.def.aa; let ht=null, hi=-1; for(const t of towers){ if(!t.crafts) continue; hi=t.crafts.findIndex(c=>!c.land && !(c.downT>state.time) && (c.x-e.pos.x)**2+(c.z-e.pos.z)**2<=R2); if(hi>=0){ ht=t; break; } }
      if(ht){ e.aaT=state.time+4.5; aaFx(e,ht,hi); emit({k:'aa',id:e.id,t:ht.id,i:hi}); } else e.aaT=state.time+.3; }      // Flakpanzer schiesst Flugzeuge an
    if(e.def.final) e.slowF=Math.max(e.slowF,.75);                                                                       // Endbosse lassen sich kaum bremsen
    if(e.def.final) bossTurrets(e,dt);
    if(e.def.emp && state.time>e.empT){ e.empT=state.time+e.def.emp.every; const R=e.def.emp.r, list=towers.filter(t=>(t.x-e.pos.x)**2+(t.z-e.pos.z)**2<=R*R); empFx(e,list); emit({k:'emp',id:e.id,ts:list.map(t=>t.id)}); }      // Störimpuls legt Türme lahm
    const stunned=state.time<e.stunT, spd=stunned?0:e.def.speed*(DIFFS[state.diff].sp||1)*e.slowF*(e.def.rage?1+e.def.rage*(1-e.hp/e.maxHp):1), brk=e.type==='breaker', kb=state.time<e.kbT&&!e.air;
    let step=spd*dt, mx=0, mz=0, shake=0;
    if(kb){ const v=e.kb/.2*dt; e.pos.x-=e.dx*v; e.pos.z-=e.dz*v; mx=e.dx; mz=e.dz; }      // Rückstoss
    else if(e.air){
      const g=cellPos(GOAL.c,GOAL.r), dx=g.x-e.pos.x, dz=g.z-e.pos.z, d=Math.hypot(dx,dz);
      if(d<=step){ leak(e); continue; }
      e.pos.x+=dx/d*step; e.pos.z+=dz/d*step; mx=dx; mz=dz; e.remaining=d;
    } else {
      const D = brk?bdist:dist; let guard=0;
      do {
        const occ=grid[idx(e.target.c,e.target.r)];
        if(brk && occ && occ.type==='wall'){               // Räumpanzer reisst die Mauer vor sich ein
          if(!stunned){ e.smash+=dt; shake=Math.sin(e.smash*40)*.05; }
          const tp=cellPos(e.target.c,e.target.r); mx=tp.x-e.pos.x; mz=tp.z-e.pos.z;
          if(e.smash>=BREAK_TIME){ e.smash=0; crushWall(occ); }
          break;
        }
        const tp=cellPos(e.target.c,e.target.r), dx=tp.x-e.pos.x, dz=tp.z-e.pos.z, d=Math.hypot(dx,dz);
        if(d>1e-4){ mx=dx; mz=dz; }
        if(d<=step){
          e.pos.x=tp.x; e.pos.z=tp.z; step-=d; e.cell=e.target;
          if(same(e.cell,GOAL)){ leak(e); break; }
          const nx=bestNeighbor(e.cell.c,e.cell.r,D); if(!nx) break; e.target=nx;
        } else { e.pos.x+=dx/d*step; e.pos.z+=dz/d*step; step=0; }
      } while(step>0 && guard++<4);
      if(e.dead) continue;
    }
    if(!e.air){ const D=brk?bdist:dist, tp=cellPos(e.target.c,e.target.r), dv=D[idx(e.target.c,e.target.r)];
      e.remaining=(dv===Infinity?50:dv)+Math.hypot(tp.x-e.pos.x,tp.z-e.pos.z); }
    const ml=Math.hypot(mx,mz);
    if(ml>1e-4){ e.dx=mx/ml; e.dz=mz/ml; const v=shake||kb?0:spd; e.vx=e.dx*v; e.vz=e.dz*v; e.yaw=lerpAngle(e.yaw,Math.atan2(mx,mz),Math.min(1,dt*12)); } else { e.vx=e.vz=0; }
    if(!stunned) e.bob+=dt*(e.def.speed*6);
    if(e.group.userData.wheels && spd){ const roll=spd*dt; for(const wl of e.group.userData.wheels) wl.rotation.x+=roll/wl.userData.r;
      for(const tr of e.group.userData.treads||[]){ let z=tr.m.position.z+roll; if(z>tr.l/2) z-=tr.l; tr.m.position.z=z; } }
    if(HI && !e.air){ if((BIGS[e.type]||e.type==='half'||e.type==='fuel') && Math.random()<dt*2.2) puff(new THREE.Vector3(e.pos.x-e.dx*.3,.45,e.pos.z-e.dz*.3),.55,0x3a3a36);          // Auspuff
      if(e.hp<e.maxHp*.4 && Math.random()<dt*4) puff(new THREE.Vector3(e.pos.x,e.height*.8,e.pos.z),.8,0x242422); }                                                           // angeschlagen: es qualmt
    if(e.group.userData.rotors) for(const rb of e.group.userData.rotors) rb.rotation.y+=dt*(e.def.jam?4:38);
    if(e.group.userData.props) for(const rb of e.group.userData.props) rb.rotation.z+=dt*40;
    const y=e.air?1.1+Math.sin(e.bob*.5)*.08:Math.abs(Math.sin(e.bob))*.05;
    e.group.position.set(e.pos.x+shake,y,e.pos.z); e.group.rotation.y=e.yaw;
    e.group.scale.setScalar(stunned?.85:e.slowF<1?.92:1); if(e.wh && performance.now()>e.wh) unflash(e);
    const bar=e.bar; bar.visible=e.hp<e.maxHp; bar.position.set(e.pos.x,y+e.height+.22,e.pos.z); bar.quaternion.copy(camera.quaternion);
    const r=Math.max(0,e.hp/e.maxHp); bar.userData.fg.scale.x=bar.userData.w*r;
    bar.userData.fg.material.color.setHex(e.markT>state.time?0xff5ad1:e.burnT>state.time?0xff7a2e:e.poisT>state.time?0x7ddc5a:(stunned||e.slowF<1)?0x7fe3ff:r>.5?THEME.ok:r>.25?0xffc94d:THEME.bad);
  }

  const cmdAura = HG('cmd') ? 1/(1.2+.04*heroLvl()) : 1, oc = heroes.some(h=>h.id==='eng'&&h.buffT>state.time);
  for(const t of towers){
    const s=t.stats;
    if(s && s.income && !C && waveRunning()){                 // Einkommen fliesst in Raten während der Welle
      t.incT=(t.incT||0)+dt; t.paid=t.paid||0;
      if(t.incT>=3 && t.paid<s.income){ t.incT=0; const g=Math.min(s.income-t.paid,Math.max(1,Math.round(s.income/6)));
        t.paid+=g; t.earned=(t.earned||0)+g; coinPop(t,g); gainTo(t.owner,g); const p=new THREE.Vector3(t.x,t.topY+.2,t.z); floatText(p,'+'+g,THEME.gold,1.1); burst(p,THEME.gold,3); updateUI(); } }
    if(s && !C && TOWERS[t.type].support && (s.mark||s.aura||s.shred)) for(const e of enemies){ if(e.dead) continue; const dx=e.pos.x-t.x, dz=e.pos.z-t.z; if(dx*dx+dz*dz>s.range*s.range) continue;   // Radarturm
      if(s.mark){ e.mark=Math.max(e.markT>state.time?e.mark:0,s.mark); e.markT=state.time+.4; } if(s.shred) reveal(e);
      if(s.aura && !e.frostImm){ e.slowF=Math.min(e.slowF,1-s.slow*.6); e.slowT=Math.max(e.slowT,state.time+.15); } }
    if(s && TOWERS[t.type].mine){ if(!C) mineLayer(t,dt); continue; }
    if(t.crafts) craftStep(t,dt);
    { const ud0=t.group.userData; if(ud0.bob) ud0.bob.position.y=Math.sin(state.time*1.6+t.x)*.012; if(ud0.dive) ud0.dive.position.y+=((t.surfT>state.time?0:-.1)-ud0.dive.position.y)*Math.min(1,dt*5); }      // Boot schaukelt, U-Boot taucht
    if(!s || !s.dmg) continue;
    for(const o of (t.crafts ? t.crafts.filter(c=>!c.land && c.y>.8 && !(c.downT>state.time)) : [t])){
      o.cd-=dt; cand.length=0; const scoutNear=HN('scout',o.x,o.z,HERO_AURA) || heroes.some(h=>h.art.see&&h.placed&&near(h,o.x,o.z,HERO_AURA));
      for(const e of enemies){ if(e.dead) continue;
        const dx=e.pos.x-o.x, dz=e.pos.z-o.z, d2=dx*dx+dz*dz;
        if(s.aura && !e.frostImm && d2<=s.range*s.range*.5){ e.slowF=Math.min(e.slowF,1-s.slow*.6); e.slowT=Math.max(e.slowT,state.time+.15); }
        if((e.air&&!s.air) || (s.airOnly&&!e.air) || ((e.camo||e.fogT>state.time)&&!s.see&&!scoutNear)) continue;
        if(d2<=s.range*s.range) cand.push(e); }
      if(!cand.length) continue;
      if(t.mode==='strong') cand.sort((p,q)=>q.hp-p.hp); else if(t.mode==='weak') cand.sort((p,q)=>p.hp-q.hp); else cand.sort((p,q)=>p.remaining-q.remaining);
      const tgt=cand[0];
      if(o===t){ t.yaw=lerpAngle(t.yaw,Math.atan2(tgt.pos.x-t.x,tgt.pos.z-t.z),Math.min(1,dt*14)); t.head.rotation.y=t.yaw; } else { o.aim=Math.atan2(tgt.pos.x-o.x,tgt.pos.z-o.z); o.aimT=state.time+.4; } t.firing=.3; if(t.type==='sub'&&!(t.surfT>state.time+.6)) t.surfT=state.time+.9;
      if(t.jamT>state.time){ if(HI&&Math.random()<dt*6) burst(new THREE.Vector3(t.x,t.topY||1,t.z),0xb9a0ff,1); continue; }
      if(o.cd<=0 && !(t.type==='sub' && t.group.userData.dive.position.y<-.03)){ for(let i=0;i<s.multi&&i<cand.length;i++) if(!cand[i].dead) fire(t,cand[i],o);
        let rate=s.rate; if(cmdAura<1&&HN('cmd',t.x,t.z,HERO_AURA)) rate*=cmdAura; if(JAM.length && JAM.some(j=>!j.dead&&(j.pos.x-t.x)**2+(j.pos.z-t.z)**2<=j.def.jam*j.def.jam)){ rate*=1.4; if(HI&&Math.random()<.25) burst(new THREE.Vector3(t.x,t.topY||1,t.z),0xb9a0ff,1); }  if(oc&&heroes.some(h=>h.id==='eng'&&h.placed&&h.buffT>state.time&&near(h,t.x,t.z,3.2))) rate*=.5; o.cd=rate; }
    }
  }

  for(let i=shots.length-1;i>=0;i--){
    const sh=shots[i]; let done=false, at; const px=sh.m.position.x, py=sh.m.position.y, pz=sh.m.position.z;
    if(sh.arc){ sh.t+=dt; const u=Math.min(1,sh.t/sh.T); sh.m.position.lerpVectors(sh.from,sh.to,u); sh.m.position.y+=4*(sh.h||1.6)*u*(1-u); if(u>=1){done=true;at=sh.to;} }
    else { if(!sh.target.dead) sh.last=hitPoint(sh.target);
      const v=sh.last.clone().sub(sh.m.position), d=v.length(), st=sh.speed*dt;
      if(d<=st){ done=true; at=sh.last; } else sh.m.position.addScaledVector(v,st/d); }
    if(sh.tumble && !done){ sh.m.rotation.x+=dt*sh.tumble; sh.m.rotation.z+=dt*sh.tumble*.37; if(sh.trail && (sh.tt=(sh.tt||0)-dt)<=0){ sh.tt=sh.trail*(1+fxLoad()*2); if(fxLoad()<2) puff(new THREE.Vector3(px,py,pz),sh.tk,sh.tcol,sh.tlife); } }      // geworfene Dinge überschlagen sich
    if(sh.aim && !done){ const q=sh.m.position, dx=q.x-px, dy=q.y-py, dz=q.z-pz; if(dx*dx+dy*dy+dz*dz>1e-7) sh.m.lookAt(q.x+dx,q.y+dy,q.z+dz);              // Spitze in Flugrichtung
      if(sh.wob) sh.m.rotateZ(Math.sin(state.time*18+i)*.5);
      if(sh.grow) sh.m.scale.multiplyScalar(1+dt*sh.grow);
      if(sh.trail && (sh.tt=(sh.tt||0)-dt)<=0){ sh.tt=sh.trail*(1+fxLoad()*2); if(fxLoad()<2) puff(new THREE.Vector3(px,py,pz),sh.tk,sh.tcol,sh.tlife); } }
    if(done){ impact(sh,at); scene.remove(sh.m); shots.splice(i,1); }
  }

  if(mines.length && !C) updateMines(dt);
  if(bomblets.length) bombletTick(dt);

  for(let i=fx.length-1;i>=0;i--){
    const f=fx[i]; f.life-=dt; const k=Math.max(0,f.life/f.max);
    if(f.kind==='p'){ f.v.y-=9*dt; f.m.position.addScaledVector(f.v,dt); f.m.scale.setScalar(k); }
    if(f.kind==='ring'){ f.m.scale.setScalar(f.r*(1.1-k*.6)); f.m.material.opacity=k*.8; }
    if(f.kind==='line') f.m.material.opacity=k;
    if(f.kind==='col'){ f.m.material.opacity=k*.6; const w=f.k*(.6+(1-k)*1.2); f.m.scale.set(w,1,w); }
    if(f.kind==='boom'){ f.m.scale.setScalar(f.r*(.3+.7*(1-k*k))); f.m.material.opacity=k*.6; }
    if(f.kind==='flash'){ f.m.scale.setScalar(f.k*(1.6+(1-k)*2)); f.m.material.opacity=k; }
    if(f.kind==='flame'){ f.v.multiplyScalar(1-Math.min(.9,dt*3)); f.m.position.addScaledVector(f.v,dt); f.m.scale.setScalar(f.k*(.7+(1-k)*2.6)); f.m.material.color.setRGB(1,.1+.75*k,.28*k*k); f.m.material.opacity=k*.85; }
    if(f.kind==='wreck'){ f.mat.opacity=Math.min(1,k*2.2); if(Math.random()<dt*3) puff(new THREE.Vector3(f.m.position.x,.4,f.m.position.z),.8,0x242422); }
    if(f.kind==='scorch'){ f.m.material.opacity=Math.min(.5,k*1.2); }
    if(f.kind==='aim'){ f.m.material.opacity=(1-k)*.5; f.m.scale.setScalar(f.k*(1.7-.7*(1-k))); }
    if(f.kind==='smoke'){ f.m.position.y+=dt*.7; f.m.scale.setScalar(f.k*(1.4-k*.8)); f.m.material.opacity=k*.5; }
    if(f.kind==='txt'){ f.m.position.y+=dt*.9; f.m.material.opacity=Math.min(1,k*2.5); }
    if(f.kind==='fly'){ const u=1-k; if(f.flat){ f.m.position.lerpVectors(f.a,f.b,u); f.m.lookAt(f.b); } else { f.m.position.lerpVectors(f.a,f.b,u*u); f.m.position.y+=Math.sin(u*Math.PI)*1.2; f.m.rotation.x+=dt*14; } }
    if(f.life<=0){ scene.remove(f.m); if(f.end) f.end();
      if(f.kind==='wreck'){ disposeGroup(f.m); f.mat.dispose(); fx.splice(i,1); continue; }
      if(f.kind==='txt'||f.kind==='flash'||f.kind==='smoke'||f.kind==='boom'||f.kind==='flame') f.m.material.dispose(); else if(f.kind!=='p'&&f.kind!=='fly'){ f.m.geometry.dispose(); f.m.material.dispose(); }
      fx.splice(i,1); }
  }

  if(enemies.some(e=>e.dead)){ for(let i=enemies.length-1;i>=0;i--) if(enemies[i].dead) enemies.splice(i,1); updateUI(); }

  if(!C && state.hadWave && !waveRunning() && !state.over){
    state.hadWave=false; let inc=0, heal=0; for(const t of towers) if(t.stats&&t.stats.heal) heal+=t.stats.heal;
    if(heal && !DIFFS[state.diff].noHeal && state.lives<DIFFS[state.diff].lives){ state.lives=Math.min(DIFFS[state.diff].lives,state.lives+heal); const hp=cellPos(GOAL.c,GOAL.r); hp.y=2.4; floatText(hp,'+'+heal+' Leben',THEME.ok,1.4); }
    for(const t of towers){ const s=t.stats; if(!s) continue; let g=Math.max(0,(s.income||0)-(t.paid||0)); t.paid=0; t.incT=0; if(s.interest) g+=Math.min(s.icap,Math.floor(goldOf(t.owner)*s.interest));
      if(g){ if(!t.owner) inc+=g; t.earned=(t.earned||0)+g; coinPop(t,g); gainTo(t.owner,g); floatText(new THREE.Vector3(t.x,t.topY+.3,t.z),'+'+g,THEME.gold,1.3); } }
    const gp=cellPos(GOAL.c,GOAL.r); gp.y=1.9; floatText(gp,'+'+state.pendingBonus,THEME.gold,1.6);
    gain(state.pendingBonus); emit({k:'toast',m:`Welle ${state.wave} geschafft! +${state.pendingBonus} Gold`}); toast(`Welle geschafft! +${state.pendingBonus} Gold${inc?` · Einkommen +${inc}`:''}`); state.pendingBonus=0;
    if(state.auto) state.autoTimer=2.5; updateUI();
    if(!state.won && state.wave>=DIFFS[state.diff].goal){ state.won=true; showWin(); }
  }
  if(state.autoTimer>0){ state.autoTimer-=dt; if(state.autoTimer<=0 && state.auto && !waveRunning()) startWave(); }
}
function crushWall(t){
  const p=new THREE.Vector3(t.x,.3,t.z); burst(p,THEME.towers.wall.color,16); pulse(p,THEME.warn,1); shake(6); sfx('crash'); emit({k:'toast',m:'Ein Räumpanzer hat eine Mauer eingerissen!'}); emit({k:'col',x:t.x,z:t.z,c:THEME.warn});
  removeTower(t); showSel(); recomputePaths(); updateGhost(); updateUI(); toast('Ein Räumpanzer hat eine Mauer eingerissen!');
}
