import {recordAnswer} from '../core/rewards.js';
import {makeQuestion} from '../core/math-engine.js';
import {ensureLives} from '../core/storage.js';
export const FINISH=30;
export const BOARD_TIME=10;
export const BONUSES=[5,10,15,20,25];
// The penalty is drawn once per question and persisted with the turn.
export function preparePenalty(game){
 if(game.phase==='question'&&(!Number.isInteger(game.penalty)||game.penalty<1||game.penalty>3))game.penalty=1+Math.floor(Math.random()*3);
 return game.penalty;
}
export function turnPreview(game){
 const penalty=preparePenalty(game);
 return {advance:Math.min(game.die,FINISH-game.pos),penalty,retreat:Math.min(penalty,game.pos)};
}
export function roll(game,level,stats){if(game.phase!=='roll'||ensureLives(game)===0)return;game.die=1+Math.floor(Math.random()*6);game.question=makeQuestion(level,stats,game.last);game.last=game.question.key;game.phase='question';game.remaining=BOARD_TIME;game.penalty=null;preparePenalty(game);}
export function answer(game,profile,answerValue){
 if(game.phase!=='question'||ensureLives(game)===0)return;
 const q=game.question,correct=answerValue===q.result,old=game.pos;
 const stat=profile.stats[q.key]||={right:0,wrong:0};let reward=0,penalty=0;
 if(correct){stat.right++;game.hits++;game.streak++;game.score+=10+(game.streak%3===0?5:0);game.pos=Math.min(FINISH,old+game.die);reward=1;if(BONUSES.includes(game.pos)&&!game.bonuses.includes(game.pos)){reward+=3;game.bonuses.push(game.pos);}for(let i=old+1;i<=game.pos;i++)if(!game.visited.includes(i))game.visited.push(i);}
 else{stat.wrong++;game.wrong++;game.streak=0;game.lives=Math.max(0,game.lives-1);penalty=preparePenalty(game);game.pos=Math.max(0,old-penalty);}
 if(game.pos===FINISH){reward+=10;profile.completed[profile.level]=true;}
 profile.coins+=reward;
 game.feedback={correct,timeout:answerValue===null,selected:answerValue,result:q.result,operation:q.a+' × '+q.b,moved:Math.abs(game.pos-old),reward,penalty,lifeLost:!correct,livesRemaining:game.lives};game.phase=game.pos===FINISH?'won':game.lives===0?'lost':'feedback';
 recordAnswer(profile,'board',correct,game.streak);
}
export function next(game){if(game.phase!=='feedback')return;game.round++;game.phase='roll';game.remaining=null;game.question=null;game.feedback=null;game.penalty=null;}
