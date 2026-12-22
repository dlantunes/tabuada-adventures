import {MAZE_COLS,MAZE_ROWS,mazeCoordinates} from './maze-engine.js';
const CELL=72,PAD=24;
export const MAZE_W=MAZE_COLS*CELL+PAD*2,MAZE_H=MAZE_ROWS*CELL+PAD*2;
const palettes=[
 {outer:'#d9ecc8',path:'#f6e8b9',line:'#e6ce8c',wall:'#397d50',edge:'#246443',leaf:'#66aa62'},
 {outer:'#d4e6cb',path:'#f3e5be',line:'#d6c98e',wall:'#357e67',edge:'#255f50',leaf:'#55a384'},
 {outer:'#d6e4ed',path:'#e8ecdf',line:'#c7d4c6',wall:'#568795',edge:'#356777',leaf:'#7daaba'},
 {outer:'#f0e3c6',path:'#fff0cc',line:'#e6cf99',wall:'#a07c42',edge:'#795e35',leaf:'#c6a45e'}
];
function round(c,x,y,w,h,r,color,stroke){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}}
function ellipse(c,x,y,rx,ry,color){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();}
function wall(c,x1,y1,x2,y2,p){
 c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineCap='round';c.strokeStyle=p.edge;c.lineWidth=17;c.stroke();
 c.beginPath();c.moveTo(x1,y1-2);c.lineTo(x2,y2-2);c.strokeStyle=p.wall;c.lineWidth=13;c.stroke();
 const len=Math.hypot(x2-x1,y2-y1);for(let i=8;i<len;i+=15){const t=i/len;ellipse(c,x1+(x2-x1)*t,y1+(y2-y1)*t-4,5,3,p.leaf);}
}
export function drawMaze(canvas,g,level,avatar,move,now,preview,scene=null){
 const c=canvas.getContext('2d');if(!c)return;const m=g.maze||preview,p=scene?.maze||palettes[level]||palettes[0];if(!m)return;
 const stage=canvas.parentElement;if(stage&&stage.style.getPropertyValue('--maze-outer')!==p.outer)stage.style.setProperty('--maze-outer',p.outer);
 // On wide mobile screens widen only the horizontal corridors, not the
 // pieces or the maze topology. Draw in display-proportional coordinates.
 const compact=document.body.classList.contains('compact-play');
 const pad=compact?14:PAD,worldH=MAZE_ROWS*CELL+pad*2;
 const displayRatio=(canvas.clientWidth&&canvas.clientHeight)?canvas.clientWidth/canvas.clientHeight:MAZE_W/MAZE_H;
 const worldW=compact?Math.max(worldH*1.24,worldH*displayRatio):MAZE_W;
 const cellX=(worldW-pad*2)/MAZE_COLS;
 const center=i=>{const a=mazeCoordinates(i);return {x:pad+a.x*cellX+cellX/2,y:pad+a.y*CELL+CELL/2};};
 c.setTransform(canvas.width/worldW,0,0,canvas.height/worldH,0,0);
 round(c,0,0,worldW,worldH,0,p.outer);round(c,pad-6,pad-6,cellX*MAZE_COLS+12,CELL*MAZE_ROWS+12,12,p.path,p.line);
 for(let i=0;i<m.walls.length;i++){const a=mazeCoordinates(i),x=pad+a.x*cellX,y=pad+a.y*CELL;
  if((a.x+a.y)%2===0)round(c,x+1,y+1,cellX-2,CELL-2,5,'#ffffff11');
  if(i===m.start){round(c,x+16,y+16,cellX-32,CELL-32,11,'#d9e8b1');ellipse(c,x+cellX/2,y+CELL/2,7,7,'#83a66368');}
  const bits=m.walls[i];if(bits&1)wall(c,x,y,x+cellX,y,p);if(bits&8)wall(c,x,y,x,y+CELL,p);
  if(a.x===MAZE_COLS-1&&bits&2)wall(c,x+cellX,y,x+cellX,y+CELL,p);
  if(a.y===MAZE_ROWS-1&&bits&4)wall(c,x,y+CELL,x+cellX,y+CELL,p);
 }
 if(g.question){
  for(const t of m.tokens){const {x,y}=center(t.cell),selected=g.feedback?.value===t.value&&g.phase==='between';
   const reveal=selected&&g.feedback.correct,wrong=selected&&!g.feedback.correct;
   ellipse(c,x,y+4,27,27,'#87692c40');
   ellipse(c,x,y,27,27,reveal?'#328b53':wrong?'#ba6048':'#b98d38');
   ellipse(c,x,y-2,24,24,reveal?'#b5e2a1':wrong?'#f5b6a3':'#ffe190');
   ellipse(c,x-8,y-12,7,3,'#ffffff60');
   c.fillStyle='#4c3a25';c.font='900 '+(t.value>=100?(compact?'28':'26'):(compact?'34':'32'))+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(t.value),x,y+1);
  }
 }
 let pos=center(g.player??m.start);
 if(move){const a=center(move.from),b=center(move.to),t=Math.max(0,Math.min(1,(now-move.at)/move.duration));pos={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};}
 ellipse(c,pos.x,pos.y+19,24,7,'#38523855');ellipse(c,pos.x,pos.y,25,25,'#3d875a');ellipse(c,pos.x,pos.y-2,22,22,'#fff9e3');
 c.font='38px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(avatar,pos.x,pos.y-2);
}
