/* =====================================================================
   THEME – hier wird der komplette Look definiert.
   Für einen anderen Style (Sci-Fi, Fantasy, Militär …) nur diesen Block
   und die Funktionen in BUILD unten austauschen. Spiel-Logik bleibt gleich.
   Später können die BUILD-Funktionen auch GLTF-Modelle (z.B. Quaternius)
   laden statt Grundformen zu bauen.
   ===================================================================== */
const THEME = {
  name: 'Militär',
  background: 0x141810,
  board: 0x2b3024, frame: 0x5a5e52,
  tileA: 0x56633d, tileB: 0x5e6c44,
  road: 0x8c7a55, rock: 0x7c7f78,
  ground: 0x2a3120, tree: 0x2f4a2a, trunk: 0x4a3b28, sand: 0xa89a6a, crate: 0x6b5a3a,
  bonusDmg: 0x80493c, bonusRange: 0x3d6f5a,
  spawn: 0xe5533d, goal: 0x4da3ff,
  spawnLabel: 'FEIND', goalLabel: 'BASIS',
  pathArrow: 0xf2d98a,
  select: 0xffc94d, warn: 0xff3b3b,
  ok: 0x7ddc5a, bad: 0xff5a4a,
  steel: 0xc9cdc6, gold: 0xffd24d,
  pathColors: [0xff5a4a, 0xffc23d, 0x6fdc6a, 0x6fb6ff],   // Farbe je Upgradepfad 1–4
  hemiSky: 0xfff3da, hemiGround: 0x2c3323, sun: 0xfff0d0,
  towers: {
    wall:   { color: 0x9a9c92, accent: 0xe0b030 },
    gun:    { color: 0x6f8046, accent: 0x2e3426, shot: 0xffe9a8 },
    rapid:  { color: 0xb89c5e, accent: 0x3b3324, shot: 0xffd28a },
    mortar: { color: 0x7b858c, accent: 0x2d3338, shot: 0x2b2b2b },
    frost:  { color: 0x5aa9ff, accent: 0x25303f, shot: 0xbfe0ff },
    sniper: { color: 0x9a4f42, accent: 0x33221f, shot: 0xffb3a0 },
    bank:   { color: 0x3f8f6a, accent: 0x24382e, shot: 0xffd24d },
    mg:     { color: 0x8f9654, accent: 0x2e3426, shot: 0xfff0b0 },
    rocket: { color: 0x4f6a4a, accent: 0x262e24, shot: 0xd9d9d0 },
    flame:  { color: 0xb5562e, accent: 0x3a2a22, shot: 0xff8a2e },
    arty:   { color: 0x5c6539, accent: 0x282c1e, shot: 0x2b2b2b },
    radar:  { color: 0x8292a3, accent: 0x2c333b, shot: 0x9fd8ff },
    miner:  { color: 0xa88e3c, accent: 0x33301f, shot: 0x2b2b2b },
    flak:   { color: 0x5f6b4a, accent: 0x2a3024, shot: 0xffe9a8 },
    pak:    { color: 0x6c6a4c, accent: 0x2c2c22, shot: 0xffd28a },
    tesla:  { color: 0x4a6a86, accent: 0x26323f, shot: 0xbfe8ff },
    air:    { color: 0x6b7a5c, accent: 0x39422f, shot: 0xffe9a0 },
    heli:   { color: 0x55644a, accent: 0x2c3526, shot: 0xffe9a0 },
    boat:   { color: 0x6d7a84, accent: 0x2f3a44, shot: 0xffd28a },
    sub:    { color: 0x5a6872, accent: 0x2c363e, shot: 0xbfe6ff },
    wire:   { color: 0x8a8f88, accent: 0x5a4630, shot: 0x2b2b2b },
  },
  enemies: {            // gedeckte Farben, aber jede Rolle mit eigenem Ton; accent = Erkennungsfarbe
    runner:  { color: 0x6e6a44, accent: 0x45432c, size: .22 },      // Jeep: oliv
    suv:     { color: 0x5c5138, accent: 0x3a3324, size: .24 },      // Geländewagen: dunkles Erdbraun
    fast:    { color: 0x8a7a48, accent: 0x4f4628, size: .2 },       // Motorrad: khaki
    quad:    { color: 0xa8904e, accent: 0x5e4f26, size: .17 },      // Quad: sandgelb
    tank:    { color: 0x56633c, accent: 0x364026, size: .28 },      // Panzer: panzergrün
    flyer:   { color: 0x5a6470, accent: 0x343b44, size: .24 },      // Drohne: luftgrau
    breaker: { color: 0xb08a2e, accent: 0x5e4a18, size: .32 },      // Räumpanzer: baustellengelb
    splitter:{ color: 0x6a6f5e, accent: 0x40443a, size: .26 },      // Transporter: feldgrau
    mini:    { color: 0x8a7a48, accent: 0x4f4628, size: .15 },
    healer:  { color: 0xe6e3d6, accent: 0xd0342c, size: .24 },      // Sanitäter: weiss mit rotem Kreuz
    ghost:   { color: 0x3f4a3e, accent: 0x6f7f62, size: .26 },      // Tarnwagen: dunkel unter Tarnnetz
    truck:   { color: 0x5f5a3e, accent: 0x8f8460, size: .3 },       // Lastwagen: oliv mit Sandplane
    shell:   { color: 0x71766f, accent: 0x484c46, size: .28 },      // Schützenpanzer: stahlgrau
    heli:    { color: 0x4c5646, accent: 0x2e352a, size: .3 },       // Helikopter: dunkeloliv
    yeti:    { color: 0x4a5f70, accent: 0x5fb8ff, size: .26 },      // EKF-Wagen: blaugrau mit Isolatoren
    fog:     { color: 0x868b8c, accent: 0x505557, size: .26 },      // Nebelwerfer: nebelgrau
    half:    { color: 0x6e5a36, accent: 0x40341e, size: .28 },      // Halbkette: braunoliv
    fuel:    { color: 0x8a3a2c, accent: 0xb4b7b0, size: .28 },      // Tankwagen: rotes Führerhaus, blanker Tank
    shield:  { color: 0x55656a, accent: 0x7fe0f0, size: .27 },      // Schildträger: grau mit leuchtendem Emitter
    jam:     { color: 0x4f4a5e, accent: 0x9a86d8, size: .26 },      // Störwagen: dunkelviolett-grau
    arv:     { color: 0x8a7a3a, accent: 0x4f4622, size: .32 },      // Bergepanzer: pionier-ocker
    bomber:  { color: 0x5a6470, accent: 0x343b44, size: .32 },      // Bomber: luftgrau
    heavy:   { color: 0x3f4338, accent: 0x8a2a24, size: .38 },      // Schwerer Kampfpanzer: fast schwarz, rote Markierung
    boss:    { color: 0x4a4f48, accent: 0xb02a2a, size: .42 },
    aa:      { color: 0x55604a, accent: 0xb8862a, size: .36 },      // Flakpanzer: Oliv mit Messing
    warlord: { color: 0x5a4a30, accent: 0xb8862a, size: .46 },      // Sturmpanzer: dunkles Braun, Messing
    fortress:{ color: 0x474b52, accent: 0x9a2f28, size: .5 },       // Belagerungspanzer: Stahlgrau, Rot
    cruiser: { color: 0x2e3230, accent: 0xc02a24, size: .6 },       // Landkreuzer: fast schwarz, Signalrot      // Kommandopanzer: dunkler Stahl, roter Kommandostreifen
  },
  heroes: { cmd: 0x4f7dff, eng: 0xffb02e, ice: 0x7fe3ff, hunt: 0xb5894f, smith: 0xff7043, scout: 0x7ddc5a, demo: 0xd0483a, trade: 0xc9a227 },
};
