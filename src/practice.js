import { TempoMap } from './tempo.js';
import {performanceMap} from './swing.js';
import { compileScore, value, cycleLength } from './score-model.js';
export { handForCode, keyboardRows } from './rhythm.js';
const HANDS=['left','right'];
const EPSILON=1e-7;
const emptyStats=()=>({hit:0,miss:0,extra:0,accurate:0,absoluteError:0});

export class Practice {
  constructor(score,bpm) {
    const compiled=compileScore(score);
    if (!compiled.left.length && !compiled.right.length) throw Error('請至少設定一個敲擊');
    this.score=structuredClone(score);
    this.unit=value(score.tempoUnit);
    this.length=value(cycleLength(score));
    this.tempo=new TempoMap(bpm,this.unit);
    this.beatMs=60000/(bpm*this.unit);
    this.cycleMs=this.length*this.beatMs;
    this.maps=Object.fromEntries(HANDS.map(hand=>[hand,performanceMap(score,hand)]));
    this.pattern=Object.fromEntries(HANDS.map(hand=>{
      const events=compiled[hand].map(e=>({...e,scoreOnset:value(e.onsetBeats),onset:this.maps[hand].toPerformance(value(e.onsetBeats))}));
      return [hand,events.map((e,i)=>({
        ...e, timeMs:this.tempo.timeAt(e.onset),
        previous:i ? events[i-1].onset:events.at(-1).onset-this.length,
        next:i<events.length-1 ? events[i+1].onset:events[0].onset+this.length,
      }))];
    }));
    this.next={left:{index:0,cycle:0},right:{index:0,cycle:0}};
    this.pending=[]; this.feedback=[];
    this.stats={left:emptyStats(),right:emptyStats()};
    this.latest={left:null,right:null}; this.stopped=false;
    this.advance(this.tempo.timeAt(0)-150);
  }
  refreshTarget(event) {
    const base=event.cycle*this.length;
    event.position=base+event.onset;
    event.timeMs=this.tempo.timeAt(event.position);
    event.windowMs=Math.min(150,(event.timeMs-this.tempo.timeAt(base+event.previous))/2,(this.tempo.timeAt(base+event.next)-event.timeMs)/2);
    return event;
  }
  setTempo(bpm,position) {
    this.tempo.set(bpm,position);
    this.pending.forEach(e=>this.refreshTarget(e));
  }
  record(hand,result) {
    this.latest[hand]=result;
    this.feedback.push({...result,hand});
    if(result.kind==='extra') {
      const extras=this.feedback.filter(mark=>mark.kind==='extra');
      if(extras.length>2048) this.feedback.splice(this.feedback.findIndex(mark=>mark.kind==='extra'),1);
    }
    return result;
  }
  advance(timeMs) {
    if (this.stopped) return;
    const position=this.tempo.beatAt(timeMs);
    const cycle=Math.max(0,Math.floor(position/this.length));
    const skipTo=Math.max(0,Math.min(cycle-1,Math.floor(this.tempo.beatAt(timeMs-150)/this.length)));
    for (const hand of HANDS) {
      const events=this.pattern[hand], cursor=this.next[hand];
      if (!events.length) continue;
      if(cursor.cycle<skipTo) {
        const count=(skipTo-cursor.cycle)*events.length-cursor.index;
        this.stats[hand].miss+=count;
        const last=this.refreshTarget({...events.at(-1),cycle:skipTo-1});
        this.latest[hand]={kind:'miss',eventId:last.eventId,cycle:last.cycle,targetPosition:last.position,targetTimeMs:last.timeMs};
        cursor.cycle=skipTo;cursor.index=0;
      }
      while (this.tempo.timeAt(cursor.cycle*this.length+events[cursor.index].onset)<=timeMs+150+EPSILON) {
        this.pending.push(this.refreshTarget({...events[cursor.index],hand,cycle:cursor.cycle}));
        if (++cursor.index===events.length) {cursor.index=0;cursor.cycle++;}
      }
    }
    this.pending=this.pending.filter(event=>{
      if (timeMs>event.timeMs+event.windowMs+EPSILON) {
        this.stats[event.hand].miss++;
        this.record(event.hand,{kind:'miss',eventId:event.eventId,cycle:event.cycle,targetPosition:event.position,targetTimeMs:event.timeMs});
        return false;
      }
      return true;
    });
    this.feedback=this.feedback.filter(result=>result.cycle>=cycle-1);
    // Keep the previous cycle for target-neighbor windows and visible feedback.
    const oldest=Math.min(position,(cycle-2)*this.length);
    const preceding=this.tempo.segments.findLastIndex(segment=>segment.beat<=oldest);
    if (preceding>0) this.tempo.segments.splice(0,preceding);
  }
  tap(hand,timeMs) {
    if (this.stopped || !HANDS.includes(hand) || !Number.isFinite(timeMs)) return null;
    this.advance(timeMs);
    const first=this.pattern[hand][0] ? this.refreshTarget({...this.pattern[hand][0],cycle:0}):null;
    if (timeMs<this.tempo.timeAt(0) && (!first || timeMs<first.timeMs-first.windowMs-EPSILON)) return null;
    const candidates=this.pending.filter(event=>event.hand===hand && Math.abs(event.timeMs-timeMs)<=event.windowMs+EPSILON);
    candidates.sort((a,b)=>{
      const delta=Math.abs(a.timeMs-timeMs)-Math.abs(b.timeMs-timeMs);
      return Math.abs(delta)<=EPSILON ? a.timeMs-b.timeMs:delta;
    });
    const target=candidates[0], actualPosition=this.tempo.beatAt(timeMs);
    if (!target) {
      this.stats[hand].extra++;
      return this.record(hand,{kind:'extra',actualPosition,actualTimeMs:timeMs,cycle:Math.max(0,Math.floor(actualPosition/this.length))});
    }
    const offsetMs=timeMs-target.timeMs, accurate=Math.abs(offsetMs)<=Math.min(40,target.windowMs/2)+EPSILON;
    this.stats[hand].hit++; this.stats[hand].accurate+=Number(accurate); this.stats[hand].absoluteError+=Math.abs(offsetMs);
    this.pending.splice(this.pending.indexOf(target),1);
    return this.record(hand,{kind:accurate?'accurate':offsetMs<0?'early':'late',offsetMs,eventId:target.eventId,cycle:target.cycle,targetPosition:target.position,targetTimeMs:target.timeMs,actualPosition,actualTimeMs:timeMs});
  }
  stop(timeMs) {this.advance(timeMs);this.stopped=true;this.pending=[];return this.summary();}
  summary() {
    const all=emptyStats();
    for (const hand of HANDS) for (const key of Object.keys(all)) all[key]+=this.stats[hand][key];
    const summarize=stats=>({...stats,meanError:stats.hit?stats.absoluteError/stats.hit:null});
    return {all:summarize(all),left:summarize(this.stats.left),right:summarize(this.stats.right)};
  }
}
