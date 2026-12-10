/* =====================================================================
   KRIEGSARTEFAKTE – Ausrüstung für Spezialisten
   Fünf Seltenheiten, drei Plätze pro Spezialist (Waffe, Ausrüstung, Abzeichen), fünf Sets mit Bonus bei zwei und drei Teilen.
   Gefunden werden sie nach dem Match; drei gleiche lassen sich zur nächsten Seltenheit verschmelzen.
   Gespeichert in prog: inv = [{u, k, r}], eq = {heldId: [u, u, u]}, pity = Matches ohne Fund.
   ===================================================================== */
const RARITY = [
  {name:'Ordonnanz',          col:'#a7afb8'},
  {name:'Modifiziert',        col:'#6fcf5a'},
  {name:'Spezialanfertigung', col:'#4da3ff'},
  {name:'Prototyp',           col:'#b98bff'},
  {name:'Experimentell',      col:'#ffd23f'},
];
const ART_SLOTS = ['Waffe','Ausrüstung','Abzeichen'];
/* Grundwerte pro Seltenheit: Prozentwerte als Anteil, gold und lives als feste Zahl */
const ART_STATS = {
  cd:    {v:[.03,.05,.08,.11,.15], t:v=>`Fähigkeit lädt ${apct(v)} schneller`},
  aura:  {v:[.04,.07,.10,.14,.18], t:v=>`Wirkbereich des Spezialisten +${apct(v)}`},
  dmg:   {v:[.06,.10,.15,.20,.26], t:v=>`Schaden des Spezialisten +${apct(v)}`},
  rate:  {v:[.04,.07,.10,.14,.18], t:v=>`Spezialist feuert ${apct(v)} schneller`},
  abil:  {v:[.05,.08,.12,.16,.22], t:v=>`Fähigkeit ${apct(v)} stärker`},
  gold:  {v:[4,7,10,14,20],        t:v=>`+${v} Startgold`},
  lives: {v:[1,1,2,2,3],           t:v=>`+${v} Leben zum Start`},
};
const apct = v => Math.round(v*100)+' %';
const ART_SETS = {
  pio:  {name:'Pionier',     two:{gold:15},  twoT:'+15 Startgold',                 three:{price:.06}, threeT:'Bauen und Ausbauen kostet 6 % weniger'},
  auf:  {name:'Aufklärer',   two:{aura:.10}, twoT:'Wirkbereich des Spezialisten +10 %',  three:{see:1},     threeT:'Türme im Wirkbereich des Spezialisten sehen Getarnte'},
  stu:  {name:'Sturmtrupp',  two:{dmg:.15},  twoT:'Schaden des Spezialisten +15 %',      three:{abil:.25},  threeT:'Fähigkeit 25 % stärker'},
  art:  {name:'Artillerist', two:{rate:.12}, twoT:'Spezialist feuert 12 % schneller',    three:{tdmg:.05},  threeT:'Türme im Wirkbereich des Spezialisten machen 5 % mehr Schaden'},
  ver:  {name:'Versorger',   two:{wgold:3},  twoT:'+3 Gold nach jeder Welle',      three:{cd:.12},    threeT:'Fähigkeit lädt 12 % schneller'},
};
/* Schlüssel = Set + Platz. Jedes Teil hat einen festen Grundwert, die Stärke kommt von der Seltenheit. */
const ARTS = {
  pio0:{set:'pio',slot:0,name:'Feldspaten',        stat:'gold'},  pio1:{set:'pio',slot:1,name:'Werkzeugtasche',   stat:'cd'},    pio2:{set:'pio',slot:2,name:'Pionierabzeichen',   stat:'lives'},
  auf0:{set:'auf',slot:0,name:'Zielfernrohr',      stat:'rate'},  auf1:{set:'auf',slot:1,name:'Feldstecher',      stat:'aura'},  auf2:{set:'auf',slot:2,name:'Späherabzeichen',    stat:'cd'},
  stu0:{set:'stu',slot:0,name:'Sturmgewehr',       stat:'dmg'},   stu1:{set:'stu',slot:1,name:'Splitterweste',    stat:'lives'}, stu2:{set:'stu',slot:2,name:'Tapferkeitsorden',   stat:'abil'},
  art0:{set:'art',slot:0,name:'Richtaufsatz',      stat:'abil'},  art1:{set:'art',slot:1,name:'Munitionsgurt',    stat:'rate'},  art2:{set:'art',slot:2,name:'Kanonierabzeichen',  stat:'dmg'},
  ver0:{set:'ver',slot:0,name:'Signalpistole',     stat:'aura'},  ver1:{set:'ver',slot:1,name:'Zahlmeisterkasse', stat:'gold'},  ver2:{set:'ver',slot:2,name:'Logistikabzeichen',  stat:'cd'},
};
const ART_KEYS = Object.keys(ARTS);
const ART_RANK = {2:1, 5:2, 8:2, 11:3, 12:4};                         // Rang (Index) -> Seltenheit des sicheren Artefakts
const NO_ART = () => ({cd:0,aura:0,dmg:0,rate:0,abil:0,gold:0,lives:0,price:0,see:0,tdmg:0,wgold:0,top:0});      // top = höchste angelegte Seltenheit, für den Sockelring

prog.inv = prog.inv||[]; prog.eq = prog.eq||{}; prog.pity = prog.pity||0; prog.uid = prog.uid||0; prog.rk = prog.rk||0;
const saveProg = () => { try{ localStorage.setItem('td_prog',JSON.stringify(prog)); }catch(e){} };
const artItem = u => prog.inv.find(i=>i.u===u);
const artText = it => ART_STATS[ARTS[it.k].stat].t(ART_STATS[ARTS[it.k].stat].v[it.r]);
const artName = it => `<b style="color:${RARITY[it.r].col}">${ARTS[it.k].name}</b>`;
function addArt(k,r){ const it={u:++prog.uid,k,r,n:1}; prog.inv.push(it); return it; }      // n = neu, bis die Ausrüstung einmal geöffnet wurde
const artNew = () => prog.inv.filter(i=>i.n).length;
/* Summe aller Boni der Ausrüstung eines Spezialisten, inklusive Set-Boni */
function artOf(hid){
  const a=NO_ART(), sets={}; a.sets=sets;
  for(const u of prog.eq[hid]||[]){ const it=u&&artItem(u); if(!it) continue; const d=ARTS[it.k]; a[d.stat]+=ART_STATS[d.stat].v[it.r]; a.top=Math.max(a.top,it.r); sets[d.set]=(sets[d.set]||0)+1; }
  for(const s in sets){ const S=ART_SETS[s]; if(sets[s]>=2) for(const k in S.two) a[k]+=S.two[k]; if(sets[s]>=3) for(const k in S.three) a[k]+=S.three[k]; }
  return a;
}
/* fürs Netz: nur die Zahlen, begrenzt auf das, was mit drei experimentellen Teilen und Set höchstens möglich ist */
const ART_MAX = {cd:.45,aura:.5,dmg:.7,rate:.5,abil:.7,gold:60,lives:8,price:.06,see:1,tdmg:.05,wgold:3,top:4};
function artClean(a){ const o=NO_ART(); if(a) for(const k in ART_MAX) o[k]=Math.max(0,Math.min(ART_MAX[k],+a[k]||0)); return o; }
function equip(hid,u){
  const it=artItem(u); if(!it) return; const slot=ARTS[it.k].slot;
  for(const h in prog.eq) prog.eq[h]=prog.eq[h].map(x=>x===u?0:x);                // ein Teil kann nur ein Spezialist tragen
  const e=prog.eq[hid]=prog.eq[hid]||[0,0,0]; e[slot]=u; saveProg();
}
function unequip(hid,slot){ if(prog.eq[hid]){ prog.eq[hid][slot]=0; saveProg(); } }
const wornBy = u => { for(const h in prog.eq) if(prog.eq[h].includes(u)) return h; return null; };
/* drei gleiche (gleiches Teil, gleiche Seltenheit) -> eines der nächsten Seltenheit; getragene Teile werden zuletzt verbraucht */
function mergeable(it){ return it.r<RARITY.length-1 && prog.inv.filter(x=>x.k===it.k&&x.r===it.r).length>=3; }
function mergeArt(it){
  if(!mergeable(it)) return null; const same=prog.inv.filter(x=>x.k===it.k&&x.r===it.r).sort((a,b)=>(wornBy(a.u)?1:0)-(wornBy(b.u)?1:0)).slice(0,3);
  let hid=null, slot=ARTS[it.k].slot; for(const x of same){ const w=wornBy(x.u); if(w){ hid=w; prog.eq[w][slot]=0; } prog.inv.splice(prog.inv.indexOf(x),1); }
  const n=addArt(it.k,it.r+1); if(hid) prog.eq[hid][slot]=n.u; saveProg(); return n;
}
/* Beute nach dem Match. Chance steigt mit Welle und Schwierigkeit, Sieg ist sicher, Pechschutz: spätestens jedes fünfte Match. */
function rollRarity(boost){
  const w=[55,27,12,5,1].map((x,i)=>x*Math.pow(1+boost,i)); let t=w.reduce((a,b)=>a+b,0)*Math.random();
  for(let i=0;i<w.length;i++){ t-=w[i]; if(t<=0) return i; } return 0;
}
function lootRoll(win){
  if(state.lootDone || state.tut) return null; if(!win && state.wave<5) return null; state.lootDone=true;
  const mul=XP_MUL[state.diff]||1, chance=Math.min(.6,.08+state.wave*.012*mul), pity=prog.pity>=4;
  if(!win && !pity && Math.random()>chance){ prog.pity++; saveProg(); return null; }
  prog.pity=0; let r=rollRarity((mul-1)*.5+Math.min(.5,state.wave/100)); if(win) r=Math.max(r,1); if(state.bossKill) r=Math.max(r,state.bossKill==='cruiser'?3:2);      // Endboss besiegt: bessere Beute
  const it=addArt(ART_KEYS[Math.floor(Math.random()*ART_KEYS.length)],r); saveProg(); return it;
}
const lootNews = (it,how) => `<span class="lootn">${artIcon(it.k,it.r,46)}<span><small>${how}</small><b style="color:${RARITY[it.r].col}">${ARTS[it.k].name}</b><small>${RARITY[it.r].name} · ${ART_SLOTS[ARTS[it.k].slot]} · ${artText(it)}</small></span></span>`;
/* sichere Artefakte für erreichte Ränge (auch nachträglich für bestehende Spielstände) */
function rankArts(){
  const out=[], r1=rankOf(prog.xp);
  for(let r=prog.rk+1;r<=r1;r++) if(ART_RANK[r]!==undefined) out.push(addArt(ART_KEYS[Math.floor(Math.random()*ART_KEYS.length)],ART_RANK[r]));
  if(r1>prog.rk){ prog.rk=r1; saveProg(); } return out;
}
const rankArtsNew = rankArts();                                        // beim Laden: was für alte Ränge noch fehlt

/* ---------- Bildschirm «Ausrüstung» ---------- */
const artUI = {hero:null, slot:0};
/* Jedes der 15 Artefakte hat ein eigenes Bild. C = Farbe der Seltenheit, L = heller Strich, D = dunkle Details.
   Der Rahmen wird mit der Seltenheit aufwendiger: Innenlinie, Ecknieten, Doppelrahmen mit Schein, zuletzt Funken. */
const ART_PIC = {
  pio0:'<path d="M33 9 L20 24" S/><path d="M29 6 L36 13" S/><path d="M20 24 L14 26 L10 36 Q10 40 14 39 L23 34 L25 28 Z" A/>',
  pio1:'<path d="M18 20 V16 Q24 9 30 16 V20" S/><rect x="9" y="20" width="30" height="18" rx="3" A/><path d="M9 27 H39" D/><rect x="21" y="24.5" width="6" height="5.5" rx="1" fill="L"/>',
  pio2:'<path d="M24 6 L38 11 V24 Q38 35 24 42 Q10 35 10 24 V11 Z" A/><path d="M17 17 L31 31 M31 17 L17 31" D/><path d="M14 20 L20 14 M28 14 L34 20" D/>',
  auf0:'<path d="M6 22 H14 L17 19 H31 L34 16 H43 V34 H34 L31 31 H17 L14 28 H6 Z" A/><path d="M22 19 V14 H27 V19" S/><path d="M38.5 20 V30 M34.5 25 H42.5" D/>',
  auf1:'<path d="M11 14 V10 H18 V14 M30 14 V10 H37 V14 M21 22 H27" S/><rect x="8" y="14" width="13" height="24" rx="5" A/><rect x="27" y="14" width="13" height="24" rx="5" A/><circle cx="14.5" cy="31" r="3.4" fill="D0"/><circle cx="33.5" cy="31" r="3.4" fill="D0"/>',
  auf2:'<path d="M24 5 L43 24 L24 43 L5 24 Z" A/><path d="M12 24 Q24 12 36 24 Q24 36 12 24 Z" fill="D0"/><circle cx="24" cy="24" r="4" fill="L"/>',
  stu0:'<path d="M5 28 L9 22 H30 L32 19 H43 V23 H34 L33 26 H27 L25 35 H20 L21 26 H14 L10 30 Z" A/><path d="M43 21 H46 M17 19 H26" S/>',
  stu1:'<path d="M15 7 L20 11 H28 L33 7 L39 12 L36 18 V40 H12 V18 L9 12 Z" A/><path d="M17 22 H31 M17 28 H31 M17 34 H31" D/>',
  stu2:'<path d="M17 5 H31 L27 19 H21 Z" A/><path d="M24 18 L27 28 L37 31 L27 34 L24 44 L21 34 L11 31 L21 28 Z" fill="L" stroke="D0" stroke-width="1.2" stroke-linejoin="round"/><circle cx="24" cy="31" r="3.2" fill="C"/>',
  art0:'<path d="M8 34 A16 16 0 0 1 40 34 Z" A/><path d="M24 19 V23 M13 24 L16 27 M35 24 L32 27" D/><path d="M24 34 L33 22" S/><rect x="19" y="34" width="10" height="6" rx="1.5" fill="L"/>',
  art1:[0,1,2,3,4].map(i=>{ const x=6.5+i*7.4; return `<path d="M${x} 37 V21 Q${x+2.8} 11 ${x+5.6} 21 V37 Z" A/>`; }).join('')+'<path d="M4 30 H44" S/>',
  art2:'<circle cx="24" cy="30" r="11" A/><rect x="21" y="15.5" width="6" height="5" rx="1" fill="L"/><path d="M24 16 Q17 10 24 3 Q22 9 27 8 Q32 12 24 16 Z" fill="#ff8a3d" stroke="L" stroke-width="1.2" stroke-linejoin="round"/><path d="M18 27 Q20 23 24 23" D/>',
  ver0:'<path d="M8 20 H32 V26 H22 L20 28 H17 L15 40 H8 L10 28 H8 Z" A/><path d="M17 28 Q20 34 23 28" S/><path d="M34 19 L37 15" S/><path d="M41 4 L42.6 9.4 L48 11 L42.6 12.6 L41 18 L39.4 12.6 L34 11 L39.4 9.4 Z" fill="L"/>',
  ver1:'<path d="M8 20 L12 13 H36 L40 20" S/><rect x="8" y="20" width="32" height="18" rx="2.5" A/><rect x="22" y="25" width="4" height="7" rx="1" fill="D0"/><circle cx="24" cy="11" r="5.5" fill="L" stroke="D0" stroke-width="1.2"/><path d="M24 8.5 V13.5" D/>',
  ver2:'<path d="M15 23 Q6 19 2 9 Q10 14 17 16 Z" fill="L"/><path d="M33 23 Q42 19 46 9 Q38 14 31 16 Z" fill="L"/><circle cx="24" cy="27" r="11" A/><path d="M24 17 V37 M14 27 H34 M17 20 L31 34 M31 20 L17 34" D/><circle cx="24" cy="27" r="3" fill="L"/>',
};
const SLOT_PIC = ['<path d="M11 37 L30 18 M26 14 L34 22 M30 18 L38 9 L36 17 Z" S/>','<rect x="11" y="19" width="26" height="20" rx="4" S/><path d="M17 19 V15 a7 7 0 0 1 14 0 V19 M11 27 H37" S/>','<path d="M17 7 L24 21 L31 7" S/><circle cx="24" cy="30" r="10" S/><circle cx="24" cy="30" r="3" fill="L"/>'];
let artN = 0;
function artIcon(key,r,size){                        // key = Artefakt-Schlüssel oder Platznummer (leerer Platz)
  const s=size||44, empty=typeof key==='number', C=empty?'#ffffff55':RARITY[r].col, L=empty?'#ffffff66':'#f6eed8', D0='#161b12', id='ai'+(++artN);
  const pic=(empty?SLOT_PIC[key]:ART_PIC[key]).replace(/ S\/>/g,` fill="none" stroke="${L}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`)
    .replace(/ A\/>/g,` fill="url(#${id}f)" stroke="${L}" stroke-width="1.8" stroke-linejoin="round"/>`).replace(/ D\/>/g,` fill="none" stroke="${D0}" stroke-width="2.4" stroke-linecap="round"/>`)
    .replace(/"D0"/g,`"${D0}"`).replace(/"L"/g,`"${L}"`).replace(/"C"/g,`"${C}"`);
  let fr=`<rect x="1.5" y="1.5" width="45" height="45" rx="10" fill="url(#${id}b)" stroke="${C}" stroke-width="${empty?1.5:2.2}" ${empty?'stroke-dasharray="4 4"':''}/>`;
  if(!empty){
    if(r>=1) fr+=`<rect x="5" y="5" width="38" height="38" rx="7" fill="none" stroke="${C}" stroke-width="1" opacity=".45"/>`;
    if(r>=2) for(const [x,y] of [[7,7],[41,7],[7,41],[41,41]]) fr+=`<circle cx="${x}" cy="${y}" r="1.8" fill="${C}"/>`;
    if(r>=3) fr+=`<rect x="-1" y="-1" width="50" height="50" rx="12" fill="none" stroke="${C}" stroke-width="1.2" opacity=".7"/>`;
    if(r>=4) for(const [x,y,q] of [[9,3,3.2],[44,10,2.4],[4,38,2.4],[40,45,3.2]]) fr+=`<path class="spk" d="M${x} ${y-q} L${x+q*.3} ${y-q*.3} L${x+q} ${y} L${x+q*.3} ${y+q*.3} L${x} ${y+q} L${x-q*.3} ${y+q*.3} L${x-q} ${y} L${x-q*.3} ${y-q*.3} Z" fill="#fff8d8"/>`;
  }
  return `<svg class="ai ${empty?'':'ai'+r}" width="${s}" height="${s}" viewBox="-2 -2 52 52" style="--rc:${C}" aria-hidden="true"><defs>
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${empty?'#ffffff10':C}" stop-opacity="${empty?1:.34}"/><stop offset="1" stop-color="#10140c" stop-opacity=".9"/></linearGradient>
    <linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C}"/><stop offset="1" stop-color="${C}" stop-opacity=".55"/></linearGradient></defs>${fr}${pic}</svg>`;
}
function artCard(it,extra){
  const d=ARTS[it.k], R=RARITY[it.r];
  return `<div class="art" style="--rc:${R.col}">${artIcon(it.k,it.r,52)}<span><b>${d.name}${it.n?' <i class="anew">NEU</i>':''}</b><small style="color:${R.col}">${R.name} · ${ART_SLOTS[d.slot]}</small><small>${artText(it)}</small><small>Set: ${ART_SETS[d.set].name}</small></span>${extra||''}</div>`;
}
function showArts(){
  const open=HERO_KEYS.filter(heroOpen); if(!open.includes(artUI.hero)) artUI.hero=open.includes(prefs.hero)?prefs.hero:open[0];
  const hid=artUI.hero, eq=prog.eq[hid]||[0,0,0], a=artOf(hid), sc=card.scrollTop;
  const sum=[]; for(const k in ART_STATS) if(a[k]) sum.push(ART_STATS[k].t(k==='gold'||k==='lives'?a[k]:a[k]));
  if(a.price) sum.push(ART_SETS.pio.threeT); if(a.see) sum.push(ART_SETS.auf.threeT); if(a.tdmg) sum.push(ART_SETS.art.threeT); if(a.wgold) sum.push(ART_SETS.ver.twoT);
  let h=`<h1>Ausrüstung</h1><div class="sub">Kriegsartefakte verstärken deinen Spezialisten. Du findest sie nach Matches ab Welle 5, bei einem Sieg sicher. ${prog.inv.length} im Besitz.</div>
  <div class="tabs main">${open.map(k=>`<button class="a ${k===hid?'hot':''}" data-ah="${k}">${HEROES[k].name}</button>`).join('')}</div>
  <div class="aslots">${[0,1,2].map(s=>{ const it=eq[s]&&artItem(eq[s]);
    return `<button class="aslot ${s===artUI.slot?'on':''}" data-as="${s}" style="--rc:${it?RARITY[it.r].col:'#ffffff30'}">${it?artIcon(it.k,it.r,46):artIcon(s,0,46)}<span><small>${ART_SLOTS[s]}</small><b>${it?ARTS[it.k].name:'leer'}</b>${it?`<small>${artText(it)}</small>`:''}</span></button>`; }).join('')}</div>
  <p class="sub" style="margin:8px 0 0">${sum.length?'<b style="color:var(--txt)">Wirkung:</b> '+sum.join(' · '):'Noch nichts angelegt.'}</p>
  `;
  if(!prog.inv.length) h+=`<h2>Deine Teile</h2><p class="sub">Du hast noch kein Artefakt. Du findest sie nach Matches ab Welle 5, bei einem Sieg sicher.</p>`;
  for(let s=0;s<3;s++){ const inv=prog.inv.filter(it=>ARTS[it.k].slot===s).sort((x,y)=>(y.n||0)-(x.n||0)||y.r-x.r||x.k.localeCompare(y.k)); if(!prog.inv.length) break;      // alle Plätze auf einmal, neue Funde zuerst
    h+=`<h2 id="asec${s}">${ART_SLOTS[s]} <small style="font-size:12px;color:var(--mut)">${inv.length}</small></h2>`;
    if(!inv.length) h+=`<p class="sub">Für diesen Platz hast du noch kein Artefakt.</p>`;
    else h+=`<div class="agrid">${inv.map(it=>{ const w=wornBy(it.u), on=w===hid;
    return artCard(it,`<span class="abtn"><button class="a ${on?'hot':''}" data-ae="${it.u}">${on?'Ablegen':'Anlegen'}</button>${w&&!on?`<small>trägt ${HEROES[w].name}</small>`:''}${mergeable(it)?`<button class="a" data-am="${it.u}" title="Drei gleiche ergeben eines der nächsten Seltenheit">3 → ${RARITY[it.r+1].name}</button>`:''}</span>`); }).join('')}</div>`; }
  h+=`<h2>Sets</h2><div class="agrid sets">${Object.keys(ART_SETS).map(s=>{ const S=ART_SETS[s], n=a.sets[s]||0;
    return `<div class="art set ${n>=2?'on':''}"><span><b>${S.name} <small style="display:inline">${n} von 3</small></b><small>${[0,1,2].map(i=>ARTS[s+i].name).join(' · ')}</small><small class="${n>=2?'act':''}">2 Teile: ${S.twoT}</small><small class="${n>=3?'act':''}">3 Teile: ${S.threeT}</small></span></div>`; }).join('')}</div>
  <h2>Seltenheiten</h2><p class="sub" style="margin:0">${RARITY.map(R=>`<b style="color:${R.col}">${R.name}</b>`).join(' · ')}. Drei gleiche Teile derselben Seltenheit lassen sich zur nächsten verschmelzen.</p>
  <button class="go stick" id="aBack">Zurück</button>`;
  openCard(h,true); card.scrollTop=sc;
  if(artUI.jump!=null){ const el=document.getElementById('asec'+artUI.jump); artUI.jump=null; if(el) el.scrollIntoView({block:'start'}); }
  if(artNew()){ for(const it of prog.inv) delete it.n; saveProg(); }                    // gesehen
}
card.addEventListener('click',e=>{
  const b=e.target.closest('[data-ah],[data-as],[data-ae],[data-am]'); if(!b){ if(e.target.id==='aBack') showMenu(); if(e.target.id==='mArt'){ card.scrollTop=0; showArts(); } return; }
  if(b.dataset.ah) artUI.hero=b.dataset.ah;
  if(b.dataset.as){ artUI.slot=+b.dataset.as; artUI.jump=artUI.slot; }
  if(b.dataset.ae){ const u=+b.dataset.ae, it=artItem(u); if(it){ if(wornBy(u)===artUI.hero) unequip(artUI.hero,ARTS[it.k].slot); else equip(artUI.hero,u); } }
  if(b.dataset.am){ const it=artItem(+b.dataset.am); if(it){ mergeArt(it); sfx('fuse'); } }
  showArts();
});
