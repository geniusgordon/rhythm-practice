import React, {useLayoutEffect,useRef} from 'react';
import {feedbackMarkup} from './feedback-view.js';
export function LegacyFeedback({editor}) {
  const host=useRef(null),{state:s,score}=editor;
  const cycle=s.feedbackCycle==='previous'?Math.max(0,s.displayCycle-1):s.displayCycle;
  useLayoutEffect(()=>{
    const result=feedbackMarkup(s.practice?.score??score,s.practice,cycle);
    host.current.innerHTML=result.html;host.current.style.width=`${result.width}px`;
  });
  return <div className="feedback-scroll"><div id="feedback-score" ref={host}/></div>;
}
