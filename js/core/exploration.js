import {LEVELS} from './math-engine.js';

export const ADVENTURES=[
 {id:'game',key:'board',games:'games',completed:'completed',level:'level',name:'Trilha',icon:'🗺️',desc:'Jogue o dado e encontre o tesouro.'},
 {id:'platform',key:'platform',games:'platformGames',completed:'platformCompleted',level:'platformLevel',name:'Plataforma',icon:'🏔️',desc:'Corra, salte e encontre a resposta.'},
 {id:'escape',key:'escape',games:'escapeGames',completed:'escapeCompleted',level:'escapeLevel',name:'Escape Room',icon:'🔐',desc:'Resolva os desafios e escape das salas.'},
 {id:'maze',key:'maze',games:'mazeGames',completed:'mazeCompleted',level:'mazeLevel',name:'Labirinto',icon:'🧩',desc:'Explore os caminhos e encontre os números.'}
];
const num=v=>Number.isFinite(Number(v))?Math.max(0,Math.floor(Number(v))):0;
const levelIndex=l=>Math.max(0,Math.min(LEVELS.length-1,num(l)));

// Recover only evidence already present in saved games or daily history.
// Old history does not contain an exact per-mode attempt count.
export function migrateExploration(p){
 const counts=p.exploration&&typeof p.exploration==='object'&&!Array.isArray(p.exploration)?p.exploration:{};
 for(const a of ADVENTURES){
  let history=0;
  for(const g of Object.values(p[a.games]||{}))history+=num(g?.hits??g?.escaped)+num(g?.wrong);
  const days=Object.values(p.rewards?.days||{}).filter(d=>d?.modes?.[a.key]).length;
  counts[a.key]=Math.max(num(counts[a.key]),history,days,Object.values(p[a.completed]||{}).some(Boolean)?1:0);
 }
 p.exploration=counts;
 return counts;
}
export function recordExploration(p,key){
 if(!ADVENTURES.some(a=>a.key===key))return;
 const counts=p.exploration||={};
 counts[key]=num(counts[key])+1;
}
export function exploredCount(p){return ADVENTURES.filter(a=>num(p.exploration?.[a.key])>0).length;}
export function recommendation(p,source,level){
 const l=levelIndex(level),counts=p.exploration||{};
 const alternatives=ADVENTURES.filter(a=>a.id!==source);
 const sorted=[...alternatives].sort((a,b)=>num(counts[a.key])-num(counts[b.key]));
 const untried=sorted.find(a=>!num(counts[a.key]));
 if(untried)return {primary:untried,others:alternatives.filter(a=>a!==untried),level:l,reason:'Uma aventura que você ainda não experimentou'};
 const allAtLevel=ADVENTURES.every(a=>p[a.completed]?.[l]);
 if(allAtLevel&&l<LEVELS.length-1){
  const next=l+1,target=sorted.find(a=>!p[a.completed]?.[next])||sorted[0];
  return {primary:target,others:alternatives.filter(a=>a!==target),level:next,reason:'Você concluiu os quatro jogos neste nível!'};
 }
 const target=sorted[0];
 return {primary:target,others:alternatives.filter(a=>a!==target),level:l,reason:'Explore uma aventura menos jogada'};
}

const rendered=new WeakMap();
export function renderRecommendation(host,p,source,level,won,onChoose){
 host.hidden=!won;
 if(!won){if(rendered.has(host)){host.replaceChildren();rendered.delete(host);}return;}
 const rec=recommendation(p,source,level);
 const signature=JSON.stringify([p.id,source,rec.level,rec.primary.id,rec.reason]);
 if(rendered.get(host)===signature)return;
 rendered.set(host,signature);
 host.replaceChildren();
 const make=(tag,cls,text,parent=host)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;parent.append(e);return e;};
 make('h3','recommend-title','Que tal uma nova aventura?');
 make('div','recommend-reason',rec.reason+' · '+LEVELS[rec.level].name);
 const main=make('button','recommend-main',undefined);main.type='button';
 const icon=make('span','recommend-icon',rec.primary.icon,main);icon.setAttribute('aria-hidden','true');
 const copy=make('span','recommend-copy',undefined,main);
 make('strong','','Experimentar '+rec.primary.name,copy);
 make('small','',rec.primary.desc,copy);
 main.onclick=()=>onChoose(rec.primary.id,rec.level);
 const row=make('div','recommend-other',undefined);
 make('span','recommend-also','Explore também:',row);
 for(const a of rec.others){
  const b=make('button','recommend-alt',a.icon+' '+a.name,row);b.type='button';b.onclick=()=>onChoose(a.id,rec.level);
 }
}
