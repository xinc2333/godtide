// Reads exported battle notes and prints where voyages end, how long rooms take and what hurts. Usage: node journal_read.cjs file-or-folder...
const fs=require('node:fs'),path=require('node:path');
const files=process.argv.slice(2).flatMap(name=>fs.statSync(name).isDirectory()?fs.readdirSync(name).filter(v=>/^godtide-.*\.json$/.test(v)).map(v=>path.join(name,v)):[name]);
if(!files.length){console.log('没有战报文件');process.exit(1)}
// One player may hand in several files. A voyage counts once, in its latest form.
const all=new Map();
for(const file of files){const book=JSON.parse(fs.readFileSync(file,'utf8'));for(const run of book.runs){const id=book.owner+':'+run.id,old=all.get(id);if(!old||(run.ended||0)>=(old.ended||0))all.set(id,{...run,owner:book.owner,gpu:book.gpu})}}
const runs=[...all.values()],mid=(list,p=.5)=>{const v=list.filter(Number.isFinite).sort((a,b)=>a-b);return v.length?v[Math.min(v.length-1,Math.floor(v.length*p))]:NaN};
const pct=(n,d)=>d?Math.round(100*n/d)+'%':'—',clock=v=>Number.isFinite(v)?Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0'):'—',one=v=>Number.isFinite(v)?v.toFixed(1):'—';
const group=(list,key)=>{const out=new Map();for(const v of list){const k=key(v);if(!out.has(k))out.set(k,[]);out.get(k).push(v)}return out};
for(const [edition,list] of group(runs,v=>v.edition)){
 const win=list.filter(v=>v.result==='win'),dead=list.filter(v=>v.result==='dead');
 console.log('\n== 数值版本 '+edition+' · '+new Set(list.map(v=>v.owner)).size+' 人 · '+list.length+' 局');
 console.log('通关 '+win.length+'，阵亡 '+dead.length+'，放弃 '+list.filter(v=>v.result==='quit').length+'，未打完 '+list.filter(v=>!v.result).length);
 console.log('通关局：战斗与走动 '+clock(mid(win.map(v=>v.time)))+'，含选择 '+clock(mid(win.map(v=>v.real))));
 console.log('\n房间  类型      进入  死亡率  战斗中位秒  同时敌人  出招占比  掉血占比');
 const rooms=list.flatMap(v=>v.rooms.map((q,i)=>({...q,died:v.result==='dead'&&i===v.rooms.length-1})));
 const lost=q=>Object.values(q.hits).reduce((n,v)=>n+v[1],0)/q.life[1];
 for(const [key,rows] of [...group(rooms.filter(q=>['battle','elite','warden','boss'].includes(q.kind)),q=>String(q.layer).padStart(2,'0')+'    '+q.kind.padEnd(8))].sort((a,b)=>a[0]<b[0]?-1:1)){
  const ticks=rows.reduce((n,q)=>n+q.ticks,0);
  console.log(key,String(rows.length).padStart(5),pct(rows.filter(q=>q.died).length,rows.length).padStart(7),one(mid(rows.filter(q=>!q.died).map(q=>q.fight))).padStart(10),one(rows.reduce((n,q)=>n+q.crowd,0)/ticks).padStart(9),pct(rows.reduce((n,q)=>n+q.busy,0),ticks).padStart(9),pct(rows.reduce((n,q)=>n+lost(q),0),rows.length).padStart(9));
 }
 const pain={};for(const q of rooms)for(const [name,v] of Object.entries(q.hits)){const row=pain[name]??=[0,0];row[0]+=v[0];row[1]+=v[1]}
 console.log('\n受伤来源：'+Object.entries(pain).sort((a,b)=>b[1][1]-a[1][1]).slice(0,10).map(([name,v])=>name+' '+v[1]+'（'+v[0]+' 次）').join('，'));
 const ends={};for(const v of dead){const name=v.cause?.label||'未知';ends[name]=(ends[name]||0)+1}
 console.log('致命一击：'+(Object.entries(ends).sort((a,b)=>b[1]-a[1]).map(([name,n])=>name+' '+n).join('，')||'—'));
 const picks=list.flatMap(v=>v.choices.filter(c=>c.type==='boon'));const table={};
 for(const c of picks)for(const name of c.list){const key=name.split('·')[0],row=table[key]??=[0,0];row[1]++;if(c.act==='pick'&&c.took===name)row[0]++}
 const ranked=Object.entries(table).filter(v=>v[1][1]>2).sort((a,b)=>b[1][0]/b[1][1]-a[1][0]/a[1][1]);
 console.log('祝福入选率（出现 3 次以上）：最高 '+(ranked.slice(0,5).map(([n,v])=>n+' '+v.join('/')).join('，')||'—')+'；最低 '+(ranked.slice(-5).map(([n,v])=>n+' '+v.join('/')).join('，')||'—'));
 console.log('每次选择停留中位 '+one(mid(list.flatMap(v=>v.choices.map(c=>c.wait))))+' 秒');
 console.log('\n玩家    局数  最深  帧率  慢帧占比  最长帧  画面');
 for(const [owner,mine] of group(list,v=>v.owner)){
  const f=mine.flatMap(v=>v.rooms.map(q=>q.frames)),n=f.reduce((s,v)=>s+v[0],0),t=f.reduce((s,v)=>s+v[1],0),env=mine[0].env||{};
  console.log(owner,String(mine.length).padStart(5),String(Math.max(...mine.map(v=>v.layer??v.rooms.at(-1)?.layer??0))).padStart(5),one(n/t).padStart(6),pct(f.reduce((s,v)=>s+v[2],0),n).padStart(7),(Math.max(0,...f.map(v=>v[3]))+'ms').padStart(8),' '+(env.screen||[]).join('×')+' '+(env.quality||'')+(env.pad?' 手柄':'')+' '+(mine[0].gpu||''));
 }
}
