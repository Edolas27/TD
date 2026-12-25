/* =====================================================================
   MEHRSPIELER (Koop bis 4 Spieler, sechsstelliger Code)
   Der Ersteller rechnet das Spiel. Mitspieler schicken ihre Aktionen als Wunsch ({t:'cmd'})
   und bekommen zehnmal pro Sekunde den Spielstand ({t:'snap'}). Verbindung: direkt per WebRTC über PeerJS, als Ersatz umgeleitet über einen öffentlichen MQTT-Server.
   ===================================================================== */
const esc = t => String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const netSend = m => { if(NET.link) NET.link.send(m); };
const netAll = m => { if(NET.host) for(const p of players) if(p.link) p.link.send(m); };
const useBC = () => { try{ return localStorage.getItem('td_bc')==='1'; }catch(e){ return false; } };      // nur für Tests: zwei Fenster im selben Browser
function loadPeer(cb){
  if(window.Peer) return cb();
  const urls=['peerjs.min.js','https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'];
  (function next(){ if(!urls.length) return cb('Die Mehrspieler-Bibliothek konnte nicht geladen werden.');
    const sc=document.createElement('script'); sc.src=urls.shift(); sc.onload=()=>window.Peer?cb():next(); sc.onerror=next; document.head.appendChild(sc); })();
}
function netClose(){
  try{ if(NET.host){ const next=state.started&&!state.menu&&!state.over?players.find(p=>p.pid&&p.link):null;      // im laufenden Match übernimmt der nächste verbundene Mitspieler
      netAll(next?{t:'handover',to:next.pid}:{t:'kick',msg:'Der Ersteller hat den Raum geschlossen.'}); }
    if(NET.link) NET.link.close(); if(NET.closeAll) NET.closeAll(); if(NET.peer) NET.peer.destroy(); }catch(e){}
  Object.assign(NET,{on:false,host:false,client:false,pid:0,code:'',link:null,peer:null,closeAll:null,evq:[],lobby:null,last:0,rtt:-1,lost:0,lostAt:0,first:false}); players=[]; $('plist').hidden=true; $('netb').hidden=true;
}
/* --- Umleitung: Können sich zwei Browser nicht direkt verbinden (Router, Mobilnetz), laufen die Nachrichten über einen öffentlichen MQTT-Server.
   Der Ersteller hört auf allen eingetragenen Servern mit, ein Mitspieler nimmt den ersten, auf dem der Ersteller antwortet.
   Themen: <Raum>/H = an den Ersteller, <Raum>/<Mitspieler> = an einen Mitspieler, <Raum>/X = Abschied des Erstellers. --- */
const RELAYS = (()=>{ try{ const o=localStorage.getItem('td_relays'); if(o) return JSON.parse(o); }catch(e){} return ['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt']; })();
const ICE = { iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}], sdpSemantics:'unified-plan' };
/* Kleinster MQTT-Klient (3.1.1, nur QoS 0) über WebSocket. cb('open') | cb('msg',thema,text) | cb('close') */
function mqtt(url,id,will,cb){
  const te=new TextEncoder(), td=new TextDecoder(); let ws=null, buf=new Uint8Array(0), open=false, dead=false, ping=0;
  const cat=(...ps)=>{ let n=0; for(const p of ps) n+=p.length; const o=new Uint8Array(n); let i=0; for(const p of ps){ o.set(p,i); i+=p.length; } return o; };
  const S=s=>{ const b=te.encode(s), o=new Uint8Array(b.length+2); o[0]=b.length>>8; o[1]=b.length&255; o.set(b,2); return o; };
  const pkt=(type,body)=>{ const h=[type]; let x=body.length; do{ let d=x%128; x=Math.floor(x/128); if(x>0) d|=128; h.push(d); }while(x>0); return cat(new Uint8Array(h),body); };
  const end=()=>{ if(dead) return; dead=true; clearInterval(ping); cb('close'); };
  const api={ pub(topic,text){ if(open&&!dead) try{ ws.send(pkt(0x30,cat(S(topic),te.encode(text)))); }catch(e){} }, sub(topic){ if(open&&!dead) try{ ws.send(pkt(0x82,cat(new Uint8Array([0,1]),S(topic),new Uint8Array([0])))); }catch(e){} },
    close(){ if(dead) return; dead=true; clearInterval(ping); try{ if(open) ws.send(new Uint8Array([0xE0,0])); ws.close(); }catch(e){} } };
  try{ ws=new WebSocket(url,'mqtt'); }catch(e){ setTimeout(end,0); return api; }
  ws.binaryType='arraybuffer';
  ws.onopen=()=>{ try{ ws.send(pkt(0x10,cat(S('MQTT'),new Uint8Array([4,2|(will?4:0),0,30]),S(id),...(will?[S(will[0]),S(will[1])]:[])))); }catch(e){ end(); } };
  ws.onmessage=ev=>{ buf=cat(buf,new Uint8Array(ev.data));
    for(;;){ if(buf.length<2) break; let mul=1,len=0,i=1,ok=false; for(;i<buf.length&&i<5;i++){ len+=(buf[i]&127)*mul; mul*=128; if(!(buf[i]&128)){ ok=true; i++; break; } } if(!ok||buf.length<i+len) break;
      const b0=buf[0], body=buf.slice(i,i+len); buf=buf.slice(i+len);
      if(b0>>4===2){ if(body[1]===0){ open=true; ping=setInterval(()=>{ try{ ws.send(new Uint8Array([0xC0,0])); }catch(e){} },12000); cb('open'); } else { try{ ws.close(); }catch(e){} end(); } }
      else if(b0>>4===3){ const tl=(body[0]<<8)|body[1]; cb('msg',td.decode(body.subarray(2,2+tl)),td.decode(body.subarray(2+tl+((b0&6)?2:0)))); } } };
  ws.onclose=end; ws.onerror=end; return api;
}
function relayHost(code,attach,onReady){
  const base='crossfire-td/'+code, conns=[]; let ready=false;
  for(const url of RELAYS){ const links={};
    const c=mqtt(url,'cfh'+code+Math.random().toString(36).slice(2,8),[base+'/X',JSON.stringify({bye:1})],(ev,topic,text)=>{
      if(ev==='open'){ c.sub(base+'/H'); if(!ready){ ready=true; onReady(); } }
      else if(ev==='msg'){ let m; try{ m=JSON.parse(text); }catch(e){ return; } if(!m||!m.from) return; let l=links[m.from];
        if(m.syn){ c.pub(base+'/'+m.from,JSON.stringify({ack:1})); return; }
        if(m.bye){ if(l){ delete links[m.from]; l.onclose(); } return; }
        if(!l){ l=links[m.from]={relay:1,send:d=>c.pub(base+'/'+m.from,JSON.stringify({d})),close(){ c.pub(base+'/'+m.from,JSON.stringify({bye:1})); delete links[m.from]; }}; attach(l); }
        if(m.d) l.onmsg(m.d); }
      else for(const k in links){ const l=links[k]; delete links[k]; l.onclose(); } });
    conns.push(c); }
  return ()=>{ for(const c of conns){ c.pub(base+'/X',JSON.stringify({bye:1})); c.close(); } };
}
/* Beitreten über die Umleitung: alle Vermittler gleichzeitig anfragen, der erste, der antwortet, gewinnt */
function relayClient(code,ready,fail,wait){
  const base='crossfire-td/'+code, id='c'+Math.random().toString(36).slice(2,9), cs=[]; let done=false, dead=0;
  const giveUp=()=>{ if(done) return; done=true; clearTimeout(tm); for(const c of cs) try{ c.close(); }catch(e){} fail(); };
  RELAYS.forEach((url,i)=>{ let got=false;
    const c=mqtt(url,'cfc'+id+i,[base+'/H',JSON.stringify({from:id,bye:1})],(ev,topic,text)=>{
      if(ev==='open'){ if(done) return; c.sub(base+'/'+id); c.sub(base+'/X'); const syn=()=>{ if(!got&&!done) c.pub(base+'/H',JSON.stringify({from:id,syn:1})); }; setTimeout(syn,150); setTimeout(syn,1200); setTimeout(syn,2600); setTimeout(syn,4200); }
      else if(ev==='msg'){ let m; try{ m=JSON.parse(text); }catch(e){ return; } if(!m) return;
        if(m.ack){ if(!got&&!done){ got=true; done=true; clearTimeout(tm); for(const o of cs) if(o!==c) try{ o.close(); }catch(e){} ready(l); } return; }
        if(!got) return; if(m.bye){ c.close(); clientGone(); return; } if(m.d) clientMsg(m.d); }
      else { if(got) clientGone(); else if(!done && ++dead>=RELAYS.length) giveUp(); } });
    const l={relay:1,send:d=>c.pub(base+'/H',JSON.stringify({from:id,d})),close(){ c.pub(base+'/H',JSON.stringify({from:id,bye:1})); c.close(); }};
    cs.push(c); });
  const tm=setTimeout(giveUp,wait||6000);
}
const netStatus = t => { const el=card.querySelector('.sub'); if(el && /Verbinde|Umleitung|Raum wird erstellt/.test(el.textContent)) el.textContent=t; };
/* --- Raum erstellen --- */
function openHost(code,ready,fail){
  const attach = l => { l.onmsg = m => hostMsg(l,m); l.onclose = () => hostGone(l); };
  if(useBC()){ const ch=new BroadcastChannel('td-'+code), links={};
    ch.onmessage=ev=>{ const m=ev.data; if(m.to!=='H') return; let l=links[m.from];
      if(!l){ l=links[m.from]={send:d=>ch.postMessage({to:m.from,from:'H',d}),close(){ ch.postMessage({to:m.from,from:'H',bye:1}); }}; attach(l); }
      if(m.bye){ delete links[m.from]; l.onclose(); } else l.onmsg(m.d); };
    NET.closeAll=()=>{ for(const k in links) links[k].close(); ch.close(); }; return ready(); }
  /* Hauptweg ist die Umleitung über MQTT: Der Raum steht, sobald ein Vermittler verbunden ist. PeerJS läuft als Reserve mit. */
  let ok=false, failed=false, pState=0, rState=0; const stopRelay=relayHost(code,attach,()=>{ rState=1; settle(); });
  const settle=()=>{ if(ok||failed) return; if(rState===1 || pState===1){ ok=true; ready(); } };
  const prev=NET.closeAll; NET.closeAll=()=>{ try{ stopRelay(); }catch(e){} if(prev) try{ prev(); }catch(e){} };
  setTimeout(()=>{ if(!pState){ pState=2; settle(); } },3500);                                                         // PeerJS antwortet nicht: mit der Umleitung allein weitermachen
  setTimeout(()=>{ if(!ok&&!failed){ failed=true; stopRelay(); try{ if(NET.peer) NET.peer.destroy(); }catch(e){} fail('Weder der Vermittlungsdienst noch die Umleitung sind erreichbar. Prüfe deine Internetverbindung.'); } },12000);
  loadPeer(err=>{ if(err){ pState=2; settle(); return; }
    let peer; try{ peer=NET.peer=new Peer('tdkoop-'+code,{config:ICE}); }catch(e){ pState=2; settle(); return; }
    peer.on('open',()=>{ if(!pState||pState===2){ pState=1; settle(); } });
    peer.on('error',e=>{ if(pState===1) return; if(e.type==='unavailable-id'&&!ok){ failed=true; stopRelay(); fail('retry'); return; } pState=2; settle(); });
    peer.on('disconnected',()=>{ try{ peer.reconnect(); }catch(e){} });
    peer.on('connection',conn=>{ const l={send:d=>{ try{ conn.send(JSON.stringify(d)); }catch(e){} },close(){ try{ conn.close(); }catch(e){} }}; attach(l);
      conn.on('data',d=>{ try{ l.onmsg(JSON.parse(d)); }catch(e){} }); conn.on('close',()=>l.onclose()); conn.on('error',()=>l.onclose()); }); });
}
/* --- Raum beitreten --- */
function openClient(code,ready,fail){
  if(useBC()){ const ch=new BroadcastChannel('td-'+code), id='c'+Math.random().toString(36).slice(2,8);
    const l={send:d=>ch.postMessage({to:'H',from:id,d}),close(){ ch.postMessage({to:'H',from:id,bye:1}); ch.close(); }};
    ch.onmessage=ev=>{ const m=ev.data; if(m.to!==id) return; if(m.bye) clientGone(); else clientMsg(m.d); }; return ready(l); }
  /* Zuerst die Umleitung (alle Vermittler gleichzeitig, höchstens sechs Sekunden). Antwortet keiner, folgt als Reserve die direkte Verbindung über PeerJS. */
  let done=false, fell=false;
  const relay=why=>{ if(done||fell) return; fell=true; try{ if(NET.peer) NET.peer.destroy(); }catch(e){} NET.peer=null; done=true;
    fail(why==='timeout'?'Es kam keine Verbindung zustande, weder über die Umleitung noch direkt. Prüft den Code, versucht es mit einem neuen Raum oder einem anderen Netz.':'Kein Raum mit diesem Code gefunden. Prüfe den Code und ob der Ersteller noch in der Lobby ist.'); };
  const direct=()=>{ netStatus('Umleitung antwortet nicht, versuche die direkte Verbindung …'); setTimeout(()=>relay('timeout'),8000);
  loadPeer(err=>{ if(err) return relay('lib');
    let peer; try{ peer=NET.peer=new Peer({config:ICE}); }catch(e){ return relay('lib'); }
    peer.on('error',e=>relay(e.type));
    peer.on('open',()=>{ if(fell) return; const conn=peer.connect('tdkoop-'+code,{reliable:true}); let up=false;
      const l={send:d=>{ try{ conn.send(JSON.stringify(d)); }catch(e){} },close(){ try{ conn.close(); }catch(e){} }};
      conn.on('open',()=>{ if(fell||done){ try{ conn.close(); }catch(e){} return; } done=true; up=true; ready(l); }); conn.on('data',d=>{ if(up) try{ clientMsg(JSON.parse(d)); }catch(e){} });
      conn.on('close',()=>{ if(up) clientGone(); }); conn.on('error',()=>{ if(up) clientGone(); }); }); }); };
  relayClient(code,l=>{ if(done) return; done=true; ready(l); },()=>{ if(!done) direct(); },6000);
}
/* --- Menü: Name, erstellen oder beitreten --- */
function showMP(msg){
  openCard(`<h1>Mehrspieler</h1><div class="sub">Koop für bis zu vier Spieler. Jeder hat sein eigenes Gold, seinen Spezialisten und seine Türme.</div>
  ${msg?`<p class="sub" style="color:#ffb3a8">${esc(msg)}</p>`:''}
  <h2>Dein Name</h2><input class="inp" id="mpName" maxlength="14" value="${esc(prefs.name||'')}" placeholder="Name">
  <h2>Raum erstellen</h2><p class="sub" style="margin:0 0 6px">Karte und Schwierigkeit stellst du danach in der Lobby ein. Du bekommst einen sechsstelligen Code für deine Mitspieler.</p>
  <button class="go" id="mpHost" style="margin-top:0">Raum erstellen</button>
  <h2>Raum beitreten</h2><input class="inp code" id="mpCode" inputmode="numeric" maxlength="7" placeholder="000 000">
  <button class="go" id="mpJoin" style="margin-top:8px">Beitreten</button>
  <button class="go sec" id="mpBack">Zurück</button>
  <p class="sub" style="margin:12px 0 0;font-size:12.5px">Fällt der Ersteller aus oder verlässt er das Match, übernimmt automatisch ein Mitspieler. Wer die Verbindung verliert, kommt mit gleichem Namen und Code wieder hinein.</p>
  <p class="sub" style="margin:8px 0 0;font-size:12.5px">Der Mehrspieler braucht Internet und läuft nur über die Webseite oder die Datei auf dem PC, nicht in der Claude-Vorschau.</p>`);
}
const mpName = () => { const v=($('mpName')&&$('mpName').value.trim())||prefs.name||'Spieler'; prefs.name=v.slice(0,14); save(); return prefs.name; };
function mpHost(tries){
  const name=mpName(), code=String(100000+Math.floor(Math.random()*900000));
  openCard(`<h1>Mehrspieler</h1><div class="sub">Raum wird erstellt …</div>`);
  openHost(code,()=>{ Object.assign(NET,{on:true,host:true,client:false,pid:0,code}); players=[{pid:0,name,heroId:heroOpen(prefs.hero)?prefs.hero:'hunt',auto:prefs.auto,gold:0,link:null,rk:rankOf(prog.xp),art:artOf(heroOpen(prefs.hero)?prefs.hero:'hunt')}]; if(!mapOpen(MAPS.find(m=>m.id===prefs.map))){ const m0=MAPS.find(mapOpen); prefs.map=m0.id; prefs.mode=m0.mode; } showLobby(); },
    err=>{ if(err==='retry'&&(tries||0)<4) mpHost((tries||0)+1); else { netClose(); showMP(err==='retry'?'Kein freier Code gefunden, bitte nochmal versuchen.':err); } });
}
function mpJoin(){
  const name=mpName(), code=($('mpCode').value||'').replace(/\D/g,'');
  if(code.length!==6){ showMP('Der Code hat sechs Ziffern.'); return; }
  openCard(`<h1>Mehrspieler</h1><div class="sub">Verbinde mit Raum ${code.slice(0,3)} ${code.slice(3)} …</div>`);
  openClient(code,l=>{ Object.assign(NET,{on:true,host:false,client:true,code,link:l}); netSend({t:'hello',name,hero:heroOpen(prefs.hero)?prefs.hero:'hunt',auto:prefs.auto,rk:rankOf(prog.xp),art:artOf(heroOpen(prefs.hero)?prefs.hero:'hunt')}); },
    err=>{ netClose(); showMP(err); });
}
/* --- Lobby --- */
const lobbyData = () => ({t:'lobby',code:NET.code,map:prefs.map,diff:prefs.diff,ps:players.map(p=>({name:p.name,hero:p.heroId,rk:p.rk|0,rl:p.link&&p.link.relay?1:0}))});
function lobbySync(){ if(!NET.host) return; const d=lobbyData(); for(const p of players) if(p.link) p.link.send(Object.assign({you:p.pid},d)); NET.lobby=Object.assign({you:0},d); }
function showLobby(){
  if(NET.host) lobbySync(); const L=NET.lobby; if(!L) return;
  state.menu=true; state.started=false; state.over=false; state.paused=false;
  const m=MAPS.find(x=>x.id===L.map)||MAPS[0]; if(MAP!==m || towers.length || enemies.length || heroes.length){ clearField(); loadMap(m); recomputePaths(); fitCamera(); }
  const myHero=L.ps[L.you]?L.ps[L.you].hero:'cmd';
  openCard(`<h1>Lobby</h1><div class="sub">Gib diesen Code deinen Mitspielern:</div><div class="big" style="letter-spacing:4px">${L.code.slice(0,3)} ${L.code.slice(3)}</div>
  <h2>Spieler (${L.ps.length} von 4)</h2>
  <div class="grid heroes">${L.ps.map((p,i)=>`<div class="opt ${i===L.you?'on':''}" style="cursor:default">${imgTag(heroThumb(p.hero),THEME.heroes[p.hero])}<span><b><i class="dot" style="display:inline-block;background:${hex(PCOL[i])};margin-right:6px"></i>${esc(p.name)}${i===0?' · Ersteller':p.rl?'':' · direkt'}</b><small>${rankBadge(p.rk|0,13)}${RANKS[p.rk|0]||RANKS[0]}</small><small>${HEROES[p.hero].name}</small></span></div>`).join('')}</div>
  <h2>Dein Spezialist</h2><div class="tabs">${HERO_KEYS.map(k=>heroOpen(k)?`<button class="a ${k===myHero?'hot':''}" data-lh="${k}">${HEROES[k].name}</button>`:`<button class="a lockb" disabled title="Ab Rang ${RANKS[HERO_RANK[k]]}">${HEROES[k].name} · ab ${RANKS[HERO_RANK[k]]}</button>`).join('')}</div>
  <p class="sub" style="margin:0"><b style="color:var(--txt)">${HEROES[myHero].abil}:</b> ${HEROES[myHero].active} ${HEROES[myHero].passive}</p>
  <h2>Karte und Schwierigkeit</h2>
  ${NET.host?`<div class="seg"><button class="opt ${m.mode==='maze'?'on':''}" data-lmode="maze"><b>Labyrinth</b><small>Ihr baut den Weg der Gegner selbst.</small></button><button class="opt ${m.mode==='track'?'on':''}" data-lmode="track"><b>Strecke</b><small>Fester Weg: Türme stehen daneben.</small></button></div>
    <div class="grid" style="margin-top:8px">${MAPS.filter(x=>x.mode===m.mode).map(x=>mapOpen(x)?`<button class="opt ${x.id===L.map?'on':''}" data-lmap="${x.id}"><img alt="" src="${mapThumb(x)}"><b>${x.name}</b><small>Stufe: ${x.level}</small></button>`:`<button class="opt lock" disabled><img alt="" src="${mapThumb(x)}"><b>${x.name}</b><small>gesperrt · braucht ${MAP_MEDALS[x.level]} ${MAP_MEDALS[x.level]>1?'Medaillen':'Medaille'}</small></button>`).join('')}<button class="opt" data-lmap="?"><b>Zufallskarte</b><small>lost eine offene Karte aus</small></button></div>
    <div class="seg three" style="margin-top:8px">${Object.keys(DIFFS).filter(k=>diffOpen(k,L.map)).map(k=>`<button class="opt ${k===L.diff?'on':''}" data-ldiff="${k}"><b>${DIFFS[k].name}</b><small>${DIFFS[k].lives} Leben · Ziel: Welle ${DIFFS[k].goal}</small></button>`).join('')}</div>`
   :`<div class="grid"><div class="opt on" style="cursor:default"><img alt="" src="${mapThumb(m)}"><b>${m.name}</b><small>${m.mode==='maze'?'Labyrinth':'Strecke'} · Stufe: ${m.level}</small></div><div class="opt on" style="cursor:default"><b>${DIFFS[L.diff].name}</b><small>${DIFFS[L.diff].lives} Leben · Ziel: Welle ${DIFFS[L.diff].goal}</small></div></div>
    <p class="sub" style="margin:8px 0 0">Der Ersteller wählt Karte und Schwierigkeit und startet das Match.</p>`}
  ${NET.host?`<button class="go" id="lbStart">Match starten</button>`:`<p class="sub" style="margin:14px 0 0">Warte auf den Start …</p>`}
  <button class="go sec" id="lbLeave">Raum verlassen</button>`,true);
}
card.addEventListener('click',e=>{ if(!NET.host) return; const b=e.target.closest('[data-lmode],[data-lmap],[data-ldiff]'); if(!b || b.disabled) return; const sc=card.scrollTop;      // Ersteller wählt Modus, Karte und Schwierigkeit per Karte
  if(b.dataset.lmode){ prefs.mode=b.dataset.lmode; const ms=MAPS.filter(x=>x.mode===prefs.mode&&mapOpen(x)); if(!ms.some(x=>x.id===prefs.map)) prefs.map=ms[0].id; }
  if(b.dataset.lmap==='?'){ const ms=MAPS.filter(x=>x.mode===prefs.mode&&mapOpen(x)); b.dataset.lmap=ms[(Math.random()*ms.length)|0].id; }
  if(b.dataset.lmap){ prefs.map=b.dataset.lmap; prefs.mode=MAPS.find(x=>x.id===prefs.map).mode; } if(b.dataset.ldiff) prefs.diff=b.dataset.ldiff;
  if(!diffOpen(prefs.diff,prefs.map)) prefs.diff=DIFFS[prefs.diff].needs; save(); sfx('click'); showLobby(); card.scrollTop=sc; });
function lobbyHero(k){ if(!heroOpen(k)) return; prefs.hero=k; save(); if(NET.host){ players[0].heroId=k; players[0].art=artOf(k); showLobby(); } else { netSend({t:'hero',hero:k,art:artOf(k)}); } }
function lobbyStart(){
  const cfg={map:prefs.map,diff:prefs.diff,heroes:players.map(p=>({id:p.heroId,auto:p.auto,art:artClean(p.art)}))};
  for(const p of players) if(p.link) p.link.send({t:'start',cfg:Object.assign({me:p.pid},cfg),names:players.map(q=>q.name),rks:players.map(q=>q.rk|0)});
  startMatch(Object.assign({me:0},cfg));
}
function backToLobby(){ netAll({t:'tolobby'}); showLobby(); }
/* --- Ersteller: Nachrichten der Mitspieler --- */
function hostMsg(l,m){
  if(m.t==='ping'){ l.send({t:'pong',ts:m.ts}); return; }
  if(m.t==='hello'){
    const name=String(m.name||'Spieler').slice(0,14), hid=HEROES[m.hero]?m.hero:'cmd';
    if(state.started && !state.menu){ const p=players.find(q=>q.pid&&q.name===name);       // Wiedereinstieg mit gleichem Namen
      if(!p){ l.send({t:'kick',msg:'Das Match läuft bereits.'}); return; }
      if(p.link&&p.link!==l){ const old=p.link; p.link=null; try{ old.close(); }catch(e){} } p.link=l; l.pid=p.pid; l.send({t:'start',cfg:{map:MAP.id,diff:state.diff,heroes:players.map(q=>({id:q.heroId,auto:q.auto,art:artClean(q.art)})),me:p.pid},names:players.map(q=>q.name),rks:players.map(q=>q.rk|0)}); toast(`${name} ist wieder da`); return; }
    if(players.length>=4){ l.send({t:'kick',msg:'Der Raum ist voll.'}); return; }
    const p={pid:players.length,name,heroId:hid,auto:!!m.auto,gold:0,link:l,rk:Math.max(0,Math.min(RANKS.length-1,m.rk|0)),art:artClean(m.art)}; players.push(p); l.pid=p.pid; showLobby(); return;
  }
  const P=players.find(p=>p.link===l); if(!P) return;
  if(m.t==='hero' && state.menu && HEROES[m.hero]){ P.heroId=m.hero; P.art=artClean(m.art); showLobby(); }
  if(m.t==='cmd' && state.started && !state.over) hostCmd(P.pid,m);
}
function hostGone(l){
  const P=players.find(p=>p.link===l); if(!P) return; P.link=null;
  if(state.menu){ players.splice(players.indexOf(P),1); players.forEach((p,i)=>{ p.pid=i; if(p.link) p.link.pid=i; }); showLobby(); }
  else toast(`${P.name} hat die Verbindung verloren`);
}
function hostCmd(pid,m){
  const P=players[pid], T=id=>towers.find(t=>t.id===id), own=t=>t&&t.owner===pid;
  if(m.a==='place'){ if(m.k==='hero'||(TOWERS[m.k]&&(MAP.mode==='maze'||m.k!=='wall'))) asPlayer(pid,()=>{ state.build=m.k; if(m.k==='hero'&&hero.placed&&waveRunning()) return; const fin=v=>Number.isFinite(+v)?+v:0; place(FREE()?fin(m.c):m.c|0, FREE()?fin(m.r):m.r|0); }); }
  if(m.a==='up'){ const t=T(m.id); if(own(t)) asPlayer(pid,()=>upgrade(t,m.p|0)); }
  if(m.a==='sell'){ const t=T(m.id); if(own(t)) asPlayer(pid,()=>sell(t,true)); }
  if(m.a==='fuse'){ const a=T(m.id), b=T(m.id2); if(own(a)&&own(b)) asPlayer(pid,()=>fuse(a,b)); }
  if(m.a==='split'){ const t=T(m.id); if(own(t)) asPlayer(pid,()=>split(t)); }
  if(m.a==='mode'){ const t=T(m.id); if(own(t)&&MODES.some(x=>x[0]===m.m)) t.mode=m.m; }
  if(m.a==='route'){ const t=T(m.id); if(own(t)&&t.crafts) setRoute(t,String(m.r||'circle'),m.x===undefined?undefined:+m.x,m.z===undefined?undefined:+m.z,m.w===2?2:1); }
  if(m.a==='wave') startWave();
  if(m.a==='abil') asPlayer(pid,()=>useAbility(m.x!=null?new THREE.Vector3(+m.x,0,+m.z):undefined));
  if(m.a==='hauto') P.hero.auto=!!m.v;
  if(m.a==='ping') netPing(+m.x,+m.z,pid);
  if(m.a==='give'){ const to=players[m.to|0], g=Math.min(P.gold,Math.max(0,m.g|0)); if(to&&to!==P&&g>0){ P.gold-=g; if(to.pid===0) state.gold+=g; else to.gold+=g; emit({k:'toast',m:`${P.name} schickt ${to.name} ${g} Gold`}); toast(`${P.name} schickt ${to.name} ${g} Gold`); } }
  updateUI();
}
/* --- Ersteller: Spielstand an alle --- */
function snapshot(){
  players[0].gold=state.gold; const r2=v=>Math.round(v*100)/100;
  return {t:'snap',g:players.map(p=>p.gold),L:state.lives,w:state.wave,run:waveRunning()?1:0,sp:state.speed,pa:state.paused?1:0,tm:r2(state.time),pb:state.pendingBonus,
    T:towers.map(t=>[t.id,t.type,t.c,t.r,t.owner,t.mode,t.members.map(m=>[m.lv.join(''),m.c,m.r,m.spent]),t.crafts?[t.route||'circle',r2(t.rx||0),r2(t.rz||0),t.rx===undefined?0:1,r2(t.qx||0),r2(t.qz||0),t.qx===undefined?0:1]:0]),
    E:enemies.filter(e=>!e.dead).map(e=>[e.id,e.type,r2(e.pos.x),r2(e.pos.z),Math.ceil(e.hp),Math.ceil(e.maxHp),(e.camo?1:0)|(e.armor?2:0)|(e.slowF<1?4:0)|(state.time<e.stunT?8:0)|(e.burnT>state.time?16:0)|(e.markT>state.time?32:0),r2(e.yaw)]),
    H:heroes.map(h=>[h.id,h.placed?1:0,h.t.c,h.t.r,Math.round(h.cd*10)/10,h.auto?1:0,r2(h.yawT)]),
    M:mines.map(m=>[r2(m.x),r2(m.z),m.wire?1:0]),c:players.map(p=>p.pid&&!p.link?0:1),ev:NET.evq.splice(0)};
}
function netPing(x,z,pid){
  if(NET.client){ netSend({t:'cmd',a:'ping',x,z}); return; }
  pid=pid||0; showPing(x,z,pid); emit({k:'ping',x,z,pid});
}
function showPing(x,z,pid){ const p=new THREE.Vector3(x,0,z), c=PCOL[pid]||0xffffff; column(p,c,1.2); pulse(p,c,1.2); pulse(p,c,.6); sfx('build'); if(players[pid]) floatText(new THREE.Vector3(x,1.8,z),players[pid].name,c,1.3); }
/* --- Mitspieler: Nachrichten des Erstellers --- */
function clientGone(){ if(!NET.client || NET.lost) return; if(state.started && !state.menu && !state.over){ hostLost(); return; } netClose(); showMenu(); toast('Verbindung zum Raum verloren'); }
const netBanner = t => { const el=$('netb'); el.textContent=t||''; el.hidden=!t; };
/* Der Ersteller ist weg: erst wieder als Mitspieler verbinden (er kommt zurück oder jemand hat übernommen),
   nach einer Wartezeit je nach Platz selbst Ersteller werden. So übernimmt immer nur einer. */
function hostLost(wait){
  if(!NET.client || NET.lost) return; NET.lost=1; NET.lostAt=performance.now()+(wait||0); NET.first=wait<0;
  const l=NET.link, pr=NET.peer; NET.link=null; NET.peer=null; try{ if(l) l.close(); }catch(e){} try{ if(pr) pr.destroy(); }catch(e){}
  netBanner('Verbindung zum Ersteller verloren. Versuche neu zu verbinden …'); setTimeout(retryJoin,NET.first?700:300);
}
function retryJoin(){
  if(!NET.lost || !NET.client) return; const el=performance.now()-NET.lostAt, turn=NET.first || el>3500+(NET.pid-1)*7000, again=()=>setTimeout(retryJoin,2200);
  if(el>150000){ netClose(); showMenu(); toast('Der Raum ist nicht mehr erreichbar',4000); return; }
  const drop=()=>{ const l=NET.link, pr=NET.peer; NET.link=null; NET.peer=null; try{ if(l) l.close(); }catch(e){} try{ if(pr) pr.destroy(); }catch(e){} };
  const host=()=>{ drop(); netBanner('Du übernimmst den Raum …'); openHost(NET.code,()=>{ if(NET.lost&&NET.client) takeOver(); },()=>{ drop(); netBanner('Verbindung zum Ersteller verloren. Versuche neu zu verbinden …'); again(); }); };
  if(NET.first){ NET.first=false; host(); return; }
  openClient(NET.code,l=>{ if(!NET.lost||!NET.client){ try{ l.close(); }catch(e){} return; } NET.link=l; netSend({t:'hello',name:prefs.name,hero:me?me.id:prefs.hero,auto:me?me.auto:prefs.auto});
      setTimeout(()=>{ if(!NET.lost||!NET.client) return; drop(); if(turn) host(); else again(); },2600); },      // keine Antwort: niemand führt den Raum
    ()=>{ if(!NET.lost||!NET.client) return; drop(); if(turn) host(); else again(); });
}
/* Aus dem letzten Spielstand weiterspielen: Dieser Spieler rechnet ab jetzt das Spiel. Eine laufende Welle wird wiederholt. */
function takeOver(){
  const my=NET.pid;
  if(my!==0){ [players[0],players[my]]=[players[my],players[0]]; [heroes[0],heroes[my]]=[heroes[my],heroes[0]];       // der Ersteller ist im Code immer Spieler 0: Plätze tauschen
    for(const t of towers){ if(t.owner===0) t.owner=my; else if(t.owner===my) t.owner=0; } }
  players.forEach((q,i)=>{ q.pid=i; q.link=null; q.off=false; }); heroes.forEach((h,i)=>{ h.pid=i; });
  Object.assign(NET,{host:true,client:false,pid:0,link:null,lost:0,first:false,evq:[],acc:0,rtt:-1}); hero=me=heroes[0];
  players.forEach(q=>{ q.hero=heroes[q.pid]; q.heroId=q.hero.id; q.auto=q.hero.auto; q.gold=q.gold||0; q.art=q.hero.art; }); state.gold=players[0].gold;
  const running=!!state.netRun || enemies.length>0;
  for(const e of enemies) if(!e.dead) removeEnemy(e); enemies.length=0; spawnQueue.length=0; for(let i=mines.length-1;i>=0;i--) dropMine(i);
  netIdx={T:{},E:{}}; for(const t of towers){ delete t.sig; uid=Math.max(uid,t.id); buildTowerMesh(t); } uid++;
  if(running) state.wave=Math.max(0,state.wave-1);
  Object.assign(state,{pendingBonus:0,hadWave:false,netRun:0,paused:false,speed:1,autoTimer:0,over:false,sel:null,fuse:null,acting:0}); ov.classList.add('hide');
  recalcAll(); recomputePaths(); netBanner(''); showSel(); lastSel=lastInfo=''; plistKey=''; updateUI(); drawPlayers();
  toast('Du führst jetzt den Raum'+(running?` · Welle ${state.wave+1} wird wiederholt`:''),4200);
}
setInterval(()=>{                                    // Mitspieler: Ping messen und merken, wenn keine Spielstände mehr kommen
  if(!NET.client || NET.lost) return; const now=performance.now();
  if(NET.link) netSend({t:'ping',ts:now});
  if(state.started && !state.menu && !state.over && NET.last && now-NET.last>5000 && !document.hidden) hostLost();
},1500);
function clientMsg(m){
  NET.last=performance.now(); if(NET.lost){ NET.lost=0; NET.first=false; netBanner(''); }
  if(m.t==='pong'){ NET.rtt=Math.round(performance.now()-m.ts); drawPlayers(); return; }
  if(m.t==='handover'){ hostLost(m.to===NET.pid?-1:9000); return; }
  if(m.t==='kick'){ const msg=m.msg; netClose(); showMP(msg); return; }
  if(m.t==='lobby'){ NET.pid=m.you; NET.lobby=m; players=m.ps.map((p,i)=>({pid:i,name:p.name,heroId:p.hero,gold:0,rk:p.rk|0})); showLobby(); return; }
  if(m.t==='tolobby'){ if(NET.lobby) showLobby(); return; }
  if(m.t==='start'){ NET.pid=m.cfg.me; players=m.names.map((n,i)=>({pid:i,name:n,heroId:m.cfg.heroes[i].id,gold:0,rk:(m.rks||[])[i]|0})); netIdx={T:{},E:{}}; startMatch(m.cfg); return; }
  if(m.t==='snap' && state.started) applySnap(m);
  if(m.t==='end'){ state.over=true; state.wave=Math.max(state.wave,m.wave||0); const win=m.kind==='win', id=MAP.id, d=state.diff, newMed=win&&!(wins[id]||[]).includes(d); if(newMed) wins[id]=(wins[id]||[]).concat(d);
    const aw=award(win)||(newMed?{gainX:0,news:[]}:null); if(newMed) aw.news.unshift(`Medaille: ${MEDAL[d][0]} auf ${MAP.name}`); if(state.wave>(bests[id]||0)) bests[id]=state.wave; save();
    openCard(`<h1>${m.kind==='win'?'Gewonnen!':'Basis gefallen'}</h1><div class="sub">${MAP.name} · Welle ${m.wave}</div>${awardHtml(aw)}${win?savedLine(id,d):''}
    <p class="sub">Der Ersteller entscheidet, wie es weitergeht.</p><button class="go sec" id="gMenu">Raum verlassen</button>`); }
}
let netIdx = {T:{},E:{}};
function applySnap(S){
  if(state.over && S.L>0){ state.over=false; ov.classList.add('hide'); }
  S.g.forEach((g,i)=>{ if(players[i]) players[i].gold=g; }); if(S.c) S.c.forEach((v,i)=>{ if(players[i]) players[i].off=!v; });
  const lostLife=S.L<state.lives;
  Object.assign(state,{gold:S.g[NET.pid]||0,lives:S.L,wave:S.w,netRun:S.run,speed:S.sp,paused:!!S.pa,pendingBonus:S.pb});
  /* Türme */
  let changed=false; const seenT={}, selId=state.sel&&state.sel.id, fuseId=state.fuse&&state.fuse.id;
  for(const a of S.T){ const sig=JSON.stringify(a), id=a[0]; seenT[id]=1; let t=netIdx.T[id];
    if(t && t.sig===sig) continue;
    const yaw=t?t.yaw:0, keep=t&&t.crafts?t.crafts.map(c=>({x:c.x,z:c.z,y:c.y,yaw:c.yaw,a:c.a,cd:0,land:c.land,leg:c.leg})):null; if(t){ if(t.mode!==a[5] && t.sig.replace('"'+t.mode+'"','')===sig.replace('"'+a[5]+'"','')){ t.mode=a[5]; t.sig=sig; continue; } removeTower(t); }
    const p=cellPos(a[2],a[3]); t={id,type:a[1],c:a[2],r:a[3],x:p.x,z:p.z,owner:a[4],mode:a[5],cd:0,yaw,buffed:0,sig,members:a[6].map(m=>({lv:m[0].split('').map(Number),c:m[1],r:m[2],spent:m[3]}))};
    if(a[7]){ t.route=a[7][0]; if(a[7][3]){ t.rx=a[7][1]; t.rz=a[7][2]; } if(a[7][6]){ t.qx=a[7][4]; t.qz=a[7][5]; } if(keep) t.crafts=keep; }
    buildTowerMesh(t); gset(t.c,t.r,t); towers.push(t); for(const m of t.members.slice(1)) addBase(t,m); netIdx.T[id]=t; changed=true; }
  for(const id in netIdx.T) if(!seenT[id]){ removeTower(netIdx.T[id]); delete netIdx.T[id]; changed=true; }
  /* Spezialisten */
  S.H.forEach((a,i)=>{ const h=heroes[i]; if(!h) return; h.cd=a[4]; if(h!==me) h.auto=!!a[5]; h.yawT=a[6];
    if(a[1] && (!h.placed || h.t.c!==a[2] || h.t.r!==a[3])){ if(h.placed && gget(h.t.c,h.t.r)===h.t) gset(h.t.c,h.t.r,null);
      const p=cellPos(a[2],a[3]); Object.assign(h.t,{c:a[2],r:a[3],x:p.x,z:p.z}); gset(a[2],a[3],h.t); h.placed=true; buildTowerMesh(h.t); changed=true; } });
  if(changed){ recomputePaths(); if(selId) state.sel=netIdx.T[selId]||(state.sel&&state.sel.type==='hero'?state.sel:null); if(fuseId) state.fuse=netIdx.T[fuseId]||null; showSel(); updateGhost(); }
  /* Gegner */
  const seenE={};
  for(const a of S.E){ const id=a[0]; seenE[id]=1; let e=netIdx.E[id];
    if(!e){ spawnEnemy({type:a[1],hpMul:1,sp:0}); e=enemies[enemies.length-1]; e.id=id; e.pos.set(a[2],0,a[3]); e.tx=a[2]; e.tz=a[3]; e.yaw=a[7]; netIdx.E[id]=e; }
    e.vx=(a[2]-e.tx)*10; e.vz=(a[3]-e.tz)*10; e.tx=a[2]; e.tz=a[3]; if(a[4]>e.hp+.5 && e.type!=='healer' && state.time>(e.healFx||0)){ const hl=enemies.find(o=>o.type==='healer'&&!o.dead&&(o.pos.x-e.pos.x)**2+(o.pos.z-e.pos.z)**2<3.2); if(hl){ e.healFx=state.time+.5; const hp=hitPoint(e); beam(hitPoint(hl),hp,0x7dffb0,.016,.32); floatText(new THREE.Vector3(hp.x,hp.y+.25,hp.z),'+',0x7dffb0,.75); } } e.hp=a[4]; e.maxHp=a[5]; e.tyaw=a[7]; e.fl=a[6];
    if((e.camo&&!(a[6]&1)) || (e.armor&&!(a[6]&2))){ const keepC=!!(a[6]&1), keepA=!!(a[6]&2), c0=e.camo, a0=e.armor; if(keepC) e.camo=false; if(keepA) e.armor=false; reveal(e); if(keepC) e.camo=c0; if(keepA) e.armor=a0; } }
  for(const id in netIdx.E) if(!seenE[id]){ const e=netIdx.E[id]; if(!e.dead) clientDie(e,lostLife); delete netIdx.E[id]; }
  /* Minen */
  const key=m=>m.x.toFixed(1)+','+m.z.toFixed(1), want={}; for(const a of S.M) want[a[0].toFixed(1)+','+a[1].toFixed(1)]=a;
  for(let i=mines.length-1;i>=0;i--){ const k=key(mines[i]); if(want[k]) delete want[k]; else { const mn=mines[i]; if(!mn.wire){ burst(new THREE.Vector3(mn.x,.3,mn.z),0xffb347,10); pulse(new THREE.Vector3(mn.x,0,mn.z),0xffb347,1.2); } dropMine(i); } }
  for(const k in want) addMine(want[k][0],want[k][1],{dmg:0},null,want[k][2]?0x8a8f88:THEME.towers.miner.color,!!want[k][2]);
  /* Ereignisse */
  for(const ev of S.ev||[]){
    if(ev.k==='toast') toast(ev.m);
    if(ev.k==='fuse'){ setTimeout(()=>{ const t=towers.find(o=>o.id===ev.id); if(t) fuseShow(t); },250); }
    if(ev.k==='col'){ const p=new THREE.Vector3(ev.x,0,ev.z); column(p,ev.c,1.2); pulse(p,ev.c,1.4); }
    if(ev.k==='ping') showPing(ev.x,ev.z,ev.pid);
    if(ev.k==='aa'){ const e=netIdx.E[ev.id], t=netIdx.T[ev.t]; if(e&&t&&!e.dead) aaFx(e,t,ev.i); }
    if(ev.k==='emp'){ const e=netIdx.E[ev.id]; if(e&&!e.dead) empFx(e,(ev.ts||[]).map(id=>netIdx.T[id]).filter(Boolean)); }
    if(ev.k==='phase'){ const e=netIdx.E[ev.id]; if(e&&!e.dead){ const c=THEME.enemies[e.type].accent; e.sh=e.maxHp*.07; pulse(e.pos,c,3); column(e.pos,c,2); shake(9); sfx('boom2'); } }
    if(ev.k==='abil'){ const h=heroes[ev.pid]; if(h){ h.gest=1; const c=THEME.heroes[h.id], p=ev.x!=null?new THREE.Vector3(ev.x,0,ev.z):h.placed?new THREE.Vector3(h.t.x,0,h.t.z):null;
      if(p){ column(p,c,2); pulse(p,c,2); if(ev.x!=null) burst(new THREE.Vector3(p.x,.4,p.z),0xffb347,24); if(ev.x!=null){ blast(p,2); shake(8); } } sfx('abil'); } }
  }
  updateUI(); drawPlayers();
}
/* Mitspieler: Gegner zwischen zwei Spielständen weich bewegen */
function netEnemy(e,dt){
  const k=Math.min(1,dt*12); e.pos.x+=(e.tx-e.pos.x)*k; e.pos.z+=(e.tz-e.pos.z)*k; e.yaw=lerpAngle(e.yaw,e.tyaw||0,k); e.bob+=dt*(e.def.speed*6);
  const y=e.air?1.1+Math.sin(e.bob*.5)*.08:Math.abs(Math.sin(e.bob))*.05, f=e.fl||0;
  e.group.position.set(e.pos.x,y,e.pos.z); e.group.rotation.y=e.yaw; e.group.scale.setScalar(f&8?.85:f&4?.92:1);
  if(e.hp0!==undefined && e.hp<e.hp0-.5){ const d=e.hp0-e.hp; e.hp0=e.hp; hitFx(e,d,d<e.maxHp*.004); } else if(e.hp0===undefined||e.hp>e.hp0) e.hp0=e.hp;      // Mitspieler sehen Treffer aus dem Lebensverlust
  if(e.wh && performance.now()>e.wh) unflash(e);
  if(e.def.final) bossTurrets(e,dt);
  if(e.def.fog && HI && Math.random()<dt*7) puff(new THREE.Vector3(e.pos.x+(Math.random()-.5)*1.6,.35+Math.random()*.4,e.pos.z+(Math.random()-.5)*1.6),1.7,0xc9ced2);                      // Nebelwerfer
  if(f&16 && Math.random()<dt*6) burst(hitPoint(e),0xff7a2e,1);                                                                                                                   // brennt
  if(HI && !e.air){ if((BIGS[e.type]||e.type==='half'||e.type==='fuel') && Math.random()<dt*2.2) puff(new THREE.Vector3(e.pos.x-Math.sin(e.yaw)*.3,.45,e.pos.z-Math.cos(e.yaw)*.3),.55,0x3a3a36);      // Auspuff
    if(e.hp<e.maxHp*.4 && Math.random()<dt*4) puff(new THREE.Vector3(e.pos.x,e.height*.8,e.pos.z),.8,0x242422); }                                                                                    // angeschlagen: es qualmt
  if(e.group.userData.rotors) for(const rb of e.group.userData.rotors) rb.rotation.y+=dt*(e.def.jam?4:38); if(e.group.userData.wheels){ const st=e.def.speed*dt; for(const wl of e.group.userData.wheels) wl.rotation.x+=st/wl.userData.r; for(const tr of e.group.userData.treads||[]){ let z=tr.m.position.z+st; if(z>tr.l/2) z-=tr.l; tr.m.position.z=z; } }
  const c=Math.max(0,Math.min(COLS-1,Math.round(e.pos.x+(COLS-1)/2))), r=Math.max(0,Math.min(ROWS-1,Math.round(e.pos.z+(ROWS-1)/2))), dv=dist[idx(c,r)]; e.remaining=dv===Infinity?50:dv;
  const bar=e.bar, q=Math.max(0,e.hp/e.maxHp); bar.visible=e.hp<e.maxHp; bar.position.set(e.pos.x,y+e.height+.22,e.pos.z); bar.quaternion.copy(camera.quaternion); bar.userData.fg.scale.x=bar.userData.w*q;
  bar.userData.fg.material.color.setHex(f&32?0xff5ad1:f&16?0xff7a2e:f&12?0x7fe3ff:q>.5?THEME.ok:q>.25?0xffc94d:THEME.bad);
}
/* Spielerliste oben links: Name und Gold. Antippen schickt 25 Gold. */
let plistKey='';
function drawPlayers(){
  const el=$('plist'); if(!NET.on || !state.started){ el.hidden=true; plistKey=''; return; }
  if(NET.host) players[0].gold=state.gold;
  const off=p=>NET.host?!!(p.pid&&!p.link):!!p.off, q=NET.client?(NET.lost?3:NET.rtt<0?0:NET.rtt<140?0:NET.rtt<350?1:2):0;
  const chip=()=>`<i style="background:${['#7ddc5a','#ffd23f','#ff6b5a','#ff6b5a'][q]}"></i>${NET.lost?'getrennt':NET.rtt<0?'…':NET.rtt+' ms'}${NET.link&&!NET.link.relay?' · direkt':''}`;
  const k=players.map(p=>p.name+p.gold+(off(p)?0:1)).join('|'); if(k===plistKey){ const c=$('netchip'); if(c){ const h=chip(); if(c.dataset.h!==h){ c.dataset.h=h; c.innerHTML=h; } } return; } plistKey=k; el.hidden=false;
  el.innerHTML=players.map(p=>`<button class="plb ${p.pid===NET.pid?'me':''} ${off(p)?'off':''}" data-pl="${p.pid}" title="${off(p)?'Verbindung getrennt':p.pid===NET.pid?'Das bist du':'Antippen: 25 Gold schicken'}"><i class="dot" style="background:${hex(PCOL[p.pid])}"></i><span class="nm">${esc(p.name)}</span> <b>${p.gold}</b></button>`).join('')
    +`<button class="plb" data-ping="1" title="Markierung setzen (Taste G)">Ping</button>`
    +(NET.client?`<span class="plb net nm" id="netchip" title="Verbindung zum Ersteller">${chip()}</span>`:'');
}
function giveGold(to){ if(to===NET.pid) return; const g=Math.min(25,state.gold); if(g<=0){ toast('Kein Gold zum Verschicken'); return; }
  if(NET.client) netSend({t:'cmd',a:'give',to,g}); else { state.gold-=g; players[to].gold+=g; emit({k:'toast',m:`${players[0].name} schickt ${players[to].name} ${g} Gold`}); toast(`${g} Gold an ${players[to].name} geschickt`); updateUI(); } }
