// The written music. D Phrygian throughout; numbers are semitones from D.
const beat=text=>Float32Array.from(text.replace(/ /g,''),mark=>({x:1,o:.66,'-':.36})[mark]||0);
const kit=rows=>Object.fromEntries(Object.entries(rows).map(([name,text])=>[name,beat(text)]));
// The tide call: D A Bb A F Eb D, leaning 3+3+4. Every other phrase answers or bends it.
export const PHRASES={
 call:[[0,0],[3,7],[6,8],[10,7],[12,3],[14,1],[16,0]],
 answer:[[0,7],[3,8],[6,10],[10,12],[12,10],[14,8],[16,7],[22,8,.6],[24,7,.7]],
 ebb:[[0,12],[3,10],[6,8],[10,7],[12,8],[14,7],[16,3],[22,1,.8],[24,0]],
 hint:[[0,0,.8],[3,7],[6,8,.9],[16,0,.7],[19,7,.8],[22,1,.9]],
 turn:[[0,8],[3,7],[6,3],[10,1],[12,3],[14,7],[16,8],[20,10,.8],[24,7]],
 press:[[0,12],[2,12,.7],[3,8],[6,7],[8,12],[10,12,.7],[11,8],[14,7],[16,3],[19,1],[22,0],[28,1,.7],[30,3,.8]],
 climb:[[0,0],[2,1,.8],[3,3],[6,7],[8,8],[10,7,.8],[11,8],[14,10],[16,12],[22,13],[24,12],[30,8,.8]]
};
const _=null;
export const LINES={
 pulse:[['call',_,'hint',_],['hint',_,'call',_],[_,'hint',_,'call']],
 theme:[['call',_,'call','ebb'],['call','answer','call',_],['call','turn','call','ebb']],
 lift:[['answer','call','answer','ebb'],['turn','answer','call','ebb'],['answer','ebb','turn','call']],
 lull:[['slow',_,'slow',_],['slow',_,_,'hint'],[_,'hint','slow',_]]
};
export const FORMS=[['pulse','theme','lift','lull'],['pulse','lift','theme','lull'],['theme','pulse','lift','lull'],['pulse','theme','lull','lift']];
export const MAJOR=new Set([1,3,-4,-9]);
const up=[
 kit({kick:'x.....x. ..x.....',anvil:'....x... ....x...',tick:'x.o.x.o. x.o.x.oo',pipe:'...o.... .o....-.',links:'......o. ......x.',drum:'........ ......oo'}),
 kit({kick:'x..x.... ..x..o..',anvil:'....x... ....x..-',tick:'xo.oxo.o xo.oxo.o',pipe:'......o. ...o....',links:'..o..... ..o...x.',drum:'...o.... ...o...o'}),
 kit({kick:'x....... x.x.....',anvil:'....x..- ....x...',tick:'..x...x. ..x...xo',pipe:'o..o.... ......o.',links:'x....... ....o...',drum:'......oo ......o.'})
];
const down=[
 kit({kick:'x...x... x...x.o.',anvilLow:'....x... ....x...',tick:'x-o-x-o- x-o-x-oo',steam:'..x...x. ..x...x.',pipe:'.....o.. ..o.....',drumLow:'x..o..o. ..o..o..'}),
 kit({kick:'x..x..x. x...x...',anvilLow:'....x... ....x..o',tick:'xooxooxo xooxooxo',steam:'..x...x. ..x...x.',pipe:'..o..... .o......',drumLow:'..o..o.. x..o....'}),
 kit({kick:'x...x..o ..x.x...',anvilLow:'....x..- ....x...',tick:'x-x-x-x- x-x-xoxo',steam:'......x. ......x.',pipe:'...o..o. ........',drumLow:'x.....o. x.....oo'})
];
const siege=[
 kit({kick:'x....... ..x.....',anvilLow:'........ x.......',drumLow:'x..x..x. x..x..x.',tick:'..o...o. ..o...o.',links:'....x... ......o.',vent:'........ ....o...'}),
 kit({kick:'x.....x. ........',anvilLow:'........ x.....-.',drumLow:'x.o..x.. x.o..x.o',tick:'o...o... o...o.o.',links:'......x. ...o....',vent:'....o... ........'})
];
const trial=[
 kit({kick:'x..o..x. ..x..o..',anvil:'....x... ....x...',drumLow:'x..x..x. ..x..x..',tick:'x-o-x-o- x-o-x-oo',steam:'..o...o. ..o...o.',links:'.......o .....o..'}),
 kit({kick:'x.....x. x..x....',anvil:'....x..- ....x..o',drumLow:'x..x..xo ..x..xoo',tick:'xooxooxo xooxooxo',steam:'..o...o. ..o...o.',pipe:'...o.... .o......'})
];
const verdict=[
 kit({kick:'x...x... x...x.x.',anvil:'....x... ....x.-o',anvilLow:'..o..... ..o.....',drumLow:'x..x..x. x..x..x.',tick:'xoxoxoxo xoxoxoxo',steam:'..x...x. ..x...x.',links:'......x. ....o...'}),
 kit({kick:'x...x..x x...x...',anvil:'....x..o ....x..x',drumLow:'xx.xx.x. xx.xx.x.',tick:'xooxooxo xooxooxx',steam:'..x...x. ..x...x.',pipe:'...o..o. ...o..o.'})
];
export const FILLS=[kit({drum:'........ o.oox.xx',anvil:'........ ....x..x'}),kit({drumLow:'........ x..x..xx',pipe:'........ ..o.o.oo'}),kit({anvil:'........ x..x.x..',drumLow:'........ o.oo.oxx'})];
const bassUp=[[beat('x.xo..x. x.o.x.o.'),[0,0,0,12,0,0,0,0,0,0,0,0,7,0,0,0]],[beat('x..x..x. x..x..o.'),[0,0,0,0,0,0,12,0,0,0,0,0,0,0,7,0]],[beat('x.o.x.x. ..x.x.o.'),[0,0,0,0,0,0,12,0,0,0,0,0,0,0,0,0]]];
const bassDown=[[beat('xoxoxoxo xoxoxoxo'),[0,0,0,12,0,0,0,0,0,0,0,12,0,0,1,0]],[beat('x.xxx.xx x.xxx.xo'),[0,0,0,0,0,0,12,0,0,0,0,0,0,0,12,1]],[beat('xo.xo.xo xo.xo.xx'),[0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1]]];
const bassSiege=[[beat('x.....x. x.......'),[0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0]],[beat('x..x.... x.....o.'),[0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0]]];
// Short bowed strings: chord-tone index per step, -1 rests.
const bows=[[0,-1,2,1,-1,1,2,-1,0,-1,2,1,-1,1,3,2],[0,1,2,-1,0,1,2,-1,0,1,2,3,2,1,0,-1],[0,-1,-1,1,-1,-1,2,-1,0,-1,-1,3,-1,-1,2,1]];
const roads={
 up:[[0,0,-4,-2,0,0,1,0],[0,0,3,1,0,-4,-2,0],[0,-2,-4,-4,0,-2,1,1]],
 down:[[0,1,0,-2,0,1,-4,1],[0,0,1,1,0,0,-4,-2],[0,1,3,1,0,1,-2,1]],
 siege:[[0,0,0,0,1,1,-2,-2],[0,0,1,1,0,0,-4,1]],
 trial:[[0,0,-4,-4,-2,-2,1,1],[0,0,1,0,-4,-2,1,1]],
 verdict:[[0,1,0,1,-4,-2,1,1],[0,0,3,1,-4,-2,1,3]],
 shore:[[0,0,-4,-4,-2,-2,1,1],[0,0,3,3,-4,-4,1,1]],
 hearth:[[-4,-4,3,3,5,5,0,0],[-4,-4,-2,-2,3,3,0,0]]
};
// lead: instrument family and octave. parts: level per layer, 0 is absent.
export const SCENES={
 menu:{bpm:96,road:roads.shore,lull:true,gain:.53,parts:{deep:.36,pad:.5,glass:.62,lead:.34,swell:.4,far:.3}},
 calm:{bpm:96,road:roads.hearth,lull:true,warm:true,gain:.37,parts:{deep:.18,pad:.62,glass:.4,lead:.5,swell:.26}},
 rest:{road:roads.up,lull:true,gain:.37,parts:{deep:.34,pad:.5,glass:.36,lead:.46,swell:.34}},
 upper:{bpm:112,road:roads.up,kits:up,bass:bassUp,bows,gain:.215,parts:{kick:.42,drums:.86,bass:.3,bowed:.16,bow:.5,lead:1,pad:.3,swell:.3}},
 lower:{bpm:124,road:roads.down,kits:down,bass:bassDown,bows,dark:true,gain:.19,parts:{kick:.4,drums:1.05,bass:.24,bowed:.3,bow:.5,lead:1,pad:.24,horn:.3,swell:.3}},
 warden:{bpm:120,road:roads.siege,kits:siege,bass:bassSiege,bows,dark:true,gain:.168,parts:{kick:.46,drums:1.12,bass:.3,bowed:.5,bow:.36,lead:.8,horn:.7,growl:.4,swell:.24}},
 boss:{bpm:126,road:roads.trial,kits:trial,bass:bassUp,bows,gain:.19,parts:{kick:.42,drums:.86,bass:.28,bowed:.24,bow:.6,lead:1,horn:.46,pad:.3,swell:.2}},
 finale:{bpm:132,road:roads.verdict,kits:verdict,bass:bassDown,bows,gain:.162,parts:{kick:.4,drums:1.05,bass:.23,bowed:.26,bow:.7,lead:1.1,horn:.5,growl:.26,pad:.3,swell:.2}},
 win:{bpm:108,road:[[0,-4,-2,0,-4,-2,0,0]],lull:true,once:'win',bright:true,gain:.47,parts:{deep:.28,pad:.6,glass:.46,lead:.6,swell:.3}},
 dead:{bpm:96,road:[[0,0,-4,-4,1,1,0,0]],lull:true,once:'dead',gain:.58,parts:{deep:.42,pad:.4,glass:.4,lead:.4,swell:.4,far:.3}}
};
export const ENDINGS={
 win:{bars:4,lead:[[0,0],[3,7],[6,8],[10,7],[12,10],[14,12],[16,8],[22,10],[26,12],[32,10],[36,12],[40,13],[44,15],[48,12],[50,16,.8],[52,19,.8],[54,24,.9]],
  horn:[[0,0,16],[16,-4,16],[32,-2,16],[48,0,24]],hits:[[0,'plate',.8],[0,'drumLow',1],[16,'drumLow',.8],[32,'drumLow',.8],[40,'drum',.6],[44,'drum',.7],[46,'drum',.8],[48,'drumLow',1],[48,'plate',1],[48,'kick',1]]},
 dead:{bars:4,lead:[[0,12],[5,8],[10,7],[16,3],[24,1],[36,0]],
  horn:[[0,0,20],[36,-12,28]],hits:[[0,'drumLow',1],[0,'plate',.7],[16,'drumLow',.6],[36,'drumLow',.7]]}
};
