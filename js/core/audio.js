// Original, lightweight synthesized game effects. No downloads or recorded audio.
const KEY='tabuada-audio-v1',DEFAULTS={enabled:true,volume:45,musicVolume:40};
const clamp=n=>Math.min(100,Math.max(0,Number.isFinite(Number(n))?Number(n):DEFAULTS.volume));
function loadPreferences(){try{const p=JSON.parse(localStorage.getItem(KEY));return {enabled:p?.enabled!==false,volume:clamp(p?.volume??DEFAULTS.volume),musicVolume:clamp(p?.musicVolume??DEFAULTS.musicVolume)};}catch{return {...DEFAULTS};}}
let preferences=loadPreferences(),ctx=null,master=null,musicBus=null,outputCompressor=null,noiseBuffer=null,resuming=null;
const lastPlayed=new Map(),timerState=new WeakMap();
const owns=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);
const limit={step:155,timer:300,dice:550,jump:130,correct:120,wrong:120,coin:100,door:250,start:150,victory:400,lost:400,life:100,timeout:150,mic:250};
export const soundPreferences=()=>({...preferences});
export const soundSupported=()=>typeof (globalThis.AudioContext||globalThis.webkitAudioContext)==='function';
function setGain(){
 if(!master||!ctx)return;
 // Amplify effects at the same saved slider position. The shared compressor
 // protects against excessive peaks when effects and music overlap.
 const value=preferences.enabled?preferences.volume/100*(outputCompressor?1.65:1.10)*(microphoneListening ? .28 : narrationActive ? .30 : 1):0;
 try{master.gain.setTargetAtTime(value,ctx.currentTime,.025);}catch{master.gain.value=value;}
 updateMusicGain();
}
export function configureSound(patch={}){
 preferences={enabled:typeof patch.enabled==='boolean'?patch.enabled:preferences.enabled,volume:patch.volume===undefined?preferences.volume:clamp(patch.volume),musicVolume:patch.musicVolume===undefined?preferences.musicVolume:clamp(patch.musicVolume)};
 try{localStorage.setItem(KEY,JSON.stringify(preferences));}catch{}
 setGain();return soundPreferences();
}
export function unlockSound({gesture=false}={}){
 if(!preferences.enabled||(!preferences.volume&&!preferences.musicVolume)||!soundSupported())return Promise.resolve(false);
 try{
  // Mobile browsers can reject or leave resume() pending until a completed touch.
  // Never create a new context from a timer before the first real interaction.
  if(!ctx||ctx.state==='closed'){
   if(!gesture&&globalThis.navigator?.userActivation?.isActive===false)return Promise.resolve(false);
   const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
   ctx=new Audio();
   outputCompressor=null;
   let output=ctx.destination;
   if(typeof ctx.createDynamicsCompressor==='function'){
    try{
     const compressor=ctx.createDynamicsCompressor();
     compressor.threshold.value=-9;compressor.knee.value=6;compressor.ratio.value=16;
     compressor.attack.value=.003;compressor.release.value=.14;
     compressor.connect(ctx.destination);outputCompressor=compressor;output=compressor;
    }catch{/* Older implementations retain a conservative gain. */}
   }
   master=ctx.createGain();master.gain.value=0;master.connect(output);
   musicBus=ctx.createGain();musicBus.gain.value=0;musicBus.connect(output);
   noiseBuffer=null;nextBeat=0;duckUntil=0;resuming=null;setGain();
  }
  if(ctx.state==='running')return Promise.resolve(true);
  if(resuming&&!gesture)return resuming;
  const current=ctx;
  // Call resume synchronously inside every eligible gesture, even if an earlier
  // attempt is pending. Bound each wait so blocked effects cannot queue forever.
  let timeout;
  const attempt=Promise.race([
   Promise.resolve(current.resume()).then(()=>current===ctx&&current.state==='running').catch(()=>false),
   new Promise(resolve=>{timeout=setTimeout(()=>resolve(false),900);})
  ]).finally(()=>{clearTimeout(timeout);if(resuming===attempt)resuming=null;});
  resuming=attempt;return attempt;
 }catch{return Promise.resolve(false);}
}
function osc(at,freq,duration,volume=.13,type='sine',end=freq,bus=master){
 const o=ctx.createOscillator(),g=ctx.createGain();
 o.type=type;o.frequency.setValueAtTime(freq,at);if(end!==freq)o.frequency.exponentialRampToValueAtTime(Math.max(20,end),at+duration);
 g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),at+Math.min(.012,duration/3));g.gain.exponentialRampToValueAtTime(.0001,at+duration);
 o.connect(g);g.connect(bus);o.start(at);o.stop(at+duration+.025);
 o.onended=()=>{try{o.disconnect();g.disconnect();}catch{}};
}
function noise(at,duration,volume=.09,frequency=1300){
 if(!noiseBuffer){noiseBuffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.2),ctx.sampleRate);const d=noiseBuffer.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
 const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseBuffer;
 f.type='lowpass';f.frequency.setValueAtTime(frequency,at);
 g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),at+.007);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
 s.connect(f);f.connect(g);g.connect(master);s.start(at);s.stop(at+duration+.01);s.onended=()=>{try{s.disconnect();f.disconnect();g.disconnect();}catch{}};
}
function motif(at,notes,type='triangle',volume=.13){let t=at;for(const [f,d,gap=0] of notes){osc(t,f,d,volume,type);t+=d*.78+gap;}}
// An original three-part comic trombone-like "ué, ué, ué".
function wah(at,freq,end,duration){
 const o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain();
 o.type='sawtooth';o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(end,at+duration);
 f.type='bandpass';f.Q.value=1.15;f.frequency.setValueAtTime(1050,at);f.frequency.exponentialRampToValueAtTime(370,at+duration);
 g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.48,at+.035);g.gain.exponentialRampToValueAtTime(.32,at+duration*.65);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
 o.connect(f);f.connect(g);g.connect(master);o.start(at);o.stop(at+duration+.02);
 o.onended=()=>{o.disconnect();f.disconnect();g.disconnect();};
 osc(at,freq,duration,.16,'triangle',end);
}
function wrongMotif(at){wah(at,400,310,.25);wah(at+.33,315,235,.26);wah(at+.68,245,125,.46);}

// One shared original procedural soundtrack, with a musical pulse that
// accelerates and adds percussion as the countdown approaches zero.
let narrationActive=false,microphoneListening=false;
export function setMicrophoneListening(value){microphoneListening=Boolean(value);try{setGain();}catch{}}
export function setNarrationActive(value){narrationActive=Boolean(value);try{setGain();}catch{}}
let scene='board',pressure=0,musicRunning=true,musicStep=0,nextBeat=0,duckUntil=0,musicClock=null;
const musicPatterns={
 board:{root:60,chords:[0,5,9,7],notes:[0,4,7,12,7,4,2,7],tempo:98},
 platform:{root:62,chords:[0,5,7,0],notes:[0,7,12,4,7,12,9,7],tempo:114},
 escape:{root:57,chords:[0,3,5,7],notes:[0,3,7,12,7,3,10,7],tempo:93},
 maze:{root:55,chords:[0,3,5,7],notes:[0,7,3,10,7,3,12,7],tempo:101}
};
const hz=n=>440*2**((n-69)/12);
function musicAllowed(){return preferences.enabled&&preferences.musicVolume>0&&musicRunning&&!globalThis.document?.hidden&&!globalThis.document?.body?.classList.contains('orientation-blocked')&&!globalThis.document?.querySelector?.('dialog[open]');}
function updateMusicGain(){
 if(!musicBus||!ctx)return;
 const volume=musicAllowed()?preferences.musicVolume/100*(outputCompressor?1.5:0.9)*(microphoneListening ? .05 : narrationActive ? .13 : ctx.currentTime<duckUntil ? .30 : 1):0;
 musicBus.gain.setTargetAtTime(volume,ctx.currentTime,.06);
}
export function setMusicScene(mode,playing=true,remaining=null,duration=10){
 if(!owns(musicPatterns,mode))playing=false;
 if(scene!==mode){scene=mode;musicStep=0;nextBeat=0;}
 musicRunning=playing;pressure=remaining===null?0:Math.max(0,Math.min(1,1-remaining/Math.max(1,duration)));
}
function musicTick(){
 if(!ctx||ctx.state!=='running')return;
 updateMusicGain();
 if(!musicAllowed()){nextBeat=0;return;}
 const pattern=musicPatterns[scene];if(!pattern)return;
 const now=ctx.currentTime;if(nextBeat<now)nextBeat=now+.025;
 while(nextBeat<now+.18){
  const p=pressure,interval=30/(pattern.tempo+65*p),step=musicStep++,beat=step%8,chord=pattern.chords[Math.floor(step/8)%4],root=pattern.root+chord;
  const note=pattern.notes[beat]+root;
  osc(nextBeat,hz(note),interval*.88,.12,'triangle',hz(note),musicBus);
  if(beat%2===0)osc(nextBeat,hz(root-12+(beat===4?7:0)),interval*1.75,.16,'sine',hz(root-12+(beat===4?7:0)),musicBus);
  if(beat===0||beat===4){const third=scene==='escape'||scene==='maze'?3:4;osc(nextBeat,hz(root+third),interval*2.5,.06,'sine',hz(root+third),musicBus);}
  if(p>.35&&beat%2===0)osc(nextBeat,95,Math.min(.16,interval),.10+p*.10,'sine',42,musicBus);
  if(p>.75){osc(nextBeat,hz(root+12),interval*.35,.06,'triangle',hz(root+12),musicBus);osc(nextBeat+interval*.5,145,.075,.09,'triangle',60,musicBus);}
  nextBeat+=interval;
 }
}
function synth(name,at){
 switch(name){
  case 'correct':motif(at,[[523,.12],[659,.12],[784,.23]],'triangle',.17);break;
  case 'wrong':wrongMotif(at);break;
  case 'coin':osc(at,1047,.10,.13,'sine');osc(at+.07,1568,.16,.12,'triangle');break;
  case 'dice':for(let i=0;i<7;i++){noise(at+i*.09,.06,.12,1800-i*120);osc(at+i*.09,165+i*19,.045,.10,'triangle',84);}noise(at+.8,.10,.1,750);break;
  case 'step':noise(at,.045,.055,550);osc(at,155,.042,.046,'sine',95);break;
  case 'jump':osc(at,280,.20,.14,'triangle',650);break;
  case 'door':noise(at,.06,.12,1000);osc(at,200,.10,.10,'triangle',120);motif(at+.15,[[440,.12],[587,.13],[784,.25]],'sine',.16);break;
  case 'life':osc(at,350,.32,.12,'triangle',145);break;
  case 'mic':osc(at,880,.09,.26,'sine');break;
  case 'timer':osc(at,740,.09,.08,'sine');break;
  case 'timeout':wrongMotif(at);break;
  case 'start':motif(at,[[392,.08],[523,.12]],'sine',.1);break;
  case 'victory':motif(at,[[523,.15],[659,.15],[784,.16],[1047,.32],[784,.12],[1047,.42]],'triangle',.16);osc(at+.78,523,.45,.10,'sine');break;
  case 'lost':motif(at,[[392,.21],[330,.21],[262,.38]],'sine',.12);break;
 }
}
export function playSound(name,delay=0){
 if(!preferences.enabled||!preferences.volume||!soundSupported()||globalThis.document?.hidden||!owns(limit,name))return false;
 const now=globalThis.performance?.now?.()??Date.now();if(now-(lastPlayed.get(name)??-Infinity)<limit[name])return false;
 lastPlayed.set(name,now);
 const run=()=>{if(!preferences.enabled||!preferences.volume||ctx?.state!=='running'||globalThis.document?.hidden)return;try{if(['wrong','timeout','correct','victory','lost','door'].includes(name)){duckUntil=Math.max(duckUntil,ctx.currentTime+delay+(['wrong','timeout','victory'].includes(name)?1.2:.7));updateMusicGain();}synth(name,ctx.currentTime+.012+Math.max(0,delay));}catch{/* Audio must never stop a game. */}};
 if(ctx?.state==='running')run();else unlockSound().then(ok=>{if(ok)run();});
 return true;
}
export function playAnswerSound(feedback,{door=false}={}){
 if(!feedback)return;
 if(feedback.correct){playSound(door?'door':'correct');if(feedback.reward>0)playSound('coin',door ? .48 : .28);}
 else playSound(feedback.timeout?'timeout':'wrong');
}
export function timerSound(g){
 if(!g||!['active','question'].includes(g.phase)||!g.question||g.remaining<=0)return;
 const second=Math.ceil(g.remaining),previous=timerState.get(g);
 if(second<=3&&(!previous||previous.question!==g.question||previous.second!==second))playSound('timer');
 timerState.set(g,{question:g.question,second});
}
// A user gesture is needed on modern browsers before Web Audio may produce sound.
export function attachSoundUnlock(){
 if(typeof document==='undefined'||musicClock!==null)return;
 const activate=event=>{
  if(event.isTrusted===false)return;
  // Touch/pen activation occurs on release, not pointerdown.
  if(event.type==='pointerdown'&&event.pointerType!=='mouse')return;
  if(preferences.enabled&&(preferences.volume||preferences.musicVolume))unlockSound({gesture:true});
 };
 musicClock=setInterval(()=>{try{musicTick();}catch{}},85);
 for(const type of ['pointerdown','pointerup','touchend','click','keydown']){
  document.addEventListener(type,activate,{passive:true,capture:true});
 }
 // Safari can interrupt audio on lock screen/app switches. Restore it if
 // permitted; the next real touch always retries if it remains suspended.
 const recover=()=>{if(!document.hidden&&ctx&&ctx.state!=='running')unlockSound();};
 document.addEventListener('visibilitychange',recover);
 globalThis.addEventListener?.('pageshow',recover);
}
