import argparse
import json
import subprocess
import tempfile
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright
from review_test import INIT, OUTPUT, ROOT, SCALES, SIZES, Preview, active, fixture, layout, outside, pad


def saves():
    script = """
        const {capture}=require('./08-engineering/23-QA/tests/l4_victory.cjs');
        const states=capture();
        process.stdout.write(JSON.stringify(Object.fromEntries(
            ['choice','anvil','A6','B4','finish1'].map(key=>[key,states[key]]))));
    """
    return json.loads(subprocess.check_output(['node', '-e', script], cwd=ROOT))


def check_charge(page, viewport):
    center = viewport['width'] // 2, viewport['height'] // 2
    released = page.evaluate('GodtideCore.getState().run.drawCuts')
    page.keyboard.press('Escape')
    page.hover('#pause-settings')
    page.mouse.down()
    page.keyboard.press('Escape')
    page.wait_for_selector('#overlay', state='hidden')
    page.mouse.move(*center, steps=4)
    start = page.evaluate('GodtideCore.getState().run.fight.frame')
    page.wait_for_function('start=>GodtideCore.getState().run.fight.frame>=start+21', arg=start)
    assert page.evaluate('!GodtideCore.getState().run.p.holdTime && !GodtideCore.getState().run.p.attack')
    page.mouse.up()
    page.wait_for_function('GodtideCore.getState().run.levelState.id==="A1"')
    page.evaluate("""() => {
        const run=GodtideCore.getState().run;
        const off=GodtideCore.on('gameplayEvents',({events})=>{
            if(events.some(event=>event.type==='stageClear')){
                run.fight.stop=600;
                off();
            }
        });
        run.enemies=[];
    }""")
    page.wait_for_function('GodtideCore.getState().run.levelState.transition>0')
    page.mouse.down()
    page.evaluate("""() => {
        const run=GodtideCore.getState().run;
        const flux=document.getElementById('flux');
        window.chargeStates=[];
        const observer=new MutationObserver(()=>{
            const mode=flux.dataset.charge;
            if(mode!==chargeStates.at(-1))chargeStates.push(mode);
            if(mode==='full')observer.disconnect();
        });
        observer.observe(flux,{attributes:true,attributeFilter:['data-charge']});
        run.p.ult=0;
        run.fight.stop=0;
    }""")
    page.wait_for_selector('#flux[data-charge=full]')
    assert page.evaluate('chargeStates') == ['charging', 'ready', 'full']
    assert page.evaluate("""() => {
        const flux=document.getElementById('flux'),run=GodtideCore.getState().run;
        return run.levelState.id==='A2' && run.p.ult===0 && run.p.drawReady===1 && flux.dataset.chargeFree==='1' &&
            flux.style.getPropertyValue('--tide-cost')==='0%' &&
            getComputedStyle(flux.querySelector('.gauge'),'::after').content==='none';
    }""")
    page.mouse.up()
    page.wait_for_function('released=>GodtideCore.getState().run.drawCuts===released+1', arg=released)
    page.wait_for_selector('#flux[data-charge=idle]')


def check(browser, url, source, states, width, height, scale):
    viewport = dict(width=round(width / scale), height=round(height / scale))
    page = browser.new_page(viewport=viewport, device_scale_factor=scale)
    page.set_default_timeout(18000)
    errors = []
    page.on('pageerror', lambda error: errors.append(error.stack))
    page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
    page.on('response', lambda response: errors.append(response.url) if response.status >= 400 else None)
    page.add_init_script(INIT)
    if source:
        interface = ROOT / '07-ux/20-UI/src'
        for name, path in [('game.js', source), ('index.html', interface / 'review.html'), ('review.css', interface / 'review.css')]:
            page.route('**/' + name, lambda route, request, path=path: route.fulfill(path=path))

    def mode(expected):
        page.wait_for_function('mode=>document.body.dataset.inputMode===mode', arg=expected)

    def axis(values):
        page.evaluate('axes=>simPad.axes=axes', values)
        page.wait_for_timeout(70)

    def sample():
        layout(page)
        assert not errors, errors

    try:
        page.goto(url, wait_until='networkidle')
        page.wait_for_selector('#start:enabled')
        mode('kbm')
        axis([.09, -.05, .08, 0])
        mode('kbm')
        pad(page, 5)
        mode('gamepad')
        assert page.get_attribute('#start', 'data-hint-key') == 'Start'
        assert page.get_attribute('[data-weapon="1"]', 'aria-pressed') == 'true'
        sample()
        page.keyboard.press('1')
        mode('kbm')
        page.click('#rankCard')
        page.evaluate('window.originalBoard=document.querySelector(".rank-list")')
        pad(page, 13)
        mode('gamepad')
        assert page.get_attribute('.rank-close', 'title').endswith('B')
        assert page.evaluate('originalBoard===document.querySelector(".rank-list")')
        sample()
        pad(page, 1)
        active(page, '#rankCard')
        page.click('#settings')
        outside(page, 'settings', 'settings', '[data-setting="musicVol"]')
        axis([.72, .77, 0, 0])
        axis([0, 0, 0, 0])
        assert page.evaluate('document.querySelector("#overlay").contains(document.activeElement)')
        pad(page, 1)
        active(page, '#settings')
        page.click('#talents')
        outside(page, 'talents', 'cover')
        intro = (width, height) == SIZES[0] and scale == SCALES[0]
        page.evaluate('cinematics=>GodtideCore.updateSettings({cinematics})', intro)
        # The fourteen gates start from the score board. The main button starts a voyage (route_browser.py).
        page.click('#rankCard')
        page.click('.personal-best .primary')
        if intro:
            page.wait_for_selector('#cinema-stage')
            page.mouse.move(viewport['width'] // 2, viewport['height'] // 2)
            page.mouse.down()
            page.keyboard.press('Escape')
            page.wait_for_function("""() => {
                const stage=GodtideCore.getState().run.levelState;
                return stage.id==='A1' && stage.ticks>=8;
            }""")
            assert page.evaluate("""() => {
                const run=GodtideCore.getState().run;
                return run.fight.held && run.fight.hold===30 && run.p.drawReady===1 && !run.drawCuts;
            }""")
            page.mouse.up()
            page.wait_for_function('GodtideCore.getState().run.drawCuts===1')
        page.wait_for_selector('#hud')
        axis([.8, 0, 0, -1])
        mode('gamepad')
        page.wait_for_function('GodtideCore.getState().run.p.x>0')
        axis([0, 0, 0, 0])
        assert page.inner_text('#pause kbd') == 'Start'
        assert page.inner_text('#actions [data-action="dash"] kbd') == 'LB'
        pad(page, 9)
        page.wait_for_selector('#overlay[data-menu="pause"]')
        sample()
        pad(page, 1)
        page.wait_for_selector('#hud')
        page.keyboard.press('Escape')
        mode('kbm')
        outside(page, 'pause', 'game')
        assert page.inner_text('#pause kbd') == 'Esc'
        check_charge(page, viewport)
        page.evaluate("""() => {
            const run=GodtideCore.getState().run;
            run.fight.stop=300;run.fight.hold=15;
            Object.assign(run.p,{ult:56,holdTime:.25,drawReady:0,clash:.2,cd:2.7});
        }""")
        page.wait_for_selector('#flux[data-charge=charging]')
        assert page.eval_on_selector('#flux', 'el=>el.style.getPropertyValue("--charge-fill")') == '50%'
        assert page.inner_text('.special-hot .act-cd') == '2.7s'
        sample()
        locks = []
        for kind in ['choice', 'anvil']:
            fixture(page, states[kind])
            page.click('#start')
            page.wait_for_selector('#overlay[data-guard-state=locked]')
            page.evaluate('window.savedConfirm=document.querySelector(".pick:not(:disabled)")')
            pad(page, 0)
            assert not page.locator('#reward-confirm').count()
            page.wait_for_selector('#overlay[data-guard-state=ready]')
            locks.append(page.evaluate('guardTimes.at(-1)'))
            assert locks[-1] >= 599, locks
            pad(page, 0)
            assert page.is_enabled('#reward-confirm')
            assert page.inner_text('#reward-confirm kbd') == 'A'
            page.keyboard.press('ArrowRight')
            mode('kbm')
            assert page.evaluate('savedConfirm===document.getElementById("reward-confirm")')
            assert page.inner_text('#reward-confirm kbd') == 'Enter / A'
            sample()
            pad(page, 1)
            assert not page.locator('#reward-confirm').count()
            outside(page, 'choices', 'cover')
        for stage in ['A6', 'B4']:
            fixture(page, states[stage])
            page.evaluate("""stage=>{
                const core=GodtideCore;
                core.resumeSavedRun();
                const run=core.getState().run;
                Object.assign(run.p,{x:215,y:165,clash:0,reprise:0,execute:0,hp:run.p.max});
                Object.assign(run.fight,{notice:null,push:false,stop:600});
                run.parryFlash=run.breakFlash=0;
                run.hazards=[];
                if(stage==='B4'){
                    Object.assign(run.p,{x:0,dash:0,dashing:0});
                    run.hazards.push({hostile:true,x:0,y:165,r:80,shape:'circle',delay:.7,total:.7,life:.2});
                } else Object.assign(run.levelState.mechanism,{axis:0,contact:0});
                for(const enemy of run.enemies)enemy.wind=stage==='B4'?.4:0;
            }""", stage)
            text = '踩黄阀转喷口' if stage == 'A6' else '沿绿桥闪避'
            page.wait_for_selector('#cue:has-text("' + text + '")')
            axis([0, 0, .9, .3])
            mode('gamepad')
            assert page.inner_text('#cue kbd') == ('LS' if stage == 'A6' else 'LB')
            page.mouse.move(200, 170)
            page.mouse.move(260, 175)
            mode('kbm')
            assert page.inner_text('#cue kbd') == ('W A S D' if stage == 'A6' else '空格')
            sample()
            if stage == 'B4':
                page.evaluate("Object.assign(GodtideCore.getState().run.p,{dash:.3})")
                page.wait_for_selector('#cue:has-text("走出红区")')
                assert page.inner_text('#cue kbd') == 'W A S D'
                page.evaluate("GodtideCore.getState().run.hazards[0].x=400")
            else:
                page.evaluate("GodtideCore.getState().run.levelState.mechanism.axis=1")
            page.wait_for_selector('#cue', state='hidden')
        fixture(page, states['finish1'])
        page.click('#start')
        page.wait_for_selector('#overlay[data-menu=result]')
        pad(page, 14)
        assert page.get_attribute('#buttons .btn-back', 'data-hint-key') == 'B'
        sample()
        pad(page, 1)
        page.wait_for_selector('#cover')
        assert not errors, errors
        print('PASS live controls', viewport, scale, 'guard ms', locks, 'errors', len(errors), flush=True)
    finally:
        if errors:
            print('Browser errors', errors[:5], flush=True)
        page.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', action='store_true')
    parser.add_argument('--smoke', action='store_true')
    args = parser.parse_args()
    states = saves()
    with tempfile.TemporaryDirectory() as directory:
        source = Path(directory) / 'game.js' if args.source else None
        if source:
            subprocess.run(['node', '08-engineering/22-AssetPipeline/tools/compile.cjs', str(source)], cwd=ROOT, check=True)
        with ThreadingHTTPServer(('127.0.0.1', 0), partial(Preview, directory=str(OUTPUT))) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                with sync_playwright() as playwright:
                    browser = playwright.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader'])
                    for width, height in SIZES:
                        for scale in SCALES:
                            check(browser, f'http://127.0.0.1:{server.server_port}/index.html', source, states, width, height, scale)
                            if args.smoke:
                                return
                    browser.close()
            finally:
                server.shutdown()


if __name__ == '__main__':
    main()
