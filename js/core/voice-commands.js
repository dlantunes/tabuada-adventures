// Optional browser speech recognition. No microphone access until an explicit click.
// Only recognized commands are acted on; no transcripts/audio are stored by the game.
const numberWords={zero:0,um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,catorze:14,quatorze:14,quinze:15,dezesseis:16,dezasseis:16,dezessete:17,dezassete:17,dezoito:18,dezenove:19,dezanove:19,vinte:20,trinta:30,quarenta:40,cinquenta:50,sessenta:60,setenta:70,oitenta:80,noventa:90,cem:100};
export const normalize=text=>String(text??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
export function readNumber(text){
 const s=normalize(text);if(/^\d{1,3}$/.test(s)){const n=Number(s);return n<=100?n:null;}
 if(Object.hasOwn(numberWords,s))return numberWords[s];
 const parts=s.split(' e ');if(parts.length===2&&numberWords[parts[0]]>=20&&numberWords[parts[0]]<100&&numberWords[parts[0]]%10===0&&numberWords[parts[1]]>0&&numberWords[parts[1]]<10)return numberWords[parts[0]]+numberWords[parts[1]];
 return null;
}
const named={
 'jogar dado':'roll','jogue o dado':'roll','jogar o dado':'roll','lancar dado':'roll','lancar o dado':'roll','dado':'roll',
 'comecar':'start','iniciar':'start','comecar aventura':'start','iniciar aventura':'start','entrar na sala':'start','continuar':'continue','retomar':'continue','jogar novamente':'replay','tentar novamente':'replay',
 'pausar':'pause','pausar jogo':'pause','pausar aventura':'pause','parar':'stop-move','parar movimento':'stop-move',
 'esquerda':'left','para esquerda':'left','para a esquerda':'left','direita':'right','para direita':'right','para a direita':'right','cima':'up','para cima':'up','baixo':'down','para baixo':'down','pular':'jump','saltar':'jump',
 'repetir':'repeat','repetir pergunta':'repeat','repetir desafio':'repeat','ajuda':'help','comandos':'help','ouvir comandos':'help','mostrar comandos':'help','mostrar os comandos':'help','abrir ajuda':'help','fechar ajuda':'close-help','voltar ao jogo':'close-help','meu progresso':'progress','consultar progresso':'progress','progresso':'progress',
 'reiniciar':'reset','reiniciar aventura':'reset','reiniciar jogo':'reset','confirmar':'confirm','confirmar reinicio':'confirm','cancelar':'cancel',
 'trilha':'game','abrir trilha':'game','plataforma':'platform','abrir plataforma':'platform','escape room':'escape','abrir escape room':'escape','labirinto':'maze','abrir labirinto':'maze',
 'sair da tela cheia':'exit-fullscreen','tela cheia':'fullscreen','entrar em tela cheia':'fullscreen','desativar microfone':'off','desligar microfone':'off','parar escuta':'off','parar voz':'stop-voice','parar narracao':'stop-voice',
 'iniciante':'level-0','explorador':'level-1','aventureiro':'level-2','mestre':'level-3','encerrar partida':'end'};
// Whole-phrase matching keeps navigation separate from spoken math answers.
const levelNames={iniciante:'level-0',explorador:'level-1',aventureiro:'level-2',mestre:'level-3'};
const adventureNames={'trilha':'game','trilha da tabuada':'game','plataforma':'platform','plataforma da multiplicacao':'platform','escape room':'escape','escape room matematico':'escape','labirinto':'maze','labirinto da multiplicacao':'maze'};
function navigationPhrase(s){
 const level=s.match(/^(?:(?:quero (?:jogar|mudar|trocar|ir|selecionar|escolher)|mudar|trocar|ir|passar|selecionar|escolher|abrir|jogar|colocar|alterar|ativar)(?: de nivel)?(?: para| no| ao| o| em)?(?: o)? )?(?:nivel |dificuldade )?(iniciante|explorador|aventureiro|mestre)$/);
 if(level)return levelNames[level[1]];
 const adventure=s.match(/^(?:(?:quero (?:jogar|mudar|trocar|ir|abrir|escolher|experimentar)|mudar|trocar|ir|passar|selecionar|escolher|abrir|jogar|iniciar|comecar|experimentar)(?: de jogo| de aventura)?(?: para| na| no| ao| a| o| em)?(?: a| o)? )?(?:jogo (?:da |do |de )?|aventura (?:da |do |de )?)?(trilha(?: da tabuada)?|plataforma(?: da multiplicacao)?|escape room(?: matematico)?|labirinto(?: da multiplicacao)?)$/);
 return adventure?adventureNames[adventure[1]]:null;
}
export function parseCommand(text){
 let s=normalize(text).replace(/^tabuada (?:adventures )?/, '').replace(/^por favor /,'').replace(/ por favor$/,'');
 if(Object.hasOwn(named,s))return {type:named[s]};
 const navigation=navigationPhrase(s);if(navigation)return {type:navigation};
 const index=s.match(/^(?:alternativa|opcao) (?:numero )?(.+)$/);if(index){const n=readNumber(index[1]);if(n===null||n===0)return null;return n<=4?{type:'index',index:n-1}:{type:'value',value:n};}
 const n=readNumber(s.replace(/^(?:a )?(?:resposta|resultado|numero|responder)(?: e| igual a)? /,'').replace(/^e /,''));return n===null?null:{type:'value',value:n};
}
export function resolveAnswer(command,options=[]){
 if(command.type==='index')return options[command.index]??null;
 if(command.type==='value'&&options.includes(command.value))return command.value;
 return null;
}
export const recognitionSupported=()=>typeof (globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition)==='function';
// Wait for the native end event before reopening the microphone. The previous
// implementation aborted a successful result, racing the browser's audio session.
let inputHeld=false;
export const voiceInputHolding=()=>inputHeld;
export function createVoiceCommands({context,allowed,onCommand,onStatus,onListening=()=>{},onReady=()=>{},onHeard=()=>{},speechBusy=()=>false}){
 let enabled=false,rec=null,timer=null,watch=null,listen=false,processing=false,misses=0,failures=0,session=0,armedContext=null,statusText='',statusState='';
 const status=(state,message)=>{if(statusText===message&&statusState===state)return;statusText=message;statusState=state;onStatus({state,message,enabled});};
 const setListening=value=>{inputHeld=enabled&&!value;if(listen!==value){listen=value;onListening(value);}};
 const clear=()=>{clearTimeout(timer);timer=null;};
 function clearWatch(){clearTimeout(watch);watch=null;}
 function schedule(delay=180){clear();if(!enabled)return;timer=setTimeout(start,delay);}
 function finish(old){if(rec!==old)return;clearWatch();rec=null;setListening(false);if(enabled)schedule();}
 function endNative(old){
  if(rec!==old)return;setListening(false);clearWatch();
  // A native engine may omit onend after abort. Allow a bounded recovery window.
  watch=setTimeout(()=>{if(rec===old){rec=null;try{old.abort();}catch{}schedule(300);}},1600);
  try{old.abort();}catch{finish(old);}
 }
 function off(message='Microfone desligado.'){enabled=false;session++;processing=false;clear();clearWatch();const old=rec;rec=null;setListening(false);if(old)try{old.abort();}catch{}status('off',message);}
 function start(){
  if(!enabled||rec||processing)return;
  if(!allowed()||speechBusy()){status('waiting',speechBusy()?'Aguardando a narração.':'Aguardando a partida.');schedule(160);return;}
  const C=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
  if(!C){off('Reconhecimento de voz indisponível neste navegador.');return;}
  let r;try{r=new C();}catch{off('Não foi possível abrir o microfone.');return;}
  const id=session,at=context();armedContext=at;rec=r;let gotResult=false,ended=false,reportedError=false;
  const valid=()=>enabled&&rec===r&&id===session&&!ended;
  r.lang='pt-BR';r.continuous=false;r.interimResults=false;r.maxAlternatives=3;
  r.onstart=()=>{if(!valid())return;clearWatch();setListening(true);status('listening','Ouvindo… fale o comando ou o número da resposta.');onReady();watch=setTimeout(()=>{if(valid()&&!gotResult){misses++;if(misses>=5)off('Escuta encerrada por inatividade. Toque no microfone para retomar.');else endNative(r);}},20000);};
  r.onresult=e=>{
   if(!valid()||gotResult)return;const result=e.results[e.resultIndex||0];if(!result?.isFinal)return;
   gotResult=true;clearWatch();setListening(false);misses=0;failures=0;
   const transcript=result[0]?.transcript||'';onHeard(transcript);
   // Execute only the transcript actually displayed to the player.
   const command=parseCommand(transcript);
   if(context()!==at||!allowed()){status('waiting','A rodada mudou. Repita o comando.');endNative(r);return;}
   if(!command){status('waiting','Não reconheci esse comando. Diga ajuda ou consulte a lista.');}
   else{
    processing=true;status('working','Comando reconhecido.');
    Promise.resolve().then(()=>enabled&&id===session&&onCommand(command)).then(reply=>{if(enabled&&id===session&&reply)status('waiting',reply);}).catch(()=>{if(enabled&&id===session)status('waiting','Não foi possível executar o comando.');}).finally(()=>{if(id===session){processing=false;if(enabled&&!rec)schedule();}});
   }
   // Normally continuous=false produces onend. Do not abort a successful result.
   watch=setTimeout(()=>{if(valid()){try{r.stop();}catch{}if(rec===r)endNative(r);}},2000);
  };
  r.onerror=e=>{if(!valid())return;const code=e.error;reportedError=true;
   if(code==='no-speech'){if(++misses>=5){off('Escuta encerrada por inatividade. Toque no microfone para retomar.');return;}status('waiting','Não ouvi voz. Tentando novamente…');endNative(r);return;}
   if(code==='aborted'){setListening(false);if(!watch)watch=setTimeout(()=>finish(r),1600);return;}
   if(code==='network'&&++failures<=2){status('waiting','Falha temporária de rede. Reconectando…');endNative(r);return;}
   off(({'not-allowed':'O navegador bloqueou a escuta. Toque no microfone e permita o acesso para retomar.','service-not-allowed':'Serviço de reconhecimento bloqueado neste navegador.','audio-capture':'Microfone indisponível. Verifique o dispositivo.',network:'Falha de rede no reconhecimento. Verifique a conexão e tente novamente.'})[code]||'Reconhecimento interrompido. Toque no microfone para tentar novamente.');
  };
  r.onend=()=>{if(!valid())return;ended=true;if(listen&&!gotResult&&!reportedError&&!misses&&++failures>=4){off('A escuta foi interrompida pelo navegador. Toque no microfone para retomar.');return;}finish(r);};
  status('starting','Preparando microfone…');
  watch=setTimeout(()=>{if(valid()){if(++failures>2)off('Não foi possível iniciar a escuta. Toque no microfone para tentar novamente.');else endNative(r);}},7500);
  try{r.start();}catch{clearWatch();rec=null;if(++failures<=3){status('waiting','Reabrindo a escuta…');schedule(600);}else off('Não foi possível iniciar o microfone. Tente novamente.');}
 }
 function enable(){if(enabled)return;if(!recognitionSupported()){off('Reconhecimento de voz indisponível neste navegador.');return;}enabled=true;session++;misses=failures=0;setListening(false);status('starting','Preparando microfone…');start();}
 function interrupt(){if(!enabled)return;setListening(false);status('waiting','Aguardando a narração ou a próxima rodada.');if(rec&&!processing)endNative(rec);else if(!rec&&!processing)schedule();}
 function reconcile(){if(enabled&&rec&&listen&&(!allowed()||context()!==armedContext))interrupt();}
 return {enable,off,interrupt,reconcile,isEnabled:()=>enabled,isListening:()=>listen};
}
