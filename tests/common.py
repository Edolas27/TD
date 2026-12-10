"""Gemeinsame Hilfen für die Tests: startet einen kleinen Webserver auf dem Projektordner und öffnet das Spiel in Chromium.
Voraussetzung:  pip install playwright  &&  playwright install chromium
"""
import asyncio, functools, http.server, json, pathlib, threading
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
CDN = '**/ajax/libs/three.js/r128/three.min.js'
_port = [0]

def serve():
    if _port[0]: return _port[0]
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a, **k): pass
    h = functools.partial(Quiet, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
    _port[0] = srv.server_address[1]; return _port[0]

class Game:
    """async with Game() as g:  page = await g.page(...)"""
    def __init__(self): self.errors = []
    async def __aenter__(self):
        self.pw = await async_playwright().start()
        self.browser = await self.pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        return self
    async def __aexit__(self, *a):
        await self.browser.close(); await self.pw.stop()
    async def context(self, width=1280, height=720, touch=False, prefs=None, storage=None):
        ctx = await self.browser.new_context(viewport={'width': width, 'height': height}, has_touch=touch, is_mobile=touch)
        store = {'td_mute': '1'}; store.update(storage or {})
        if prefs is not None: store['td_prefs'] = json.dumps(prefs)
        await ctx.add_init_script('try{const s=%s;for(const k in s) if(localStorage.getItem(k)===null) localStorage.setItem(k,s[k]);}catch(e){}' % json.dumps(store))
        await ctx.route(CDN, lambda r: r.fulfill(path=str(ROOT/'js/vendor/three.min.js'), content_type='application/javascript'))
        return ctx
    async def page(self, ctx=None, name='', file='index.html', **kw):
        ctx = ctx or await self.context(**kw); pg = await ctx.new_page()
        pg.on('pageerror', lambda e: self.errors.append(f'{name}: {e.stack or e}'))
        await pg.goto(f'http://127.0.0.1:{serve()}/{file}', timeout=120000); await pg.wait_for_function('window.TD && TD.state.booted', timeout=90000); return pg

def check(ok, text):
    print(('  ok   ' if ok else '  FEHLER ') + text)
    if not ok: check.failed += 1
check.failed = 0
