/* =====================================================================
   UI
   ===================================================================== */
const barKeys = () => TOWER_KEYS.filter(k=>TOWERS[k].cat===state.tab && (MAP.mode==='maze'||k!=='wall'));
function buildBar(){
  const keys=barKeys(), raze=state.tab==='b'&&MAP.mode==='maze';
  $('towers').innerHTML=`<div class="tabsw"><button class="a tabb ${state.tab==='w'?'hot':''}" data-tab="w">Waffen</button><button class="a tabb ${state.tab==='b'?'hot':''}" data-tab="b">Bauten</button></div>`
    +keys.map((k,i)=>`<button class="tb" data-k="${k}" title="${esc(TOWERS[k].desc||'')}"><span class="k">${i<9?i+1:''}</span>${thumbTag(k)}<span class="n">${TOWERS[k].name}</span><span class="c">${price(TOWERS[k].cost)}</span></button>`).join('')
    +(raze?`<button class="tb" data-k="raze" title="Eigene Mauern und Stacheldraht wieder abreissen"><span class="k">X</span><span class="x">✕</span><span class="n">Abriss</span><span class="c">Mauern</span></button>`:'');
}
$('towers').addEventListener('wheel',e=>{ const el=$('towers'); if(el.scrollWidth>el.clientWidth){ el.scrollLeft+=e.deltaY||e.deltaX; e.preventDefault(); } },{passive:false});      // Mausrad blättert durch die Leiste
$('towers').addEventListener('click',e=>{ const tb=e.target.closest('.tabb'); if(tb){ state.tab=tb.dataset.tab; buildBar(); updateUI(); return; } const b=e.target.closest('.tb'); if(b){ setBuild(b.dataset.k); if(PHONE && state.build && !fold) setFold(true,true); } });      // Handy: nach der Wahl klappt die Leiste ein, damit man die Karte sieht
$('wave').addEventListener('click',()=>startWave());
$('bAuto').addEventListener('click',()=>{ if(NET.client){ toast('Auto-Wellen steuert der Ersteller des Raums'); return; } state.auto=!state.auto; if(state.auto&&!waveRunning()&&state.wave>0) state.autoTimer=1; updateUI(); });
function setSpeed(d){ if(NET.client){ toast('Tempo und Pause steuert der Ersteller des Raums'); return; } const i=SPEEDS.indexOf(state.speed); state.speed=SPEEDS[d===0?(i+1)%SPEEDS.length:Math.max(0,Math.min(SPEEDS.length-1,i+d))]; updateUI(); }
$('bSpeed').addEventListener('click',()=>setSpeed(0));
$('bMenu').addEventListener('click',()=>showPause());
$('bCenter').addEventListener('click',()=>viewTo(1,0,0));
/* Mehr-Menü am Handy: alles, was oben keinen Platz hat */
function showMore(){
  const el=$('more'); if(!el.hidden){ el.hidden=true; return; }
  el.innerHTML=`<button class="a ${state.auto?'hot':''}" data-m="auto">Auto-Wellen: ${state.auto?'an':'aus'}</button>
    <button class="a" data-m="center">Ganze Karte zeigen</button>
    <button class="a" data-m="sound">Ton einstellen</button>
    ${NET.on?'<button class="a" data-m="ping">Ping: Feld markieren</button>':''}
    ${fsOk&&!standalone?'<button class="a" data-m="full">Vollbild</button>':''}
    <button class="a quit" data-m="home">Spiel verlassen</button>`;
  el.hidden=false;
}
$('bMore').addEventListener('click',showMore);
$('bSound').addEventListener('click',()=>{ if(!ov.classList.contains('hide') && card.dataset.sback==='game' && card.querySelector('.vol')){ ov.classList.add('hide'); return; } if(state.started && !state.menu && !state.over && ov.classList.contains('hide')) showSound('game'); });      // Ton-Knopf oben: öffnet die Regler, das Spiel läuft weiter
$('more').addEventListener('click',e=>{ const b=e.target.closest('[data-m]'); if(!b) return; const m=b.dataset.m; $('more').hidden=true;
  if(m==='auto') $('bAuto').click(); if(m==='center') viewTo(1,0,0); if(m==='sound') showSound('game'); if(m==='full') toggleFull(); if(m==='home') $('bHome').click();
  if(m==='ping'){ state.pingMode=true; toast('Tippe das Feld an, das du markieren willst'); }
  });
addEventListener('pointerdown',e=>{ if(!$('more').hidden && !e.target.closest('#more,#bMore')) $('more').hidden=true; },true);
let plT=0, swY=null;
selEl.addEventListener('touchstart',e=>{ swY=PHONE&&selEl.scrollTop<=0?e.touches[0].clientY:null; },{passive:true});
selEl.addEventListener('touchmove',e=>{ if(swY!==null && e.touches[0].clientY-swY>48){ swY=null; deselect(); } },{passive:true});
$('plist').addEventListener('click',e=>{ const b=e.target.closest('.plb'); if(!b) return;
  if(PHONE){ const el=$('plist'), was=el.classList.contains('open'); el.classList.add('open'); clearTimeout(plT); plT=setTimeout(()=>el.classList.remove('open'),5000); if(!was) return; }
  if(b.dataset.ping){ state.pingMode=!state.pingMode; toast(state.pingMode?'Tippe das Feld an, das du markieren willst':'Ping abgebrochen'); } else giveGold(+b.dataset.pl); });
const fsOk = !!document.documentElement.requestFullscreen, standalone = navigator.standalone===true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
function toggleFull(){ try{ if(document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(()=>toast('Vollbild ist hier gesperrt')); }catch(e){ toast('Vollbild ist hier gesperrt'); } }
if(!fsOk || standalone) $('bFull').style.display='none';
$('bFull').addEventListener('click',toggleFull);
addEventListener('keydown',e=>{ if(e.key.toLowerCase()==='f' && fsOk && !e.ctrlKey && !e.metaKey) toggleFull(); });
const fullHint = () => standalone ? '' : fsOk ? '<button class="go sec" id="pFull">Vollbild umschalten (F)</button>' : '<p class="sub" style="margin:10px 2px 0">Vollbild am iPhone: im Browser «Teilen» und dann «Zum Home-Bildschirm» wählen. Von dort startet das Spiel ohne Browserleiste.</p>';
/* Haus-Knopf: zurück ins Startmenü, bei laufendem Match mit Rückfrage */
$('bHome').addEventListener('click',()=>{
  if(!state.started || state.over || (state.wave===0 && !towers.length)){ showMenu(); return; }
  if(!NET.client) state.paused=true;
  openCard(`<h1>Spiel verlassen?</h1><div class="sub">${MAP.name} · Welle ${state.wave}. Dieses Match wird beendet${NET.on?' und du verlässt den Raum':''}. Erfahrung und Bestleistung bleiben erhalten.</div>
  <button class="go" id="pResume">Weiterspielen</button><button class="go quit" id="pMenu">Spiel verlassen</button>`);
});
function setDetail(hi,auto){       // Detailstufe umschalten: Vorschaubilder und alle Modelle neu aufbauen
  HI=hi; autoDetail=false; if(!auto){ prefs.detail=hi?'high':'low'; save(); } for(const k in thumbs) delete thumbs[k];
  for(const t of towers) buildTowerMesh(t); if(hero&&hero.placed) buildTowerMesh(hero.t); recalcAll(); if(MAP&&state.started) buildBar(); lastSel=''; lastInfo='';
  applySkin();
}
function abilClick(){
  if(!hero) return; if(hero.cd>0){ toast(`${hero.def.abil} lädt noch ${Math.ceil(hero.cd)} s`); return; }
  if(hero.id==='cmd'){ if(state.build) setBuild(null); state.aim=!state.aim; state.sel=null; state.fuse=null; showSel(); if(state.aim) toast('Ziel für den Luftschlag antippen'); updateUI(); }
  else if(!useAbility() && hero.id==='hunt') toast('Kein Gegner in Sicht');
}
$('abil').addEventListener('click',abilClick);

infoEl.addEventListener('click',e=>{ const b=e.target.closest('[data-act]'); if(b&&b.dataset.act==='dbuild'){ draftBuild(); return; } if(b&&b.dataset.act==='ddrop'){ draftClear(); updateUI(); return; } if(b&&b.dataset.act==='build'&&state.hover){ touchPlace(); return; } if(b&&b.dataset.act==='fetch'){ ghostFetch(); return; } if(b&&b.dataset.act==='cancel'){ if(state.build) setBuild(null); state.aim=false; if(state.setPt){ state.setPt=null; state.ptPrev=null; routeShow(state.sel); } updateUI(); } if(b&&b.dataset.act==='ptok'){ routeDone(); return; } if(b&&b.dataset.act==='hero') setBuild('hero'); });
let pipInfo = null; const selTab={t:null,p:0};
selEl.addEventListener('click',e=>{
  const t=state.sel; if(!t) return;
  const pt=e.target.closest('.pt'); if(pt){ selTab.p=+pt.dataset.pt; pipInfo=null; updateUI(); return; }
  const pip=e.target.closest('.pip'); if(pip){ const v=pip.dataset.pip.split(',').map(Number); pipInfo=pipInfo&&pipInfo[0]===v[0]&&pipInfo[1]===v[1]?null:v; updateUI(); return; }
  const u=e.target.closest('.ub'); if(u&&u.dataset.p!==undefined){ pipInfo=null; upgrade(t,+u.dataset.p); return; }
  if(e.target.closest('.grab')){ selEl.classList.toggle('min'); liftSel(); return; }      // Handy: Griff klappt das Fenster auf den Kopf zusammen
  const b=e.target.closest('[data-act]'); if(!b) return; const a=b.dataset.act;
  if(a==='sell') sell(t);
  if(a==='close') deselect();
  if(a==='mode'){ const i=MODES.findIndex(m=>m[0]===t.mode); t.mode=MODES[(i+1)%MODES.length][0]; if(NET.client) netSend({t:'cmd',a:'mode',id:t.id,m:t.mode}); updateUI(); }
  if(a==='split') split(t);
  if(a==='route'){ const rs=routesOf(t); if(rs.length<2) toast('Weitere Flugbahnen kommen mit den Ausbauten: Jagdflieger II, Bomber II, Aufklärer II',3600); else { const nx=rs[(rs.indexOf(t.route||'circle')+1)%rs.length]; if(NET.client){ netSend({t:'cmd',a:'route',id:t.id,r:nx}); t.route=nx; } else setRoute(t,nx); if(nx==='line' && t.rx===undefined) routeAsk(t); else routeShow(t); updateUI(); } }
  if(a==='hmode'){ const ms=heliModes(t); if(ms.length<2) toast('Verfolgung und Pendeln gibt es, sobald ein Pfad Stufe III erreicht',3400); else { const nx=ms[(ms.indexOf(heliMode(t))+1)%ms.length]; if(NET.client){ netSend({t:'cmd',a:'route',id:t.id,r:nx}); t.route=nx; } else setRoute(t,nx);
      toast(nx==='hunt'?'Verfolgung: Der Hubschrauber hängt sich an den vordersten Gegner im Einsatzgebiet':nx==='patrol'?'Pendeln: Der Hubschrauber fliegt zwischen Punkt A und B hin und her':'Schweben: Der Hubschrauber bleibt über seinem Punkt',3600); if(nx==='patrol' && t.qx===undefined) routeAsk(t,2); else routeShow(t); updateUI(); } }
  if(a==='point2'){ if(state.setPt===t&&state.ptW===2){ state.setPt=null; state.ptPrev=null; routeShow(t); updateUI(); } else routeAsk(t,2); }
  if(a==='point'){ if(state.setPt===t&&state.ptW!==2){ state.setPt=null; state.ptPrev=null; routeShow(t); updateUI(); } else routeAsk(t); }
  if(a==='fuse'){
    if(state.fuse){ state.fuse=null; }
    else if(!hasPaths(t)) toast('Fusion: Dieser Turm braucht zuerst einen Pfad auf Stufe V');
    else if(!towers.some(o=>canFuse(t,o))) toast(`Kein Partner: Es braucht eine zweite ${TOWERS[t.type].name} mit einem anderen Pfad auf Stufe V`,3200);
    else if(state.gold<nextFuseCost(t)) toast(`Die Fusion kostet ${nextFuseCost(t)} Gold`);
    else { state.fuse=t; toast(`Fusion: Partner antippen · ${nextFuseCost(t)} Gold · rund +${t.members.length>1?150:60} % Schaden`,3600); }
    showSel(); updateUI();
  }
  if(a==='hauto'){ hero.auto=!hero.auto; prefs.auto=hero.auto; save(); if(NET.client) netSend({t:'cmd',a:'hauto',v:hero.auto}); updateUI(); }
  if(a==='hmove'){ if(waveRunning()) toast('Versetzen geht nur zwischen den Wellen'); else setBuild('hero'); }
});
selEl.addEventListener('mouseover',e=>{ const u=e.target.closest('.ub'); if(u&&u.dataset.lv&&state.sel) setBig(state.sel.type,u.dataset.lv.split(',').map(Number),u.dataset.n); });
selEl.addEventListener('mouseleave',()=>setSel(true));
function setBig(type,lv,name){ const im=selEl.querySelector('.ph img'), nm=selEl.querySelector('.ph b'), u=thumb(type,lv); if(im&&u) im.src=u; if(nm) nm.textContent=name; }

let lastInfo='', lastSel='';
function setInfo(){
  let h='';
  const b=state.build;
  if(state.setPt){ const hl=state.setPt.type==='heli'; h=`<div class="t"><b>${hl?(state.ptW===2?'Punkt B':heliMode(state.setPt)==='patrol'?'Punkt A':'Schwebepunkt'):'Flugstrecke'}:</b> ${state.ptPrev&&state.touch?'So fliegt '+(hl?'er':'es')+'. Passt das? Sonst tippe woanders hin.':(hl?'Tippe auf die Karte, wo der Hubschrauber schweben soll.':'Tippe auf die Karte, wohin das Flugzeug fliegen soll.')+' Höchstens 7 Felder von der Basis, der weisse Kreis zeigt die Grenze.'}</div>${state.ptPrev&&state.touch?'<button class="a hot" data-act="ptok">Übernehmen</button>':''}<button class="a" data-act="cancel">Abbrechen</button>`; }
  else if(state.aim) h=`<div class="t"><b>Luftschlag:</b> Tippe das Feld an, das getroffen werden soll.</div><button class="a" data-act="cancel">Abbrechen</button>`;
  else if(b==='hero') h=`<div class="t"><b>${hero.def.name}</b> – wähle ein Feld für deinen Spezialisten. ${hero.def.passive}</div>${state.touch&&state.hover?'<button class="a hot" data-act="build">Hier hin</button>':''}${state.touch?'<button class="a" data-act="fetch">Hierher holen</button>':''}${hero.placed?'<button class="a" data-act="cancel">Abbrechen</button>':''}`;
  else if(b==='raze') h=`<div class="t"><b>Abriss</b> – Mauern antippen oder darüber ziehen. Am PC geht auch Rechtsklick-Ziehen.</div><button class="a" data-act="cancel">Fertig</button>`;
  else if(b && draftOn()){ const d=TOWERS[b], n=draft.add.length, m=draft.del.length, good=n-draft.bad;
    h = n||m ? `<div class="t"><b>Entwurf:</b> ${good?`${good}× ${d.name} für ${draft.cost} Gold`:''}${good&&m?' · ':''}${m?`${m} abreissen (+${draft.back})`:''}${draft.bad?` · <span class="w">${draft.bad} rot: ${(draft.add.find(k=>!k.ok)||{}).why||'geht nicht'}</span>`:''}</div>${good||m?`<button class="a hot" data-act="dbuild">${good?'Bauen':'Abreissen'}</button>`:''}<button class="a" data-act="ddrop">Verwerfen</button>`
      : `<div class="t"><b>${d.name}</b> (${price(d.cost)} Gold) – mit dem Finger über das Feld ziehen. Nochmals tippen oder ziehen nimmt Stücke wieder weg${b==='wall'?', auf gebauten Mauern markiert es sie zum Abriss':''}.</div><button class="a" data-act="cancel">Fertig</button>`; }
  else if(b){ const d=TOWERS[b], hv=state.hover, bn=hv?bonusAt(hv.c,hv.r):null;
    h=`<div class="t"><b>${d.name}</b> (${price(d.cost)} Gold) – ${bn?`<b>Bonusfeld: ${bn==='dmg'?'+25 % Schaden':'+20 % Reichweite'}.</b> `:''}${d.desc}${state.touch&&!d.wall?(hv?' Daran ziehen verschiebt, darauf tippen baut.':' Tippe ein Feld an.'):''}</div>${state.touch&&hv&&!d.wall?'<button class="a hot" data-act="build">Bauen</button>':''}${state.touch&&!d.wall?'<button class="a" data-act="fetch">Hierher holen</button>':''}<button class="a" data-act="cancel">Abbrechen</button>`; }
  else {
    const n=state.wave+1, bw=nextBreakerWave(); let w='';
    if(bw && (bw-state.wave<=2 || enemies.some(e=>e.type==='breaker')))
      w=` <span class="w">⚠ Räumpanzer ${bw===n&&!enemies.some(e=>e.type==='breaker')?'in dieser Welle':enemies.some(e=>e.type==='breaker')?'unterwegs':'in Welle '+bw}: ${breakWalls.length?`reisst ${breakWalls.length} Mauer${breakWalls.length>1?'n':''} ein${breakerDue()?' (rot markiert)':''}`:'findet keinen Grund, Mauern einzureissen'}.</span>`;
    else if(breakWalls.length) w=` <span class="w">⚠ Räumpanzer (Welle ${bw}) würde ${breakWalls.length} Mauer${breakWalls.length>1?'n':''} einreissen.</span>`;
    h=`<div class="t"><b>Welle ${n}:</b> ${describeWave(n)}${state.wave===0&&MAP.mode==='maze'?' · Baue zuerst ein Labyrinth!':''}${w}</div>${hero&&!hero.placed?'<button class="a hot" data-act="hero">Spezialist platzieren</button>':''}`;
  }
  if(h!==lastInfo){ infoEl.innerHTML=h; lastInfo=h; }
}
/* Auswahl-Fenster im Bloons-Stil: Kopf mit Modell, darunter eine Zeile pro Pfad mit Stufen-Punkten und nächstem Upgrade */
function setSel(restore){
  const t=state.sel;
  if(!t){ selEl.hidden=true; lastSel=''; pipInfo=null; return; }
  const X='<button class="a" data-act="close" aria-label="Schliessen">✕</button>';
  let h='', R='';
  if(t.type==='hero'){
    const hh=t.h, d=hh.def, L=heroLvl();
    h=`<div class="ph">${imgTag(heroThumb(hh.id),THEME.heroes[hh.id])}<div><b>${d.name}</b><small>${NET.on&&players[hh.pid]?'Spezialist von '+esc(players[hh.pid].name)+' · ':''}Stufe ${L} · greift selbst an · wird alle 5 Wellen stärker</small></div>${X}</div>
      ${hh===me?`<div class="pa"><button class="a ${hh.auto?'hot':''}" data-act="hauto">Auto-Fähigkeit: ${hh.auto?'an':'aus'}</button><button class="a" data-act="hmove">Versetzen</button></div>`:''}
      <div class="msg"><b style="color:var(--txt)">Passiv:</b> ${d.passive}<br><b style="color:var(--txt)">${d.abil}</b> (Taste Q, alle ${d.cd} s): ${d.active}</div>`;
  } else {
    const d=TOWERS[t.type], lv=lvOf(t), name=towerName(t), P=PATHS[t.type], sellB=`<button class="a sell" data-act="sell">Verkaufen +${refund(t)}</button>`;
    if(NET.on && (t.owner||0)!==NET.pid) h=`<div class="ph">${thumbTag(t.type,lv)}<div><b>${name}</b><small>Gehört ${esc((players[t.owner||0]||{}).name||'einem Mitspieler')}. Nur der Besitzer kann ausbauen oder verkaufen.</small></div>${X}</div>`;
    else if(d.wall) h=`<div class="ph">${thumbTag(t.type,lv)}<div><b>${name}</b><small>Blockiert den Weg. Keine Upgrades.</small></div>${X}</div><div class="pa">${sellB}</div>`;
    else {
      const s=t.stats, fused=t.members.length>1, bn=bonusAt(t.c,t.r), PC=THEME.pathColors;
      const sub = !s.dmg ? `${d.support?`Umkreis ${f1(s.range)} · Türme darin sehen Getarnte${s.buff?` · +${pct(s.buff)} % Schaden`:''}${s.supRange?` · +${pct(s.supRange)} % Reichweite`:''}`:''}${d.support&&s.income?' · ':''}${s.income?`${s.income} Gold pro Welle`:''}${s.interest?` · ${pct(s.interest)} % Zinsen (max. ${s.icap}, voll ab ${Math.ceil(s.icap/s.interest)} Gold)`:''}${s.disc?`<br>Umkreis ${f1(s.range)}: Ausbauten ${pct(s.disc)} % billiger${s.supBounty?` · +${s.supBounty} Gold pro Abschuss`:''}${s.bossGold?` · ${s.bossGold} Gold pro Boss`:''}`:''}${d.bank?`<br>Bisher verdient: ${t.earned||0} Gold${t.saved?` · ${t.saved} Gold Rabatt gegeben`:''}`:''}`
        : d.mine ? `Minen: Schaden ${f1(s.dmg)} · Fläche ${f1(s.splash)} · alle ${f1(s.rate)} s · höchstens ${s.cap} · Umkreis ${f1(s.range)}`
        : `Schaden ${f1(s.dmg)} · ${f1(1/s.rate)}/s · Reichweite ${s.range>15?'ganze Karte':f1(s.range)}<br>${s.air?'Boden + Luft':'nur Boden'}${s.see?' · sieht Getarnte':''}${s.ap||s.splash?' · knackt Panzer':''}${t.buffed?' · verstärkt':''}${bn?' · Bonusfeld':''}`;
      let btn='';
      btn=(s.dmg&&!d.mine?`<button class="a" data-act="mode">Ziel: ${MODES.find(m=>m[0]===t.mode)[1]}</button>`:'')
        +(t.type==='air'?`<button class="a" data-act="route">Bahn: ${(ROUTES.find(r=>r[0]===(t.route||'circle'))||ROUTES[0])[1]}${routesOf(t).length>1?' ›':''}</button>${t.route==='line'?`<button class="a ${state.setPt===t?'hot':''}" data-act="point">Strecke setzen</button>`:''}`:'')
        +(t.type==='heli'?`<button class="a" data-act="hmode">Modus: ${HELI_MODES.find(q=>q[0]===heliMode(t))[1]}${heliModes(t).length>1?' ›':''}</button><button class="a ${state.setPt===t&&state.ptW!==2?'hot':''}" data-act="point">${heliMode(t)==='patrol'?'Punkt A setzen':heliMode(t)==='hunt'?'Wartepunkt setzen':'Schwebepunkt setzen'}</button>${heliMode(t)==='patrol'?`<button class="a ${state.setPt===t&&state.ptW===2?'hot':''}" data-act="point2">Punkt B setzen</button>`:''}`:'')
        +(!FUSION[t.type]?'':t.members.length<FUSE_MAX?`<button class="a ${state.fuse===t?'hot':hasPaths(t)&&state.gold>=nextFuseCost(t)?'':'off'}" data-act="fuse">Fusion · ${nextFuseCost(t)}</button>`:'')
        +(fused?`<button class="a" data-act="split">Trennen</button>`:'');
      h=`<div class="ph">${thumbTag(t.type,lv)}<div><b>${name}</b><small>${fused?`Fusion Grad ${pct(s.grade)} % · +${pct(s.fuseMul-1)} % ${s.dmg?'Schaden':d.bank?'Einkommen':'Wirkung'}<br>`:''}${sub}</small></div>${X}</div><div class="pa">${btn}${sellB}</div>${state.fuse===t?fuseInfo(t):''}`;
      if(state.fuse===t) h+='<div class="msg"><b style="color:var(--txt)">Fusion:</b> Tippe einen grün markierten Turm an. Er verschmilzt mit diesem, sein Feld bleibt als Fundament stehen.</div>';
      else { if(PHONE){ if(selTab.t!==t){ selTab.t=t; selTab.p=Math.max(0,lv.indexOf(Math.max(...lv))); }
          R+=`<div class="ptabs">${P.map((x,p)=>`<button class="a pt ${p===selTab.p?'on':''}" data-pt="${p}" style="--pc:${hex(PC[p])}">${x.name}<small>${lv[p]?'Stufe '+ROMAN[lv[p]]:'–'}</small></button>`).join('')}</div>`; }
       for(let p=0;p<P.length;p++){ if(PHONE && p!==selTab.p) continue;
        const m = upMember(t,p), mc = m?m.lv[p]:0, cur = Math.max(mc,lv[p]);      // angezeigt wird die höchste Stufe aller verschmolzenen Türme
        let pips=''; for(let k=1;k<=MAX_TIER;k++) pips+=`<i class="pip ${k<=cur?'on':''} ${pipInfo&&pipInfo[0]===p&&pipInfo[1]===k?'pick':''}" data-pip="${p},${k}" title="${P[p].names[k-1]}"></i>`;
        let right;
        if(m && canUp(t,m,p)){ const tier=mc+1, cost=upCost(t,tier), l2=lv.slice(), nm=P[p].names[tier-1]; l2[p]=tier;
          right=`<button class="ub ${state.gold<cost?'poor':''}" data-p="${p}" data-lv="${l2.join(',')}" data-n="${nm}">${thumbTag(t.type,l2)}<span><b>${nm}</b><small>${upgradeText(t.type,m.lv,p,tier)}</small></span><em>${cost}</em></button>`; }
        else right=`<div class="ub lock">${cur>=MAX_TIER?'Maximal ausgebaut':fused&&!m?'Nicht Teil dieser Fusion':cur===0?'Gesperrt: nur zwei Pfade pro Turm':'Gesperrt: Nebenpfad geht nur bis Stufe II'}</div>`;
        R+=`<div class="prow" style="--pc:${hex(PC[p])}"><div class="pl"><b>${P[p].name}</b><span class="pips">${pips}</span></div>${right}</div>`;
        if(pipInfo&&pipInfo[0]===p){ const k=pipInfo[1]; R+=`<div class="pinfo"><b>${ROMAN[k]} · ${P[p].names[k-1]}:</b> ${upgradeText(t.type,[0,0,0,0],p,k)}</div>`; }
      } }
    }
  }
  h=`<div class="grab"></div><div class="pL">${h}</div>${R?`<div class="pR">${R}</div>`:''}`;
  if(h!==lastSel){ const was=selEl.hidden, sc=selEl.scrollTop; selEl.innerHTML=h; lastSel=h; selEl.hidden=false; selEl.scrollTop=was?0:sc;
    if(was){ selEl.classList.remove('in'); void selEl.offsetWidth; selEl.classList.add('in'); } liftSel(); }
  else if(restore && t.members) setBig(t.type,lvOf(t),towerName(t));
}
function updateUI(){
  if(!MAP) return;
  { const ge=$('gold'), old=+ge.textContent; ge.textContent=state.gold; if(state.gold>old){ const ch=ge.parentElement; ch.classList.remove('bump'); void ch.offsetWidth; ch.classList.add('bump'); } } { const le=$('lives'); if(state.lives<+le.textContent && state.started && state.wave>0) buzz([45,35,45]); le.textContent=state.lives; } $('wavenum').textContent=state.wave;
  for(const b of document.querySelectorAll('.tb')){ const k=b.dataset.k; b.classList.toggle('sel',k===state.build); b.classList.toggle('poor',!!TOWERS[k]&&state.gold<buildCost(k)); if(TOWERS[k]&&DIFFS[state.diff].dup){ const cs=b.querySelector('.c'), v=buildCost(k); if(cs&&cs.textContent!=v){ cs.textContent=v; } b.classList.toggle('dup',v>price(TOWERS[k].cost)); } }
  { const from=MAP&&MAP.alt?' · von '+entryName(state.wave%SPAWNS.length):''; $('wave').innerHTML = waveRunning()?`Welle ${state.wave+1}<small>früh rufen +5${from}</small>`:`Welle ${state.wave+1}<small>${state.autoTimer>0?'startet gleich':'starten'}${from}</small>`; }
  $('wave').classList.toggle('rdy',!waveRunning()); $('bAuto').classList.toggle('on',state.auto); $('bSpeed').textContent=String(state.speed).replace('.',',')+'×';
  setInfo(); setSel(); if(state.build) updateGhost(); updateAbil(true);
}
let abilKey='';
function updateAbil(force){
  const el=$('abil'); if(!hero){ el.hidden=true; return; } el.hidden=false;
  const key=Math.ceil(hero.cd)+'|'+state.aim+'|'+hero.auto; if(!force&&key===abilKey) return; abilKey=key;
  el.className=(hero.cd<=0?'ready':'')+(state.aim?' aim':'');
  el.innerHTML=`${hero.def.abil}<small>${hero.cd>0?Math.ceil(hero.cd)+' s':hero.auto?'Auto':'bereit · Q'}</small><span class="cdb" style="width:${Math.round((1-hero.cd/hero.def.cd)*100)}%"></span>`;
}
let toastT=0;
function toast(msg,ms){ if(state.acting) return; const t=$('toast'); t.textContent=msg; t.style.top=(topEl.getBoundingClientRect().bottom+10+(NET.on&&state.started?38:0))+'px'; t.classList.add('show'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('show'),ms||1900); }

/* ---------- Menüs ---------- */
const card=$('card'), ov=$('ov');
const CARD_KIND = [[/class="mtitle/,'menu'],[/<h1>Lexikon/,'lex'],[/<h1>(Pause|Menü)</,'pause'],[/<h1>Ausrüstung/,'arts'],[/<h1>(Lobby|Mehrspieler)/,'net'],[/<h1>Gewonnen/,'win'],[/<h1>Basis gefallen/,'over'],[/<h1>Anleitung/,'help']];
function openCard(html,wide){ ov.classList.remove('fullm','homem'); const mw=state.menu&&!state.started; if(state.booted) setTimeout(layout,0); card.className='card'+(wide?' wide':''); card.dataset.w=(CARD_KIND.find(k=>k[0].test(html.slice(0,400)))||[0,'dlg'])[1]; card.innerHTML=html; card.scrollTop=0; if(mw) card.classList.add('mwin'); ov.classList.remove('hide'); }
const mapThumbs={};
function mapThumb(m){
  if(typeof MAPIMG!=='undefined' && MAPIMG[m.id]) return MAPIMG[m.id];                       // echte Aufnahme der 3D-Karte
  if(mapThumbs[m.id]) return mapThumbs[m.id];
  const S=12, cv=document.createElement('canvas'); cv.width=COLS*S; cv.height=ROWS*S; const x=cv.getContext('2d'), T=themeOf(m), px=v=>(v+.5)*S, dot=(c,r,rad,col)=>{ x.fillStyle=col; x.beginPath(); x.arc(px(c),px(r),rad*S,0,7); x.fill(); };
  x.fillStyle=T.g[0]; x.fillRect(0,0,cv.width,cv.height); x.fillStyle=T.g[1]; for(let i=0;i<40;i++) x.fillRect((i*37%COLS)*S+(i%5),(i*53%ROWS)*S+(i%7),S*.8,S*.5);      // gemalter Boden wie im Spiel, ohne Felder
  if(m.ways){ x.lineJoin=x.lineCap='round'; for(const [w,col] of [[1,T.edge],[.8,T.road]]){ x.strokeStyle=col; x.lineWidth=w*S; for(const way of m.ways){ x.beginPath(); way.forEach((q,k)=>k?x.lineTo(px(q[0]),px(q[1])):x.moveTo(px(q[0]),px(q[1]))); x.stroke(); } } }
  for(const [c,r] of m.rocks||[]) dot(c,r,.5,T.obs==='water'||(m.wet&&m.wet.some(q=>q[0]===c&&q[1]===r))?'#3f86a6':T.obs==='sakura'?'#e895b0':T.obs==='atree'?'#c8622a':T.obs==='dead'?'#3a3326':T.obs==='tree'?'#24401f':T.obs==='ice'?'#a8cfe6':T.obs==='mesa'?'#9a6e3c':T.obs==='ruin'?'#3c3c38':'#5a5d58');
  for(const [c,r,k] of m.bonus||[]) dot(c,r,.34,hex(k==='dmg'?THEME.bonusDmg:THEME.bonusRange));
  const sp=m.spawns||m.ways.map(q=>q[0]), g=m.goal||m.ways[0][m.ways[0].length-1];
  for(const [c,r] of sp) dot(c,r,.42,hex(THEME.spawn)); dot(g[0],g[1],.42,hex(THEME.goal));
  return mapThumbs[m.id]=cv.toDataURL();
}
/* ---------- Übersicht aller Ränge: Abzeichen, nötige Erfahrung, Belohnung ---------- */
function showRanks(){
  const cur=rankOf(prog.xp);
  let h=`<h1>Ränge</h1><div class="sub">Erfahrung gibt es für jede geschaffte Welle und für Siege. Du bist <b style="color:var(--txt)">${RANKS[cur]}</b> mit ${prog.xp} Erfahrung.</div><div class="rlist">`;
  RANKS.forEach((n,r)=>{ const need=RANK_XP[r], done=r<=cur, nxt=r===cur+1;
    h+=`<div class="rrow ${done?'done':''} ${r===cur?'mine':''}">${rankBadge(r,44)}<span><b>${n}${r===cur?' <i class="anew">DEIN RANG</i>':''}</b><small>${r?`ab ${need} Erfahrung`:'Startrang'}${nxt?` · noch ${need-prog.xp}`:''}</small></span><span class="rget">${r?rankGives(r):'–'}</span></div>`; });
  h+=`</div><h1 style="margin-top:18px">Orden</h1><div class="sub">Für jeden besiegten Endboss gibt es einen Orden.</div><div class="rlist">`;
  for(const [k,d] of [['warlord','Leicht · Welle 25'],['fortress','Mittel · Welle 35'],['cruiser','Welle 50']]){ const n=(prog.boss||{})[k]||0, col=k==='cruiser'?'#d9b24a':k==='fortress'?'#b9c0c6':'#b07a45';
    h+=`<div class="rrow ${n?'done':''}"><svg width="44" height="44" viewBox="0 0 44 44" style="opacity:${n?1:.3}"><path d="M14 2h16l-4 14h-8z" fill="#8a2f28"/><circle cx="22" cy="28" r="12" fill="${col}" stroke="#1c1f1a" stroke-width="2"/><path d="M22 20l2.4 5 5.4.6-4 3.8 1.1 5.4-4.9-2.8-4.9 2.8 1.1-5.4-4-3.8 5.4-.6z" fill="#1c1f1a" opacity=".55"/></svg><span><b>${ENEMIES[k].name}</b><small>${d}</small></span><span class="rget">${n?n+'× besiegt':'noch offen'}</span></div>`; }
  h+=`</div><button class="go stick" id="rBack">Zurück</button>`;
  openCard(h,true); card.scrollTop=0; const el=card.querySelector('.rrow.mine'); if(el) el.scrollIntoView({block:'center'});
}
let menuPage='home', menuLvl='', menuPgI=0;
function showMenu(pg){
  if(pg) menuPage=pg; else if(state.started) menuPage='home';
  if(NET.on) netClose();
  if(state.booted){ tutEnd0(); if(state.started && !state.over){ award(false); if(!state.tut && MAP && state.wave>(bests[MAP.id]||0)){ bests[MAP.id]=state.wave; save(); } } } state.menu=true; state.started=false; state.paused=false; state.over=false; resetView(); wake(false); if(state.booted) layout();
  const LVO={leicht:0,mittel:1,schwer:2}, maps=MAPS.filter(m=>m.mode===prefs.mode).sort((a,b)=>LVO[a.level]-LVO[b.level]); if(!maps.some(m=>m.id===prefs.map)) prefs.map=maps[0].id;      // nach Stufe geordnet
  const m=MAPS.find(x=>x.id===prefs.map); if(MAP!==m || towers.length || enemies.length || hero) { clearField(); loadMap(m); recomputePaths(); if(state.booted) fitCamera(); }
  const won = x => (wins[x.id]||[]).map(d=>DIFFS[d].name).join(', ');
  if(prefs.unlockAll){ delete prefs.unlockAll; save(); } if(!heroOpen(prefs.hero)) prefs.hero='hunt'; if(!mapOpen(m)) { prefs.map=maps.find(mapOpen).id; return showMenu(); }
  const medal = x => `<span class="med">${Object.keys(DIFFS).map(d=>`<i title="${MEDAL[d][0]}: ${DIFFS[d].name}" style="${(wins[x.id]||[]).includes(d)?'background:'+MEDAL[d][1]:''}"></i>`).join('')}</span>`;
  const stars = k => { const l=mastery(k); return `<small><span class="stars">${'★'.repeat(l)}<span style="opacity:.25">${'★'.repeat(5-l)}</span></span> Meisterstufe ${l}${l>1?` · Fähigkeit lädt ${(l-1)*4} % schneller`:''}</small>`; };
  /* Menü im Vollbild: Startbildschirm, Kartenwahl (Reiter nach Stufe, sechs Karten pro Seite), Schwierigkeit, Spezialist, Einstellungen */
  const touchDev=state.touch||(window.matchMedia&&matchMedia('(pointer:coarse)').matches), PG=menuPage, LV=['leicht','mittel','schwer'], LVN={leicht:'Leicht',mittel:'Mittel',schwer:'Schwer'};
  const IC={ lex:'<svg viewBox="0 0 24 24"><path d="M4 5c3-1.5 5-1.5 8 0v14c-3-1.5-5-1.5-8 0zM20 5c-3-1.5-5-1.5-8 0v14c3-1.5 5-1.5 8 0z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    art:'<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.700 6.700 19.600l1.100-6L3.400 9.400l6-.8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    mp:'<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3.200" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="9" r="2.600" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.500 20c.500-4 2.500-6 5.500-6s5 2 5.500 6M14.500 14.500c3-.800 6 .700 6.800 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    gear:'<svg viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" d="M9.75 4.74L10.27 1.95L13.73 1.95L14.25 4.74L15.55 5.28L17.89 3.67L20.33 6.11L18.72 8.45L19.26 9.75L22.05 10.27L22.05 13.73L19.26 14.25L18.72 15.55L20.33 17.89L17.89 20.33L15.55 18.72L14.25 19.26L13.73 22.05L10.27 22.05L9.75 19.26L8.45 18.72L6.11 20.33L3.67 17.89L5.28 15.55L4.74 14.25L1.95 13.73L1.95 10.27L4.74 9.75L5.28 8.45L3.67 6.11L6.11 3.67L8.45 5.28ZM12 8.3a3.7 3.7 0 1 0 0 7.4a3.7 3.7 0 1 0 0-7.4Z"/></svg>',
    off:'<svg viewBox="0 0 24 24"><path d="M12 3v9" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M6.800 6.600a8 8 0 1 0 10.400 0" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>',
    back:'<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>', fwd:'<svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' };
  const head = (title,sub,back,extra) => `<div class="mtitle mhead"><button class="hm-ic" data-pg="${back}" aria-label="Zurück">${IC.back}</button><div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>${extra||'<i></i>'}</div>`;
  /* Aufmarsch am unteren Rand: Türme links, Gegner rechts. Füllt leere Flächen mit Elementen aus dem Spiel. */
  const decor = (seed) => { const tw=['mg','gun','rapid','mortar','rocket','sniper','arty','flak','pak','tesla','flame','radar'], en=Object.keys(ENEMIES).filter(k=>!ENEMIES[k].final&&k!=='mini'), pick=(a,i)=>a[(seed*7+i*5)%a.length];
    const T=[0,1,2,3].map(i=>{ const ty=pick(tw,i), lv=[0,0,0,0]; lv[(seed+i)%PATHS[ty].length]=[5,3,5,4][i]; return `<img alt="" draggable="false" src="${thumb(ty,lv)||''}">`; }).join(''), E=[0,1,2,3].map(i=>`<img alt="" draggable="false" src="${enemyThumb(pick(en,i))||''}">`).join('');
    return thumbR?`<div class="mdecor" aria-hidden="true"><div class="dl">${T}</div><div class="dr">${E}</div></div>`:''; };
  const modeSel = `<div class="mmodes"><button class="opt mmd ${prefs.mode==='track'?'on':''}" data-mode="track" ><img class="mmi" alt="" src="${MAPIMG.schlange}"><i class="mck"></i><b>Strecke</b><small>Fester Weg. Türme stehen daneben.</small></button>
    <button class="opt mmd ${prefs.mode==='maze'?'on':''}" data-mode="maze" ><img class="mmi" alt="" src="${MAPIMG.feld}"><i class="mck"></i><b>Labyrinth</b><small>Offenes Feld. Du baust den Weg mit Türmen und Mauern selbst.</small></button></div>`;
  let H;
  if(PG==='map'){ if(!menuLvl || !maps.some(x=>x.level===menuLvl)) menuLvl=m.level; const all=maps.filter(x=>x.level===menuLvl), pages=Math.max(1,Math.ceil((all.length+1)/6)); menuPgI=Math.max(0,Math.min(pages-1,menuPgI)); const list=all.slice(menuPgI*6,menuPgI*6+6), rnd=list.length<6;
    const tab=l=>{ const ms=maps.filter(x=>x.level===l), got=ms.reduce((n,x)=>n+(wins[x.id]||[]).length,0); return `<button class="mtab ${l===menuLvl?'on':''}" data-lvl="${l}"><b>${LVN[l]}</b><small>${got} / ${ms.length*3} Medaillen</small></button>`; };
    H=`${head('Karte wählen','Zuerst den Modus, dann eine Karte antippen','home')}
    <h2 class="mlab">Spielmodus</h2>${modeSel}<h2 class="mlab">Karte</h2>
    <div class="mtabs">${LV.filter(l=>maps.some(x=>x.level===l)).map(tab).join('')}</div>
    <div class="mpager">${pages>1?`<button class="hm-ic" data-mpg="-1" ${menuPgI?'':'disabled'} aria-label="Vorige Seite">${IC.back}</button>`:''}
    <div class="grid maps6">${list.map(x=>mapOpen(x)?`<button class="opt ${x.id===prefs.map?'on':''}" data-map="${x.id}"><img alt="" src="${mapThumb(x)}"><b>${x.name}${medal(x)}</b><small>${bests[x.id]?'Bestleistung: Welle '+bests[x.id]:'noch nicht gespielt'}</small></button>`
      :`<button class="opt lock"><img alt="" src="${mapThumb(x)}"><b>${x.name}</b><small>Gesperrt: braucht ${MAP_MEDALS[x.level]} ${MAP_MEDALS[x.level]>1?'Medaillen':'Medaille'} (du hast ${medals()})</small></button>`).join('')}${rnd?`<button class="opt rnd" data-map="?"><span class="q">?</span><b>Zufallskarte</b><small>lost eine deiner offenen Karten aus</small></button>`:''}</div>
    ${pages>1?`<button class="hm-ic" data-mpg="1" ${menuPgI<pages-1?'':'disabled'} aria-label="Nächste Seite">${IC.fwd}</button>`:''}</div>
    <p class="sub mfoot">${pages>1?`Seite ${menuPgI+1} von ${pages} · `:''}Medaillen: Ziel auf Leicht = Bronze, Mittel = Silber, Schwer = Gold.</p>${decor(1)}`; }
  else if(PG==='go') H=`${head('Schwierigkeit','Tippe auf eine Stufe, um zu starten','map')}
    <div class="mgo"><div class="mgopic"><img alt="" src="${mapThumb(m)}"><div class="mgocap"><b>${m.name}${medal(m)}</b><small>${prefs.mode==='maze'?'Labyrinth':'Strecke'} · Stufe ${m.level} · ${bests[m.id]?'Bestleistung: Welle '+bests[m.id]:'noch nicht gespielt'}</small></div></div>
    <div class="mgoside"><div class="mdiffs">${Object.keys(DIFFS).map(k=>{ const got=(wins[m.id]||[]).includes(k); if(!diffOpen(k,m.id)) return `<button class="opt mdiff d-${k} lock"><i class="mmed" style="background:${MEDAL[k][1]};opacity:.3"></i><span><b>${DIFFS[k].name}</b><small>Gesperrt: zuerst ${MEDAL[DIFFS[k].needs][0]} auf ${DIFFS[DIFFS[k].needs].name} holen</small></span><small class="mm">gibt ${MEDAL[k][0]}</small></button>`; return `<button class="opt mdiff d-${k} ${prefs.diff===k?'on':''}" data-diff="${k}"><i class="mmed" style="background:${MEDAL[k][1]}${got?'':';opacity:.45'}"></i><span><b>${DIFFS[k].name}</b><small>${DIFFS[k].lives} Leben · Ziel: Welle ${DIFFS[k].goal}${DIFFS[k].sp?' · keine Heilung · weniger Kopfgeld · gleiche Türme werden teurer · Boss alle 5 Wellen':''}</small></span><small class="mm">${got?MEDAL[k][0]+' geholt':'gibt '+MEDAL[k][0]}</small></button>`; }).join('')}</div>
      <button class="msc" data-pg="hero">${imgTag(heroThumb(prefs.hero),THEME.heroes[prefs.hero])}<span><small>Spezialist · antippen zum Wechseln</small><b>${HEROES[prefs.hero].name}</b><small>${HEROES[prefs.hero].abil}${prefs.auto?' · automatisch':''}</small></span></button></div></div>${decor(2)}`;
  else if(PG==='hero'){ const k0=prefs.hero, hh=HEROES[k0];
    H=`${head('Spezialist','Bleibt gewählt, bis du ihn änderst','home')}
    <div class="mhero"><div class="mhlist">${HERO_KEYS.map(k=>heroOpen(k)?`<button class="opt ${k===prefs.hero?'on':''}" data-hero="${k}">${imgTag(heroThumb(k),THEME.heroes[k])}<span><b>${HEROES[k].name}</b><small>${HEROES[k].abil}</small></span></button>`
      :`<button class="opt lock">${imgTag(heroThumb(k),THEME.heroes[k])}<span><b>${HEROES[k].name}</b><small>ab Rang ${rankBadge(HERO_RANK[k],13)}${RANKS[HERO_RANK[k]]}</small></span></button>`).join('')}</div>
    <div class="mhbig">${thumbR?`<canvas class="spin" id="heroSpin" data-h="${k0}" width="320" height="320"></canvas>`:imgTag(heroThumb(k0),THEME.heroes[k0])}<h2>${hh.name}</h2>${stars(k0)}
      <p><b>Dauerwirkung:</b> ${hh.passive}</p><p><b>${hh.abil}:</b> ${hh.active}</p>
      <label class="chk"><input type="checkbox" id="mAuto" ${prefs.auto?'checked':''}> Fähigkeit automatisch einsetzen</label>
      <button class="go sec" id="mArt">Ausrüstung: Kriegsartefakte (${prog.inv.length})${artNew()?` <i class="anew">${artNew()} NEU</i>`:''}</button></div></div>${decor(3)}`; }
  else if(PG==='set') H=`${head('Einstellungen','Gilt für alle Matches und wird gespeichert','home')}
    <div class="mset"><h2>Ton</h2><button class="go sec" id="mSound" style="margin-top:0">Lautstärke einstellen${muted?' (Ton ist aus)':''}</button>
    <h2>Anzeige</h2><div class="seg">${fsOk&&!standalone?'<button class="go sec" id="mFull" style="margin:0">Vollbild</button>':''}<button class="go sec" id="mNum" style="margin:0">Schadenszahlen: ${prefs.dmgNum===false?'aus':'an'}</button><button class="go sec" id="mShake" style="margin:0">Kamerawackeln: ${prefs.shake===false?'aus':'an'}</button></div>
    ${fsOk||standalone?'':fullHint()}
    <p class="sub" style="margin:8px 0 0;font-size:12px">Grafik: ${HI?'hoch':'niedrig'}. Das Spiel senkt die Details selbst, wenn es nicht flüssig läuft.</p>
    <h2>Hilfe</h2><div class="seg"><button class="go sec" id="mHelp" style="margin:0">Anleitung</button><button class="go sec" id="mTut" style="margin:0">Geführte Runde</button></div>
    ${touchDev?'':`<h2>Spiel ohne Internet</h2><button class="go sec" id="mDown" style="margin-top:0">Offline-Version speichern</button><p class="sub" style="margin:4px 0 0;font-size:12px">Eine Datei zum Spielen ohne Internet. Bleibt auf dem heutigen Stand.</p>`}
    <p class="sub" style="text-align:center;margin:14px 0 0;font-size:12px">Version ${VERSION}</p></div>`;
  else H=`<div class="hm-top"><button class="hm-rank" id="mRanks">${rankBar()}</button><div class="hm-tr"><span class="hm-med"><i></i>${medals()} Medaillen</span><button class="hm-ic" data-pg="set" aria-label="Einstellungen" title="Einstellungen">${IC.gear}</button><button class="hm-ic hm-quit" id="mQuit" aria-label="Spiel beenden" title="Spiel beenden">${IC.off}</button></div></div>
    <div class="mtitle hm-title"><h1>${GAME_NAME}</h1><p>Bau deine Verteidigung. Halte die Wellen auf.</p></div>
    <div class="hm-mid"><button class="hm-chip" id="mPlay"><b>Schnellstart</b><small>${m.name} · ${DIFFS[diffOpen(prefs.diff,m.id)?prefs.diff:DIFFS[prefs.diff].needs].name}</small></button><button class="hm-chip ${prefs.tut?'':'hl'}" id="mTut"><b>Erste Schritte</b><small>Geführte Runde, 3 Minuten</small></button></div>
    <div class="hm-bottom">
      <button class="hm-round" data-pg="hero"><span class="ri">${imgTag(heroThumb(prefs.hero),THEME.heroes[prefs.hero])}</span><b>Spezialist</b><small>${HEROES[prefs.hero].name}</small></button>
      <button class="hm-round" id="mArt"><span class="ri">${IC.art}</span><b>Artefakte</b><small>${prog.inv.length}${artNew()?` · ${artNew()} neu`:''}</small></button>
      <button class="hm-play" data-pg="map"><b>Spielen</b></button>
      <button class="hm-round" id="mLex"><span class="ri">${IC.lex}</span><b>Lexikon</b><small>Türme und Gegner</small></button>
      <button class="hm-round" id="mMP"><span class="ri">${IC.mp}</span><b>Koop</b><small>mit Code</small></button>
    </div>
    <div id="mNew">${newHtml()}</div>
    <p class="hm-ver">Version ${VERSION}${newVer?` · <button class="a hot" id="mUpd" style="height:30px">Neue Version ${newVer} laden</button>`:''}</p>`;
  openCard(H,true); card.classList.remove('mwin'); card.dataset.w='menu'; card.dataset.mp=PG; card.classList.add('full','pg-'+PG); ov.classList.add('fullm'); ov.classList.toggle('homem',PG==='home');
  if(!verAsked && /^https?:/.test(location.protocol)){ verAsked=true;           // liegt online schon eine neuere Version, einen Knopf zum Neuladen zeigen
    fetch(location.pathname+'?t='+Date.now(),{cache:'no-store'}).then(r=>r.text()).then(t=>{ const m=/const VERSION='([^']+)'/.exec(t); if(m&&m[1]!==VERSION){ newVer=m[1]; if($('mPlay')){ const sc=card.scrollTop; showMenu(); card.scrollTop=sc; } } }).catch(()=>{}); }
}
let verAsked=false;
/* ---------- Lexikon: alle Waffen mit Stufen und Fusionen, Gegner, Spezialisten ---------- */
const lex = {tab:'w', w:'gun', back:'menu'};
const enemyThumb = k => thumbOf('en|'+k,()=>BUILD.enemy(k).group);
function showLex(back){
  if(back) lex.back=back; const sc=back?0:card.scrollTop, PC=THEME.pathColors;
  let h=`<h1>Lexikon</h1><div class="tabs main">${[['w','Waffen'],['e','Gegner'],['h','Spezialisten']].map(([k,n])=>`<button class="a ${lex.tab===k?'hot':''}" data-lt="${k}">${n}</button>`).join('')}</div>`;
  if(lex.tab==='w'){
    const type=lex.w, d=TOWERS[type], P=PATHS[type], b=d.wall?null:lvStats(type,[0,0,0,0]);
    h+=`<div class="tabs">${TOWER_KEYS.map(k=>`<button class="a ${k===type?'hot':''}" data-lw="${k}">${TOWERS[k].name}</button>`).join('')}</div>
    <div class="lhead">${thumbTag(type)}<div><b>${d.name}</b> · ${d.cost} Gold<br>${d.desc}${b&&b.dmg&&!d.mine?`<br><small>Schaden ${f1(b.dmg)} · ${f1(1/b.rate)}/s · ${d.craft?'Angriffsradius um das Fluggerät':'Reichweite'} ${b.range>15?'ganze Karte':f1(b.range)} · ${b.air?'Boden und Luft':'nur Boden'}${b.see?' · sieht Getarnte':''}${b.ap||b.splash?' · knackt Panzerung':''}</small>`:''}</div></div>`;
    if(type==='air') h+=`<p class="sub" style="margin:10px 0 0"><b>Flugbahnen:</b> Am Anfang kreist das Flugzeug um die Basis. «Acht» kommt mit Jagdflieger II, «Linie» (Strecke selbst legen) mit Bomber II, «Grosser Kreis» mit Aufklärer II. Ab Jagdflieger IV verfolgt es den vordersten Gegner, ab Stufe IV in einem Pfad startet ein zweites Flugzeug. Zwischen den Wellen landet es. Flakpanzer zwingen es für 5 Sekunden zur Basis zurück.</p>`;
    if(type==='heli') h+=`<p class="sub" style="margin:10px 0 0"><b>Schwebepunkt:</b> Der Hubschrauber schwebt über einem Punkt, den du im Turmfenster setzt, höchstens 7 Felder von der Basis. Flakpanzer zwingen ihn für 5 Sekunden zur Basis zurück. <b>Ab Stufe III</b> gibt es im Turmfenster zwei weitere Modi: <b>Verfolgung</b> (hängt sich an den vordersten Gegner im Einsatzgebiet) und <b>Pendeln</b> (fliegt zwischen zwei Punkten hin und her).</p>`;
    if(d.water) h+=`<p class="sub" style="margin:10px 0 0"><b>Nur auf Wasser:</b> Jede Karte hat mindestens einen Teich, pro Wasserfeld passt ein Boot.</p>`;
    if(d.noFuse) h+=`<p class="sub" style="margin:6px 0 0">Diese Waffe lässt sich nicht fusionieren.</p>`;
    if(P){ h+=`<p class="sub" style="margin:10px 0 0">Ein Turm darf einen Hauptpfad bis Stufe V und einen Nebenpfad bis Stufe II haben.</p>`;
      P.forEach((path,p)=>{ h+=`<h2 style="color:${hex(PC[p])}">Pfad ${p+1}: ${path.name}</h2><div class="lrow">`;
        for(let t=1;t<=MAX_TIER;t++){ const lv=[0,0,0,0]; lv[p]=t; h+=`<div class="lt">${thumbTag(type,lv)}<b>${ROMAN[t]} · ${path.names[t-1]}</b>${upgradeText(type,[0,0,0,0],p,t)}<span class="c">${Math.round((d.cost*.85+12)*TIER_COST[t-1]/5)*5} Gold</span></div>`; }
        h+='</div>'; }); }
    if(FUSION[type]){ h+=`<h2>Fusionen</h2><p class="sub" style="margin:0 0 8px">Zwei Türme mit verschiedenen Hauptpfaden auf Stufe V lassen sich für ${FUSE_PRICE[type][0]} Gold verschmelzen, ein dritter für weitere ${FUSE_PRICE[type][1]}: alle Effekte zusammen, rund +60 % Schaden zu zweit und +150 % zu dritt. Je mehr in Nebenpfaden steckt, desto höher der Grad und der Bonus.</p><div class="lgrid">`;
      for(const mk of Object.keys(FUSION[type]).map(Number).filter(x=>x!==15).sort((x,y)=>x.toString(2).replace(/0/g,'').length-y.toString(2).replace(/0/g,'').length||x-y)){
        const lv=[0,1,2,3].map(i=>mk>>i&1?5:0); h+=`<div class="lt">${thumbTag(type,lv)}<b>${FUSION[type][mk]}</b>${lv.map((v,i)=>v?P[i].name:'').filter(Boolean).join(' + ')}</div>`; }
      h+='</div>'; }
  }
  if(lex.tab==='e'){
    h+=`<p class="sub">Gegner, die du noch nie gesehen hast, bleiben verdeckt. Die Leben steigen mit jeder Welle.</p><div class="lgrid">`;
    for(const k of Object.keys(ENEMIES).sort((a,b)=>ENEMIES[a].from-ENEMIES[b].from)){ const d=ENEMIES[k], ok=seen[k];
      h+=`<div class="lt ${ok?'':'unk'}">${imgTag(enemyThumb(k),THEME.enemies[k].color)}<b>${ok?d.name:'???'}</b>${ok?`Leben ${d.hp} · Tempo ${f1(d.speed)} · ${d.bounty} Gold · kostet ${d.lives} Leben<br>${d.info}`:'Noch nicht entdeckt.'}<span class="c">ab Welle ${d.from}</span></div>`; }
    h+='</div>';
  }
  if(lex.tab==='h'){
    h+=`<p class="sub">Ein Spezialist pro Match. Er greift selbst an (sieht Getarnte, durchschlägt Panzerung) und steigt alle 5 Wellen eine Stufe: Angriff und Fähigkeit werden je +35 % stärker.</p><div class="lgrid wide">`;
    for(const k of HERO_KEYS){ const d=HEROES[k];
      h+=`<div class="lt">${imgTag(heroThumb(k),THEME.heroes[k])}<b>${d.name}</b><b style="font-size:12px">Passiv</b>${d.passive}<b style="font-size:12px;margin-top:4px">${d.abil} · alle ${d.cd} s</b>${d.active}</div>`; }
    h+='</div>';
  }
  openCard(h+`<button class="go stick" id="lBack">Zurück</button>`,true); card.scrollTop=sc;
}
/* Zurück-Taste oder Zurück-Geste des Handys: eine Menüseite zurück statt die Seite zu verlassen */
addEventListener('popstate',e=>{ if(!state.menu || state.started || card.dataset.w!=='menu') return; const st=e.state&&e.state.m; showMenu(st||'home'); });
try{ history.replaceState({m:undefined},''); }catch(x){}
/* Wischen in der Kartenwahl: nächste Seite, sonst nächste Stufe */
{ let sx=null, sy=0; card.addEventListener('touchstart',e=>{ sx=card.dataset.mp==='map'&&card.dataset.w==='menu'?e.touches[0].clientX:null; sy=e.touches[0].clientY; },{passive:true});
  card.addEventListener('touchend',e=>{ if(sx===null) return; const t=e.changedTouches[0], dx=t.clientX-sx, dy=t.clientY-sy; sx=null; if(Math.abs(dx)<60 || Math.abs(dx)<Math.abs(dy)*1.6) return;
    const d=dx<0?1:-1, nx=card.querySelector(`[data-mpg="${d}"]:not([disabled])`); if(nx){ menuPgI+=d; showMenu(); return; }
    const tabs=[...card.querySelectorAll('.mtab')].map(b=>b.dataset.lvl), i=tabs.indexOf(menuLvl)+d; if(i>=0&&i<tabs.length){ menuLvl=tabs[i]; menuPgI=0; showMenu(); } },{passive:true}); }
card.addEventListener('click',e=>{
  if(card.dataset.w==='menu'){ const pg=e.target.closest('[data-pg]'); if(pg){ const to=pg.dataset.pg, back=to==='home'||(card.dataset.mp==='go'&&to==='map');
      if(back && history.state && history.state.m!==undefined){ try{ history.back(); return; }catch(x){} } showMenu(to); if(!back) try{ history.pushState({m:to},''); }catch(x){} return; }
    const lv=e.target.closest('[data-lvl]'); if(lv){ menuLvl=lv.dataset.lvl; menuPgI=0; showMenu(); return; }
    const mp=e.target.closest('[data-mpg]'); if(mp){ if(!mp.disabled){ menuPgI+=+mp.dataset.mpg; showMenu(); } return; } }
  const o=e.target.closest('.opt');
  if(o && o.classList.contains('lock')) return;
  if(o && (o.dataset.lmode||o.dataset.lmap||o.dataset.ldiff||NET.lobby&&NET.on)) return;                           // Karten in der Lobby behandelt net.js
  if(o){ const sc=card.scrollTop; for(const k of ['mode','map','hero','diff']) if(o.dataset[k]) prefs[k]=o.dataset[k]; if(prefs.map==='?'){ const ms=MAPS.filter(x=>x.mode===prefs.mode&&mapOpen(x)); prefs.map=ms[(Math.random()*ms.length)|0].id; toast('Zufallskarte: '+MAPS.find(x=>x.id===prefs.map).name); } save(); if(card.dataset.mp==='map' && o.dataset.map){ showMenu('go'); try{ history.pushState({m:'go'},''); }catch(x){} return; } if(card.dataset.mp==='go' && o.dataset.diff){ startMatch(); return; } if(o.dataset.mode){ menuLvl=''; menuPgI=0; } showMenu(); card.scrollTop=sc; return; }
  const lt=e.target.closest('[data-lt],[data-lw]');
  if(lt){ if(lt.dataset.lt) lex.tab=lt.dataset.lt; if(lt.dataset.lw) lex.w=lt.dataset.lw; showLex(); return; }
  const id=e.target.id;
  if(id==='mQuit'){ openCard(`<h1>Spiel beenden?</h1><div class="sub">Dein Fortschritt ist gespeichert.</div><button class="go quit" id="mQuitGo">Beenden</button><button class="go sec" id="mQuitNo">Zurück</button>`); }
  if(id==='mQuitNo') showMenu('home');
  if(id==='mQuitGo'){ try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(x){} try{ window.close(); }catch(x){}
    setTimeout(()=>{ openCard(`<h1>Bis bald!</h1><div class="sub">Der Browser lässt das Spiel dieses Fenster nicht selbst schliessen. Du kannst den Tab oder das Fenster jetzt schliessen.</div><button class="go sec" id="mQuitNo">Zurück ins Hauptmenü</button>`); },350); }
  if(id==='mNum'){ prefs.dmgNum=prefs.dmgNum===false; save(); showMenu(); }
  if(id==='mShake'){ prefs.shake=prefs.shake===false; save(); showMenu(); }
  if(id==='mAuto'){ prefs.auto=e.target.checked; save(); }
  if(id==='mUpd'){ location.replace(location.pathname+'?v='+Date.now()); return; }
  if(id==='mPlay') startMatch();
  if(id==='mTut') startTut();
  if(id==='pRestart'||id==='gAgain'){ if(NET.host) backToLobby(); else if(!NET.on) startMatch(); }
  if(id==='mMP') showMP();
  if(id==='mpHost') mpHost();
  if(id==='mpJoin') mpJoin();
  if(id==='lbStart') lobbyStart();
  if(id==='lbLeave'||id==='mpBack') showMenu();
  { const lh=e.target.closest('[data-lh]'); if(lh) lobbyHero(lh.dataset.lh); }
  if(id==='mHelp') showHelp('menu');
  if(id==='pHelp') showHelp('pause');
  if(id==='mRanks') showRanks();
  if(id==='rBack') showMenu();
  if(id==='mLex') showLex('menu');
  if(id==='pLex') showLex('pause');
  if(id==='pResume'||id==='wGo') resume();
  if(id==='pQuit'){ document.getElementById('bHome').click(); return; }      // mit Rückfrage, weil der Knopf jetzt direkt neben «Weiterspielen» steht
  if(id==='pCenter'){ resume(); viewTo(1,0,0); }
  if(id==='hBack'||id==='lBack'){ if((id==='hBack'?card.dataset.back:lex.back)==='pause') showPause(); else showMenu(); }
  if(id==='pSound') showSound('pause');
  if(id==='mSound') showSound('menu');
  if(id==='mDown') downloadGame();
  if(id==='mGet') downloadGame();
  if(id==='sMute'){ muted=!muted; save(); showSound(card.dataset.sback); if(!muted) sfx('build'); }
  if(id==='sReset'){ prefs.vol=Object.assign({},VOL0); muted=false; save(); volApply(); showSound(card.dataset.sback); sfx('build'); }
  if(id==='sBack'){ if(card.dataset.sback==='pause') showPause(); else if(card.dataset.sback==='game') ov.classList.add('hide'); else showMenu(); }
  if(id==='pFull'||id==='mFull') toggleFull();
  if(id==='pDetail'){ setDetail(!HI); showPause(); }
  if(id==='pNum'){ prefs.dmgNum=prefs.dmgNum===false; save(); showPause(); }
  if(id==='pShake'){ prefs.shake=prefs.shake===false; save(); showPause(); }
  if(id==='pAuto'){ state.auto=!state.auto; if(state.auto&&!waveRunning()&&state.wave>0) state.autoTimer=1; showPause(); }
  if(id==='pMenu'||id==='gMenu') showMenu();
});
function clearField(){
  for(const t of towers.slice()) { craftDrop(t); scene.remove(t.group); disposeGroup(t.group); for(const m of t.members.slice(1)) if(m.base){ scene.remove(m.base); disposeGroup(m.base); } }
  towers.length=0; grid.fill(null);
  for(const e of enemies) if(!e.dead) removeEnemy(e); enemies.length=0;
  for(const s of shots) scene.remove(s.m); shots.length=0; for(const b of bomblets) scene.remove(b.m); bomblets.length=0;
  for(const f of fx) scene.remove(f.m); fx.length=0;
  while(mines.length) dropMine(0); spawnQueue.length=0; undo.length=0;
  if(ghost){ scene.remove(ghost); disposeGroup(ghost,true); ghost=null; }
  for(const h of heroes) if(h.t.group){ scene.remove(h.t.group); disposeGroup(h.t.group); } heroes=[]; hero=me=null; uid=0;
  Object.assign(state,{gold:DIFFS[state.diff].gold+(NET.on?0:rankGold()),lives:DIFFS[state.diff].lives,wave:0,time:0,pendingBonus:0,hadWave:false,autoTimer:0,sel:null,hover:null,build:null,fuse:null,aim:false,won:false});
  showSel(); warnPool.show([],()=>{}); ringGhost.visible=cellMark.visible=false;
}
/* cfg: {map, diff, heroes:[{id,auto}], me} – im Einzelspieler aus den eigenen Einstellungen */
/* ---------- Geführte erste Runde: ein Schritt nach dem anderen, jeder wartet auf die passende Handlung ---------- */
const TUT = [
  {t:'Gegner kommen links bei <b>FEIND</b> und wollen rechts zu deiner <b>Basis</b>. Setze zuerst deinen Spezialisten: Tippe ein Feld direkt neben dem Weg an.', ok:()=>hero&&hero.placed},
  {t:'Wähle unten das <b>MG-Nest</b> und baue es neben den Weg. Die Pfeile zeigen, wo die Gegner laufen.', hl:'.tb[data-k="mg"]', ok:()=>towers.some(t=>t.type==='mg')},
  {t:'Starte die erste Welle mit dem gelben Knopf.', hl:'#wave', pre:()=>setBuild(null), ok:()=>state.wave>=1},
  {t:'Türme und Spezialist schiessen von selbst. Jeder Abschuss bringt Gold, jeder Gegner, der durchkommt, kostet Leben.', ok:()=>state.wave>=1&&!waveRunning()},
  {t:'Jetzt das Labyrinth: Öffne <b>Bauten</b>, wähle die <b>Mauer</b> und ziehe eine Reihe quer über den Weg (am Handy danach auf «Bauen» tippen). Die Gegner müssen aussen herum, ihr Weg wird länger. Ganz zumauern geht nicht.',
    hl:()=>state.tab==='b'?'.tb[data-k="wall"]':'.tabb[data-tab="b"]', pre:()=>gain(40), ok:()=>towers.filter(t=>t.type==='wall').length>=4},
  {t:'Tippe dein MG-Nest an und kaufe einen <b>Ausbau</b>. Jeder Turm hat vier Pfade: einer geht bis Stufe V, ein zweiter bis Stufe II.', pre:()=>{ gain(40); setBuild(null); }, ok:()=>towers.some(t=>t.members&&t.members.some(m=>m.lv&&m.lv.some(v=>v>0)))},
  {t:'Baue mit deinem Gold noch ein oder zwei Türme und starte dann Welle 2. Die Fähigkeit deines Spezialisten lädt sich auf, ihr Knopf sitzt neben «Welle starten».', hl:'#wave', pre:()=>deselect(), ok:()=>state.wave>=2&&!waveRunning()},
  {t:'Geschafft! Zwei gleiche Türme mit verschiedenen Pfaden auf Stufe V lassen sich später <b>fusionieren</b>, eine <b>Bank</b> bringt laufend Gold, und im <b>Lexikon</b> (Pausenmenü) stehen alle Waffen und Gegner.', end:true},
];
function tutShow(){
  const T=state.tut, s=TUT[T.i]; $('coach').innerHTML=`<div><small>Erste Schritte · ${T.i+1} von ${TUT.length}</small>${s.t}</div><button class="a ${s.end?'hot':''}" data-tut="${s.end?'end':'skip'}">${s.end?'Weiterspielen':'Überspringen'}</button>`;
  $('coach').hidden=false;
}
function tutEnd0(){ if(state.tut){ state.tut=null; $('coach').hidden=true; document.body.classList.remove('tut'); for(const e of document.querySelectorAll('.hl')) e.classList.remove('hl'); } }
function tutEnd(){ if(!state.tut) return; state.tut=null; $('coach').hidden=true; document.body.classList.remove('tut'); for(const e of document.querySelectorAll('.hl')) e.classList.remove('hl'); prefs.tut=1; save(); }
function tutTick(){
  const T=state.tut; if(!T) return; let s=TUT[T.i];
  if(s.ok && s.ok()){ T.i++; s=TUT[T.i]; sfx('up'); if(s.pre) s.pre(); tutShow(); updateUI(); }
  const sel=typeof s.hl==='function'?s.hl():s.hl||'', el=sel?document.querySelector(sel):null;
  if(sel!==T.hl || (el&&!el.classList.contains('hl'))){ for(const e of document.querySelectorAll('.hl')) e.classList.remove('hl'); T.hl=sel; if(el) el.classList.add('hl'); }
}
function startTut(){
  startMatch({map:'feld',diff:'easy',heroes:[{id:prefs.hero,auto:true}],me:0}); state.auto=false; state.tut={i:0,hl:''}; document.body.classList.add('tut'); tutShow(); updateUI();
}
$('coach').addEventListener('click',e=>{ const b=e.target.closest('[data-tut]'); if(b) tutEnd(); });
function startMatch(cfg){
  tutEnd0();
  if(!cfg && !diffOpen(prefs.diff,prefs.map)){ prefs.diff=DIFFS[prefs.diff].needs; save(); }
  cfg = cfg || {map:prefs.map, diff:prefs.diff, heroes:[{id:prefs.hero,auto:prefs.auto}], me:0}; state.xpW=0;
  state.diff=cfg.diff; { const xb=document.getElementById('xbadge'); if(xb) xb.hidden=!DIFFS[state.diff].extra; } clearField(); loadMap(MAPS.find(m=>m.id===cfg.map));
  heroes = cfg.heroes.map((h,i)=>makeHero(h.id,i,h.auto,NET.on?artClean(h.art):artOf(h.id))); hero = me = heroes[cfg.me]; state.lootDone=false; state.bossKill=null;
  if(!NET.on){ state.gold+=hero.art.gold; state.lives+=hero.art.lives; } else if(NET.host) state.lives+=heroes.reduce((a,h)=>a+h.art.lives,0);
  if(NET.host) for(const p of players){ p.hero=heroes[p.pid]; p.gold=DIFFS[cfg.diff].gold+p.hero.art.gold; if(!p.pid) state.gold=p.gold; }
  Object.assign(state,{menu:false,started:true,paused:false,over:false,tab:'w',netRun:0,acting:0});
  ov.classList.add('hide'); recomputePaths(); buildBar(); lastInfo=lastSel=''; resetView(); wake(true); fpsAcc=fpsN=0; updateUI(); fitCamera(); sfx('wave'); drawPlayers();
  setBuild('hero'); toast(`Platziere deinen Spezialisten: ${hero.def.name}`);
}
/* Herunterladen und Versionshinweis: die Einzeldatei liegt auf GitHub Pages, version.json nennt dort die neueste Version */
const HOME='https://edolas27.github.io/TD/', ON_PAGES=/github\.io$/.test(location.hostname); let farVer=null;
function downloadGame(){ const url=HOME+'dist/tower-defense.html'; toast('Lade herunter …');
  fetch(url,{cache:'no-store'}).then(r=>{ if(!r.ok) throw 0; return r.blob(); }).then(b=>{ const a=document.createElement('a'), o=URL.createObjectURL(b); a.href=o; a.download='Crossfire.html'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(o),8000); toast('Gespeichert als Crossfire.html. Per Doppelklick starten.',4500); })
  .catch(()=>{ try{ window.open(url,'_blank'); }catch(e){} toast('Download hier nicht möglich. Öffne edolas27.github.io/TD im Browser.',5500); }); }
function verNum(v){ const m=String(v).match(/(\d+)\s*$/); return m?+m[1]:0; }
function newHtml(){ return farVer?`<div class="newv">Neue Version verfügbar: <b>${farVer}</b> <button class="a" id="mGet">Herunterladen</button></div>`:''; }      // nur für heruntergeladene Kopien; auf der Webseite gibt es den Knopf «Neue Version laden»
function checkVersion(){ if(ON_PAGES) return; try{ fetch(HOME+'version.json',{cache:'no-store'}).then(r=>r.json()).then(j=>{ if(verNum(j.v)>verNum(VERSION)){ farVer=j.v; const el=document.getElementById('mNew'); if(el) el.innerHTML=newHtml(); } }).catch(()=>{}); }catch(e){} }
setTimeout(checkVersion,1500);
/* Ton-Menü: Gesamtlautstärke und vier Gruppen, Probeton beim Loslassen */
const VOLTEST = { all:'boom', w:'shot', x:'boom', e:'kill', u:'build' };
function showSound(back){
  const v=k=>Math.round(volOf(k)*100), row=(k,n)=>`<label class="vol"><span>${n}</span><input type="range" min="0" max="100" step="5" value="${v(k)}" data-vol="${k}"><b>${v(k)}</b></label>`;
  openCard(`<h1>Ton</h1><div class="sub">Regler verschieben und loslassen: dann spielt ein Probeton.</div>
  ${row('all','Gesamt')}${row('w','Waffen')}${row('x','Explosionen')}${row('e','Gegner und Wellen')}${row('u','Bauen und Knöpfe')}
  <div class="pgrid"><button class="go sec" id="sMute">Ton: ${muted?'aus':'an'}</button><button class="go sec" id="sReset">Zurücksetzen</button></div>
  <button class="go" id="sBack">Zurück</button>`); card.dataset.sback=back;
}
card.addEventListener('input',e=>{ const el=e.target, k=el.dataset&&el.dataset.vol; if(!k) return; prefs.vol=Object.assign({},VOL0,prefs.vol); prefs.vol[k]=el.value/100; el.nextElementSibling.textContent=el.value; volApply(); });
card.addEventListener('change',e=>{ const el=e.target, k=el.dataset&&el.dataset.vol; if(!k) return; save(); sndLast[VOLTEST[k]]=0; sfx(VOLTEST[k]); });
function showPause(){
  if(!state.started||state.over) return; if(!NET.client) state.paused=true;
  openCard(`<h1>${NET.on?'Menü':'Pause'}</h1><div class="sub">${NET.on?'Das Spiel läuft weiter · ':''}${MAP.name} · ${DIFFS[state.diff].name} · Welle ${state.wave} von ${DIFFS[state.diff].goal} · ${hero.def.name}</div>
  <div class="ptop"><button class="go" id="pResume">Weiterspielen</button><button class="go quit" id="pQuit">Spiel verlassen</button></div><div class="pgrid">
  <button class="go sec" id="pCenter">Karte zentrieren</button>
  <button class="go sec" id="pHelp">Anleitung</button>
  <button class="go sec" id="pLex">Lexikon</button>
  <button class="go sec" id="pSound">Ton einstellen${muted?' (aus)':''}</button>
  <button class="go sec" id="pAuto">Wellen automatisch starten: ${state.auto?'an':'aus'}</button>
  <button class="go sec" id="pDetail">Grafik-Details: ${HI?'hoch':'niedrig'}</button>
  <button class="go sec" id="pNum">Schadenszahlen: ${prefs.dmgNum===false?'aus':'an'}</button>
  <button class="go sec" id="pShake">Kamerawackeln: ${prefs.shake===false?'aus':'an'}</button>
  ${fullHint()}
  ${NET.client?'':`<button class="go sec" id="pRestart">${NET.host?'Zurück in die Lobby':'Neustart'}</button>`}
  </div>`);
}
function resume(){ if(!NET.client) state.paused=false; ov.classList.add('hide'); updateUI(); }
function showHelp(back){
  openCard(`<h1>Anleitung</h1><div class="sub">Kurz und knapp</div>
  <h2>Ziel</h2>
  <ul><li>Gegner kommen beim <b style="color:${hex(THEME.spawn)}">roten Pfeil (${THEME.spawnLabel})</b> und laufen zum <b style="color:${hex(THEME.goal)}">blauen Tor (${THEME.goalLabel})</b>. Jeder, der durchkommt, kostet Leben.</li>
  <li>Die gelben Pfeile am Boden zeigen live, wo die Gegner entlanglaufen.</li>
  <li><b>Labyrinth:</b> Du baust mit Türmen und Mauern den Weg selbst. Ganz zumauern geht nicht. <b>Strecke:</b> Der Weg ist fest, du baust daneben.</li>
  <li>Farbige Bonusfelder geben dem Turm darauf +25 % Schaden (rot) oder +20 % Reichweite (grün).</li></ul>
  <h2>Upgrades und Fusion</h2>
  <ul><li>Jede Waffe hat <b>vier Pfade mit fünf Stufen</b>, jede Stufe bringt eine neue Fähigkeit. Ein Turm darf <b>einen Hauptpfad bis Stufe V und einen Nebenpfad bis Stufe II</b> haben.</li>
  <li>Die <b>Bank</b> greift nicht an, zahlt aber während jeder Welle laufend Gold aus.</li>
  <li>Alle Stufen, Gegner und Spezialisten findest du im <b>Lexikon</b>.</li>
  <li><b>Mehrspieler:</b> Einer erstellt einen Raum und gibt den sechsstelligen Code weiter. Jeder hat eigenes Gold, einen eigenen Spezialisten und eigene Türme. Abschuss- und Wellengold bekommen alle. In der Spielerliste oben links schickst du per Antippen 25 Gold, «Ping» (Taste G) markiert ein Feld für alle.</li>
  <li><b>Fusion:</b> Zwei Türme derselben Waffe mit <b>verschiedenen Hauptpfaden auf Stufe V</b> lassen sich verschmelzen. Der Preis hängt von der Waffe ab und steht auf dem Fusions-Knopf. Der neue Turm hat alle Effekte und rund <b>+60 % Schaden</b>, zu dritt <b>+150 %</b>. Die alten Felder bleiben als Fundament stehen. <b>Trennen</b> stellt alle Türme wieder hin, das Fusionsgold gibt es nicht zurück.</li>
  <li>Verkaufen: zwischen den Wellen 100 % zurück, während einer Welle 70 %.</li></ul>
  <h2>Spezialist</h2>
  <ul><li>Du wählst einen Spezialisten pro Match und stellst ihn aufs Feld. Zwischen den Wellen kannst du ihn gratis versetzen.</li>
  <li>Er hat eine passive Wirkung und eine Fähigkeit mit Abklingzeit. Mit «Auto» setzt er sie selbst ein.</li></ul>
  <h2>Besondere Gegner</h2>
  <ul><li><b>Drohnen</b> fliegen direkt zur Basis. Der Mörser trifft sie nur mit dem Flak-Pfad.</li>
  <li><b>Räumpanzer</b> reissen Mauern ein, wenn ihnen das mehr als ${BREAK_COST} Felder Umweg spart. Betroffene Mauern tragen ein <b style="color:${hex(THEME.warn)}">rotes Warnzeichen</b>. Türme und Fundamente brechen sie nicht.</li>
  <li><b>Sanitäter</b> reparieren Gegner in ihrer Nähe, <b>Transporter</b> setzen beim Zerstören drei Trupps ab.</li>
  <li><b>Tarnwagen</b> sind getarnt: Nur Türme mit «sieht getarnte Gegner» (z. B. der Sniper) zielen auf sie. Flächenschaden trifft sie trotzdem.</li>
  <li><b>Schützenpanzer</b> sind gepanzert: Es wirken nur Flächenschaden, Feuer, Gift und Türme mit «durchschlägt Panzerung».</li>
  <li><b>EKF-Wagen</b> sind abgeschirmt: Störsender wirken nicht auf sie.</li></ul>
  <h2>Steuerung</h2>
  <ul><li><b>PC:</b> Die Zifferntasten wählen Türme, Tab wechselt zwischen Waffen und Bauten, Klick baut. Mauern: gedrückt halten und ziehen. Rechtsklick-Ziehen oder X reisst Mauern ab. Leertaste = Welle, Q = Fähigkeit, M , . - = Upgrade auf Pfad 1 bis 4, Entf = verkaufen, Strg+Z = letzten Bau zurück, + / − = Tempo, P = Pause, F = Vollbild.</li>
  <li><b>Touch:</b> Turm wählen, Feld antippen = Vorschau, nochmals tippen oder «Bauen» = bauen. Mit dem Finger ziehen schiebt die Vorschau über dem Daumen mit. Mauern und Abriss: über die Felder wischen. Lange auf einen Turm drücken zeigt Reichweite und Kurzinfo.</li>
  <li><b>Zoom:</b> Zwei Finger auseinanderziehen zoomt, zwei Finger schieben verschiebt die Karte. Ist gezoomt und nichts zum Bauen gewählt, verschiebt auch ein Finger (am PC die linke Maustaste). Beim Bauen an den Bildschirmrand ziehen lässt die Karte mitwandern. Doppeltipp auf ein freies Feld zoomt dorthin und wieder zurück. Am PC: Mausrad zoomt, mittlere Maustaste (oder Rechtsklick-Ziehen, wenn gerade kein Mauer-Abriss aktiv ist) verschiebt.</li></ul>
  <button class="go" id="hBack">Zurück</button>`);
  card.dataset.back=back;
}
function showWin(){
  state.paused=true; netAll({t:'end',kind:'win',wave:state.wave}); const id=MAP.id, d=state.diff;
  const newMed=!(wins[id]||[]).includes(d), aw0=newMed?null:0, aw=(()=>{ const m0=MAPS.filter(mapOpen); if(newMed) wins[id]=(wins[id]||[]).concat(d); const a=award(true)||{gainX:0,news:[]}; for(const m of MAPS) if(mapOpen(m)&&!m0.includes(m)&&!a.news.includes('Neue Karte: '+m.name)) a.news.push('Neue Karte: '+m.name); if(newMed) a.news.unshift(`Medaille: ${MEDAL[d][0]} auf ${MAP.name}`); return a; })();
  if(state.wave>(bests[id]||0)) bests[id]=state.wave; save(); sfx('abil');
  openCard(`<h1>Gewonnen!</h1><div class="sub">${MAP.name} · ${DIFFS[d].name} · Welle ${state.wave} geschafft</div><div class="big">${state.lives} Leben übrig</div>${awardHtml(aw)}${savedLine(id,d)}
  <button class="go" id="wGo">Endlos weiterspielen</button><button class="go sec" id="gMenu">Zurück zum Hauptmenü</button>`);
}
function gameOver(){
  state.over=true; netAll({t:'end',kind:'over',wave:state.wave}); const w=state.wave, old=bests[MAP.id]||0;
  if(w>old){ bests[MAP.id]=w; save(); } const aw=award(false);
  openCard(`<h1>Basis gefallen</h1><div class="sub">${MAP.name} · du hast durchgehalten bis Welle</div><div class="big">${w}</div>
  <p class="sub" style="margin-top:10px">${w>old?'Neue Bestleistung!':'Bestleistung: Welle '+old}</p>${awardHtml(aw)}
  <button class="go" id="gAgain">${NET.host?'Zurück in die Lobby':'Nochmal spielen'}</button><button class="go sec" id="gMenu">Zurück zum Hauptmenü</button>`);
}
