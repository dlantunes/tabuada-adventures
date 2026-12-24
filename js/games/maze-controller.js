import {voiceInputHolding} from '../core/voice-commands.js';
import {renderRecommendation} from '../core/exploration.js';
import {openAchievement,victoryCard} from '../core/share.js';
import {questionText,narrateQuestion,narrateFeedback,narrateOutcome,stopVoice,voiceHolding} from '../core/voice.js';
import {activeScene} from '../core/shop.js';
import {playSound,playAnswerSound,timerSound,setMusicScene} from '../core/audio.js';
import {LEVELS,tablesLabel} from '../core/math-engine.js';
import {MAX_LIVES} from '../core/storage.js';
import {MAZE_TARGET,newMaze,mazeGame,startMazeRound,generateMaze,moveMaze,touchedMazeOption,answerMaze,nextMazeRound} from './maze-engine.js';
import {drawMaze} from './maze-render.js';
import {fillConfetti,reducedMotion} from './board-animations.js';
const STEP=135,FEEDBACK=1.6;
export function createMaze({profile,persist,updateHeader,chooseAdventure}){
 const $=id=>document.getElementById(id),canvas=$('maze-canvas');
 const preview=generateMaze([1,2,3,4,5]);
 let visible=false,frame=0,lastTime=0,checkpoint=0,transition=0,move=null,nextMove=0;
 let held=new Set();
 const level=()=>profile().mazeLevel??0,current=()=>mazeGame(profile(),level());
 const text=(id,value)=>{const e=$(id),v=String(value);if(e.textContent!==v)e.textContent=v;};
 function save(){persist();updateHeader();}
 function release(){held.clear();document.querySelectorAll('[data-maze-control]').forEach(b=>b.classList.remove('held'));}
 function renderLevels(){
  const host=$('maze-levels'),p=profile();host.replaceChildren();
  LEVELS.forEach((l,i)=>{const b=document.createElement('button');b.className='level'+(i===level()?' selected':'');b.setAttribute('aria-pressed',String(i===level()));
   const icon=document.createElement('span');icon.className='level-symbol';icon.textContent=l.icon;const t=document.createElement('span'),name=document.createElement('b'),small=document.createElement('small');name.textContent=l.name;small.textContent='Tabuadas '+tablesLabel(l.tables);t.append(name,small);b.append(icon,t);
   if(p.mazeCompleted?.[i]){const badge=document.createElement('span');badge.className='check';badge.textContent='🏅';b.append(badge);}
   b.onclick=()=>{pause();p.mazeLevel=i;show();};host.append(b);
  });
 }
 function sync(now=performance.now()){
  const g=current(),p=profile(),l=level(),active=g.phase==='active'||g.phase==='between';
  const label=g.question?questionText(g.question,'maze').join(' '):'Cenário do jogo. Use os controles de movimento.';
  if(canvas.getAttribute('aria-label')!==label)canvas.setAttribute('aria-label',label);
  narrateQuestion('maze',g);narrateOutcome('maze',g);
  setMusicScene('maze',!['paused','won','lost'].includes(g.phase),g.phase==='active'?g.remaining:null,g.duration||10);
  text('maze-world',activeScene(p).id==='classic'?LEVELS[l].world:activeScene(p).name);text('maze-round','Rodada '+g.round);
  text('maze-question',g.question?g.question.a+' × '+g.question.b+' = ?':'Prepare-se!');
  text('maze-timer',Math.ceil(Math.max(0,g.remaining))+'s');$('maze-timer').classList.toggle('timer-danger',g.remaining<=5&&g.phase==='active');
  $('maze-time-fill').style.width=Math.max(0,g.remaining/g.duration*100)+'%';
  text('maze-lives',Array.from({length:MAX_LIVES},(_,i)=>i<g.lives?'♥':'♡').join(' '));text('maze-life-count',g.lives+'/'+MAX_LIVES+' vidas');
  text('maze-count',g.hits+'/'+MAZE_TARGET);text('maze-score',g.score);text('maze-streak',g.streak);$('maze-progress').style.width=g.hits/MAZE_TARGET*100+'%';
  $('maze-pause').disabled=!active;
  $('maze-overlay').hidden=active;
  if(!active){
   if(g.phase==='won'){text('maze-overlay-icon','🏆');text('maze-overlay-title','Labirinto concluído!');text('maze-overlay-message','Você encontrou as '+MAZE_TARGET+' respostas corretas!');text('maze-action',l<3?'Próximo nível':'Jogar novamente');}
   else if(g.phase==='lost'){text('maze-overlay-icon','💔');text('maze-overlay-title','Suas vidas acabaram!');text('maze-overlay-message',g.feedback?g.feedback.operation+' = '+g.feedback.result+'. Você consegue na próxima!':'Tente novamente!');text('maze-action','Tentar novamente');}
   else if(g.phase==='paused'){text('maze-overlay-icon','⏸');text('maze-overlay-title','Aventura pausada');text('maze-overlay-message','O labirinto, a posição e o tempo estão salvos.');text('maze-action','Continuar');}
   else{text('maze-overlay-icon','🧩');text('maze-overlay-title',g.round>1?'Novo labirinto':'Encontre a resposta!');text('maze-overlay-message','Use as setas para encontrar a resposta correta entre cinco valores.');text('maze-action',g.round>1?'Continuar':'Começar aventura');}
  }
  const terminal=g.phase==='won'||g.phase==='lost';
  $('maze-end').hidden=!terminal||!!g.ended;
  $('maze-share').hidden=g.phase!=='won';
  renderRecommendation($('maze-recommend'),p,'maze',l,g.phase==='won',chooseAdventure);
  if(terminal){text('maze-action',g.ended?'Nova partida':'Jogar novamente');if(g.ended){text('maze-overlay-title','Partida encerrada');text('maze-overlay-message','Resultado salvo. Escolha outra aventura ou inicie nova partida.');}}
  const f=$('maze-feedback');f.hidden=g.phase!=='between';
  if(!f.hidden){f.className='maze-feedback '+(g.feedback.correct?'good':'bad');text('maze-feedback',(g.feedback.correct?'✓ Muito bem!':g.feedback.timeout?'⏳ Tempo esgotado!':'✕ Tente novamente!')+' '+g.feedback.operation+' = '+g.feedback.result+(g.feedback.correct?' · +1 🪙':' · −1 vida'));}
  document.querySelectorAll('[data-maze-control]').forEach(b=>{b.disabled=g.phase!=='active';});
  drawMaze(canvas,g,l,p.avatar,move,now,preview,activeScene(p));
 }
 function pause(){
  stopVoice('maze');
  if(!visible)return;const g=current();if(g.phase==='active')g.phase='paused';else if(g.phase==='between')nextMazeRound(g);
  release();move=null;transition=0;save();sync();
 }
 function begin(){let g=current(),p=profile();
  if(g.phase==='won'||g.phase==='lost'){
   p.mazeGames[level()]=newMaze();
   g=current();renderLevels();$('maze-confetti').replaceChildren();
  }
  if(g.phase==='paused')g.phase='active';else if(g.phase==='ready')startMazeRound(g,level(),p.stats);
  release();move=null;nextMove=0;checkpoint=0;transition=0;lastTime=performance.now();playSound('start');save();sync();canvas.focus({preventScroll:true});if(!document.body.classList.contains('compact-play')&&window.innerWidth<=700)$('maze-shell').scrollIntoView({block:'start',behavior:'instant'});
 }
 function submit(value){
  const g=current(),f=answerMaze(g,profile(),level(),value);if(!f)return;playAnswerSound(f);narrateFeedback('maze',f,g.phase);
  transition=0;checkpoint=0;release();save();sync();
  if(g.phase==='won'){playSound('victory',.65);fillConfetti($('maze-confetti'));renderLevels();}else if(g.phase==='lost')playSound('lost',1.2);
 }
 function tryMove(dir,now){
  if(!canControl()||now<nextMove)return;
  const g=current(),from=g.player;nextMove=now+STEP;
  if(!moveMaze(g,dir))return;playSound('step');
  move=reducedMotion()?null:{from,to:g.player,at:now,duration:STEP-10};
  const hit=touchedMazeOption(g);if(hit!==null)submit(hit);
 }
 function canControl(){return visible&&current().phase==='active'&&!document.querySelector('dialog[open]');}
 function tick(now){
  if(!visible)return;const raw=Math.max(0,(now-lastTime)/1000);lastTime=now;const g=current();
  if(move&&now-move.at>=move.duration)move=null;
  if(g.phase==='active'&&!document.hidden){
   if(!voiceHolding('maze')&&!voiceInputHolding()&&!document.getElementById('mic-guide-dialog')?.open)g.remaining=Math.max(0,g.remaining-raw);
   if(g.remaining<=0)submit(null);
   else{if(!voiceHolding('maze')&&!voiceInputHolding()&&!document.getElementById('mic-guide-dialog')?.open)timerSound(g);const dir=[...held].at(-1);if(dir)tryMove(dir,now);if(g.phase==='active'){checkpoint+=raw;if(checkpoint>=1){checkpoint=0;persist();}}}
  }else if(g.phase==='between'&&!document.hidden&&!voiceHolding('maze')&&!voiceInputHolding()&&!document.getElementById('mic-guide-dialog')?.open){
   transition+=raw;if(transition>=FEEDBACK){nextMazeRound(g);startMazeRound(g,level(),profile().stats);transition=0;move=null;nextMove=0;lastTime=now;checkpoint=0;save();}
  }
  sync(now);frame=requestAnimationFrame(tick);
 }
 const keys={ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right'};
 document.addEventListener('keydown',e=>{const dir=keys[e.key];if(!dir||!canControl()||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||''))return;e.preventDefault();if(!e.repeat){held.delete(dir);held.add(dir);tryMove(dir,performance.now());}});
 document.addEventListener('keyup',e=>{const dir=keys[e.key];if(dir)held.delete(dir);});
 document.querySelectorAll('[data-maze-control]').forEach(b=>{
  const dir=b.dataset.mazeControl;
  b.addEventListener('pointerdown',e=>{if(!canControl())return;e.preventDefault();b.setPointerCapture?.(e.pointerId);held.delete(dir);held.add(dir);b.classList.add('held');tryMove(dir,performance.now());});
  const up=()=>{held.delete(dir);b.classList.remove('held');};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);
  b.addEventListener('click',e=>{if(e.detail===0&&canControl())tryMove(dir,performance.now());});
 });
 $('maze-share').onclick=()=>openAchievement(victoryCard(profile(),current(),'maze',level()));
 $('maze-end').onclick=()=>{const g=current();if(!['won','lost'].includes(g.phase))return;g.ended=true;$('maze-confetti').replaceChildren();save();sync();};
 $('maze-action').onclick=begin;$('maze-pause').onclick=pause;$('maze-reset').onclick=()=>{pause();$('maze-reset-dialog').showModal();};
 $('maze-confirm-reset').onclick=()=>{$('maze-reset-dialog').close();profile().mazeGames[level()]=newMaze();move=null;release();$('maze-confetti').replaceChildren();save();sync();};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});window.addEventListener('blur',()=>{if(visible&&current().phase==='active')pause();});window.addEventListener('pagehide',pause);
 function show(){
  const p=profile();p.mazeLevel??=0;const g=current();if(g.phase==='active')g.phase='paused';else if(g.phase==='between')nextMazeRound(g);
  visible=true;cancelAnimationFrame(frame);release();move=null;transition=0;nextMove=0;lastTime=performance.now();$('maze-confetti').replaceChildren();renderLevels();save();sync();frame=requestAnimationFrame(tick);
 }
 function hide(){if(visible){pause();visible=false;cancelAnimationFrame(frame);release();}}
 function voiceMove(dir){if(!canControl())return false;if(dir==='stop-move'){release();return true;}if(!['up','down','left','right'].includes(dir))return false;tryMove(dir,performance.now());return true;}
 return {show,hide,pause,getState:current,voiceMove};
}
