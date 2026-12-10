/* =====================================================================
   SPEZIALISTEN – detaillierte Figuren im Militärstil (auf jeder Grafikstufe; «niedrig» nimmt nur weniger Rundungen)
   Ersetzt BUILD.hero aus models.js. Rückgabe wie dort: {group, body, arm}; body dreht sich zum Gegner, arm hebt sich
   beim Schuss und bei der Fähigkeit. Zusätzlich blink = Lämpchen, das in der Hauptschleife blinkt.
   opt: {rank: Rang-Index für die Armbinde, glow: Farbe für den Sockelring (seltene Ausrüstung)}

   Aufbau: Jede Figur ist ein Skelett aus Gelenkpunkten. Glieder sind runde, sich verjüngende Röhren zwischen zwei Gelenken
   mit Kugeln an den Enden, Rumpf und Kopf sind verformte Kugeln. Dadurch gibt es keine Kanten, und jede Figur bekommt
   ihre eigene Haltung (Ausfallschritt, gedrehter Oberkörper, angewinkelte Arme) nur über die Gelenkpunkte in HERO_POSE.
   ===================================================================== */
const HERO_LOOK = {      // Uniformfarbe, Hautton, Haarfarbe
  hunt:{u:0x7a7048,s:0xe0b088,h:0x4a3422}, demo:{u:0x55603f,s:0xf0c9a0,h:0x2a2622}, cmd:{u:0x5b6861,s:0xeec4a0,h:0x3a3028}, ice:{u:0x5f6d46,s:0xf0c9a0,h:0x6a4a2a},
  smith:{u:0x66704a,s:0xe8b890,h:0xb5552a}, scout:{u:0x3f5230,s:0xd9a67c,h:0x1f1a16}, eng:{u:0x7c7450,s:0xf0c9a0,h:0x3a3028}, trade:{u:0x6c6c54,s:0xeec4a0,h:0x8a8478},
};
/* Haltung: Gelenkpunkte [x,y,z]. Beine im Körper-Raum (Boden bei y=.1), Arme im Rumpf-Raum (Ursprung = Taille), Blick nach +z.
   lean = Vorbeugen, twist = Drehung des Oberkörpers, head = [Nicken, Drehen]. Der rechte Arm (aR) ist um die Schulter beweglich. */
const HERO_POSE = {
  cmd:  {face:'r',lean:-.06,twist:-.22,head:[-.08,.2],  kL:[-.1,.34,.1],   fL:[-.13,.14,.17], kR:[.11,.33,-.04], fR:[.15,.14,-.13], eL:[-.27,.13,.0],  wL:[-.2,.02,.12],  eR:[.07,-.1,.12],  wR:[.06,.0,.29]},
  ice:  {lean:.2,  twist:.25, head:[.1,-.3],   kL:[-.12,.3,.15],  fL:[-.14,.14,.2],  kR:[.12,.27,-.02], fR:[.17,.14,-.17], eL:[-.3,.25,.08],  wL:[-.17,.4,.06],  eR:[.06,-.13,.1],  wR:[-.03,-.02,.19]},
  hunt: {hip:.37,lean:.16,twist:-.5,head:[.02,.42], kL:[-.1,.37,.2],  fL:[-.11,.14,.2],  kR:[.11,.15,.0],   fR:[.14,.15,-.23], eL:[-.1,.03,.17],  wL:[.05,.24,.31], eR:[.09,-.13,.04], wR:[-.05,-.05,.17]},
  demo: {lean:-.08,twist:.18,head:[-.12,-.15], kL:[-.15,.33,.04], fL:[-.21,.14,.07], kR:[.15,.33,.02],  fR:[.21,.14,-.03], eL:[-.28,.12,.04], wL:[-.2,.04,.17],  eR:[.12,.1,.06],   wR:[.14,.32,.12]},
  smith:{w:.9,lean:.06,twist:.25,head:[0,-.2],  kL:[-.1,.39,.21],  fL:[-.11,.27,.22], kR:[.09,.32,-.03], fR:[.12,.14,-.1],  eL:[-.27,.1,.1],   wL:[-.17,.0,.2],   eR:[.08,-.03,.14], wR:[.02,.13,.05]},
  scout:{w:.9,hip:.4,lean:.34,twist:-.22,head:[-.24,.2], kL:[-.12,.35,.19], fL:[-.13,.14,.15], kR:[.12,.21,.0],  fR:[.16,.14,-.21], eL:[-.26,.14,.14], wL:[-.2,.02,.22], eR:[.03,-.1,.17],  wR:[-.1,.06,.24]},
  eng:  {lean:.05,twist:.12,head:[.2,-.06],      kL:[-.1,.33,.05],  fL:[-.13,.14,.09], kR:[.1,.33,.0],    fR:[.13,.14,-.05], eL:[-.27,.08,.12], wL:[-.15,.08,.28], eR:[.07,-.17,.12], wR:[-.05,-.19,.28]},
  trade:{lean:-.04,twist:-.14,head:[0,.18],    kL:[-.09,.33,.04], fL:[-.12,.14,.08], kR:[.1,.33,.0],    fR:[.15,.14,-.04], eL:[-.27,.1,.04],  wL:[-.21,.04,.17], eR:[.09,-.1,.12],  wR:[.11,.03,.23]},
};
const HERO_HEAD = {      // Charakterkopf je Figur
  cmd:  {jaw:.85,chin:.8,brow:.9,nose:1.08,stub:.35,grey:.9,age:.6,iris:0x5b7186,lid:.09,stache:1},        // alter Offizier: Schnauz, graue Schläfen
  hunt: {jaw:.65,chin:.7,brow:.8,nose:1.12,stub:.85,age:.75,iris:0x6b5a34,lid:.12,scar:1},                // wettergegerbt, Narbe, Dreitagebart
  demo: {jaw:1,chin:.9,brow:.75,nose:1.05,stub:.55,fat:.35,iris:0x3a2c1c,lid:.04,drop:.02},                         // breiter Schädel, Stiernacken
  ice:  {jaw:.45,chin:.5,brow:.45,nose:.94,stub:.12,iris:0x4f7a52,lid:-.04},                               // jung, glatt rasiert
  smith:{jaw:.22,chin:.32,brow:.2,nose:.8,lip:1,fem:1,iris:0x4f8a5a,lid:-.07,freck:1,vol:.05},             // Sommersprossen, volle Lippen
  scout:{jaw:.3,chin:.45,brow:.3,nose:.84,lip:.6,fem:1,age:.25,iris:0x2e2217,lid:.03,vol:.04,drop:.015},             // schmal, wacher Blick
  eng:  {jaw:.5,chin:.45,brow:.5,nose:1.0,stub:.25,age:.3,iris:0x4a5d78,glass:1,drop:.042},                          // Brille
  trade:{jaw:.8,chin:.4,brow:.7,nose:1.16,fat:.8,grey:1,iris:0x5a4a30,lid:.05,stache:2},                   // rundes Gesicht, grosser Schnauz
};
let HERO_FACE = 'r';      // Kopf-Stil: 'b' = markant (gewählt), 'a' = natürlich, 'c' = taktisch, '0' = rund
const V3 = (a,b,c) => Array.isArray(a) ? new THREE.Vector3(a[0],a[1],a[2]) : new THREE.Vector3(a,b,c);
const heroSimple = BUILD.hero;
/* Tuch der Standarte: Feld in der Farbe des Kommandanten, goldener Rand, Stern */
const FLAG_TEX = {};
function flagTex(col){ if(FLAG_TEX[col]) return FLAG_TEX[col]; const cv=document.createElement('canvas'); cv.width=256; cv.height=160; const x=cv.getContext('2d'), c=new THREE.Color(col), css=k=>'#'+c.clone().multiplyScalar(k).getHexString();
  const g=x.createLinearGradient(0,0,256,0); g.addColorStop(0,css(1)); g.addColorStop(1,css(.72)); x.fillStyle=g; x.fillRect(0,0,256,160);
  x.fillStyle='rgba(0,0,0,.14)'; for(let i=0;i<6;i++) x.fillRect(30+i*40,0,10,160);                                  // Faltenschatten
  x.strokeStyle='#e8c24a'; x.lineWidth=9; x.strokeRect(8,8,240,144); x.lineWidth=2.5; x.strokeRect(21,21,214,118);
  x.fillStyle='#f4ecd2'; x.beginPath(); for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, r=i%2?19:46; x.lineTo(128+Math.cos(a)*r,80+Math.sin(a)*r); } x.closePath(); x.fill(); x.strokeStyle='#e8c24a'; x.lineWidth=3; x.stroke();
  const t=new THREE.CanvasTexture(cv); return FLAG_TEX[col]=t; }

/* ---------- Geformter Kopf: eine durchgehende Fläche statt zusammengesetzter Kugeln ----------
   Eine Kugel wird Punkt für Punkt zur Kopfform verschoben (Stirn, Brauenwulst, Augenhöhlen, Nase, Wangenknochen, Lippen,
   Kiefer, Kinn). Hautfarbe, Lippen, Bartschatten und Schatten in den Augenhöhlen liegen als Farbe auf den Punkten.
   o: {skin,hair, jaw 0..1 Kieferbreite, chin, brow, nose, stub Bartschatten, grey graue Schläfen, age hagere Wangen, iris} */
const HEAD_MAT = {};
function headMat(rough){ return HEAD_MAT[rough] || (HEAD_MAT[rough]=new THREE.MeshStandardMaterial({vertexColors:true,roughness:rough,metalness:0})); }
function heroHead(par,o){
  const W0=HI?64:32, H0=HI?44:22, rx=.089, ry=.125, rz=.1, y0=.01-(o.drop||0);
  const G=(a,b,s)=>Math.exp(-((a-b)/s)*((a-b)/s)), ss=(a,b,x)=>{ x=Math.min(1,Math.max(0,(x-a)/(b-a))); return x*x*(3-2*x); };
  const C=c=>new THREE.Color(c), skin=C(o.skin), lipC=skin.clone().lerp(C(o.lip?0xa8323a:0x8e3d34),.5+(o.lip||0)*.2), stubC=skin.clone().lerp(C(o.hair),.4).multiplyScalar(.86), darkC=skin.clone().multiplyScalar(.58), warmC=skin.clone().lerp(C(0xd2664e),.3),
    hairC=C(o.hair), greyC=C(0xb9b6ad), tmp=new THREE.Color();
  const lipF=o.lip||0, fat=o.fat||0, jaw=o.jaw==null?.6:o.jaw, chin=o.chin==null?.6:o.chin, brow=o.brow==null?.6:o.brow, nose=o.nose==null?1:o.nose, age=o.age||0;
  const shape=(dx,dy,dz,out)=>{ const u=dx, v=dy, au=Math.abs(u), F=ss(-.05,.45,dz); let x=dx*rx, y=dy*ry, z=dz*rz*(dz<0?1.1:1);
    x*=1+.085*ss(-.05,.4,v); x*=1-.05*G(v,.32,.16)*G(dz,.45,.3);                                                   // Schläfen leicht eingezogen
    x*=1+(.02+jaw*.07)*G(v,-.5,.2);                                                        // Kieferwinkel
    x*=1-(.42-jaw*.1)*ss(-.5,-.98,v);                                                    // zum Kinn hin schmaler
    if(v<-.86) y=-ry*(.86+(-v-.86)*.5);                                                  // Kinn unten abgeflacht
    z+=F*(.006+brow*.006)*G(v,.27,.06)*(.5+.5*ss(.06,.3,au))*(1-ss(.72,.95,au));          // Brauenwulst
    z-=F*.018*G(au,.4,.2)*G(v,.13,.085);                                                  // Augenhöhlen
    { const t=Math.min(1,Math.max(0,(.22-v)/.42)), hN=v>.22?.005*G(v,.22,.08):v<-.2?.036*G(v,-.2,.04):.005+.031*t*t*(1.6-.6*t); z+=F*nose*hN*G(u,0,.085+.05*t); }   // Nasenrücken bis Spitze
    z+=F*nose*.011*G(au,.15,.055)*G(v,-.21,.04);                                          // Nasenflügel
    z+=F*.008*G(au,.62,.2)*G(v,-.03,.12); x+=Math.sign(u)*F*.003*G(au,.7,.2)*G(v,-.03,.12);   // Wangenknochen
    z-=F*(.003+age*.006)*G(au,.55,.17)*G(v,-.36,.13);                                     // Wangen eingefallen
    z+=F*.007*G(u,0,.32)*G(v,-.43,.13); z+=F*fat*.012*G(au,.5,.25)*G(v,-.4,.22); x*=1+fat*.09*G(v,-.45,.3);                                                   // Mundpartie
    { const lw=1-ss(.19,.3,au); z+=F*lw*((.006+lipF*.003)*G(v,-.39,.03+lipF*.006)+(.0075+lipF*.004)*G(v,-.478,.034+lipF*.006)-.008*G(v,-.433,.013)); z-=F*.004*G(au,.3,.05)*G(v,-.44,.05); }   // Lippen, Mundwinkel
    z-=F*.004*G(u,0,.2)*G(v,-.58,.05);                                                    // Kerbe unter der Unterlippe
    z+=F*(.016+chin*.01)*G(u,0,.3)*G(v,-.76,.14);                                         // Kinn
    z+=F*.01*ss(-.35,-.8,v)*(1-ss(.5,.9,au));                                             // Unterkiefer nach vorn
    out.set(x,y0+y,z); return F; };
  const build=(hair)=>{ const W=hair?Math.round(W0*.6):W0, Hh=hair?Math.round(H0*.6):H0, geo=new THREE.SphereGeometry(1,W,Hh), p=geo.attributes.position, col=new Float32Array(p.count*3), q=new THREE.Vector3();
    for(let i=0;i<p.count;i++){ const dx=p.getX(i), dy=p.getY(i), dz=p.getZ(i), u=dx, v=dy, au=Math.abs(u), F=shape(dx,dy,dz,q);
      if(hair){ const line=-.38+.95*ss(-.35,.5,dz)+.07*G(au,.5,.16)*F*(.4+age)-.16*G(dz,.12,.12)*G(v,.0,.2), on=ss(line-.03,line+.05,v);   // Haaransatz, Koteletten
        q.multiplyScalar(1+(on*(o.vol||.03)-(1-on)*.2)); q.y-=(1-on)*.0; tmp.copy(hairC).lerp(greyC,.75*(o.grey||0)*ss(.75,.3,v)*ss(.35,.8,au)); tmp.multiplyScalar(.85+.3*G(v,.6,.5)); }
      else { tmp.copy(skin); const lw=(1-ss(.2,.29,au))*ss(.45,.75,dz), wl=lw*ss(.2,.6,G(v,-.435,.058));
        tmp.lerp(warmC,.55*F*G(au,.55,.22)*G(v,-.17,.16)+.35*F*G(u,0,.1)*G(v,-.17,.07));                   // Wangen, Nasenspitze
        tmp.lerp(darkC,.5*F*G(au,.4,.17)*G(v,.15,.055)+.22*F*G(au,.3,.06)*G(v,-.3,.12)*age+.25*ss(-.8,-1,v));      // Schatten unter den Brauen, Falte, unter dem Kinn
        tmp.lerp(stubC,(o.stub||0)*Math.max(ss(-.2,-.42,v)*(1-wl)*ss(-.3,.1,dz),.9*G(v,-.33,.045)*G(u,0,.26)*F));   // Bartschatten
        tmp.lerp(darkC,.34*F*G(au,.19,.05)*ss(.16,-.02,v)*ss(-.3,-.2,v)+.5*F*G(u,0,.13)*G(v,-.265,.022));                             // Schatten neben und unter der Nase
        tmp.lerp(lipC,wl*(.75+lipF*.25)); if(o.freck) tmp.lerp(darkC,.35*F*G(v,-.05,.1)*(Math.sin(dx*93)*Math.sin(dy*71+dx*40)>.55?1:0)); }
      p.setXYZ(i,q.x,q.y,q.z); col[i*3]=tmp.r; col[i*3+1]=tmp.g; col[i*3+2]=tmp.b; }
    geo.setAttribute('color',new THREE.BufferAttribute(col,3)); geo.computeVertexNormals();
    { const n=geo.attributes.normal; for(let r=0;r<=Hh;r++){ const a=r*(W+1), b=a+W, nx=n.getX(a)+n.getX(b), ny=n.getY(a)+n.getY(b), nz=n.getZ(a)+n.getZ(b), l=Math.hypot(nx,ny,nz)||1; n.setXYZ(a,nx/l,ny/l,nz/l); n.setXYZ(b,nx/l,ny/l,nz/l); } }   // Naht glätten
    const m=new THREE.Mesh(geo,headMat(hair?.88:.6)); m.castShadow=true; par.add(m); return m; };
  build(false); if(o.hairOn!==false) build(true);
  const mk=(geo,mat,x,y,z)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); par.add(m); return m; }, sg=HI?14:8;
  const sk=Ms(shade(o.skin,.9),{roughness:.65}), sk2=Ms(shade(o.skin,.72),{roughness:.7}), wh=Ms(0xe9e4d8,{roughness:.3}), ir=Ms(o.iris||0x4a3a26,{roughness:.2}), pu=Ms(0x0b0907,{roughness:.2}), gl=Ms(0xffffff,{emissive:0xffffff,emissiveIntensity:.9}), hr=Ms(o.hair,{roughness:.9});
  if(o.glass){ const fr=Ms(0x1a1a18,{roughness:.3,metalness:.6}); for(const sx of [-1,1]){ const r=mk(new THREE.TorusGeometry(.0185,.0022,6,HI?18:10),fr,sx*.036,y0+.016,.088); r.rotation.y=sx*.16; const b=mk(new THREE.CylinderGeometry(.0018,.0018,.075,5),fr,sx*.076,y0+.02,.05); b.rotation.x=Math.PI/2; b.rotation.z=sx*-.3; }
    mk(new THREE.CylinderGeometry(.002,.002,.03,5),fr,0,y0+.02,.093).rotation.z=Math.PI/2; }
  if(o.scar){ const a=V3(.052,y0+.04,.083), b=V3(.066,y0-.035,.074), d=b.clone().sub(a), m=mk(new THREE.CylinderGeometry(.0022,.0022,d.length(),5),Ms(0x9a4a40,{roughness:.6}),0,0,0); m.position.copy(a).addScaledVector(d,.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()); }
  for(const sx of [-1,1]){ const ex=sx*.035, ey=y0+.0165, ez=.0685, e=new THREE.Group(); e.position.set(ex,ey,ez); par.add(e);
    e.add(new THREE.Mesh(new THREE.SphereGeometry(.0134,sg,sg-4),wh));
    const I=(r,mat,z,x,y,fl)=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(r,sg,sg-4),mat); m.position.set(x||0,y||0,z); m.scale.z=fl||.35; e.add(m); };
    I(.0078,ir,.0104,0,-.0012); I(.0036,pu,.0124,0,-.0012); I(.0015,gl,.0136,.0022,.0018,.6);
    const lid=(len,rot,mat)=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(.0149,sg,6,0,Math.PI*2,0,len),mat); m.rotation.set(rot,0,sx*(o.fem?.04:.13)); e.add(m); };
    lid(1.03+(o.lid||0),.36,o.fem?Ms(shade(o.skin,.62),{roughness:.6}):sk); lid(.7,Math.PI-.42,sk);                                             // Ober- und Unterlid
    const by=y0+.0375, pts=o.fem?[V3(sx*.014,by+.001,.097),V3(sx*.038,by+.0065,.0925),V3(sx*.061,by+.002,.077)]:[V3(sx*.011,by-.004,.099),V3(sx*.036,by+.0035,.0945),V3(sx*.06,by-.001,.078)], w=o.fem?.003:.0052+brow*.0022;      // Brauen: innen tiefer = entschlossener Blick
    for(let i=0;i<2;i++){ const a=pts[i], b=pts[i+1], d=b.clone().sub(a), m=new THREE.Mesh(new THREE.CylinderGeometry(i?w*.55:w,i?w:w*.9,d.length(),6),hr); m.position.copy(a).addScaledVector(d,.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()); m.scale.z=.6; par.add(m); }
    if(o.stache){ const k=o.stache, a=V3(sx*.002,y0-.041,.109+(k>1?.002:0)), b=V3(sx*(.03+(k>1?.012:0)),y0-.049-(k>1?.012:0),.094-(k>1?.006:0)), d=b.clone().sub(a), m=new THREE.Mesh(new THREE.CylinderGeometry(k>1?.006:.0035,k>1?.011:.0075,d.length(),6),hr); m.position.copy(a).addScaledVector(d,.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()); par.add(m); }
    const ear=mk(new THREE.SphereGeometry(.024,sg,sg-4),sk,sx*.089,y0+.004,-.012); ear.scale.set(.34,1,.62); ear.rotation.set(-.15,sx*-.35,0); const ei=mk(new THREE.SphereGeometry(.014,8,6),sk2,sx*.0935,y0+.006,-.008); ei.scale.set(.3,1,.55); }
}

const CAMO_TEX={};
function camoTex(a,b,c){ const key=a+'|'+b+'|'+c; if(CAMO_TEX[key]) return CAMO_TEX[key]; const cv=document.createElement('canvas'); cv.width=cv.height=128; const x=cv.getContext('2d'), css=k=>'#'+new THREE.Color(k).getHexString(); let s=7; const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  x.fillStyle=css(a); x.fillRect(0,0,128,128); for(const [col,n] of [[b,26],[c,18]]){ x.fillStyle=css(col); for(let i=0;i<n;i++){ const px=rnd()*128, py=rnd()*128, r=6+rnd()*11; for(const ox of [-128,0,128]) for(const oy of [-128,0,128]){ x.beginPath(); x.ellipse(px+ox,py+oy,r,r*(.45+rnd()*.3),rnd()*3,0,TAU); x.fill(); } } }
  const t=new THREE.CanvasTexture(cv); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(3,2); if(THREE.sRGBEncoding) t.encoding=THREE.sRGBEncoding; return CAMO_TEX[key]=t; }
/* Zotteln: viele schmale, hängende Streifen rund um Körperteile, als ein einziges Netz mit Farbe pro Streifen (für Ghillie-Suits).
   segs: [[a,b,radA,radB,n,lenMin,lenMax],…] in den Koordinaten von par. */
function shag(par,segs,pal,seed){ let sd=seed||3; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647, pos=[], colr=[], C=new THREE.Color(), up=new THREE.Vector3(0,1,0), ax=new THREE.Vector3(), u1=new THREE.Vector3(), u2=new THREE.Vector3(), o=new THREE.Vector3(), tg=new THREE.Vector3(), p=new THREE.Vector3();
  for(const [a,b,ra,rb,n0,l0,l1,K0] of segs){ const K=K0||.22, dn=K0?.45:1; const n=HI?n0:Math.ceil(n0*.4); ax.subVectors(b,a).normalize(); u1.crossVectors(ax,Math.abs(ax.y)>.9?new THREE.Vector3(1,0,0):up).normalize(); u2.crossVectors(ax,u1).normalize();
    for(let k=0;k<n;k++){ const t=rnd(), an=rnd()*TAU, rad=ra+(rb-ra)*t, L=l0+rnd()*(l1-l0), w=(.014+rnd()*.016)*(HI?1:1.6); o.copy(u1).multiplyScalar(Math.cos(an)).addScaledVector(u2,Math.sin(an)); tg.crossVectors(o,up); if(tg.lengthSq()<.01) tg.copy(u1); tg.normalize();
      p.copy(a).lerp(b,t).addScaledVector(o,rad); const ox=o.x*L*K+(rnd()-.5)*L*.3, oz=o.z*L*K+(rnd()-.5)*L*.3, mx=p.x+ox*.5+o.x*.012, my=p.y-L*.3*dn, mz=p.z+oz*.5+o.z*.012, bx=p.x+ox, by=p.y-L*dn, bz=p.z+oz, h=w/2;
      pos.push(p.x-tg.x*h,p.y,p.z-tg.z*h, p.x+tg.x*h,p.y,p.z+tg.z*h, mx+tg.x*h*.8,my,mz+tg.z*h*.8,  p.x-tg.x*h,p.y,p.z-tg.z*h, mx+tg.x*h*.8,my,mz+tg.z*h*.8, mx-tg.x*h*.8,my,mz-tg.z*h*.8,
               mx-tg.x*h*.8,my,mz-tg.z*h*.8, mx+tg.x*h*.8,my,mz+tg.z*h*.8, bx,by,bz);                                                                     // zwei Glieder: oben breit, unten spitz
      C.setHex(pal[(rnd()*pal.length)|0]).multiplyScalar(.8+rnd()*.35); for(let q=0;q<9;q++){ const f=q<6?1:.82; colr.push(C.r*f,C.g*f,C.b*f); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(colr,3)); g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1,metalness:0})); m.userData.own=true; m.castShadow=true; par.add(m); return m; }
/* Stoffbahn: hängt vom Kragen über die Schultern, liegt am Rücken an und fällt in Falten, die zum Saum hin tiefer werden.
   Winkel a: 0 = vorne, PI = Rücken, PI/2 = rechte Schulter. o: y0 Oberkante, top Höhe des Schulterstücks, len Länge darunter, a0 Mitte, arc0/arc1 Breite oben/unten (Bogenmass),
   r0 Kragen, rs Schulter, r1 Saum, folds Anzahl Falten, depth Faltentiefe, sweep Zug nach hinten, rag ausgefranster Saum, mat aussen, lin Futter. Gibt {mesh, tick} zurück. */
function cloth(par,o){
  const nx=HI?(o.nx||30):12, ny=HI?(o.ny||12):5, geo=new THREE.PlaneGeometry(1,1,nx,ny), p=geo.attributes.position, n=p.count, base=new Float32Array(n*3), uv=new Float32Array(n*2), sz=o.sz||.86, top=o.top||0, vs=top?top/(top+o.len):0;
  const sm=x=>x*x*(3-2*x), seed=o.seed||1, nz=u=>Math.sin(u*37.1+seed)*.5+Math.sin(u*91.7+seed*2.3)*.3+Math.sin(u*13.3+seed*.7)*.2;
  for(let k=0;k<n;k++){ const u=p.getX(k), v=.5-p.getY(k), w=v<vs?0:(v-vs)/(1-vs||1);                    // u: -.5…+.5 quer, v: 0 Kragen … 1 Saum, w: Anteil unterhalb der Schulter
    const a=o.a0+u*(o.arc0+(o.arc1-o.arc0)*sm(w)), edge=1-Math.pow(Math.abs(u)*2,6)*.5;
    let r = v<vs ? o.r0+(o.rs-o.r0)*Math.sin(v/vs*Math.PI/2) : o.rs+(o.r1-o.rs)*Math.pow(w,1.25);
    r += Math.cos(u*o.folds*TAU+seed)*o.depth*Math.pow(w,.75)*edge + Math.cos(u*o.folds*2.7*TAU+seed*3)*o.depth*.28*w*w;                                 // grosse Falten, dazwischen kleine
    let y = v<vs ? o.y0-top*(1-Math.cos(v/vs*Math.PI/2)) : o.y0-top-w*o.len*(1+nz(u)*(o.rag||.03)*(o.rag?1:1));
    if(o.rag && w>.9) y+=Math.max(0,nz(u*3.1))*o.rag*o.len*.9*(w-.9)*10;                                                                                    // Fransen am Saum
    base[k*3]=Math.sin(a)*r+(o.dx||0)*w; base[k*3+1]=y; base[k*3+2]=Math.cos(a)*r*sz-(o.sweep||0)*w*w; uv[k*2]=u; uv[k*2+1]=w; }
  const set=(t,sw)=>{ const amp=(o.sway===undefined?1:o.sway)*(1+sw*1.5); for(let k=0;k<n;k++){ const u=uv[k*2], w=uv[k*2+1], q=w*w*amp;
      p.setXYZ(k, base[k*3]+Math.sin(t*1.7+u*5+seed)*.012*q, base[k*3+1]+Math.sin(t*2.3+u*9)*.004*q, base[k*3+2]+Math.sin(t*2.1+u*7+w*2)*.02*q-Math.max(0,Math.sin(t*.6+seed))*.02*q); } p.needsUpdate=true; geo.computeVertexNormals(); };
  set(0,0); const m=new THREE.Mesh(geo,o.mat); m.castShadow=true; m.userData.own=true; par.add(m);
  if(o.lin){ const m2=new THREE.Mesh(geo,o.lin); m2.scale.set(.965,1,.965); m2.position.y=.004; par.add(m2); }
  if(o.list) o.list.push(HI&&o.sway!==0?set:null);
  return {mesh:m,tick:HI&&o.sway!==0?set:null};
}
const Ms = (c,e) => M(c,Object.assign({flatShading:false},e||{}));      // Figuren mit weichen Rundungen statt Facetten
BUILD.hero = function(id,opt){
  if(!HERO_POSE[id]) return heroSimple.call(BUILD,id);
  opt=opt||{}; const col=THEME.heroes[id], L=HERO_LOOK[id], P=HERO_POSE[id], g=new THREE.Group(), body=new THREE.Group(), tor=new THREE.Group(), arm=new THREE.Group(), head=new THREE.Group();
  const U=Ms(L.u,{roughness:.92}), U2=Ms(shade(L.u,.72),{roughness:.92}), Sk=Ms(L.s,{roughness:.75}), Hr=Ms(L.h,{roughness:.9}), D=Ms(0x1c1f1a,{roughness:.8}), Lth=Ms(0x5a3d2a,{roughness:.8}),
    St=Ms(THEME.steel,{metalness:.5,roughness:.35,tex:'metal'}), Gd=Ms(THEME.gold,{metalness:.65,roughness:.3}), Ac=Ms(col,{roughness:.8}), Em=Ms(col,{emissive:col,emissiveIntensity:.7}), Sand=Ms(THEME.sand,{roughness:1,tex:'fabric'}), Wh=Ms(0xf4f1e6);
  const out={group:g,body,arm,blink:null,tick:null}, S=n=>seg(n), HY=P.hip||.52, CL=[];
  const put=(par,geo,mat,x,y,z,sx,sy,sz)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); if(sx) m.scale.set(sx,sy,sz); m.castShadow=true; par.add(m); return m; };
  const orb=(par,r,mat,x,y,z,sx,sy,sz)=>put(par,new THREE.SphereGeometry(r,S(12),S(9)),mat,x,y,z,sx,sy,sz);
  /* runde Röhre von a nach b (Radius ra -> rb) mit Gelenkkugel bei b */
  const bone=(par,a,b,ra,rb,mat,cap)=>{ const d=b.clone().sub(a), len=d.length()||.001, m=new THREE.Mesh(new THREE.CylinderGeometry(rb,ra,len,S(10)),mat); m.position.copy(a).addScaledVector(d,.5);
    m.quaternion.setFromUnitVectors(UP,d.multiplyScalar(1/len)); m.castShadow=true; par.add(m); if(cap!==false) orb(par,rb,mat,b.x,b.y,b.z); return m; };
  /* --- Stellung: runder Betonsockel, abgerundete Sandsäcke im Halbkreis, Leuchtring --- */
  g.add(mesh(cyl(.39,.43,.1,S(18)),Ms(0x6f7168,{tex:'concrete'}),0,.05,0));
  { const rc=opt.glow||col, ring=mesh(new THREE.TorusGeometry(.395,.017,6,S(30)),Ms(rc,{emissive:rc,emissiveIntensity:opt.glow?1.4:.9}),0,.105,0); ring.rotation.x=H; g.add(ring); }
  for(let i=0;i<6;i++){ const an=Math.PI+(i-2.5)*.5, sb=orb(g,.085,Sand,Math.sin(an)*.33,.15,Math.cos(an)*.33,1.35,.62,.85); sb.rotation.y=an; if(i%2){ const s2=orb(g,.08,Sand,Math.sin(an+.18)*.32,.245,Math.cos(an+.18)*.32,1.3,.6,.8); s2.rotation.y=an+.18; } }
  g.add(body); g.userData.frame=[.66,2.5];
  /* --- Beine: Ausfallschritt aus den Gelenkpunkten, runde Stiefel mit Sohle --- */
  for(const [sx,k,f] of [[-1,V3(P.kL),V3(P.fL)],[1,V3(P.kR),V3(P.fR)]]){ const hip=V3(sx*.075,HY,0);
    orb(body,.068,U2,hip.x,hip.y,hip.z); bone(body,hip,k,.068,.054,U2); bone(body,k,f,.052,.044,U2,false);
    const toe=f.clone().add(V3(sx*.015,-.035,.11)); orb(body,.05,D,f.x,f.y-.01,f.z,1,.9,1); bone(body,f.clone().add(V3(0,-.03,0)),toe,.048,.045,D); orb(body,.05,Ms(0x0c0d0b),f.x+sx*.008,f.y-.062,f.z+.05,1,.25,1.9);
    bone(body,k.clone().lerp(f,.45),f.clone().add(V3(0,.02,0)),.05,.052,D,false); }                                       // Stiefelschaft
  orb(body,.115,U2,0,HY+.01,0,1.12,.72,.92);
  /* --- Oberkörper (vorgebeugt und gedreht): Taille, breite Brust, runde Schultern --- */
  tor.position.set(0,HY+.04,0); tor.rotation.set(P.lean,P.twist,0,'YXZ'); if(P.w) tor.scale.x=P.w; body.add(tor);
  put(tor,new THREE.CylinderGeometry(.135,.108,.16,S(12)),U,0,.07,0,1,1,.82); orb(tor,.158,U,0,.22,0,1.16,.92,.84);
  put(tor,new THREE.CylinderGeometry(.116,.116,.042,S(14)),D,0,.0,0,1,1,.86); put(tor,new THREE.CylinderGeometry(.03,.03,.02,S(8)),Gd,0,.0,.1).rotation.x=H;                              // Gurt, Schnalle
  for(const sx of [-1,1]){ orb(tor,.04,Lth,sx*.085,-.005,.085,1,1.1,.7); { const pk=put(tor,new THREE.BoxGeometry(.066,.058,.012),U2,sx*.077,.196,.121); pk.rotation.set(-.06,sx*.34,0); const fl=put(tor,new THREE.BoxGeometry(.07,.02,.016),U2,sx*.077,.222,.123); fl.rotation.set(-.06,sx*.34,0); put(tor,new THREE.SphereGeometry(.007,6,5),Gd,sx*.077,.216,.132); } }     // Gurttaschen, Brusttaschen
  put(tor,new THREE.CylinderGeometry(.05,.07,.05,S(10)),U2,0,.335,0); put(tor,new THREE.CylinderGeometry(.04,.045,.06,S(8)),Sk,0,.375,0);
  /* --- Kopf: runder Schädel mit Kinn, Gesicht --- */
  head.position.set(0,.47,.005); head.rotation.set(P.head[0],P.head[1],0,'YXZ'); tor.add(head);
  const face=opt.face||P.face||HERO_FACE, Sk2=Ms(shade(L.s,.9),{roughness:.8}), Eye=Ms(0x15110d,{roughness:.3});
  if(face==='r'){                                    // realistisch geformt: eigener Kopf je Figur über HERO_HEAD
    head.position.y=.468; head.scale.setScalar(.9); head.userData.head=true; bone(tor,V3(0,.33,-.014),V3(0,.43,-.006),.06,.05,Sk,false); for(const sx of [-1,1]) bone(tor,V3(sx*.012,.35,.036),V3(sx*.044,.41,-.005),.012,.012,Sk,false);   // kräftiger Hals mit Halsmuskeln
    heroHead(head,Object.assign({skin:L.s,hair:L.h},HERO_HEAD[id]||{}));
  } else if(face==='a'){                                    // natürlich: schmaler, ovaler Kopf, Augen im Schatten der Brauen, Nasenrücken
    orb(head,.096,Sk,0,.025,0,.93,1.13,1); orb(head,.07,Sk,0,-.055,.02,.9,.85,.95); orb(head,.05,Sk,0,.045,.06,1.75,.32,.7);
    for(const sx of [-1,1]){ orb(head,.011,Eye,sx*.036,.028,.083,1.3,.8,.6); orb(head,.02,Sk,sx*.09,.012,0,.45,1,.8); const br=put(head,new THREE.CylinderGeometry(.006,.006,.042,5),Hr,sx*.037,.05,.09); br.rotation.z=H-sx*.12; }
    bone(head,V3(0,.035,.085),V3(0,-.012,.105),.012,.016,Sk2,false); orb(head,.016,Sk2,0,-.014,.1,1.1,.7,.9); { const mo=put(head,new THREE.CylinderGeometry(.004,.004,.036,5),Ms(0x7a4638),0,-.052,.083); mo.rotation.z=H; }
  } else if(face==='b'){                             // markant: kantiges Kinn, schmale entschlossene Augen, kräftige Brauen, Bartschatten
    orb(head,.1,Sk,0,.028,0,.98,1.05,1); orb(head,.082,Sk2,0,-.05,.018,1.02,.78,.98); orb(head,.045,Sk2,0,-.092,.05,1.15,.6,.8); orb(head,.092,Sk,0,-.01,.012,.96,.8,.98);
    for(const sx of [-1,1]){ orb(head,.02,Wh,sx*.04,.03,.082,1.1,.42,.6); orb(head,.011,Eye,sx*.04,.03,.094,1,.75,.6); orb(head,.022,Sk,sx*.098,.015,0,.45,1,.8);
      const br=put(head,new THREE.CylinderGeometry(.009,.011,.052,5),Hr,sx*.041,.052,.092); br.rotation.z=H+sx*.3; }
    bone(head,V3(0,.04,.088),V3(0,-.008,.108),.013,.018,Sk,false); { const mo=put(head,new THREE.CylinderGeometry(.005,.005,.04,5),Ms(0x6a3c30),0,-.052,.088); mo.rotation.z=H; }
  } else if(face==='c'){                             // taktisch: Schutzbrille und Tuch vor Mund und Nase
    orb(head,.1,Sk,0,.028,0,.96,1.08,1); orb(head,.078,Sk,0,-.05,.018,.95,.85,.95);
    { const gg=orb(head,.05,Ms(0x0c0d0b,{roughness:.15,metalness:.6}),0,.032,.068,1.75,.5,.75); const gl=orb(head,.042,Ms(col,{emissive:col,emissiveIntensity:.35,roughness:.15,metalness:.5}),0,.032,.08,1.7,.4,.6);
      put(head,new THREE.TorusGeometry(.099,.012,5,S(16)),D,0,.032,0,1,1,1).rotation.x=H; }
    orb(head,.085,Ac,0,-.045,.022,1.0,.8,1.0); bone(head,V3(0,-.005,.085),V3(0,-.04,.105),.02,.026,Ac,false);
    for(const sx of [-1,1]) orb(head,.022,Sk,sx*.098,.015,0,.45,1,.8);
  } else {                                           // bisher: runder Kopf mit grossen Augen
    orb(head,.108,Sk,0,.02,0,1,1.06,1); orb(head,.085,Sk,0,-.045,.022,1,.9,.95);
    for(const sx of [-1,1]){ orb(head,.022,Wh,sx*.043,.03,.092,1,1,.6); put(head,new THREE.SphereGeometry(.012,6,5),Eye,sx*.043,.03,.106);
      const br=put(head,new THREE.CylinderGeometry(.007,.007,.05,5),Hr,sx*.043,.063,.096); br.rotation.z=H-sx*.22; orb(head,.024,Sk,sx*.108,.015,0,.5,1,.8); }
    orb(head,.02,Sk2,0,.0,.108,.8,1.1,1); { const mo=put(head,new THREE.CylinderGeometry(.006,.006,.045,5),Ms(0x8a4a3c),0,-.05,.098); mo.rotation.z=H; }
  }
  /* --- Arme: Schulterkugel in Kennfarbe, Oberarm, Unterarm, Hand. Links fest, rechts beweglich um die Schulter --- */
  const sL=V3(-.2,.27,0), eL=V3(P.eL), wL=V3(P.wL);
  orb(tor,.064,U2,sL.x,sL.y+.012,0,1.05,.85,1.05); orb(tor,.05,Ac,sL.x+.012,sL.y+.058,0,1.25,.22,.75); bone(tor,sL,eL,.056,.046,U); bone(tor,eL,wL,.045,.037,U,false); orb(tor,.044,Sk,wL.x,wL.y,wL.z,.9,1.1,1);
  { const mid=sL.clone().lerp(eL,.4), bd=bone(tor,sL.clone().lerp(eL,.25),sL.clone().lerp(eL,.55),.06,.058,Ac,false);                                                              // Armbinde mit Rangstreifen
    if(opt.rank>0){ const n=opt.rank>=11?0:Math.min(3,Math.ceil(opt.rank/3)); for(let i=0;i<n;i++) orb(tor,.014,Gd,mid.x-.058,mid.y+.03-i*.026,mid.z,.5,.6,2.4); if(opt.rank>=11) put(tor,new THREE.OctahedronGeometry(.026),Gd,mid.x-.062,mid.y,mid.z); } }
  arm.position.set(.2,.27,0); tor.add(arm); const eR=V3(P.eR), wR=V3(P.wR), hand=wR.clone();
  orb(tor,.064,U2,.2,.282,0,1.05,.85,1.05); orb(tor,.05,Ac,.188,.328,0,1.25,.22,.75); bone(arm,V3(0,0,0),eR,.056,.046,U); bone(arm,eR,wR,.045,.037,U,false); orb(arm,.044,Sk,wR.x,wR.y,wR.z,.9,1.1,1);

  if(id==='cmd'){                                    // Kommandant: Schirmmütze, wehender Mantel, Umhang über der Schulter, Fernglas, Säbel, Standarte
    const Coat=Ms(0x66736b,{roughness:.9,side:THREE.DoubleSide}), Nv=Ms(0x2c3446,{roughness:.9}), Cape=Ms(col,{side:THREE.DoubleSide,roughness:.85});
    const cl1=cloth(tor,{y0:.03,len:.3,a0:Math.PI,arc0:TAU-1.3,arc1:TAU-1.5,r0:.128,rs:.128,r1:.17,folds:5,depth:.012,sweep:.03,mat:Coat,seed:2,sway:.5,nx:26,ny:6,list:CL}), Lin=Ms(shade(col,.5),{side:THREE.DoubleSide,roughness:.9});      // Mantelschoss: schmal, vorne offen, weiche Falten
    for(let i=0;i<3;i++) for(const sx of [-1,1]) put(tor,new THREE.SphereGeometry(.014,6,5),Gd,sx*.045,.2-i*.06,.135-i*.006);
    for(const sx of [-1,1]){ orb(tor,.062,Gd,sx*.205,.325,0,1.25,.38,1.15); for(let i=0;i<5;i++) put(tor,new THREE.CylinderGeometry(.006,.006,.045,4),Gd,sx*(.25+.008*Math.cos(i)),.295,-.05+i*.025); }      // Epauletten mit Fransen
    const cl2=cloth(tor,{y0:.345,top:.07,len:.5,a0:Math.PI,arc0:Math.PI*.98,arc1:Math.PI*.62,r0:.085,rs:.215,r1:.25,folds:4,depth:.028,sweep:.09,mat:Cape,lin:Lin,seed:5,list:CL});                 // Umhang hängt hinter beiden Schultern am Rücken, beide Arme bleiben frei
    put(tor,new THREE.TorusGeometry(.082,.014,6,S(14)),Gd,0,.338,0).rotation.x=H; for(const sx of [-1,1]) orb(tor,.024,Gd,sx*.1,.318,.07,1,1,.5); bone(tor,V3(-.1,.318,.075),V3(0,.292,.118),.007,.007,Gd,false); bone(tor,V3(.1,.318,.075),V3(0,.292,.118),.007,.007,Gd,false);      // Kragenring, zwei Spangen und Kette über der Brust
    put(head,new THREE.CylinderGeometry(.118,.112,.035,S(16)),Ac,0,.1,0); { const cr=orb(head,.135,Nv,0,.135,-.01,1.08,.42,1.08); cr.rotation.x=-.12; }
    { const vz=put(head,new THREE.CylinderGeometry(.12,.12,.012,S(14),1,false,-.9,1.8),Ms(0x0c0d0b,{roughness:.25}),0,.085,.03); vz.rotation.x=.22; } orb(head,.022,Gd,0,.118,.112,1,1.2,.5);
    if(face!=='r') orb(head,.1,Hr,0,.03,-.03,1.02,.95,.95);
    for(const sx of [-1,1]){ const bn=put(tor,new THREE.CylinderGeometry(.027,.032,.08,S(8)),D,wL.x+sx*.03+.02,wL.y+.03,wL.z+.03); bn.rotation.x=H; put(tor,new THREE.CylinderGeometry(.029,.029,.012,S(8)),Ms(0x9fd0e8,{roughness:.2,metalness:.4}),wL.x+sx*.03+.02,wL.y+.03,wL.z+.075).rotation.x=H; }
    bone(arm,hand.clone().add(V3(0,-.03,-.02)),hand.clone().add(V3(.02,.34,.4)),.012,.006,St,false); orb(arm,.03,Gd,hand.x,hand.y-.01,hand.z+.035,1.3,.5,1); bone(arm,hand.clone().add(V3(0,-.05,-.05)),hand.clone().add(V3(0,-.03,-.01)),.016,.016,Lth,false);   // Säbel, nach vorn gestreckt
    bone(body,V3(-.26,.1,-.24),V3(-.3,1.36,-.3),.014,.012,Ms(0x5a4630,{roughness:.8}),false); put(body,new THREE.ConeGeometry(.026,.1,6),Gd,-.3,1.43,-.3); orb(body,.026,Gd,-.3,1.37,-.3); put(body,new THREE.CylinderGeometry(.02,.02,.03,8),Gd,-.3,1.06,-.3);   // Standarte: Holzstange mit Messingspitze
    { const W=.46, Hh=.29, nx=HI?12:6, ny=HI?5:3, geo=new THREE.PlaneGeometry(W,Hh,nx,ny), mat=new THREE.MeshStandardMaterial({map:flagTex(col),side:THREE.DoubleSide,roughness:.85,metalness:0}), fl=new THREE.Mesh(geo,mat); fl.userData.own=true; fl.castShadow=true;
      const fg=new THREE.Group(); fg.position.set(-.3,1.21,-.3); fg.rotation.y=Math.PI*.9; fg.add(fl); body.add(fg); const p=geo.attributes.position, base=Float32Array.from(p.array);
      for(let k=0;k<p.count;k++) base[k*3]+=W/2;                                                    // linke Kante an der Stange
      out.tick=(t,sw)=>{ const amp=1+sw*1.2; for(let k=0;k<p.count;k++){ const x=base[k*3], y=base[k*3+1], u=x/W;
          p.setXYZ(k, x-u*u*.03, y-u*u*.045+Math.sin(u*5-t*4.2)*.012*u, Math.sin(u*6.5-t*5.2+y*4)*.05*u*amp+Math.sin(u*2.2-t*2.1)*.04*u); }
        p.needsUpdate=true; geo.computeVertexNormals(); }; out.tick(0,0); }
  }
  if(id==='ice'){                                    // Funker: geduckt, Hand am Kopfhörer, Tornister-Funkgerät mit gebogener Antenne, Hörer am Mund
    const Rd=Ms(0x3d4a34,{tex:'metal',roughness:.7});
    { const bt=orb(head,.118,Ac,.012,.095,-.005,1.12,.4,1.12); bt.rotation.z=-.22; } put(head,new THREE.CylinderGeometry(.11,.11,.028,S(14)),D,0,.075,0); if(face!=='r') orb(head,.1,Hr,0,.03,-.028,1.02,.95,.95);
    { const hb=put(head,new THREE.TorusGeometry(.118,.012,6,S(14),Math.PI),D,0,.025,0); }
    for(const sx of [-1,1]){ const cu=put(head,new THREE.CylinderGeometry(.045,.045,.04,S(12)),D,sx*.122,.02,0); cu.rotation.z=H; const pd=put(head,new THREE.CylinderGeometry(.03,.03,.012,S(10)),Em,sx*.145,.02,0); pd.rotation.z=H; }
    bone(head,V3(-.12,.0,.02),V3(-.05,-.05,.11),.006,.006,St,false); orb(head,.017,D,-.045,-.052,.115);
    { const pk=new THREE.Group(); pk.position.set(0,.2,-.19); pk.rotation.x=-.06; tor.add(pk);                                                                                       // Funkgerät mit runden Kanten
      put(pk,new THREE.CylinderGeometry(.085,.085,.3,S(12)),Rd,-.05,0,0,1,1,.8); put(pk,new THREE.CylinderGeometry(.085,.085,.3,S(12)),Rd,.05,0,0,1,1,.8); put(pk,new THREE.CylinderGeometry(.14,.14,.03,S(12)),St,0,.16,0,1,1,.55); put(pk,new THREE.CylinderGeometry(.14,.14,.03,S(12)),St,0,-.16,0,1,1,.55);
      for(let i=0;i<3;i++) put(pk,new THREE.CylinderGeometry(.02,.022,.03,S(8)),D,-.07+i*.07,.19,0); for(let i=0;i<4;i++){ const gl=put(pk,new THREE.CylinderGeometry(.006,.006,.16,4),D,0,-.09+i*.03,-.07); gl.rotation.z=H; }
      orb(pk,.03,Ms(0x9fd8ff,{emissive:0x4da3ff,emissiveIntensity:.7}),.05,.07,-.066,1.2,.7,.3);
      let a=V3(.09,.17,.0); for(let i=0;i<6;i++){ const b=a.clone().add(V3(.012-i*.004,.14,-.02-i*.03)); bone(pk,a,b,.008-i*.0008,.007-i*.0008,St,false); a=b; }                      // Peitschenantenne, nach hinten gebogen
      const lm=new THREE.Mesh(new THREE.SphereGeometry(.024,8,6),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:1})); lm.userData.own=true; lm.position.copy(a); pk.add(lm); out.tick=(t,sw)=>{ const on=Math.sin(t*(sw>0?30:5))>.2; lm.material.emissiveIntensity=on?(sw>0?3:1.6):.15; lm.scale.setScalar(sw>0&&on?1.9:1); head.rotation.y=P.head[1]+sw*.5; }; }
    for(const sx of [-1,1]){ const st=put(tor,new THREE.TorusGeometry(.13,.014,5,S(12),Math.PI*1.15),Lth,sx*.1,.2,-.03); st.rotation.set(0,H,-.3); }                                 // Tragriemen
    orb(tor,.098,Ac,0,.335,-.01,1.12,.34,1); cloth(tor,{y0:.35,len:.25,a0:0,arc0:2.9,arc1:.08,r0:.125,rs:.125,r1:.18,folds:2,depth:.006,mat:Ms(col,{side:THREE.DoubleSide,roughness:.9}),seed:3,sway:.4,nx:16,ny:8,list:CL});                 // Halstuch: Dreieck auf der Brust, Spitze nach unten
    orb(tor,.022,Ms(shade(col,.7)),0,.325,.112,1.3,.8,.7);
    bone(arm,hand.clone().add(V3(0,-.07,.0)),hand.clone().add(V3(0,.09,.02)),.02,.02,D,false); orb(arm,.032,D,hand.x,hand.y+.1,hand.z+.03,1,.7,1); orb(arm,.032,D,hand.x,hand.y-.075,hand.z+.02,1,.7,1);      // Hörer
    let c=hand.clone().add(V3(0,-.09,0)); for(let i=0;i<7;i++){ const n=c.clone().add(V3(.012*Math.cos(i*2),-.028,-.045+.01*Math.sin(i*2))); bone(arm,c,n,.007,.007,D,false); c=n; }                         // Spiralkabel
  }
  if(id==='hunt'){                                   // Kopfgeldjäger: kniet im Anschlag, Schlapphut, Tarnnetz, Patronengurt, Gewehr mit Zielfernrohr
    const Net=Ms(0x5c6238,{side:THREE.DoubleSide,roughness:1}), Wd=Ms(0x5a3d2a,{roughness:.7});
    { const br=put(head,new THREE.CylinderGeometry(.2,.21,.014,S(16)),Ac,0,.085,0); br.rotation.set(-.1,0,.14); orb(head,.105,Ac,0,.12,0,1,.7,1); put(head,new THREE.TorusGeometry(.1,.012,5,S(14)),Lth,0,.098,0).rotation.x=H; } if(face!=='r') orb(head,.098,Hr,0,.03,-.03,1.02,.95,.95);
    { const G1=new THREE.MeshStandardMaterial({map:camoTex(0x5c6238,0x3f4a2a,0x7a7a4c),side:THREE.DoubleSide,roughness:1,metalness:0}), G2=new THREE.MeshStandardMaterial({map:camoTex(0x6a6e44,0x4a5a34,0x8a8458),side:THREE.DoubleSide,roughness:1,metalness:0});
      cloth(tor,{y0:.34,top:.065,len:.3,a0:Math.PI,arc0:Math.PI*.98,arc1:Math.PI*.7,r0:.09,rs:.212,r1:.24,folds:5,depth:.022,sweep:.03,rag:.22,mat:G1,seed:4,list:CL});               // Tarnüberwurf: untere Lage bis zur Hüfte, Saum in Fetzen
      cloth(tor,{y0:.348,top:.06,len:.13,a0:Math.PI,arc0:Math.PI*1.02,arc1:Math.PI*.9,r0:.092,rs:.222,r1:.24,folds:7,depth:.014,rag:.45,mat:G2,seed:9,sway:.7,list:CL}); }           // obere Lage als kurzer Schulterkragen
    { const bd=put(tor,new THREE.TorusGeometry(.175,.018,6,S(18)),Lth,0,.17,0,1,1,.8); bd.rotation.set(H-.1,.85,0); for(let i=0;i<5;i++) put(tor,new THREE.CylinderGeometry(.011,.011,.045,6),Gd,-.11+i*.05,.26-i*.045,.13-Math.abs(i-2)*.012); }
    const stock=V3(-.03,-.03,-.03), muz=V3(-.26,.06,.71);
    bone(arm,stock,stock.clone().lerp(muz,.3),.03,.022,Wd,false); bone(arm,stock.clone().lerp(muz,.25),muz,.014,.011,St,false); bone(arm,muz,muz.clone().add(V3(-.012,.004,.06)),.018,.018,D,false);
    { const a=stock.clone().lerp(muz,.3).add(V3(0,.045,0)), b=stock.clone().lerp(muz,.55).add(V3(0,.05,0)); bone(arm,a,b,.02,.02,D,false); orb(arm,.022,Ms(0x9fd0e8,{roughness:.2,metalness:.4}),b.x,b.y,b.z,1,1,.5); }
    for(const sx of [-1,1]) bone(arm,stock.clone().lerp(muz,.75),stock.clone().lerp(muz,.8).add(V3(sx*.06,-.16,.02)),.007,.006,St,false);                                            // Zweibein
  }
  if(id==='demo'){                                   // Sprengmeister: breitbeinig, Helm mit Visier, Splitterschutzweste, Sprengladung hoch erhoben, Zünder in der Linken
    const Vest=Ms(0x2c3328,{roughness:.9}), Red=Ms(0xb8322a,{roughness:.6});
    orb(tor,.165,Vest,0,.2,.005,1.16,.95,.9); put(tor,new THREE.CylinderGeometry(.14,.118,.13,S(12)),Vest,0,.07,0,1,1,.86); orb(tor,.07,Vest,0,.34,-.02,1.6,.6,1.2);
    for(let i=0;i<3;i++) orb(tor,.04,Lth,-.08+i*.08,.1,.118,.85,1.1,.5); for(const sx of [-1,1]) orb(tor,.045,Ac,sx*.09,.25,.125,1,.6,.3);
    { const r=face==='r'; orb(head,.125,Vest,0,r?.085:.05,r?-.02:-.01,1.02,r?.8:.95,1.06); put(head,new THREE.CylinderGeometry(.128,.128,.03,S(16)),D,0,r?.07:.035,r?-.02:-.01); }
    { const vs=put(head,new THREE.CylinderGeometry(.118,.11,.09,S(14),1,true,-1.1,2.2),Ms(col,{emissive:col,emissiveIntensity:.3,roughness:.15,metalness:.5,transparent:true,opacity:face==='r'?.3:.7,side:THREE.DoubleSide}),0,face==='r'?.02:.03,.012); }
    for(let i=0;i<3;i++){ const an=i/3*TAU; bone(arm,hand.clone().add(V3(Math.cos(an)*.03,-.06,Math.sin(an)*.03)),hand.clone().add(V3(Math.cos(an)*.03,.14,Math.sin(an)*.03)),.028,.028,Red,false); }
    put(arm,new THREE.TorusGeometry(.055,.012,5,S(12)),D,hand.x,hand.y+.04,hand.z).rotation.x=H; bone(arm,hand.clone().add(V3(0,.14,0)),hand.clone().add(V3(.03,.22,.01)),.006,.005,D,false);
    { const sp=new THREE.Mesh(new THREE.OctahedronGeometry(.03),new THREE.MeshStandardMaterial({color:0xffd070,emissive:0xff8a2e,emissiveIntensity:1.5})); sp.userData.own=true; sp.position.copy(hand).add(V3(.03,.235,.01)); arm.add(sp); out.tick=(t,sw)=>{ sp.material.emissiveIntensity=1+Math.abs(Math.sin(t*17))*1.6; sp.scale.setScalar(.7+Math.abs(Math.sin(t*23))*.7+sw); sp.rotation.y=t*9; }; }
    orb(tor,.05,D,wL.x,wL.y-.02,wL.z+.03,1.3,.9,.8); bone(tor,V3(wL.x,wL.y+.02,wL.z+.03),V3(wL.x,wL.y+.09,wL.z+.03),.008,.008,St,false); orb(tor,.018,Red,wL.x,wL.y+.1,wL.z+.03);                 // Zündmaschine
    let c=V3(wL.x+.04,wL.y-.03,wL.z); for(let i=0;i<6;i++){ const n=c.clone().add(V3(.05,-.03+i*.012,-.04+i*.004)); bone(tor,c,n,.006,.006,D,false); c=n; }
  }
  if(id==='smith'){                                  // Waffenmeisterin: Fuss auf der Munitionskiste, Schraubenschlüssel über der Schulter, Lederschürze, Schutzbrille, Zopf
    put(body,new THREE.BoxGeometry(.24,.15,.2),Ms(THEME.crate,{roughness:.9}),-.11,.175,.24); put(body,new THREE.BoxGeometry(.25,.03,.21),Ms(0x3a2c18),-.11,.245,.24); for(const sx of [-1,1]) put(body,new THREE.BoxGeometry(.03,.16,.21),St,-.11+sx*.1,.175,.24);
    for(let i=0;i<3;i++) put(body,new THREE.CylinderGeometry(.018,.018,.07,6),Gd,-.17+i*.06,.285,.3);
    { const Ap=Ms(0x5a3d2a,{roughness:.85,side:THREE.DoubleSide}); cloth(tor,{y0:.25,len:.2,a0:0,arc0:.95,arc1:1.25,r0:.168,rs:.168,r1:.158,folds:1,depth:.003,mat:Ap,seed:1,sway:0,nx:12,ny:5,sz:.9});                     // Latz auf der Brust
      cloth(tor,{y0:.055,len:.3,a0:0,arc0:1.7,arc1:1.75,r0:.15,rs:.15,r1:.2,folds:3,depth:.012,mat:Ap,seed:6,sway:.5,nx:20,ny:7,sz:.9,list:CL});                                                  // Schurz bis über das Knie, weiche Falten
      put(tor,new THREE.CylinderGeometry(.139,.139,.03,S(14)),Ms(0x3a281c,{roughness:.8}),0,.055,0,1,1,.86); for(const sx of [-1,1]){ bone(tor,V3(sx*.075,.25,.13),V3(sx*.1,.335,.02),.011,.011,Ms(0x3a281c,{roughness:.8}),false); bone(tor,V3(sx*.1,.335,.02),V3(sx*.06,.24,-.137),.011,.011,Ms(0x3a281c,{roughness:.8}),false); bone(tor,V3(sx*.06,.24,-.137),V3(-sx*.05,.08,-.118),.011,.011,Ms(0x3a281c,{roughness:.8}),false); } }      // Bund und Träger über die Schultern
    if(face!=='r') orb(head,.1,Hr,0,.04,-.025,1.04,1,.98); { const bn=put(head,new THREE.TorusGeometry(.1,.02,5,S(16)),Ac,0,.062,0); bn.rotation.x=H-.12; }
    for(const sx of [-1,1]) orb(head,.032,Ms(0x9fd0e8,{roughness:.15,metalness:.5}),sx*.04,.088,.078,1,.9,.45); put(head,new THREE.TorusGeometry(.102,.009,4,S(14)),D,0,.088,0).rotation.x=H;
    let c=V3(0,.07,-.1); for(let i=0;i<5;i++){ const n=c.clone().add(V3(.02*Math.sin(i),-.055,-.035+i*.012)); bone(head,c,n,.03-i*.004,.026-i*.004,Hr); c=n; } orb(head,.022,Ac,0,.03,-.125);
    const tip=hand.clone().add(V3(.03,.2,-.3)); bone(arm,hand.clone().add(V3(0,-.05,.06)),tip,.016,.014,St,false); { const hd=put(arm,new THREE.TorusGeometry(.04,.016,5,S(10),4.4),St,tip.x,tip.y+.03,tip.z-.03); hd.rotation.set(.9,0,H); }
    orb(tor,.035,Gd,-.09,.0,.1,.7,1,.6); bone(tor,V3(.1,-.02,.09),V3(.12,-.16,.1),.012,.01,St,false);
  }
  if(id==='scout'){                                  // Späherin: tief geduckt, Fernglas vor den Augen, Kapuzenumhang weht nach hinten, leichtes Funkgerät
    const Clk=Ms(0x34452a,{side:THREE.DoubleSide,roughness:1});
    { const G=(a,b,c)=>new THREE.MeshStandardMaterial({map:camoTex(a,b,c),side:THREE.DoubleSide,roughness:1,metalness:0}), Ga=G(0x3f4a2a,0x2c3620,0x5a5636), Gb=G(0x525a34,0x3a4426,0x756c46), Gc=G(0x6a6a40,0x4a5230,0x8a8056), Dk=Ms(0x2c3320,{roughness:1}),
        PAL=[0x5f6a3a,0x3f4c28,0x7d7046,0x8f865c,0x4f5530,0x6a5a3a,0x343d24];                                                                                            // Ghillie-Suit: Jute in Oliv, Braun und Sand
      /* Grundanzug: dunkler Stoff über Uniform, Schulterkappen und Armbinde, damit nichts Glattes durchscheint */
      orb(tor,.172,Dk,0,.22,0,1.2,.98,.9); put(tor,new THREE.CylinderGeometry(.15,.13,.2,S(12)),Dk,0,.06,0,1,1,.86); for(const sx of [-1,1]) orb(tor,.07,Dk,sx*.2,.29,0,1.05,.9,1.05);
      bone(tor,sL,eL,.066,.056,Dk); bone(tor,eL,wL,.054,.046,Dk,false); bone(arm,V3(0,0,0),eR,.066,.056,Dk); bone(arm,eR,wR,.054,.046,Dk,false);
      for(const [sx,k,f] of [[-1,V3(P.kL),V3(P.fL)],[1,V3(P.kR),V3(P.fR)]]){ const hp=V3(sx*.075,HY,0); bone(body,hp,k,.078,.064,Dk); bone(body,k,k.clone().lerp(f,.5),.062,.056,Dk,false); }
      /* drei Fetzenlagen rundherum: formlose Glocke von den Schultern bis über die Hüfte */
      cloth(tor,{y0:.35,top:.07,len:.5,a0:Math.PI,arc0:TAU*.97,arc1:TAU*.97,r0:.09,rs:.235,r1:.25,folds:9,depth:.022,rag:.3,mat:Ga,seed:8,sz:.92,nx:44,list:CL});
      cloth(tor,{y0:.356,top:.07,len:.32,a0:Math.PI,arc0:TAU*.98,arc1:TAU*.98,r0:.092,rs:.255,r1:.285,folds:12,depth:.02,rag:.5,mat:Gb,seed:13,sway:.8,sz:.92,nx:44,list:CL});
      cloth(tor,{y0:.362,top:.065,len:.1,a0:Math.PI,arc0:TAU*.99,arc1:TAU*.99,r0:.095,rs:.262,r1:.28,folds:17,depth:.02,rag:1.6,mat:Gc,seed:21,sway:.7,sz:.92,nx:60,list:CL});
      /* Zotteln über alles: Rumpf, Arme, Beine */
      shag(tor,[[V3(-.27,.33,0),V3(.27,.33,0),.085,.085,110,.08,.16],[V3(0,.4,-.02),V3(0,.31,-.02),.1,.27,110,.09,.17],[V3(0,.36,0),V3(0,.2,0),.27,.3,170,.1,.2],[V3(0,.2,0),V3(0,-.12,0),.27,.28,170,.1,.2],[V3(0,.3,.06),V3(0,.12,.06),.2,.22,70,.09,.17],[sL,eL,.07,.062,34,.07,.14],[eL,wL,.058,.05,22,.06,.11]],PAL,5);
      shag(arm,[[V3(0,0,0),eR,.07,.062,34,.07,.14],[eR,wR,.058,.05,22,.06,.11]],PAL,9);
      shag(body,[[V3(-.075,HY,0),V3(P.kL),.085,.07,34,.07,.14],[V3(.075,HY,0),V3(P.kR),.085,.07,34,.07,.14],[V3(P.kL),V3(P.kL).lerp(V3(P.fL),.55),.066,.06,16,.06,.1],[V3(P.kR),V3(P.kR).lerp(V3(P.fR),.55),.066,.06,16,.06,.1]],PAL,14);
      /* Kopf: dunkle Haube, zwei Fetzenlagen rundherum und ein Fransenschleier vor dem Gesicht */
      orb(head,.118,Dk,0,.035,-.012,1.02,1.06,1.06); orb(tor,.11,Dk,0,.345,-.01,1.3,.5,1.1);
      cloth(head,{y0:.2,top:.07,len:.2,a0:Math.PI,arc0:TAU*.98,arc1:TAU*.98,r0:.02,rs:.135,r1:.165,folds:10,depth:.012,rag:.5,mat:Gb,seed:31,sway:.5,sz:1.02,nx:36,ny:8,list:CL});
      cloth(head,{y0:.205,top:.06,len:.09,a0:Math.PI,arc0:TAU*.99,arc1:TAU*.99,r0:.02,rs:.128,r1:.15,folds:13,depth:.01,rag:.9,mat:Gc,seed:37,sway:.5,sz:1.02,nx:36,ny:6,list:CL});
      shag(head,[[V3(0,.222,-.01),V3(0,.2,-.01),.0,.05,70,.09,.15,.9],[V3(0,.2,-.01),V3(0,.16,-.01),.05,.11,70,.07,.13,.6],[V3(0,.17,-.01),V3(0,.08,0),.1,.15,100,.08,.16],[V3(0,.08,0),V3(0,-.02,0),.15,.16,60,.07,.14]],PAL,23);
      if(face!=='r') orb(head,.1,Hr,0,.02,.0,1.0,.95,.95); }
    for(const sx of [-1,1]){ const bn=put(arm,new THREE.CylinderGeometry(.026,.032,.1,S(8)),D,hand.x+sx*.034,hand.y+.035,hand.z+.03); bn.rotation.x=H-.25;
      const ln=put(arm,new THREE.CylinderGeometry(.03,.03,.012,S(8)),Ms(0x26343a,{roughness:.25,metalness:.5}),hand.x+sx*.034,hand.y+.05,hand.z+.08); ln.rotation.x=H-.25; }
    orb(arm,.028,D,hand.x,hand.y+.035,hand.z+.03,.7,.7,1.5); bone(arm,hand.clone().add(V3(-.04,.03,.0)),V3(-.17,.1,.03),.005,.005,Lth,false);                                       // Trageriemen zum Hals
    orb(tor,.05,Ms(0x3d4a34,{roughness:.7}),.165,.04,-.03,.7,1.3,1); let a=V3(.175,.1,-.04); for(let i=0;i<4;i++){ const b=a.clone().add(V3(.008,.1,-.03-i*.02)); bone(tor,a,b,.006,.005,St,false); a=b; }
    { const lm=new THREE.Mesh(new THREE.SphereGeometry(.018,8,6),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:1})); lm.userData.own=true; lm.position.copy(a); tor.add(lm); out.blink=lm; }
    bone(tor,V3(-.11,.0,-.06),V3(-.16,-.2,-.1),.02,.012,St,false); orb(tor,.022,Lth,-.11,.0,-.06);                                                                                  // Kampfmesser am Gurt
  }
  if(id==='eng'){                                    // Ingenieur: gelber Bauhelm, ausgerollter Bauplan in beiden Händen, Werkzeuggurt
    const Hat=Ms(THEME.gold,{roughness:.35,metalness:.2}), Pap=Ms(0xdfeaff,{side:THREE.DoubleSide,roughness:.9});
    orb(head,.118,Hat,0,.06,-.005,1.04,.78,1.1); put(head,new THREE.CylinderGeometry(.135,.14,.014,S(16)),Hat,0,.045,.015,1,1,1.15); orb(head,.03,Hat,0,.15,-.005,.5,.6,3); if(face!=='r') orb(head,.098,Hr,0,.02,-.03,1.02,.9,.95);
    put(head,new THREE.CylinderGeometry(.006,.006,.09,5),Ms(0xd94a2a),.105,.035,.02).rotation.x=H;                                                                                   // Bleistift hinterm Ohr
    { const pg=new THREE.Group(); pg.position.set(0,.105,.285); pg.rotation.x=-.62; tor.add(pg); const Ln=Ms(0x3c6bd9), R=.5;                                                       // Blatt leicht gewölbt, schräg zum Betrachter
      put(pg,new THREE.CylinderGeometry(R,R,.23,S(10),1,true,-.27,.54),Pap,0,0,-R); for(const sx of [-1,1]) put(pg,new THREE.CylinderGeometry(.017,.017,.25,S(8)),Pap,sx*.135,0,-.018);
      for(let i=0;i<4;i++) put(pg,new THREE.CylinderGeometry(R+.002,R+.002,.007,S(10),1,true,-.2+(i%2)*.05,.4-(i%2)*.14),Ln,0,-.075+i*.05,-R);
      put(pg,new THREE.CylinderGeometry(R+.002,R+.002,.11,S(6),1,true,-.02,.012),Ln,0,.0,-R); orb(pg,.016,Ms(0xd94a2a),.05,.04,.004,1,1,.4); }
    for(let i=0;i<4;i++){ const an=-.9+i*.6; orb(tor,.036,Lth,Math.sin(an)*.125,-.03,Math.cos(an)*.1,.8,1.2,.6); } bone(tor,V3(.13,-.02,.03),V3(.15,-.2,.05),.012,.012,Ms(0x6b5a44),false); orb(tor,.03,St,.15,-.2,.05,1.6,.7,.8);     // Werkzeuggurt, Hammer
    bone(tor,V3(-.13,-.02,.0),V3(-.14,-.17,.02),.01,.01,St,false); orb(tor,.022,Ac,-.14,-.18,.02,1,1.6,.6);
    orb(tor,.162,Ms(0xe8742a,{roughness:.8}),0,.215,-.004,1.17,.93,.86); put(tor,new THREE.CylinderGeometry(.139,.112,.15,S(12)),Ms(0xe8742a,{roughness:.8}),0,.075,-.004,1,1,.84); for(const y of [.12,.25]){ const r=put(tor,new THREE.TorusGeometry(y>.2?.178:.128,.012,4,S(18)),Ms(0xf4f1e6,{emissive:0xffffff,emissiveIntensity:.3}),0,y,0,1,.84,1); r.rotation.x=H; }           // Warnweste mit Leuchtstreifen
  }
  if(id==='trade'){                                  // Quartiermeister: Schiffchen, Nachschubkiste unter dem Arm, wirft eine Münze, Klemmbrett und Geldbeutel am Gurt
    { const cp=orb(head,.105,Ac,0,.1,-.005,.78,.62,1.28); cp.rotation.z=.12; orb(head,.014,Gd,-.035,.115,.115); put(head,new THREE.CylinderGeometry(.106,.106,.02,S(14)),Ms(shade(col,.7)),0,.07,-.005,.8,1,1.26); } if(face!=='r') orb(head,.098,Hr,0,.025,-.03,1.02,.88,.95);
    { const ms=put(head,new THREE.CylinderGeometry(.012,.006,.075,5),Hr,0,-.03,.1); ms.rotation.z=H; } put(head,new THREE.CylinderGeometry(.005,.005,.085,5),Ms(0xd94a2a),-.105,.035,.02).rotation.x=H;
    put(tor,new THREE.BoxGeometry(.2,.15,.2),Ms(THEME.crate,{roughness:.9}),-.3,.1,.08).rotation.set(0,.25,.12); put(tor,new THREE.BoxGeometry(.205,.03,.205),Ms(0x3a2c18),-.3,.1,.08).rotation.set(0,.25,.12); orb(tor,.03,Ac,-.3,.185,.08,2.4,.3,1);
    { const cn=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.012,S(14)),new THREE.MeshStandardMaterial({color:THEME.gold,emissive:THEME.gold,emissiveIntensity:.8,metalness:.6,roughness:.3})); cn.userData.own=true; cn.position.copy(hand).add(V3(0,.2,.02)); cn.rotation.set(.6,0,.3); arm.add(cn); const cy=cn.position.y; out.tick=(t,sw)=>{ const u=(t*1.1)%1, up=4*u*(1-u); cn.position.y=cy-.16+up*(.2+sw*.25); cn.rotation.x=t*14; cn.material.emissiveIntensity=.5+up*.7; }; }
    for(let i=0;i<3;i++) orb(arm,.008,Ms(0xfff1b0,{emissive:0xffd23f,emissiveIntensity:1}),hand.x,hand.y+.07+i*.04,hand.z+.01);
    orb(tor,.055,Lth,.12,-.06,.09,1,1.15,.8); orb(tor,.03,Gd,.12,.0,.09,1,.4,1); put(tor,new THREE.BoxGeometry(.11,.15,.012),Ms(0x6b5a44),.02,-.12,.125).rotation.x=.15; put(tor,new THREE.BoxGeometry(.09,.12,.006),Ms(0xf4f1e6),.02,-.125,.134).rotation.x=.15;
    orb(tor,.14,U2,0,.1,.03,1.05,.9,.95);                                                                                                                                            // etwas Bauch
  }
  { const fs=CL.filter(Boolean); if(fs.length){ const t0=out.tick; out.tick=(t,sw)=>{ if(t0) t0(t,sw); else if(out.blink) out.blink.material.emissiveIntensity=Math.sin(t*5)>.2?1.6:.15; for(const f of fs) f(t,sw); }; } }      // Stoff schwingt mit
  return out;
};
