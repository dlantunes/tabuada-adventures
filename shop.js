// Cosmetics only: purchases never change the math difficulty, lives or game rules.
export const HEROES=Object.freeze([
 {id:'🐶',name:'Caramelo',price:12,desc:'Um amigo cheio de energia.'},
 {id:'🐰',name:'Coelhinho',price:18,desc:'Rápido e curioso.'},
 {id:'🐱',name:'Gatinho',price:25,desc:'Um mestre das descobertas.'},
 {id:'🐺',name:'Lobo',price:30,desc:'O guardião da trilha.'},
 {id:'🦉',name:'Coruja',price:40,desc:'A sábia das multiplicações.'},
 {id:'🦁',name:'Leão',price:50,desc:'O rei das aventuras.'},
 {id:'🦊',name:'Raposa',price:0,desc:'Exploradora original.'},
 {id:'🐸',name:'Sapo',price:0,desc:'Saltador da floresta.'},
 {id:'🐼',name:'Panda',price:0,desc:'Amigo das aventuras.'},
 {id:'🐯',name:'Tigre',price:0,desc:'Valente e divertido.'},
 {id:'🐨',name:'Coala',price:0,desc:'Aventureiro tranquilo.'},
 {id:'🐵',name:'Macaquinho',price:0,desc:'Curioso e brincalhão.'}
]);
export const FREE_HEROES=HEROES.filter(x=>x.price===0).map(x=>x.id);
export const SCENES=Object.freeze([
 {id:'island',name:'Ilha tropical',icon:'🌴',price:20,desc:'Mar azul, coqueiros e areia dourada.',board:['#a9e6bd','#63cdb0','#ffedaf','#63c6e7'],decor:['🌴','🐚','🌺','🪸','🌴','⭐','🌴','🐚','🌺'],
  platform:{sky:'#a1e8f4',horizon:'#fff0bc',far:'#8ddac4',near:'#57bca1',leaf:'#268e73',grass:'#72c685',soil:'#e2b77b'},
  escape:{bg:'#1e5558',wall:'#61a69c',edge:'#397b76',face:'#89c8bc',floor:'#f3dfaa',tile:'#ddc68a',door:'#91683b',trim:'#e6c67a'},
  maze:{outer:'#a8e8d7',path:'#fff0be',line:'#e9cd8b',wall:'#248b78',edge:'#1b6e62',leaf:'#75d0ae'}},
 {id:'ice',name:'Reino de gelo',icon:'❄️',price:30,desc:'Neve, cristais e montanhas geladas.',board:['#e4f6ff','#9bcde9','#d5f5ff','#82b9e9'],decor:['🌲','❄️','🧊','❄️','🌲','🧊','🌲','❄️','🧊'],
  platform:{sky:'#8dbee9',horizon:'#f0faff',far:'#c6e1f4',near:'#9bc7e2',leaf:'#538eac',grass:'#e5faff',soil:'#90abc7'},
  escape:{bg:'#213e61',wall:'#70a7cb',edge:'#466e99',face:'#a6dbed',floor:'#d9f1fb',tile:'#b1d7ee',door:'#557da4',trim:'#bbebff'},
  maze:{outer:'#d7f0ff',path:'#f1fbff',line:'#c4e7f5',wall:'#558eb7',edge:'#396689',leaf:'#b6eef9'}},
 {id:'desert',name:'Deserto dourado',icon:'🏜️',price:40,desc:'Dunas alaranjadas e um oásis escondido.',board:['#ffedb1','#e8ae66','#fff2cc','#5cb6c7'],decor:['🌵','🏜️','🪨','🌵','🌴','🌵','🐪','🏜️','🌴'],
  platform:{sky:'#ffc378',horizon:'#fff0b7',far:'#efbc83',near:'#d69a61',leaf:'#748f56',grass:'#b8ad67',soil:'#b57c46'},
  escape:{bg:'#553a2d',wall:'#bd895d',edge:'#8b5a39',face:'#dfb479',floor:'#f4dc9d',tile:'#dfbb76',door:'#8e572d',trim:'#ffcf78'},
  maze:{outer:'#f3c789',path:'#fff1c4',line:'#e3bf7c',wall:'#a77643',edge:'#7f522c',leaf:'#d3ac62'}},
 {id:'space',name:'Noite estelar',icon:'🌙',price:55,desc:'Lua, estrelas e um céu de fantasia.',board:['#6779ad','#403d7e','#b29bd5','#6a90d4'],decor:['🌙','⭐','🌲','✨','⭐','🌙','🌲','✨','⭐'],
  platform:{sky:'#242c60',horizon:'#8c78bf',far:'#625e9a',near:'#454c83',leaf:'#635b9e',grass:'#a1a1d9',soil:'#656488'},
  escape:{bg:'#211e43',wall:'#7771ac',edge:'#474373',face:'#a69ed4',floor:'#d5cef2',tile:'#b9aedc',door:'#655786',trim:'#d1b9f3'},
  maze:{outer:'#655d9e',path:'#e8dcfa',line:'#c7b8e1',wall:'#7965ad',edge:'#4f407c',leaf:'#a899cf'}},
 {id:'classic',name:'Aventura clássica',icon:'🌿',price:0,desc:'Os cenários originais de cada nível.',board:['#c0e99a','#8aca83','#f1e1a6','#80cce2'],decor:['🌴','🌳','🌲','🪨','🌳','🍄','🌴','🌲','🌼']}
]);
export const sceneById=id=>SCENES.find(x=>x.id===id)||SCENES.at(-1);
export function ensureCollection(p){
 const previous=p.collection&&typeof p.collection==='object'?p.collection:{};
 const ownedHeroes=Array.isArray(previous.heroes)?previous.heroes:[];
 const ownedScenes=Array.isArray(previous.scenes)?previous.scenes:[];
 p.collection={heroes:[...new Set([...FREE_HEROES,...ownedHeroes.filter(id=>HEROES.some(h=>h.id===id))])],scenes:[...new Set(['classic',...ownedScenes.filter(id=>SCENES.some(s=>s.id===id))])],scene:previous.scene||'classic'};
 // Existing profiles retain their original avatar and all coins/progress.
 if(!p.collection.heroes.includes(p.avatar))p.avatar=FREE_HEROES[0];
 if(!p.collection.scenes.includes(p.collection.scene))p.collection.scene='classic';
 return p.collection;
}
export const activeScene=p=>sceneById(p.collection?.scenes?.includes(p.collection?.scene)?p.collection.scene:'classic');
export function owns(p,kind,id){const c=ensureCollection(p);return (kind==='hero'?c.heroes:kind==='scene'?c.scenes:[]).includes(id);}
export function equipped(p,kind,id){return kind==='hero'?p.avatar===id:kind==='scene'?activeScene(p).id===id:false;}
export function cosmetic(p,kind,id,{buy=false}={}){
 const item=(kind==='hero'?HEROES:kind==='scene'?SCENES:[]).find(x=>x.id===id);
 if(!item)return {ok:false,reason:'invalid'};
 const collection=ensureCollection(p),list=kind==='hero'?collection.heroes:collection.scenes;
 const already=list.includes(id);
 if(!already){
  if(!buy)return {ok:false,reason:'locked'};
  if(!Number.isFinite(p.coins)||p.coins<item.price)return {ok:false,reason:'funds'};
  p.coins-=item.price;list.push(id);
 }
 if(kind==='hero')p.avatar=id;else collection.scene=id;
 return {ok:true,purchased:!already,item};
}
