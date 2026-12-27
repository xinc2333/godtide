"""Every fight room of the voyage on the screen: right room, right renderer, a display that covers nothing, and no browser errors."""
import json
import subprocess
import threading
from functools import partial
from pathlib import Path
from playwright.sync_api import sync_playwright
from review_test import Preview, ReviewServer, ROOT, OUTPUT, INIT, layout, fixture

OUT = ROOT / '.cache/rooms'
FIGHTS = ['A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'elite', 'warden', 'B7', 'phase', 'collapse', 'split']


def review(browser, url):
    saves = json.loads(subprocess.check_output(['node', Path(__file__).with_name('voyage_saves.cjs'), '--fixtures'], cwd=ROOT))
    page = browser.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
    errors, ledger = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
    page.on('response', lambda response: errors.append(response.url) if response.status >= 400 else None)
    page.set_default_timeout(18000)
    page.add_init_script(INIT)
    page.goto(url, wait_until='networkidle')
    OUT.mkdir(parents=True, exist_ok=True)
    try:
        for key in FIGHTS:
            fixture(page, saves[key])
            row = page.evaluate('''() => {
                const core=GodtideCore;
                core.resumeSavedRun();
                const run=core.getState().run;
                core.setInputBlocked(true);
                const snapshot=Godtide.snapshot(),canvas=document.querySelector('#world');
                return {viewport:[innerWidth,innerHeight,devicePixelRatio,canvas.width,canvas.height],renderer:snapshot.renderer,room:run.levelState.id,
                    kind:run.rogue.kind,layer:run.rogue.layer,stage:snapshot.stage,phase:snapshot.phase,hp:run.p.hp,kills:run.kills,hazards:run.hazards.length,weapon:run.weapon};
            }''')
            assert row['viewport'] == [1920, 1080, 1, 1920, 1080] and row['renderer'] == 'three-cel', row
            assert row['kind'] == (key if key in ('elite', 'warden') else 'battle' if key in FIGHTS[:12] else 'boss'), row
            assert key not in FIGHTS[:12] or row['room'] == key
            assert row['stage'] == row['layer'] and page.inner_text('.lk-room b') == str(row['layer'])
            assert page.is_visible('#boss') == (row['kind'] != 'battle')
            row['ui'] = layout(page)['ui']
            page.screenshot(path=OUT / (key + '.png'))
            ledger.append(row)
            print('PASS', key, row['room'], row['layer'], round(row['ui']['ratio'], 2), flush=True)
            assert not errors, errors
        # The boss opens the fight without a film. The closing film only follows the last blow.
        fixture(page, saves['B7'])
        page.evaluate('GodtideCore.updateSettings({cinematics:true})')
        page.click('#start')
        page.wait_for_selector('#boss')
        assert page.is_hidden('#skip') and page.evaluate('GodtideCore.getState().cinematic') is None
        assert page.evaluate('playedCuts') == [] and not page.locator('#cinema-stage').count()
        for weapon in range(3):
            fixture(page, saves['finish' + str(weapon)])
            page.click('#start')
            page.wait_for_selector('#overlay[data-menu="voyage"][data-outcome="win"]')
            assert page.evaluate('GodtideCore.getState().meta.rogue.armWins') == [int(i == weapon) for i in range(3)]
            layout(page)
        assert not errors, errors
    finally:
        (OUT / 'rooms.json').write_text(json.dumps({'rooms': ledger, 'errors': errors}, ensure_ascii=False, indent=2), encoding='utf-8')
        print('Browser errors', errors)
        page.close()


if __name__ == '__main__':
    with ReviewServer(('127.0.0.1', 0), partial(Preview, directory=str(OUTPUT))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader'])
                review(browser, f'http://127.0.0.1:{server.server_port}/index.html')
                browser.close()
        finally:
            server.shutdown()
