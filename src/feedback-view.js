import {value,cycleLength,barLength} from './score-time.js';
import {compileScore} from './score-model.js';
import {performanceMap} from './swing.js';
const names={left:'左手',right:'右手'};
const labels={accurate:'準確',early:'提早',late:'延後',miss:'漏打',extra:'未配對'};
export function feedbackMarkup(score,practice,cycle) {
  const length=value(cycleLength(score)),bar=value(barLength(score));
  const width=Math.max(580,Math.min(160000,score.measures*220));
  const drawing=width-44, padding=20, usable=drawing-padding*2;
  const x=position=>padding+position/length*usable;
  const base=cycle*length;
  const results=practice?.feedback.filter(result=>result.cycle===cycle)||[];
  const compiled=compileScore(score);
  const grid=Array.from({length:score.measures+1},(_,i)=>`<line x1="${x(i*bar)}" x2="${x(i*bar)}" y1="4" y2="48" stroke="#d9d9cd"/>`).join('');
  return {width,html:['right','left'].map(hand=>{
    const map=practice?.maps?.[hand]??performanceMap(score,hand);
    const targets=compiled[hand];
    const points=targets.map(e=>`<circle cx="${x(value(e.onsetBeats))}" cy="32" r="3" fill="currentColor"><title>${names[hand]}目標，位置 ${value(e.onsetBeats)}</title></circle>`).join('');
    const marks=results.filter(r=>r.hand===hand).map(r=>{
      const actualScore=r.actualPosition===undefined?null:map.toScore(r.actualPosition)-base;
      const targetScore=r.targetPosition===undefined?null:map.toScore(r.targetPosition)-base;
      const actual=actualScore===null?null:x(actualScore), target=targetScore===null?null:x(targetScore);
      const text=`${labels[r.kind]}${r.offsetMs===undefined?'':` ${r.offsetMs>=0?'+':''}${Math.round(r.offsetMs)} ms`}`;
      if(r.kind==='miss') return `<g><title>${text}</title><text x="${target}" y="43" text-anchor="middle" fill="#a03929" font-size="15">×</text></g>`;
      const bounded=Math.max(3,Math.min(drawing-3,actual));
      const line=target===null?'':`<line x1="${bounded}" y1="15" x2="${target}" y2="32" stroke="currentColor" stroke-width="1.5"/>`;
      return `<g><title>${text}，實際位置 ${actualScore}${actual!==bounded?'，位於本輪邊界外':''}</title>${line}<line x1="${bounded}" x2="${bounded}" y1="8" y2="23" stroke="${r.kind==='extra'?'#a03929':'currentColor'}" stroke-width="2"/><text x="${bounded}" y="7" text-anchor="middle" font-size="8" fill="currentColor">${r.kind==='extra'?'＋':r.kind==='accurate'?'準':r.kind==='early'?'早':'晚'}</text></g>`;
    }).join('');
    return `<div class="feedback-lane ${hand}"><span>${names[hand]}</span><svg viewBox="0 0 ${drawing} 49" role="img" aria-label="${names[hand]}第 ${cycle+1} 輪回饋，${results.filter(r=>r.hand===hand).length} 個標記">${grid}<line x1="${padding}" x2="${drawing-padding}" y1="32" y2="32" stroke="#d9d9cd"/>${points}${marks}</svg></div>`;
  }).join('')};
}
