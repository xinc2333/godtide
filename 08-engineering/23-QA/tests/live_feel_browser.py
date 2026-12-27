import argparse
import json
import subprocess
import tempfile
import threading
from functools import partial
from pathlib import Path

from playwright.sync_api import sync_playwright
from review_test import INIT, OUTPUT, ROOT, SCALES, SIZES, Preview, ReviewServer, active, fixture, layout, outside, pad


def saves():
    states = json.loads(subprocess.check_output(['node', Path(__file__).with_name('voyage_saves.cjs'), '--fixtures'], cwd=ROOT))
    return {key: states[key] for key in ['boon', 'rune', 'A2', 'A6', 'B4', 'finish1']}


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
    page.wait_for_selector('#flux[data-charge=full]', state='attached')
    page.wait_for_selector('.rk-skill[data-skill=attack].charging')
    assert page.evaluate('chargeStates') == ['charging', 'ready', 'full']
    # Charging is free: it neither needs nor spends the tide that feeds the ultimate.
    state = page.evaluate("""() => {
        const flux=document.getElementById('flux'),{p}=GodtideCore.getState().run;
        return [p.ult<9,p.drawReady,flux.dataset.chargeFree,flux.style.getPropertyValue('--tide-cost')];
    }""")
    assert state == [True, 1, '1', '0%'], state
    page.mouse.up()
    page.wait_for_function('released=>GodtideCore.getState().run.drawCuts===released+1', arg=released)
    page.wait_for_selector('#flux[data-charge=idle]', state='attached')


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
        page.click('#start')
        if intro:
            page.wait_for_selector('#cinema-stage')
            page.mouse.move(viewport['width'] // 2, viewport['height'] // 2)
            page.mouse.down()
            page.keyboard.press('Escape')
            # The hand that was down during the film charges the first strike. It is never let go for her.
            page.wait_for_function('GodtideCore.getState().run.fight.hold===30')
            assert page.evaluate("""() => {
                const run=GodtideCore.getState().run;
                return run.fight.held && run.fight.hold===30 && run.p.drawReady===1 && !run.drawCuts;
            }""")
            page.mouse.up()
            page.wait_for_function('GodtideCore.getState().run.drawCuts===1')
        page.wait_for_selector('#hud')
        page.evaluate('GodtideCore.getState().run.rogue.loot.x=-480')  # out of her way
        axis([.8, 0, 0, -1])
        mode('gamepad')
        page.wait_for_function('GodtideCore.getState().run.p.x>0')
        axis([0, 0, 0, 0])
        assert page.inner_text('#pause kbd') == 'Start'
        dash = page.locator('.rk-skill[data-skill="dash"]').evaluate('el=>[el.textContent,document.body.dataset.inputMode,document.body.dataset.device]')
        assert 'LB' in dash[0], dash
        pad(page, 9)
        page.wait_for_selector('#overlay[data-menu="voyage"]')
        sample()
        pad(page, 1)
        page.wait_for_selector('#hud')
        page.keyboard.press('Escape')
        mode('kbm')
        outside(page, 'voyage', 'game')
        assert page.inner_text('#pause kbd') == 'Esc'
        fixture(page, states['A2'])
        page.click('#start')
        page.wait_for_selector('#hud')
        page.evaluate('()=>{const {run}=GodtideCore.getState();run.p.inv=60;for(const enemy of run.enemies)enemy.hp=enemy.max=1e5}')
        check_charge(page, viewport)
        page.evaluate("""() => {
            const run=GodtideCore.getState().run;
            run.fight.stop=300;run.fight.hold=15;
            Object.assign(run.p,{ult:56,holdTime:.25,drawReady:0,clash:.2,cd:2.7});
        }""")
        page.wait_for_selector('#flux[data-charge=charging]', state='attached')
        assert page.eval_on_selector('#flux', 'el=>el.style.getPropertyValue("--charge-fill")') == '50%'
        assert page.inner_text('.rk-skill[data-skill=special] b') == '2.7'
        sample()
        locks = []
        for kind in ['boon', 'rune']:
            fixture(page, states[kind])
            page.click('#start')
            page.wait_for_selector('#overlay[data-guard-state=locked]')
            page.evaluate('window.savedCard=document.querySelector(".rg-pick")')
            pad(page, 0)
            assert not page.locator('.rg-confirm').count()
            page.wait_for_selector('#overlay[data-guard-state=ready]')
            locks.append(page.evaluate('guardTimes.at(-1)'))
            assert locks[-1] >= 599, locks
            pad(page, 0)
            assert page.evaluate('savedCard.matches(".is-selected") && savedCard.contains(document.querySelector(".rg-confirm"))')
            assert page.inner_text('.rg-pass kbd') == 'B'
            # Another device in the hand changes the hints, not the choice.
            page.keyboard.press('ArrowRight')
            mode('kbm')
            assert page.evaluate('savedCard===document.querySelector(".rg-pick.is-selected")')
            assert page.inner_text('.rg-pass kbd') == 'Esc'
            sample()
            pad(page, 1)
            assert not page.locator('.rg-confirm').count()
            page.click('.btn-exit-muted')
            page.wait_for_selector('#start:enabled')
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
            if stage == 'B4':
                # An attack about to land on her is drawn on the floor. No words tell the player what to do.
                page.wait_for_function('GodtideCore.getState().run.hazards.length')
                page.wait_for_timeout(400)
                assert page.evaluate('GodtideCore.getState().run.hazards[0].delay') > 0
                assert page.is_hidden('#cue') and not page.locator('.boss-warn,#cue.red').count()
                continue
            page.wait_for_selector('#cue:has-text("踩黄阀转喷口")')
            axis([0, 0, .9, .3])
            mode('gamepad')
            assert page.inner_text('#cue kbd') == 'LS'
            page.mouse.move(200, 170)
            page.mouse.move(260, 175)
            mode('kbm')
            assert page.inner_text('#cue kbd') == 'W A S D'
            sample()
            page.evaluate("GodtideCore.getState().run.levelState.mechanism.axis=1")
            page.wait_for_selector('#cue', state='hidden')
        fixture(page, states['finish1'])
        page.click('#start')
        page.wait_for_selector('#overlay[data-menu=voyage][data-outcome=win]')
        pad(page, 14)
        assert page.get_attribute('#buttons .btn-back', 'data-hint-key') == 'B'
        sample()
        pad(page, 1)
        page.wait_for_selector('#cover')
        assert not errors, errors
        print('PASS live controls', viewport, scale, 'guard ms', locks, 'errors', len(errors), flush=True)
    except Exception:
        # What the page showed when it went wrong.
        print('FAIL', viewport, scale, page.evaluate('({menu:document.querySelector("#overlay").dataset.menu,hidden:document.querySelector("#overlay").hidden,mode:GodtideCore.getState().mode,phase:GodtideCore.getState().run?.rogue?.phase,input:document.body.dataset.inputMode})'), flush=True)
        raise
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
        with ReviewServer(('127.0.0.1', 0), partial(Preview, directory=str(OUTPUT))) as server:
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
