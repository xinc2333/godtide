"""Render actual combat callbacks through Chrome Web Audio at a 60 Hz test clock.
The HTML audio element is modelled by an offline gain feeding the decoded battle MP3.
This measures cue scheduling, not the latency of a speaker or microphone.
"""
from base64 import b64decode
from functools import partial
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import threading
import wave

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / '04-art/13-VFX/tests'))
from motion_capture import SAVES, START, OUTPUT, ReviewServer, Preview

INIT = """
if(sessionStorage.fixture)localStorage.setItem('godtide.sluice.5',sessionStorage.fixture);
const mixed = window.mixed = new OfflineAudioContext(1,24000*6,24000);
window.seconds=0;window.cues=[];window.frames=[];window.bed=[];window.mixTimers=[];
const interval=window.setInterval;
window.setInterval=(f,ms,...args)=>{
 if(ms===50){mixTimers.push(f);return -mixTimers.length}
 return interval(f,ms,...args);
};
const osc=mixed.createOscillator.bind(mixed);
mixed.createOscillator=()=>{
 const unit=osc(),f=unit.frequency,set=f.setValueAtTime.bind(f),end=f.exponentialRampToValueAtTime.bind(f);
 let start;
 f.setValueAtTime=(v,t)=>{start=[t,v];return set(v,t)};
 f.exponentialRampToValueAtTime=(v,t)=>{cues.push([...start,v]);return end(v,t)};
 return unit;
};
window.AudioContext=function(){return new Proxy(mixed,{get(target,key){
 if(key==='currentTime')return seconds;
 if(key==='state')return 'running';
 const value=target[key];
 return typeof value==='function'?value.bind(target):value;
}})};
window.Audio=class {
 constructor(src){this.src=src;this.paused=true;this.level=mixed.createGain();this.level.connect(mixed.destination)}
 get currentTime(){return seconds}
 get volume(){return this.v||0}
 set volume(v){
  this.v=v;this.level.gain.setValueAtTime(v,seconds);
  if(this.src.endsWith('zone1.mp3'))bed.push([seconds,v]);
 }
 play(){
  if(this.paused&&this.src.endsWith('zone1.mp3')){
   const source=mixed.createBufferSource();source.buffer=window.song;
   source.connect(this.level);source.start(seconds);this.source=source;
  }
  this.paused=false;return Promise.resolve();
 }
 pause(){this.source?.stop(seconds);this.paused=true}
};
"""
CLOCK = """async () => {
 const data=await (await fetch('assets/audio/zone1.mp3')).arrayBuffer();
 window.song=await mixed.decodeAudioData(data);
 const origin=performance.now();
 performance.now=()=>origin+seconds*1000;
 let seed=679;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 begin();
 const advance=step;
 let tick=0;
 window.step=(n,hold=false)=>{
  for(let i=0;i<n;i++){
   seconds=++tick/60;
   if(tick%3===0)for(const mix of mixTimers)mix();
   const before=audit.length;
   advance(1,hold);
   frames.push({tick,stage:r.levelState.ticks,events:audit.slice(before)});
  }
 };
}"""
FINISH = """async () => {
 const buffer=await mixed.startRendering(),floats=buffer.getChannelData(0);
 const pcm=Int16Array.from(floats,v=>Math.max(-32767,Math.min(32767,v*32767)));
 let peak=0,bytes='';
 for(const v of floats)peak=Math.max(peak,Math.abs(v));
 for(const v of new Uint8Array(pcm.buffer))bytes+=String.fromCharCode(v);
 return {pcm:btoa(bytes),cues,frames:frames.filter(f=>f.events.length),peak,bed};
}"""


def capture(browser, url, saved, label, out):
    page=browser.new_page(viewport={'width':911, 'height':512}, device_scale_factor=1.5)
    page.add_init_script(INIT)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('console',lambda message:errors.append(message.text) if message.type=='error' else None)
    page.on('response',lambda response:errors.append(response.url) if response.status>=400 else None)
    try:
        page.goto(url,wait_until='networkidle')
        page.wait_for_selector('#start:enabled')
        page.evaluate('value=>sessionStorage.setItem("fixture",value)',saved)
        page.reload(wait_until='networkidle')
        page.wait_for_selector('#start:enabled')
        page.evaluate(START.replace('music:0,sfx:0','music:.55,sfx:.79,musicVol:.55,sfxVol:.79'),False)
        page.wait_for_function('callbacks.length>0', polling=30)
        page.evaluate(CLOCK)
        if label=='bridge':
            page.evaluate("""()=>{
             for(let i=0;i<4;i++){
              until(()=>r.p.drawReady,true);
              if(!i)until(()=>r.fight.hold===30,true);
              step(1);
             }
             step(35);
            }""")
        elif label=='wing':
            page.evaluate("()=>{until(()=>r.levelState.ticks>=84,true);step(42)}")
        else:
            page.evaluate("()=>step(150)")
        report=page.evaluate(FINISH)
        assert not errors,errors
        assert 0<report['peak']<1 and report['bed'][-1][1]>0,report['peak']
        timepoints=[(f['tick'],e['event']) for f in report['frames'] for e in f['events']
                    if e['event'] in ('drawReady','drawCut')]
        report['timing']=timepoints
        for event,start,end in [('drawReady',1290,1670),('drawCut',3020,296)]:
            actual=[round(t*60) for t,a,b in report['cues'] if a==start and b==end]
            expected=[tick for tick,k in timepoints if k==event]
            assert actual==expected,(event,actual,expected)
            if label=='bridge':
                assert len(actual)==4,actual
        if label=='bells':
            sequence=[(round(t*60),a,b) for t,a,b in report['cues'] if (a,b) in [(493,147),(294,988)]]
            assert len(sequence)==2 and sequence[0][0]==0,sequence
            report['bells']=sequence
        with wave.open(str(out/(label+'.wav')),'wb') as wav:
            wav.setparams((1,2,24000,0,'NONE',''))
            wav.writeframes(b64decode(report.pop('pcm')))
        print('PASS',label,timepoints,report.get('bells'),report['peak'],flush=True)
        return report
    finally:
        page.close()


if __name__=='__main__':
    out=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'.cache/mix-audit'
    out.mkdir(parents=True,exist_ok=True)
    saves=json.loads(subprocess.check_output(['node','-e',SAVES],cwd=ROOT))
    build=hashlib.sha256((OUTPUT/'game.js').read_bytes()).hexdigest()
    with ReviewServer(('127.0.0.1',0),partial(Preview,directory=str(OUTPUT))) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
                results={'build':build,'browser':browser.version}
                for key in ['bridge','wing','bells']:
                    results[key]=capture(browser,f'http://127.0.0.1:{server.server_port}/index.html',saves[key],key,out)
                browser.close()
        finally:
            server.shutdown()
    assert hashlib.sha256((OUTPUT/'game.js').read_bytes()).hexdigest()==build
    (out/'audio.json').write_text(json.dumps(results,indent=2),encoding='utf-8')

