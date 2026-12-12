/* =====================================================================
   BUILD – erzeugt die 3D-Modelle aus dem THEME
   tower(type, lv): lv = [Stufe Pfad1, Pfad2, Pfad3, Pfad4], je 0–5.
   Jeder Pfad baut eigene Teile an, jede Stufe fügt weitere hinzu. Bei einer
   Fusion sind mehrere Pfade > 0 – das Modell trägt dann die Teile aller Pfade.
   ===================================================================== */
let newVer=''; let PHONE = false, autoDetail = false; let HI = true;                 // Detailstufe der Modelle: hoch = mehr Polygone und Kleinteile
const seg = n => HI ? n : Math.max(6,Math.round(n/2));
const shade = (c,f) => new THREE.Color(c).multiplyScalar(f).getHex();
const matCache = {};
/* Oberflächen-Texturen, im Code erzeugt: Tarnanstrich, Metall, Beton, Gewebe, Holz */
const TEX = {};
function tex(kind){
  if(TEX[kind]) return TEX[kind];
  const n=128, cv=document.createElement('canvas'); cv.width=cv.height=n; const x=cv.getContext('2d'); let sd=kind.length*977+kind.charCodeAt(0)*31;
  const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const speck=(k,a)=>{ for(let i=0;i<k;i++){ const v=rnd()*255|0; x.fillStyle=`rgba(${v},${v},${v},${a})`; x.fillRect(rnd()*n,rnd()*n,1+rnd()*2,1+rnd()*2); } };
  const scratch=(k,col)=>{ x.strokeStyle=col; x.lineWidth=1; for(let i=0;i<k;i++){ const px=rnd()*n, py=rnd()*n, an=rnd()*TAU, l=6+rnd()*22; x.beginPath(); x.moveTo(px,py); x.lineTo(px+Math.cos(an)*l,py+Math.sin(an)*l); x.stroke(); } };
  if(kind==='camo'){
    x.fillStyle='#f4f3e8'; x.fillRect(0,0,n,n);
    for(const col of ['#bcbca2','#8d8970','#dedcc8','#6f6b57']) for(let i=0;i<6;i++){ x.fillStyle=col; x.beginPath(); const cx=rnd()*n, cy=rnd()*n;
      for(let j=0;j<8;j++){ const an=j/8*TAU, r=9+rnd()*17; x.lineTo(cx+Math.cos(an)*r,cy+Math.sin(an)*r*.7); } x.fill(); }
    speck(600,.07); scratch(12,'rgba(255,255,255,.4)'); scratch(6,'rgba(0,0,0,.3)');
    x.strokeStyle='rgba(0,0,0,.5)'; x.lineWidth=3; x.strokeRect(1.5,1.5,n-3,n-3); x.strokeStyle='rgba(255,255,255,.25)'; x.lineWidth=1; x.strokeRect(4.5,4.5,n-9,n-9);      // Blechkante
    x.fillStyle='rgba(0,0,0,.55)'; for(let i=0;i<8;i++) for(const [px,py] of [[11+i*15.2,9],[11+i*15.2,n-9],[9,11+i*15.2],[n-9,11+i*15.2]]){ x.beginPath(); x.arc(px,py,1.9,0,TAU); x.fill(); }   // Nieten
    const g=x.createLinearGradient(0,n*.7,0,n); g.addColorStop(0,'rgba(60,50,30,0)'); g.addColorStop(1,'rgba(60,50,30,.35)'); x.fillStyle=g; x.fillRect(0,0,n,n);                  // Staub unten
  }
  if(kind==='metal'){
    x.fillStyle='#d6d6d2'; x.fillRect(0,0,n,n);
    for(let i=0;i<260;i++){ const v=140+rnd()*115|0; x.fillStyle=`rgba(${v},${v},${v},.3)`; x.fillRect(0,rnd()*n,n,1); }
    speck(250,.1); scratch(14,'rgba(255,255,255,.5)'); x.strokeStyle='rgba(255,255,255,.55)'; x.lineWidth=2; x.strokeRect(1,1,n-2,n-2);                                           // abgeriebene Kanten
    for(let i=0;i<5;i++){ x.fillStyle='rgba(90,60,30,.18)'; x.beginPath(); x.arc(rnd()*n,rnd()*n,3+rnd()*7,0,TAU); x.fill(); }                                                 // Rostflecken
  }
  if(kind==='concrete'){
    x.fillStyle='#dcdbd3'; x.fillRect(0,0,n,n); speck(2200,.13);
    x.strokeStyle='rgba(0,0,0,.35)'; x.lineWidth=1; for(let i=0;i<5;i++){ let px=rnd()*n, py=rnd()*n; x.beginPath(); x.moveTo(px,py); for(let j=0;j<5;j++){ px+=(rnd()-.5)*26; py+=(rnd()-.5)*26; x.lineTo(px,py); } x.stroke(); }
    x.strokeStyle='rgba(0,0,0,.3)'; x.lineWidth=2; x.strokeRect(1,1,n-2,n-2);
  }
  if(kind==='fabric'){
    x.fillStyle='#e6e0cc'; x.fillRect(0,0,n,n); x.fillStyle='rgba(0,0,0,.1)'; for(let i=0;i<n;i+=4){ x.fillRect(i,0,1,n); x.fillRect(0,i,n,1); }
    speck(500,.1); x.strokeStyle='rgba(0,0,0,.35)'; x.lineWidth=2; x.beginPath(); x.moveTo(0,n*.5); x.lineTo(n,n*.5); x.stroke();
    const g=x.createRadialGradient(n/2,n/2,10,n/2,n/2,n*.7); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,.3)'); x.fillStyle=g; x.fillRect(0,0,n,n);
  }
  if(kind==='wood'){
    x.fillStyle='#e2d3b3'; x.fillRect(0,0,n,n); for(let i=0;i<160;i++){ const v=110+rnd()*90|0; x.fillStyle=`rgba(${v},${v*.8|0},${v*.5|0},.22)`; x.fillRect(rnd()*n,0,1,n); }
    x.fillStyle='rgba(0,0,0,.45)'; for(let i=0;i<=n;i+=32) x.fillRect(i-1,0,2,n); x.fillRect(0,0,n,3); x.fillRect(0,n-3,n,3);
    x.fillStyle='rgba(0,0,0,.5)'; for(let i=0;i<4;i++) for(const py of [8,n-8]){ x.beginPath(); x.arc(16+i*32,py,2,0,TAU); x.fill(); }
  }
  const t=new THREE.CanvasTexture(cv); t.wrapS=t.wrapT=THREE.RepeatWrapping; return TEX[kind]=t;
}
function M(color, extra){
  const key = color+'|'+JSON.stringify(extra||{})+(HI?'h':'l');
  if(matCache[key]) return matCache[key];
  const o = Object.assign({color,roughness:.6,metalness:.12,flatShading:true},extra||{});
  if(o.tex){ if(HI) o.map=tex(o.tex); delete o.tex; }
  return matCache[key] = new THREE.MeshStandardMaterial(o);
}
function mesh(geo,mat,x,y,z,rx){ const m=new THREE.Mesh(geo,mat); m.position.set(x||0,y||0,z||0); if(rx) m.rotation.x=rx; m.castShadow=true; m.receiveShadow=true; return m; }
const cyl = (a,b,h,n) => new THREE.CylinderGeometry(a,b,h,n||seg(16));
const box = (x,y,z) => new THREE.BoxGeometry(x,y,z);
const ball = r => new THREE.SphereGeometry(r,seg(14),seg(10));
const cone = (r,h,n) => new THREE.ConeGeometry(r,h,n||5);
const UP = new THREE.Vector3(0,1,0), H = Math.PI/2, TAU = Math.PI*2;
const hex = c => '#'+c.toString(16).padStart(6,'0');

const BUILD = {
  /* Flugzeug und Hubschrauber: fliegen frei über der Karte, Spitze zeigt nach +z */
  craft(type, lv){
    lv=lv||[0,0,0,0]; const T=THEME.towers[type], g=new THREE.Group(), mx=Math.max(...lv), add=q=>{ g.add(q); return q; }, C=M(T.color,{tex:'camo'}), A=M(T.accent,{roughness:.7}), Dk=M(0x1c1f1a,{roughness:.8}), Gl=M(0x9fd0e8,{roughness:.15,metalness:.5}), St=M(0x8a8f88,{metalness:.6,roughness:.4}),
      PC=i=>M(shade(THEME.pathColors[i],.72),{roughness:.6}), disc=(r,op)=>{ const q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.004,14),new THREE.MeshBasicMaterial({color:0xcfd6d0,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide})); q.userData.own=true; return q; };
    if(type==='air'){      // je Pfad eine eigene Entwicklung: Doppeldecker → Jäger → Jet, Bomber mit 2 und 4 Motoren, Aufklärer mit langen Flügeln und Radarteller, Raketenträger mit Deltaflügel
      const [a,b,c,d]=lv, main=mx?lv.indexOf(mx):-1, st=mx>=5?3:mx>=3?2:mx>=1?1:0, kind=['fig','bomb','rec','mis'][main]||'bi', Pm=mx?PC(main):A, Rd=M(0xa23a2c,{roughness:.6}), Wt=M(0xe8e4d4,{roughness:.7}), props=g.userData.props=[];
      const jet=(kind==='fig'&&st===3)||(kind==='mis'&&st>=2), R=kind==='bomb'?.06+st*.012:kind==='rec'?.042:.05, L=kind==='bomb'?.5+st*.07:kind==='rec'?.5+st*.05:jet?.62:.5;
      const prop=(x,y,z,r)=>{ const p=disc(r,.4); p.rotation.x=H; p.position.set(x,y,z); add(p); props.push(p); add(mesh(cone(r*.2,r*.45,6),Dk,x,y,z,H)); };
      const wing=(span,chord,sw,y,z,mat,th)=>{ for(const sx of [-1,1]){ const w=add(mesh(box(span/2,th||.016,chord),mat,sx*span/4*Math.cos(sw),y,z-Math.sin(sw)*span/4)); w.rotation.y=sx*sw; } };
      const C2=M(T.color,{tex:'camo',side:THREE.DoubleSide}), A2=M(T.accent,{roughness:.7,side:THREE.DoubleSide});
      const trap=(half,cr,ct,sw,y,z,mat)=>{ for(const sx of [-1,1]){ const P=[[0,z+cr/2],[0,z-cr/2],[sx*half,z+cr/2-sw-ct],[sx*half,z+cr/2-sw]], v=[], uv=[], T2=.008, tri=(p,q,r)=>{ for(const k of [p,q,r]){ v.push(k[0],k[1],k[2]); uv.push(k[0]*1.6+.5,k[2]*1.6+.5); } };
        const t=P.map(p=>[p[0],y+T2,p[1]]), bt=P.map(p=>[p[0],y-T2,p[1]]); tri(t[0],t[1],t[2]); tri(t[0],t[2],t[3]); tri(bt[0],bt[2],bt[1]); tri(bt[0],bt[3],bt[2]); for(let i=0;i<4;i++){ const j=(i+1)%4; tri(t[i],bt[i],bt[j]); tri(t[i],bt[j],t[j]); }
        const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); ge.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); ge.computeVertexNormals(); add(mesh(ge,mat||C2)); } };
      let span=.62, wz=.05, wy=-.012;
      add(mesh(cyl(R,R*.5,L,8),C,0,0,0,H)); add(mesh(cyl(R*.76,R*.7,.07,8),Pm,0,0,-.08,H));                                   // Rumpf mit Kennring in Pfadfarbe
      if(jet){ add(mesh(cone(R,.2,8),A,0,0,L/2+.1,H)); for(const sx of [-1,1]) add(mesh(box(.034,.05,.18),Dk,sx*(R+.01),-.008,.06)); add(mesh(cyl(.03,.038,.05,8),Dk,0,0,-L/2-.02,H)); add(mesh(ball(.022),M(0xffb347,{emissive:0xff8a2a,emissiveIntensity:1.2}),0,0,-L/2-.04)); }
      else if(kind==='bomb'&&st>=2) add(mesh(ball(R*.8),Gl,0,-.004,L/2+.01));                                     // verglaste Bugkanzel
      else { add(mesh(cone(R,.1,8),A,0,0,L/2+.05,H)); if(kind!=='bomb') prop(0,0,L/2+.105,kind==='fig'&&st>=2?.14:.12); }
      if(kind==='bomb') add(mesh(ball(R*.5),Gl,0,R*.75,L/2-.12)).scale.set(1,.7,1.6); else add(mesh(ball(.04),Gl,0,R*.72,jet?.12:.09)).scale.set(.8,.7,jet?2.3:1.5);
      if(kind==='bi'){ wing(.62,.13,0,-.02,.05,C); wing(.66,.13,0,.1,.08,C); for(const sx of [-1,1]){ for(const z of [.02,.11]) add(mesh(box(.008,.12,.008),St,sx*.22,.04,z)); add(mesh(box(.09,.018,.13),A,sx*.285,.102,.08)); } span=.66; }
      else if(kind==='fig'){ if(jet){ trap(.31,.27,.07,.2,-.005,.02); span=.62; wz=-.05; } else if(st>=2){ span=.76; trap(.38,.19,.09,.05,wy,.06); for(const sx of [-1,1]) add(mesh(box(.02,.02,.1),Pm,sx*.38,wy,.045)); } else { span=.7; wing(span,.15,0,wy,.05,C); for(const sx of [-1,1]) add(mesh(box(.09,.018,.14),Pm,sx*(span/2-.05),wy+.001,.05)); } }
      else if(kind==='bomb'){ span=.82+st*.1; wing(span,.17+st*.012,.06,0,.04,C,.02); const n=st>=2?2:1; for(const sx of [-1,1]) for(let i=0;i<n;i++){ const x=sx*(.17+i*.17); add(mesh(cyl(.032,.026,.16,7),A,x,-.012,.1-i*.012,H)); prop(x,-.012,.185-i*.012,.075); } for(const sx of [-1,1]) add(mesh(box(.1,.022,.17),Pm,sx*(span/2-.06),.001,.012)); }
      else if(kind==='rec'){ span=.78+st*.1; wy=R+.004; wing(span,.1,0,wy,.04,C,.012); for(const sx of [-1,1]){ add(mesh(box(.08,.014,.1),Pm,sx*(span/2-.04),wy+.001,.04)); add(mesh(box(.008,.05,.008),St,sx*.14,wy-.03,.04)).rotation.z=sx*.5; }
        if(st>=2) for(const sx of [-1,1]) add(mesh(cyl(.016,.016,.12,6),Wt,sx*span/2,wy,.04,H));                             // Flügelspitzen-Behälter
        if(st>=3){ for(const z of [-.02,-.12]) add(mesh(box(.012,.09,.02),St,0,wy+.045,z)); add(mesh(cyl(.15,.15,.022,16),Dk,0,wy+.1,-.07)); add(mesh(box(.3,.024,.035),Wt,0,wy+.1,-.07)); } }       // Radarteller
      else { if(jet){ trap(.3,.42,.04,.37,-.005,-.03); span=.6; wz=-.1; if(st>=3){ trap(.14,.09,.03,.05,.012,.25,A2); for(const sx of [-1,1]) add(mesh(box(.012,.05,.08),Pm,sx*.3,.02,-.2)); } } else { span=.7; wing(span,.15,0,wy,.05,C); for(const sx of [-1,1]) add(mesh(box(.09,.018,.15),Pm,sx*.3,wy+.001,.05)); } }
      { const tz=-L/2+.04, ts=kind==='bomb'?.3+st*.04:kind==='rec'?.3:.26;                                                      // Leitwerk
        if(jet&&kind==='mis'){ const f=add(mesh(box(.012,.15,.14),Pm,0,.08,tz+.02)); f.rotation.x=-.35; }
        else if(jet){ for(const sx of [-1,1]){ const f=add(mesh(box(.012,.13,.11),Pm,sx*.05,.065,tz+.02)); f.rotation.z=-sx*.35; f.rotation.x=-.3; } trap(.16,.1,.05,.06,0,tz+.03); }
        else { add(mesh(box(ts,.012,.085),C,0,.005,tz)); if(kind==='bomb'&&st>=2) for(const sx of [-1,1]) add(mesh(box(.012,.1,.1),Pm,sx*ts/2,.04,tz)); else add(mesh(box(.012,.11,.1),mx?Pm:A,0,.055,tz+.01)); } }
      if(kind==='bomb'&&st>=3){ add(mesh(ball(.035),Gl,0,.0,-L/2-.01)); add(mesh(cyl(.007,.007,.09,5),Dk,0,0,-L/2-.06,H)); }        // Heckstand
      if(a>=1){ const n=a>=3?2:1; for(const sx of [-1,1]) for(let i=0;i<n;i++) add(mesh(cyl(.008,.008,.13,5),Dk,jet?sx*(R+.004):sx*(.12+i*.06),jet?.02-i*.03:wy,jet?L/2:wz+.1,H)); }      // Bordkanonen
      if(b>=1){ const n=Math.min(3,Math.ceil(b/2)); for(let i=0;i<n;i++) add(mesh(cyl(.02,.012,.1,6),Dk,(i-(n-1)/2)*.05,-R-.018,wz-.02,H)); if(kind==='bomb'&&st>=3) for(const sx of [-1,1]) add(mesh(cyl(.022,.014,.12,6),Dk,sx*.26,-.04,.04,H)); }      // Bomben
      if(c>=1){ add(mesh(ball(.03),Gl,0,-R-.004,.12)); if(c>=3&&kind!=='rec') add(mesh(cyl(.05,.05,.014,10),Dk,0,R+.03,-.06)); }                                                             // Kamera, Radarteller
      if(d>=1){ const n=Math.min(3,Math.ceil(d/2)); for(const sx of [-1,1]) for(let i=0;i<n;i++){ const x=sx*(.15+i*.065), z=wz-(jet?i*.05:0); add(mesh(cyl(.012,.012,.13,5),Rd,x,wy-.026,z,H)); add(mesh(cone(.012,.03,5),Wt,x,wy-.026,z+.08,H)); } }       // Raketen
      if(!jet&&st<2){ for(const sx of [-1,1]){ add(mesh(cyl(.02,.02,.02,6),Dk,sx*.08,-.07-R+.05,.08)).rotation.z=H; add(mesh(box(.01,.06,.01),St,sx*.08,-.04-R+.05,.08)); } }
      g.userData.span=span; g.scale.setScalar(1+mx*.05); }
    else {       // Hubschrauber: leichter Späher, je Pfad Kampfhubschrauber mit Stummelflügeln, Aufklärer mit Mastvisier oder Transporter mit Doppelrotor
      const [a,b,c,d]=lv, main=mx?lv.indexOf(mx):-1, st=mx>=5?3:mx>=3?2:mx>=1?1:0, kind=['gun','rock','rec','storm'][main]||'lite', Pm=mx?PC(main):A, Rd=M(0xa23a2c,{roughness:.6}), Wt=M(0xe8e4d4,{roughness:.7}), Lt=M(0xfff2b0,{emissive:0xfff2b0,emissiveIntensity:.8}), Ye=M(0xd9b23a,{roughness:.6}), props=g.userData.props=[];
      const gs=(kind==='gun'||kind==='rock')&&st>=2, big=kind==='storm'&&st>=2, tan=kind==='storm'&&st>=3, bw=big?1.3:gs?.82:1, bl=tan?1.95:big?1.4:gs?1.3:st?1.1:1, zn=.02+.176*bl;
      add(mesh(ball(.11),C,0,big?.01:0,.02)).scale.set(bw,big?1.05:.9,1.6*bl);
      if(gs){ add(mesh(ball(.058),Gl,0,.03,zn-.075)).scale.set(.85,.85,1.3); add(mesh(ball(.062),Gl,0,.07,zn-.19)).scale.set(.85,.85,1.3); add(mesh(cone(.04,.09,6),A,0,-.01,zn+.02,H)); }       // zwei Kanzeln hintereinander
      else add(mesh(ball(.085),Gl,0,.012,zn-.06)).scale.set(bw,.8,1);
      if(big) for(const sx of [-1,1]) for(const z of [-.08,.08]) add(mesh(box(.012,.05,.07),Gl,sx*.11*bw,.03,z*bl));                                                             // Kabinenfenster
      const rotor=(y,z,r,n)=>{ add(mesh(cyl(.014,.014,.06,6),Dk,0,y-.035,z)); const rt=new THREE.Group(); rt.position.set(0,y,z); for(let i=0;i<n;i++){ const bd=mesh(box(r*2,.008,.03),Dk,0,0,0); bd.rotation.y=i*Math.PI/n; rt.add(bd); } rt.add(disc(r,.14)); add(rt); return rt; };
      const nb=st>=3?4:st>=2?3:2, rr=big?.37:gs?.35:.33;
      if(tan){ add(mesh(box(.09,.1,.12),C,0,.11,.26)); add(mesh(box(.1,.17,.14),C,0,.14,-.3)); add(mesh(box(.104,.03,.144),Pm,0,.215,-.3)); g.userData.rotor=rotor(.2,.26,rr,3); props.push(rotor(.265,-.3,rr,3)); }       // Doppelrotor
      else { const tl=.34*(gs||big?1.2:1), tz=-.13*bl-tl/2+.02; { const bm=add(mesh(box(.035,.035,tl),C,0,.02,tz)); bm.rotation.x=.06; } add(mesh(box(.012,.1,.06),Pm,0,.07,tz-tl/2+.02)); if(gs||big) add(mesh(box(.14,.01,.045),C,0,.03,tz-tl/2+.06));
        { const tr=disc(.06,.4); tr.rotation.z=H; tr.position.set(.03,.06,tz-tl/2+.01); add(tr); props.push(tr); } g.userData.rotor=rotor(.155+(big?.02:0),0,rr,nb); }
      if(gs||big){ for(const sx of [-1,1]){ add(mesh(cyl(.03,.03,.17,7),A,sx*.055*bw,.095,-.05,H)); add(mesh(cyl(.02,.024,.03,7),Dk,sx*.055*bw,.095,-.15,H)); add(mesh(cyl(.02,.02,.02,6),Dk,sx*.09*bw,-.115,.06)).rotation.z=H; add(mesh(box(.01,.04,.01),St,sx*.09*bw,-.095,.06)); } add(mesh(cyl(.018,.018,.02,6),Dk,0,-.1,-.2*bl)).rotation.z=H; }      // Triebwerke, Räder
      else for(const sx of [-1,1]){ add(mesh(box(.012,.012,.3),St,sx*.09,-.13,.02)); for(const z of [-.06,.1]) add(mesh(box(.01,.06,.01),St,sx*.085,-.1,z)); }
      add(mesh(box(.06,.035,.2),Pm,0,.085,-.02));
      if(gs) for(const sx of [-1,1]){ add(mesh(box(.17,.012,.07),C,sx*.15,-.02,.0)); add(mesh(box(.02,.02,.08),Pm,sx*.235,-.02,0)); }                                               // Stummelflügel
      { const gz=zn-.03, n=a>=2?3:1; if(a>=1) add(mesh(ball(.03),Dk,0,-.075,gz-.03)); for(let i=0;i<n;i++){ const an=i/n*TAU; add(mesh(cyl(.008,.008,.12+a*.012,5),Dk,n>1?Math.cos(an)*.012:0,-.08+(n>1?Math.sin(an)*.012:0),gz+.04,H)); }      // Bordkanone: Kinnturm, ab II Gatling
        if(a>=4) for(const sx of [-1,1]){ add(mesh(cyl(.02,.02,.13,6),Dk,sx*(gs?.2:.13),-.04,.03,H)); if(a>=5) add(mesh(box(.035,.04,.07),Ye,sx*(gs?.2:.13),-.01,-.02)); } }
      if(b>=1){ const n=b>=4?2:1, x0=gs?.14:.15; if(!gs) for(const sx of [-1,1]) add(mesh(box(.14,.012,.05),C,sx*.13,-.03,.02));
        for(const sx of [-1,1]) for(let i=0;i<n;i++){ const x=sx*(x0+i*.07); add(mesh(cyl(.026+b*.002,.026+b*.002,.13,7),A,x,-.05,.02,H)); add(mesh(cyl(.02,.02,.01,7),Dk,x,-.05,.087,H)); }
        if(b>=3) for(const sx of [-1,1]){ const x=sx*(x0+n*.07); add(mesh(cyl(.01,.01,.13,5),Rd,x,-.035,.02,H)); add(mesh(cone(.01,.03,5),Wt,x,-.035,.1,H)); } }                    // Lenkraketen an den Spitzen
      if(c>=1){ add(mesh(ball(.03),Lt,0,-.06,zn-.1)); if(c>=2) add(mesh(ball(.035),Dk,0,-.02,zn+.03)); if(c>=3&&!tan){ add(mesh(cyl(.012,.012,.07,5),St,0,.2,0)); add(mesh(ball(.042),Dk,0,.25,0)); add(mesh(ball(.016),Gl,0,.25,.036)); }
        if(c>=5){ add(mesh(cyl(.07,.07,.02,12),Dk,0,-.1,-.08)); for(const sx of [-1,1]) add(mesh(cyl(.004,.004,.14,4),St,sx*.05,.12,-.14)); } }                                      // Scheinwerfer, Sensorkugel, Mastvisier, Radarteller
      if(d>=1){ add(mesh(box(.2*bw,.012,.03),Pm,0,-.06,zn-.12)); if(d>=2) for(const sx of [-1,1]) add(mesh(cyl(.008,.008,.13,5),Dk,sx*.115*bw,-.01,.06)).rotation.z=H;
        if(d>=4) for(const sx of [-1,1]) add(mesh(box(.012,.09,.16),A,sx*.108*bw,-.02,-.02)); if(d>=5){ add(mesh(cyl(.004,.004,.16,4),St,0,.16,-.2*bl)); add(mesh(box(.008,.04,.07),Pm,0,.22,-.2*bl-.035)); } }      // Seitentür-MG, Panzerplatten, Wimpel
      g.scale.setScalar(1+mx*.05); }
    g.traverse(o=>{ if(o.isMesh&&o.material&&o.material.transparent) o.castShadow=false; });
    return {group:g};
  },
  /* Startbasen und Boote: Flugplatz, Heliport, Kanonenboot, U-Boot */
  special(type, lv){
    const T=THEME.towers[type], g=new THREE.Group(), mx=Math.max(...lv), add=q=>{ g.add(q); return q; }, C=M(T.color,{tex:'camo'}), A=M(T.accent,{roughness:.7}), Dk=M(0x1c1f1a,{roughness:.8}), Co=M(0x7a7d74,{tex:'concrete'}), Wh=M(0xe8e4d4,{roughness:.8}), St=M(0x8a8f88,{metalness:.6,roughness:.4}), Ye=M(0xd9b23a,{roughness:.6}),
      main=Math.max(0,lv.indexOf(mx)), PC=M(shade(THEME.pathColors[main],.72),{roughness:.6});
    if(type==='air'){ const st=mx>=5?3:mx>=3?2:mx>=1?1:0, Lt=M(0xfff2b0,{emissive:0xfff2b0,emissiveIntensity:.9}), Gl=M(0x9fd0e8,{roughness:.15,metalness:.5});
      add(mesh(box(.94,.05,.94),Co,0,.025,0)); add(mesh(box(.3+st*.02,.012,.92),Dk,.12,.056,0)); for(let i=0;i<4;i++) add(mesh(box(.03,.006,.1),Wh,.12,.064,-.33+i*.22)); for(const z of [-.44,.44]) add(mesh(box(.3,.006,.03),Ye,.12,.064,z));
      { const hr=.19+st*.02, hl=.36+st*.03; add(mesh(new THREE.CylinderGeometry(hr,hr,hl,10,1,false,H,Math.PI),M(T.color,{tex:'camo',side:THREE.DoubleSide}),-.27,.05,-.2,H)); add(mesh(box(hr*1.9,hr,.012),A,-.27,.05+hr/2,-.2-hl/2)); add(mesh(box(.05+st*.02,.012,hl),mx?PC:A,-.27,.053+hr,-.2)); }      // Hangar wächst mit, Kennstreifen
      add(mesh(cyl(.008,.008,.34,5),St,-.4,.22,.36)); { const ws=add(mesh(cone(.035,.13,6),M(0xe07a2e,{roughness:.7}),-.34,.37,.36)); ws.rotation.z=-H; }                                    // Windsack
      for(let i=0;i<Math.min(3,mx);i++) add(mesh(cyl(.045,.045,.11,8),i%2?M(0x8a3a2a,{roughness:.7}):A,-.42+i*.095,.105,.2));                                                         // Treibstofffässer
      if(st>=1){ add(mesh(box(.1,.07,.2),Ye,-.12,.1,.36)); add(mesh(cyl(.04,.04,.14,8),St,-.12,.135,.34,H)); add(mesh(box(.09,.06,.06),A,-.12,.11,.47)); for(const sx of [-1,1]) for(const z of [.3,.44]) add(mesh(cyl(.022,.022,.02,6),Dk,-.12+sx*.055,.07,z)).rotation.z=H; }      // Tankwagen
      if(st>=2){ add(mesh(box(.11,.3,.11),Co,-.4,.2,-.02)); add(mesh(box(.15,.07,.15),Gl,-.4,.385,-.02)); add(mesh(box(.17,.015,.17),mx?PC:A,-.4,.428,-.02)); add(mesh(cyl(.006,.006,.12,4),St,-.4,.49,-.02));                                // Kontrollturm
        for(const z of [-.4,-.13,.13,.4]) for(const x of [-.05,.29]) add(mesh(ball(.016),Lt,x,.068,z)); }                                                                               // Pistenlichter
      if(st>=3){ add(mesh(cyl(.012,.012,.2,5),St,-.42,.15,-.42)); const ds=add(mesh(cyl(.09,.02,.035,12),St,-.42,.28,-.42)); ds.rotation.x=.9; add(mesh(ball(.02),M(0xff5a4a,{emissive:0xff5a4a,emissiveIntensity:1}),-.4,.56,-.02));       // Radar, Warnlicht
        add(mesh(cyl(.007,.007,.3,4),St,.42,.2,-.42)); add(mesh(box(.012,.07,.12),PC,.42,.31,-.36)); }                                                                                    // Flagge in Pfadfarbe
      const pk=BUILD.craft('air',lv).group; pk.position.set(.12,.15,.02); pk.scale.multiplyScalar(Math.max(.82,Math.min(.95,.66/(pk.userData.span||.66)))); g.add(pk); g.userData.parked=pk;
      return {group:g, head:null, muzzleY:.4, mlen:0, mx}; }
    if(type==='heli'){ const st=mx>=5?3:mx>=3?2:mx>=1?1:0, Lt=M(0xfff2b0,{emissive:0xfff2b0,emissiveIntensity:.9}), Gl=M(0x9fd0e8,{roughness:.15,metalness:.5});
      add(mesh(cyl(.45,.47,.05,18),Co,0,.025,0)); { const rg=add(mesh(new THREE.TorusGeometry(.36,.014+st*.004,4,24),st>=2?PC:Ye,0,.054,0)); rg.rotation.x=H; } for(const sx of [-1,1]) add(mesh(box(.035,.006,.26),Wh,sx*.09,.056,0)); add(mesh(box(.18,.006,.035),Wh,0,.056,0));
      for(let i=0;i<4+st*2;i++){ const an=i/(4+st*2)*TAU+.78; add(mesh(ball(.02),M(0xff5a4a,{emissive:0xff5a4a,emissiveIntensity:.9}),Math.sin(an)*.42,.07,Math.cos(an)*.42)); }
      add(mesh(box(.05,.012,.14),mx?PC:A,.43,.056,0));
      if(st>=1){ add(mesh(box(.16,.1,.1),A,-.5,.07,-.2)); add(mesh(cyl(.04,.04,.1,8),M(0x8a3a2a,{roughness:.7}),-.5,.07,-.05)); add(mesh(cyl(.006,.006,.26,5),St,-.36,.16,.36)); { const ws=add(mesh(cone(.03,.11,6),M(0xe07a2e,{roughness:.7}),-.31,.28,.36)); ws.rotation.z=-H; } }      // Kisten, Fass, Windsack
      if(st>=2){ for(const [x,z] of [[.4,-.4],[.4,.4]]){ add(mesh(cyl(.008,.008,.34,5),St,x,.2,z)); const fl=add(mesh(box(.07,.04,.03),Lt,x-.02,.37,z*.96)); fl.rotation.y=z>0?-.8:.8; } add(mesh(cyl(.07,.07,.16,10),Wh,-.46,.1,.14,H)); add(mesh(box(.02,.05,.2),Ye,-.46,.03,.14)); }      // Flutlicht, Tanklager
      if(st>=3){ add(mesh(box(.14,.16,.14),Co,-.42,.13,-.4)); add(mesh(box(.16,.05,.16),Gl,-.42,.235,-.4)); add(mesh(box(.18,.014,.18),PC,-.42,.267,-.4)); add(mesh(cyl(.006,.006,.18,4),St,-.42,.36,-.4)); add(mesh(ball(.018),M(0xff5a4a,{emissive:0xff5a4a,emissiveIntensity:1}),-.42,.45,-.4));
        add(mesh(cyl(.007,.007,.3,4),St,.3,.2,-.5)); add(mesh(box(.012,.07,.12),PC,.3,.31,-.44)); }                                                                                   // Leitstand, Flagge
      const pk=BUILD.craft('heli',lv).group; pk.position.set(0,.2,0); g.add(pk); g.userData.parked=pk;
      return {group:g, head:null, muzzleY:.4, mlen:0, mx}; }
    const hull=new THREE.Group(); g.add(hull); const ha=q=>{ hull.add(q); return q; };
    { const rp=new THREE.Mesh(new THREE.RingGeometry(.3,.52,24),new THREE.MeshBasicMaterial({color:0xdff3ff,transparent:true,opacity:.28,depthWrite:false})); rp.userData.own=true; rp.rotation.x=-H; rp.position.y=.035; rp.scale.set(.8,1.2,1); g.add(rp); }      // Kielwasser
    if(type==='boat'){ const a=lv[0], b=lv[1], c=lv[2], d2=lv[3], st=mx>=5?3:mx>=3?2:mx>=1?1:0, ex=st*.09, wd=.34+st*.035, Mt=M(0x8d968f,{tex:'metal'}), Gl=M(0x9fd0e8,{roughness:.15,metalness:.5}), Rd=M(0xa23a2c,{roughness:.7});      // Rumpf wächst zum Kriegsschiff: Brücke, Schornstein, Mast, zweiter Turm
      ha(mesh(box(wd,.13,.6+ex),C,0,.1,-.04-ex/2)); { const bow=(w,len,y0,y1,k,mat)=>{ const z0=.26, T=[[-w/2,y1,z0],[w/2,y1,z0],[0,y1,z0+len]], B=[[-w/2*k,y0,z0],[w/2*k,y0,z0],[0,y0,z0+len*(.55+.45*k)]], v=[], uv=[], tri=(...p)=>{ for(const q of p){ v.push(q[0],q[1],q[2]); uv.push(q[0]*1.4+.5,q[2]*1.4+q[1]); } };
          tri(T[0],T[1],T[2]); tri(B[0],B[2],B[1]); tri(T[0],T[2],B[2]); tri(T[0],B[2],B[0]); tri(T[1],B[1],B[2]); tri(T[1],B[2],T[2]);
          const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); ge.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); ge.computeVertexNormals(); const q=ha(mesh(ge,mat)); q.receiveShadow=false; return q; };
        const DS=o=>Object.assign({side:THREE.DoubleSide},o); bow(wd,.34+st*.03,.035,.165,.7,M(T.color,DS({tex:'camo'}))); bow(wd+.02,.35+st*.03,.16,.18,1,M(T.accent,DS({roughness:.7}))); bow(wd+.03,.3+st*.03,.045,.075,.86,M(mx?shade(THEME.pathColors[main],.72):T.accent,DS({roughness:.6}))); }      // Bug: läuft spitz zu und zieht zum Kiel ein, Deck und Wasserlinie gehen durch
      ha(mesh(box(wd+.02,.02,.62+ex),A,0,.17,-.04-ex/2)); ha(mesh(box(wd+.03,.03,.64+ex),mx?PC:A,0,.06,-.04-ex/2));
      { const bz=-.2-ex*.45, bh=.14+st*.03; ha(mesh(box(.2+st*.02,bh,.2+st*.03),Mt,0,.18+bh/2,bz)); ha(mesh(box(.21+st*.02,.04,.01),Gl,0,.2+bh*.6,bz+.1+st*.015)); if(st>=2){ ha(mesh(box(.14,.08,.12),Mt,0,.22+bh+.02,bz-.02)); ha(mesh(box(.15,.03,.01),Gl,0,.22+bh+.03,bz+.04)); }
        const mh=.22+st*.07, my=.18+bh+(st>=2?.1:0); ha(mesh(cyl(.008,.008,mh,5),St,0,my+mh/2,bz-.04)); ha(mesh(box(.01,.06,.09),mx?PC:Rd,0,my+mh-.03,bz-.09));
        if(st>=1) ha(mesh(box(.16,.008,.012),St,0,my+mh*.6,bz-.04)); if(st>=2){ const fn=ha(mesh(cyl(.04,.05,.14,8),Dk,0,.3,bz-.17)); fn.rotation.x=-.15; ha(mesh(cyl(.042,.042,.025,8),mx?PC:A,0,.345,bz-.178)); }      // Rah, Schornstein
        if(st>=3){ for(const sx of [-1,1]){ ha(mesh(box(.008,.008,.5+ex),St,sx*(wd/2),.225,-.1-ex/2)); for(let i=0;i<4;i++) ha(mesh(box(.008,.05,.008),St,sx*(wd/2),.2,.12-i*(.5+ex)/3.4)); } { const tr=ha(mesh(new THREE.TorusGeometry(.03,.01,5,10),M(0xe07a2e,{roughness:.7}),wd/2+.006,.14,-.1)); tr.rotation.y=H; } } }      // Reling, Rettungsring
      const head=new THREE.Group(); head.position.set(0,.18,.12); hull.add(head); head.add(mesh(cyl(.1+a*.006,.12+a*.006,.08,10),A,0,.04,0)); head.add(mesh(box(.15+a*.012,.07+a*.004,.14+a*.01),C,0,.09,-.01));
      const rec=new THREE.Group(); head.add(rec); const nb=a>=5?3:a>=3?2:1, len=.3+a*.035; for(let i=0;i<nb;i++) rec.add(mesh(cyl(.02+a*.003,.024+a*.003,len,8),Dk,(i-(nb-1)/2)*.06,.1,.07+len/2,H)); head.userData.recoil=rec;
      if(a>=4){ const z2=-.42-ex; ha(mesh(cyl(.08,.1,.07,10),A,0,.215,z2+.06)); ha(mesh(box(.12,.06,.12),C,0,.27,z2+.07)); for(const sx of [-1,1]) ha(mesh(cyl(.018,.02,.24,7),Dk,sx*.03,.28,z2-.08,H)); }                 // zweiter Turm am Heck
      if(b>=1){ head.add(mesh(box(.1,.06,.07),Ye,0,.09,-.11)); if(b>=3) for(const sx of [-1,1]) for(let i=0;i<(b>=5?2:1);i++){ const z=.0-i*.16; ha(mesh(cyl(.03,.035,.04,7),A,sx*(wd/2-.04),.2,z)); const q=ha(mesh(cyl(.007,.007,.16,5),Dk,sx*(wd/2-.0),.24,z)); q.rotation.z=-sx*1.1; } }      // Ladehilfe, Seitengeschütze
      if(c>=1){ const fz=-.36-ex*.9; ha(mesh(cyl(.035,.045,.05,8),A,.07,.2,fz)); for(let i=0;i<Math.min(2,c);i++){ const q=ha(mesh(cyl(.008,.008,.2,5),Dk,.07+(i-.5)*.03*(c>1?1:0),.29,fz+.03)); q.rotation.x=.6; }
        if(c>=3){ const ds=ha(mesh(cyl(.06,.015,.03,10),St,0,.47+st*.07,-.24-ex*.45)); ds.rotation.x=.8; } if(c>=5) ha(mesh(ball(.05),Wh,-.07,.24,fz)); if(c>=3) for(const sx of [-1,1]){ ha(mesh(cyl(.035,.04,.035,7),A,sx*(wd/2-.045),.2,.07)); for(const k of [-1,1]){ const q=ha(mesh(cyl(.006,.006,.17,5),Dk,sx*(wd/2-.045)+k*.012,.28,.09)); q.rotation.x=.5; } } }                                  // Flak, Feuerleitradar, Radarkuppel
      if(d2>=1){ const n=d2>=5?3:d2>=3?2:1; for(let i=0;i<n;i++){ const mt=ha(mesh(cyl(.03,.036,.15,8),Dk,-.09+(i%2)*.18,.25,-.02-i*.07)); mt.rotation.x=.5; } if(d2>=3) ha(mesh(box(.07,.05,.09),Rd,-.1,.2,.02)); }      // Deckmörser, Granatkisten
      hull.scale.setScalar(1+mx*.035); g.userData.bob=hull;
      return {group:g, head, muzzleY:.3, mlen:.42, mx}; }
    /* U-Boot: der ganze Rumpf dreht sich zum Ziel und taucht zum Schiessen auf */
    { const [a,b,c,d]=lv, st=mx>=5?3:mx>=3?2:mx>=1?1:0, Ls=.62+st*.09, Rd=M(0xa23a2c,{roughness:.6}), Wt=M(0xe8e4d4,{roughness:.7}), sh=.13+st*.035;      // längerer Rumpf, höherer Turm, Raketenluken, Tarnstreifen
      ha(mesh(cyl(.105,.105,Ls,10),C,0,.06,0,H)); for(const z of [-Ls/2,Ls/2]) ha(mesh(ball(.105),C,0,.06,z)).scale.set(1,1,z>0?1.5:1.2); ha(mesh(box(.06,.012,Ls+.08),mx?PC:A,0,.168,0));
      if(st>=3) for(let i=0;i<4;i++){ const bd=ha(mesh(cyl(.108,.108,.05,10),Dk,0,.06,-Ls/2+.08+i*(Ls-.16)/3,H)); }                                                                     // Tarnstreifen
      ha(mesh(box(.09+st*.01,sh,.2+st*.03),A,0,.135+sh/2,-.03)); if(st>=2) ha(mesh(box(.1,.03,.06),M(0x9fd0e8,{roughness:.15,metalness:.5}),0,.11+sh,.07+st*.015)); for(const sx of [-1,1]){ ha(mesh(box(.12,.012,.07),A,sx*.12,.06,-Ls/2+.01)); ha(mesh(box(.1+st*.02,.012,.06),A,sx*(.1+st*.01),.14+sh*.6,-.02)); } ha(mesh(box(.012,.1,.08),A,0,.13,-Ls/2-.02));
      { const ph=.16+c*.03; ha(mesh(cyl(.008,.008,ph,5),St,.02,.135+sh+ph/2,-.05)); ha(mesh(box(.02,.02,.03),St,.02,.135+sh+ph,-.04)); }                                               // Sehrohr
      for(let i=0;i<Math.min(4,1+b);i++){ const an=i*H+.78; ha(mesh(cyl(.022,.022,.03,8),Dk,Math.cos(an)*.045,.06+Math.sin(an)*.045,Ls/2+.14,H)); }                                   // Torpedorohre
      { const n=b>=5?6:b>=3?4:b>=1?2:0; for(let i=0;i<n;i++){ const z=.12+Math.floor(i/2)*.075, x=(i%2?-1:1)*.032; ha(mesh(cyl(.024,.024,.012,8),Dk,x,.166,z)); if(b>=3) ha(mesh(cone(.016,.035,6),Wt,x,.185,z)); } }      // Raketenluken, ab III mit Köpfen
      if(a>=1){ const ml=.2+a*.035, mr=.02+a*.004, rz=-.17-ml/2; const m2=ha(mesh(cyl(mr,mr,ml,7),Rd,0,.19+mr+(a>=3?.03:0),rz,H)); const tp=ha(mesh(cone(mr,.05,7),Wt,0,.19+mr+(a>=3?.03:0),rz+ml/2+.025,H)); if(a>=3){ m2.rotation.x=H-.22; tp.rotation.x=H-.22; tp.position.y+=ml*.11+.008; m2.position.y+=.0; ha(mesh(box(.05,.03,ml*.8),St,0,.18,rz)); } }      // Flugkörper auf dem Achterdeck, ab III auf Startrampe
      if(c>=2){ ha(mesh(cyl(.03,.03,.02,8),St,-.02,.16+sh,-.01)); if(c>=3){ ha(mesh(cyl(.006,.006,.14,4),St,-.025,.2+sh,-.08)); ha(mesh(box(.1,.02,.012),St,-.025,.27+sh,-.08)); ha(mesh(ball(.05),Dk,0,.02,Ls/2+.1)); } if(c>=5) for(const sx of [-1,1]) ha(mesh(cyl(.004,.004,.2,4),St,sx*.03,.23+sh,.02)); }      // Sonar, Radarmast, Bugsonar, Antennen
      if(d>=1){ const n=d>=3?2:1; for(let i=0;i<n;i++){ ha(mesh(cyl(.03,.03,.1,8),M(0xe07a2e,{roughness:.6}),(i-(n-1)/2)*.07,.185,-Ls/2+.12,H)); ha(mesh(cyl(.031,.031,.02,8),Ye,(i-(n-1)/2)*.07,.185,-Ls/2+.12,H)); } if(d>=5) ha(mesh(ball(.022),M(0xffb347,{emissive:0xff8a2a,emissiveIntensity:1.1}),0,.2,-Ls/2+.2)); }      // Brandsatz-Behälter
      hull.scale.setScalar(1+mx*.035); g.userData.dive=hull;
      return {group:g, head:hull, muzzleY:.08, mlen:.5, mx}; }
  },
  tower(type, lv, opt){
    const T = THEME.towers[type], g = new THREE.Group();
    if(type==='wall'){                                                                         /* Schutzwall: verbindet sich mit Nachbarmauern (link: Bit 0 Nord, 1 Ost, 2 Süd, 3 West) */
      const lk=(opt&&opt.link)|0, CO=M(T.color,{tex:'concrete'}), CD=M(shade(T.color,.78),{tex:'concrete'}), BG=M(0xb9a878,{roughness:1}), BG2=M(0xa39267,{roughness:1}), ST=M(0x55585a,{metalness:.7,roughness:.4}), WA=M(T.accent,{emissive:T.accent,emissiveIntensity:.25});
      const n=(lk&1)+(lk>>1&1)+(lk>>2&1)+(lk>>3&1), Hh=.4, Th=.3;
      const seg=(rot,len,off)=>{ const s=new THREE.Group(); s.rotation.y=rot; g.add(s); const z=off+len/2;                         // ein Wallstück entlang +z
        s.add(mesh(box(Th+.1,.07,len),CD,0,.035,z)); s.add(mesh(box(Th,Hh,len),CO,0,.07+Hh/2,z)); s.add(mesh(box(Th+.012,.045,len),WA,0,.15,z));
        const nb=Math.max(2,Math.round(len/.17)); for(let i=0;i<nb;i++){ const b=mesh(ball(.085),i%2?BG:BG2,0,.07+Hh+.035,off+(i+.5)*len/nb); b.scale.set(1.5,.62,1.05); s.add(b); }
        if(HI){ const nw=Math.max(2,Math.round(len/.12)); for(let i=0;i<nw;i++){ const w=mesh(new THREE.TorusGeometry(.07,.008,4,10),ST,0,.07+Hh+.13,off+(i+.5)*len/nw); w.rotation.y=.5; s.add(w); } }
        else s.add(mesh(box(.02,.02,len),ST,0,.07+Hh+.12,z)); };
      const post=(x,z,big)=>{ const w=big?.4:.34; g.add(mesh(box(w+.08,.08,w+.08),CD,x,.04,z)); g.add(mesh(box(w,Hh+.16,w),CO,x,.08+(Hh+.16)/2,z)); g.add(mesh(box(w+.05,.05,w+.05),CD,x,.1+Hh+.16,z)); g.add(mesh(box(w+.014,.05,w+.014),WA,x,.2,z)); };
      if(!n){ seg(H,.56,-.28); post(-.3,0); post(.3,0); }                                                                           // allein: kurzer Riegel mit zwei Pfosten
      else { const rots=[Math.PI,H,0,-H]; for(let i=0;i<4;i++) if(lk>>i&1) seg(rots[i],.5,0);
        const straight=lk===5||lk===10; if(!straight) post(0,0,n>=3); else if(HI) g.add(mesh(box(Th+.06,Hh+.05,.1),CD,0,.07+(Hh+.05)/2,0)); }
      return {group:g, head:null, muzzleY:.5, mlen:0, mx:0};
    }
    if(type==='wire') return {group:BUILD.wire(), head:null, muzzleY:.3, mlen:0, mx:0};
    if(type==='air'||type==='heli'||type==='boat'||type==='sub') return BUILD.special(type,lv||[0,0,0,0]);
    lv = lv||[0,0,0,0];
    const [a,b,c,d] = lv, mx = Math.max(a,b,c,d), nP = lv.filter(x=>x>0).length;
    const PC = THEME.pathColors, PP = i => new THREE.Color(PC[i]).lerp(new THREE.Color(0x3b3e31),.42).getHex(), GM = i => M(PP(i),{roughness:.7,metalness:.25,tex:'metal'});      // Pfadfarbe als matter Anstrich, nichts leuchtet
    const fused = !lv.sub && lv.filter(x=>x>=3).length>=2;                             // zwei Hauptpfade gibt es nur in einer Fusion
    const C = M(T.color,{tex:'camo'}), A = M(T.accent,{tex:'metal',metalness:.35}), S = M(THEME.steel,{metalness:.5,roughness:.35,tex:'metal'}), SAND = M(THEME.sand,{roughness:1,tex:'fabric'}), WOOD = M(THEME.crate,{roughness:.9,tex:'wood'});
    const Ga = GM(0), Gb = GM(1), Gc = GM(2), Gd = GM(3);
    const C2 = M(shade(T.color,.78),{tex:'camo'}), FR = M(THEME.frame,{roughness:.95,tex:'concrete'});
    const bh = .26+mx*.06+Math.max(0,nP-1)*.04+(type==='sniper'?.24:0), br = .36+mx*.012+(fused?.13:0);
    if(type==='sniper'){                                                      // Hochstand auf vier Beinen
      for(const sx of [-1,1]) for(const sz of [-1,1]){ const lg=mesh(box(.055,bh+.03,.055),A,sx*(br-.07),bh/2,sz*(br-.07)); lg.rotation.z=-sx*.1; lg.rotation.x=sz*.1; g.add(lg); }
      if(HI) for(const sz of [-1,1]) for(const k of [-1,1]){ const cb=mesh(box(br*2-.12,.028,.028),S,0,bh*.5,sz*(br-.07)); cb.rotation.z=k*.55; g.add(cb); }
      g.add(mesh(box(br*2+.08,.05,br*2+.08),M(THEME.crate,{roughness:.9,tex:'wood'}),0,bh-.025,0));
      if(HI) for(let i=0;i<4;i++) g.add(mesh(box(.14,.02,.03),S,br-.02,.08+i*bh*.22,0));
    } else g.add(mesh(cyl(br,br+.06,bh),A,0,bh/2,0));
    g.add(mesh(cyl(br+.1,br+.13,.03,8),FR,0,.015,0));                         // Betonplatte
    if(HI && type!=='sniper'){ for(let i=0;i<8;i++){ const an=i/8*TAU; g.add(mesh(cyl(.018,.018,.03,6),S,Math.sin(an)*(br-.035),bh+.008,Math.cos(an)*(br-.035))); }
      g.add(mesh(box(.15,bh*.55,.03),S,0,bh*.38,-(br+.035))); g.add(mesh(box(.05,.05,.02),M(THEME.gold),.04,bh*.38,-(br+.05))); }
    if(!mx && type!=='mortar') for(let i=0;i<7;i++){ const an=i/7*TAU+.2, sb=mesh(box(.2,.1,.13),M(THEME.sand,{roughness:1,tex:'fabric'}),Math.sin(an)*.41,.05+(i%2)*.0,Math.cos(an)*.41); sb.rotation.y=an; g.add(sb); }   // Sandsäcke
    lv.forEach((t,i)=>{ if(!t) return;                                  // Stufe je Pfad: aufgemalte Streifen am Sockel, wie Rangabzeichen
      for(let k=0;k<t;k++){ const an=i*H+(k-(t-1)/2)*.2+H/2, rr=type==='sniper'?br+.02:br+(bh*.5-bh*.62*.5)*.0+.032, p=mesh(box(.05,.1,.012),GM(i),Math.sin(an)*rr,bh*.6,Math.cos(an)*rr); p.rotation.y=an; p.castShadow=false; g.add(p); } });
    if(type!=='sniper'){
      if(mx>=3) g.add(mesh(cyl(br+.03,br+.03,.05,12),S,0,bh-.03,0));                                                                   // Stahlkranz
      if(mx>=4) for(let i=0;i<8;i++){ const an=i/8*TAU+TAU/16, p=mesh(box(.2,bh*.5,.03),A,Math.sin(an)*(br+.075),bh*.27,Math.cos(an)*(br+.075)); p.rotation.y=an; p.rotation.x=0; g.add(p); }   // Panzerschürzen
      if(mx>=5){ g.add(mesh(cyl(br+.115,br+.125,.025,16),M(THEME.gold,{metalness:.6,roughness:.35}),0,.045,0)); for(let i=0;i<4;i++){ const an=i*H+H/2; g.add(mesh(box(.09,.13,.09),S,Math.sin(an)*(br+.13),.065,Math.cos(an)*(br+.13))); } }   // Messingband, Eckklötze
      if(fused){ g.add(mesh(cyl(br+.2,br+.24,.07,8),FR,0,.035,0)); for(let i=0;i<4;i++){ const an=i*H+H/2, lg=mesh(box(.1,.06,.34),A,Math.sin(an)*(br+.26),.05,Math.cos(an)*(br+.26)); lg.rotation.y=an; g.add(lg); g.add(mesh(cyl(.07,.085,.04,8),S,Math.sin(an)*(br+.42),.02,Math.cos(an)*(br+.42))); }   // breite Plattform mit Stützen
        for(let i=0;i<2;i++){ const an=H*.5+i*Math.PI+.5, cr=mesh(box(.17,.13,.13),WOOD,Math.sin(an)*(br+.19),.135,Math.cos(an)*(br+.19)); cr.rotation.y=an; g.add(cr); } }                                                                // Munitionskisten
    }
    if(fused){                                                                // Fusion: die Waffen der Hauptpfade stehen als Zwilling oder Drilling auf einem gemeinsamen Drehkranz
      const mains=[0,1,2,3].filter(i=>lv[i]>=3), k=mains.length>2?.6:.74, fh=new THREE.Group(), ud=fh.userData; fh.position.y=bh; g.add(fh); ud.spins=[]; ud.spinZs=[]; ud.recoils=[];
      const has=i=>lv[i]>=3, tri=mains.length>=3, fa=q=>{ fh.add(q); return q; }, rc=new THREE.Group(), DKm=M(0x1c1f1a,{roughness:.9}), DM=M(0x2a2a27,{tex:'metal',roughness:.9}), BK=M(0x050505,{roughness:1}), fOffs=[];
      /* Fusionsformen: je Waffe EINE neue grosse Waffe. Die verschmolzenen Hauptpfade sind eingebaute Teile davon, eine Dreifach-Fusion ist nochmals wuchtiger */
      const FUS = {
        mg(){      // gepanzerter Wachturm mit Vierlingslafette
          const R=.3, y0=.2, bl=.5+(has(2)?.06:0), r2=has(1)?.027:.02;
          fa(mesh(cyl(R,R+.05,.2,10),C,0,.17,0)); fa(mesh(cyl(R-.04,R,.05,10),C2,0,.295,0)); { const bl2=fa(mesh(box(.38,.2,.1),C2,0,.2,R-.03)); bl2.rotation.x=-.16; } fa(mesh(box(.09,.025,.11),DKm,-.11,.285,R-.012));
          for(const sx of [-1,1]) fa(mesh(box(.05,.15,.32),A,sx*(R+.005),.17,-.02)); if(HI) for(let i=0;i<8;i++){ const an=i/8*TAU; fa(mesh(cyl(.014,.014,.02,6),S,Math.sin(an)*(R-.07),.325,Math.cos(an)*(R-.07))); }
          fh.add(rc); rc.add(mesh(box(.22,.2,.16),A,0,y0+.045,R+.05));
          for(let i=0;i<4;i++){ const x=(i%2?1:-1)*.058, y=y0+(i>1?.09:0), z=R+.1; rc.add(mesh(cyl(r2,r2,bl,8),DKm,x,y,z+bl/2,H)); rc.add(mesh(cyl(r2+.013,r2+.013,bl*.52,8),S,x,y,z+bl*.3,H)); rc.add(mesh(cyl(r2+.008,r2+.016,.05,8),has(1)?Gb:DM,x,y,z+bl,H)); fOffs.push({x,y:bh+y,l:z+bl+.03}); }
          if(has(0)){ for(const sx of [-1,1]){ const dr=fa(mesh(cyl(.115,.115,.09,14),Ga,sx*(R+.1),.21,-.02)); dr.rotation.z=H; fa(mesh(cyl(.04,.04,.1,8),S,sx*(R+.1),.21,-.02)).rotation.z=H; const bt=fa(mesh(box(.14,.025,.05),M(0xc9a23c,{metalness:.5,roughness:.4}),sx*(R-.04),.3,.16)); bt.rotation.z=-sx*.5; } fa(mesh(box(.32,.12,.13),Ga,0,.17,-R-.05)); }      // Dauerfeuer: Gurttrommeln beidseits, Munitionskasten am Heck
          if(has(1)) for(const sx of [-1,1]){ const wg=fa(mesh(box(.22,.26,.03),Gb,sx*.29,.23,R+.03)); wg.rotation.y=-sx*.5; }                                                              // Hartkern: Panzerflügel vorn, dicke Läufe
          if(has(2)){ fa(mesh(cyl(.012,.012,.1,6),S,.13,.37,.04)); fa(mesh(cyl(.075,.055,.1,12),S,.13,.46,.06,H)); fa(mesh(cyl(.068,.068,.012,12),M(0xfff2b0,{emissive:0xfff2b0,emissiveIntensity:.9}),.13,.46,.115,H)); fa(mesh(box(.5,.04,.05),Gc,0,.36,-.1)); for(const sx of [-1,1]) fa(mesh(cyl(.03,.03,.07,8),DKm,sx*.25,.36,-.08,H)); fa(mesh(cyl(.006,.006,.3,4),S,-.2,.47,-.18)); }      // Leuchtspur: Scheinwerfer, Entfernungsmesser, Antenne
          if(has(3)) for(const sx of [-1,1]){ const sp=new THREE.Group(); sp.position.set(sx*(R+.14),.13,.1); sp.rotation.y=sx*.55; sp.add(mesh(box(.13,.11,.17),Gd)); for(const k of [-1,1]){ sp.add(mesh(cyl(.014,.014,.3,6),DKm,k*.03,.01,.22,H)); sp.add(mesh(cyl(.022,.022,.12,6),S,k*.03,.01,.16,H)); } fh.add(sp); }      // Sperrfeuer: Zwillings-MG in Seitenerkern
          if(tri){ fa(mesh(cyl(.13,.16,.1,8),C2,-.02,.37,-.1)); fa(mesh(cyl(.1,.1,.015,8),S,-.02,.425,-.1)); fa(mesh(box(.05,.03,.02),DKm,-.02,.38,.04)); }                                    // Dreifach: Kommandantenkuppel
          return [bh+y0+.045, R+.13+bl, .62];
        },
        gun(){     // Bunkerturm: schwerer Geschützturm auf Kasematte, wie ein eingegrabener Panzer
          const heavy=has(0), twin=has(1), r=heavy?.085:.06, len=(heavy?.8:.64)+(has(2)?.08:0), tw=.5, tl=.56, ty=.2, n=twin?2:1, gap=r*2+.07, zf=tl/2+.1;
          { const ks=fa(mesh(cyl(.44,.5,.12,8),C,0,.13,0)); ks.rotation.y=Math.PI/8; }
          fa(mesh(box(tw,.2,tl),C,0,ty+.1,-.02)); { const fr=fa(mesh(box(tw,.21,.16),C2,0,ty+.085,tl/2+.01)); fr.rotation.x=.55; } fa(mesh(box(tw*.82,.05,tl*.72),C2,0,ty+.225,-.06));
          fa(mesh(cyl(.09,.105,.07,10),A,-.12,ty+.285,-.12)); fa(mesh(cyl(.075,.075,.015,10),S,-.12,ty+.325,-.12)); fa(mesh(box(tw+.04,.11,.16),twin?Gb:A,0,ty+.1,-tl/2-.09));
          if(HI){ for(const sx of [-1,1]) for(let i=0;i<3;i++) fa(mesh(cyl(.02,.02,.07,6),DKm,sx*(tw/2-.03-i*.045),ty+.21,tl/2+.07)).rotation.x=.9; fa(mesh(cyl(.012,.012,.2,6),DKm,.14,ty+.28,.1,H)); fa(mesh(box(.05,.05,.07),A,.14,ty+.275,-.0)); }      // Nebelwerfer, Dach-MG
          fh.add(rc); rc.add(mesh(box(.2+(n-1)*gap,.19,.13),A,0,ty+.1,zf-.03));
          for(let i=0;i<n;i++){ const x=(i-(n-1)/2)*gap, y=ty+.1; rc.add(mesh(cyl(r*.9,r,len,12),A,x,y,zf+len/2,H)); rc.add(mesh(cyl(r*1.32,r*1.36,len*.3,12),C2,x,y,zf+len*.17,H)); rc.add(mesh(cyl(r*1.4,r*1.4,.11,12),S,x,y,zf+len*.6,H));
            for(const z of [len-.03,len-.12]) rc.add(mesh(cyl(r+.035,r+.035,.045,12),heavy?Ga:DM,x,y,zf+z,H)); rc.add(mesh(box(r*2+.1,.035,.05),DM,x,y,zf+len-.075)); rc.add(mesh(cyl(r*.68,r*.68,.006,10),BK,x,y,zf+len-.004,H)); fOffs.push({x,y:bh+y,l:zf+len+.03}); }
          if(has(2)){ fa(mesh(box(tw+.28,.05,.06),Gc,0,ty+.2,.12)); for(const sx of [-1,1]){ fa(mesh(box(.07,.08,.09),Gc,sx*(tw/2+.14),ty+.2,.12)); fa(mesh(cyl(.026,.026,.01,8),M(0x9fd0e8,{roughness:.15,metalness:.5}),sx*(tw/2+.14),ty+.2,.168,H)); }
            const sp=new THREE.Group(); sp.position.set(.13,ty+.33,-.16); sp.add(mesh(cyl(.01,.01,.08,5),S,0,-.03,0)); sp.add(mesh(box(.22,.07,.02),Gc,0,.04,0)); fh.add(sp); ud.spins.push(sp); }      // Fernrohr: Entfernungsmesser quer über den Turm, Drehradar
          if(has(3)) for(const sx of [-1,1]){ const pd=new THREE.Group(); pd.position.set(sx*(tw/2+.08),ty+.15,-.02); pd.rotation.x=-.55; pd.add(mesh(box(.13,.14,.24),Gd)); for(let k=0;k<4;k++) pd.add(mesh(cyl(.024,.024,.006,8),BK,(k%2?.03:-.03),(k>1?.035:-.035),.122,H)); fh.add(pd); }      // Sprengkopf: Granatwerfer-Kästen an den Turmseiten
          if(tri){ for(const sx of [-1,1]) for(let i=0;i<3;i++) fa(mesh(box(.035,.1,.13),A,sx*(tw/2+.02),ty+.07,-.2+i*.15+(has(3)?.0:0))).visible=!has(3); for(let i=0;i<4;i++) fa(mesh(box(.1,.035,.1),A,-.16+i*.107,ty+.262,.14)); fa(mesh(cyl(.005,.005,.36,4),S,.2,ty+.4,-.24)); }      // Dreifach: Zusatzpanzerung, Antenne
          return [bh+ty+.1, zf+len+.03, .62];
        },
        mortar(){  // Mehrrohr-Batterie auf Drehlafette mit Ladekran
          const ang=1.02, big=has(0), R=big?.11:.07, L=big?.62:.5, ey=.16, ez=-.06, el=new THREE.Group(); el.position.set(0,ey,ez); el.rotation.x=-ang; fh.add(el); el.add(rc);
          const tube=(x,y,r,len,ring)=>{ rc.add(mesh(cyl(r*.92,r*1.05,len,12),A,x,y,len/2,H)); rc.add(mesh(ball(r*1.2),S,x,y,-.01)); for(const u of [.4,.72]) rc.add(mesh(cyl(r+.01,r+.01,.024,12),ring||M(0x565a52,{tex:'metal',roughness:.7}),x,y,len*u,H)); rc.add(mesh(cyl(r*.92+.016,r*.92+.006,.04,12),DM,x,y,len-.01,H)); rc.add(mesh(cyl(r*.7,r*.7,.006,10),BK,x,y,len+.011,H)); fOffs.push({x,y:bh+ey+Math.sin(ang)*len,l:ez+Math.cos(ang)*len}); };
          fa(mesh(cyl(.3,.35,.06,12),A,0,.1,0)); for(const sx of [-1,1]){ const wg=fa(mesh(box(.05,.26,.34),C,sx*(R+.16),.25,-.02)); wg.rotation.x=.2; fa(mesh(cyl(.05,.05,.06,8),S,sx*(R+.16),ey+.02,ez)).rotation.z=H; } fa(mesh(cyl(.03,.03,R*2+.34,8),S,0,ey+.02,ez)).rotation.z=H; fa(mesh(box(.3,.04,.14),S,0,.09,-.36));      // Drehteller, Wiegenwangen, Schildzapfen, Sporn
          tube(0,0,R,L,big?Ga:null);
          if(has(1)){ const n=big?3:4; for(let i=0;i<n;i++){ const an=i/n*TAU+(big?H:TAU/8); tube(Math.cos(an)*(R+.075),Math.sin(an)*(R+.075),.042,L*.86,Gb); } rc.add(mesh(new THREE.TorusGeometry(R+.075,.022,6,18),Gb,0,0,L*.3)); rc.add(mesh(new THREE.TorusGeometry(R+.075,.016,6,18),S,0,0,L*.62)); }      // Schnelllader: Rohrkranz um das Hauptrohr
          if(has(2)){ const px=-(R+.25+(has(1)?.06:0)); rc.add(mesh(box(.18,.15,.3),Gc,px,0,.2)); for(let k=0;k<6;k++) rc.add(mesh(cyl(.026,.026,.006,8),BK,px+(k%3-1)*.055,(k>2?.035:-.035),.352,H)); rc.add(mesh(box(.05,.04,.1),S,px+.11,0,.12)); fOffs.push({x:px,y:bh+ey+Math.sin(ang)*.35,l:ez+Math.cos(ang)*.35}); }      // Streubombe: Sechserpack seitlich an der Wiege
          if(has(3)){ const px=R+.22+(has(1)?.06:0); for(const k of [-1,1]){ rc.add(mesh(cyl(.028,.032,L*1.12,8),A,px,k*.04,L*.56,H)); rc.add(mesh(cyl(.04,.04,.03,8),Gd,px,k*.04,L*1.1,H)); rc.add(mesh(cyl(.04,.04,.03,8),Gd,px,k*.04,L*.5,H)); } fOffs.push({x:px,y:bh+ey+Math.sin(ang)*L*1.12,l:ez+Math.cos(ang)*L*1.12});
            fa(mesh(cyl(.012,.012,.3,5),S,.34,.24,.24)); const sp=new THREE.Group(); sp.position.set(.34,.41,.24); const ds=mesh(new THREE.ConeGeometry(.1,.06,10,1,true),M(PP(3),{roughness:.6,metalness:.3,side:THREE.DoubleSide})); ds.rotation.x=-2.2; sp.add(ds); fh.add(sp); ud.spins.push(sp); }      // Luftabwehr: zwei lange Steilrohre und Suchradar
          { fa(mesh(cyl(.022,.022,.52,6),S,-.34,.33,-.3)); const jb=fa(mesh(box(.03,.03,.34),S,-.25,.58,-.18)); jb.rotation.y=.65; fa(mesh(cyl(.004,.004,.16,4),DKm,-.16,.5,-.06)); fa(mesh(cyl(.035,.03,.1,8),M(0x55624a,{roughness:.7}),-.16,.38,-.06)); fa(mesh(cone(.035,.05,8),S,-.16,.455,-.06)); }      // Ladekran mit Granate am Haken
          if(tri){ for(const sx of [-1,1]){ const sh=fa(mesh(box(.22,.22,.03),C2,sx*.22,.2,.3)); sh.rotation.y=-sx*.35; sh.rotation.x=-.2; } for(let i=0;i<4;i++){ fa(mesh(cyl(.03,.03,.11,8),M(0x55624a,{roughness:.7}),.12+i*.07,.13,-.36)); fa(mesh(cone(.03,.045,8),S,.12+i*.07,.207,-.36)); } }      // Dreifach: Schutzschilde, Granatenreihe
          return [bh+ey+Math.sin(ang)*L, ez+Math.cos(ang)*L, .9];
        },
        rapid(){   // Drehkanonen-Turm: grosse Gatling mit Kühlmantel und Munitionstrommel
          const two=has(0), hv=has(1), y0=.27, z0=.22, len=hv?.62:.5, r=hv?.02:.015, n=hv?5:6, R=two?.062:.08;
          fa(mesh(cyl(.3,.36,.12,8),C,0,.13,0)); fa(mesh(box(.42,.2,.4),C,0,.27,-.06)); { const fr=fa(mesh(box(.42,.2,.12),C2,0,.26,.17)); fr.rotation.x=.45; } fa(mesh(box(.34,.04,.3),C2,0,.385,-.08));
          { const dr=fa(mesh(cyl(.16,.16,.2,16),A,0,.28,-.33)); dr.rotation.z=H; fa(mesh(cyl(.06,.06,.22,10),S,0,.28,-.33)).rotation.z=H; const bt=fa(mesh(box(.07,.03,.2),M(0xc9a23c,{metalness:.5,roughness:.4}),.12,.39,-.2)); bt.rotation.x=.3; }      // Munitionstrommel mit Gurt
          fh.add(rc); const gat=(x,y)=>{ rc.add(mesh(box(.14,.14,.14),A,x,y,z0-.02)); const sp=new THREE.Group(); sp.position.set(x,y,z0); for(let i=0;i<n;i++){ const an=i/n*TAU; sp.add(mesh(cyl(r,r,len,6),DKm,Math.cos(an)*R*.62,Math.sin(an)*R*.62,len/2+.04,H)); }
            for(const u of [.12,.5,.92]) sp.add(mesh(cyl(R,R,.035,12),u>.9?(hv?Gb:DM):S,0,0,len*u+.04,H)); sp.add(mesh(cyl(R*.5,R*.5,len*.9,8),S,0,0,len*.45+.04,H)); rc.add(sp); ud.spinZs.push(sp); rc.add(mesh(cyl(R+.03,R+.03,.14,12),C2,x,y,z0+.1,H)); fOffs.push({x,y:bh+y,l:z0+len+.08}); };
          if(two){ gat(-.095,y0); gat(.095,y0); } else gat(0,y0);                                                                                                           // Minigun: Zwillings-Drehkanone
          if(hv){ const mt=fa(mesh(box(.5,.26,.04),Gb,0,.28,.25)); mt.rotation.x=-.12; fa(mesh(box(.1,.03,.05),DKm,-.14,.36,.262)); }                                           // Panzerbrecher: Panzerblende, lange schwere Läufe
          if(has(2)){ for(const sx of [-1,1]){ fa(mesh(cyl(.06,.06,.24,10),Gc,sx*.27,.24,-.1)); fa(mesh(ball(.06),Gc,sx*.27,.36,-.1)); fa(mesh(cyl(.062,.062,.03,10),M(0xd9b23a,{roughness:.6}),sx*.27,.26,-.1)); } rc.add(mesh(new THREE.TorusGeometry((two?.16:.1),.014,6,16),M(0xff8a2a,{emissive:0xff5a1e,emissiveIntensity:1}),0,y0,z0+len+.02)); }      // Brandsatz: Brandmittel-Tanks, Glutring an der Mündung
          if(has(3)) for(const sx of [-1,1]){ const sg=new THREE.Group(); sg.position.set(sx*.33,.3,.08); sg.rotation.y=sx*.5; sg.add(mesh(box(.1,.1,.14),Gd)); const sp=new THREE.Group(); sp.position.z=.07; for(let i=0;i<4;i++){ const an=i*H; sp.add(mesh(cyl(.01,.01,.28,5),DKm,Math.cos(an)*.022,Math.sin(an)*.022,.14,H)); } sp.add(mesh(cyl(.035,.035,.03,8),S,0,0,.25,H)); sg.add(sp); ud.spinZs.push(sp); fh.add(sg); }      // Mehrfachziel: kleine Drehkanonen an Auslegern
          if(tri){ fa(mesh(cyl(.07,.085,.07,8),C2,-.1,.44,-.08)); fa(mesh(box(.12,.05,.07),A,.1,.43,-.02)); fa(mesh(cyl(.005,.005,.3,4),S,.16,.56,-.18)); }
          return [bh+y0, z0+len+.08, .66];
        },
        flame(){   // Flammpanzer-Aufbau: Tankbatterie im Heck, schwere Düse vorn
          const RT=M(0xb8322a,{tex:'metal',metalness:.4}), y0=.26, len=has(1)?.62:.46, r=.045;
          fa(mesh(cyl(.32,.38,.12,8),C,0,.13,0)); fa(mesh(box(.4,.18,.34),C,0,.27,.02)); { const fr=fa(mesh(box(.4,.19,.12),C2,0,.26,.22)); fr.rotation.x=.5; } fa(mesh(box(.08,.025,.02),DKm,-.11,.33,.27));
          for(const z of [-.36,-.2]){ const tk=fa(mesh(cyl(.085,.085,.46,12),RT,0,.2,z)); tk.rotation.z=H; for(const sx of [-1,1]) fa(mesh(ball(.085),RT,sx*.23,.2,z)); } { const tk=fa(mesh(cyl(.075,.075,.4,12),RT,0,.35,-.28)); tk.rotation.z=H; for(const sx of [-1,1]) fa(mesh(ball(.075),RT,sx*.2,.35,-.28)); }      // drei liegende Tanks
          fa(mesh(new THREE.TorusGeometry(.12,.014,6,12,Math.PI),A,.1,.32,-.08)).rotation.y=H;
          fh.add(rc); rc.add(mesh(box(.16,.14,.14),A,0,y0,.26)); rc.add(mesh(cyl(r,r*1.1,len,10),A,0,y0,.3+len/2,H)); rc.add(mesh(cyl(r+.025,r+.01,.08,10),DM,0,y0,.3+len,H)); { const pf=mesh(cone(.028,.09,6),M(0xffa030,{emissive:0xff7a2e,emissiveIntensity:1}),0,y0,.3+len+.09); pf.rotation.x=H; rc.add(pf); } fOffs.push({x:0,y:bh+y0,l:.3+len+.06});
          if(has(0)){ rc.add(mesh(cyl(r+.03,r+.03,len*.45,12),M(0xff8a2a,{emissive:0xff5a1e,emissiveIntensity:1.1}),0,y0,.3+len*.62,H)); for(let i=0;i<4;i++) rc.add(mesh(new THREE.TorusGeometry(r+.04,.012,6,14),Ga,0,y0,.34+i*len*.2)); const wf=mesh(cone(.045,.15,8),M(0xfff1c2,{emissive:0xffd070,emissiveIntensity:1}),0,y0,.3+len+.13); wf.rotation.x=H; rc.add(wf); }      // Hitze: glühender Düsenmantel, Weissglut
          if(has(1)){ fa(mesh(cyl(.07,.07,.24,12),Gb,0,.42,.0,H)); fa(mesh(cyl(.035,.035,.016,10),M(0xe8e8e0),0,.5,.04)); for(const sx of [-1,1]) fa(mesh(ball(.07),Gb,sx*.25,.3,.02)); }      // Druck: Pumpe mit Manometer, Druckkugeln, lange Lanze
          if(has(2)) for(const sx of [-1,1]){ fa(mesh(cyl(.085,.085,.2,10),Gc,sx*.36,.18,-.02)); fa(mesh(cyl(.087,.087,.03,10),M(0xd9b23a,{roughness:.6}),sx*.36,.2,-.02)); fa(mesh(cyl(.014,.014,.2,5),DKm,sx*.28,.24,.1,H)); }      // Napalm: Gel-Fässer mit Schläuchen
          if(has(3)){ for(const sx of [-1,1]){ const sg=new THREE.Group(); sg.position.set(sx*.07,y0,.3+len*.55); sg.rotation.y=sx*.42; sg.add(mesh(cyl(.026,.03,len*.5,8),Gd,0,0,len*.25,H)); sg.add(mesh(cyl(.04,.03,.05,8),DM,0,0,len*.5,H)); rc.add(sg); } rc.add(mesh(box(.3,.035,.08),Gd,0,y0,.3+len+.02)); }      // Feuerwand: Seitendüsen und Fächerkopf
          if(tri){ for(const sx of [-1,1]) fa(mesh(box(.04,.14,.5),A,sx*.33,.16,-.08)); fa(mesh(cyl(.06,.07,.06,8),C2,.1,.39,.06)); }
          return [bh+y0, .3+len+.06, .66];
        },
        frost(){   // Sendestation: Geräteschutzbau mit grosser Richtantenne, Antennenfeldern und Mast
          const CE=M(T.color,{emissive:T.color,emissiveIntensity:.8,roughness:.3}), OLV=M(0x4d5a47,{tex:'metal',roughness:.7}), Cu=M(0xb87333,{metalness:.7,roughness:.35}), Wt=M(0xe8e4d4,{roughness:.6}), Rdl=M(0xff5a4a,{emissive:0xff5a4a,emissiveIntensity:1}), ay=.52, L=.7, z0=.06;
          fa(mesh(box(.5,.26,.36),OLV,0,.2,-.16)); fa(mesh(box(.53,.03,.39),DKm,0,.345,-.16)); for(const sx of [-1,1]) for(let i=0;i<4;i++) fa(mesh(box(.006,.02,.28),DKm,sx*.252,.13+i*.045,-.16)); for(let i=0;i<4;i++) fa(mesh(ball(.014),i?CE:Rdl,.15-i*.06,.29,.022)); fa(mesh(box(.16,.08,.006),M(0x0d1418,{roughness:.3}),-.12,.18,.022));
          fa(mesh(box(.08,ay-.1,.08),S,0,(ay-.1)/2+.07,.08)); fa(mesh(box(.13,.07,.12),DKm,0,ay,.08)); fh.add(rc);
          const yagi=(y,len,w0,x)=>{ rc.add(mesh(box(.026,.026,len),S,x||0,y,z0+len/2)); for(let i=0;i<7;i++){ const u=i/6, w=w0-w0*.6*u, z=z0+.05+u*(len-.07); rc.add(mesh(box(w,.014,.014),i===1?CE:S,x||0,y,z)); rc.add(mesh(box(.014,w*.8,.014),S,x||0,y,z+.014)); } rc.add(mesh(ball(.034),CE,x||0,y,z0+len+.01)); };
          yagi(ay,L,.46); fOffs.push({x:0,y:bh+ay,l:z0+L});
          if(has(0)){ const rf=mesh(new THREE.ConeGeometry(.26,.1,seg(16),1,true),M(0x8a8f88,{metalness:.5,roughness:.45,side:THREE.DoubleSide,tex:'metal'}),0,ay,z0+.04); rf.rotation.x=-H; rc.add(rf); for(const sx of [-1,1]){ const pn=new THREE.Group(); pn.position.set(sx*.36,ay+.02,z0+.12); pn.rotation.y=sx*.4; pn.add(mesh(box(.2,.28,.02),DKm)); for(let i=0;i<12;i++) pn.add(mesh(box(.03,.04,.008),CE,(i%3-1)*.055,(Math.floor(i/3)-1.5)*.062,.012)); rc.add(pn); } }      // Dauerstörung: grosser Reflektor und zwei Antennenfelder
          if(has(1)){ for(const sx of [-1,1]){ for(let i=0;i<5;i++){ fa(mesh(cyl(.055-i*.004,.055-i*.004,.016,10),Wt,sx*.17,.375+i*.034,-.26)); fa(mesh(cyl(.022,.022,.034,6),DKm,sx*.17,.392+i*.034,-.26)); } fa(mesh(ball(.05),M(0xbfe6ff,{emissive:0x7fc4ff,emissiveIntensity:1}),sx*.17,.57,-.26)); const hn=mesh(cyl(.008,.008,.2,5),Cu,sx*.045,ay+.09,z0+L+.02); hn.rotation.z=-sx*.42; rc.add(hn); } rc.add(mesh(ball(.024),M(0xffffff,{emissive:0xbfe6ff,emissiveIntensity:1.4}),0,ay+.04,z0+L+.02)); rc.add(mesh(new THREE.TorusGeometry(.13,.02,6,18),Cu,0,ay,z0+L-.05)); }      // Überspannung: zwei Isolatortürme, Funkenhörner, Kupferring
          if(has(2)){ const mh=.75, my=.36; fa(mesh(cyl(.014,.02,mh,6),S,0,my+mh/2,-.3)); for(const sx of [-1,1]){ const gw=fa(mesh(cyl(.003,.003,mh*.9,4),DKm,sx*.09,my+mh*.42,-.3)); gw.rotation.z=sx*.2; } const sp=new THREE.Group(); sp.position.set(0,my+mh,-.3); for(let i=0;i<2;i++){ const dp=mesh(box(.44,.014,.014),S); dp.rotation.y=i*H; sp.add(dp); const d2=mesh(box(.26,.014,.014),CE,0,-.14,0); d2.rotation.y=i*H+.78; sp.add(d2); } const rg=mesh(new THREE.TorusGeometry(.16,.014,5,20),CE,0,-.07,0); rg.rotation.x=H; sp.add(rg); sp.add(mesh(ball(.026),Rdl,0,.05,0)); fh.add(sp); ud.spins.push(sp); }      // Breitband: hoher Sendemast mit drehenden Dipolen
          if(has(3)){ for(let i=0;i<6;i++) rc.add(mesh(new THREE.TorusGeometry(.085,.016,5,16),Cu,0,ay,z0+.12+i*.045)); rc.add(mesh(new THREE.SphereGeometry(.14,seg(14),seg(8),0,TAU,0,H),M(T.color,{emissive:T.color,emissiveIntensity:1.1,transparent:true,opacity:.75}),0,ay+.05,z0+.24)); for(const sx of [-1,1]){ fa(mesh(box(.09,.17,.16),Gd,sx*.33,.16,.06)); fa(mesh(box(.094,.02,.164),M(0xd9b23a,{roughness:.6}),sx*.33,.23,.06)); } }      // EMP: Kupferspule, leuchtende Kuppel, Kondensatoren
          if(tri){ yagi(ay+.2,L*.8,.34); rc.add(mesh(box(.024,.2,.024),S,0,ay+.1,z0+.12)); }
          return [bh+ay, z0+L, has(2)?.5:.8];
        },
        rocket(){  // Startrampe: Raketenkasten auf Hubarm, Lenkradar
          const big=has(1), nx=big?4:3, ny=big?3:2, tw=nx*.085+.05, th=ny*.085+.05, tl=.5, ang=.42, Rd=M(0xa23a2c,{roughness:.6}), Wt=M(0xe8e4d4,{roughness:.7}), el=new THREE.Group(); el.position.set(0,.3,-.04); el.rotation.x=-ang; 
          fa(mesh(cyl(.3,.36,.1,8),C,0,.12,0)); fa(mesh(box(.34,.14,.4),C,0,.2,-.06)); for(const sx of [-1,1]){ const arm=fa(mesh(box(.05,.26,.08),A,sx*(tw/2+.04),.26,-.08)); arm.rotation.x=.25; } fa(mesh(cyl(.025,.025,tw+.16,8),S,0,.3,-.04)).rotation.z=H;
          fa(mesh(box(.2,.14,.16),C2,-.0,.24,-.34)); fa(mesh(box(.16,.05,.01),M(0x9fd0e8,{roughness:.15,metalness:.5}),0,.27,-.258));      // Bedienkabine
          fh.add(el); el.add(rc); rc.add(mesh(box(tw,th,tl),C,0,th/2+.02,tl/2-.14)); rc.add(mesh(box(tw+.02,th+.02,.03),A,0,th/2+.02,tl-.15));
          for(let i=0;i<nx*ny;i++){ const x=(i%nx-(nx-1)/2)*.085, y=.045+Math.floor(i/nx)*.085+.02; rc.add(mesh(cyl(.03,.03,.006,8),BK,x,y,tl-.133,H)); if(i%2===0) rc.add(mesh(cone(.022,.04,6),Rd,x,y,tl-.13,H)); if(i%Math.ceil(nx*ny/4)===0) fOffs.push({x,y:bh+.3+Math.sin(ang)*(tl-.14)+y*Math.cos(ang),l:-.04+Math.cos(ang)*(tl-.14)}); }
          if(has(0)) for(const sx of [-1,1]){ const x=sx*(tw/2-.07), y=th+.075; rc.add(mesh(box(.03,.02,tl*.9),S,x,th+.035,tl/2-.14)); rc.add(mesh(cyl(.045,.045,tl*.85,10),Rd,x,y,tl/2-.14,H)); rc.add(mesh(cone(.045,.11,10),Wt,x,y,tl-.1,H)); for(let k=0;k<4;k++){ const fn=mesh(box(.12,.008,.07),A,x,y,-.1); fn.rotation.z=k*H/2; rc.add(fn); } fOffs.push({x,y:bh+.3+Math.sin(ang)*(tl-.1)+y*Math.cos(ang),l:-.04+Math.cos(ang)*(tl-.1)}); }      // Sprengkraft: zwei grosse Flugkörper obenauf
          if(has(2)){ fa(mesh(cyl(.012,.012,.26,5),S,.26,.3,-.3)); const sp=new THREE.Group(); sp.position.set(.26,.45,-.3); const ds=mesh(new THREE.ConeGeometry(.12,.07,12,1,true),M(PP(2),{roughness:.6,metalness:.3,side:THREE.DoubleSide})); ds.rotation.x=-2; sp.add(ds); sp.add(mesh(cyl(.006,.006,.1,4),S,0,.03,.05,1)); fh.add(sp); ud.spins.push(sp); rc.add(mesh(box(.08,.06,.08),Gc,0,th+.05,tl-.2)); rc.add(mesh(ball(.026),M(0xff3b3b,{emissive:0xff3b3b,emissiveIntensity:1.1}),0,th+.05,tl-.15)); }      // Zielsuche: Suchradar, Zielkopf auf dem Kasten
          if(has(3)) for(const sx of [-1,1]){ const x=sx*(tw/2+.07); rc.add(mesh(cyl(.04,.04,tl*1.15,10),Gd,x,.1,tl*.5-.1,H)); rc.add(mesh(cyl(.046,.046,.04,10),DM,x,.1,tl*1.08-.1,H)); rc.add(mesh(cyl(.03,.03,.006,8),BK,x,.1,tl*1.1-.08,H)); fOffs.push({x,y:bh+.3+Math.sin(ang)*tl+.1,l:-.04+Math.cos(ang)*tl}); }      // Panzerabwehr: lange Startrohre an den Seiten
          if(tri){ const bs=fa(mesh(box(tw+.2,.24,.03),A,0,.22,-.52)); bs.rotation.x=.5; for(const sx of [-1,1]) fa(mesh(box(.04,.1,.3),A,sx*.2,.14,.2)); }
          return [bh+.3+Math.sin(ang)*(tl-.14)+th/2, -.04+Math.cos(ang)*(tl-.14), .8];
        },
        sniper(){  // gepanzerter Schiessturm mit überlangem Präzisionsgeschütz
          const GD=M(THEME.gold,{metalness:.6,roughness:.3,emissive:THEME.gold,emissiveIntensity:.3}), GH=M(0x4a5a34,{roughness:1}), Gl=M(0x9fd0e8,{roughness:.15,metalness:.5}), two=has(1), r=has(0)?.06:.042, len=has(0)?1.0:.9, y0=.24, z0=.2, gap=r*2+.05;
          fa(mesh(box(.44,.26,.4),C,0,.2,-.12)); { const fr=fa(mesh(box(.44,.27,.1),C2,0,.2,.11)); fr.rotation.x=.35; } { const rf=fa(mesh(box(.5,.03,.5),GH,0,.345,-.12)); rf.rotation.x=.06; } fa(mesh(box(.18,.03,.02),DKm,0,.28,.17)); for(const sx of [-1,1]) fa(mesh(box(.02,.05,.14),DKm,sx*.222,.26,-.1));
          if(HI) for(let i=0;i<6;i++){ const pt=fa(mesh(box(.14,.022,.12),M(i%2?0x3a472a:0x6a7448,{roughness:1}),((i*37)%7-3)*.06,.365+(i%2)*.006,-.3+i*.07)); pt.rotation.x=.06; }
          fh.add(rc); rc.add(mesh(box(.14+(two?gap:0),.14,.16),A,0,y0,z0-.02));
          for(let i=0;i<(two?2:1);i++){ const x=two?(i-.5)*gap:0; rc.add(mesh(cyl(r*.85,r,len,10),A,x,y0,z0+len/2,H)); rc.add(mesh(cyl(r*1.4,r*1.4,len*.22,10),C2,x,y0,z0+len*.13,H)); rc.add(mesh(box(r*2+.09,r+.07,.12),has(0)?Ga:DM,x,y0,z0+len-.04)); rc.add(mesh(cyl(r*.6,r*.6,.006,8),BK,x,y0,z0+len+.022,H)); fOffs.push({x,y:bh+y0,l:z0+len+.04}); }
          for(const sx of [-1,1]){ const lg=mesh(box(.02,.26,.02),S,sx*.12,y0-.1,z0+len*.45); lg.rotation.z=sx*.55; rc.add(lg); }                                                // Stützbeine unter dem Lauf
          { const sr=has(3)?.05:.035; rc.add(mesh(cyl(sr,sr,.3,10),has(3)?GD:DKm,0,y0+.12+r,z0+.12,H)); rc.add(mesh(cyl(sr*1.25,sr*1.25,.04,10),has(3)?GD:DKm,0,y0+.12+r,z0+.28,H)); rc.add(mesh(cyl(sr*1.05,sr*1.05,.006,10),Gl,0,y0+.12+r,z0+.302,H)); }
          if(has(0)){ for(const sx of [-1,1]) rc.add(mesh(box(.024,.07,len*.75),M(0x7fd0ff,{emissive:0x4aa8ff,emissiveIntensity:1.1}),sx*(r+.05+(two?gap/2:0)),y0,z0+len*.5)); for(let i=0;i<4;i++) rc.add(mesh(new THREE.TorusGeometry(r+.085+(two?gap/2:0),.02,6,16),Ga,0,y0,z0+.2+i*.2)); fa(mesh(box(.16,.14,.2),Ga,.14,.42,-.2)); }      // Hochkaliber: Railgun-Schienen, Ringe, Kondensator
          if(two){ const dm=fa(mesh(cyl(.1,.1,.07,12),Gb,-.27,.22,.0)); dm.rotation.z=H; fa(mesh(box(.14,.12,.2),Gb,-.3,.13,-.2)); }                                               // Halbautomatik: Zwillingslauf, Trommel, Gurtkasten
          if(has(2)) for(let i=0;i<(two?2:1);i++){ const x=two?(i-.5)*gap:0, tip=mesh(cone(r+.04,.34,6),S,x,y0,z0+len+.2); tip.rotation.x=H; rc.add(tip); for(let k=0;k<3;k++){ const an=k/3*TAU+H; rc.add(mesh(box(.02,.02,len*.7),Gc,x+Math.cos(an)*(r+.04),y0+Math.sin(an)*(r+.04),z0+len*.5)); } }      // Durchschlag: Dorn und Leitschienen
          if(has(3)){ for(let i=0;i<4;i++) fa(mesh(cyl(.07,.07,.03,12),GD,.27,.09+i*.035,-.3)); fa(mesh(box(.16,.1,.11),GD,.27,.12,-.08)); for(let i=0;i<2;i++) rc.add(mesh(cyl(r+.03,r+.03,.06,10),GD,0,y0,z0+.4+i*.3,H)); }      // Kopfgeld: goldenes Zielfernrohr, Laufringe, Schatz
          if(tri){ fa(mesh(cyl(.006,.006,.34,4),S,-.18,.53,-.3)); fa(mesh(box(.1,.06,.08),A,-.1,.39,.0)); for(const sx of [-1,1]) fa(mesh(box(.04,.2,.3),A,sx*.25,.2,-.12)); }
          return [bh+y0, z0+len+.04+(has(2)?.3:0), .7];
        },
        arty(){    // Eisenbahngeschütz: langes Rohr auf Schienenwagen, die Schienen drehen als Drehscheibe mit
          const two=has(1), r=has(0)?.1:.07, len=has(0)?1.1:.95, ang=.48, ey=.34, ez=-.12, gap=r*2+.07, el=new THREE.Group(), GDm=M(THEME.gold,{metalness:.6,roughness:.4}); el.position.set(0,ey,ez); el.rotation.x=-ang;
          for(const sx of [-1,1]) fa(mesh(box(.03,.03,1.0),S,sx*.17,.085,0)); for(let i=0;i<7;i++) fa(mesh(box(.46,.02,.05),WOOD,0,.075,-.42+i*.14));                                       // Schienen und Schwellen
          fa(mesh(box(.42,.07,.86),A,0,.17,-.02)); for(const sx of [-1,1]) for(let i=0;i<4;i++){ const w=fa(mesh(cyl(.055,.055,.04,10),DKm,sx*.17,.135,-.33+i*.21)); w.rotation.z=H; } for(const sx of [-1,1]) fa(mesh(box(.04,.05,.8),C2,sx*.21,.19,-.02));      // Wagen mit acht Rädern
          for(const sx of [-1,1]){ fa(mesh(box(.05,.26,.36),C,sx*(.14+(two?gap/2:0)),.32,-.12)); } fa(mesh(cyl(.03,.03,.34+(two?gap:0),8),S,0,ey,ez)).rotation.z=H;
          fh.add(el); el.add(rc);
          for(let i=0;i<(two?2:1);i++){ const x=two?(i-.5)*gap:0; rc.add(mesh(cyl(r*.85,r*1.2,len,14),A,x,0,len/2-.1,H)); rc.add(mesh(cyl(r*1.5,r*1.55,len*.38,14),A,x,0,len*.19-.1,H)); for(const z of [len-.14,len-.24]) rc.add(mesh(cyl(r+.035,r+.035,.045,14),has(0)?Ga:DM,x,0,z,H)); rc.add(mesh(cyl(r*.68,r*.68,.006,10),BK,x,0,len-.097,H));
            if(has(0)) for(let k=0;k<4;k++) rc.add(mesh(new THREE.TorusGeometry(r+.03,.016,6,14),Ga,x,0,len*.4+k*.09)); fOffs.push({x,y:bh+ey+Math.sin(ang)*(len-.1),l:ez+Math.cos(ang)*(len-.1)}); }
          rc.add(mesh(box(.16+(two?gap:0),.16,.22),A,0,0,-.16)); rc.add(mesh(cyl(.026,.026,.4,8),S,0,r*1.5+.04,.12,H)); for(const sx of [-1,1]) rc.add(mesh(cyl(.02,.02,.36,6),S,sx*(.09+(two?gap/2:0)),-.03,.14,H));
          { const st=fa(mesh(box(.04,.3,.04),S,0,.3,.26)); st.rotation.x=.5; }                                                                                                      // Rohrstütze
          if(two){ rc.add(mesh(box(.2+gap,.13,.18),Gb,0,.12,-.2)); for(let i=0;i<4;i++){ fa(mesh(cyl(.035,.035,.14,8),GDm,-.12+i*.08,.27,-.4)); fa(mesh(cone(.035,.06,8),Gb,-.12+i*.08,.37,-.4)); } }      // Ladetempo: Zwillingsrohr, Ladeautomat, Granaten auf dem Wagen
          if(has(2)){ fa(mesh(box(.16,.14,.14),Gc,.0,.28,.34)); fa(mesh(box(.12,.06,.006),M(0x7dff9a,{emissive:0x39d86a,emissiveIntensity:.9}),0,.29,.412)); const sp=new THREE.Group(); sp.position.set(0,.4,.34); const ds=mesh(new THREE.ConeGeometry(.09,.05,12,1,true),M(0x8a8f88,{metalness:.5,roughness:.45,side:THREE.DoubleSide})); ds.rotation.x=-2.2; sp.add(ds); fh.add(sp); ud.spins.push(sp); rc.add(mesh(cyl(.012,.012,len*.6,5),Gc,0,r*1.5+.08,len*.4,H)); rc.add(mesh(ball(.018),M(0xff3b3b,{emissive:0xff3b3b,emissiveIntensity:1.2}),0,r*1.5+.08,len*.7)); }      // Präzision: Feuerleitstand mit Radar, Laser am Rohr
          if(has(3)){ rc.add(mesh(cyl(.11,.11,.1,12),Gd,0,0,-.3,H)); for(let i=0;i<6;i++){ const an=i/6*TAU; rc.add(mesh(ball(.024),S,Math.cos(an)*.065,Math.sin(an)*.065,-.36)); } for(const sx of [-1,1]){ fa(mesh(cyl(.05,.05,.16,10),Gd,sx*.12,.29,.42-.0)); fa(mesh(cyl(.052,.052,.02,10),S,sx*.12,.36,.42)); } }      // Streumunition: Trommel am Verschluss, Streubehälter
          if(tri){ fa(mesh(box(.3,.16,.16),C2,0,.29,-.36)).visible=!two; for(const sx of [-1,1]) fa(mesh(box(.03,.14,.5),A,sx*.235,.26,.1)); }
          return [bh+ey+Math.sin(ang)*(len-.1), ez+Math.cos(ang)*(len-.1), .9];
        },
        flak(){    // Flakturm: Betonturm mit schwerer Mehrfachlafette und Leitstand
          const CO=M(0x7a7d74,{tex:'concrete'}), ang=.7, ey=.34, ez=0, el=new THREE.Group(); el.position.set(0,ey,ez); el.rotation.x=-ang;
          fa(mesh(cyl(.34,.38,.14,8),CO,0,.14,0)); fa(mesh(cyl(.4,.36,.05,8),CO,0,.235,0)); for(let i=0;i<8;i++){ const an=i/8*TAU+TAU/16; if(i%2) continue; fa(mesh(box(.16,.07,.05),CO,Math.sin(an)*.37,.29,Math.cos(an)*.37)).rotation.y=an; }      // Betonturm mit Brüstung
          fa(mesh(cyl(.16,.2,.08,10),A,0,.28,0)); for(const sx of [-1,1]) fa(mesh(box(.05,.2,.2),C,sx*.2,.34,0)); fa(mesh(cyl(.025,.025,.46,8),S,0,ey,0)).rotation.z=H; fh.add(el); el.add(rc); el.scale.setScalar(1.32); rc.add(mesh(box(.3,.14,.2),C,0,0,-.02));
          const brl=(x,y,r,len,ring)=>{ rc.add(mesh(cyl(r*.85,r,len,8),A,x,y,len/2+.06,H)); rc.add(mesh(cone(r+.025,.09,8),ring||DM,x,y,len+.08,-H)); rc.add(mesh(cyl(r+.012,r+.012,len*.3,8),S,x,y,len*.25+.06,H)); fOffs.push({x:x*1.32,y:bh+ey+Math.sin(ang)*(len+.06)*1.32,l:Math.cos(ang)*(len+.06)*1.32}); };
          if(has(1)){ for(const sx of [-1,1]) brl(sx*.075,0,.05,.66,Gb); } else for(const sx of [-1,1]) brl(sx*.06,0,.03,.56);                                                           // Grosskaliber: zwei dicke Rohre
          if(has(0)) for(const sx of [-1,1]) for(const k of [-1,1]) brl(sx*.2,k*.04,.018,.6,Ga);                                                                                        // Schnellfeuer: vier Maschinenkanonen aussen
          for(const sx of [-1,1]){ rc.add(mesh(box(.04,.1,.12),A,sx*.13,.08,-.06)); } rc.add(mesh(box(.12,.08,.03),C2,0,.11,.06));
          if(has(2)){ fa(mesh(box(.14,.12,.12),Gc,-.26,.33,-.24)); const sp=new THREE.Group(); sp.position.set(-.26,.47,-.24); sp.add(mesh(box(.26,.09,.02),Gc,0,.04,0)); sp.add(mesh(cyl(.01,.01,.08,5),S,0,-.03,0)); fh.add(sp); ud.spins.push(sp); fa(mesh(box(.3,.04,.05),Gc,.22,.4,-.24)); for(const k of [-1,1]) fa(mesh(cyl(.028,.028,.07,8),DKm,.22+k*.15,.4,-.22,H)); fa(mesh(cyl(.012,.012,.12,5),S,.22,.33,-.24)); }      // Feuerleitung: Drehradar und Entfernungsmesser
          if(has(3)){ for(let i=0;i<5;i++){ const an=(i-2)*.32+Math.PI; fa(mesh(cyl(.03,.03,.12,8),Gd,Math.sin(an)*.31,.33,Math.cos(an)*.31)); fa(mesh(cone(.03,.05,8),S,Math.sin(an)*.31,.415,Math.cos(an)*.31)); } }      // Splitterwolke: Granaten mit Zeitzünder an der Brüstung
          if(tri){ for(const sx of [-1,1]){ fa(mesh(cyl(.1,.12,.1,8),CO,sx*.36,.2,.26)); const q=fa(mesh(cyl(.012,.012,.26,5),DKm,sx*.36,.36,.3)); q.rotation.x=.6; } }
          return [bh+ey+Math.sin(ang)*.8, Math.cos(ang)*.8, .9];
        },
        pak(){     // Jagdpanzer-Kasematte: flacher, schräger Panzerkasten mit langem Rohr in Kugelblende
          const hv=has(0), r=hv?.075:.055, len=hv?1.05:.85, y0=.26, z0=.3, Gl=M(0x9fd0e8,{roughness:.15,metalness:.5});
          fa(mesh(box(.56,.12,.66),C,0,.14,-.04)); fa(mesh(box(.5,.16,.42),C,0,.28,-.12)); { const fr=fa(mesh(box(.5,.24,.06),C2,0,.25,.16)); fr.rotation.x=.75; } { const rr=fa(mesh(box(.5,.18,.05),C2,0,.26,-.35)); rr.rotation.x=-.5; } for(const sx of [-1,1]){ const sd=fa(mesh(box(.04,.17,.44),C2,sx*.265,.27,-.12)); sd.rotation.z=sx*.3; }      // Wanne und schräger Aufbau
          fa(mesh(box(.42,.03,.36),C2,0,.365,-.12)); fa(mesh(cyl(.07,.07,.014,10),S,.12,.385,-.16)); for(const sx of [-1,1]) fa(mesh(box(.07,.08,.64),DKm,sx*.27,.11,-.04));               // Dach, Luke, Laufwerk
          fh.add(rc); rc.add(mesh(ball(.11),A,0,y0,z0-.04)); rc.add(mesh(cyl(r*.85,r,len,12),A,0,y0,z0+len/2,H)); rc.add(mesh(cyl(r*1.35,r*1.4,len*.25,12),C2,0,y0,z0+len*.14,H));
          { const bz=z0+len; if(hv){ rc.add(mesh(cyl(r+.04,r+.04,.16,12),Ga,0,y0,bz-.06,H)); for(let i=0;i<6;i++){ const an=i/6*TAU; rc.add(mesh(cyl(.014,.014,.006,6),BK,Math.cos(an)*(r+.041),y0+Math.sin(an)*(r+.041),bz-.06)); } } else for(const z of [-.02,-.1]) rc.add(mesh(cyl(r+.03,r+.03,.04,12),DM,0,y0,bz+z,H)); rc.add(mesh(cyl(r*.65,r*.65,.006,10),BK,0,y0,bz+(hv?.022:.002),H)); fOffs.push({x:0,y:bh+y0,l:bz+.04}); }      // Wuchtgeschoss: langes Rohr mit Lochbremse
          if(has(1)){ fa(mesh(box(.3,.14,.16),Gb,0,.3,-.42)); const dm=fa(mesh(cyl(.09,.09,.14,10),Gb,-.2,.42,-.2)); dm.rotation.x=H; for(let i=0;i<5;i++){ const an=i/5*TAU; fa(mesh(cyl(.02,.02,.006,6),M(THEME.gold,{metalness:.6,roughness:.4}),-.2+Math.cos(an)*.055,.42+Math.sin(an)*.055,-.128)).rotation.x=H; } }      // Schnelllader: Ladeautomat im Heck, Revolvertrommel
          if(has(2)){ for(const sx of [-1,1]){ fa(mesh(cyl(.012,.012,.16,5),S,sx*.07-.1,.45,-.02)); fa(mesh(box(.03,.04,.04),Gc,sx*.07-.1,.54,-.02)); } fa(mesh(box(.1,.07,.08),Gc,.16,.41,.02)); fa(mesh(cyl(.03,.03,.008,10),Gl,.16,.41,.062,H)); fa(mesh(cyl(.045,.045,.05,10),M(0xff5a4a,{emissive:0xff3b3b,emissiveIntensity:.8}),-.2,.4,.06,H)); }      // Zieloptik: Scherenfernrohr, Zielgerät, Infrarotscheinwerfer
          if(has(3)){ for(const sx of [-1,1]) for(let i=0;i<3;i++){ fa(mesh(cyl(.03,.03,.14,8),Gd,sx*.31,.3+0,-.26+i*.09)).rotation.z=sx*.3; } const ln=fa(mesh(box(.14,.08,.16),Gd,-.02,.42,-.26)); ln.rotation.x=-.4; for(let k=0;k<4;k++) fa(mesh(cyl(.022,.022,.006,8),BK,-.02+(k%2?.03:-.03),.44+(k>1?.028:-.012),-.19+(k>1?.0:-.016),H)).rotation.x=H-.4; }      // Sprenggranate: Granaten an den Seiten, Werfer auf dem Dach
          if(tri){ for(const sx of [-1,1]) fa(mesh(box(.02,.14,.6),A,sx*.315,.15,-.04)); fa(mesh(cyl(.01,.01,.2,6),DKm,.12,.42,-.06,H)); fa(mesh(cyl(.005,.005,.34,4),S,.2,.55,-.3)); }
          return [bh+y0, z0+len+.04, .68];
        },
        tesla(){   // Spulenturm: grosse Kupferspule auf Isolatoren, oben ein Ringkopf mit Blitzkugel
          const Cu=M(0xb87333,{metalness:.7,roughness:.35}), Wt=M(0xe8e4d4,{roughness:.6}), EL=M(0xbfe6ff,{emissive:0x7fc4ff,emissiveIntensity:1.1}), hgt=has(0)?.78:.6, PU=M(0xb9a0ff,{emissive:0x8a6bff,emissiveIntensity:1});
          fa(mesh(cyl(.3,.36,.1,10),A,0,.12,0)); for(let i=0;i<4;i++){ const an=i*H+.78; for(let k=0;k<3;k++) fa(mesh(cyl(.05-k*.006,.05-k*.006,.03,8),Wt,Math.sin(an)*.2,.19+k*.045,Math.cos(an)*.2)); fa(mesh(cyl(.02,.02,.14,6),DKm,Math.sin(an)*.2,.24,Math.cos(an)*.2)); }      // Isolatorfüsse
          fa(mesh(cyl(.26,.26,.03,14),S,0,.325,0)); fa(mesh(cyl(.07,.09,hgt,10),DKm,0,.34+hgt/2,0)); const nr=Math.round(hgt/.045); for(let i=0;i<nr;i++){ const rg=fa(mesh(new THREE.TorusGeometry(.13-i*.045/hgt*.03,.02,6,18),Cu,0,.37+i*.045,0)); rg.rotation.x=H; }      // Spule
          { const tp=fa(mesh(new THREE.TorusGeometry(has(0)?.22:.17,has(0)?.065:.05,10,22),S,0,.36+hgt,0)); tp.rotation.x=H; fa(mesh(ball(has(0)?.1:.075),EL,0,.4+hgt,0)); }                // Ringkopf, Blitzkugel
          if(has(1)) for(let i=0;i<3;i++){ const an=i/3*TAU; fa(mesh(cyl(.014,.02,.5,6),S,Math.sin(an)*.36,.35,Math.cos(an)*.36)); fa(mesh(ball(.045),EL,Math.sin(an)*.36,.62,Math.cos(an)*.36)); for(let k=0;k<2;k++) fa(mesh(cyl(.04,.04,.02,8),Wt,Math.sin(an)*.36,.2+k*.06,Math.cos(an)*.36)); }      // Kettenblitz: drei Funkenstäbe ringsum
          if(has(2)){ fa(mesh(box(.2,.18,.16),Gc,0,.2,-.3)); for(let i=0;i<4;i++) fa(mesh(box(.012,.14,.14),DKm,-.075+i*.05,.2,-.3)); fa(mesh(cyl(.02,.02,.3,6),DKm,.0,.14,-.16,H)); const sp=new THREE.Group(); sp.position.set(0,.36+hgt*.5,0); const rg=mesh(new THREE.TorusGeometry(.22,.014,5,22),EL); rg.rotation.x=H; sp.add(rg); for(let i=0;i<3;i++){ const an=i/3*TAU; sp.add(mesh(ball(.03),EL,Math.cos(an)*.22,0,Math.sin(an)*.22)); } fh.add(sp); ud.spins.push(sp); }      // Dauerstrom: Generator, umlaufender Stromring
          if(has(3)){ for(const sx of [-1,1]){ fa(mesh(cyl(.012,.012,.3,5),S,sx*.3,.27,.16)); const ds=fa(mesh(new THREE.ConeGeometry(.1,.06,12,1,true),M(PP(3),{roughness:.6,metalness:.3,side:THREE.DoubleSide}),sx*.3,.44,.18)); ds.rotation.x=-H; ds.rotation.z=-sx*.4; fa(mesh(ball(.025),PU,sx*.3,.44,.2)); } const rg=fa(mesh(new THREE.TorusGeometry(.31,.012,5,26),PU,0,.34,0)); rg.rotation.x=H; }      // Störfeld: zwei Abstrahler, violetter Feldring
          if(tri){ for(let i=0;i<4;i++){ const an=i*H; fa(mesh(box(.03,.3,.03),S,Math.sin(an)*.16,.34+hgt*.4,Math.cos(an)*.16)).rotation.set(Math.cos(an)*.25,0,-Math.sin(an)*.25); } }
          fOffs.push({x:0,y:bh+.4+hgt,l:0}); return [bh+.4+hgt, 0, has(1)?.5:.7];
        },
        radar(){   // Gefechtszentrale: Bunker mit Grossantenne
          const CO=M(0x7a7d74,{tex:'concrete'}), Gl=M(0x9fd0e8,{roughness:.15,metalness:.5,emissive:0x2a4a5a,emissiveIntensity:.5}), Rdl=M(0xff5a4a,{emissive:0xff5a4a,emissiveIntensity:1}), big=has(0), DS=o=>Object.assign({side:THREE.DoubleSide},o);
          fa(mesh(box(.6,.2,.5),CO,0,.17,-.04)); fa(mesh(box(.64,.04,.54),A,0,.29,-.04)); fa(mesh(box(.4,.05,.01),Gl,0,.2,.212)); for(const sx of [-1,1]) fa(mesh(box(.01,.05,.26),Gl,sx*.302,.2,-.04)); fa(mesh(box(.12,.14,.02),DKm,.2,.15,.215));      // Bunker mit Sichtschlitzen und Tür
          fa(mesh(cyl(.06,.09,.3,8),S,0,.46,-.06)); { const sp=new THREE.Group(); sp.position.set(0,.62,-.06); if(big){ const ds=mesh(new THREE.SphereGeometry(.34,seg(18),seg(8),0,TAU,0,.75),M(0xdfe4da,DS({metalness:.15,roughness:.55,emissive:0x8a9086,emissiveIntensity:.35}))); ds.rotation.x=H+.5; ds.position.set(0,.1,-.24); sp.add(ds); sp.add(mesh(cyl(.01,.01,.3,5),S,0,.12,.0,H-.5)); sp.add(mesh(ball(.03),Ga,0,.2,.12)); }
            else { sp.add(mesh(box(.52,.2,.03),M(T.color,{metalness:.4,roughness:.5,tex:'metal'}),0,.1,0)); for(let i=0;i<5;i++) sp.add(mesh(box(.012,.2,.04),S,-.22+i*.11,.1,0)); } sp.add(mesh(cyl(.03,.03,.06,8),S,0,-.01,0)); fh.add(sp); ud.spins.push(sp); }      // Aufklärung: riesige Drehschüssel statt Balkenantenne
          if(has(1)){ for(const sx of [-1,1]){ fa(mesh(cyl(.014,.014,.2,5),S,sx*.24,.4,.16)); const ds=fa(mesh(new THREE.ConeGeometry(.1,.07,12,1,true),M(PP(1),DS({roughness:.6,metalness:.3})),sx*.24,.53,.18)); ds.rotation.x=-1.9; ds.rotation.z=-sx*.35; } fa(mesh(box(.2,.12,.12),Gb,-.16,.37,-.22)); for(let i=0;i<3;i++) fa(mesh(ball(.012),M(0x7dff9a,{emissive:0x39d86a,emissiveIntensity:1}),-.22+i*.06,.38,-.158)); }      // Feuerleitung: zwei Leitschüsseln, Rechner
          if(has(2)){ fa(mesh(box(.07,.4,.07),S,.24,.5,-.22)); fa(mesh(box(.12,.09,.14),Gc,.24,.74,-.2)); fa(mesh(cyl(.028,.028,.01,10),Rdl,.24,.74,-.128,H)); fa(mesh(cyl(.006,.006,.3,4),Rdl,.24,.74,.02,H)); }      // Zielmarkierung: Laserturm
          if(has(3)){ fa(mesh(cyl(.016,.022,.7,6),S,-.26,.65,.14)); const sp=new THREE.Group(); sp.position.set(-.26,1.0,.14); sp.add(mesh(box(.3,.16,.02),Gd)); for(let i=0;i<6;i++) sp.add(mesh(box(.07,.05,.008),DKm,(i%3-1)*.09,(i>2?.04:-.04),.012)); fh.add(sp); ud.spins.push(sp); { const hn=fa(mesh(cone(.06,.14,10),Gd,-.26,.6,.2)); hn.rotation.x=-H; } fa(mesh(ball(.022),Rdl,-.26,1.11,.14)); }      // Frühwarnung: hoher Mast mit Flächenantenne, Sirene
          if(tri){ fa(mesh(box(.24,.12,.2),CO,.14,.37,-.16)); fa(mesh(box(.16,.04,.008),Gl,.14,.39,-.058)); for(let i=0;i<5;i++){ const an=(i-2)*.4; const sb=mesh(box(.2,.09,.115),SAND,Math.sin(an)*.52,bh+.045,Math.cos(an)*.52); sb.rotation.y=an; g.add(sb); } }
          return [bh+.7, 0, has(3)?.5:.9];
        },
        miner(){   // Minenleger-Fahrzeug auf Ketten mit Minenlager, Rutsche und Werfern
          const BKm=M(0x1c1f1a,{roughness:.9}), Rdl=M(THEME.bad,{emissive:THEME.bad,emissiveIntensity:.9});
          for(const sx of [-1,1]){ fa(mesh(box(.12,.12,.74),BKm,sx*.27,.13,-.02)); for(let i=0;i<5;i++) fa(mesh(cyl(.05,.05,.13,8),S,sx*.27,.12,-.3+i*.14)).rotation.z=H; } fa(mesh(box(.44,.16,.66),C,0,.2,-.02)); fa(mesh(box(.36,.14,.22),C2,0,.35,.18)); fa(mesh(box(.3,.05,.008),M(0x9fd0e8,{roughness:.2}),0,.37,.294)); fa(mesh(ball(.03),Rdl,-.14,.44,.14));      // Kettenfahrgestell, Fahrerkabine, Warnlicht
          for(let k=0;k<2;k++) for(let i=0;i<4;i++) fa(mesh(cyl(.075,.08,.028,12),BKm,(k?-.1:.1),.3+i*.032,-.12));                                                                       // Minenlager
          { const ch=fa(mesh(box(.15,.03,.4),S,0,.2,-.5)); ch.rotation.x=-.4; for(const sx of [-1,1]){ const rl=fa(mesh(box(.012,.05,.4),S,sx*.075,.22,-.5)); rl.rotation.x=-.4; } }      // Heckrutsche
          if(has(0)){ fa(mesh(cyl(.02,.02,.4,6),S,.0,.5,-.3)); const jb=fa(mesh(box(.03,.03,.3),S,0,.7,-.42)); fa(mesh(cyl(.004,.004,.14,4),BKm,0,.62,-.54)); fa(mesh(cyl(.13,.14,.06,14),BKm,0,.52,-.54)); fa(mesh(cyl(.136,.136,.018,14),Ga,0,.53,-.54)); for(let i=0;i<6;i++){ const an=i/6*TAU; fa(mesh(cone(.016,.05,4),Ga,Math.cos(an)*.09,.575,-.54+Math.sin(an)*.09)); } }      // Sprengladung: Kran mit Riesenmine
          if(has(1)){ for(const sx of [-1,1]){ const lt=fa(mesh(cyl(.05,.055,.32,8),Gb,sx*.2,.42,-.3)); lt.rotation.x=-.9; fa(mesh(cyl(.035,.035,.008,8),BK,sx*.2,.52,-.425)).rotation.x=-.9+H; } for(let i=0;i<4;i++){ const rl=fa(mesh(cyl(.016,.016,.15,6),Gb,0,.26-i*.03,-.4-i*.07)); rl.rotation.z=H; } }      // Verlegetempo: zwei Minenwerfer, Förderrollen
          if(has(2)){ for(const sx of [-1,1]) fa(mesh(ball(.085),Gc,sx*.2,.34,.0)); fa(mesh(cyl(.014,.014,.4,5),S,0,.34,.0)).rotation.z=H; fa(mesh(cyl(.012,.012,.3,5),S,.2,.26,-.2,H)); }      // Haftminen: Klebstofftanks
          if(has(3)){ for(let i=0;i<3;i++){ const hh=.24+i*.07; fa(mesh(cyl(.007,.007,hh,5),S,-.12+i*.12,.42+hh/2,.22)); fa(mesh(ball(.022),Gd,-.12+i*.12,.42+hh,.22)); } const sp=new THREE.Group(); sp.position.set(.2,.86,-.1); sp.add(mesh(box(.12,.025,.12),Gd)); for(const sx of [-1,1]) for(const sz of [-1,1]) sp.add(mesh(cyl(.05,.05,.006,10),BKm,sx*.08,.02,sz*.08)); sp.add(mesh(ball(.018),Rdl,0,-.02,0)); fh.add(sp); ud.spins.push(sp); }      // Fernzünder: Antennen, Drohne über dem Wagen
          if(tri){ for(const sx of [-1,1]) fa(mesh(box(.03,.16,.7),A,sx*.345,.2,-.02)); fa(mesh(box(.38,.04,.24),A,0,.44,.18)); }
          fOffs.length=0; return [bh+.4, .3, .8];
        },
        bank(){    // Grossbank: Säulenhalle mit Giebel; Kuppel (Tresor), Börsenturm (Zinsen), Markthallen (Handel)
          const GD = M(THEME.gold,{metalness:.7,roughness:.28,emissive:THEME.gold,emissiveIntensity:.25}), DK = M(0x2b2d28,{roughness:.6,metalness:.4}), GL = M(0x9fd0e8,{roughness:.15,metalness:.5}), GRN = M(0x58d66a,{emissive:0x58d66a,emissiveIntensity:.8});
          const w=.84, dp=.62, hh=.34, y0=.1, zf=dp/2;
          fa(mesh(box(w+.14,.05,dp+.2),FR,0,.085,.03)); fa(mesh(box(w+.06,.03,dp+.12),FR,0,y0+.015,.02)); fa(mesh(box(w,hh,dp),C,0,y0+.03+hh/2,0));
          for(let i=0;i<6;i++) { const x=-w/2+.05+i*(w-.1)/5; fa(mesh(cyl(.028,.032,hh,8),FR,x,y0+.03+hh/2,zf+.07)); fa(mesh(box(.075,.02,.075),S,x,y0+.03+hh,zf+.07)); }
          fa(mesh(box(w+.08,.05,dp+.2),A,0,y0+.06+hh,.03)); { const pd=fa(mesh(cyl(.19,.19,w+.08,3),C2,0,y0+.175+hh,.03)); pd.rotation.z=H; pd.rotation.x=0; pd.scale.set(1,1,(dp+.2)/.33); }
          fa(mesh(cyl(.15,.15,.04,16),DK,0,y0+.03+hh*.5,zf+.005,H)); fa(mesh(cyl(.12,.12,.05,16),GD,0,y0+.03+hh*.5,zf+.02,H)); for(let i=0;i<3;i++){ const sp=fa(mesh(box(.19,.024,.02),DK,0,y0+.03+hh*.5,zf+.05)); sp.rotation.z=i*Math.PI/3; }
          for(const sx of [-1,1]) fa(mesh(box(.02,.12,.16),GL,sx*(w/2+.002),y0+.06+hh*.5,-.05));
          let ty=y0+.27+hh;
          if(has(0)){ fa(mesh(cyl(.2,.22,.06,14),A,0,ty-.02,-.02)); const dm=fa(mesh(ball(.2),GD,0,ty+.01,-.02)); dm.scale.y=.75; fa(mesh(cyl(.012,.012,.1,6),S,0,ty+.2,-.02));
            for(const sx of [-1,1]){ const px=sx*(w/2+.02), pz=zf+.22; fa(mesh(box(.2,.012,.14),WOOD,px,.066,pz)); for(let r2=0;r2<3;r2++) for(let k=0;k<3-r2;k++) fa(mesh(box(.055,.035,.1),GD,px+(k-(2-r2)/2)*.06,.09+r2*.036,pz)); } }
          if(has(1)){ const tx=-w/2+.13, tz=-dp/2+.1, th=.62; fa(mesh(box(.2,th,.2),C2,tx,y0+.06+hh+th/2,tz)); fa(mesh(box(.24,.03,.24),A,tx,y0+.075+hh+th,tz)); for(let k=0;k<4;k++) fa(mesh(box(.21,.024,.21),GRN,tx,y0+.2+hh+k*.11,tz));
            fa(mesh(cyl(.01,.01,.3,5),S,tx,y0+.24+hh+th,tz)); const rg=mesh(new THREE.TorusGeometry(.19,.02,6,22),GD,tx,y0+.2+hh+th,tz,H); fh.add(rg); ud.spins.push(rg); fa(mesh(ball(.045),M(0x8dffa0,{emissive:0x58d66a,emissiveIntensity:1.2}),tx,y0+.4+hh+th,tz)); }
          if(has(2)) for(const sx of [-1,1]){ const ax=sx*(w/2+.2), aw=.3, ad=.44, ah=.3; for(const sz of [-1,1]) fa(mesh(cyl(.012,.012,ah,5),S,ax+sx*(aw/2-.02),.07+ah/2,sz*(ad/2-.02)));
            for(let k=0;k<5;k++){ const s2=fa(mesh(box(aw+.04,.022,ad/5),k%2?SAND:Gc,ax,.09+ah,-ad/2+ad/10+k*ad/5)); s2.rotation.z=sx*.22; }
            fa(mesh(box(aw-.04,.1,ad-.06),WOOD,ax,.12,0)); for(let k=0;k<5;k++) fa(mesh(box(.085,.07,.085),k%2?WOOD:SAND,ax-.08+(k%3)*.08,.205+Math.floor(k/3)*.07,-.1+(k%2)*.16)); }
          if(tri){ const gy=has(0)?ty+.34:ty+.2, gl=mesh(ball(.11),M(0x3f7fbf,{roughness:.4,metalness:.3,emissive:0x1c4f8a,emissiveIntensity:.35}),0,gy,-.02); fh.add(gl); ud.spins.push(gl); const r3=fa(mesh(new THREE.TorusGeometry(.15,.012,6,24),GD,0,gy,-.02)); r3.rotation.x=1.1; }
          return [bh+.5, 0, .95];
        },
      };
      if(FUS[type]){ ud.recoils=[rc]; fh.add(mesh(cyl(br-.01,br+.03,.07,12),S,0,.035,0)); const r=FUS[type]();
        { const fx=-(br-.06), fz=-(br-.12), fhh=r[2]; fa(mesh(cyl(.008,.008,fhh,5),S,fx,.07+fhh/2,fz)); mains.forEach((pi,n)=>fa(mesh(box(.012,.07,.15),GM(pi),fx,.07+fhh-.045-n*.08,fz+.085))); }      // Fahnenmast: eine Flagge je verschmolzenem Pfad
        if(type==='mortar') for(let i=0;i<11;i++){ const an=i/11*TAU; if(i===8) continue; const sb=mesh(box(.2,.09,.115),SAND,Math.sin(an)*(br-.04),bh+.115,Math.cos(an)*(br-.04)); sb.rotation.y=an; g.add(sb); }
        return {group:g, head:fh, muzzleY:r[0], mlen:r[1], mx, nP, offs:fOffs.length?fOffs:null}; }
      fh.add(mesh(cyl(br-.01,br+.03,.07,12),S,0,.035,0)); fh.add(mesh(box(br*1.7,.05,.3),A,0,.09,-.02));               // Drehkranz und Lafettenbrücke
      let mY=bh+.3, mL=.4; const offs=[];
      if(type==='mortar') for(let i=0;i<11;i++){ const an=i/11*TAU; if(i===8) continue; const sb=mesh(box(.2,.09,.115),SAND,Math.sin(an)*(br-.04),bh+.115,Math.cos(an)*(br-.04)); sb.rotation.y=an; g.add(sb); }      // Fusion: ein gemeinsamer Sandsackring um alle Rohre
      mains.forEach((pi,n)=>{ const l=[0,0,0,0]; l[pi]=lv[pi]; if(n===0) lv.forEach((v,q)=>{ if(v&&v<3) l[q]=v; }); l.sub=1;
        const sub=BUILD.tower(type,l), sh=sub.head, rel=sub.muzzleY-sh.position.y; sub.group.remove(sh); disposeGroup(sub.group);
        const mid=mains.length===3&&n===1; sh.position.set(mains.length===2?(n?.3:-.3):(n-1)*.4,.1+(mid?.12:0),mid?-.1:0); sh.scale.multiplyScalar(k); fh.add(sh);
        ud.spins.push(...(sh.userData.spins||[])); ud.spinZs.push(...(sh.userData.spinZs||(sh.userData.spinZ?[sh.userData.spinZ]:[]))); if(sh.userData.recoil) ud.recoils.push(sh.userData.recoil);
        offs.push({x:sh.position.x,y:bh+sh.position.y+rel*k,l:sub.mlen*k+sh.position.z});
        if(!n||mid){ mY=bh+sh.position.y+rel*k; mL=sub.mlen*k; } });
      return {group:g, head:fh, muzzleY:mY, mlen:mL, mx, nP, offs};
    }
    const head = new THREE.Group(); head.position.y = bh; g.add(head);
    const spins = [];
    const add = m => { head.add(m); return m; };
    const bg = new THREE.Group(); head.add(bg); head.userData.recoil = bg;      // Läufe: fahren beim Schuss kurz zurück
    const bar = (r,len,x,y,mat) => { const m=mesh(cyl(r,r,len),mat,x,y,len/2+.08,H); bg.add(m); bg.add(mesh(cyl(r+.02,r+.02,.07),M(0x2a2a27,{tex:'metal',roughness:.9}),x,y,len+.045,H)); return m; };   // Lauf mit Mündungsbremse
    let mz = .2, mlen = .35, top = .5;

    if(type==='gun'){
      const bw = .42+a*.035, n = 1+b, r = Math.max(.035,(.06+a*.016+d*.012)*(n>3?.8:1)), len = .42+a*.07+c*.05;
      add(mesh(cyl(.2,.25,.07),S,0,.035,0));                                    // Drehkranz
      add(mesh(box(bw,.24+a*.03,bw),C,0,.17,0));
      { const rf=mesh(cyl(bw*.5,bw*.71,.07,4),C2,0,.325+a*.03,0); rf.rotation.y=Math.PI/4; add(rf); }      // abgeschrägtes Dach
      { const sh=add(mesh(box(bw+.16,.3,.035),C2,0,.2,bw/2+.035)); sh.rotation.x=-.12; }                   // Schutzschild
      if(HI){ add(mesh(cyl(.075,.075,.03),S,-.08,.37+a*.03,-.07)); add(mesh(box(.07,.1,.13),A,bw/2+.035,.21,-.03)); add(mesh(cyl(.02,.02,.3),S,0,.09,.2,H));
        for(const sx of [-1,1]) add(mesh(box(.03,.22,.03),S,sx*(bw/2+.06),.2,bw/2+.05)); }
      for(let i=0;i<n;i++){ const per=n>3?Math.ceil(n/2):n, row=n>3?Math.floor(i/per):0, k=i%per, cnt=row?n-per:per;
        bar(r,len,(k-(cnt-1)/2)*(r*2+.04),.17+(n>3?(row?.12:-.02):0),A); }
      if(a>=1) for(const s of [-1,1]) add(mesh(box(.06,.24,.34),Ga,s*(bw/2+.03),.15,0));
      if(a>=2) add(mesh(box(bw*.8,.06,bw*.8),S,0,.34+a*.015,0));
      if(a>=3) add(mesh(box(.3,.18,.1),S,0,.17,len+.03));
      if(a>=4) for(const s of [-1,1]){ const p=add(mesh(box(.2,.1,.4),S,s*(bw/2+.1),.32,-.02)); p.rotation.z=-s*.5; }
      if(a>=5) for(const sx of [-1,1]) for(const sz of [-1,1]) add(mesh(cone(.06,.22),Ga,sx*bw*.38,.5,sz*bw*.38));
      if(b) add(mesh(cyl(.09+.025*b,.09+.025*b,.12),Gb,0,.17,-bw/2-.05,H));
      if(b>=4) for(const s of [-1,1]) add(mesh(box(.07,.07,.4),Gb,s*(bw/2+.05),.04,.02));
      if(b>=5) add(mesh(box(bw+.2,.05,.12),Gb,0,.36,-.1));
      if(c){ const mh=.16*c; add(mesh(cyl(.022,.022,mh),S,-.13,.3+mh/2,-.12)); add(mesh(ball(.05),Gc,-.13,.32+mh,-.12)); top=Math.max(top,.4+mh);
        if(c>=2){ const dish=add(mesh(new THREE.ConeGeometry(.13,.08,10,1,true),M(PP(2),{roughness:.6,metalness:.3,side:THREE.DoubleSide}),.12,.42,-.1)); dish.rotation.x=-2.2; }
        if(c>=3) add(mesh(cyl(.04,.04,.3),S,0,.32,.2,H));
        if(c>=4){ const dish=add(mesh(new THREE.ConeGeometry(.1,.07,10,1,true),M(PP(2),{roughness:.6,metalness:.3,side:THREE.DoubleSide}),-.02,.5,-.2)); dish.rotation.x=-2.4; }
        if(c>=5){ const rg=add(mesh(new THREE.TorusGeometry(.17,.02,6,20),Gc,-.13,.3+mh,-.12)); rg.rotation.x=H; spins.push(rg); } }
      if(d){ add(mesh(cyl(r+.04+.02*d,r+.02,.1),Gd,0,.17,len+.04,H));
        for(let i=0;i<d;i++) add(mesh(ball(.065),Gd,(i-(d-1)/2)*.13,.36,-.08-Math.abs(i-(d-1)/2)*.03));
        if(d>=4) for(const s of [-1,1]){ add(mesh(box(.12,.12,.34),Gd,s*(bw/2+.1),.1,.0)); add(mesh(cone(.06,.14,6),S,s*(bw/2+.1),.1,.24,H)); }
        if(d>=5){ add(mesh(cone(.13,.34,8),Gd,0,.58,-.02)); top=Math.max(top,.8); } }
      mz = .17; mlen = len+.08;
    }
    if(type==='flak'){                                                            // Flak: steil gerichtete Rohre auf einer Drehlafette
      const n = a>=3?4:2, r = .028+b*.007, len = .5+c*.05+a*.02, el=.55;
      add(mesh(cyl(.22,.27,.07),S,0,.035,0)); add(mesh(box(.3,.14,.4),C,0,.14,-.04)); for(const sx of [-1,1]){ add(mesh(box(.045,.3,.28),C2,sx*.19,.26,-.02)); add(mesh(box(.025,.3,.26),C2,sx*.3,.32,.14)); }
      bg.position.set(0,.33,0); bg.rotation.x=-el; for(let i=0;i<n;i++) bar(r,len,((i%2)-.5)*.13,i>1?.085:0,A); bg.add(mesh(box(.3,.16,.22),C2,0,.03,0));
      for(let i=0;i<1+Math.min(3,a);i++) add(mesh(cyl(.07,.07,.05,10),A,-.24,.12+i*.055,-.2));                                           // Munitionstrommeln
      add(mesh(box(.12,.1,.16),A,.22,.12,-.2)); add(mesh(cyl(.012,.012,.2,5),S,.22,.27,-.2));                                             // Richtsitz
      if(b>=2) for(let i=0;i<n;i++){ const fh=mesh(cyl(r+.025,r+.012,.1,8),Gb,((i%2)-.5)*.13,i>1?.085:0,len+.1,H); bg.add(fh); }
      if(c){ add(mesh(box(.46,.04,.04),S,0,.5,-.16)); for(const sx of [-1,1]) add(mesh(ball(.035),Gc,sx*.23,.5,-.16)); top=.62; if(c>=3){ const dish=add(mesh(new THREE.ConeGeometry(.12,.07,10,1,true),M(PP(2),{side:THREE.DoubleSide,metalness:.3}),-.02,.62,-.22)); dish.rotation.x=-2.3; top=.8; } }
      if(d){ for(let i=0;i<Math.min(5,d+1);i++) add(mesh(cyl(.03,.03,.14,6),Gd,-.12+i*.06,.08,-.3)); if(d>=4) add(mesh(box(.34,.06,.1),Gd,0,.03,-.3)); }
      mz = .33+Math.sin(el)*(len+.08); mlen = Math.cos(el)*(len+.08); top = Math.max(top,.42+Math.sin(el)*len);
    }
    if(type==='pak'){                                                             // Panzerjägerkanone: tief geduckt hinter einem dreiteiligen Kasemattenschild, langes Rohr mit Doppelkammer-Mündungsbremse
      const two=b>=5, gx=two?.075:0, len=.8+a*.075+c*.04, r=(.04+a*.008)*(two?.88:1), Dk=M(0x1c1f1a,{roughness:.9}), DM=M(0x2a2a27,{tex:'metal',roughness:.9}), by=.27, shH=.36+a*.012, sy=.31;
      add(mesh(cyl(.21,.25,.06,seg(14)),S,0,.03,0));
      for(const sx of [-1,1]){ const tr=add(mesh(box(.055,.06,.62),A,sx*.2,.07,-.35)); tr.rotation.y=-sx*.42; const sp=add(mesh(box(.15,.11,.03),S,sx*.33,.05,-.63)); sp.rotation.y=-sx*.42; if(HI) add(mesh(cyl(.012,.012,.1,5),S,sx*.33,.11,-.6)); }      // Holme mit Erdspornen
      add(mesh(box(.26+gx*2,.14,.34),C,0,.15,-.02));
      { const mid=add(mesh(box(.3+gx*2,shH,.035),C2,0,sy,.2)); mid.rotation.x=-.3;                                                       // Kasemattenschild: Mittelplatte, zwei Flügel, Dachkante, Rohrblende
        for(const sx of [-1,1]){ const w=new THREE.Group(); w.position.set(sx*(.15+gx),0,.2); w.rotation.y=sx*.62; head.add(w); const p=mesh(box(.3,shH,.03),C2,sx*.15,sy,0); p.rotation.x=-.3; w.add(p); w.add(mesh(box(.3,.035,.035),A,sx*.15,sy-shH/2+.03,.03)); if(a>=2){ const p2=mesh(box(.22,shH*.55,.02),S,sx*.15,sy+.02,.025); p2.rotation.x=-.3; w.add(p2); } }
        const rf=add(mesh(box(.34+gx*2,.03,.16),C2,0,sy+shH*.47,.085)); rf.rotation.x=.12; add(mesh(box(.17+gx*2,.15,.07),A,0,by,.225)); if(HI) for(const sx of [-1,1]) add(mesh(box(.05,.03,.012),Dk,sx*(.11+gx),sy+.07,.2)).rotation.x=-.3; }
      for(const q of (two?[-1,1]:[0])){ const x=q*gx; bar(r,len,x,by,A);
        for(const z of [len+.1,len+.2]) bg.add(mesh(box(r*4.6,r*2.5,.05),DM,x,by,z)); bg.add(mesh(cyl(r*1.25,r*1.25,.16,8),DM,x,by,len+.15,H)); bg.add(mesh(cyl(r*.7,r*.7,.006),M(0x050505),x,by,len+.228,H));      // Doppelkammer-Mündungsbremse
        bg.add(mesh(cyl(r*1.6,r*1.7,.2,seg(10)),A,x,by,.2,H));
        if(a>=2) bg.add(mesh(cyl(r+.02,r+.02,.2,8),Ga,x,by,len*.45,H)); if(a>=4) bg.add(mesh(cyl(r+.032,r+.032,.13,8),Ga,x,by,len*.68,H)); if(a>=5) for(let k=0;k<3;k++) bg.add(mesh(new THREE.TorusGeometry(r+.012,.01,5,10),Ga,x,by,len*.82+k*.045));
        if(d) bg.add(mesh(cyl(r+.04,r+.03,.07,8),Gd,x,by,len+.045,H)); }
      bg.add(mesh(box(.14+gx*2,.14,.2),DM,0,by,-.05)); bg.add(mesh(cyl(.022,.022,.3,6),S,0,by+r+.035,.2,H)); if(HI) bg.add(mesh(box(.02,.07,.02),Dk,.09+gx,by+.07,-.08));      // Verschluss, Rücklaufbremse
      add(mesh(box(.1,.02,.1),Dk,-.18,.2,-.2)); add(mesh(cyl(.012,.012,.12,5),S,-.18,.14,-.2)); if(HI){ const hw=add(mesh(new THREE.TorusGeometry(.04,.008,4,10),S,-.16,.24,.02)); hw.rotation.y=H; }      // Richtsitz, Handrad
      for(let i=0;i<b;i++){ add(mesh(cyl(.026,.026,.14,7),Gb,.3,.07,-.2-i*.062)); add(mesh(cone(.026,.05,7),S,.3,.165,-.2-i*.062)); }                                         // Schnelllader: Granaten, Ladeschale, Trommel
      if(b>=2) bg.add(mesh(box(.07,.02,.2),S,0,by-.06,-.24)); if(b>=3){ bg.add(mesh(cyl(.085,.085,.1,10),Gb,0,by+.01,-.2,H)); for(let i=0;i<5;i++){ const an=i/5*TAU; bg.add(mesh(cyl(.018,.018,.012,6),Dk,Math.cos(an)*.05,by+.01+Math.sin(an)*.05,-.255,H)); } }
      if(c){ bg.add(mesh(cyl(.024,.024,.2,6),S,-.08-gx,by+.11,.05,H)); bg.add(mesh(cyl(.03,.03,.02,8),Gc,-.08-gx,by+.11,.16,H)); }                                               // Zieloptik: Fernrohr, Entfernungsmesser, Wärmebild, Antenne
      if(c>=2){ add(mesh(box(.5+gx*2,.035,.035),Gc,0,sy+shH*.5+.04,.07)); for(const sx of [-1,1]) add(mesh(cyl(.026,.026,.03,8),Dk,sx*(.25+gx),sy+shH*.5+.04,.09,H)); }
      if(c>=3){ add(mesh(box(.09,.08,.08),Gc,.13+gx,sy+shH*.5+.1,.03)); add(mesh(cyl(.024,.024,.012,8),M(0xff3b3b,{emissive:0xff3b3b,emissiveIntensity:1.1}),.13+gx,sy+shH*.5+.1,.075,H)); }
      if(c>=4){ add(mesh(cyl(.006,.006,.3,4),S,-.2-gx,sy+shH*.5+.18,.02)); if(c>=5){ const ds=add(mesh(new THREE.ConeGeometry(.07,.04,10,1,true),M(0x8a8f88,{metalness:.5,roughness:.45,side:THREE.DoubleSide}),-.1,sy+shH*.5+.13,.0)); ds.rotation.x=-2.2; } }
      for(let i=0;i<Math.min(4,d);i++){ const q=add(mesh(cyl(.034,.034,.15,8),Gd,-.3,.045+Math.floor(i/2)*.068,-.24-(i%2)*.075)); q.rotation.z=H; add(mesh(cone(.034,.05,8),M(0xc2412d,{roughness:.6}),-.3+.1,.045+Math.floor(i/2)*.068,-.24-(i%2)*.075)).rotation.z=-H; }      // Sprenggranaten
      if(d>=3){ add(mesh(box(.2,.11,.14),WOOD,-.02,.06,-.42)); add(mesh(box(.205,.03,.145),Gd,-.02,.07,-.42)); }
      mz = by; mlen = len+.26; top = sy+shH*.5+(c>=3?.16:c>=2?.08:.04);
    }
    if(type==='tesla'){                                                           // Blitzwerfer: Kupferspule mit Kugelelektrode
      const hgt = .5+c*.05+a*.03, El = M(0xbfe8ff,{emissive:0x6fc8ff,emissiveIntensity:1.1}), Cu = M(0xb87333,{metalness:.7,roughness:.35}), Wh = M(0xe6e2d6,{roughness:.5});
      add(mesh(cyl(.2,.26,.1),A,0,.05,0)); add(mesh(cyl(.05,.07,hgt),S,0,.1+hgt/2,0));
      const rings = 4+Math.min(3,c+Math.floor(a/2)); for(let i=0;i<rings;i++){ const rg=add(mesh(new THREE.TorusGeometry(.17-i*.014,.02,6,16),Cu,0,.2+i*(hgt-.14)/rings,0)); rg.rotation.x=H; }
      add(mesh(ball(.085+a*.012),El,0,.15+hgt,0)); for(let i=0;i<3;i++){ const an=i/3*TAU; add(mesh(cyl(.035,.045,.08,8),Wh,Math.sin(an)*.2,.14,Math.cos(an)*.2)); }
      for(let i=0;i<(b?b+2:0);i++){ const an=i/(b+2)*TAU, pr=add(mesh(cone(.018,.16,5),S,Math.sin(an)*.1,.15+hgt,Math.cos(an)*.1)); pr.rotation.set(Math.cos(an)*1.1,0,-Math.sin(an)*1.1); }
      for(let i=0;i<Math.min(4,d);i++){ const an=i*H+H/2; add(mesh(box(.1,.16,.1),Gd,Math.sin(an)*.25,.18,Math.cos(an)*.25)); add(mesh(cyl(.012,.012,.08,5),S,Math.sin(an)*.25,.3,Math.cos(an)*.25)); }
      if(a>=3) add(mesh(new THREE.TorusGeometry(.13,.014,6,16),S,0,.15+hgt,0)).rotation.x=H;
      mz = .15+hgt; mlen = 0; top = .3+hgt;
    }
    if(type==='rapid'){                                                           // Gatling: schlanke, drehende Rohrbündel in einer Gabel-Lafette, Verschlusskasten mit Motor, Munitionsgurt
      const Dk = M(0x1c1f1a,{roughness:.9}), Br = M(THEME.gold,{metalness:.6,roughness:.4}), Can = M(0x4a5236,{roughness:.8,tex:'metal'});
      const nb = Math.min(4,d+1), n = b ? Math.max(3,6-b) : Math.min(nb>1?6:8,6+Math.floor(a/2)), rb = (b ? .017+b*.0045 : .0125)*(nb>2?.85:1), R = (.032+n*.004+rb*.8)*(nb>2?.85:1), len = .46+a*.045+b*.03;
      const gx = nb===1?0:R+.035, gy = nb>2?R+.03:0, W = nb===1?R*2+.06:(gx+R)*2+.04, cy = .31+gy, pos = nb===1?[[0,0]]:nb===2?[[-gx,0],[gx,0]]:nb===3?[[-gx,-gy],[gx,-gy],[0,gy]]:[[-gx,-gy],[gx,-gy],[-gx,gy],[gx,gy]];
      add(mesh(cyl(.2,.25,.07),S,0,.035,0)); add(mesh(cyl(.07,.1,.13),A,0,.13,0));                                                             // Drehkranz, Sockel
      add(mesh(box(W+.1,.035,.14),A,0,.19,0)); for(const sx of [-1,1]) add(mesh(box(.035,.2+gy*2,.15),C2,sx*(W/2+.035),.29+gy,0));             // Gabel-Lafette
      add(mesh(box(W+.02,.15+gy*1.6,.2),C,0,cy,-.13)); add(mesh(cyl(.055+a*.006,.055+a*.006,.13+a*.01,10),A,W/4,cy,-.29,H)); add(mesh(cyl(.02,.02,.05,6),S,W/4,cy,-.37,H));   // Verschlusskasten mit Motor
      for(const sx of [-1,1]){ const sh=add(mesh(box(.1+(b>=3?.05:0),.2+gy*1.4+(b>=3?.05:0),.022),b>=3?S:C2,sx*(W/2+.1),cy+.01,.1)); sh.rotation.y=sx*.25; }      // Schutzschilde links und rechts der Läufe
      const rots=[]; for(const [px,py] of pos){ const rot=new THREE.Group(); rot.position.set(px,cy+py,0); head.add(rot); rots.push(rot);
        for(let i=0;i<n;i++){ const an=i/n*TAU; rot.add(mesh(cyl(rb,rb,len,6),Dk,Math.cos(an)*R,Math.sin(an)*R,len/2+.1,H)); if(b) rot.add(mesh(cyl(rb+.011,rb+.011,.055,6),S,Math.cos(an)*R,Math.sin(an)*R,len+.1,H)); }      // Läufe, Panzerbrecher mit Mündungsbremsen
        for(const z of [.2,len*.62+.1,len+.06]) rot.add(mesh(cyl(R+rb+.007,R+rb+.007,.022,12),S,0,0,z,H)); rot.add(mesh(cyl(R+rb+.02,R+rb+.02,.1,12),A,0,0,.07,H)); rot.add(mesh(cyl(.012,.012,len,5),S,0,0,len/2+.1,H));   // Halteringe, Trommel, Achse
        if(c){ const fs=mesh(new THREE.ConeGeometry(R+rb+.022,.07,10,1,true),M(0x2a2c28,{side:THREE.DoubleSide,roughness:.5,metalness:.5}),0,0,len+.14); fs.rotation.x=-H; rot.add(fs); } }                           // Brandsatz: Flammendämpfer
      head.userData.spinZ = rots[0]; head.userData.spinZs = rots;
      { const bx=-(W/2+.2); add(mesh(box(.14,.17,.2),Can,bx,.105,-.06)); add(mesh(box(.15,.02,.21),S,bx,.2,-.06)); if(HI) for(let i=0;i<5;i++){ const t=i/4; add(mesh(box(.055,.03,.075),Br,bx+t*(.2+W/2-.02),.23+Math.sin(t*Math.PI)*.08+t*(cy-.22),-.08)); } }   // Munitionskasten mit Gurt
      if(a>=2) for(let i=0;i<Math.min(4,a);i++) add(mesh(box(W+.04,.012,.2),S,0,cy-.05+i*.03,-.13));                                           // Minigun: Kühlrippen
      if(a>=4){ const bx=W/2+.2; add(mesh(box(.14,.17,.2),Can,bx,.105,-.06)); add(mesh(box(.15,.02,.21),S,bx,.2,-.06)); }                      // zweiter Munitionskasten
      if(b){ add(mesh(box(W*.7,.06,.16),Gb,0,cy+.1+gy*.8,-.13)); if(b>=4) add(mesh(box(W+.14,.05,.1),S,0,.21,.08)); }                         // Panzerbrecher: schwerer Verschluss
      if(c){ for(let i=0;i<(c>=4?2:1);i++){ const tx=(i?-1:1)*(W/2-.02); add(mesh(cyl(.05,.05,.2,10),M(0x8a2c22,{roughness:.6,metalness:.3}),tx,cy+.02,-.3)); add(mesh(ball(.05),M(0x8a2c22,{roughness:.6,metalness:.3}),tx,cy+.12,-.3)); add(mesh(cyl(.008,.008,.2,4),Dk,tx*.6,cy+.05,-.2,H)); }   // Brandsatz: Brennstofftank mit Leitung
        if(c>=5) for(const rot of rots) rot.add(mesh(cone(.02,.07,5),M(0xff7a2e,{emissive:0xff7a2e,emissiveIntensity:.9}),0,-(R+rb+.03),len+.16,H)); }
      if(d>=2) add(mesh(box(.05,.05,.1),Gd,0,cy+gy+R+.09,-.1)); if(d>=4){ add(mesh(cyl(.008,.008,.18,5),S,0,cy+gy+R+.2,-.1)); add(mesh(ball(.022),Gd,0,cy+gy+R+.3,-.1)); }      // Mehrfachziel: Zielrechner, Antenne
      mz = cy; mlen = len+.12; top = cy+gy+R+.2;
    }
    if(type==='mortar'){                                                          // Mörser: schlankes Steilrohr auf Bodenplatte mit Zweibein, in einer Sandsackstellung
      const n = b>=4?3:b>=2?2:1, r = (.042+a*.011)*(n>1?.86:1), len = .5+a*.05+d*.02, el = d?1.16:1.02, wheel = a>=4, Dk = M(0x1c1f1a,{roughness:.9}), Y = new THREE.Vector3(0,1,0);
      const strut = (p,q,rad,mat) => { const dv=q.clone().sub(p), m=mesh(cyl(rad,rad,dv.length(),6),mat); m.position.copy(p).addScaledVector(dv,.5); m.quaternion.setFromUnitVectors(Y,dv.normalize()); return add(m); };
      const ringR = Math.min(.34,(br-.075)/(1+mx*.055));                                                              // Ring bleibt auch bei grossem Kaliber auf dem Sockel
      if(!lv.sub) for(let i=0;i<6;i++){ const an=i/6*TAU+.5; if(i===4) continue; const sb=add(mesh(box(.2,.09,.115),SAND,Math.sin(an)*ringR,.045,Math.cos(an)*ringR)); sb.rotation.y=an; }   // lockerer Sandsackring, hinten offen; in einer Fusion keiner
      add(mesh(cyl(.15+a*.018,.17+a*.018,.035,10),S,0,.018,-.06)); add(mesh(cyl(.05,.07,.05,8),A,0,.05,-.06));                                         // Bodenplatte mit Kugelpfanne
      bg.position.set(0,.05,-.06); bg.rotation.x=-el;
      const BK=M(0x050505,{roughness:1}), z0=.08;
      for(let i=0;i<n;i++){ const x=(i-(n-1)/2)*(r*2+.035), rm=r*.9;                                                                 // Rohr: verjüngt, mit Bodenstück, Verstärkungsringen, Mündungswulst und dunkler Seele
        bg.add(mesh(cyl(rm,r*1.04,len),A,x,0,z0+len/2,H)); bg.add(mesh(ball(r*1.22),S,x,0,z0-.005)); bg.add(mesh(cyl(r+.016,r+.02,.05),S,x,0,z0+.045,H));
        for(const u of [.42,.72]) bg.add(mesh(cyl(r+.008,r+.008,.022),M(0x565a52,{tex:'metal',roughness:.7}),x,0,z0+len*u,H)); if(a>=2) bg.add(mesh(cyl(r+.014,r+.014,.07),S,x,0,z0+len*.22,H));
        bg.add(mesh(cyl(rm+.014,rm+.006,.04),M(0x2a2a27,{tex:'metal',roughness:.9}),x,0,z0+len-.01,H)); bg.add(mesh(cyl(rm*.74,rm*.74,.006),BK,x,0,z0+len+.011,H));
        if(HI&&i===0){ const hd=mesh(new THREE.TorusGeometry(.035,.007,4,8,Math.PI),S,x-r-.004,0,z0+len*.57); hd.rotation.set(0,0,H); hd.rotation.y=H; bg.add(hd); }                         // Tragegriff
      }
      { const L=.08+len*.62, P=new THREE.Vector3(0,.05+Math.sin(el)*L,-.06+Math.cos(el)*L), w=.19+n*.03;                                                // Zweibein mit Richtspindel
        for(const sx of [-1,1]){ strut(P.clone().add(new THREE.Vector3(sx*.03,0,0)),new THREE.Vector3(sx*w,.01,P.z+.14),.014,S); add(mesh(cyl(.03,.035,.02,6),S,sx*w,.01,P.z+.14)); }
        strut(new THREE.Vector3(-w*.55,P.y*.45,P.z+.08),new THREE.Vector3(w*.55,P.y*.45,P.z+.08),.009,S); add(mesh(box(.07+n*.06,.035,.045),A,0,P.y,P.z)); add(mesh(cyl(.012,.012,.1,5),S,.06+n*.03,P.y,P.z)).rotation.z=H; }
      if(!lv.sub && !b){ add(mesh(box(.17,.085,.12),WOOD,.27,.043,-.2)); } if(!lv.sub && !b) for(let i=0;i<2;i++){ add(mesh(cyl(.024,.024,.09,6),M(0x55624a,{roughness:.7}),.24+i*.06,.14,-.22)); add(mesh(cone(.024,.045,6),S,.24+i*.06,.205,-.22)); }      // Munitionskiste mit Granaten
      if(wheel){ for(const sx of [-1,1]){ const w=add(mesh(cyl(.13,.13,.06,10),Dk,sx*.27,.13,-.06)); w.rotation.z=H; add(mesh(cyl(.05,.05,.07,6),S,sx*.27,.13,-.06)).rotation.z=H; } add(mesh(cyl(.02,.02,.56,6),S,0,.13,-.06)).rotation.z=H; add(mesh(box(.05,.04,.42),A,0,.04,-.3)); }   // Radlafette des schweren Mörsers
      if(b){ add(mesh(box(.12,.03,.3),Gb,-.3,.1,-.05)); for(const z of [-.18,.08]) add(mesh(box(.1,.1,.03),A,-.3,.05,z)); for(let i=0;i<Math.min(5,b+1);i++){ const gr=add(mesh(cyl(.024,.024,.1,6),M(0x55624a,{roughness:.7}),-.3,.14,-.16+i*.055)); gr.rotation.z=H; } }                  // Ladegestell
      if(c){ for(let i=0;i<Math.min(4,c);i++) add(mesh(ball(.028),Gc,-.08+(i%2)*.06,.03,-.3+Math.floor(i/2)*.06)); if(c>=3) for(let i=0;i<3;i++) bg.add(mesh(cyl(.016,.016,.12,5),Gc,Math.cos(i*2.1)*(r+.02),Math.sin(i*2.1)*(r+.02),len*.78,H)); }       // Streugranaten
      if(d){ const st=mesh(cyl(.006,.006,.09,4),S,r+.045,0,len*.55); st.rotation.z=H; bg.add(st); const rs=mesh(new THREE.TorusGeometry(.04,.007,4,12),Gd,r+.09,0,len*.55); bg.add(rs);                                                            // Ringvisier
        if(d>=3){ add(mesh(cyl(.012,.012,.3,5),S,.22,.15,.2)); const dish=add(mesh(new THREE.ConeGeometry(.1,.06,10,1,true),M(PP(3),{roughness:.6,metalness:.3,side:THREE.DoubleSide}),.22,.33,.2)); dish.rotation.x=-2.2; if(d>=5) spins.push(dish); } }
      mz = .05+Math.sin(el)*(len+.1); mlen = -.06+Math.cos(el)*(len+.1); top = mz+.06;
    }
    if(type==='frost'){      // Störsender: Elektronikschrank auf Drehkranz, davor eine Richtantenne, die auf den Gegner zielt. Je Pfad: Reflektor und Antennenfelder, Isolatoren mit Funkenhörnern, Sendemast, Kupferspulen mit EMP-Kuppel
      const CE=M(T.color,{emissive:T.color,emissiveIntensity:.8,roughness:.3}), OLV=M(0x4d5a47,{tex:'metal',roughness:.7}), DKm=M(0x23282c,{roughness:.8}), Cu=M(0xb87333,{metalness:.7,roughness:.35}), Wt=M(0xe8e4d4,{roughness:.6}), Ye=M(0xd9b23a,{roughness:.6}), Rdl=M(0xff5a4a,{emissive:0xff5a4a,emissiveIntensity:1});
      const ay=.44, L=.5+a*.03+c*.02, z0=.04;
      add(mesh(cyl(.2,.25,.07),A,0,.035,0)); add(mesh(box(.3,.24,.26),OLV,0,.19,-.14)); add(mesh(box(.32,.03,.28),DKm,0,.325,-.14));                                  // Drehkranz, Schrank mit Dach
      if(HI){ for(const sx of [-1,1]) for(let i=0;i<4;i++) add(mesh(box(.006,.018,.2),DKm,sx*.152,.12+i*.045,-.14)); for(let i=0;i<3;i++) add(mesh(ball(.013),i?CE:Rdl,.09-i*.05,.27,-.006)); add(mesh(box(.12,.07,.006),M(0x0d1418,{roughness:.3}),-.06,.17,-.008)); }      // Lüftungsschlitze, Leuchten, Anzeige
      add(mesh(box(.06,ay-.06,.06),S,0,(ay-.06)/2+.07,.05)); add(mesh(box(.1,.05,.09),DKm,0,ay,.05));                                                              // Antennenträger mit Schwenkkopf
      { const sp=new THREE.Group(); sp.position.set(-.09,.36,-.07); sp.add(mesh(box(.14,.016,.03),S)); sp.add(mesh(cyl(.012,.012,.04,6),S,0,-.02,0)); head.add(sp); spins.push(sp); }      // kleiner Drehbalken auf dem Dach
      const yagi=(y,len,w0)=>{ bg.add(mesh(box(.022,.022,len),S,0,y,z0+len/2)); const ne=5+Math.min(2,Math.floor(mx/2)); for(let i=0;i<ne;i++){ const u=i/(ne-1), w=w0-(w0*.58)*u, z=z0+.05+u*(len-.07); bg.add(mesh(box(w,.012,.012),i===1?CE:S,0,y,z)); if(a>=3) bg.add(mesh(box(.012,w*.8,.012),S,0,y,z+.012)); } bg.add(mesh(ball(.028),CE,0,y,z0+len+.01)); };
      yagi(ay,L,.36);
      if(a>=1){ const rf=mesh(new THREE.ConeGeometry(.15+a*.02,.07,seg(14),1,true),M(0x8a8f88,{metalness:.5,roughness:.45,side:THREE.DoubleSide,tex:'metal'}),0,ay,z0+.03); rf.rotation.x=-H; bg.add(rf); }      // Dauerstörung: Reflektor, ab III Doppelantenne mit Rauschringen, ab V Antennenfelder
      if(a>=3){ yagi(ay+.16,L*.8,.28); bg.add(mesh(box(.02,.16,.02),S,0,ay+.08,z0+.1)); for(const u of [.5,.8]) bg.add(mesh(new THREE.TorusGeometry(.06,.01,5,14),CE,0,ay,z0+L*u)); }
      if(a>=5) for(const sx of [-1,1]){ const pn=new THREE.Group(); pn.position.set(sx*.27,ay+.02,z0+.1); pn.rotation.y=sx*.4; pn.add(mesh(box(.18,.24,.02),DKm)); for(let i=0;i<9;i++) pn.add(mesh(box(.03,.04,.008),CE,(i%3-1)*.05,(Math.floor(i/3)-1)*.07,.012)); pn.add(mesh(box(.012,.012,.12),S,-sx*.12,0,-.05)); bg.add(pn); }
      if(b>=1){ const st=(x)=>{ const n=2+Math.min(b,3); for(let i=0;i<n;i++){ add(mesh(cyl(.05-i*.004,.05-i*.004,.014,10),Wt,x,.35+i*.03,-.2)); add(mesh(cyl(.02,.02,.03,6),DKm,x,.365+i*.03,-.2)); } add(mesh(ball(.034+b*.004),M(0xbfe6ff,{emissive:0x7fc4ff,emissiveIntensity:1}),x,.36+n*.03,-.2)); }; st(.09); if(b>=5) st(-.09);      // Überspannung: Isolatorstapel, ab III Funkenhörner, ab V Kupferring
        if(b>=3){ for(const sx of [-1,1]){ const hn=mesh(cyl(.007,.007,.16,5),Cu,sx*.035,ay+.07,z0+L+.02); hn.rotation.z=-sx*.42; bg.add(hn); } bg.add(mesh(ball(.02),M(0xffffff,{emissive:0xbfe6ff,emissiveIntensity:1.4}),0,ay+.03,z0+L+.02)); }
        if(b>=5) bg.add(mesh(new THREE.TorusGeometry(.1,.016,6,18),Cu,0,ay,z0+L-.03)); }
      if(c>=1){ const mh=.3+c*.09, my=.34; add(mesh(cyl(.012,.016,mh,6),S,0,my+mh/2,-.24)); if(c>=3) for(const sx of [-1,1]){ const gw=add(mesh(cyl(.003,.003,mh*.9,4),DKm,sx*.07,my+mh*.42,-.24)); gw.rotation.z=sx*.18; }      // Breitband: Sendemast mit drehenden Dipolen, Peitschenantennen, ab V Ringstrahler und Warnlicht
        const sp=new THREE.Group(); sp.position.set(0,my+mh,-.24); for(let i=0;i<2;i++){ const dp=mesh(box(.28+c*.03,.012,.012),S); dp.rotation.y=i*H; sp.add(dp); } if(c>=3) for(let i=0;i<2;i++){ const dp=mesh(box(.2,.012,.012),CE,0,-.1,0); dp.rotation.y=i*H+.78; sp.add(dp); }
        if(c>=5){ const rg=mesh(new THREE.TorusGeometry(.13,.012,5,20),CE,0,-.05,0); rg.rotation.x=H; sp.add(rg); sp.add(mesh(ball(.022),Rdl,0,.04,0)); } head.add(sp); spins.push(sp);
        for(let i=0;i<Math.min(2,c);i++) add(mesh(cyl(.004,.004,.26,4),S,(i?-1:1)*.14,.46,-.02)); }
      if(d>=1){ for(let i=0;i<2+d;i++) bg.add(mesh(new THREE.TorusGeometry(.055+d*.004,.012,5,14),Cu,0,ay,z0+.1+i*.04));                                              // EMP: Kupferspulen, ab III Kondensatoren, ab V leuchtende Kuppel
        if(d>=3) for(const sx of [-1,1]){ add(mesh(box(.07,.15,.14),Gd,sx*.2,.14,.03)); add(mesh(box(.074,.02,.144),Ye,sx*.2,.2,.03)); add(mesh(cyl(.01,.01,.12,5),DKm,sx*.12,.2,.03)).rotation.z=H; }
        if(d>=5){ bg.add(mesh(new THREE.SphereGeometry(.1,seg(14),seg(8),0,TAU,0,H),M(T.color,{emissive:T.color,emissiveIntensity:1.1,transparent:true,opacity:.75}),0,ay+.04,z0+.2)); for(let i=0;i<4;i++){ const an=i*H+.78; bg.add(mesh(cyl(.008,.008,.1,5),Cu,Math.cos(an)*.09,ay+.06,z0+.2+Math.sin(an)*.09)); } } }
      mz = ay; mlen = z0+L; top = Math.max(ay+.16+(a>=3?.16:0)+(a>=5?.02:0), c?.34+.3+c*.09+.08:0, b?.5+Math.min(b,3)*.03:0);
    }
    if(type==='sniper'){      // Scharfschützennest: offene Plattform, Schütze liegt hinter dem Gewehr, Tarnnetz nur noch als Rückwand. So sieht man von oben, was die Ausbauten ändern
      const r = .032+a*.011, len = .66+a*.06+c*.07, nb = b>=5?3:b>=3?2:1, ry=.15, gap=r*2+.035;
      const GD = M(THEME.gold,{metalness:.6,roughness:.3,emissive:THEME.gold,emissiveIntensity:.3}), GH=M(0x4a5a34,{roughness:1}), GH2=M(0x6a7448,{roughness:1}), Dk=M(0x1c1f1a,{roughness:.9}), Gl=M(0x9fd0e8,{roughness:.15,metalness:.5}), Sk=M(0xc79a6e,{roughness:.8});
      for(const sx of [-1,1]) for(const sz of [-1,1]){ const sb=mesh(box(.2,.09,.12),SAND,sx*(br-.1),bh+.045,sz*(br-.02)); g.add(sb); if(sz>0){ const s2=mesh(box(.12,.09,.2),SAND,sx*(br-.0),bh+.045,br-.2); g.add(s2); } }      // Sandsäcke an den Ecken der Plattform
      { const tz=-.2; add(mesh(box(.17,.085,.28),GH,.0,.085,tz)); for(const sx of [-1,1]){ const lg=add(mesh(box(.065,.06,.26),GH,sx*.07,.07,tz-.25)); lg.rotation.y=sx*.22; add(mesh(box(.06,.05,.1),Dk,sx*.1,.06,tz-.39)); const ar=add(mesh(box(.05,.05,.2),GH,sx*.1,.1,tz+.2)); ar.rotation.y=-sx*.5; }      // liegender Schütze im Tarnanzug
        add(mesh(ball(.062),Sk,0,.17,tz+.19)); add(mesh(ball(.07),GH,0,.19,tz+.17)).scale.set(1,.8,1.1); if(HI) for(let i=0;i<6;i++){ const pt=add(mesh(box(.07,.02,.08),i%2?GH2:M(0x3a472a,{roughness:1}),((i*37)%7-3)*.025,.132+(i%2)*.006,tz-.1+((i*53)%9)*.03)); pt.rotation.y=i; } }
      { const nt=add(mesh(box(.5,.02,.26),GH,0,.3,-.47)); nt.rotation.x=.75; for(const sx of [-1,1]) add(mesh(box(.02,.36,.02),S,sx*.23,.18,-.4)); if(HI) for(let i=0;i<4;i++){ const pt=add(mesh(box(.12,.022,.1),i%2?GH2:M(0x3a472a,{roughness:1}),(i-1.5)*.12,.305+(i%2)*.03,-.47+(i%2)*.04)); pt.rotation.x=.75; } }      // Tarnnetz als Rückwand
      for(let i=0;i<nb;i++){ const x=(i-(nb-1)/2)*gap; bar(r,len,x,ry,A); bg.add(mesh(cyl(r*.7,r*.7,.006),M(0x050505),x,ry,len+.083,H)); }
      bg.add(mesh(box(.075+(nb-1)*gap+a*.01,.085+a*.008,.3),A,0,ry,.0)); bg.add(mesh(box(.05+(nb-1)*gap*.6,.07,.2),WOOD,0,ry-.01,-.22)); bg.add(mesh(box(.06+(nb-1)*gap*.6,.09,.03),Dk,0,ry-.01,-.33));      // Verschlussgehäuse, Schaft, Schulterkappe
      { const sr=d?.04:.028, sl=d?.26:.2; bg.add(mesh(cyl(sr,sr,sl),d?GD:Dk,0,ry+.085+a*.006,.02,H)); bg.add(mesh(cyl(sr*1.25,sr*1.25,.03),d?GD:Dk,0,ry+.085+a*.006,.02+sl/2,H)); bg.add(mesh(cyl(sr*1.05,sr*1.05,.006),Gl,0,ry+.085+a*.006,.036+sl/2,H)); for(const z of [-.04,.08]) bg.add(mesh(box(.02,.04,.02),Dk,0,ry+.05,z)); }      // Zielfernrohr
      if(a<4) for(const sx of [-1,1]){ const lg=mesh(box(.014,.2,.014),S,sx*.07,ry-.07,len*.62); lg.rotation.z=sx*.5; bg.add(lg); }                                                      // Zweibein
      for(let i=0;i<a;i++) add(mesh(box(.1+r*2+(nb-1)*gap,.07+r,.05),Ga,0,ry,len+.05-i*.085));                                                                                          // Hochkaliber: Mündungsbremse wächst, ab III Rückstosskufen, ab IV Dreibein, ab V Railgun
      if(a>=3){ for(const sx of [-1,1]) add(mesh(box(.03,.03,.34),S,sx*(.07+r),.02,.1)); add(mesh(box(.16+r*2,.1,.12),Ga,0,ry,-.04)); }
      if(a>=4) for(const s of [-1,1]){ const lg=add(mesh(box(.035,.3,.035),S,s*.15,.06,len*.55)); lg.rotation.z=s*.6; }
      if(a>=5){ for(const sx of [-1,1]) add(mesh(box(.022,.06,len*.8),M(0x7fd0ff,{emissive:0x4aa8ff,emissiveIntensity:1.1}),sx*(r+.05+(nb-1)*gap/2),ry,len*.5+.12)); for(let i=0;i<3;i++) add(mesh(new THREE.TorusGeometry(r+.08+(nb-1)*gap/2,.02,6,16),Ga,0,ry,.3+i*.2)); add(mesh(box(.14,.12,.16),Ga,.2,.07,-.08)); }
      if(b>=1){ const mg=add(mesh(box(.05,.13,.09),Gb,0,ry-.1,.05)); mg.rotation.x=.25; }                                                                                                 // Halbautomatik: Magazin, ab III Zwillingslauf mit Trommel, ab V Drilling, Gurtkasten, Hülsen
      if(b>=3){ const dm=add(mesh(cyl(.085,.085,.06,12),Gb,-.11-gap/2,ry-.02,.04)); dm.rotation.z=H; }
      if(b>=5){ add(mesh(box(.12,.1,.18),Gb,-.24,.06,.05)); const bl=add(mesh(box(.12,.02,.04),M(0xc9a23c,{metalness:.5,roughness:.4}),-.17,.13,.05)); bl.rotation.z=.3; if(HI) for(let i=0;i<6;i++) add(mesh(cyl(.012,.012,.04,5),M(0xc9a23c,{metalness:.5,roughness:.4}),.16+((i*37)%5)*.02,.015,.12+((i*53)%7)*.025)).rotation.z=H; }
      if(c){ const tip=add(mesh(cone(r+.03+(c>=5?.04:0),.16+(c>=5?.2:0),6),S,0,ry,len+.14+(c>=5?.1:0))); tip.rotation.x=H;                                                           // Durchschlag: Dorn an der Mündung, Leitschienen am Lauf
        for(let i=0;i<c;i++){ const an=i/c*TAU+H; add(mesh(box(.018,.018,len*.75),Gc,Math.cos(an)*(r+.035),ry+Math.sin(an)*(r+.035),len*.45+.1)); } }
      for(let i=0;i<d;i++) add(mesh(cyl(.07,.07,.03,12),GD,.2,.03+i*.035,-.26));                                                                                                      // Kopfgeld: Münzstapel, ab III Goldkiste, ab IV goldene Laufringe, ab V Krone
      if(d>=3){ add(mesh(box(.15,.09,.1),GD,-.2,.05,-.26)); add(mesh(box(.16,.03,.11),A,-.2,.105,-.26)); }
      if(d>=4) for(let i=0;i<2;i++) add(mesh(cyl(r+.025,r+.025,.06,10),GD,0,ry,.4+i*.22,H));
      if(d>=5) for(let i=0;i<5;i++){ const an=i/5*TAU; add(mesh(cone(.022,.07,4),GD,Math.cos(an)*.05,.27,-.03+Math.sin(an)*.05)); }
      mz = ry; mlen = len+.08+(c?.2:0); top = .42+(a>=5?.06:0);
    }
    if(type==='mg'){
      for(let i=0;i<5;i++) for(let k=0;k<(i%2?1:2);k++){ const an=(i-2)*.46+k*.12, sb=mesh(box(.21,.1,.13),SAND,Math.sin(an)*.36,bh+.05+k*.1,Math.cos(an)*.36); sb.rotation.y=an; g.add(sb); }    // Sandsack-Stellung
      for(let i=0;i<3;i++){ const an=i/3*TAU, lg=add(mesh(cyl(.014,.014,.28,6),S,Math.sin(an)*.1,.12,Math.cos(an)*.1)); lg.rotation.z=-Math.sin(an)*.6; lg.rotation.x=Math.cos(an)*.6; }           // Dreibein
      add(mesh(box(.09,.09,.3),C,0,.27,-.02)); add(mesh(box(.03,.09,.03),A,0,.19,-.14)); add(mesh(box(.11,.11,.09),M(0x4a5237,{tex:'metal'}),-.1,.25,-.02));
      const nb=a>=4?4:a>=3?2:1, len=.34+c*.03;
      for(let i=0;i<nb;i++){ const bx=(nb>1?(i%2?1:-1)*.035:0), by=.27+(i>1?.06:0); bar(.016+b*.003,len,bx,by,A); bg.add(mesh(cyl(.028+b*.003,.028+b*.003,.15,10),S,bx,by,.2,H)); }
      if(HI){ const Br=M(THEME.gold,{metalness:.6,roughness:.4}); for(let i=0;i<4;i++) add(mesh(box(.03,.025,.05),Br,-.06+i*.012,.27-i*.012,-.02)); add(mesh(box(.14,.1,.02),C2,0,.3,.1)); }
      for(let i=0;i<a;i++) g.add(mesh(box(.13,.085,.17),i%2?C2:Ga,-.3,bh+.045+i*.088,-.12));                                       // Dauerfeuer: Munitionskisten und Gurt
      if(a) for(let i=0;i<5;i++) add(mesh(box(.028,.02,.035),Ga,-.11-i*.035,.25-i*.03,-.04));
      for(let i=0;i<b;i++) bg.add(mesh(cyl(.036+b*.003,.036+b*.003,.035,10),Gb,0,.27,len+.02-i*.06,H));                           // Hartkern: Mündungsbremse, ab III Schutzschild
      if(b>=3){ const sh=add(mesh(box(.3,.17,.02),Gb,0,.3,.13)); sh.rotation.x=-.15; add(mesh(box(.07,.05,.03),M(0x1c1f1a),0,.31,.135)); }
      if(c){ add(mesh(cyl(.012,.012,.1,6),S,.13,.3,-.02)); add(mesh(cyl(.045+c*.006,.035,.07,12),S,.13,.37,0,H)); add(mesh(cyl(.04+c*.006,.04+c*.006,.012,12),Gc,.13,.37,.04,H)); }   // Leuchtspur: Scheinwerfer, Zielfernrohr, Funk
      if(c>=3) bg.add(mesh(cyl(.014,.014,.14,8),Gc,0,.335,.05,H)); if(c>=5){ add(mesh(cyl(.008,.008,.34,5),S,-.13,.5,-.1)); add(mesh(ball(.022),Gc,-.13,.67,-.1)); }
      for(let i=0;i<d*2;i++){ const an=(i-(d*2-1)/2)*.3, sp=mesh(cone(.03,.13,4),Gd,Math.sin(an)*.43,bh+.06,Math.cos(an)*.43); sp.rotation.x=.5*Math.cos(an); sp.rotation.z=-.5*Math.sin(an); g.add(sp); }   // Sperrfeuer: Spanische Reiter
      mz=.27; mlen=len+.08; top=c>=5?.72:c?.46:.42;
    }
    if(type==='rocket'){
      add(mesh(cyl(.16,.2,.09),S,0,.045,0)); for(const sx of [-1,1]) add(mesh(box(.04,.28,.12),C2,sx*.18,.2,0)); add(mesh(box(.1,.12,.14),A,0,.14,-.2));
      const pod=new THREE.Group(); pod.position.set(0,.32,0); pod.rotation.x=-.35; bg.add(pod);
      const cols=2+(b>=3?1:0), rows=2+(b>=5?1:0), pl=.42+a*.03;
      pod.add(mesh(box(.11*cols+.05,.11*rows+.05,pl),C,0,0,.05));
      for(let i=0;i<cols;i++) for(let j=0;j<rows;j++){ const px=(i-(cols-1)/2)*.11, py=(j-(rows-1)/2)*.11;
        pod.add(mesh(cyl(.04,.04,.02,12),M(0x151513),px,py,.05+pl/2+.005,H)); if(HI){ const tp=mesh(cone(.032,.07,10),M(0xb8322a,{tex:'metal'}),px,py,.05+pl/2-.01); tp.rotation.x=H; pod.add(tp); } }
      if(HI) for(const sx of [-1,1]) pod.add(mesh(box(.02,.11*rows+.07,.03),S,sx*(.055*cols+.035),0,.12));
      for(let i=0;i<a;i++) pod.add(mesh(box(.11*cols+.065,.11*rows+.065,.028),Ga,0,0,.05-pl/2+.05+i*.075));                          // Sprengkraft: Gurte, ab IV Grossrakete obenauf
      if(a>=4){ pod.add(mesh(cyl(.045,.045,pl+.1,10),S,0,.055*rows+.075,.08,H)); const tp=mesh(cone(.045,.12,10),Ga,0,.055*rows+.075,.19+pl/2); tp.rotation.x=H; pod.add(tp); }
      for(let i=0;i<b;i++){ const sx=i%2?1:-1; g.add(mesh(cyl(.032,.032,.3,8),i>2?S:Gb,sx*.31,bh+.035+Math.floor(i/2)*.068,-.04,H)); }     // Salve: Reserveraketen
      let rtop=.62;
      if(c){ const mh=.1+c*.03, dd=new THREE.Group(); add(mesh(cyl(.012,.012,mh,6),S,.2,.36+mh/2,-.14)); dd.position.set(.2,.36+mh,-.14); head.add(dd); rtop=.5+mh;      // Zielsuche: Suchkopf-Radar
        const ds=mesh(new THREE.ConeGeometry(.06+c*.012,.05,12,1,true),M(PP(2),{roughness:.6,metalness:.3,side:THREE.DoubleSide}),0,.03,.02); ds.rotation.x=-1.2; dd.add(ds); dd.add(mesh(ball(.02),Gc,0,.06,.06)); if(c>=3) spins.push(dd); }
      for(let i=0;i<Math.min(d,4);i++){ const px=(i%2?1:-1)*(.055*cols+.012), py=(i>1?1:-1)*(.055*rows+.012); pod.add(mesh(cyl(.01,.01,.22,5),S,px,py,.05+pl/2+.1,H)); pod.add(mesh(ball(.022),Gd,px,py,.05+pl/2+.21)); }   // Panzerabwehr: Abstandszünder, ab V Seitenschürzen
      if(d>=5) for(const sx of [-1,1]) add(mesh(box(.03,.3,.3),Gd,sx*.235,.22,.02));
      mz=.42; mlen=.3; top=rtop;
    }
    if(type==='flame'){
      const RT=M(0xb8322a,{tex:'metal',metalness:.4});
      add(mesh(cyl(.16,.2,.08),S,0,.04,0)); for(const sx of [-1,1]){ add(mesh(cyl(.075,.075,.3),RT,sx*.09,.23,-.17)); add(mesh(ball(.075),RT,sx*.09,.38,-.17)); add(mesh(cyl(.02,.02,.05,6),S,sx*.09,.46,-.17)); }
      add(mesh(box(.15,.14,.2),C,0,.2,.02)); const len=.36+b*.05; bar(.03+a*.004,len,0,.22,A);
      { const pf=mesh(cone(.022,.08,6),M(0xffa030,{emissive:0xff7a2e,emissiveIntensity:1}),0,.22,len+.13); pf.rotation.x=H; bg.add(pf); }                           // Zündflamme
      if(HI){ const hs=add(mesh(new THREE.TorusGeometry(.1,.014,6,12,Math.PI),A,0,.3,-.09)); hs.rotation.y=H; add(mesh(box(.04,.1,.04),A,0,.12,.1)); }
      for(let i=0;i<a;i++) bg.add(mesh(new THREE.TorusGeometry(.05+a*.004,.012,6,14),Ga,0,.22,.16+i*(len-.1)/Math.max(1,a)));      // Hitze: Heizwendeln, ab IV Weissglut-Düse
      if(a>=4){ const wf=mesh(cone(.04,.14,8),M(0xfff1c2,{emissive:0xffd070,emissiveIntensity:1}),0,.22,len+.18); wf.rotation.x=H; bg.add(wf); }
      if(b){ add(mesh(cyl(.05+b*.006,.05+b*.006,.2+b*.02,10),Gb,0,.31,-.01,H)); add(mesh(cyl(.028,.028,.014,10),M(0xe8e8e0),0,.37+b*.006,.02)); }       // Druck: Pumpe mit Manometer, ab III dritter Tank
      if(b>=3){ add(mesh(cyl(.06,.06,.3,10),Gb,0,.26,-.31)); add(mesh(ball(.06),Gb,0,.41,-.31)); }
      for(let i=0;i<c;i++){ g.add(mesh(box(.07,.13,.1),Gc,.31,bh+.065,-.22+i*.11)); g.add(mesh(box(.03,.025,.03),S,.31,bh+.143,-.22+i*.11)); }           // Napalm: Gel-Kanister
      if(d){ bg.add(mesh(box(.07+d*.035,.035,.07),Gd,0,.22,len+.1));                                                                   // Feuerwand: Breitdüse, Seitendüsen, Ring
        if(d>=3) for(const sx of [-1,1]){ const sg=new THREE.Group(); sg.position.set(sx*.05,.22,len-.1); sg.rotation.y=sx*.5; sg.add(mesh(cyl(.016,.016,.2,6),Gd,0,0,.1,H)); bg.add(sg); }
        if(d>=5) bg.add(mesh(new THREE.TorusGeometry(.13,.014,6,18),Gd,0,.22,len+.1)); }
      if(a>=3) bg.add(mesh(cyl(.05+a*.004,.05+a*.004,.15,10),M(0xff8a2a,{emissive:0xff5a1e,emissiveIntensity:a>=5?1.4:.8}),0,.22,len*.78,H));                              // Hitze: glühender Düsenmantel
      if(b>=5) for(const sx of [-1,1]){ add(mesh(cyl(.045,.045,.28,8),Gb,sx*.2,.2,-.2)); add(mesh(ball(.045),Gb,sx*.2,.34,-.2)); }                                                    // Druck: Zusatztanks
      if(c>=3){ g.add(mesh(cyl(.09,.09,.2,10),Gc,-.31,bh+.1,-.02)); g.add(mesh(cyl(.092,.092,.03,10),M(0xd9b23a,{roughness:.6}),-.31,bh+.12,-.02)); g.add(mesh(cyl(.02,.02,.03,6),S,-.31,bh+.215,-.02)); }      // Napalm: grosses Gel-Fass
      if(d>=5) bg.add(mesh(box(.32,.03,.09),Gd,0,.22,len+.16));                                                                                                                       // Feuerwand: Fächerdüse
      mz=.22; mlen=len+.1; top=.52;
    }
    if(type==='arty'){      // Schweres Geschütz in einer Stellung: Sandsackring, Drehplattform mit hohen Lafettenwangen und Zahnbogen, gestuftes Rohr in einer Wiege. Kaliber macht daraus ein Festungsgeschütz mit Stützbeinen und Rohrträger, Ladetempo eine Batterie mit Ladekran
      const Dk=M(0x1c1f1a,{roughness:.9}), DM=M(0x2a2a27,{tex:'metal',roughness:.9}), GDm=M(THEME.gold,{metalness:.6,roughness:.4}), heavy=a>=3, nb=b>=4?3:b>=2?2:1, len=.96+a*.085, r=(.047+a*.0095)*(nb>1?.8:1), elv=.62+(a>=5?.08:0), gap=r*2+.07, wsp=(nb-1)*gap, cw=.15+wsp/2;
      if(!lv.sub) for(let i=0;i<12;i++){ if(i===0||i===11||i===1) continue; const an=i/12*TAU, sb=mesh(ball(.09),SAND,Math.sin(an)*(br+.02),bh+.05,Math.cos(an)*(br+.02)); sb.scale.set(1.5,.6,1); sb.rotation.y=an; g.add(sb); if(i%2&&HI){ const s2=mesh(ball(.085),SAND,Math.sin(an+.26)*(br+.02),bh+.14,Math.cos(an+.26)*(br+.02)); s2.scale.set(1.5,.6,1); s2.rotation.y=an; g.add(s2); } }      // Sandsackring, vorn offen
      add(mesh(cyl(.33,.36,.06,seg(18)),A,0,.03,0)); add(mesh(cyl(.27,.27,.035,seg(18)),S,0,.075,0));
      for(const sx of [-1,1]){ add(mesh(box(.05,.26,.42),C,sx*cw,.22,-.03)); const tp=add(mesh(box(.052,.1,.2),C,sx*cw,.37,-.12)); tp.rotation.x=.5; add(mesh(cyl(.05,.05,.06,10),S,sx*cw,.36,-.04)).rotation.z=H;      // Lafettenwangen mit Schildzapfen und Zahnbogen
        const arc=add(mesh(new THREE.TorusGeometry(.17,.014,5,12,Math.PI*.55),Ga,sx*(cw+.03),.36,-.04)); arc.rotation.y=H; arc.rotation.z=-.3; if(HI){ const hw=add(mesh(new THREE.TorusGeometry(.045,.008,4,10),S,sx*(cw+.05),.2,-.2)); hw.rotation.y=H; } }
      add(mesh(box(.42+wsp,.025,.22),S,0,.1,-.36)); if(HI) for(const sx of [-1,1]){ add(mesh(box(.012,.11,.012),S,sx*(.2+wsp/2),.16,-.46)); } if(HI) add(mesh(box(.42+wsp,.012,.012),S,0,.215,-.46));      // Bedienbühne mit Geländer
      if(heavy) for(const sx of [-1,1]) for(const sz of [-1,1]){ const og=add(mesh(box(.045,.045,.34),S,sx*.3,.035,sz*.3)); og.rotation.y=sx*sz*.8; add(mesh(cyl(.06,.07,.03,8),A,sx*.4,.015,sz*.41)); }      // Stützbeine
      const el=new THREE.Group(); el.position.set(0,.36,-.04); el.rotation.x=-elv; bg.add(el);
      el.add(mesh(box(.13+wsp,.09,.56),A,0,-r*1.2-.03,.22)); for(const sx of [-1,1]) el.add(mesh(cyl(.02,.02,.4,6),S,sx*(.045+wsp/2),-r*1.2-.09,.26,H));      // Wiege mit Rücklaufzylindern
      for(let i=0;i<nb;i++){ const x=(i-(nb-1)/2)*gap; el.add(mesh(cyl(r*1.7,r*1.8,len*.3,seg(14)),A,x,0,len*.15,H)); el.add(mesh(cyl(r*1.25,r*1.5,len*.34,seg(14)),A,x,0,len*.47,H)); el.add(mesh(cyl(r,r*1.2,len*.38,seg(14)),A,x,0,len*.81,H));      // gestuftes Rohr
        el.add(mesh(cyl(r*1.9,r*1.9,.03,seg(14)),DM,x,0,len*.3,H)); el.add(mesh(cyl(r*1.4,r*1.4,.025,seg(14)),DM,x,0,len*.64,H));
        for(const z of [len-.02,len-.12]) el.add(mesh(box(r*4.6,r*2.6,.05),DM,x,0,z)); el.add(mesh(cyl(r*.72,r*.72,.006),M(0x050505),x,0,len+.008,H));      // Doppelkammer-Mündungsbremse, Seele
        for(let k=0;k<a;k++) el.add(mesh(new THREE.TorusGeometry(r*1.3+.012,.013,6,14),Ga,x,0,len*.36+k*.055)); if(d>=5) el.add(mesh(cyl(r+.05,r+.036,.05,10),Gd,x,0,len+.03,H)); }
      el.add(mesh(box(.15+wsp,.17,.15),DM,0,0,-.07)); if(HI){ el.add(mesh(cyl(.014,.014,.14,5),S,.09+wsp/2,.05,-.08)); el.add(mesh(ball(.022),Dk,.09+wsp/2,.12,-.08)); }      // Verschlussblock mit Hebel
      if(a>=3) for(const sx of [-1,1]){ const eq=add(mesh(cyl(.022,.022,.36,6),Ga,sx*(cw-.05),.3,.14)); eq.rotation.x=H-elv-.25; }                                         // Ausgleicher
      if(a>=5){ el.add(mesh(box(.03,.03,len*.7),S,0,-r*1.2-.14,len*.45)); for(let k=0;k<4;k++){ const st=mesh(box(.02,.13,.02),S,0,-r*1.2-.08,len*.2+k*len*.17); st.rotation.x=k%2?.5:-.5; el.add(st); } }      // Rohrträger des Riesengeschützes
      for(let i=0;i<b;i++){ g.add(mesh(cyl(.03,.03,.13,8),GDm,.4,bh+.065,-.3+i*.075)); g.add(mesh(cone(.03,.05,8),Gb,.4,bh+.155,-.3+i*.075)); }                               // Ladetempo: Granaten, ab II Ladekran mit hängender Granate
      if(b>=2){ add(mesh(cyl(.016,.016,.5,6),S,.26+wsp/2,.3,-.34)); const arm=add(mesh(box(.3,.022,.022),Gb,.13+wsp/2,.55,-.3)); arm.rotation.y=-.3; add(mesh(cyl(.004,.004,.13,4),Dk,.02+wsp/2,.48,-.27)); const hs=add(mesh(cyl(.03,.03,.12,8),GDm,.02+wsp/2,.4,-.27)); hs.rotation.x=H; el.add(mesh(box(.17+wsp,.1,.12),Gb,0,.12,-.08)); }
      if(c){ for(let i=0;i<3;i++){ const an=i/3*TAU, lg=mesh(cyl(.01,.01,.3,5),S,-.38+Math.sin(an)*.06,bh+.14,.2+Math.cos(an)*.06); lg.rotation.z=-Math.sin(an)*.4; lg.rotation.x=Math.cos(an)*.4; g.add(lg); }      // Präzision: Entfernungsmesser, ab II Rechner, ab III Laser, ab V Radarschüssel
        g.add(mesh(box(.1+c*.01,.05,.07),S,-.38,bh+.31,.2)); g.add(mesh(cyl(.02,.02,.012,8),Gc,-.38,bh+.31,.24,H)); }
      if(c>=2){ g.add(mesh(box(.13,.1,.1),Gc,-.38,bh+.05,-.12)); g.add(mesh(box(.1,.06,.006),M(0x7dff9a,{emissive:0x39d86a,emissiveIntensity:.9}),-.38,bh+.06,-.068)); }
      if(c>=3){ el.add(mesh(cyl(.012,.012,len*.6,5),Gc,0,r*1.5+.06,len*.5,H)); el.add(mesh(ball(.016),M(0xff3b3b,{emissive:0xff3b3b,emissiveIntensity:1.2}),0,r*1.5+.06,len*.8)); }
      if(c>=5){ const ds=add(mesh(new THREE.ConeGeometry(.09,.05,12,1,true),M(0x8a8f88,{metalness:.5,roughness:.45,side:THREE.DoubleSide}),.2+wsp/2,.58,.08)); ds.rotation.x=-2.2; add(mesh(cyl(.008,.008,.1,5),S,.2+wsp/2,.52,.1)); }
      if(d){ el.add(mesh(cyl(.085+d*.005,.085+d*.005,.09,12),Gd,0,0,-.19,H)); for(let i=0;i<d;i++){ const an=i/d*TAU; el.add(mesh(ball(.022),S,Math.cos(an)*.05,Math.sin(an)*.05,-.245)); } }      // Streumunition: Trommel mit Bomblets, ab III Streubehälter, ab V Streukopf an der Mündung
      if(d>=3) for(let i=0;i<3;i++){ g.add(mesh(cyl(.05,.05,.16,10),Gd,-.37,bh+.08,-.32+i*.11)); g.add(mesh(cyl(.052,.052,.02,10),S,-.37,bh+.15,-.32+i*.11)); }
      mz=.36+Math.sin(elv)*len; mlen=Math.cos(elv)*len-.04; top=.42+Math.sin(elv)*len+.06;
    }
    if(type==='radar'){                                                           // Radarturm: wächst mit jeder Stufe vom Dreibein zur Radarstation; jeder Pfad hat sein eigenes Hauptmerkmal
      const Y = new THREE.Vector3(0,1,0), V = (x,y,z) => new THREE.Vector3(x,y,z), Dk = M(0x1c1f1a,{roughness:.9}), Rd = M(THEME.bad,{emissive:THEME.bad,emissiveIntensity:.9}), Wh = M(0xdcdcd2,{roughness:.6});
      const strut = (par,p,q,rad,mat) => { const dv=q.clone().sub(p), m=mesh(cyl(rad,rad,dv.length(),5),mat); m.position.copy(p).addScaledVector(dv,.5); m.quaternion.setFromUnitVectors(Y,dv.normalize()); par.add(m); return m; };
      const mxv = lv.sub?Math.min(mx,3):mx, mh = [.18,.28,.38,.47,.56,.64][mxv], y0 = .02, wB = mxv>=4?.14:.06, wT = mxv>=4?.07:.06, top5 = mx>=5 ? [a,b,c,d].indexOf(5) : -1;      // in einer Fusion bleiben die Masten schlank; auf Stufe V bestimmt der Pfad den Aufbau
      add(mesh(box(.28,.15,.22),C,.0,.075,-.2)); add(mesh(box(.1,.06,.02),Dk,-.05,.09,-.085)); if(HI) for(let i=0;i<3;i++) add(mesh(box(.02,.02,.012),M(i?THEME.ok:THEME.bad,{emissive:i?THEME.ok:THEME.bad,emissiveIntensity:.9}),.03+i*.035,.09,-.085));   // Gerätekasten
      if(mxv===0){ for(let i=0;i<3;i++){ const an=i/3*TAU; strut(head,V(0,y0+mh,0),V(Math.sin(an)*.15,0,Math.cos(an)*.15),.012,S); } }                                                         // Stufe 0: Dreibein
      else { for(const sx of [-1,1]) for(const sz of [-1,1]) strut(head,V(sx*wB,0,sz*wB),V(sx*wT,y0+mh,sz*wT),mxv>=4?.016:.013,S);                                                              // Gittermast, ab IV breiter Turm
        const nb=1+mxv; for(let q=0;q<nb;q++){ const t0=q/nb, t1=(q+1)/nb, w0=wB+(wT-wB)*t0, w1=wB+(wT-wB)*t1, ya=(y0+mh)*t0, yb=(y0+mh)*t1, f=q%2?1:-1;
          for(const sz of [-1,1]){ strut(head,V(-f*w0,ya,sz*w0),V(f*w1,yb,sz*w1),.007,S); if(HI) strut(head,V(sz*w0,ya,-f*w0),V(sz*w1,yb,f*w1),.007,S); } } }
      if(mxv>=3){ const py=(y0+mh)*.62, pw=wB+(wT-wB)*.62+.07; add(mesh(box(pw*2,.018,pw*2),A,0,py,0));                                                                                          // Plattform, Abspannseile
        if(mxv>=4) for(const sx of [-1,1]){ add(mesh(box(.012,.07,pw*2),S,sx*pw,py+.04,0)); add(mesh(box(pw*2,.012,.012),S,0,py+.075,sx*pw)); }
        for(let i=0;i<3;i++){ const an=i/3*TAU+.5; strut(head,V(0,y0+mh*.95,0),V(Math.sin(an)*.4,0,Math.cos(an)*.4),.004,Dk); } }
      const dg=new THREE.Group(); dg.position.set(0,y0+mh+.03,0); dg.userData.spd=1.4+mx*.7; head.add(dg); spins.push(dg); dg.add(mesh(cyl(.04,.05,.06,8),A,0,0,0));
      const dome = top5===3 && !lv.sub;
      if(top5===0){ const W=.62, Hh=.26, fr=new THREE.Group(); fr.position.set(0,.2,.02); fr.rotation.x=-.18; dg.add(fr);                                                                            // Allsicht: breiter Gitterreflektor
        for(let i=0;i<7;i++){ const x=-W/2+i*W/6; fr.add(mesh(box(.012,Hh,.012),Ga,x,0,-Math.abs(x)*.25)); } for(let k=0;k<4;k++){ const y=-Hh/2+k*Hh/3; for(const sx of [-1,1]){ const b=mesh(box(W/2+.01,.012,.012),S,sx*W/4,y,-.04); b.rotation.y=sx*.24; fr.add(b); } }
        dg.add(mesh(cyl(.014,.014,.18,5),S,0,.1,0)); dg.add(mesh(box(.3,.03,.03),A,0,.37,0)); dg.add(mesh(cyl(.008,.008,.22,4),S,0,.2,.14,1.2)); }
      else if(top5===1){ const pn=new THREE.Group(); pn.position.set(0,.2,.02); pn.rotation.x=-.2; dg.add(pn); pn.add(mesh(box(.36,.26,.03),A,0,0,0)); for(let i=0;i<4;i++) for(let k=0;k<3;k++) pn.add(mesh(box(.06,.06,.012),Gb,-.135+i*.09,-.085+k*.085,.02));       // Feuerleitung V: Flächenantenne
        dg.add(mesh(cyl(.016,.016,.14,5),S,0,.08,0)); dg.add(mesh(box(.4,.02,.02),S,0,.35,0)); }
      else if(top5===2){ const sl=new THREE.Group(); sl.position.set(0,.16,0); sl.rotation.x=-.15; dg.add(sl); sl.add(mesh(cyl(.15,.11,.2,12),S,0,0,.02,H)); sl.add(mesh(cyl(.135,.135,.014,12),M(0xeef4dc,{emissive:0xd8e8b0,emissiveIntensity:.55}),0,0,.125,H));               // Zielmarkierung V: grosser Suchscheinwerfer
        for(const sx of [-1,1]) dg.add(mesh(box(.02,.2,.04),A,sx*.16,.1,0)); sl.add(mesh(box(.08,.05,.1),A,0,.13,-.02)); }
      else if(dome){ dg.add(mesh(new THREE.SphereGeometry(.2,seg(14),seg(10)),Wh,0,.2,0)); dg.add(mesh(cyl(.13,.16,.06,10),A,0,.04,0)); for(let i=0;i<6;i++){ const rb=mesh(box(.008,.3,.008),S,Math.sin(i*1.05)*.19,.2,Math.cos(i*1.05)*.19); dg.add(rb); } }   // Stufe V: Radarkuppel
      else { const R=.13+mx*.02+a*.03; const ds=mesh(new THREE.ConeGeometry(R,R*.5,seg(18),1,true),M(T.color,{side:THREE.DoubleSide,tex:'metal',metalness:.4}),0,.07+R*.2,.03); ds.rotation.x=-1.2; dg.add(ds);
        dg.add(mesh(cyl(.01,.01,R+.04,5),S,0,.09+R*.2,.03+R*.45,1.2)); dg.add(mesh(ball(.026),Rd,0,.13+R*.35,.07+R*.8));
        if(a){ const rr=mesh(new THREE.TorusGeometry(R,.012,6,20),Ga,0,.07+R*.2-.02,.03+.05); rr.rotation.x=H-1.2; dg.add(rr); }
        if(a>=3){ const d2=mesh(new THREE.ConeGeometry(R*.45,R*.25,12,1,true),M(PP(0),{roughness:.6,metalness:.3,side:THREE.DoubleSide}),0,.2,-.06); d2.rotation.x=1.2; dg.add(d2); } }
      if(mxv>=4) add(mesh(ball(.03),Rd,wT,y0+mh+.03,wT));                                                                                                                                         // Warnlicht
      if(b){ const ph=.34+b*.1, px=.26, pz=.04; add(mesh(cyl(.012,.016,ph,6),S,px,ph/2,pz)); for(let i=0;i<b;i++){ const yy=ph-.03-i*.075; add(mesh(box(.2-i*.02,.01,.01),Gb,px,yy,pz)); for(const sx of [-1,1]) add(mesh(box(.01,.01,.07),Gb,px+sx*(.09-i*.01),yy,pz)); }   // Feuerleitung: Funkmast mit Querantennen
        if(b>=3){ add(mesh(box(.26,.17,.2),C2,-.27,.085,.06)); add(mesh(box(.28,.02,.22),Gb,-.27,.18,.06)); add(mesh(box(.012,.08,.12),M(0x9fd8ff,{emissive:0x4da3ff,emissiveIntensity:.6}),-.137,.1,.06)); if(b>=5){ add(mesh(cyl(.008,.008,.3,5),S,-.36,.33,.12)); add(mesh(ball(.02),Rd,-.36,.49,.12)); } } }   // Kommandostand mit Bildschirm
      if(c){ const ly=(y0+mh)*.45, lg=new THREE.Group(); lg.position.set(0,ly,wB+(wT-wB)*.45+.03); add(lg); lg.add(mesh(box(.05,.03,.1),A,0,0,.03)); lg.add(mesh(cyl(.05+c*.006,.04,.12,10),S,0,.01,.13,H));                                            // Zielmarkierung: Scheinwerfer- und Laserkopf
        const nl=Math.min(5,c); for(let i=0;i<nl;i++){ const an=i/nl*TAU, rr=nl>1?.03+c*.004:0; lg.add(mesh(cyl(.016,.016,.012,8),M(PP(2),{emissive:PP(2),emissiveIntensity:.7}),Math.sin(an)*rr,.01+Math.cos(an)*rr,.195,H)); }
        if(c>=3) for(const sx of [-1,1]) lg.add(mesh(box(.01,.09,.1),Gc,sx*(.065+c*.005),.01,.15)); }
      if(d){ const sy=(y0+mh)*.82; for(let i=0;i<Math.min(4,d);i++){ const an=i*H+H/2, hn=add(mesh(new THREE.ConeGeometry(.05,.1,8,1,true),M(PP(3),{side:THREE.DoubleSide,metalness:.3,roughness:.6}),Math.sin(an)*(wT+.07),sy,Math.cos(an)*(wT+.07))); hn.rotation.set(Math.cos(an)*-H,0,Math.sin(an)*H); }   // Frühwarnung: Sirenen am Mast
        for(let i=0;i<Math.min(3,d);i++){ const an=2.6+i*.55, cx=Math.sin(an)*.36, cz=Math.cos(an)*.36; g.add(mesh(box(.14,.11,.14),WOOD,cx,bh+.055,cz)); }
        if(d>=4){ const tn=mesh(cyl(.16,.16,.3,3),SAND,-.28,bh+.08,-.14); tn.rotation.z=H; tn.rotation.y=.4; g.add(tn); } }                                                                       // Zelt
      mz=.5; mlen=0; top=y0+mh+(top5>=0?.45:.3);
    }
    if(type==='miner'){
      add(mesh(box(.44,.2,.38),C,0,.12,-.04)); add(mesh(box(.3,.1,.22),C2,0,.27,-.08)); for(const sx of [-1,1]) add(mesh(box(.06,.1,.4),M(0x1c1f1a,{roughness:.9}),sx*.23,.05,-.04));
      for(let i=0;i<3+Math.min(3,b);i++) add(mesh(cyl(.07,.075,.026,12),M(0x1c1f1a,{roughness:.9}),.09,.335+i*.03,-.08));                                          // Minenvorrat
      { const ch=add(mesh(box(.13,.03,.42),S,-.09,.15,.3)); ch.rotation.x=.35; for(const sx of [-1,1]){ const rl=add(mesh(box(.012,.05,.42),S,-.09+sx*.065,.17,.3)); rl.rotation.x=.35; } }    // Rutsche
      add(mesh(ball(.03),M(THEME.bad,{emissive:THEME.bad,emissiveIntensity:.9}),-.15,.35,-.16)); if(HI){ add(mesh(cyl(.012,.012,.3,6),S,.18,.42,-.2)); add(mesh(box(.12,.08,.02),M(0x9fd0e8,{roughness:.2}),-.08,.28,.03)); }
      if(a){ const R=.085+a*.012; add(mesh(cyl(R,R*1.05,.05,14),M(0x1c1f1a,{roughness:.9}),-.1,.345,-.1)); add(mesh(cyl(R+.006,R+.006,.016,14),Ga,-.1,.35,-.1)); add(mesh(cyl(.025,.025,.03,8),Ga,-.1,.385,-.1));   // Sprengladung: Grossmine, ab IV mit Dornen
        if(a>=4) for(let i=0;i<6;i++){ const an=i/6*TAU; add(mesh(cone(.014,.05,4),Ga,-.1+Math.cos(an)*R*.7,.395,-.1+Math.sin(an)*R*.7)); } }
      for(let i=0;i<b;i++){ const z=.14+i*.08, rl=add(mesh(cyl(.016,.016,.15,6),Gb,-.09,.18-(z-.3)*.365,z)); rl.rotation.z=H; }                // Verlegetempo: Förderrollen, ab III zweite Rutsche
      if(b>=3){ const c2=add(mesh(box(.13,.03,.42),S,.12,.15,.3)); c2.rotation.x=.35; }
      if(c){ add(mesh(ball(.07+c*.008),Gc,.21,.3,.08)); add(mesh(cyl(.012,.012,.2,5),S,.13,.24,.2,H)); for(let i=1;i<c;i++) add(mesh(ball(.022),Gc,.21+(i%2?.05:-.04),.2-i*.025,.16+i*.03)); }   // Haftminen: Klebstofftank
      for(let i=0;i<d;i++){ const hh=.2+i*.05; add(mesh(cyl(.007,.007,hh,5),S,-.18+i*.07,.32+hh/2,-.2)); add(mesh(ball(.02),Gd,-.18+i*.07,.32+hh,-.2)); }                    // Fernzünder: Antennen, ab III Sendering
      if(d>=3){ const rg=add(mesh(new THREE.TorusGeometry(.07,.012,6,16),Gd,-.18+(d-1)*.07,.32+.2+(d-1)*.05,-.2)); rg.rotation.x=H; spins.push(rg); }
      if(a>=3) for(const sx of [-1,1]) add(mesh(box(.03,.2,.44),Ga,sx*.275,.13,-.04));                                                                                              // Sprengladung: Splitterschutz
      if(b>=5){ const lt=add(mesh(cyl(.05,.055,.3,8),Gb,.13,.38,.08)); lt.rotation.x=.9; add(mesh(cyl(.035,.035,.01,8),M(0x050505),.13,.475,.2)).rotation.x=.9; }                      // Verlegetempo: Minenwerfer-Rohr
      if(c>=3){ add(mesh(ball(.075),Gc,.21,.3,-.14)); add(mesh(cyl(.012,.012,.2,5),S,.21,.3,-.03,H)); }                                                                                // Haftminen: zweiter Tank
      if(d>=5){ add(mesh(box(.1,.025,.1),Gd,0,.78,-.08)); for(const sx of [-1,1]) for(const sz of [-1,1]){ add(mesh(cyl(.045,.045,.006,10),M(0x1c1f1a,{roughness:.9}),sx*.07,.8,-.08+sz*.07)); } add(mesh(ball(.018),M(THEME.bad,{emissive:THEME.bad,emissiveIntensity:1}),0,.76,-.08)); }      // Fernzünder: Drohne über dem Wagen
      mz=.3; mlen=.3; top=d?.56+d*.05:.55;
    }
    if(type==='bank'){                                  /* neue Bank: befestigtes Kassenhaus, wächst mit jedem Pfad */
      const GD = M(THEME.gold,{metalness:.7,roughness:.28,emissive:THEME.gold,emissiveIntensity:.25}), DK = M(0x2b2d28,{roughness:.6,metalness:.4}), GL = M(0x9fd0e8,{roughness:.15,metalness:.5}), GRN = M(0x58d66a,{emissive:0x58d66a,emissiveIntensity:.8});
      const w=.6+a*.035, dp=.54+a*.02, h1=.32+a*.02, st=a>=3, y0=.06, ym=y0+h1/2, zf=dp/2;
      add(mesh(box(w+.1,.06,dp+.1),FR,0,.03,0)); add(mesh(box(w,h1,dp),C,0,ym,0));
      for(const sx of [-1,1]) for(const sz of [-1,1]) add(mesh(box(.075,h1+.02,.075),FR,sx*(w/2-.01),ym,sz*(dp/2-.01)));
      for(const sx of [-1,1]) add(mesh(box(.02,.1,.14),GL,sx*(w/2+.002),ym+.03,-.06));
      let ry=y0+h1;
      if(st){ add(mesh(box(w+.07,.04,dp+.07),A,0,ry+.02,0)); add(mesh(box(w-.12,.2,dp-.12),C2,0,ry+.14,0)); for(let i=0;i<2;i++) add(mesh(box(.14,.08,.02),GL,(i-.5)*.24,ry+.15,dp/2-.055)); for(const sx of [-1,1]) add(mesh(box(.02,.08,.16),GL,sx*(w/2-.058),ry+.15,0)); ry+=.24; }
      const rw=w+.1-(st?.12:0), rd=dp+.1-(st?.12:0); add(mesh(box(rw,.05,rd),A,0,ry+.025,0)); ry+=.05;
      { const dr=.125+a*.012; add(mesh(cyl(dr+.04,dr+.04,.04,seg(20)),DK,0,ym,zf+.005,H)); add(mesh(cyl(dr,dr,.05,seg(20)),a?GD:S,0,ym,zf+.02,H));           // Tresortür mit Handrad
        for(let i=0;i<3;i++){ const sp=add(mesh(box(dr*1.5,.024,.02),DK,0,ym,zf+.05)); sp.rotation.z=i*Math.PI/3; } add(mesh(cyl(.032,.032,.03,8),DK,0,ym,zf+.055,H));
        add(mesh(box(dr*2+.16,.03,.1),FR,0,.045,zf+.08)); if(HI) for(const sx of [-1,1]) add(mesh(box(.03,h1*.8,.03),S,sx*(dr+.07),ym,zf+.01)); }
      for(let i=0;i<a;i++){ const px=-w/2-.02+(i%3)*.13, pz=zf+.2+Math.floor(i/3)*.1; add(mesh(box(.12,.012,.09),WOOD,px,.006,pz)); for(let j=0;j<2+(i%2);j++) add(mesh(box(.1,.035,.05),GD,px,.03+j*.036,pz)); }      // Tresor: Goldbarren auf Paletten
      if(a>=4) for(const sx of [-1,1]) for(const sz of [-1,1]) add(mesh(box(.085,.04,.085),GD,sx*(w/2-.01),y0+h1+.03,sz*(dp/2-.01)));
      if(a>=5){ const dm=add(mesh(ball(.2),GD,0,ry,0)); dm.scale.y=.62; add(mesh(cyl(.012,.012,.12,6),S,0,ry+.16,0)); const cn=add(mesh(cyl(.07,.07,.016,14),GD,0,ry+.27,0,H)); spins.push(cn); }
      if(b){ const tx=-rw/2+.12, tz=-rd/2+.12, th=.2+b*.075; add(mesh(box(.16,th,.16),C2,tx,ry+th/2,tz)); add(mesh(box(.19,.03,.19),A,tx,ry+th+.015,tz));                                         // Zinsen: Börsenturm mit Kurstafel
        for(let k=0;k<Math.min(b,3);k++) add(mesh(box(.168,.022,.168),GRN,tx,ry+th*.35+k*.07,tz));
        const bx=.1, bz=rd/2-.1; add(mesh(box(.3,.19,.02),DK,bx,ry+.115,bz-.012)); for(let k=0;k<4;k++){ const hh=.03+(k+1)*.008*(2+b); add(mesh(box(.04,hh,.012),k===3?GD:GRN,bx-.1+k*.066,ry+.03+hh/2,bz+.004)); }
        if(b>=3){ add(mesh(cyl(.01,.01,.26,5),S,tx,ry+th+.16,tz)); const ds=add(mesh(cyl(.07,.02,.04,10),S,tx+.05,ry+th+.2,tz+.03)); ds.rotation.z=-.9; }
        if(b>=4){ const rg=add(mesh(new THREE.TorusGeometry(.15,.018,6,20),GD,tx,ry+th+.12,tz,H)); spins.push(rg); }
        if(b>=5) add(mesh(ball(.045),M(0x8dffa0,{emissive:0x58d66a,emissiveIntensity:1.2}),tx,ry+th+.31,tz)); }
      if(c){ const ax=w/2+.2, aw=.3, ad=.34+c*.03, ah=.3; for(const sz of [-1,1]) add(mesh(cyl(.012,.012,ah,5),S,ax+aw/2-.02,ah/2,sz*(ad/2-.02)));                                                   // Handel: Marktstand mit gestreiftem Dach
        for(let k=0;k<5;k++){ const s2=add(mesh(box(aw+.04,.022,ad/5),k%2?SAND:Gc,ax-.01,ah+.02,-ad/2+ad/10+k*ad/5)); s2.rotation.z=.22; }
        add(mesh(box(aw-.04,.1,ad-.06),WOOD,ax,.05,0));
        for(let k=0;k<c;k++) add(mesh(box(.085,.07,.085),k%2?WOOD:SAND,ax-.08+(k%3)*.08,.135+Math.floor(k/3)*.07,-.08+(k%2)*.14));
        if(c>=3) for(let k=0;k<2;k++) add(mesh(cyl(.045,.045,.11,10),Gc,-w/2-.14,.055,-.1+k*.13));
        if(c>=4){ const cx=rw/2-.1, cz=-rd/2+.12; add(mesh(cyl(.02,.02,.3,6),S,cx,ry+.15,cz)); const arm=add(mesh(box(.34,.025,.025),Gc,cx+.12,ry+.3,cz)); arm.rotation.z=.12; add(mesh(cyl(.004,.004,.14,4),DK,cx+.27,ry+.25,cz)); add(mesh(box(.07,.06,.07),WOOD,cx+.27,ry+.16,cz)); }
        if(c>=5){ const fx=rw/2-.06, fz=rd/2-.06; add(mesh(cyl(.01,.01,.42,5),S,fx,ry+.21,fz)); for(let k=0;k<2;k++) add(mesh(box(.15,.07,.012),k?GD:Gc,fx+.08,ry+.37-k*.09,fz)); } }
      mz = .5; mlen = 0; top = ry+(a>=5?.3:0)+(b?.25+b*.08:0);
    } else if(type==='bank_alt'){
      const GD = M(THEME.gold,{metalness:.6,roughness:.3,emissive:THEME.gold,emissiveIntensity:.3});
      add(mesh(box(.6+a*.02,.4,.54),FR,0,.2,0)); add(mesh(box(.5,.3,.56),C,0,.2,0));                        // Bunker mit Tresortür und Funkmast
      add(mesh(cyl(.13,.13,.05,seg(20)),GD,0,.2,.29,H)); for(let i=0;i<(HI?3:1);i++){ const sp=add(mesh(box(.2,.025,.02),A,0,.2,.32)); sp.rotation.z=i*Math.PI/3; }
      if(HI){ add(mesh(cyl(.012,.012,.5,6),S,-.24,.7,-.2)); add(mesh(ball(.035),M(0xff3b3b,{emissive:0xff3b3b,emissiveIntensity:.9}),-.24,.96,-.2));
        for(let i=0;i<4;i++) add(mesh(box(.18,.09,.12),M(THEME.sand,{roughness:1,tex:'fabric'}),-.24+i*.16,.05,.34)); }
      add(mesh(box(.64+a*.02,.06,.58),A,0,.43,0));
      for(let i=0;i<1+a;i++) for(let j=0;j<2+(i*2)%3+Math.floor(a/2);j++) add(mesh(cyl(.05,.05,.03,10),GD,(i-a/2)*.11,.48+j*.035,.06+(i%2)*.12));
      for(let i=0;i<b;i++){ add(mesh(cyl(.025,.025,.3+.06*i),Gb,(i-(b-1)/2)*.12,.6+.03*i,-.2)); add(mesh(ball(.05),GD,(i-(b-1)/2)*.12,.79+.06*i,-.2)); }
      if(a>=4) for(const sx of [-1,1]) add(mesh(box(.08,.5,.08),GD,sx*.34,.25,.24));
      if(b>=4){ const rg=add(mesh(new THREE.TorusGeometry(.2,.025,6,20),GD,0,.95,-.2)); spins.push(rg); }
      mz = .5; mlen = 0; top = .62+a*.04+(b?.25+b*.05:0);
    }
    const s = 1+mx*.055+(fused?.08:0); head.scale.setScalar(s);
    const topY = bh+top*s;
    head.userData.spins = spins;
    return {group:g, head, muzzleY:bh+mz*s, mlen:mlen*s, mx, nP};
  },
  wire(){                 // Stacheldraht: Spanische Reiter mit Drahtrollen, liegt auf dem Weg
    const g = new THREE.Group(), Wd = M(THEME.crate,{roughness:.9,tex:'wood'}), St = M(0x8a8f88,{metalness:.6,roughness:.45});
    for(let i=0;i<3;i++){ const an=i/3*Math.PI; for(const k of [-1,1]){ const b=mesh(box(.035,.5,.035),Wd,Math.cos(an)*.02,.17,Math.sin(an)*.02); b.rotation.set(Math.sin(an)*.9*k,0,-Math.cos(an)*.9*k); g.add(b); } }
    for(let i=0;i<7;i++){ const an=i/7*TAU, rg=mesh(new THREE.TorusGeometry(.13,.008,4,12),St,Math.cos(an)*.27,.13,Math.sin(an)*.27); rg.rotation.y=-an; rg.castShadow=false; g.add(rg); }
    { const rg=mesh(new THREE.TorusGeometry(.27,.008,4,20),St,0,.13,0); rg.rotation.x=H; rg.castShadow=false; g.add(rg); }
    return g;
  },
  base(color){            // Fundament eines fusionierten Turms: Munitionsbunker, blockiert wie eine Mauer
    const g = new THREE.Group(), FR = M(THEME.frame,{roughness:.95,tex:'concrete'}), SAND = M(THEME.sand,{roughness:1,tex:'fabric'}), S = M(THEME.steel,{metalness:.5,roughness:.4,tex:'metal'}), WOOD = M(THEME.crate,{roughness:.9,tex:'wood'});
    const P = new THREE.Color(color).lerp(new THREE.Color(0x3b3e31),.42).getHex();
    g.add(mesh(cyl(.4,.44,.2,8),FR,0,.1,0)); { const r=mesh(cyl(.3,.4,.1,8),FR,0,.25,0); g.add(r); }
    g.add(mesh(cyl(.13,.13,.03,10),S,0,.31,0)); g.add(mesh(box(.05,.02,.16),M(P,{roughness:.7}),0,.33,0));                       // Luke mit Farbstreifen des Pfads
    for(let i=0;i<5;i++){ const an=i/5*TAU+.4, sb=mesh(box(.2,.1,.13),SAND,Math.sin(an)*.43,.05,Math.cos(an)*.43); sb.rotation.y=an; g.add(sb); }
    g.add(mesh(box(.16,.12,.12),WOOD,.3,.26,.12)); g.add(mesh(cyl(.035,.035,.16,6),S,-.28,.28,-.14));
    /* Versorgungsposten: Tarnplane, Kistenstapel, Fässer, Funkmast und Wimpel in der Farbe des Pfads */
    { const TP=M(0x4d5a3a,{roughness:1,tex:'camo',side:THREE.DoubleSide}), PM=M(P,{roughness:.7}), BR=M(0x8a3a2a,{roughness:.7});
      for(const sx of [-1,1]){ const tp=mesh(box(.34,.012,.4),TP,sx*.15-.02,.47,-.08); tp.rotation.z=-sx*.5; g.add(tp); } for(const [x,z] of [[-.3,.1],[.26,.1],[-.3,-.26],[.26,-.26]]) g.add(mesh(cyl(.012,.012,.26,5),S,x-.02,.33,z));
      g.add(mesh(box(.15,.1,.11),WOOD,-.12,.36,-.1)); g.add(mesh(box(.13,.09,.1),WOOD,.06,.355,-.14)); g.add(mesh(box(.12,.08,.1),SAND,-.03,.45,-.12)); g.add(mesh(box(.155,.02,.115),PM,-.12,.385,-.1));
      for(let i=0;i<2;i++){ g.add(mesh(cyl(.05,.05,.13,10),BR,.33+i*.0,.065,-.22-i*.12)); g.add(mesh(cyl(.052,.052,.015,10),S,.33,.1,-.22-i*.12)); }
      g.add(mesh(cyl(.008,.008,.62,5),S,-.34,.45,.26)); g.add(mesh(box(.012,.07,.16),PM,-.34,.71,.34)); if(HI) g.add(mesh(ball(.018),M(0xff5a4a,{emissive:0xff5a4a,emissiveIntensity:1}),-.34,.77,.26)); }
    return g;
  },
  hero(id){          // body und arm werden für Animationen bewegt
    const col = THEME.heroes[id], g = new THREE.Group(), body = new THREE.Group(), arm = new THREE.Group();
    const Cc = M(col), D = M(0x2a3142), skin = M(0xf0c9a0), E = M(col,{emissive:col,emissiveIntensity:.6}), St = M(THEME.steel);
    g.add(mesh(cyl(.34,.4,.12,10),D,0,.06,0)); g.add(mesh(cyl(.37,.39,.05,16),E,0,.14,0)); g.add(body);
    const Dk = M(shade(col,.6));
    for(const sx of [-1,1]){ body.add(mesh(box(.1,.28,.11),Dk,sx*.075,.3,0)); body.add(mesh(box(.11,.07,.16),D,sx*.075,.18,.02)); }      // Beine und Stiefel
    body.add(mesh(box(.28,.28,.17),Cc,0,.57,0)); body.add(mesh(box(.29,.045,.18),D,0,.44,0)); body.add(mesh(box(.05,.05,.02),M(THEME.gold),0,.44,.095));   // Rumpf, Gurt
    body.add(mesh(cyl(.05,.05,.05),skin,0,.73,0)); body.add(mesh(ball(.13),skin,0,.8,0));
    body.add(mesh(box(.07,.28,.08),Cc,-.2,.55,0)); body.add(mesh(ball(.045),skin,-.2,.39,0));
    if(HI){ for(const sx of [-1,1]) body.add(mesh(box(.09,.05,.1),Dk,sx*.2,.7,0)); body.add(mesh(box(.1,.08,.02),Dk,-.07,.6,.09)); }
    for(const sx of [-1,1]) body.add(mesh(new THREE.SphereGeometry(.022,6,4),M(0x111111),sx*.05,.82,.115));
    arm.position.set(.2,.66,0); body.add(arm); arm.add(mesh(box(.07,.28,.08),Cc,0,-.13,0)); arm.add(mesh(ball(.045),skin,0,-.29,0));
    if(id==='cmd'){ body.add(mesh(cyl(.15,.15,.07,10),D,0,.93,0)); body.add(mesh(box(.2,.03,.12),D,0,.9,.12));
      for(const s of [-1,1]) body.add(mesh(box(.12,.06,.14),M(THEME.gold),s*.2,.66,0));
      arm.add(mesh(cyl(.015,.015,.9),St,.07,.12,.06)); arm.add(mesh(box(.02,.2,.3),E,.07,.46,.22)); }
    if(id==='eng'){ body.add(mesh(new THREE.SphereGeometry(.15,8,6,0,TAU,0,H),M(THEME.gold),0,.84,0)); body.add(mesh(box(.2,.26,.12),D,0,.5,-.18));
      arm.add(mesh(box(.05,.4,.05),St,.07,.0,.08)); arm.add(mesh(box(.14,.08,.05),St,.07,.22,.08)); }
    if(id==='ice'){ body.add(mesh(cone(.17,.4,8),Cc,0,1.08,0)); body.add(mesh(cyl(.22,.22,.03,10),Cc,0,.9,0));
      arm.add(mesh(cyl(.018,.018,1),M(0x6b5a44),.07,.1,.08)); arm.add(mesh(new THREE.OctahedronGeometry(.1),E,.07,.68,.08)); }
    if(id==='hunt'){ body.add(mesh(cyl(.26,.26,.03,10),Cc,0,.9,0)); body.add(mesh(cyl(.13,.15,.12,8),Cc,0,.97,0)); body.add(mesh(box(.3,.4,.04),M(0x5a3d2a),0,.45,-.16));
      arm.add(mesh(cyl(.025,.025,.8),D,.05,-.22,.3,H)); }
    if(id==='smith'){ body.add(mesh(box(.24,.3,.04),D,0,.4,.14)); body.add(mesh(box(.22,.05,.06),M(0x222222),0,.83,.11));
      arm.add(mesh(box(.04,.5,.04),M(0x6b5a44),.07,.05,.08)); arm.add(mesh(box(.2,.13,.13),St,.07,.33,.08)); }
    if(id==='scout'){ body.add(mesh(cyl(.15,.13,.05,10),Cc,.03,.93,0)); body.add(mesh(box(.18,.24,.1),D,0,.5,-.17)); body.add(mesh(cyl(.01,.01,.5),St,.07,.85,-.17));
      for(const sx of [-1,1]) arm.add(mesh(cyl(.035,.035,.14),D,sx*.04-.1,.22,.16,H)); }
    if(id==='demo'){ body.add(mesh(new THREE.SphereGeometry(.15,8,6,0,TAU,0,H),D,0,.84,0)); const bd=mesh(box(.3,.05,.3),M(0x6b5a44),0,.5,0); bd.rotation.z=.6; body.add(bd);
      arm.add(mesh(ball(.11),M(0x1c1f1a),.07,.12,.1)); arm.add(mesh(cyl(.012,.012,.1),E,.07,.26,.1)); }
    if(id==='trade'){ body.add(mesh(cyl(.14,.14,.06,10),Cc,0,.93,0)); body.add(mesh(box(.18,.02,.1),Cc,0,.91,.13));
      arm.add(mesh(box(.2,.16,.2),M(THEME.crate,{roughness:.9,tex:'wood'}),.07,.08,.14)); arm.add(mesh(cyl(.06,.06,.02,10),M(THEME.gold,{emissive:THEME.gold,emissiveIntensity:.4}),.07,.18,.14)); }
    return {group:g, body, arm};
  },
  enemy(type){          // feindliche Fahrzeuge, Fahrtrichtung +z
    const E = THEME.enemies[type], s = E.size, g = new THREE.Group();
    const C = M(E.color,{tex:'camo'}), A = M(E.accent,{tex:'metal'}), D = M(0x1c1f1a,{roughness:.9}), St = M(THEME.steel,{metalness:.5,roughness:.35,tex:'metal'}), Gl = M(0x9fd0e8,{roughness:.2,metalness:.4});
    const add = m => { g.add(m); return m; }, LiA2 = () => M(0xfff2b0,{emissive:0xfff2b0,emissiveIntensity:.9}), A2 = () => M(shade(E.color,.72),{tex:'metal'});
    const wheels = (w,l,r) => { for(const sx of [-1,1]) for(const sz of [-1,1]){ const wm=add(mesh(cyl(r,r,r*.7,10),D,sx*w,r,sz*l)); wm.rotation.z=H; } };
    const treadList = [], treads = (x,y,l,wd) => { const n=7; for(let i=0;i<n;i++){ const c=add(mesh(box(wd,s*.05,l/n*.5),St,x,y,-l/2+(i+.5)*l/n)); c.castShadow=false; treadList.push({m:c,l}); } };     // Kettenglieder, laufen beim Fahren
    const tracks = (w,l,hh) => { for(const sx of [-1,1]){ add(mesh(box(s*.42,hh,l),D,sx*w,hh/2,0)); add(mesh(box(s*.36,hh*.3,l*.9),A,sx*w*.98,hh*.82,0)); treads(sx*w,hh+s*.012,l,s*.43); } };
    const NUM = n => { const key='num'+n; if(!TEX[key]){ const cv=document.createElement('canvas'); cv.width=96; cv.height=48; const x=cv.getContext('2d'); x.font='900 40px "Saira Stencil One", Impact, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='rgba(240,236,220,.92)'; x.fillText(n,48,26); TEX[key]=new THREE.CanvasTexture(cv); }
      return matCache[key] || (matCache[key]=new THREE.MeshBasicMaterial({map:TEX[key],transparent:true,depthWrite:false,side:THREE.DoubleSide})); };
    const number = (x,y,z,w) => { if(!HI) return; const nm=String(100+((type.length*37+type.charCodeAt(0)*13)%900)), mt=NUM(nm); for(const sx of [-1,1]){ const p=new THREE.Mesh(new THREE.PlaneGeometry(w,w*.5),mt); p.position.set(sx*x,y,z); p.rotation.y=sx*H; p.userData.own=false; g.add(p); } };      // taktische Nummer auf beiden Seiten
    const stow = (x,y,z,k) => { if(!HI) return; const J=M(0x3d4a30,{roughness:.8}), R=M(THEME.sand,{roughness:1,tex:'fabric'}), W=M(THEME.crate,{roughness:.9,tex:'wood'}); k=k||1;
      add(mesh(box(s*.16*k,s*.24*k,s*.1*k),J,x,y+s*.12*k,z)); add(mesh(box(s*.16*k,s*.24*k,s*.1*k),J,x+s*.19*k,y+s*.12*k,z)); const rl=add(mesh(cyl(s*.09*k,s*.09*k,s*.5*k,7),R,x+s*.08*k,y+s*.09*k,z-s*.16*k)); rl.rotation.z=H; add(mesh(box(s*.26*k,s*.16*k,s*.2*k),W,x-s*.28*k,y+s*.08*k,z-s*.05*k)); };   // Kanister, Rolle, Kiste
    let h = s*1.6, body = null;
    if(type==='runner'){ body=add(mesh(box(s*1.3,s*.55,s*2.1),C,0,s*.65,0)); add(mesh(box(s*1.15,s*.5,s*.9),A,0,s*1.15,-s*.2)); add(mesh(box(s*1,s*.3,s*.05),Gl,0,s*1.15,s*.27)); add(mesh(box(s*.9,s*.12,s*.3),D,0,s*.5,s*1.1)); wheels(s*.7,s*.7,s*.36); }
    if(type==='mini'){ body=add(mesh(box(s*1.2,s*.6,s*1.8),C,0,s*.7,0)); add(mesh(ball(s*.42),A,0,s*1.25,0)); wheels(s*.65,s*.6,s*.34); }
    if(type==='fast'){ body=add(mesh(box(s*.45,s*.55,s*2),C,0,s*.8,0)); add(mesh(box(s*.5,s*.75,s*.45),A,0,s*1.45,-s*.2)); add(mesh(ball(s*.3),D,0,s*2,-s*.2)); add(mesh(box(s*.9,s*.06,s*.08),D,0,s*1.3,s*.6));
      for(const sz of [-1,1]){ const w=add(mesh(cyl(s*.5,s*.5,s*.25,12),D,0,s*.5,sz*s*.95)); w.rotation.z=H; } h=s*2.2; }
    if(type==='tank'){ tracks(s*.85,s*2.4,s*.7); body=add(mesh(box(s*1.5,s*.6,s*2.2),C,0,s*.8,0)); add(mesh(cyl(s*.6,s*.72,s*.45,8),A,0,s*1.3,-s*.1)); add(mesh(cyl(s*.12,s*.12,s*1.5),D,0,s*1.3,s*.8,H)); add(mesh(box(s*.3,s*.12,s*.3),D,s*.25,s*1.6,-s*.2)); h=s*1.8; }
    if(type==='breaker'){ tracks(s*.85,s*2.3,s*.7); body=add(mesh(box(s*1.5,s*.8,s*2),C,0,s*.9,-s*.1)); add(mesh(box(s*1.1,s*.6,s*.9),A,0,s*1.55,-s*.4)); add(mesh(box(s*.95,s*.3,s*.05),Gl,0,s*1.6,s*.07));
      const bl=add(mesh(box(s*2.3,s*1.1,s*.2),St,0,s*.65,s*1.35)); bl.rotation.x=-.25; for(const sx of [-1,1]) add(mesh(box(s*.15,s*.2,s*.8),D,sx*s*.8,s*.6,s*1));
      add(mesh(ball(s*.15),M(0xffb300,{emissive:0xffb300,emissiveIntensity:.9}),0,s*1.95,-s*.4)); h=s*2.1; }
    if(type==='healer'){ const R=M(E.accent,{emissive:E.accent,emissiveIntensity:.5}); body=add(mesh(box(s*1.3,s*1.1,s*2.2),C,0,s*1,0));
      add(mesh(box(s*.25,s*.06,s*.8),R,0,s*1.58,0)); add(mesh(box(s*.8,s*.06,s*.25),R,0,s*1.58,0));
      for(const sx of [-1,1]){ add(mesh(box(.02,s*.6,s*.2),R,sx*s*.66,s*1,0)); add(mesh(box(.02,s*.2,s*.6),R,sx*s*.66,s*1,0)); }
      add(mesh(box(s*1.1,s*.4,s*.05),Gl,0,s*1.2,s*1.1)); wheels(s*.7,s*.7,s*.36); h=s*1.8; }
    if(type==='splitter'){ body=add(mesh(box(s*1.3,s*.4,s*2.6),C,0,s*.6,0)); add(mesh(box(s*1.2,s*.8,s*.7),A,0,s*1.1,s*.9)); add(mesh(box(s*1,s*.3,s*.05),Gl,0,s*1.2,s*1.26));
      for(let i=0;i<3;i++) add(mesh(box(s*.7,s*.6,s*.5),M(THEME.crate,{roughness:.9,tex:'wood'}),(i%2?.15:-.15)*s,s*1.1,-s*1+i*s*.55)); wheels(s*.7,s*.9,s*.36); h=s*1.7; }
    if(type==='flyer'){ body=add(mesh(box(s*.9,s*.4,s*1.3),C,0,s*1,0)); add(mesh(ball(s*.28),D,0,s*.8,s*.5)); const rotors=[];
      for(const sx of [-1,1]) for(const sz of [-1,1]){ const arm=add(mesh(box(s*.12,s*.1,s*1),A,sx*s*.6,s*1.05,sz*s*.55)); arm.rotation.y=sx*sz*.8;
        const bl=add(mesh(box(s*1.1,.02,s*.14),D,sx*s*.95,s*1.2,sz*s*.95)); rotors.push(bl); }
      g.userData.rotors=rotors; h=s*1.6; }
    if(type==='ghost'){ const Tm=M(E.color,{transparent:true,opacity:.45}), Net=M(E.accent,{transparent:true,opacity:.35,side:THREE.DoubleSide});
      body=add(mesh(box(s*1.35,s*.4,s*2.2),Tm,0,s*.6,0)); { const geo=cone(s*.95,s*.9,4); geo.rotateX(H); geo.rotateZ(Math.PI/4); const nz=add(mesh(geo,Tm,0,s*.6,s*1.45)); nz.scale.y=.42; } add(mesh(box(s*1.0,s*.3,s*.9),Tm,0,s*.93,-s*.25));
      { const nt=add(mesh(new THREE.ConeGeometry(s*1.5,s*.9,7,1,true),Net,0,s*1.05,0)); nt.scale.z=1.5; nt.castShadow=false; for(let i=0;i<5;i++){ const lf=add(mesh(new THREE.IcosahedronGeometry(s*.16,0),Net,Math.sin(i*2.1)*s*.7,s*(.85+.1*(i%2)),Math.cos(i*1.7)*s*.9)); lf.castShadow=false; } }      // Tarnnetz mit Laub
      for(const sx of [-1,1]) for(const sz of [-1,1]){ const w=add(mesh(cyl(s*.3,s*.3,s*.24,10),M(0x1c1f1a,{transparent:true,opacity:.6}),sx*s*.66,s*.3,sz*s*.75)); w.rotation.z=H; } h=s*1.5; }
    if(type==='yeti'){ body=add(mesh(box(s*1.3,s*.95,s*2.2),C,0,s*.95,0)); add(mesh(box(s*1.05,s*.3,s*.05),Gl,0,s*1.18,s*1.11)); const Ic=M(E.accent,{emissive:E.accent,emissiveIntensity:.6});
      for(const sx of [-1,1]){ for(let i=0;i<4;i++) add(mesh(box(s*.035,s*1.0,s*.035),St,sx*s*.72,s*.98,-s*.9+i*s*.6)); for(const y of [.55,1.4]) add(mesh(box(s*.035,s*.035,s*2.0),St,sx*s*.72,s*y,0)); }      // Faraday-Käfig
      for(let i=0;i<3;i++){ add(mesh(box(s*1.48,s*.035,s*.035),St,0,s*1.48,-s*.8+i*s*.8)); const co=add(mesh(cyl(s*.13,s*.13,s*.3,8),Ic,(i-1)*s*.38,s*1.62,-s*.35)); for(let k=0;k<3;k++) add(mesh(cyl(s*.17,s*.17,s*.03,8),St,(i-1)*s*.38,s*(1.52+k*.1),-s*.35)); }                      // Isolatoren auf dem Dach
      for(const sx of [-1,1]) add(mesh(box(s*.03,s*.3,s*.03),St,sx*s*.4,s*.2,-s*1.1)); wheels(s*.7,s*.72,s*.38); add(mesh(ball(s*.1),LiA2(),-s*.4,s*.8,s*1.12)); add(mesh(ball(s*.1),LiA2(),s*.4,s*.8,s*1.12)); h=s*2; }
    if(type==='shell'){ body=add(mesh(box(s*1.5,s*.8,s*2.4),C,0,s*.9,0)); wheels(s*.8,s*.8,s*.38); add(mesh(cyl(s*.3,s*.36,s*.3,8),A,0,s*1.62,-s*.3)); add(mesh(cyl(s*.07,s*.07,s*.9),D,0,s*1.62,s*.25,H));
      const ar=new THREE.Group(); ar.add(mesh(box(s*1.7,s*.12,s*2.2),St,0,s*1.4,0)); for(const sx of [-1,1]) ar.add(mesh(box(s*.12,s*.7,s*2.4),St,sx*s*.85,s*.85,0));
      const fr=mesh(box(s*1.6,s*.7,s*.12),St,0,s*.95,s*1.25); fr.rotation.x=-.4; ar.add(fr); g.add(ar); g.userData.armor=ar; h=s*1.9; }
    if(type==='boss'){ tracks(s*.95,s*2.6,s*.6); body=add(mesh(box(s*1.7,s*.6,s*2.5),C,0,s*.8,0)); add(mesh(box(s*1.2,s*.5,s*1.2),A2(),0,s*1.3,-s*.1)); add(mesh(box(s*1.72,s*.1,s*.5),M(E.accent,{roughness:.7}),0,s*1.08,-s*.9)); for(const sx of [-1,1]) add(mesh(box(s*.08,s*.45,s*2.4),St,sx*s*1.2,s*.5,0));
      for(const sx of [-1,1]) add(mesh(cyl(s*.1,s*.1,s*1.6),D,sx*s*.25,s*1.3,s*1.1,H)); add(mesh(cyl(.012,.012,s*1.4),St,-s*.4,s*2.1,-s*.5));
      add(mesh(box(.02,s*.3,s*.5),M(E.accent,{emissive:E.accent,emissiveIntensity:.6}),-s*.4,s*2.65,-s*.25)); h=s*2; }
    if(type==='aa'){ const Dk2=M(0x1c1f1a,{roughness:.9}); tracks(s*.82,s*2.3,s*.5); body=add(mesh(box(s*1.5,s*.6,s*2.3),C,0,s*.85,0)); { const fr=add(mesh(box(s*1.44,s*.4,s*.4),C,0,s*.72,s*1.2)); fr.rotation.x=.6; }
      add(mesh(cyl(s*.52,s*.62,s*.42,8),A,0,s*1.36,-s*.15)); add(mesh(box(s*.9,s*.5,s*.5),A,0,s*1.5,-s*.55)); for(const sx of [-1,1]) for(const dy of [0,.18]){ const b=add(mesh(cyl(s*.05,s*.05,s*1.5,6),Dk2,sx*s*.22,s*(1.75+dy*1.4),s*.35+dy*s)); b.rotation.x=.75; }      // Vierlingsflak, schräg nach oben
      { const ds=add(mesh(cyl(s*.3,s*.1,s*.1,10),St,0,s*2.05,-s*.6)); ds.rotation.x=-.6; (g.userData.rotors=g.userData.rotors||[]).push(ds); } stow(-s*.1,s*1.2,-s*.95); number(s*.77,s*.9,0,s*.7); h=s*2.3; }
    /* ---- Endbosse ---- */
    if(type==='warlord'||type==='fortress'||type==='cruiser'){ const K=type==='cruiser'?2:type==='fortress'?1:0, L=s*(2.8+K*.55), Wd=s*(1.75+K*.2), Acc=M(E.accent,{roughness:.6,metalness:.3}), Dk2=M(0x1c1f1a,{roughness:.9}), TU=M(shade(E.color,.78),{tex:'metal',metalness:.3});
      tracks(Wd*.56,L+s*.2,s*.62); if(K===2) tracks(Wd*.9,L*.7,s*.5);                                                                                     // Landkreuzer: vier Kettenwerke
      body=add(mesh(box(Wd,s*.62,L),C,0,s*.88,0)); { const fr=add(mesh(box(Wd*.96,s*.5,s*.5),C,0,s*.72,L/2+s*.1)); fr.rotation.x=.6; } for(const sx of [-1,1]) add(mesh(box(s*.08,s*.52,L*.96),St,sx*(Wd*.56+s*.24),s*.52,0));
      add(mesh(box(Wd*1.02,s*.12,s*.45),Acc,0,s*1.05,-L*.36));                                                                                           // Kennstreifen
      const turret=(z,k,brl)=>{ const T=new THREE.Group(), ad=q=>{ T.add(q); return q; }; T.position.set(0,0,z); g.add(T); (g.userData.turrets=g.userData.turrets||[]).push(T); T.userData.len=s*2.35*k; T.userData.h=s*1.2+s*.25*k;      // drehbarer Turm
        const tu=ad(mesh(cyl(s*.62*k,s*.8*k,s*.46*k,8),TU,0,s*1.2+s*.23*k,0)); tu.rotation.y=Math.PI/8; ad(mesh(box(s*.7*k,s*.3*k,s*.6*k),TU,0,s*1.2+s*.23*k,-s*.7*k)); add(mesh(cyl(s*.64*k,s*.66*k,s*.07*k,8),Acc,0,s*1.2+s*.03,z));
        for(let i=0;i<brl;i++){ const x=(i-(brl-1)/2)*s*.3*k; ad(mesh(cyl(s*.11*k,s*.13*k,s*1.9*k,8),Dk2,x,s*1.2+s*.25*k,s*1.25*k,H)); ad(mesh(cyl(s*.17*k,s*.17*k,s*.26*k,8),Dk2,x,s*1.2+s*.25*k,s*2.2*k,H)); } ad(mesh(cyl(s*.2*k,s*.2*k,s*.08,8),Dk2,-s*.25*k,s*1.2+s*.5*k,-s*.15*k)); };
      if(K===0){ turret(-s*.1,1,2); for(let i=0;i<5;i++){ const sp=add(mesh(cone(s*.12,s*.5,4),St,(i-2)*Wd*.22,s*.55,L/2+s*.45)); sp.rotation.x=H; } }                                    // Sturmpanzer: Zwillingsrohr, Rammsporn
      if(K===1){ turret(s*.55,1,1); turret(-s*.95,.72,2); add(mesh(box(Wd*.7,s*.3,s*.5),TU,0,s*1.35,-s*.2)); }                                                                               // Belagerungspanzer: zwei Türme
      if(K===2){ turret(s*.95,1.05,2); turret(-s*1.25,.8,2); add(mesh(box(Wd*.62,s*.55,s*.9),TU,0,s*1.48,-s*.15)); add(mesh(box(Wd*.5,s*.16,s*.05),Gl,0,s*1.58,s*.31));
        add(mesh(cyl(.014,.014,s*1.7,5),St,-Wd*.2,s*2.6,-s*.5)); add(mesh(ball(s*.09),M(0xff3b3b,{emissive:0xff3b3b,emissiveIntensity:1}),-Wd*.2,s*3.48,-s*.5)); const rd=add(mesh(box(s*.9,s*.05,s*.14),St,Wd*.18,s*2.0,-s*.5)); g.userData.rotors=[rd]; add(mesh(cyl(.014,.014,s*.5,5),St,Wd*.18,s*1.8,-s*.5));
        for(const sx of [-1,1]) for(let i=0;i<4;i++) add(mesh(cyl(s*.07,s*.07,s*.22,6),Dk2,sx*Wd*.42,s*1.3,-L*.3+i*s*.2)).rotation.x=-.7; }                                                    // Landkreuzer: drei Türme, Brücke, Mast, Radar
      stow(-s*.2,s*1.2,-L/2+s*.2,1.2); number(Wd*.5+s*.02,s*.95,s*.2,s*.9); h=s*(2.1+K*.35); }
    /* ---- zweite Fahrzeugreihe ---- */
    const SAND = M(THEME.sand,{roughness:1,tex:'fabric'}), LiA = M(0xfff2b0,{emissive:0xfff2b0,emissiveIntensity:.9}), RdA = M(0xff3b3b,{emissive:0xff3b3b,emissiveIntensity:.9});
    const lamps = (w,y,z) => { for(const sx of [-1,1]) add(mesh(ball(s*.09),LiA,sx*w,y,z)); };
    if(type==='suv'){ body=add(mesh(box(s*1.3,s*.6,s*2.3),C,0,s*.72,0)); add(mesh(box(s*1.2,s*.55,s*1.3),A,0,s*1.28,-s*.25)); add(mesh(box(s*1.05,s*.34,s*.05),Gl,0,s*1.3,s*.42)); add(mesh(box(s*1.1,s*.05,s*1.1),D,0,s*1.6,-s*.25));
      add(mesh(box(s*.5,s*.2,s*.6),SAND,0,s*1.72,-s*.3)); { const sw=add(mesh(cyl(s*.32,s*.32,s*.2,10),D,0,s*.9,-s*1.25)); sw.rotation.x=H; } add(mesh(box(s*1.34,s*.14,s*.16),D,0,s*.5,s*1.2)); wheels(s*.72,s*.75,s*.4); lamps(s*.42,s*.78,s*1.16); h=s*1.9; }
    if(type==='quad'){ body=add(mesh(box(s*.7,s*.4,s*1.7),C,0,s*.85,0)); add(mesh(box(s*.5,s*.7,s*.4),A,0,s*1.45,-s*.25)); add(mesh(ball(s*.3),D,0,s*2.0,-s*.22)); add(mesh(box(s*1.1,s*.07,s*.08),D,0,s*1.5,s*.45));
      add(mesh(box(s*.5,s*.18,s*.5),D,0,s*1.1,-s*.75)); for(const sx of [-1,1]) for(const sz of [-1,1]){ const w=add(mesh(cyl(s*.44,s*.44,s*.36,10),D,sx*s*.72,s*.44,sz*s*.72)); w.rotation.z=H; } add(mesh(ball(s*.1),LiA,0,s*1.05,s*.86)); h=s*2.3; }
    if(type==='truck'){ body=add(mesh(box(s*1.35,s*.35,s*3),C,0,s*.62,0)); add(mesh(box(s*1.3,s*.9,s*.85),A,0,s*1.2,s*1.05)); add(mesh(box(s*1.12,s*.36,s*.05),Gl,0,s*1.36,s*1.49));
      add(mesh(box(s*1.3,s*.62,s*1.95),SAND,0,s*1.1,-s*.45)); { const tp=add(mesh(cyl(s*.65,s*.65,s*1.95,8,1,false,0,Math.PI),SAND,0,s*1.4,-s*.45)); tp.rotation.set(H,0,H); }                                // Plane mit rundem Dach
      for(const sx of [-1,1]) for(const z of [1.05,-.35,-1.05]){ const w=add(mesh(cyl(s*.38,s*.38,s*.28,10),D,sx*s*.72,s*.38,z*s)); w.rotation.z=H; } lamps(s*.45,s*.85,s*1.5); add(mesh(box(s*1.4,s*.14,s*.12),D,0,s*.5,s*1.55)); h=s*2.2; }
    if(type==='heli'){ body=add(mesh(ball(s*.62),C,0,s*1.05,s*.25)); body.scale.set(1,.9,1.5); add(mesh(ball(s*.42),Gl,0,s*1.12,s*.82)); { const tb=add(mesh(cyl(s*.08,s*.2,s*1.7,6),C,0,s*1.15,-s*1.2)); tb.rotation.x=H; } add(mesh(box(s*.06,s*.55,s*.3),A,0,s*1.45,-s*2));
      add(mesh(cyl(s*.07,s*.07,s*.35,6),D,0,s*1.72,s*.2)); const rotors=[]; for(let i=0;i<2;i++){ const bl=add(mesh(box(s*3.2,.02,s*.16),D,0,s*1.92,s*.2)); bl.rotation.y=i*H; rotors.push(bl); } { const tr=add(mesh(box(.02,s*.7,s*.1),D,s*.1,s*1.45,-s*2)); }
      for(const sx of [-1,1]){ add(mesh(box(s*.07,s*.07,s*1.5),D,sx*s*.5,s*.3,s*.2)); for(const z of [-.2,.6]) add(mesh(box(s*.05,s*.4,s*.05),D,sx*s*.45,s*.5,z*s)); add(mesh(box(s*.3,s*.16,s*.7),A,sx*s*.68,s*.85,s*.2)); } g.userData.rotors=rotors; h=s*2; }
    if(type==='fog'){ body=add(mesh(box(s*1.3,s*.75,s*2.2),C,0,s*.85,0)); add(mesh(box(s*1.2,s*.5,s*.7),A,0,s*1.4,s*.6)); add(mesh(box(s*1.05,s*.3,s*.05),Gl,0,s*1.42,s*.96));
      for(let i=0;i<6;i++){ const tb=add(mesh(cyl(s*.13,s*.13,s*.55,8),D,(i%3-1)*s*.34,s*1.45+(i>2?s*.24:0),-s*.55)); tb.rotation.x=-.9; } wheels(s*.7,s*.72,s*.38); lamps(s*.42,s*.85,s*1.12); h=s*2; }
    if(type==='half'){ body=add(mesh(box(s*1.3,s*.55,s*2.5),C,0,s*.8,0)); add(mesh(box(s*1.2,s*.55,s*.75),A,0,s*1.32,s*.6)); add(mesh(box(s*1.05,s*.3,s*.05),Gl,0,s*1.36,s*.99));
      for(const sx of [-1,1]){ const w=add(mesh(cyl(s*.38,s*.38,s*.26,10),D,sx*s*.72,s*.38,s*.95)); w.rotation.z=H; add(mesh(box(s*.36,s*.5,s*1.4),D,sx*s*.72,s*.27,-s*.55)); treads(sx*s*.72,s*.53,s*1.4,s*.37); add(mesh(box(s*.06,s*.5,s*1.5),A,sx*s*.66,s*1.3,-s*.5)); }
      { const sh=add(mesh(box(s*.9,s*.55,s*.06),St,0,s*1.5,-s*.25)); sh.rotation.x=-.15; } add(mesh(cyl(s*.06,s*.06,s*.8,6),D,0,s*1.5,s*.12,H)); lamps(s*.42,s*.85,s*1.27); h=s*1.9; }
    if(type==='fuel'){ body=add(mesh(box(s*1.3,s*.3,s*2.9),D,0,s*.6,0)); add(mesh(box(s*1.25,s*.85,s*.8),C,0,s*1.15,s*1.05)); add(mesh(box(s*1.08,s*.34,s*.05),Gl,0,s*1.3,s*1.46));
      { const tk=add(mesh(cyl(s*.62,s*.62,s*1.9,12),M(E.accent,{metalness:.6,roughness:.35,tex:'metal'}),0,s*1.3,-s*.45)); tk.rotation.x=H; for(const z of [-1.2,.3]){ const rg=add(mesh(cyl(s*.64,s*.64,s*.1,12),M(0xd9a520,{roughness:.6}),0,s*1.3,z*s)); rg.rotation.x=H; } }
      add(mesh(cyl(s*.16,s*.16,s*.12,8),D,0,s*1.95,-s*.45)); for(const sx of [-1,1]) for(const z of [1.05,-.35,-1.05]){ const w=add(mesh(cyl(s*.38,s*.38,s*.28,10),D,sx*s*.72,s*.38,z*s)); w.rotation.z=H; } lamps(s*.45,s*.85,s*1.47); h=s*2.1; }
    if(type==='shield'){ body=add(mesh(box(s*1.4,s*.7,s*2.2),C,0,s*.85,0)); { const tp=add(mesh(cyl(s*.5,s*.75,s*.4,6),C,0,s*1.4,0)); } add(mesh(cyl(s*.1,s*.1,s*.5,6),St,0,s*1.85,0));
      add(mesh(ball(s*.22),M(E.accent,{emissive:E.accent,emissiveIntensity:.9}),0,s*2.2,0)); wheels(s*.75,s*.75,s*.4); lamps(s*.45,s*.85,s*1.12);
      const bub=new THREE.Mesh(new THREE.SphereGeometry(s*2.05,14,10),new THREE.MeshBasicMaterial({color:E.accent,transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending})); bub.userData.own=true; bub.position.y=s*.9; g.add(bub); g.userData.shield=bub; h=s*2.4; }
    if(type==='jam'){ body=add(mesh(box(s*1.3,s*.95,s*2.3),C,0,s*.98,0)); add(mesh(box(s*1.05,s*.32,s*.05),Gl,0,s*1.2,s*1.16)); add(mesh(cyl(.012,.012,s*1.6,5),St,-s*.35,s*2.2,-s*.6));
      { const ds=add(mesh(new THREE.ConeGeometry(s*.45,s*.24,10,1,true),M(E.accent,{side:THREE.DoubleSide,metalness:.4}),s*.15,s*1.75,-s*.2)); ds.rotation.x=-2.3; g.userData.rotors=[add(mesh(box(s*.9,s*.04,s*.1),St,-s*.35,s*2.95,-s*.6))]; }
      add(mesh(ball(s*.1),RdA,-s*.35,s*3.02,-s*.6)); for(const sx of [-1,1]) add(mesh(box(s*.04,s*.5,s*1.2),A,sx*s*.67,s*1.1,-s*.2)); wheels(s*.7,s*.75,s*.38); lamps(s*.42,s*.8,s*1.17); h=s*2.1; }
    if(type==='arv'){ tracks(s*.85,s*2.5,s*.65); body=add(mesh(box(s*1.5,s*.65,s*2.3),C,0,s*.85,0)); add(mesh(box(s*1.1,s*.5,s*.9),A,0,s*1.4,-s*.5));
      { const bm=add(mesh(box(s*.18,s*.18,s*2),St,s*.3,s*1.75,s*.45)); bm.rotation.x=-.5; add(mesh(cyl(s*.01+.008,s*.01+.008,s*.9,4),D,s*.3,s*1.8,s*1.3)); add(mesh(box(s*.2,s*.16,s*.2),D,s*.3,s*1.32,s*1.3)); }
      add(mesh(cyl(s*.24,s*.24,s*.5,8),D,-s*.35,s*1.32,s*.55)).rotation.z=H; { const bl=add(mesh(box(s*1.8,s*.5,s*.12),St,0,s*.55,s*1.4)); bl.rotation.x=-.2; } add(mesh(ball(s*.11),M(0xffb300,{emissive:0xffb300,emissiveIntensity:.9}),0,s*1.72,-s*.5)); h=s*2.1; }
    if(type==='bomber'){ { const geo=cone(s*.42,s*2.9,8); geo.rotateX(H); body=add(mesh(geo,C,0,s*1.1,0)); } add(mesh(ball(s*.3),Gl,0,s*1.28,s*.5));
      { const wg=add(mesh(box(s*3.4,s*.08,s*.9),A,0,s*1.05,-s*.2)); const tl=add(mesh(box(s*1.3,s*.06,s*.45),A,0,s*1.1,-s*1.3)); add(mesh(box(s*.06,s*.55,s*.5),A,0,s*1.4,-s*1.3)); }
      const rotors=[]; for(const sx of [-1,1]){ add(mesh(cyl(s*.17,s*.17,s*.7,8),D,sx*s*.9,s*1.0,s*.1,H)); const pr=add(mesh(box(s*.7,s*.06,.02),D,sx*s*.9,s*1.0,s*.48)); pr.userData.z=1; rotors.push(pr); add(mesh(cyl(s*.1,s*.1,s*.5,6),D,sx*s*.9,s*.8,-s*.15,H)); }
      g.userData.props=rotors; h=s*1.7; }
    if(type==='heavy'){ tracks(s*.98,s*2.9,s*.62); body=add(mesh(box(s*1.75,s*.6,s*2.8),C,0,s*.85,0)); for(const sx of [-1,1]) add(mesh(box(s*.08,s*.5,s*2.7),St,sx*s*1.2,s*.5,0));
      { const tu=add(mesh(cyl(s*.75,s*.95,s*.5,8),A,0,s*1.4,-s*.15)); tu.rotation.y=Math.PI/8; add(mesh(box(s*.8,s*.36,s*.7),A,0,s*1.4,-s*1)); }
      add(mesh(cyl(s*.13,s*.15,s*2.2,8),D,0,s*1.42,s*1.3,H)); add(mesh(cyl(s*.19,s*.19,s*.3,8),D,0,s*1.42,s*2.35,H)); add(mesh(cyl(s*.26,s*.26,s*.1,8),D,-s*.3,s*1.7,-s*.3));
      for(const sx of [-1,1]) for(let i=0;i<3;i++) add(mesh(cyl(s*.07,s*.07,s*.22,6),D,sx*s*.72,s*1.5,-s*.3+i*s*.17)).rotation.x=-.7; add(mesh(cyl(.012,.012,s*1.3,5),St,s*.4,s*2.2,-s*.7)); add(mesh(box(s*1.77,s*.12,s*.4),M(E.accent,{roughness:.7}),0,s*1.0,-s*1.1)); h=s*2; }
    if(HI){ const Li=M(0xfff2b0,{emissive:0xfff2b0,emissiveIntensity:.9}), Rd=M(0xff3b3b,{emissive:0xff3b3b,emissiveIntensity:.9});
      const rw=(w,l,n,r)=>{ for(const sx of [-1,1]) for(let i=0;i<n;i++){ const wm=add(mesh(cyl(r,r,s*.2,10),A,sx*w,r,-l+2*l*i/(n-1))); wm.rotation.z=H; } };     // Laufrollen
      if(type==='runner'){ for(const sx of [-1,1]){ add(mesh(box(s*.06,s*.7,s*.06),D,sx*s*.55,s*1.25,-s*.7)); add(mesh(ball(s*.1),Li,sx*s*.4,s*.7,s*1.06)); }
        add(mesh(box(s*1.16,s*.06,s*.06),D,0,s*1.6,-s*.7)); const sw=add(mesh(cyl(s*.3,s*.3,s*.18,10),D,0,s*.8,-s*1.12)); sw.rotation.x=H; }
      if(type==='tank'||type==='boss'){ const k=type==='boss'; rw(s*(k?.97:.87),s*1,5,s*.2); add(mesh(cyl(s*.2,s*.2,s*.06),D,-s*.15,s*(k?1.58:1.55),-s*.25));
        add(mesh(box(s*.2,s*.14,s*.4),D,s*.5,s*.86,-s*1.15)); const gl=add(mesh(box(s*1.45,s*.3,s*.5),C,0,s*.76,s*1.14)); gl.rotation.x=.5; add(mesh(cyl(s*.03,s*.03,s*.6,6),D,s*.15,s*1.75,-s*.25)); }
      if(type==='breaker'){ rw(s*.87,s*.95,4,s*.2); add(mesh(cyl(s*.07,s*.07,s*.7),D,s*.55,s*1.6,-s*.9)); for(const sx of [-1,1]) add(mesh(cyl(s*.05,s*.05,s*.9,6),St,sx*s*.5,s*.9,s*.9,H*.8)); }
      if(type==='healer'){ add(mesh(box(s*.7,s*.1,s*.14),M(0x4da3ff,{emissive:0x4da3ff,emissiveIntensity:.9}),0,s*1.63,s*.8)); for(const sx of [-1,1]) add(mesh(ball(s*.1),Li,sx*s*.45,s*.65,s*1.1)); }
      if(type==='splitter'){ for(const sx of [-1,1]){ add(mesh(box(s*.05,s*.3,s*1.7),A,sx*s*.62,s*.95,-s*.4)); add(mesh(ball(s*.1),Li,sx*s*.4,s*.85,s*1.27)); } }
      if(type==='fast'){ add(mesh(ball(s*.12),Li,0,s*1.05,s*1.02)); add(mesh(cyl(s*.06,s*.06,s*.8,8),St,s*.22,s*.55,-s*.6,H)); }
      if(type==='flyer'){ add(mesh(cyl(.008,.008,s*.8,6),St,0,s*1.5,-s*.5)); for(const sx of [-1,1]) add(mesh(box(s*.06,s*.06,s*1),D,sx*s*.35,s*.62,0)); add(mesh(ball(s*.1),Rd,0,s*1.22,-s*.6)); }
      if(type==='shell'){ for(const sx of [-1,1]){ const wm=add(mesh(cyl(s*.38,s*.38,s*.26,10),D,sx*s*.8,s*.38,0)); wm.rotation.z=H; } add(mesh(box(s*.14,s*.2,s*.14),D,s*.4,s*1.56,s*.5)); }
    }
    { const ws=[]; for(const o of g.children.slice()){ const p=o.geometry&&o.geometry.parameters; if(!p || o.geometry.type!=='CylinderGeometry' || Math.abs(o.rotation.z-H)>.01 || Math.abs(o.position.y-p.radiusTop)>p.radiusTop*.2 || p.radiusTop<s*.25) continue;
        if(HI){ const hub=mesh(cyl(p.radiusTop*.45,p.radiusTop*.45,p.height*1.08,6),A); o.add(hub); const lug=mesh(box(p.radiusTop*.5,p.height*1.12,p.radiusTop*.16),St,p.radiusTop*.55,0,0); o.add(lug); } o.userData.r=p.radiusTop; ws.push(o); }
      g.userData.wheels=ws; }
    if(HI){                                                                      // Gepäck und Nummern, je nach Fahrzeug
      if(type==='runner'){ stow(-s*.1,s*.92,-s*.85,.9); number(s*.66,s*.7,s*.1,s*.5); }
      if(type==='suv'){ number(s*.66,s*.78,s*.45,s*.5); }
      if(type==='tank'){ stow(-s*.1,s*1.1,-s*.95); number(s*.76,s*.85,-s*.2,s*.7); }
      if(type==='breaker'){ stow(-s*.1,s*1.3,-s*.95); number(s*.76,s*.95,-s*.3,s*.7); }
      if(type==='splitter'){ number(s*.66,s*.62,-s*.2,s*.6); }
      if(type==='shell'){ stow(-s*.1,s*1.47,-s*.9); number(s*.92,s*.9,0,s*.7); }
      if(type==='truck'){ stow(-s*.1,s*.8,-s*1.42,.9); number(s*.66,s*1.15,s*1.05,s*.55); }
      if(type==='half'){ stow(-s*.1,s*1.08,-s*.75); number(s*.7,s*1.25,-s*.5,s*.6); }
      if(type==='fog'){ number(s*.66,s*.9,-s*.2,s*.6); }
      if(type==='jam'){ number(s*.7,s*1.2,s*.55,s*.55); }
      if(type==='arv'){ stow(-s*.35,s*1.18,-s*1.0); number(s*.76,s*.9,-s*.2,s*.7); }
      if(type==='heavy'){ stow(-s*.1,s*1.16,-s*1.25,1.1); number(s*.89,s*.95,s*.3,s*.8); }
      if(type==='boss'){ stow(-s*.1,s*1.1,-s*1.1,1.1); number(s*.87,s*.9,s*.3,s*.8); }
    }
    g.userData.treads = treadList;
    g.userData.body = body;
    return {group:g, height:h, barW: (type==='boss'||type==='warlord'||type==='fortress'||type==='cruiser')?1.2:(type==='breaker'||type==='heavy')?.8:.55};
  },
};
function disposeGroup(g,mats){ g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material&&(mats||o.userData.own)){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }

/* ---------- Vorschaubilder der Modelle ---------- */
let thumbR = null; const thumbs = {};
try{ thumbR = new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}); thumbR.setSize(192,192,false); }catch(e){ thumbR = null; }
const tScene = new THREE.Scene(), tCam = new THREE.PerspectiveCamera(30,1,.1,50);
{ tScene.add(new THREE.HemisphereLight(THEME.hemiSky,THEME.hemiGround,.85)); const l=new THREE.DirectionalLight(0xffffff,.9); l.position.set(3,6,4); tScene.add(l); }
function thumbOf(key,make){
  if(key in thumbs) return thumbs[key];
  if(!thumbR) return thumbs[key]='';
  const grp = make(), bx = new THREE.Box3(), ctr = new THREE.Vector3(), sz = new THREE.Vector3();
  grp.rotation.y = 1.05; tScene.add(grp); grp.updateMatrixWorld(true);
  bx.setFromObject(grp); bx.getCenter(ctr); bx.getSize(sz); if(grp.userData.frame){ ctr.set(0,grp.userData.frame[0],0); sz.setLength(grp.userData.frame[1]/1.5); }      // feste Bildmitte, damit Fahnen und Antennen die Figur nicht verkleinern
  tCam.position.copy(new THREE.Vector3(.5,.62,1).normalize().multiplyScalar(sz.length()*1.5)).add(ctr); tCam.lookAt(ctr);
  thumbR.render(tScene,tCam); let url=''; try{ url = thumbR.domElement.toDataURL('image/png'); }catch(e){}
  tScene.remove(grp); disposeGroup(grp);
  return thumbs[key]=url;
}
const thumb = (type,lv) => thumbOf(type+'|'+(lv||[0,0,0,0]).join(','),()=>BUILD.tower(type,lv).group);
const heroThumb = id => thumbOf('hero|'+id,()=>BUILD.hero(id).group);
const imgTag = (u,fallback) => u ? `<img alt="" draggable="false" src="${u}">` : `<span class="ic" style="background:${hex(fallback)}"></span>`;
const thumbTag = (type,lv) => imgTag(thumb(type,lv),THEME.towers[type].color);

/* ---------- Ton (kleine synthetische Effekte, abschaltbar) ---------- */
let AC = null, muted = false; const sndLast = {};
try{ muted = localStorage.getItem('td_mute')==='1'; }catch(e){}
/* [Wellenform, Startfrequenz, Endfrequenz, Dauer, Lautstärke, Rausch-Grenzfrequenz (0 = kein Rauschen)] */
const SND = { flame:['sawtooth',95,60,.16,.012,900], shot:['square',620,300,.05,.03,2600], heavy:['sawtooth',170,60,.2,.07,1200], boom:['sawtooth',110,35,.34,.1,1500], zap:['triangle',1400,500,.12,.06,0],
  build:['triangle',300,520,.08,.07,0], sell:['triangle',520,260,.1,.06,0], up:['triangle',440,1320,.35,.09,0], fuse:['sawtooth',120,960,.6,.08,0],
  wave:['square',220,440,.25,.06,0], leak:['sawtooth',240,70,.4,.1,700], crash:['square',90,40,.35,.1,1000], abil:['triangle',330,990,.5,.1,0], kill:['triangle',300,150,.09,.05,1800] };
let master = null;
/* Töne aus Dateien: Taste → [Datei, Lautstärke, Tonhöhe, Streuung der Tonhöhe]. Fehlt eine Datei oder ist sie noch nicht geladen, spielt der alte erzeugte Ton */
const SNDMAP = { shot:['shot',.3,1,.06], heavy:['shot',.42,.72,.04], ak:['ak',.26,1,.07], gl:['gl',.5,1,.05], gl2:['gl',.7,.7,.04], boom:['boom',.5,1,.08], boom2:['boom2',1,1,.03], zap:['zap',.5,1,.08],
  build:['build',.9,1,0], sell:['sell',.7,1,0], fuse:['fuse',.5,1,0], click:['click',.6,1,0], kill:['kill',.3,1,.1], leak:['leak',1,1,0] };
const SNDGRP = { shot:'w',heavy:'w',ak:'w',gl:'w',gl2:'w',zap:'w',flame:'w', boom:'x',boom2:'x',crash:'x', kill:'e',leak:'e',wave:'e',abil:'e' }, VOL0 = { all:.5, w:.7, x:.7, e:.7, u:.7 };      // Gruppen für das Ton-Menü: Waffen, Explosionen, Gegner und Wellen, alles übrige ist Bauen und Knöpfe
function volOf(k){ let v=null; try{ v=prefs.vol; }catch(e){} return v&&v[k]!==undefined ? v[k] : VOL0[k]; }
function volApply(){ if(!AC||!AC._mg) return; AC._mg.gain.value=2.4*volOf('all'); for(const k in AC._grp) AC._grp[k].gain.value=volOf(k)/.7; }
const SNDFALL = { ak:'shot', gl:'heavy', gl2:'boom', boom2:'boom' }, SNDBUF = {};
function sndLoad(ctx){ if(ctx._ld || typeof SNDFILES==='undefined') return; ctx._ld=true;
  for(const k in SNDFILES){ try{ const bin=atob(SNDFILES[k].split(',')[1]), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); ctx.decodeAudioData(u.buffer,b=>{ SNDBUF[k]=b; },()=>{}); }catch(e){} } }
function playBuf(ctx,out,k){ const m=SNDMAP[k], b=m&&SNDBUF[m[0]]; if(!b) return false; const n=ctx.createBufferSource(), g=ctx.createGain(); n.buffer=b; n.playbackRate.value=m[2]*(1+(Math.random()*2-1)*m[3]); g.gain.value=m[1]*.4; n.connect(g); g.connect(out); n.start(); return true; }
function playSnd(ctx,out,k){
  const [type,f0,f1,dur,vol,nz] = SND[k], t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t+dur+.02);
  if(nz){                                              // Rauschen durch einen Tiefpass: Knall und Druck
    if(!ctx._nb){ const b=ctx.createBuffer(1,ctx.sampleRate*.6,ctx.sampleRate), d=b.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; ctx._nb=b; }
    const n=ctx.createBufferSource(), f=ctx.createBiquadFilter(), ng=ctx.createGain(), nd=Math.min(.55,dur*1.4);
    n.buffer=ctx._nb; f.type='lowpass'; f.frequency.setValueAtTime(nz,t); f.frequency.exponentialRampToValueAtTime(90,t+nd);
    ng.gain.setValueAtTime(vol*1.5,t); ng.gain.exponentialRampToValueAtTime(.0001,t+nd); n.connect(f); f.connect(ng); ng.connect(out); n.start(t); n.stop(t+nd+.02);
  }
}
function audio(){
  if(!AC){ AC = new (window.AudioContext||window.webkitAudioContext)(); master=AC.createDynamicsCompressor(); const mg=AC.createGain(); mg.gain.value=2.4; master.connect(mg); mg.connect(AC.destination); AC._mg=mg; AC._grp={}; for(const k of ['w','x','e','u']){ const gg=AC.createGain(); gg.connect(master); AC._grp[k]=gg; } volApply(); }
  if(AC.state==='suspended') AC.resume(); sndLoad(AC); return AC;
}
function sfx(k){
  if(muted) return; const now = performance.now(); if(now-(sndLast[k]||0)<70) return; sndLast[k]=now;
  try{ const ctx=audio(), out=ctx._grp[SNDGRP[k]||'u']; if(!playBuf(ctx,out,k)){ const s=SND[k]?k:SNDFALL[k]; if(s) playSnd(ctx,out,s); } }catch(e){}
}
addEventListener('pointerdown',()=>{ if(!muted) try{ audio(); }catch(e){} },{once:true});
addEventListener('click',e=>{ const b=e.target&&e.target.closest&&e.target.closest('button,[data-act],[data-map],[data-lmap],[data-k],[data-tab]'); if(b && !b.disabled) sfx('click'); },true);      // jeder Knopf klickt      // Handys geben Ton erst nach der ersten Berührung frei
async function sndTest(k){ const oc=new OfflineAudioContext(1,44100,44100); playSnd(oc,oc.destination,k); const d=(await oc.startRendering()).getChannelData(0); let s=0,m=0; for(const v of d){ s+=v*v; if(Math.abs(v)>m) m=Math.abs(v); } return [Math.sqrt(s/d.length),m]; }
