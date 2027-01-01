// SPDX-License-Identifier: AGPL-3.0-only
import { arrival, chair, directions, obstruct, pathTo, play, tables, visible } from '../simulation/dining.js';
import { paintRoom } from './dining-art.js';

const $ = id => document.getElementById(id);
const keys = {a:'left',d:'right',w:'up',s:'down',arrowleft:'left',arrowright:'right',arrowup:'up',arrowdown:'down'};
const home = () => ({me:arrival(),others:[],tables:{t1:0,t2:0,t3:0,t4:0},spill:0,puddles:[],regulars:[1],staff:[{x:3,y:6,dir:'right'}]});

// A solo employee walks the service aisle and responds to the same hazards.
function soloCrew(state,now) {
  const worker=state.staff[0];
  const dirty=tables.find((t,i)=>state.tables[t.id] && state.me.seat!==i+1);
  const hazard=state.puddles[0] || (state.spill ? {x:9,y:8} : null);
  const goal=hazard || (dirty ? chair(tables.indexOf(dirty)+1) : {x:worker.west?3:15,y:6});
  const step=pathTo(worker,goal.x,goal.y)?.[0];
  if (step) {
    const [dx,dy]=directions[step];
    worker.cleaning=0;
    if (obstruct({visitors:[state.me]},worker,worker.x+dx,worker.y+dy,now)) return 'You blocked the crew! They’ll squeeze past.';
    worker.dir=step;
    worker.x+=dx;
    worker.y+=dy;
  } else if (!dirty && !hazard) worker.west=!worker.west;
  else if ((worker.cleaning=(worker.cleaning||0)+1)>=5) {
    worker.cleaning=0;
    if (hazard) {
      if (state.puddles.length) state.puddles.shift(); else state.spill=0;
    } else state.tables[dirty.id]=0;
    return hazard?'The crew mopped the spill.':'The crew wiped '+dirty.label+'.';
  }
}

export function diningRoom(solo,session,onClose) {
  const canvas=$('diningMap'), panel=$('diningRoom'), hint=$('floorHint');
  const player=arrival();
  let state=solo?home():null, route=[], inFlight=false, next=0, poll=0, stopped=false, visiting=false;
  const note=msg=>{ if(msg) hint.textContent=msg; };
  function draw() {
    if (!state || !visiting) return;
    paintRoom(canvas,state,route);
    const p=state.me;
    $('seatStatus').textContent=p.seat?'Table '+p.seat:'Dining room';
    $('sit').textContent=p.seat?'Stand up':'Sit down';
    $('crumbs').disabled=!p.seat;
    for (const el of $('seatRow').querySelectorAll('[data-seat]')) {
      const n=Number(el.dataset.seat);
      el.disabled=state.others.some(v=>v.seat===n);
      el.setAttribute('aria-pressed',String(n===p.seat));
    }
  }
  async function send(action) {
    inFlight=true;
    try {
      if (solo) {
        note(play(state,player,action,Date.now(),[]));
        state.me=visible(player,Date.now());
      } else {
        const response=await fetch('/crew',{
          method:'POST',credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6000),
          headers:{'x-crew':'1','content-type':'application/json'},
          body:JSON.stringify({op:'visit',room:session.room,customer:session.customer,door:session.door,action})
        });
        if (response.status===403) {stop();onClose();return}
        if (!response.ok) {
          route=[];
          note(response.status===409?'Busy dining room. Try again shortly.':'Slow down a moment.');
          return;
        }
        state=await response.json();
        note(state.message);
      }
    } catch {
      route=[];
      note('Reconnecting to the dining room…');
    } finally {
      inFlight=false;
      next=Date.now()+(solo?138:128);
      poll=Date.now()+(visiting?1350:7200);
      draw();
    }
  }
  const loop=setInterval(()=>{
    if (stopped || inFlight || document.hidden || Date.now()<next) return;
    if (visiting && route.length) send(route.shift());
    else if (!solo && Date.now()>=poll) send('look');
  },40);
  const crew=solo && setInterval(()=>{
    if (document.hidden) return;
    state.me=visible(player,Date.now());
    state.staff[0].wave=state.me.wave;
    note(soloCrew(state,Date.now()));
    draw();
  },780);
  function stop() {
    stopped=true;
    clearInterval(loop);
    clearInterval(crew);
    show(false);
  }
  function show(open) {
    visiting=open && !stopped;
    panel.hidden=!visiting;
    $('customerPlay').hidden=visiting;
    $('floorLink').hidden=visiting || stopped;
    $('stars').hidden=visiting;
    document.querySelector('main').classList.toggle('roaming',visiting);
    route=[];
    poll=0;
    draw();
  }
  function queue(action) {
    if (!visiting || !state) return;
    route=[action];
  }
  function target(x,y) {
    if (!state) return;
    if (y===5 && (x===9 || x===10)) return show(false);
    const n=tables.findIndex(t=>y===t.y && x>=t.x && x<t.x+2)+1;
    if (n) {
      if (state.me.seat===n) return queue('sit');
      if (state.others.some(v=>v.seat===n)) return note('Seat taken. Pick another table.');
      ({x,y}=chair(n));
    }
    const path=pathTo(state.me,x,y);
    if (!path) return note('Tap a free floor tile or a table.');
    route=path;
    if (n) route.push('sit');
    note(n?'Walking to Table '+n+'…':'Tap a table to sit, or wave to the crew.');
    draw();
  }
  for (const el of panel.querySelectorAll('[data-guest]')) el.onclick=()=>queue(el.dataset.guest);
  $('sit').onclick=()=>{
    if (!state || state.me.seat) return queue('sit');
    const free=tables.map((t,i)=>({t,n:i+1,...chair(i+1)}))
      .filter(t=>!state.others.some(v=>v.seat===t.n));
    const score=t=>pathTo(state.me,t.x,t.y).length+(state.tables[t.t.id]?20:0);
    const closest=free.sort((a,b)=>score(a)-score(b))[0];
    if (closest) target(closest.t.x,closest.t.y);
    else note('All seats taken. Try again soon.');
  };
  for (const el of panel.querySelectorAll('[data-seat]')) el.onclick=()=>{
    const t=tables[Number(el.dataset.seat)-1];
    target(t.x,t.y);
  };
  let press;
  canvas.onpointerdown=e=>{press=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
  canvas.onpointercancel=()=>{press=null};
  canvas.onpointerup=e=>{
    if (!press) return;
    const dx=e.clientX-press[0], dy=e.clientY-press[1], r=canvas.getBoundingClientRect();
    press=null;
    if (Math.hypot(dx,dy)>16) return queue(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');
    target(3+Math.floor((e.clientX-r.left)*13/r.width),5+Math.floor((e.clientY-r.top)*7/r.height));
  };
  document.addEventListener('keydown',e=>{
    if (!visiting || e.altKey || e.metaKey || e.ctrlKey) return;
    const action=keys[e.key.toLowerCase()];
    if (action) {e.preventDefault();queue(action)}
  });
  $('floorLink').onclick=()=>show(true);
  $('floorOrder').onclick=()=>show(false);
  return {show,stop,seat:()=>state?.me.seat||0};
}
