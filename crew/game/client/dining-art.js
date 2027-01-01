// SPDX-License-Identifier: AGPL-3.0-only
import { tables, chair, directions } from '../simulation/dining.js';

// Both the customer map and the crew map use the purple guest sprite.
export function person(c,p,x,y,size,self=false,staff=false) {
  c.save();
  c.translate(x,y);
  c.scale(size/40,size/40);
  const box=(a,b,w,h,color)=>{c.fillStyle=color;c.fillRect(a,b,w,h)};
  const ink='#382634', skin=staff?'#a95d39':'#edaa73';
  c.fillStyle=self?'#ffcb36':'#502b3b40';
  c.beginPath(); c.ellipse(20,32,18,6,0,0,7); c.fill();
  if (self) { c.strokeStyle=ink;c.lineWidth=2;c.stroke(); }
  if (p.seat) c.translate(0,3);
  box(10,25,20,p.seat?5:9,ink);
  if (!p.seat) {
    box(17,30,6,5,'#c48851');
    box(9,32,8,2,'#fff4ca');box(23,32,8,2,'#fff4ca');
  }
  box(7,17,26,10,ink);box(10,14,20,15,ink);
  box(9,19,22,6,skin);
  box(12,17,16,10,staff?'#ffbe32':'#874fde');
  box(12,25,16,2,staff?'#c56923':'#552a96');
  box(16,19,8,3,staff?'#fff5cd':'#e5c6ff');
  box(9,5,22,12,ink);box(12,2,16,18,ink);box(7,9,26,6,skin);
  if (p.dir!=='up') {
    box(11,8,18,8,skin);box(14,16,12,2,skin);
    const shift=p.dir==='left'?-3:p.dir==='right'?3:0;
    box(14+shift,10,3,4,ink);box(23+shift,10,3,4,ink);
    box(18+shift,15,4,1,'#a34742');box(11,7,6,3,ink);
  }
  if (staff) {box(9,2,22,5,'#be3222');box(7,6,26,3,'#ec4f2e');box(18,3,4,3,'#ffd758')}
  else {box(13,0,11,4,ink);box(15,2,8,2,'#704241')}
  if (self || p.wave) {
    c.fillStyle=ink;c.beginPath();c.roundRect(1,-17,38,16,5);c.fill();
    c.fillStyle='#ffdf64';c.font='900 12px system-ui';c.textAlign='center';
    c.fillText(p.wave?'👋':'YOU',20,-5);
    c.beginPath();c.moveTo(17,-3);c.lineTo(20,1);c.lineTo(23,-3);c.fill();
  }
  c.restore();
}

export function paintRoom(canvas,state,route) {
  const c=canvas.getContext('2d'), ink='#442a25';
  c.setTransform(2,0,0,2,0,0);
  const box=(x,y,w,h,color,r=0)=>{
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  };
  const text=(str,x,y,color,size=13)=>{
    c.textAlign='center';c.font='900 '+size+'px system-ui';
    c.fillStyle=color;c.fillText(str,x,y);
  };
  const dot=(x,y,r,col)=>{ c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill() };
  box(0,0,520,280,'#d6a567');
  for(let y=1;y<7;y++)for(let x=0;x<13;x++) {
    box(x*40,y*40,39,39,(y+x)%2?'#f9dfaa':'#f6d098');
    box(x*40,y*40,39,2,'#fff0bd');
  }
  box(0,0,520,40,'#90503a'); box(0,0,520,34,'#c84028');box(0,28,520,4,'#ffb834');
  for(let n=0;n<26;n++)box(20*n,0,20,7,n%2?'#ffc24a':'#fff5d3');
  box(237,2,86,36,ink,5);box(240,5,80,28,'#23584c',3);
  text('PICKUP',280,24,'#fff3bd',15);
  for (const x of [22,105,397,485]) {
    box(x-10,19,20,15,ink,3);box(x-8,21,16,9,'#ffdc82');
    for(const d of [-8,0,8]) dot(x+d,14+Math.abs(d)*.5,7,d?'#2c7455':'#77a947');
  }
  box(440,120,80,40,ink,6);box(442,122,76,34,'#76868b',5);
  box(449,127,62,11,ink,3);text('TRAYS',480,152,'#fff9da');
  let px=state.me.x,py=state.me.y;
  for (const d of route) if (Object.hasOwn(directions,d)) {
    px+=directions[d][0];py+=directions[d][1];
    dot((px-3)*40+20,(py-5)*40+20,5,'#753cad');
  }
  for (const [i,t] of tables.entries()) {
    const x=(t.x-3)*40,y=(t.y-5)*40,n=i+1;
    const taken=state.others.some(p=>p.seat===n);
    const seat=chair(n), sx=(seat.x-3)*40;
    box(sx+5,y+38,30,30,ink,7);
    box(sx+8,y+41,24,23,taken?'#953e31':'#4c9278',5);
    box(sx+8,y+58,24,6,taken?'#cf483b':'#1d5a4c',3);
    box(x-2,y+5,84,38,ink,7);box(x,y+5,80,34,'#b66431',5);
    box(x,y,80,34,ink,6);box(x+2,y+2,76,30,'#ffb847',5);
    box(x+5,y+4,69,3,'#ffde86',2);
    box(x+23,y+7,34,23,state.me.seat===n?'#753cad':ink,5);
    text('T'+n,x+40,y+24,'#fff7cf',16);
    if (state.tables[t.id]) {
      for(let j=0;j<8;j++) dot(x+6+(j*11)%15,y+10+(j*7)%19,2,'#904628');
      if (state.tables[t.id]===2) text('🥤',x+66,y+24,ink,15);
    } else {box(x+60,y+13,12,13,'#fff3cd',2);box(x+63,y+16,6,2,'#b44225')}
    if (state.regulars.includes(n)) person(c,{dir:'down',seat:n},x,y-37,38);
  }
  for (const f of [...state.puddles,...(state.spill?[{x:9,y:8}]:[])]) {
    const x=(f.x-3)*40,y=(f.y-5)*40;
    box(x+1,y+10,38,22,'#21677b',12);box(x+3,y+11,34,18,'#5bc7dd',10);
    dot(x+8,y+11,6,'#5bc7dd');dot(x+31,y+5,3,'#308cae');box(x+7,y+14,11,3,'white',2);
  }
  // A splash remains visible even underneath the player.
  const draw=(p,self,staff)=>person(c,p,(p.x-3)*40,(p.y-5)*40,40,self,staff);
  for (const p of state.staff) draw(p,false,true);
  for (const p of state.others) draw(p,false,false);
  draw(state.me,true,false);
  if (state.puddles.some(f=>f.x===state.me.x && f.y===state.me.y) ||
      (state.spill && state.me.x===9 && state.me.y===8)) {
    const x=(state.me.x-3)*40, y=(state.me.y-5)*40;
    for (const [dx,dy] of [[3,21],[36,26],[39,17]]) {
      dot(x+dx,y+dy,4,'#21677b'); dot(x+dx,y+dy,2.5,'#70eeff');
    }
  }
}
