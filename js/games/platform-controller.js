import {voiceInputHolding} from '../core/voice-commands.js';
import {renderRecommendation} from '../core/exploration.js';
import {openAchievement,victoryCard} from '../core/share.js';
import {questionText,narrateQuestion,narrateFeedback,narrateOutcome,stopVoice,voiceHolding} from '../core/voice.js';
import {activeScene} from '../core/shop.js';
import {playSound,playAnswerSound,timerSound,setMusicScene} from '../core/audio.js';
import {LEVELS,tablesLabel} from '../core/math-engine.js';
import {MAX_LIVES} from '../core/storage.js';
import {TARGET,ROUND_TIME,freshPlatform,platformGame,startRound,jump,stepPhysics,touchedOption,answerPlatform} from './platform-engine.js';
import {drawPlatform} from './platform-render.js';
import {fillConfetti,reducedMotion} from './board-animations.js';
export function createPlatform({profile,persist,updateHeader,chooseAdventure}){
 const $=id=>document.getElementById(id),canvas=$('platform-canvas');
 let visible=false,frame=0,lastTime=0,checkpoint=0,between=0,clock=0;
 const held=new Set();let jumpQueued=false,voiceDir=null,voiceUntil=0;
 const level=()=>profile().platformLevel??0;
 const current=()=>platformGame(profile(),level());
 function text(id,value){const e=$(id),v=String(value);if(e.textContent!==v)e.textContent=v;}
 function save(){persist();updateHeader();}
 function release(){held.clear();jumpQueued=false;voiceDir=null;voiceUntil=0;document.querySelectorAll('[data-platform-control]').forEach(b=>b.classList.remove('held'));}
 function sync(){
  const g=current(),p=profile(),l=level();
  const label=g.question?questionText(g.question,'platform').join(' '):'Cenário do jogo. Use os controles de movimento.';
  if(canvas.getAttribute('aria-label')!==label)canvas.setAttribute('aria-label',label);
  narrateQuestion('platform',g);narrateOutcome('platform',g);
  setMusicScene('platform',!['paused','won','lost'].includes(g.phase),g.phase==='active'?g.remaining:null,g.duration||10);
  text('platform-world',activeScene(p).id==='classic'?LEVELS[l].world:activeScene(p).name);
  text('platform-question',g.question&&g.phase!=='ready'?g.question.a+' × '+g.question.b+' = ?':'Prepare-se!');
  text('platform-timer',Math.max(0,Math.ceil(g.remaining))+'s');
  $('platform-timer-fill').style.width=Math.max(0,g.remaining/ROUND_TIME*100)+'%';
  $('platform-timer').classList.toggle('timer-danger',g.remaining<=3&&g.phase==='active');
  text('platform-score',g.score);text('platform-count',g.hits+'/'+TARGET);text('platform-streak',g.streak);
  $('platform-progress-fill').style.width=g.hits/TARGET*100+'%';
  text('platform-lives',Array.from({length:MAX_LIVES},(_,i)=>i<g.lives?'♥':'♡').join(' '));
  text('platform-life-count',g.lives+'/'+MAX_LIVES+' vidas');
  $('platform-pause').disabled=!['active','between'].includes(g.phase);
  const overlay=$('platform-overlay'),active=g.phase==='active'||g.phase==='between';
  overlay.hidden=active;
  if(!active){
   const title=$('platform-overlay-title'),msg=$('platform-overlay-message'),action=$('platform-action'),icon=$('platform-overlay-icon');
   if(g.phase==='won'){icon.textContent='🏆';title.textContent='Aventura concluída!';msg.textContent='Você acertou '+TARGET+' desafios!';action.textContent=l<3?'Próximo nível':'Jogar novamente';}
   else if(g.phase==='lost'){icon.textContent='💔';title.textContent='Suas vidas acabaram!';msg.textContent=g.feedback?g.feedback.operation+' = '+g.feedback.result+'. Você consegue na próxima!':'Tente novamente!';action.textContent='Tentar novamente';}
   else if(g.phase==='paused'){icon.textContent='⏸';title.textContent='Pausa';msg.textContent='Seu tempo e progresso estão salvos.';action.textContent='Continuar';}
   else{icon.textContent=p.avatar;title.textContent=g.hits?'Próximo desafio':'Preparado para a aventura?';msg.textContent='Acerte 10 desafios. Você tem 10 segundos por pergunta!';action.textContent=g.hits?'Continuar':'Começar aventura';}
  }
  const terminal=g.phase==='won'||g.phase==='lost';
  $('platform-end').hidden=!terminal||!!g.ended;
  $('platform-share').hidden=g.phase!=='won';
  renderRecommendation($('platform-recommend'),p,'platform',l,g.phase==='won',chooseAdventure);
  if(terminal){text('platform-action',g.ended?'Nova partida':'Jogar novamente');if(g.ended){text('platform-overlay-title','Partida encerrada');text('platform-overlay-message','Resultado salvo. Escolha outra aventura ou inicie nova partida.');}}
  const f=$('platform-feedback');
  f.hidden=g.phase!=='between';
  if(!f.hidden){f.className='platform-feedback '+(g.feedback.correct?'good':'bad');text('platform-feedback',(g.feedback.correct?'✓ Muito bem!':g.feedback.timeout?'⏳ Tempo esgotado!':'✕ Tente novamente!')+'  '+g.feedback.operation+' = '+g.feedback.result+(g.feedback.correct?' · +1 🪙':' · −1 vida'));}
  drawPlatform(canvas,g,l,p.avatar,reducedMotion()?0:clock,held.has('left')||held.has('right'),activeScene(p));
 }
 function renderLevels(){
  const host=$('platform-levels'),p=profile();host.replaceChildren();
  LEVELS.forEach((l,i)=>{const b=document.createElement('button');b.className='level'+(i===level()?' selected':'');b.setAttribute('aria-pressed',String(i===level()));
   const icon=document.createElement('span');icon.className='level-symbol';icon.textContent=l.icon;const t=document.createElement('span'),name=document.createElement('b'),small=document.createElement('small');name.textContent=l.name;small.textContent='Tabuadas '+tablesLabel(l.tables);t.append(name,small);b.append(icon,t);
   if(p.platformCompleted?.[i]){const badge=document.createElement('span');badge.className='check';badge.textContent='🏅';b.append(badge);}
   b.onclick=()=>{pause();p.platformLevel=i;show();};host.append(b);
  });
 }
 function pause(){
  stopVoice('platform');
  if(!visible)return;
  const g=current();if(g.phase==='active')g.phase='paused';
  else if(g.phase==='between'){g.phase='ready';g.question=null;g.remaining=ROUND_TIME;}
  release();save();sync();
 }
 function action(){
  const p=profile();let g=current();
  if(g.phase==='paused'){g.phase='active';}
  else if(g.phase==='won'||g.phase==='lost'){
   p.platformGames[level()]=freshPlatform();
   g=current();if(g.phase==='ready')startRound(g,level(),p.stats);else if(g.phase==='paused')g.phase='active';
   renderLevels();$('platform-confetti').replaceChildren();
  }
  else startRound(g,level(),p.stats);
  between=0;checkpoint=0;lastTime=performance.now();release();playSound('start');save();sync();canvas.focus({preventScroll:true});
 }
 function processAnswer(value){
  const g=current(),f=answerPlatform(g,profile(),level(),value);if(!f)return;playAnswerSound(f);narrateFeedback('platform',f,g.phase);
  release();between=1.45;checkpoint=0;save();sync();
  if(g.phase==='won'){playSound('victory',.65);fillConfetti($('platform-confetti'));renderLevels();}else if(g.phase==='lost')playSound('lost',1.2);
 }
 function tick(now){
  if(!visible)return;
  const raw=Math.max(0,(now-lastTime)/1000);lastTime=now;const g=current();clock+=Math.min(raw,.1);
  if(g.phase==='active'&&!document.hidden){
   if(!voiceHolding('platform')&&!voiceInputHolding()&&!document.getElementById('mic-guide-dialog')?.open)g.remaining=Math.max(0,g.remaining-raw);
   if(g.remaining<=0)processAnswer(null);
   else{
    if(!voiceHolding('platform')&&!voiceInputHolding()&&!document.getElementById('mic-guide-dialog')?.open)timerSound(g);if(jumpQueued){if(jump(g.actor))playSound('jump');jumpQueued=false;}
    if(now>=voiceUntil)voiceDir=null;const dir=(held.has('right')?1:0)-(held.has('left')?1:0)||(voiceDir==='right'?1:voiceDir==='left'?-1:0);
    const oldX=g.actor.x;let dt=Math.min(raw,.12);
    while(dt>0&&g.phase==='active'){const part=Math.min(dt,1/120);stepPhysics(g.actor,dir,part);dt-=part;const hit=touchedOption(g);if(hit!==null){processAnswer(hit);break;}}
    if(g.phase==='active'&&g.actor.grounded&&Math.abs(g.actor.x-oldX)>.1)playSound('step');
    checkpoint+=raw;if(checkpoint>=1&&g.phase==='active'){checkpoint=0;persist();}
   }
  }else if(g.phase==='between'&&!document.hidden&&!voiceHolding('platform')&&!voiceInputHolding()&&!document.getElementById('mic-guide-dialog')?.open){
   between-=raw;if(between<=0){startRound(g,level(),profile().stats);lastTime=now;checkpoint=0;save();}
  }
  sync();frame=requestAnimationFrame(tick);
 }
 const keys={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowUp:'jump',w:'jump',W:'jump',' ':'jump'};
 function canControl(){return visible&&current().phase==='active'&&!document.querySelector('dialog[open]');}
 document.addEventListener('keydown',e=>{const key=keys[e.key];if(!key||!canControl()||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'')||(e.key===' '&&/BUTTON|SUMMARY/.test(e.target?.tagName||'')))return;e.preventDefault();if(key==='jump'){if(!e.repeat)jumpQueued=true;}else held.add(key);});
 document.addEventListener('keyup',e=>{const key=keys[e.key];if(key)held.delete(key);});
 document.querySelectorAll('[data-platform-control]').forEach(b=>{
  const key=b.dataset.platformControl;
  b.addEventListener('pointerdown',e=>{if(!canControl())return;e.preventDefault();b.setPointerCapture?.(e.pointerId);b.classList.add('held');if(key==='jump')jumpQueued=true;else held.add(key);});
  const up=()=>{held.delete(key);b.classList.remove('held');};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);
  b.addEventListener('click',e=>{if(e.detail===0&&canControl()){if(key==='jump')jumpQueued=true;else{held.add(key);setTimeout(()=>held.delete(key),180);}}});
 });
 $('platform-share').onclick=()=>openAchievement(victoryCard(profile(),current(),'platform',level()));
 $('platform-end').onclick=()=>{const g=current();if(!['won','lost'].includes(g.phase))return;g.ended=true;$('platform-confetti').replaceChildren();save();sync();};
 $('platform-action').onclick=action;$('platform-pause').onclick=pause;
 $('platform-reset').onclick=()=>{pause();$('platform-reset-dialog').showModal();};
 $('platform-confirm-reset').onclick=()=>{$('platform-reset-dialog').close();profile().platformGames[level()]=freshPlatform();$('platform-confetti').replaceChildren();save();sync();};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 window.addEventListener('blur',()=>{if(visible&&current().phase==='active')pause();});
 window.addEventListener('pagehide',pause);
 function show(){
  const p=profile();p.platformLevel??=0;const g=current();
  if(g.phase==='active')g.phase='paused';if(g.phase==='between'){g.phase='ready';g.question=null;g.remaining=ROUND_TIME;}
  release();$('platform-confetti').replaceChildren();visible=true;cancelAnimationFrame(frame);lastTime=performance.now();renderLevels();save();sync();frame=requestAnimationFrame(tick);
 }
 function hide(){if(visible){pause();visible=false;cancelAnimationFrame(frame);release();}}
 function voiceMove(dir){if(!canControl())return false;if(dir==='stop-move'){voiceDir=null;voiceUntil=0;return true;}if(dir==='jump'){jumpQueued=true;return true;}if(!['left','right'].includes(dir))return false;voiceDir=dir;voiceUntil=performance.now()+650;return true;}
 return {show,hide,pause,getState:current,voiceMove};
}
