import {ADVENTURES,renderRecommendation} from './core/exploration.js';
import {setupAchievementShare,openAchievement,victoryCard,progressCard} from './core/share.js';
import {availableVoices,voiceSupported,voicePreferences,configureVoice,speakVoice,stopVoice,questionText,narrateQuestion,narrateFeedback,narrateOutcome,voiceHolding} from './core/voice.js';
import {setupLibrasGuide,guideText} from './core/libras-guide.js';
import {setupPWA} from './core/pwa.js';
import {dateKey,missionStatus,MEDALS} from './core/rewards.js';
import {createRewards} from './core/rewards-ui.js';
import {installGameTouchProtection} from './core/touch-controls.js';
import {FREE_HEROES,activeScene} from './core/shop.js';
import {createShop} from './core/shop-ui.js';
import {setupLandscape,isCompact,isOrientationBlocked} from './core/landscape.js';
import {LEVELS,tablesLabel} from './core/math-engine.js';
import {load,save,newProfile,freshGame,ensureLives,MAX_LIVES} from './core/storage.js';
import {roll,answer,next,FINISH,BONUSES,BOARD_TIME,preparePenalty,turnPreview} from './games/board-game.js';
import {animateDice,animateMovement,fillConfetti,reducedMotion} from './games/board-animations.js';
import {createPlatform} from './games/platform-controller.js';
import {createEscape} from './games/escape-controller.js';
import {createMaze} from './games/maze-controller.js';
import {playSound,playAnswerSound,configureSound,soundPreferences,soundSupported,attachSoundUnlock,unlockSound,timerSound,setMusicScene} from './core/audio.js';
const $=id=>document.getElementById(id), state=load();
setupAchievementShare();
const avatars=FREE_HEROES;let chosen=avatars[0],view='game',busy=false,toastTimer=null;
const profile=()=>state.profiles.find(p=>p.id===state.active);
const game=()=>profile().games[profile().level]||=(freshGame());
const observedMedals=new Map(state.profiles.map(p=>[p.id,new Set(Object.keys(p.rewards?.medals||{}))]));
let medalToastTimer;
function showNewMedals(){
 const p=profile(),known=observedMedals.get(p.id)||new Set(),earned=Object.keys(p.rewards?.medals||{}),fresh=earned.filter(id=>!known.has(id));
 observedMedals.set(p.id,new Set(earned));
 if(!fresh.length)return;
 const toast=$('medal-toast'),m=MEDALS.find(item=>item.id===fresh[0]);
 toast.textContent='🏅 '+(fresh.length===1?'Conquista desbloqueada: '+m.name:fresh.length+' novas conquistas!');toast.hidden=false;
 clearTimeout(medalToastTimer);medalToastTimer=setTimeout(()=>{toast.hidden=true},3500);
}
const persist=()=>{showNewMedals();const saved=save(state);$('storage-warning').hidden=saved;return saved;};
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function button(label,cls,action){const b=element('button',cls,label);b.type='button';b.addEventListener('click',action);return b;}
function put(parent,tag,cls,text){const el=element(tag,cls,text);parent.append(el);return el;}
const lockedControls=['compact-menu-btn','nav-game','nav-platform','nav-escape','nav-maze','nav-shop','nav-rewards','nav-stats','sound-btn','pwa-btn','pwa-rotate-btn','profile-btn','restart-btn','help-btn','compact-help-btn'];
function setBusy(value){
 busy=value;
 for(const id of lockedControls)$(id).disabled=value;
 for(const b of document.querySelectorAll('#levels button,#turn-content button'))b.disabled=value;
 $('map').setAttribute('aria-busy',String(value));
}
function updatePosition(pos){
 $('position-label').textContent='Casa '+pos+' de '+FINISH;
 $('progress-fill').style.width=pos/FINISH*100+'%';
}
async function playDice(){
 if(busy||game().phase!=='roll')return;
 const p=profile(),g=game(),host=$('turn-content');setBusy(true);
 roll(g,p.level,p.stats);persist();playSound('dice');
 $('turn-label').textContent='LANÇANDO';const title=host.querySelector('h2');if(title)title.textContent='Girando o dado…';
 try{await animateDice(host.querySelector('.dice'),g.die);}
 finally{setBusy(false);refresh();}
}
const houses=n=>n+' '+(n===1?'casa':'casas');
function penaltyMessage(f){
 const penalty=f.penalty??f.result; // Compatibility with feedback saved by earlier versions.
 if(penalty===0)return 'Sorteio: 0 casas. Você fica onde está!';
 if(f.moved===0)return 'Sorteio: '+houses(penalty)+'. Você já está no início!';
 return 'Sorteio: '+houses(penalty)+'. Voltou '+houses(f.moved)+(f.moved<penalty?' até o início.':'.');
}
function hideAnswerToast(){
 if(toastTimer!==null)clearTimeout(toastTimer);toastTimer=null;
 $('answer-toast').replaceChildren();$('answer-toast').className='answer-toast';
}
function showAnswerToast(f){
 hideAnswerToast();
 const toast=$('answer-toast');
 toast.classList.add(f.correct?'toast-success':'toast-error','toast-visible');
 const icon=put(toast,'span','toast-icon',f.correct?'✓':'!');
 icon.setAttribute('aria-hidden','true');
 const content=put(toast,'div','toast-content');
 put(content,'strong','toast-title',f.correct?'Muito bem!':f.timeout?'Tempo esgotado!':'Quase! Vamos tentar de novo.');
 put(content,'p','toast-equation',f.operation+' = '+f.result+(f.correct||f.timeout?'':' (você marcou '+f.selected+')'));
 put(content,'p','toast-detail',f.correct?'Avançou '+houses(f.moved)+' • +'+f.reward+' 🪙':penaltyMessage(f)+' −1 vida.');
 toastTimer=setTimeout(hideAnswerToast,f.correct?3000:4500);
}
function renderLives(g,animateLoss=false){
 const remaining=ensureLives(g),host=$('life-hearts');host.replaceChildren();
 $('life-count').textContent=remaining+'/'+MAX_LIVES+' vidas';
 host.setAttribute('aria-label',remaining+' de '+MAX_LIVES+' vidas disponíveis');
 for(let i=0;i<MAX_LIVES;i++){
  const heart=put(host,'span','life-heart'+(i<remaining?' alive':' spent')+(animateLoss&&i===remaining?' life-lost':''),i<remaining?'♥':'♡');
  heart.setAttribute('aria-hidden','true');
 }
}
function endBoard(){stopVoice('game');const g=game();if(!['won','lost'].includes(g.phase))return;g.ended=true;hideAnswerToast();for(const id of ['victory-dialog','gameover-dialog'])if($(id).open)$(id).close();refresh();}
function restartAdventure(){stopVoice('game');hideAnswerToast();profile().games[profile().level]=freshGame();refresh();}
function showGameOver(g){
 $('gameover-score').textContent=g.score;
 $('gameover-hits').textContent=g.hits;
 $('gameover-correction').textContent='Resposta correta: '+g.feedback.operation+' = '+g.feedback.result;
 $('gameover-dialog').showModal();
}
async function playAnswer(value){
 if(busy||game().phase!=='question')return;
 const p=profile(),g=game(),from=g.pos;setBusy(true);
 answer(g,p,value);persist();renderLives(g,!g.feedback.correct);
 const f=g.feedback;playAnswerSound(f);narrateFeedback('game',f,g.phase);
 $('turn-label').textContent=f.moved?'EM MOVIMENTO':'PRÓXIMA RODADA';
 showAnswerToast(f);
 try{
  const map=$('map');
  if(!isCompact()&&window.innerWidth<=700&&f.moved&&!reducedMotion()){
   const rect=map.getBoundingClientRect();if(rect.top<0||rect.bottom>window.innerHeight)map.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  await animateMovement({map,board:$('board'),from,to:g.pos,avatar:p.avatar,update:pos=>{updatePosition(pos);if(f.moved)playSound('step');}});
 }finally{
  setBusy(false);refresh();
  if(g.phase==='won'||g.phase==='lost'){
   const finish=()=>{hideAnswerToast();if(g.phase==='won'){playSound('victory');showVictory(g,p);}else if(g.phase==='lost'){playSound('lost',1.2);showGameOver(g);}};
   const help=[librasDialog,voiceDialog].find(d=>d.open);if(help)help.addEventListener('close',finish,{once:true});else finish();
  }
 }
}
function showVictory(g,p){
 $('victory-title').textContent='Parabéns, '+p.name+'!';
 $('victory-summary').textContent='Você encontrou o tesouro e concluiu o nível '+(p.level+1)+'!';
 $('victory-score').textContent=g.score;$('victory-hits').textContent=g.hits;
 $('victory-reward').textContent='+'+g.feedback.reward+' moedas na última jogada!';
 fillConfetti($('victory-confetti'));
 $('victory-share').onclick=()=>openAchievement(victoryCard(p,g,'game',p.level));
 renderRecommendation($('victory-recommend'),p,'game',p.level,true,chooseAdventure);
 $('victory-dialog').showModal();
}
function updateHeader(){const p=profile();$('avatar').textContent=p.avatar;$('profile-name').textContent=p.name;$('total-coins').textContent=p.coins;$('reward-nav-dot').hidden=!missionStatus(p).some(m=>!m.claimed&&m.progress>=m.goal);$('compact-menu-dot').hidden=$('reward-nav-dot').hidden;}
const platform=createPlatform({profile,persist,updateHeader,chooseAdventure});
const escape=createEscape({profile,persist,updateHeader,chooseAdventure});
const maze=createMaze({profile,persist,updateHeader,chooseAdventure});
const shop=createShop({profile,persist,updateHeader,playSound});
const rewards=createRewards({profile,persist,updateHeader,playSound});
function refresh(){updateHeader();if(view==='rewards'){rewards.render();persist();return;}if(view==='shop'){shop.render();return;}if(view==='platform'){platform.show();return;}if(view==='escape'){escape.show();return;}if(view==='maze'){maze.show();return;}const g=game();ensureLives(g);if(g.phase==='feedback')next(g);preparePenalty(g);if(g.phase==='question'&&!Number.isFinite(g.remaining))g.remaining=BOARD_TIME;persist();const p=profile();$('avatar').textContent=p.avatar;$('profile-name').textContent=p.name;$('total-coins').textContent=p.coins;renderLevels();renderBoard();renderLives(game());renderTurn();if(view==='stats')renderStats();}
function renderLevels(){const p=profile(),host=$('levels');host.replaceChildren();LEVELS.forEach((l,i)=>{
 const b=button('','level'+(p.level===i?' selected':''),()=>{stopVoice('game');hideAnswerToast();p.level=i;refresh()});b.setAttribute('aria-pressed',String(p.level===i));put(b,'span','level-symbol',l.icon);const t=put(b,'span');put(t,'b','',l.name);put(t,'small','','Tabuadas '+tablesLabel(l.tables));if(p.completed[i])put(b,'span','check','🏅');else if(p.level===i)put(b,'span','check','✓');host.append(b);});}
function renderBoard(){const p=profile(),g=game(),host=$('board'),scene=activeScene(p),map=$('map');map.dataset.scene=scene.id;
 if(scene.id==='classic'){for(const prop of ['--scene-a','--scene-b','--scene-c','--scene-river'])map.style.removeProperty(prop);}else{['--scene-a','--scene-b','--scene-c','--scene-river'].forEach((prop,i)=>map.style.setProperty(prop,scene.board[i]));}
 map.querySelectorAll('.scenery').forEach((e,i)=>e.textContent=scene.decor[i]||'');
 $('map-title').textContent=scene.id==='classic'?LEVELS[p.level].world:scene.name;$('position-label').textContent='Casa '+g.pos+' de '+FINISH;$('progress-fill').style.width=g.pos/FINISH*100+'%';host.replaceChildren();
 for(let i=0;i<=FINISH;i++){const row=Math.floor(i/7),col=row%2===0?i%7:6-i%7;
 const classes=['cell'];if(row%2)classes.push('reverse');if(i%7===6&&i!==FINISH)classes.push('corner');if(g.visited.includes(i)&&i!==g.pos)classes.push('done');if(i===0)classes.push('start');if(i===FINISH)classes.push('last');if(BONUSES.includes(i))classes.push('bonus');if(i===g.pos)classes.push('current');
 const cell=element('div',classes.join(' '));cell.dataset.position=i;cell.style.gridRow=row+1;cell.style.gridColumn=col+1;cell.setAttribute('aria-label','Casa '+i+(i===g.pos?', posição atual':'')+(i===FINISH?', tesouro':''));put(cell,'span','number',i===0?'🚩':i===FINISH?'🏆':String(i));if(BONUSES.includes(i)&&!g.bonuses.includes(i))put(cell,'span','mini','🪙');if(i===g.pos)put(cell,'span','token',p.avatar);host.append(cell);}
}
function renderTurn(){const p=profile(),g=game(),host=$('turn-content');if(view==='game'){narrateQuestion('game',g);narrateOutcome('game',g);}if(view==='game')setMusicScene('board',!['won','lost'].includes(g.phase),g.phase==='question'?g.remaining:null,BOARD_TIME);host.replaceChildren();$('round-label').textContent='Rodada '+g.round;$('score').textContent=g.score;$('hits').textContent=g.hits;$('streak').textContent=g.streak;
 if(g.phase==='roll'){$('turn-label').textContent='SUA VEZ';put(host,'div','dice','⚄');put(host,'h2','','Jogue o dado!');put(host,'p','','Responda à multiplicação para avançar pela trilha.');host.append(button('🎲 Jogar dado','primary',playDice));}
 else if(g.phase==='question'){$('turn-label').textContent='DESAFIO';put(host,'div','roll-result','🎲 Você tirou '+g.die+'!');
 const preview=turnPreview(g),outcomes=put(host,'div','turn-outcomes');
 const success=put(outcomes,'div','outcome outcome-success');put(success,'span','outcome-label','✓ Se acertar');put(success,'strong','outcome-value','+'+houses(preview.advance));if(preview.advance<g.die)put(success,'small','','Até o tesouro');
 const failure=put(outcomes,'div','outcome outcome-failure');put(failure,'span','outcome-label','✕ Se errar');put(failure,'strong','outcome-value','−'+houses(preview.penalty));if(preview.retreat===0)put(failure,'small','','Na largada, não retorna');else if(preview.retreat<preview.penalty)put(failure,'small','','Volta '+houses(preview.retreat)+' até o início');put(failure,'small','outcome-life','−1 vida');
 const clock=put(host,'div','board-clock');const label=put(clock,'strong','',Math.ceil(g.remaining)+'s');label.id='board-time';const bar=put(clock,'div','board-time-track');const fill=put(bar,'div','board-time-fill');fill.id='board-time-fill';fill.style.width=(g.remaining/BOARD_TIME*100)+'%';clock.setAttribute('aria-label','Tempo para responder');
 put(host,'div','question',g.question.a+' × '+g.question.b+' = ?').setAttribute('aria-label','Quanto é '+g.question.a+' vezes '+g.question.b+'?');put(host,'p','','Escolha a resposta correta');const a=put(host,'div','answers');for(const v of g.question.options)a.append(button(String(v),'answer',()=>playAnswer(v)));}
 else {const f=g.feedback,won=g.phase==='won',lost=g.phase==='lost';$('turn-label').textContent=won?'CONQUISTA':lost?'FIM DA PARTIDA':'RESULTADO';put(host,'div','result-icon',won?'🏆':lost?'💔':f.correct?'🌟':'💪');put(host,'h2','',won?'Tesouro encontrado!':lost?'Suas vidas acabaram!':f.correct?'Muito bem!':'Vamos tentar de novo!');put(host,'p','',f.operation+' = '+f.result+(f.correct||f.timeout?'':' (você marcou '+f.selected+')'));put(host,'div','notice'+(f.correct?'':' wrong'),f.correct?'Avançou '+houses(f.moved)+' • +'+f.reward+' 🪙':penaltyMessage(f));
 if(won||lost){if(won)host.append(button('Compartilhar conquista','achievement-share',()=>openAchievement(victoryCard(p,g,'game',p.level))));if(won){const rec=put(host,'section','adventure-recommend');rec.setAttribute('aria-label','Outras aventuras');renderRecommendation(rec,p,'game',p.level,true,chooseAdventure);}if(g.ended){$('turn-label').textContent='PARTIDA ENCERRADA';host.append(button('Nova partida','primary',restartAdventure));}else{const actions=put(host,'div','finish-actions');actions.append(button('Jogar novamente','primary',restartAdventure),button('Encerrar partida','finish-secondary',endBoard));}}else{next(g);refresh();}}
}
function renderStats(){const p=profile(),host=$('stats-content');host.replaceChildren();let right=0,wrong=0;for(const s of Object.values(p.stats)){right+=s.right;wrong+=s.wrong;}const cards=put(host,'div','stats-grid');for(const [n,label] of [[right,'Respostas corretas'],[(right+wrong)?Math.round(right/(right+wrong)*100)+'%':'—','Taxa de acerto'],[(Object.keys(p.completed).length+Object.keys(p.platformCompleted||{}).length+Object.keys(p.escapeCompleted||{}).length+Object.keys(p.mazeCompleted||{}).length)+'/16','Níveis concluídos']]){const c=put(cards,'div','stat-box');put(c,'b','',n);put(c,'p','',label);}
 host.append(button('Compartilhar meu progresso','achievement-share progress-share',()=>openAchievement(progressCard(p))));
 const table=put(host,'div','stats-table');put(table,'h2','','Desempenho por tabuada');for(let a=1;a<=10;a++){let r=0,w=0;for(let b=1;b<=10;b++){const s=p.stats[a+'x'+b];if(s){r+=s.right;w+=s.wrong;}}const pct=r+w?Math.round(r/(r+w)*100):0;const row=put(table,'div','stat-row');put(row,'span','','Tabuada do '+a);const bar=put(row,'div','progress');const fill=put(bar,'div');fill.style.width=pct+'%';put(row,'span','',r+w?pct+'% ('+(r+w)+')':'Sem treino');}
 const difficult=Object.entries(p.stats).filter(([,s])=>s.wrong>0).sort((a,b)=>b[1].wrong-a[1].wrong).slice(0,3);put(table,'p','empty',difficult.length?'🎯 Para praticar: '+difficult.map(([key])=>key.replace('x',' × ')).join(', '):'Jogue mais para descobrir quais operações precisam de treino.');}
function chooseAdventure(to,level){
 if(busy)return;const a=ADVENTURES.find(a=>a.id===to);if(!a)return;
 if($('victory-dialog').open)$('victory-dialog').close();
 profile()[a.level]=level;nav(to);
 const target=document.getElementById(to==='game'?'nav-game':'nav-'+to);target?.focus({preventScroll:true});
}
function nav(to){if(busy)return;stopVoice();hideAnswerToast();if(view==='platform')platform.hide();if(view==='escape')escape.hide();if(view==='maze')maze.hide();view=to;document.body.classList.toggle('view-stats',to==='stats');$('game-view').hidden=to!=='game';$('platform-view').hidden=to!=='platform';$('escape-view').hidden=to!=='escape';$('maze-view').hidden=to!=='maze';$('stats-view').hidden=to!=='stats';$('shop-view').hidden=to!=='shop';$('rewards-view').hidden=to!=='rewards';$('nav-game').classList.toggle('active',to==='game');$('nav-platform').classList.toggle('active',to==='platform');$('nav-escape').classList.toggle('active',to==='escape');$('nav-maze').classList.toggle('active',to==='maze');$('nav-stats').classList.toggle('active',to==='stats');$('nav-shop').classList.toggle('active',to==='shop');$('nav-rewards').classList.toggle('active',to==='rewards');if(to==='platform')platform.show();else if(to==='escape')escape.show();else if(to==='maze')maze.show();else if(to==='stats'){setMusicScene('stats',false);renderStats();}else if(to==='shop'){setMusicScene('stats',false);shop.open();}else if(to==='rewards'){setMusicScene('stats',false);updateHeader();rewards.open();}else refresh();}
$('victory-dialog').addEventListener('close',()=>$('victory-confetti').replaceChildren());
$('nav-game').onclick=()=>nav('game');$('nav-platform').onclick=()=>nav('platform');$('open-platform').onclick=()=>nav('platform');$('nav-escape').onclick=()=>nav('escape');$('open-escape').onclick=()=>nav('escape');$('nav-maze').onclick=()=>nav('maze');$('open-maze').onclick=()=>nav('maze');$('nav-stats').onclick=()=>nav('stats');$('nav-shop').onclick=()=>nav('shop');$('nav-rewards').onclick=()=>nav('rewards');
$('help-btn').onclick=$('compact-help-btn').onclick=()=>$('help-dialog').showModal();
$('restart-btn').onclick=()=>$('restart-dialog').showModal();
$('confirm-restart').onclick=()=>{$('restart-dialog').close();restartAdventure()};
$('victory-replay').onclick=()=>{$('victory-dialog').close();restartAdventure();};
$('victory-end').onclick=$('gameover-end').onclick=endBoard;
$('compact-menu-btn').onclick=()=>{stopVoice();if(view==='platform')platform.pause();if(view==='escape')escape.pause();if(view==='maze')maze.pause();$('menu-fullscreen').textContent='⛶ '+$('fullscreen-btn').getAttribute('aria-label');$('compact-menu-dialog').showModal();};
document.querySelectorAll('[data-menu-target]').forEach(b=>b.onclick=()=>{$('compact-menu-dialog').close();$(b.dataset.menuTarget).click();});
$('gameover-retry').onclick=()=>{$('gameover-dialog').close();restartAdventure()};
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));
function renderProfiles(){const list=$('profile-list');list.replaceChildren();state.profiles.forEach(p=>{const b=button('','profile-entry',()=>{hideAnswerToast();state.active=p.id;$('profile-dialog').close();refresh()});put(b,'span','',p.avatar);put(b,'span','',p.name);put(b,'span','',p.id===state.active?'Atual':'Jogar');list.append(b);});const a=$('avatars');a.replaceChildren();for(const av of avatars){const b=button(av,'avatar-btn'+(av===chosen?' selected':''),()=>{chosen=av;renderProfiles()});b.setAttribute('aria-pressed',String(av===chosen));a.append(b);}}
function renderSoundSettings(){
 const p=soundPreferences(),available=soundSupported(),audible=p.enabled&&(p.volume>0||p.musicVolume>0),effects=p.enabled&&p.volume>0;
 $('sound-btn').textContent=audible?'🔊':'🔇';$('sound-btn').setAttribute('aria-label',audible?'Configurações de som, ativado':'Configurações de som, desativado');
 $('sound-enabled').checked=p.enabled;$('sound-volume').value=p.volume;$('sound-volume-value').textContent=p.volume+'%';
 $('sound-enabled').disabled=!available;$('sound-volume').disabled=!available;$('sound-test').disabled=!available||!effects;$('sound-test-error').disabled=!available||!effects;
 $('music-volume').disabled=!available;$('music-volume').value=p.musicVolume;$('music-volume-value').textContent=p.musicVolume+'%';
 $('sound-unavailable').hidden=available;
}
$('sound-btn').onclick=()=>{stopVoice();if(view==='platform')platform.pause();if(view==='escape')escape.pause();if(view==='maze')maze.pause();renderSoundSettings();$('sound-dialog').showModal();};
$('sound-enabled').onchange=e=>{configureSound({enabled:e.target.checked});renderSoundSettings();if(e.target.checked)unlockSound();};
$('sound-volume').oninput=e=>{configureSound({volume:Number(e.target.value)});renderSoundSettings();unlockSound();};
async function testGameSound(effect){
 const status=$('sound-test-status');status.textContent='Verificando o áudio…';
 const ready=await unlockSound({gesture:true});
 if(ready){playSound(effect);status.textContent='Áudio liberado pelo navegador. Se não ouvir, confira o volume de mídia e o modo silencioso do dispositivo.';}
 else status.textContent='O navegador ainda não liberou o áudio. Toque novamente em Testar acerto ou verifique as permissões de som.';
}
$('sound-test').onclick=()=>testGameSound('correct');
$('sound-test-error').onclick=()=>testGameSound('wrong');
$('music-volume').oninput=e=>{configureSound({musicVolume:Number(e.target.value)});renderSoundSettings();unlockSound();};
installGameTouchProtection();
attachSoundUnlock();renderSoundSettings();
setupPWA({onOpen:()=>{if(view==='platform')platform.pause();if(view==='escape')escape.pause();if(view==='maze')maze.pause();persist();},onUpdate:persist});
// Keep the translator in a separate help surface, outside the live game controls.
const librasDialog=$('libras-dialog'),librasGuide=setupLibrasGuide();
let librasReturnFocus=null;
function openLibras(){
 if(librasDialog.open)return;
 stopVoice();
 if(view==='platform')platform.pause();
 if(view==='escape')escape.pause();
 if(view==='maze')maze.pause();
 persist();
 const topics={game:'Trilha da Tabuada',platform:'Plataforma',escape:'Escape Room',maze:'Labirinto',shop:'Loja',rewards:'Missões e conquistas',stats:'Meu progresso'};
 $('libras-title').textContent='Libras · '+(topics[view]||'Ajuda');
 librasReturnFocus=document.activeElement;
 librasGuide.select(view);
 document.body.classList.add('libras-active');
 $('app-frame').inert=true;$('rotate-notice').inert=true;
 librasDialog.show();
 librasDialog.querySelector('.close').focus();
 librasGuide.open();
}
$('libras-btn').onclick=$('libras-rotate-btn').onclick=openLibras;
librasDialog.addEventListener('close',()=>{
 librasGuide.close();
 document.body.classList.remove('libras-active');
 $('app-frame').inert=isOrientationBlocked();$('rotate-notice').inert=false;
 if(librasReturnFocus?.isConnected&&!librasReturnFocus.closest('[inert]'))librasReturnFocus.focus();
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&librasDialog.open){e.preventDefault();librasDialog.close();}
});
// Spoken instructions and current questions are available on demand in all modes.
const voiceDialog=$('voice-dialog');
let voiceReturnFocus=null,voiceParts=[],voiceQuestionParts=[],voiceLast=[];
const voiceStatus=msg=>$('voice-status').textContent=msg;
function renderVoiceSettings(){
 const p=voicePreferences(),supported=voiceSupported();
 $('voice-auto').checked=p.automatic;$('voice-rate').value=p.rate;$('voice-volume').value=p.volume;
 $('voice-rate-value').textContent=p.rate.toLocaleString('pt-BR')+'×';$('voice-volume-value').textContent=Math.round(p.volume*100)+'%';
 const toggle=$('voice-toggle-btn');
 toggle.dataset.auto=String(p.automatic);toggle.setAttribute('aria-pressed',String(p.automatic));toggle.disabled=!supported;
 toggle.title=p.automatic?'Desativar narração automática':'Ativar narração automática';
 toggle.setAttribute('aria-label',toggle.title);
 $('voice-btn').setAttribute('aria-label','Configurações e ajuda por voz');
 for(const id of ['voice-auto','voice-rate','voice-volume','voice-instructions','voice-stop','voice-repeat','voice-question','voice-choice','voice-test'])$(id).disabled=!supported;
 $('voice-question').disabled=!supported||!voiceQuestionParts.length;
 $('voice-repeat').disabled=!supported||!voiceLast.length;
 renderVoiceChoices();
}
function renderVoiceChoices(){
 const choice=$('voice-choice'),note=$('voice-choice-note'),p=voicePreferences(),voices=availableVoices();
 const signature=JSON.stringify(voices);
 if(choice.dataset.signature!==signature){
  choice.replaceChildren(new Option('Automática (português brasileiro)',''));
  for(const voice of voices)choice.append(new Option(voice.name+' · '+voice.lang.replace('_','-')+(voice.local?' · local':''),voice.id));
  choice.dataset.signature=signature;
 }
 choice.value=voices.some(v=>v.id===p.voiceId)?p.voiceId:'';
 note.textContent=!voiceSupported()?'Leitura indisponível neste navegador.':!voices.length?'Nenhuma voz em português foi listada pelo dispositivo. O modo automático ainda pode usar a voz padrão.':p.voiceId&&!voices.some(v=>v.id===p.voiceId)?'A voz escolhida não está disponível neste dispositivo. Usando a seleção automática.':'As vozes disponíveis dependem do navegador e do dispositivo.';
}
function toggleAutomaticVoice(){
 const next=!voicePreferences().automatic;
 configureVoice({automatic:next});
 if(!next)stopVoice();
 renderVoiceSettings();
 // Speak the current question on the same user gesture, when one exists.
 if(next){
  const current=view==='game'?game():view==='platform'?platform.getState():view==='escape'?escape.getState():view==='maze'?maze.getState():null;
  if(current&&['active','question'].includes(current.phase)&&current.question)narrateQuestion(view,current,{repeat:true});
 }
}
function readVoice(parts){
 voiceLast=parts;renderVoiceSettings();speakVoice(parts,{onStatus:voiceStatus});
}
function openVoice(){
 if(voiceDialog.open||librasDialog.open)return;
 stopVoice();
 const current=view==='game'?game():view==='platform'?platform.getState():view==='escape'?escape.getState():view==='maze'?maze.getState():null;
 voiceQuestionParts=current&&['active','question','paused'].includes(current.phase)?questionText(current.question,view):[];
 if(view==='platform')platform.pause();if(view==='escape')escape.pause();if(view==='maze')maze.pause();
 persist();voiceReturnFocus=document.activeElement;
 voiceParts=guideText(view);voiceLast=[];$('voice-context').textContent=voiceParts[0];$('voice-guide-text').textContent=[...voiceParts.slice(1),...voiceQuestionParts].join('\n\n');
 renderVoiceSettings();voiceDialog.showModal();
 readVoice(voiceParts);
}
$('voice-btn').onclick=$('voice-rotate-btn').onclick=openVoice;
$('voice-toggle-btn').onclick=toggleAutomaticVoice;
$('voice-choice').onchange=e=>{stopVoice();configureVoice({voiceId:e.target.value});renderVoiceSettings();};
$('voice-test').onclick=()=>readVoice(['Olá! Eu sou a voz do Tabuada Adventures. Vamos praticar a tabuada?']);
globalThis.speechSynthesis?.addEventListener?.('voiceschanged',renderVoiceChoices);
$('voice-instructions').onclick=()=>readVoice(voiceParts);
$('voice-question').onclick=()=>readVoice(voiceQuestionParts);
$('voice-repeat').onclick=()=>readVoice(voiceLast);
$('voice-stop').onclick=()=>stopVoice();
$('voice-auto').onchange=e=>{
 configureVoice({automatic:e.target.checked});renderVoiceSettings();
 readVoice([e.target.checked?'Leitura automática ativada. As perguntas e os resultados serão narrados.':'Leitura automática desativada. Você ainda pode usar o botão de voz.']);
};
$('voice-rate').oninput=e=>{configureVoice({rate:Number(e.target.value)});renderVoiceSettings();};
$('voice-volume').oninput=e=>{configureVoice({volume:Number(e.target.value)});renderVoiceSettings();};
voiceDialog.addEventListener('close',()=>{stopVoice('help');if(voiceReturnFocus?.isConnected&&!voiceReturnFocus.closest('[inert]'))voiceReturnFocus.focus();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice();});
window.addEventListener('pagehide',()=>stopVoice());
renderVoiceSettings();
setupLandscape({onPortrait:()=>{stopVoice();if(view==='platform')platform.pause();if(view==='escape')escape.pause();if(view==='maze')maze.pause();}});
$('profile-btn').onclick=()=>{stopVoice();if(view==='platform')platform.pause();if(view==='escape')escape.pause();if(view==='maze')maze.pause();renderProfiles();$('profile-dialog').showModal()};
$('profile-form').addEventListener('submit',e=>{e.preventDefault();const name=$('new-name').value.trim();if(!name)return;const p=newProfile(name,chosen);state.profiles.push(p);state.active=p.id;$('new-name').value='';$('profile-dialog').close();refresh()});
refresh();

// The board countdown starts only after the dice animation and pauses
// while the tab is hidden, the board is not selected, or a dialog is open.
let boardClock=performance.now(),lastBoardSecond=null,lastBoardQuestion=null;
document.addEventListener('visibilitychange',()=>{boardClock=performance.now();});
setInterval(()=>{
 const now=performance.now(),dt=Math.max(0,(now-boardClock)/1000);boardClock=now;
 if(view!=='game'||busy||document.hidden||isOrientationBlocked()||document.querySelector('dialog[open]'))return;
 const g=game();if(g.phase!=='question')return;
 narrateQuestion('game',g);if(voiceHolding('game'))return;
 if(!Number.isFinite(g.remaining))g.remaining=BOARD_TIME;
 g.remaining=Math.max(0,g.remaining-dt);
 const second=Math.ceil(g.remaining),label=$('board-time'),fill=$('board-time-fill');
 if(label){label.textContent=second+'s';label.classList.toggle('timer-danger',second<=3);}
 if(fill){fill.style.width=(g.remaining/BOARD_TIME*100)+'%';fill.classList.toggle('danger',second<=3);}
 setMusicScene('board',true,g.remaining,BOARD_TIME);
 if(lastBoardQuestion!==g.question||second!==lastBoardSecond){lastBoardQuestion=g.question;lastBoardSecond=second;persist();}
 if(g.remaining<=0)playAnswer(null);else timerSound(g);
},100);

// Update the daily calendar even if the player leaves the page open overnight.
let rewardDay=dateKey();
function checkRewardDay(){const today=dateKey();if(today!==rewardDay){rewardDay=today;updateHeader();if(view==='rewards')rewards.refreshDay();persist();}}
setInterval(checkRewardDay,1000);document.addEventListener('visibilitychange',checkRewardDay);
