// Viewport-only presentation. Existing profiles and game engines are unchanged.
let compact=false,blocked=false,requested=false,nativeEntered=false;
export const isCompact=()=>compact;
export const isOrientationBlocked=()=>blocked;
export function layoutSize(width,height){
 // Keep the full logical interface available even on short, wide phone screens.
 const scale=Math.min(1,width/780,height/380);
 return {scale,width:width/scale,height:height/scale};
}
export function setupLandscape({onPortrait=()=>{}}={}){
 const $=id=>document.getElementById(id),frame=$('app-frame'),notice=$('rotate-notice'),toggle=$('fullscreen-btn'),root=document.documentElement;
 const coarse=window.matchMedia('(any-pointer: coarse)');
 const native=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
 function update(){
  const w=window.innerWidth,h=window.innerHeight;
  const mobile=coarse.matches||Math.min(w,h)<=600;
  compact=mobile||requested||native();
  const portrait=compact&&window.matchMedia('(orientation: portrait)').matches;
  const changed=portrait!==blocked;blocked=portrait;
  document.body.classList.toggle('compact-play',compact);
  document.body.classList.toggle('orientation-blocked',blocked);
  notice.hidden=!blocked;frame.inert=blocked;
  if(compact){
   const vp=window.visualViewport;
   const vw=Math.max(1,Math.min(w,vp?.width||w)),vh=Math.max(1,Math.min(h,vp?.height||h));
   const styles=getComputedStyle(root);
   const inset=side=>Math.max(0,parseFloat(styles.getPropertyValue('--safe-'+side))||0);
   const fit=layoutSize(Math.max(1,vw-inset('left')-inset('right')),Math.max(1,vh-inset('top')-inset('bottom')));
   frame.style.setProperty('--layout-width',fit.width+'px');frame.style.setProperty('--layout-height',fit.height+'px');frame.style.setProperty('--layout-scale',fit.scale);
  }
  toggle.textContent=requested||native()?'⤡':'⛶';
  toggle.setAttribute('aria-label',requested||native()?'Sair da tela cheia':'Entrar em tela cheia');toggle.title=toggle.getAttribute('aria-label');
  if(changed&&blocked)onPortrait();
 }
 async function enter(){
  requested=true;update();
  try{
   if(root.requestFullscreen)await root.requestFullscreen();
   else if(root.webkitRequestFullscreen)await root.webkitRequestFullscreen();
   if(native()){nativeEntered=true;try{await screen.orientation?.lock?.('landscape');}catch{}}
  }catch{/* Compact layout works without native fullscreen. */}
  update();
 }
 async function leave(){
  requested=false;
  try{screen.orientation?.unlock?.();}catch{}
  try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.webkitFullscreenElement)await document.webkitExitFullscreen();}catch{}
  update();
 }
 toggle.addEventListener('click',()=>requested||native()?leave():enter());
 $('rotate-fullscreen').addEventListener('click',enter);
 function fullscreenChanged(){if(native())nativeEntered=true;else if(nativeEntered){nativeEntered=false;requested=false;try{screen.orientation?.unlock?.();}catch{}}update();}
 document.addEventListener('fullscreenchange',fullscreenChanged);
 document.addEventListener('webkitfullscreenchange',fullscreenChanged);
 window.addEventListener('resize',update);window.visualViewport?.addEventListener('resize',update);coarse.addEventListener?.('change',update);
 update();
}
