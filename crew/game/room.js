// SPDX-License-Identifier: AGPL-3.0-only
import {E,Q} from './engine.js';
function seat(i,now,nick=""){
  const p=E.create(42,[0,2,1,3][i]).p;
  if(i){p.x=[3,10,6,13][i];p.y=[6,7,6,7][i];p.shirt=['','#008780','#7352aa','#e77e19'][i]}
  return {nick,p,tray:{source:null,parked:false},steps:0,active:null,seen:now,seq:0,last:0,points:0};
}
export function create(now,nick=""){
  const s=E.create(),q=Q.newState();
  Q.sync(q,s);
  const room={s,q,players:[seat(0,now,nick)],clock:now};
  detach(room);
  return room;
}
export function join(room,now,nick=""){const i=[1,2,3].find(i=>!room.players[i]||room.players[i].vacant);
 if(i==null)return -1;
 room.players[i]=seat(i,now,nick);
 E.setBuddy(room.s,room.players.filter(b=>!b.vacant&&b.seen&&!b.memo).length===1);
 Q.stats({...room.s,p:room.players[i].p}).at=room.s.t;return i}
function attach(room,i){
  const {s,q,players}=room,a=players[i];
  s.p=a.p;s.tray=a.tray;s.steps=a.steps;s.message='';
  s.claims=q.jobs.filter(j=>(j.owner!=null||j.queuedBy!=null)&&!j.closed).map(j=>j.target);
  E.setBuddy(s,players.filter(b=>!b.vacant&&b.seen&&!b.memo).length===1);
  E.population(s);
  s.p.nick=a.nick;
  s.otherTrays=players.filter((p,k)=>k!==i&&p.tray.source).map(p=>p.tray.source);
  s.binBusy=players.some((b,k)=>k!==i&&(b.p.inv.bag||b.tray.parked&&b.p.inv.liner))
   ||q.jobs.some(j=>j.type==='bin'&&!j.closed&&j.owner!=null&&j.owner!==i);
  for(const g of s.gear)if(g.loc==='seat'+i)g.loc='player';
  q.active=q.jobs.find(j=>j.id===a.active)?.quest||null;
  if(q.active)q.active.cursor=0;
  s.events=[];s.trail=[];
}
function detach({s,q}){
  delete s.p;delete s.tray;delete s.steps;delete s.message;delete s.claims;delete s.binBusy;delete s.otherTrays;
  s.events=[];s.trail=[];q.active=null;
}
function save(room,i){
  const {s,q,players}=room,a=players[i];a.steps=s.steps;a.tray=s.tray;
  a.active=q.active?.jobId??null;
  for(const g of s.gear)if(g.loc==='player')g.loc='seat'+i;
  q.jobs=q.jobs.filter(j=>!j.closed||players.some(p=>p.active===j.id));
  q.history=q.history.slice(-6);
  detach(room);
}
export function release(room,i){
  const {s,q,players}=room,a=players[i];if(!a)return;
  for(const j of Q.line(q,i))Q.unqueue(q,j.id,i);
  for(const j of q.jobs)if(j.owner===i&&!j.closed){delete j.owner;
   if(j.prep){if(j.type==='burger'&&j.prep.start!=null)j.prep.index=0;j.prep.start=null;j.prep.failed=false;j.prep.note=''}
   if(!j.quest.step)j.quest=null}
  for(const g of s.gear)if(g.loc==='seat'+i){g.loc=g.type==='mop'?'cart':'stock';const rack=s.staged[g.loc];rack[g.type]=(rack[g.type]||0)+1}
  s.stock.liner+=a.p.inv.liner;
  if(a.tray.source){
   // A departing player leaves any unfinished tray for the remaining crew.
   if(a.p.inv.trayDirty||a.tray.parked||s.wiped?.[a.tray.source])s.tables[a.tray.source]=2;
  }
  if(a.p.inv.bag){s.binLined=true;s.bin=100;for(const j of q.jobs)if(j.type==='bin'&&!j.closed&&j.owner==null)j.quest=null}
  const reset=seat(i,0);Object.assign(a,{speech:null,p:{...reset.p,xp:a.p.xp||0,stats:a.p.stats,energy:a.p.energy,dirty:a.p.dirty},tray:reset.tray,active:null,seen:0});
}
export function tick(room,now){
  if(!room.q.nextOrder){
   const legacy=room.q.jobs.filter(j=>Q.counters[j.type]);
   for(const p of room.players)if(legacy.some(j=>j.id===p.active))p.active=null;
   room.q.jobs=room.q.jobs.filter(j=>!Q.counters[j.type]);
   room.s.version='0.0.31';attach(room,0);Q.sync(room.q,room.s);save(room,0);
  }
  // Settle the cook's timer even when the other player is polling.
  if(!room.s.done)for(const j of room.q.jobs){
   if(j.owner!=null&&j.prep)Q.expireOrder(j,room.players[j.owner].p,now);
  }
  for(const [i,p] of room.players.entries())if(p.seen&&now-p.seen>=45000)release(room,i);
  const {s,q}=room;
  if(q.started&&!s.done&&now>room.clock){
    attach(room,0);E.advance(s,(now-room.clock)/1000);Q.sync(q,s);save(room,0);
  }
  room.clock=Math.max(room.clock,now);
}
export function snapshot(room,i,now){
  const copy=structuredClone(room);attach(copy,i);
  const {s,q,players}=copy,a=players[i];
  const identity=seat=>({nick:seat.nick||'',speech:seat.speech?.until>now?seat.speech:null});
  Object.assign(s.p,identity(a));
  const others=[];
  for(const [k,b] of players.entries()){
    if(k===i||b.vacant)continue;
    const view=structuredClone(room);
    attach(view,k);
    const job=Q.activeJob(view.q);
    const thought=Q.thought(b.p,view.q.active,Q.objective(view.q,view.s));
    others.push({seat:k,p:{...b.p,...identity(b)},thought,replaceable:!b.seen,off:!!b.memo,
      online:!b.memo&&!!b.seen&&now-b.seen<16000,job:job&&!job.closed?job.target:null,points:b.points});
  }
  return {s,q,serverNow:now,me:i,other:others[0]||null,others,seq:a.seq,points:a.points,
   memo:a.memo||null,...(i?{}:{door:room.door||null,invited:!room.inviteUsed})};
}
function punch(room,i,now){
 const a=room.players[i];
 if(a.memo||a.vacant)return;
 attach(room,i);a.memo=Q.memo(room.q,room.s);detach(room);
 release(room,i);a.seen=now;
}
function resume(room,a){
 a.memo=null;delete a.p.stats;
 const stats=Q.stats({p:a.p,shiftStart:room.s.t,shiftNumber:room.s.shiftNumber});
 stats.at=room.s.t;
}
export function act(room,i,cmd,now){
  const {s,q,players}=room,a=players[i];
  if(cmd.op==='punch'){
    if(a.memo||!s.done&&!E.adjacent({...s,p:a.p},'office'))return {ok:false,feedback:'Walk to the time clock first.'};
    punch(room,i,now);return {ok:true};
  }
  if(cmd.op==='next'&&s.done&&s.t<s.day){
    for(const [k,b] of players.entries())if(!b.vacant){const seen=b.seen;punch(room,k,now);b.seen=seen}
    attach(room,i);E.nextShift(s);detach(room);
    room.clock=now;s.baseScore=s.score;s.baseOrders=q.served||0;
    resume(room,a);return {ok:true};
  }
  if(a.memo){
    if(cmd.op!=='resume'||s.done)return {ok:false,feedback:'Clock in first.'};
    resume(room,a);return {ok:true};
  }
  // A social action cannot advance a task, spend energy or start the clock.
  if(cmd.op==='rename'||cmd.op==='say'){
    if(cmd.op==='rename'){
      if(!Q.nameOK(cmd.nick))return {ok:false};
      a.nick=cmd.nick;
    }else{
      if(!Number.isInteger(cmd.code)||!Q.signals[cmd.code])return {ok:false};
      if(a.speech?.until>now+Q.sayMs-1200)return {ok:false,feedback:'Give it a second before sending another emoji.'};
      a.speech={code:cmd.code,until:now+Q.sayMs};
      if(cmd.code===0)E.greet(s);
    }
    a.last=now;return {ok:true};
  }
  attach(room,i);
  const before=s.score,old=Q.activeJob(q),o=Q.objective(q,s);
  let ok=false,msg='';
  if(s.done){
    msg='This shift has finished.';
  }else if(cmd.op==='queue'||cmd.op==='unqueue'||cmd.op==='tables'){
    if(cmd.op==='tables')ok=Q.stackTables(q,s,i)>0;
    else if(cmd.op==='queue')ok=Q.addJob(q,s,cmd.job,i);
    else ok=Q.unqueue(q,cmd.job,i);
    if(!ok)msg='Job unavailable. Check the updated list.';
  }else if(cmd.op==='claim'){
    const j=q.jobs.find(j=>j.id===cmd.job&&!j.closed);
    if(!j||Q.reserved(j,i))msg='That job is already taken or finished.';
    else if(s.otherTrays.includes(j.target)||j.type==='bin'&&s.binBusy)msg='A teammate is working here.';
    else if(Q.select(q,s,cmd.job)){
      if(old&&old!==j&&!old.closed)delete old.owner;
      j.owner=i;ok=true;msg='Job accepted.';
    }
  }else if(cmd.op==='step')ok=E.move(s,cmd.x,cmd.y,q.started);
  else if(cmd.op==='pickup')ok=E.collect(s,cmd.item,cmd.rack);
  else if(cmd.op==='work')ok=Q.work(q,s,cmd.station,i);
  else if(cmd.op==='restock'||cmd.op==='handoff')ok=Q.restock(q,s,cmd.item,cmd.round,cmd.moves,cmd.op==='handoff',i);
  else if(cmd.op==='tidy')ok=Q.tidy(q,s,cmd.item,cmd.round,cmd.moves,i);
  else if(!q.started)msg='Pick up a tool or interact with a station.';
  else if(cmd.op==='pick'&&old?.owner===i&&old.id===cmd.job)ok=Q.pick(q,s,cmd.job,cmd.field,cmd.choice);
  else if(cmd.op==='cook'&&old?.owner===i&&old.id===cmd.job)ok=Q.cook(q,s,cmd.job,cmd.choice,now);
  else if(cmd.op==='rest'&&s.p.energy<99)ok=E.rest(s);
  else if(cmd.op==='equip'&&s.p.hands[cmd.hand])ok=E.equip(s,s.p.hands[cmd.hand],cmd.hand);
  else if(cmd.op==='drop'&&s.p.inv[cmd.item])ok=E.place(s,cmd.item,cmd.rack);
  else if(cmd.op==='clean'&&s.p.inv[cmd.item])ok=E.washTool(s,cmd.item);
  else if(cmd.op==='refill')ok=E.refill(s,cmd.item);
  else if(cmd.op==='use'&&o&&old?.id===cmd.job&&old.owner===i&&o.kind===cmd.kind&&(o.station||'')===cmd.station&&(o.item||'')===cmd.item){
    if(o.kind==='equip')ok=E.equip(s,o.item);
    else if(o.kind==='rest')ok=E.rest(s);
    else if(o.kind==='wait')msg='Waiting for the station to be available.';
    else if(o.station&&!E.adjacent(s,o.station))msg='Move next to the station first.';
    else if(o.kind==='collect')ok=E.collect(s,o.item,o.station);
    else if(o.kind==='place')ok=E.place(s,o.item,o.station);
    else if(o.kind==='refill')ok=E.refill(s,o.item);
    else if(o.kind==='washTool')ok=E.washTool(s,o.item);
    else if(o.kind==='act')ok=Q.work(q,s,o.station,i);
    else if(o.kind==='resolve')ok=Q.resolve(q,s);
  }
  if(ok){
    if(cmd.op==='pickup')q.started=true;
    Q.update(q,s);Q.sync(q,s);Q.takeNext(q,s,i);
    const gain=s.score-before;a.points+=gain;
    if(gain)msg=s.message.includes('complete · +')?s.message:'Job complete! +'+gain+' team points';
    a.last=now;
  }
  const feedback=msg||s.message||(ok?'':'Action unavailable. Check your current job.');
  save(room,i);return {ok,feedback};
}
