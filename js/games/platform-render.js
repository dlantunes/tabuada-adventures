import {WIDTH,HEIGHT,GROUND,PLATFORMS,optionsOnField} from './platform-engine.js';
const palettes=[
 {sky:'#bce8f5',far:'#a5d9c4',near:'#70b995',leaf:'#3c996b',grass:'#6fba54',soil:'#b38350'},
 {sky:'#c5e6d6',far:'#9dcdae',near:'#62aa83',leaf:'#2f805b',grass:'#74ae58',soil:'#9f7950'},
 {sky:'#c7ddf4',far:'#a2b6dc',near:'#7e9abd',leaf:'#4b8a88',grass:'#82bd8b',soil:'#8b8190'},
 {sky:'#fce2a7',far:'#e0ba8f',near:'#c39d83',leaf:'#8e9960',grass:'#a3b958',soil:'#ae774b'}
];
function rounded(ctx,x,y,w,h,r,color,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=3;ctx.stroke();}}
function ellipse(ctx,x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function hill(ctx,x,y,w,h,color){ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+w*.5,y-h*2,x+w,y);ctx.closePath();ctx.fillStyle=color;ctx.fill();}
function tree(ctx,x,y,scale,p){
 rounded(ctx,x-8*scale,y-100*scale,16*scale,100*scale,5,'#966943');
 ellipse(ctx,x,y-91*scale,40*scale,46*scale,p.leaf);
 ellipse(ctx,x-28*scale,y-76*scale,29*scale,32*scale,p.leaf);
 ellipse(ctx,x+28*scale,y-74*scale,30*scale,34*scale,p.leaf);
 ellipse(ctx,x-12*scale,y-105*scale,17*scale,18*scale,'#ffffff24');
}
function platform(ctx,x,y,w,p){
 rounded(ctx,x,y,w,34,9,p.soil,'#795b3f');
 rounded(ctx,x,y-3,w,12,6,p.grass,'#50864e');
 for(let i=10;i<w-8;i+=25)ellipse(ctx,x+i,y+20,5,3,'#00000015');
}
export function drawPlatform(canvas,g,level,avatar,clock=0,walking=false,scene=null){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const p=scene?.platform||palettes[level]||palettes[0];
 const stage=canvas.parentElement;
 if(stage&&stage.style.getPropertyValue('--touch-sky')!==p.sky){stage.style.setProperty('--touch-sky',p.sky);stage.style.setProperty('--touch-horizon',p.horizon||'#f4f7ca');stage.style.setProperty('--touch-grass',p.grass);stage.style.setProperty('--touch-soil',p.soil);}
 ctx.setTransform(canvas.width/WIDTH,0,0,canvas.height/HEIGHT,0,0);
 ctx.clearRect(0,0,WIDTH,HEIGHT);
 const sky=ctx.createLinearGradient(0,0,0,HEIGHT);sky.addColorStop(0,p.sky);sky.addColorStop(1,p.horizon||'#f4f7ca');ctx.fillStyle=sky;ctx.fillRect(0,0,WIDTH,HEIGHT);
 ellipse(ctx,765,61,34,34,scene?.id==='space'?'#f6e7ff':'#fff3b1');ellipse(ctx,765,61,45,45,'#fff3b135');
 if(scene?.id==='space'||scene?.id==='ice'){for(let i=0;i<26;i++){const x=(i*131+31)%WIDTH,y=(i*59+13)%190;ellipse(ctx,x,y,scene.id==='space'?2.4:3.8,scene.id==='space'?2.4:3.8,scene.id==='space'?'#fff5c9':'#ffffffb0');}}

 for(let i=0;i<3;i++){let x=110+i*270+(clock*3%40);ellipse(ctx,x,56+i%2*20,42,17,'#ffffffb8');ellipse(ctx,x+27,48+i%2*20,30,23,'#ffffffb8');ellipse(ctx,x+57,59+i%2*20,34,15,'#ffffffb8');}
 hill(ctx,-180,310,480,113,p.far);hill(ctx,150,311,550,148,p.far);hill(ctx,520,310,500,115,p.far);
 hill(ctx,-110,338,410,75,p.near);hill(ctx,260,338,430,80,p.near);hill(ctx,650,338,360,78,p.near);
 if(scene?.id==='island'||scene?.id==='desert'){
  ctx.font='85px system-ui, "Apple Color Emoji","Segoe UI Emoji",sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';for(const x of [45,850,430])ctx.fillText(scene.id==='island'?'🌴':'🌵',x,GROUND+3);
 }else{tree(ctx,45,GROUND,.94,p);tree(ctx,850,GROUND,1.07,p);tree(ctx,430,GROUND,.46,p);}
 rounded(ctx,-8,GROUND,WIDTH+16,HEIGHT-GROUND+16,7,p.soil);rounded(ctx,-4,GROUND-4,WIDTH+8,16,5,p.grass,'#568d49');
 for(let x=0;x<WIDTH;x+=38){ellipse(ctx,x+12,GROUND+31,8,3,'#00000017');ellipse(ctx,x+5,GROUND+49,4,2,'#ffffff25');}
 for(const pl of PLATFORMS)platform(ctx,pl.x,pl.y,pl.w,p);
 if(g.question&&['active','paused','between'].includes(g.phase)){
  for(const o of optionsOnField(g)){
   const collected=g.phase==='between'&&g.feedback?.value===o.value,correct=collected&&g.feedback.correct;
   ctx.save();ctx.globalAlpha=(g.phase==='between'&&!collected) ? .48 : 1;
   rounded(ctx,o.x-37,o.y-27,74,55,13,'#fff2bc','#b79548');rounded(ctx,o.x-34,o.y-24,68,47,10,correct?'#c9f2ae':'#ffda74');
   ctx.fillStyle='#563f24';ctx.font='900 36px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(o.value),o.x,o.y+1);ctx.restore();
  }
 }
 const a=g.actor; const bob=walking&&a.grounded?Math.sin(clock*22)*3:0;
 ellipse(ctx,a.x,Math.min(GROUND,a.y)+3,23,5,'#2b493a40');
 ctx.save();ctx.translate(a.x,a.y+bob);
 // Small original explorer body with the profile's chosen animal as its head.
 rounded(ctx,-17,-37,34,30,9,'#286b63','#1b504a');
 rounded(ctx,-22,-29,10,17,4,'#e5ad63');
 rounded(ctx,12,-29,10,17,4,'#e5ad63');
 const stride=walking&&a.grounded?Math.sin(clock*22)*4:0;
 rounded(ctx,-15,-12+stride,12,12,4,'#494b4e');rounded(ctx,3,-12-stride,12,12,4,'#494b4e');
 ctx.font='43px system-ui, "Apple Color Emoji","Segoe UI Emoji",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(avatar,0,-46);ctx.restore();
}
