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

// Run the actual keyboard bindings with deterministic timers for taps and holds.
const bindings=src=>src.slice(src.indexOf('const walkKeys='),src.indexOf("document.addEventListener('pointerdown',stopKeys,true);")+"document.addEventListener('pointerdown',stopKeys,true);".length);
assert.equal(bindings(solo),bindings(coop));
for(const multiplayer of [false,true]){
 const handlers={},addEventListener=(name,fn)=>handlers[name]=fn;
 const elements={jobBoard:{open:true},inspectToggle:{setAttribute(){}},mobileMenu:{setAttribute(){}}};
 const document={addEventListener,documentElement:{dataset:{menu:'closed'}}},steps=[];
 let timer;
 const env={document,window:{addEventListener},multiplayer,session:{},lobby:{},social:{},counter:{},s:{},pending:0,
  $:id=>elements[id],walkToken:0,gesture:null,controlMode(){},setTimeout(fn){timer=fn},clearTimeout(){timer=null},
  move(...d){steps.push(d);return true}};
 vm.runInNewContext(bindings(solo),env);
 const push=(key,opts={})=>handlers.keydown({key,preventDefault(){},target:{tagName:'BODY'},...opts});
 for(const key of ['w','A','s','D','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']){
  push(key);handlers.keyup({key});assert(!timer);
 }
 assert.equal(elements.jobBoard.open,false);
 assert.deepEqual(steps,Array(2).fill([[0,-1],[-1,0],[0,1],[1,0]]).flat());
 push('d');push('d',{repeat:true});timer();handlers.blur();assert(!timer);assert.equal(steps.length,10);
 push('a',{target:{tagName:'INPUT'}});push('w',{ctrlKey:true});push('s',{metaKey:true});
 env.social.open=true;push('a');env.social.open=false;env.counter.open=true;push('d');env.counter.open=false;
 if(multiplayer){env.lobby.open=true;push('w');env.lobby.open=false}
 assert.equal(steps.length,10);
 push('ц',{code:'KeyW'});handlers.visibilitychange();assert(!timer);assert.deepEqual(steps.at(-1),[0,-1]);
}
console.log('PASS desktop keys, repeats, release, focus loss, text fields and modal guards');

// Two quick opposite taps next to the cart must check the second tile after the first reply.
{
 const source=coop.slice(coop.indexOf('let blockedTimer;'),coop.indexOf('function actionLabel('))+
  coop.slice(coop.indexOf('function enqueue('),coop.indexOf("$('reinvite').onclick"));
 const env={session:{},pending:0,queue:Promise.resolve(),s:{p:{x:3,y:6,energy:100}},seq:0,lastSent:0,failed:0,
   leaveBoard(){},$:()=>({}),clearTimeout(){},setTimeout(fn){fn()},
   E:{valid:(_,x)=>x>2},request:async cmd=>cmd,applyState:cmd=>{env.s.p.x+=cmd.x;env.seq++}};
 vm.runInNewContext(source,env);
 env.move(1,0);env.move(-1,0);await env.queue;
 assert.equal(env.s.p.x,3);assert.equal(env.seq,2);assert.equal(env.move(-1,0),false);
 console.log('PASS rapid co-op reversal beside an obstacle');
 const seen=[];
 env.inStation=7;
 env.request=async cmd=>{
  seen.push([cmd.seq,cmd.field]);
  if(seen.length===1)throw Object.assign(Error('Rate limited'),{status:429});
  return {ok:true};
 };
 env.applyState=()=>{env.seq++};
 const press=field=>env.enqueue({op:'pick',job:7,field,choice:1});
 assert.deepEqual(await Promise.all([press('drink'),press('ice')]),[true,true]);
 assert.deepEqual(seen,[[3,'drink'],[3,'drink'],[4,'ice']]);
 console.log('PASS rapid drink selections, one rate-limit retry with stable sequence');
}
{
 const block=src=>src.slice(src.indexOf('function pickRect('),src.indexOf('function counterTarget('));
 assert.equal(block(solo),block(coop));
 const ctx={Q:{editable:j=>!j.locked}};
 vm.runInNewContext(block(coop),ctx);
 for(const [field,xs,y] of [['size',[372,427,482],195],['drink',[192,348],60],['ice',[190,349],336]]){
  const steps=[{field,choices:xs}];
  for(const [i,x] of xs.entries()){
   const hit=ctx.pickAt({},steps,x,y);
   assert.equal(hit.field,field);assert.equal(hit.choice,i);
   assert.equal(ctx.pickAt({locked:true},steps,x,y),null);
  }
 }
 console.log('PASS station hit targets and solo/co-op parity for all seven options');
}

// Exercise the optional local planner without a browser model or a network.
{
 const {E}=await import('./engine.js');
 const planner=solo.slice(solo.indexOf('let localReady='),solo.indexOf('async function checkLocal()'));
 assert(planner.includes('responseConstraint'));
 for(const result of [{intent:'t4',reason:'I want a quiet seat.'},{intent:'invent',reason:'No.'},null]){
  const s=E.create();s.p.nick='PrivateName';E.advance(s,33);
  let destroyed=0,prompt='';
  const LanguageModel={async create(){return {async prompt(input){prompt=input;return JSON.stringify(result)},destroy(){destroyed++}}}};
  const env={s,E,LanguageModel,AbortSignal,document:{hidden:false},peopleBook:{open:false},$:()=>({})};
  await vm.runInNewContext(planner+';localReady=true;thinkLocally()',env);
  assert(!prompt.includes(s.p.nick));assert(prompt.includes('Table 3'));
  assert.equal(destroyed,1);
  assert.equal(s.people[0].strategy,result?.intent==='t4'?'t4':null);
 }
 console.log('PASS simulated on-device planning, input privacy and invalid decision fallback');
}
