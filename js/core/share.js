import {LEVELS} from './math-engine.js';
import {activeScene} from './shop.js';
import {stopVoice} from './voice.js';

const $=id=>document.getElementById(id);
const MODES={
 game:{name:'Trilha da Tabuada',icon:'🏆',title:'Tesouro encontrado!'},
 platform:{name:'Plataforma',icon:'🏔️',title:'Aventura concluída!'},
 escape:{name:'Escape Room',icon:'🔑',title:'Consegui escapar!'},
 maze:{name:'Labirinto',icon:'🧩',title:'Labirinto concluído!'}
};
const safeNumber=n=>Math.max(0,Number.isFinite(Number(n))?Math.floor(Number(n)):0);
const identity=p=>({name:String(p.name||''),avatar:p.avatar||'🦊',scene:activeScene(p)});
export function victoryCard(p,g,mode,level){
 if(g.phase!=='won'||!MODES[mode])return null;
 const m=MODES[mode],l=LEVELS[level]||LEVELS[0];
 return {...identity(p),title:m.title,subtitle:m.name+' · '+l.name,icon:m.icon,world:activeScene(p).id==='classic'?l.world:activeScene(p).name,
  stats:[[safeNumber(g.score),'Pontos'],[safeNumber(mode==='escape'?g.escaped:g.hits),mode==='escape'?'Salas':'Acertos'],[safeNumber(g.lives),'Vidas restantes']]};
}
export function rewardCard(p,item,mission=false){
 return {...identity(p),title:item.name,subtitle:mission?'Missão diária concluída':'Medalha conquistada',icon:item.icon,world:item.desc,
  stats:[[safeNumber(item.goal),'Meta atingida']]};
}
export function progressCard(p){
 let hits=0,wrong=0;
 for(const s of Object.values(p.stats||{})){hits+=safeNumber(s.right);wrong+=safeNumber(s.wrong);}
 const levels=['completed','platformCompleted','escapeCompleted','mazeCompleted'].reduce((n,k)=>n+[0,1,2,3].filter(i=>p[k]?.[i]).length,0);
 return {...identity(p),title:'Minha jornada na tabuada',subtitle:'Meu progresso',icon:'🏅',world:'Cada resposta é uma nova descoberta!',
  stats:[[hits,'Acertos'],[hits+wrong?Math.round(100*hits/(hits+wrong))+'%':'—','Taxa de acerto'],[levels+'/16','Níveis concluídos']]};
}

function rounded(ctx,x,y,w,h,r,fill){
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
}
function text(ctx,value,x,y,max,size,color='#fff',weight=700){
 const str=String(value);
 ctx.font=weight+' '+size+'px system-ui, sans-serif';
 while(ctx.measureText(str).width>max&&size>26){size-=2;ctx.font=weight+' '+size+'px system-ui, sans-serif';}
 ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,x,y,max);
}
function star(ctx,x,y,r){
 ctx.fillStyle='#ffda80';ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+3,y-3,x+r,y);ctx.quadraticCurveTo(x+3,y+3,x,y+r);ctx.quadraticCurveTo(x-3,y+3,x-r,y);ctx.quadraticCurveTo(x-3,y-3,x,y-r);ctx.fill();
}
export function drawAchievement(canvas,d,showName=false){
 canvas.width=1080;canvas.height=1080;
 const c=canvas.getContext('2d');if(!c)throw new Error('Canvas indisponível.');
 const bg=c.createLinearGradient(0,0,1080,1080);bg.addColorStop(0,'#173b43');bg.addColorStop(1,'#245d4e');c.fillStyle=bg;c.fillRect(0,0,1080,1080);
 c.strokeStyle='#edd285';c.lineWidth=3;c.strokeRect(26,26,1028,1028);
 text(c,'✦  Tabuada Adventures',540,88,960,48,'#ffdb88',850);
 rounded(c,62,148,956,777,46,'#f8f4e2');
 const colors=d.scene.board;
 const sky=c.createLinearGradient(0,164,0,423);sky.addColorStop(0,colors[0]);sky.addColorStop(1,colors[1]);
 c.save();rounded(c,82,168,916,270,33,sky);c.clip();
 c.fillStyle=colors[1];c.beginPath();c.moveTo(82,390);c.quadraticCurveTo(260,210,470,390);c.quadraticCurveTo(760,220,998,380);c.lineTo(998,440);c.lineTo(82,440);c.fill();
 c.fillStyle=colors[3];c.beginPath();c.moveTo(82,425);c.quadraticCurveTo(335,360,540,430);c.quadraticCurveTo(800,360,998,410);c.lineTo(998,440);c.lineTo(82,440);c.fill();
 text(c,d.scene.decor[0]||'🌳',160,345,125,76);text(c,d.scene.decor[2]||'🌳',915,345,125,76);
 star(c,322,221,16);star(c,765,230,20);star(c,273,330,11);star(c,806,322,11);
 c.fillStyle='#fff4cc';c.beginPath();c.arc(540,300,99,0,Math.PI*2);c.fill();c.strokeStyle='#d7a64e';c.lineWidth=6;c.stroke();
 text(c,d.icon,540,300,155,110);rounded(c,609,344,88,88,44,'#173b43');text(c,d.avatar,653,389,76,59);c.restore();
 text(c,d.subtitle,540,479,860,35,'#287957',750);
 text(c,d.title,540,545,890,66,'#173b43',900);
 text(c,showName&&d.name?d.name+' · '+d.world:d.world,540,611,870,31,'#45615a',600);
 const n=d.stats.length,w=876/n;
 for(let i=0;i<n;i++){
  const x=102+i*w;rounded(c,x+7,668,w-14,186,24,'#e4ecdf');
  text(c,d.stats[i][0],x+w/2,734,w-44,64,'#245d4e',850);
  text(c,d.stats[i][1],x+w/2,803,w-32,30,'#34574c',650);
 }
 text(c,'Explore. Aprenda. Conquiste!',540,884,880,30,'#287957',750);
 text(c,'Você consegue superar esse desafio?',540,981,930,39,'#ffda80',750);
}

let current=null,file=null,blobUrl=null,generation=0;
function clearFile(){
 if(blobUrl)URL.revokeObjectURL(blobUrl);
 blobUrl=null;file=null;$('share-download').removeAttribute('href');$('share-download').setAttribute('aria-disabled','true');$('share-native').disabled=true;
}
function message(){
 const d=current,who=$('share-name').checked&&d.name?d.name+': ':'';
 const stats=d.stats.map(([value,label])=>value+' '+label.toLowerCase()).join(' · ');
 return who+d.title+' — '+d.subtitle+'! '+stats+'. Você consegue superar esse desafio? Venha jogar Tabuada Adventures!';
}
function link(){return new URL('.',location.href).href;}
function update(){
 const id=++generation;clearFile();$('share-status').textContent='Preparando imagem…';
 const canvas=$('share-canvas');
 try{
  drawAchievement(canvas,current,$('share-name').checked);
  canvas.setAttribute('aria-label',message());
  canvas.toBlob(blob=>{
   if(generation!==id)return;
   if(!blob){$('share-status').textContent='Não foi possível gerar a imagem.';return;}
   blobUrl=URL.createObjectURL(blob);
   const filename='tabuada-adventures-conquista.png';
   if(typeof File==='function')file=new File([blob],filename,{type:'image/png'});
   const a=$('share-download');a.href=blobUrl;a.download=filename;a.removeAttribute('aria-disabled');
   let supported=false;
   try{supported=!!file&&typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[file]});}catch{}
   $('share-native').hidden=!supported;$('share-native').disabled=!supported;
   $('share-status').textContent=supported?'Pronto para compartilhar.':'Baixe a imagem e compartilhe pelo aplicativo de sua preferência.';
  },'image/png');
 }catch{$('share-status').textContent='Não foi possível gerar a imagem neste dispositivo.';}
}
export function openAchievement(data){
 if(!data)return;
 stopVoice();current=data;$('share-name').checked=false;$('share-name').disabled=!data.name;
 const dialog=$('share-dialog');if(!dialog.open)dialog.showModal();update();
}
export function setupAchievementShare(){
 $('share-name').onchange=update;
 $('share-download').onclick=e=>{if(!blobUrl)e.preventDefault();};
 $('share-native').onclick=async()=>{
  if(!file)return;
  try{await navigator.share({files:[file],title:'Tabuada Adventures',text:message()+' '+link()});$('share-status').textContent='Compartilhamento concluído.';}
  catch(e){if(e.name!=='AbortError')$('share-status').textContent='Não foi possível compartilhar diretamente. Baixe a imagem e copie o convite.';}
 };
 $('share-copy').onclick=async()=>{
  const value=message()+' '+link();
  try{await navigator.clipboard.writeText(value);$('share-status').textContent='Convite e link copiados!';}
  catch{$('share-copy-text').hidden=false;$('share-copy-text').value=value;$('share-copy-text').focus();$('share-copy-text').select();$('share-status').textContent='Copie o texto selecionado.';}
 };
 $('share-dialog').addEventListener('close',()=>{generation++;clearFile();current=null;$('share-copy-text').hidden=true;});
}
