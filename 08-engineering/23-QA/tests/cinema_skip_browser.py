"""Exercise both shipped cuts in Chrome against the freshly built local preview."""
import argparse
import subprocess
import threading
from functools import partial
from pathlib import Path

from playwright.sync_api import sync_playwright
from review_test import INIT, OUTPUT, ROOT, SCALES, SIZES, Preview, ReviewServer, fixture, layout, playing


# A standard Gamepad API sample goes through the actual 8 ms poll, including
# simultaneous button edges. No hardware or network service is required.
ACTIONS = ['Space', 'Enter', 'Escape', 'screen', 'button', 'A', 'B', 'Back', 'Start']
PADS = {'A': 0, 'B': 1, 'Back': 8, 'Start': 9}
PROBE = """
window.ends=[];
window.moves=[];
window.edges=[];
window.addEventListener('godtide:gamepad',({detail})=>edges.push([detail.control,detail.pressed]));
window.addEventListener('DOMContentLoaded',()=>{
  GodtideCore.on('cinematicEnded',({index,reason})=>ends.push([index,reason]));
  GodtideCore.on('gameplayEvents',({events})=>moves.push(...events.map(e=>e.type)));
});
"""


def finishing_save():
    command = """const {capture}=require('./08-engineering/23-QA/tests/l4_victory.cjs');
        const save=JSON.parse(capture().finish1);
        save.settings.cinematics=true;
        process.stdout.write(JSON.stringify(save));"""
    return subprocess.check_output(['node', '-e', command], encoding='utf-8', cwd=ROOT)


def buttons(page, indices, down):
    page.evaluate('''([indices,down])=>{
        edges.length=0;
        for(const index of indices)simPad.buttons[index].pressed=down;
    }''', [indices, down])
    page.wait_for_function('n=>edges.length>=n', arg=len(indices))


def check_hint(page, index, shots):
    playing(page, index)
    layout(page)
    assert page.get_attribute('#skip', 'aria-keyshortcuts') == 'Space Enter Escape'
    assert page.locator('#skip kbd').all_inner_texts() == ['Esc', '空格']
    assert '点击跳过' in page.inner_text('#skip') and 'Enter' in page.get_attribute('#skip', 'title')
    assert page.evaluate('GodtideCore.Media.CINEMATICS.map(c=>c.index)') == [0, 1]
    # Neither composition events, nor held/repeated controls may skip.
    page.evaluate("""() => {
        for(const code of ['Space','Enter','Escape','NumpadEnter']){
            for(const flags of [{isComposing:true},{repeat:true},{ctrlKey:true}])
                window.dispatchEvent(new KeyboardEvent('keydown',{code,...flags,cancelable:true}));
        }
        window.dispatchEvent(new CustomEvent('godtide:gamepad',
            {detail:{control:'confirm',pressed:true,repeat:true}}));
    }""")
    assert page.evaluate('GodtideCore.getState().cinematic') == index
    name = ('ending' if index else 'opening') + '-' + str(page.viewport_size['width'])
    widths = []
    for mode in ['kbm', 'pad']:
        if mode == 'pad':
            buttons(page, [5], True)
            buttons(page, [5], False)
            assert page.locator('#skip kbd').all_inner_texts() == ['B', 'A']
            assert 'Start' in page.get_attribute('#skip', 'aria-label')
        size = page.locator('#skip').evaluate("""el=>{
            const r=el.getBoundingClientRect();
            const fits=[...el.children].every(child=>{
                const b=child.getBoundingClientRect();
                return b.left>=r.left && b.right<=r.right && b.top>=r.top && b.bottom<=r.bottom;
            });
            return [r.width,r.height,innerWidth-r.right,r.top,fits];
        }""")
        width, height, right, top, fits = size
        assert fits and height >= 40 and min(right, top) >= 10 and width <= page.viewport_size['width'] / 4, size
        widths.append(round(width, 1))
        if shots and page.viewport_size['width'] in (911, 1920):
            page.wait_for_function("getComputedStyle(document.querySelector('#cinema-stage video')).opacity==='1'")
            page.screenshot(path=shots / f'{name}-{mode}.png')
    assert abs(widths[0]-widths[1]) <= 1, widths
    page.keyboard.press('w')
    assert page.locator('#skip kbd').all_inner_texts() == ['Esc', '空格']
    return [widths[0], round(height, 1), round(right, 1), round(top, 1)]


def skip(page, index, action):
    width, height = page.viewport_size['width'], page.viewport_size['height']
    center = width // 2, height // 2
    if action == 'screen':
        page.mouse.move(*center)
        page.mouse.down()
        page.mouse.move(center[0]+30, center[1], steps=3)
        page.mouse.move(*center, steps=3)
        page.mouse.up()
        page.mouse.click(*center, button='right')
        assert page.evaluate('ends') == []
        page.mouse.dblclick(*center)
    elif action == 'button':
        # The right edge covers Pause after the opening, and the result
        # backdrop after the ending. Both must reject the trailing tap.
        rect = page.locator('#skip').bounding_box()
        page.mouse.dblclick(rect['x']+rect['width']-16, rect['y']+rect['height']/2)
    elif action in PADS:
        chord = [0, 9] if action == 'A' else [PADS[action]]
        buttons(page, chord, True)
    else:
        page.keyboard.down(action)
        page.keyboard.down(action)
    assert page.evaluate('ends') == [[index, 'skipped']], action
    assert page.is_hidden('#skip') and page.locator('#cinema-stage').count() == 0
    if index:
        page.wait_for_selector('#overlay[data-menu="result"][data-outcome="win"]')
    else:
        page.wait_for_function('GodtideCore.getState().run.levelState.ticks>=6')
    if action in PADS:
        buttons(page, chord, False)
    elif action not in ('screen', 'button'):
        page.keyboard.down(action)
        page.keyboard.up(action)
    layout(page)
    assert page.evaluate('ends') == [[index, 'skipped']]
    if index:
        assert page.is_visible('#overlay[data-menu=result]')
        assert page.evaluate("""() => {
            const s=JSON.parse(localStorage.getItem('godtide.sluice.5'));
            return !s.run && s.meta.wins===1 && s.meta.history.length===1;
        }""")
        assert '62 / 62' in page.inner_text('#subtitle')
        # A fresh Cancel/Escape must take effect once.
        if action in PADS:
            buttons(page, [1], True)
            buttons(page, [1], False)
        else:
            page.keyboard.press('Escape')
        page.wait_for_selector('#cover')
    else:
        assert page.is_visible('#hud') and page.is_hidden('#overlay')
        assert page.evaluate("""() => {
            const {run,paused}=GodtideCore.getState();
            return !paused && !run.p.dash && !run.p.attack && !run.p.cd && !run.fight.hold &&
                !run.drawCuts && !moves.some(type=>['shot','dash','drawCut'].includes(type));
        }"""), page.evaluate('moves')
        if action in PADS:
            buttons(page, [0], True)
            buttons(page, [0], False)
            page.wait_for_function('moves.includes("shot")')
        else:
            page.keyboard.press('Space')
            page.wait_for_function('moves.includes("dash")')


def check(browser, url, save, view, action, shots):
    w, h, scale = view
    viewport = dict(width=round(w/scale), height=round(h/scale))
    page = browser.new_page(viewport=viewport, device_scale_factor=scale)
    page.set_default_timeout(16000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.on('response', lambda response: errors.append(response.url) if response.status >= 400 else None)
    page.add_init_script(INIT + PROBE)
    try:
        page.goto(url, wait_until='networkidle')
        page.wait_for_selector('#start:enabled')
        page.keyboard.press('2')
        for index in [0, 1]:
            if index:
                fixture(page, save)
            if not index and action in ('Space', 'Enter'):
                page.focus('#start')
                page.keyboard.down(action)
                page.wait_for_selector('#cinema-stage')
                page.keyboard.down(action)
                page.keyboard.up(action)
            elif not index and action == 'A':
                page.focus('#start')
                buttons(page, [0, 9], True)
                page.wait_for_selector('#cinema-stage')
                assert page.locator('#skip kbd').all_inner_texts() == ['B', 'A']
                buttons(page, [0, 9], False)
                page.keyboard.press('w')
            elif not index and action == 'screen':
                page.dblclick('#start')
            else:
                page.click('#start')
            info = check_hint(page, index, shots)
            skip(page, index, action)
            assert not errors, errors
            print('PASS', viewport, scale, 'cut', index, action, 'width/height/right/top', info,
                  'errors', len(errors), flush=True)
    except Exception:
        print('FAIL', view, action, errors, page.evaluate('({ends,moves,edges,mode:Godtide.snapshot().mode})'), flush=True)
        if shots:
            page.screenshot(path=shots / f'failure-{action}.png')
        raise
    finally:
        page.close()


def boundaries(browser, url, save, through):
    page = browser.new_page(viewport={'width': 911, 'height': 512}, device_scale_factor=1.5)
    page.set_default_timeout(16000)
    page.add_init_script(INIT + PROBE)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.on('response', lambda response: errors.append(response.url) if response.status >= 400 else None)
    try:
        page.goto(url, wait_until='networkidle')
        page.click('#start')
        playing(page, 0)
        page.keyboard.press('NumpadEnter')
        page.keyboard.press('Escape')
        assert page.is_visible('#overlay[data-menu=pause]')
        assert page.evaluate('ends') == [[0, 'skipped']]
        page.evaluate('GodtideCore.saveAndReturnHome(true)')
        page.click('#start')
        page.wait_for_selector('#cinema-stage')
        page.click('#skip')
        page.keyboard.press('Space')
        page.wait_for_function('moves.includes("dash")')
        assert page.evaluate('moves.filter(t=>t==="dash").length') == 1
        page.evaluate('GodtideCore.saveAndReturnHome(true)')
        page.click('#start')
        page.wait_for_selector('#cinema-stage')
        buttons(page, [0], True)
        assert page.evaluate('ends') == [[0, 'skipped']] * 3
        buttons(page, [0], False)
        assert not errors, errors
        print('PASS 911x512 immediate NumpadEnter → pause, restart → skip button → dash, gamepad A', flush=True)
        if through:
            page.evaluate('''() => {
                GodtideCore.saveAndReturnHome(true);
                ends.length=moves.length=playedCuts.length=0;
            }''')
            page.keyboard.press('2')
            page.click('#start')
            playing(page, 0)
            page.mouse.move(487, 251)
            page.mouse.down()
            page.wait_for_function('GodtideCore.getState().run.levelState.ticks>=6', timeout=25000)
            page.mouse.up()
            assert page.evaluate('ends') == [[0, 'ended']]
            assert page.evaluate('!GodtideCore.getState().run.fight.hold && !moves.includes("shot")')
            fixture(page, save)
            page.click('#start')
            playing(page, 1)
            page.wait_for_selector('#overlay[data-menu="result"][data-outcome="win"]', timeout=55000)
            assert page.evaluate('ends') == [[1, 'ended']]
            assert page.evaluate('GodtideCore.getState().meta.wins') == 1
            assert not errors, errors
            print('PASS 911x512 natural playback opening and ending, no inherited mouse hold', flush=True)
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--shots', type=Path, help='Optional screenshot directory for 911 and 1920 CSS px')
    parser.add_argument('--smoke', action='store_true', help='Only test Space on the smallest viewport')
    parser.add_argument('--through', action='store_true', help='Also play both videos at normal speed to completion')
    args = parser.parse_args()
    if args.shots:
        args.shots.mkdir(exist_ok=True, parents=True)
    save = finishing_save()
    with ReviewServer(('127.0.0.1', 0), partial(Preview, directory=str(OUTPUT))) as server:
        url = f'http://127.0.0.1:{server.server_port}/index.html'
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader'])
                print('Chrome', browser.version, 'preview', OUTPUT, flush=True)
                views = [(w, h, s) for w, h in SIZES for s in SCALES]
                for view, action in zip(views, ACTIONS, strict=True):
                    check(browser, url, save, view, action, args.shots)
                    if args.smoke:
                        break
                if not args.smoke or args.through:
                    boundaries(browser, url, save, args.through)
                browser.close()
        finally:
            server.shutdown()


if __name__ == '__main__':
    main()
