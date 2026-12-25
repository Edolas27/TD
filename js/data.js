/* =====================================================================
   SPIELDATEN – Türme, Upgradepfade, Fusionen, Spezialisten, Gegner, Karten
   ===================================================================== */
const TOWERS = {            // cat: 'w' = Reiter Waffen, 'b' = Reiter Bauten
  mg:     { name:'MG-Nest',       cost:15,  dmg:3,  range:2.2, rate:.24, speed:18, air:1, cat:'w', desc:'Billig und schnell. Die Einstiegswaffe.' },
  gun:    { name:'Kanone',        cost:25,  dmg:12, range:2.6, rate:.8,  speed:14, air:1, cat:'w', desc:'Feldgeschütz: solider Allrounder für Boden und Luft.' },
  rapid:  { name:'Gatling',       cost:45,  dmg:5,  range:2.3, rate:.16, speed:18, air:1, cat:'w', desc:'Mehrläufige Drehkanone: sehr schnell, wenig Schaden pro Schuss.' },
  flame:  { name:'Flammenwerfer', cost:60,  dmg:5,  range:1.9, rate:.14, cone:.55, burn:10, cat:'w', desc:'Kurze Reichweite. Trifft alles im Flammenkegel und setzt es in Brand.' },
  mortar: { name:'Mörser',        cost:70,  dmg:26, range:3.6, rate:1.7, splash:1.1, arc:true, cat:'w', desc:'Flächenschaden, knackt Panzerung – trifft keine Flieger!' },
  frost:  { name:'Störsender',    cost:55,  dmg:3,  range:2.4, rate:1.0, speed:10, splash:.9, slow:.5, slowDur:1.6, air:1, cat:'w', desc:'Legt Fahrzeuge und Drohnen lahm: bremst alle Gegner im Wirkbereich.' },
  rocket: { name:'Raketenwerfer', cost:95,  dmg:42, range:4.4, rate:2.4, speed:7, splash:1, air:1, cat:'w', desc:'Lenkraketen mit grosser Reichweite und Flächenschaden. Lädt langsam.' },
  sniper: { name:'Sniper',        cost:110, dmg:70, range:6,   rate:2.2, hitscan:true, air:1, see:1, ap:1, cat:'w', desc:'Scharfschützenstand: riesige Reichweite, sieht Getarnte, durchschlägt Panzerung.' },
  arty:   { name:'Artillerie',    cost:150, dmg:85, range:30,  rate:4.6, splash:1.4, arc:true, flight:1.5, cat:'w', desc:'Trifft die ganze Karte mit schwerem Flächenschaden. Sehr langsam, keine Flieger.' },
  flak:   { name:'Flak',          cost:75,  dmg:26, range:3.6, rate:.6,  speed:22, splash:.9, air:1, airOnly:1, cat:'w', desc:'Flugabwehr: trifft nur Luftziele, dafür mit Flächenschaden.' },
  pak:    { name:'Pak',           cost:120, dmg:190, range:4.2, rate:2.7, speed:26, ap:1, big:1.5, cat:'w', desc:'Panzerabwehrkanone: langsamer, sehr starker Einzelschuss, durchschlägt Panzerung. Trifft keine Flieger.' },
  tesla:  { name:'Blitzwerfer',   cost:90,  dmg:15, range:2.6, rate:.45,  hitscan:true, chain:3, shieldX:3, air:1, cat:'w', desc:'Stromschlag springt auf mehrere Gegner über und baut Schilde dreimal so schnell ab.' },
  wall:   { name:'Mauer',         cost:5,   wall:true, cat:'b', desc:'Kein Angriff. Gedrückt halten und ziehen baut eine ganze Reihe.' },
  bank:   { name:'Bank',          cost:90,  bank:true, income:18, cat:'b', desc:'Kein Angriff. Zahlt während jeder Welle laufend Gold aus. Pfad Handel: Rabatt und Abschussgold im Umkreis.' },
  radar:  { name:'Radarturm',     cost:70,  support:true, range:2.5, see:1, cat:'b', desc:'Kein Angriff. Türme in seinem Umkreis sehen getarnte Gegner.' },
  air:    { name:'Flugplatz',     cost:160, dmg:18, range:2.3, rate:.22, speed:22, air:1, craft:'plane', noFuse:1, cat:'w', desc:'Startbasis: Ein Flugzeug kreist über der Karte und greift an, was unter seiner Bahn liegt. Ausbauten bringen neue Flugbahnen.' },
  heli:   { name:'Heliport',      cost:140, dmg:22, range:2.3, rate:.4,  speed:20, air:1, craft:'heli',  noFuse:1, cat:'w', desc:'Ein Kampfhubschrauber schwebt über einem Punkt, den du selbst setzt.' },
  boat:   { name:'Kanonenboot',   cost:110, dmg:70, range:4.6, rate:1.6, speed:18, splash:.5, water:1, noFuse:1, cat:'w', desc:'Nur auf Wasser. Schiffsgeschütz mit grosser Reichweite und Flächenschaden.' },
  sub:    { name:'U-Boot',        cost:140, dmg:125, range:5.2, rate:3,  arc:1, flight:.9, splash:.9, ap:1, water:1, noFuse:1, cat:'w', desc:'Nur auf Wasser. Taucht auf, feuert Flugkörper im hohen Bogen und taucht wieder ab. Trifft keine Flieger.' },
  wire:   { name:'Stacheldraht',  cost:20,  wire:true, dmg:5, uses:30, slow:.5, cat:'b', desc:'Kein Turm: ein Hindernis auf dem Weg. Bremst und beschädigt alles, was durchfährt, und nutzt sich dabei ab.' },
  miner:  { name:'Minenleger',    cost:80,  mine:true, dmg:40, range:2.4, rate:3.2, splash:1.1, cap:3, cat:'b', desc:'Legt Minen auf den Weg der Gegner in seinem Umkreis.' },
};
const TOWER_KEYS = Object.keys(TOWERS);
/* Jede Waffe hat 4 Pfade mit je 5 Stufen. Jede Stufe hat einen eigenen Namen und bringt eine neue Fähigkeit.
   Ein Turm darf einen Hauptpfad bis Stufe V und einen Nebenpfad bis Stufe II haben.
   Werte gelten gegenüber dem Grundturm (0 = noch nicht vorhanden):
   dmg/rate = Faktor · range/splash/slow/dur/income = Zuschlag · alles andere = fester Wert:
   burn/pois = Schaden pro Sek. · multi = Ziele gleichzeitig · cluster = Streubomben · air = trifft Flieger · stun = Betäubungs-Chance
   pierce = weitere Gegner (nur Sniper) · bounty = Gold pro Kill · knock = Rückstoss · big = Faktor gegen grosse Gegner · crit = Chance auf 3×
   chain = Kettenblitz-Sprünge · mark = Gegner nehmen mehr Schaden · buff = Nachbartürme stärker · see = sieht Getarnte · ap = durchschlägt Panzer
   shred = reisst Panzer/Tarnung ab · exec = erledigt unter x % Leben · ramp = Dauerfeuer-Bonus · aura = Kälte-Aura · interest/icap = Zinsen und Deckel */
const PD = (name,names,mods) => ({name,names,tiers:[0,1,2,3,4].map(i=>{ const o={}; for(const k in mods){ const v=Array.isArray(mods[k])?mods[k][i]:mods[k]; if(v) o[k]=+v; } return o; })});
const PATHS = {
  air: [
    PD('Jagdflieger', ['Bordkanonen','Kunstflieger','Jagdstaffel','Abfangjäger','Fliegerass'],                 {rate:[.8,.65,.5,.4,.3], dmg:[1.2,1.4,1.7,2.1,2.8], crit:[0,0,.15,.2,.25]}),
    PD('Bomber',      ['Bombenschacht','Sturzkampf','Brandbomben','Teppichwurf','Feuersturm'],                 {dmg:[2.2,3.4,5,7.5,11], rate:[1.6,1.6,1.5,1.4,1.3], splash:[.7,.9,1.1,1.35,1.7], burn:[0,0,10,16,26], cluster:[0,0,0,3,5]}),
    PD('Aufklärer',   ['Kamera','Höhenflug','Zielmarkierung','Luftbild','Luftüberwachung'],                    {see:1, range:[.4,.8,1.1,1.5,2], mark:[0,.2,.25,.3,.4], dmg:[1.1,1.25,1.45,1.7,2.1], buff:[0,0,0,0,.15]}),
    PD('Lenkwaffen',  ['Luft-Boden-Rakete','Suchkopf','Doppelstart','Panzerknacker','Raketensalve'],           {dmg:[1.8,2.6,3.6,5,7], rate:[1.5,1.4,1.3,1.2,1.1], ap:1, big:[0,1.5,2,2.5,3], multi:[0,0,2,2,3], splash:[0,0,.5,.6,.8]}),
  ],
  heli: [
    PD('Bordkanone',  ['Schwenklafette','Gatling','Minigun','Doppelminigun','Bleiregen'],                      {rate:[.75,.58,.45,.34,.25], crit:[0,.1,.15,.2,.25], ramp:[0,0,.5,.75,1]}),
    PD('Raketenpods', ['Raketenpod','Doppelpod','Salvenfeuer','Panzerjäger','Höllenfeuer'],                    {dmg:[1.9,2.8,3.9,5.5,8], rate:[1.4,1.35,1.3,1.2,1.1], splash:[.6,.8,1,1.2,1.5], ap:1, burn:[0,0,8,14,22]}),
    PD('Aufklärung',  ['Suchscheinwerfer','Wärmebild','Zielzuweisung','Feuerleitung','Luftlagebild'],          {see:1, range:[.5,.9,1.3,1.8,2.4], mark:[0,.2,.25,.3,.4], buff:[0,0,0,.1,.2], dmg:[1.1,1.2,1.4,1.6,2]}),
    PD('Sturmflug',   ['Tiefflug','Seitentür-MG','Jagdkopter','Kampfzone','Luftkavallerie'],                   {dmg:[1.3,1.6,2,2.6,3.4], multi:[0,2,2,3,3], knock:[0,0,.3,.3,.4], stun:[0,0,0,.15,.2]}),
  ],
  boat: [
    PD('Schiffsgeschütz',['Schweres Kaliber','Panzergranate','Zwillingsturm','Schlachtgeschütz','Dreadnought'],{dmg:[1.7,2.5,3.5,5,7.5], ap:1, big:[0,1.5,2,2.5,3], multi:[0,0,2,2,2], stun:[0,0,0,.2,.25]}),
    PD('Schnellfeuer',['Ladehilfe','Schnelllader','Zwillingslafette','Trommelfeuer','Breitseite'],             {rate:[.75,.6,.46,.36,.26], crit:[0,.1,.15,.2,.25], ramp:[0,0,.5,.75,1]}),
    PD('Flak-Deck',   ['Flak-Lafette','Zwillingsflak','Feuerleitradar','Sperrfeuer','Luftschirm'],             {air:1, range:[.5,.9,1.3,1.8,2.4], dmg:[1.1,1.25,1.45,1.7,2.1], see:[0,1,1,1,1], multi:[0,0,2,2,3]}),
    PD('Mörserfloss', ['Deckmörser','Sprenggranate','Brandgranate','Streugranate','Feuerwalze'],               {splash:[.5,.8,1.1,1.4,1.8], dmg:[1.2,1.5,1.9,2.4,3.2], burn:[0,6,10,16,24], cluster:[0,0,0,3,5], shred:[0,0,1,1,1]}),
  ],
  sub: [
    PD('Gefechtskopf', ['Grosser Gefechtskopf','Schwerer Flugkörper','Hohlladung','Bunkerbrecher','Versenker'],        {dmg:[1.7,2.5,3.6,5.2,8], big:[1.5,2,2.5,3,4], stun:[0,0,.2,.25,.3]}),
    PD('Salve',        ['Zweiersalve','Schnellladung','Dreiersalve','Rohrsatz','Raketensalve'],               {multi:[2,2,3,3,4], rate:[.9,.75,.7,.6,.5]}),
    PD('Sehrohr',     ['Sehrohr','Sonar','Zielrechner','Fernortung','Wolfsrudel'],                             {see:1, range:[.8,1.4,2,2.8,3.6], mark:[0,.2,.25,.3,.4], exec:[0,0,.1,.13,.16], buff:[0,0,0,0,.15]}),
    PD('Brandsatz',    ['Brandsatz','Phosphor','Flächenbrand','Giftwolke','Inferno'],                           {splash:[.3,.5,.7,.9,1.2], burn:[6,10,16,24,36], slow:[0,.15,.2,.25,.3], dur:[0,1,1.2,1.4,1.6], shred:[0,0,0,1,1]}),
  ],
  flak: [
    PD('Schnellfeuer', ['Zwillingsflak','Vierlingsflak','Sperrfeuer','Feuerwand','Stahlhimmel'],                         {rate:[.75,.6,.46,.36,.26], dmg:[1.1,1.2,1.35,1.5,1.8], multi:[0,0,2,2,3], crit:[0,0,0,.15,.2]}),
    PD('Grosskaliber', ['Schwere Flak','Acht-Acht','Sprenggranate','Zerleger','Himmelsbrecher'],                         {dmg:[1.7,2.5,3.5,5,7.5], splash:[.2,.3,.45,.6,.8], ap:1, stun:[0,0,.15,.2,.25]}),
    PD('Feuerleitung', ['Entfernungsmesser','Richtgerät','Feuerleitradar','Vorhalterechner','Luftraumüberwachung'],      {range:[.8,1.4,2,2.8,3.8], dmg:[1.15,1.35,1.6,2,2.6], see:[0,1,1,1,1], mark:[0,0,.2,.25,.35], buff:[0,0,0,0,.15]}),
    PD('Splitterwolke',['Splittergranate','Brandsplitter','Streugranate','Wolkenbruch','Feuerregen'],                    {splash:[.5,.7,.9,1.15,1.5], burn:[4,8,13,20,32], slow:[0,.15,.2,.25,.3], dur:[0,1,1,1.2,1.5], cluster:[0,0,0,3,5]}),
  ],
  pak: [
    PD('Wuchtgeschoss',['Hartkern','Wolframkern','Unterkaliber','Pfeilgeschoss','Panzertod'],                            {dmg:[1.6,2.3,3.2,4.6,7], big:[1.5,2,2.5,3,4], knock:[0,0,.3,.4,.5]}),
    PD('Schnelllader', ['Ladehilfe','Halbautomat','Ladeautomat','Trommellader','Dauerfeuer'],                            {rate:[.8,.64,.5,.4,.3], crit:[0,.1,.15,.2,.25], multi:[0,0,0,0,2]}),
    PD('Zieloptik',    ['Zielfernrohr','Entfernungsmesser','Wärmebild','Feuerleitrechner','Jagdpanzer'],                 {range:[.8,1.4,2,2.8,3.6], see:1, mark:[0,.2,.25,.3,.4], exec:[0,0,.1,.13,.16], air:[0,0,0,1,1]}),
    PD('Sprenggranate',['Sprenggranate','Hohlladung','Splitterhohlladung','Bunkerbrecher','Feuerschlag'],                {splash:[.6,.8,1,1.25,1.6], shred:1, burn:[0,6,10,16,26], stun:[0,0,.15,.2,.25]}),
  ],
  tesla: [
    PD('Hochspannung', ['Hochspannung','Starkstrom','Lichtbogen','Gewitterspule','Donnerkeil'],                          {dmg:[1.6,2.4,3.4,5,7.5], shieldX:[4,5,6,8,10], stun:[0,.1,.15,.2,.25]}),
    PD('Kettenblitz',  ['Überschlag','Kettenblitz','Verästelung','Blitznetz','Gewittersturm'],                           {chain:[4,5,7,9,12], range:[.3,.6,.9,1.2,1.6], dmg:[1.1,1.2,1.35,1.5,1.8]}),
    PD('Dauerstrom',   ['Kondensator','Schnelllader','Dauerstrom','Stromstoss','Dauerentladung'],                        {rate:[.75,.58,.45,.34,.24], ramp:[0,.5,.75,1,1.5], crit:[0,0,.1,.15,.2]}),
    PD('Störfeld',     ['Lähmstrom','Störfeld','Kurzschluss','EMP-Stoss','Blackout'],                                    {slow:[.2,.3,.35,.4,.5], dur:[1,1.2,1.4,1.6,2], splash:[0,.5,.7,.9,1.2], see:[0,0,1,1,1], shred:[0,0,0,1,1]}),
  ],
  gun: [
    PD('Schwer',      ['Schwere Kanone','Haubitze','Belagerungsgeschütz','Titan','Weltenbrecher'], {dmg:[1.7,2.4,3.2,4.6,7], ap:1, knock:[0,.3,.3,.4,.5], big:[0,0,2,2,3], stun:[0,0,0,.2,.25], splash:[0,0,0,0,.6]}),
    PD('Schnellfeuer',['Doppellauf','Drilling','Vierling','Sturmkanone','Bleigewitter'],           {rate:[.7,.55,.42,.32,.22], crit:[0,.12,.15,.2,.25], ramp:[0,0,.5,.75,1], multi:[0,0,0,2,2], chain:[0,0,0,0,2]}),
    PD('Fernrohr',    ['Späher','Scharfblick','Adlerauge','Horizont','Allsicht'],                  {range:[.8,1.4,2,2.6,3.5], dmg:[1.2,1.5,1.9,2.5,3.4], see:[0,1,1,1,1], mark:[0,0,.2,.25,.35], exec:[0,0,0,.12,.15], buff:[0,0,0,0,.2]}),
    PD('Sprengkopf',  ['Sprengladung','Granatwerfer','Bombarde','Verwüster','Kataklysmus'],        {splash:[.7,.9,1.1,1.35,1.7], dmg:[1.1,1.3,1.7,2.3,3.2], burn:[0,5,8,12,18], shred:[0,0,1,1,1], cluster:[0,0,0,3,5], stun:[0,0,0,0,.15]}),
  ],
  rapid: [
    PD('Minigun',      ['Minigun','Kettensäge','Bleisturm','Orkan','Apokalypse'],              {rate:[.72,.56,.42,.32,.23], dmg:[1.15,1.3,1.5,1.8,2.2], ramp:[0,.5,.75,1,1.5], crit:[0,0,.15,.15,.2], knock:[0,0,0,.2,.2], multi:[0,0,0,0,2]}),
    PD('Panzerbrecher',['Hartkern','Panzerbrecher','Durchstosser','Wolframkern','Titanenbiss'],{dmg:[1.8,2.8,4.2,6.2,9.5], ap:1, big:[0,1.8,2,2.5,3], shred:[0,0,1,1,1], mark:[0,0,0,.2,.25], exec:[0,0,0,0,.12]}),
    PD('Brandsatz',    ['Zündfunke','Brandsatz','Flammenwerfer','Inferno','Sonnenfeuer'],      {burn:[5,11,20,36,65], splash:[0,.45,.5,.6,.8], pois:[0,0,8,14,25], chain:[0,0,0,2,3], cluster:[0,0,0,0,4]}),
    PD('Mehrfachziel', ['Zwilling','Dreizack','Vierfachziel','Hydra','Schwarm'],                   {multi:[2,3,4,5,7], dmg:[1,1.1,1.25,1.4,1.7], see:[0,1,1,1,1], mark:[0,0,.15,.2,.25], crit:[0,0,0,.15,.2], chain:[0,0,0,0,1]}),
  ],
  mortar: [
    PD('Grosskaliber',['Dickes Rohr','Grosskaliber','Erdbeben','Kraterschlag','Meteor'],        {dmg:[1.6,2.4,3.6,5.5,9], splash:[.3,.5,.7,1,1.4], stun:[0,.15,.18,.22,.3], big:[0,0,2,2,2.5], knock:[0,0,0,.5,.5], burn:[0,0,0,0,20]}),
    PD('Schnelllader',['Schnelllader','Doppelrohr','Trommelfeuer','Sperrfeuer','Stahlregen'],   {rate:[.7,.54,.42,.32,.23], knock:[0,.3,.3,.4,.4], crit:[0,0,.15,.2,.25], multi:[0,0,0,2,2], ramp:[0,0,0,0,1]}),
    PD('Streubombe',  ['Splitter','Streubombe','Clusterbombe','Bombenteppich','Flächenbrand'],  {cluster:[3,5,7,9,12], dmg:[1,1.15,1.4,1.8,2.4], shred:[0,1,1,1,1], burn:[0,0,6,9,14], pois:[0,0,0,10,16], slow:[0,0,0,0,.3], dur:[0,0,0,0,1.5]}),
    PD('Luftabwehr',  ['Fliegerabwehr','Luftabwehr','Himmelswacht','Luftsperre','Sternenfeuer'],          {air:1, range:[.6,1.1,1.6,2.1,2.8], dmg:[1.2,1.6,2.3,3.3,5], see:[0,1,1,1,1], mark:[0,0,.2,.25,.3], multi:[0,0,0,2,2], exec:[0,0,0,0,.12]}),
  ],
  frost: [
    PD('Dauerstörung',['Rauschen','Dauerstörung','Funkloch','Totzone','Blackout'],            {slow:[.1,.16,.22,.28,.34], dur:[.5,1,1.5,2,3], mark:[0,.15,.2,.25,.3], aura:[0,0,1,1,1], shred:[0,0,0,1,1], stun:[0,0,0,0,.3]}),
    PD('Überspannung',['Funke','Überspannung','Lichtbogen','Blitzschlag','Gewittersturm'],   {dmg:[4,7,12,20,36], ap:1, crit:[0,.15,.18,.22,.25], chain:[0,0,2,2,3], big:[0,0,0,2,2.5], exec:[0,0,0,0,.15]}),
    PD('Breitband',   ['Rundstrahler','Breitband','Sendemast','Grossantenne','Äther'],        {splash:[.45,.85,1.2,1.6,2.1], range:[.4,.7,1,1.4,2], see:[0,1,1,1,1], rate:[1,1,.7,.55,.4], pois:[0,0,6,9,14], stun:[0,0,0,.2,.25], aura:[0,0,0,0,1]}),
    PD('EMP',         ['Impuls','EMP','Schockwelle','Kurzschluss','Systemausfall'],           {stun:[.15,.22,.3,.38,.5], knock:[0,.3,.3,.3,.4], mark:[0,0,.2,.25,.3], multi:[0,0,0,2,2], cluster:[0,0,0,0,4]}),
  ],
  sniper: [
    PD('Hochkaliber',  ['Magnum','Hochkaliber','Panzerbüchse','Railgun','Gottesurteil'],          {dmg:[1.8,2.6,3.8,5.6,9], big:[0,2,2,2.5,3], stun:[0,0,.25,.3,.4], crit:[0,0,0,.25,.3], splash:[0,0,0,0,1]}),
    PD('Halbautomatik',['Schnellspanner','Halbautomatik','Sturmgewehr','Dauerfeuer','Nadelregen'],{rate:[.65,.5,.38,.28,.19], ramp:[0,.5,.6,.8,1], multi:[0,0,2,2,3], crit:[0,0,0,.2,.25], chain:[0,0,0,0,2]}),
    PD('Durchschlag',  ['Hartspitze','Durchschlag','Lanze','Spiess','Weltenspiess'],              {pierce:[2,3,5,7,12], dmg:[1.1,1.2,1.4,1.7,2.2], shred:[0,1,1,1,1], knock:[0,0,.3,.3,.4], burn:[0,0,0,15,25], mark:[0,0,0,0,.3]}),
    PD('Kopfgeld',     ['Prämienjäger','Kopfgeld','Goldschuss','Schatzmeister','Midas'],          {bounty:[2,3,5,7,11], dmg:[1.2,1.4,1.8,2.3,3], income:[0,8,12,18,30], exec:[0,0,.12,.13,.15], mark:[0,0,0,.2,.25], crit:[0,0,0,0,.25]}),
  ],
  mg: [
    PD('Dauerfeuer',['Gurtzufuhr','Kugelhagel','Zwillings-MG','Vierlings-MG','Bleivorhang'],             {rate:[.75,.6,.46,.36,.26], ramp:[0,.4,.6,.8,1], multi:[0,0,2,2,2], crit:[0,0,0,.15,.2], chain:[0,0,0,0,1]}),
    PD('Hartkern',  ['Stahlkern','Hartgeschoss','Panzergeschoss','Wolframgeschoss','Urankern'],          {dmg:[1.7,2.6,3.8,5.5,8.5], ap:1, big:[0,1.6,1.8,2.2,2.6], shred:[0,0,1,1,1], mark:[0,0,0,.15,.2], exec:[0,0,0,0,.1]}),
    PD('Leuchtspur',['Leuchtspur','Suchscheinwerfer','Richtschütze','Feuerleiter','Zielzuweisung'],  {see:1, range:[.4,.7,1,1.3,1.7], dmg:[1.1,1.25,1.4,1.6,2], burn:[0,3,5,8,12], mark:[0,0,.15,.18,.22], buff:[0,0,0,.1,.15], exec:[0,0,0,0,.1]}),
    PD('Sperrfeuer',['Niederhalten','Sperrgürtel','Feuerriegel','Kreuzfeuer','Todeszone'],            {slow:[.15,.2,.25,.3,.35], dur:[.6,.8,1,1.2,1.5], knock:[0,.2,.2,.25,.3], splash:[0,0,.5,.6,.8], stun:[0,0,0,.12,.15], cluster:[0,0,0,0,3]}),
  ],
  rocket: [
    PD('Sprengkraft', ['Hohlladung','Sprengkraft','Bunkerbrecher','Thermobar','Vakuumbombe'],        {dmg:[1.6,2.4,3.5,5.2,8], splash:[.2,.4,.6,.9,1.2], stun:[0,.15,.2,.25,.3], big:[0,0,1.8,2.2,2.6], burn:[0,0,0,15,25], knock:[0,0,0,0,.5]}),
    PD('Salve',       ['Doppelstart','Salve','Raketenhagel','Dauersalve','Feuersturm'],              {rate:[.72,.56,.44,.34,.25], multi:[0,2,2,3,4], crit:[0,0,.15,.2,.25], ramp:[0,0,0,.6,1], cluster:[0,0,0,0,4]}),
    PD('Zielsuche',   ['Wärmesucher','Zielsuche','Radarlenkung','Selbstlenkung','Präzisionsschlag'], {see:1, range:[.8,1.4,2,2.6,3.5], dmg:[1.2,1.4,1.7,2.1,2.8], mark:[0,.2,.25,.3,.35], exec:[0,0,.1,.12,.15], buff:[0,0,0,.12,.18], chain:[0,0,0,0,2]}),
    PD('Panzerabwehr',['Tandemladung','Panzerabwehr','Dachangriff','Panzerjäger','Panzerknacker'],   {big:[1.8,2.2,2.8,3.4,4.2], dmg:[1.2,1.4,1.7,2,2.5], shred:[0,1,1,1,1], knock:[0,0,.3,.3,.4], mark:[0,0,0,.2,.25], exec:[0,0,0,0,.12]}),
  ],
  flame: [
    PD('Hitze',    ['Zündflamme','Hitze','Glutstrahl','Weissglut','Sonnenkern'],       {burn:[9,14,22,36,60], dmg:[1.2,1.5,2,2.8,4], mark:[0,.15,.18,.22,.26], shred:[0,0,1,1,1], crit:[0,0,0,.15,.2], exec:[0,0,0,0,.1]}),
    PD('Druck',    ['Hochdruck','Druckstrahl','Feuerlanze','Flammenmeer','Drachenatem'],{range:[.4,.7,1,1.3,1.7], dmg:[1.2,1.5,1.9,2.4,3.2], knock:[0,.2,.25,.3,.3], air:[0,0,1,1,1], stun:[0,0,0,.1,.12], big:[0,0,0,0,2]}),
    PD('Napalm',   ['Brandgel','Napalm','Klebfeuer','Phosphor','Höllenfeuer'],         {pois:[6,10,16,26,42], slow:[0,.2,.25,.3,.35], dur:[0,1,1.2,1.5,2], mark:[0,0,.2,.25,.3], shred:[0,0,0,1,1], exec:[0,0,0,0,.12]}),
    PD('Feuerwand',['Breitstrahl','Feuerwand','Flammenwalze','Feuerring','Feuerorkan'],  {wide:[.3,.5,.75,1.1,3.2], crit:[0,.12,.15,.18,.22], chain:[0,0,2,2,3], buff:[0,0,0,.1,.15], stun:[0,0,0,0,.15]}),
  ],
  arty: [
    PD('Kaliber',      ['Schweres Rohr','Belagerungsrohr','Festungsgeschütz','Eisenbahngeschütz','Erdbebengeschütz'], {dmg:[1.6,2.4,3.6,5.4,8.5], splash:[.3,.5,.8,1.1,1.5], stun:[0,.2,.25,.3,.4], big:[0,0,2,2.4,3], burn:[0,0,0,20,35], knock:[0,0,0,0,.5]}),
    PD('Ladetempo',    ['Ladehilfe','Ladeautomat','Feuerstoss','Batterie','Trommelbatterie'],                        {rate:[.75,.6,.48,.38,.28], multi:[0,2,2,3,3], crit:[0,0,.15,.2,.25], ramp:[0,0,0,.5,.8], cluster:[0,0,0,0,5]}),
    PD('Präzision',    ['Beobachter','Feuerleitrechner','Lasermarkierung','Lenkgranate','Chirurgenschlag'],          {see:1, dmg:[1.2,1.45,1.8,2.3,3], mark:[0,.2,.25,.3,.4], exec:[0,0,.1,.12,.15], air:[0,0,0,1,1], buff:[0,0,0,0,.2]}),
    PD('Streumunition',['Schrapnell','Streumunition','Bomblets','Splitterhagel','Stahlgewitter'],                    {cluster:[3,5,7,9,12], shred:[0,1,1,1,1], slow:[0,0,.25,.3,.35], dur:[0,0,1.2,1.5,2], pois:[0,0,0,10,16], stun:[0,0,0,0,.15]}),
  ],
  radar: [
    PD('Aufklärung',    ['Suchradar','Aufklärung','Weitbereichsradar','Frühwarnradar','Allsichtradar'],              {supRange:[.1,.15,.2,.25,.3], range:[0,.5,.8,1.1,1.5], shred:[0,1,1,1,1], mark:[0,0,.15,.18,.2], supAp:[0,0,0,1,1], supBounty:[0,0,0,0,1]}),
    PD('Feuerleitung',  ['Zieldaten','Feuerleitung','Gefechtsstand','Führungszentrale','Hauptquartier'],             {buff:[.1,.15,.2,.25,.35], supRate:[0,.08,.1,.12,.18], supCrit:[0,0,.08,.1,.15], supAp:[0,0,0,1,1], heal:[0,0,0,0,1]}),
    PD('Zielmarkierung',['Zielerfassung','Zielmarkierung','Laserdesignator','Dauermarkierung','Vernichtungszone'],   {mark:[.15,.2,.25,.3,.4], aura:[0,1,1,1,1], slow:[0,.25,.3,.35,.4], shred:[0,0,1,1,1], supCrit:[0,0,0,.1,.15], supBounty:[0,0,0,0,2]}),
    PD('Frühwarnung',   ['Meldeposten','Frühwarnung','Lagezentrum','Nachschublinie','Kommandoposten'],               {income:[6,10,16,24,36], heal:[0,1,1,1,2], supRange:[0,0,.1,.12,.15], supBounty:[0,0,0,1,2], buff:[0,0,0,0,.15]}),
  ],
  miner: [
    PD('Sprengladung',['Grosse Ladung','Hauptladung','Panzermine','Springmine','Erdrutsch'],          {dmg:[1.6,2.4,3.6,5.4,8.5], splash:[.2,.4,.6,.9,1.2], stun:[0,.2,.25,.3,.4], big:[0,0,2,2.5,3], burn:[0,0,0,15,25], knock:[0,0,0,0,.5]}),
    PD('Verlegetempo',['Schnellverleger','Verlegetempo','Minenwerfer','Streuverleger','Minenteppich'], {rate:[.75,.6,.48,.38,.28], cap:[4,5,6,8,12], crit:[0,.15,.18,.22,.25], cluster:[0,0,3,4,5], mark:[0,0,0,.2,.25], exec:[0,0,0,0,.1]}),
    PD('Haftminen',   ['Klebemine','Haftminen','Lähmungsmine','Säuremine','Seuchenmine'],              {slow:[.3,.35,.4,.45,.5], dur:[1.5,2,2.5,3,4], mark:[0,.2,.25,.3,.35], pois:[0,0,10,16,26], shred:[0,0,0,1,1], exec:[0,0,0,0,.12]}),
    PD('Fernzünder',  ['Sensorzünder','Fernzünder','Luftmine','Lenkmine','Schwarmminen'],              {range:[.5,.8,1.1,1.4,1.8], crit:[0,.15,.18,.22,.25], air:[0,0,1,1,1], chain:[0,0,0,2,3], buff:[0,0,0,0,.15]}),
  ],
  bank: [
    PD('Tresor', ['Sparschwein','Tresor','Schatzkammer','Goldspeicher','Staatsschatz'], {income:[12,30,56,95,155]}),
    PD('Zinsen', ['Sparbuch','Zinsen','Anlagefonds','Börsenhändler','Goldesel'],        {interest:[.05,.06,.08,.10,.12], icap:[30,55,90,140,200]}),
    PD('Handel', ['Marktstand','Händler','Kontor','Handelshaus','Monopol'],             {range:[2.2,2.4,2.6,2.8,3.2], disc:[.05,.08,.11,.14,.18], sellUp:[0,.1,.15,.2,.3], supBounty:[0,0,1,2,3], bossGold:[0,0,0,0,150]}),
  ],
};
/* Fusionsnamen je Pfad-Kombination (Bitmaske: Pfad1=1, Pfad2=2, Pfad3=4, Pfad4=8) */
const FUSION = {
  flak:  {3:'Sturmflak',5:'Leitflak',9:'Splittersturm',6:'Präzisionsflak',10:'Sprengwolke',12:'Leitwolke',7:'Flakfestung',11:'Stahlgewitter',13:'Himmelsriegel',14:'Luftsperre',15:'Himmelsfestung'},
  pak:   {3:'Schnellfeuer-Pak',5:'Jagdkanone',9:'Sprengwucht',6:'Zielautomat',10:'Granatautomat',12:'Leitgranate',7:'Panzerjäger',11:'Stahlhammer',13:'Bunkerjäger',14:'Feuerleitstand',15:'Panzerfriedhof'},
  tesla: {3:'Blitzkette',5:'Dauerbogen',9:'Lähmschlag',6:'Stromnetz',10:'Störkette',12:'Dauerstörer',7:'Gewitterturm',11:'Blitzfalle',13:'Starkstromfeld',14:'Kraftwerk',15:'Sturmkern'},
  gun:   {3:'Sturmhaubitze',5:'Fernhaubitze',9:'Bunkerknacker',6:'Späherbatterie',10:'Granathagel',12:'Fernbombarde',7:'Feldherr',11:'Zerstörer',13:'Artilleriekönig',14:'Feuerwalze',15:'Juggernaut'},
  rapid: {3:'Stahlsäge',5:'Glutsturm',9:'Schwarmfeuer',6:'Glutbrecher',10:'Stahlhydra',12:'Feuerhydra',7:'Schmelzofen',11:'Kettenhydra',13:'Höllenschwarm',14:'Drachenbrut',15:'Armageddon'},
  mortar:{3:'Donnertrommel',5:'Bombenhagel',9:'Himmelshammer',6:'Splitterregen',10:'Flakbatterie',12:'Sternensplitter',7:'Erdspalter',11:'Sturmbringer',13:'Himmelsbrand',14:'Feuerwerk',15:'Ragnarök'},
  frost: {3:'Störblitz',5:'Funkwüste',9:'Schaltsperre',6:'Blitzfeld',10:'Stromkäfig',12:'Impulsfeld',7:'Störzentrale',11:'Netzbrecher',13:'Funkstille',14:'Gewitterfront',15:'Totalausfall'},
  mg:    {3:'Stahlhagel',5:'Leuchtfeuer',9:'Sperrgurt',6:'Jagdkommando',10:'Stahlriegel',12:'Lichtsperre',7:'Feuerkommando',11:'Eisenwand',13:'Wachturm',14:'Kreuzriegel',15:'Festung'},
  rocket:{3:'Donnersalve',5:'Jagdrakete',9:'Panzerfaust',6:'Lenksalve',10:'Panzerhagel',12:'Panzerjagd',7:'Raketenbatterie',11:'Stahlbrecher',13:'Zielvernichter',14:'Jagdbatterie',15:'Weltuntergang'},
  flame: {3:'Glutdruck',5:'Klebeglut',9:'Glutwand',6:'Napalmstrahl',10:'Feuerpresse',12:'Brandwand',7:'Schmelzstrahl',11:'Glutwalze',13:'Feuerhölle',14:'Flammensee',15:'Weltenbrand'},
  arty:  {3:'Donnerbatterie',5:'Präzisionshammer',9:'Eisenregen',6:'Zielbatterie',10:'Splitterbatterie',12:'Zielregen',7:'Feuerleitbatterie',11:'Bergbrecher',13:'Präzisionssturm',14:'Flächenfeuer',15:'Jüngstes Gericht'},
  radar: {3:'Leitradar',5:'Zielradar',9:'Lageradar',6:'Feuerleitstand',10:'Führungsposten',12:'Zielposten',7:'Gefechtszentrale',11:'Stabsquartier',13:'Aufklärungszentrale',14:'Leitzentrale',15:'Oberkommando'},
  miner: {3:'Schnellsprenger',5:'Klebesprenger',9:'Fernsprenger',6:'Haftverleger',10:'Fernverleger',12:'Haftzünder',7:'Sperrverband',11:'Minenkommando',13:'Sprengmeisterei',14:'Sperrkommando',15:'Minenhölle'},
  bank:  {3:'Zentralbank',5:'Handelsbank',6:'Börse',7:'Weltbank'},
  sniper:{3:'Kampfbüchse',5:'Bohrkanone',9:'Goldkaliber',6:'Nadellanze',10:'Goldregen',12:'Goldspiess',7:'Durchbrecher',11:'Scharfrichter',13:'Königsmacher',14:'Schatzlanze',15:'Letztes Wort'},
};
const TIER_COST = [.8,1.3,2,3.2,5], MAX_TIER = 5, SIDE_TIER = 2, ROMAN = ['','I','II','III','IV','V'], FUSE_MAX = 3;
/* Fusion wie ein Paragon: grosser Sprung, eigener Preis je Waffe [zweiter Turm, dritter Turm]. FUSE_MUL = Schaden gegenüber der Summe der Einzeltürme,
   der Grad (wie viel Gold in Nebenpfaden steckt) verschiebt das um ± FUSE_GRADE pro zusätzlichem Turm. */
const FUSE_MUL = [1,1.6,2.5], FUSE_GRADE = .1;
const FUSE_PRICE = { mg:[350,900], gun:[600,2500], frost:[600,1500], flame:[850,2100], miner:[850,2100], rapid:[900,3500], mortar:[1500,3500], rocket:[2500,5000], flak:[1300,3250], tesla:[1500,3750],
  sniper:[3000,6000], pak:[2000,5000], arty:[3500,7000], radar:[800,2000], bank:[1000,2500] };
const MODES = [['first','Vorderster'],['strong','Stärkster'],['weak','Schwächster']];
const DIFFS = {
  easy: { name:'Leicht', lives:30, gold:180, hp:.75,  goal:25 },
  mid:  { name:'Mittel', lives:20, gold:150, hp:1,    goal:35 },
  hard: { name:'Schwer', lives:15, gold:150, hp:1.15,  goal:50 },
  /* Extrem: pro Karte erst nach Gold auf Schwer offen. sp = Tempo der Gegner, early = Spezialgegner kommen so viele Wellen früher,
     sellW = Erlös beim Verkaufen während der Welle, bossHp = Leben des Endbosses, needs = nötige Medaille, extra = zählt nicht für das Freischalten von Karten,
     noHeal = Leben lassen sich nicht heilen, bounty = Faktor aufs Kopfgeld, dup = Aufpreis je weiterem Turm desselben Typs, boss5 = Zwischenboss alle 5 Wellen */
  extreme: { name:'Extrem', lives:5, gold:150, hp:1.4, goal:55, sp:1.1, early:2, sellW:.5, bossHp:1.4, needs:'hard', extra:true, noHeal:true, bounty:.85, dup:.08, boss5:true },
};
const HEROES = {            // Reihenfolge = Freischalt-Reihenfolge: zuerst die einfachen, dann die mit mehr taktischem Spielraum
  hunt:  { name:'Kopfgeldjäger',  cd:18, abil:'Kopfschuss',  passive:'Mehr Gold für jeden Abschuss.',             active:'Schwerer Schuss auf den stärksten Gegner.' },
  demo:  { name:'Sprengmeister',  cd:28, abil:'Minenfeld',   passive:'Greift selbst mit Flächenschaden an.',      active:'Legt Minen auf den Weg in seinem Umkreis.' },
  cmd:   { name:'Kommandant',     cd:26, abil:'Luftschlag',  passive:'Türme in seiner Nähe schiessen schneller.', active:'Luftschlag auf ein Feld deiner Wahl.' },
  ice:   { name:'Funker',         cd:36, abil:'Funkstörung', passive:'Gegner in seiner Nähe sind langsamer.',     active:'Legt alle Gegner auf dem Feld kurz lahm.' },
  smith: { name:'Waffenmeisterin',cd:34, abil:'Aufrüsten',   passive:'Türme in ihrer Nähe machen mehr Schaden.',  active:'Türme in ihrer Nähe machen kurz doppelten Schaden.' },
  scout: { name:'Späherin',       cd:30, abil:'Markieren',   passive:'Türme in ihrer Nähe sehen getarnte Gegner.',active:'Enttarnt und markiert alle Gegner: Sie nehmen 40 % mehr Schaden.' },
  eng:   { name:'Ingenieur',      cd:32, abil:'Übertakten',  passive:'Alles kostet 12 % weniger.',                active:'Türme in seiner Nähe feuern kurz doppelt so schnell.' },
  trade: { name:'Quartiermeister',cd:40, abil:'Nachschub',   passive:'Verkaufen gibt immer 100 % zurück.',        active:'Bringt sofort Gold. Je höher die Welle, desto mehr.' },
};
const HERO_KEYS = Object.keys(HEROES), HERO_AURA = 2.7, HERO_RANGE = 3;
const ENEMIES = {
  runner:  { name:'Jeep',           hp:30,   speed:1.5,  bounty:3,  lives:1,  from:1,  info:'Der Standardgegner.' },
  fast:    { name:'Motorrad',       hp:18,   speed:2.7,  bounty:3,  lives:1,  from:4,  info:'Schnell, aber zerbrechlich.' },
  tank:    { name:'Panzer',         hp:130,  speed:.85,  bounty:8,  lives:2,  from:3,  info:'Langsam und zäh.' },
  flyer:   { name:'Drohne',         hp:30,   speed:1.6,  bounty:5,  lives:1,  from:5,  air:true, info:'Fliegt direkt zum Ziel und ignoriert jeden Weg.' },
  breaker: { name:'Räumpanzer',     hp:240,  speed:.95,  bounty:14, lives:3,  from:6,  info:'Reisst im Labyrinth Mauern ein, wenn ihm das Umweg spart.' },
  splitter:{ name:'Transporter',    hp:95,   speed:1.1,  bounty:6,  lives:2,  from:7,  info:'Setzt beim Zerstören drei Trupps ab.' },
  mini:    { name:'Trupp',          hp:20,   speed:2.1,  bounty:1,  lives:1,  from:7,  info:'Kommt aus einem Transporter.' },
  healer:  { name:'Sanitäter',      hp:70,   speed:1.25, bounty:7,  lives:1,  from:8,  info:'Repariert andere Gegner in seiner Nähe, aber keine Sanitäter.' },
  ghost:   { name:'Tarnwagen',      hp:55,   speed:1.5,  bounty:7,  lives:1,  from:9,  camo:true, info:'Getarnt: Nur Türme mit Sicht zielen auf ihn. Flächenschaden trifft ihn trotzdem.' },
  shell:   { name:'Schützenpanzer', hp:150,  speed:1,    bounty:10, lives:2,  from:11, armor:true, info:'Gepanzert: Nur Flächenschaden, Feuer, Gift und panzerbrechende Türme wirken.' },
  yeti:    { name:'EKF-Wagen',      hp:110,  speed:1.35, bounty:8,  lives:2,  from:13, frostImm:true, info:'Abgeschirmt: Störsender können ihn weder bremsen noch lahmlegen.' },
  suv:     { name:'Geländewagen',   hp:44,   speed:1.45, bounty:4,  lives:1,  from:2,  info:'Etwas zäher als der Jeep.' },
  quad:    { name:'Quad',           hp:15,   speed:3.1,  bounty:2,  lives:1,  from:6,  info:'Sehr schnell und kommt im Pulk.' },
  truck:   { name:'Lastwagen',      hp:210,  speed:.8,   bounty:16, lives:2,  from:9,  info:'Viel Leben, langsam, bringt viel Gold.' },
  heli:    { name:'Helikopter',     hp:90,   speed:1.35, bounty:9,  lives:2,  from:12, air:true, info:'Fliegt wie die Drohne, hält aber deutlich mehr aus.' },
  fog:     { name:'Nebelwerfer',    hp:80,   speed:1.2,  bounty:9,  lives:1,  from:15, fog:1.7, info:'Hüllt Fahrzeuge in seiner Nähe in Nebel: Nur Türme mit Sicht zielen dann auf sie.' },
  half:    { name:'Halbkette',      hp:140,  speed:1,    bounty:9,  lives:2,  from:17, rage:1.2, info:'Wird schneller, je mehr Schaden sie hat.' },
  fuel:    { name:'Tankwagen',      hp:120,  speed:1.05, bounty:9,  lives:2,  from:19, boom:1.4, info:'Explodiert beim Zerstören und beschädigt Fahrzeuge daneben.' },
  shield:  { name:'Schildträger',   hp:110,  speed:1.1,  bounty:10, lives:2,  from:22, shield:1, info:'Ein Schild fängt Schaden ab, bis er aufgebraucht ist. Viele schnelle Treffer brechen ihn am besten.' },
  jam:     { name:'Störwagen',      hp:100,  speed:1.15, bounty:10, lives:1,  from:25, jam:2.2, info:'Türme in seiner Nähe feuern langsamer.' },
  arv:     { name:'Bergepanzer',    hp:220,  speed:.9,   bounty:14, lives:2,  from:28, revive:2.5, info:'Stellt einmal ein zerstörtes Fahrzeug in seiner Nähe wieder her.' },
  bomber:  { name:'Bomber',         hp:130,  speed:2.2,  bounty:12, lives:2,  from:31, air:true, armor:true, info:'Fliegt schnell und ist gepanzert.' },
  aa:      { name:'Flakpanzer',     hp:170,  speed:1,    bounty:12, lives:2,  from:22, aa:3.2, info:'Schiesst auf Flugzeuge und Hubschrauber in seiner Nähe. Getroffene müssen zur Reparatur zurück zur Basis.' },
  heavy:   { name:'Schwerer Kampfpanzer', hp:450, speed:.7, bounty:30, lives:4, from:35, armor:true, info:'Sehr zäh und gepanzert. Ein Zwischenboss.' },
  warlord: { name:'Sturmpanzer',    hp:1000, speed:.6,   bounty:120, lives:15, from:25, final:true, phases:[.5],      escort:['suv','suv','quad','quad','quad'], info:'Endboss auf «Leicht». Lässt sich nicht betäuben, lädt bei halbem Leben einen Schild auf und ruft Begleiter.' },
  fortress:{ name:'Belagerungspanzer', hp:850, speed:.55, bounty:200, lives:12, from:35, final:true, armor:true, phases:[.66,.33], escort:['half','half','shield','jam'], info:'Endboss auf «Mittel». Gepanzert, zwei Phasen mit Schild und Begleitern.' },
  cruiser: { name:'Landkreuzer',    hp:1300, speed:.45,  bounty:500, lives:99, from:50, final:true, armor:true, phases:[.66,.33], escort:['heavy','shield','shield','jam','arv'], emp:{r:2.7,every:6,dur:2}, info:'Der Endboss in Welle 50. Zwei schwere Geschütztürme, legt Türme in seiner Nähe mit Störimpulsen lahm. Kommt er durch, ist das Match verloren.' },
  boss:    { name:'Kommandopanzer', hp:800,  speed:.62,  bounty:60, lives:10, from:10, info:'Kommt alle zehn Wellen. Kostet zehn Leben.' },
};
/* Flugbahnen des Flugplatzes: was welcher Ausbau freischaltet */
const ROUTES = [['circle','Kreis'],['eight','Acht'],['line','Linie'],['big','Grosser Kreis']];
const ROUTE_NOTE = {air:{'0,2':'Flugbahn «Acht»','0,4':'verfolgt den vordersten Gegner','1,2':'Flugbahn «Linie» (Strecke selbst legen)','2,2':'Flugbahn «Grosser Kreis»','1,4':'zweites Flugzeug','2,4':'zweites Flugzeug','3,4':'zweites Flugzeug'}};
const BIGS = {aa:1,tank:1,breaker:1,boss:1,shell:1,truck:1,arv:1,heavy:1,warlord:1,fortress:1,cruiser:1};
const isBoss = e => e.type==='boss' || !!(e.def&&e.def.final);       // Kommandopanzer und die drei Endbosse
const FINAL_OF = {easy:'warlord',mid:'fortress',hard:'cruiser',extreme:'cruiser'};
const START_GOLD = 140, START_LIVES = 20, BREAK_COST = 7, BREAK_TIME = 1.2;
const COLS = 17, ROWS = 11, N = COLS*ROWS;
/* Karten. maze = freies Bauen, track = feste Strecke (way = Eckpunkte).
   rocks = feste Hindernisse, bonus = [Spalte, Zeile, 'dmg' | 'range'] */
const MAPS = [
  { id:'feld',    mode:'maze',  name:'Offenes Feld',  level:'leicht', spawns:[[0,5]], goal:[16,5], rocks:[[13,1]], bonus:[[8,5,'dmg'],[5,2,'range'],[11,8,'range']] },
  { id:'flasche', mode:'maze',  name:'Flaschenhals',  level:'leicht', spawns:[[0,5]], goal:[16,5], bonus:[[7,5,'dmg'],[9,5,'dmg'],[7,3,'range'],[9,7,'range']],
    rocks:[[8,0],[8,1],[8,2],[8,3],[8,4],[8,6],[8,7],[8,8],[8,9],[8,10]] },
  { id:'engpass', mode:'maze',  name:'Engpass',       level:'leicht', spawns:[[0,5]], goal:[16,5], bonus:[[8,5,'dmg'],[5,5,'range'],[11,1,'dmg']],
    rocks:[[5,0],[5,1],[5,2],[5,3],[5,7],[5,8],[5,9],[5,10],[11,3],[11,4],[11,5],[11,6],[11,7]] },
  { id:'felsen',  mode:'maze',  name:'Felsengarten',  level:'mittel', spawns:[[0,5]], goal:[16,5], bonus:[[8,4,'dmg'],[4,6,'range'],[13,4,'range']],
    rocks:[[3,2],[3,3],[4,8],[6,5],[7,5],[7,1],[9,8],[9,9],[10,3],[12,6],[12,5],[13,1],[14,9],[5,10],[2,6]] },
  { id:'insel',   mode:'maze',  name:'Insel',         level:'mittel', spawns:[[0,5]], goal:[16,5], bonus:[[8,2,'dmg'],[8,8,'dmg'],[4,5,'range'],[12,5,'range']],
    rocks:[[7,4],[8,4],[9,4],[7,5],[8,5],[9,5],[7,6],[8,6],[9,6],[3,1],[13,9],[13,1],[3,9]] },
  { id:'tore',    mode:'maze',  name:'Zwei Tore',     level:'schwer', spawns:[[0,1],[0,9]], goal:[16,5], bonus:[[7,5,'dmg'],[3,5,'range'],[13,5,'range']],
    rocks:[[4,5],[5,5],[8,2],[8,8],[11,4],[11,6],[12,5]] },
  { id:'kreuzung',mode:'maze',  name:'Kreuzung',      level:'schwer', spawns:[[0,5],[8,0]], goal:[16,5], bonus:[[8,5,'dmg'],[11,5,'range'],[5,5,'range']],
    rocks:[[4,2],[12,2],[4,8],[12,8],[8,7]] },
  { id:'lichtung',mode:'maze',  name:'Lichtung',      level:'leicht', spawns:[[0,5]], goal:[16,5], bonus:[[8,5,'dmg'],[8,3,'range'],[8,7,'range']],
    rocks:[[5,2],[6,2],[7,2],[9,2],[10,2],[11,2],[5,8],[6,8],[7,8],[9,8],[10,8],[11,8],[5,3],[5,4],[5,6],[5,7],[11,3],[11,4],[11,6],[11,7]], wet:[[5,2],[11,8]] },
  { id:'oase',    mode:'maze',  name:'Oase',          level:'mittel', spawns:[[0,5]], goal:[16,5], bonus:[[8,2,'dmg'],[8,8,'dmg'],[5,5,'range'],[11,5,'range']],
    rocks:[[7,4],[8,4],[9,4],[6,5],[7,5],[8,5],[9,5],[10,5],[7,6],[8,6],[9,6],[3,2],[13,8],[3,8],[13,2],[8,0],[8,10]], wet:[[7,4],[8,4],[9,4],[6,5],[7,5],[8,5],[9,5],[10,5],[7,6],[8,6],[9,6]] },
  { id:'truemmer',mode:'maze',  name:'Trümmerfeld',   level:'mittel', spawns:[[0,5]], goal:[16,5], bonus:[[6,6,'dmg'],[10,5,'dmg'],[8,3,'range']],
    rocks:[[2,3],[3,7],[5,1],[5,5],[6,9],[7,3],[8,6],[9,1],[10,8],[11,4],[12,6],[13,2],[14,8],[4,9],[14,5]], wet:[[6,9],[13,2]] },
  { id:'fronten', mode:'maze',  name:'Drei Fronten',  level:'schwer', spawns:[[8,0],[0,5],[8,10]], goal:[16,5], bonus:[[10,5,'dmg'],[14,3,'range'],[14,7,'range']],
    rocks:[[4,3],[4,7],[8,5],[11,2],[11,8],[12,5],[13,5]], wet:[[4,3],[11,8]] },
  { id:'spirale', mode:'track', name:'Spirale',       level:'leicht', ways:[[[0,1],[15,1],[15,9],[2,9],[2,3],[12,3],[12,7],[5,7],[5,5],[9,5]]], bonus:[[7,2,'range'],[13,5,'dmg'],[4,5,'range'],[7,6,'dmg']], rocks:[[0,10],[16,0],[14,5]] },
  { id:'schlange',mode:'track', name:'Schlange',      level:'leicht', ways:[[[0,1],[13,1],[13,5],[3,5],[3,9],[16,9]]], bonus:[[12,3,'dmg'],[4,7,'dmg'],[8,3,'range'],[8,7,'range']], rocks:[[15,3],[1,7],[16,6]] },
  { id:'zickzack',mode:'track', name:'Zickzack',      level:'mittel', ways:[[[0,5],[3,5],[3,1],[7,1],[7,9],[11,9],[11,2],[14,2],[14,7],[16,7]]], bonus:[[5,3,'dmg'],[9,6,'dmg'],[12,5,'range'],[5,7,'range']], rocks:[[1,1],[9,1],[15,10]] },
  { id:'hufeisen',mode:'track', name:'Hufeisen',      level:'mittel', ways:[[[0,2],[14,2],[14,8],[0,8]]], bonus:[[7,5,'dmg'],[13,5,'range'],[3,5,'range'],[10,4,'dmg']], rocks:[[6,5],[9,6],[16,5]] },
  { id:'kueste',  mode:'track', name:'Küstenstrasse', level:'leicht', ways:[[[0,2],[5,2],[5,6],[10,6],[10,2],[14,2],[14,8],[16,8]]], bonus:[[4,4,'dmg'],[11,4,'dmg'],[7,7,'range'],[13,7,'range']],
    rocks:[[7,3],[8,3],[12,5],[1,8],[2,8],[3,8],[1,9],[2,9],[7,9],[8,9],[9,9],[8,8],[12,9]] },
  { id:'serpentine',mode:'track',name:'Serpentine',   level:'mittel', ways:[[[0,9],[14,9],[14,6],[2,6],[2,3],[14,3],[14,1],[16,1]]], bonus:[[8,7,'dmg'],[8,4,'dmg'],[13,8,'range'],[3,5,'range']], rocks:[[5,8],[5,4],[11,5],[16,7],[0,1]] },
  { id:'schlaufe',mode:'track', name:'Schlaufe',      level:'mittel', ways:[[[0,5],[2,5],[2,1],[14,1],[14,9],[2,9],[2,7],[0,7]]], bonus:[[1,6,'dmg'],[3,6,'dmg'],[8,3,'range'],[8,7,'range']], rocks:[[8,5],[9,5],[5,3],[11,7],[16,3]], wet:[[8,5],[9,5],[16,3]] },
  { id:'gabel',   mode:'track', name:'Gabelung',      level:'schwer', ways:[[[0,1],[8,1],[8,5],[16,5]],[[0,9],[8,9],[8,5]]], bonus:[[7,3,'dmg'],[7,7,'dmg'],[10,4,'range'],[10,6,'range']], rocks:[[3,5],[13,2],[13,8]] },
  { id:'doppel',  mode:'track', name:'Doppelspur',    level:'schwer', ways:[[[0,2],[13,2],[13,5],[16,5]],[[0,8],[13,8],[13,5]]], bonus:[[6,5,'dmg'],[12,5,'dmg'],[9,3,'range'],[9,7,'range']], rocks:[[3,5],[15,2],[15,8]] },
  { id:'zange',   mode:'track', name:'Zange',         level:'schwer', ways:[[[0,2],[5,2],[5,8],[8,8],[8,5]],[[16,8],[11,8],[11,2],[8,2],[8,5]]], bonus:[[7,5,'dmg'],[9,5,'dmg'],[6,5,'range'],[10,5,'range']], rocks:[[2,5],[14,5],[8,0],[8,10],[3,9],[13,1]] },
  { id:'tempel',  mode:'track', name:'Tempelpfad',    level:'schwer', alt:true, ways:[[[0,5],[4,5],[4,3],[10,3],[10,5],[16,5]],[[7,0],[7,1],[13,1],[13,5],[16,5]],[[4,10],[4,8],[10,8],[10,5],[16,5]]], bonus:[[11,4,'dmg'],[9,6,'dmg'],[14,4,'range'],[5,6,'range']],
    rocks:[[2,2],[7,6],[1,8],[15,8],[12,9]], wet:[[7,6],[15,8]] },                                                   // alt: jede Welle kommt reihum aus einem anderen Eingang
];

const ADDK = ['range','splash','slow','dur','income'];
const SKEYS = ['burn','pois','multi','cluster','air','stun','pierce','bounty','knock','big','crit','chain','mark','buff','see','ap','shred','exec','ramp','aura','interest','icap','supRange','supRate','supCrit','supAp','heal','supBounty','cap','wide','airOnly','shieldX','disc','sellUp','bossGold'];
/* Werte eines Turms aus seinen Pfadstufen lv = [a,b,c,d] */
function lvStats(type,lv){
  const b = TOWERS[type], s = {dmg:b.dmg||0,range:b.range||0,rate:b.rate||1,splash:b.splash||0,slow:b.slow||0,dur:b.slowDur||0,income:b.income||0};
  for(const k of SKEYS) s[k] = +(b[k]||0); s.multi = 1;
  lv.forEach((t,p)=>{ if(!t || !PATHS[type] || !PATHS[type][p]) return; const m = PATHS[type][p].tiers[t-1];
    for(const k in m){ const v=m[k]; if(k==='dmg'||k==='rate') s[k]*=v; else if(ADDK.includes(k)) s[k]+=v; else s[k]=Math.max(s[k],v); } });
  return s;
}
/* Fusion: alle Effekte der Türme zusammen, Schaden = Summe der Einzelleistungen + Bonus pro zusätzlichem Turm */
function fuseStats(type,members){
  const ms = members.map(m=>lvStats(type,m.lv));
  if(ms.length===1) return ms[0];
  const s = Object.assign({},ms[0]); let dps = 0;
  for(const m of ms){ dps+=m.dmg/m.rate; for(const k of ['range','splash','slow','dur',...SKEYS]) s[k]=Math.max(s[k],m[k]); s.rate=Math.min(s.rate,m.rate); }
  const g = fuseGrade(type,members), mul = FUSE_MUL[ms.length-1]+(g-.5)*2*FUSE_GRADE*(ms.length-1);
  s.income = Math.round(ms.reduce((a,m)=>a+m.income,0)*mul);
  if(TOWERS[type].support){ const k=1+(mul-1)/2; for(const q of ['buff','supRange','supRate','supCrit']) s[q]*=k; }      // Radar: halber Bonus auf die Unterstützung
  s.dmg = dps*s.rate*mul; s.fuseMul = mul; s.grade = g; return s;
}
/* Grad einer Fusion, 0 bis 1: wie viel über das Nötige hinaus (Nebenpfade) in den Türmen steckt */
function fuseGrade(type,members){
  if(members.some(m=>m.spent===undefined)) return .5;
  const raw = t => Math.round((TOWERS[type].cost*.85+12)*TIER_COST[t-1]/5)*5, n = members.length;
  const min = n*(TOWERS[type].cost+[1,2,3,4,5].reduce((a,t)=>a+raw(t),0)), extra = n*(PATHS[type].length-1)*(raw(1)+raw(2));
  return Math.max(0,Math.min(1,(members.reduce((a,m)=>a+m.spent,0)-min)/extra));
}
const f1 = x => String(Math.round(x*10)/10), pct = x => Math.round(x*100);
const FX_TXT = {
  ap:()=>'durchschlägt Panzerung', see:()=>'sieht getarnte Gegner', air:()=>'trifft Flieger', shred:()=>'reisst Panzerung und Tarnung ab', aura:()=>'Störfeld bremst alles im Umkreis', supAp:()=>'Türme im Umkreis durchschlagen Panzerung', wide:()=>'breiterer Flammenkegel',
  knock:()=>'Rückstoss (nicht bei grossen Gegnern)', splash:b=>`Flächenschaden (Radius ${f1(b)})`, slow:b=>`bremst um ${pct(b)} %`,
  big:b=>`${f1(b)}× Schaden gegen grosse Gegner`, crit:b=>`${pct(b)} % Chance auf dreifachen Schaden`, chain:b=>`Kettenblitz auf ${b} weitere Gegner`,
  pois:b=>`Gift ${b} Schaden/s`, burn:b=>`Brand ${b} Schaden/s`, mark:b=>`markiert Gegner: +${pct(b)} % Schaden von allen`, buff:b=>`Nachbartürme +${pct(b)} % Schaden`,
  exec:b=>`erledigt Gegner unter ${pct(b)} % Leben`, ramp:b=>`Dauerfeuer bis +${pct(b)} % Schaden`, stun:b=>`betäubt mit ${pct(b)} % Chance`,
  multi:b=>`${b} Ziele gleichzeitig`, cluster:b=>`${b} Streubomben`, pierce:b=>`durchschlägt ${b} weitere Gegner`, bounty:b=>`+${b} Gold pro Abschuss`,
  income:b=>`${b} Gold pro Welle (laufend)`, supRange:b=>`Türme im Umkreis +${pct(b)} % Reichweite`, supRate:b=>`Türme im Umkreis feuern ${pct(b)} % schneller`,
  supCrit:b=>`Türme im Umkreis: ${pct(b)} % kritische Treffer`, heal:b=>`repariert die Basis: +${b} Leben pro Welle`, supBounty:b=>`+${b} Gold pro Abschuss im Umkreis`, cap:b=>`bis zu ${b} Minen gleichzeitig`, interest:b=>`${pct(b)} % Zinsen pro Welle`, icap:b=>`Zins höchstens ${b} Gold`,
  disc:b=>`Ausbauten im Umkreis ${pct(b)} % billiger`, sellUp:b=>`Verkauf im Umkreis während der Welle +${pct(b)} % Erlös`, bossGold:b=>`${b} Gold Prämie pro besiegtem Boss`,
};
const FLAGS = ['ap','see','air','shred','aura','knock','supAp','wide'];
/* Beschreibt, was eine Stufe bringt: neue Fähigkeiten zuerst, dann bessere Werte */
function upgradeText(type,lv,p,tier){
  const l0=lv.slice(), l1=lv.slice(); l0[p]=tier-1; l1[p]=tier;
  const a=lvStats(type,l0), b=lvStats(type,l1), neu=[], up=[];
  if(b.dmg!==a.dmg) up.push(`Schaden ${f1(a.dmg)} → ${f1(b.dmg)}`);
  if(b.rate!==a.rate) up.push(`Feuerrate ${f1(1/a.rate)} → ${f1(1/b.rate)}/s`);
  if(b.range!==a.range) up.push(`Reichweite ${f1(a.range)} → ${f1(b.range)}`);
  for(const k in FX_TXT){ const was = k==='multi' ? a[k]>1 : !!a[k];
    if(b[k]===a[k]) continue;
    if(!was) neu.push(FX_TXT[k](b[k])); else if(!FLAGS.includes(k)) up.push(FX_TXT[k](b[k])); }
  { const nt=(ROUTE_NOTE[type]||{})[p+','+tier]; if(nt) neu.push(nt); }
  return (neu.length?'Neu: '+neu.join(', ')+(up.length?' · ':''):'')+up.join(' · ');
}
