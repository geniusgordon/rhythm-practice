import React,{useMemo} from 'react';
import {feedbackData} from './feedback-data.js';
const names={left:'左手',right:'右手'},labels={accurate:'準確',early:'提早',late:'延後',miss:'漏打',extra:'未配對'};
export function Feedback({editor}) {
  const {state:s,score}=editor,cycle=s.feedbackCycle==='previous'?Math.max(0,s.displayCycle-1):s.displayCycle;
  const marks=s.practice?.feedback,last=marks?.at(-1);
  const data=useMemo(()=>feedbackData(s.practice?.score??score,s.practice,cycle),[score,s.practice,cycle,marks?.length,last]);
  return <div className="feedback-scroll"><div id="feedback-score" style={{width:data.width}}>{data.lanes.map(lane=><div className={`feedback-lane ${lane.hand}`} key={lane.hand}><span>{names[lane.hand]}</span><svg viewBox={`0 0 ${data.drawing} 49`} role="img" aria-label={`${names[lane.hand]}第 ${cycle+1} 輪回饋，${lane.marks.length} 個標記`}>
    {data.grid.map((x,i)=><line key={i} x1={x} x2={x} y1="4" y2="48" stroke="#d9d9cd"/>)}
    <line x1={data.padding} x2={data.drawing-data.padding} y1="32" y2="32" stroke="#d9d9cd"/>
    {lane.targets.map(target=><circle key={target.id} cx={target.x} cy="32" r="3" fill="currentColor"><title>{`${names[lane.hand]}目標，位置 ${target.position}`}</title></circle>)}
    {lane.marks.map((mark,i)=>{
      const text=`${labels[mark.kind]}${mark.offsetMs===undefined?'':` ${mark.offsetMs>=0?'+':''}${Math.round(mark.offsetMs)} ms`}`;
      if(mark.kind==='miss')return <g key={i}><title>{text}</title><text x={mark.target} y="43" textAnchor="middle" fill="#a03929" fontSize="15">×</text></g>;
      return <g key={i}><title>{`${text}，實際位置 ${mark.actualScore}${mark.actual!==mark.bounded?'，位於本輪邊界外':''}`}</title>{mark.target!==null&&<line x1={mark.bounded} y1="15" x2={mark.target} y2="32" stroke="currentColor" strokeWidth="1.5"/>}<line x1={mark.bounded} x2={mark.bounded} y1="8" y2="23" stroke={mark.kind==='extra'?'#a03929':'currentColor'} strokeWidth="2"/><text x={mark.bounded} y="7" textAnchor="middle" fontSize="8" fill="currentColor">{mark.kind==='extra'?'＋':mark.kind==='accurate'?'準':mark.kind==='early'?'早':'晚'}</text></g>;
    })}
  </svg></div>)}</div></div>;
}
