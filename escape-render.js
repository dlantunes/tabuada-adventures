import {roomBounds} from './escape-engine.js';
import {explorerMood,drawExpressiveHead} from './escape-expressions.js';
const W=900,H=420;
const themes=[
 {bg:'#203f45',wall:'#648e83',edge:'#416b61',face:'#81a79a',floor:'#d3d6b2',tile:'#b1bb98',door:'#815d39',trim:'#b99559'},
 {bg:'#33384f',wall:'#777eaa',edge:'#555c85',face:'#9298bd',floor:'#d0d1e7',tile:'#b0b3d4',door:'#685572',trim:'#c4a5e0'},
 {bg:'#483e3b',wall:'#b38564',edge:'#8b5e43',face:'#c9a085',floor:'#f2d6a3',tile:'#d6b682',door:'#825c3b',trim:'#d6a45d'},
 {bg:'#263b54',wall:'#6182a1',edge:'#416485',face:'#86a3bc',floor:'#c6dce4',tile:'#a5c3cf',door:'#4a647f',trim:'#b4d9e5'}
];
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function round(c,x,y,w,h,r,color,stroke){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=3;c.stroke();}}
function ellipse(c,x,y,rx,ry,color){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();}
function poly(c,points,color){c.beginPath();c.moveTo(...points[0]);points.slice(1).forEach(p=>c.lineTo(...p));c.closePath();c.fillStyle=color;c.fill();}
function stones(c,x,y,w,h,t){
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();rect(c,x,y,w,h,t.edge);
 for(let row=0;row<Math.ceil(h/35)+1;row++)for(let col=-1;col<Math.ceil(w/65)+1;col++){
  const xx=x+col*65+(row%2)*32,yy=y+row*35;
  round(c,xx+2,yy+2,61,31,4,(row+col)%3===0?t.face:t.wall);
 }
 c.restore();
}
function torch(c,x,y,clock){
 ellipse(c,x,y-7,33,39,'#ffd76718');ellipse(c,x,y-7,22,25,'#ffd76724');
 round(c,x-5,y+5,10,28,4,'#755338');
 ellipse(c,x,y-7,9+Math.sin(clock*10)*1.2,15,'#ffb846');ellipse(c,x,y-4,4,8,'#fff0a0');
}
export function drawEscape(canvas,g,level,avatar,shrink,transition=0,clock=0,scene=null){
 const c=canvas.getContext('2d');if(!c)return;
 c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
 const index=Math.max(0,g.escaped-(g.phase==='opening'||g.phase==='won'?1:0)),t=scene?.escape||themes[(level+index)%themes.length],b=roomBounds(shrink);
 rect(c,0,0,W,H,t.bg);const gradient=c.createLinearGradient(0,0,0,H);gradient.addColorStop(0,'#ffffff17');gradient.addColorStop(1,'#00000035');rect(c,0,0,W,H,gradient);if(scene?.id&&scene.id!=='classic'){c.font='28px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(scene.icon,30,28);c.fillText(scene.icon,W-30,28);}
 // Floor and tile pattern inside the moving walls.
 const x=b.left,y=b.top+66,r=b.right,bot=b.bottom;
 rect(c,x,y,r-x,bot-y,t.floor);
 c.save();c.beginPath();c.rect(x,y,r-x,bot-y);c.clip();
 for(let row=0;row<10;row++)for(let col=0;col<17;col++){const xx=col*55,yy=40+row*46;rect(c,xx+1,yy+1,53,44,(row+col)%2?t.tile:t.floor);}
 c.restore();
 // Side walls and back wall move toward the center.
 const side=30;
 stones(c,b.left-side,b.top,side,bot-b.top,t);
 stones(c,b.right,b.top,side,bot-b.top,t);
 poly(c,[[b.left-side,b.top],[b.left,b.top+14],[b.left,bot],[b.left-side,bot]],'#00000013');
 poly(c,[[b.right,b.top+14],[b.right+side,b.top],[b.right+side,bot],[b.right,bot]],'#00000024');
 stones(c,b.left,b.top,r-x,66,t);
 stones(c,b.left-side,bot,r-x+side*2,24,t);
 rect(c,x,bot-4,r-x,4,t.edge);
 // Arched exit, with two leaves which slide apart when unlocked.
 const dx=450,dy=b.top+8,dw=92,dh=76;
 round(c,dx-dw/2-7,dy-4,dw+14,dh+9,21,t.trim,t.edge);
 round(c,dx-dw/2,dy,dw,dh,16,'#354a42');
 const opening=g.phase==='opening'?Math.min(1,transition*2.1):g.phase==='won'?1:0;
 if(opening>0){
  const glow=c.createRadialGradient(dx,dy+dh*0.6,4,dx,dy+dh*0.6,110);glow.addColorStop(0,'#fff0a4b0');glow.addColorStop(1,'#ffee8c00');
  rect(c,dx-120,dy-20,240,160,glow);round(c,dx-dw/2,dy,dw,dh,16,'#ffe891');
 }
 const leaf=dw/2*(1-opening);
 if(leaf>1){
  round(c,dx-dw/2,dy,leaf,dh,6,t.door);round(c,dx+dw/2-leaf,dy,leaf,dh,6,t.door);
  if(leaf>14){rect(c,dx-dw/2+8,dy+12,3,dh-22,'#ffffff20');rect(c,dx+dw/2-11,dy+12,3,dh-22,'#ffffff20');ellipse(c,dx-10,dy+43,3,3,t.trim);ellipse(c,dx+10,dy+43,3,3,t.trim);}
 }
 if(r-x>250){torch(c,x+72,b.top+28,clock);torch(c,r-72,b.top+28,clock);}
 c.font='bold 13px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff2c1';c.fillText(opening>0?'SAÍDA ABERTA':'SAÍDA',dx,dy-12);
 if(opening===0){c.font='24px system-ui';c.fillText('🔒',dx,dy+43);}
 // Friendly explorer walks through the door after a correct answer.
 let feet=Math.max(y+35,bot-45);
 if(g.phase==='opening')feet=feet+(dy+dh-7-feet)*Math.max(0,Math.min(1,(transition-.35)/.65));
 let opacity=g.phase==='opening'?1-Math.max(0,(transition-.82)/.18):g.phase==='won'?0:1;
 const mood=explorerMood(g),shake=mood==='panic'?Math.sin(clock*29)*2.4:mood==='worried'?Math.sin(clock*12)*.7:0;
 const px=dx+shake;
 c.save();c.globalAlpha=Math.max(0,Math.min(1,opacity));ellipse(c,px,feet+3,23,5,'#22352c42');
 round(c,px-15,feet-32,30,27,8,'#266f64','#174d48');round(c,px-13,feet-8,10,11,3,'#55575b');round(c,px+3,feet-8,10,11,3,'#55575b');
 // Lift the explorer's hands toward the cheeks as the pressure builds.
 if(mood==='panic'||mood==='worried'){
  const handY=feet-(mood==='panic'?40:30);
  round(c,px-23,handY,10,20,5,'#266f64','#174d48');round(c,px+13,handY,10,20,5,'#266f64','#174d48');
  ellipse(c,px-19,handY-1,5,6,'#f2c58d');ellipse(c,px+19,handY-1,5,6,'#f2c58d');
 }
 drawExpressiveHead(c,px,feet-43,avatar,mood,clock);c.restore();
 // Simple non-threatening motion indicators.
 if(shrink>.45&&opening===0){c.font='bold 34px system-ui';c.fillStyle='#ffe8a4';c.fillText('›',b.left-15,(y+bot)/2);c.fillText('‹',b.right+15,(y+bot)/2);}
}
