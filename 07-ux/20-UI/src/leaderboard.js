const targets=[
 [27700,'完美极限'],[24000,'无伤速通'],[20000,'动作宗师'],[16000,'破阵高手'],
 [12000,'通关挑战'],[8000,'闸前决战'],[4000,'中段突围'],[1500,'初露锋芒']
];

export function localBoard(meta){
 const best=meta.bestScore||0,record=meta.history.find(item=>item.score===best);
 const entries=targets.map(([best_score,nickname])=>({best_score,nickname,target:true}));
 const self={nickname:'本地最佳',best_score:best,is_self:true,weapon:record?.weapon,
  time_sec:record?.metrics?.timeSec,stage:record?.metrics?.stage,cleared:record?.outcome==='win'};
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
 const results=new WeakMap();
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
 async function start(weapon){
  if(state.mode!=='online')return null;
  try{
   const {run_token}=await request('/api/runs/start',{weapon},1200);
   return typeof run_token==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(run_token)?run_token:null;
  }catch{return null}
 }
 function submit(run){
  if(results.has(run))return results.get(run);
  if(state.mode!=='online'||!run.runToken)return null;
  const user=state.user,metrics=run.finalScore.metrics;
  const pending=request('/api/runs/submit',{
   run_token:run.runToken,outcome:metrics.outcome,weapon:metrics.weapon,stage:metrics.stage,
   kills:metrics.kills,time_sec:metrics.timeSec,parries:metrics.parries,perfect_dodges:metrics.perfectDodges,
   shell_breaks:metrics.shellBreaks,draw_cuts:metrics.drawCuts,damage_taken:metrics.damageTaken,heals_left:metrics.healsLeft
  }).then(result=>{
   if(user!==state.user||!Number.isFinite(result.score)||!result.breakdown)return null;
   state.user={...user,rank:result.new_rank,best_score:result.best_score,next_rival:result.next_rival,
    best_weapon:result.is_new_best?metrics.weapon:user.best_weapon};
   state.board=null;
   return result;
  }).catch(()=>null);
  results.set(run,pending);
  return pending;
 }
 return {state,connect,refresh,rename,logout,oidc,start,submit,login:()=>location.assign(base+'/api/auth/openid/login')};
}
