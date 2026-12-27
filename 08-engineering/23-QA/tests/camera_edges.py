"""Sample the actual render transform at map corners, including the B7 shrink.
No changes to game source, logic or preview files. Synthetic positional stress.
"""
import argparse
from pathlib import Path
import json
import subprocess
from playwright.sync_api import sync_playwright
from review_test import HUD_METRICS, OUTPUT, ROOT

INIT = r"""(() => {
    const proto=CanvasRenderingContext2D.prototype, original=proto.setTransform;
    proto.setTransform=function(a,b,c,d,e,f){
        if(this.canvas.id==='world'&&a===d&&b===0&&c===0&&e>10&&f>10)window.sceneMatrix=[a,b,c,d,e,f];
        return original.apply(this,arguments);
    };
})();"""
MEASURE = r"""() => {
    const {p,levelState}=GodtideCore.getState().run, canvas=document.getElementById('world');
    const sx=innerWidth/canvas.width,sy=innerHeight/canvas.height;
    const matrix=new DOMMatrix(window.sceneMatrix);
    const q=matrix.transformPoint({x:p.x,y:p.y*.68}),x=q.x*sx,y=q.y*sy;
    const original=matrix.inverse().transformPoint({x:x/sx,y:y/sy});
    const radius=matrix.a*p.r*sx;
    const gaps=[x-radius,innerWidth-x-radius,y-radius*.68,innerHeight-y-radius*.68];
    const boxes=[];
    for(const node of document.querySelectorAll('#hud .meters>.meter,#boss,#actions>span,#cue,#pause,.ammo-note')){
        if(!node.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
        const r=node.getBoundingClientRect();
        if(!r.width||!r.height)continue;
        const dx=Math.max(0,r.left-x,x-r.right),dy=Math.max(0,r.top-y,y-r.bottom);
        boxes.push([node.id||node.dataset.action||node.className,Math.hypot(dx,dy/.68)-radius]);
    }
    boxes.sort((a,b)=>a[1]-b[1]);
    return {stage:levelState.id,world:[p.x,p.y],at:[x,y],radius,edge:Math.min(...gaps),nearest:boxes[0],
      error:Math.hypot(original.x-p.x,original.y/.68-p.y)};
}"""
def run(folder):
    folder.mkdir(parents=True,exist_ok=True)
    saves=json.loads(subprocess.check_output(['node','-e',"""
    const states=require('./08-engineering/23-QA/tests/voyage_saves.cjs').capture();
    process.stdout.write(JSON.stringify({B4:states.B4,B7:states.B7,split:states.split}));
    """],cwd=ROOT))
    rows=[]
    errors=[]
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
        for w,h,dpr in [(911,512,1.5),(1920,1080,1),(1707,960,1.5)]:
            for stage,save in saves.items():
                page=b.new_page(viewport=dict(width=w,height=h),device_scale_factor=dpr)
                page.set_default_timeout(20000)
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.add_init_script(INIT)
                page.add_init_script("localStorage.setItem('godtide.sluice.5',"+json.dumps(save,ensure_ascii=False)+");")
                page.clock.install()
                page.goto((OUTPUT/'index.html').as_uri())
                page.wait_for_selector('#start:enabled')
                page.clock.pause_at(page.evaluate('Date.now()/1000+1'))
                page.evaluate("document.querySelector('#start').click()")
                page.clock.run_for(180)
                page.evaluate("""() => {
                  const r=GodtideCore.getState().run;
                  r.fight.stop=5000;
                  r.elapsed=60;
                  Object.assign(r.p,{hp:25,shield:16,dash:.4,cd:1.3,dashing:0,vx:0,vy:0});
                }""")
                for x,y in [(-1,1),(1,1),(1,-1),(-1,-1)]:
                    page.evaluate("""([x,y,stage])=>{
                      const state=GodtideCore.getState(), r=state.run;
                      const ax=stage==='B4'?610:stage==='split'?480:610,ay=stage==='split'?390:480;
                      Object.assign(r.p,{x:x*(ax-r.p.r),y:y*(ay-r.p.r)});
                      const boss=r.enemies.find(e=>e.crown);
                      if(boss)Object.assign(boss,{x:-x*(ax-boss.r),y:-ay+boss.r,pattern:'slam',wind:.6});
                    }""",[x,y,stage])
                    page.clock.run_for(160)
                    sample=page.evaluate(MEASURE)
                    sample.update(viewport=[w,h,dpr],sample=stage,sign=[x,y],budget=page.evaluate('('+HUD_METRICS+')()'))
                    rows.append(sample)
                    if (x,y)==(-1,1):
                        page.screenshot(path=str(folder/f'{stage}-{w}-edge.png'))
                print('corners',w,stage,'edge',round(min(a['edge'] for a in rows[-4:]),1),'hud',min((a['nearest'] for a in rows[-4:]),key=lambda a:a[1]),flush=True)
                page.close()
        b.close()
    (folder/'corners.json').write_text(json.dumps(dict(rows=rows,errors=errors),indent=1,ensure_ascii=False),encoding='utf8')
    assert not errors,errors
    assert len(rows)==36
    for r in rows:
        assert r['error']<1e-6 and r['nearest'][1]>0 and r['edge']>0 and r['budget']['pass'],r
    print('PASS 36 camera edge samples',min(r['edge'] for r in rows),min(r['nearest'][1] for r in rows),max(r['error'] for r in rows))
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('folder',type=Path)
    run(parser.parse_args().folder)
