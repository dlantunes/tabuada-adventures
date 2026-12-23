// Prepare the optional guide during idle time; submit only contextual help on request.
const guides={
 game:['Trilha da Tabuada','Escolha um nível de dificuldade.','Jogue o dado e responda à multiplicação.','Se acertar, avance o número de casas indicado pelo dado.','Se errar, você perde uma vida e volta algumas casas. Você começa com cinco vidas.','Chegue ao tesouro.'],
 platform:['Plataforma da Multiplicação','Escolha um nível de dificuldade.','Observe a multiplicação apresentada na tela.','Use os botões de direção para mover o personagem e o botão de salto para pular.','Colete a resposta correta antes do fim do tempo.','Use o botão de pausa se precisar de mais tempo para ler as instruções.'],
 escape:['Escape Room Matemático','Observe a multiplicação apresentada na tela.','Escolha a resposta correta para abrir a porta antes que o tempo termine.','No celular, toque na resposta. No computador, você também pode usar as teclas de um a quatro.','Ao resolver os desafios, avance até a saída.'],
 maze:['Labirinto da Multiplicação','Observe a multiplicação no alto da tela.','Use as quatro setas para mover o personagem pelo labirinto.','Encontre a resposta correta antes que o tempo termine.','A cada rodada, explore um novo labirinto.'],
 shop:['Loja e moedas','Ganhe moedas jogando e completando missões.','Use as moedas para desbloquear personagens e cenários.','Escolha um item da sua coleção para jogar com ele.'],
 rewards:['Missões e conquistas','Complete missões diárias praticando a tabuada.','Resgate as recompensas disponíveis.','Colecione medalhas ao alcançar novas conquistas.'],
 stats:['Meu progresso','Veja quantas respostas corretas você deu.','Acompanhe os níveis concluídos e o desempenho por tabuada.','Pratique as multiplicações em que tem mais dificuldade.'],
 general:['Orientações gerais','Escolha uma das quatro aventuras no menu.','Escolha seu nível de dificuldade.','No celular, gire o aparelho na horizontal para jogar.','O botão de pausa interrompe o tempo nos jogos com movimento.','O progresso fica salvo neste navegador.']
};
export const guideText=topic=>[...(guides[topic]||guides.general)];
// The help is rendered locally, even when the third-party service is unavailable.
export function setupLibrasGuide(){
 const $=id=>document.getElementById(id);
 const topic=$('libras-topic'),status=$('libras-status'),retry=$('libras-retry'),repeat=$('libras-repeat'),manual=$('libras-manual'),fullText=$('libras-guide-list');
 let active=false,loading=false,loaded=false,script=null,observer=null,requestId=0,loadId=0,loadDeadline=0,warmScheduled=false;
 const widgetRoots=new Set();
 const baseline=new Set(document.body.children);
 function markRoot(el){
  if(!(el instanceof HTMLElement)||baseline.has(el)||['SCRIPT','STYLE','LINK'].includes(el.tagName))return;
  if(widgetRoots.has(el))return;
  widgetRoots.add(el);el.classList.add('libras-widget-host');
  // Give the provider's floating panel a layer above the non-modal guide.
  if(getComputedStyle(el).position==='static')el.style.position='relative';
  el.style.zIndex='2147483000';
 }
 function discover(){
  // The provider adds its own host(s) to the document; the app itself has
  // no late body children. Track them so they vanish when help is closed.
  for(const el of document.body.children)markRoot(el);
  const button=window.VLibrasWidget?.initBtn;
  if(button){
   let root=button.getRootNode?.();
   while(root?.host){const host=root.host;markRoot(host);root=host.getRootNode();}
  }
  return Boolean(button);
 }
 function render(){
  const [title,...items]=guides[topic.value]||guides.general;
  $('libras-guide-title').textContent=title;
  fullText.textContent=items.join('\n\n');
 }
 function select(value){topic.value=Object.prototype.hasOwnProperty.call(guides,value)?value:'general';render();}
 // Discover controls only inside the provider's own hosts, including open
 // shadow roots. The widget's public docs do not expose a stable playback API.
 function visible(el){
  return !!el?.isConnected&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none';
 }
 function widgetControls(selector){
  const found=new Set(),seen=new Set();
  function scan(root){
   if(!root||seen.has(root))return;seen.add(root);
   if(root.matches?.(selector)&&visible(root))found.add(root);
   for(const el of root.querySelectorAll?.('*')||[]){
    if(el.matches(selector)&&visible(el))found.add(el);
    if(el.shadowRoot)scan(el.shadowRoot);
   }
   if(root.shadowRoot)scan(root.shadowRoot);
  }
  discover();for(const root of widgetRoots)scan(root);
  return [...found];
 }
 function name(el){return (el.getAttribute('aria-label')||el.getAttribute('title')||el.textContent||'').trim().replace(/\s+/g,' ').toLowerCase();}
 function findButton(pattern){return widgetControls('button,[role="button"]').find(el=>pattern.test(name(el))&&!el.disabled&&el.getAttribute('aria-disabled')!=='true');}
 function setControls(busy=false){repeat.disabled=!loaded||busy;manual.disabled=!loaded;}
 function cancel(){requestId++;setControls();}
 function openAvatar(){
  const button=window.VLibrasWidget?.initBtn;
  const alreadyOpen=widgetControls('textarea,iframe,canvas').length>0||!!findButton(/(^|\s)(fechar|menu|tradutor)(\s|$)/i);
  if(!alreadyOpen&&visible(button)&&button.getAttribute('aria-expanded')!=='true')button.click();
 }
 function textField(){return widgetControls('textarea').find(el=>!el.disabled&&!el.readOnly);}
 function writeText(input,text){
  const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')?.set;
  if(setter)setter.call(input,text);else input.value=text;
  input.dispatchEvent(new Event('input',{bubbles:true,composed:true}));
  input.dispatchEvent(new Event('change',{bubbles:true,composed:true}));
 }
 function submitBySelection(){
  // Alternate documented interaction: click a translatable text block.
  // Select the entire local paragraph, not the user's profile or game data.
  fullText.scrollIntoView({block:'nearest'});
  const rect=fullText.getBoundingClientRect();
  const clientX=Math.round(rect.left+Math.min(12,rect.width/2));
  const clientY=Math.round(rect.top+Math.min(12,rect.height/2));
  const opts={bubbles:true,cancelable:true,composed:true,view:window,clientX,clientY,button:0};
  if(typeof PointerEvent==='function')fullText.dispatchEvent(new PointerEvent('pointerover',{...opts,pointerType:'mouse'}));
  for(const type of ['mouseover','mousemove'])fullText.dispatchEvent(new MouseEvent(type,opts));
  const selection=window.getSelection?.();
  if(selection){const range=document.createRange();range.selectNodeContents(fullText);selection.removeAllRanges();selection.addRange(range);}
  fullText.dispatchEvent(new MouseEvent('click',opts));
  if(selection)setTimeout(()=>{if(selection.anchorNode&&fullText.contains(selection.anchorNode))selection.removeAllRanges();},2500);
 }
 function autoTranslate(){
  if(!active||!loaded)return;
  const id=++requestId;
  setControls(true);
  status.textContent='Abrindo o avatar e preparando a tradução das instruções…';
  try{openAvatar();}catch{}
  const started=Date.now();let menuOpened=false,translatorOpened=false,filled=false;
  const current=()=>active&&id===requestId;
  function finish(message){if(!current())return;status.textContent=message;setControls();}
  function attempt(){
   if(!current())return;
   try{
    const input=textField();
    if(input){
     if(!filled){writeText(input,fullText.textContent.replace(/\s+/g,' ').trim());filled=true;setTimeout(attempt,300);return;}
     const play=findButton(/traduzir|iniciar tradução|reproduzir/i);
     if(play){play.click();finish('Tradução solicitada. Se o avatar não começar, use Repetir tradução ou Traduzir manualmente.');return;}
    }else {
     const translator=findButton(/^(?:abrir )?tradutor$/i);
     if(translator&&!translatorOpened){translatorOpened=true;translator.click();}
     else if(!menuOpened){const menu=findButton(/^(?:abrir )?menu(?: de opções)?$/i);if(menu){menuOpened=true;menu.click();}}
    }
    if(Date.now()-started>=10000){
     if(filled){finish('Texto preparado no tradutor. Se necessário, toque em Traduzir na janela do avatar.');return;}
     submitBySelection();
     finish('Tradução contextual solicitada. Se não iniciar, toque no texto das instruções ou use Traduzir manualmente.');return;
    }
   }catch{finish('Não foi possível iniciar automaticamente. Use Traduzir manualmente e toque nas instruções.');return;}
   setTimeout(attempt,350);
  }
  setTimeout(attempt,100);
 }
 function manualTranslate(){
  cancel();if(!active||!loaded)return;
  try{openAvatar();}catch{}
  status.textContent='Selecione o texto das instruções no próprio jogo ou use o menu Tradutor do avatar.';
 }
 topic.addEventListener('change',()=>{render();if(active&&loaded)autoTranslate();});
 repeat.addEventListener('click',autoTranslate);
 manual.addEventListener('click',manualTranslate);
 function ready(){
  loaded=true;loading=false;retry.hidden=true;setControls();
  if(active)autoTranslate();
 }
 function unavailable(message){
  loading=false;if(active){status.textContent=message;retry.hidden=false;}setControls();
 }
 function canWarm(){
  const connection=navigator.connection;
  return navigator.onLine!==false&&!document.hidden&&!connection?.saveData&&!['slow-2g','2g'].includes(connection?.effectiveType);
 }
 function scheduleWarm(){
  if(warmScheduled||active||loading||loaded||!canWarm())return;
  warmScheduled=true;
  const prepare=()=>{warmScheduled=false;if(!active&&!loading&&!loaded&&canWarm())loadTranslator();};
  // Wait for the game shell to finish loading, then give it a chance to render.
  // No translation, profile data or game information is submitted in this step.
  if(typeof window.requestIdleCallback==='function')window.requestIdleCallback(prepare,{timeout:2000});
  else setTimeout(prepare,600);
 }
 function loadTranslator(){
  if(!active&&!canWarm())return;
  if(discover()||loaded){ready();return;}
  if(!navigator.onLine){if(active)unavailable('Sem internet. As instruções abaixo continuam disponíveis em texto.');return;}
  if(active){
   retry.hidden=true;setControls(true);
   status.textContent='Preparando o VLibras. As instruções já estão disponíveis abaixo…';
  }
  if(loading){
   if(active)loadDeadline=Math.max(loadDeadline,Date.now()+20000);
   return;
  }
  loading=true;loadDeadline=Date.now()+20000;
  const id=++loadId;
  if(!observer){observer=new MutationObserver(discover);observer.observe(document.body,{childList:true});}
  if(!script){
   const element=document.createElement('script');
   script=element;
   element.src='https://vlibras.gov.br/app/vlibras-plugin.js';element.async=true;element.referrerPolicy='no-referrer';
   element.onerror=()=>{
    if(script!==element)return;
    element.remove();script=null;
    unavailable('O serviço VLibras não carregou. Confira a conexão e tente novamente.');
   };
   document.head.append(element);
  }
  function check(){
   if(!loading||id!==loadId)return;
   if(discover()){ready();return;}
   if(Date.now()>=loadDeadline){unavailable('O tradutor ainda não está disponível. Você pode ler a ajuda ou tentar novamente.');return;}
   setTimeout(check,200);
  }
  check();
 }
 retry.addEventListener('click',()=>loadTranslator());
 window.addEventListener('online',()=>{if(active)loadTranslator();else scheduleWarm();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleWarm();});
 // A hover/focus over the accessibility button can also start preparation.
 // Do not open the widget or send help until the user actually requests it.
 for(const id of ['libras-btn','libras-rotate-btn']){
  $(id)?.addEventListener('pointerenter',scheduleWarm,{passive:true});
  $(id)?.addEventListener('focus',scheduleWarm);
 }
 if(document.readyState==='complete')scheduleWarm();
 else window.addEventListener('load',scheduleWarm,{once:true});
 return {select,open(){active=true;loadTranslator();},close(){active=false;cancel();try{findButton(/^(pausar|pausa)(?:\s+.*)?$/i)?.click();}catch{}discover();}};
}
