import {DENOMINATORS,noteDuration,equal,fraction as q} from './score-time.js';
import {durationLabel} from './editor-view.js';

export function rhythmSymbol(kind,denominator,dots=0) {
  if(!['hit','rest'].includes(kind)||!DENOMINATORS.includes(denominator)||![0,1,2].includes(dots))throw Error('不支援的節奏圖示');
  const flags=Math.max(0,Math.log2(denominator)-2);
  let shape='';
  if(kind==='hit') {
    shape=`<ellipse data-notehead="${denominator<=2?'open':'filled'}" cx="12" cy="31" rx="5.5" ry="3.7" transform="rotate(-20 12 31)" fill="${denominator<=2?'var(--paper)':'currentColor'}" stroke="currentColor" stroke-width="1.6"/>`;
    if(denominator>1)shape+='<path d="M17 30V7" fill="none" stroke="currentColor" stroke-width="1.7"/>';
    for(let i=0;i<flags;i++)shape+=`<path data-flag="${i+1}" d="M17 ${7+i*5} C18 ${13+i*5} 29 ${13+i*5} 22 ${23+i*5} C25 ${15+i*5} 18 ${17+i*5} 17 ${12+i*5}Z" fill="currentColor"/>`;
  } else if(denominator<=2) {
    shape=`<path d="M6 20H24" stroke="currentColor" stroke-width="1"/><rect data-rest="${denominator}" x="10" y="${denominator===1?20:15}" width="10" height="5" fill="currentColor"/>`;
  } else if(denominator===4) {
    shape='<path data-rest="4" d="M15 7L21 15L15 22L20 28Q10 25 12 35Q5 28 12 25L9 20L15 13Z" fill="currentColor"/>';
  } else {
    shape=`<path data-rest="${denominator}" d="M21 10L${21-flags*2.5} ${23+flags*4}" fill="none" stroke="currentColor" stroke-width="1.7"/>`;
    for(let i=0;i<flags;i++)shape+=`<path data-flag="${i+1}" d="M${21-i*1.5} ${11+i*5}Q${13-i*1.5} ${19+i*5} ${9-i*1.5} ${13+i*5}" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="${10-i*1.5}" cy="${12+i*5}" r="2.8" fill="currentColor"/>`;
  }
  const dotY=kind==='hit'?29:24;
  for(let i=0;i<dots;i++)shape+=`<circle data-dot="${i+1}" cx="${28+i*5}" cy="${dotY}" r="1.6" fill="currentColor"/>`;
  return `<svg class="rhythm-symbol" viewBox="0 0 40 44" aria-hidden="true" focusable="false">${shape}</svg>`;
}
export function tupletBrackets(events,length) {
  const groups=new Map(events.filter(event=>event.groupId).map(event=>[event.groupId,event]));
  return [...groups.values()].map(event=>{
    const start=event.groupStart.numerator/event.groupStart.denominator;
    const end=event.groupEnd.numerator/event.groupEnd.denominator;
    const label=event.actual===3&&event.normal===2?'3':`${event.actual}:${event.normal}`;
    return `<span class="tuplet-bracket" style="left:${start/length*100}%;width:${(end-start)/length*100}%" aria-hidden="true"><b>${label}</b></span>`;
  }).join('');
}
export function tupletPreview(actual,normal,base) {
  if(!DENOMINATORS.includes(base))throw Error('不支援的連音單位');
  const span=q(normal*4,base);
  let total=`${normal} 個${durationLabel(base)}`;
  for(const d of DENOMINATORS)for(const dots of [0,1,2])if(equal(noteDuration(d,dots),span))total=`1 個${durationLabel(d,dots)}`;
  return `${actual} 個${durationLabel(base)}，共占 ${total}的時間`;
}
