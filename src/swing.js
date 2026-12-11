import {timeline} from './score-model.js';
import {value,cycleLength} from './score-time.js';
export function swingPosition(position,inverse=false) {
  const quarter=Math.floor(position),part=position-quarter;
  return quarter+(inverse?(part<=2/3?part*3/4:.5+(part-2/3)*3/2):(part<=.5?part*4/3:2/3+(part-.5)*2/3));
}
export function performanceMap(score,hand) {
  const length=value(cycleLength(score)),excluded=new Set();
  if(score.feel==='swing')for(const event of timeline(score,hand))if(event.groupId) {
    const start=value(event.groupStart),end=value(event.groupEnd);
    for(let quarter=Math.floor(start);quarter<end;quarter++)excluded.add(quarter);
  }
  const map=(position,inverse)=>{
    if(score.feel!=='swing')return position;
    const cycle=Math.floor(position/length),local=position-cycle*length;
    return excluded.has(Math.floor(local))?position:cycle*length+swingPosition(local,inverse);
  };
  return {toPerformance:position=>map(position,false),toScore:position=>map(position,true)};
}
