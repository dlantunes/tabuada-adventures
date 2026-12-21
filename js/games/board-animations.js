// Presentation-only utilities; game rules and saved state remain in board-game.js.
const faces=['⚀','⚁','⚂','⚃','⚄','⚅'];
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export const reducedMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export function movementPath(from,to){
 const steps=[];
 for(let n=from;n!==to;) {n+=Math.sign(to-n);steps.push(n);}
 return steps;
}
export function stepDuration(count){return Math.max(75,Math.min(245,Math.round(2500/Math.max(count,1))));}

export async function animateDice(dice,result){
 if(!dice)return;
 dice.setAttribute('aria-label','Dado sendo lançado');
 if(!reducedMotion()){
  dice.classList.add('dice-rolling');
  for(let i=0;i<11;i++){dice.textContent=faces[i%6];await pause(75+i*3);}
  dice.classList.remove('dice-rolling');
 }
 dice.textContent=faces[result-1];
 dice.setAttribute('aria-label','Resultado do dado: '+result);
 if(!reducedMotion()){
  dice.classList.add('dice-landed');await pause(300);dice.classList.remove('dice-landed');
 }
}

export async function animateMovement({map,board,from,to,avatar,update}){
 const steps=movementPath(from,to);
 if(!steps.length||reducedMotion()){update(to);return;}
 const cells=[...board.children],start=cells[from];
 if(!start||!cells[to]){update(to);return;}
 // Keep the token above the trail so it can travel smoothly between adjacent cells.
 const token=document.createElement('span');token.className='travel-token';token.textContent=avatar;token.setAttribute('aria-hidden','true');
 const coords=n=>{
  const mapRect=map.getBoundingClientRect(),r=cells[n].getBoundingClientRect();
  const scaleX=mapRect.width/map.offsetWidth||1,scaleY=mapRect.height/map.offsetHeight||1;
  return {x:(r.left-mapRect.left+r.width/2)/scaleX,y:(r.top-mapRect.top+r.height*.08)/scaleY};
 };
 let old=start;
 // Preserve the permanent token until the animated one is positioned.
 const original=start.querySelector('.token');
 const setPosition=pos=>{token.style.left=pos.x+'px';token.style.top=pos.y+'px';};
 setPosition(coords(from));map.append(token);if(original)original.style.visibility='hidden';
 const duration=stepDuration(steps.length);
 try{
  for(const n of steps){
   const target=cells[n],a=coords(Number(old.dataset.position)),b=coords(n);
   setPosition(b);
   if(typeof token.animate==='function'){
    const animation=token.animate([
      {transform:'translate(-50%,-50%) translate('+ (a.x-b.x)+'px,'+(a.y-b.y)+'px) scale(1)'},
      {transform:'translate(-50%,-50%) translate('+ ((a.x-b.x)/2)+'px,'+((a.y-b.y)/2-12)+'px) scale(1.12)',offset:.5},
      {transform:'translate(-50%,-50%) scale(1)'}
    ],{duration,easing:'ease-in-out'});
    await animation.finished.catch(()=>{});
   }else await pause(duration);
   old.classList.remove('current','stepping');target.classList.add('stepping');old=target;update(n);
  }
 } finally {token.remove();if(original)original.style.visibility='';}
}
export function fillConfetti(host){
 host.replaceChildren();
 const colors=['#FFD15C','#FF846C','#4EBA80','#66C7E7','#B79AF2','#FFF4C2'];
 for(let i=0;i<48;i++){
  const piece=document.createElement('i');piece.style.setProperty('--x',((i*37+9)%100)+'%');piece.style.setProperty('--delay',((i*17)%20)/10+'s');piece.style.setProperty('--duration',(2.1+(i%7)*.19)+'s');piece.style.setProperty('--spin',((i%2?1:-1)*(320+i*18))+'deg');piece.style.background=colors[i%colors.length];host.append(piece);
 }
}
