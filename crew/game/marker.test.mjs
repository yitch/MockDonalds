import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const read=name=>readFileSync(new URL(name, import.meta.url),'utf8');
const solo=read('../../index.html'),coop=read('view.js');
const marker=src=>src.slice(src.indexOf('function lightFloor()'),src.indexOf('function drawMapMarker'));
assert.equal(marker(solo),marker(coop));
for(const src of [solo,read('screen.html')]) assert.equal(src.match(/id="youTag"/g)?.length,1);
for(const src of [solo,coop]) assert.equal(src.match(/playerRing\(\);sprite\(s.p.x/g)?.length,1);
for(const script of solo.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(script[1]);
const tag={dataset:{},style:{setProperty(){}}};
const context={multiplayer:false,displayNick:()=>'',labelWidth:(n,size)=>n.length*size*.56,s:{p:{energy:80,hands:[],equipped:"none"}},$:id=>id==='youTag'?tag:{classList:{toggle(){}}}};
vm.runInNewContext(marker(solo),context);
const overlays=src=>src.slice(src.indexOf('function socialOverlay('),src.indexOf('function lightFloor()'));
assert.equal(overlays(solo),overlays(coop));
let cases=0;
for(const nick of ['','Captain Bean','陈小明','WWWWWWWWWWWW']){
 context.displayNick=()=>nick;
for(const [hands,equipped,caption] of [[[],"none",""],[["mop","mop"],"none","Mop"],[["mop","mop"],"mop","✓ Mop"],[["blue","red"],"none","2 items"],[["green","blue"],"green","✓ Green cloth"],[["trayDirty"],"trayDirty","✓ Dirty tray"]]){
 Object.assign(context.s.p,{hands,equipped});
 assert.equal(context.carriedItem(context.s.p),caption);
for(const [w,h] of [[310,150],[380,480],[503,238],[800,400],[982,861],[1260,950]]){
 for(const zoom of [1,1.75]){
  const scale=Math.min(w/576,h/384)*zoom;
  const position=(p,span,max)=>p+(span<=max?(max-span)/2:Math.max(max-span, Math.min(0,max/2-p)));
  for(let row=0;row<12;++row)for(let col=0;col<18;++col){
   const x=position((col+.5)*32*scale,576*scale,w),y=position((row+.5)*32*scale,384*scale,h);
   context.placePlayerTag(x,y,scale,w,h);
   const [l,t,width,height]=['left','top','width','height'].map(k=>parseFloat(tag.style[k]));
   assert(l>=0&&t>=0&&l+width<=w&&t+height<=h);
   assert(t>y+scale*16||t+height<y-scale*16||l+width<x-scale*16||l>x+scale*16,JSON.stringify({w,h,scale,l,t,x,y,row,col}));
   ++cases;
  }
 }
}
}
}
console.log('PASS solo and co-op marker parity and',cases,'camera placements');
