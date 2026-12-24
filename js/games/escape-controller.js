import {voiceInputHolding} from '../core/voice-commands.js';
import {renderRecommendation} from '../core/exploration.js';
import {openAchievement,victoryCard} from '../core/share.js';
import {narrateQuestion,narrateFeedback,narrateOutcome,stopVoice,voiceHolding} from '../core/voice.js';
import {activeScene} from '../core/shop.js';
import {playSound,playAnswerSound,timerSound,setMusicScene} from '../core/audio.js';
import {LEVELS,tablesLabel} from '../core/math-engine.js';
import {MAX_LIVES} from '../core/storage.js';
import {ESCAPE_TARGET,ERROR_SECONDS,newEscape,escapeGame,startEscapeRound,answerEscape,settleEscape,shrinkFraction} from './escape-engine.js';
import {drawExpressiveHead} from './escape-expressions.js';
import {drawEscape} from './escape-render.js';
import {fillConfetti,reducedMotion} from './board-animations.js';
const OPEN_TIME=1.55,FEEDBACK_TIME=1.65,TIMEOUT_FEEDBACK=3.2;
export function createEscape({profile,persist,updateHeader,chooseAdventure}){
 const $=id=>document.getElementById(id),canvas=$('escape-canvas');
 let visible=false,frame=0,lastTime=0,checkpoint=0,transition=0,shownShrink=0,clock=0,renderedQuestion=null,renderedPhase=null;
 const level=()=>profile().escapeLevel??0,current=()=>escapeGame(profile(),level());
 const text=(id,value)=>{const e=$(id),v=String(value);if(e.textContent!==v)e.textContent=v;};
 function save(){persist();updateHeader();}
 function renderLevels(){
  const host=$('escape-levels'),p=profile();host.replaceChildren();
  LEVELS.forEach((l,i)=>{const b=document.createElement('button');b.className='level'+(i===level()?' selected':'');b.setAttribute('aria-pressed',String(i===level()));
   const icon=document.createElement('span');icon.className='level-symbol';icon.textContent=l.icon;
   const t=document.createElement('span'),name=document.createElement('b'),small=document.createElement('small');name.textContent=l.name;small.textContent='Tabuadas '+tablesLabel(l.tables);t.append(name,small);b.append(icon,t);
   if(p.escapeCompleted?.[i]){const medal=document.createElement('span');medal.className='check';medal.textContent='🏅';b.append(medal);}
   b.onclick=()=>{pause();p.escapeLevel=i;show();};host.append(b);
  });
 }
 function sync(){
  const g=current(),p=profile(),l=level(),pending=g.phase==='opening'||g.phase==='feedback';
  narrateQuestion('escape',g);narrateOutcome('escape',g);
  setMusicScene('escape',!['paused','won','lost'].includes(g.phase),g.phase==='active'?g.remaining:null,g.duration||10);
  const room=Math.min(ESCAPE_TARGET,g.escaped+(g.phase==='opening'?0:1));
  text('escape-room','Sala '+room+' de '+ESCAPE_TARGET);
  text('escape-world',activeScene(p).id==='classic'?LEVELS[l].world:activeScene(p).name);
  text('escape-timer',Math.ceil(Math.max(0,g.remaining))+'s');
  $('escape-time-fill').style.width=Math.max(0,g.remaining/g.duration*100)+'%';
  $('escape-timer').classList.toggle('timer-danger',g.remaining<=5&&g.phase==='active');
  text('escape-life-count',g.lives+'/'+MAX_LIVES+' vidas');text('escape-lives',Array.from({length:MAX_LIVES},(_,i)=>i<g.lives?'♥':'♡').join(' '));
  text('escape-count',g.escaped+'/'+ESCAPE_TARGET);text('escape-score',g.score);text('escape-streak',g.streak);
  $('escape-progress').style.width=g.escaped/ESCAPE_TARGET*100+'%';$('escape-pause').disabled=!['active','opening','feedback'].includes(g.phase);
  const overlay=$('escape-overlay');overlay.hidden=g.phase==='active'||pending;
  if(!overlay.hidden){
   if(g.phase==='won'){text('escape-overlay-icon','🏆');text('escape-overlay-title','Você escapou!');text('escape-overlay-message','As '+ESCAPE_TARGET+' salas foram desbloqueadas!');text('escape-action',l<3?'Próximo nível':'Jogar novamente');}
   else if(g.phase==='lost'){text('escape-overlay-icon','💔');text('escape-overlay-title','Suas vidas acabaram!');text('escape-overlay-message',g.feedback?g.feedback.operation+' = '+g.feedback.result+'. Tente outra vez!':'Tente novamente!');text('escape-action','Tentar novamente');}
   else if(g.phase==='paused'){text('escape-overlay-icon','⏸');text('escape-overlay-title','Aventura pausada');text('escape-overlay-message','Seu tempo e progresso estão salvos.');text('escape-action','Continuar');}
   else{text('escape-overlay-icon','🔑');text('escape-overlay-title',g.escaped?'Próxima sala':'Encontre a saída!');text('escape-overlay-message','Resolva as multiplicações antes que as paredes se fechem.');text('escape-action',g.escaped?'Continuar':'Entrar na sala');}
  }
  const terminal=g.phase==='won'||g.phase==='lost';
  $('escape-end').hidden=!terminal||!!g.ended;
  $('escape-share').hidden=g.phase!=='won';
  renderRecommendation($('escape-recommend'),p,'escape',l,g.phase==='won',chooseAdventure);
  if(terminal){text('escape-action',g.ended?'Nova partida':'Jogar novamente');if(g.ended){text('escape-overlay-title','Partida encerrada');text('escape-overlay-message','Resultado salvo. Escolha outra aventura ou inicie nova partida.');}}
  const sad=g.phase==='lost'&&g.feedback?.timeout&&!g.ended;
  $('escape-sad-face').hidden=!sad;$('escape-overlay-icon').hidden=!!sad;
  if(sad){const face=$('escape-sad-face').getContext('2d');face.clearRect(0,0,112,112);drawExpressiveHead(face,56,65,p.avatar,'sad');text('escape-overlay-title','Tempo esgotado!');text('escape-overlay-message','Você não conseguiu escapar da sala. '+g.feedback.operation+' = '+g.feedback.result+'.');}
  text('escape-question',g.question?g.question.a+' × '+g.question.b+' = ?':'Prepare-se!');
  const host=$('escape-answers');
  if(renderedQuestion!==g.question||renderedPhase!==g.phase){
   host.replaceChildren();
   for(const v of g.question?.options||[]){const b=document.createElement('button');b.className='answer escape-answer';b.textContent=v;b.disabled=g.phase!=='active';b.onclick=()=>submit(v);if(pending&&v===g.feedback.result)b.classList.add('answer-correct');if(pending&&v===g.feedback.value&&!g.feedback.correct)b.classList.add('answer-incorrect');host.append(b);}
   renderedQuestion=g.question;renderedPhase=g.phase;
  }
  const feedback=$('escape-feedback');feedback.hidden=!pending;
  if(pending){feedback.className='escape-feedback '+(g.feedback.correct?'good':'bad');text('escape-feedback',g.feedback.correct?'🔓 Porta aberta! '+g.feedback.operation+' = '+g.feedback.result:g.feedback.timeout?'⏳ Tempo esgotado! Você não conseguiu escapar da sala. −1 vida · '+g.feedback.operation+' = '+g.feedback.result:'−1 vida · '+g.feedback.operation+' = '+g.feedback.result+(g.feedback.resetRoom?' · Sala reiniciada':' · −'+ERROR_SECONDS+'s'));}
  const progress=g.phase==='opening'?Math.min(1,transition/OPEN_TIME):0;
  drawEscape(canvas,g,l,p.avatar,shownShrink,reducedMotion()&&g.phase==='opening'?1:progress,reducedMotion()?0:clock,activeScene(p));
 }
 function prepare(){const g=current();if(g.phase==='ready')startEscapeRound(g,level(),profile().stats);lastTime=performance.now();checkpoint=0;save();sync();}
 function pause(){
  stopVoice('escape');
  if(!visible)return;const g=current();if(g.phase==='active')g.phase='paused';else if(g.phase==='opening'||g.phase==='feedback')settleEscape(g);
  transition=0;shownShrink=shrinkFraction(g);save();sync();
 }
 function action(){
  let g=current();const p=profile();
  if(g.phase==='won'||g.phase==='lost'){
   p.escapeGames[level()]=newEscape();
   g=current();renderLevels();$('escape-confetti').replaceChildren();
  }
  if(g.phase==='paused')g.phase='active';
  if(g.phase==='ready')startEscapeRound(g,level(),p.stats);
  transition=0;lastTime=performance.now();checkpoint=0;shownShrink=shrinkFraction(g);playSound('start');save();sync();
 }
 function submit(value){
  const g=current();if(!visible||g.phase!=='active')return;
  const f=answerEscape(g,profile(),level(),value);if(!f)return;playAnswerSound(f,{door:true});narrateFeedback('escape',f,g.phase);
  transition=0;checkpoint=0;lastTime=performance.now();save();sync();
 }
 function tick(now){
  if(!visible)return;
  const raw=Math.max(0,(now-lastTime)/1000);lastTime=now;clock+=Math.min(raw,.1);const g=current();
  if(g.phase==='active'&&!document.hidden){
   if(!voiceHolding('escape')&&!voiceInputHolding()&&!document.getElementById('mic-guide-dialog')?.open)g.remaining=Math.max(0,g.remaining-raw);
   if(g.remaining<=0)submit(null);
   else{if(!voiceHolding('escape')&&!voiceInputHolding()&&!document.getElementById('mic-guide-dialog')?.open)timerSound(g);checkpoint+=raw;if(checkpoint>=1){checkpoint=0;persist();}}
  }else if(['opening','feedback'].includes(g.phase)&&!document.hidden&&!voiceHolding('escape')&&!voiceInputHolding()&&!document.getElementById('mic-guide-dialog')?.open){
   transition+=raw;
   if(transition>=(g.phase==='opening'?OPEN_TIME:g.feedback?.timeout?TIMEOUT_FEEDBACK:FEEDBACK_TIME)){
    const go=settleEscape(g);transition=0;shownShrink=shrinkFraction(g);
    if(go)prepare();else{save();if(g.phase==='won'){playSound('victory');fillConfetti($('escape-confetti'));renderLevels();}else if(g.phase==='lost')playSound('lost');}
   }
  }
  const target=shrinkFraction(g);shownShrink=reducedMotion()?target:shownShrink+(target-shownShrink)*Math.min(1,raw*9);
  sync();frame=requestAnimationFrame(tick);
 }
 $('escape-share').onclick=()=>openAchievement(victoryCard(profile(),current(),'escape',level()));
 $('escape-end').onclick=()=>{const g=current();if(!['won','lost'].includes(g.phase))return;g.ended=true;$('escape-confetti').replaceChildren();save();sync();};
 $('escape-action').onclick=action;$('escape-pause').onclick=pause;
 $('escape-reset').onclick=()=>{pause();$('escape-reset-dialog').showModal();};
 $('escape-confirm-reset').onclick=()=>{$('escape-reset-dialog').close();profile().escapeGames[level()]=newEscape();transition=0;shownShrink=0;$('escape-confetti').replaceChildren();save();sync();};
 document.addEventListener('keydown',e=>{
  if(!visible||current().phase!=='active'||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'')||e.repeat)return;
  const index=Number(e.key)-1;if(/^[1-4]$/.test(e.key)){e.preventDefault();submit(current().question.options[index]);}
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 window.addEventListener('blur',()=>{if(visible&&current().phase==='active')pause();});
 window.addEventListener('pagehide',pause);
 function show(){
  const p=profile();p.escapeLevel??=0;const g=current();if(g.phase==='active')g.phase='paused';else if(g.phase==='opening'||g.phase==='feedback')settleEscape(g);
  visible=true;cancelAnimationFrame(frame);lastTime=performance.now();transition=0;shownShrink=shrinkFraction(g);renderedQuestion=null;renderedPhase=null;
  $('escape-confetti').replaceChildren();renderLevels();save();sync();frame=requestAnimationFrame(tick);
 }
 function hide(){if(visible){pause();visible=false;cancelAnimationFrame(frame);}}
 return {show,hide,pause,getState:current};
}
