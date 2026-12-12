/* =====================================================================
   START
   ===================================================================== */
window.TD = {get players(){return players;},get prog(){return prog;},award,rankOf,mastery,dev:{CURVE,lenMul,update,waveRunning,tierCost,canUp,placeCheck,makeWave,spawnQueue,idx,COLS,ROWS,fx,shots,get walk(){return walk;},get dist(){return dist;},get SPAWNS(){return SPAWNS;},get GOAL(){return GOAL;},get heroes(){return heroes;},get MAP(){return MAP;}},thumb,sndTest,SND,cam:camera,view,viewTo,applyView,layout,get PHONE(){return PHONE;},get HI(){return HI;},THEME,TOWERS,PATHS,FUSION,HEROES,ENEMIES,MAPS,DIFFS,BUILD,NET,state,towers,enemies,mines,grid,prefs,thumb,lvStats,upgradeText,upgrade,sell,select,fuse,split,canFuse,startMatch,startWave,showMenu,showLex,showMP,useAbility,
  setBuild,place,get hero(){return hero;},get heroes(){return heroes;},get players(){return players;},get dist(){return dist;},get breakWalls(){return breakWalls;},get map(){return MAP;},loadMap,recomputePaths,spawnEnemy,idx};   // zum Basteln in der Konsole
showMenu(); fitCamera(); state.booted=true;
if(document.fonts) document.fonts.ready.then(fitCamera);
let last=performance.now(), clock=0, fpsAcc=0, fpsN=0, fpsLast=0;
function step(dt){                      // ein Spielschritt; läuft auch im Hintergrund weiter, damit ein Raum nicht einfriert
  if(state.started && !state.paused && !state.over){ const n=Math.ceil(state.speed); for(let i=0;i<n;i++) update(dt*state.speed/n); if(hero) updateAbil(); }
  if(NET.host && state.started && !state.menu){ NET.acc+=dt; if(NET.acc>=.1){ NET.acc=0; netAll(snapshot()); drawPlayers(); } }
}
setInterval(()=>{ if(document.hidden && NET.host){ const now=performance.now(), dt=Math.max(0,Math.min(.25,(now-last)/1000)); last=now; for(let k=0;k<5;k++) step(dt/5); } },200);
function loop(now){
  requestAnimationFrame(loop);
  if(state.tut) tutTick();
  { const im=!!state.menu&&!state.started&&!ov.classList.contains('hide'); if(document.body.classList.contains('inmenu')!==im) document.body.classList.toggle('inmenu',im); }
  routeTick(Math.min(.05,Math.max(0,(now-last)/1000))); fuseTick(Math.min(.05,Math.max(0,(now-last)/1000))); if(((now/400)|0)!==((last/400)|0)) wallLinks(); { const hb=$('hintb'), on=!!state.setPt&&!state.menu; if(hb.hidden===on){ hb.hidden=!on; document.body.classList.toggle('pick',on); } if(on){ const tx=state.setPt.type==='heli'?'Tippe auf die Karte: Hier schwebt der Hubschrauber':'Tippe auf die Karte: Hierhin fliegt das Flugzeug und zurück'; if(hb.textContent!==tx) hb.textContent=tx; } }
  const dt=Math.max(0,Math.min(.05,(now-last)/1000)); last=now; clock+=dt;
  step(dt);
  if(view.to && !state.menu){ const q=Math.min(1,dt*9), o=view.to; view.zoom+=(o.zoom-view.zoom)*q; view.x+=(o.x-view.x)*q; view.z+=(o.z-view.z)*q;
    if(Math.abs(o.zoom-view.zoom)<.01 && Math.abs(o.x-view.x)+Math.abs(o.z-view.z)<.03){ view.zoom=o.zoom; view.x=o.x; view.z=o.z; view.to=null; } applyView(); liftSel(); }
  if(glide){ const x0=view.x, z0=view.z; view.x+=glide.vx*dt; view.z+=glide.vz*dt; const f=Math.exp(-dt*5.5); glide.vx*=f; glide.vz*=f; applyView(); liftSel();
    if(Math.hypot(glide.vx,glide.vz)<.25 || (x0===view.x&&z0===view.z)) glide=null; }
  if(edge) edgeStep(dt);
  if(view.shk>0){ view.shk*=Math.exp(-dt*9); if(view.shk<.35 || state.menu) view.shk=0; view.sx=(Math.random()-.5)*2*view.shk; view.sy=(Math.random()-.5)*2*view.shk; setOffset(); }
  if(view.lift!==view.liftT){ view.lift+=(view.liftT-view.lift)*Math.min(1,dt*10); if(Math.abs(view.liftT-view.lift)<.6) view.lift=view.liftT; setOffset(); }
  if(autoDetail && HI && state.started && !state.paused && !state.menu && !document.hidden){ fpsAcc+=now-fpsLast<500?now-fpsLast:0; fpsN++;       // ruckelt es dauerhaft, Details automatisch senken
    if(fpsAcc>5000){ const fps=fpsN/(fpsAcc/1000); fpsAcc=fpsN=0; if(fps<21){ setDetail(false,true); toast('Grafik-Details gesenkt, damit es flüssig läuft',3200); } } }
  fpsLast=now;
  if(state.menu) heroSpin(dt);
  if(state.menu){ const a=clock*.12, R=state.fitDist*.8; camera.position.set(camTarget.x+Math.sin(a)*R*.75,R*.6,Math.cos(a)*R*.75); camera.lookAt(camTarget); }
  for(const r of portalRings) r.rotation.x+=dt*1.5;
  terrainTick(clock);
  drawFlow(clock); bossTick();
  for(const a of spawnArrows){ const u=a.userData, w=Math.sin(clock*4)*.18; a.position.x=u.bx+u.ix*w; a.position.z=u.bz+u.iz*w; }
  const k=.5+.5*Math.sin(clock*6);
  if(breakerDue()!==!!state.warnOn) warnShow();
  for(const o of warnPool.items) if(o.visible){ o.position.y=1.0+.08*k; o.material.opacity=.65+.35*k; }
  for(const o of fusePool.items) if(o.visible){ o.position.y=o.userData.t.topY+.45+.12*k; o.rotation.y+=dt*3; }
  if(state.sel){ const t=state.sel; selFrame.material.opacity=.55+.45*k; selFrame.scale.setScalar(1+.06*k); selArrow.position.y=t.topY+.42+.1*k; selArrow.rotation.y+=dt*3; }
  for(const t of towers){ if(t.pop<1){ t.pop=Math.min(1,t.pop+dt*5); const p=t.pop; t.group.scale.setScalar(.4+.6*(1-Math.pow(1-p,3))+Math.sin(p*Math.PI)*.12); }
    if(t.head){ for(const s of t.head.userData.spins||[]) s.rotation.y+=dt*(s.userData.spd||2); if(t.firing>0) t.firing-=dt;
      const ud=t.head.userData;
      const mo=t.type==='mortar';
      if(t.kick>0){ t.kick=Math.max(0,t.kick-dt*(mo?4.5:7)); for(const r of ud.recoils||[ud.recoil]) if(r) r.position.z=-t.kick*(mo?.15:.09); if(mo) t.head.position.y=(ud.y0===undefined?(ud.y0=t.head.position.y):ud.y0)-Math.sin(t.kick*Math.PI)*.03; }      // Mörser: Rohr schlägt tief in die Bodenplatte, die ganze Stellung federt
      for(const z of ud.spinZs||[ud.spinZ]) if(z) z.rotation.z+=dt*(t.firing>0?18:1.5); } }
  for(const hero of heroes) if(hero.placed&&hero.rig){ const t=hero.t, rg=hero.rig;           // Spezialisten-Animation: atmen, zum Gegner drehen, Geste bei Fähigkeit
    if(t.pop<1){ t.pop=Math.min(1,t.pop+dt*5); t.group.scale.setScalar(.4+.6*t.pop); }
    hero.yaw=lerpAngle(hero.yaw,hero.yawT,Math.min(1,dt*8)); rg.body.rotation.y=hero.yaw;
    const sw=hero.gest>0?Math.sin((1-hero.gest)*Math.PI):0, br=Math.sin(clock*2.2);
    rg.body.position.y=br*.012+sw*.18; rg.body.scale.y=1+br*.025;
    rg.arm.rotation.x=-sw*2.7-hero.rec*2.6+Math.sin(clock*1.3)*.08;
    if(rg.tick) rg.tick(clock,sw); else if(rg.blink) rg.blink.material.emissiveIntensity=Math.sin(clock*5)>0.2?1.6:.15; }
  renderer.render(scene,camera);
}
requestAnimationFrame(loop);
