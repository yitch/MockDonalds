import {E,Q} from "./engine.js";
const $=x=>document.getElementById(x),c=$("map").getContext("2d");let s=E.create(),trails=false;let quests=Q.newState(),feedback={kind:'info',text:'Welcome to your first shift.'};Q.sync(quests,s);const T=32;c.setTransform(2,0,0,2,0,0);const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};function ellipse(x,y,rx,ry,fill,stroke=null){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
function line(x,y,x2,y2,color,width=1){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();c.lineCap='butt';}
function shape(points,color,outline='#302a26'){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();if(outline){c.strokeStyle=outline;c.lineWidth=1;c.stroke();}}
function sprite(x,y,skin,shirt,hat,dir='down',height=26,style='tucked'){
 const r=(a,b,w,h,k)=>rect(x+a,y+b,w,h,k),dy=height-26;
 ellipse(x+16,y+29,12,3,'#3c2a2538');
 r(7,21+dy,8,8,'#252a31');r(17,21+dy,8,8,'#252a31');r(8,25+dy,6,3,'#555d66');r(18,25+dy,6,3,'#555d66');
 shape([[x+7,y+11],[x+25,y+11],[x+26,y+22+dy],[x+6,y+22+dy]],shirt);
 r(8,13,3,8,'#ffffff26');r(23,12,2,9,'#0003');r(8,21+dy,16,2,'#302f30');
 ellipse(x+5,y+17,3,6,skin,'#674b38');ellipse(x+27,y+17,3,6,skin,'#674b38');
 ellipse(x+16,y+8,8,8,skin,'#634632');r(12,7,7,5,'#ffffff13');
 if(dir==='up'){r(9,4,14,10,hat);r(10,14,12,2,'#302c29');}
 else {const ex=dir==='left'?10:dir==='right'?20:12;r(ex,8,2,2,'#282625');if(dir==='down')r(19,8,2,2,'#282625');r(14,12,4,1,'#895b44');}
 shape([[x+7,y+5],[x+9,y],[x+23,y],[x+25,y+5],[x+24,y+7],[x+8,y+7]],hat,'#262323');
 r(10,1,12,2,'#ffffff25');if(dir!=='up'){r(9,5,15,3,'#25282a');r(14,3,4,2,'#ffc72c');r(19,14,4,3,'#fff0b5');r(14,13,1,7,'#0003');}
}
function equipmentArt(k,x,y,scale=1,selected=false,dirt=0){c.save();c.translate(x,y);c.scale(scale,scale);const r=rect;
 if(selected){c.shadowColor='#ffc22b';c.shadowBlur=9;}
 if(k==='mop'){
  line(-12,12,16,-20,'#29251e',5);line(-12,12,16,-20,'#b58a51',3);line(-10,10,15,-20,'#e4c28b',1);
  shape([[-20,10],[-9,7],[-3,17],[-20,20]],dirt>65?'#98836d':'#f1eee0');
  for(let i=0;i<5;i++)line(-17+i*2,12,-19+i*3,18,'#8e8878',1);
  r(-14,8,6,3,'#398fbb');
 }else if(k==='bag'){shape([[-6,-9],[7,-9],[4,-4],[11,2],[12,10],[7,13],[-9,13],[-13,7],[-9,-1],[-4,-4]],'#363d40','#171c1d');line(-7,1,-9,8,'#737a78',2);line(-4,-7,5,-7,'#949b94',2);
 }else if(k==='trayDirty'||k==='trayEmpty'){r(-17,-8,34,18,'#34271e');r(-15,-6,30,14,'#b38352');r(-13,-4,26,10,'#dfb987');if(k==='trayDirty'){r(-11,-3,11,8,'#fff3d3');r(-9,0,7,3,'#99542f');r(4,-4,7,10,'#d92e23');r(3,-5,9,2,'#fff');line(8,-5,10,-10,'#fff',1);}}
 else if(k==='liner'){r(-7,-5,14,11,'#383c3e');r(-6,-4,12,9,'#a2aba9');ellipse(-5,0,3,5,'#e5e9e3','#4d5756');ellipse(-5,0,1.5,2.5,'#45504e');line(0,-3,5,-3,'#e5e9e3',1);}
 else{const col={blue:'#318edf',red:'#e43a31',green:'#36a05a'}[k]||'#aeb0a4';shape([[-7,-7],[7,-6],[8,7],[-6,8]],col);line(-5,-3,5,-2,'#ffffff9a',2);line(-5,2,5,3,'#ffffff60',1);if(dirt>0)for(let i=0;i<Math.ceil(dirt/25);i++)ellipse(-4+i*3,1+(i%2)*4,1.5,1.2,'#72553c9c');}
 c.restore();
}
function mapLabel(text,x,y,bg='#fff7dc',fg='#392b21',size=10){c.font='bold '+size+'px sans-serif';c.textAlign='center';const w=c.measureText(text).width+6,xx=Math.max(w/2+1,Math.min(E.WIDTH*T-w/2-1,x)),yy=Math.max(11,Math.min(E.HEIGHT*T-2,y));rect(xx-w/2,yy-10,w,13,bg);c.fillStyle=fg;c.fillText(text,xx,yy);}
function drawFixture(f){
 const x=f.x*T,y=f.y*T,w=(f.w||1)*T,r=(a,b,d,e,col)=>rect(x+a,y+b,d,e,col),outline='#44372d',steel='#adbec7',shine='#f3f8fa';
 const box=(a,b,d,e,col)=>{r(a+1,b+2,d,e,'#44372d40');r(a,b,d,e,outline);r(a+1,b+1,d-2,e-2,col);r(a+2,b+2,d-4,2,'#ffffff55');};
 const bottle=(a,b,col)=>{r(a,b+3,6,9,'#374348');r(a+1,b+4,4,7,col);r(a+2,b,2,4,'#eff6f7');r(a+1,b+6,4,2,'#fff');};
 if(f.kind==='spill'){if(s.spill){ellipse(x+16,y+17,14,8,'#398ca8','#226a86');ellipse(x+12,y+14,8,4,'#7dd6eb');line(x+9,y+13,x+14,y+12,'#effcff',2);ellipse(x+28,y+9,2,2,'#49a6c0');}return;}
 if(f.kind==='table'){box(2,5,w-4,24,'#a93426');box(4,3,w-8,22,'#f0bd54');r(7,5,w-14,2,'#fff0b1');r(8,26,7,3,'#655345');r(w-15,26,7,3,'#655345');if(s.tables[f.id]===2){if(!s.wiped?.[f.id])for(let i=0;i<4;i++)ellipse(x+34+(i*7)%20,y+14+(i*3)%6,1.4,1,'#9c6334');equipmentArt('trayDirty',x+21,y+13,.72);r(44,8,7,9,'#fff4d9');r(45,9,5,4,'#cf4935');}else if(s.tables[f.id]===1&&!s.wiped?.[f.id]){for(let i=0;i<6;i++)ellipse(x+11+(i*11)%43,y+9+(i*7)%12,2,1.5,'#a57b43');}return;}
 if(f.id==='stock'){box(2,1,w-4,29,'#67777b');r(5,4,w-10,10,'#e6d3ae');r(5,17,w-10,10,'#e6d3ae');let at=7;for(const k of ['blue','green','red']){const count=(s.stock[k]||0)+(s.staged.stock[k]||0);if(count){for(let j=0;j<Math.min(2,count);j++)r(at,5+j*3,12,3,{blue:'#318edf',green:'#36a05a',red:'#e43a31'}[k]);}at+=17;}bottle(8,15,'#46a8bd');bottle(19,15,'#e9c64b');bottle(30,15,'#79b888');if(s.stock.liner+s.staged.stock.liner>0||s.stock.liner)equipmentArt('liner',x+48,y+21,.7);r(4,14,w-8,2,'#4b5353');r(4,28,w-8,2,'#4b5353');return;}
 if(f.id==='cart'){box(3,5,w-6,23,'#3b4648');box(5,7,22,17,'#ffc72c');r(9,9,14,9,'#594d34');r(10,10,12,7,'#dfb348');box(32,7,25,18,'#d72e23');r(34,9,21,3,'#f5ca6e');bottle(35,11,'#69b5e5');bottle(45,11,'#82b86b');ellipse(x+12,y+28,4,3,'#242829');ellipse(x+51,y+28,4,3,'#242829');line(x+57,y+4,x+60,y+2,'#515b5b',3);if(s.staged.cart.mop)equipmentArt('mop',x+22,y+14,.75);return;}
 if(f.kind==='sink'){box(2,3,28,26,steel);if(f.id==='wash'){ellipse(x+15,y+16,10,8,'#5c7682','#384e58');ellipse(x+15,y+16,7.5,5.5,'#c9e3e9');ellipse(x+15,y+18,1.5,1.5,'#546e78');line(x+15,y+5,x+15,y+11,shine,3);line(x+15,y+11,x+19,y+11,shine,3);bottle(23,1,'#3d99c5');}else{box(5,7,22,17,'#698897');r(8,10,16,11,'#b4d3db');r(9,19,14,2,'#4e6976');line(x+24,y+4,x+24,y+11,shine,3);line(x+24,y+11,x+20,y+11,shine,3);r(3,26,26,2,'#ffc72c');}return;}
 if(f.kind==='bin'){box(2,2,28,29,f.id==='bin'?'#d32d23':'#526058');r(4,4,24,8,'#ffc72c');r(6,8,20,11,'#252729');r(7,9,18,2,'#818582');r(8,20,16,7,'#a9231c');if(f.id==='bin'&&!s.binLined)r(8,20,16,7,'#fff1a6');else{r(11,21,10,4,'#fff3cb');r(14,19,4,2,'#fff3cb');}return;}
 if(f.kind==='trayrack'){box(2,3,w-4,28,'#9d7046');r(4,5,w-8,5,'#ffc72c');for(let i=0;i<3;i++){box(8,10+i*5,w-16,6,'#d7ac70');r(11,12+i*5,w-22,2,'#785238');}if(s.tray.parked)equipmentArt('trayDirty',x+18,y+9,.7);return;}
 if(f.kind==='toilet'){box(3,2,26,29,'#99b7c6');box(7,4,18,8,'#fff');ellipse(x+16,y+19,9,10,'#fff','#6d8590');ellipse(x+16,y+18,5,6,'#8ab9ce','#6d8590');r(13,6,6,2,'#849ba4');return;}
 box(2,3,w-4,27,steel);r(5,5,w-10,3,shine);
 if(f.kind==='fryer'){
  box(3,4,w-6,23,'#728583');
  for(let i=0;i<2;i++){const a=7+27*i;box(a,7,22,15,'#ca7930');for(let k=0;k<5;k++)r(a+2+k*4,8+k%3,2,10,'#ffd25c');box(a+8,17,6,6,'#9f3324')}
 }else if(f.kind==='grill'){box(5,8,w-10,17,'#3e4547');for(let i=0;i<8;i++)r(7+i*6,10,3,13,'#9da5a6');for(let i=0;i<3;i++)ellipse(x+12+i*19,y+27,2,2,'#d22e23');}
 else if(f.kind==='prep'){for(let i=0;i<4;i++){box(6+i*13,9,11,14,['#b37c48','#e3bd62','#44985b','#d74334'][i]);for(let j=0;j<3;j++)r(8+i*13,11+j*3,6,1,'#ffffff55');}}
 else if(f.kind==='drink'){box(5,7,w-10,17,'#343b3d');for(let i=0;i<4;i++){r(8+i*12,9,9,6,['#d32e23','#eac657','#44985b','#4b91c3'][i]);r(11+i*12,15,3,4,'#a5b5b9');r(10+i*12,21,6,6,'#fff');}}
 else if(f.kind==='shelf'){box(7,10,w-14,12,s.inside?'#a47245':'#f7f4dc');r(10,12,w-20,2,'#e8d7b5');}
 else if(f.kind==='counter'){box(5,10,w-10,15,'#d22e23');r(9,12,16,10,'#f5c52e');r(11,14,12,2,'#fff7d6');}
 else if(f.kind==='desk'){box(6,4,29,24,'#a83220');r(9,7,23,4,'#ffce54');r(9,13,23,5,'#342a25');r(14,15,14,13,'#fff1c7');r(16,18,10,2,'#dd7940');r(16,22,7,2,'#96643d');
 ellipse(x+47,y+15,10,10,'#fff4ce','#462c23');line(x+47,y+15,x+47,y+8,'#41221c',2);line(x+47,y+15,x+52,y+17,'#a62a21',2);}
}
// Draw the working appliance and the actual order, including its intermediate states.
// Coordinates are in the illustrated counter's 540 by 378 drawing space.
// The painted controls and the pointer hit test share the same rectangles.
function pickRect(field,i){
 if(field==='size')return [345+55*i,153,54,83];
 if(field==='drink')return [116+156*i,36,152,48];
 return [113+159*i,310,155,52];
}
function pickAt(j,steps,x,y){
 if(!Q.editable(j,steps))return null;
 for(const step of steps)if(step.field){
  if(step.field==='ice'&&x>=16&&x<=91&&y>=80&&y<=159)return {field:'ice',choice:0};
  for(let choice=0;choice<step.choices.length;choice++){
   const [l,t,w,h]=pickRect(step.field,choice);
   if(x>=l&&x<=l+w&&y>=t&&y<=t+h)return {field:step.field,choice};
  }
 }
 return null;
}
function counterTarget(j,step,level){
 if(!step||j.closed)return null;
 const hot=j.type==='hot',label=step.label;
 const box=(x,y,w,h,tag,below=false)=>({x,y,w,h,tag,below});
 if(step.ms&&level>=1||step.field)return null;
 if(hot||j.type==='cold'){
  if(label==='Paper cup'||label==='Cold cup')return box(23,181,63,103,'Cup');
  if(label==='Add milk')return box(23,71,62,88,'Milk');
  if(label==='Take lid')return box(454,211,74,68,'Take lid');
  if(label==='Fit lid')return box(204,147,132,56,'Fit lid',true);
  if(label==='Add straw')return box(458,64,66,97,'Straw');
  if(label==='Place on shelf')return box(204,147,132,127,'Shelf',true);
  if(step.ms)return box(208,164,124,110,j.prep.start==null?(hot?'Brew':'Pour'):level<.6?'Wait':level<=.88?'Stop!':'Late',true);
 }
 if(j.type==='pack'){
  if(label==='Hand over order')return box(39,200,462,113,'Hand over',true);
  return null;
 }
 if(j.type==='fries'){
  if(label==='Load basket'||step.ms)return box(73,100,195,130,step.ms&&j.prep.start!=null?(level<.6?'Wait':'Lift'):'Basket');
  if(label==='Drain fries'||label==='Salt')return box(347,53,160,91,label==='Salt'?'Salt':'Drain');
  if(label==='Fill box')return box(347,53,160,91,'Fill');
  if(label==='Place on shelf')return box(31+162*Q.meals(quests).findIndex(t=>t.orderId===j.orderId),263,151,71,'Shelf',true);
 }
 if(j.type==='burger'){
  if(step.ms)return box(155,106,226,128,j.prep.start==null?'Grill':level<.6?'Wait':j.prep.index?'Lift':'Flip');
  if(label==='House sauce')return box(395,110,86,123,'Sauce');
  if(label==='Place on shelf')return box(149,78,243,176,'Shelf');
 }
 return null;
}
function highlightCounter(ctx,j,pct,now){
 const step=Q.recipe(j).steps[j.prep.index],spot=counterTarget(j,step,pct);
 if(!spot)return;
 const {x,y,w,h,tag,below}=spot;
 const pulse=matchMedia('(prefers-reduced-motion: reduce)').matches ? .5 : (1+Math.sin(now/305))*.5;
 const waiting=step.ms&&j.prep.start!=null&&pct<.6;
 const edge=waiting?'#ffdea0':'#ffbd2e';
 ctx.save();ctx.lineJoin='round';ctx.beginPath();ctx.roundRect(x,y,w,h,13);
 ctx.strokeStyle=edge;ctx.shadowColor='#ffb516';ctx.shadowBlur=14+pulse*14;ctx.lineWidth=5;ctx.stroke();
 ctx.shadowBlur=0;ctx.strokeStyle='#fff8cd';ctx.lineWidth=2.6;ctx.stroke();
 ctx.font='800 15px system-ui';ctx.textAlign='center';
 const width=ctx.measureText(tag).width+22,tx=Math.max(width/2+4,Math.min(536-width/2,x+w/2));
 const ty=below?y+h+19:y-19;
 ctx.fillStyle=waiting?'#654126':'#8b3026';ctx.beginPath();ctx.roundRect(tx-width/2,ty-13,width,26,9);
 ctx.strokeStyle='#fff0bd';ctx.stroke();ctx.fill();
 ctx.beginPath();ctx.moveTo(tx-5,ty+(below?-12:12));ctx.lineTo(tx,ty+(below?-18:18));ctx.lineTo(tx+5,ty+(below?-12:12));ctx.fill();
 ctx.fillStyle='#fff7df';ctx.fillText(tag,tx,ty+5);ctx.restore();
}

function drawCounter(j,level,now){
 const ctx=$('food').getContext('2d'),p=j.prep,{steps}=Q.recipe(j);
 const picks=Q.selections(j,steps),editable=Q.editable(j,steps);
 function paintOptions(field){
  const t=steps.find(t=>t.field===field);
  t.choices.forEach((label,i)=>{
   const [x,y,w,h]=pickRect(field,i),active=picks[field]===label;
   const match=label===t.label,focused=steps[p.index]===t&&match;
   const fill=active?(match?'#216250':'#a43320'):cream;
   box(x+2,y+2,w-4,h-4,8,fill,focused?gold:dark,focused?4:2);
   if(field==='size'){
    ctx.save();ctx.translate(x+w/2,y+57);ctx.scale(.72,.82);carton(0,0,i,false);ctx.restore();
    if(active)word(match?'✓':'!',x+w/2,y+19,17,cream);
   }else word((active?(match?'✓ ':'! '):'')+label,x+w/2,y+h/2+6,18,active?cream:dark);
  });
 }
 const done=name=>steps.slice(0,p.index).some(step=>step.label===name);
 const dark='#48291e',red='#bd3928',gold='#ffbd36',cream='#fff4d5',steel='#b9caca',light='#eef5e9';
 const run=p.start!=null&&level<1;
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,540,378);
 function box(x,y,w,h,r,fill,line=dark,lw=3){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
  if(line){ctx.lineWidth=lw;ctx.strokeStyle=line;ctx.stroke()}
 }
 function oval(x,y,w,h,fill,line=null,lw=2){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
  if(line){ctx.strokeStyle=line;ctx.lineWidth=lw;ctx.stroke()}
 }
 function path(pts,col,width){
  ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineWidth=width;ctx.lineCap='round';ctx.strokeStyle=col;ctx.stroke()
 }
 function word(str,x,y,size,col){
  ctx.textAlign='center';ctx.font='900 '+size+'px system-ui';ctx.fillStyle=col;ctx.fillText(str,x,y);
 }
 function steam(x,y){
  for(let i=-1;i<2;i++){
   const t=now/360+i*3;
   path(Array.from({length:10},(_,k)=>[x+i*24+Math.sin(t+k*.6)*4,y-k*4-Math.sin(t)*3]),'#fffbe6ae',4);
  }
 }
 function fry(x,y,h,angle,col){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);box(-4,-h,9,h,2,col,'#ad5518',1.6);box(-2,3-h,2,h-7,1,'#ffe69b',null);ctx.restore()
 }
 function batch(x,y){
  for(let i=0;i<16;i++)fry(x+(i%8)*12-42,y+(i>7?12:0),60+Math.sin(i*4)*14,(i%8-3.5)*.1,i%3?'#ffc23c':'#f39a23')
 }
 function patty(x,y,w,grilled){
  box(x-w/2,y,w,26,13,grilled?'#864124':'#dd7760',dark);
  for(let i=0;i<7;i++)path([[x-w*.38+i*w*.125,y+7],[x-w*.38+i*w*.125-7,y+18]],grilled?'#542b1f':'#be5442',4);
 }
 // Back wall, two rows of glazed tiles and a counter with a rounded front lip.
 box(13,26,514,292,24,'#e8b971',null);
 for(let i=0;i<10;i++)for(let k=0;k<5;k++)box(16+i*51,30+k*50,49,48,5,(i+k)%3?'#ffedbe':'#ffe4a5',null);
 box(10,247,520,91,16,'#ad5e32');box(6,234,528,86,14,'#e59b53');box(8,236,524,10,4,'#ffd28a',null);
 for(let i=0;i<7;i++)box(20+i*74,326,49,3,1,'#7f412a',null);
 oval(270,309,207,16,'#642f1e36');
 function carton(x,y,size,filled){
  ctx.save();ctx.translate(x,y);const k=[.36,.44,.52][size];ctx.scale(k,k);
  box(-56,-74,112,88,11,'#932c21');
  if(filled)batch(0,-54);
  box(-59,-60,118,85,[7,7,19,19],red);
  path([[-55,-51],[0,-39],[55,-51]],cream,5);
  word('SML'[size],0,7,41,gold);
  ctx.restore();
 }
 function dish(part,x,y,scale=1){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  if(part.type==='fries')carton(0,15,Q.sizes.findIndex(size=>part.name.startsWith(size)),true);
  if(part.type==='burger'){
   box(-33,10,66,13,6,'#e79631');box(-35,-3,70,15,7,'#75371f');
   if(part.name.includes('Garden')){
    path([[-33,-3],[31,-3]],red,5);path([[-33,1],[-15,4],[8,0],[32,3]],'#99bd4d',5);
   }else path([[-34,0],[-16,4],[6,-1],[32,2]],gold,5);
   box(-34,-23,68,21,[19,19,3,3],'#faa743');
   if(part.name.includes('sesame'))for(let i=0;i<7;i++)oval(-21+i*7,-13-(i%2)*4,2,1,cream);
  }
  if(part.type==='cold'||part.type==='hot'){
   const iced=part.type==='cold';
   if(iced)path([[0,-20],[5,-34],[14,-34]],red,4);
   box(-17,-21,34,48,6,iced?'#a9dad8':red);
   box(-21,-24,42,8,4,cream);box(-14,-4,28,13,1,iced?(part.name.includes('Lemon')?'#efbc24':'#8a512c'):gold,null);
  }
  if(part.type==='napkin'){
   for(let i=0;i<3;i++)box(-25+i*4,-20-i*3,44,45,3,'#fffbee','#947346',1.5);
   path([[-14,12],[22,-21]],'#dcbf8b',1.7);
  }
  if(part.type==='fork'){
   box(-20,-28,41,55,4,'#f8deac','#986e3c',2);
   path([[-7,18],[-7,-14]],dark,4);path([[-13,-21],[-13,-11],[-1,-11],[-1,-21]],dark,3);
   path([[10,18],[10,-11]],dark,4);oval(10,-14,6,10,dark);
  }
  ctx.restore();
 }
 if(j.type==='pack'){
  const cells=j.parts;
  box(23,42,494,143,13,'#566760');box(26,46,488,29,7,'#283d39',null);
  word('PASS   /   #'+j.orderId,270,67,17,cream);
  cells.forEach((part,i)=>{
   const x=70+100*i,ready=part.state==='ready';
   box(x-40,84,81,89,8,ready?'#fff1ca':'#34453f',ready?'#f8bb44':'#20332b',2);
   if(ready)dish(part,x,120,.91);
   else word(part.state==='packed'?'✓':'···',x,129,23,part.state==='packed'?'#9ce1ac':'#efdbb9');
   word(part.state==='packed'?'Packed':ready?({hot:'Hot',cold:'Drink',burger:'Burger',fries:'Fries',napkin:'Napkin',fork:'Utensils'})[part.type]:'Cooking',x,162,14,ready?dark:cream);
  });
  box(39,200,462,113,15,'#ae3925');box(50,209,440,95,10,'#f2c788');
  box(58,216,424,79,8,'#fff4d3','#d39059',2);
  cells.forEach((part,i)=>{
   const x=103+84*i;
   if(part.state==='packed')dish(part,x,254,1);
   else oval(x,258,27,11,'#f1debc');
  });
  word(j.closed?'SERVED  ✓':'TRAY   #'+j.orderId,270,358,21,dark);
  return;
 }
 const hot=j.type==='hot';
 if(hot||j.type==='cold'){
  const drink=picks.drink;
  const liquid=hot?(done('Add milk')?'#c78b55':drink==='Coffee'?'#633523':'#8d4929'):drink==='Cola'?'#763322':'#f4bd29';
  const pouring=hot?'Start brewing':'Start pouring';
  const cup=p.index>0,lid=done('Fit lid');
  box(101,22,338,286,22,'#853127');box(98,15,344,280,20,red);
  box(106,22,328,12,6,'#ef7750',null);
  box(116,83,308,198,13,'#652b22');box(128,94,284,180,9,'#473634');
  if(editable)paintOptions('drink');
  else {box(119,35,302,50,12,cream);word(drink.toUpperCase(),270,68,21,'#973323')}
  for(let i=0;i<3;i++)box(142,112+20*i,40,8,4,'#241d1a',null);
  box(352,106,43,65,9,'#1d2222');oval(374,123,8,8,run?'#a2dfa0':'#ffbe55');
  box(366,143,16,15,3,steel);box(208,85,124,30,6,steel);box(214,89,112,8,3,light,null);
  box(247,114,46,16,5,'#819391');box(258,128,24,11,3,dark);
  box(93,274,354,34,9,steel);box(97,277,346,6,3,light,null);
  for(let k=0;k<19;k++)box(110+17*k,289,8,9,4,'#495553',null);
  if(!hot&&editable)paintOptions('ice');
  if(!cup){
   box(213,235,114,30,12,'#fff5dd30','#ffdc91',1.5);word('Place cup',270,255,14,cream);
  }else{
   oval(270,271,64,7,'#241619');
   const fill=done(pouring)?(done('Add milk') ? .94 :.79):p.start!=null?level:0;
   if(run){box(263,134,14,114,4,liquid,null);box(266,140,3,95,1,'#ffe5a864',null)}
   if(hot&&fill&&!lid)steam(270,189);
   ctx.beginPath();ctx.moveTo(215,172);ctx.lineTo(325,172);ctx.lineTo(312,269);ctx.lineTo(228,269);ctx.closePath();
   ctx.fillStyle=hot?'#fff5da':'#deeff0dc';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=dark;ctx.stroke();
   ctx.save();ctx.clip();
   if(fill)box(213,269-94*fill,116,98,1,liquid,null);
   if(picks.ice==='Add ice')for(let i=0;i<5;i++){
    const x=239+(i*37)%63,y=244-i%3*13-fill*55;
    box(x-8,y,18,16,4,'#dcf6f8bf','#f9ffff',1.5)
   }
   if(hot)box(216,199,108,45,0,red,null);
   box(227,179,7,80,4,'#ffffff5e',null);
   ctx.restore();
   if(hot){oval(270,221,17,17,gold,cream);word('M',270,228,19,'#943021')}
   else if(fill)for(let i=0;i<10;i++)oval(241+(i*17)%63,259-(i*13+now*.024)%(fill*76),2,2,'#fff5be99');
   if(!lid)oval(270,172,55,6,hot&&fill>.67?liquid:'#f5dcad',dark);
   else{
    if(done('Add straw'))path([[284,173],[294,136],[310,131]],'#df4937',7);
    box(219,159,102,14,6,hot?'#753924':cream);
    box(211,169,118,10,4,hot?dark:light);
   }
  }
  for(let i=0;i<4;i++){box(30,221-i*9,49,58,6,cream);box(26,215-i*9,57,9,3,hot?'#a12b1c':'#76a6b2')}
    // Lid dispenser, milk or ice, and the straw pot are interactive stock.
  box(456,263,69,17,6,steel);
  for(let i=0;i<(done('Take lid')?4:5);i++){
   box(464,253-i*8,54,11,4,hot?'#7d4630':cream,dark,1.8);
   box(460,258-i*8,62,7,3,hot?'#613725':light,dark,1.7);
  }
  if(done('Take lid')&&!lid){
   box(222,147,96,12,5,hot?'#753924':cream);
   box(214,156,112,8,4,hot?dark:light);
  }
  if(hot){
   box(31,97,45,57,4,'#fff9e6');
   path([[32,97],[44,79],[66,79],[75,97],[32,97]],'#815534',3);
   box(39,76,31,9,3,cream);
   box(33,111,41,25,1,'#9fc3c1',null);word('MILK',53,128,13,dark);
  }else{
   for(let i=0;i<6;i++)box(26+i%3*17,90+Math.floor(i/3)*15,18,19,5,'#d9fbff','#528e9d',1.7);
   box(24,111,58,42,7,'#9cc4cb');box(19,106,68,10,4,light);word('ICE',53,140,15,dark);
   for(let i=0;i<4;i++){
    path([[478+i*8,125],[470+i*12,73+i%2*10]],cream,8);
    path([[478+i*8,125],[470+i*12,73+i%2*10]],red,4);
   }
   box(466,110,50,47,7,red);box(464,107,54,9,3,cream);
  }
  if(!hot&&!editable){
   box(194,316,152,37,9,cream);
   word(picks.ice==='No ice'?'NO ICE':'WITH ICE',270,341,17,dark);
  }
  if(steps[p.index]?.ms){
   box(363,177,22,90,6,'#fff3ce',dark,2);
   box(366,179,16,10,2,'#d35f38',null);
   box(366,189,16,24,1,'#39765a',null);
   for(let k=0;k<4;k++)path([[368,194+k*5],[380,190+k*5]],'#98c5a3',1.3);
   const mark=264-84*level;
   path([[358,mark],[390,mark]],'#fffbed',7);path([[358,mark],[390,mark]],dark,3);
  }

 }else if(j.type==='fries'){
  const size=j.variant%3,filled=done('Fill box');
  box(26,43,296,201,18,steel);box(34,52,280,40,9,red);
  word('FRY',69,79,17,cream);oval(287,71,9,9,run?'#93bf5e':gold,dark);
  box(40,104,268,109,12,dark);box(48,111,252,95,9,'#d37a1f',null);
  if(!done('Drain fries')){
   const drop=run?18:0;
   if(p.index)batch(172,157+drop);
   box(81,109+drop,183,68,7,'#dedfbe52');
   for(let x=90;x<260;x+=12)path([[x,113+drop],[x,172+drop]],cream,1.6);
   for(let y=122;y<177;y+=14)path([[84,y+drop],[261,y+drop]],cream,1.5);
   box(154,163+drop,36,62,7,dark);
  }
  for(let i=0;i<(run?40:8);i++)oval(56+i*61%238,204-(now*.022+i*19)%85,2+i%4,2+i%4,'#ffd06066','#ffefa3',1);
  if(run)steam(171,116);
  box(337,43,180,202,13,steel);
  box(346,53,162,91,9,'#785035');
  if(done('Drain fries')&&!filled){
   ctx.save();ctx.translate(428,121);ctx.scale(.8,.8);batch(0,0);ctx.restore();
   if(done('Salt'))for(let i=0;i<20;i++)oval(384+i*33%88,80+i*19%43,2,2,'white');
  }else word(filled?'BOXED':'DRAIN',427,104,16,cream);
  if(editable)paintOptions('size');
  else carton(428,218,size,filled);
  box(23,256,494,88,12,'#3d5149');
  Q.meals(quests).forEach((m,i)=>{
   const x=32+i*162,part=m.parts.find(t=>t.type==='fries');
   const on=m.orderId===j.orderId;
   box(x,264,151,71,8,on?'#fff0c8':'#253b37',on?gold:'#63776a',2);
   word('#'+m.orderId,x+42,291,18,on?dark:cream);
   word(part.state==='packed'?'Packed':part.state==='ready'?'Ready':'Slot',x+42,313,14,on?dark:cream);
   if(part.state==='ready')carton(x+110,315,m.variant%3,true);
   else word('SML'[m.variant%3],x+112,311,26,on?'#ac4727':'#96b2a3');
  });
 }else{
  box(29,78,480,203,20,'#6d7672');box(23,66,494,200,18,steel);
  box(33,77,474,171,12,'#443a35');
  for(let i=0;i<20;i++)box(42+i*23,86,10,152,5,'#2c2927',null);
  box(43,258,454,38,8,red);for(let i=0;i<4;i++)oval(86+37*i,277,11,11,cream,dark);
  word('GRILL',433,284,19,cream);
  if(p.index<2){
   if(run||p.index>0){
    const cooked=!!p.index||level>.53;
    oval(268,176,100,48,cooked?'#67331f':'#ac5036',dark);
    oval(268,165,100,45,cooked?'#9d5532':'#dd8062',dark);
    for(let i=-2;i<=2;i++)path([[247+i*29,141],[286+i*29,187]],cooked?'#612c1c':'#af4831',6);
    steam(270,126);
   }
   ctx.save();ctx.translate(432,193);ctx.rotate(-.32);
   box(-37,-41,74,94,7,steel);for(let i=-1;i<=1;i++)box(i*18-3,-27,7,60,2,'#58635e',null);
   box(-9,54,18,78,6,dark);ctx.restore()
  }else{
   box(83,52,374,229,18,'#d18a4b');box(96,64,348,203,12,'#f7bc76','#ae6b32',2);
   box(125,82,290,168,18,cream,'#d28e4e',2);
   if(!(done('Plain bun')||done('Sesame bun')))word('Build here',270,173,21,'#a36139');
   if((done('Plain bun')||done('Sesame bun')))box(171,207,198,35,[5,5,24,24],'#e59932');
   if(done('Patty'))patty(270,182,209,true);
   if(done('Cheese')){box(165,170,210,13,6,gold);path([[183,180],[217,191],[249,178]],gold,6)}
   if(done('Pickles'))for(let i=0;i<4;i++)oval(195+i*50,162,27,9,'#84a23d','#46501f');
   if(done('Lettuce'))for(let i=0;i<9;i++)oval(177+23*i,174,21,11,'#82ac38','#436222');
   if(done('Tomato'))for(let i=0;i<3;i++)oval(203+67*i,157,39,11,'#df4d2c','#94301e');
   if(steps[p.index]?.label==='House sauce'){
    box(432,118,11,26,4,cream);box(417,137,42,15,5,gold);
    box(410,150,56,74,12,red);box(411,170,54,30,4,cream);
    word('Sauce',438,190,14,dark);
   }
   if(done('House sauce'))path([[194,159],[214,143],[235,159],[255,143],[276,159],[298,143],[320,159],[340,143]],'#ffbb46',9);
   if(done('Top bun')){
    box(168,90,204,61,[55,55,9,9],'#e9982c');
    if(done('Sesame bun'))for(let i=0;i<16;i++)oval(194+(i*57)%152,106+(i*17)%34,4,2,cream);
   }
  }
 }
}

function draw(){for(let y=0;y<E.HEIGHT;y++)for(let x=0;x<E.WIDTH;x++){const f=E.fixtures.some(f=>E.distanceTo(f,x,y)===0);rect(x*T,y*T,T,T,(x+y)%2?(y>4?'#f5d89b':'#cbd5da'):(y>4?'#fff1d0':'#e9eff1'));if(!E.valid(s,x,y)&&!f){rect(x*T,y*T,T,T,'#c6291f');rect(x*T,y*T,T,5,'#ffc72c');rect(x*T,y*T+28,T,4,'#8f211b');}}
lightFloor();
const objective=toolHint()||Q.objective(quests,s);
const target=objective?.station?E.fixtures.find(f=>f.id===objective.station):null;
mapLabel('KITCHEN',E.WIDTH*T/2,12,'#33434c','#fff',12);mapLabel('DINING',E.WIDTH*T/2,4*T+21,'#a12319','#fff',12);
for(const f of E.fixtures){
 if(f===target){
  c.save();c.shadowColor='#f5a91b';c.shadowBlur=objective.goal?26:18;
  rect(f.x*T-2,f.y*T-2,(f.w||1)*T+4,T+4,'#fff1a1');c.restore();
 }
 drawFixture(f);const x=f.x*T+(f.w||1)*T/2,y=f.y*T;mapLabel(({stock:'Supplies',wash:'Handwash',trayReturn:'Trays',bin:'Bin',cart:'Cart'})[f.id]||f.label,x,y+T-1,'#fff8e5','#322a22',10);}
for(const f of E.fixtures.filter(f=>E.adjacent(s,f.id))){if(f===target)continue;c.strokeStyle='#b9703288';c.lineWidth=1.5;c.strokeRect(f.x*T+1,f.y*T+1,(f.w||1)*T-2,T-2);}
if(target){
 c.save();
 for(const [x,y] of Q.route(s,E,target.id)){
  ellipse(x*T+16,y*T+16,3,3,'#a85824','#fff3d2');
 }
 // Open corners leave the station artwork, name and supply bar uncovered.
 const left=target.x*T,top=target.y*T,right=left+(target.w||1)*T;
 for(const [x,dx] of [[left,1],[right,-1]])for(const [y,dy] of [[top,1],[top+T,-1]]){
  c.beginPath();c.moveTo(x+dx*8,y);c.lineTo(x,y);c.lineTo(x,y+dy*8);
  c.lineCap=c.lineJoin='round';
  c.strokeStyle='#8b4921';c.lineWidth=4;c.stroke();
  c.strokeStyle='#ffda81';c.lineWidth=2.4;c.stroke();
 }
 c.restore();
}
if(trails&&s.trail.length>1){c.strokeStyle='#c44e3bb0';c.lineWidth=2;c.beginPath();s.trail.forEach(([x,y],i)=>i?c.lineTo(x*T+16,y*T+16):c.moveTo(x*T+16,y*T+16));c.stroke()}
drawRegulars();sprite(10*T,2*T,'#ba835f','#30383d','#24282e','down',28);drawPartner();
drawNearbyMeters();drawJobAlerts(target);drawPeopleMeters();drawMapMarker(target,objective);
c.save();c.shadowColor='#ffc335';c.shadowBlur=13;
playerRing();sprite(s.p.x*T,s.p.y*T,s.p.skin,s.p.shirt,s.p.hair,s.p.dir,Math.round(23+(s.p.height-150)/5),s.p.style);c.restore();drawHeldItems();}
function drawNearbyMeters(){const bars={bin:s.bin,stock:100*s.supplies.sanitiser.amount/s.supplies.sanitiser.capacity,cart:100*s.supplies.floorSolution.amount/s.supplies.floorSolution.capacity,wash:100*s.supplies.soap.amount/s.supplies.soap.capacity,utility:100*s.supplies.detergent.amount/s.supplies.detergent.capacity};for(const [id,value] of Object.entries(bars)){const f=E.fixtures.find(f=>f.id===id);if(E.distanceTo(f,s.p.x,s.p.y)>2)continue;const x=f.x*T+(f.w||1)*T/2,y=f.y*T+1;worldBar(x,y,value,id==='bin'?(value>=80?'#e13b31':'#efa941'):(value<20?'#e13b31':'#51c779'),Math.max(28,(f.w||1)*T-6));}}
function drawHeldItems(){
 const x=s.p.x*T,y=s.p.y*T,slots=s.p.hands,dir=s.p.dir;
 if(slots[0]&&E.gripSize(slots[0])===2){const k=slots[0],g=s.gear.find(g=>g.id===s.p.gearHands[0]);const mop=k==='mop';
  c.save();
  if(mop){
   const side=s.p.x===0?1:s.p.x===E.WIDTH-1?-1:dir==='left'?-1:1;
   c.translate(x+16+side*12,y+17);c.scale(side,1);c.rotate(-.38);
  }else c.translate(x+16,y+21);
  equipmentArt(k,0,0,mop ? .84 : 1,s.p.equipped===k,g?.dirt||0);
  c.restore();}
 else slots.forEach((k,i)=>{if(!k)return;const left=dir==='up'?i===0:i===1,g=s.gear.find(g=>g.id===s.p.gearHands[i]);equipmentArt(k,x+(left?2:30),y+20,1.05,s.p.equipped===k&&(!g||s.p.selectedGear===g.id),g?.dirt||0);});
}
function worldBar(x,y,p,color,width=36,style='segments'){
 x=Math.max(2,Math.min(E.WIDTH*T-width-2,x-width/2));y=Math.max(1,y);p=Math.max(0,Math.min(100,p));const fill=width*p/100;
 rect(x-2,y-2,width+4,12,'#202a30');rect(x-1,y-1,width+2,10,'#9ba4a5');rect(x,y,width,8,'#303a40');rect(x,y,fill,8,color);rect(x,y,fill,2,'#ffffff65');
 c.save();c.beginPath();c.rect(x,y,fill,8);c.clip();
 if(style==='timer'){for(let i=-8;i<width;i+=5)line(x+i,y+8,x+i+7,y,'#ffffff28',1.8);}
 c.restore();
 if(style==='segments'){for(let i=1;i<8;i++)rect(x+width*i/8-.5,y,1,8,'#202a30');}
}
function drawJobAlerts(target){for(const j of Q.open(quests,s)){if(Q.counters[j.type]&&!j.prep)continue;const f=E.fixtures.find(f=>f.id===j.target);if(!f||f.id===target?.id||j.type==='spill'&&!s.spill)continue;const x=f.x*T+(f.w||1)*T/2,y=f.y*T-9,u=urgency(j),p=remainingPercent(j,s.t),width=Math.max(32,(f.w||1)*T-6);worldBar(x,y,p,u==='late'||u==='urgent'?'#e13b31':u==='soon'?'#f5a52d':'#43bfeb',width,'timer');if(j.id===quests.active?.jobId||u==='late')mapLabel(u==='late'?'LATE':timeLabel(j),x,y-3,'#27333a','#fff',9);}}
// Each on-floor character opens the same memory page as their portrait.
const peopleBook=$('peopleBook'),buddy={name:'Kai',trait:'Relief crew · keeps the floor clean',skin:'#845038',shirt:'#e7ad27',hair:'#262332'};
const cast=[...E.regulars,buddy];
let reading=0,readCount=0;
function portrait(i){
 const {skin,hair,shirt}=cast[i];
 const cut=['M10 26V15Q11 3 23 5Q37 3 38 17V27L34 22L32 13L16 16L13 24Z',
 'M10 20V12L15 6L22 7L25 4L34 6L38 11L37 19L32 13L15 15L12 21Z',
 'M9 34L7 18Q10 2 24 3Q38 3 41 19L39 35L33 28L35 19L24 12L13 18L15 28Z',
 'M10 20L7 13L11 14L10 6L20 8L27 3L31 7L36 6L38 19L33 14L17 13Z',
 'M9 20L8 10L15 4H32L37 9V17L32 12H13Z'][i];
 return '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="'+shirt+'" stroke="#43271e" stroke-width="2" d="M5 46Q6 29 24 30Q42 29 43 46Z"/><path fill="'+skin+'" stroke="#42281d" stroke-width="2" d="M11 17Q11 6 25 6Q38 7 37 20L36 26Q34 34 24 34Q13 34 12 25Z"/><path d="'+cut+'" fill="'+hair+'" stroke="#39251f" stroke-width="1.5" stroke-linejoin="round"/><path d="M18 20V23M30 20V23M21 27Q24 30 27 27" stroke="#321d17" stroke-width="2.4" stroke-linecap="round" fill="none"/>'+(i===3?'<path d="M13 18H35M14 18V24H22V18M26 18V24H34V18" fill="none" stroke="#312b2a" stroke-width="1.5"/>':'')+(i===4?'<path fill="#ffcd46" d="M10 10H38L42 14H12Z"/><path fill="white" d="M27 38H35V41H27Z"/>':'')+'</svg>';
}
cast.forEach(({name},i)=>{
 const el=document.createElement('button');el.innerHTML=portrait(i);el.append(name);
 el.onclick=()=>{reading=i;showPeople()};$('faces').append(el);
});
function guestCoords(g){
 if(g===s.waiter)return [14,6];
 const f=E.fixtures.find(f=>f.id===g.table);
 return [f.x,f.y-1];
}
function onFloor(){
 return [...s.customers,...(s.waiter?[s.waiter]:[]),...(s.noBuddy?[]:[s.npc])];
}
function drawRegulars(){
 for(const g of onFloor()){
  const helper=g===s.npc,i=helper?4:g.who,r=cast[i];if(!r)continue;
  const [tx,ty]=helper?[g.x,g.y]:guestCoords(g),x=tx*T,y=ty*T;
  const a=helper?g:s.people[i];
  sprite(x,y,r.skin,r.shirt,r.hair,'down',helper?25:24,i===1?'loose':'tucked');
  if(i===0)ellipse(x+23,y+4,4,4,r.hair,'#30211a');
  if(i===3){rect(x+9,y+7,14,1,'#2e2626');rect(x+10,y+10,5,1,'#2e2626');rect(x+17,y+10,5,1,'#2e2626')}
  if(helper){
   rect(x+8,y+4,18,2,'#ffcc49');
   const gear=s.gear.find(t=>t.id===g.gear);
   if(gear)equipmentArt(gear.type,x+29,y+18,.9,false,gear.dirt);
  }
  const icon=a.until>s.t?a.emoji:helper?(a.phase==='work'?'🧽':a.phase==='fetch'?'💭':''):g===s.waiter?'⏳':g.sawSpill?'💦':g.waved?'😊':'';
  const left=x+32;
  c.save();
  const width=Math.max(24,r.name.length*5+6);
  c.fillStyle=helper?'#553218':'#173c45';c.beginPath();c.roundRect(left,y+11,width,13,4);c.fill();
  c.fillStyle='#fff9df';c.font='bold 9px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(r.name,left+width/2,y+17.5,width-3);
  if(icon){
   ellipse(left+8,y-1,13,11,'#fffcf0','#643727');
   ellipse(left-3,y+6,3,2.5,'#fffcf0');
   c.font='14px system-ui';c.fillText(icon,left+8,y);
  }
  c.restore();
 }
}
function drawPeopleMeters(){
 worldBar(10*T+16,2*T-5,s.satisfaction,'#51c779',29);
 for(const g of s.customers){
  const [x,y]=guestCoords(g);
  worldBar(x*T+15,y*T-5,g.satisfaction,g.satisfaction<45?'#e13b31':'#51c779',24);
 }
}
function openPeople(i){
 if(s.done||paper)return;
 document.documentElement.dataset.menu='closed';$('mobileMenu').setAttribute('aria-expanded','false');
 reading=i??s.waiter?.who??s.customers[0]?.who??0;
 stopKeys();++walkToken;leaveBoard();readCount=peopleCount();
 $('peopleBtn').removeAttribute('data-news');
 if(!peopleBook.open)peopleBook.showModal();
 showPeople();
}
function peopleCount(){
 const b=s.lobbyStats;
 return b?b.shared+b.returned+b.away:0;
}
function showPeople(){
 const a=reading===4?s.npc:s.people[reading],r=cast[reading];
 const here=s.customers.some(g=>g.who===reading)||s.waiter?.who===reading;
 for(const [i,b] of [...$('faces').children].entries()){
  b.setAttribute('aria-pressed',String(reading===i));
  b.hidden=i===4&&s.noBuddy;
 }
 $('whereNow').textContent=r.name+' · '+(reading===4?'Crew':here?'Visit '+a.visits:a.visits?'Away':'On the way');
 $('whosePlan').textContent=a.plan||'Looking for work';
 $('habit').textContent=r.trait;
 $('idea').textContent=a.insight||a.belief||'I’ll leave the crew’s jobs alone.';
 const list=$('recollections');list.replaceChildren();
 for(const e of (a.memory||[]).slice(-4).reverse()){
  const row=document.createElement('div'),t=document.createElement('time');
  t.textContent=clockLabel(e.at);row.append(t,e.text);list.append(row);
 }
 if(!list.childElementCount)list.textContent='No memories yet this day.';
 const canGreet=onFloor().some(g=>g!==s.npc&&!g.waved);
 $('waveGuests').disabled=!canGreet;
 $('waveGuests').textContent=canGreet?'👋 Wave to guests':s.customers.length||s.waiter?'👋 Guests greeted':'No guests nearby';
}
function peopleUpdate(){
 if(!s.people)return;
 $('peopleBtn').toggleAttribute('data-news',peopleCount()>readCount);
 if(peopleBook.open){
  if(s.done||paper){peopleBook.close();return}
  if(s.noBuddy&&reading===4)reading=0;
  readCount=peopleCount();showPeople();
 }

}
$('peopleBtn').onclick=()=>openPeople();
$('exitBook').onclick=()=>peopleBook.close();
$('waveGuests').onclick=async()=>{
 $('waveGuests').disabled=true;
 if(multiplayer)await enqueue({op:'say',code:0});
 else {E.greet(s);localSpeech={code:0,until:Date.now()+Q.sayMs};render()}
 showPeople();
};

// Draw under the local player only. No tint over the other people or the HUD.
// The nametags and bubbles live in screen space, so they stay readable when zooming.
const social=$('social'),nickInput=$('nickname'),anonymous='YOU';
const textMeter=document.createElement('canvas').getContext('2d');
const multiplayer=!!$('lobby');
let savedNick='',localSpeech=null,lastHeard=0,speechWake;
if(!multiplayer)try{const n=localStorage.getItem('mock-solo-name');if(Q.nameOK(n))savedNick=n}catch{}
function displayNick(){return multiplayer?s.p.nick||'':savedNick}
function labelWidth(n,size){
 textMeter.font='800 '+size+'px Arial,sans-serif';
 return Math.ceil(textMeter.measureText(n).width+size*.03*Array.from(n).length+3);
}
function openSocial(event){
 nickInput.value=displayNick();$('nameError').textContent='';
 social.showModal();
 if(event.currentTarget.id!=='talk')nickInput.focus();
}
$('dismiss').onclick=()=>social.close();
social.onclick=e=>{if(e.target===social){const r=social.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)social.close()}};
for(const id of ['talk','editName','menuName'])$(id).onclick=openSocial;
const cleanNick=v=>v.normalize('NFC').trim().replace(/ +/g,' ');
const invalidName='Use up to 12 characters, starting with a letter or number.';
$('nameForm').onsubmit=async e=>{
 e.preventDefault();
 const nick=cleanNick(nickInput.value);
 if(!Q.nameOK(nick)){$('nameError').textContent=invalidName;return}
 if(multiplayer){
  $('keepName').disabled=true;
  const ok=await enqueue({op:'rename',nick});$('keepName').disabled=false;
  if(!ok){$('nameError').textContent='Could not save your name. Please retry.';return}
 }else{
  savedNick=nick;
  try{if(nick)localStorage.setItem('mock-solo-name',nick);else localStorage.removeItem('mock-solo-name')}catch{}
 }
 social.close();updateCamera();
};
Q.signals.forEach(([emoji,label],code)=>{
 const button=document.createElement('button'),face=document.createElement('span');
 button.type='button';face.className='emojiFace';face.textContent=emoji;face.setAttribute('aria-hidden','true');
 button.append(face,label);button.onclick=()=>{
  social.close();
  $('jobBoard').open=false;document.documentElement.dataset.menu='closed';$('mobileMenu').setAttribute('aria-expanded','false');
  if(multiplayer)enqueue({op:'say',code});
  else{localSpeech={code,until:Date.now()+Q.sayMs};if(code===0){E.greet(s);render()}else updateCamera()}
 };
 $('signalGrid').append(button);
});
function socialOverlay(x,y,scale,w,h){
 const now=Date.now()+(multiplayer?serverDelta:0),mate=multiplayer&&partner?.online?partner:null;
 const nick=displayNick(),name=nick||anonymous;
 $('yourName').textContent=name;
 $('nameLabel').textContent=nick?'Edit name · '+nick:'Set your name';
 const tag=$('youTag').style;
 const occupied=[],pad=3;
 const block=(x,y,w,h)=>occupied.push([x,y,w,h]);
 // Prefer open floor. Nameplates, player sprites and the objective always have priority.
 const signs=E.fixtures.map(f=>{
  const width=Math.max(26,(f.w||1)*32-6)*scale;
  return [x+(f.x+(f.w||1)/2-s.p.x-.5)*32*scale-width/2,y+((f.y-s.p.y)*32+4)*scale,width,13*scale];
 });
 function best(options,width,height){
  const score=([l,t])=>signs.reduce((sum,[i,j,u,v])=>sum+
    Math.max(0,Math.min(i+u,l+width)-Math.max(i,l))*Math.max(0,Math.min(j+v,t+height)-Math.max(j,t)),0);
  return options.filter(o=>free(o,width,height)).sort((a,b)=>score(a)-score(b))[0];
 }
 const free=([l,t],a,b)=>l>=pad&&t>=pad&&l+a<=w-pad&&t+b<=h-pad&&
   occupied.every(([i,j,u,v])=>l+a+2<i||l>i+u+2||t+b+2<j||t>j+v+2);
 const own=[parseFloat(tag.left),parseFloat(tag.top),parseFloat(tag.width),parseFloat(tag.height)];
 block(...own);
 if(goalBox)block(x+goalBox.l*scale,y+goalBox.t*scale,(goalBox.r-goalBox.l)*scale,(goalBox.b-goalBox.t)*scale);
 const radius=scale*17;
 block(x-radius,y-radius,radius*2,radius*2);
 const controlWidth=w<600?102:164;
 block($('viewToggle').classList.contains('away')?0:w-controlWidth,h-51,controlWidth,51);
 const mateEl=$('mateTag'),notice=$('mateSignal');
 let mateRect=null;
 mateEl.hidden=true;$('mateBubble').hidden=true;notice.hidden=true;
 if(mate){
  const p=mate.p,stacked=p.x===s.p.x&&p.y===s.p.y;
  const mx=x+((p.x-s.p.x)*32+(stacked?(p.x<15?17:-17):0))*scale,my=y+(p.y-s.p.y)*32*scale;
  if(mx>=0&&mx<=w&&my>=0&&my<=h){
   const text=[Q.rank(p).badge,p.nick||p.name].filter(Boolean).join(' '),tw=Math.min(w-8,155,labelWidth(text,13)+16),th=24;
   const left=Math.min(w-tw-4,Math.max(4,mx-tw/2));
   const choices=[[left,my-radius-th-7],[left,my+radius+8],[mx+radius+8,my-12],[mx-radius-tw-8,my-12],
    [left,own[1]-th-7],[left,own[1]+own[3]+7]];
   const pos=best(choices,tw,th);
   if(pos){
    mateEl.hidden=false;mateEl.textContent=text;
    Object.assign(mateEl.style,{left:pos[0]+'px',top:pos[1]+'px',width:tw+'px',height:th+'px'});
    mateRect=[...pos,tw,th];block(...mateRect);
   }
   block(mx-radius,my-radius,2*radius,2*radius);
  }
 }
 clearTimeout(speechWake);let next=Infinity;
 function bubble(id,anchor,speech,thought){
  const el=$(id),say=speech?.until>now;
  el.hidden=true;
  if(say)next=Math.min(next,speech.until-now);
  if(!anchor)return false;
  const [l,t,a,b]=anchor,mid=l+a/2;
  const small=scale<.95,bw=small?32:42,bh=small?28:36;
  const above=Math.max(4,Math.min(w-bw-4,mid-bw/2)),side=Math.max(4,Math.min(h-bh-4,t+b/2-bh/2));
  const options=[[above,t-bh-13,'up'],[l+a+13,side,'right'],[l-bw-13,side,'left'],[above,t+b+13,'down']];
  const place=best(options,bw,bh);
  Object.assign(el.style,{width:bw+'px',height:bh+'px',fontSize:(small?18:23)+'px'});
  if(!place)return false;
  const [emoji,meaning]=say?Q.signals[speech.code]:thought;
  el.dataset.kind=say?'say':'think';el.dataset.dir=place[2];el.hidden=false;
  if(el.firstElementChild.textContent!==emoji)el.firstElementChild.textContent=emoji;
  el.setAttribute('aria-label',(say?'Says ':'Thinking about ')+meaning);
  el.style.left=place[0]+'px';el.style.top=place[1]+'px';block(place[0],place[1],bw,bh);return true;
 }
 const ownSpeech=multiplayer?s.p.speech:localSpeech;
 const mine=()=>bubble('myBubble',own,ownSpeech,Q.thought(s.p,quests.active,Q.objective(quests,s)));
 const mateFirst=!(ownSpeech?.until>now)&&mate?.p.speech?.until>now;
 if(!mateFirst)mine();
 if(mate){
  const msg=mate.p.speech,shown=bubble('mateBubble',mateRect,msg,mate.thought||['🤔','Jobs']);
  if(msg?.until>now){
   const who=mate.p.nick||mate.p.name,[emoji,meaning]=Q.signals[msg.code];
   if(msg.until!==lastHeard){lastHeard=msg.until;$('announce').textContent=who+' · '+meaning}
   if(counter.open||!shown||$('jobBoard').open){
    notice.textContent=who+'  '+emoji;notice.hidden=false;
    const host=counter.open?$('scene'):$('viewport');
    if(notice.parentNode!==host)host.append(notice);
   }
  }
 }
 if(mateFirst)mine();
 if(Number.isFinite(next))speechWake=setTimeout(updateCamera,next+30);
}

function lightFloor(){
 const x=s.p.x*T+16,y=s.p.y*T+21;
 const warm=c.createRadialGradient(x,y,5,x,y,38);
 warm.addColorStop(0,'#fff8bdfc');
 warm.addColorStop(.55,'#ffca519c');
 warm.addColorStop(1,'#ffdc8500');
 rect(x-38,y-38,76,76,warm);
}
function playerRing(){
 const x=s.p.x*T+16,y=Math.min(s.p.y*T+26,E.HEIGHT*T-9);
 const radius=Math.min(17,x-2,E.WIDTH*T-x-2);
 c.save();
 ellipse(x,y+1,radius+1,7,'#68351e33');
 ellipse(x,y,radius,6,'#72392047');
 c.strokeStyle='#933f29';c.lineWidth=3.2;c.stroke();
 c.strokeStyle='#ffe7a5';c.lineWidth=1.7;c.stroke();
 c.restore();
}
function carriedItem(p){
 const held=[...new Set(p.hands.filter(Boolean))];
 const equipped=held.includes(p.equipped);
 const names={blue:'Blue cloth',red:'Red cloth',green:'Green cloth',liner:'Liner',mop:'Mop',bag:'Bag',trayEmpty:'Tray',trayDirty:'Dirty tray'};
 if(equipped)return '✓ '+names[p.equipped];
 return held.length>1?'2 items':names[held[0]]||'';
}
let goalBox=null;
function placePlayerTag(x,y,scale,w,h){
 const tag=$('youTag'),size=Math.max(12,Math.min(16,Math.round(10*scale)));
 const item=carriedItem(s.p),caption=$('carriedItem');
 if(caption.textContent!==item)caption.textContent=item;
 const nick=displayNick();
 const tw=Math.min(w-8,Math.ceil((nick?labelWidth(nick,size):2.4*size)+13+(s.p.xp>=3?16:0)+(item?labelWidth(item,size*.94)+20:0))),th=size+14;
 const offset=(s.p.hands.some(Boolean)?25:18)*scale+8;
 const above=[Math.max(3,Math.min(w-tw-3,x-tw/2)),y-17*scale-th-8,'above'];
 const top=Math.max(3,Math.min(h-th-4,y-th/2));
 const left=[x-offset-tw,top,'left'],right=[x+offset,top,'right'];
 const below=[above[0],y+23*scale+8,'below'];
 const options=[above,...(x<w/2?[right,left]:[left,right]),below];
 const fits=([a,b])=>a>=3&&b>=3&&a+tw<=w-3&&b+th<=h-4;
 const clear=([a,b])=>!goalBox||a+tw<x+goalBox.l*scale||a>x+goalBox.r*scale||
     b+th<y+goalBox.t*scale||b>y+goalBox.b*scale;
 const avoidMate=([l,t])=>{
  if(!multiplayer||!partner?.online)return true;
  const px=x+(partner.p.x-s.p.x)*32*scale,py=y+(partner.p.y-s.p.y)*32*scale;
  return l+tw<px-16*scale||l>px+16*scale||t+th<py-16*scale||t>py+16*scale;
 };
 const [a,b,side]=options.find(o=>fits(o)&&clear(o)&&avoidMate(o))||options.find(o=>fits(o)&&clear(o))||options.find(fits)||above;
 tag.dataset.side=side;
 tag.style.setProperty('--tip-x',Math.max(7,Math.min(tw-11,x-a-2))+'px');
 tag.style.setProperty('--tip-y',Math.max(7,Math.min(th-11,y-b-2))+'px');
 Object.assign(tag.style,{left:Math.round(Math.max(2,Math.min(w-tw-2,a)))+'px',
   top:Math.round(Math.max(2,Math.min(h-th-4,b)))+'px',width:tw+'px',height:th+'px',fontSize:size+'px'});
 tag.style.setProperty('--energy',Math.max(0,Math.min(100,s.p.energy))+'%');
 $('viewToggle').classList.toggle('away',x>w-Math.min(w*.43,158)-16*scale&&y>h-60-35*scale);
}
function drawMapMarker(f,o){
 goalBox=null;
 if(!f)return;
 const x=f.x*T+(f.w||1)*T/2,y=f.y*T+16,ready=E.adjacent(s,f.id);
 const task=o.kind==='wait'?'Wait':o.kind==='collect'?'Pick up '+E.itemNames[o.item].toLowerCase():
   f.id==='bin'&&s.p.inv.trayDirty?'Empty tray':f.id==='spill'?'Mop spill':ready?'Tap here':f.label;
 const job=Q.open(quests,s).find(j=>j.target===f.id&&j.id===quests.active?.jobId);
 const action=o.goal&&o.kind!=='collect'?o.label:job?task+'  ·  '+(job.due<=s.t?'Late':timeLabel(job)):task;
 c.save();
 c.font='bold 10px sans-serif';c.textAlign='center';
 const w=Math.ceil(c.measureText(action).width)+14,cx=Math.max(w/2+2,Math.min(E.WIDTH*T-w/2-2,x));
 const px=s.p.x*T+16,py=s.p.y*T+16;
 const below=y<40||(y-py===T&&Math.abs(x-px)<=w/2+18&&y+40<E.HEIGHT*T);
 const height=job?19:15,by=below?y+21:y-22-height;
 goalBox={l:cx-w/2-px-3,r:cx+w/2-px+3,t:by-py-3,b:by-py+height+4};
 c.fillStyle='#ffda81';c.strokeStyle='#915126';c.lineWidth=1;
 c.beginPath();
 if(c.roundRect)c.roundRect(cx-w/2,by,w,height,5);else c.rect(cx-w/2,by,w,height);
 c.fill();c.stroke();
 const tip=below?by:by+height;
 c.beginPath();c.moveTo(x-4,tip);c.lineTo(x,tip+(below?-4:4));c.lineTo(x+4,tip);
 c.stroke();c.fill();
 c.fillStyle='#522819';c.fillText(action,cx,by+11);
 if(job){
  const bar=w-12;
  rect(cx-bar/2,by+14,bar,2,'#fff2cf');
  rect(cx-bar/2,by+14,bar*remainingPercent(job,s.t)/100,2,'#993f24');
 }
 c.restore();
}
// Prefer a usable fixture, even if a different job is pinned.
function near(){
 const p=s.p,nearby=E.fixtures.filter(f=>E.adjacent(s,f.id)&&f.id!=='pickup');
 const score=f=>{
  if(f.id==='bin'&&p.inv.trayDirty||f.id==='trayReturn'&&p.inv.trayEmpty||f.id==='waste'&&p.inv.bag)return 6;
  if(f.kind==='table'&&s.tables[f.id]&&p.equipped==='blue'||f.id==='spill'&&p.inv.mop||
     f.id==='wash'&&p.dirty||f.id==='bin'&&!s.binLined&&p.inv.liner)return 5;
  if(f.id===quests.active?.target&&!quests.active.done)return 4;
  if(f.kind==='rack'||f.kind==='table'&&s.tables[f.id])return 3;
  if(f.id==='trayReturn'&&!s.tray.source)return 0;
  return 1;
 };
 return nearby.sort((a,b)=>score(b)-score(a))[0];
}
function rackOpen(open){
 document.documentElement.dataset.inspect=open?'open':'closed';
 $('inspectToggle').setAttribute('aria-expanded',String(open));
}
let guideId=null;
function toolHint(){
 if(!guideId)return null;
 const o=Q.assist(quests,s,guideId,me);
 if(!o)guideId=null;
 return o;
}
function pickTool(item,rack){
 enqueue({op:'pickup',item,rack});
}
function interact(id){
 if(s.done)return;
 const f=id?E.fixtures.find(t=>t.id===id):near();
 if(!f||!E.adjacent(s,f.id)){feedback={kind:'blocked',text:'Move next to a table or station.'};render();return}
 ++walkToken;leaveBoard();
 if(['table','toilet','shelf','spill'].includes(f.kind)||f.id==='bin'&&!s.p.inv.trayDirty)guideId=f.id;
 if(f.id==='office'){openCard();return}
 if(f.id==='stock'&&s.mess){openTidy();return}
 if(f.kind==='rack'){rackOpen(true);return}
 if(Object.values(Q.counters).includes(f.id)){
  if(quests.active?.target===f.id&&!quests.active.done){enterStation();return}
  const orders=Q.open(quests,s).filter(j=>j.target===f.id&&!Q.reserved(j,me));
  if(orders.length===1)chooseJob(orders[0].id);else openOrders(f.id);
  return;
 }
 enqueue({op:'work',station:f.id});
}
let blockedTimer;
function stepAllowed(dx,dy){
 if(s.done)return false;
 const notice=$('walkNotice');
 clearTimeout(blockedTimer);notice.hidden=true;
 if(!E.valid(s,s.p.x+dx,s.p.y+dy)||s.p.energy<.35){
  notice.textContent=s.p.energy<.35?'Out of energy · Rest first':'Path blocked · Try another direction';
  notice.hidden=false;blockedTimer=setTimeout(()=>notice.hidden=true,1300);
  return false;
 }
 return true;
}
function move(dx,dy){
 leaveBoard();
 // A second tap can arrive before the first move is acknowledged.
 if(!pending&&!stepAllowed(dx,dy))return false;
 enqueue({op:'step',x:dx,y:dy});return true;
}
function actionLabel(f){if(f.id==='stock'&&s.mess)return 'Return cartons';if(f.kind==='rack')return 'Tools · '+f.label;
 if(f.id==='utility')return 'Wash tool';
 if(f.kind==='table'&&s.tray.source===f.id)return 'Tray in use';
 if(f.kind==='table'&&s.tables[f.id]===2&&s.p.equipped==='blue'&&!s.wiped?.[f.id])return 'Wipe '+f.label;
 if(f.kind==='table')return s.tables[f.id]===2?'Pick up tray · '+f.label:s.tables[f.id]===1?'Wipe '+f.label:f.label+' (clean)';return {wash:'Wash hands',toilet:'Clean toilet',spill:'Mop spill',bin:s.p.inv.trayDirty?'Empty dirty tray':s.binLined?'Remove rubbish':'Fit liner',trayReturn:s.p.inv.trayEmpty?'Return empty tray':s.p.inv.trayDirty?'Park dirty tray':s.tray.parked?'Retrieve dirty tray':'Tray return',waste:'Dispose bag',inside:'Wipe shelf'}[f.id]||f.label;}
let layoutMode=null;const crewAnchor=document.createComment('crew panel');$('crewPanel').before(crewAnchor);
function applyLayout(){if(layoutMode)return;layoutMode='mobile';document.documentElement.dataset.layout='mobile';$('gameMenu').prepend($('crewPanel'));$('gameMenu').append($('controlHint'),$('desktopVerbs'),$('stats'),document.querySelector('footer'));$('jobBoard').open=false;document.documentElement.dataset.menu='closed';document.documentElement.dataset.inspect='closed';}
applyLayout();
function controlMode(touch){document.documentElement.dataset.input=touch?'touch':'desktop';$('modeBadge').textContent=touch?'Touch':'Keyboard / mouse';$('controlHint').textContent=touch?'Swipe the map to walk · Tap a nearby station to work.':'Click to walk · click a nearby station to work · WASD / arrows / E.';}
const coarse=matchMedia('(any-pointer: coarse)');controlMode(coarse.matches||navigator.maxTouchPoints>0);coarse.addEventListener?.('change',e=>controlMode(e.matches));
const map=$('map'),inputSurface=$('viewport');let gesture=null,walkToken=0,skipMapClick=false;$('mapImage').addEventListener('error',()=>{document.documentElement.dataset.mapFallback='canvas';});$('mapImage').addEventListener('load',()=>{document.documentElement.dataset.mapFallback='image';});
function fittedMapRect(width,height,left=0,top=0){const scale=Math.min(width/(E.WIDTH*32),height/(E.HEIGHT*32)),w=E.WIDTH*32*scale,h=E.HEIGHT*32*scale;return {width:w,height:h,left:left+(width-w)/2,top:top+(height-h)/2,scale};}
let mapFocus=false;
function updateCamera(){const img=$('mapImage'),vp=$('viewport');$('edgeMarker').hidden=true;const w=vp.clientWidth,h=vp.clientHeight;if(w>0&&h>0){const r=fittedMapRect(w,h),scale=r.scale*(mapFocus?1.75:1),mw=E.WIDTH*32*scale,mh=E.HEIGHT*32*scale,px=(s.p.x+.5)*32*scale,py=(s.p.y+.5)*32*scale;const left=mw<=w?(w-mw)/2:Math.max(w-mw,Math.min(0,w/2-px)),top=mh<=h?(h-mh)/2:Math.max(h-mh,Math.min(0,h/2-py));placePlayerTag(left+px,top+py,scale,w,h);$('peopleBtn').classList.toggle('away',$('viewToggle').classList.contains('away'));socialOverlay(left+px,top+py,scale,w,h);Object.assign(img.style,{width:mw+'px',height:mh+'px',left:left+'px',top:top+'px'});for(const [k,v] of Object.entries({width:mw,height:mh,left,top}))vp.style.setProperty('--map-'+k,v+'px');}try{const frame=map.toDataURL('image/png');if(frame.length<100)throw Error('Empty frame');if(img.getAttribute('src')!==frame)img.src=frame;}catch(e){document.documentElement.dataset.mapFallback='canvas';}}
// A canvas fitted with object-fit:contain has letterboxed margins. Convert touches using the actual drawing, not the outer element.
function mapContentRect(){const surface=layoutMode==='mobile'&&document.documentElement.dataset.mapFallback!=='canvas'?$('mapImage'):map,b=surface.getBoundingClientRect();return {width:b.width,height:b.height,left:b.left,top:b.top};}
function desktopRoute(x,y,station){const queue=[[s.p.x,s.p.y,[]]],seen=new Set([s.p.x+','+s.p.y]);for(let i=0;i<queue.length;i++){const [a,b,path]=queue[i];if(station?E.distanceTo(station,a,b)<=1:a===x&&b===y)return path;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=a+dx,ny=b+dy,k=nx+','+ny;if(!seen.has(k)&&E.valid(s,nx,ny)){seen.add(k);queue.push([nx,ny,[...path,[nx,ny]]]);}}}return [];}
function clickWalk(x,y,station=false){leaveBoard();
 const path=desktopRoute(x,y,station),token=++walkToken;
 async function walk(){for(const [nx,ny] of path){
  if(token!==walkToken||!session||s.done)break;
  const dx=nx-s.p.x,dy=ny-s.p.y;if(Math.abs(dx)+Math.abs(dy)!==1)break;
  if(!await enqueue({op:'step',x:dx,y:dy}))break;
 }
 if(token===walkToken&&station){
   if(station.id==='office'||station.id==='stock'&&s.mess)interact(station.id);
   else if(station.id===quests.active?.target)enterStation();
  }
 }walk()
}
window.addEventListener('resize',()=>{applyLayout();updateCamera();});if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(()=>{document.documentElement.style.setProperty('--dock-height',$('itemTray').offsetHeight+'px');updateCamera();});ro.observe(inputSurface);ro.observe($('itemTray'));}
function tileStep(dx,dy,threshold){if(Math.max(Math.abs(dx),Math.abs(dy))<threshold)return null;return Math.abs(dx)>=Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)];}
function mapTile(px,py){const b=mapContentRect();if(!b.width||!b.height)return [-1,-1];const x=(px-b.left)/b.width,y=(py-b.top)/b.height;return [Math.floor(x*E.WIDTH),Math.floor(y*E.HEIGHT)];}
inputSurface.addEventListener('pointerdown',ev=>{if(!session||ev.target.closest('button')||!ev.isPrimary||ev.button!==0)return;walkToken++;controlMode(ev.pointerType==='touch'||ev.pointerType==='pen');gesture={id:ev.pointerId,x:ev.clientX,y:ev.clientY,startX:ev.clientX,startY:ev.clientY,moved:false};inputSurface.setPointerCapture(ev.pointerId);});
function applySwipe(ev){if(!gesture||gesture.id!==ev.pointerId||ev.pointerType==='mouse')return;const g=gesture,threshold=Math.max(15,Math.min(32,mapContentRect().width/E.WIDTH*.8));let step;let limit=0;
while((step=tileStep(ev.clientX-g.x,ev.clientY-g.y,threshold))&&limit++<20){g.moved=true;g.x+=step[0]*threshold;g.y+=step[1]*threshold;if(!move(...step)){g.x=ev.clientX;g.y=ev.clientY;break;}}}
inputSurface.addEventListener('pointermove',applySwipe);
inputSurface.addEventListener('pointerup',ev=>{if(!gesture||gesture.id!==ev.pointerId)return;skipMapClick=true;applySwipe(ev);const g=gesture;gesture=null;if(g.moved||Math.hypot(ev.clientX-g.startX,ev.clientY-g.startY)>12)return;const [x,y]=mapTile(ev.clientX,ev.clientY);
 if(!s.done){
  const guest=onFloor().find(g=>{const [tx,ty]=g===s.npc?[g.x,g.y]:guestCoords(g);return x===tx&&y===ty});
  if(guest&&!(x===s.p.x&&y===s.p.y)){openPeople(guest===s.npc?4:guest.who);return}
 }
 const f=E.fixtures.find(f=>E.distanceTo(f,x,y)===0);if(f){
 if(Object.values(Q.counters).includes(f.id)){
  if(quests.active?.target===f.id&&!quests.active.done){headToStation();return}
  const orders=Q.open(quests,s).filter(j=>j.target===f.id);
  if(orders.length===1)chooseJob(orders[0].id);else openOrders(f.id);
  return;
 }
 if(!E.adjacent(s,f.id)){clickWalk(x,y,f);return;}interact(f.id);return;}if(Math.abs(x-s.p.x)+Math.abs(y-s.p.y)===1)move(x-s.p.x,y-s.p.y);else if(E.valid(s,x,y))clickWalk(x,y);});
inputSurface.addEventListener('pointercancel',()=>{gesture=null});inputSurface.addEventListener('lostpointercapture',()=>{gesture=null});

function describeObjective(o,f,route,nearby,touch){
 if(o.kind==='kitchen')return {headline:Q.recipe(Q.activeJob(quests)).name,hint:nearby?'Open the station to work on the order.':'Follow the dots to '+f.label+'.',button:nearby?o.label:'Walk to '+f.label,ready:true};
 if(o.kind==="wait")return {headline:o.label,hint:"The station will update automatically. You can check on your teammate.",button:null,ready:false};
 if(!nearby){
  const delta=route.length?route[0]:null;
  return {headline:o.label+' · '+f.label,hint:route.length?"Go to "+f.label+" ("+route.length+" tiles) · Follow the dots. "+(touch?"Swipe or tap destination.":"Use WASD or arrow keys."):"Find a clear path to the gold marker.",button:null,ready:false,next:delta};
 }
 const name=o.label;
 return {headline:name+(f&&o.kind==="act"&&!name.toLowerCase().includes(f.label.toLowerCase())?" · "+f.label:""),hint:o.kind==="collect"?"Pick up a tool to equip it. Switch hands with 1 or 2.":o.kind==="equip"?"Tap the highlighted hand slot, then tap the station to use it.":o.kind==="resolve"?"Tap to confirm this step is already done.":o.kind==="rest"?"Tap to recover energy.":"Tap the button below or the highlighted station to act.",button:o.kind==='equip'?null:name,ready:o.kind!=='equip'};
}
function questChecklist(a){
 if(!a||!Q.counters[a.type])return [];
 const j=Q.activeJob(quests);
 return Q.recipe(j).steps.map((step,i)=>({text:step.label,done:i<j.prep.index}));
}
function remainingPercent(j,t){return Math.max(0,Math.min(100,(j.due-t)/(j.due-j.created)*100));}
function timeLabel(j){const v=Math.ceil(j.due-s.t);const seconds=Math.abs(v);return (v<=0?'LATE +':'')+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}
function urgency(j){const rem=j.due-s.t;return rem<=0?'late':rem<=20?'urgent':rem<=45?'soon':'normal';}
function jobName(j){const f=E.fixtures.find(f=>f.id===j.target);return {table:'Clean '+f.label,spill:'Mop floor spill',bin:'Empty lobby bin',toilet:'Clean restroom',shelf:'Wipe service shelf'}[j.type];}
function sendKitchen(job,choice){return enqueue({op:'cook',job,choice},Q.activeJob(quests)?.prep?.index)}
function sendPick(job,field,choice){return enqueue({op:'pick',job,field,choice})}
const counter=$('counter');
let inStation=0,serverDelta=0,kitchenBusy=false,sceneFrame=0,kitchenKey='',counterError='';
function orderIcon(type){
 const art={
  pack:'<path fill="#f2bd6b" d="M5 9H35V37H5Z"/><path d="M5 17H35M15 8Q20 -2 25 8" fill="none"/><path stroke="#236452" stroke-width="4" fill="none" d="M12 25L18 31L28 21"/>',
  hot:'<path fill="none" d="M13 10Q8 6 13 3M20 10Q15 6 20 3M27 10Q22 6 27 3"/><path fill="#bd3928" d="M8 16H32L29 37H11Z"/><rect x="6" y="12" width="28" height="6" rx="2" fill="#693d28"/><circle fill="#ffce60" cx="20" cy="26" r="5"/>',
  cold:'<path fill="#a5d0d5" d="M8 13H33L29 37H12Z"/><path fill="#ac5634" d="M10 22H31L29 37H12Z"/><path fill="none" d="M21 14L25 5H33"/><rect x="6" y="11" width="29" height="5" rx="2" fill="#fff"/>',
  fries:'<path fill="#ffbe37" d="M10 26L4 6L10 5L14 16V2H20V14L24 4L29 5L27 16L32 6L37 9L31 27Z"/><path fill="#cb3924" d="M4 16Q20 25 36 16L32 37H8Z"/><circle cx="20" cy="28" r="4" fill="#ffda73"/>',
  burger:'<rect x="4" y="23" width="32" height="11" rx="5" fill="#eda440"/><rect x="3" y="18" width="34" height="9" rx="4" fill="#8c4824"/><path fill="#84ae3d" d="M2 15H38V21L31 19L24 22L19 19L10 21L2 20Z"/><path fill="#ffba45" d="M3 16Q4 4 20 4Q36 4 37 16Z"/>'};
 return '<svg viewBox="0 0 40 40" aria-hidden="true" stroke="#67311c" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+art[type]+'</svg>'
}
const board=$('orders');
let orderFocus='';
// The short detour stays on top of the original ticket. Only the completed
// moves cross the network, so a teammate can keep playing during the puzzle.
const storeDialog=$('storeroom'),stage=$('supplyStage');
let restocking=null;
const storeSVG=(w,h,body)=>'<svg aria-hidden="true" viewBox="0 0 '+w+' '+h+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
const storeText=(x,y,text,size=18,color='#44291f')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="middle" font-size="'+size+'">'+text+'</text>';
const storeBox=(x,y,w,h,fill,r=4,stroke='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2"/>';
const storeDot=(x,y,r,fill,line='#392b25')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+line+'" stroke-width="2.5"/>';
function storePlace(el,x,y,w,h){
 Object.assign(el.style,{left:x/6.4+'%',top:y/3.54+'%',width:w/6.4+'%',height:h/3.54+'%'});
}
function storeButton(name,art,onClick){
 const el=document.createElement('button');
 el.setAttribute('aria-label',name);el.innerHTML=art;el.onclick=onClick;
 stage.append(el);return el;
}
function storeBackdrop(){
 let art='<defs><pattern id="mesh" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#324549"/><path d="M0 32V0H32" fill="none" stroke="#405457" stroke-width="3"/></pattern></defs>';
 art+=storeBox(0,0,640,354,'url(#mesh)',0);
 for(const x of [8,616]){
  art+=storeBox(x,0,16,354,'#8ea3a0',0,'#273535');
  for(let y=13;y<354;y+=26)art+=storeBox(x+4,y,8,14,'#384445',3);
 }
 return art;
}
function syrupRack(r){
 const {col,ends}=r.plan,port=i=>120+i*200;
 const kinds=['Cola','Lemon','Orange'],target=r.item==='cola'?0:1;
 let art=storeBackdrop();
 for(let i=0;i<3;i++){
  const x=port(i),k=(i-col+target+3)%3;
  const ink=['#8c3026','#365c42','#a54817'][k];
  art+=storeBox(x-87,17,174,116,'#b7834a',6,'#412e22')+
    storeBox(x-87,12,174,112,'#d9a866',6,'#533622')+storeBox(x-85,13,170,10,'#f1c98b')+
    storeBox(x-13,13,26,110,'#bd8a49',1)+storeBox(x-78,28,156,49,i===col?'#ffcf53':'#fff1cd',5,ink)+
    storeDot(x-53,52,15,ink,ink)+storeText(x-53,59,['◆','●','▲'][k],19,'#fff4c9')+
    storeText(x+17,60,kinds[k],24,ink)+storeText(x-55,103,'BIB',14,'#815827');
  for(let n=0;n<12;n++)art+=storeBox(x+37+3*n,89,n%2?1:2,17,'#65462c',0);
 }
 art+=storeBox(4,124,632,17,'#8a9f9e',2,'#243436')+storeBox(6,124,628,5,'#dbdfcd',1);
 const pipes=[];
 for(let i=0;i<3;i++){
  const x=port(i),end=port(ends[i]);
  const d='M'+x+' 116 C'+x+' '+(172+i*49)+' '+end+' '+(169+i*46)+' '+end+' 291';
  pipes.push(d);
  for(const [width,color] of [[26,'#24312e'],[19,'#758f8e'],[12,'#a6bfbb'],[4,'#d5e4da']])
   art+='<path d="'+d+'" stroke="'+color+'" stroke-width="'+width+'" fill="none"/>';
  art+=storeDot(x,105,21,'#5c4434')+storeDot(x,105,15,i===col?'#ffd043':'#f3e2be')+
    storeDot(x,105,8,'#495852')+storeBox(x-10,105,20,38,'#afc4bb',5,'#33403d')+
    storeBox(x-16,117,32,14,i===col?'#ffbe2a':'#e2e8dc',3,'#3b3e34');
 }
 art+=storeBox(39,281,562,58,'#516262',12,'#1f2826')+storeBox(43,283,554,8,'#a3b5aa',4);
 art+='<path id="syrupTrace" class="trace" d="'+pipes[col]+'" stroke="#ffcf42" stroke-linecap="round" stroke-width="9" fill="none" opacity="0"/>';
 stage.innerHTML=storeSVG(640,354,art);
 r.plugs=[0,1,2].map(i=>{
  const letter='ABC'[i];
  const el=storeButton('Connect hose '+letter,storeSVG(100,88,storeBox(35,2,30,28,'#bac7be',4,'#253133')+storeDot(50,49,35,'#809595')+storeDot(50,49,29,'#fff0c1')+storeText(50,59,letter,31)),()=>{
   if(r.busy||r.done)return;
   if(i!==ends[col]){
    el.classList.add('nudge');setTimeout(()=>el.classList.remove('nudge'),300);
    $('supplyCue').textContent='A little fizz! Follow the moving bubbles.';
    traceSyrup(r);return;
   }
   traceSyrup(r);finishSupply(r,[i]);
  });
  storePlace(el,port(i)-50,256,100,88);return el;
 });
 $('supplyCue').textContent='Follow the yellow outlet to its hose. Tap A, B or C.';
}
function traceSyrup(r){
 $('syrupTrace').setAttribute('opacity','1');
 r.plugs[r.plan.ends[r.plan.col]].classList.add('lit');
}
function caseArt(label,goal=false,taken=false){
 const ink=goal?'#175647':'#6b4428',paper=goal?'#fff0b4':'#f7ddb0';
 let art=storeBox(4,6,126,77,'#9a6035',6,'#402e24')+storeBox(3,3,126,73,goal?'#f1b648':'#d9a56d',5,'#4b3324')+
  storeBox(6,5,120,9,'#f2c98f',2)+storeBox(55,4,22,71,'#c98a46',1)+
  storeBox(11,17,110,38,goal?'#185746':paper,4)+storeText(66,42,taken?'✓':label,label.length>7?17:20,goal?'#fff4cb':ink)+
  storeText(29,70,'↑↑',16,ink);
 for(let i=0;i<11;i++)art+=storeBox(84+i*3,59,i%3?1:3,11,ink,0);
 return storeSVG(132,86,art);
}
function storeRack(r){
 let art=storeBackdrop();
 for(const y of [23,299]){
  art+=storeBox(6,y,456,17,'#849b9b',2,'#223636')+storeBox(7,y,454,5,'#cdd8cc',2);
 }
 art+=storeBox(450,0,13,354,'#8ca19d',2,'#253632');
 for(let i=0;i<3;i++)art+=storeBox(53+i*139,312,88,28,'#ffca58')+storeText(97+i*139,333,'0'+(i+1),19);
 art+=storeBox(476,64,129,230,'#26373c',9,'#172627')+storeText(540,47,'CART',22,'#ffe0a5');
 for(const y of [83,185])art+=storeBox(483,y,116,78,'#3e5357',6,'#708989');
 for(const x of [493,586])art+=storeDot(x,314,14,'#233032')+storeDot(x,314,6,'#cbd1bf');
 art+=storeBox(469,280,142,22,'#d55330',6,'#4b2d1d')+storeBox(472,281,136,7,'#ffb755');
 stage.innerHTML=storeSVG(640,354,art);
 r.shelf=Q.shelfState(r.plan);r.nodes=[];r.moves=[];
 const items=['Cups','Straws','Salt','Lids','Bags','Towels','Tea','Sugar','Trays'];
 for(let lane=0;lane<3;lane++)for(let row=0;row<=r.shelf.heights[lane];row++){
  const goal=lane===r.plan.col&&!row;
  const label=goal?({fries:'Fries',sauce:'Sauce',liner:'Liners'})[r.item]:items[(lane*3+row+r.plan.round)%items.length];
  const node={lane,row,label,goal};
  node.el=storeButton(label,caseArt(label,goal),()=>moveCarton(r,node));
  r.nodes.push(node);
 }
 if(r.tidy)r.shelf=structuredClone(r.tidy.shelf);
 arrangeCases(r);
}
function arrangeCases(r){
 const {heights,cart,taken}=r.shelf;
 $('coverBoxes').hidden=!!r.tidy||!taken||r.shelf.done||r.busy;
 $('coverBoxes').textContent=multiplayer?'📦 Ask crew':'Return later';
 const h=heights[r.plan.col];
 const next=cart.findIndex(b=>b&&heights[b.lane]+1===b.row&&(taken||b.lane!==r.plan.col));
 for(const n of r.nodes){
  const {lane,row,el,label,goal}=n;
  const slot=cart.findIndex(b=>b?.lane===lane&&b.row===row);
  const held=slot>=0;
  const ready=goal&&!h&&!taken;
  const canReturn=held&&heights[lane]+1===row;
  const movable=!held&&!taken&&row>0&&heights[lane]===row&&cart.includes(null);
  n.action=canReturn?slot+3:ready?5:movable?lane:null;
  // Activate the destination immediately, animate only the carton artwork.
  const x=held?477:31+139*lane,y=held?81+slot*102:213-86*row;
  storePlace(el,x,y,held?127:132,86);
  if(n.pos&&(x!==n.pos.x||y!==n.pos.y)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const scale=stage.clientWidth/640;
   const from='translate('+((n.pos.x-x)*scale)+'px,'+((n.pos.y-y)*scale)+'px)';
   el.firstChild.animate([{transform:from},{transform:'none'}],{duration:235,easing:'ease-out'});
  }
  n.pos={x,y};
  el.style.zIndex=held?3:1;
  el.setAttribute('aria-label',(held?'Return ':goal?'Take ':row?'Move ':'Case ')+label);
  el.classList.toggle('lit',ready||!!r.help&&(next>=0?slot===next:lane===r.plan.col&&row===h));
  if(goal&&taken)el.innerHTML=caseArt(label,true,true);
 }
 $('supplyCue').textContent=taken?'Tap the cartons on the cart to put them back.':
  !h?'Found it! Tap the green label to take a pack.':
  next>=0?'Wrong stack. Tap the extra carton on the cart to put it back.':
  'Move '+(h===2?'both cartons':'the carton')+' above the green label to the cart. Tap the top one first.';
}
function moveCarton(r,node){
 if(r.busy||r.done||r.retry)return;
 const m=node.action;
 if(m==null){
  r.help=true;arrangeCases(r);
  node.el.classList.add('nudge');setTimeout(()=>node.el.classList.remove('nudge'),300);return;
 }
 Q.shelfMove(r.plan,r.shelf,m);
 // Only the necessary stack can be in the two cart slots when claiming a
 // two-deep pack. For a shallow stack, validate the final moves as well.
 if(m<3)r.moves.push(m);
 else if(m===5)r.moves.push(5);
 else if(!r.shelf.taken){
  // Returning a box before collecting is an undo. Rebuild in cart-slot order.
  if(!r.shelf.cart[0])r.shelf.cart.reverse();
  r.moves=r.shelf.cart.filter(Boolean).map(b=>b.lane);
 }else r.moves.push(m);
 arrangeCases(r);
 if(r.shelf.done)finishSupply(r,r.moves);
}
function openTidy(station=0,after=null){
 const m=s.mess;if(!m||restocking||s.done)return;
 stopKeys();++walkToken;leaveBoard();
 const r=restocking={item:m.item,plan:m.plan,tidy:m,station,after};
 storeDialog.removeAttribute('data-done');
 $('supplyZone').textContent='STOCKROOM  /  '+(m.owner===me?'YOUR CART':'CREW ASSIST');
 $('supplyName').textContent=m.owner===me?'Return your cartons':'Help '+m.name;
 $('supplyHelp').textContent='Hint';$('supplyHelp').disabled=false;
 storeRack(r);storeDialog.showModal();
}
$('coverBoxes').onclick=()=>{
 const r=restocking;if(!r?.shelf?.taken||r.busy||r.tidy)return;
 r.pass=true;finishSupply(r,r.moves);
};
function endSupply(){
 restocking=null;if(storeDialog.open)storeDialog.close();
}
function successSupply(r,crew=false){
 r.done=true;$('coverBoxes').hidden=true;
 storeDialog.setAttribute('data-done','');
 $('supplyZone').textContent=crew?'CREW REFILLED':'READY TO GO';
 $('supplyCue').textContent=(crew?'Your teammate topped up ':'Refilled ')+Q.goods[r.item].name.toLowerCase()+' · '+Q.stockState(s,r.item).count+' ready';
 $('supplyHelp').disabled=false;$('supplyHelp').textContent='Back';
 if(r.tidy||r.pass){
  $('supplyZone').textContent=r.tidy?'CART CLEAR':'RESTOCKED';
  $('supplyCue').textContent=r.pass?(multiplayer?'Crew request sent. Cartons left on the cart.':'Return these cartons before your next refill.'):
   crew?'Your teammate cleared the cart.':r.tidy.owner===me?'Everything is back on the shelf.':'Crew assist · +1 XP';
 }
 setTimeout(()=>{if(restocking===r)backFromSupply()},r.tidy?800:1350);
}
function backFromSupply(){
 const r=restocking;endSupply();
 if(r?.done&&r.after)openSupply(r.after,r.station);
}
async function finishSupply(r,moves){
 if(r.busy||r.done)return;
 r.busy=true;$('supplyHelp').disabled=true;
 $('supplyCue').textContent='Restocking…';
 $('coverBoxes').hidden=true;
 const cmd={op:r.tidy?'tidy':r.pass?'handoff':'restock',item:r.item,round:r.plan.round,moves:[...moves]};
 let ok;
 if(multiplayer)ok=await enqueue(cmd);
 else{
  ok=r.tidy?Q.tidy(quests,s,cmd.item,cmd.round,cmd.moves):Q.restock(quests,s,cmd.item,cmd.round,cmd.moves,r.pass);
  render();
 }
 if(restocking!==r)return;
 r.busy=false;
 const changed=r.tidy?!sameCart(r):Q.stockState(s,r.item).round!==r.plan.round;
 if(ok||changed)successSupply(r,!ok);
 else if(s.mess&&!r.tidy&&!Q.goods[r.item].pipe){endSupply();openTidy(r.station,r.item)}
 else{
  r.retry=moves;$('supplyHelp').disabled=false;$('supplyHelp').textContent='Retry';
  $('supplyCue').textContent='Refill pending. Retry to keep your moves.';
 }
}
function sameCart(r){return s.mess?.item===r.item&&s.mess.plan.round===r.plan.round}
function checkSupply(){
 const r=restocking;if(!r)return;
 if(s.done||r.station&&r.station!==inStation||!r.station&&!E.adjacent(s,'stock')){endSupply();return}
 if(!r.busy&&!r.done){
  if(r.tidy?!sameCart(r):Q.stockState(s,r.item).round!==r.plan.round)successSupply(r,true);
  else if(!r.tidy&&!Q.goods[r.item].pipe&&s.mess){endSupply();openTidy(r.station,r.item)}
 }
}
function openSupply(item,station=0){
 if(s.done||restocking||!Object.hasOwn(Q.goods,item)||!Q.stockState(s,item).low)return;
 if(!station&&!E.adjacent(s,'stock'))return;
 if(item==='liner'&&E.freeHands(s)<2)return;
 stopKeys();++walkToken;
 if(s.mess&&!Q.goods[item].pipe){openTidy(station,item);return}
 $('coverBoxes').hidden=true;
 const r=restocking={item,station,plan:Q.layout(s,item)};
 const g=Q.goods[item];
 storeDialog.removeAttribute('data-done');
 $('supplyZone').textContent=(g.pipe?'SYRUP RACK':'STOCKROOM')+'  /  '+(Q.stockState(s,item).count?'LOW STOCK':'EMPTY');
 $('supplyName').textContent=g.pipe?g.name+' syrup':'Find '+g.name.toLowerCase();
 $('supplyHelp').textContent=g.pipe?'Trace':'Hint';$('supplyHelp').disabled=false;
 if(g.pipe)syrupRack(r);else storeRack(r);
 storeDialog.showModal();
}
$('supplyHelp').onclick=()=>{
 const r=restocking;if(!r)return;
 if(r.done){backFromSupply();return}
 if(r.retry){finishSupply(r,r.retry);return}
 if(r.shelf){r.help=true;arrangeCases(r)}
 else{
  traceSyrup(r);
  $('supplyCue').textContent='Connect hose '+('ABC'[r.plan.ends[r.plan.col]])+' to the yellow outlet.';
 }
};
$('supplyBack').onclick=backFromSupply;
storeDialog.addEventListener('cancel',ev=>{ev.preventDefault();endSupply()});
$('restockBtn').onclick=()=>{
 const j=Q.activeJob(quests),item=Q.supplyFor(j);
 if(item&&!kitchenBusy&&j.prep.start==null)openSupply(item,j.id);
};
function rackStock(){
 if(!E.adjacent(s,'stock'))return '';
 return Object.keys(Q.goods).filter(item=>Q.stockState(s,item).low).map(item=>{
  const n=Q.stockState(s,item).count;
  if(item==='liner'&&E.freeHands(s)<2)return '<button class="rackRefill" disabled>Free both hands to restock liners</button>';
  return '<button class="rackRefill '+(n?'':'empty')+'" data-resupply="'+item+'">'+Q.goods[item].name+' · '+(n?'1 left':'Empty')+' · Refill</button>';
 }).join('');
}
document.addEventListener('click',ev=>{
 const item=ev.target.closest('[data-resupply]')?.dataset.resupply;
 if(item)openSupply(item);
});

function openOrders(station=''){
 if(s.done)return;
 ++walkToken;stopKeys();leaveBoard();exitKitchen();
 orderFocus=station;
 board.dataset.last="";renderOrders();
 if(!board.open)board.showModal();
}
$('ordersBtn').onclick=()=>openOrders();
$('closeOrders').onclick=()=>board.close();
$('counterOrders').onclick=()=>openOrders();
$('orderCards').onclick=e=>{
 const b=e.target.closest('button[data-ticket]');
 if(!b||b.disabled)return;
 board.close();chooseJob(Number(b.dataset.ticket));
};
function renderOrders(){
 if(s.done&&board.open)board.close();
 const meals=Q.meals(quests),ready=meals.filter(m=>m.parts.every(t=>t.state!=='waiting')).length;
 $('ordersBtn').textContent=ready?'Orders · '+ready+' ready':'Orders · '+meals.length;
 $('ordersBtn').disabled=s.done;
 $('ordersBtn').classList.toggle('ready',!!ready);
 if(!board.open&&board.dataset.last)return;
 $('servedCount').textContent=(quests.served||0)+' served'+(quests.waiting?.length?' · '+quests.waiting.length+' queued':'');
 function status(j){
  if(Q.reserved(j,me))return 'Crew';
  if(j.id===quests.active?.jobId)return 'Yours';
  if(j.queuedBy===me)return 'Pinned';
  return j.prep?'Resume':'Start';
 }
 const html=meals.map(m=>{
  const food=m.parts.filter(t=>!t.extra),filled=food.filter(t=>t.state!=='waiting').length;
  const rows=food.map(t=>{
   const j=quests.jobs.find(j=>j.id===t.job&&!j.closed);
   const label=t.state==='packed'?'Packed':t.state==='ready'?'On shelf':j?status(j):'Waiting';
   return '<button class="dish '+t.state+(j&&orderFocus===j.target?' focus':'')+'" '+
    (j?'data-ticket="'+j.id+'" ':'')+(!j||Q.reserved(j,me)?'disabled':'')+'>'+
    orderIcon(t.type)+'<span>'+t.name+'</span><small>'+label+'</small></button>';
  }).join('');
  const extras=m.parts.filter(t=>t.extra).map(t=>(t.state==='packed'?'✓ ':'')+t.name).join(' + ');
  return '<section class="meal'+(filled===3?' full':'')+'"><div class="mealTop"><strong>'+(m.live?'LIVE · ':'')+'#'+m.orderId+'</strong><span>'+
   (filled===3?'Ready to pack':filled+' / 3 made')+'</span></div>'+rows+
   '<div class="addOns">'+extras+'</div><button class="packBtn'+(orderFocus==='assembly'?' focus':'')+
   '" data-ticket="'+m.id+'" '+(Q.reserved(m,me)?'disabled':'')+'>'+
   (Q.reserved(m,me)?'Crew packing':m.parts.every(t=>t.state==='packed')?'Hand over':m.prep?'Resume packing':'Pack')+' #'+m.orderId+'</button></section>';
 }).join('');
 if(html!==board.dataset.last&&!pointerBusy){$('orderCards').innerHTML=html;board.dataset.last=html}
}
function kitchenBoard(jobs,line){
 renderOrders();
 const panel=$('kitchenJobs');
 const html=Object.keys(Q.counters).map(type=>{
  const options=jobs.filter(j=>j.type===type);
  const j=options.find(j=>j.id===quests.active?.jobId)||options.find(j=>!Q.reserved(j,me)&&
   (type!=='pack'||j.parts.every(t=>t.state!=='waiting')))||options.find(j=>!Q.reserved(j,me))||options[0];if(!j)return '';
  const taken=Q.reserved(j,me),position=line.indexOf(j)+1;
  const status=jobStatus(j,position,quests.active?.jobId===j.id);
  return '<button data-job="'+j.id+'" '+(taken?'disabled':'')+(position?' data-waiting':'')+'>'+orderIcon(type)+'<span>#'+j.orderId+' '+Q.stationNames[type]+'<small>'+(status||((j.prep?'Resume · ':'')+Q.recipe(j).name))+'</small></span></button>'
 }).join('');
 if(panel.dataset.last!==html){panel.innerHTML=html;panel.dataset.last=html}
}
function headToStation(){
 const job=Q.activeJob(quests);
 if(!job?.prep||job.closed||s.done)return;
 const f=E.fixtures.find(t=>t.id===job.target);
 if(E.adjacent(s,f.id))enterStation();
 else clickWalk(f.x,f.y,f);
}
function enterStation(){
 const j=Q.activeJob(quests);
 if(!j?.prep||s.done||j.closed||!E.adjacent(s,j.target))return;
 ++walkToken;gesture=null;inStation=j.id;kitchenKey='';counterError='';
 $('jobBoard').open=false;document.documentElement.dataset.inspect='closed';
 counter.showModal();updateStation();cancelAnimationFrame(sceneFrame);animateKitchen();
}
function exitKitchen(){
 cancelAnimationFrame(sceneFrame);inStation=0;
 if(counter.open)counter.close();
}
$('exitCounter').onclick=exitKitchen;
counter.addEventListener('cancel',e=>{e.preventDefault();exitKitchen()});
function stationCheck(){
 if(!counter.open)return;
 const j=Q.activeJob(quests);
 if(s.done||j?.id!==inStation||!E.adjacent(s,j.target)){exitKitchen();return}
 updateStation();
}
function counterSpot(ev){
 const j=Q.activeJob(quests);
 if(!counter.open||j?.id!==inStation||j.closed)return null;
 const steps=Q.recipe(j).steps,step=steps[j.prep.index],pct=j.prep.start==null?0:(Date.now()+serverDelta-j.prep.start)/step.ms;
 const a=counterTarget(j,step,pct);
 const b=$('food').getBoundingClientRect(),k=Math.min(b.width/540,b.height/378);
 const x=(ev.clientX-b.left-b.width/2)/k+270,y=(ev.clientY-b.top-b.height/2)/k+189;
 if(j.type==='pack'&&j.prep.index<j.parts.length&&y>=78&&y<=179){
  const i=Math.floor((x-20)/100);return j.parts[i]?.state==='ready'?i:null;
 }
 const pick=pickAt(j,steps,x,y);if(pick)return pick;
 if(!a)return null;
 // Pad small dispensers for touch and include the label itself.
 const dx=Math.abs(x-a.x-a.w/2),dy=Math.abs(y-a.y-a.h/2);
 const tagX=Math.max(43,Math.min(497,a.x+a.w/2)),tagY=a.below?a.y+a.h+19:a.y-19;
 if(dx<=Math.max(a.w/2+3,21/k)&&dy<=Math.max(a.h/2+3,21/k)||
    Math.abs(x-tagX)<=a.tag.length*4.5+11&&Math.abs(y-tagY)<16)
   return step.label==='Hand over order'?6:step.choices.indexOf(step.label);
 return null;
}
$('food').addEventListener('pointermove',e=>$('food').classList.toggle('aim',counterSpot(e)!=null));
$('food').addEventListener('click',e=>{const i=counterSpot(e);if(i?.field)pickInput(i.field,i.choice);else if(i!=null)counterInput(i)});
function kitchenHint(j,step,running){
 if(j.type==='pack'&&step.label!=='Hand over order')return 'Pull ready items in any order. The shelf updates as your crew cooks.';
 if(step.label==='Sear second side')return 'Side two is cooking. Lift in the striped zone.';
 const hazard=Q.hazards[j.type];
 if(step.ms){
  const risk=hazard?' Full overrun costs '+hazard.cost+' energy.':'';
  return (running?'Tap '+step.stop.toLowerCase()+' in the striped zone.':'Stop in the striped zone.')+risk;
 }
 switch(step.label){
  case 'Take lid':return 'Tap the glowing lid stack on the right.';
  case 'Fit lid':return 'Tap the top of the cup to press the lid on.';
  case 'Add straw':return 'Take a straw from the holder on the right.';
  case 'Paper cup':case 'Cold cup':return 'Tap the glowing cup stack on the left.';
  case 'Add milk':return 'Tap the milk carton to top up the cup.';
  case 'Place on shelf':return 'Send this item to the shelf for #'+j.orderId+'.';
  case 'Fill box':return 'Tap the fries to fill your selected box.';
  case 'Hand over order':return 'Tap the tray to hand over the complete order.';
 }
 return step.choices.length>1?'Match the highlighted item to the ticket.':'Tap the glowing item or use the button.';
}

async function pickInput(field,choice){
 // Enqueue independent picks even while another tap is in flight.
 const job=inStation;if(!job)return;
 counterError='';
 const ok=await sendPick(job,field,choice);
 if(job===inStation)counterError=ok?'':'Selection unavailable. Check the current step.';
 stationCheck();
}
function updatePicks(j,steps,step){
 const panel=$('picks'),values=Q.selections(j,steps),enabled=Q.editable(j,steps);
 panel.hidden=!enabled;
 if(!enabled)return '';
 // Preserve button nodes across ticks and multiplayer acknowledgements.
 if(panel.dataset.job!==String(j.id)||panel.dataset.type!==j.type){
  panel.dataset.job=j.id;panel.dataset.type=j.type;panel.replaceChildren();
  for(const t of steps.filter(t=>t.field).reverse()){
   const group=document.createElement('div');
   group.setAttribute('role','group');group.setAttribute('aria-label',({size:'Box size',ice:'Ice',drink:'Drink'})[t.field]);
   t.choices.forEach((label,i)=>{
    const b=document.createElement('button');
    b.textContent=label;b.setAttribute('aria-label',label);b.dataset.field=t.field;
    b.onclick=()=>pickInput(t.field,i);group.append(b);
   });
   panel.append(group);
  }
 }
 for(const b of panel.querySelectorAll('button')){
  const t=steps.find(t=>t.field===b.dataset.field);
  const selected=values[t.field]===b.textContent;
  b.setAttribute('aria-pressed',String(selected));
  b.classList.toggle('mismatch',selected&&t.label!==b.textContent);
  b.classList.toggle('suggest',t===step&&t.label===b.textContent);
 }
 const wrong=steps.find(t=>t.field&&values[t.field]&&t.label!==values[t.field]);
 const optionName=value=>value==='Add ice'?'With ice':value;
 return wrong?optionName(values[wrong.field])+' selected. Change to '+optionName(wrong.label).toLowerCase()+' for #'+j.orderId+'.':'';
}
function updateStation(){
 const j=Q.activeJob(quests);if(!counter.open||j?.id!==inStation)return;
 const p=j.prep,order=Q.recipe(j),step=order.steps[p.index],running=p.start!=null;
 const stockItem=Q.supplyFor(j),stock=stockItem&&Q.stockState(s,stockItem);
 const blocked=stock?.count===0&&Q.needsStock(j,step)&&!running;
 const key=[j.id,p.index,p.start,p.note,stock?.count,p.picks?.size,p.picks?.drink,p.picks?.ice,j.closed,counterError,j.parts?.map(t=>t.state).join()].join('/');
 $('orderTime').textContent=j.closed?'+'+j.points+' pts':timeLabel(j);
 const energy=Math.round(s.p.energy);
 $('energyChip').style.setProperty('--value',energy+'%');
 $('stationEnergy').textContent='⚡ '+energy+'%';
 $('energyChip').setAttribute('aria-label','Energy '+energy+' percent');
 $('energyChip').classList.toggle('hurt',!!p.failed&&!!Q.hazards[j.type]);
 if(kitchenKey===key)return;
 kitchenKey=key;
 $('stationName').textContent=Q.stationNames[j.type];
 const refill=$('restockBtn');
 refill.hidden=!stock?.low||running||!!blocked;
 if(!refill.hidden){
  refill.classList.toggle('empty',!stock.count);
  refill.textContent=Q.goods[stockItem].name+(Q.goods[stockItem].pipe?' syrup':'')+' · '+(stock.count?'1 left':'Empty')+' · Refill';
 }
 const mismatch=updatePicks(j,order.steps,step);
 const packing=j.type==='pack',pulling=packing&&p.index<j.parts.length;
 $('ticketID').textContent='Order #'+j.orderId+'   /   '+(j.closed?(packing?'Served':'On shelf'):'Step '+(p.index+1)+' of '+order.steps.length);
 $('orderName').textContent=order.name;
 $('ingredients').textContent=packing?j.parts.map(t=>t.name).join(' • '):j.type==='burger'?order.steps.slice(2,-1).map(t=>t.label).join(' · '):
  j.type==='fries'?'Drain · Salt · '+order.size+' box · Shelf':j.type==='hot'?'Cup · Brew · '+(order.name.includes('milk')?'Milk · ':'')+'Lid · Shelf':'Cup · '+order.steps[1].label+' · Pour · Lid · Straw';
 $('stamps').innerHTML=order.steps.map((_,i)=>'<i class="'+(i<p.index?'filled':i===p.index?'here':'')+'"></i>').join('');
 $('instruction').textContent=j.closed?(packing?'Order served!':'On shelf · #'+j.orderId):p.failed?'Reset the station':running?(p.index===1&&j.type==='burger'?'Searing side two':'Watch the marker'):
  pulling?(step.label==='Waiting for food'?'Waiting for food':'Pull from shelf'):
  step.field?({size:'Choose a box',ice:'Choose ice or no ice',drink:'Choose a drink'})[step.field]:
  j.type==='burger'&&step.choices.length>1?'Add '+step.label.toLowerCase():step.label;
 $('counterHint').classList.toggle('warn',!!p.note||!!counterError||!!mismatch&&!running);
 $('counterHint').textContent=counterError||p.note||(!running&&mismatch)||(step?.field?'Match the ticket. You can change your selection.':j.closed?(packing?'Meal handed over.':'Ready for Assembly.')+' +'+j.points+' pts':kitchenHint(j,step,running));
 $('band').hidden=!!blocked||!step?.ms;
 $('choices').classList.toggle('packing',pulling);
 if(blocked){
  $('instruction').textContent=Q.goods[stockItem].name+(Q.goods[stockItem].pipe?' syrup':'')+' empty';
  $('counterHint').textContent='Refill here or ask your crew to help at Supplies.';
 }
 $('choices').hidden=!!step?.field;
 if(step?.field){$('choices').replaceChildren();return}
 const opts=blocked?[Q.goods[stockItem].pipe?'Connect syrup':'Open stockroom']:j.closed?['Order board']:running?[p.failed?'Reset timer':step.stop]:step.choices;
 $('choices').replaceChildren(...opts.map((label,i)=>{
  const b=document.createElement('button');b.textContent=label;b.className=running?'stop':'';
  if(pulling){
   const part=j.parts[i];b.disabled=part.state!=='ready';
   b.textContent=(part.state==='packed'?'✓ ':part.state==='waiting'?'Waiting · ':part.extra?'Add ':'Pull ')+part.name;
   b.classList.toggle('packed',part.state==='packed');
  }
  b.classList.toggle('nextGlow',!b.disabled&&(pulling||opts.length===1||step.label===label));
  b.onclick=()=>{if(j.closed){openOrders();return}counterInput(step.label==='Hand over order'?6:i)};return b;
 }));
}
async function counterInput(i){
 if(kitchenBusy||!inStation)return;
 const j=Q.activeJob(quests);
 if(!j||j.id!==inStation||storeDialog.open)return;
 const supply=Q.needsStock(j,Q.recipe(j).steps[j.prep.index]);
 if(supply&&j.prep.start==null&&!Q.stockState(s,supply).count){openSupply(supply,j.id);return}
 const job=inStation;kitchenBusy=true;counterError='';
 try{
  const ok=await sendKitchen(job,i);
  if(!ok&&job===inStation)counterError='Could not apply that step. Try again.';
 }finally{kitchenBusy=false;stationCheck()}
}
function animateKitchen(){
 if(!counter.open)return;
 const j=Q.activeJob(quests);
 if(!j||j.id!==inStation){exitKitchen();return}
 const step=Q.recipe(j).steps[j.prep.index],now=Date.now()+serverDelta;

 const pct=j.prep.start!=null?Math.min(1,Math.max(0,(now-j.prep.start)/step.ms)):0;
 if(step?.ms){
  $('band').querySelector('b').style.left=pct*100+'%';
  if(pct===1){
   $('instruction').textContent=j.prep.failed?(Q.hazards[j.type]?'Kitchen injury':'Overflow'):'Past the mark';
   $('choices').firstChild.textContent='Reset timer';
  }else if(pct>=.6&&pct<=.88)$('instruction').textContent=step.stop+' now!';
  else if(pct>.88)$('instruction').textContent='Too late! Stop now';
 }
 drawCounter(j,pct,now);
 highlightCounter($('food').getContext('2d'),j,pct,now);
 sceneFrame=requestAnimationFrame(animateKitchen);
}
let stacking=false;
function shortJob(j){
 if(j.orderId)return '#'+j.orderId+' '+Q.stationNames[j.type];
 return j.type==='table'?'Table '+j.target.slice(1):
  Q.stationNames[j.type]||({spill:'Spill',shelf:'Shelf',bin:'Bin',toilet:'Restroom'})[j.type];
}
function renderStack(){
 const active=Q.activeJob(quests),working=active&&!active.closed;
 const line=Q.line(quests,me),n=Q.availableTables(quests,s).length;
 const tables=$('allTables'),toggle=$('stackMode');
 tables.hidden=!n||(!working&&n<2);
 tables.textContent=(working?'Add ':'Clean ')+n+(n===1?' table':' tables');
 toggle.textContent=stacking?(working?'Done':'Cancel'):'Stack jobs';
 toggle.setAttribute('aria-pressed',String(stacking));
 const hint=$('stackHint');
 hint.hidden=!stacking;
 hint.textContent=working?'Pin jobs in any order. Tap × to remove.':'Pin a job for directions, then add more.';
 const strip=$('stackOrder');
 const html=working?'<span class="currentWork">Now · '+shortJob(active)+'</span>'+line.map((j,i)=>
  '<button data-remove="'+j.id+'" aria-label="Remove '+shortJob(j)+' from queue">'+(i+1)+'. '+shortJob(j)+'<b aria-hidden="true">×</b></button>').join(''):'';
 if(strip.innerHTML!==html)strip.innerHTML=html;
 return line;
}
function showNext(){
 const label=$('objectiveTag'),line=Q.line(quests,me);
 label.toggleAttribute('data-next',!!line.length&&!s.done);
 if(line.length&&!s.done&&!near()&&!guideId)label.textContent='Also · '+shortJob(line[0])+(line.length>1?' +'+(line.length-1):'');
}
function jobStatus(j,position,selected){
 if(Q.reserved(j,me))return j.queuedBy!=null?'Queued by teammate':'Teammate working';
 if(selected)return 'In progress';
 if(position>0)return stacking?'Queued · '+position:'Pinned · Tap to focus';
 if(stacking)return !quests.active||quests.active.done?'Start here':'+ Add to queue';
 return '';
}
async function changeStack(op,job){
 if(s.done)return;
 guideId=null;let ok;
 if(multiplayer)ok=await enqueue(job==null?{op}:{op,job});
 else{
  ok=op==='tables'?Q.stackTables(quests,s):op==='queue'?Q.addJob(quests,s,job):Q.unqueue(quests,job);
  render();
 }
 if(ok&&op==='tables'&&!stacking)leaveBoard();
}
function boardPick(id){
 const j=quests.jobs.find(j=>j.id===id&&!j.closed);
 if(!j||Q.reserved(j,me))return;
 if(stacking&&j.queuedBy===me){changeStack('unqueue',id);return}
 if(!stacking){chooseJob(id);return}
 if(quests.active?.jobId!==id)changeStack('queue',id);
}
$('stackMode').onclick=()=>{
 if(stacking){
  stacking=false;
  if(quests.active&&!quests.active.done){leaveBoard();headToStation()}
 }else stacking=true;
 renderJobs();
};
$('allTables').onclick=()=>changeStack('tables');
$('stackOrder').onclick=e=>{
 const button=e.target.closest('[data-remove]');
 if(button)changeStack('unqueue',Number(button.dataset.remove));
};
$('jobBoard').addEventListener('toggle',()=>{
 if(!$('jobBoard').open&&stacking){stacking=false;renderJobs()}
});
function renderJobs(){
 const all=Q.open(quests,s),line=renderStack();kitchenBoard(all,line);
 const jobs=all.filter(j=>!Q.counters[j.type]),late=jobs.filter(j=>j.due<=s.t).length;
 $('mobileJobs').textContent='! '+jobs.length+' jobs'+(late?' · '+late+' late':'');$('mobileJobs').style.color=late?'#a23328':'';
 $('jobSummary').textContent='! '+jobs.length+' FLOOR JOBS'+(late?' · '+late+' OVERDUE':'')+(jobs.length?' · '+timeLabel(jobs[0])+' earliest':'');
 $('jobSummary').dataset.urgency=late?'late':jobs.some(j=>urgency(j)==='urgent')?'urgent':'normal';
 const html=jobs.map(j=>{
  const selected=quests.active?.jobId===j.id&&!quests.active.done,position=line.indexOf(j)+1;
  const status=jobStatus(j,position,selected)||(j.quest?'Resume job':j.type==='spill'?'Safety hazard · tap for route':'Tap for route');
  return '<button class="jobRow" '+(Q.reserved(j,me)?'disabled ':'')+(position?'data-waiting ':'')+'data-job="'+j.id+'" data-urgency="'+urgency(j)+'" aria-pressed="'+!!(selected||position)+'"><span class="jobName">'+(selected?'▶ ':j.type==='spill'?'! ':'')+jobName(j)+'</span><span class="jobTime">'+timeLabel(j)+'</span><span class="jobMeta">'+status+'</span><span class="jobTrack"><i style="width:'+remainingPercent(j,s.t)+'%"></i></span></button>';
 }).join('')||'<p class="caption">No outstanding jobs.</p>';
 const el=$('jobList');if(!pointerBusy&&el.innerHTML!==html){const top=el.scrollTop;el.innerHTML=html;el.scrollTop=top;}
}
function showJobs(){if(s.done)return;document.documentElement.dataset.menu='closed';$('mobileMenu').setAttribute('aria-expanded','false');$('jobBoard').open=true;}
function chooseJob(id){guideId=null;walkToken++;enqueue({op:'claim',job:id}).then(ok=>{if(ok&&quests.active?.jobId===id)headToStation()})}
function renderQuest(){
 const a=quests.active,o=Q.objective(quests,s),b=$('questAction');
 $('dismissHint').hidden=true;
 const target=a&&E.fixtures.find(f=>f.id===a.target);
 $('questCounter').textContent='ASSIGNMENT · '+quests.completed+' completed';
 $('questTitle').textContent=a?(a.type==='table'?'Clean '+target.label:Q.templates[a.type].title):'All clear for now';
 $('questHistory').textContent=quests.history.length?'Last completed: '+Q.templates[quests.history.at(-1).type].title:'Shift '+s.shiftNumber+' of '+Math.ceil(s.day/E.SHIFT_LENGTH);
 const list=questChecklist(a,o);let current=false;
 $('questChecklist').replaceChildren(...list.map((item,i)=>{const li=document.createElement('li'),mark=document.createElement('span'),name=document.createElement('span');const state=item.done?'done':!current?'current':'pending';if(state==='current')current=true;li.dataset.state=state;mark.textContent=item.done?'✓':state==='current'?'→':String(i+1)+'.';name.textContent=item.text;li.append(mark,name);return li;}));
 $('inlineQuest').hidden=!list.length||s.done;$('inlineChecklist').replaceChildren(...[...$('questChecklist').children].map(li=>li.cloneNode(true)));
 const count=list.filter(x=>x.done).length;
 $('objectiveProgress').textContent=list.length?count+' / '+list.length+' steps':'';const job=Q.activeJob(quests),running=!!job&&!a.done,remaining=running?remainingPercent(job,s.t):0;const track=$('deadlineTrack');track.hidden=!running;track.dataset.urgency=running?urgency(job):'normal';track.setAttribute('aria-valuenow',String(Math.round(remaining)));$('deadlineFill').style.width=remaining+'%';$('objectiveDeadline').textContent=running?timeLabel(job):'';$('objectiveDeadline').dataset.urgency=job?urgency(job):'normal';
 if(s.done){track.hidden=true;$('objectiveTag').textContent=s.t>=s.day?'DAY COMPLETE':'SHIFT COMPLETE';$('objectiveDeadline').textContent='';$('objectiveProgress').textContent='';$('objectiveHeadline').textContent=s.t>=s.day?'Restaurant day complete':'Employee shift complete';$('objectiveHint').textContent=s.t>=s.day?'Your team scored '+s.score+' points. Start a new room to play again.':'Clock in for the next shift. Restaurant, tools and jobs are preserved.';b.hidden=false;b.disabled=false;b.textContent=s.t>=s.day?'Return to crew':'Clock in · next shift';return;}
 const hintTool=toolHint();
 const local=near(),touch=document.documentElement.dataset.input==='touch';
 const hand=s.p.equipped==='none'?'Empty hands':E.itemNames[s.p.equipped];
 if(hintTool&&hintTool.kind!=='wait'){
  const h=hintTool,station=E.fixtures.find(f=>f.id===h.station);
  const here=station&&E.adjacent(s,h.station);
  $('objectiveTag').textContent='TOOL HINT';$('dismissHint').hidden=false;
  $('objectiveHeadline').textContent=h.label;
  $('objectiveHint').textContent=h.kind==='equip'?'Select the glowing hand.':station?(here?'At ':'Follow the dots to ')+station.label:'';
  $('questLocation').textContent=h.label;
  b.disabled=false;b.hidden=false;
  b.textContent=h.kind==='equip'?'Equip '+E.itemNames[h.item]:here?(station.kind==='rack'?'Open tools':actionLabel(station)):station?'Walk to '+station.label:'Rest';
  return;
 }
 if(local||!running){
  const rack=local?.kind==='rack';
  $('objectiveTag').textContent=running?'Pinned · '+shortJob(job):'FREE PLAY';
  $('objectiveHeadline').textContent=local?local.label:s.p.dirty?'Hands need washing':hand;
  $('objectiveHint').textContent=rack?'Choose a tool to equip it. Jobs are optional.':
   local?(s.p.dirty?'Hands need washing · ':'')+hand+(touch?' · Tap to use':' · E to interact'):
   !quests.started?(touch?'Tap the floor to walk. Tap a station to work.':'WASD or arrows to walk · E to interact'):
   s.p.inv.trayDirty?'Carrying a dirty tray':s.p.inv.trayEmpty?'Carrying an empty tray':
   'Work in any order. Pin a job for directions.';
  $('questLocation').textContent=local?.label||hand;
  b.hidden=false;b.disabled=local?.kind==='table'&&(!s.tables[local.id]||s.tray.source===local.id);
  b.textContent=local?actionLabel(local):'View jobs';
  return;
 }
 $('objectiveTag').textContent='Pinned · '+shortJob(job);
 const f=E.fixtures.find(f=>f.id===o.station),nearby=!f||E.adjacent(s,f.id),route=Q.route(s,E,o.station);
 const d=describeObjective(o,f,route,nearby,document.documentElement.dataset.input==='touch');
 $('objectiveHeadline').textContent=d.headline;
 let hint=d.hint;
 if(d.next){const dx=d.next[0]-s.p.x,dy=d.next[1]-s.p.y;hint+=' Next: '+(dx>0?'→ right':dx<0?'← left':dy>0?'↓ down':'↑ up')+'.';}
 $('objectiveHint').textContent=hint;
 $('questLocation').textContent='Current action: '+o.label+(f?' at '+f.label:'');
 b.hidden=!d.ready;b.disabled=!d.ready;b.textContent=d.button||'';
}
function activateObjective(){
 const h=toolHint();
 const n=h||Q.objective(quests,s);
 if(n?.kind==='refill'&&n.item==='liner'&&E.adjacent(s,'stock')){openSupply('liner');return}
 if(h?.kind==='equip'){selectItem(h.item,s.p.hands.indexOf(h.item));return}
 if(h?.station&&E.adjacent(s,h.station)){interact(h.station);return}
 if(h?.station&&h.kind!=='wait'){
  const target=E.fixtures.find(f=>f.id===h.station);
  clickWalk(target.x,target.y,target);return;
 }
 if(h?.kind==='rest'){$('mobileRest').click();return}
 if(!s.done&&near()){interact();return}
 if(!s.done&&Q.objective(quests,s)?.kind==='kitchen'){headToStation();return}

 if(s.done){openCard();return}
 const o=Q.objective(quests,s);
 if(!o){showJobs();return}
 enqueue({op:'use',job:quests.active.jobId,kind:o.kind,station:o.station||'',item:o.item||''})
}
$('questAction').onclick=activateObjective;
$('dismissHint').onclick=()=>{guideId=null;++walkToken;feedback={kind:'info',text:''};render()};
const itemOrder=['none','blue','green','red','mop','liner','bag'];
const shortNames={none:'Hands',blue:'Blue cloth',green:'Green cloth',red:'Red cloth',mop:'Mop',liner:'Liner',bag:'Rubbish',trayDirty:'Dirty tray',trayEmpty:'Empty tray'};
function itemArt(k){
 const cloth={blue:'#4b91cf',green:'#53a56b',red:'#d35b4c'}[k];
 let p=k==='trayDirty'||k==='trayEmpty'?'<rect x="2" y="7" width="26" height="17" rx="2" fill="#a77b51" stroke="#533822" stroke-width="2"/>'+ (k==='trayDirty'?'<rect x="6" y="10" width="11" height="9" fill="#eaddbb"/><rect x="20" y="9" width="5" height="11" fill="#c74e40"/>':''):cloth?'<path d="M4 7h21v14H4z" fill="'+cloth+'" stroke="#343a39" stroke-width="2"/><path d="M7 10h15M7 13h10M4 20l6-5h15" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>':({none:'<path d="M8 12V6h3v9h2V4h3v11h2V7h3v9h2v-4h3v9l-5 6H12l-7-9v-6z" fill="#d6a078" stroke="#4c392d" stroke-width="1.5"/>',mop:'<path d="M23 3L13 22" stroke="#9e723e" stroke-width="4"/><path d="M6 20h12l4 7H3z" fill="#e3ded0" stroke="#67635a" stroke-width="1.5"/><path d="M9 22l-2 5m6-5v5m4-5 2 5" stroke="#969187"/>',liner:'<rect x="4" y="8" width="22" height="14" rx="5" fill="#b4b8b3" stroke="#343a39" stroke-width="2"/><ellipse cx="8" cy="15" rx="4" ry="7" fill="#eee" stroke="#666"/><ellipse cx="8" cy="15" rx="2" ry="3" fill="#555"/>',bag:'<path d="M11 6h8l-3 5c6 2 10 9 9 13-4 4-16 4-20 0-1-5 3-11 9-13z" fill="#48504e" stroke="#242b2a" stroke-width="2"/><path d="M10 13h10M10 16l-2 6" stroke="#777f7c" stroke-width="2"/>'}[k]||'');
 return '<svg viewBox="0 0 30 30" aria-hidden="true">'+p+'</svg>';
}
function inventorySlot(k,count,collect,highlight){
 const active=!collect&&s.p.equipped===k,disabled=(k!=='none'&&!count)||s.done;
 return '<button class="itemSlot'+(active?' active':'')+(highlight?' questTool':'')+'" '+(collect?'data-collect':'data-equip')+'="'+k+'" '+(disabled?'disabled':'')+' aria-label="'+(collect?'Collect ':'Equip ')+E.itemNames[k]+(k==='none'?'':' · '+count)+'" '+(!collect?'aria-pressed="'+active+'"':'')+'>'+(!collect?'<span class="hotkey">'+(itemOrder.indexOf(k)+1)+'</span>':'')+(k==='none'?'':'<span class="qty">'+count+'</span>')+itemArt(k)+'<span class="itemName">'+shortNames[k]+'</span></button>';
}
function meter(label,value,max,dirty=false){const pct=Math.max(0,Math.min(100,100*value/max));return '<div class="condition" data-direction="'+(dirty?'up':'down')+'"><span>'+label+' · '+Math.round(pct)+'%'+(dirty?' dirty':' left')+'</span><div class="meter" role="progressbar" aria-label="'+label+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(pct)+'"><i style="width:'+pct+'%;background:'+(dirty?(pct>=75?'#DA291C':pct>=40?'#e58d22':'#d2a01b'):(pct<20?'#DA291C':'#469b60'))+'"></i></div></div>';}
function inspectSupplies(){const groups={stock:['sanitiser','floorSolution','soap','detergent','liner'],cart:['floorSolution','sanitiser'],wash:['soap'],utility:['detergent'],bin:['liner']};return Object.entries(groups).filter(([id])=>{const f=E.fixtures.find(f=>f.id===id);return E.distanceTo(f,s.p.x,s.p.y)<=2;}).map(([id,keys])=>'<div class="inspectGroup"><b>'+E.fixtures.find(f=>f.id===id).label+'</b>'+keys.map(k=>{if(k==='liner')return meter('Liners in supplies',s.stock.liner,5);const v=s.supplies[k];return meter(E.supplyNames[k]+' '+v.amount+'/'+v.capacity+' ml',v.amount,v.capacity)+(id==='stock'&&E.adjacent(s,id)?'<button data-refill="'+k+'">Refill ('+s.supplies.reserve[k]+' ml reserve)</button>':'');}).join('')+'</div>').join('');}
function renderInventory(){
 const o=toolHint()||Q.objective(quests,s),held=E.itemNames[s.p.equipped];
 $('heldLabel').innerHTML='HANDS: <b>'+(2-E.freeHands(s))+' / 2 occupied</b> · '+(s.p.equipped==='none'?'No tool selected':held+' selected')+' · '+(s.p.dirty?'Wash required':'Hands clean');
 const two=s.p.hands[0]&&E.gripSize(s.p.hands[0])===2;
 const handHTML=(two?[s.p.hands[0]]:s.p.hands).map((k,i)=>'<button class="itemSlot '+(k&&s.p.equipped===k&&(!s.p.gearHands[i]||s.p.selectedGear===s.p.gearHands[i])?'active':'')+(o?.kind==='equip'&&o.item===k?' questTool':'')+'" '+(k?'data-equip="'+k+'" data-hand="'+i+'"':'disabled')+' style="'+(two?'grid-column:span 2':'')+'" aria-label="'+(two?'Both hands':i===0?'Left hand':'Right hand')+': '+(k?E.itemNames[k]:'empty')+'">'+itemArt(k||'none')+'<span class="itemName">'+(two?'BOTH HANDS':i===0?'LEFT HAND':'RIGHT HAND')+' · '+(k?shortNames[k]:'Empty')+(k&&s.p.equipped===k&&(!s.p.gearHands[i]||s.p.selectedGear===s.p.gearHands[i])?' · EQUIPPED':'')+'</span>'+(s.p.gearHands[i]?meter('Dirt accumulated',s.gear.find(g=>g.id===s.p.gearHands[i]).dirt,100,true):'')+'</button>').join('');
 if($('inventory').dataset.rendered!==handHTML){$('inventory').innerHTML=handHTML;$('inventory').dataset.rendered=handHTML;}
 const nearRack=['stock','cart'].filter(id=>E.adjacent(s,id));
 if(!pointerBusy)$('stock').innerHTML=nearRack.map(id=>{const available={...s.staged[id]};if(id==='stock')for(const [k,n] of Object.entries(s.stock))available[k]=(available[k]||0)+n;const pickup=Object.entries(available).filter(([k,n])=>n>0).map(([k,n])=>inventorySlot(k,n,true,o?.kind==='collect'&&o.item===k&&o.station===id).replace('data-collect=', 'data-rack="'+id+'" data-collect='));const drop=[...new Set(s.p.hands.filter(k=>k&&!['bag','trayDirty','trayEmpty'].includes(k)))].map(k=>'<button data-place="'+k+'" data-rack="'+id+'">Put down '+E.itemNames[k]+'</button>');return '<h2>'+E.fixtures.find(f=>f.id===id).label+' · tap to equip</h2><div class="itemGrid">'+pickup.join('')+'</div><div class="row">'+drop.join('')+'</div>'+(id==='stock'?rackStock():'')+s.gear.filter(g=>g.loc===id).map(g=>meter(g.id+' '+E.itemNames[g.type]+' dirt',g.dirt,100,true)).join('');}).join('')+inspectSupplies()+(E.adjacent(s,'utility')?s.gear.filter(g=>g.loc==='player').map(g=>'<button data-clean="'+g.type+'">Wash '+E.itemNames[g.type]+'</button>').join(''):'');
}
function selectItem(k,hand){if(k)enqueue({op:'equip',hand})}
function clockLabel(seconds){const n=Math.max(0,Math.ceil(seconds));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
// A stamped card belongs to this employee. Co-workers keep the floor open.
const card=$('punchCard');
let paper=null,punchBusy=false;
function paperView(){
 const m=paper||Q.memo(quests,s),r=m.rank;
 $('paperTitle').textContent=paper?'Shift memo':'Time card';
 $('paperName').textContent=displayNick()||s.p.name;
 $('shiftNo').textContent='SHIFT '+String(m.shift).padStart(2,'0');
 $('paperRank').textContent=[r.badge,r.name,'·',r.next?r.xp+' / '+r.next+' XP':r.xp+' XP'].filter(Boolean).join(' ');
 $('timeIn').textContent=clockLabel(m.at);$('timeOut').textContent=clockLabel(m.out);
 $('stamp').hidden=$('memoRows').hidden=!paper;
 $('stamp').textContent='OUT ✓';
 $('cancelPunch').hidden=paper?!multiplayer||s.done&&s.t>=s.day:s.done;
 $('cancelPunch').textContent=paper?'Crew room':'Keep working';
 $('stampCard').textContent=!paper?'Stamp & clock out':s.done?s.t<s.day?'Start next shift':multiplayer?'Crew room':'Start new day':'Clock back in';
 $('stampCard').disabled=punchBusy;
 if(paper){
  const rows=[['Jobs finished',m.jobs],['Your points','+'+m.points],['Orders handed over',m.orders],['Restocks',m.restocks],['Cart assists',m.assists],['Cartons still out',m.cartons],['Team orders',m.teamOrders],['Guest satisfaction',m.mood+'%']];
  if(m.lobby)rows.push(['Guests greeted',m.lobby.waves],['Tips between guests',m.lobby.shared],['Trays guests cleared',m.lobby.returned],['Left without a seat',m.lobby.away]);
  $('memoRows').replaceChildren(...rows.map(([name,value])=>{
   const div=document.createElement('div'),b=document.createElement('b');b.textContent=value;div.append(name,b);return div;
  }));
  $('paperTip').textContent=m.cartons?'The cart still holds '+m.cartons+(m.cartons===1?' carton.':' cartons.')+' Clear it before the next refill, or ask the crew to help.':
   m.lobby?.away?'Some guests left without a seat. Wave to buy six seconds, then clear a table.':
   m.misses?m.misses+(m.misses===1?' retry':' retries')+' on completed tickets. Check the recipe and stop the meter inside the green band.':
   m.late?m.late+(m.late===1?' job':' jobs')+' ran late. Pin nearby tasks together to cut down on walking.':
   m.assists?'You cleared the cart for a teammate. Each assist earns 1 XP and frees the rack for everyone.':
   m.mood<70?'Guests noticed the mess. Wipe tables and clear spills between orders to lift satisfaction.':
   m.jobs&&!r.next?'Sergeant pace. Watch the green band and give teammates a hand between orders.':
   m.jobs?'Each job or assist earns 1 XP. Your next chevron speeds up timed recipes.':
   'Try the order board next shift. Pick a dish, put it on the shelf, then pull it at Assembly.';
 }else $('paperTip').textContent=s.done?'Shift over. Stamp your time card for a personal debrief.':
  'Clock out now to see your shift memo. '+(multiplayer?'Your jobs will be released to the crew.':'You can clock back in to continue.');
}
function openCard(){
 stopKeys();++walkToken;leaveBoard();rackOpen(false);
 document.documentElement.dataset.menu='closed';
 if(!card.open){$('paperError').hidden=true;card.showModal()}
 paperView();
}
function walkTo(id){
 const f=E.fixtures.find(f=>f.id===id);
 if(E.adjacent(s,id))interact(id);else clickWalk(f.x,f.y,f);
}
$('shiftTimer').onclick=()=>{if(s.done||paper)openCard();else walkTo('office')};
$('shiftTimer').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();$('shiftTimer').click()}};
$('clockButton').onclick=()=>{document.documentElement.dataset.menu='closed';$('shiftTimer').click()};
$('tidyLink').onclick=()=>{walkTo('stock')};
card.oncancel=e=>{if(s.done||paper||punchBusy)e.preventDefault()};
$('cancelPunch').onclick=()=>{if(punchBusy)return;card.close();if(paper&&multiplayer)openTeam()};
$('stampCard').onclick=async()=>{
 if(punchBusy)return;
 if(paper&&multiplayer&&s.done&&s.t>=s.day){card.close();openTeam();return}
 punchBusy=true;paperView();$('paperError').hidden=true;
 try{
  if(multiplayer){
   const op=!paper?'punch':s.done?'next':'resume';
   if(!await enqueue({op})){
    $('paperError').textContent='Could not stamp this card. Check your connection and retry.';$('paperError').hidden=false;
   }
  }else if(!paper){
   paper=Q.memo(quests,s);
  }else{
   paper=null;card.close();
   if(s.done&&s.t>=s.day){$('restart').click();return}
   if(s.done){s.baseScore=s.score;s.baseOrders=quests.served||0;E.nextShift(s)}
   delete s.p.stats;Q.stats(s).at=s.t;render();
  }
 }finally{punchBusy=false;if(card.open)paperView()}
};
function shiftUI(){
 peopleUpdate();
 if(!multiplayer){
  if(s.p.xp==null){try{s.p.xp=Number(localStorage.getItem('mock-xp-'+s.p.profile))||0}catch{s.p.xp=0}}
  if(s.p.xp!==s.p.savedXP){s.p.savedXP=s.p.xp;try{localStorage.setItem('mock-xp-'+s.p.profile,s.p.xp)}catch{}}
 }
 const r=Q.rank(s.p);
 $('chevrons').dataset.rank=r.level;
 $('chevrons').title=r.name;
 $('clockButton').textContent='Time card · '+r.badge+' '+r.name+' · '+r.xp+' XP';
 $('shiftTimer').querySelector('.timerTitle').textContent=r.badge||'Shift';
 $('shiftTimer').title+=' · '+r.name+' · Tap to clock out';
 const m=s.mess;
 $('tidyLink').hidden=!m||s.done;
 if(m)$('tidyLink').textContent=m.owner===me?'📦 Return cartons':'📦 Help '+m.name+' · Clear cart';
 if(card.open)paperView();
 else if((s.done||paper)&&(!multiplayer||session&&!lobby.open)){
  if(social.open)social.close();if(board.open)board.close();openCard();
 }
}

function renderTimers(){stationCheck();checkSupply();$('mobileJobs').disabled=s.done;const day=Math.max(0,s.day-s.t),shift=Math.max(0,s.shift-s.t),d=day/s.day,f=shift/Math.max(1,s.shift-s.shiftStart);$('dayRemaining').textContent=clockLabel(day);$('shiftRemaining').textContent=clockLabel(shift);$('dayTimer').dataset.urgent=day<=60;$('shiftTimer').dataset.urgent=shift<=60;$('sandTop').setAttribute('y',28-20*d);$('sandTop').setAttribute('height',20*d);$('sandBottom').setAttribute('y',48-20*(1-d));$('sandBottom').setAttribute('height',20*(1-d));$('sandStream').style.visibility=quests.started&&!s.done?'visible':'hidden';$('watchArc').setAttribute('stroke-dasharray',(100*f)+' 100');$('watchArc').setAttribute('stroke',shift<=60?'#ff9a79':'#93dfad');$('watchHand').setAttribute('transform','rotate('+(360*f)+' 23 28.5)');$('dayTimer').title='Restaurant day · '+clockLabel(day)+' remaining';$('shiftTimer').title='Employee shift '+s.shiftNumber+' · '+clockLabel(shift)+' remaining';shiftUI()}
function render(){renderTimers();if(s.done){$('jobBoard').open=false;document.documentElement.dataset.inspect='closed';$('inspectToggle').setAttribute('aria-expanded','false');}renderJobs();renderQuest();showNext();draw();$('mobileStats').innerHTML='<b>'+s.score+' pts</b><span class="statusValues">⚡ '+Math.round(s.p.energy)+'% · ☺ '+Math.round(s.satisfaction)+'%</span><span class="satisfactionTrack" title="Guest satisfaction"><i style="width:'+s.satisfaction+'%"></i></span>';$('profileinfo').textContent=s.p.name+' · '+s.p.height+' cm · '+s.p.style+' shirt · estimated reach cost varies by task';$('profile').value=String(s.p.profile);$('profile').disabled=true;$('stats').innerHTML=[['Clock',s.t.toFixed(1)+'s'],['Energy',Math.round(s.p.energy)+'%'],['Distance',(s.steps*.6).toFixed(1)+'m'],['Points',s.score],['Satisfaction',Math.round(s.satisfaction)+'%']].map(([a,b])=>'<div class="stat"><small>'+a+'</small><b>'+b+'</b></div>').join('');$('msg').dataset.kind=feedback.kind;$('msg').textContent=({success:'✓ DONE · ',blocked:'✗ NOT DONE · ',info:'→ '})[feedback.kind]+feedback.text;$('objectiveResult').dataset.kind=feedback.kind;$('objectiveResult').textContent=feedback.kind==='info'?'':$('msg').textContent;$('objectiveResult').title=$('objectiveResult').textContent;renderInventory();$('inspectToggle').disabled=!$('stock').innerHTML.trim();if($('inspectToggle').disabled){document.documentElement.dataset.inspect='closed';$('inspectToggle').setAttribute('aria-expanded','false');}$('inspectToggle').textContent=$('stock').innerHTML.trim()?'Nearby !':'Nearby';$('itemTray').style.setProperty('--dock-height',$('itemTray').offsetHeight+'px');document.documentElement.style.setProperty('--dock-height',$('itemTray').offsetHeight+'px');updateCamera();$('tasks').innerHTML=Object.entries(s.tables).map(([k,v])=>'<div>Table '+k.slice(1)+': '+['clean','needs wiping','tray & crumbs'][v]+'</div>').join('')+'<div>Toilet: '+(s.toilet?'needs cleaning':'clean')+'</div><div>Bin: '+(s.binLined?s.bin+'% full':'needs new liner')+'</div><div>Hands: '+(s.p.dirty?'wash required':'clean')+'</div>';$('report').innerHTML='Walking: '+(s.steps*.6).toFixed(1)+' metres / '+(s.steps*.6).toFixed(1)+' seconds<br>Events recorded: '+s.events.length+'<br>Day: '+clockLabel(s.day-s.t)+' remaining · Shift '+s.shiftNumber+': '+clockLabel(s.shift-s.t)+' remaining<br>NPC customers present: '+s.customers.length;const nearby=E.fixtures.filter(f=>E.adjacent(s,f.id));$('interact').textContent=near()?'Interact · '+near().label:'Interact';$('interact').disabled=!near()||s.done;
$('nearActions').innerHTML=nearby.map(f=>'<button data-station="'+f.id+'">'+actionLabel(f)+'</button>').join('');}
let mates=[],session=null,me=0,partner=null,seq=0,personal=0,pointerBusy=false,queue=Promise.resolve(),pending=0,toastTimer,lastSent=0,failed=0;
const lobby=$('lobby'),key='crew-shift-18';
function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3200)}
function drawPartner(){
 for(const mate of mates){if(!mate.online)continue;
 const p=mate.p,x=p.x*T,y=p.y*T;
 c.save();
 if(p.x===s.p.x&&p.y===s.p.y)c.translate(x<480?17:-17,0);
 sprite(x,y,p.skin,p.shirt,p.hair,p.dir,Math.round(23+(p.height-150)/5),p.style);
 if(p.equipped!=='none')equipmentArt(p.equipped,x+27,y+18,.95,true,0);
 if(mate!==partner){
  c.fillStyle='#153f38';c.fillRect(x-6,y-10,44,10);c.font='bold 8px system-ui';c.textAlign='center';c.fillStyle='white';
  c.fillText((p.speech?Q.signals[p.speech.code][0]+' ':'')+(p.nick||p.name),x+16,y-2,42);
 }
 c.restore()}
}
function saveSession(){try{if(session)sessionStorage.setItem(key,JSON.stringify(session));else sessionStorage.removeItem(key)}catch{}}
function showLobby(){
 $('welcome').hidden=!!session;$('roomView').hidden=!session;
 if(!lobby.open)lobby.showModal();
}
function openTeam(){closePanels();$('notice').textContent='';showLobby()}
function closePanels(){document.documentElement.dataset.menu='closed';document.documentElement.dataset.inspect='closed';$('mobileMenu').setAttribute('aria-expanded','false');$('inspectToggle').setAttribute('aria-expanded','false');$('jobBoard').open=false}
function disconnected(message){peopleBook.close();card.close();paper=null;mates=[];endSupply();guideId=null;board.close();social.close();lastHeard=0;exitKitchen();$('host').hidden=false;$('inviteField').value='';walkToken++;session=null;saveSession();partner=null;me=0;seq=0;s=E.create();quests=Q.newState();Q.sync(quests,s);feedback={kind:'info',text:''};closePanels();render();showLobby();$('notice').textContent=message}
function roster(){
 $('roomTitle').textContent='Restaurant crew';
 $('roster').replaceChildren();
 for(const m of [{p:s.p,seat:me,online:true,off:!!paper,points:personal},...mates]){
  const el=document.createElement('div'),rank=Q.rank(m.p);
  const job=E.fixtures.find(f=>f.id===m.job)?.label;
  el.textContent=[rank.badge,(m.p.nick||m.p.name)+(m.seat===me?' (you)':''),'·',
    m.off?'Off duty':m.online?job||rank.name:'Away','·',m.points+' pts'].filter(Boolean).join(' ');
  $('roster').append(el);
 }
 $('team').textContent=((paper?0:1)+mates.filter(m=>m.online).length)+'/4';
 $('team').title='Crew and invitations';
 $('reinvite').hidden=!!me||mates.length===3&&!mates.some(m=>m.replaceable);
 $('inviteBlock').hidden=!session?.invite;
 $('reinvite').textContent=session?.invite?'Replace unused link':'Invite another teammate';
 if(!$('inviteBlock').hidden)$('inviteField').value=location.origin+'/#join='+session.invite;
 else $('inviteField').value='';
 $('crewHint').textContent=quests.started?'Team score · '+s.score+' pts. The clock keeps running.':'Pick up a tool, work at a station or pin a job to start the shared clock.';
 $('goPlay').textContent=quests.started?'Back to floor':'Enter restaurant';
 $('leave').textContent=me?'Leave room':'Close room for the whole crew';
}
async function request(body,auth){
 const headers={'content-type':'application/json','x-crew':'1'};
 if(auth)headers['x-crew-session']=auth;
 const res=await fetch('/crew',{method:'POST',body:JSON.stringify(body),headers,credentials:'same-origin',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(9000)});
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Service temporarily unavailable.');
 const data=await res.json();
 if(!res.ok)throw Object.assign(Error(data.error||'Please retry.'),{status:res.status});
 return data;
}
function applyState(data,op){
 if(data.serverNow)serverDelta=data.serverNow-Date.now();
 const wasDone=quests.active?.done,prior=partner?.online;
 const previous=quests.active?.jobId;
 s=data.s;quests=data.q;mates=data.others||[];partner=mates.find(m=>m.online&&m.p.speech)||mates.find(m=>m.online)||mates[0]||null;me=data.me;
 paper=data.memo||null;if(card.open&&!paper&&data.ok&&['resume','next'].includes(op))card.close();
 $('dining').hidden=!!me;$('dinerLink').hidden=!data.door;
 $('doors').textContent=data.door?'Close customer link':'Open for orders';
 $('dinerUrl').value=data.door?location.origin+'/order#'+session.room+'.'+data.door:'';
 if(s.thanks?.to===me&&s.thanks.at!==session.thanked){session.thanked=s.thanks.at;toast('📦 '+s.thanks.by+' cleared your cart!')}
 personal=data.points;seq=data.seq;
 if(!data.invited&&session.invite){delete session.invite;saveSession()}
 if(data.invite){session.invite=data.invite;saveSession()}
 if(partner?.online&&!prior&&op==='poll')toast((partner.p.nick||partner.p.name)+' joined your shift');
 if(data.feedback)feedback={kind:data.ok?'success':'blocked',text:data.feedback};
 if(op==='claim'&&data.ok)closePanels();
 if(data.ok&&['pickup','work','drop','refill','clean','use'].includes(op))closePanels();
 if(previous&&previous!==quests.active?.jobId&&op!=='claim'&&data.ok&&quests.active&&!quests.active.done&&op!=='queue'&&op!=='tables'){
  ++walkToken;closePanels();toast('Up next · '+shortJob(Q.activeJob(quests)));
 }else if(!wasDone&&quests.active?.done&&data.ok)toast(data.feedback||'Job complete');
 if(data.ok===false)toast(data.feedback);if(data.ok&&op==='step'&&feedback.kind==='blocked')feedback={kind:'info',text:''};
 if(s.done)closePanels();
 roster();render();
}
async function start(body){
 if(session)return;
 $('notice').textContent='Connecting…';$('host').disabled=$('joinBtn').disabled=true;
 try{
  const nick=cleanNick($('lobbyName').value);
  if(!Q.nameOK(nick)){$('notice').textContent=invalidName;$('lobbyName').focus();return}
  const d=await request({...body,nick});$('lobbyName').value='';session={room:d.room,token:d.token,invite:d.invite};saveSession();
  $('notice').textContent='';$('linkField').value='';applyState(d,body.op);
  if(body.op==='join'){lobby.close();leaveBoard()}else showLobby()
 }catch(e){$('host').hidden=false;$('notice').textContent=e.status?e.message:'Could not connect. Please try again.'}
 finally{$('host').disabled=$('joinBtn').disabled=false}
}
function enqueue(cmd,expectedStep){
 const current=session;
 if(!current||pending>=8||cmd.op==='poll'&&pending)return Promise.resolve(false);
 pending++;
 const task=queue.then(async()=>{
  if(current!==session)return false;
  // An earlier pick can change the active step while a tap waits in the queue.
  if(cmd.op==='cook'&&Q.activeJob(quests)?.prep?.index!==expectedStep)return false;
  if(cmd.op==='step'&&!stepAllowed(cmd.x,cmd.y))return false;
  if(cmd.op!=='poll'){
   const gap=(cmd.op==='step'?115:275)-(Date.now()-lastSent);
   if(gap>0)await new Promise(resolve=>setTimeout(resolve,gap));
   cmd.seq=seq+1;lastSent=Date.now();
  }
  try{
   const body={...cmd,room:current.room};
   let data;
   try{data=await request(body,current.token)}
   catch(err){
    // Network jitter may squeeze two otherwise spaced inputs into one rate
    // window. Retry a rejected selection once with the same sequence number.
    if(err.status!==429||!['pick','restock'].includes(cmd.op))throw err;
    await new Promise(resolve=>setTimeout(resolve,300));
    if(current!==session||(cmd.op==='pick'?cmd.job!==inStation:restocking?.item!==cmd.item))return false;
    lastSent=Date.now();
    data=await request(body,current.token);
   }
   if(current!==session)return false;
   if(data.left){disconnected('You left the room.');return true}
   if(failed){failed=0;$('notice').textContent='';toast('Reconnected')}
   applyState(data,cmd.op);
   return data.ok!==false;
  }catch(e){
   if(e.status===403){disconnected(e.message);return false}
   const t=e.status?e.message:'Connection interrupted. Reconnecting…';
   if(!failed||e.status)toast(t);failed++;$('team').textContent='…';if(lobby.open)$('notice').textContent=t;return false;
  }
 }).finally(()=>pending--);
 queue=task.catch(()=>false);return task;
}
$('doors').onclick=()=>enqueue({op:'doors'});
$('dinerUrl').onclick=()=>$('dinerUrl').select();
$('copyDiner').onclick=async()=>{try{await navigator.clipboard.writeText($('dinerUrl').value);$('notice').textContent='Customer link copied.'}catch{$('dinerUrl').select();$('notice').textContent='Copy the selected customer link.'}};
$('reinvite').onclick=()=>enqueue({op:'invite'}).then(ok=>{if(ok)$('notice').textContent='Previous link revoked. Share the new link.'});
$('host').onclick=()=>start({op:'create'});
$('joinForm').onsubmit=ev=>{
 ev.preventDefault();const invite=$('linkField').value.trim().split('#join=').pop();
 if(!/^[a-f0-9]{32}$/.test(invite)){$('notice').textContent='Check the invite link and try again.';return}
 start({op:'join',invite});
};
$('goPlay').onclick=()=>{lobby.close();leaveBoard();if(paper||s.done)openCard()};
$('leave').onclick=()=>{if(confirm(me?'Leave this room? You will need another invite to return.':'Close this restaurant for the whole crew?'))enqueue({op:'leave'})};
$('team').onclick=$('teamMenu').onclick=openTeam;
$('copyInvite').onclick=async()=>{try{await navigator.clipboard.writeText($('inviteField').value);$('notice').textContent='Invite link copied.'}catch{$('inviteField').select();$('notice').textContent='Copy the selected link.'}};
$('inviteField').onclick=()=>$('inviteField').select();
lobby.oncancel=e=>{if(!session)e.preventDefault()};
$('mobileMenu').onclick=()=>{const open=document.documentElement.dataset.menu!=='open';closePanels();if(open){document.documentElement.dataset.menu='open';$('mobileMenu').setAttribute('aria-expanded','true')}};
$('mobileJobs').onclick=()=>{const open=!$('jobBoard').open;closePanels();if(open)showJobs()};
$('inspectToggle').onclick=()=>{const open=document.documentElement.dataset.inspect!=='open';closePanels();if(open){document.documentElement.dataset.inspect='open';$('inspectToggle').setAttribute('aria-expanded','true')}};
$('mobileRest').onclick=()=>enqueue({op:'rest'});
$('viewToggle').onclick=()=>{mapFocus=!mapFocus;$('viewToggle').textContent=mapFocus?'−':'＋';$('viewToggle').setAttribute('aria-pressed',String(mapFocus));$('viewToggle').setAttribute('aria-label',mapFocus?'Show full restaurant':'Zoom in on player');updateCamera()};
document.addEventListener('pointerdown',()=>pointerBusy=true,true);
for(const k of ['pointerup','pointercancel'])document.addEventListener(k,()=>pointerBusy=false,true);
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||lobby.open||!session)return;
 const d=b.dataset;
 if(d.job)boardPick(Number(d.job));
 if(d.equip)selectItem(d.equip,Number(d.hand));
 if(d.collect)pickTool(d.collect,d.rack);
 if(d.station)interact(d.station);
 if(d.place)enqueue({op:'drop',item:d.place,rack:d.rack});
 if(d.clean)enqueue({op:'clean',item:d.clean});
 if(d.refill)enqueue({op:'refill',item:d.refill});
});
// One immediate tile per tap. Drive held movement independently of OS key repeat.
const walkKeys=new Map(),directions={
 arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],
 arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]
};
let walkTimer;
function stopKeys(){clearTimeout(walkTimer);walkKeys.clear()}
function canWalk(){
 return !document.hidden&&!s.done&&!$('punchCard')?.open&&!$('peopleBook')?.open&&!social.open&&!counter.open&&!$('orders')?.open&&!$('storeroom')?.open&&
   (!multiplayer||!!session&&!lobby.open)&&document.documentElement.dataset.menu!=='open';
}
function leaveBoard(){
 $('jobBoard').open=false;document.documentElement.dataset.inspect='closed';
 $('inspectToggle').setAttribute('aria-expanded','false');
}
function stepKeys(held=false){
 clearTimeout(walkTimer);
 if(!canWalk()||!walkKeys.size||$('jobBoard').open){stopKeys();return}
 // Never queue a backlog of auto-repeated commands while waiting for the room.
 if(multiplayer&&held&&pending){walkTimer=setTimeout(()=>stepKeys(true),40);return}
 const [dx,dy]=Array.from(walkKeys.values()).at(-1);
 if(!move(dx,dy)){clearTimeout(walkTimer);return}
 walkTimer=setTimeout(()=>stepKeys(true),held?130:205);
}
document.addEventListener('keydown',e=>{
 if($('peopleBook')?.open||$('punchCard')?.open||social.open||counter.open||$('storeroom')?.open||$('orders')?.open||(multiplayer&&(lobby.open||!session)))return;
 if(e.defaultPrevented||e.isComposing||e.altKey||e.metaKey||e.ctrlKey||
    e.target.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;
 if(e.key==='Escape'){
  stopKeys();leaveBoard();document.documentElement.dataset.menu='closed';
  $('mobileMenu').setAttribute('aria-expanded','false');return;
 }
 if(document.documentElement.dataset.menu==='open')return;
 const key=e.key.toLowerCase(),code=e.code||key;
 const direction=Object.hasOwn(directions,key)?directions[key]:
   /^Key[WASD]$/.test(code)?directions[code.slice(3).toLowerCase()]:null;
 if(direction){
  e.preventDefault();
  if(e.repeat||walkKeys.has(code)||!canWalk())return;
  walkToken++;gesture=null;controlMode(false);leaveBoard();
  walkKeys.set(code,direction);stepKeys();return;
 }
 if($('jobBoard').open||e.repeat)return;
 if(key==='e'){
  e.preventDefault();stopKeys();controlMode(false);
  const h=toolHint();
  if(near()&&h?.station&&!E.adjacent(s,h.station))interact();
  else activateObjective();
 }
 if(key==='1'||key==='2'){
  e.preventDefault();const hand=Number(key)-1;selectItem(s.p.hands[hand],hand);
 }
});
document.addEventListener('keyup',e=>{
 if(walkKeys.delete(e.code||e.key.toLowerCase())&&!walkKeys.size)stopKeys();
});
window.addEventListener('blur',stopKeys);
document.addEventListener('visibilitychange',stopKeys);
document.addEventListener('pointerdown',stopKeys,true);
$('profile').innerHTML=E.profiles.map((p,i)=>'<option value="'+i+'">'+p.name+'</option>').join('');
render();
window.addEventListener('hashchange',()=>{
 const code=location.hash.slice(1);
 if(!code)return;
 history.replaceState(null,'',location.pathname);
 if(!/^join=[a-f0-9]{32}$/.test(code))return;
 if(session){openTeam();$('notice').textContent='Open the new invite in a separate tab to keep this session.';return}
 $('host').hidden=true;$('notice').textContent='';$('linkField').value=code.slice(5);showLobby()
});
const incoming=location.hash.slice(1);
if(incoming)history.replaceState(null,'',location.pathname);
if(/^join=[a-f0-9]{32}$/.test(incoming)){
 $('linkField').value=incoming.slice(5);$('host').hidden=true;$('joinBtn').textContent='Join';showLobby();
}else{
 try{session=JSON.parse(sessionStorage.getItem(key))}catch{}
 if(session)enqueue({op:'poll'}).then(ok=>{if(ok&&(!partner||!quests.started))openTeam();else if(!ok&&session)openTeam()});
 else showLobby();
}
setInterval(()=>{if(session&&!document.hidden&&!pending&&(!failed||Date.now()-lastSent>Math.min(15000,1000*failed))){lastSent=failed?Date.now():lastSent;enqueue({op:'poll'})}},850);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&session)enqueue({op:'poll'})});
