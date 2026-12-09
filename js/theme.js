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
  },
  enemies: {
    runner:  { color: 0xa54c38, accent: 0x6e3226, size: .22 },
    fast:    { color: 0xd1a82c, accent: 0x7a5f14, size: .2 },
    tank:    { color: 0x7a4a36, accent: 0x55301f, size: .28 },
    flyer:   { color: 0x8573c2, accent: 0x4d4285, size: .24 },
    breaker: { color: 0xc46a1c, accent: 0x7d4010, size: .32 },
    healer:  { color: 0xecebe2, accent: 0xe53935, size: .24 },
    splitter:{ color: 0xa8527f, accent: 0x6b2f50, size: .26 },
    mini:    { color: 0xa8527f, accent: 0x6b2f50, size: .15 },
    ghost:   { color: 0xbfcbe0, accent: 0x8b93c9, size: .26 },
    shell:   { color: 0x5d6e4a, accent: 0x39452c, size: .28 },
    yeti:    { color: 0x7a8794, accent: 0x49525c, size: .26 },
    boss:    { color: 0x951f2e, accent: 0xff3b3b, size: .42 },
  },
  heroes: { cmd: 0x4f7dff, eng: 0xffb02e, ice: 0x7fe3ff, hunt: 0xb5894f, smith: 0xff7043, scout: 0x7ddc5a, demo: 0xd0483a, trade: 0xc9a227 },
};
