import json
import os
import subprocess
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = Path(os.environ.get('GODTIDE_REVIEW_PREVIEW', ROOT / 'dist/preview'))


class ReviewServer(ThreadingHTTPServer):
    # Chromium can open more connections than socketserver's default
    # backlog when fixtures reload and the game fetches art in parallel.
    request_queue_size = 64


class Preview(SimpleHTTPRequestHandler):
    def send_head(self):
        byte_range = self.headers.get('Range', '')
        if not self.path.endswith('.mp4') or not byte_range.startswith('bytes='):
            return super().send_head()
        path = Path(self.translate_path(self.path))
        size = path.stat().st_size
        begin, end = byte_range[6:].split('-', 1)
        start = int(begin or 0)
        stop = min(int(end) if end else size - 1, size - 1)
        self.remaining = stop - start + 1
        self.send_response(206)
        self.send_header('Content-Type', 'video/mp4')
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Length', str(self.remaining))
        self.send_header('Content-Range', f'bytes {start}-{stop}/{size}')
        self.end_headers()
        source = path.open('rb')
        source.seek(start)
        return source

    def copyfile(self, source, outputfile):
        try:
            if not hasattr(self, 'remaining'):
                return super().copyfile(source, outputfile)
            while self.remaining:
                chunk = source.read(min(65536, self.remaining))
                if not chunk:
                    break
                self.remaining -= len(chunk)
                outputfile.write(chunk)
        except (ConnectionResetError, ConnectionAbortedError, BrokenPipeError):
            if not self.path.endswith('.mp4'):
                raise

    def log_message(self, *args):
        pass


SIZES = [(1366, 768), (1920, 1080), (2560, 1440)]
SCALES = [1.5, 1, 1.25]


INIT = '''
if (sessionStorage.fixture) localStorage.setItem('godtide.sluice.5',sessionStorage.fixture);
window.simPad = {index:0, buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]};
window.connected = true;
Object.defineProperty(navigator, 'getGamepads', {value:()=>connected?[simPad]:[]});
window.guardTimes=[];
window.videoDraws=0;
window.playedCuts=[];
window.drawnSkipLabels=[];
window.curtainTones=[];
window.addEventListener('DOMContentLoaded',()=>{
 const context=document.getElementById('world').getContext('2d');
 const drawImage=CanvasRenderingContext2D.prototype.drawImage,fillText=context.fillText;
 CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
  if(source instanceof HTMLVideoElement)videoDraws++;
  return drawImage.call(this,source,...args);
 };
 GodtideCore.on('cinematicSuggested',cut=>playedCuts.push(cut.index));
 context.fillText=function(text,...args){
  if(String(text).includes('跳过'))drawnSkipLabels.push(text);
  return fillText.call(this,text,...args);
 };
 window.addEventListener('animationstart',event=>{
  if(event.animationName==='tide-fade')curtainTones.push(event.target.dataset.tone);
 });
 const overlay=document.getElementById('overlay');
 const observer=new MutationObserver(()=>{
  if(overlay.dataset.guardState==='ready')guardTimes.push(performance.now()-window.lockStart);
 });
 observer.observe(overlay,{attributes:true,attributeFilter:['data-guard-state']});
 const schedule=window.setTimeout;
 window.setTimeout=function(callback,ms,...args){
  if(ms===600&&overlay.dataset.guardState==='locked')window.lockStart=performance.now();
  return schedule(callback,ms,...args);
 };
});
'''

COMPETITIVE = '''
if(sessionStorage.competition){
 const names=window.competitionNames||['归潮','月色与锚','暗礁','白帆','北境','逆流而上抵达深潮裁决池','流火','远帆','深蓝','回澜'];
 const rival={rank:6,nickname:names[5],gap:420,best_score:18240};
 const player={id:17,nickname:null,needs_nickname:true,best_score:17820,best_weapon:1,best_aspect:3,best_seals:0,rank:7,next_rival:rival};
 const calls=window.competitionCalls=[];
 window.mockPlayer=player;
 window.__GODTIDE_MOCK_API__=async(path,options)=>{
  const body=options.body?JSON.parse(options.body):null;
  calls.push({path,method:options.method,body});
  if(path==='/api/auth/me')return {authenticated:true,user:{...player}};
  if(path==='/api/profile/nickname'){
   if(body.nickname==='重名')return Response.json({error:'该昵称已被占用，换一个吧'},{status:409});
   player.nickname=body.nickname;
   player.needs_nickname=false;
   return {ok:true,user:{...player}};
  }
  if(path==='/api/leaderboard?limit=50'){
   const scores=[22050,20200,19600,19100,18800,18240,17820];
   const entries=Array.from({length:50},(_,index)=>{
    const rank=index+1,own=rank===player.rank;
    return {rank,is_self:own,nickname:own?player.nickname:names[index]||'静水阶 '+rank,
     best_score:own?player.best_score:scores[index]||17820-300*(rank-7),weapon:own?player.best_weapon:index%3,
     cleared:rank<15,layer:rank<15?12:9,time_sec:282+index*2,seals:Math.max(0,9-index),aspect:index%3*3};
   });
   return {entries,total_ranked:50,self:{...player,...entries[player.rank-1]}};
  }
  if(path==='/api/runs/submit'){
   const next_rival={rank:2,nickname:names[1],gap:360,best_score:20200};
   Object.assign(player,{best_score:19840,best_weapon:body.weapon,rank:3,next_rival});
   return {score:19840,breakdown:{progress:7100,clear:6000,tech:3240,survival:1800,speed:1700,seals:0},
    best_score:19840,prev_rank:7,new_rank:3,rank_delta:4,is_new_best:true,next_rival};
  }
  if(path==='/api/runs/start'){
   if(window.slowStart)return new Promise(()=>{});
   return {run_token:'test-run-'+body.weapon};
  }
  if(path==='/api/auth/logout')return {ok:true};
  if(path==='/api/auth/oidc/start')return {poll_id:'abc',authorize_url:'https://oidc.example.invalid/authorize'};
  if(path==='/api/auth/oidc/poll?poll_id=abc'){
   if(calls.filter(call=>call.path===path).length===1)return Response.json({status:'pending'},{status:202});
   return {status:'authenticated',user:{...player}};
  }
  throw new Error('Unexpected route '+path);
 };
}
'''


HUD_METRICS = '''function measureGameUI(){
 const shown=x=>x.getClientRects().length&&x.checkVisibility({opacityProperty:true,visibilityProperty:true});
 const find=s=>[...document.querySelectorAll(s)].filter(shown);
 const menu=document.querySelector('#overlay').dataset.menu;
 const page=innerWidth*innerHeight;
 const cover=menu==='cover'&&find('#cover').length>0;
 if(!cover&&!find('#hud').length)return null;
 // The strip with the room number belongs to the fight display too, so it counts.
 const fixed='#vitals,#barrier,#pause,#cue,#boss,.rg-top,.ammo-note,#actions>span,#toast:not(:empty)';
 const parts=find(cover?'.wordmark,#cover button':fixed);
 const boxes=parts.map(x=>x.getBoundingClientRect());
 const label=x=>x.id||x.dataset.action||(x.dataset.weapon!=null?'weapon-'+x.dataset.weapon:
  x.matches('.meters .meter')?'life':x.matches('#boss .meter')?'boss-hp':x.className);
 const overlap=[];
 // Count the entire pause hit area and full Boss box. Include the shield,
 // which sits outside its parent. The other fields fill their own boxes.
 let area=0;
 for(const [i,a] of boxes.entries()){
  area+=a.width*a.height;
  if(a.x<-.5||a.y<-.5||a.right>innerWidth+.5||a.bottom>innerHeight+.5)overlap.push(['outside',label(parts[i])]);
  for(const [j,b] of boxes.slice(0,i).entries()){
   // The shield is a bar along the top edge of the voyage's own block.
   if(parts[i].contains(parts[j])||parts[j].contains(parts[i]))continue;
   if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5)overlap.push([label(parts[i]),label(parts[j])]);
  }
 }
 const boss=!!find('#boss').length,ammo=!!find('.ammo-note').length;
 const charge=!!find('#flux[data-charge]:not([data-charge=idle])').length;
 const fields='.meters>.meter,#pause,#cue,.ammo-note,#actions>span,#boss .boss-name,#boss .meter,#boss .boss-badge,#toast:not(:empty)';
 const items=find(cover?'#cover button':fields).map(label);
 if(charge)items.push('charge');
 const limit=cover?9:boss?10:6+Number(ammo);
 // In a voyage #vitals is one block that also holds the portrait and the five action keys. Measured 2026-12-27 with the room strip:
 // 4.5% in a fight and 5.6% with a boss or an elite at 1366x768 and above (6.5% and 8.5% before), 6.8% and 7.9% at 911x512. The warning line comes and goes.
 const route=!!find('#hud.is-route').length,small=innerWidth<=1100||innerHeight<=620,line=find('#cue').length?small?2.2:1.1:0;
 const maxArea=cover?16:route?(boss?small?8.2:5.8:small?7:5.2)+line:boss?5:2.6;
 const ratio=area/page*100;
 return {scene:cover?'cover':boss?'boss':'fight',items,count:items.length,limit,ratio,maxArea,overlap,
   pass:items.length<=limit&&ratio<=maxArea&&!overlap.length};
}'''

LAYOUT = '''async () => {
''' + HUD_METRICS + '''

 const find=selector=>[...document.querySelectorAll(selector)].filter(item=>item.getClientRects().length);
 await document.fonts.ready;
 await Promise.all(find('img').map(item=>item.decode()));
 await Promise.all(document.querySelector('#overlay').getAnimations({subtree:true}).filter(effect=>effect.effect.getComputedTiming().endTime<4000).map(effect=>effect.finished.catch(()=>0)));
 await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
 const problems=[],bars={};
 const box=element=>element.getBoundingClientRect();
 const label=element=>element.id||element.className||element.innerText?.slice(0,18);
 const viewport={left:0,top:0,right:innerWidth,bottom:innerHeight};
 const fits=(area,rect)=>rect.left>=area.left-.75&&rect.right<=area.right+.75&&rect.top>=area.top-.75&&rect.bottom<=area.bottom+.75;
 for(const root of [document.documentElement,document.body]){
  if(root.scrollWidth>innerWidth||root.scrollHeight>innerHeight||root.scrollLeft||root.scrollTop)problems.push(['page scroll',root.tagName]);
 }
 const menu=document.querySelector('#overlay').dataset.menu;
 if(document.querySelector('#cinema,[data-menu="cinema"]')||document.body.innerText.includes('影厅'))problems.push(['theatre entry',menu]);
 // Icons are printed pictures now, no longer vector drawings: one <img class="glyph"> each, and it has to have arrived.
 const broken=document.body.innerText.match(/.{0,8}(undefined|NaN|\\[object).{0,8}/);
 if(broken)problems.push(['broken text',broken[0]]);
 if(find('svg').some(item=>!item.closest('.hold-key,.rg-chart')&&!item.matches('.print-room')))problems.push(['unexpected SVG',menu]);
 for(const item of find('.glyph'))if(!item.matches('img[data-glyph][aria-hidden="true"][alt=""]')||!item.complete||!item.naturalWidth||!box(item).width)problems.push(['empty glyph',item.dataset.glyph]);
 for(const item of find('.rg-chart image'))if(!item.dataset.glyph||!box(item).width)problems.push(['empty chart sign',item.dataset.glyph]);
 if(document.querySelector('[data-glyph-slot]'))problems.push(['glyph slot left',menu]);
 for(const item of find('#cover .deck button'))if(box(item).right>=innerWidth*.44)problems.push(['cover art',label(item)]);
 for(const entry of find('#rankCard')){
  const rect=box(entry);
  if(!entry.matches('#cover > #rankCard')||rect.left<innerWidth*.8||rect.right>innerWidth-16||rect.top<15||rect.bottom>innerHeight*.12)problems.push(['rank corner',rect.toJSON()]);
 }
 if(document.querySelector('#difficulty')||/退潮|涨潮|难度/.test(document.body.innerText))problems.push(['difficulty',menu]);
 for(const row of find('.rank-row,.rank-record,#rankCard,.special-hot')){
  const children=[...row.children].filter(child=>child.getClientRects().length&&!child.matches('.act-cd-fill'));
  for(const [index,child] of children.entries()){
   if(!fits(box(row),box(child))||child.scrollWidth>child.clientWidth+1)problems.push(['rank layout',label(child),box(child).toJSON(),child.scrollWidth]);
   for(const other of children.slice(0,index)){
    const one=box(other),two=box(child);
    if(Math.min(one.right,two.right)>Math.max(one.left,two.left)+.1&&Math.min(one.bottom,two.bottom)>Math.max(one.top,two.top)+.1)problems.push(['rank overlap',label(child),label(other)]);
   }
  }
 }
 for(const button of find(':is([data-menu="pause"],[data-menu="voyage"]) #buttons>:is(#codex,#manual,#annals,.restart-run)')){
  const icon=button.querySelector('.glyph'),gear=document.querySelector('#pause-settings .glyph');
  if(!icon?.matches('.glyph.ui-icon.pause-icon')||button.querySelectorAll('svg,img').length!==1||!gear||box(icon).width!==box(gear).width||box(icon).height!==box(gear).height)problems.push(['pause icon',label(button)]);
 }
 for(const button of find('#settings,#pause-settings'))if(button.querySelectorAll(':scope > img.settings-cog[data-glyph="ui-settings"]').length!==1)problems.push(['settings gear',menu]);
 for(const image of find('img')){
  const style=getComputedStyle(image);
  const fit=image.matches('.blessing-art-img')?'cover':'contain';
  // An icon decodes in step with the page, so that a redraw never flashes; every other picture may come a frame later.
  if(image.getAttribute('alt')!==''||image.decoding!==(image.matches('.glyph')?'sync':'async')||!image.naturalWidth||style.objectFit!==fit)problems.push(['image',image.src]);
 }
 if(getComputedStyle(document.querySelector('#curtain')).pointerEvents!=='none')problems.push(['curtain input']);
 if(document.querySelector('#skip').hidden!==(GodtideCore.getState().cinematic==null))problems.push(['skip visibility']);
 const compact=innerWidth<=1100||innerHeight<=720;
 for(const element of find('#cover,.deck,#rankCard,.personal-best,.nickname-line,.rank-head,#hud,#hud .panel,.death-banner,#overlay,#overlay>article,#headline,#subtitle,#content,#buttons,.scroll,.currency-bar,.build-context-bar')){
  const rect=box(element);
  if(!fits(viewport,rect)||element.scrollWidth>element.clientWidth+1)problems.push(['overflow',label(element),rect.toJSON(),element.scrollWidth]);
  if(!element.matches('.scroll')&&element.scrollHeight>element.clientHeight+1)problems.push(['height',label(element),element.clientHeight,element.scrollHeight]);
 }
 for(const element of find('.currency-bar,.build-context-bar')){
  const rect=box(element),children=[...element.children].map(box);
  const top=Math.min(...children.map(item=>item.top)),bottom=Math.max(...children.map(item=>item.bottom));
  const extra=rect.height-(bottom-top),twoLines=bottom-top>Math.max(...children.map(item=>item.height))+3;
  const limit=twoLines?(compact?72:84):(compact?44:52);
  if(rect.height>limit||extra>20)problems.push(['bar',label(element),rect.height,extra,limit]);
  bars[element.className]=[+rect.height.toFixed(2),+extra.toFixed(2)];
 }
 // The choose-one strips lean eight degrees and the last one runs off the right edge on purpose.
 // Their bounding boxes overlap although the strips do not, so a strip is measured at half height and its corners are tried along the slant.
 const lean=item=>item.matches('.lk-card')?box(item).height*Math.tan(Math.PI*8/180)/2:0;
 const body=item=>{const rect=box(item),k=lean(item);return k?new DOMRect(rect.x+k,rect.y,Math.min(rect.right-k,innerWidth)-rect.x-k,rect.height):rect};
 const buttons=find('button,input,[role=slider]');
 let gap=Infinity;
 for(const [index,item] of buttons.entries()){
  const rect=body(item),scroll=item.closest('.scroll'),area=scroll?box(scroll):viewport;
  if(rect.height<39.9||rect.width<39.9)problems.push(['small',label(item)]);
  if(!scroll&&!fits(viewport,rect))problems.push(['out of screen',label(item)]);
  for(const other of buttons.slice(0,index)){
   if(scroll!==other.closest('.scroll'))continue;
   const ref=body(other),gx=Math.max(ref.left-rect.right,rect.left-ref.right),gy=Math.max(ref.top-rect.bottom,rect.top-ref.bottom);
   if(gx<-.1&&gy<-.1)problems.push(['overlap',label(item),label(other)]);
   if(gx<=0||gy<=0)gap=Math.min(gap,Math.max(gx,gy));
  }
  if(!fits(area,rect))continue;
  for(const [x,y] of [[rect.width/2,rect.height/2],[7,7],[rect.width-7,7],[7,rect.height-7],[rect.width-7,rect.height-7]]){
   if(!item.contains(document.elementFromPoint(Math.min(rect.x+x+lean(item)*(1-2*y/rect.height),innerWidth-7),rect.y+y)))problems.push(['hit',label(item),x,y]);
  }
 }
 for(const root of find('#cover,#overlay,#hud')){
  const nodes=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let text; text=nodes.nextNode();){
   if(!text.textContent.trim())continue;
   const parent=text.parentElement;
   if(!parent.getClientRects().length)continue;
   const range=document.createRange();range.selectNodeContents(text);
   const scroll=parent.closest('.scroll'),control=parent.closest('button');
   for(const rect of range.getClientRects()){
    if(!rect.width)continue;
    if(!scroll&&!fits(viewport,rect))problems.push(['text',text.textContent,rect.toJSON()]);
    if(control&&!fits(box(control),rect))problems.push(['clipped label',text.textContent,rect.toJSON()]);
    if(scroll&&(rect.left<box(scroll).left-1||rect.right>box(scroll).right+1))problems.push(['scroll text',text.textContent]);
   }
  }
 }
 if(menu==='game'){
  for(const item of find('#hud>*')){
   const rect=box(item);
   if(!fits(viewport,rect)||rect.top<innerHeight*.75&&rect.bottom>innerHeight*.25&&rect.left<innerWidth*.75&&rect.right>innerWidth*.25)problems.push(['hud',label(item),rect.toJSON()]);
  }
 }
 if(gap<7.99)problems.push(['small gap',gap]);
 const ui=measureGameUI();
 if(ui&&!ui.pass)problems.push(['HUD budget',ui]);
 return {menu,problems,bars,gap,ui};
}'''


def layout(page):
    result = page.evaluate(LAYOUT)
    assert not result['problems'], result
    return result


def pad(page, button):
    # A press counts once the game has read it. A fixed 50 ms could fall between two reads on a busy computer.
    for state in [True, False]:
        page.evaluate('''([index,pressed])=>new Promise(done=>{
            const seen=({detail})=>{if(detail.pressed===pressed&&!detail.repeat)finish()};
            const finish=()=>{clearTimeout(late);window.removeEventListener('godtide:gamepad',seen);setTimeout(done,34)};
            const late=setTimeout(finish,900);
            window.addEventListener('godtide:gamepad',seen);
            simPad.buttons[index].pressed=pressed;
        })''', [button, state])


def active(page, selector):
    assert page.evaluate('selector=>document.activeElement.matches(selector)', selector), (selector, page.evaluate('document.activeElement.outerHTML.slice(0,120)'))


def outside(page, menu, destination, drag_from=None):
    layer = page.locator('#overlay')
    assert layer.is_visible() and layer.get_attribute('data-menu') == menu
    point = layer.evaluate('overlay=>[20,4].find(value=>document.elementFromPoint(value,value)===overlay)')
    assert point, menu
    if drag_from:
        page.locator(drag_from).hover()
        page.mouse.down()
        page.mouse.move(point, point, steps=5)
        page.mouse.up()
    else:
        page.mouse.click(point, point)
    assert layer.get_attribute('data-menu') == destination, (menu, destination, layer.get_attribute('data-menu'))
    assert layer.is_hidden() == (destination in ('cover', 'game'))


def fixture(page, data, ready='#start:enabled'):
    page.wait_for_function('window.GodtideCore?.getState().loaded && Array.from(document.images).every(image=>image.complete)')
    page.evaluate('''value=>{
        if(GodtideCore.getState().mode==='play')GodtideCore.setInputBlocked(true);
        sessionStorage.setItem('fixture',value);
    }''', data)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_selector(ready)


def guard_state(page, kind, state):
    layer = page.locator('#overlay')
    seen = layer.evaluate('item=>[item.dataset.guardState,item.dataset.offer,item.dataset.guardMs]')
    assert seen == [state, kind, '600'], seen
    assert page.locator('#overlay > article > *').evaluate_all('items=>items.map(item=>item.id)') == ['headline', 'subtitle', 'content', 'buttons']
    # Three blessings or runes, but only two relics.
    offered = page.evaluate('GodtideCore.getState().run.rogue.offer.items.length')
    assert offered == (2 if kind == 'relic' else 3), (kind, offered)
    assert page.locator('.rg-cards .rg-pick').count() == offered and page.locator('.rg-card .blessing-art-img').count() == offered
    assert page.locator('.rg-pick.is-selected,.rg-confirm').count() == 0


def selection(page):
    return page.evaluate('''() => {
      const {run}=GodtideCore.getState();
      return [run.cards.length,run.runes,run.rogue.relics,run.rerolls,run.rogue.crystals,localStorage.getItem('godtide.sluice.5')];
    }''')


def confirmation(page, kind):
    cards = page.locator('.rg-pick')
    before = selection(page)
    # Must run first. All early inputs go in within one step, so a slow browser cannot let the 600 ms lock run out between them.
    early = page.evaluate('''() => {
        const layer=document.querySelector('#overlay'),from=layer.dataset.guardState;
        if(from!=='locked')return [from];
        for(const type of ['pointerdown','pointerup','click'])layer.dispatchEvent(new PointerEvent(type,{clientX:4,clientY:4,button:0,isPrimary:true,pointerId:1,pointerType:'mouse',bubbles:true,cancelable:true}));
        for(const [key,code] of [['1','Digit1'],['1','Digit1'],['r','KeyR']])for(const type of ['keydown','keyup'])
            (document.activeElement||document.body).dispatchEvent(new KeyboardEvent(type,{key,code,bubbles:true,cancelable:true}));
        const card=document.querySelector('.rg-pick');card.click();card.click();
        return [from,layer.dataset.guardState,!!document.querySelector('.rg-confirm'),layer.dataset.menu];
    }''')
    if early[0] == 'locked': assert early == ['locked', 'locked', False, 'offer'] and selection(page) == before, early
    else: raise AssertionError(f'the lock had run out before the early inputs: {early}')
    page.wait_for_selector('#overlay[data-guard-state="ready"]')
    guard_state(page, kind, 'ready')
    # The first press only selects. It says so on the card, and nothing is taken yet.
    cards.nth(1).click()
    assert page.locator('.rg-pick.is-selected').count() == 1 and cards.nth(1).get_attribute('aria-pressed') == 'true'
    assert page.inner_text('.is-selected .rg-confirm').startswith('再按一次') and selection(page) == before
    result = layout(page)
    capture(page, kind)
    # Esc takes the choice back. It neither takes a card nor leaves.
    page.keyboard.press('Escape')
    guard_state(page, kind, 'ready')
    assert selection(page) == before
    page.click('.btn-exit-muted')
    page.wait_for_selector('#start:text("继续战斗")')
    assert page.evaluate('''() => {
        const saved=GodtideCore.getState().savedRun;
        return saved.status==='choice' && JSON.parse(localStorage.getItem('godtide.sluice.5')).run.status==='choice';
    }''')
    page.click('#start')
    assert page.locator('#overlay').evaluate('layer=>[layer.dataset.guardState,layer.dataset.offer]') == ['locked', kind]
    page.wait_for_selector('#overlay[data-guard-state="ready"]')
    guard_state(page, kind, 'ready')
    assert selection(page)[:5] == before[:5]
    cards.nth(1).click()
    cards.nth(1).click()
    page.wait_for_function('GodtideCore.getState().run.status==="play"')
    after = selection(page)
    assert after[:3] != before[:3] and after[3] == before[3], after[:5]
    return page.evaluate('guardTimes.at(-1)')


def transition(page, data, reduced=False):
    # Through a gate: the room is announced, its number and its tick on the way line are right, and the curtain opens the voyage only.
    fixture(page, data)
    page.emulate_media(reduced_motion='reduce' if reduced else 'no-preference')
    page.click('#start')
    page.wait_for_function('GodtideCore.getState().run?.rogue.layer===1')
    page.wait_for_selector('.rg-title:not([hidden])')
    assert page.inner_text('.lk-room b') == '1' and page.locator('.rg-steps .now').evaluate('item=>[...item.parentElement.children].indexOf(item)') == 0
    assert page.text_content('.rg-title b') == page.inner_text('.rg-where b')
    if reduced: assert page.locator('#curtain').evaluate('element=>getComputedStyle(element).animationName') == 'none'
    else:
        page.wait_for_function('!document.querySelector("#curtain").dataset.tone')
        assert page.evaluate('curtainTones') == ['tide'], page.evaluate('curtainTones')
    page.emulate_media(reduced_motion='no-preference')
    layout(page)


def tier_check(page, data, tiers):
    sample = json.loads(data)
    sample['run']['rogue']['offer']['items'] = [dict(id=index, tier=tier, affix=5) for index, tier in zip([8, 17, 23], tiers)]
    fixture(page, json.dumps(sample))
    page.click('#start')
    page.wait_for_selector('[data-guard-state=ready]')
    cards = page.locator('.rg-card')
    assert cards.evaluate_all('items=>items.map(item=>item.dataset.tier)') == [str(tier) for tier in tiers]
    assert cards.locator('.lk-grade b').all_inner_texts() == [['普通', '稀有', '史诗', '神话'][tier] for tier in tiers]
    # Grades differ in colour and in marks, the words get more room than the picture, and every card can be weighed before one is touched.
    seen = cards.evaluate_all('''items=>items.map(card=>{const box=q=>card.querySelector(q).getBoundingClientRect(),all=card.getBoundingClientRect();
        return {band:getComputedStyle(card.querySelector('.lk-grade')).backgroundColor,marks:card.querySelectorAll('.lk-marks .on').length,
            art:(box('.lk-body').top-all.top)/all.height,figure:parseFloat(getComputedStyle(card.querySelector('.lk-gist b')).fontSize)/parseFloat(getComputedStyle(card.querySelector('p')).fontSize),
            open:['.lk-gist','p','.rg-bond','.rg-next'].every(q=>card.querySelector(q)?.checkVisibility())}})''')
    assert [card['marks'] for card in seen] == [tier + 1 for tier in tiers] and len({card['band'] for card in seen}) == len(set(tiers)), seen
    assert all(card['open'] and card['art'] <= .32 and card['figure'] >= 2 for card in seen), seen
    for key in [None, '2']:
        if key:
            page.keyboard.press(key)
            assert page.is_visible('.is-selected .rg-confirm') and page.is_visible('.is-selected .lk-more')
        layout(page)


def watch_loss(page):
    page.evaluate('''() => {
        const check=window.loss={frames:0,early:false},core=GodtideCore;
        core.on('tick',run=>{
            if(run.status!=='dead')return;
            if(!check.frames){
                check.start=document.timeline.currentTime;
                check.frozen=JSON.stringify(run);
                check.saved=JSON.parse(localStorage.getItem('godtide.sluice.5')).run===null;
                check.paused=core.setPaused(true);
                check.cause=run.fatalCause;
                check.amount=run.events.find(event=>event.type==='hurt').value;
            }
            const banner=document.querySelector('.death-banner'),rect=banner.getBoundingClientRect();
            check.frames++;
            check.early||=core.getState().mode!=='play'||!document.getElementById('overlay').hidden||JSON.stringify(run)!==check.frozen||
                !banner.innerText.includes('潮压失能')||!banner.innerText.includes(check.cause.label)||
                !rect.width||rect.left<0||rect.right>innerWidth||rect.top<0||rect.bottom>innerHeight;
        });
        core.on('modeChanged',({mode})=>{
            if(mode==='end')check.ms=document.timeline.currentTime-check.start;
        });
    }''')


def verify_loss(page):
    result = page.evaluate('''() => {
        const {frames,early,ms,saved,paused,cause,amount}=loss;
        return {frames,early,ms,saved,paused,cause,amount};
    }''')
    assert result['frames'] >= 2 and not result['early'] and not result['paused'], result
    assert result['saved'] and result['ms'] >= 1049, result
    cause = result['cause']
    assert cause['amount'] == result['amount'] and 0 < len(cause['label']) <= 10, result
    assert page.is_hidden('.death-banner') and cause['label'] in page.inner_text('#subtitle')
    assert page.inner_text('#headline') == '沉入潮底' and page.inner_text('#buttons .primary') == '再次启程'
    print('PASS fatal feedback', result, flush=True)


def clock_guard(page, kind):
    page.clock.install(time=1700000000000)
    page.clock.pause_at(1700000010000)
    page.keyboard.press('Enter')
    def attack():
        for key in ['2', '2', 'Enter', 'Space', 'Escape', 'r']:
            page.keyboard.press(key)
        page.evaluate('''() => {
            for(const control of ['confirm','cancel','back'])window.dispatchEvent(new CustomEvent('godtide:gamepad',{detail:{control,pressed:true}}));
            for(const button of document.querySelectorAll('#overlay button'))button.click();
        }''')
        guard_state(page, kind, 'locked')

    page.mouse.move(230,230)
    page.mouse.down()
    page.keyboard.down('1')
    before = selection(page)
    attack()
    page.clock.run_for(599)
    attack()
    assert before == selection(page)
    page.clock.run_for(1)
    guard_state(page, kind, 'ready')
    # Whatever was held down when the lock ended must not count as a press.
    page.mouse.up()
    page.keyboard.down('1')
    page.keyboard.up('1')
    guard_state(page, kind, 'ready')
    page.mouse.down()
    page.mouse.move(450,230)
    page.mouse.up()
    guard_state(page, kind, 'ready')
    if kind == 'boon':
        page.keyboard.press('r')
        fresh = selection(page)
        assert fresh[3] == before[3] - 1 and fresh[:3] == before[:3]
        guard_state(page, kind, 'ready')
        before = fresh
    page.keyboard.press('2')
    assert page.locator('.rg-pick.is-selected').get_attribute('data-pick') == '1' and selection(page)[:5] == before[:5]
    page.keyboard.press('Escape')
    guard_state(page, kind, 'ready')
    page.keyboard.press('2')
    page.keyboard.press('Enter')
    assert selection(page)[:3] != before[:3]
    page.clock.resume()


def controller_guard(page, data):
    fixture(page, data)
    page.click('#start')
    page.evaluate('simPad.buttons[0].pressed=true')
    page.wait_for_selector('[data-guard-state=ready]')
    guard_state(page, 'boon', 'ready')
    page.evaluate('connected=false')
    page.wait_for_timeout(70)
    page.evaluate('connected=true')
    page.wait_for_timeout(70)
    guard_state(page, 'boon', 'ready')
    page.evaluate('simPad.buttons[0].pressed=false')
    page.wait_for_timeout(70)
    before = selection(page)
    pad(page, 15)
    active(page, '[data-pick="1"]')
    pad(page, 0)
    assert page.locator('.rg-pick.is-selected').get_attribute('data-pick') == '1' and selection(page) == before
    pad(page, 1)
    guard_state(page, 'boon', 'ready')
    # Without a choice there is nothing to take back: the page stays and says what can be done.
    pad(page, 1)
    guard_state(page, 'boon', 'ready')
    assert page.inner_text('#toast') and selection(page) == before
    pad(page, 3)
    assert selection(page)[3] == before[3] - 1
    pad(page, 0)
    pad(page, 0)
    page.wait_for_function('GodtideCore.getState().run.status==="play"')
    assert selection(page)[0] == before[0] + 1


def pressure(page, data):
    # The fullest voyage there can be: every blessing, every relic, all runes.
    sample = json.loads(data)
    sample['meta'].update(ash=750, core=6, talents=[1, 2, 3, 4, 1, 2, 0, 1])
    fixture(page, json.dumps(sample))
    page.click('#talents')
    layout(page)
    page.click('.btn-danger')
    active(page, '#buttons .primary')
    outside(page, 'reset', 'talents')
    assert page.evaluate('GodtideCore.getState().meta.talents.some(rank=>rank>0)')
    page.click('.btn-danger')
    page.click('.btn-danger')
    assert page.evaluate('GodtideCore.getState().meta.talents.every(rank=>rank===0)')
    page.keyboard.press('Escape')
    page.click('#start')
    page.wait_for_selector('[data-guard-state=ready]')
    page.keyboard.press('1')
    assert page.evaluate('GodtideCore.getState().run.sets.every(count=>count>=8)')
    layout(page)
    page.keyboard.press('1')
    page.wait_for_function('GodtideCore.getState().run.status==="play"')
    page.keyboard.press('Escape')
    page.wait_for_selector('#overlay[data-menu="voyage"]')
    layout(page)
    page.keyboard.press('e')
    page.wait_for_selector('.lk-build')
    assert page.locator('.rg-school').count() == 6 and page.locator('.rg-chip.boon').count() > 40
    print('PASS a full build', layout(page)['menu'], flush=True)


def playing(page, index):
    page.wait_for_function('''index=>{
        const video=document.querySelector('#cinema-stage video');
        return GodtideCore.getState().cinematic===index && video?.currentSrc.endsWith('/cuts/'+index+'.mp4') &&
          video.videoWidth>=1920 && video.videoHeight>=1080 && video.currentTime>0 && !video.paused &&
          video.checkVisibility({opacityProperty:true,visibilityProperty:true});
    }''', arg=index)
    assert page.evaluate('playedCuts') == [index] and page.evaluate('videoDraws') == 0
    assert page.locator('#cinema-stage video:visible').count() == 1
    assert page.evaluate('''index=>{
        const skip=document.querySelector('#skip');
        const buttons=[...document.querySelectorAll('button')].filter(item=>item.getClientRects().length);
        const rect=skip.getBoundingClientRect();
        return GodtideCore.getState().cinematic===index && buttons.length===1 && buttons[0]===skip &&
          skip.innerText.includes('跳过') && !drawnSkipLabels.length && !skip.disabled && rect.top<innerHeight/4 &&
          rect.left>innerWidth/2 && skip.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
    }''', index)
    assert not page.is_visible('#overlay') and not page.is_visible('#hud')


def capture(page, name):
    directory = os.environ.get('GODTIDE_REVIEW_SHOTS')
    if directory and page.viewport_size == {'width': 1920, 'height': 1080}:
        page.wait_for_timeout(210)
        page.screenshot(path=Path(directory) / (name + '.png'))


def retired(page, data):
    # A save from before 2026-12-27 with a run of the fixed fourteen rooms: it opens, says once what happened, and keeps what was earned.
    fixture(page, data)
    page.wait_for_selector('#toast:not(:empty)')
    assert '养成和设置全部保留' in page.inner_text('#toast') and page.inner_text('#start') == '开始战斗'
    earned = page.evaluate('()=>{const {meta,savedRun}=GodtideCore.getState();return [meta.ash,meta.core,savedRun]}')
    was = json.loads(data)['meta']
    assert earned == [was['ash'], was['core'], None], earned
    assert page.evaluate('JSON.parse(localStorage.getItem("godtide.sluice.5")).run===null')
    page.evaluate('sessionStorage.removeItem("fixture")')
    page.reload(wait_until='domcontentloaded')
    page.wait_for_selector('#start:enabled')
    page.wait_for_timeout(200)
    assert not page.inner_text('#toast')


def competition(page, stress):
    page.add_init_script(COMPETITIVE)
    page.evaluate('sessionStorage.competition="true"')
    page.reload(wait_until='domcontentloaded')
    page.wait_for_selector('#overlay[data-menu="nickname"]')
    active(page, '#nickname')
    outside(page, 'nickname', 'nickname')
    page.keyboard.press('Escape')
    assert page.is_visible('#nickname') and not page.is_visible('#cover')
    active(page, '#nickname')
    assert page.inner_text('#headline') == '创建竞技昵称'
    assert page.is_disabled('#saveNickname') and page.get_attribute('#nickname', 'maxlength') == '12'
    layout(page)
    capture(page, 'nickname')
    page.keyboard.type('A')
    assert page.is_disabled('#saveNickname') and page.inner_text('.nickname-count') == '1 / 12'
    page.fill('#nickname', '不合法!')
    assert page.is_disabled('#saveNickname') and page.get_attribute('#nickname', 'aria-invalid') == 'true'
    page.fill('#nickname', '重名')
    page.keyboard.press('Enter')
    page.wait_for_selector('#nicknameHint:text("已被占用")')
    layout(page)
    page.fill('#nickname', '静水玩家与逆流而上的同伴')
    page.click('#saveNickname')
    page.wait_for_selector('#rankCard[data-mode="online"]')
    paths = page.evaluate('competitionCalls.map(call=>call.path)')
    assert paths == ['/api/auth/me', '/api/profile/nickname', '/api/profile/nickname', '/api/auth/me', '/api/leaderboard?limit=50'], paths
    assert page.inner_text('.rank-badge') == '#7' and page.inner_text('.rank-link') == '全服榜'
    steel = page.locator('.rank-badge').evaluate('badge=>getComputedStyle(badge).backgroundColor')
    layout(page)
    page.click('#rankCard')
    page.wait_for_selector('.rank-list [data-rank="50"]', state='attached')
    assert page.inner_text('#headline') == '全服排行榜' and page.locator('.rank-list .rank-row').count() == 50
    assert page.locator('.rank-list .rank-arm .arm').count() == 50
    assert page.get_attribute('.rank-record .rank-arm .arm','src') == page.get_attribute('.rank-row.is-self .arm','src')
    assert '静水玩家与逆流而上的同伴' in page.inner_text('#subtitle')
    assert all(text in page.inner_text('.personal-best') for text in ['#7','17,820','#6','逆流而上抵达深潮裁决池','420'])
    medals = page.locator('.rank-number').evaluate_all('items=>items.slice(0,3).map(item=>getComputedStyle(item).backgroundColor)')
    assert len(set(medals + [steel])) == 4
    assert page.inner_text('#subtitle .rank-close') == '×' and page.is_visible('#subtitle #logout')
    assert page.inner_text('#subtitle #logout') == '退出登录'
    assert page.inner_text('.rank-row.is-self .rank-name small') == '我'
    assert page.evaluate('''() => {
        const list=document.querySelector('.rank-list'),self=list.querySelector('.is-self');
        return list.matches('.has-more') && getComputedStyle(list).scrollbarWidth==='thin' && list.scrollHeight>list.clientHeight && self.dataset.rank==='7' &&
            self.offsetTop>=list.scrollTop && self.offsetTop+self.offsetHeight<=list.scrollTop+list.clientHeight;
    }''')
    layout(page)
    capture(page, 'leaderboard')
    page.keyboard.press('PageDown')
    assert page.evaluate('document.querySelector(".rank-list").scrollTop>0')
    layout(page)
    page.locator('.rank-list').evaluate('list=>list.scrollTop=list.scrollHeight')
    page.wait_for_selector('.rank-list:not(.has-more)')
    page.click('.rank-close')
    active(page, '#rankCard')
    assert not page.evaluate('competitionCalls.some(call=>call.path==="/api/auth/logout")')
    page.click('#rankCard')
    page.click('#rename')
    outside(page, 'nickname', 'nickname', '#nickname')
    outside(page, 'nickname', 'leaderboard')
    page.click('#rename')
    page.fill('#nickname', '静水战士')
    page.click('#saveNickname')
    page.wait_for_selector('.rank-row.is-self .rank-name:text("静水战士")')
    page.keyboard.press('Escape')
    active(page, '#rankCard')
    page.click('#rankCard')
    page.click('#logout')
    page.wait_for_selector('#rankCard[data-mode="guest"]')
    assert '网易 OpenID 登录' in page.get_attribute('#rankCard','aria-label') and page.is_hidden('.rank-badge')
    layout(page)
    for selector in ['#start','#rankCard']:
        page.click(selector)
        outside(page, 'login', 'login')
        assert page.inner_text('#openid') == '使用网易 OpenID 登录'
        assert page.inner_text('#oidc') == '备用 LENS OIDC 登录'
        assert not page.locator('input').count()
        layout(page)
        if selector == '#start':
            capture(page, 'login')
            page.keyboard.press('Escape')
    if stress:
        page.evaluate('window.open=()=>({location:{replace:url=>window.authorize=url},close(){}})')
        page.click('#oidc')
        page.wait_for_selector('#rankCard[data-mode="online"]')
        assert page.evaluate('authorize') == 'https://oidc.example.invalid/authorize'
        assert page.evaluate('competitionCalls.filter(call=>call.path.startsWith("/api/auth/oidc/poll")).length') == 2


def review(browser, url, width, height, scale, fixtures):
    viewport = {'width': round(width / scale), 'height': round(height / scale)}
    page = browser.new_page(viewport=viewport, device_scale_factor=scale)
    errors = []
    page.on('request', lambda request: errors.append(request.url) if '/api/' in request.url else None)
    page.on('console', lambda entry: errors.append(entry.text) if entry.type == 'error' else None)
    page.on('pageerror', lambda error: errors.append(error.stack))
    page.on('response', lambda response: errors.append(response.url) if response.status >= 400 else None)
    # A reload breaks off the films, the music and the pictures being fetched ahead. A picture that is missing still answers 404 above.
    page.on('requestfailed', lambda request: errors.append((request.url, request.failure)) if not (request.failure == 'net::ERR_ABORTED' and request.url.partition('?')[0].endswith(('.mp4', '.mp3', '.webp'))) else None)
    page.set_default_timeout(15000)
    key = page.keyboard.press
    click = page.click
    stress = (width, scale) == (1366, 1.5)
    try:
        print('Checking Chromium', width, height, scale, viewport, flush=True)
        page.add_init_script(INIT)
        page.goto(url, wait_until='domcontentloaded')
        page.wait_for_selector('#start:enabled')
        page.wait_for_load_state('networkidle')
        assert page.evaluate('[innerWidth,innerHeight,devicePixelRatio]') == [*viewport.values(), scale]
        assert page.locator('button:visible').evaluate_all('items=>items.map(item=>item.id||item.dataset.weapon)') == ['rankCard','0','1','2','rig-aspect','rig-seals','start','talents','settings']
        assert page.locator('#cover nav button').count() == 2 and not page.locator('#cover-hints,#leaderboard').count()
        assert page.locator('#cover nav button > img.ui-icon').count() == 2
        assert page.locator('#rankCard .rank-link img.ui-icon').count() == 1
        assert page.locator('.deck > *').evaluate_all('items=>items.map(item=>item.id||item.className||item.tagName).join()==="wordmark,arms,rig,depart,NAV" && items.every((item,index)=>!index||items[index-1].getBoundingClientRect().bottom<=item.getBoundingClientRect().top)')
        assert page.locator('#arms .arm-role small').all_inner_texts() == ['近战横扫','远程穿透','聚怪牵引']
        assert page.inner_text('#start') == '开始战斗' and page.get_attribute('#rankCard','data-mode') == 'local'
        assert page.inner_text('#rankCard') == '本地榜' and page.is_hidden('.rank-badge')
        first = layout(page)
        capture(page, 'local')
        key('Tab')
        key('Shift+Tab')
        active(page, '#settings')
        page.mouse.wheel(0, 720)
        layout(page)
        click('#rankCard')
        assert page.inner_text('#headline') == '本地榜' and page.locator('.rank-list .rank-row').count() == 8
        assert all(text in page.inner_text('.personal-best') for text in ['未上榜','3,000','首登榜单'])
        assert page.is_visible('.rank-close') and not page.locator('#logout').count()
        layout(page)
        outside(page, 'leaderboard', 'leaderboard', '#headline')
        outside(page, 'leaderboard', 'cover')
        active(page, '#rankCard')
        click('#rankCard')
        key('Escape')
        active(page, '#rankCard')
        pad(page, 5)
        assert page.get_attribute('[data-weapon="1"]', 'aria-pressed') == 'true'
        key('1')
        click('#talents')
        currency = layout(page)['bars']['currency-bar']
        assert page.locator('#training,#codex').count() == 2
        assert page.locator('.talent-icon').count() == 8
        click('#workshop')
        assert page.locator('#training,#codex').count() == 2
        assert page.locator('.gear-icon').count() == 9
        layout(page)
        key('PageDown')
        for tab, cards in [('#aspects', '.rg-aspect'), ('#seals', '.rg-seal'), ('#annals', '.rg-mark')]:
            click(tab)
            # The weapon forms are shown one weapon at a time, so nine forms are three pages of three.
            assert page.locator(cards).count() == {'.rg-aspect': 3, '.rg-seal': 8, '.rg-mark': 12}[cards]
            layout(page)
            if tab == '#aspects':
                for turn in (lambda: key('e'), lambda: pad(page, 5)):
                    before = page.inner_text('.rg-aspect')
                    turn()
                    assert page.locator(cards).count() == 3 and page.inner_text('.rg-aspect') != before
                    layout(page)
        # The logbook keeps milestones, library and voyages on separate pages.
        key('e')
        assert page.locator('.lk-shelf').count() == 8
        layout(page)
        key('e')
        assert not page.locator('.rg-mark,.lk-shelf').count()
        layout(page)
        outside(page, 'annals', 'cover')
        active(page, '#talents')
        click('#talents')
        click('#codex')
        layout(page)
        key('PageDown')
        assert page.locator('.codex-school-card').count() == 6 and page.locator('.codex-weapon-card').count() == 3
        outside(page, 'codex', 'talents')
        active(page, '#codex')
        outside(page, 'talents', 'cover')
        active(page, '#talents')
        click('#settings')
        layout(page)
        assert page.locator('[data-setting="filmVol"]').is_visible()
        assert page.get_by_text('过场动画', exact=True).is_visible()
        volume = page.locator('[data-setting="musicVol"]')
        volume.focus()
        pad(page, 15)
        assert volume.input_value() == '56'
        key('ArrowDown')
        active(page, '[data-setting="sfxVol"]')
        click('#manual')
        # The guide has three pages; the shoulder buttons turn them.
        for cards in ('.gd-hand', '.gd-plate', '.gd-plate'):
            assert page.locator(cards).count() == 6
            layout(page)
            pad(page, 5)
        key('PageDown')
        click('#buttons .primary')
        click('[data-bind="attack"]')
        layout(page)
        pad(page, 1)
        active(page, '[data-bind="attack"]')
        assert '请按键' not in page.inner_text('#content')
        click('[data-bind="attack"]')
        outside(page, 'remap', 'manual')
        active(page, '#buttons .primary')
        outside(page, 'manual', 'settings')
        active(page, '#manual')
        outside(page, 'settings', 'settings', '[data-setting="musicVol"]')
        outside(page, 'settings', 'cover')
        active(page, '#settings')
        # The board is a board. The only way into a game is the main button.
        click('#rankCard')
        assert not page.locator('.personal-best button').count()
        key('Escape')
        click('#start')
        assert page.evaluate('GodtideCore.Media.CINEMATICS.map(cut=>cut.index)') == [0, 1]
        playing(page, 0)
        if scale == 1.5:
            click('#skip')
        elif scale == 1.25:
            pad(page, 1)
        else:
            key('Escape')
        page.wait_for_function('GodtideCore.getState().run?.rogue?.phase==="reward"')
        assert not page.locator('#cinema-stage').count() and page.evaluate('videoDraws') == 0
        assert page.is_hidden('#skip') and page.locator('.rk-skill').count() == 5 and page.is_visible('.rk-face')
        assert 'tide' in page.evaluate('curtainTones')
        assert page.evaluate('(({renderer,stage,total})=>[renderer,stage,total])(Godtide.snapshot())') == ['three-cel', 0, 12]
        assert page.is_visible('#life') and page.is_visible('.lk-room') and not page.locator('#beat').count()
        page.evaluate('()=>{const {p}=GodtideCore.getState().run;p.hp=Math.floor(p.max*.30);p.ult=51}')
        page.wait_for_selector('.rk-skill[data-skill="heal"].urgent')
        assert page.is_visible('.panel.is-critical') and page.locator('.bar-trail').count() == 2
        page.wait_for_function('document.querySelector(\'.rk-skill[data-skill="ult"] b\').textContent==="51%"')
        key('f')
        page.wait_for_selector('.rk-skill[data-skill="heal"].urgent', state='detached')
        assert not page.is_visible('.panel.is-critical')
        page.keyboard.down('d')
        page.wait_for_function('Godtide.snapshot().x>10')
        page.keyboard.up('d')
        page.mouse.move(430, 260)
        page.mouse.down()
        page.wait_for_function('Godtide.snapshot().attack>0')
        page.mouse.up()
        layout(page)
        key('Escape')
        page.wait_for_selector('#overlay[data-menu="voyage"]')
        layout(page)
        assert page.locator('#buttons button').count() == 6 and page.locator('.rg-chart .stop').count() > 20
        assert not page.locator('#training,#cinema').count()
        key('e')
        assert page.is_visible('.lk-build')
        layout(page)
        key('q')
        if stress:
            click('.restart-run')
            active(page, '#buttons .primary')
            layout(page)
            outside(page, 'abandon', 'voyage')
        for selector, menu in [('#pause-settings','settings'), ('#manual','manual'), ('#annals','annals')]:
            click(selector)
            outside(page, menu, 'voyage')
            active(page, selector)
        outside(page, 'voyage', 'game')
        assert not page.evaluate('GodtideCore.getState().paused') and page.is_visible('#hud')
        key('Escape')
        click('#pause-settings')
        click('#manual')
        key('Escape')
        active(page, '#manual')
        key('Escape')
        active(page, '#pause-settings')
        page.get_by_text('保存并返回', exact=True).click()
        saved = page.evaluate('GodtideCore.getState().savedRun.time')
        page.wait_for_function('curtainTones.includes("ember")')
        assert page.locator('#arms button:disabled').count() == 3
        assert page.inner_text('#start') == '继续战斗'
        layout(page)
        click('#settings')
        click('.btn-danger')
        active(page, '#buttons .primary')
        outside(page, 'abandon', 'settings')
        outside(page, 'settings', 'cover')
        click('#talents')
        click('#training')
        key('Escape')
        layout(page)
        click('#content [data-weapon="1"]')
        page.keyboard.down('j')
        page.wait_for_function('Godtide.snapshot().shots>0')
        page.keyboard.up('j')
        key('Escape')
        click('#buttons .btn-back')
        active(page, '#training')
        key('Escape')
        assert page.evaluate('GodtideCore.getState().savedRun.time') == saved
        locks = []
        for kind in ['boon', 'rune', 'relic']:
            fixture(page, fixtures[kind])
            click('#start')
            locks.append(confirmation(page, kind))
            page.wait_for_selector('#hud')
        assert min(locks) >= 600, locks
        if stress:
            controller_guard(page, fixtures['boon'])
            pressure(page, fixtures['heavy'])
        unlocked = json.loads(fixtures['boon'])
        unlocked['run'] = None
        unlocked['meta'].update(unlocked=2, difficulty=2)
        unlocked['settings']['cinematics'] = False
        fixture(page, json.dumps(unlocked))
        assert page.evaluate('GodtideCore.getState().meta.difficulty===0 && GodtideCore.getState().meta.unlocked===0')
        layout(page)
        click('#start')
        page.wait_for_selector('#hud')
        assert page.evaluate('GodtideCore.getState().run.difficulty===0 && !!GodtideCore.getState().run.rogue')
        page.evaluate('''() => {
            const {run}=GodtideCore.getState();
            Object.assign(run.fight,{stop:300,hold:15});
            Object.assign(run.p,{ult:50,holdTime:.25,drawReady:0,clash:.2,cd:2.7,cdMax:4});
        }''')
        # The voyage display has no energy bar any more. Holding to charge fills the attack key, and an arc with the release mark is drawn around the hero.
        page.wait_for_selector('#flux[data-charge="charging"]', state='attached')
        page.wait_for_selector('.rk-skill[data-skill="attack"].charging')
        assert not page.locator('#hold').count()
        assert page.inner_text('.special-hot .act-name') == '迎击!' and page.inner_text('.special-hot .act-cd') == '2.7s'
        layout(page)
        page.evaluate('''() => {
            const {run}=GodtideCore.getState();
            run.fight.hold=20;
            Object.assign(run.p,{drawReady:1,holdTime:run.fight.hold/60});
        }''')
        page.wait_for_selector('#flux[data-charge="ready"]', state='attached')
        page.evaluate('''() => {
            const {run}=GodtideCore.getState();
            run.fight.hold=30;
            run.p.holdTime=.5;
        }''')
        page.wait_for_selector('#flux[data-charge="full"]', state='attached')
        assert page.locator('.rk-skill[data-skill="attack"].charging').evaluate('item=>+getComputedStyle(item).getPropertyValue("--v")') >= .99
        assert not page.locator('#hold').count()
        layout(page)
        for tiers in [(0, 1, 2), (1, 2, 3)]:
            tier_check(page, fixtures['boon'], tiers)
        transition(page, fixtures['gate'])
        if stress:
            transition(page, fixtures['gate'], reduced=True)
        for name in ['B7', 'finish0', 'finish1', 'finish2', 'loss']:
            if width != 1366 and name in ['finish1', 'finish2']:
                continue
            sample = json.loads(fixtures[name])
            sample['settings']['cinematics'] = True
            fixture(page, json.dumps(sample))
            if name == 'loss':
                watch_loss(page)
            click('#start')
            if name == 'B7':
                page.wait_for_selector('#boss')
                assert page.evaluate('(({stage,total})=>[stage,total])(Godtide.snapshot())') == [12, 12]
                assert page.inner_text('.boss-name') == '炽翼裁决者'
            elif name == 'loss':
                page.wait_for_selector('#overlay[data-menu="voyage"][data-outcome="loss"]')
                verify_loss(page)
                layout(page)
                click('#buttons .primary')
                page.wait_for_selector('#hud')
            else:
                playing(page, 1)
                key('Escape')
                page.wait_for_selector('#overlay[data-menu="voyage"][data-outcome="win"]')
                assert not page.locator('#cinema-stage').count() and page.evaluate('videoDraws') == 0
                assert page.evaluate('playedCuts') == [1]
                assert page.inner_text('#headline') == '潮退了' and page.is_hidden('#skip')
                saved = page.evaluate('JSON.parse(localStorage.getItem("godtide.sluice.5"))')
                assert saved['run'] is None and saved['meta']['rogue']['wins'] == saved['meta']['wins'] == 1
                assert saved['meta']['rogue']['history'][0]['outcome'] == 'win' and not saved['meta']['history']
                layout(page)
                # The report fills the screen, so there is nothing beside it to press.
                key('Escape')
                page.wait_for_selector('#cover:not([hidden])')
                assert page.inner_text('#start') == '开始战斗'
            layout(page)
        for name in ['fight', 'choice', 'finish'] if stress else ['fight']:
            retired(page, fixtures['old'][name])
        competition(page, stress)
        if stress:
            page.evaluate('sessionStorage.removeItem("competition")')
            fixture(page, fixtures['boon'])
            clock_guard(page, 'boon')
        assert not errors, errors
        print('PASS Chromium', width, height, scale, 'cover 7, backdrop, drag, auth, Top 50, tiers 4, page overflow 0, gap', first['gap'], 'currency [height, extra]', currency, 'locks', [round(v) for v in locks], flush=True)
    finally:
        if errors:
            print(errors)
        page.close()


if __name__ == '__main__':
    fixtures = json.loads(subprocess.check_output(['node', Path(__file__).with_name('voyage_saves.cjs'), '--fixtures'], cwd=ROOT))
    fixtures['old'] = json.loads((ROOT / '08-engineering/23-QA/data/old-saves.json').read_text('utf-8'))
    with ReviewServer(('127.0.0.1', 0), partial(Preview, directory=str(OUTPUT))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader'])
                for width, height in SIZES:
                    for scale in SCALES:
                        review(browser, f'http://127.0.0.1:{server.server_port}/index.html', width, height, scale, fixtures)
                browser.close()
        finally:
            server.shutdown()
