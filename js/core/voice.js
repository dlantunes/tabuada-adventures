// Optional native speech synthesis. Game state, player names and profile data
// are never collected; only short contextual instruction/question strings.
import {setNarrationActive} from './audio.js';
const KEY='tabuada-voice-v1', defaults={automatic:false,rate:1,volume:1,voiceId:""};
const clamp=(n,min,max,fallback)=>Number.isFinite(Number(n))?Math.min(max,Math.max(min,Number(n))):fallback;
function load(){try{const p=JSON.parse(localStorage.getItem(KEY));return {automatic:p?.automatic===true,rate:clamp(p?.rate??1,.7,1.4,1),volume:clamp(p?.volume??1,0,1,1),voiceId:typeof p?.voiceId==='string'?p.voiceId:""};}catch{return {...defaults};}}
let preferences=load(),job=null,serial=0;
const seenQuestions=new WeakSet(),seenFeedback=new WeakSet(),seenOutcomes=new WeakSet();
const synth=()=>globalThis.speechSynthesis;
export const narrationBusy=()=>!!job;
const narrationEvent=()=>globalThis.document?.dispatchEvent(new Event('tabuada-narration-change'));
export const voiceSupported=()=>!!synth()&&typeof globalThis.SpeechSynthesisUtterance==='function';
export const voicePreferences=()=>({...preferences});
export function configureVoice(p={}){
 preferences={automatic:typeof p.automatic==='boolean'?p.automatic:preferences.automatic,rate:clamp(p.rate??preferences.rate,.7,1.4,1),volume:clamp(p.volume??preferences.volume,0,1,1),voiceId:typeof p.voiceId==='string'?p.voiceId:preferences.voiceId};
 try{localStorage.setItem(KEY,JSON.stringify(preferences));}catch{}
 if(!preferences.volume||p.automatic===false&&job?.mode!=='help')stopVoice();
 return voicePreferences();
}
const voiceId=v=>v.voiceURI||v.name+'|'+v.lang;
function portugueseVoices(){
 try{return (synth()?.getVoices?.()||[]).filter(v=>/^pt(?:[-_]|$)/i.test(v.lang));}catch{return [];}
}
export function availableVoices(){
 const seen=new Set();
 return portugueseVoices().sort((a,b)=>Number(/^pt[-_]br$/i.test(b.lang))-Number(/^pt[-_]br$/i.test(a.lang))||Number(b.localService)-Number(a.localService)||a.name.localeCompare(b.name,'pt-BR')).filter(v=>{const id=voiceId(v);if(seen.has(id))return false;seen.add(id);return true;}).map(v=>({id:voiceId(v),name:v.name,lang:v.lang,local:!!v.localService}));
}
function chosenVoice(){
 const voices=portugueseVoices();
 return voices.find(v=>voiceId(v)===preferences.voiceId)||voices.find(v=>/^pt[-_]br$/i.test(v.lang)&&v.localService)||voices.find(v=>/^pt[-_]br$/i.test(v.lang))||voices.find(v=>v.localService)||voices[0];
}
function finish(id,status){
 if(!job||job.id!==id)return;
 const old=job;job=null;clearTimeout(old.timeout);setNarrationActive(false);narrationEvent();
 old.onStatus?.(status);
}
export function stopVoice(mode){
 if(!job||mode&&job.mode!==mode)return;
 const id=job.id;finish(id,'Leitura interrompida.');
 try{synth()?.cancel();}catch{}
}
export function speakVoice(parts,{mode='help',kind='manual',onStatus}={}){
 if(!voiceSupported()){onStatus?.('Leitura em voz alta indisponível neste navegador. As instruções continuam em texto.');return false;}
 if(!preferences.volume){onStatus?.('Aumente o volume da voz para ouvir a leitura.');return false;}
 const queue=(Array.isArray(parts)?parts:[parts]).map(x=>String(x??'').trim()).filter(Boolean);
 if(!queue.length)return false;
 stopVoice();const id=++serial;job={id,mode,kind,timeout:null,onStatus,utterance:null};
 setNarrationActive(true);narrationEvent();onStatus?.('Preparando a leitura…');
 function next(){
  if(!job||job.id!==id)return;
  clearTimeout(job.timeout);
  if(!queue.length){finish(id,'Leitura concluída.');return;}
  try{
  const text=queue.shift(),u=new SpeechSynthesisUtterance(text);
  u.lang='pt-BR';u.rate=preferences.rate;u.volume=preferences.volume;
  const voice=chosenVoice();if(voice){u.voice=voice;u.lang=voice.lang.replace("_","-");}
  job.utterance=u;
  u.onstart=()=>{if(job?.id===id&&job.utterance===u)onStatus?.('Lendo em voz alta…');};
  u.onend=()=>{if(job?.id===id&&job.utterance===u)next();};
  u.onerror=()=>{if(job?.utterance===u)finish(id,'Não foi possível reproduzir a voz. Tente novamente ou verifique as vozes do dispositivo.');};
  // Some mobile engines never send an end/error event. Never trap the clock.
  job.timeout=setTimeout(()=>{finish(id,'A leitura demorou demais. Tente novamente.');try{synth()?.cancel();}catch{}},Math.min(22000,Math.max(7000,text.length*110/preferences.rate+4000)));
  if(synth().paused)synth().resume();synth().speak(u);
  }catch{finish(id,'Não foi possível iniciar a leitura neste navegador.');}
 }
 next();return true;
}
export function questionText(q,mode='game'){
 if(!q)return [];
 const opts=(q.options||[]).map(String);
 return [`Quanto é ${q.a} vezes ${q.b}?`,opts.length?'Alternativas: '+opts.join(', ')+'.':'',mode==='maze'?'Encontre o número correto no labirinto.':mode==='platform'?'Colete o número correto.':''].filter(Boolean);
}
function canAuto(){
 return preferences.automatic&&preferences.volume>0&&voiceSupported()&&!globalThis.document?.hidden&&!globalThis.document?.querySelector?.('dialog[open]')&&globalThis.navigator?.userActivation?.hasBeenActive!==false;
}
export function narrateQuestion(mode,g,{repeat=false}={}){
 const q=g?.question;
 if(!q||!['active','question'].includes(g.phase)||(!repeat&&seenQuestions.has(q))||!canAuto())return;
 seenQuestions.add(q);speakVoice(questionText(q,mode),{mode,kind:'question'});
}
export function narrateFeedback(mode,f,phase){
 if(!f||seenFeedback.has(f)||!canAuto())return;
 seenFeedback.add(f);
 const parts=[f.correct?'Parabéns! Você acertou.':f.timeout?'Tempo esgotado. Vamos tentar novamente.':'Não foi dessa vez. Vamos tentar novamente.',String(f.operation).replace(/×/g,' vezes ')+' é igual a '+f.result+'.'];
 if(phase==='won')parts.push('Parabéns! Você concluiu esta aventura!');
 if(phase==='lost')parts.push('Suas vidas acabaram. Você pode tentar novamente.');
 speakVoice(parts,{mode,kind:'feedback'});
}
export function narrateOutcome(mode,g){
 if(!['won','lost'].includes(g?.phase)||seenOutcomes.has(g)||g.ended||!canAuto())return;
 seenOutcomes.add(g);
 // A feedback already spoken in a terminal phase includes the result.
 if(g.feedback&&seenFeedback.has(g.feedback)&&mode!=='escape')return;
 speakVoice(g.phase==='won'?'Parabéns! Você concluiu esta aventura!':'Suas vidas acabaram. Você pode tentar novamente.',{mode,kind:'feedback'});
}
export const voiceHolding=mode=>job?.mode===mode&&['question','feedback'].includes(job.kind);
