"""Record 60 Hz simulation frames from a local preview. The ballistics and controls stay live."""
from functools import partial
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / '08-engineering/23-QA/tests'))
from review_test import ReviewServer, Preview, OUTPUT


SAVES = """
const {Engine,dt}=require('./02-gameplay/06-Balance/tests/sim.cjs');
const {pack,room,kind,act}=require('./08-engineering/23-QA/tests/voyage_saves.cjs');
const saves={},step=(run,until,limit=9000)=>{for(let i=0;i<limit&&run.status==='play';i++){if(until(run,Engine.tick(run,act(run),dt)))return run}throw Error('moment not reached')};
const first=run=>{while(run.levelState.ticks<1)Engine.tick(run,{},dt);return run};
const pull=run=>run.orders.some(v=>v.type==='gravity');
const strong=run=>{run.p.max=run.p.hp=9000;run.p.power=420;return run},plain=run=>{run.p.max=260;run.p.hp=210;return pack(run)};
saves.sword=pack(first(room('A2',0)));saves.bridge=pack(first(room('B4',1)));
saves.ring=plain(step(strong(room('B4',2)),pull));
saves.crown=plain(step(strong(kind('boss',2)),run=>run.levelState.ticks>38&&pull(run)));
saves.wing=pack(first(kind('boss',1)));
saves.bells=plain(step(strong(kind('boss',1)),(run,events)=>events.some(e=>e.type==='bossPhase')));
saves.split=plain(step(strong(kind('boss',1)),run=>run.levelState.phaseTicks>352&&run.hazards.some(h=>h.crest)&&run.enemies.some(e=>e.crown&&e.wind>0)));
process.stdout.write(JSON.stringify(saves));
"""
START = """low => {
 const c=GodtideCore,queue=[];
 window.requestAnimationFrame=fn=>queue.push(fn);
 window.callbacks=queue;
 window.audit=[];
 c.on('gameplayEvents',({run,events})=>{
  for(const e of events)audit.push({event:e.type,arm:e.arm,t:run.levelState.ticks,combo:e.combo});
 });
 window.begin=()=>{
  c.updateSettings({quality:low?'low':'high',flashes:!low,cinematics:false,assist:false,shake:false,music:0,sfx:0});
  document.querySelector('#start').click();
  const r=c.getState().run;
  if(!r||r.mode!=='extended')throw Error('Could not load fixture');
  window.r=r;
  let now=performance.now();
  window.step=(n,attack=false)=>{
   for(let i=0;i<n;i++){
    c.sendControls({attack,screenX:innerWidth*.69,screenY:innerHeight*.38});
    now+=1000/60+.001;
    for(const cb of queue.splice(0))cb(now);
   }
  };
  window.until=(check,hold=false)=>{
   for(let i=0;i<130;i++){if(check())return;step(1,hold)}
   throw Error('Timed out '+check+' '+JSON.stringify(audit.slice(-8)));
  };
 };
}"""
SNAP = """() => {
 const {p,levelState:l,hazards,orders,enemies}=r;
 return {viewport:[innerWidth,innerHeight,devicePixelRatio],stage:l.id,step:l.ticks,phase:l.phase,phaseStep:l.phaseTicks,
   actor:p.motion,renderer:Godtide.snapshot().renderer,hazards:hazards.filter(h=>h.hostile&&!h.done&&(!h.lead||h.delay<=h.lead)),
   orders:orders.filter(o=>o.type==='gravity'),enemies:enemies.map(({id,crown,boss,seal,x,y,ward})=>({id,crown,boss,seal,x,y,ward})),
   events:audit.slice(-10)};
}"""


def capture(browser, url, saves, out, width, height, scale, low):
    prefix = str(width) + ('-low' if low else '')
    page = browser.new_page(viewport={'width': width, 'height': height}, device_scale_factor=scale)
    page.add_init_script("if(sessionStorage.fixture)localStorage.setItem('godtide.sluice.5',sessionStorage.fixture)")
    errors, samples = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(url, wait_until='networkidle')
    page.wait_for_selector('#start:enabled')

    def load(key):
        page.evaluate("value=>sessionStorage.setItem('fixture',value)", saves[key])
        page.reload(wait_until='networkidle')
        page.wait_for_selector('#start:enabled')
        page.evaluate(START, low)
        page.wait_for_function('callbacks.length>0', polling=30)
        page.evaluate('begin()')
        page.wait_for_function("!document.querySelector('#curtain')?.dataset.tone", polling=30)

    def snap(label, script):
        page.evaluate('()=>{'+script+'}')
        row = page.evaluate(SNAP)
        assert row['viewport'] == [width, height, scale] and row['renderer'] == 'three-cel'
        assert not errors, errors
        row['file'] = f'{prefix}-{label}.png'
        samples.append(row)
        page.screenshot(path=out / row['file'])
        print(row['file'], row['step'], row['phaseStep'], row['actor']['id'], len(row['hazards']), flush=True)

    try:
        if not low:
            load('sword')
            page.evaluate("""()=>{
                step(3);
                for(let n=1;n<=3;n++){
                 step(1,true);until(()=>r.p.combo===n);
                 if(n<3)until(()=>!r.p.recovery);
                }
                until(()=>r.p.motion.age>=r.p.motion.contact-3);
            }""")
            for i in range(10):
                snap(f'cut-{i}', 'const t=r.levelState.ticks;until(()=>r.levelState.ticks>t)' if i else '')
            assert samples[3]['actor']['id'] == 21
            assert any(e['event'] == 'heavy' for e in samples[-1]['events'])
            load('bridge')
            snap('bridge', 'until(()=>r.levelState.ticks>=73,true)')
            snap('bolt', "until(()=>audit.some(e=>e.event==='drawCut'))")
            load('ring')
            snap('ring', 'step(5)')
        load('crown')
        snap('crown', 'step(5)')
        load('wing')
        snap('wing', 'until(()=>r.levelState.ticks>=84,true)')
        snap('cross', "until(()=>audit.some(e=>e.event==='drawCut'))")
        load('bells')
        snap('outer', 'step(10)')
        snap('inner', 'until(()=>r.hazards.some(h=>h.bellPhase===2&&h.delay<=h.lead))')
        if 'split' in saves:
            load('split')
            snap('split', 'step(2)')
        assert not errors, errors
        return samples
    finally:
        page.close()


if __name__ == '__main__':
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / '.cache/motion-capture'
    out.mkdir(parents=True, exist_ok=True)
    saves = json.loads(subprocess.check_output(['node', '-e', SAVES], cwd=ROOT))
    print('saves', list(saves), flush=True)
    build = hashlib.sha256((OUTPUT/'game.js').read_bytes()).hexdigest()
    results = []
    with ReviewServer(('127.0.0.1', 0), partial(Preview, directory=str(OUTPUT))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader'])
                for viewport in [(911, 512, 1.5, False), (1920, 1080, 1, False), (911, 512, 1.5, True)]:
                    results.extend(capture(browser, f'http://127.0.0.1:{server.server_port}/index.html', saves, out, *viewport))
                report = {'browser':browser.version, 'sha256':build, 'samples':results}
                browser.close()
        finally:
            server.shutdown()
    assert hashlib.sha256((OUTPUT/'game.js').read_bytes()).hexdigest()==build
    (out/'motion.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    print('PASS captured',len(results),build)

