import {migrateRewards} from './rewards.js';
import {ensureCollection} from './shop.js';
const KEY='tabuada-adventures-v1';
export const MAX_LIVES=5;
// Older saved adventures start the new lives system with five chances.
export function ensureLives(game){
 if(!Number.isInteger(game.lives)||game.lives<0||game.lives>MAX_LIVES)game.lives=MAX_LIVES;
 return game.lives;
}
export function freshGame(){return {pos:0,lives:MAX_LIVES,score:0,hits:0,wrong:0,streak:0,round:1,phase:'roll',die:0,penalty:null,last:'',visited:[0],bonuses:[],question:null,feedback:null}}
export function newProfile(name,avatar){const p={id:globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random(),name,avatar,coins:0,stats:{},games:{},level:0,completed:{}};ensureCollection(p);migrateRewards(p);return p}
export function load(){try{const data=JSON.parse(localStorage.getItem(KEY));if(data?.profiles?.length&&data.profiles.some(p=>p.id===data.active)){data.profiles.forEach(p=>{ensureCollection(p);migrateRewards(p);});return data;}}catch{}const p=newProfile('Explorador','🦊');return {active:p.id,profiles:[p]}}
export function save(data){try{localStorage.setItem(KEY,JSON.stringify(data));return true;}catch{return false;}}
