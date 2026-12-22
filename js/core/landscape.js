// Viewport-only presentation. Existing profiles and game engines are unchanged.
let compact=false,blocked=false,requested=false,nativeEntered=false,started=false;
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
  const standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  const mobile=coarse.matches||Math.min(w,h)<=600;
  compact=mobile||standalone||requested||native();
  const portrait=compact&&window.matchMedia('(orientation: portrait)').matches;
  const needsStart=mobile&&!standalone&&!started&&!native();
  const changed=(portrait||needsStart)!==blocked;blocked=portrait||needsStart;
  $('rotate-title').textContent=portrait?'Gire seu dispositivo':'Prepare-se para a aventura!';
  $('rotate-message').textContent=portrait?'Jogue na horizontal para ver toda a aventura, sem rolar a tela.':'Toque no botão abaixo para aproveitar o jogo em tela ampliada.';
  $('rotate-fullscreen').textContent=needsStart?'Iniciar em tela cheia':'Entrar em tela cheia';
  document.body.classList.toggle('compact-play',compact);
  document.body.classList.toggle('orientation-blocked',blocked);
  notice.hidden=!blocked;frame.inert=blocked||Boolean($('libras-dialog')?.open);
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
  started=true;requested=true;update();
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
