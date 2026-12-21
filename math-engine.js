export const LEVELS = [
 {name:'Iniciante',tables:[1,2],icon:'🌱',world:'Vale das descobertas'},
 {name:'Explorador',tables:[3,4,5],icon:'🧭',world:'Floresta dos enigmas'},
 {name:'Aventureiro',tables:[6,7],icon:'⛰️',world:'Montanhas misteriosas'},
 {name:'Mestre',tables:[8,9,10],icon:'👑',world:'Reino do tesouro'}
];
export function makeQuestion(level,stats={},last='',optionCount=4){
 const pool=[];
 for(const a of LEVELS[level].tables)for(let b=1;b<=10;b++){
  const key=a+'x'+b;if(key===last)continue;
  const weight=1+Math.min(5,stats[key]?.wrong||0);for(let i=0;i<weight;i++)pool.push({a,b,key});
 }
 const q=pool[Math.floor(Math.random()*pool.length)];q.result=q.a*q.b;
 const opts=new Set([q.result]);
 for(let i=0;opts.size<optionCount&&i<100;i++){
  const delta=(Math.floor(Math.random()*6)+1)*(Math.random()<.5?-1:1)*(i<5?q.a:1);
  const v=q.result+delta;if(v>0&&v<=100)opts.add(v);
 }
 for(let v=1;opts.size<optionCount&&v<=100;v++)opts.add(v);
 q.options=[...opts];for(let i=q.options.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[q.options[i],q.options[j]]=[q.options[j],q.options[i]];}
 return q;
}
export function tablesLabel(t){return t.length===2?t.join(' e '):t.slice(0,-1).join(', ')+' e '+t.at(-1)}
