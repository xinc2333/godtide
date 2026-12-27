import { archive } from '../../../02-gameplay/05-Progression/src/rogue-meta.js';

// Marks to aim for on this computer, taken from what simulated voyages score.
const targets=[
 [44000,'深潮主宰'],[38000,'逆潮而上'],[32000,'五印同行'],[27000,'静水行者'],
 [23500,'破闸先锋'],[13000,'深水突围'],[8000,'越过闸卫'],[3000,'初露锋芒']
];

export function localBoard(meta){
 const record=archive(meta).record,best=record?.score||0;
 const entries=targets.map(([best_score,nickname])=>({best_score,nickname,target:true}));
 const self={nickname:'本地最佳',best_score:best,is_self:true,weapon:record?.weapon,aspect:record?.aspect,
  seals:record?.seals,time_sec:record?.time,layer:record?.layer,cleared:!!record?.won};
 const index=entries.filter(entry=>entry.best_score>best).length;
 if(best)entries.splice(index,0,self);
 entries.forEach((entry,offset)=>{entry.rank=offset+1});
 const rival=entries[index-1];
 if(rival)self.next_rival={...rival,gap:rival.best_score-best};
 return {entries,self};
}

export function createLeaderboard(){
 const required=location.origin==='https://games.ailens.art';
 const mock=!required&&window.__GODTIDE_MOCK_API__;
 const config=window.__GODTIDE_API__||window.GODTIDE_API_BASE;
 const base=required?'/godtide':typeof config==='string'?config.replace(/(?:\/api)?\/?$/,''):'';
 const enabled=!!mock||(/^https?:$/.test(location.protocol)&&(required||location.port==='8788'||!!config));
 const state={mode:enabled?'loading':'local',user:null,board:null,enabled,required};
 async function request(path,body,timeout=6000){
  if(!enabled)throw new Error('本地模式不连接排行榜');
  const controller=new AbortController();
  const options={method:body?'POST':'GET',signal:controller.signal,credentials:'same-origin',cache:'no-store'};
  if(body){options.headers={'Content-Type':'application/json'};options.body=JSON.stringify(body)}
  async function send(){
   const response=mock?await mock(path,options):await fetch(base+path,options);
   const data=response instanceof Response?await response.json():response;
   if(!data||typeof data!=='object'||response.ok===false||data.error){
    throw Object.assign(new Error(data?.error||'服务暂不可用'),{status:response?.status});
   }
   return data;
  }
  let clock;
  try{
   return await Promise.race([send(),new Promise((resolve,reject)=>{
    clock=setTimeout(()=>{reject(new Error('连接超时'));controller.abort()},timeout);
   })]);
  }catch(error){
   if(error.status===401||required&&error.status===403)account(null);
   throw error;
  }finally{clearTimeout(clock)}
 }
 function account(user){
  state.user=user;
  state.board=null;
  state.mode=user?user.needs_nickname?'nickname':'online':'guest';
  if(required&&state.mode!=='online')location.replace(base+'/');
 }
 async function identify(){
  const me=await request('/api/auth/me',null,6000);
  if(typeof me.authenticated!=='boolean'||me.authenticated&&!me.user)throw new Error('账号暂不可用');
  account(me.authenticated?me.user:null);
  flush();
 }
 async function connect(){
  if(!enabled)return;
  try{await identify()}catch{state.mode=required?'unavailable':'local';state.user=state.board=null}
 }
 async function refresh(){
  const user=state.user;
  if(state.mode!=='online')return;
  const board=await request('/api/leaderboard?limit=50');
  if(state.user!==user)return;
  if(!Array.isArray(board.entries))throw new Error('榜单暂不可用');
  state.board=board;
  if(board.self)Object.assign(user,{rank:board.self.rank,best_score:board.self.best_score,
   next_rival:board.self.next_rival,best_weapon:board.self.weapon});
 }
 async function rename(nickname){
  const result=await request('/api/profile/nickname',{nickname});
  if(result.user)account(result.user);
  try{await identify()}catch(error){if(!result.user)throw error}
  await refresh().catch(()=>{});
 }
 async function logout(){
  await request('/api/auth/logout',{});
  account(null);
 }
 async function oidc(active){
  const popup=window.open('about:blank','_blank');
  if(!popup)throw new Error('请允许打开登录窗口');
  popup.opener=null;
  try{
   const {poll_id,authorize_url}=await request('/api/auth/oidc/start',{},12000);
   if(!active())return;
   if(!poll_id||new URL(authorize_url).protocol!=='https:')throw new Error('登录地址不可用');
   popup.location.replace(authorize_url);
   const expires=Date.now()+600000;
   while(active()&&Date.now()<expires){
    await new Promise(resolve=>setTimeout(resolve,1800));
    if(!active())return;
    const status=await request('/api/auth/oidc/poll?poll_id='+encodeURIComponent(poll_id),null,12000);
    if(status.status==='authenticated'||status.authenticated){
     if(status.user)account(status.user);else await identify();
     return;
    }
   }
   if(active())throw new Error('登录已超时，请重试');
  }finally{popup.close()}
 }
 // Asks for the token a score needs. Never holds the voyage up: the caller asks again later when it gets none.
 async function start(weapon){
  if(state.mode!=='online')return null;
  try{
   const {run_token}=await request('/api/runs/start',{weapon},4000);
   return typeof run_token==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(run_token)?run_token:null;
  }catch{return null}
 }

 // Finished voyages wait here until the server has answered, also across a reload or a night without a line.
 const shelf='godtide.scores',tickets=new Map();
 const waiting=()=>{try{const list=JSON.parse(localStorage.getItem(shelf));return Array.isArray(list)?list.filter(item=>item?.body?.run_token):[]}catch{return []}};
 const keep=list=>{try{localStorage.setItem(shelf,JSON.stringify(list.slice(-20)))}catch{/* A full disk must not stop the game. */}};
 const settle=(token,answer)=>{keep(waiting().filter(item=>item.body.run_token!==token));tickets.get(token)?.(answer);tickets.delete(token)};
 let sending=null,again=0;
 const mine=()=>state.mode==='online'?waiting().filter(item=>item.user==null||item.user===state.user.id):[];
 function flush(){
  return sending??=(async()=>{
   clearTimeout(again);
   for(let next;next=mine()[0];){
    const {body}=next,user=state.user;
    try{
     const result=await request('/api/runs/submit',body,8000);
     if(!Number.isFinite(result.score)||!result.breakdown)throw new Error('服务暂不可用');
     if(user===state.user){
      state.user={...user,rank:result.new_rank,best_score:result.best_score,next_rival:result.next_rival,
       best_weapon:result.is_new_best?body.weapon:user.best_weapon};
      state.board=null;
     }
     settle(body.run_token,result);
    }catch(error){
     // A clear no is final. Anything else, a dropped line above all, leaves the voyage in the queue.
     if(error.status===400||error.status===409)settle(body.run_token,{error:error.message});
     else break;
    }
   }
  })().finally(()=>{sending=null;if(mine().length)again=setTimeout(flush,20000)});
 }
 // Files a settled voyage. {sent:false} when there is nothing to send; otherwise `done` resolves with the server's answer, however late,
 // and `tried` when the first attempt is over.
 function submit(run){
  const report=run.rogue.report,{metrics}=report;
  if(!run.runToken||!report.score)return {sent:false};
  const done=new Promise(resolve=>tickets.set(run.runToken,resolve));
  keep([...waiting(),{user:state.user?.id??null,at:Date.now(),body:{
   run_token:run.runToken,outcome:metrics.outcome,weapon:metrics.weapon,aspect:metrics.aspect,seals:metrics.seals,layer:metrics.layer,
   kills:metrics.kills,time_sec:metrics.timeSec,parries:metrics.parries,perfect_dodges:metrics.perfectDodges,
   shell_breaks:metrics.shellBreaks,draw_cuts:metrics.drawCuts,damage_taken:metrics.damageTaken,heals_left:metrics.healsLeft
  }}]);
  return {sent:true,done,tried:flush()};
 }
 if(enabled)addEventListener('online',()=>state.mode==='local'?connect():flush());
 return {state,connect,refresh,rename,logout,oidc,start,submit,login:()=>location.assign(base+'/api/auth/openid/login')};
}
