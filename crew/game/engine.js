/* SPDX-License-Identifier: AGPL-3.0-only */
export const E=(()=>{
const WIDTH=18,HEIGHT=12,DT=.6,DAY_LENGTH=24*60,SHIFT_LENGTH=8*60;
const fixtures=[{id:'stock',x:1,y:1,w:2,label:'Supply shelves',kind:'rack'},{id:'cart',x:1,y:6,w:2,label:'Cleaning cart',kind:'rack'},{id:'trayReturn',x:14,y:8,w:2,label:'Tray return',kind:'trayrack'},{id:'wash',x:4,y:1,label:'Handwash basin',kind:'sink'},{id:'utility',x:1,y:3,label:'Mop sink',kind:'sink'},{id:'waste',x:16,y:1,label:'Waste bay',kind:'bin'},{id:'office',x:10,y:1,w:2,label:'Clock out',kind:'desk'},{id:'grill',x:4,y:3,w:2,label:'Burgers',kind:'grill'},{id:'assembly',x:7,y:3,w:2,label:'Assembly',kind:'prep'},{id:'fryer',x:9,y:3,w:2,label:'Fries',kind:'fryer'},{id:'drinks',x:12,y:3,w:2,label:'Drinks',kind:'drink'},{id:'pickup',x:9,y:5,w:2,label:'Pickup',kind:'counter'},{id:'inside',x:7,y:1,w:2,label:'Service shelf',kind:'shelf'},{id:'spill',x:9,y:8,label:'Spill',kind:'spill'},{id:'toilet',x:1,y:9,label:'Toilet',kind:'toilet'},{id:'t1',x:5,y:7,w:2,label:'Table 1',kind:'table'},{id:'t2',x:11,y:7,w:2,label:'Table 2',kind:'table'},{id:'t3',x:5,y:10,w:2,label:'Table 3',kind:'table'},{id:'t4',x:11,y:10,w:2,label:'Table 4',kind:'table'},{id:'bin',x:16,y:8,label:'Lobby bin',kind:'bin'}];
const distanceTo=(f,x,y)=>Math.max(f.x-x,0,x-(f.x+(f.w||1)-1))+Math.max(f.y-y,0,y-(f.y+(f.h||1)-1));
const tools=['blue','green','red','liner','bag','mop','trayDirty','trayEmpty','none'];
const itemNames={blue:'Blue cloth',green:'Green cloth',red:'Red cloth',liner:'Bin liner',bag:'Full rubbish bag',mop:'Mop',trayDirty:'Dirty tray',trayEmpty:'Empty tray',none:'Empty hands'};
const taskLabels={clear:'Picked up dirty tray',emptyTray:'Emptied tray into bin',returnTray:'Returned empty tray',parkTray:'Parked dirty tray',retrieveTray:'Retrieved dirty tray',wipe:'Wipe surface',wipeAround:'Surface clean · tray still on table',toilet:'Clean restroom',remove:'Remove full liner',replace:'Fit fresh liner',dispose:'Dispose of waste',wash:'Wash hands',collect:'Collect equipment',rest:'Take a breather',mop:'Mop floor',inside:'Clean service shelf'};
const profiles=[{name:'Nurul',height:155,skin:'#a56e48',shirt:'#e9ba36',hair:'#332923',style:'tucked'},{name:'Arun',height:183,skin:'#835337',shirt:'#343b40',hair:'#302723',style:'loose'},{name:'Wei Jie',height:171,skin:'#e0ae84',shirt:'#bf4a40',hair:'#3b3029',style:'tucked'},{name:'Siti',height:164,skin:'#bf855b',shirt:'#343b40',hair:'#35302b',style:'loose'},{name:'Priya',height:176,skin:'#975b40',shirt:'#e9ba36',hair:'#322725',style:'tucked'},{name:'Hafiz',height:190,skin:'#b47c52',shirt:'#bf4a40',hair:'#332c27',style:'loose'}];
function create(seed=42,profile=0){const person=profiles[profile]||profiles[0];const s={version:'0.0.31',seed,t:0,p:{x:3,y:6,dir:'down',energy:100,dirty:false,...person,profile,equipped:'none',hands:[null,null],gearHands:[null,null],selectedGear:null,inv:{blue:0,green:0,red:0,liner:0,bag:0,mop:0,trayDirty:0,trayEmpty:0}},tables:{t1:2,t2:1,t3:0,t4:0},toilet:1,inside:1,spill:1,bin:80,binLined:true,tray:{source:null,parked:false},returnedTrays:0,stock:{blue:1,green:2,red:2,liner:1,mop:0},staged:{stock:{},cart:{mop:1,blue:1}},gear:[{id:'B1',type:'blue',loc:'stock',dirt:0},{id:'B2',type:'blue',loc:'cart',dirt:0},{id:'G1',type:'green',loc:'stock',dirt:0},{id:'G2',type:'green',loc:'stock',dirt:0},{id:'R1',type:'red',loc:'stock',dirt:0},{id:'R2',type:'red',loc:'stock',dirt:0},{id:'M1',type:'mop',loc:'cart',dirt:0}],supplies:{sanitiser:{amount:500,capacity:500,unit:'ml'},floorSolution:{amount:1000,capacity:1000,unit:'ml'},soap:{amount:250,capacity:250,unit:'ml'},detergent:{amount:500,capacity:500,unit:'ml'},reserve:{sanitiser:1000,floorSolution:2000,soap:500,detergent:1000,liner:10}},npc:{x:12,y:2,energy:100,phase:'idle',target:null,gear:null,next:8},npcClock:0,claimedTarget:null,customers:[],nextArrival:0,arrival:0,completed:0,score:0,satisfaction:80,steps:0,trail:[[3,6]],events:[],message:'Welcome! Pick up the dirty tray, empty it and return it before wiping the table.',day:DAY_LENGTH,shift:SHIFT_LENGTH,shiftStart:0,shiftNumber:1,done:false};population(s);lobbyTick(s,0);return s;}
const site=id=>fixtures.find(f=>f.id===id);const adjacent=(s,id)=>{let f=site(id);return f&&distanceTo(f,s.p.x,s.p.y)<=1;};
function emit(s,type,detail){s.events.push({seq:s.events.length+1,sim_seconds:+s.t.toFixed(3),actor_kind:'human',type,...detail});}
// Inspired by Park et al., Generative Agents (2023), arXiv:2304.03442.
// A single simulation clock owns observations, retrieval, reflection and plans.
// Only fictional characters and game events go into memory.
const regulars=[
 {name:'Mei',trait:'Likes a quiet corner',seat:'t3',wait:14,stay:32,skin:'#db9d70',shirt:'#278782',hair:'#372b33'},
 {name:'Ravi',trait:'On a short lunch break',seat:'t2',wait:7,stay:20,skin:'#995132',shirt:'#5b68b4',hair:'#251e26'},
 {name:'Aisyah',trait:'Always makes time for friends',seat:'t4',wait:22,stay:40,skin:'#b6754a',shirt:'#be4d70',hair:'#623046'},
 {name:'Ben',trait:'Keeps an eye on cleanliness',seat:'t1',wait:12,stay:28,skin:'#e7af81',shirt:'#3977a2',hair:'#70442f'}
];
function population(s){
 if(s.people)return s.people;
 s.people=regulars.map((r,i)=>({visits:0,memory:[],plan:'Try Table '+r.seat[1],belief:['I like to sit away from the counter.','I need to get back to work soon.','I’ll tell Ben if I find a good spot.','I’d rather wait than sit by a spill.'][i],emoji:'💭',next:i*18}));
 // Older rooms can have seated diners from before named regulars.
 for(const [i,g] of s.customers.entries()){
  g.who=i;g.name=regulars[i].name;g.satAt=s.t;
  Object.assign(s.people[i],{visits:1,plan:'Eating at Table '+g.table[1],next:null});
 }
 s.lobbyStats={waves:0,shared:0,away:0,returned:0};
 return s.people;
}
function recall(a,now,topics=[]){
 return a.memory.map((e,i)=>({e,i,score:3/(1+Math.max(0,now-e.at)/40)+e.weight+(topics.includes(e.kind)?4:0)}))
  .sort((x,y)=>y.score-x.score||y.i-x.i).map(t=>t.e);
}
function remember(a,at,kind,text,weight=2,table=null){
 a.memory.push({at,kind,text,weight,table});
 if(a.memory.length>12)a.memory.shift();
}
function reflect(a,at){
 const recent=recall(a,at,['spill','clean','wait','wave','tip','welcome','full','easy']).slice(0,5);
 let trust=0,avoid=null,like=null;
 for(const e of recent){
  if(e.kind==='spill'||e.kind==='tip'){avoid??=e.table;trust--}
  if(e.kind==='wait'||e.kind==='full')trust--;
  if(e.kind==='clean'||e.kind==='easy'||e.kind==='welcome'){like??=e.table;trust++}
  if(e.kind==='wave')trust++;
 }
 a.trust=Math.max(-3,Math.min(3,trust));
 // A later firsthand cleanup or a fresh report can overturn an old warning.
 const last=a.memory.slice().reverse().find(e=>e.table===avoid&&['spill','tip','clean','welcome'].includes(e.kind));
 if(last&&['clean','welcome'].includes(last.kind))avoid=null;
 a.avoid=avoid;a.like=like===avoid?null:like;
 const source=recent.find(e=>e.table===like&&['clean','easy','welcome'].includes(e.kind));
 if(avoid)a.belief='I’ll keep away from Table '+avoid[1]+' if I can.';
 else if(like&&trust>0)a.belief=source?.kind==='welcome'?
   'I heard good things about Table '+like[1]+'. I’ll look there first.':
   'Table '+like[1]+' worked out well. I’ll look there first.';
 else if(trust<0)a.belief='Seats fill up here. I’ll give it less time.';
 else if(trust>0)a.belief='They noticed me. I can wait a little longer.';
}
function sayBack(a,at,emoji){a.emoji=emoji;a.until=at+6}
function greet(s){
 if(s.done)return;
 const people=population(s);
 for(const g of [...s.customers,...(s.waiter?[s.waiter]:[])]){
  if(g.waved)continue;
  const a=people[g.who];
  g.waved=true;s.lobbyStats.waves++;
  if(g===s.waiter){g.until+=6;a.plan='Waiting for a seat · '+Math.ceil(g.until-s.t)+'s'}
  else g.satisfaction=Math.min(100,g.satisfaction+10);
  remember(a,s.t,'wave',g===s.waiter?'The crew waved. I can wait six more seconds.':'The crew waved while I was eating.',4,g.table);
  reflect(a,s.t);sayBack(a,s.t,'👋');
 }
}
function freeSeats(s){
 return Object.keys(s.tables).filter(id=>s.tables[id]===0&&!reservedArea(s,id)&&!s.customers.some(g=>g.table===id));
}
function reservedArea(s,id){
 return (s.claims?s.claims.includes(id):s.claimedTarget===id)||s.savedTargets?.includes(id)||s.tray?.source===id||s.otherTrays?.includes(id);
}
function chooseSeat(s,i){
 const a=s.people[i],r=regulars[i],options=freeSeats(s);
 function utility(id){
  let score=(r.seat===id?3:0)+(a.like===id?5:0)-(a.avoid===id?9:0);
  if(a.strategy===id)score+=7;
  if(s.spill&&['t1','t2'].includes(id))score-=i===3?8:2;
  if((s.bin>=94||!s.binLined)&&id==='t2')score-=4;
  return score;
 }
 return options.sort((x,y)=>utility(y)-utility(x))[0];
}
function tellFriend(s,i,at,table,bad){
 const j=(i+1)%regulars.length,friend=s.people[j],name=regulars[i].name;
 const note=bad?'watch out for the spill by Table '+table[1]:'try Table '+table[1];
 remember(friend,at,bad?'tip':'welcome',name+' told me to '+note+'.',4,table);
 remember(s.people[i],at,'shared','I told '+regulars[j].name+' to '+note+'.',2,table);
 reflect(friend,at);s.lobbyStats.shared++;
 if(friend.next!=null){
  friend.next=Math.min(friend.next,at+12);
  friend.plan=friend.visits?returnPlan(friend.next):bad?'Look for another table':'Try Table '+table[1];
  friend.strategy=null;friend.insight=null;friend.decided=false;
 }
 sayBack(friend,at,'💬');
}
function returnPlan(at){return 'Back around '+Math.floor(at/60)+':'+String(at%60).padStart(2,'0')}
function finishVisit(s,g,at){
 const a=s.people[g.who];
 reflect(a,at);
 a.next=at+Math.max(22,54-7*(a.trust||0));
 a.plan=returnPlan(a.next);a.insight=null;
 a.strategy=null;a.decided=false;
}
function sit(s,g,table,at){
 const i=g.who,a=s.people[i],r=regulars[i];
 g.table=table;g.satAt=at;g.satisfaction=Math.min(100,s.satisfaction+(g.waved?10:0));
 g.leave=at+r.stay+(a.strategy==='linger'?8:0);
 s.customers.push(g);s.waiter=null;
 a.plan='Eating at Table '+table[1];
 remember(a,at,'seat',(g.waved?'A seat opened up at ':'I chose ')+'Table '+table[1]+'.',1,table);
 sayBack(a,at,g.waved?'🙌':a.visits>1?'👋':'🍔');
 emit(s,'npc_arrival',{actor_kind:'npc',customer:g.id,table});
}
function lobbyTick(s,at){
 const people=population(s);
 for(const g of s.customers){
  const a=people[g.who],table=g.table;
  const nearSpill=!!s.spill&&['t1','t2'].includes(table);
  const target=s.satisfaction+(g.waved?12:0)-(nearSpill?(g.who===3?38:22):0);
  g.satisfaction=Math.min(100,Math.max(0,g.satisfaction+(target-g.satisfaction)/12));
  if(nearSpill&&!g.sawSpill){
   g.sawSpill=true;
   remember(a,at,'spill','There was a spill by Table '+table[1]+'.',4,table);
   a.insight=null;reflect(a,at);
   a.plan='Watching the spill · Table '+table[1];sayBack(a,at,'💦');
   if(!g.warned){g.warned=true;tellFriend(s,g.who,at,table,true)}
   g.leave=Math.min(g.leave,at+(g.who===3?6:12));
  }else if(!nearSpill&&g.sawSpill){
   g.sawSpill=false;g.cleaned=true;
   remember(a,at,'clean','They mopped by Table '+table[1]+' while I was here.',5,table);
   reflect(a,at);a.plan='Staying longer · Table '+table[1];g.leave+=8;
   g.satisfaction=Math.min(100,g.satisfaction+15);sayBack(a,at,'✨');
  }
  if(at<g.leave)continue;
  const tidy=(g.waved||g.cleaned||g.who===3||a.strategy==='tidy')&&s.binLined&&s.bin<=92&&!s.binBusy;
  s.tables[table]=tidy?1:2;
  if(tidy){s.bin+=8;s.returnedTrays++;s.lobbyStats.returned++;
   remember(a,at,'tray','I cleared my own tray.',2,table)}
  if(!g.sawSpill){
   remember(a,at,'easy','I finished lunch at Table '+table[1]+'.',2,table);
   if(g.waved||g.cleaned||g.who===2||g.satisfaction>=78)tellFriend(s,g.who,at,table,false);
  }
  if(g.id%3===0)s.spill=1;
  if(g.id%4===0)s.toilet=1;
  finishVisit(s,g,at);
  emit(s,'npc_departure',{actor_kind:'npc',customer:g.id,table,tidy});
 }
 s.customers=s.customers.filter(g=>g.leave>at);
 if(!s.waiter&&at>=s.nextArrival){
  const i=people.map((a,i)=>({a,i})).filter(({a})=>a.next!=null&&a.next<=at).sort((x,y)=>x.a.next-y.a.next)[0]?.i;
  if(i!==undefined){
   const a=people[i],r=regulars[i];a.visits++;a.next=null;
   reflect(a,at);
   const patience=r.wait+3*(a.trust||0)+(a.strategy==='linger'?8:a.strategy==='quick'?-6:0);
   s.waiter={who:i,id:++s.arrival,name:r.name,until:at+Math.max(4,patience)};
   s.nextArrival=at+13;
   if(!freeSeats(s).length){
    remember(a,at,'wait','No clean table was free.',2);
    sayBack(a,at,'⏳');
   }
  }
 }
 if(s.waiter){
  const g=s.waiter,a=people[g.who],table=chooseSeat(s,g.who);
  if(table)sit(s,g,table,at);
  else if(at>=g.until){
   remember(a,at,'full','I gave up waiting for a table.',4);
   s.lobbyStats.away++;s.waiter=null;
   finishVisit(s,g,at);sayBack(a,at,'🥡');
  }else a.plan='Waiting for a seat · '+Math.ceil(g.until-at)+'s';
 }
}
// A relief worker fills one vacant place. Real staff always take priority.
function crewRoute(s,x,y,id){const f=site(id),q=[[x,y,[]]],seen=new Set([x+','+y]);for(let i=0;i<q.length;i++){const [a,b,path]=q[i];if(distanceTo(f,a,b)<=1)return path;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=a+dx,ny=b+dy,k=nx+','+ny;if(!seen.has(k)&&valid(s,nx,ny)){seen.add(k);q.push([nx,ny,[...path,[nx,ny]]]);}}}return [];}
function setBuddy(s,active){
 s.noBuddy=!active;
 if(!active&&(s.npc.gear||s.npc.target))buddyTick(s,s.t);
}
function buddyTick(s,at){
 const n=s.npc;
 if(!n.memory)Object.assign(n,{memory:[],plan:'Looking for work',belief:'I can help with wiping.',tables:0,shelves:0});
 const putBack=()=>{
  const g=s.gear.find(g=>g.id===n.gear&&g.loc==='npc');
  if(g){
   g.loc=n.home;
   const rack=s.staged[n.home];rack[g.type]=(rack[g.type]||0)+1;
   emit(s,'place',{actor_kind:'npc',gear_id:g.id,station:g.loc,item:g.type});
  }
  n.gear=null;n.target=null;n.phase='idle';
 };
 if(s.noBuddy){
  if(n.gear||n.target)putBack();
  n.plan='Off duty · human crew on the floor';n.next=at+3;return;
 }
 if(n.next>at)return;
 n.next=at+1;
 const step=id=>{
  if(distanceTo(site(id),n.x,n.y)<=1)return true;
  const next=crewRoute(s,n.x,n.y,id)[0];
  if(next){
   [n.x,n.y]=next;n.energy=Math.max(0,n.energy-.35);
   emit(s,'npc_move',{actor_kind:'npc',actor_id:'crew-1',x:n.x,y:n.y,scheduled_seconds:at});
  }
  return false;
 };
 const eligible=id=>!reservedArea(s,id)&&(id==='inside'?s.inside:s.tables[id]===1&&!s.customers.some(c=>c.table===id));
 const cloth=k=>s.gear.find(g=>g.type===k&&g.dirt<dirtyLimit&&['stock','cart'].includes(g.loc));
 if(n.phase==='idle'){
  n.energy=Math.min(100,n.energy+2);
  const jobs=[...Object.keys(s.tables),'inside'].filter(eligible)
   .filter(id=>cloth(id==='inside'?'green':'blue')&&s.supplies.sanitiser.amount>=8);
  if(!jobs.length||n.energy<20){n.plan=n.energy<12?'Taking a breather':'Watching for dirty tables';n.next=at+3;return}
  const preferShelf=n.tables>n.shelves+1&&!s.waiter;
  if(preferShelf&&jobs.includes('inside'))jobs.unshift('inside');
  n.target=jobs[0];n.type=n.target==='inside'?'green':'blue';
  n.phase='fetch';n.plan='Fetching a '+n.type+' cloth';
  if(s.waiter&&n.type==='blue')remember(n,at,'wait','Someone needs a seat. Tables first.',4);
 }
 if(['fetch','work'].includes(n.phase)&&!eligible(n.target)){
  remember(n,at,'yield','The crew took '+site(n.target).label+'. I’ll switch.',3);
  n.phase=n.gear?'return':'idle';n.plan='Leaving this job to the crew';n.next=at+2;return;
 }
 if(n.phase==='fetch'){
  const g=cloth(n.type);
  if(!g){n.phase='idle';return}
  if(!step(g.loc))return;
  const rack=s.staged[g.loc];
  if(rack[g.type]>0)rack[g.type]--;
  else if(g.loc==='stock'&&s.stock[g.type]>0)s.stock[g.type]--;
  else {n.phase='idle';return}
  n.home=g.loc;g.loc='npc';n.gear=g.id;n.phase='work';n.next=at+2;
  n.plan='Wiping '+site(n.target).label;
  emit(s,'collect',{actor_kind:'npc',gear_id:g.id,item:g.type,station:n.home});return;
 }
 if(n.phase==='work'){
  if(!step(n.target))return;
  const g=s.gear.find(g=>g.id===n.gear);
  if(g&&useTool(s,g,'npc')){
   const inside=n.target==='inside';
   if(inside){s.inside=0;n.shelves++}else{s.tables[n.target]=0;n.tables++}
   n.energy=Math.max(0,n.energy-3);
   remember(n,at,'work','I wiped '+site(n.target).label+'.',2,n.target);
   n.belief=n.tables>n.shelves+1?'I’ve focused on tables. Check the shelf next.':'When guests are waiting, tables come first.';
   emit(s,'task',{actor_kind:'npc',actor_id:'crew-1',task:inside?'inside':'wipe',station:n.target,gear_id:g.id});
  }
  n.phase='return';n.plan='Bringing the cloth back';n.next=at+4;return;
 }
 if(n.phase==='return'&&step(n.home)){putBack();n.next=at+5;n.plan='Checking the floor'}
}
function advance(s,seconds,cost=0){
 if(s.done)return;
 const end=s.t+Math.max(0,Math.min(seconds,s.day-s.t,s.shift-s.t));
 s.p.energy=Math.max(0,s.p.energy-cost);
 // Process long actions and variably spaced polls in the same order as short steps.
 for(let at=Math.floor(s.t)+1;at<=end;at++){
  s.t=at;
  const target=100-Object.values(s.tables).filter(Boolean).length*7-(s.spill?15:0)-(s.bin>=80?10:0)-(s.toilet?8:0);
  s.satisfaction+=(target-s.satisfaction)/35;
  buddyTick(s,at);lobbyTick(s,at);
 }
 s.t=end;
 if(s.t>=s.day||s.t>=s.shift){
  s.done=true;s.message=s.t>=s.day?'Restaurant day complete.':'Employee shift complete.';
  emit(s,s.t>=s.day?'day_complete':'shift_complete',{shift:s.shiftNumber});
 }
}
function ergonomic(height,workHeight){const optimal=height*.56;return +(1+Math.max(0,Math.abs(workHeight-optimal)-8)/30).toFixed(2);}
function reject(s,msg){s.message=msg;return false;}
function valid(s,x,y){return x>=0&&x<WIDTH&&y>=0&&y<HEIGHT&&!fixtures.some(f=>distanceTo(f,x,y)===0&&f.kind!=='spill')&&!(y===4&&x>1&&x<16&&x!==6&&x!==11&&x!==15);}
function move(s,dx,dy,onShift=true){if(s.done||Math.abs(dx)+Math.abs(dy)!==1)return false;let p=s.p,x=p.x+dx,y=p.y+dy;if(!valid(s,x,y))return reject(s,'That route is blocked.');if(p.energy<.35)return reject(s,'Too tired — take a breather.');p.dir=dx<0?'left':dx>0?'right':dy<0?'up':'down';p.x=x;p.y=y;if(!onShift)return true;s.steps++;s.trail.push([x,y]);advance(s,DT,.35);emit(s,'move',{x,y,distance_m:.6,energy:.35,hands:[...p.hands]});return true;}
function gripSize(item){return ({blue:1,green:1,red:1,liner:1,mop:2,bag:2,trayDirty:1,trayEmpty:1})[item]||0;}
function freeHands(s){return s.p.hands.filter(x=>x===null).length;}
function carry(s,item){const n=gripSize(item);if(!n||freeHands(s)<n)return false;for(let i=0;i<n;i++)s.p.hands[s.p.hands.indexOf(null)]=item;s.p.inv[item]++;return true;}
function release(s,item){if(!s.p.inv[item])return false;for(let i=0;i<gripSize(item);i++)s.p.hands[s.p.hands.indexOf(item)]=null;s.p.inv[item]--;if(s.p.equipped===item&&!s.p.inv[item])s.p.equipped='none';return true;}
function equip(s,item,hand){if(s.done)return false;if(!tools.includes(item)||item!=='none'&&!s.p.inv[item])return reject(s,'You are not carrying that item.');s.p.equipped=item;s.p.selectedGear=s.p.gearHands[hand]&&s.p.hands[hand]===item?s.p.gearHands[hand]:s.p.gearHands[s.p.hands.indexOf(item)]||null;advance(s,.4,.02);emit(s,'equip',{item,hands:[...s.p.hands]});s.message=item==='none'?'No active tool selected. Your hands still carry their items.':'Selected: '+itemNames[item];return true;}
function collect(s,item,station='stock'){if(s.done||!s.staged[station]||!adjacent(s,station))return reject(s,'Walk next to the supplies rack or utility cart.');if(s.p.dirty)return reject(s,'Wash hands before handling equipment.');if(!gripSize(item)||['bag','trayDirty','trayEmpty'].includes(item))return reject(s,'This is not a supply item.');if(freeHands(s)<gripSize(item))return reject(s,'Not enough free hands. Set something down at a rack or cart first.');const gear=cleaningType(item)?s.gear.filter(g=>g.type===item&&g.loc===station).sort((a,b)=>a.dirt-b.dirt)[0]:null;if(cleaningType(item)&&!gear)return reject(s,'That tool is no longer here. Check the other rack or wait for crew to return it.');const staged=s.staged[station];if(staged[item]>0)staged[item]--;else if(station==='stock'&&s.stock[item]>0)s.stock[item]--;else return reject(s,'No item available here.');carry(s,item);if(gear){gear.loc='player';for(let i=0;i<2;i++)if(s.p.hands[i]===item&&!s.p.gearHands[i]){s.p.gearHands[i]=gear.id;if(gripSize(item)===1)break;}}advance(s,2,.3);emit(s,'collect',{item,station,gear_id:gear?.id,dirt:gear?.dirt,hands:[...s.p.hands]});s.p.equipped=item;s.p.selectedGear=gear?.id||null;s.message='Equipped '+itemNames[item]+'.';return true;}
function place(s,item,station){if(s.done||!s.staged[station]||!adjacent(s,station))return reject(s,'Use the supplies rack or utility cart to put equipment down.');if(item==='bag')return reject(s,'Take the full rubbish bag to the waste bay.');if(item==='trayDirty'||item==='trayEmpty')return reject(s,'Use the tray return station, not the equipment rack.');if(!s.p.inv[item])return reject(s,'You are not holding that item.');const g=heldGear(s,item);if(g){for(let i=0;i<2;i++)if(s.p.gearHands[i]===g.id){s.p.gearHands[i]=null;s.p.hands[i]=null;}s.p.inv[item]--;g.loc=station;if(s.p.selectedGear===g.id){s.p.selectedGear=null;s.p.equipped='none';}}else release(s,item);s.staged[station][item]=(s.staged[station][item]||0)+1;advance(s,1,.1);emit(s,'place',{item,station,hands:[...s.p.hands]});s.message='Placed '+itemNames[item]+' at '+site(station).label+'.';return true;}
function cleaningType(k){return ['blue','green','red','mop'].includes(k);}
function heldGear(s,k){return s.gear.find(g=>g.id===s.p.selectedGear&&g.loc==='player'&&g.type===k)||s.gear.find(g=>g.loc==='player'&&g.type===k);}
const cleaningRules={blue:{supply:'sanitiser',dose:8,dirt:22},green:{supply:'sanitiser',dose:8,dirt:18},red:{supply:'sanitiser',dose:12,dirt:35},mop:{supply:'floorSolution',dose:60,dirt:35}};
const dirtyLimit=75;
const supplyNames={sanitiser:'Surface sanitiser',floorSolution:'Floor solution',soap:'Hand soap',detergent:'Tool detergent',liner:'Bin liners'};
function consume(s,key,qty,actor='human'){const v=s.supplies[key];if(!v||v.amount<qty)return false;v.amount-=qty;emit(s,'consume',{actor_kind:actor,supply:key,quantity:qty,remaining:v.amount});return true;}
function useTool(s,g,actor='human'){const r=cleaningRules[g?.type];if(!r||g.dirt>=dirtyLimit||!consume(s,r.supply,r.dose,actor))return false;g.dirt=Math.min(100,g.dirt+r.dirt);emit(s,'tool_soiling',{actor_kind:actor,gear_id:g.id,item:g.type,dirt:g.dirt});return true;}
function toolReady(s,k){const g=heldGear(s,k),r=cleaningRules[k];if(!g)return reject(s,'Select the required cleaning tool first.');if(g.dirt>=dirtyLimit)return reject(s,'Tool is too dirty. Wash it at the tool wash sink.');if(s.supplies[r.supply].amount<r.dose)return reject(s,'Not enough '+supplyNames[r.supply]+'. Refill from supplies.');return true;}
function washTool(s,k){if(!adjacent(s,'utility'))return reject(s,'Go to the tool wash sink, not the handwash sink.');const g=heldGear(s,k);if(!g)return reject(s,'Carry the tool to wash it.');if(!consume(s,'detergent',15))return reject(s,'Tool detergent is empty. Refill it from supplies.');g.dirt=0;s.p.dirty=true;advance(s,12,.7);emit(s,'wash_tool',{gear_id:g.id,item:k,dirt:0});s.message='Cleaned '+itemNames[k]+'. Wash your hands before handling clean supplies.';return true;}
function refill(s,key,restored=false){if(key==='liner'&&!restored)return reject(s,'Find a carton of liners in the stockroom.');if(!adjacent(s,'stock'))return reject(s,'Go to the supplies rack to refill.');if(freeHands(s)<2)return reject(s,'Free both hands before refilling.');const reserve=s.supplies.reserve;if(!Object.hasOwn(reserve,key))return reject(s,'Unknown supply.');const v=s.supplies[key],needed=key==='liner'?5-s.stock.liner:v.capacity-v.amount,qty=Math.min(Math.max(0,needed),reserve[key]);if(qty<=0)return reject(s,'Already full or reserve is empty.');reserve[key]-=qty;if(key==='liner')s.stock.liner+=qty;else v.amount+=qty;advance(s,5,.3);emit(s,'refill',{supply:key,quantity:qty,remaining_reserve:reserve[key]});s.message='Refilled '+supplyNames[key]+' by '+qty+(key==='liner'?' liners':' ml')+'.';return true;}
function act(s,id){if(s.done||!adjacent(s,id))return reject(s,'Walk next to the task first.');let p=s.p,f=site(id),a='',sec=0,e=0;if(p.energy<3&&id!=='wash')return reject(s,'Too tired — take a breather.');if(f.kind==='table'){if(s.customers.some(c=>c.table===id))return reject(s,'A customer is still using this table.');if(!s.tables[id])return reject(s,'Table is already clean.');if(s.tables[id]===2&&p.equipped==='blue'&&!s.wiped?.[id]){
 if(p.dirty)return reject(s,'Wash hands before wiping a table.');
 if(!toolReady(s,'blue'))return false;
 useTool(s,heldGear(s,'blue'));(s.wiped??={})[id]=true;
 a='wipeAround';sec=6;e=.8;
}else if(s.tables[id]===2){if(s.tray.source)return reject(s,'Finish returning the previous tray first.');if(!freeHands(s))return reject(s,'Free one hand to carry the tray.');carry(s,'trayDirty');p.equipped='trayDirty';p.dirty=true;s.tray.source=id;s.tray.parked=false;s.tables[id]=1;a='clear';sec=3;e=.5;}else{if(s.tray.source===id)return reject(s,'Empty and return this table’s tray first.');if(p.equipped!=='blue')return reject(s,'Equip a blue lobby cloth.');if(p.dirty)return reject(s,'Wash hands before wiping a table.');if(!toolReady(s,'blue'))return false;useTool(s,heldGear(s,'blue'));s.tables[id]=0;a='wipe';sec=6;e=.8;s.completed++;}}else if(id==='toilet'){if(!s.toilet)return reject(s,'Restroom already cleaned.');if(p.equipped!=='red')return reject(s,'Equip the dedicated red cloth.');if(!toolReady(s,'red'))return false;useTool(s,heldGear(s,'red'));s.toilet=0;p.dirty=true;a='toilet';sec=9;e=1.2;s.completed++;}else if(id==='inside'){if(!s.inside)return reject(s,'Service shelf is already clean.');if(p.equipped!=='green'||p.dirty)return reject(s,'Use a green cloth with clean hands.');if(!toolReady(s,'green'))return false;useTool(s,heldGear(s,'green'));s.inside=0;a='inside';sec=7;e=.9;s.completed++;}else if(id==='spill'){if(!s.spill)return reject(s,'Floor is already clean.');if(p.equipped!=='mop')return reject(s,'Equip the mop.');if(!toolReady(s,'mop'))return false;useTool(s,heldGear(s,'mop'));s.spill=0;a='mop';sec=8;e=1.1;p.dirty=true;s.completed++;}else if(id==='bin'){if(p.inv.trayDirty){if(!s.binLined||s.bin+8>100)return reject(s,'Bin cannot accept more rubbish. Park the tray at Tray return, then service the bin.');release(s,'trayDirty');carry(s,'trayEmpty');p.equipped='trayEmpty';s.bin+=8;a='emptyTray';sec=4;e=.6;}else if(p.inv.trayEmpty)return reject(s,'Take the empty tray to Tray return beside the bin.');else if(s.binLined&&s.bin>=80){if(freeHands(s)<2)return reject(s,'A full rubbish bag needs both hands. Put equipment down first.');s.binLined=false;s.bin=0;carry(s,'bag');p.equipped='bag';p.dirty=true;a='remove';sec=5;e=1.4;}else if(!s.binLined){if(p.equipped!=='liner')return reject(s,'Equip a fresh bin liner.');if(p.dirty)return reject(s,'Wash hands before fitting a clean liner.');release(s,'liner');s.binLined=true;a='replace';sec=4;e=.5;s.completed++;}else return reject(s,'Bin is not full yet.');}else if(id==='trayReturn'){if(p.inv.trayEmpty){release(s,'trayEmpty');s.returnedTrays++;
 const table=s.tray.source;
 if(s.wiped?.[table]){delete s.wiped[table];s.tables[table]=0;s.completed++;}
 s.tray={source:null,parked:false};
 if(p.equipped==='none'&&p.inv.blue){p.equipped='blue';p.selectedGear=p.gearHands[p.hands.indexOf('blue')];}
 a='returnTray';sec=3;e=.3;}else if(p.inv.trayDirty){if(s.tray.parked)return reject(s,'Dirty tray buffer occupied.');release(s,'trayDirty');s.tray.parked=true;a='parkTray';sec=2;e=.2;}else if(s.tray.parked){if(!freeHands(s))return reject(s,'Free one hand to retrieve the tray.');carry(s,'trayDirty');p.equipped='trayDirty';p.dirty=true;s.tray.parked=false;a='retrieveTray';sec=2;e=.2;}else return reject(s,'Bring a tray here to return it.');}else if(id==='waste'){if(p.equipped!=='bag')return reject(s,'Carry a full rubbish bag to the waste bay.');release(s,'bag');p.dirty=true;a='dispose';sec=3;e=1;}else if(id==='wash'){if(s.p.hands.some(k=>k&&!['blue','red','green'].includes(k)))return reject(s,'Put bulky items down before washing your hands.');if(!consume(s,'soap',3))return reject(s,'Hand soap empty. Refill it from supplies.');p.dirty=false;a='wash';sec=20;e=.3;}else if(id==='utility')return washTool(s,p.equipped);else if(id==='assembly'||id==='grill'||id==='drinks'){return reject(s,'Production station locked: food safety and station training required.');}else return reject(s,'No task available here.');const workHeight={wipe:75,clear:75,emptyTray:95,returnTray:95,parkTray:95,retrieveTray:95,inside:105,toilet:55,remove:95,replace:95,mop:85,dispose:85,wash:90}[a]||90;const factor=ergonomic(p.height,workHeight);e=+(e*factor).toFixed(3);advance(s,sec,e);emit(s,'task',{task:a,station:id,duration:sec,energy:e,ergonomic_factor:factor,work_height_cm:workHeight,equipped:p.equipped,hands:[...p.hands]});if(!s.done)s.message=taskLabels[a]+(factor>1?' · Reach ×'+factor:'');return true;}
function nextShift(s){if(!s.done||s.t>=s.day)return false;s.lobbyBase={...s.lobbyStats};s.shiftStart=s.t;s.shift=Math.min(s.day,s.t+SHIFT_LENGTH);s.shiftNumber++;s.done=false;s.message='Clocked in for shift '+s.shiftNumber+'.';emit(s,'shift_start',{shift:s.shiftNumber,deadline:s.shift});return true;}
function rest(s){if(s.done)return false;advance(s,12);s.p.energy=Math.min(100,s.p.energy+8);emit(s,'rest',{duration:12});s.message='Recovered energy.';return true;}
return {create,setBuddy,regulars,population,greet,recall,advance,nextShift,DAY_LENGTH,SHIFT_LENGTH,move,equip,collect,place,distanceTo,freeHands,gripSize,act,rest,heldGear,cleaningRules,dirtyLimit,washTool,refill,supplyNames,fixtures,itemNames,adjacent,valid,profiles,ergonomic,WIDTH,HEIGHT};})();
export const Q=(()=>{
 // Co-op shares only these fixed emoji codes, never player-authored chat.
 const signals=[['👋','Hello'],['👍','OK'],['🆘','Help'],['⏳','Wait'],['🙏','Thanks'],['✅','Done'],['😅','Oops'],['🎉','Yay']];
 const sayMs=5000;
 function nameOK(value){
  return typeof value==='string' && Array.from(value).length<=12 &&
   (value==='' || (/^[\p{L}\p{N}][\p{L}\p{N}\p{M} .'’_\-]*$/u.test(value)&&value===value.trim()&&!/\p{Default_Ignorable_Code_Point}/u.test(value)));
 }
 function thought(p,a,o){
  if(p.energy<20)return ['😴','Low energy'];
  if(a?.done&&!p.inv.trayDirty&&!p.inv.trayEmpty&&!p.inv.bag)return ['✅','Job done'];
  if(!a)return ['🤔','Choosing a job'];
  if(o?.kind==='wait')return ['⏳','Waiting'];
  if(o?.station==='wash')return ['🧼','Wash hands'];
  if(o?.station==='trayReturn'||p.inv.trayDirty)return ['🍽️','Return tray'];
  return ({hot:['☕','Hot drinks'],cold:['🥤','Cold drinks'],fries:['🍟','Fries'],burger:['🍔','Burgers'],pack:['🛍️','Assembly'],
    spill:['🧹','Mop the floor'],bin:['🗑️','Rubbish'],toilet:['🚽','Restroom'],shelf:['🧽','Clean shelf'],table:['🧽','Clean table']})[a.type]||['📋','Jobs'];
 }
 const templates={
 table:{title:"Clean a dining table",steps:[{task:"wipe",tool:"blue"}]},
 spill:{title:"Mop the floor",steps:[{task:"mop",tool:"mop"}]},
 bin:{title:"Empty and reline the lobby bin",steps:[{task:"remove",empty:true},{task:"dispose",station:"waste",tool:"bag"},{task:"wash",station:"wash"},{task:"replace",tool:"liner"}]},
 toilet:{title:"Clean the restroom",steps:[{task:"toilet",tool:"red"}]},
 shelf:{title:"Clean the service shelf",steps:[{task:"inside",tool:"green"}]}
 };
 // Each meal owns a shelf. Production tickets fill its slots, assembly consumes them.
 const counters={hot:'drinks',cold:'drinks',fries:'fryer',burger:'grill',pack:'assembly'};
 const stationNames={hot:'Hot drinks',cold:'Cold drinks',fries:'Fries',burger:'Burgers',pack:'Assembly'};
 const sizes=['Small','Medium','Large'];
 for(const type of Object.keys(counters)){
  templates[type]={title:stationNames[type],steps:[{task:'serve'}]};
 }
 // Proficiency follows the employee. Snapshot the pace when a recipe is started.
 function rank(p){
  const xp=p.xp||0,level=+(xp>=3)+(xp>=9)+(xp>=18);
  return {xp,level,name:['Recruit','Lance corporal','Corporal','Sergeant'][level],
   badge:'❯'.repeat(level),next:[3,9,18,null][level]};
 }
 function stats(s){
  if(s.p.stats?.shift!==s.shiftNumber)s.p.stats={shift:s.shiftNumber,at:s.shiftStart,
   jobs:0,points:0,misses:0,late:0,orders:0,restocks:0,assists:0,left:0,tidied:0};
  return s.p.stats;
 }
 function memo(q,s){
  return {...stats(s),out:s.t,lobby:Object.fromEntries(Object.entries(s.lobbyStats||{}).map(([k,v])=>[k,v-(s.lobbyBase?.[k]||0)])),rank:rank(s.p),score:s.score-(s.baseScore||0),
   teamOrders:(q.served||0)-(s.baseOrders||0),mood:Math.round(s.satisfaction),
   cartons:s.mess?.shelf.cart.filter(Boolean).length||0,dayEnd:s.t>=s.day};
 }
 function recipe(j){
  const v=j.variant||0,hot=j.type==='hot',iced=j.type==='cold';
  const step=(label,choices=[label],field)=>({label,choices,field});
  const timer=(label,stop,ms)=>({label,stop,ms:Math.round(ms*(1-.07*(j.level||0))),choices:[label]});
  const shelf=step('Place on shelf');
  if(j.type==='pack'){
   // Stable choice indices let a second player deliver food while packing is open.
   const choices=j.parts.map(p=>(p.extra?'Add ':'Pull ')+p.name);
   const available=j.parts.findIndex(p=>p.state==='ready');
   const steps=j.parts.map((p,i)=>step(i<(j.prep?.index||0)?'Packed':
    available<0?'Waiting for food':choices[available],choices));
   return {name:'Pack #'+j.orderId,steps:[...steps,step('Hand over order')]};
  }
  if(hot||iced){
   const bases=hot?['Coffee','Cocoa']:['Cola','Lemon soda'];
   const base=bases[v%2],milk=hot&&(v%2===1||v%3!==2),ice=v%3!==1;
   return {name:hot?base+(milk?' with milk':' · black'):base+(ice?' · ice':' · no ice'),steps:[
    step(hot?'Paper cup':'Cold cup',['Paper cup','Cold cup']),
    ...(iced?[step(ice?'Add ice':'No ice',['Add ice','No ice'],'ice')]:[]),step(base,bases,'drink'),
    timer(hot?'Start brewing':'Start pouring',hot?'Stop brewing':'Stop pouring',hot?5400:4400),
    ...(milk?[step('Add milk')]:[]),step('Take lid'),step('Fit lid'),...(iced?[step('Add straw')]:[]),shelf]};
  }
  if(j.type==='fries'){
   const size=sizes[v%3];
   return {name:size+' fries',size,steps:[step('Load basket'),timer('Lower basket','Lift basket',5900),
    step('Drain fries'),step('Salt'),step(size+' box',sizes.map(k=>k+' box'),'size'),step('Fill box'),shelf]};
  }
  const toppings=v%2?['Lettuce','Tomato']:['Cheese','Pickles'],bun=v%2?'Plain bun':'Sesame bun';
  return {name:(v%2?'Garden burger':'Cheeseburger')+' · '+bun.toLowerCase(),bun,steps:[
   timer('Grill patty','Flip patty',4900),timer('Sear second side','Take off grill',3900),
   step(bun,['Sesame bun','Plain bun']),
   ...['Patty',...toppings].map(t=>step(t,['Patty','Cheese','Pickles','Lettuce','Tomato','Top bun'])),
   ...(j.sauce?[step('House sauce')]:[]),step('Top bun',['Patty','Cheese','Pickles','Lettuce','Tomato','Top bun']),shelf]};
 }
 function meals(q){return q.jobs.filter(j=>j.type==='pack'&&!j.closed).sort((a,b)=>Number(!!b.live)-Number(!!a.live)||a.orderId-b.orderId)}
 // Promote a customer's order only into an untouched ticket slot.
 function menu(variant){
  const burger=Math.floor(variant/18),fries=Math.floor(variant/6)%3,drink=[0,3,2,4,1,5][variant%6];
  const name=[recipe({type:'burger',variant:burger}).name,sizes[fries]+' fries',
   recipe({type:drink%3===2?'hot':'cold',variant:drink}).name].join(' / ');
  return {burger,fries,drink,name};
 }
 function admit(q,s,variant){
  const orderId=q.nextOrder++;
  (q.waiting??=[]).push({orderId,variant});
  const spare=meals(q).find(m=>!m.live&&m.parts.every(t=>t.extra||t.state==='waiting')&&q.jobs.filter(j=>j.orderId===m.orderId)
   .every(j=>!j.quest&&!j.prep&&j.owner==null&&j.queuedBy==null&&!j.closed));
  if(spare)q.jobs=q.jobs.filter(j=>j.orderId!==spare.orderId);
  replenish(q,s);
  return orderId;
 }
 function replenish(q,s){
  for(let count=meals(q).length;count<3;count++){
   const request=q.waiting?.shift();
   const orderId=request?.orderId??q.nextOrder??101;
   if(!request)q.nextOrder=orderId+1;
   const choice=request&&menu(request.variant);
   const variant=choice?.burger??orderId-101;
   const drink=choice?.drink??variant;
   const ticket=type=>{
    const j={id:++q.serial,key:type+':'+orderId,type,target:counters[type],variant,orderId,
     created:s.t,due:1e9,overdue:false,closed:false,quest:null};
    if(request){
     if(type==='fries')j.variant=choice.fries;
     if(type==='hot'||type==='cold')j.variant=drink;
    }
    if(type==='burger')j.sauce=true;
    q.jobs.push(j);return j;
   };
   const parts=['burger','fries',drink%3===2?'hot':'cold'].map(type=>{
    const j=ticket(type);
    return {type,job:j.id,name:recipe(j).name,state:'waiting'};
   });
   parts.push({type:'napkin',name:'Napkin',extra:true,state:'ready'});
   if(variant%2)parts.push({type:'fork',name:'Utensils',extra:true,state:'ready'});
   const order=ticket('pack');order.parts=parts;if(request)order.live=true;
   record(s,'order_open',{orderId});
  }
 }
 // A missed timing window can spoil the order. Only a full overrun risks a burn.
 const hazards={hot:{name:'Steam burn',cost:5},fries:{name:'Oil splash',cost:8},burger:{name:'Grill burn',cost:10}};
 function expireOrder(j,player,now){
  if(!j?.prep||j.closed||j.prep.failed||j.prep.start==null)return false;
  const p=j.prep,step=recipe(j).steps[p.index];
  if(!step?.ms||now-p.start<step.ms)return false;
  p.failed=true;p.misses++;
  const hazard=hazards[j.type];
  if(hazard){
   const loss=Math.min(player.energy,hazard.cost);
   player.energy=Math.max(0,player.energy-loss);
   p.note=hazard.name+'! −'+Math.round(loss)+' energy. Reset to try again.';
  }else p.note='Cup overflowed. Reset and pour again.';
  return true;
 }
 // Options can be set before their recipe step. A matching selection advances
 // only when the preceding work is done. Retain completed picks in older rooms.
 function selections(j,steps=recipe(j).steps){
  const p=j.prep,values={};
  for(const [i,t] of steps.entries())if(t.field)
   values[t.field]=p.picks?.[t.field]??(i<p.index?t.label:null);
  return values;
 }
 function editable(j,steps=recipe(j).steps){
  if(j.closed||!j.prep)return false;
  const last=steps.findLastIndex(t=>t.field);
  return last>=0&&j.prep.index<=last+1&&
   (j.type==='fries'||j.prep.start==null);
 }
 function advancePicks(p,steps){
  while(steps[p.index]?.field&&p.picks?.[steps[p.index].field]===steps[p.index].label)p.index++;
 }
 function pick(q,s,id,field,choice){
  const j=activeJob(q);
  if(!j||j.id!==id||!j.prep||s.done||!adjacentToCounter(s,j))return false;
  const {steps}=recipe(j),p=j.prep;
  const i=steps.findIndex(t=>t.field&&t.field===field);
  if(i<0||!editable(j,steps)||!Number.isInteger(choice)||choice<0||choice>=steps[i].choices.length)return false;
  p.picks=selections(j,steps);
  p.picks[field]=steps[i].choices[choice];
  // Changing an earlier option may reopen its step, but never skip the timer.
  if(p.start==null){
   p.note='';
   p.index=Math.min(p.index,i);
   advancePicks(p,steps);
  }
  return true;
 }
 // Front stock is shared. One short puzzle supplies several orders.
 const goods={
  cola:{name:'Cola',cap:6,start:2,pipe:true},
  lemon:{name:'Lemon soda',cap:6,start:0,pipe:true},
  fries:{name:'Fries',cap:7,start:1},
  sauce:{name:'House sauce',cap:8,start:2},
  liner:{name:'Bin liners',cap:5}
 };
 function stockState(s,item){
  const g=goods[item];
  const count=item==='liner'?s.stock.liner:s.pantry?.[item]??g.start;
  const round=s.deliveries?.[item]||0;
  return {count,round,low:count<=1&&(item!=='liner'||s.supplies.reserve.liner>0)};
 }
 function supplyFor(j){
  if(!j?.prep||j.closed||j.prep.drawn)return null;
  if(j.type==='cold')return j.variant%2?'lemon':'cola';
  if(j.type==='burger'&&j.sauce)return 'sauce';
  return j.type==='fries'?'fries':null;
 }
 function needsStock(j,step){
  const item=supplyFor(j);
  return item&&step?.label===({fries:'Load basket',sauce:'House sauce',lemon:'Start pouring',cola:'Start pouring'})[item]?item:null;
 }
 // Stable per delivery, including after reconnect. Every path crosses another line.
 function layout(s,item){
  const round=stockState(s,item).round;
  const n=(s.seed||0)+Object.keys(goods).indexOf(item)*7+round*5;
  const col=n%3,ends=[[1,2,0],[2,0,1],[2,1,0]][Math.floor(n/3)%3];
  return {col,ends,depth:1+n%2,round};
 }
 // Moves 0..2 lift the exposed carton, 3..4 return a cart slot, 5 takes stock.
 // Local animation and authoritative replay use the same transition rules.
 function shelfMove(plan,state,move){
  const {col,depth}=plan,{cart,heights}=state;
  if(!Number.isInteger(move)||move<0||move>5||state.done)return false;
  if(move<3){
   if(state.taken||!heights[move]||!cart.includes(null))return false;
   cart[cart.indexOf(null)]={lane:move,row:heights[move]--};
  }else if(move<5){
   const box=cart[move-3];
   if(!box||heights[box.lane]+1!==box.row)return false;
   heights[box.lane]++;cart[move-3]=null;
  }else{
   if(state.taken||heights[col]!==0||depth<1)return false;
   state.taken=true;
  }
  state.done=state.taken&&cart.every(box=>box===null);
  return true;
 }
 function shelfState(plan){
  const heights=[2,2,2];heights[plan.col]=plan.depth;
  return {heights,cart:[null,null],taken:false,done:false};
 }
 function tidy(q,s,item,round,moves,seat=0){
  const m=s.mess;
  if(!m||s.done||item!==m.item||round!==m.plan.round||!Array.isArray(moves)||moves.length>2)return false;
  const j=activeJob(q);
  if(!E.adjacent(s,'stock')&&(!j||!supplyFor(j)||!E.adjacent(s,j.target)))return false;
  const shelf=structuredClone(m.shelf);
  if(!moves.every(move=>shelfMove(m.plan,shelf,move))||!shelf.done)return false;
  stats(s).tidied++;
  if(m.owner!==seat){
   stats(s).assists++;s.p.xp=(s.p.xp||0)+1;
   s.thanks={by:s.p.nick||s.p.name,to:m.owner,at:s.t,item};
  }
  delete s.mess;return true;
 }
 function restock(q,s,item,round,moves,leave=false,seat=0){
  if(s.done||!Object.hasOwn(goods,item)||!Array.isArray(moves)||moves.length>5)return false;
  const g=goods[item],st=stockState(s,item),j=activeJob(q);
  if(!st.low||round!==st.round)return false;
  const rack=E.adjacent(s,'stock');
  if(!rack&&(!j||supplyFor(j)!==item||!E.adjacent(s,j.target)))return false;
  const plan=layout(s,item);let leftover;
  if(g.pipe){
   if(leave||moves.length!==1||moves[0]!==plan.ends[plan.col])return false;
  }else{
   if(s.mess)return false;
   const state=shelfState(plan);
   for(const m of moves)if(!shelfMove(plan,state,m))return false;
   if(leave){if(!state.taken||state.done)return false;leftover=state}
   else if(!state.done)return false;
  }
  if(item==='liner'){
   if(!E.refill(s,item,true))return false;
  }else (s.pantry??={})[item]=g.cap;
  (s.deliveries??={})[item]=round+1;
  q.started=true;stats(s).restocks++;
  if(leftover){
   stats(s).left++;s.mess={item,plan,shelf:leftover,owner:seat,name:s.p.nick||s.p.name};
  }
  record(s,'restock',{item,round,quantity:stockState(s,item).count-st.count});
  return true;
 }
 function cook(q,s,id,choice,now){
  const j=activeJob(q);
  if(!j||j.id!==id||!counters[j.type]||j.closed||s.done||!adjacentToCounter(s,j))return false;
  const order=recipe(j),p=j.prep,step=order.steps[p.index];
  // Handoff has a distinct input so a repeated pull cannot dispatch the order.
  if(j.type==='pack'&&p.index===j.parts.length){
   if(choice!==6)return false;
   choice=0;
  }
  if(!step||!Number.isInteger(choice)||choice<0||choice>=step.choices.length)return false;
  if(step.field)return pick(q,s,id,step.field,choice);
  if(j.type==='pack'){
   if(p.index<j.parts.length){
    const part=j.parts[choice];
    if(part?.state!=='ready')return false;
    part.state='packed';p.index++;p.note='';
    return true;
   }
   if(j.parts.some(part=>part.state!=='packed'))return false;
  }
  expireOrder(j,s.p,now);
  if(p.failed){if(j.type==='burger')p.index=0;p.start=null;p.failed=false;p.note='';return true}
  const item=needsStock(j,step);
  if(item&&p.start==null){
   const {count}=stockState(s,item);
   if(!count)return false;
   (s.pantry??={})[item]=count-1;
   p.drawn=item; // Interrupted pours and timer retries keep the same portion.
  }
  p.note='';
  if(step.ms){
   if(p.start==null){p.start=now;return true}
   const level=(now-p.start)/step.ms;
   if(j.type==='burger'&&p.index===1&&level<.60){
    p.note='Still searing. Watch the marker.';p.misses++;return true;
   }
   p.start=null;
   if(level<.60||level>.88){
    if(j.type==='burger'&&p.index===1){
     p.index=0;p.note='Overcooked. Start a new patty.';p.misses++;return true;
    }
    p.note=level<.60?'Too early. Try again in the marked zone.':'Too late. Try that step again.';
    p.misses++;return true;
   }
  }else if(step.choices[choice]!==step.label){
   p.note='Check the ticket. Next up is '+step.label.toLowerCase()+'.';p.misses++;return true;
  }
  p.index++;advancePicks(p,order.steps);
  if(j.type==='burger'&&p.index===1)p.start=now;
  if(p.index===order.steps.length){
   if(j.type==='pack'){
    q.served=(q.served||0)+1;
    record(s,'handoff',{orderId:j.orderId});
   }else{
    const meal=meals(q).find(m=>m.orderId===j.orderId);
    const slot=meal?.parts.find(t=>t.job===id);
    if(!slot||slot.state!=='waiting'){p.index--;return false}
    slot.state='ready';
    record(s,'shelf',{orderId:j.orderId,item:order.name});
   }
   record(s,'task',{task:'serve',station:j.target,item:order.name,misses:p.misses});
   update(q,s);sync(q,s);
  }
  return true;
 }
 function adjacentToCounter(s,j){return E.adjacent(s,j.target)}
 const limits={pack:150,hot:85,cold:85,fries:95,burger:120,table:150,spill:90,bin:120,toilet:120,shelf:100};
 function newState(){return {active:null,completed:0,history:[],jobs:[],serial:0,started:false};}
 function needs(s){const jobs=Object.entries(s.tables).filter(([id,v])=>v&&!s.customers.some(c=>c.table===id)).map(([id])=>["table",id]);
  if(s.spill)jobs.push(["spill","spill"]);if(s.bin>=80||!s.binLined||s.p.inv.bag)jobs.push(["bin","bin"]);if(s.toilet)jobs.push(["toilet","toilet"]);if(s.inside)jobs.push(["shelf","inside"]);return jobs;}
 function record(s,type,detail){s.events.push({seq:s.events.length+1,sim_seconds:+s.t.toFixed(3),actor_kind:'system',type,...detail});}
 function sync(q,s){const wanted=needs(s),keys=new Set(wanted.map(x=>x.join(':')));
  for(const j of q.jobs){if(j.closed)continue;
   if(s.t>=j.due&&!j.overdue){j.overdue=true;record(s,'job_overdue',{job_id:j.id,station:j.target,deadline:j.due});}
   if(!counters[j.type]&&!keys.has(j.key)&&j.owner==null){
    const unfinished=j.quest&&!j.quest.done&&(j.quest.step>0||s.tray.source===j.target||j.type==='bin'&&s.p.inv.bag);
    const occupied=j.type==='table'&&s.customers.some(c=>c.table===j.target)&&s.tables[j.target]>0;
    if(!unfinished&&!occupied){j.closed=true;j.outcome='resolved';j.closedAt=s.t;if(j.quest&&!j.quest.done){j.quest.done=true;j.quest.external=true;if(q.active?.jobId===j.id)s.claimedTarget=null;}record(s,'job_resolved',{job_id:j.id,station:j.target,outcome:j.outcome});}
   }
  }
  for(const [type,target] of wanted){const key=type+':'+target;if(q.jobs.some(j=>j.key===key&&!j.closed))continue;const j={id:++q.serial,key,type,target,created:s.t,due:s.t+limits[type],overdue:false,closed:false,quest:null};
   q.jobs.push(j);record(s,'job_open',{job_id:j.id,job_type:type,station:target,deadline:j.due});}
  replenish(q,s);
 }
 function open(q,s){return q.jobs.filter(j=>!j.closed).sort((a,b)=>a.due-b.due||a.id-b.id);}
 function activeJob(q){return q.jobs.find(j=>j.id===q.active?.jobId)||null;}
 // Pending jobs live on their original tickets. Keep deadlines, prep and scores attached.
 function line(q,seat=0){
  return q.jobs.filter(j=>!j.closed&&j.queuedBy===seat).sort((a,b)=>a.queuePos-b.queuePos);
 }
 function reserved(j,seat){
  return j.owner!=null&&j.owner!==seat||j.queuedBy!=null&&j.queuedBy!==seat;
 }
 function availableTables(q,s){
  return open(q,s).filter(j=>j.type==='table'&&j.owner==null&&j.queuedBy==null&&
   !s.otherTrays?.includes(j.target)&&j.id!==q.active?.jobId&&s.tables[j.target]&&!s.customers.some(c=>c.table===j.target));
 }
 function unqueue(q,id,seat=0){
  const j=line(q,seat).find(t=>t.id===id);
  if(!j)return false;
  delete j.queuedBy;delete j.queuePos;return true;
 }
 function startQueued(q,s,id,seat){
  if(!select(q,s,id))return false;
  if(seat!=null)activeJob(q).owner=seat;
  return true;
 }
 function addJob(q,s,id,seat){
  const j=q.jobs.find(t=>t.id===id);
  if(s.done||!j||s.otherTrays?.includes(j.target)||j.type==='bin'&&s.binBusy||j.closed||j.owner!=null||j.queuedBy!=null||q.active?.jobId===id)return false;
  if(!q.active||q.active.done)return startQueued(q,s,id,seat);
  const last=line(q,seat).at(-1);
  j.queuedBy=seat??0;j.queuePos=(last?.queuePos||0)+1;
  return true;
 }
 function stackTables(q,s,seat){
  let added=0;
  for(const j of availableTables(q,s))if(addJob(q,s,j.id,seat))added++;
  return added;
 }
 function takeNext(q,s,seat){
  if(s.done||!q.active?.done)return false;
  for(const j of line(q,seat)){
   if(startQueued(q,s,j.id,seat))return true;
  }
  return false;
 }
 function select(q,s,id){sync(q,s);const j=q.jobs.find(j=>j.id===id&&!j.closed);if(!j)return false;if(q.active?.jobId===id&&!q.active.done)return true;
  const prior=activeJob(q);
  // Focusing another pin keeps the original job in the same set.
  if(j.queuedBy!=null&&prior&&!prior.closed){
   prior.queuedBy=j.queuedBy;prior.queuePos=j.queuePos;
  }
  delete j.queuedBy;delete j.queuePos;
  if(prior&&prior!==j&&prior.prep&&prior.prep.start!=null){
   if(prior.type==='burger')prior.prep.index=0;
   prior.prep.start=null;prior.prep.failed=false;prior.prep.note='';
  }
  if(counters[j.type]&&!j.prep){
   j.level=rank(s.p).level;j.prep={index:0,start:null,note:'',misses:0};j.created=s.t;j.due=s.t+limits[j.type];
  }
  if(!j.quest)j.quest={jobId:j.id,type:j.type,target:j.target,cursor:s.events.length,step:0,done:false};q.active=j.quest;q.active.cursor=s.events.length;q.started=true;s.claimedTarget=j.target;record(s,'job_selected',{job_id:j.id,station:j.target,deadline:j.due});return true;}
 function next(q,s){sync(q,s);return false;}
 function finish(q,s,a){if(q.active===a)s.claimedTarget=null;const j=q.jobs.find(t=>t.id===a.jobId);if(j&&!j.closed){j.closed=true;j.closedAt=s.t;j.outcome='completed';const base={table:100,spill:120,bin:100,toilet:110,shelf:80,hot:100,cold:100,fries:120,burger:150,pack:180}[j.type];j.points=Math.max(40,base-(j.prep?.misses||0)*5)+Math.round(50*Math.max(0,Math.min(1,(j.due-s.t)/(j.due-j.created))));s.score+=j.points;
   const tally=stats(s);tally.jobs++;tally.points+=j.points;tally.late+=+(s.t>j.due);
   tally.misses+=j.prep?.misses||0;if(j.type==='pack')tally.orders++;
   s.p.xp=(s.p.xp||0)+1;
   record(s,'job_completed',{job_id:j.id,station:j.target,points:j.points,score:s.score,late:s.t>j.due,deadline:j.due});}}
 // Locate the next usable tool or hygiene station without claiming the job.
 function assist(q,s,id,seat=0){
  const j=q.jobs.find(t=>!t.closed&&t.target===id&&!counters[t.type]);
  if(!j||reserved(j,seat)||s.done||s.otherTrays?.includes(id))return null;
  let step=0;
  if(id==='bin'&&!s.binLined)step=s.p.inv.bag?1:s.p.dirty?2:3;
  const o=objective({active:{type:j.type,target:id,step}},s);
  if(!o||o.kind==='resolve')return null;
  return {...o,goal:id};
 }
 // Credit the actual work site. A pinned job only supplies navigation hints.
 function work(q,s,id,seat=0){
  const source=s.tray.source;
  const target=id==='trayReturn'?source:id;
  const j=q.jobs.find(t=>!t.closed&&t.target===target&&!counters[t.type]);
  const dumping=id==='bin'&&s.p.inv.trayDirty;
  if(!dumping&&(j&&reserved(j,seat)||id==='bin'&&s.binBusy||s.otherTrays?.includes(id))){
   s.message='A teammate is working here.';return false;
  }
  if(!E.act(s,id))return false;
  q.started=true;
  if(!j||dumping)return true;
  const complete=j.type==='table'?s.tables[target]===0:
   j.type==='spill'?!s.spill:j.type==='toilet'?!s.toilet:
   j.type==='shelf'?!s.inside:j.type==='bin'&&s.binLined&&s.bin<80;
  if(complete){
   const a=j.quest??={jobId:j.id,type:j.type,target:j.target};
   a.done=true;a.step=templates[j.type].steps.length;
   delete j.queuedBy;delete j.queuePos;
   q.completed++;q.history.push({type:j.type,target,sim_seconds:s.t});
   finish(q,s,a);
   s.message=(j.type==='table'?'Table '+target.slice(1):E.fixtures.find(f=>f.id===target).label)+' complete · +'+j.points+' pts';
  }
  return true;
 }
 function update(q,s){
  const a=q.active;if(!a||a.done)return false;const t=templates[a.type];
  // A bag may have been removed or disposed of while another ticket was pinned.
  if(a.type==='bin'&&!s.binLined){a.step=s.p.inv.bag?1:s.p.dirty?2:3;return false;}
  while(a.step<t.steps.length){
   const step=t.steps[a.step],station=step.station||a.target;
   const index=s.events.findIndex((e,i)=>i>=a.cursor&&e.actor_kind!=="npc"&&e.type==="task"&&e.task===step.task&&e.station===station);
   if(index<0)break;
   a.cursor=index+1;a.step++;
  }
  if(a.step===t.steps.length){a.done=true;q.completed++;q.history.push({type:a.type,target:a.target,sim_seconds:s.t});finish(q,s,a);return true;}return false;
 }
 function objective(q,s){
  const a=q.active;if(!a||a.done)return null;const step=templates[a.type].steps[a.step],station=step.station||a.target;
  const action=(station,label,kind="act",item)=>({station,label,kind,item});
  if(counters[a.type])return action(station,'Enter '+stationNames[a.type].toLowerCase(),'kitchen');
  if(!s.tray.source&&a.type==="table"&&s.customers.some(c=>c.table===a.target))return action(a.target,"Customer seated — wait or do another task","wait");
  // If another action has already resolved the selected job, acknowledge current state without inventing an event.
  if(!s.tray.source&&a.type==="table"&&s.tables[a.target]===0)return action(a.target,"Table already clean — close this assignment","resolve");
  if(step.task==="mop"&&!s.spill||step.task==="toilet"&&!s.toilet||step.task==="inside"&&!s.inside)return action(station,"Already clean — acknowledge","resolve");
  if(step.task==="remove"&&s.binBusy)return action(null,"Teammate is changing the liner","wait");
  if(step.task==="remove"&&!s.binLined)return action(station,"Bin already empty — continue","resolve");
  if(step.task==="remove"&&s.bin<80)return action(station,"Bin not full — wait for more rubbish","wait");
  if(step.task==="dispose"&&!s.p.inv.bag)return action("waste","No bag remaining — acknowledge","resolve");
  if(step.task==="replace"&&s.binLined)return action("bin","Liner already fitted — acknowledge","resolve");
  if(step.task==="wash"&&!s.p.dirty)return action("wash","Hands already clean — acknowledge","resolve");
  if(s.p.inv.bag&&step.task!=='dispose')return action('waste','Dispose of full rubbish bag');
  if(s.p.energy<3&&step.task!=="wash")return action(null,"Take a breather","rest");
  const nearest=ids=>ids.slice().sort((a,b)=>route(s,E,a).length-route(s,E,b).length)[0];
  function putDown(){if(s.p.inv.trayDirty||s.p.inv.trayEmpty)return action("trayReturn",s.p.inv.trayDirty?"Park dirty tray":"Return empty tray");if(s.p.inv.bag)return s.p.equipped!=="bag"?action(null,"Select rubbish bag","equip","bag"):action("waste","Dispose of rubbish");const item=s.p.hands.find(Boolean);return action(nearest(["stock","cart"]),"Put down "+E.itemNames[item],"place",item);}
  function needRefill(key){if(!s.supplies.reserve[key])return action(null,E.supplyNames[key]+" depleted — no reserve left. Choose another task.","wait");return E.freeHands(s)<2?putDown():action("stock","Refill "+E.supplyNames[key],"refill",key);}
  function washFirst(){return s.p.hands.some(k=>k&&!['blue','green','red'].includes(k))?putDown():s.supplies.soap.amount<3?needRefill("soap"):action("wash","Wash hands first");}
  if(step.task==="wash"&&s.p.dirty)return washFirst();
  // A carried tray suggests a destination without blocking unrelated work.
  if(s.tray.source&&(!s.tray.parked||s.tray.source===a.target)){
   if(s.tray.parked&&s.binBusy&&(!s.binLined||s.bin+8>100))return action(null,"Teammate is changing the liner","wait");
   if(s.p.inv.trayDirty)return s.binLined&&s.bin+8<=100?action("bin","Empty dirty tray into lobby bin"):action("trayReturn","Park dirty tray — bin is full or unlined");
   if(s.p.inv.trayEmpty)return action("trayReturn","Return empty tray");
   if(s.tray.parked){
    if(s.p.inv.bag)return s.p.equipped!=="bag"?action(null,"Select rubbish bag","equip","bag"):action("waste","Dispose of full rubbish bag");
    if(s.binLined&&s.bin+8>100)return E.freeHands(s)<2?putDown():action("bin","Remove full rubbish bag");
    if(!s.binLined){
     if(s.p.dirty)return washFirst();
     if(!s.p.inv.liner){if(E.freeHands(s)<1)return putDown();const places=["stock","cart"].filter(id=>(s.staged[id].liner||0)+(id==="stock"?s.stock.liner:0)>0);return places.length?action(nearest(places),"Pick up fresh bin liner","collect","liner"):s.supplies.reserve.liner>0?needRefill("liner"):action(null,"No bin liners remaining","wait");}
     if(s.p.equipped!=="liner")return action(null,"Select fresh bin liner","equip","liner");
     return action("bin","Fit fresh bin liner");
    }
    return E.freeHands(s)<2?putDown():action("trayReturn","Retrieve parked dirty tray");
   }
  }
  if(step.task==="wipe"&&s.tables[a.target]===2){
   if(s.p.equipped==='blue'&&!s.wiped?.[a.target]&&!s.p.dirty)return action(station,'Wipe around tray');
   return !E.freeHands(s)?putDown():action(station,"Pick up dirty tray");
  }
  if(step.empty&&E.freeHands(s)<2)return putDown();
  if(step.tool){
   const rule=E.cleaningRules[step.tool];if(rule&&s.supplies[rule.supply].amount<rule.dose)return needRefill(rule.supply);
   const availableGear=rule?s.gear.filter(g=>g.type===step.tool&&(g.loc==="player"||g.loc==="stock"||g.loc==="cart")):[];
   if(availableGear.length&&availableGear.every(g=>g.dirt>=E.dirtyLimit)&&s.supplies.detergent.amount<15)return needRefill("detergent");
   if((!s.p.inv[step.tool]||["blue","green","liner"].includes(step.tool))&&s.p.dirty)return washFirst();
   if(!s.p.inv[step.tool]){
    if(E.freeHands(s)<E.gripSize(step.tool))return putDown();
    const places=["stock","cart"].filter(id=>(s.staged[id][step.tool]||0)+(id==="stock"?(s.stock[step.tool]||0):0)>0);
    if(!places.length){if(step.tool==="liner"&&s.supplies.reserve.liner>0)return needRefill("liner");return action(null,"Tool in use by crew or unavailable — wait","wait");}
    return action(nearest(places),"Pick up "+E.itemNames[step.tool],"collect",step.tool);
   }
   if(s.p.equipped!==step.tool)return action(null,"Select "+E.itemNames[step.tool],"equip",step.tool);const g=E.heldGear(s,step.tool),r=E.cleaningRules[step.tool];if(g&&g.dirt>=E.dirtyLimit){if(s.supplies.detergent.amount<15)return needRefill("detergent");return action("utility","Wash dirty "+E.itemNames[step.tool],"washTool",step.tool);}if(r&&s.supplies[r.supply].amount<r.dose)return needRefill(r.supply);
  }
  return action(station,{wipe:"Wipe the table",mop:"Mop the spill",wash:"Wash hands",remove:"Remove full rubbish bag",dispose:"Dispose of rubbish",replace:"Fit the fresh liner",toilet:"Clean the toilet",inside:"Wipe the shelf"}[step.task]);
 }
 function resolve(q,s){const o=objective(q,s);if(o?.kind!=="resolve")return false;const a=q.active;a.step++;a.cursor=s.events.length;if(a.step===templates[a.type].steps.length){a.done=true;q.completed++;q.history.push({type:a.type,target:a.target,sim_seconds:s.t,resolvedByState:true});finish(q,s,a);}return true;}
 function route(s,E,target){if(!target)return [];const f=E.fixtures.find(f=>f.id===target);if(!f)return [];const queue=[[s.p.x,s.p.y,[]]],seen=new Set([s.p.x+","+s.p.y]);for(let i=0;i<queue.length;i++){const [x,y,path]=queue[i];if(E.distanceTo(f,x,y)<=1)return path;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,key=nx+","+ny;if(!seen.has(key)&&E.valid(s,nx,ny)){seen.add(key);queue.push([nx,ny,[...path,[nx,ny]]]);}}}return [];}
 return {menu,admit,rank,stats,memo,tidy,goods,stockState,supplyFor,needsStock,layout,shelfMove,shelfState,restock,pick,selections,editable,assist,meals,sizes,work,line,reserved,unqueue,addJob,stackTables,takeNext,availableTables,signals,sayMs,nameOK,thought,recipe,counters,cook,hazards,expireOrder,stationNames,templates,newState,next,update,objective,resolve,route,sync,open,select,activeJob};
})();
