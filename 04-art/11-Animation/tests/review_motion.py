import json
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / '.cache/review-evidence/stage2'
STATIC = ROOT / 'dist/preview'
OUT.mkdir(parents=True, exist_ok=True)


class Server(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


SCRIPT = '''() => {
 const core=window.GodtideCore;
 const queue=window.frameQueue=[];
 window.requestAnimationFrame=callback=>queue.push(callback);
 window.clock=performance.now();
 window.advance=(frames=1,input={})=>{
  for(let count=0;count<frames;count++){
   if(input)core.sendControls(input);
   window.clock+=1000/60+.001;
   for(const callback of queue.splice(0))callback(window.clock);
  }
 };
 window.begin=weapon=>{
  if(core.getState().run)core.saveAndReturnHome(true);
  core.updateSettings({cinematics:false,quality:'high',shake:false,music:0,sfx:0});
  core.startRun(weapon,0);window.clock=performance.now();
  window.run=core.getState().run;
  run.props=[];run.p.ult=71;run.p.inv=90;
  run.elapsed=1;advance(3);
  if(!run.enemies.length)throw Error(JSON.stringify([run.wave,run.time,run.fight.frame,queue.length,core.getState().inputBlocked,core.getState().paused,core.getState().cinematic]));
  for(const enemy of run.enemies){enemy.spawn=0;enemy.cd=99;enemy.speed=0;enemy.hp=enemy.max=920}
  Object.assign(run.p,{x:-80,y:96});
  Object.assign(run.enemies[0],{x:85,y:58});
  advance(4);
 };
 window.strike={attack:true,screenX:1190,screenY:530};
 window.art={special:true,screenX:1210,screenY:530};
 window.focusHero=()=>{
  const canvas=document.getElementById('world');canvas.style.transformOrigin='50% 55%';canvas.style.transform='scale(2.25)';
 };
 window.restoreHero=()=>{document.getElementById('world').style.transform=''};
}'''


def capture(browser, url):
    page = browser.new_page(viewport={'width': 1920, 'height': 1080})
    errors, ledger = [], []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('console', lambda line: errors.append(line.text) if line.type == 'error' else None)
    page.on('response', lambda response: errors.append(response.url) if response.status >= 400 else None)
    page.goto(url, wait_until='networkidle')
    page.wait_for_selector('#start:enabled')
    page.evaluate(SCRIPT)
    page.wait_for_function('frameQueue.length>0', polling=50)

    def snap(name, commands):
        page.evaluate('() => {' + commands + '}')
        page.wait_for_timeout(85)
        row = page.evaluate('''() => ({actor:run.p.motion,weapon:run.weapon,frame:run.fight.frame,render:Godtide.snapshot().renderer,enemy:run.enemies.map(enemy=>enemy.motion?.id),sockets:Godtide.snapshot().sockets})''')
        row['file'] = name + '.png'
        assert row['render'] == 'three-cel' and row['sockets']
        page.screenshot(path=OUT / row['file'])
        ledger.append(row)
        print(name, row['actor'], row['enemy'], flush=True)

    for index, weapon in enumerate(['sword', 'bow', 'ring']):
        snap(weapon + '-01-load', f'begin({index});advance(2,strike)')
        snap(weapon + '-02-contact', f'advance({[3, 1, 8][index]},strike)')
        snap(weapon + '-03-combo', f'advance({[21, 10, 27][index]},strike)')
        snap(weapon + '-04-hold', 'advance(53,strike)')
        direction = 'left' if index == 2 else 'right'
        snap(weapon + '-05-release', 'advance(7,{' + direction + ':true,screenX:1185,screenY:535})')
        snap(weapon + '-06-art', 'advance(24);advance(1,art);advance(5)')
    snap('counter', '''begin(0);const enemy=run.enemies[0];enemy.cd=0;advance(1);advance(36);advance(1,art);advance(7)''')
    snap('execute', '''begin(0);run.wave=7;const boss=run.enemies[0];Object.assign(boss,{crown:true,shellMax:3,shell:0,hp:112,max:2200,x:136,y:10});advance(2);advance(1,art);advance(33)''')
    snap('enemies', '''begin(0);run.wave=2;run.nextWave=-1;run.enemies.length=0;run.inactive=1;advance(1);for(const enemy of run.enemies){enemy.spawn=0;enemy.cd=0};advance(32)''')
    snap('front', '''begin(0);run.enemies=[];run.nextWave=100;run.inactive=-10;run.p.x=0;run.p.y=-60;advance(20,{down:true,screenX:978,screenY:1010});focusHero()''')
    snap('back', '''advance(23,{up:true,screenX:970,screenY:184})''')
    snap('face-pin', '''advance(15,{screenX:1200,screenY:920});advance(36,{screenX:1200,screenY:920})''')
    page.close()
    (OUT / 'frames.json').write_text(json.dumps({'viewport': [1920, 1080], 'frames': ledger, 'errors': errors}, ensure_ascii=False, indent=2), encoding='utf-8')
    assert not errors, errors


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Server, directory=str(STATIC))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader'])
                capture(browser, f'http://127.0.0.1:{server.server_port}/index.html')
                browser.close()
        finally:
            server.shutdown()
