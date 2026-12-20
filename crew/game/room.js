// SPDX-License-Identifier: AGPL-3.0-only
import {E,Q} from './engine.js';
function seat(i,now,nick=""){
  const p=E.create(42,i?2:0).p;
  if(i){p.x=10;p.y=7;p.shirt='#008780'}
  return {nick,p,tray:{source:null,parked:false},steps:0,active:null,seen:now,seq:0,last:0,points:0};
}
export function create(now,nick=""){
  const s=E.create(),q=Q.newState();
  Q.sync(q,s);
  const room={s,q,players:[seat(0,now,nick)],clock:now};
  detach(room);
  return room;
}
export function join(room,now,nick=""){room.players.push(seat(1,now,nick))}
function attach(room,i){
  const {s,q,players}=room,a=players[i],b=players[1-i];
  s.p=a.p;s.tray=a.tray;s.steps=a.steps;s.message='';
  s.claims=q.jobs.filter(j=>j.owner!=null&&!j.closed).map(j=>j.target);
  s.otherTray=b?.tray.source||null;
  s.binBusy=!!(b&&(b.p.inv.bag||q.jobs.some(j=>j.type==='bin'&&!j.closed&&j.owner===1-i)||b.tray.parked&&b.p.inv.liner));
  for(const g of s.gear)if(g.loc==='seat'+i)g.loc='player';
  q.active=q.jobs.find(j=>j.id===a.active)?.quest||null;
  if(q.active)q.active.cursor=0;
  s.events=[];s.trail=[];
}
function detach({s,q}){
  delete s.p;delete s.tray;delete s.steps;delete s.message;delete s.claims;delete s.binBusy;delete s.otherTray;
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
  const reset=seat(i,0);Object.assign(a,{speech:null,p:{...reset.p,energy:a.p.energy,dirty:a.p.dirty},tray:reset.tray,active:null,seen:0});
}
export function tick(room,now){
  if(!room.q.nextOrder){
   const legacy=room.q.jobs.filter(j=>Q.counters[j.type]);
   for(const p of room.players)if(legacy.some(j=>j.id===p.active))p.active=null;
   room.q.jobs=room.q.jobs.filter(j=>!Q.counters[j.type]);
   room.s.version='0.0.29';attach(room,0);Q.sync(room.q,room.s);save(room,0);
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
  const {s,q,players}=copy,a=players[i],b=players[1-i];
  const identity=seat=>({nick:seat.nick||'',speech:seat.speech?.until>now?seat.speech:null});
  Object.assign(s.p,identity(a));
  let other=null;
  if(b){
    // Use the teammate's inventory and current objective for their thought bubble.
    const view=structuredClone(room);
    attach(view,1-i);
    const job=Q.activeJob(view.q);
    const thought=Q.thought(b.p,view.q.active,Q.objective(view.q,view.s));
    other={p:{...b.p,...identity(b)},thought,replaceable:!b.seen,online:!!b.seen&&now-b.seen<16000,
      job:job&&!job.closed?job.target:null,points:b.points};
  }
  return {s,q,serverNow:now,me:i,other,seq:a.seq,points:a.points};
}
export function act(room,i,cmd,now){
  // A social action cannot advance a task, spend energy or start the clock.
  const {s,q,players}=room,a=players[i];
  if(cmd.op==='rename'||cmd.op==='say'){
    if(cmd.op==='rename'){
      if(!Q.nameOK(cmd.nick))return {ok:false};
      a.nick=cmd.nick;
    }else{
      if(!Number.isInteger(cmd.code)||!Q.signals[cmd.code])return {ok:false};
      if(a.speech?.until>now+Q.sayMs-1200)return {ok:false,feedback:'Give it a second before sending another emoji.'};
      a.speech={code:cmd.code,until:now+Q.sayMs};
    }
    a.last=now;return {ok:true};
  }
  attach(room,i);
  const before=s.score,old=Q.activeJob(q),o=Q.objective(q,s);
  let ok=false,msg='';
  if(s.done){
    if(cmd.op==='next'&&E.nextShift(s)){ok=true;room.clock=now}
    else msg='This shift has finished.';
  }else if(cmd.op==='queue'||cmd.op==='unqueue'||cmd.op==='tables'){
    if(cmd.op==='tables')ok=Q.stackTables(q,s,i)>0;
    else if(cmd.op==='queue')ok=Q.addJob(q,s,cmd.job,i);
    else ok=Q.unqueue(q,cmd.job,i);
    if(!ok)msg='Job unavailable. Check the updated list.';
  }else if(cmd.op==='claim'){
    const j=q.jobs.find(j=>j.id===cmd.job&&!j.closed);
    if(!j||Q.reserved(j,i))msg='That job is already taken or finished.';
    else if(j.target===s.otherTray||j.type==='bin'&&s.binBusy)msg='A teammate is working here.';
    else if(Q.select(q,s,cmd.job)){
      if(old&&old!==j&&!old.closed)delete old.owner;
      j.owner=i;ok=true;msg='Job accepted.';
    }
  }else if(cmd.op==='step')ok=E.move(s,cmd.x,cmd.y,q.started);
  else if(cmd.op==='pickup')ok=E.collect(s,cmd.item,cmd.rack);
  else if(cmd.op==='work')ok=Q.work(q,s,cmd.station,i);
  else if(cmd.op==='restock')ok=Q.restock(q,s,cmd.item,cmd.round,cmd.moves);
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
