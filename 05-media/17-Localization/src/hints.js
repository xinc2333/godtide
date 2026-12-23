import { Strike } from '../../../02-gameplay/06-Balance/src/balance.js';

  const ROOM_NOTES = Object.freeze([
    '金光时用特技迎击，再按一次追击。按住普攻蓄力，松开可消耗 {cost} 潮能破甲。',    '踏入双闸，借横流破甲。雷圈锁定后闪离落点。',
    '迎浪闪避，破除首领护甲。出现处决提示时按特技。',
  ].map(t=>t.replace('{cost}',Strike.chargeCost)));

export { ROOM_NOTES };
