import json
import subprocess
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
from review_test import Preview, ROOT, OUTPUT, INIT, layout, fixture, confirmation, transitions

OUT = ROOT / '.cache/review-evidence/stage4'


def fixtures():
    saves = json.loads(subprocess.check_output(['node', Path(__file__).with_name('l4_victory.cjs'), '--fixtures'], cwd=ROOT))
    saves['prelude'] = transitions()[-1]
    return saves


def review(browser, url):
    saves = fixtures()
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
        for key in ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'phase', 'collapse', 'split']:
            fixture(page, saves[key])
            details = page.evaluate('''() => {
                const core=GodtideCore;
                core.resumeSavedRun();
                const run=core.getState().run;
                core.setInputBlocked(true);
                const snapshot=Godtide.snapshot(),canvas=document.querySelector('#world');
                return {viewport:[innerWidth,innerHeight,devicePixelRatio,canvas.width,canvas.height],renderer:snapshot.renderer,
                    id:run.levelState.id,tick:run.fight.frame,stage:snapshot.stage,phase:snapshot.phase,hp:run.p.hp,kills:run.kills,
                    hazards:run.hazards,weapon:run.weapon};
            }''')
            assert details['viewport'] == [1920, 1080, 1, 1920, 1080] and details['renderer'] == 'three-cel'
            assert details['id'] == (key if len(key) == 2 else 'B7')
            assert page.locator('#beat i').count() == 14
            stage = f"{details['stage']:02}/14"
            assert page.inner_text('#beat b') == f'第 {stage} 阶'
            assert page.is_hidden('#mission') and page.is_hidden('#beat')
            details['ui'] = layout(page)['ui']
            assert details['ui']['pass'],details['ui']
            details['file'] = key + '.png'
            page.screenshot(path=OUT / details['file'])
            page.keyboard.press('Escape')
            page.wait_for_selector('#overlay[data-menu=pause]')
            sub = page.inner_text('#subtitle')
            assert f"击破 {details['kills']}/62" in sub and f"{details['stage']}/14" in sub
            assert ('下游深潮裁决池' if details['stage']>7 else '上游泄洪闸池') in sub
            ledger.append(details)
            print('PASS', key, details['tick'], details['phase'], flush=True)
            assert not errors, errors
        fixture(page, saves['choice'])
        page.click('#start')
        confirmation(page, 'choice')
        confirmation(page, 'anvil')
        fixture(page, saves['drop'])
        page.click('#start')
        page.wait_for_function('Godtide.snapshot().stage===8')
        assert page.locator('#beat').get_attribute('data-wave') == '8/14'
        page.wait_for_function('curtainTones.filter(tone=>tone==="tide").length===2')
        fixture(page, saves['prelude'])
        page.evaluate('GodtideCore.updateSettings({cinematics:true})')
        page.click('#start')
        page.wait_for_selector('#boss')
        assert page.is_hidden('#skip') and page.evaluate('Godtide.snapshot().stage') == 14
        assert page.evaluate('GodtideCore.getState().cinematic') is None
        assert page.evaluate('playedCuts') == [] and not page.locator('#cinema-stage').count()
        for weapon in range(3):
            fixture(page, saves['finish' + str(weapon)])
            page.click('#start')
            page.wait_for_selector('#overlay[data-menu="result"]')
            result = page.inner_text('#subtitle')
            assert '14 / 14' in result and '62 / 62' in result, result
            layout(page)
            if weapon == 0:
                page.screenshot(path=OUT / 'victory.png')
        assert not errors, errors
    finally:
        (OUT / 'captures.json').write_text(json.dumps({'seed': 679, 'frames': ledger, 'errors': errors}, ensure_ascii=False, indent=2), encoding='utf-8')
        print('Browser errors', errors)
        page.close()


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Preview, directory=str(OUTPUT))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader'])
                review(browser, f'http://127.0.0.1:{server.server_port}/index.html')
                browser.close()
        finally:
            server.shutdown()
