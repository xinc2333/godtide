"""Release checks for displayed benefits, real selection, rerolls and save integrity."""
from pathlib import Path
import json
import subprocess
import argparse
from playwright.sync_api import sync_playwright
from review_test import ROOT, OUTPUT, HUD_METRICS

CHECK = """()=> {
 const $=s=>document.querySelector(s),article=$('#overlay>article');
 const header=['#headline','#subtitle','#buttons'].map(q=>$(q).getBoundingClientRect());
 const overlaps=header.some((r,i)=>i&&r.width>0&&header[i-1].right>r.left+.75);
 const wraps=[...article.querySelectorAll('.pick,.card-effect,.resonance-summary,.blessing-title,.forge-rank-meta,#subtitle')].filter(x=>
    x.scrollWidth>x.clientWidth+2||x.scrollHeight>x.clientHeight+2).map(x=>[x.className,x.scrollWidth,x.clientWidth]);
 const spills=[...article.querySelectorAll('.resonance-progress,.card-effect,.forge-rank-meta')].filter(x=>
    x.getBoundingClientRect().right>x.closest('.pick').getBoundingClientRect().right+.1).map(x=>x.innerText);
 const run=GodtideCore.getState().run;
 return {subtitle:$('#subtitle').innerText,answer:$('#reward-confirm')?.innerText,wraps,spills,overlaps,
     outer:article.scrollWidth-article.clientWidth,hp:run.p.hp,max:run.p.max,shield:run.p.shield,rerolls:run.rerolls,
     cards:run.cards.map(c=>[c.id,c.tier,c.affix]),badge:[...article.querySelectorAll('.pick-refresh-tag')].map(x=>x.innerText)};
}"""
def check(folder):
    data=json.loads(subprocess.check_output(['node','-e',"""
    const {pack}=require('./08-engineering/23-QA/tests/l4_victory.cjs');
    const {Engine,pilot,pick,dt}=require('./02-gameplay/06-Balance/tests/sim.cjs');
    const fixtures={};
    for(const weapon of [0,1]){
      const r=Engine.start(Engine.meta(),weapon,0,679,{mode:'extended'});
      for(let n=0;n<6400;n++){
        if(r.status==='choice'){
          fixtures[[weapon,r.cards.length,Number(r.anvil)].join('-')]=JSON.parse(pack(r));
          if(r.cards.length>=4)break;
          Engine.choose(r,pick(r));continue;
        }
        const input=pilot(r);input.held=!!input.fire&&!r.p.drawReady;
        input.special=input.special&&(!r.p.cd||r.p.clash>0||r.p.reprise>0);
        Engine.tick(r,input,dt)
      }
    }
    process.stdout.write(JSON.stringify(fixtures));
    """],cwd=ROOT))
    rows=[]
    errors=[]
    folder.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
        for w,h,s in [(911,512,1.5),(1920,1080,1)]:
            def record(name):
                page.clock.run_for(240)
                page.evaluate('document.fonts.ready')
                row=page.evaluate(CHECK)
                row.update(view=name,w=w,budget=page.evaluate('('+HUD_METRICS+')()'))
                rows.append(row)
                page.screenshot(path=folder/f'{name}-{w}.png')
                print(w,name,row['subtitle'],row['wraps'],row['spills'],row['overlaps'],row['outer'],flush=True)
                return row
            for name,weapon,ids,stacks,tiers,affixes in [
                ('生命',0,[18,15,17],[16,17],[1,3,3],[2,5,5]),
                ('霜潮',0,[5,4,11],[4,6,8,9],[1,3,2],[5,5,5]),
                ('穿星',1,[5,15,13],[5,4,16,17],[3,3,3],[5,5,5]),
                ('锻纹',1,[],[4,5,6],[],[])]:
                sample=json.loads(json.dumps(data[f'{weapon}-{len(stacks)}-{int(not ids)}']))
                run=sample['run']
                if not ids:
                    run.update(anvil=True,runes=[1,1,0])
                run.update(weapon=weapon,cards=[dict(id=k,tier=0,affix=-1) for k in stacks],
                       choices=[dict(id=k,tier=t,affix=a) for k,t,a in zip(ids,tiers,affixes)],rerolls=2)
                run['p'].update(hp=200,max=225,shield=12)
                sample['meta']['weapon']=weapon
                page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=s)
                page.set_default_timeout(20000)
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.add_init_script("localStorage.setItem('godtide.sluice.5',"+json.dumps(json.dumps(sample,ensure_ascii=False))+");")
                page.clock.install()
                page.goto((OUTPUT/'index.html').as_uri(),wait_until='domcontentloaded')
                page.wait_for_selector('#start:enabled')
                assert page.evaluate('GodtideCore.getState().hasSave')
                page.clock.pause_at(page.evaluate('Date.now()/1000+1'))
                page.evaluate("document.querySelector('#start').click()")
                page.clock.run_for(604)
                page.keyboard.press('1')
                row=record(name)
                assert page.locator('#reward-confirm kbd').evaluate('''e=>{
                   const rect=e.getBoundingClientRect();
                   const front=document.elementFromPoint(rect.left+rect.width*.5,rect.top+rect.height*.5);
                   return front?.closest('.pick-select-state')===e.parentElement;
                }''')
                assert row['answer'] and row['hp']==200 and row['max']==225 and row['shield']==12
                if name=='生命':
                    gain=page.evaluate("(()=>{let c=GodtideCore.getState().run.choices[0];return c.value+c.v})()")
                    assert str(225+gain) in row['subtitle'] and '盾 12/95→12/' in row['subtitle']
                    page.keyboard.press('Enter')
                    after=page.evaluate('GodtideCore.getState().run.p')
                    assert after['hp']==200+gain and after['max']==225+gain and after['shield']==12
                elif name=='霜潮':
                    assert all(x in row['answer'] for x in ['+7','+56','2→3/3','4击冻结','+18%'])
                    page.keyboard.press('Escape')
                    page.keyboard.press('r')
                    page.clock.run_for(599)
                    page.keyboard.press('1')
                    assert not page.locator('#reward-confirm').count()
                    fresh=record('重抽')
                    assert fresh['cards']==row['cards'] and fresh['rerolls']==1 and len(fresh['badge'])==3
                    assert fresh['subtitle']=='已获祝福不变'
                elif name=='穿星':
                    assert '单击附伤' in row['subtitle'] and '→' in row['subtitle']
                else:
                    assert '每支 33 伤' in row['answer']
                page.close()
        b.close()
    (folder/'benefits.json').write_text(json.dumps(dict(rows=rows,errors=errors),ensure_ascii=False,indent=1),encoding='utf8')
    assert not errors,errors
    assert len(rows)==10
    for row in rows:
        assert not (row['wraps'] or row['spills'] or row['overlaps']) and row['outer']<=1 and row['budget']['pass'],row
    print('PASS benefits, no premature changes, frost threshold, shield and reroll')
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('folder',type=Path)
    check(parser.parse_args().folder)
