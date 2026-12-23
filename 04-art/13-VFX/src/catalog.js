const rows={
 S:[
  'windup blade 刃脊蓄光 19 1','slash blade 首斩窄切 19 1','slash blade 折返双带 20 14','heavy blade 压浪宽面 21 16',
  'rushStrike blade 突进延锋 25 19','wave blade 叠浪离刃 21 13','fieldStrike ground 地震裂齿 30 13','heavy ground 回锋旋切 11 13',
  'hold blade 刃槽充填 22 2','drawReady blade 锁齿合拢 22 2','cancel blade 护手退火 22 2','drawCut blade 重切破甲楔 23 17',
  'clash contact 双刃交叉 27 3','counter blade 回潮反切 26 20','reprise blade 追击突刺 28 21','shellBreak contact 剥离甲片 36 23',
  'skill blade 破堤落锋 30 1','skill ground 判定开缝 30 17','leap blade 起跃收束 31 7','ult ground 断海刃柱 31 7',
  'closeIn blade 穿核贯线 32 24','gateFinish core 核心断面 32 5'
 ],
 B:[
  'shot muzzle 锥形膛焰 37 1','shot muzzle 弦轨回扫 38 26','shot muzzle 螺旋曳线 39 27','hit contact 双孔贯穿 37 25',
  'shot muzzle 侧闪曳尾 43 30','split contact 分光岔路 37 13','guided muzzle 逐星弯轨 48 26','beam muzzle 穿日轨束 37 13',
  'hold muzzle 双轨压缩 40 2','drawReady muzzle 准直闭锁 40 2','cancel muzzle 泄压排气 40 2','drawCut muzzle 穿甲长矛 41 29',
  'clash contact 迎击折线 45 3','counter muzzle 回潮穿芯 44 31','reprise muzzle 追击准星 46 32','shellBreak contact 锥形崩片 54 34',
  'skill muzzle 同口分道 48 1','fan contact 近点交汇 48 1','rain ground 星陨收圈 49 7','fieldStrike ground 斜坠贯地 49 7',
  'closeIn muzzle 准直贯核 50 35','gateFinish core 穿出背喷 50 5'
 ],
 R:[
  'cast ring 起咏聚焦 55 1','cast ring 交错弧 56 1','cast ring 环瓣展开 57 39','fieldStrike ground 焚印内爆 55 36',
  'cast ring 拖环旋线 61 41','fieldStrike ground 双曜回爆 55 13','fieldStrike ground 井缘内卷 66 13','fieldStrike ground 残月留印 11 13',
  'hold ring 分层旋入 58 2','drawReady ring 同轴合相 58 2','cancel ring 弧段解锁 58 2','drawCut ring 落印碎甲柱 59 40',
  'clash contact 环面偏折 63 3','counter ring 逆旋截获 62 42','reprise ring 靶心压印 64 43','shellBreak contact 环壳内塌 72 45',
  'skill ring 引力吸流 66 60','fieldStrike ground 折叠脉冲 66 60','ult ring 白昼升起 67 7','hit contact 逐目标贯光 67 7',
  'closeIn ring 环心牵核 68 46','gateFinish core 蚀环闭合 68 5'
 ],
 H:[
  'hit contact 切向星屑','hit contact 压缩冲锥','hit contact 交叉裂纹','hit contact 次生短脉冲',
  'hit contact 留甲凿痕','crumple contact 失衡支架','shellBreak contact 外壳爆裂','hit contact 弱点内闪',
  'barrier chest 拼接护弧','damageBreakdown contact 局部凹陷','damageBreakdown contact 碎盾网格','hurt contact 受创拉线',
  'mend chest 治疗回流','kill ground 残骸落水','elite core 精英散逸','gateFinish core 核心回收'
 ],
 A:[
  'awaken chest 余烬卷起','awaken chest 焚城五瓣','awaken chest 炉心汇刃','awaken chest 寒潮晶枝','awaken chest 永冻棱阵','awaken ground 永冬冰层',
  'awaken chest 电离跳接','awaken chest 雷狱绕击','awaken ground 天罚连网','awaken chest 血泉回流','awaken chest 血契护心','awaken chest 血月开合',
  'awaken chest 金钟护片','awaken chest 铁壁折面','awaken ground 圣域反射','awaken chest 星群三叉','awaken chest 群星漏斗','awaken chest 万星离轨',
  'alloy ground 蒸裂汽柱','alloy ground 奔雷链跳','alloy chest 血铸铆接','tidecall spirit 巡潮发射'
 ],
 W:[
  'land sole 足跟压纹 3','land sole 前掌扇溅 4','land sole 横切水痕 6','land sole 后退掀水 5',
  'dash ground 起脚分水 11 6','dashMove ground 俯冲尾流 13 6','stop sole 急停雾浪 9','perfect ground 穿流空隙 14 6'
 ],
 G:[
  'shutter ground 踏板下压','flow ground 横流卷浪','jetSpray ground 拦弹逆喷','jetHit ground 冲敌水锥','flowCatch ground 接流回卷',
  'arcTrack ground 追踪雷圈','arcLock ground 定点缩圈','arcDrop ground 落雷分叉','crest ground 潮峰预警','surge ground 浪脊尾区','rupture ground 碎瓮冰棱','shrine ground 祭坛升潮'
 ],
 E:[
  'enemyMove hammer 锤头预压 74 61','slam ground 落锤地震 77 61','enemyMove ground 直扑预警 80 65','brake ground 爪痕收刹 83 64',
  'enemyMove lamp 灯芯锁地 86 67','enemyShot lamp 灯口弹焰 87 68','hit contact 肩盾格挡 92 71','technique core 甲缝泄压 95 70',
  'enemyMove wing 翼炮锁定 98 73','enemyShot wing 导弹尾焰 98 73','fault ground 重劈熔沟 99 74','slam ground 砸地扩环 100 75',
  'reverberate wing 换相点火 102 76','bellOuter ground 钟鸣留心 103 76','bellInner ground 二鸣压落 104 76','executable core 核心开锁 107 5'
 ],
 X:[
  'technique core 焦雷回流 42 47','technique chest 余烬热墙 15 48','technique ground 星轨霜锁 46 49','technique ground 血霜暂存 23 50',
  'technique core 断盾延雷 16 51','technique ground 血星拾取 18 52','technique ground 余烬燃轨 67 53','technique ground 霜盾冰棱 14 54'
 ],
 D:[
  'technique wing 断翼卸载 105 77','technique core 灯罩迸裂 90 68','technique core 交翼破盾 101 75','technique core 打断修复 96 72',
  'technique core 禁退钉索 42 29','technique core 开核追击 107 78','technique core 横杆反震 75 62','technique ground 交叉火线 43 30'
 ]
};
export const catalog=Object.freeze(Object.entries(rows).flatMap(([group,items])=>items.map((row,index)=>{
 const [event,anchor,variant,action,mechanic]=row.split(' '),id=group+String(index+1).padStart(2,'0');
 const phase=['hold','drawReady','leap','windup','closeIn'].includes(event)?'follow':event==='enemyMove'?'warning':'release';
 const layer=anchor==='ground'||anchor==='sole'?'floor':'air';
 const geometry=variant;
 return Object.freeze({id,actionId:Number(action)||null,mechanicId:Number(mechanic)||null,event,variant,phase,anchor,target:anchor==='contact'?'surface':layer==='floor'?'plane':'socket',geometry,clock:'simulation',layer,priority:anchor==='contact'||anchor==='sole'||phase==='warning'?2:1,fixture:event+'/'+id});
})));
export const templates=Object.freeze(Object.fromEntries(catalog.map(item=>[item.id,item])));
