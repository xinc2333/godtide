"""Plays one whole voyage in the browser with the keyboard. Fights are emptied by the test; every other step uses the real screens."""
import json, os, sys, threading, time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from review_test import LAYOUT

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = Path(os.environ.get('GODTIDE_REVIEW_PREVIEW', ROOT / 'dist/preview'))
SHOTS = Path(os.environ['GODTIDE_ROUTE_SHOTS']) if os.environ.get('GODTIDE_ROUTE_SHOTS') else None


class Preview(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
    def handle(self):
        try: super().handle()
        except ConnectionError: pass


READ = '''()=>{const s=GodtideCore.getState(),r=s.run,g=r?.rogue,o=document.getElementById('overlay');return {mode:s.mode,film:s.cinematic,status:r?.status,phase:g?.phase,kind:g?.kind,layer:g?.layer,at:g?.at,
 type:g?.offer?.type||null,serial:g?JSON.stringify([g.offer?.type,g.offer?.items?.map(v=>v.id??v),g.at,r.cards.length,g.relics.length,r.runes,g.crystals]):'',guard:o.dataset.guardState||null,menu:o.hidden?null:o.dataset.menu,
 cards:r?.cards.length,relics:g?.relics.length,crystals:g?.crystals,station:g?.station&&{x:g.station.x,y:g.station.y,used:g.station.used},loot:g?.loot&&!g.loot.taken&&{x:g.loot.x,y:g.loot.y,id:g.loot.serial},gates:g?.gates.map(v=>[v.x,v.y,v.kind,v.near]),
 selected:document.querySelector('.rg-pick.is-selected')?.dataset.pick??null,saved:s.hasSave}}'''
MOVE = '([x,y])=>{const p=GodtideCore.getState().run.p;p.x=x;p.y=y;p.vx=p.vy=0}'
EMPTY = '()=>{const r=GodtideCore.getState().run;r.enemies=[];r.rogue.waves=[];r.rogue.calls=[];r.p.hp=r.p.max;r.p.shield=0}'


def main():
    ThreadingHTTPServer.request_queue_size = 64  # the game fetches many small pictures at once
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Preview, directory=str(OUTPUT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    problems, faults, seen, visited, started = [], [], [], set(), time.time()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=True)
        page = browser.new_page(viewport=dict(zip(('width', 'height'), map(int, (sys.argv[1] if len(sys.argv) > 1 else '1366x768').split('x')))))
        page.on('pageerror', lambda error: problems.append(str(error)))
        page.on('response', lambda reply: reply.status >= 400 and problems.append(reply.url))
        read = lambda: page.evaluate(READ)
        def until(test, text, limit=9):
            end = time.time() + limit
            while time.time() < end:
                now = read()
                if test(now): return now
                page.wait_for_timeout(40)
            raise AssertionError(f'{text}: {read()}')
        def photo(name):
            if name in seen: return
            if name.startswith(('voyage-end', 'seals', 'hub')): page.wait_for_timeout(700)  # pages arrive in steps
            if SHOTS: page.screenshot(path=str(SHOTS / f'{name}.jpg'), type='jpeg', quality=80)
            seen.append(name)
            if not name.startswith(('room', 'gates', 'loot', 'calm')):
                found = [item for item in page.evaluate(LAYOUT)['problems'] if item not in faults]
                if found: faults.extend(found); print('LAYOUT', name, str(found[:6])[:900], flush=True)
        def ready(): page.wait_for_selector('#start:enabled', timeout=30000)
        def decide(now):
            now = until(lambda s: s['guard'] == 'ready' and s['menu'] == 'offer', 'offer unlocked')
            kind, before = now['type'], now['serial']; photo('offer-' + kind)
            if kind == 'shop' and 'bought' not in seen and now['crystals'] >= 38:
                page.keyboard.press('5'); assert read()['selected'] == '4', 'first press only selects'
                page.keyboard.press('5'); after = until(lambda s: s['crystals'] < now['crystals'], 'purchase'); seen.append('bought')
                until(lambda s: s['guard'] == 'ready', 'shop stays open'); page.keyboard.press('Escape')
            elif kind == 'shop': page.keyboard.press('Escape')
            else:
                index = page.evaluate("()=>[...document.querySelectorAll('[data-pick]')].findIndex(v=>v.getAttribute('aria-disabled')!=='true')")
                page.keyboard.press(str(index + 1)); chosen = read()
                assert chosen['selected'] == str(index) and chosen['serial'] == before, f'first press only selects: {chosen}'
                page.keyboard.press(str(index + 1))
            until(lambda s: s['status'] == 'win' or s['type'] != kind or s['serial'] != before, kind + ' resolved')
        page.goto(f'http://127.0.0.1:{server.server_port}/index.html'); ready()
        assert page.locator('#rig-aspect').is_visible() and page.locator('#rig-seals').is_visible()
        photo('cover'); page.keyboard.press('Enter')
        until(lambda s: s['status'] is not None, 'voyage starts')
        if read()['film'] is not None: page.keyboard.press('Escape')
        until(lambda s: s['film'] is None and s['phase'] == 'reward', 'dock')
        # An offer cannot be answered before the 600 ms lock ends.
        page.evaluate(MOVE, [read()['loot']['x'], read()['loot']['y']])
        until(lambda s: s['menu'] == 'offer' and s['guard'] == 'locked', 'locked offer')
        page.keyboard.press('1'); assert read()['selected'] is None, 'locked offer ignores keys'
        reloaded = mapped = False
        while True:
            assert time.time() - started < 150, 'voyage takes too long'
            now = read()
            if now['status'] == 'win': break
            if now['kind']: visited.add(now['kind'])
            if now['type']: decide(now); continue
            if now['status'] != 'play': page.wait_for_timeout(40); continue
            if now['phase'] == 'fight':
                page.wait_for_timeout(260); photo('room-' + now['kind'])
                if now['kind'] == 'warden' and not mapped:
                    page.keyboard.press('m'); until(lambda s: s['menu'] == 'voyage', 'map opens'); photo('map')
                    assert page.locator('.rg-chart .stop').count() > 20 and page.locator('.rg-chart .here').count() == 1
                    page.keyboard.press('e'); assert page.locator('.lk-build').is_visible(), 'the build is the second page of the pause'; photo('build')
                    page.keyboard.press('m'); until(lambda s: s['menu'] is None, 'map closes'); mapped = True
                page.evaluate(EMPTY); layer = now['at']
                until(lambda s: s['phase'] != 'fight' or s['at'] != layer or s['status'] == 'win', 'room clears')
            elif now['loot']:
                page.wait_for_timeout(200); photo('loot'); page.evaluate(MOVE, [now['loot']['x'], now['loot']['y']])
                was = now['loot']['id']; until(lambda s: s['type'] or not s['loot'] or s['loot']['id'] != was, 'loot taken')
            elif now['phase'] == 'open':
                if now['station'] and not now['station']['used'] and ('station', now['at']) not in seen:
                    seen.append(('station', now['at'])); page.wait_for_timeout(200); photo('calm-' + now['kind'])
                    page.evaluate(MOVE, [now['station']['x'], now['station']['y'] + 50]); until(lambda s: s['type'] or s['station']['used'], 'station opens'); continue
                if now['layer'] >= 4 and not reloaded:
                    keep = {k: now[k] for k in ('at', 'cards', 'relics', 'crystals')}
                    page.reload(); ready(); assert read()['saved'], 'voyage is saved'
                    assert page.locator('#rig-drop').is_visible(); photo('cover-saved')
                    page.keyboard.press('Enter'); back = until(lambda s: s['status'] == 'play', 'voyage resumes')
                    assert {k: back[k] for k in keep} == keep, (keep, back); reloaded = True; continue
                page.wait_for_timeout(300); photo('gates')
                want = [g for g in now['gates'] if g[2] not in visited] or now['gates']
                page.evaluate(MOVE, want[0][:2]); here = now['at']
                until(lambda s: s['at'] != here, 'gate leads on')
            else: page.wait_for_timeout(40)
        assert reloaded and mapped
        end = time.time() + 20
        while time.time() < end and read()['menu'] != 'voyage':
            if read()['film'] is not None: page.keyboard.press('Escape')
            page.wait_for_timeout(120)
        assert read()['menu'] == 'voyage', read(); photo('voyage-end')
        result = page.evaluate("()=>{const s=GodtideCore.getState(),m=s.meta.rogue;return {report:s.run.rogue.report,wins:m.wins,marks:m.marks,ash:s.meta.ash,core:s.meta.core,history:m.history.length,board:s.meta.history.length}}")
        assert result['report']['outcome'] == 'win' and result['wins'] == 1 and result['history'] == 1 and result['board'] == 0, result
        assert result['ash'] >= result['report']['ash'] > 0 and 'win' in result['marks'], result
        # The player can take the battle notes home, and they describe the voyage that was just played.
        # The export sits on the report's second page, so the first one only shows the result.
        page.locator('#buttons .lk-open').click(); photo('voyage-end-record')
        with page.expect_download() as saved: page.locator('#buttons .export-notes').click()
        if os.environ.get('GODTIDE_ROUTE_NOTES'): saved.value.save_as(os.environ['GODTIDE_ROUTE_NOTES'])
        notes = json.loads(Path(saved.value.path()).read_text('utf-8')); voyage = notes['runs'][0]
        assert len(notes['runs']) == 1 and voyage['result'] == 'win' and [q['layer'] for q in voyage['rooms']] == list(range(13)), voyage
        assert voyage['choices'] and all(c['act'] != 'pick' or c['took'] for c in voyage['choices']) and sum(q['frames'][0] for q in voyage['rooms']) > 20, voyage
        page.locator('#buttons .primary').click(); until(lambda s: s['status'] == 'play' and s['layer'] == 0, 'next voyage')
        # Giving up keeps what was earned and returns to an open cover.
        page.keyboard.press('Escape'); until(lambda s: s['menu'] == 'voyage', 'pause'); page.locator('.restart-run').click(); page.locator('#buttons .btn-danger').click()
        until(lambda s: s['status'] is None and not s['saved'], 'voyage abandoned')
        assert page.evaluate("JSON.parse(localStorage.getItem('godtide.journal.1')).runs.map(v=>v.result)") == ['quit', 'win']
        # Seals open after the first win and reach the next run.
        page.locator('#rig-seals').click(); page.locator('.rg-seal').first.click()
        assert page.evaluate('GodtideCore.getState().meta.rogue.seals[0]') == 1
        photo('seals')
        for tab in ('talents', 'aspects', 'annals'): page.locator('.progression-tab').nth(['talents', 'gear', 'aspects', 'seals', 'annals'].index(tab)).click(); photo('hub-' + tab)
        page.keyboard.press('Escape'); page.locator('#start').click()
        until(lambda s: s['status'] == 'play', 'sealed voyage'); assert page.evaluate('GodtideCore.getState().run.rogue.seals[0]') == 1
        browser.close()
    server.shutdown()
    assert not problems, problems
    assert not faults, f'{len(faults)} layout faults'
    print('PASS voyage', sorted(visited), f'{time.time() - started:.0f}s', result['report'])


if __name__ == '__main__':
    main()
