// Colours of the hostile cast. Orange belongs to the player, so no machine wears it:
// every one has gunmetal plates, crimson lamps and a single paint of its own.
import * as T from 'three';
const lamps={lamp:0xff2a3d,glow:0xff665f,core:0xffdccb,glass:0xff2a3d,flare:0xff665f};
export const foes={
 // hazard yellow
 rivet:{...lamps,ink:0x0d1015,hull:0x2b323b,plate:0x55606a,trim:0xa2aaa6,panel:0x414b55,bone:0xcfcfc1,shell:0x6d7880,mark:0xe6a512,edge:0xe6a513},
 // crimson
 hound:{...lamps,ink:0x0f0c11,hull:0x2a2932,plate:0x4b4d59,trim:0xa3a5a9,panel:0x393a45,bone:0xdcd8cb,shell:0x5d5f6b,mark:0xc4162f},
 // gold-green lamp glass
 lantern:{...lamps,ink:0x0c1512,hull:0x2d4339,plate:0x587064,trim:0xb3bba0,panel:0x3c584c,bone:0xe2e0c8,shell:0x7b9384,mark:0xb4cf3f,glass:0xbfe83c,flare:0xf0ff86},
 // violet steel
 plated:{...lamps,ink:0x0c0b15,hull:0x24223a,plate:0x47446a,trim:0xaeabc6,panel:0x393558,bone:0xd6d4e2,shell:0x86839f,mark:0x9468ff,edge:0x7a4fe0},
 // blue-black, gold and crimson
 warden:{...lamps,ink:0x080b14,hull:0x141d34,plate:0x2b3d68,trim:0xc08d34,panel:0x1d2b4e,bone:0x93a6cb,shell:0x32487a,mark:0xd2a136,edge:0xc08d34}
};
// The riveter and the warden share their boiler fittings. A repaint keeps the shape and swaps the pigments.
export function repaint(geo,name){
 const table=new Map(Object.keys(foes.rivet).map(key=>[foes.rivet[key],foes[name][key]])),g=new T.BufferGeometry();
 for(const key of ['position','normal','strand'])g.setAttribute(key,geo.attributes[key]);
 g.setIndex(geo.index);g.boundingBox=geo.boundingBox;g.boundingSphere=geo.boundingSphere;
 const paint=geo.attributes.color.clone(),a=paint.array,unit=paint.normalized?1:255;
 for(let i=0;i<a.length;i+=3){
  const c=table.get(Math.round(a[i]*unit)<<16|Math.round(a[i+1]*unit)<<8|Math.round(a[i+2]*unit));
  if(c!==undefined){a[i]=(c>>16)/unit;a[i+1]=(c>>8&255)/unit;a[i+2]=(c&255)/unit}
 }
 g.setAttribute('color',paint);return g
}
