import {recordAnswer} from '../core/rewards.js';
import {makeQuestion} from '../core/math-engine.js';
import {MAX_LIVES} from '../core/storage.js';
export const TARGET=10,ROUND_TIME=10,WIDTH=900,HEIGHT=400,GROUND=344;
export const PLATFORMS=[{x:220,y:253,w:176},{x:504,y:253,w:176}];
export const SLOTS=[{x:116,y:309},{x:308,y:218},{x:592,y:218},{x:784,y:309}];
const BODY_W=43,BODY_H=52,SPEED=320,GRAVITY=1370,JUMP=630;
export const startActor=()=>({x:450,y:GROUND,vy:0,grounded:true,facing:1});
export function freshPlatform(){return {phase:'ready',lives:MAX_LIVES,score:0,hits:0,wrong:0,streak:0,last:'',question:null,remaining:ROUND_TIME,actor:startActor(),feedback:null};}
export function platformGame(p,level){p.platformGames||={};p.platformCompleted||={};return p.platformGames[level]||=(freshPlatform());}
export function startRound(g,level,stats){
 if(!['ready','between'].includes(g.phase)||g.lives<=0)return false;
 g.question=makeQuestion(level,stats,g.last);g.last=g.question.key;g.actor=startActor();g.remaining=ROUND_TIME;g.phase='active';g.feedback=null;return true;
}
export function optionsOnField(g){return g.question?g.question.options.map((value,i)=>({...SLOTS[i],value})):[];}
export function jump(actor){if(actor.grounded){actor.vy=-JUMP;actor.grounded=false;return true;}return false;}
export function stepPhysics(a,direction,dt){
 a.x=Math.max(BODY_W/2,Math.min(WIDTH-BODY_W/2,a.x+direction*SPEED*dt));
 if(direction)a.facing=direction;
 const oldY=a.y;a.vy+=GRAVITY*dt;a.y+=a.vy*dt;a.grounded=false;
 if(a.vy>=0){
  for(const p of PLATFORMS)if(oldY<=p.y&&a.y>=p.y&&a.x+BODY_W/2>p.x&&a.x-BODY_W/2<p.x+p.w){a.y=p.y;a.vy=0;a.grounded=true;break;}
  if(a.y>=GROUND){a.y=GROUND;a.vy=0;a.grounded=true;}
 }
}
export function touchedOption(g){
 const a=g.actor;
 return optionsOnField(g).find(o=>Math.abs(a.x-o.x)<BODY_W/2+32&&a.y>o.y-27&&a.y-BODY_H<o.y+27)?.value??null;
}
export function answerPlatform(g,p,level,value){
 if(g.phase!=='active')return null;
 const q=g.question;if(value!==null&&!q.options.includes(value))return null;
 const correct=value===q.result,stat=p.stats[q.key]||={right:0,wrong:0};let reward=0;
 if(correct){g.hits++;g.streak++;g.score+=10+(g.streak%3===0?5:0);stat.right++;reward=1;}
 else{g.wrong++;g.streak=0;g.lives=Math.max(0,g.lives-1);stat.wrong++;}
 if(g.hits>=TARGET){g.phase='won';p.platformCompleted||={};p.platformCompleted[level]=true;reward+=10;}
 else if(g.lives===0)g.phase='lost';
 else g.phase='between';
 p.coins+=reward;g.feedback={correct,timeout:value===null,value,operation:q.a+' × '+q.b,result:q.result,reward};
 recordAnswer(p,'platform',correct,g.streak);return g.feedback;
}
