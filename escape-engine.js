import {recordAnswer} from '../core/rewards.js';
import {makeQuestion} from '../core/math-engine.js';
import {MAX_LIVES} from '../core/storage.js';
export const ESCAPE_TARGET=10,ERROR_SECONDS=3;
export const roomTime=escaped=>Math.max(10,20-escaped);
export function newEscape(){return {phase:'ready',escaped:0,lives:MAX_LIVES,score:0,wrong:0,streak:0,last:'',question:null,duration:roomTime(0),remaining:roomTime(0),feedback:null};}
export function escapeGame(profile,level){profile.escapeGames||={};profile.escapeCompleted||={};return profile.escapeGames[level]||=(newEscape());}
export function startEscapeRound(g,level,stats){
 if(g.phase!=='ready'||g.lives<=0||g.escaped>=ESCAPE_TARGET)return false;
 g.question=makeQuestion(level,stats,g.last);g.last=g.question.key;g.feedback=null;g.phase='active';return true;
}
export function answerEscape(g,p,level,value){
 if(g.phase!=='active')return null;const q=g.question;
 if(value!==null&&!q.options.includes(value))return null;
 const correct=value===q.result,stat=p.stats[q.key]||={right:0,wrong:0};let reward=0;
 if(correct){stat.right++;g.escaped++;g.streak++;g.score+=10+(g.streak%3===0?5:0);reward=1;g.phase='opening';
  if(g.escaped===ESCAPE_TARGET){p.escapeCompleted||={};p.escapeCompleted[level]=true;reward+=10;}
 }else{stat.wrong++;g.wrong++;g.streak=0;g.lives=Math.max(0,g.lives-1);g.remaining=value===null?0:Math.max(0,g.remaining-ERROR_SECONDS);g.phase='feedback';}
 p.coins+=reward;g.feedback={correct,timeout:value===null,value,operation:q.a+' × '+q.b,result:q.result,reward,resetRoom:!correct&&g.remaining===0};recordAnswer(p,'escape',correct,g.streak);return g.feedback;
}
export function settleEscape(g){
 if(g.phase!=='opening'&&g.phase!=='feedback')return false;
 if(g.escaped>=ESCAPE_TARGET){g.phase='won';return false;}
 if(g.lives===0){g.phase='lost';return false;}
 if(g.phase==='opening'||g.feedback.resetRoom){g.duration=roomTime(g.escaped);g.remaining=g.duration;}
 g.question=null;g.phase='ready';return true;
}
export function shrinkFraction(g){return Math.max(0,Math.min(1,1-g.remaining/g.duration));}
export function roomBounds(shrink){
 const s=Math.max(0,Math.min(1,shrink));
 return {left:75+255*s,right:825-255*s,top:48+79*s,bottom:370-66*s};
}
