// Bot für automatische Testmatches. Läuft im Spiel selbst, ohne zu rendern.
window.BOT = (function(){
  const D=TD.dev, S=TD.state;
  function cells(){ const o=[]; for(let r=0;r<D.ROWS;r++) for(let c=0;c<D.COLS;c++) o.push({c,r,x:c-(D.COLS-1)/2,z:r-(D.ROWS-1)/2}); return o; }
  function pathCells(){ const all=cells(); if(D.MAP.mode==='track') return all.filter(k=>D.walk[D.idx(k.c,k.r)]);
    const d=D.dist, out=[]; for(const s of D.SPAWNS){ let c=s.c,r=s.r,g=0; while(g++<400){ out.push(all[r*D.COLS+c]); if(d[D.idx(c,r)]===0) break; let best=null,bv=d[D.idx(c,r)];
      for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){ const c2=c+dc,r2=r+dr; if(c2<0||r2<0||c2>=D.COLS||r2>=D.ROWS) continue; const v=d[D.idx(c2,r2)]; if(v<bv){bv=v;best=[c2,r2];} } if(!best) break; [c,r]=best; } } return out; }
  function bestCell(range,air){ const P=air==='only'?[]:pathCells().slice(), R=Math.min(range,12); if(air){ const all=cells(); for(const sp of D.SPAWNS){ const n=24; for(let i=0;i<=n;i++){ const c=Math.round(sp.c+(D.GOAL.c-sp.c)*i/n), r=Math.round(sp.r+(D.GOAL.r-sp.r)*i/n); P.push(all[r*D.COLS+c]); } } } let best=null,bs=-1;
    for(const k of cells()){ if(TD.grid[D.idx(k.c,k.r)]) continue; if(D.MAP.mode==='maze' && P.some(p=>p.c===k.c&&p.r===k.r)) continue; if(D.placeCheck(k.c,k.r)) continue;
      let s=0; for(const p of P){ const dx=p.x-k.x,dz=p.z-k.z; if(dx*dx+dz*dz<=R*R) s++; } s+=Math.random()*.01; if(s>bs){bs=s;best=k;} } return best; }
  function build(type,air){ const k=bestCell(TD.TOWERS[type].range,air||(!!TD.TOWERS[type].air&&S.wave>=3)); if(!k) return null; const n=TD.towers.length; if(TD.state.build!==type) TD.setBuild(type); TD.place(k.c,k.r); if(TD.state.build) TD.setBuild(null); return TD.towers.length>n?TD.towers[TD.towers.length-1]:null; }
  function cost(type){ return TD.TOWERS[type].cost; }
  // plan: Liste von {type, path, side, share, per, max, from}; kauft immer beim Posten, der am weitesten unter seinem Anteil liegt
  function option(p,pi){ if(p.from&&S.wave<p.from) return null; const mine=TD.towers.filter(t=>t.bot===pi), want=Math.min(p.max||6,1+Math.floor(S.wave/(p.per||5)));
    if(mine.length<want) return {c:cost(p.type),buy(){ const t=build(p.type,p.air); if(t) t.bot=pi; }};
    const cand=mine.map(t=>{ const lv=t.members[0].lv; const path=lv[p.path]<5?p.path:(lv[p.side]<2?p.side:-1); return {t,path,l:path<0?99:lv[path]+(path===p.side?3:0)}; }).filter(x=>x.path>=0&&D.canUp(x.t,x.t.members[0],x.path)).sort((a,b)=>a.l-b.l)[0];
    if(cand) return {c:D.tierCost(p.type,cand.t.members[0].lv[cand.path]+1),buy(){ TD.upgrade(cand.t,cand.path); }};
    if(mine.length<(p.max||6)+4) return {c:cost(p.type),buy(){ const t=build(p.type,p.air); if(t) t.bot=pi; }};
    return null; }
  function spend(plan,spent){
    for(let guard=0;guard<300;guard++){
      const tot=spent.reduce((a,b)=>a+b,0)||1; let best=null,bi=-1,low=1e9;
      plan.forEach((p,i)=>{ const o=option(p,i); if(!o||o.c>S.gold) return; const q=(spent[i]+o.c*.5)/tot/p.share; if(q<low){low=q;best=o;bi=i;} });
      if(!best) return; const g0=S.gold; best.buy(); if(S.gold===g0) return; spent[bi]+=g0-S.gold;
    }
  }
  function run(o){
    TD.DIFFS[o.diff].goal0=TD.DIFFS[o.diff].goal0||TD.DIFFS[o.diff].goal; TD.DIFFS[o.diff].goal=999;
    TD.prefs.dmgNum=false; TD.startMatch({map:o.map,diff:o.diff,heroes:[{id:o.hero||'cmd',auto:true}],me:0});
    { const k=bestCell(3); if(TD.state.build!=='hero') TD.setBuild('hero'); TD.place(k.c,k.r); if(TD.state.build) TD.setBuild(null); }
    const spent=o.plan.map(()=>0), log=[]; let steps=0;
    while(!S.over && S.wave<(o.cap||60)){
      if(o.bonus) S.gold+=o.bonus*S.wave; spend(o.plan,spent); const l0=S.lives; TD.startWave(); let g=0;
      while(!S.over && (D.waveRunning()||D.spawnQueue.length) && g++<14000){ D.update(.05); steps++; }
      if(g>=14000){ log.push('stuck'); break; }
      for(let i=0;i<10&&!S.over;i++) D.update(.05);
      if(o.trace) log.push(S.wave+':'+S.lives+'/'+Math.round(S.gold));
    }
    return {wave:S.wave, lives:S.lives, gold:Math.round(S.gold), towers:TD.towers.length, spent:spent.map(Math.round), steps, log:log.join(' ')};
  }
  // Stärke pro Gold: festes Budget in eine Waffe und einen Pfad, dann die höchste Gegner-Lebensstufe suchen, bei der nichts durchkommt
  function bench(o){
    TD.DIFFS.mid.goal=999; TD.prefs.dmgNum=false; TD.startMatch({map:o.map||'schlange',diff:'mid',heroes:[{id:'cmd',auto:false}],me:0}); if(S.build) TD.setBuild(null);
    S.gold=o.gold; S.wave=30; const plan=[{type:o.type,path:o.path,side:(o.path+1)%4,share:1,per:1,max:Math.max(1,Math.min(6,Math.round(o.gold/(cost(o.type)*(o.tall||9)))))}]; S.wave=99; spend(plan,[0]); S.wave=0;
    const wave=h=>{ S.lives=100000; const l0=S.lives; let t=S.time+.3, i=0; const q=(type,k,gap)=>{ for(let j=0;j<k;j++){ D.spawnQueue.push({type,at:t,hpMul:h,sp:i++}); t+=gap; } };
      q('runner',16,.6); q('tank',4,1.3); if(o.air) q('flyer',8,.7); D.spawnQueue.sort((a,b)=>a.at-b.at); let g=0; while((TD.enemies.length||D.spawnQueue.length)&&g++<8000) D.update(.05); for(let j=0;j<40;j++) D.update(.05); return l0-S.lives; };
    let lo=.2, hi=3000; if(wave(lo)>0) return {h:0,n:TD.towers.length}; for(let i=0;i<13;i++){ const m=Math.sqrt(lo*hi); if(wave(m)===0) lo=m; else hi=m; }
    return {h:+lo.toFixed(1), n:TD.towers.length, left:Math.round(S.gold)};
  }
  // Gesamtschaden: ein Strom praktisch unzerstörbarer Gegner läuft durch, gemessen wird, wie viel Leben die Türme insgesamt wegnehmen
  function dmg(o){
    TD.DIFFS.mid.goal=999; TD.prefs.dmgNum=false; TD.startMatch({map:o.map||'schlange',diff:'mid',heroes:[{id:'cmd',auto:false}],me:0}); if(S.build) TD.setBuild(null);
    S.gold=o.gold; S.wave=99; const plan=o.plan||[{type:o.type,path:o.path,side:(o.path+1)%4,share:1,per:1,max:Math.max(1,Math.min(6,Math.round(o.gold/(cost(o.type)*(o.tall||9)))))}]; spend(plan,plan.map(()=>0)); S.wave=0; S.lives=1e9;
    let t=S.time+.3, i=0; const q=(type,k,gap)=>{ for(let j=0;j<k;j++){ D.spawnQueue.push({type,at:t,hpMul:1e5,sp:i++}); t+=gap; } }; if(o.kind==='boss'){ q('boss',3,5); q('tank',3,2); } else { q('runner',24,.5); q('tank',6,1); }
    D.spawnQueue.sort((a,b)=>a.at-b.at); const seen=new Map(); let g=0;
    while((TD.enemies.length||D.spawnQueue.length)&&g++<9000){ D.update(.05); for(const e of TD.enemies) seen.set(e.id,e.maxHp-e.hp); }
    let tot=0; for(const v of seen.values()) tot+=v; const lv=TD.towers.map(t=>t.members[0].lv.join('')).join(' ');
    return {d:Math.round(tot), n:TD.towers.length, left:Math.round(S.gold), lv};
  }
  // Bosstest: Bot spielt mit unendlich Leben bis zur Zielwelle, dann wird die Bosswelle vermessen. mul = Goldfaktor für einen besseren oder schlechteren Spieler
  function boss(o){
    const G=TD.DIFFS[o.diff].goal0||TD.DIFFS[o.diff].goal; TD.DIFFS[o.diff].goal0=G; TD.DIFFS[o.diff].goal=999; const L=TD.DIFFS[o.diff].lives;
    TD.prefs.dmgNum=false; TD.startMatch({map:o.map,diff:o.diff,heroes:[{id:o.hero||'cmd',auto:true}],me:0});
    { const k=bestCell(3); if(TD.state.build!=='hero') TD.setBuild('hero'); TD.place(k.c,k.r); if(TD.state.build) TD.setBuild(null); }
    const spent=o.plan.map(()=>0), mul=o.mul||1; let lives=L, dead=0, leaks=0, lastLeak=0;
    const wave=()=>{ spend(o.plan,spent); const g0=S.gold; S.lives=1e6; TD.startWave(); let g=0, seen=null, tS=0, tK=null, minHp=1, n0=0;
      while(!S.over && (D.waveRunning()||D.spawnQueue.length) && g++<20000){ D.update(.05); const b=TD.enemies.find(e=>e.def.final); if(b){ if(!seen){ seen=b; tS=S.time; } minHp=Math.min(minHp,Math.max(0,b.hp)/b.maxHp); } else if(seen&&tK===null) tK=S.time-tS; }
      for(let i=0;i<10;i++) D.update(.05); const lost=1e6-S.lives; S.gold+=Math.max(0,S.gold-g0)*(mul-1); return {lost,seen,tK,minHp,stuck:g>=20000}; };
    while(S.wave<G-1){ const r=wave(); leaks+=r.lost; lives-=r.lost; lastLeak=r.lost; if(lives<=0&&!dead) dead=S.wave; if(r.stuck) return {err:'stuck '+S.wave}; }
    const tot=spent.reduce((a,b)=>a+b,0), r=wave(), b=r.seen;
    return {diff:o.diff,map:o.map,mul,G,dead,leaks,lastLeak,worth:Math.round(tot),towers:TD.towers.length,bossHp:b?Math.round(b.maxHp):0,hpMul:b?+b.mul.toFixed(1):0,killed:!!(b&&b.hp<=0),left:+r.minHp.toFixed(2),tKill:r.tK===null?null:+r.tK.toFixed(1),lost:r.lost,lv:TD.towers.filter(t=>t.members).map(t=>t.type[0]+t.members[0].lv.join('')).join(' ').slice(0,160)};
  }
  return {run,pathCells,bestCell,bench,dmg,boss};
})();
