import {migrateExploration,recordExploration,exploredCount} from './exploration.js';
// The calendar follows the device's local day. All rewards are per profile.
export const MODES=['board','platform','escape','maze'];
const COMPLETED=['completed','platformCompleted','escapeCompleted','mazeCompleted'];
export const dateKey=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const count=(p,key)=>[0,1,2,3].filter(i=>p[key]?.[i]).length;
const totalRight=p=>Object.values(p.stats||{}).reduce((n,s)=>n+(Number(s?.right)||0),0);
const completed=p=>COMPLETED.reduce((n,k)=>n+count(p,k),0);
export const MISSIONS=[
 {id:'practice',icon:'🎯',name:'Treino do dia',desc:'Acerte 10 multiplicações.',goal:10,coins:10,value:d=>d.right},
 {id:'explore',icon:'🧭',name:'Explorador do dia',desc:'Acerte pelo menos uma resposta em 2 jogos diferentes.',goal:2,coins:5,value:d=>Object.keys(d.modes).filter(k=>MODES.includes(k)&&d.modes[k]).length},
 {id:'streak',icon:'🔥',name:'Sequência de ouro',desc:'Acerte 5 respostas seguidas hoje, em qualquer jogo.',goal:5,coins:8,value:d=>d.best}
];
export const MEDALS=[
 {id:'first',icon:'🌱',name:'Primeiros passos',desc:'Acerte sua primeira multiplicação.',goal:1,value:totalRight},
 {id:'practice25',icon:'🎯',name:'Aprendiz dedicado',desc:'Acerte 25 multiplicações.',goal:25,value:totalRight},
 {id:'practice100',icon:'🌟',name:'Craque da tabuada',desc:'Acerte 100 multiplicações.',goal:100,value:totalRight},
 {id:'streak5',icon:'🔥',name:'Em chamas',desc:'Consiga 5 acertos seguidos.',goal:5,value:p=>p.rewards.bestStreak},
 {id:'streak10',icon:'⚡',name:'Imparável',desc:'Consiga 10 acertos seguidos.',goal:10,value:p=>p.rewards.bestStreak},
 {id:'trail',icon:'🏆',name:'Caçador de tesouros',desc:'Conclua um nível da Trilha.',goal:1,value:p=>count(p,'completed')},
 {id:'platform',icon:'🏔️',name:'Mestre dos saltos',desc:'Conclua um nível da Plataforma.',goal:1,value:p=>count(p,'platformCompleted')},
 {id:'escape',icon:'🔑',name:'Grande escapista',desc:'Conclua um nível do Escape Room.',goal:1,value:p=>count(p,'escapeCompleted')},
 {id:'maze',icon:'🧩',name:'Mestre do labirinto',desc:'Conclua um nível do Labirinto.',goal:1,value:p=>count(p,'mazeCompleted')},
 {id:'half',icon:'🏅',name:'Herói das aventuras',desc:'Conclua 8 níveis diferentes.',goal:8,value:completed},
 {id:'all',icon:'👑',name:'Lenda da multiplicação',desc:'Conclua os 16 níveis dos quatro jogos.',goal:16,value:completed},
 {id:'worlds',icon:'🌎',name:'Explorador de mundos',desc:'Tente pelo menos um desafio em cada uma das quatro modalidades.',goal:4,value:exploredCount},
 {id:'daily',icon:'📅',name:'Dia perfeito',desc:'Resgate as 3 missões de um mesmo dia.',goal:3,value:p=>p.rewards.bestDailyClaims}
];
export function ensureRewards(p){
 const r=p.rewards||=( {days:{},medals:{},bestStreak:0,bestDailyClaims:0} );
 r.days||={};r.medals||={};r.bestStreak=Number(r.bestStreak)||0;r.bestDailyClaims=Number(r.bestDailyClaims)||0;
 return r;
}
export function daily(p,date=new Date()){
 const r=ensureRewards(p),key=dateKey(date);
 return r.days[key]||=( {right:0,modes:{},streak:0,best:0,claimed:{}} );
}
export function unlockMedals(p,date=new Date()){
 const r=ensureRewards(p),unlocked=[];
 for(const m of MEDALS)if(!r.medals[m.id]&&m.value(p)>=m.goal){
  r.medals[m.id]=dateKey(date);unlocked.push(m);
 }
 return unlocked;
}
// Historical counts and completed levels are authoritative; historical daily missions are not invented.
export function migrateRewards(p){
 const r=ensureRewards(p);
 migrateExploration(p);
 for(const k of ['games','platformGames','escapeGames','mazeGames']){
  for(const g of Object.values(p[k]||{}))r.bestStreak=Math.max(r.bestStreak,Number(g?.streak)||0);
 }
 unlockMedals(p);return r;
}
export function recordAnswer(p,mode,correct,gameStreak=0,date=new Date()){
 const d=daily(p,date),r=ensureRewards(p);
 recordExploration(p,mode);
 if(correct){d.right++;d.modes[mode]=true;d.streak++;d.best=Math.max(d.streak,d.best);r.bestStreak=Math.max(r.bestStreak,d.best,gameStreak);}
 else d.streak=0;
 return unlockMedals(p,date);
}
export function missionStatus(p,date=new Date()){
 const d=daily(p,date);
 return MISSIONS.map(m=>({...m,progress:Math.min(m.goal,m.value(d)),claimed:!!d.claimed[m.id]}));
}
export function claimMission(p,id,date=new Date()){
 const d=daily(p,date),m=MISSIONS.find(x=>x.id===id);
 if(!m||d.claimed[id]||m.value(d)<m.goal)return null;
 d.claimed[id]=true;p.coins+=m.coins;
 const r=ensureRewards(p);r.bestDailyClaims=Math.max(r.bestDailyClaims,MISSIONS.filter(x=>d.claimed[x.id]).length);
 unlockMedals(p,date);return m;
}
export function medalStatus(p){
 const r=ensureRewards(p);
 return MEDALS.map(m=>({...m,progress:Math.min(m.goal,m.value(p)),earned:r.medals[m.id]||null}));
}
