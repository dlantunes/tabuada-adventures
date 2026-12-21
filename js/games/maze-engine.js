import {recordAnswer} from '../core/rewards.js';
import {makeQuestion} from '../core/math-engine.js';
import {MAX_LIVES} from '../core/storage.js';
export const MAZE_COLS=9,MAZE_ROWS=7,MAZE_TARGET=11;
export const DIRS={up:{dx:0,dy:-1,bit:1,opposite:4},right:{dx:1,dy:0,bit:2,opposite:8},down:{dx:0,dy:1,bit:4,opposite:1},left:{dx:-1,dy:0,bit:8,opposite:2}};
export const mazeTime=round=>Math.max(10,30-2*(round-1));
const index=(x,y)=>y*MAZE_COLS+x;
const coords=i=>({x:i%MAZE_COLS,y:Math.floor(i/MAZE_COLS)});
const randomInt=n=>Math.floor(Math.random()*n);
function edgesFrom(i){
 const a=coords(i);return Object.values(DIRS).map(d=>({d,x:a.x+d.dx,y:a.y+d.dy})).filter(e=>e.x>=0&&e.x<MAZE_COLS&&e.y>=0&&e.y<MAZE_ROWS).map(e=>({to:index(e.x,e.y),d:e.d}));
}
export function mazeNeighbors(walls,i){return edgesFrom(i).filter(e=>!(walls[i]&e.d.bit)).map(e=>e.to);}
export function distances(walls,start){
 const d=Array(walls.length).fill(-1),q=[start];d[start]=0;
 for(let head=0;head<q.length;head++){const at=q[head];for(const next of mazeNeighbors(walls,at))if(d[next]<0){d[next]=d[at]+1;q.push(next);}}
 return d;
}
function carve(walls,a,b,d){walls[a]&=~d.bit;walls[b]&=~d.opposite;}
function makeTree(start){
 const walls=Array(MAZE_COLS*MAZE_ROWS).fill(15),visited=new Set([start]),frontier=edgesFrom(start).map(e=>({...e,from:start}));
 while(frontier.length){const k=randomInt(frontier.length),edge=frontier[k];frontier[k]=frontier.at(-1);frontier.pop();if(visited.has(edge.to))continue;
  visited.add(edge.to);carve(walls,edge.from,edge.to,edge.d);for(const e of edgesFrom(edge.to))if(!visited.has(e.to))frontier.push({...e,from:edge.to});
 }
 return walls;
}
function combTree(){
 const walls=Array(MAZE_COLS*MAZE_ROWS).fill(15),mid=Math.floor(MAZE_ROWS/2);
 for(let x=0;x<MAZE_COLS;x++){if(x<MAZE_COLS-1)carve(walls,index(x,mid),index(x+1,mid),DIRS.right);for(let y=0;y<MAZE_ROWS-1;y++)carve(walls,index(x,y),index(x,y+1),DIRS.down);}
 return walls;
}
export function generateMaze(options,previous=''){
 // Randomized Prim creates a connected maze. Put options in distinct dead ends:
 // the player never has to pass through a wrong answer to reach a correct one.
 for(let attempt=0;attempt<40;attempt++){
  const start=index(3+randomInt(3),2+randomInt(3)),walls=attempt===39?combTree():makeTree(start),d=distances(walls,start);
  const leaves=walls.map((_,i)=>i).filter(i=>i!==start&&mazeNeighbors(walls,i).length===1&&d[i]>=3&&d[i]<=28);
  if(leaves.length<options.length)continue;
  const signature=walls.join(',');if(signature===previous&&attempt<39)continue;
  // Spread the answer tokens around the maze instead of clustering them.
  const picks=[];while(picks.length<options.length){const candidates=leaves.filter(i=>!picks.includes(i));const scored=candidates.map(i=>{const a=coords(i),distance=picks.length?Math.min(...picks.map(j=>{const b=coords(j);return Math.abs(a.x-b.x)+Math.abs(a.y-b.y);})):d[i]/3;return {i,score:distance+Math.random()*2};}).sort((a,b)=>b.score-a.score);picks.push(scored[0].i);}
  return {walls,start,tokens:picks.map((cell,i)=>({cell,value:options[i]})),signature};
 }
 throw Error('Não foi possível gerar o labirinto.');
}
export function newMaze(){return {phase:'ready',round:1,lives:MAX_LIVES,score:0,hits:0,wrong:0,streak:0,last:'',maze:null,player:null,question:null,remaining:30,duration:30,feedback:null};}
export function mazeGame(p,level){p.mazeGames||={};p.mazeCompleted||={};return p.mazeGames[level]||=(newMaze());}
export function startMazeRound(g,level,stats){
 if(g.phase!=='ready'||g.lives<=0||g.hits>=MAZE_TARGET)return false;
 const q=makeQuestion(level,stats,g.last,5);g.question=q;g.last=q.key;
 g.maze=generateMaze(q.options,g.maze?.signature);g.player=g.maze.start;
 g.duration=mazeTime(g.round);g.remaining=g.duration;g.phase='active';g.feedback=null;return true;
}
export function moveMaze(g,direction){
 if(g.phase!=='active')return false;const d=DIRS[direction];if(!d||g.maze.walls[g.player]&d.bit)return false;
 const a=coords(g.player),x=a.x+d.dx,y=a.y+d.dy;if(x<0||x>=MAZE_COLS||y<0||y>=MAZE_ROWS)return false;
 g.player=index(x,y);return true;
}
export const touchedMazeOption=g=>g.maze?.tokens.find(t=>t.cell===g.player)?.value??null;
export function answerMaze(g,p,level,value){
 if(g.phase!=='active')return null;const q=g.question;if(value!==null&&!q.options.includes(value))return null;
 const correct=value===q.result,stat=p.stats[q.key]||={right:0,wrong:0};let reward=0;
 if(correct){stat.right++;g.hits++;g.streak++;g.score+=10+(g.streak%3===0?5:0);reward=1;}
 else{stat.wrong++;g.wrong++;g.streak=0;g.lives=Math.max(0,g.lives-1);}
 if(g.hits>=MAZE_TARGET){g.phase='won';p.mazeCompleted||={};p.mazeCompleted[level]=true;reward+=10;}
 else if(g.lives===0)g.phase='lost';else g.phase='between';
 p.coins+=reward;g.feedback={correct,timeout:value===null,value,operation:q.a+' × '+q.b,result:q.result,reward};recordAnswer(p,'maze',correct,g.streak);return g.feedback;
}
export function nextMazeRound(g){
 if(g.phase!=='between')return false;
 g.round++;g.phase='ready';g.duration=mazeTime(g.round);g.remaining=g.duration;g.question=null;return true;
}
export const mazeCoordinates=coords;
