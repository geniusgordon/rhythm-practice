import React, {useLayoutEffect,useRef} from 'react';
import {fraction as q,value,equal,cycleLength,barLength} from './score-time.js';
import {timeline,visualFragments} from './score-model.js';
import {fragmentNotation,drawTies,tupletBrackets} from './notation-view.js';
import {feedbackMarkup} from './feedback-view.js';
const names={left:'左手',right:'右手'};
export function LegacyScore({editor}) {
  const host=useRef(null),{state:s,score}=editor;
  useLayoutEffect(()=>{
    const root=host.current,length=value(cycleLength(score)),bar=value(barLength(score));
    const fragments=['right','left'].flatMap(hand=>visualFragments(score,hand));
    const smallest=fragments.filter(e=>e.kind!=='gap').reduce((min,e)=>Math.min(min,value(e.end)-value(e.start)),bar);
    const width=Math.max(580,Math.min(160000,Math.max(score.measures*260,length/smallest*32+44)));
    const count=score.measures*score.meter.numerator;
    root.style.width=`${width}px`;
    root.innerHTML=`<div class="score-ruler">${Array.from({length:score.measures},(_,i)=>`<span class="bar-label" style="left:${i/score.measures*100}%">第 ${i+1} 小節</span>`).join('')}</div><div class="overall-beats" aria-label="共用拍點"><span id="beat-row-label">拍點</span><div id="count-in-beats" hidden>${[1,2,3,4].map(n=>`<span class="count-in-beat" style="width:25%">${n}</span>`).join('')}</div><div id="score-beats">${Array.from({length:count},(_,i)=>`<span class="overall-beat" style="width:${100/count}%">${i%score.meter.numerator+1}</span>`).join('')}</div></div>${['right','left'].map(hand=>`<div class="track ${hand}"><div class="track-name">${names[hand]}<small>${hand.toUpperCase()}</small></div><div class="track-events">${Array.from({length:score.measures+1},(_,i)=>`<i class="bar-line" style="left:${i/score.measures*100}%"></i>`).join('')}${visualFragments(score,hand).map(event=>{
      const {symbol,label}=fragmentNotation(event),start=value(event.start),end=value(event.end);
      return `<button class="event ${event.kind} ${event.groupId?'tuplet':''} ${event.continuation?'continuation':''}" data-hand="${hand}" data-id="${event.id}" data-start="${event.start.numerator}:${event.start.denominator}" style="left:${start/length*100}%;width:${(end-start)/length*100}%" aria-label="${names[hand]}，第 ${Math.floor(start/bar)+1} 小節，${label}${event.groupId?`，${event.actual}:${event.normal} 連音`:''}${event.continuation?'，延續前段，不需再次敲擊':''}${event.sustain||event.tieNext?'，延音至下一段':''}">${symbol}</button>`;
    }).join('')}${tupletBrackets(timeline(score,hand),length)}</div></div>`).join('')}<div id="cursor" class="cursor"></div>`;
    const ties=()=>{for(const hand of ['right','left'])drawTies(root.querySelector(`.track.${hand} .track-events`),visualFragments(score,hand));};
    ties();window.addEventListener('resize',ties);
    return ()=>window.removeEventListener('resize',ties);
  },[score]);
  useLayoutEffect(()=>{
    const root=host.current,p=s.practice,position=p?p.tempo.beatAt(s.time):0,playing=s.running&&position>=0;
    root.querySelector('#cursor').hidden=s.running;
    root.querySelector('#cursor').style.setProperty('--position',String(value(s.cursor.position)/value(cycleLength(score))));
    root.querySelector('#score-beats').hidden=s.running&&!playing;
    root.querySelector('#count-in-beats').hidden=!s.running||playing;
    root.querySelector('#beat-row-label').textContent=s.running&&!playing?'預備':'拍點';
    const index=playing?Math.floor((position%p.length)/(4/score.meter.denominator)):-1;
    root.querySelectorAll('.overall-beat').forEach((e,i)=>e.classList.toggle('active',i===index));
    root.querySelectorAll('.count-in-beat').forEach((e,i)=>e.classList.toggle('active',s.running&&!playing&&i===Math.floor(position/p.unit)+4));
    root.querySelectorAll('.event').forEach(e=>{const selected=e.dataset.id===s.selectedId&&e.dataset.hand===s.cursor.hand;e.classList.toggle('selected',selected);e.setAttribute('aria-pressed',String(selected));e.disabled=s.running||s.starting;});
    if(s.focusEvent){root.querySelector(`[data-id="${s.focusEvent}"][data-hand="${s.cursor.hand}"]`)?.focus();s.focusEvent=null;}
  });
  return <div className="score-scroll" id="score-scroll"><div className="score" id="score" ref={host} onClick={event=>{
    const button=event.target.closest('.event');if(!button)return;
    const target=timeline(score,button.dataset.hand).find(e=>e.id===button.dataset.id);
    editor.select(button.dataset.hand,target,q(...button.dataset.start.split(':').map(Number)));
  }}/></div>;
}
export function LegacyFeedback({editor}) {
  const host=useRef(null),{state:s,score}=editor;
  const cycle=s.feedbackCycle==='previous'?Math.max(0,s.displayCycle-1):s.displayCycle;
  useLayoutEffect(()=>{
    const result=feedbackMarkup(s.practice?.score??score,s.practice,cycle);
    host.current.innerHTML=result.html;host.current.style.width=`${result.width}px`;
  });
  return <div className="feedback-scroll"><div id="feedback-score" ref={host}/></div>;
}
