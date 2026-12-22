// Native installation is optional; the offline service worker is independent of it.
export function setupPWA({onOpen=()=>{},onUpdate=()=>{}}={}){
 const $=id=>document.getElementById(id),dialog=$('pwa-dialog'),action=$('pwa-install'),upgrade=$('pwa-update');
 const standalone=window.matchMedia('(display-mode: standalone)');
 const installed=()=>standalone.matches||navigator.standalone===true;
 let promptEvent=null,registration=null,offlineState='pending',updating=false,installationMessage='';
 const supported='serviceWorker' in navigator&&window.isSecureContext;
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 function render(){
  const isInstalled=installed();
  $('pwa-heading').textContent=isInstalled?'Tabuada Adventures instalado':'Instalar Tabuada Adventures';
  $('pwa-connection').textContent=navigator.onLine?'Conexão disponível':'Sem conexão';
  const descriptions={
   pending:'Preparando os arquivos para jogar sem internet…',
   ready:'✓ Pronto para jogar offline!',
   incomplete:'O cache ainda não está completo. Conecte-se à internet e recarregue a página.',
   error:'Não foi possível preparar o modo offline. Abra o jogo por HTTPS e tente recarregar.',
   unsupported:'O modo offline não está disponível neste navegador ou endereço.'
  };
  $('pwa-status').textContent=descriptions[offlineState];
  $('pwa-status').dataset.state=offlineState;
  $('pwa-icon-state').hidden=offlineState!=='ready';
  $('pwa-btn').title=offlineState==='ready'?'Aplicativo • offline pronto':'Instalação e modo offline';
  action.hidden=isInstalled||!promptEvent;
  $('pwa-instructions').hidden=isInstalled||!!promptEvent;
  $('pwa-manual').textContent=ios?'No Safari, toque em Compartilhar, Adicionar à Tela de Início e confirme (ative Abrir como App da Web, se aparecer).':'No menu do navegador, procure Instalar aplicativo ou Adicionar à tela inicial. Se a opção não aparecer, tente o Chrome ou Edge.';
  $('pwa-install-message').textContent=installationMessage;
  $('pwa-install-message').hidden=!installationMessage;
  upgrade.hidden=!registration?.waiting&&!updating;
  upgrade.disabled=updating;
  upgrade.textContent=updating?'Atualizando…':'Atualizar aplicativo';
 }
 function open(){onOpen();render();if(!dialog.open)dialog.showModal();checkOffline();if(navigator.onLine)registration?.update().catch(()=>{});}
 $('pwa-btn').onclick=open;$('pwa-rotate-btn').onclick=open;
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();promptEvent=event;installationMessage='';render();
 });
 window.addEventListener('appinstalled',()=>{promptEvent=null;installationMessage='Aplicativo instalado!';render();});
 standalone.addEventListener?.('change',render);
 action.onclick=async()=>{
  if(!promptEvent)return;
  const event=promptEvent;promptEvent=null;
  try{await event.prompt();const choice=await event.userChoice;installationMessage=choice.outcome==='accepted'?'Instalação solicitada! Abra o jogo pelo ícone.':'Você pode instalar quando quiser pelo menu do navegador.';}
  catch{installationMessage='Use a opção de instalação no menu do navegador.';}
  render();
 };
 // The active worker verifies that every precached file still exists.
 function checkOffline(){
  if(!supported)return;
  const worker=navigator.serviceWorker.controller||registration?.active;
  if(!worker)return;
  const channel=new MessageChannel();
  const timeout=setTimeout(()=>{channel.port1.close();if(offlineState==='pending'){offlineState='incomplete';render();}},5000);
  channel.port1.onmessage=event=>{
   clearTimeout(timeout);channel.port1.close();
   offlineState=event.data?.ready===true?'ready':'incomplete';render();
  };
  try{worker.postMessage({type:'CHECK_OFFLINE'},[channel.port2]);}catch{clearTimeout(timeout);offlineState='incomplete';render();}
 }
 function watchWorker(worker){
  if(!worker)return;
  worker.addEventListener('statechange',()=>{
   if(worker.state==='activated')checkOffline();
   if(worker.state==='redundant'&&!navigator.serviceWorker.controller){offlineState='error';}
   render();
  });
 }
 upgrade.onclick=()=>{
  const worker=registration?.waiting;if(!worker||updating)return;
  onUpdate();updating=true;render();worker.postMessage({type:'ACTIVATE_UPDATE'});
  setTimeout(()=>{if(updating){updating=false;render();}},10000);
 };
 window.addEventListener('online',()=>{render();checkOffline();registration?.update().catch(()=>{});});
 window.addEventListener('offline',()=>{render();checkOffline();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&navigator.onLine)registration?.update().catch(()=>{});});
 if(!supported){offlineState='unsupported';render();return;}
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(updating){window.location.reload();return;}
  checkOffline();render();
 });
 navigator.serviceWorker.register(new URL('../../sw.js',import.meta.url),{scope:new URL('../../',import.meta.url).href,updateViaCache:'none'}).then(reg=>{
  registration=reg;watchWorker(reg.installing);reg.addEventListener('updatefound',()=>{watchWorker(reg.installing);render();});
  render();checkOffline();
  navigator.serviceWorker.ready.then(()=>{checkOffline();render();});
 }).catch(()=>{offlineState='error';render();});
 render();
}
