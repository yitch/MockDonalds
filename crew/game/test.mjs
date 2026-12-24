import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from './api.js';
import {Q,E} from './engine.js';
import {create,tick,join,snapshot,act} from './room.js';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync('drizzle/0000_sparkling_gladiator.sql','utf8'));
const db={prepare(s){const stmt=sql.prepare(s);return {bind(...args){return {async run(){return {meta:stmt.run(...args)}},async first(){return stmt.get(...args)}}}}},async batch(arr){return Promise.all(arr.map(a=>a.run()))}};
let now=10000000;
async function send(body,token='',headers={},status=200){
 const req=new Request('https://unit.test/crew',{method:'POST',headers:{'x-crew-session':token,'x-crew':'1',origin:'https://unit.test','content-type':'application/json',...headers},body:JSON.stringify(body)});
 const resp=await api(req,db,now);const data=await resp.json();
 assert.equal(resp.status,status,body.op+' '+JSON.stringify(data).slice(0,100));return data
}
const h=await send({op:'create'}), r=h.room,poll={op:'poll',room:r};
assert(!JSON.stringify(sql.prepare('SELECT * FROM rooms').get()).includes(h.token));
assert(!JSON.stringify(sql.prepare('SELECT * FROM rooms').get()).includes(h.invite));
const g=await send({op:'join',invite:h.invite});
assert.equal(g.me,1);assert.equal(g.room,r);assert.notEqual(g.token,h.token);
await send({op:'join',invite:h.invite},'',{},403);
await send(poll,'',{},403);
await send(poll,g.token,{origin:'https://other.test'},403);
await send(poll,g.token,{'content-type':'text/plain'},415);
await send({...poll,padding:'x'.repeat(520)},g.token,{},400);
const x=await send({op:'create'});await send(poll,x.token,{},403);
const claim={op:'claim',room:r,seq:1,job:3};
await send({...claim,score:5000},h.token,{},400);
await send({...claim,job:'3'},h.token,{},400);
await send({op:'step',room:r,seq:1,x:4,y:0},h.token,{},400);
// Either player can win a concurrent claim. Use a fresh room for the race
// so the subsequent mop pickup always starts next to the cleaning cart.
const raceHost=await send({op:'create'});
const raceGuest=await send({op:'join',invite:raceHost.invite});
const pair=await Promise.all([raceHost,raceGuest].map(p=>send({...claim,room:raceHost.room},p.token)));
assert.equal(pair.filter(a=>a.ok).length,1);
assert.equal((await send(claim,h.token)).ok,true);
assert.equal((await send(claim,g.token)).ok,false);
await send(claim,h.token,{},409);
now+=300;
const take={op:'use',kind:'collect',item:'mop',station:'cart',room:r,job:3,seq:2};
assert.equal((await send(take,g.token)).ok,false);
assert((await send(take,h.token)).ok);
const seen=await send(poll,g.token);assert.equal(seen.other.p.hands[0],'mop');assert.equal(seen.s.staged.cart.mop,0);assert.equal(seen.s.p.inv.mop,0);
assert(!JSON.stringify(seen).includes(h.token));assert(!JSON.stringify(seen).includes(h.invite));
await send({op:'step',room:r,x:1,y:0,seq:3},h.token,{},429);
now+=500;await send({op:'step',room:r,x:1,y:0,seq:3},h.token);
const guest=await send(poll,g.token);assert.equal(guest.other.p.x,4);
now+=500;const res=await send({op:'use',room:r,job:3,seq:4,kind:'act',station:'spill',item:''},h.token);assert(!res.ok);assert.equal(res.s.spill,1);
now+=46000;const recovered=await send(poll,g.token);
assert.equal(recovered.other.online,false);assert.equal(recovered.s.staged.cart.mop,1);assert.equal(recovered.q.jobs[2].owner,undefined);
now+=500;await send({op:'leave',room:r,seq:3},g.token);await send(poll,g.token,{},403);
await send({op:'leave',room:r,seq:5},h.token);await send(poll,h.token,{},403);
now+=3601000;await send({...poll,room:x.room},x.token,{},403);
console.log('PASS session isolation, invite reuse, request size, origin, authority, replay, concurrent claims, shared inventory, movement, rate, disconnect, closure, expiry');
function execute(room,i,cmd){now+=300;tick(room,now);room.players[i].seen=now;const r=act(room,i,cmd,now);assert(r.ok,JSON.stringify(cmd)+' '+r.feedback)}
function doStep(room,i){
 const {s,q}=snapshot(room,i,now),o=Q.objective(q,s);
 if(!o)return false;if(o.kind==='wait')return true;
 const path=Q.route(s,E,o.station);
 if(path.length&&o.kind!=='wait'){execute(room,i,{op:'step',x:path[0][0]-s.p.x,y:path[0][1]-s.p.y})}
 else execute(room,i,{op:'use',job:q.active.jobId,kind:o.kind,item:o.item||'',station:o.station||''});
 return true;
}
for(const jobs of [[3,6],[1,4],[5,2],[1,2]]){
 const room=create(now);join(room,now);jobs.forEach((job,i)=>execute(room,i,{op:'claim',job}));
 for(let t=0;t<120;t++){
  const a=doStep(room,0),b=doStep(room,1);if(!a&&!b)break;
 }
 assert.equal(room.q.completed,2,JSON.stringify(jobs)+' '+JSON.stringify(room.q.jobs));assert.equal(room.s.score,room.players[0].points+room.players[1].points);assert(room.players.every(p=>p.points>0));console.log('PASS concurrent job pair',jobs,room.s.score);
}
const own=await send({op:'create'}),fresh=await send({op:'invite',room:own.room,seq:1},own.token);
await send({op:'join',invite:own.invite},'',{},403);
const member=await send({op:'join',invite:fresh.invite});
now+=400;
await send({op:'invite',room:own.room,seq:1},member.token,{},403);
for(const seq of [2,3]){
 now+=350;
 const code=await send({op:'invite',room:own.room,seq},own.token);
 const staff=await send({op:'join',invite:code.invite});
 assert.equal(staff.me,seq);assert.equal(staff.others.length,seq);
 assert(!JSON.stringify(staff).includes(code.invite));
}
now+=350;
await send({op:'invite',room:own.room,seq:4},own.token,{},409);
now+=47000;
const invite2=await send({op:'invite',room:own.room,seq:4},own.token);
await send({op:'poll',room:own.room},member.token,{},403);
assert.equal((await send({op:'join',invite:invite2.invite})).me,1);
console.log('PASS replacement invites, host-only access, stale session revocation');
const concurrent=await send({op:'create'});
const joinPrompt={op:'join',invite:concurrent.invite};
const originalSend=async()=>api(new Request('https://unit.test/crew',{method:'POST',headers:{'x-crew':'1',origin:'https://unit.test','content-type':'application/json'},body:JSON.stringify(joinPrompt)}),db,now);
assert.deepEqual((await Promise.all([originalSend(),originalSend()])).map(r=>r.status).sort(),[200,403]);
const day=create(now);join(day,now);execute(day,0,{op:'claim',job:3});
for(let i=0;i<3;i++){
 now+=500000;tick(day,now);assert(day.s.done);assert.equal(day.s.t,(i+1)*480);
 if(i<2)execute(day,1,{op:'next'});
}
assert(!act(day,1,{op:'next'},now).ok);
console.log('PASS simultaneous invite redemption and shared shift rollover');

// Counter jobs require a claimed ticket and the right appliance.
const kitchens=create(now);
join(kitchens,now);
const get=(i)=>snapshot(kitchens,i,now);
function travel(room,i,station){
 const {s}=snapshot(room,i,now);
 for(const [x,y] of Q.route(s,E,station)){
  const p=room.players[i].p;
  execute(room,i,{op:'step',x:x-p.x,y:y-p.y});
 }
}
function refillCmd(s,item){
 const {round,col,depth,ends}=Q.layout(s,item);
 const moves=Q.goods[item].pipe?[ends[col]]:depth===2?[col,col,5,4,3]:[col,5,3];
 return {op:'restock',round,item,moves};
}
const firstOrders=Q.meals(kitchens.q).map(m=>m.orderId);
assert.deepEqual(firstOrders,[101,102,103]);
assert.deepEqual(Q.meals(kitchens.q).map(m=>m.parts[1].name),['Small fries','Medium fries','Large fries']);
assert.equal(Q.meals(kitchens.q)[1].parts[2].name,'Lemon soda · no ice');
assert(Q.meals(kitchens.q)[1].parts.some(p=>p.type==='fork'));
for(let round=0;round<4;round++){
 const orderId=101+round;
 const meal=Q.meals(kitchens.q).find(m=>m.orderId===orderId);
 const i=round%2,packer=1-i;
 const pull=choice=>({op:'cook',job:meal.id,choice});
 execute(kitchens,packer,{op:'claim',job:meal.id});
 travel(kitchens,packer,'assembly');
 assert(!act(kitchens,packer,pull(0),now).ok);
 execute(kitchens,packer,pull(3)); // Napkin before the food is ready.
 assert(!act(kitchens,packer,pull(3),now).ok);
 for(const slot of [1,2,0]){
 const ticket=get(i).q.jobs.find(j=>j.id===meal.parts[slot].job);
 const type=ticket.type;
 kitchens.players[packer].seen=now;
 const job=ticket.id;
 const command=choice=>({op:'cook',job,choice});
 assert.equal(act(kitchens,i,command(0),now).ok,false);
 execute(kitchens,i,{op:'claim',job});
 assert.equal(act(kitchens,1-i,command(0),now).ok,false);
 const path=Q.route(get(i).s,E,ticket.target);
 if(path.length)assert.equal(act(kitchens,i,command(0),now).ok,false);
 for(const [x,y] of path){
  const p=get(i).s.p;execute(kitchens,i,{op:'step',x:x-p.x,y:y-p.y});
 }
 const before=get(i).points;
 const current=()=>Q.activeJob(get(i).q);
 const steps=Q.recipe(ticket).steps;
 if(type==='cold')assert.deepEqual(steps.slice(-4).map(t=>t.label),['Take lid','Fit lid','Add straw','Place on shelf']);
 if(type==='hot')assert.deepEqual(steps.slice(-3).map(t=>t.label),['Take lid','Fit lid','Place on shelf']);
 for(let idx=0;idx<steps.length;idx++){
  const t=steps[idx];
  assert.equal(current().prep.index,idx);
  const supply=Q.needsStock(current(),t);
  if(supply&&Q.stockState(kitchens.s,supply).count===0){
   const wrong=command(t.choices.indexOf(t.label));
   assert(!act(kitchens,i,wrong,now).ok);
   assert.equal(current().prep.index,idx);assert.equal(current().prep.start,null);
   execute(kitchens,i,refillCmd(kitchens.s,supply));
   assert.equal(current().prep.index,idx);
  }
  if(type==='burger'&&idx===1){
   const flip=current().prep.start;
   assert.equal(flip,now);
   execute(kitchens,i,command(0));
   assert.equal(current().prep.start,flip);
   now=flip+Math.floor(t.ms*.7);
  }else if(t.ms){
   const energy=get(i).s.p.energy,otherEnergy=get(1-i).s.p.energy;
   execute(kitchens,i,command(0));execute(kitchens,i,command(0));
   assert.equal(get(i).s.p.energy,energy);
   assert.equal(current().prep.index,idx);
   execute(kitchens,i,command(0));now+=t.ms;
   tick(kitchens,now);
   const after=Math.max(0,energy-({hot:5,cold:0,fries:8,burger:10})[type]);
   assert.equal(get(i).s.p.energy,after);
   assert.equal(current().prep.failed,true);
   assert.match(current().prep.note,type==='cold'?/overflowed/:/energy/);
   tick(kitchens,now+50);tick(kitchens,now+100);
   execute(kitchens,i,command(0));
   assert.equal(get(i).s.p.energy,after);
   assert.equal(get(1-i).s.p.energy,otherEnergy);
   assert.equal(current().prep.failed,false);
   assert.equal(current().prep.index,idx);
   execute(kitchens,i,command(0));now+=Math.floor(t.ms*.7);
  }else if(t.choices.length>1){
   execute(kitchens,i,command(t.choices.findIndex(k=>k!==t.label)));
   assert.equal(current().prep.index,idx);
  }
  execute(kitchens,i,command(t.choices.indexOf(t.label)));
 }
 assert.equal(current().closed,true);
 if(type==='fries'||type==='burger'||type==='cold'){
  const item=type==='burger'?'sauce':type==='fries'?type:round===0?'cola':'lemon';
  assert.equal(current().prep.drawn,item);
 }

 assert(get(i).points>before);
 assert.equal(get(1-i).s.score,get(i).s.score);
 assert.equal(act(kitchens,i,command(0),now).ok,false);
 assert.equal(meal.parts[slot].state,'ready');
 assert.equal(Q.meals(kitchens.q).length,3);
 kitchens.players[packer].seen=now;
 execute(kitchens,packer,pull(slot));
 assert.equal(meal.parts[slot].state,'packed');
 assert(!act(kitchens,packer,pull(slot),now).ok);
 }
 if(meal.parts.length===5){
  assert(!act(kitchens,packer,pull(0),now).ok);
  execute(kitchens,packer,pull(4));
 }
 assert.equal(kitchens.q.served||0,round);
 execute(kitchens,packer,pull(6));
 assert.equal(kitchens.q.served,round+1);
 assert(!act(kitchens,packer,pull(6),now).ok);
 assert(!Q.meals(kitchens.q).some(m=>m.orderId===orderId));
 assert.equal(Q.meals(kitchens.q).length,3);
}
assert.equal(kitchens.q.completed,16);
assert.equal(kitchens.s.score,kitchens.players.reduce((sum,p)=>sum+p.points,0));
console.log('PASS 12 products + 4 handoffs, timed cooking, two players pulling in parallel, no early or duplicate handoff');

const tired={energy:3},late={type:'burger',prep:{start:1000,index:0,misses:0}};
assert.equal(Q.expireOrder(late,tired,5899),false);
assert.equal(Q.expireOrder(late,tired,5900),true);
assert.equal(tired.energy,0);
assert.equal(Q.expireOrder(late,tired,6000),false);
assert.equal(late.prep.misses,1);
console.log('PASS lid order, per-player injuries, energy floor, cold overflow, early stop and timeout deduplication');

// Optional names and timed reactions are scoped to a seat. Polling cannot replay a bubble.
{
 now+=3700000;
 const host=await send({op:'create',nick:'Yi Chiao'});
 const guest=await send({op:'join',invite:host.invite,nick:'小陈'});
 const room=host.room,watch={op:'poll',room};
 assert.equal(guest.other.p.nick,'Yi Chiao');
 assert.equal((await send(watch,host.token)).other.p.nick,'小陈');
 const rename={op:'rename',room,seq:1,nick:'Jo-Anne'};
 for(const nick of ['\u202Eabc','<img>',null,{},'name\n','1234567890123','  ','hello\u200B'])
  await send({...rename,nick},host.token,{},400);
 await send({...rename,seat:1},host.token,{},400);
 const renamed=await send(rename,host.token);
 assert.equal(renamed.s.p.nick,'Jo-Anne');
 assert.equal(renamed.other.p.nick,'小陈');
 const say={op:'say',room,seq:2,code:2};
 now+=500;
 for(const code of [-1,8,'👋',false,2.1,{}])await send({...say,code},host.token,{},400);
 await send({...say,until:now+999999},host.token,{},400);
 const said=await send(say,host.token);
 assert(said.ok);assert.equal(said.s.p.speech.until,now+5000);
 await send(say,host.token,{},409);
 const got=await send(watch,guest.token);
 assert.equal(got.other.p.nick,'Jo-Anne');assert.equal(got.s.p.speech,null);
 assert.equal(got.other.p.speech.code,2);assert.equal(got.s.score,0);
 assert.equal(got.s.t,0);assert(!got.q.started);assert.equal(got.s.p.energy,100);
 now+=300;
 assert.equal((await send({...say,seq:3},host.token)).ok,false);
 now+=4800;
 assert.equal((await send(watch,guest.token)).other.p.speech,null);
 assert.equal((await send({...rename,nick:'',seq:4},host.token)).s.p.nick,'');
 assert.equal((await send(watch,guest.token)).other.p.nick,'');
 assert.equal(Q.thought({energy:12},null)[0],'😴');
 assert.equal(Q.thought(guest.s.p,{type:'fries'})[0],'🍟');
 assert.equal(Q.thought(guest.s.p,{type:'bin'},{station:'wash'})[0],'🧼');
 console.log('PASS multilingual names, invalid input, independent seats, signal delivery, expiry, cooldown and unchanged shift');
}

{
 // Both clients can explore before accepting a job. Only the room decides when costs apply.
 now+=3700000;
 const host=await send({op:'create'}),guest=await send({op:'join',invite:host.invite});
 const room=host.room;
 const move={op:'step',room,x:1,y:0,seq:1};
 let state=await send(move,host.token);
 assert(state.ok);assert.equal(state.s.p.x,4);
 assert.equal(state.s.p.energy,100);assert.equal(state.s.t,0);assert.equal(state.s.steps,0);
 assert(!state.q.started);assert.equal(state.q.active,null);
 state=await send({...move,x:0,y:-1},guest.token);
 assert(state.ok);assert.equal(state.other.p.x,4);assert.equal(state.s.p.y,6);
 now+=1000;
 state=await send({...move,seq:2,x:0,y:-1},host.token);
 assert(state.ok);assert.equal(state.s.t,0);
 now+=300;
 state=await send({...move,seq:3,x:0,y:-1},host.token);
 assert(!state.ok);assert.equal(state.s.p.y,5);assert.equal(state.s.t,0);
 now+=300;
 assert((await send({op:'claim',job:3,room,seq:4},host.token)).ok);
 now+=300;
 await send({...move,seq:2,onShift:false},guest.token,{},400);
 state=await send({...move,seq:2},guest.token);
 assert(state.ok&&state.s.p.energy<100&&state.q.started&&state.s.t>0);
 assert.equal(state.s.steps,1);
 console.log('PASS free walking in both seats, collisions, shared start and server-owned costs');
}

// Stacks belong to the cook, and a pending ticket does not start a second timer.
{
 const room=create(now);join(room,now);
 const state=(seat=0)=>snapshot(room,seat,now);
 const pending=seat=>Q.line(state(seat).q,seat).map(j=>j.id);
 execute(room,0,{op:'tables'});
 assert.equal(state().q.active.target,'t1');assert.deepEqual(pending(0),[2]);
 assert(!act(room,1,{op:'claim',job:2},now).ok);
 assert(!act(room,0,{op:'queue',job:2},now).ok);
 assert(!act(room,1,{op:'unqueue',job:2},now).ok);
 execute(room,0,{op:'queue',job:3});
 const coffee=room.q.jobs.find(j=>j.type==='hot').id;
 execute(room,0,{op:'queue',job:coffee});
 assert.deepEqual(pending(0),[2,3,coffee]);
 assert(!room.q.jobs.find(j=>j.id===coffee).prep);
 let visited=[];
 for(let step=0;step<350;step++){
  const v=state(),id=v.q.active.jobId;
  if(visited.at(-1)!==id){
   // Check each table at handoff. New customers can dirty it again during the next job.
   if(id===2)assert.equal(v.s.tables.t1,0);
   if(id===3){assert.equal(v.s.tables.t2,0);assert.equal(v.s.p.equipped,'blue')}
   visited.push(id);
  }
  if(id===coffee)break;
  if(!doStep(room,0))break;
 }
 assert.deepEqual(visited,[1,2,3,coffee]);
 assert.equal(state().q.completed,3);assert.equal(room.s.score,room.players[0].points);
 assert.deepEqual(state().q.history.map(h=>h.target),['t1','t2','spill']);
 assert.equal(Q.activeJob(state().q).due,state().s.t+85);
 assert.equal(Q.activeJob(state().q).owner,0);
 assert.deepEqual(pending(0),[]);
 console.log('PASS two tables, mop and coffee in order with separate scoring and deferred kitchen timer');
}
{
 now+=3700000;
 const host=await send({op:'create'}),guest=await send({op:'join',invite:host.invite}),room=host.room;
 const cmd=(op,job,seq,seat=host)=>{now+=400;return send({op,job,seq,room},seat.token)};
 assert((await cmd('tables',undefined,1)).ok);
 assert(!(await cmd('queue',2,1,guest)).ok);
 assert(!(await cmd('unqueue',2,2,guest)).ok);
 assert((await cmd('unqueue',2,2)).ok);
 assert((await cmd('claim',2,3,guest)).ok);
 assert((await cmd('queue',3,3)).ok);
 assert(!(await cmd('claim',3,4,guest)).ok);
 assert((await cmd('queue',6,5,guest)).ok);
 const q=(await send({op:'poll',room},host.token)).q;
 assert.deepEqual(Q.line(q,0).map(j=>j.id),[3]);assert.deepEqual(Q.line(q,1).map(j=>j.id),[6]);
 await send({op:'queue',room,job:4,seq:4,owner:1},host.token,{},400);
 await send({op:'queue',room,job:3,seq:3},host.token,{},409);
 now+=46000;
 assert((await cmd('claim',3,6,guest)).ok);
 console.log('PASS independent co-op queues, removals, seat checks, replay protection and disconnect release');
}

// Real requests exercise station validation as well as the gameplay rules.
{
 now+=3700000;
 const host=await send({op:'create'}),room=host.room;
 let seq=0;
 const command=body=>{now+=320;return send({...body,room,seq:++seq},host.token)};
 const step=(x,y=0)=>command({op:'step',x,y});
 const work=station=>command({op:'work',station});
 for(const invalid of [{op:'work',station:'t9'},{op:'work',station:'t2',points:500},
  {op:'pickup',rack:'cart',item:'trayDirty'},{op:'pickup',rack:'cart',item:'blue',seat:1}]){
  await send({...invalid,room,seq:1},host.token,{},400);
 }
 assert(!(await work('t2')).ok);
 const gear=await command({op:'pickup',item:'blue',rack:'cart'});
 assert(gear.ok&&gear.q.started&&!gear.q.active);
 assert.equal(gear.s.p.equipped,'blue');
 for(let i=0;i<8;i++)assert((await step(1)).ok);
 const clean=await work('t2');
 assert(clean.ok&&clean.points>0&&!clean.q.active);
 assert.equal(clean.s.tables.t2,0);
 assert.equal(clean.q.history[0].target,'t2');
 const duplicate=await work('t2');
 assert(!duplicate.ok);assert.equal(duplicate.points,clean.points);
 assert.equal(duplicate.s.supplies.sanitiser.amount,492);
 console.log('PASS unassigned pickup, auto-equip, distance checks, numbered tables and one-time credit through the room API');
}
{
 const room=create(now);join(room,now);
 const play=cmd=>execute(room,0,cmd);
 const go=station=>{
  const {s}=snapshot(room,0,now);
  for(const [x,y] of Q.route(s,E,station)){
   const p=room.players[0].p;play({op:'step',x:x-p.x,y:y-p.y});
  }
 };
 const visit=station=>{go(station);play({op:'work',station})};
 play({op:'tables'});
 play({op:'claim',job:2});
 assert.deepEqual(Q.line(room.q,0).map(j=>j.id),[1]);
 play({op:'claim',job:1});
 assert.deepEqual(Q.line(room.q,0).map(j=>j.id),[2]);
 assert(!act(room,1,{op:'work',station:'t2'},now).ok);
 play({op:'pickup',item:'blue',rack:'cart'});
 visit('t2');
 assert.equal(room.players[0].active,1);assert.equal(Q.line(room.q,0).length,0);
 assert.equal(room.s.tables.t2,0);assert.equal(room.q.completed,1);
 visit('t1');
 assert(room.s.wiped.t1);assert.equal(room.q.completed,1);
 visit('t1');
 assert.deepEqual(room.players[0].p.hands,['blue','trayDirty']);
 play({op:'claim',job:3});
 assert(!act(room,1,{op:'queue',job:1},now).ok);
 visit('bin');visit('trayReturn');
 assert.equal(room.s.tables.t1,0);assert.equal(room.q.completed,2);
 assert.equal(room.players[0].active,3);
 assert.equal(room.players[0].p.equipped,'blue');
 assert.equal(room.s.score,room.players[0].points);
 assert.deepEqual(room.q.history.map(h=>h.target),['t2','t1']);
 console.log('PASS reverse table order, wipe before tray pickup, focus changes with a tray, and shared table protection');
}

{
 const s=E.create(),q=Q.newState();Q.sync(q,s);
 const guide=id=>Q.assist(q,s,id);
 assert.equal(guide('t2').station,'cart');
 assert.equal(guide('spill').item,'mop');
 assert.equal(guide('toilet').item,'red');
 assert.equal(guide('inside').item,'green');
 assert.equal(q.active,null);
 const walk=id=>{
  for(const [x,y] of Q.route(s,E,id))assert(E.move(s,x-s.p.x,y-s.p.y));
 };
 walk('bin');assert(Q.work(q,s,'bin'));
 assert.equal(guide('bin').station,'waste');
 walk('waste');assert(Q.work(q,s,'waste'));
 assert.equal(guide('bin').station,'wash');
 walk('wash');assert(Q.work(q,s,'wash'));
 assert.equal(guide('bin').item,'liner');assert.equal(guide('bin').station,'stock');
 walk('stock');assert(E.collect(s,'liner'));assert(E.collect(s,'green'));
 assert.equal(guide('bin').kind,'equip');
 assert(E.equip(s,'liner'));assert.equal(guide('bin').station,'bin');
 walk('bin');assert(Q.work(q,s,'bin'));
 assert.equal(guide('bin'),null);assert.equal(q.active,null);
 console.log('PASS contextual supply hints, hand switch, bin disposal and return without pinning a job');
}
{
 const room=create(now);join(room,now);
 const [a,b]=Q.meals(room.q);
 execute(room,0,{op:'claim',job:a.id});
 travel(room,0,'assembly');
 assert(!act(room,0,{op:'cook',choice:6,job:a.id},now).ok);
 assert(!act(room,1,{op:'cook',choice:3,job:a.id},now).ok);
 execute(room,0,{op:'cook',choice:3,job:a.id});
 assert.equal(b.parts[3].state,'ready');
 assert.equal(a.parts[3].state,'packed');
 const burger=b.parts[0].job;
 execute(room,1,{op:'claim',job:burger});travel(room,1,'grill');
 const cook={op:'cook',job:burger,choice:0};
 execute(room,1,cook);now+=3100;execute(room,1,cook);
 const patty=room.q.jobs.find(j=>j.id===burger);
 assert.equal(patty.prep.start,now);
 now+=4000;tick(room,now);assert(patty.prep.failed);
 execute(room,1,cook);assert.equal(patty.prep.index,0);
 assert.equal(b.parts[0].state,'waiting');
 console.log('PASS ticket isolation, early handoff refusal and automatic second-side overrun');
}

// Select first, change the selection, then cook. A wrong pick is editable
// and cannot fill a box or start a pour, even after a round trip to a room.
for(const [id,type] of [[101,'cold'],[102,'cold'],[103,'hot'],[101,'fries'],[102,'fries'],[103,'fries']]){
 const room=create(now);join(room,now);
 const ticket=Q.meals(room.q).find(t=>t.orderId===id);
 const job=ticket.parts.find(t=>t.type===type).job;
 const j=room.q.jobs.find(t=>t.id===job);
 const pick=(field,choice)=>({op:'pick',job,field,choice});
 const cook=choice=>execute(room,0,{op:'cook',job,choice});
 execute(room,0,{op:'claim',job});
 const steps=Q.recipe(j).steps,options=steps.filter(t=>t.field).reverse();
 const cmd=pick(options[0].field,0);
 if(!E.adjacent(snapshot(room,0,now).s,j.target))assert(!act(room,0,cmd,now).ok);
 travel(room,0,j.target);
 if(id===102&&type==='cold')execute(room,0,refillCmd(room.s,'lemon'));
 assert(!act(room,1,cmd,now).ok);
 assert(!act(room,0,pick('invalid',0),now).ok);
 assert(!act(room,0,pick(options[0].field,3),now).ok);
 const select=(t,i)=>{
  execute(room,0,pick(t.field,i));
  const other=snapshot(room,1,now).q.jobs.find(item=>item.id===job);
  assert.equal(Q.selections(other)[t.field],t.choices[i]);
 };
 for(const t of options){
  for(let i=0;i<t.choices.length;i++)select(t,i);
  select(t,t.choices.indexOf(t.label));
  assert.equal(j.prep.index,0);
 }
 cook(steps[0].choices.indexOf(steps[0].label));
 if(type==='fries'){
  cook(0);const start=j.prep.start;
  select(options[0],(j.variant+1)%3);
  assert.equal(j.prep.start,start);
  now=start+3900;cook(0);cook(0);cook(0);
  assert.equal(j.prep.index,4);
  select(options[0],j.variant%3);
 }
 const gate=steps.findLastIndex(t=>t.field)+1;
 assert.equal(j.prep.index,gate);
 for(const t of options){
  select(t,t.choices.findIndex(label=>label!==t.label));
  assert.equal(j.prep.index,steps.indexOf(t));
  assert.equal(j.prep.start,null);
  select(t,t.choices.indexOf(t.label));
  assert.equal(j.prep.index,gate);
 }
 cook(0);
 assert(!act(room,0,cmd,now).ok);
 if(type==='fries')assert.equal(steps[j.prep.index].label,'Place on shelf');
 else assert.equal(j.prep.start,now);
}
console.log('PASS editable small/medium/large boxes, running fryer, both cold drinks, hot drinks, ice toggles, co-op visibility and locking');

// Shared refills must confirm a complete, legal path exactly once. The cook
// keeps their selections when another player handles the stockroom.
{
 const room=create(now);join(room,now);
 const meal=Q.meals(room.q)[1],job=meal.parts[2].job;
 const pour=choice=>({op:'cook',job,choice});
 execute(room,0,{op:'claim',job});travel(room,0,'drinks');
 for(const field of ['drink','ice'])execute(room,0,{op:'pick',job,field,choice:1});
 execute(room,0,pour(1));
 const prior=structuredClone(room.q.jobs.find(j=>j.id===job).prep);
 const syrup=refillCmd(room.s,'lemon');
 assert(!act(room,0,pour(0),now).ok);
 assert(!act(room,0,{...syrup,moves:[(syrup.moves[0]+1)%3]},now).ok);
 assert(!act(room,1,syrup,now).ok);
 travel(room,1,'stock');execute(room,1,syrup);
 assert.deepEqual(room.q.jobs.find(j=>j.id===job).prep,prior);
 assert(!act(room,0,syrup,now).ok);
 execute(room,0,pour(0));assert.equal(room.s.pantry.lemon,5);
 execute(room,0,pour(0));execute(room,0,pour(0));assert.equal(room.s.pantry.lemon,5);
 for(const item of ['liner','fries','sauce','cola']){
  if(item==='liner'){
   room.s.stock.liner=0;
   assert(!act(room,1,{op:'refill',item},now).ok);
  }else room.s.pantry[item]=0;
  const cmd=refillCmd(room.s,item);
  const partial={...cmd,moves:cmd.moves.slice(0,-1)};
  assert(!act(room,1,partial,now).ok);
  assert(!act(room,1,{...cmd,round:7},now).ok);
  execute(room,1,cmd);
  assert.equal(Q.stockState(snapshot(room,0,now).s,item).count,Q.goods[item].cap);
  assert(!act(room,1,cmd,now).ok);
 }
 assert.equal(room.s.supplies.reserve.liner,5);
 console.log('PASS teammate restock, stockout gating, preserved picks, timer retries, partial moves and duplicate refills');
}
for(let round=0;round<30;round++){
 const s={seed:42,deliveries:{fries:round}};
 const p=Q.layout(s,'fries'),state=Q.shelfState(p);
 assert(!Q.shelfMove(p,state,5));
 const other=(p.col+1)%3;
 assert(Q.shelfMove(p,state,other));assert(Q.shelfMove(p,state,3));
 for(const m of refillCmd(s,'fries').moves)assert(Q.shelfMove(p,state,m));
 assert(state.done);assert.deepEqual(state.heights,Q.shelfState(p).heights);
 assert(!Q.shelfMove(p,state,0));
}
console.log('PASS 30 solvable stockroom layouts with undo and full shelf restoration');

// Four independent seats. A handoff transfers the actual remaining cartons once.
{
 const room=create(now,'A');
 for(let i=1;i<=3;i++)assert.equal(join(room,now,'Crew'+i),i);
 assert.equal(join(room,now),-1);
 assert.equal(snapshot(room,3,now).others.length,3);
 assert(!act(room,3,{op:'punch'},now).ok);
 travel(room,2,'stock');
 const refill=refillCmd(room.s,'fries'),take=refill.moves.indexOf(5)+1;
 const pass={...refill,op:'handoff',moves:refill.moves.slice(0,take)};
 const tidy={...refill,op:'tidy',moves:refill.moves.slice(take)};
 assert(!act(room,2,{...pass,moves:[]},now).ok);
 execute(room,2,pass);
 assert.equal(room.s.mess.owner,2);assert.equal(room.s.mess.name,'Crew2');
 assert.equal(room.s.pantry.fries,Q.goods.fries.cap);
 assert(!act(room,3,tidy,now).ok);
 assert(!act(room,2,refillCmd(room.s,'liner'),now).ok);
 travel(room,3,'stock');
 assert(!act(room,3,{...tidy,round:42},now).ok);
 assert(!act(room,3,{...tidy,moves:[5]},now).ok);
 execute(room,3,tidy);
 assert(!act(room,2,tidy,now).ok);
 assert.equal(room.s.mess,undefined);assert.equal(room.s.thanks.to,2);
 assert.equal(room.players[3].p.xp,1);
 execute(room,3,{op:'claim',job:3});
 travel(room,3,'office');execute(room,3,{op:'punch'});
 const off=snapshot(room,3,now);
 assert.equal(off.memo.assists,1);assert.equal(off.memo.rank.xp,1);
 assert.equal(room.s.done,false);
 assert(!act(room,3,{op:'claim',job:3},now).ok);
 execute(room,0,{op:'claim',job:3});
 execute(room,3,{op:'resume'});
 assert.equal(room.players[3].p.stats.assists,0);
 assert.equal(room.players[3].p.xp,1);
 room.s.t=room.s.shift;room.s.done=true;
 execute(room,0,{op:'next'});
 assert.equal(snapshot(room,2,now).memo.restocks,1);
 assert.equal(snapshot(room,2,now).memo.shift,1);
 assert.equal(room.s.shiftNumber,2);
 execute(room,2,{op:'resume'});
 console.log('PASS four staff, shared cart, exclusive assist, early punch, team continuity and shift memos');
}
{
 let prior=6000;
 for(const [level,xp] of [0,3,9,18].entries()){
  const room=create(now);
  room.players[0].p.xp=xp;
  const ticket=room.q.jobs.find(j=>j.type==='fries');
  execute(room,0,{op:'claim',job:ticket.id});
  const pace=Q.recipe(ticket).steps[1].ms;
  assert.equal(ticket.level,level);assert(pace<prior);prior=pace;
  room.players[0].p.xp+=10;assert.equal(Q.recipe(ticket).steps[1].ms,pace);
 }
 assert.equal(Q.rank({xp:500}).name,'Sergeant');
 assert.equal(Q.rank({xp:500}).level,3);
 console.log('PASS chevron thresholds, capped ranks and stable recipe pace');
}
{
 now+=3600000;
 const host=await send({op:'create'}),room=host.room;
 const g=await send({op:'join',invite:host.invite});
 const {door}=await send({op:'doors',room,seq:1},host.token);
 assert(door);assert.equal((await send({op:'poll',room},g.token)).door,undefined);
 await send({op:'doors',room,seq:1},g.token,{},403);
 const diner=(i)=>({op:'order',room,door,customer:i.toString(16).padStart(32,'0'),variant:i%36});
 await send({...diner(1),variant:36},'',{},400);
 await send({...diner(1),door:'0'.repeat(32)},'',{},403);
 const first=await send(diner(1));assert(!first.s&&!first.q&&!first.token);
 assert.equal((await send(diner(1))).orderId,first.orderId);
 for(let i=2;i<=128;i++){
  const receipt=await send(diner(i));
  assert.equal(receipt.position,Math.max(0,i-3));
 }
 await send(diner(129),'',{},409);
 const staff=await send({op:'poll',room},host.token);
 assert.equal(Q.meals(staff.q).filter(m=>m.live).length,3);
 assert.equal(staff.q.waiting.length,125);assert(!JSON.stringify(staff).includes(diner(1).customer));
 const status={op:'status',room,door,customer:diner(1).customer};
 assert.equal((await send(status)).orderId,first.orderId);
 // Complete one order through the normal server kitchen path with four crew.
 const world=JSON.parse(sql.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
 join(world,now);join(world,now);
 const meal=Q.meals(world.q)[0];
 assert.equal(meal.parts.slice(0,3).map(p=>p.name).join(' / '),first.meal);
 for(let i=0;i<3;i++){
  const job=meal.parts[i].job;
  execute(world,i,{op:'claim',job});
  const j=world.q.jobs.find(j=>j.id===job);travel(world,i,j.target);
  for(const t of Q.recipe(j).steps){
   const supply=Q.needsStock(j,t);
   if(supply&&!Q.stockState(world.s,supply).count)execute(world,i,refillCmd(world.s,supply));
   const cmd={op:'cook',job,choice:t.choices.indexOf(t.label)};
   if(t.ms){
    if(j.prep.start==null)execute(world,i,cmd);
    now=j.prep.start+Math.round(t.ms*.7)-300;
   }
   execute(world,i,cmd);
  }
 }
 execute(world,3,{op:'claim',job:meal.id});travel(world,3,'assembly');
 for(let i=0;i<meal.parts.length;i++)execute(world,3,{op:'cook',job:meal.id,choice:i});
 execute(world,3,{op:'cook',job:meal.id,choice:6});
 assert.equal(world.q.waiting.length,124);
 assert.equal(world.players[3].p.stats.orders,1);
 sql.prepare('UPDATE rooms SET state=? WHERE id=?').run(JSON.stringify(world),room);
 assert.equal((await send(status)).status,'Served');
 now+=300;await send({op:'doors',room,seq:2},host.token);
 await send(status,'',{},403);
 console.log('PASS host-only counter, 128 open orders, overflow, replay, four-person kitchen, receipt, revocation');
}
{
 for(let variant=0;variant<36;variant++){
  const world=create(now);
  const m=Q.meals(world.q)[0];
  m.parts[0].state='ready';
  world.q.jobs=world.q.jobs.filter(j=>j.id!==m.parts[0].job);
  const id=Q.admit(world.q,world.s,variant);
  assert(Q.meals(world.q).includes(m));
  const live=Q.meals(world.q).find(t=>t.orderId===id);
  assert.equal(live.parts.slice(0,3).map(t=>t.name).join(' / '),Q.menu(variant).name);
 }
 console.log('PASS all 36 menu combinations, protected partially prepared meals');
}

// The memory stream is scoped to the restaurant. Longer actions and frequent
// client polls must produce the same visits, plans and use of supplies.
{
 const a=E.create(),b=E.create();
 E.greet(a);E.greet(a);E.greet(b);
 assert.equal(a.lobbyStats.waves,1);
 assert.equal(a.people[0].memory.filter(e=>e.kind==='wave').length,1);
 E.advance(a,95);
 for(let i=0;i<95;i++)E.advance(b,1);
 assert.deepEqual(a.people,b.people);
 assert.deepEqual(a.npc,b.npc);
 assert.deepEqual(a.customers,b.customers);
 assert(a.people[0].visits>=2);
 assert(a.people[1].memory.some(e=>e.text.includes('Mei told me')));
 assert(a.lobbyStats.returned>0);
 assert.equal(E.create().lobbyStats.waves,0);
 const saved=a.people.map(p=>p.visits);
 E.advance(a,500);assert(E.nextShift(a));
 assert(a.people.every((p,i)=>p.visits>=saved[i]&&p.memory.length<=12));
 assert.equal(Q.memo(Q.newState(),a).lobby.waves,0);
 assert.equal(a.npc.memory.length<=12,true);
 console.log('PASS recurring diners, bounded recall, cross-shift history and tick equivalence');
}
{
 const s=E.create();E.setBuddy(s,false);s.tables.t4=1;
 E.advance(s,18);
 assert.equal(s.waiter.who,1);
 const limit=s.waiter.until;
 E.greet(s);E.greet(s);assert.equal(s.waiter.until,limit+6);
 E.advance(s,limit-s.t+1);
 assert(s.waiter);s.tables.t4=0;E.advance(s,1);
 assert(!s.waiter);assert(s.customers.some(g=>g.who===1&&g.waved&&g.table==='t4'));
 const before=s.people[1].memory.length;
 assert(before>0);
 assert.equal(s.lobbyStats.away,0);
 console.log('PASS a greeting buys six seconds once and the waiting guest replans');
}
{
 const s=E.create();E.setBuddy(s,false);s.tables.t4=1;s.tables.t2=0;
 E.advance(s,19);
 const ravi=s.customers.find(g=>g.who===1);
 assert(ravi.sawSpill);assert.equal(s.people[2].avoid,'t2');
 assert(s.people[2].memory.some(e=>e.kind==='tip'&&e.text.includes('Ravi')));
 const leave=ravi.leave;
 s.spill=0;E.advance(s,1);
 assert.equal(ravi.leave,leave+8);
 assert.equal(s.people[1].avoid,null);
 assert(s.people[1].memory.some(e=>e.kind==='clean'));
 s.tables.t1=0;s.tables.t4=0;
 E.advance(s,16);
 assert.equal(s.customers.find(g=>g.who===2).table,'t4');
 const choices=E.create();E.setBuddy(choices,false);choices.tables.t1=0;choices.tables.t2=0;choices.spill=0;
 const informed=structuredClone(choices);
 informed.people[1].memory.push({kind:'tip',weight:4,table:'t2',at:0,text:'A warning about Table 2.'});
 E.advance(choices,18);E.advance(informed,18);
 assert.equal(choices.customers[1].table,'t2');
 assert.notEqual(informed.customers[1].table,'t2');
 console.log('PASS spill warnings change seat choice and cleanup reverses the diner’s plan');
}
{
 const room=create(now);
 room.q.started=true;
 tick(room,now+18000);
 assert(room.s.npc.gear);
 const id=room.s.npc.gear;
 join(room,now+18000,'Second');
 assert(room.s.noBuddy);
 assert(!room.s.gear.some(g=>g.loc==='npc'));
 assert.equal(room.s.gear.filter(g=>g.id===id).length,1);
 assert(act(room,1,{op:'say',code:0},now+18000).ok);
 const a=snapshot(room,0,now+18000),b=snapshot(room,1,now+18000);
 assert.deepEqual(a.s.people,b.s.people);
 assert(a.s.people[0].memory.some(e=>e.kind==='wave'));
 const reserved=E.create();reserved.savedTargets=['t2','inside'];E.advance(reserved,28);
 assert.equal(reserved.npc.gear,null);assert.equal(reserved.tables.t2,1);
 console.log('PASS shared observations, reserved jobs and immediate human takeover of relief tools');
}
