"""Scenery is drawn over many frames. It must come out identical when other pictures interrupt it or the graphics context is lost."""
import json, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
ENV = next(ROOT.glob('03-*')) / '07-Environment/src'
ENTRY = '''
import {expose,cast,rest,surface} from './kiln.js';import {builders,VIEW} from './sets.js';
const read=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
const run=(act,cut)=>{const m=builders[act](),work=expose(m.S,VIEW,.34,m.mood,{tile:420,lights:6});let i=0,step;while(!(step=work.next()).done)cut?.(i++);return step.value};
window.trial=act=>{
 const plain=read(run(act)),size=plain.length/4;let lit=0,dark=0;
 for(let i=0;i<plain.length;i+=4){if(plain[i+3]>200){lit++;if(plain[i]+plain[i+1]+plain[i+2]<6)dark++}}
 const differ=c=>{const other=read(c);let n=0;for(let i=0;i<plain.length;i+=4)if(Math.abs(plain[i]-other[i])+Math.abs(plain[i+1]-other[i+1])+Math.abs(plain[i+2]-other[i+2])+Math.abs(plain[i+3]-other[i+3])>12)n++;return n/size};
 const prop=()=>{cast(S=>S.box(0,0,0,20,20,20,'#ff8844'),{x:-40,y:-40,w:80,h:80},1);surface(2,64,[1,1,1,1],undefined,3)};
 return {size,lit:lit/size,dark:dark/lit,interrupted:differ(run(act,i=>{if(i%5===2||i===5)prop()})),lost:differ(run(act,i=>{if(i===8)rest()}))};
};'''

with tempfile.TemporaryDirectory() as folder:
    bundle = Path(folder) / 'kiln.js'
    script = "require('esbuild').buildSync({stdin:{contents:process.argv[1],resolveDir:process.argv[2]},bundle:true,format:'iife',target:'es2022',outfile:process.argv[3]})"
    subprocess.run(['node', '-e', script, ENTRY, str(ENV), str(bundle)], cwd=ROOT, check=True)
    code = bundle.read_text('utf-8')
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', headless=True)
    page = browser.new_page()
    page.set_content('<!doctype html>')
    page.add_script_tag(content=code)
    for act in range(3):
        out = page.evaluate('act=>trial(act)', act)
        print(act, json.dumps(out))
        assert out['lit'] > .25 and out['dark'] < .12, out
        assert out['interrupted'] < .001 and out['lost'] < .001, out
    browser.close()
print('PASS scenery survives interruption and a lost graphics context')
