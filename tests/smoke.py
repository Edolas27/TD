"""Schnelltest: startet das Spiel, baut, lässt Wellen laufen, öffnet alle Menüs, prüft Handy-Layout und die geführte Runde.
Aufruf:  python3 tests/smoke.py [index.html | dist/tower-defense.html]
"""
import asyncio, sys
from common import Game, check
FILE = sys.argv[1] if len(sys.argv) > 1 else 'index.html'

async def main():
    async with Game() as g:
        print('Einzelspiel, Desktop:', FILE)
        pg = await g.page(file=FILE, prefs={'detail': 'high', 'mode': 'maze', 'map': 'feld', 'hero': 'cmd', 'diff': 'mid', 'tut': 1})
        check(await pg.evaluate("document.getElementById('mPlay')!==null"), 'Startmenü ist offen')
        bad = await pg.evaluate("""(()=>{const out=[];for(const k in TD.PATHS){for(const p of TD.PATHS[k]){ if(p.names.length!==5) out.push(k+':'+p.name); }} return out})()""")
        check(not bad, 'jeder Pfad hat fünf benannte Stufen')
        n = await pg.evaluate("""(()=>{let n=0;for(const k in TD.PATHS) for(let p=0;p<TD.PATHS[k].length;p++) for(let t=1;t<=5;t++){ const lv=[0,0,0,0]; lv[p]=t; TD.BUILD.tower(k,lv); n++; } return n})()""")
        check(n >= 200, f'{n} Turm-Modelle lassen sich bauen')
        await pg.click('#mLex'); check(await pg.evaluate("document.querySelectorAll('#card .lt, #card .lrow').length>5"), 'Lexikon zeigt Einträge'); await pg.click('#lBack')
        await pg.click('#mPlay'); await pg.wait_for_timeout(300)
        await pg.evaluate("""(()=>{TD.place(3,4);TD.state.gold=9000;const B=(k,c,r)=>{ if(TD.state.build!==k) TD.setBuild(k); TD.place(c,r); };
          B('gun',5,4);B('gun',5,3);B('mortar',6,6);B('arty',12,8);B('flame',4,6);B('mg',7,4);B('sniper',9,3);B('rocket',9,7);B('frost',7,6);B('rapid',10,4);B('radar',8,4);B('miner',11,6);B('bank',14,9);
          if(TD.state.build) TD.setBuild(null); for(const t of TD.towers){ TD.upgrade(t,0);TD.upgrade(t,0);TD.upgrade(t,1); }})()""")
        check(await pg.evaluate("TD.towers.length") == 13, 'alle 13 Turmarten gebaut und ausgebaut')
        check(await pg.evaluate("(()=>{const a=TD.towers[0],b=TD.towers[1]; return TD.canFuse(a,b)!==undefined})()"), 'Fusion lässt sich prüfen')
        await pg.evaluate("TD.select(TD.towers[2])"); await pg.wait_for_timeout(200)
        check(await pg.evaluate("document.querySelectorAll('#panel .prow').length") == 4, 'Turmfenster zeigt vier Pfade')
        await pg.keyboard.press('Escape')
        for w in (4, 9, 14, 19):
            await pg.evaluate(f"TD.state.wave={w};TD.startWave();TD.state.speed=3")
            await pg.wait_for_timeout(3500)
        check(await pg.evaluate("TD.state.wave") == 20 and not g.errors, 'Wellen 5, 10, 15 und 20 laufen ohne Fehler')
        await pg.mouse.move(600, 300); await pg.mouse.wheel(0, -500); await pg.wait_for_timeout(200)
        check(await pg.evaluate("TD.view.zoom>1.3"), 'Mausrad zoomt')
        await pg.click('#bMenu'); check(await pg.evaluate("document.getElementById('pResume')!==null"), 'Pausenmenü öffnet'); await pg.click('#pMenu'); await pg.wait_for_timeout(300)
        check(await pg.evaluate("TD.state.menu && TD.prog.xp>0"), 'zurück im Startmenü, Erfahrung gutgeschrieben')

        print('Kriegsartefakte:')
        r = await pg.evaluate("""(()=>{ prog.inv.length=0; prog.eq={}; const a=addArt('stu0',4), b=addArt('stu1',4), c=addArt('stu2',4); equip('cmd',a.u); equip('cmd',b.u); equip('cmd',c.u);
          for(let i=0;i<3;i++) addArt('pio0',0); const m=mergeArt(prog.inv.find(x=>x.k==='pio0')); const o=artOf('cmd');
          return {dmg:o.dmg, abil:o.abil, lives:o.lives, merged:m&&m.r, left:prog.inv.filter(x=>x.k==='pio0').length}; })()""")
        check(abs(r['dmg']-.41) < .001 and abs(r['abil']-.47) < .001 and r['lives'] == 3, 'volles Set zählt Teile und Set-Boni zusammen')
        check(r['merged'] == 1 and r['left'] == 1, 'drei gleiche verschmelzen zu einem besseren')
        await pg.click('#mArt'); check(await pg.evaluate("document.querySelectorAll('#card .aslot').length===3 && document.querySelectorAll('#card .art.set').length===5"), 'Ausrüstungs-Bildschirm zeigt drei Plätze und fünf Sets')
        await pg.click('#aBack'); await pg.evaluate("prefs.hero='cmd'"); await pg.click('#mPlay'); await pg.wait_for_timeout(300)
        check(await pg.evaluate("hero.art.dmg>0.4 && state.lives===DIFFS[state.diff].lives+3"), 'Ausrüstung wirkt im Match (Schaden, Startleben)')
        await pg.evaluate("TD.place(3,4); state.wave=9; state.lives=1; prog.pity=4; TD.startWave(); state.speed=3")
        await pg.wait_for_function('state.over', timeout=90000)
        check(await pg.evaluate("document.querySelector('#card').innerText.includes('Artefakt gefunden')"), 'Pechschutz: nach vier Matches ohne Fund gibt es sicher ein Artefakt')
        await pg.click('#gMenu')
        print('Geführte Runde, Handy-Format:')
        pg = await g.page(file=FILE, width=800, height=370, touch=True, prefs={})
        check(await pg.evaluate("TD.PHONE && document.body.classList.contains('phone')"), 'Handy-Layout aktiv')
        await pg.tap('#mTut'); await pg.wait_for_timeout(300)
        await pg.evaluate("TD.place(3,4)"); await pg.wait_for_timeout(200); await pg.tap('.tb[data-k=mg]'); await pg.evaluate("TD.place(4,6)"); await pg.wait_for_timeout(200)
        check(await pg.evaluate("TD.state.tut.i") == 2, 'Schritte 1 und 2 erkannt')
        await pg.evaluate("TD.startWave();TD.state.speed=3")
        await pg.wait_for_function("TD.state.tut && TD.state.tut.i>=4", timeout=60000)
        await pg.evaluate("TD.setBuild('wall');for(let r=1;r<6;r++)TD.place(7,r);TD.setBuild(null);TD.upgrade(TD.towers.find(t=>t.type==='mg'),0)"); await pg.wait_for_timeout(1500)
        check(await pg.evaluate("TD.state.tut.i") == 6, 'Mauer und Ausbau erkannt')
        await pg.evaluate("TD.select(TD.towers.find(t=>t.type==='mg'))"); await pg.wait_for_timeout(300)
        check(await pg.evaluate("document.querySelectorAll('#panel .pt').length") == 4, 'Turmfenster am Handy zeigt vier Pfad-Reiter')
        await pg.tap('[data-tut]'); check(await pg.evaluate("TD.state.tut===null && TD.prefs.tut===1"), 'Überspringen beendet die Runde')
        await pg.tap('#bMore'); check(await pg.evaluate("!document.getElementById('more').hidden"), 'Mehr-Menü öffnet')
        check(not g.errors, 'keine Skriptfehler' + (': ' + g.errors[0][:300] if g.errors else ''))
    print('FEHLGESCHLAGEN: %d' % check.failed if check.failed else 'Alles in Ordnung.'); sys.exit(1 if check.failed else 0)
asyncio.run(main())
