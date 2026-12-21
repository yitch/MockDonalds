// SPDX-License-Identifier: AGPL-3.0-only
import {Q,E} from './engine.js';
import {create,join,tick,act,snapshot,release} from './room.js';
const bytes=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const random=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const digest=async value=>hex(await crypto.subtle.digest('SHA-256',bytes.encode(value)));
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer'}});
const error=(status,message)=>reply({error:message},status);
const denied=()=>error(403,'Room unavailable. Check your invite or start a new room.');
const busy=()=>error(429,'Please slow down and try again shortly.');
const exact=(o,...keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const id=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
const num=n=>Number.isSafeInteger(n)&&n>0&&n<1e7;
const station=id=>E.fixtures.some(f=>f.id===id);
const gear=['blue','green','red','mop','liner'];
function valid(b){
  if(exact(b,'op','nick'))return b.op==='create'&&Q.nameOK(b.nick);
  if(exact(b,'op','invite','nick'))return b.op==='join'&&id(b.invite)&&Q.nameOK(b.nick);
  if(exact(b,'op'))return b.op==='create';
  if(exact(b,'op','invite'))return b.op==='join'&&id(b.invite);
  if(!id(b?.room))return false;
  if(b.op==='order'||b.op==='status')return id(b.door)&&id(b.customer)&&
   (b.op==='order'?exact(b,'op','room','door','customer','variant')&&Number.isInteger(b.variant)&&b.variant>=0&&b.variant<36:
    exact(b,'op','room','door','customer'));
  if(b.op==='poll')return exact(b,'op','room');
  if(!num(b.seq))return false;
  const fields=(...keys)=>exact(b,'op','room','seq',...keys);
  switch(b.op){
    case 'rename':return fields('nick')&&Q.nameOK(b.nick);
    case 'say':return fields('code')&&Number.isInteger(b.code)&&b.code>=0&&b.code<Q.signals.length;
    case 'step':return fields('x','y')&&Number.isInteger(b.x)&&Number.isInteger(b.y)&&Math.abs(b.x)+Math.abs(b.y)===1;
    case 'handoff':case 'tidy':case 'restock':return fields('item','round','moves')&&typeof b.item==='string'&&Object.hasOwn(Q.goods,b.item)&&
      Number.isSafeInteger(b.round)&&b.round>=0&&Array.isArray(b.moves)&&b.moves.length>=1&&b.moves.length<=5&&
      b.moves.every(v=>Number.isInteger(v)&&v>=0&&v<=5);
    case 'pick':return fields('job','field','choice')&&num(b.job)&&['size','drink','ice'].includes(b.field)&&Number.isInteger(b.choice)&&b.choice>=0&&b.choice<3;
    case 'cook':return fields('job','choice')&&num(b.job)&&Number.isInteger(b.choice)&&b.choice>=0&&b.choice<7;
    case 'tables':return fields();
    case 'queue':case 'unqueue':case 'claim':return fields('job')&&num(b.job);
    case 'work':return fields('station')&&station(b.station);
    case 'pickup':return fields('rack','item')&&['stock','cart'].includes(b.rack)&&gear.includes(b.item);
    case 'use':return fields('job','kind','station','item')&&num(b.job)&&(b.station===''||station(b.station))&&[b.kind,b.item].every(v=>typeof v==='string'&&/^[a-zA-Z]{0,30}$/.test(v));
    case 'equip':return fields('hand')&&(b.hand===0||b.hand===1);
    case 'drop':return fields('rack','item')&&['stock','cart'].includes(b.rack)&&gear.includes(b.item);
    case 'clean':return fields('item')&&gear.includes(b.item);
    case 'refill':return fields('item')&&['sanitiser','floorSolution','soap','detergent','liner'].includes(b.item);
    case 'doors':case 'punch':case 'resume':case 'invite':case 'next':case 'leave':case 'rest':return fields();
    default:return false;
  }
}
async function parse(request){
  if(Number(request.headers.get('content-length'))>512||!request.body)return null;
  const r=request.body.getReader(), data=new Uint8Array(512);let n=0;
  try{while(true){const {done,value}=await r.read();if(done)break;if(n+value.length>512){await r.cancel();return null}data.set(value,n);n+=value.length}
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,n)));
  }catch{return null}
}
async function quota(db,slot,limit,now,span){
  const until=(Math.floor(now/span)+1)*span;
  const row=await db.prepare('INSERT INTO quotas(slot,count,until) VALUES(?,1,?) ON CONFLICT(slot) DO UPDATE SET count=CASE WHEN until<=? THEN 1 ELSE count+1 END, until=excluded.until WHERE count<? OR until<=? RETURNING count').bind(slot,until,now,limit,now).first();
  return !!row;
}
const limits=new Map();
function burst(key,now,max=100){
  if(limits.size>=2048)limits.clear();
  const a=limits.get(key);
  if(!a||now-a.start>=5000){limits.set(key,{start:now,count:1});return true}
  return ++a.count<=max;
}
export async function api(req,db,now=Date.now()){
  if(req.method!=='POST')return error(405,'POST required.');
  if(req.headers.get('origin')!==new URL(req.url).origin||!['same-origin',null].includes(req.headers.get('sec-fetch-site'))||req.headers.get('x-crew')!=='1')return denied();
  if(req.headers.get('content-type')?.split(';')[0]!=='application/json'||req.headers.has('content-encoding'))return error(415,'JSON required.');
  const ip=req.headers.get('cf-connecting-ip')||'shared';
  const b=await parse(req);
  const diner=b?.op==='order'||b?.op==='status';
  if(!burst(diner?'diner:'+ip:ip,now,diner?360:100))return busy();
  if(!valid(b))return error(400,'Invalid command.');
  const query=(sql,...args)=>db.prepare(sql).bind(...args);
  // Diners get only their own ticket status. No player snapshots or staff tokens.
  if(b.op==='order'||b.op==='status'){
    const key=await digest(b.customer);
    if(b.op==='order'&&!await quota(db,'order:'+await digest(ip),160,now,60000))return busy();
    for(let n=0;n<6;n++){
      const row=await query('SELECT rev,state FROM rooms WHERE id=? AND expires>?',b.room,now).first();
      if(!row)return denied();
      const world=JSON.parse(row.state);
      if(world.door!==b.door)return denied();
      const {q,s}=world,guests=world.diners??={};
      const current=guests[key];
      const waiting=id=>q.waiting?.findIndex(j=>j.orderId===id)??-1;
      let meals=Q.meals(q);
      const pending=id=>waiting(id)>=0||meals.some(m=>m.orderId===id);
      function receipt(orderId){
        const slot=waiting(orderId),meal=meals.find(m=>m.orderId===orderId);
        return reply({orderId,meal:guests[key].meal,status:slot>=0?'Queued':!meal?'Served':meal.parts.some(t=>t.state==='waiting')?'Cooking':'Packing',
         position:slot+1,ready:meal?meal.parts.filter(t=>!t.extra&&t.state!=='waiting').length:0});
      }
      if(current&&(b.op==='status'||pending(current.orderId)))return receipt(current.orderId);
      if(b.op==='status')return reply({status:'Welcome'});
      tick(world,now);
      if(s.done)return error(409,'Between shifts. Please try again shortly.');
      const entries=Object.entries(guests);
      if(current&&now-current.at<10000)return busy();
      if(entries.length>=128&&!current){
        const old=entries.filter(([,v])=>!pending(v.orderId)).sort((a,b)=>a[1].at-b[1].at)[0];
        if(!old)return error(409,'The queue is full. Try again later.');
        delete guests[old[0]];
      }
      const orderId=Q.admit(q,s,b.variant);
      const meal=Q.menu(b.variant).name;
      guests[key]={orderId,at:now,meal};
      const res=await query('UPDATE rooms SET state=?,rev=rev+1 WHERE id=? AND rev=? AND expires>?',JSON.stringify(world),b.room,row.rev,now).run();
      if(res.meta.changes){meals=Q.meals(q);return receipt(orderId)}
    }
    return error(409,'Busy counter. Please retry.');
  }
  if(b.op==='create'||b.op==='join'){
    const key=await digest(Math.floor(now/3600000)+'/'+ip);
    if(!await quota(db,b.op+key,b.op==='create'?10:30,now,600000))return busy();
    const token=random(32),hash=await digest(token);
    if(b.op==='create'){
      if(!await quota(db,'global-create',80,now,60000))return busy();
      const room=random(16),invite=random(16),world=create(now,b.nick);
      const res=await db.batch([
        query('DELETE FROM quotas WHERE until<=?',now),
        query('DELETE FROM rooms WHERE expires<=?',now),
        query('INSERT INTO rooms(id,invite,host,rev,expires,state) SELECT ?,?,?,0,?,? WHERE (SELECT count(*) FROM rooms)<300',room,await digest(invite),hash,now+3600000,JSON.stringify(world))
      ]);
      if(!res[2].meta.changes)return busy();
      return reply({room,token,invite,...snapshot(world,0,now)});
    }
    const invite=await digest(b.invite);
    for(let n=0;n<4;n++){
      const row=await query('SELECT id,state,rev FROM rooms WHERE invite=? AND expires>?',invite,now).first();
      if(!row)return denied();
      const room=JSON.parse(row.state);tick(room,now);
      const i=join(room,now,b.nick);if(i<0)return denied();
      (room.keys??={})[i]=hash;room.inviteUsed=true;
      const res=await query('UPDATE rooms SET invite=NULL,state=?,rev=rev+1 WHERE id=? AND rev=? AND invite=? AND expires>?',JSON.stringify(room),row.id,row.rev,invite,now).run();
      if(res.meta.changes)return reply({room:row.id,token,...snapshot(room,i,now)});
    }
    return error(409,'Please try joining again.');
  }
  const auth=req.headers.get('x-crew-session');
  if(!auth||!/^[0-9a-f]{64}$/.test(auth))return denied();
  const hash=await digest(auth);
  for(let n=0;n<5;n++){
    const row=await query('SELECT rev,state,host,guest FROM rooms WHERE id=? AND expires>?',b.room,now).first();
    if(!row)return denied();
    const room=JSON.parse(row.state),i=row.host===hash?0:row.guest===hash?1:Number(Object.keys(room.keys||{}).find(k=>room.keys[k]===hash)),a=room.players[i];
    if(!a||a.vacant)return denied();
    if(['doors','invite'].includes(b.op)&&i!==0)return denied();
    const write=b.op!=='poll'||now-a.seen>6500;
    if(b.op!=='poll'&&a.seq+1!==b.seq)return error(409,'Game updated. Reconnecting.');
    if(b.op!=='poll'&&b.op!=='leave'&&now-a.last<(b.op==='step'?75:240))return busy();
    tick(room,now);
    a.seen=now;
    let result={},sql='';
    if(b.op==='invite'){
      if(![1,2,3].some(k=>!room.players[k]||room.players[k].vacant)){
        const slot=[1,2,3].find(k=>!room.players[k].seen);
        if(!slot)return error(409,'All four staff slots are taken.');
        room.players[slot].vacant=true;if(room.keys)delete room.keys[slot];
        if(slot===1)sql=',guest=NULL';
      }
      room.inviteUsed=false;
      const fresh=random(16);a.seq=b.seq;a.last=now;
      const changed=await query('UPDATE rooms SET invite=?,state=?,rev=rev+1'+sql+' WHERE id=? AND rev=? AND expires>?',await digest(fresh),JSON.stringify(room),b.room,row.rev,now).run();
      if(!changed.meta.changes)continue;
      return reply({...snapshot(room,i,now),ok:true,invite:fresh});
    }
    if(b.op==='leave'){
      if(i===0){
        const res=await query('DELETE FROM rooms WHERE id=? AND rev=? AND host=?',b.room,row.rev,hash).run();
        if(!res.meta.changes)continue;
        return reply({left:true});
      }
      release(room,i);a.vacant=true;if(room.keys)delete room.keys[i];
      if(i===1)sql=',guest=NULL';
    }else if(b.op==='doors'){
      room.door=room.door?null:random(16);
      a.seq=b.seq;a.last=now;result={ok:true};
    }else if(b.op!=='poll'){
      a.seq=b.seq;result=act(room,i,b,now);a.last=now;
    }
    if(write){
      const res=await query('UPDATE rooms SET state=?,rev=rev+1'+sql+' WHERE id=? AND rev=? AND expires>?',JSON.stringify(room),b.room,row.rev,now).run();
      if(!res.meta.changes)continue;
    }
    if(b.op==='leave')return reply({left:true});
    return reply({...snapshot(room,i,now),...result});
  }
  return error(409,'Game updated. Reconnecting.');
}
