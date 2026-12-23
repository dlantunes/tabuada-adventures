import {openAchievement,rewardCard} from './share.js';
import {dateKey,missionStatus,claimMission,medalStatus} from './rewards.js';
const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
const put=(parent,tag,cls,txt)=>{const e=el(tag,cls,txt);parent.append(e);return e;};
function progress(parent,current,goal){
 const row=put(parent,'div','reward-progress-label');
 put(row,'span','','Progresso');put(row,'strong','',current+' / '+goal);
 const track=put(parent,'div','progress');track.setAttribute('role','progressbar');track.setAttribute('aria-label','Progresso');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax',goal);track.setAttribute('aria-valuenow',current);
 put(track,'div').style.width=(100*current/goal)+'%';
}
export function createRewards({profile,persist,updateHeader,playSound}){
 let tab='missions',page=0,lastDay='';
 const pageSize=4;
 function render(message=''){
  const p=profile(),now=new Date(),missions=missionStatus(p,now),medals=medalStatus(p);
  lastDay=dateKey(now);
  const claimed=missions.filter(m=>m.claimed).length,earned=medals.filter(m=>m.earned).length;
  $('rewards-mission-tab').setAttribute('aria-pressed',String(tab==='missions'));
  $('rewards-medal-tab').setAttribute('aria-pressed',String(tab==='medals'));
  $('rewards-count').textContent=tab==='missions'?claimed+' de 3 resgatadas':earned+' de '+medals.length+' medalhas';
  $('rewards-date').textContent=tab==='missions'?'📅 '+now.toLocaleDateString('pt-BR',{day:'numeric',month:'long'})+' • Renova à meia-noite':'🏆 Coleção permanente';
  const items=tab==='missions'?missions:medals;
  const pages=tab==='missions'?1:Math.ceil(items.length/pageSize);
  page=Math.max(0,Math.min(page,pages-1));
  $('rewards-pages').hidden=pages===1;$('rewards-page').textContent=(page+1)+' / '+pages;
  $('rewards-prev').disabled=page===0;$('rewards-next').disabled=page===pages-1;
  const grid=$('rewards-grid');grid.className='rewards-grid '+(tab==='missions'?'mission-grid':'medal-grid');grid.replaceChildren();
  for(const item of (tab==='missions'?items:items.slice(page*pageSize,(page+1)*pageSize))){
   const done=tab==='missions'?item.claimed:!!item.earned;
   const ready=item.progress>=item.goal;
   const card=put(grid,'article','reward-card'+(done?' reward-done':ready?' reward-ready':''));
   const art=put(card,'div','reward-art'+(tab==='medals'&&!done?' reward-locked':''));
   const icon=put(art,'span','reward-emblem',item.icon);icon.setAttribute('aria-hidden','true');
   if(tab==='medals'&&!done)put(art,'span','reward-lock','🔒');
   const flag=put(art,'span','reward-flag',done?'✓ '+(tab==='missions'?'Resgatada':'Conquistada'):ready?'Disponível':'Em andamento');
   const info=put(card,'div','reward-info');
   put(info,'h2','',item.name);put(info,'p','',item.desc);
   progress(info,done?item.goal:item.progress,item.goal);
   const bottom=put(card,'div','reward-card-bottom');
   if(tab==='missions'){
    put(bottom,'strong','reward-coins','🪙 +'+item.coins);
    const btn=put(bottom,'button','reward-claim',done?'Resgatada':ready?'Resgatar':'Em progresso');
    btn.disabled=done||!ready;btn.type='button';
    btn.onclick=()=>{
     const m=claimMission(profile(),item.id);
     if(!m){render('A missão ainda não está disponível.');return;}
     persist();updateHeader();playSound('correct');render('Recebeu '+m.coins+' moedas! Continue a aventura.');
    };
   }else put(bottom,'span','reward-medal-state',done?'✓ Desbloqueada':'🔒 Ainda não conquistada');
   if(done){const share=put(info,'button','achievement-share reward-share','Compartilhar');share.type='button';share.onclick=()=>openAchievement(rewardCard(p,item,tab==='missions'));}
  }
  $('rewards-status').textContent=message||(tab==='missions'?'Jogue qualquer aventura para avançar nas missões.':'As medalhas são desbloqueadas automaticamente e não expiram.');
 }
 $('rewards-mission-tab').onclick=()=>{tab='missions';page=0;render();};
 $('rewards-medal-tab').onclick=()=>{tab='medals';page=0;render();};
 $('rewards-prev').onclick=()=>{page--;render();};$('rewards-next').onclick=()=>{page++;render();};
 return {render,open:()=>{tab='missions';page=0;render();},refreshDay:()=>{if(lastDay!==dateKey())render();}};
}
