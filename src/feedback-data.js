import {value,cycleLength,barLength} from './score-time.js';
import {compileScore} from './score-model.js';
import {performanceMap} from './swing.js';
export function feedbackData(score,practice,cycle) {
  const length=value(cycleLength(score)),bar=value(barLength(score));
  const width=Math.max(580,Math.min(160000,score.measures*220)),drawing=width-44,padding=20,usable=drawing-padding*2;
  const x=position=>padding+position/length*usable,base=cycle*length;
  const results=practice?.feedback.filter(result=>result.cycle===cycle)||[],compiled=compileScore(score);
  return {width,drawing,padding,grid:Array.from({length:score.measures+1},(_,i)=>x(i*bar)),lanes:['right','left'].map(hand=>{
    const map=practice?.maps?.[hand]??performanceMap(score,hand);
    return {hand,targets:compiled[hand].map(event=>({id:event.eventId,position:value(event.onsetBeats),x:x(value(event.onsetBeats))})),marks:results.filter(result=>result.hand===hand).map(result=>{
      const actualScore=result.actualPosition===undefined?null:map.toScore(result.actualPosition)-base;
      const targetScore=result.targetPosition===undefined?null:map.toScore(result.targetPosition)-base;
      const actual=actualScore===null?null:x(actualScore),target=targetScore===null?null:x(targetScore);
      return {...result,actualScore,targetScore,actual,target,bounded:actual===null?null:Math.max(3,Math.min(drawing-3,actual))};
    })};
  })};
}
