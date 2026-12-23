"""Run the Piercer charge regressions against the existing local preview."""

import hashlib
import subprocess
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from math import cos

from playwright.sync_api import sync_playwright

from review_test import INIT, OUTPUT, ROOT, Preview, fixture


def bridge_save():
    # l4_victory.capture() retains the first weapon to reach each named room.
    # Simulate Piercer separately, then use the live browser controls from B4:1.
    script = """
        const {Engine,pilot,pick,dt}=require('./02-gameplay/06-Balance/tests/sim.cjs');
        const {pack}=require('./08-engineering/23-QA/tests/l4_victory.cjs');
        const run=Engine.start(Engine.meta(),1,0,679,{mode:'extended'});
        for(let n=0;n<9600;n++){
            if(run.status==='choice'){Engine.choose(run,pick(run));continue}
            if(run.status!=='play')break;
            if(run.levelState.id==='B4'&&run.levelState.ticks===1)break;
            const input=pilot(run);
            input.held=!!input.fire&&!run.p.drawReady;
            input.special=input.special&&(!run.p.cd||run.p.clash>0||run.p.reprise>0);
            Engine.tick(run,input,dt);
        }
        if(run.status!=='play'||run.levelState.id!=='B4'||run.levelState.ticks!==1)
            throw Error('Piercer seed 679 did not reach B4:1');
        process.stdout.write(pack(run));
    """
    return subprocess.check_output(['node', '-e', script], cwd=ROOT, encoding='utf-8')


def resume(page):
    # Pause only the Playwright clock. Blocking the game's input would empty its queue.
    page.clock.pause_at(page.evaluate('Date.now()/1000 + 2'))
    page.evaluate("""() => {
        sessionStorage.removeItem('fixture');
        const core=GodtideCore;
        if(!core.getState().hasSave)throw Error('Missing saved run');
        window.cuts=[];
        core.on('gameplayEvents',({run,events})=>{
            for(const e of events)if(e.type==='drawCut')cuts.push([run.levelState.ticks,e.arm,e.a]);
        });
        document.querySelector('#start').click();
    }""")
    assert page.evaluate("""() => {
        const {run}=GodtideCore.getState();
        return run.mode==='extended' && run.weapon===1 && run.levelState.id==='B4' &&
            Godtide.snapshot().renderer==='three-cel' && !document.querySelector('#hold');
    }""")
    return snapshot(page)


def snapshot(page):
    return page.evaluate("""() => {
        const {p,fight,drawCuts,levelState}=GodtideCore.getState().run;
        return {stage:levelState.id,t:levelState.ticks,frame:fight.frame,hold:fight.hold,
            ready:!!p.drawReady,flux:document.querySelector('#flux').dataset.charge,
            angle:p.a,dash:p.dash,dashing:p.dashing>0,kind:p.pending?.kind,ticks:p.pending?.ticks,
            total:drawCuts,cuts};
    }""")


def advance(page, target):
    # RAF and simulation have different clocks. Hit stop can repeat a logical step.
    state = snapshot(page)
    for _ in range(50):
        assert state['stage'] == 'B4' and state['t'] <= target, (target, state)
        if state['t'] == target:
            return state
        page.clock.run_for(16 * max(1, target - state['t'] - 1))
        state = snapshot(page)
    raise AssertionError(('B4 did not advance', target, state))


def full_charge(page, saved):
    fixture(page, saved)
    start = resume(page)
    assert start['t'] == 1, start
    page.mouse.move(page.viewport_size['width'] * .77, page.viewport_size['height'] * .43)
    page.mouse.down()
    for t, mode in [(20, 'charging'), (21, 'ready'), (31, 'full')]:
        state = advance(page, t)
        assert state['flux'] == mode and state['hold'] == t - 1, state
        assert state['total'] == start['total'] and not state['cuts'], state
    return state


def committed(state, remaining=6):
    assert state.get('kind') == 'charge' and state['ticks'] == remaining, state
    assert not state['cuts'], state


def one_cut(page, before, impact):
    state = advance(page, impact)
    assert state['total'] == before['total'] + 1 and len(state['cuts']) == 1, state
    assert state['cuts'][0][:2] == [impact, 1], state
    after = advance(page, impact + 11)
    assert after['total'] == state['total'] and after['cuts'] == state['cuts'], after
    return after


def repress(page, full, same_step):
    page.mouse.up()
    if same_step:
        # The next press deliberately aims elsewhere before the game samples input.
        page.mouse.move(page.viewport_size['width'] * .23, page.viewport_size['height'] * .43)
        page.mouse.down()
        assert snapshot(page)['frame'] == full['frame']
    committed(advance(page, 32))
    if not same_step:
        page.mouse.down()
    committed(advance(page, 37), 1)
    after = one_cut(page, full, 38)
    page.mouse.up()
    assert cos(after['cuts'][0][2] - full['angle']) > .99, (full, after)
    assert 0 < after['hold'] < 20 and not after['ready'], after
    return after


def dash_case(page, full, cancel):
    # Wait out any previous dodge cooldown without changing the combat state.
    held = advance(page, 36)
    while held['dash'] > 1/60 and held['t'] < 90:
        held = advance(page, held['t'] + 1)
    assert held['ready'] and held['hold'] == 30 and not held['cuts'], held
    if cancel:
        page.mouse.up()
        committed(advance(page, held['t'] + 4), 3)
    page.keyboard.press('Space')
    step = advance(page, held['t'] + (5 if cancel else 1))
    assert step['dashing'] and not step.get('kind'), step
    if cancel:
        after = advance(page, step['t'] + 14)
        assert not after['cuts'] and after['total'] == full['total'] and not after['ready'], after
        return after
    page.mouse.up()
    while step['dashing']:
        assert step['t'] < held['t'] + 20 and not step.get('kind') and not step['cuts'], step
        step = advance(page, step['t'] + 1)
    committed(step)
    return one_cut(page, full, step['t'] + 6)


def reload_case(page, full, mode):
    if mode == 'pending':
        page.mouse.up()
        committed(advance(page, 35), 3)
    if mode == 'held':
        # Pause clears uncommitted input. Also load a v5 save made *before* pause
        # to exercise the older on-disk state, without editing any saved fields.
        held_save = page.evaluate("""() => {
            GodtideCore.updateSettings({});
            const data=localStorage.getItem('godtide.sluice.5');
            const {version,run}=JSON.parse(data);
            if(version!==5||run.fight.hold!==30||!run.p.drawReady||run.p.pending)
                throw Error('Expected a fully charged, uncommitted v5 save');
            return data;
        }""")
    before = snapshot(page)
    page.keyboard.press('Escape')
    assert page.evaluate('GodtideCore.getState().paused')
    if mode != 'pending':
        page.mouse.up()
    assert page.evaluate('!sessionStorage.fixture')
    page.clock.resume()
    if mode == 'held':
        fixture(page, held_save)
    else:
        # A normal reload must read the game's own pause save, never re-inject B4:1.
        page.reload(wait_until='domcontentloaded')
        page.wait_for_selector('#start:enabled')
    restored = resume(page)
    assert all(restored[k] == before[k] for k in ('t', 'frame', 'total')), (before, restored)
    if mode == 'pending':
        committed(restored, 3)
        return one_cut(page, full, 38)
    after = advance(page, 49)
    assert not after['cuts'] and after['total'] == full['total'], after
    assert not after.get('kind') and not after['ready'] and not after['hold'], after
    return after


def check(browser, url, saved, width, height, scale):
    page = browser.new_page(viewport={'width': width, 'height': height}, device_scale_factor=scale)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.on('response', lambda res: errors.append((res.status, res.url)) if res.status >= 400 else None)
    page.set_default_timeout(18000)
    page.clock.install()
    page.add_init_script(INIT)
    try:
        page.goto(url, wait_until='domcontentloaded')
        viewport = page.evaluate('[innerWidth,innerHeight,devicePixelRatio]')
        assert viewport == [width, height, scale], viewport
        for name, case, option in [('repress', repress, True), ('one-step gap', repress, False),
                                   ('carry dodge', dash_case, False), ('cancel', dash_case, True),
                                   ('restore paused', reload_case, 'paused'), ('restore held', reload_case, 'held'),
                                   ('restore pending', reload_case, 'pending')]:
            try:
                full = full_charge(page, saved)
                result = case(page, full, option)
                assert not errors, errors
            except Exception as error:
                error.add_note(f'B4 {viewport} {name}, browser errors {errors[:5]}')
                raise
            print('PASS B4', viewport, name, 'tick', result['t'], 'drawCut', result['cuts'], flush=True)
            page.clock.resume()
    finally:
        page.close()


if __name__ == '__main__':
    saved = bridge_save()
    build = hashlib.sha256((OUTPUT / 'game.js').read_bytes()).hexdigest()
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Preview, directory=str(OUTPUT))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader'])
                print('Chrome', browser.version, 'extended 679 Piercer', build, flush=True)
                for size in [(911, 512, 1.5), (1920, 1080, 1)]:
                    check(browser, f'http://127.0.0.1:{server.server_port}/index.html', saved, *size)
                browser.close()
        finally:
            server.shutdown()
    assert hashlib.sha256((OUTPUT / 'game.js').read_bytes()).hexdigest() == build, 'Preview changed during test'
