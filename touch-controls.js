// Keep long presses on the playing surface from opening native touch callouts,
// selecting text, or initiating a drag. Profile and other forms stay untouched.
export function installGameTouchProtection(root=document){
 for(const surface of root.querySelectorAll('[data-game-surface]')){
  const suppress=event=>{
   if(event.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))return;
   event.preventDefault();
  };
  for(const name of ['contextmenu','selectstart','dragstart']){
   surface.addEventListener(name,suppress,{capture:true,passive:false});
  }
 }
}
