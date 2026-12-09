"""Koop-Test mit drei Fenstern im selben Browser (Testverbindung über BroadcastChannel statt Internet):
Lobby, Start, Bauen, Welle, Absturz des Erstellers, Übernahme durch einen Mitspieler, Rückkehr, absichtliches Verlassen.
Aufruf:  python3 tests/coop.py
"""
import asyncio, sys
from common import Game, check
INFO = "({host:TD.NET.host,client:TD.NET.client,pid:TD.NET.pid,lost:TD.NET.lost,wave:TD.state.wave,towers:TD.towers.map(t=>t.type+'@'+t.owner).join(),names:TD.players.map(p=>p.name).join(),en:TD.enemies.length})"

async def main():
    async with Game() as g:
        ctx = await g.context(width=1000, height=640, storage={'td_bc': '1'})
        A = await g.page(ctx, 'A'); B = await g.page(ctx, 'B'); C = await g.page(ctx, 'C')
        await A.click('#mMP'); await A.fill('#mpName', 'Edo'); await A.click('#mpHost'); await A.wait_for_timeout(400); code = await A.evaluate('TD.NET.code')
        check(len(code) == 6 and code.isdigit(), 'sechsstelliger Code: ' + code)
        for pg, n in ((B, 'Ben'), (C, 'Cara')):
            await pg.click('#mMP'); await pg.fill('#mpName', n); await pg.fill('#mpCode', code); await pg.click('#mpJoin'); await pg.wait_for_timeout(400)
        check(await A.evaluate('TD.players.length') == 3, 'drei Spieler in der Lobby')
        await A.click('[data-lmode="track"]'); await A.wait_for_timeout(300); await A.click('[data-lmap="schlange"]'); await A.wait_for_timeout(300); await A.click('#lbStart'); await A.wait_for_timeout(1600)
        await A.evaluate("TD.place(2,3);TD.setBuild('gun');TD.place(4,2);TD.setBuild(null)")
        await B.evaluate("TD.place(5,3);TD.setBuild('mg');TD.place(8,2);TD.place(9,2);TD.setBuild(null)")
        await C.evaluate("TD.place(7,3);TD.setBuild('gun');TD.place(11,2);TD.setBuild(null)")
        try: await B.wait_for_function("TD.towers.length===4", timeout=15000)
        except Exception: pass
        b = await B.evaluate(INFO); check(b['towers'] == 'gun@0,mg@1,mg@1,gun@2', 'alle sehen dieselben Türme mit Besitzer')
        await B.evaluate("TD.sell(TD.towers.find(t=>t.owner===0))"); await A.wait_for_timeout(500)
        check(await A.evaluate('TD.towers.length') == 4, 'fremden Turm verkaufen wird abgelehnt')
        await B.evaluate('TD.startWave()')
        try: await C.wait_for_function('TD.state.wave===1', timeout=15000)
        except Exception: pass
        await A.wait_for_timeout(1500)
        check((await C.evaluate(INFO))['wave'] == 1, 'Mitspieler startet die Welle')
        check(await B.evaluate('TD.NET.rtt') >= 0, 'Verzögerung wird gemessen')

        print('Ersteller stürzt ab:')
        await A.close()
        await B.wait_for_function('TD.NET.host', timeout=40000); b = await B.evaluate(INFO)
        check(b['host'] and b['pid'] == 0 and b['towers'] == 'gun@1,mg@0,mg@0,gun@2', 'Ben führt den Raum, Türme und Besitzer stimmen')
        check(b['wave'] == 0 and b['en'] == 0, 'die laufende Welle wird wiederholt')
        await C.wait_for_function('!TD.NET.lost && TD.NET.client && TD.towers.length===4 && TD.NET.rtt>=0', timeout=40000)
        check(True, 'Cara ist wieder verbunden')
        await B.evaluate('TD.startWave()')
        try: await C.wait_for_function('TD.enemies.length>0', timeout=15000)
        except Exception: pass
        check((await C.evaluate(INFO))['en'] > 0, 'neue Welle kommt bei Cara an')
        await C.evaluate("TD.setBuild('mg');TD.place(12,2);TD.setBuild(null)"); await C.wait_for_timeout(700)
        check(await B.evaluate('TD.towers.length') == 5, 'Cara baut beim neuen Ersteller')

        print('Alter Ersteller kommt zurück, neuer verlässt das Match:')
        A2 = await g.page(ctx, 'A2'); await A2.click('#mMP'); await A2.fill('#mpName', 'Edo'); await A2.fill('#mpCode', code); await A2.click('#mpJoin'); await A2.wait_for_timeout(1500)
        a = await A2.evaluate(INFO); check(a['client'] and a['towers'].count('@') == 5, 'Edo ist als Mitspieler wieder drin')
        await B.evaluate('TD.showMenu()')
        await A2.wait_for_function('TD.NET.host', timeout=40000); check(True, 'Edo übernimmt nach der Übergabe')
        await C.wait_for_function('!TD.NET.lost && TD.NET.client && TD.NET.rtt>=0', timeout=40000)
        try: await C.wait_for_function('TD.towers.length===5', timeout=15000)
        except Exception: pass
        if True: check((await C.evaluate(INFO))['towers'].count('@') == 5, 'Cara spielt bei Edo weiter')
        check(not g.errors, 'keine Skriptfehler' + (': ' + g.errors[0][:300] if g.errors else ''))
    print('FEHLGESCHLAGEN: %d' % check.failed if check.failed else 'Alles in Ordnung.'); sys.exit(1 if check.failed else 0)
asyncio.run(main())
