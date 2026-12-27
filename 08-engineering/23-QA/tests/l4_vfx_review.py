import json
import threading
from functools import partial
from pathlib import Path
from playwright.sync_api import sync_playwright
from review_test import Preview, ReviewServer, ROOT, OUTPUT

OUT = ROOT / '.cache/review-evidence/stage3'
SETUP = '''() => {
 const core=window.GodtideCore,queue=window.queue=[],events=window.events=[];
 window.requestAnimationFrame=callback=>queue.push(callback);
 core.on('gameplayEvents',batch=>{for(const event of batch.events)events.push({...event,tick:batch.run.fight.frame})});
 window.advance=(steps,input={})=>{
  for(let index=0;index<steps;index++){
   core.sendControls(input);window.clock+=1000/60+.001;
   for(const callback of queue.splice(0))callback(window.clock);
  }
 };
 window.until=(type,input={},limit=100)=>{
  const start=events.length;
  for(let index=0;index<limit;index++){
   advance(1,input);
   if(events.slice(start).some(event=>event.type===type))return;
  }
  throw Error(type+' '+JSON.stringify(events.slice(-10)));
 };
 window.begin=(weapon,place='A1')=>{
  if(core.getState().run||core.getState().court)core.saveAndReturnHome(true);
  core.updateSettings({cinematics:false,quality:'high',music:0,sfx:0,shake:false,assist:false});
  core.startRun(weapon,0);window.clock=performance.now();window.run=core.getState().run;
  // Through the first gate into a fight. The room with the two locks sends a shield and two hounds, the cast of most scenes below.
  {const g=run.rogue,room=g.map[1].find(node=>node.kind==='battle');room.room=place;Object.assign(g,{offer:null,loot:null,next:room.id,phase:'leave'});run.levelState.transition=1}
  run.seed=679;run.elapsed=4;run.p.inv=70;run.p.ult=100;advance(3);
  for(const enemy of run.enemies){enemy.spawn=0;enemy.speed=0;enemy.cd=80;enemy.hp=enemy.max=6000}
  Object.assign(run.p,{x:-130,y:111});
  Object.assign(run.enemies[0],{x:47,y:62});
  events.length=0;advance(4);
 };
 window.strike={attack:true,screenX:1250,screenY:610};
 window.art={special:true,screenX:1250,screenY:610};
 window.ultimate={ult:true,screenX:1170,screenY:610};
}'''


def review(browser, url):
    page = browser.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
    errors, ledger = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
    page.on('response', lambda response: errors.append(response.url) if response.status >= 400 else None)
    page.goto(url, wait_until='networkidle')
    page.wait_for_selector('#start:enabled')
    page.evaluate(SETUP)
    page.wait_for_function('queue.length>0', polling=50)
    OUT.mkdir(parents=True, exist_ok=True)

    def snap(name, commands):
        page.evaluate('() => {' + commands + '}')
        row = page.evaluate('''() => {
         const snapshot=Godtide.snapshot(),canvas=document.querySelector('#world');
         return {viewport:[innerWidth,innerHeight,devicePixelRatio,canvas.width,canvas.height],renderer:snapshot.renderer,
          tick:run.fight.frame,actor:run.p.motion,weapon:run.weapon,events:events.slice(-15),sockets:snapshot.sockets};
        }''')
        assert row['viewport'] == [1920, 1080, 1, 1920, 1080] and row['renderer'] == 'three-cel'
        row['file'] = name + '.png'
        page.screenshot(path=OUT / row['file'])
        ledger.append(row)
        print(name, row['actor'], [event['type'] for event in row['events'][-5:]], flush=True)
        assert not errors, errors

    try:
        snap('01-blade', "begin(0);until('slash',strike);advance(5)")
        snap('02-return', "until('slash',strike);advance(4)")
        snap('03-fracture', "begin(0);run.runes[1]=1;until('skill',art);advance(4)")
        snap('04-rail', "begin(1);run.runes[2]=1;run.volleys=5;until('shot',strike);advance(1)")
        snap('05-tether', "begin(1);advance(63,strike);until('drawCut',{right:true,screenX:1380,screenY:610});advance(2)")
        snap('06-solar', "begin(2);until('cast',strike);advance(4)")
        snap('07-gravity', "advance(20);until('skill',art);advance(6)")
        snap('08-clash', "begin(0);run.enemies[0].cd=0;until('gleam');until('clash',art);advance(5)")
        snap('09-splash', "begin(1);advance(23,{right:true,screenX:1300,screenY:530})")
        snap('10-sluice', "advance(40,{right:true});advance(28,{up:true});until('shutter',{right:true});advance(30);advance(1,{dash:true,left:true});advance(5,{left:true})")
        snap('11-resonance', "GodtideCore.saveAndReturnHome(true);GodtideCore.visitCourt({weapon:2,preset:8});window.run=GodtideCore.getState().court;window.clock=performance.now();events.length=0;advance(19)")
        snap('12-cleave', "begin(0);until('ult',ultimate);advance(11)")
        snap('13-storm', "begin(1);until('ult',ultimate);advance(11)")
        snap('14-eclipse', "begin(2);until('ult',ultimate);advance(13)")
        snap('15-cable', "begin(1,'A3');until('arcTrack',{},400);advance(68);until('arcDrop',{left:true});advance(4)")
    finally:
        print(errors, flush=True)
        (OUT / 'captures.json').write_text(json.dumps({'seed': 679, 'frames': ledger, 'errors': errors}, ensure_ascii=False, indent=2), encoding='utf-8')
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
