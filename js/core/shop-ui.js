import {HEROES,SCENES,owns,equipped,cosmetic,ensureCollection} from './shop.js';
const PAGE_SIZE=4;
const $=id=>document.getElementById(id);
const element=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
function append(host,tag,cls,text){const el=element(tag,cls,text);host.append(el);return el;}
function artwork(host,item,kind){
 const art=append(host,'div','shop-art '+(kind==='hero'?'hero-art':'scene-art'));
 art.setAttribute('aria-hidden','true');
 if(kind==='hero'){art.classList.add('hero-'+(HEROES.indexOf(item)%6));append(art,'span','shop-hero',item.id);append(art,'span','shop-art-shine','✦');}
 else{art.style.setProperty('--art-a',item.board[0]);art.style.setProperty('--art-b',item.board[1]);art.style.setProperty('--art-c',item.board[2]);art.style.setProperty('--art-river',item.board[3]);append(art,'span','shop-art-sun',item.id==='space'?'☾':'☀');append(art,'span','shop-art-deco deco-one',item.decor[0]);append(art,'span','shop-art-deco deco-two',item.decor[2]);append(art,'span','shop-art-deco deco-three',item.decor[6]);append(art,'span','shop-art-path');}
 return art;
}
export function createShop({profile,persist,updateHeader,playSound}){
 let kind='hero',page=0,ownedOnly=false,pending=null,lastProfile=null;
 const status=text=>{$('shop-status').textContent=text;};
 function render(){
  const p=profile();ensureCollection(p);
  if(lastProfile!==p.id){lastProfile=p.id;page=0;ownedOnly=false;$('shop-owned').checked=false;status('Ganhe moedas respondendo às tabuadas.');}
  $('shop-balance').textContent=p.coins;
  $('shop-heroes').setAttribute('aria-pressed',String(kind==='hero'));$('shop-scenes').setAttribute('aria-pressed',String(kind==='scene'));
  const all=kind==='hero'?HEROES:SCENES,items=ownedOnly?all.filter(x=>owns(p,kind,x.id)):all;
  const pages=Math.max(1,Math.ceil(items.length/PAGE_SIZE));page=Math.max(0,Math.min(page,pages-1));$('shop-page').textContent=(page+1)+' / '+pages;
  $('shop-prev').disabled=page===0;$('shop-next').disabled=page+1>=pages;
  const host=$('shop-grid');host.replaceChildren();
  for(const item of items.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE)){
   const owned=owns(p,kind,item.id),active=equipped(p,kind,item.id),card=append(host,'article','shop-card'+(active?' equipped':''));
   artwork(card,item,kind);
   if(active)append(card,'span','shop-item-state','✓ Equipado');else if(owned)append(card,'span','shop-item-state owned','Na coleção');
   const info=append(card,'div','shop-info');append(info,'h2','',item.name);append(info,'p','',item.desc);
   const foot=append(card,'div','shop-card-foot');
   const price=append(foot,'span','shop-price',item.price===0?'Gratuito':owned?'Adquirido':'🪙 '+item.price);
   const b=append(foot,'button','shop-action '+(owned?'equip-action':'buy-action'),active?'Em uso':owned?'Equipar':p.coins<item.price?'Faltam '+(item.price-p.coins):'Comprar');b.type='button';b.disabled=active||(!owned&&p.coins<item.price);
   b.setAttribute('aria-label',active?item.name+' equipado':owned?'Equipar '+item.name:p.coins<item.price?item.name+': faltam '+(item.price-p.coins)+' moedas':'Comprar '+item.name+' por '+item.price+' moedas');
   b.onclick=()=>owned?apply(kind,item.id,false):confirm(kind,item);
  }
 }
 function apply(type,id,buy){
  const p=profile(),backup={coins:p.coins,avatar:p.avatar,collection:JSON.parse(JSON.stringify(ensureCollection(p)))};
  const result=cosmetic(p,type,id,{buy});
  if(!result.ok){status(result.reason==='funds'?'Você ainda não tem moedas suficientes.':'Não foi possível equipar esse item.');render();return;}
  if(!persist()){Object.assign(p,backup);status('Não foi possível salvar a compra neste navegador.');render();return;}
  updateHeader();playSound(result.purchased?'coin':'correct');status(result.purchased?result.item.name+' desbloqueado e equipado!':result.item.name+' equipado!');render();
 }
 function confirm(type,item){
  const p=profile();pending={type,id:item.id,profileId:p.id};
  const art=$('shop-confirm-art');art.replaceChildren();artwork(art,item,type);
  $('shop-confirm-title').textContent='Comprar '+item.name+'?';
  $('shop-confirm-text').textContent='Você usará '+item.price+' moedas conquistadas nos jogos.';
  $('shop-confirm-balance').textContent='Saldo após a compra: '+(p.coins-item.price)+' 🪙';
  $('shop-confirm-dialog').showModal();
 }
 $('shop-confirm-buy').onclick=()=>{const selection=pending;if(!selection)return;pending=null;$('shop-confirm-dialog').close();if(profile().id===selection.profileId)apply(selection.type,selection.id,true);};
 $('shop-confirm-dialog').addEventListener('close',()=>{pending=null;});
 function category(next){kind=next;page=0;render();}
 $('shop-heroes').onclick=()=>category('hero');$('shop-scenes').onclick=()=>category('scene');
 $('shop-owned').onchange=e=>{ownedOnly=e.target.checked;page=0;render();};
 $('shop-prev').onclick=()=>{page--;render();};$('shop-next').onclick=()=>{page++;render();};
 return {render,open:()=>{status('Ganhe moedas respondendo às tabuadas.');render();}};
}
