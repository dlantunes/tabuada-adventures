// Original cartoon faces for the existing twelve animal avatars.
export function explorerMood(game){
 if((game.phase==='feedback'||game.phase==='lost')&&game.feedback?.timeout)return 'sad';
 if(game.phase==='opening'||game.phase==='won')return 'relieved';
 const ratio=game.duration>0?game.remaining/game.duration:1;
 if(game.phase==='lost'||ratio<=.25||game.remaining<=4)return 'panic';
 if(ratio<=.6)return 'worried';
 return 'calm';
}
const species={
 '🦊':{kind:'fox',fur:'#ee8b40',dark:'#9c492a',light:'#fff0cc'},
 '🐸':{kind:'frog',fur:'#85c957',dark:'#438548',light:'#d7ec97'},
 '🐼':{kind:'panda',fur:'#fff9ea',dark:'#44434c',light:'#fff9ea'},
 '🐯':{kind:'tiger',fur:'#f4ae4c',dark:'#663c2c',light:'#fff1d0'},
 '🐨':{kind:'koala',fur:'#aeb9c4',dark:'#626c7f',light:'#e1e4e5'},
 '🐵':{kind:'monkey',fur:'#a97042',dark:'#75492d',light:'#f4cd98'},
 '🐶':{kind:'dog',fur:'#cc8d48',dark:'#87532d',light:'#fff0d0'},
 '🐰':{kind:'rabbit',fur:'#f2ece6',dark:'#b5a7a4',light:'#ffffff'},
 '🐱':{kind:'cat',fur:'#e9af66',dark:'#91613d',light:'#fff1d2'},
 '🐺':{kind:'wolf',fur:'#9fa8b6',dark:'#505b70',light:'#eef2f6'},
 '🦉':{kind:'owl',fur:'#b88958',dark:'#795133',light:'#f5dca8'},
 '🦁':{kind:'lion',fur:'#edb955',dark:'#aa5e30',light:'#ffebbd'}
};
function oval(c,x,y,rx,ry,color){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();}
function poly(c,points,color){c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.closePath();c.fillStyle=color;c.fill();}
function line(c,points,color,width=2.4){c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();}
function curve(c,a,b,z,color,width=2.4){c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...b,...z);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();}
export function drawExpressiveHead(c,x,y,avatar,mood,clock=0){
 const s=species[avatar]||species['🦊'],ink='#382b30',worry=mood==='worried',panic=mood==='panic',relief=mood==='relieved',sad=mood==='sad';
 c.save();c.translate(x,y);c.scale(1.1,1.1);
 // Ears, silhouette and breed-specific details.
 if(['fox','cat','wolf','owl'].includes(s.kind)){
  poly(c,[[-23,-6],[-23,-28],[-6,-16]],s.fur);poly(c,[[23,-6],[23,-28],[6,-16]],s.fur);
  poly(c,[[-19,-12],[-19,-23],[-9,-15]],'#f6b7a5');poly(c,[[19,-12],[19,-23],[9,-15]],'#f6b7a5');
 }else if(s.kind==='rabbit'){
  for(const sign of [-1,1]){oval(c,sign*13,-28,8,21,s.dark);oval(c,sign*13,-29,6,18,s.fur);oval(c,sign*13,-30,3,13,'#efb7c3');}
 }else if(s.kind==='dog'){
  for(const sign of [-1,1]){oval(c,sign*25,0,10,20,s.dark);oval(c,sign*25,0,7,15,s.fur);}
 }else if(s.kind==='lion'){
  for(let i=0;i<12;i++)oval(c,Math.cos(i*Math.PI/6)*22,Math.sin(i*Math.PI/6)*20,12,12,s.dark);
 }else if(s.kind==='frog'){
  oval(c,-14,-15,12,13,s.dark);oval(c,14,-15,12,13,s.dark);oval(c,-14,-16,10,11,s.fur);oval(c,14,-16,10,11,s.fur);
 }else{
  const ear=s.kind==='koala'?13:9,earY=s.kind==='monkey'?-3:-16,earX=s.kind==='monkey'?25:19;
  oval(c,-earX,earY,ear,ear,s.dark);oval(c,earX,earY,ear,ear,s.dark);
  if(s.kind!=='panda'){oval(c,-earX,earY,ear*.63,ear*.63,'#efb7a6');oval(c,earX,earY,ear*.63,ear*.63,'#efb7a6');}
 }
 oval(c,0,0,26,23,s.dark);oval(c,0,-1,24.5,21.5,s.fur);
 if(['fox','tiger','dog','cat','wolf','lion','rabbit'].includes(s.kind)){
  oval(c,-10,9,13,10,s.light);oval(c,10,9,13,10,s.light);oval(c,0,12,12,8,s.light);
  if(s.kind==='tiger'){for(const sign of [-1,1]){poly(c,[[sign*18,-15],[sign*7,-19],[sign*12,-9]],s.dark);poly(c,[[sign*24,-4],[sign*16,-1],[sign*23,2]],s.dark);}}
 }else if(s.kind==='panda'){oval(c,-10,-4,10,11,s.dark);oval(c,10,-4,10,11,s.dark);}
 else if(s.kind==='monkey'){oval(c,-8,-4,14,15,s.light);oval(c,8,-4,14,15,s.light);oval(c,0,10,18,12,s.light);}
 else if(s.kind==='frog'){oval(c,0,10,20,10,s.light);}
 else if(s.kind==='koala'){oval(c,0,8,16,12,s.light);}
 else if(s.kind==='owl'){oval(c,-10,-4,13,14,s.light);oval(c,10,-4,13,14,s.light);}
 // Facial expressions remain readable even on small screens.
 if(sad){
  for(const ex of [-10,10]){oval(c,ex,-4,5.5,5.5,"#fff");oval(c,ex,-2,3,3,ink);oval(c,ex-1,-3,1,1,"#fff");}
  line(c,[[-16,-10],[-7,-15]],ink,2.8);line(c,[[7,-15],[16,-10]],ink,2.8);
  for(const ex of [-12,12]){oval(c,ex,6,2.8,5.5,"#70d9fb");oval(c,ex,13,3.8,5.7,"#70d9fb");oval(c,ex-1,11,1,2,"#e4faff");}
 }else if(relief){
  curve(c,[-15,-3],[-10,-11],[-5,-3],ink,3);curve(c,[5,-3],[10,-11],[15,-3],ink,3);
 }else{
  const eyeH=panic?9:worry?6:4.5,eyeW=panic?6.8:worry?5.6:4.4;
  for(const ex of [-10,10]){oval(c,ex,-5,eyeW,eyeH,'#fff');oval(c,ex,-4,panic?2.5:3.2,panic?4:3.8,ink);oval(c,ex-.8,-6,1.1,1.1,'#fff');}
  if(worry||panic){line(c,[[-15,-11],[-6,-15]],ink,2.4);line(c,[[6,-15],[15,-11]],ink,2.4);}
  else{curve(c,[-15,-11],[-10,-14],[-6,-11],ink,1.6);curve(c,[6,-11],[10,-14],[15,-11],ink,1.6);}
 }
 if(s.kind==='koala')oval(c,0,2,4.7,6.2,'#515667');else if(s.kind==='owl')poly(c,[[-5,2],[5,2],[0,9]],'#d58e37');else if(s.kind!=='frog')oval(c,0,3,3.6,2.5,ink);
 if(panic){oval(c,0,13,5.8,7.4,ink);oval(c,0,17,3.8,2.4,'#eb8990');}
 else if(worry||sad){curve(c,[-6,14],[0,6],[6,14],ink,2.5);}
 else{curve(c,[-7,10],[0,19],[7,10],ink,2.5);}
 if(relief){oval(c,-18,9,4,2.5,'#efaaa0');oval(c,18,9,4,2.5,'#efaaa0');}
 if(worry||panic){
  const droplet=(xx,yy)=>{poly(c,[[xx,yy-8],[xx-4,yy-1],[xx+4,yy-1]],'#73dcfa');oval(c,xx,yy,4,5,'#73dcfa');oval(c,xx-1,yy-1,1,2,'#d9f8ff');};
  droplet(26,-13+Math.sin(clock*4)*2);
  if(panic){droplet(-29,-7+Math.sin(clock*6)*3);droplet(31,7+Math.sin(clock*5)*2);}
 }
 c.restore();
}
