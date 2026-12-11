import React,{memo,useMemo,useLayoutEffect,useRef,useState} from 'react';
import {value,cycleLength,barLength} from './score-time.js';
import {timeline,visualFragments} from './score-model.js';
import {fragmentNotation,tieConnections} from './notation-view.js';
const names={left:'左手',right:'右手'};
const Track=memo(function Track({hand,editor,score,length,bar,selectedId,cursorHand,disabled,focusEvent}) {
  const lane=useRef(null),{state:s}=editor;
  const fragments=useMemo(()=>visualFragments(score,hand),[score,hand]),[paths,setPaths]=useState([]);
  useLayoutEffect(()=>{
    const measure=()=>{
      const root=lane.current,rect=root.getBoundingClientRect(),buttons=[...root.querySelectorAll('.event')];
      const center=i=>{const head=buttons[i].querySelector('[data-notehead],.fraction-duration')??buttons[i];const box=head.getBoundingClientRect();return {x:box.left+box.width/2-rect.left,y:box.bottom-rect.top+2};};
      setPaths(tieConnections(fragments).map(([a,b])=>{const from=center(a),to=center(b),y=Math.max(from.y,to.y);return `M ${from.x} ${y} Q ${(from.x+to.x)/2} ${y+12} ${to.x} ${y}`;}));
    };
    measure();const observer=new ResizeObserver(measure);observer.observe(lane.current);return ()=>observer.disconnect();
  },[score,hand]);
  useLayoutEffect(()=>{
    if(s.focusEvent&&fragments.some(e=>e.id===s.focusEvent)){
      lane.current.querySelector(`[data-id="${s.focusEvent}"]`)?.focus();s.focusEvent=null;
    }
  },[focusEvent,fragments,s]);
  const groups=[...new Map(fragments.filter(e=>e.groupId).map(e=>[e.groupId,e])).values()];
  return <div className={`track ${hand}`}><div className="track-name">{names[hand]}<small>{hand.toUpperCase()}</small></div><div className="track-events" ref={lane}>
    {Array.from({length:score.measures+1},(_,i)=><i className="bar-line" key={i} style={{left:`${i/score.measures*100}%`}}/>)}
    {fragments.map(event=>{
      const {symbol,label}=fragmentNotation(event),start=value(event.start),end=value(event.end),selected=event.id===selectedId&&hand===cursorHand;
      return <button key={`${event.id}:${start}`} className={`event ${event.kind} ${event.groupId?'tuplet':''} ${event.continuation?'continuation':''} ${selected?'selected':''}`} data-hand={hand} data-id={event.id} data-start={`${event.start.numerator}:${event.start.denominator}`} style={{left:`${start/length*100}%`,width:`${(end-start)/length*100}%`}} aria-pressed={selected} disabled={disabled} aria-label={`${names[hand]}，第 ${Math.floor(start/bar)+1} 小節，${label}${event.groupId?`，${event.actual}:${event.normal} 連音`:''}${event.continuation?'，延續前段，不需再次敲擊':''}${event.sustain||event.tieNext?'，延音至下一段':''}`} onClick={()=>editor.select(hand,{...event,start:event.sourceStart},event.start)} dangerouslySetInnerHTML={{__html:symbol}}/>;
    })}
    {groups.map(event=><span className="tuplet-bracket" key={event.groupId} style={{left:`${value(event.groupStart)/length*100}%`,width:`${(value(event.groupEnd)-value(event.groupStart))/length*100}%`}} aria-hidden="true"><b>{event.actual===3&&event.normal===2?'3':`${event.actual}:${event.normal}`}</b></span>)}
    {paths.length>0&&<svg className="tie-overlay" viewBox={`0 0 ${lane.current?.clientWidth??1} ${lane.current?.clientHeight??1}`} aria-hidden="true" focusable="false">{paths.map((path,i)=><path d={path} key={i}/>)}</svg>}
  </div></div>;
},(a,b)=>a.score===b.score&&a.hand===b.hand&&a.length===b.length&&a.bar===b.bar&&a.selectedId===b.selectedId&&a.cursorHand===b.cursorHand&&a.disabled===b.disabled&&a.focusEvent===b.focusEvent);
export function Score({editor}) {
  const {state:s,score}=editor,length=value(cycleLength(score)),bar=value(barLength(score));
  const fragments=useMemo(()=>['right','left'].flatMap(hand=>visualFragments(score,hand)),[score]);
  const smallest=fragments.filter(e=>e.kind!=='gap').reduce((min,e)=>Math.min(min,value(e.end)-value(e.start)),bar);
  const width=Math.max(580,Math.min(160000,Math.max(score.measures*260,length/smallest*32+44)));
  const ruler=useMemo(()=>Array.from({length:score.measures},(_,i)=><span className="bar-label" key={i} style={{left:`${i/score.measures*100}%`}}>第 {i+1} 小節</span>),[score]);
  const count=score.measures*score.meter.numerator,p=s.practice,position=p?p.tempo.beatAt(s.time):0,playing=s.running&&position>=0;
  const index=playing?Math.floor((position%p.length)/(4/score.meter.denominator)):-1;
  const countInIndex=s.running&&!playing?Math.floor(position/p.unit)+4:-1;
  return <div className="score-scroll" id="score-scroll"><div className="score" id="score" style={{width}}>
    <div className="score-ruler">{ruler}</div>
    <div className="overall-beats" aria-label="共用拍點"><span id="beat-row-label">{s.running&&!playing?'預備':'拍點'}</span><div id="count-in-beats" hidden={!s.running||playing}>{[1,2,3,4].map((n,i)=><span className={`count-in-beat ${i===countInIndex?'active':''}`} key={n} style={{width:'25%'}}>{n}</span>)}</div><div id="score-beats" hidden={s.running&&!playing}>{Array.from({length:count},(_,i)=><span className={`overall-beat ${i===index?'active':''}`} key={i} style={{width:`${100/count}%`}}>{i%score.meter.numerator+1}</span>)}</div></div>
    {['right','left'].map(hand=><Track key={hand} hand={hand} editor={editor} score={score} length={length} bar={bar} selectedId={s.selectedId} cursorHand={s.cursor.hand} disabled={s.running||s.starting} focusEvent={s.focusEvent}/>)}
    <div id="cursor" className="cursor" hidden={s.running} style={{'--position':String(value(s.cursor.position)/length)}}/>
  </div></div>;
}
