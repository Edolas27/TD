"""Balancing mit dem Bot (tests/bot.js): spielt Matches im Zeitraffer, ohne zu rendern.

  python3 tests/balance.py matches [karte,karte…]   gemischte Standard-Strategie auf Leicht, Mittel, Schwer: erreichte Welle
  python3 tests/balance.py artefakte [karte,…]      dieselben Matches ohne Ausrüstung und mit vollem experimentellem Set: wie viel machen Artefakte aus?
  python3 tests/balance.py waffen [gold]            Schaden jeder Waffe und jedes Pfads bei gleichem Gold: Gegnerstrom / Boss (in Tausend)
"""
import asyncio, sys
from common import Game, ROOT
ATT = ['mg', 'gun', 'rapid', 'flame', 'mortar', 'frost', 'rocket', 'sniper', 'arty', 'miner']
def P(per, mx, frm=0): return dict(per=per, max=mx, **({'from': frm} if frm else {}))
MIX = [dict(type='gun', path=0, side=2, share=.25, **P(6, 5)), dict(type='mg', path=0, side=1, share=.1, **P(6, 5)), dict(type='mortar', path=0, side=3, share=.2, **P(8, 5, 3)),
       dict(type='frost', path=0, side=1, share=.08, **P(10, 2, 5)), dict(type='sniper', path=0, side=2, share=.2, **P(10, 5, 7)), dict(type='rocket', path=0, side=1, share=.17, **P(10, 5, 9))]

async def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'matches'
    async with Game() as g:
        pg = await g.page(width=640, height=360, prefs={'detail': 'low', 'dmgNum': False, 'shake': False, 'tut': 1})
        await pg.add_script_tag(path=str(ROOT/'tests/bot.js'))
        if mode == 'artefakte':
            maps = (sys.argv[2] if len(sys.argv) > 2 else 'schlange,hufeisen,feld').split(',')
            print('Karte      Schwierigk.  ohne   Sturmtrupp  Versorger   (erreichte Welle, volles experimentelles Set)')
            for mp in maps:
                for d in ('easy', 'mid', 'hard'):
                    row = []
                    for st in (None, 'stu', 'ver'):
                        await pg.evaluate("s=>{ prog.inv.length=0; prog.eq={}; if(s) for(let i=0;i<3;i++) equip('cmd',addArt(s+i,4).u); }", st)
                        row.append((await pg.evaluate('o=>BOT.run(o)', {'map': mp, 'diff': d, 'cap': 60, 'plan': MIX}))['wave'])
                    print(f'{mp:10s} {d:10s}' + ''.join(f'{w:8d}' for w in row), flush=True)
        elif mode == 'matches':
            maps = (sys.argv[2] if len(sys.argv) > 2 else 'schlange,hufeisen,zickzack,spirale,gabel,feld').split(',')
            print('Karte      Leicht  Mittel  Schwer   (erreichte Welle, Obergrenze 60)')
            for mp in maps:
                row = [(await pg.evaluate('o=>BOT.run(o)', {'map': mp, 'diff': d, 'cap': 60, 'plan': MIX}))['wave'] for d in ('easy', 'mid', 'hard')]
                print(f'{mp:10s}' + ''.join(f'{w:7d} ' for w in row), flush=True)
        else:
            gold = int(sys.argv[2]) if len(sys.argv) > 2 else 2500
            print(f'Gold {gold}: Schaden in Tausend, Gegnerstrom/Boss, Pfad 1 bis 4')
            for t in ATT:
                row = []
                for path in range(4):
                    a = await pg.evaluate('o=>BOT.dmg(o)', {'type': t, 'path': path, 'gold': gold}); b = await pg.evaluate('o=>BOT.dmg(o)', {'type': t, 'path': path, 'gold': gold, 'kind': 'boss'})
                    row.append(f"{a['d']/1000:6.0f}/{b['d']/1000:<5.0f}")
                print(f'{t:7s}', ' '.join(row), flush=True)
        if g.errors: print('Skriptfehler:', g.errors[:3])
asyncio.run(main())
