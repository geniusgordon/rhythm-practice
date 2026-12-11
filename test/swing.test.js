import test from 'node:test';
import assert from 'node:assert/strict';
import {performanceMap,swingPosition} from '../src/swing.js';
import {blankScore,tuplet,note,compileScore,validateScore,fraction as q} from '../src/score-model.js';
import {writeAt,replaceAt,tieEvent} from '../src/score-edit.js';
import {Practice} from '../src/practice.js';
import {soundEvents} from '../src/sound-events.js';
import {feedbackMarkup} from '../src/feedback-view.js';
import {saveDraft,loadDraft} from '../src/draft-storage.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
const eighths=()=>{let score={...blankScore(),feel:'swing'};for(let i=0;i<8;i++)score=writeAt(score,'right',q(i,2),8).score;return score;};
test('swing maps and inverses preserve order, quarters, negative and repeated cycle boundaries',()=>{
  const map=performanceMap(eighths(),'right');
  [.0,.25,.5,.75,1].forEach((p,i)=>near(map.toPerformance(p),[0,1/3,2/3,5/6,1][i]));
  for(let i=-100;i<=100;i++) {const p=i/16;near(map.toScore(map.toPerformance(p)),p);assert.ok(map.toPerformance(p+1/16)>map.toPerformance(p));}
  near(swingPosition(.5),2/3);
});
test('played offbeat targets, hand sounds and feedback share timing while BPM remains unchanged',()=>{
  const score=eighths(),p=new Practice(score,120);
  near(p.pattern.right[1].timeMs,1000/3);near(p.tempo.timeAt(1),500);
  p.tap('right',0);const exact=p.tap('right',1000/3);
  near(exact.offsetMs,0);near(p.maps.right.toScore(exact.actualPosition),.5);
  assert.equal(exact.kind,'accurate');
  const audio=soundEvents(p,0,1,'right');near(audio[1].position,2/3);
  assert.equal(feedbackMarkup(score,p,0).html.includes('延後'),false);
  p.setTempo(60,1);near(p.tempo.timeAt(2),1500);
});
test('partial-quarter and silent tuplets leave their entire samehand quarter straight',()=>{
  let score={...blankScore(),feel:'swing'};
  const group=tuplet(3,2,16);group.children=group.children.map(()=>note(16,false));
  score=replaceAt(score,'right',q(1,4),[group]).score;
  const right=performanceMap(score,'right'),left=performanceMap(score,'left');
  near(right.toPerformance(.125),.125);near(right.toPerformance(.75),.75);
  near(right.toPerformance(1.5),1+2/3);near(left.toPerformance(.5),2/3);
  score=replaceAt({...blankScore(),feel:'swing'},'right',q(0),[tuplet(3,2,4)]).score;
  const map=performanceMap(score,'right');near(map.toPerformance(1.5),1.5);near(map.toPerformance(2.5),2+2/3);
});
test('fixed subdivision two swings, other divisions and count-in stay straight with exact halfopen windows',()=>{
  const p=new Practice(eighths(),120);
  assert.deepEqual(soundEvents(p,-4,0,'subdivision',2).map(e=>e.position),[-4,-3,-2,-1]);
  assert.deepEqual(soundEvents(p,0,1,'subdivision',2).map(e=>e.position),[0,2/3]);
  assert.deepEqual(soundEvents(p,0,1,'subdivision',3).map(e=>e.position),[0,1/3,2/3]);
  assert.deepEqual(soundEvents(p,0,1,'subdivision',4).map(e=>e.position),[0,.25,.5,.75]);
  assert.equal(soundEvents(p,.5,2/3,'subdivision',2).length,0);
  assert.equal(soundEvents(p,2/3,.9,'subdivision',2).length,1);
});
test('feel validates supported meters and browser drafts preserve swing with legacy straight default',()=>{
  for(const feel of [null,'bad',true])assert.throws(()=>validateScore({...blankScore(),feel}));
  assert.throws(()=>validateScore({...blankScore(6,8),feel:'swing'}));
  let raw=null;const storage={getItem:()=>raw,setItem:(key,value)=>{raw=value;}},settings={bpm:90,mode:'both',subdivision:2};
  saveDraft(storage,eighths(),settings);assert.equal(loadDraft(storage).score.feel,'swing');
  saveDraft(storage,blankScore(),settings);assert.equal(loadDraft(storage).score.feel,'straight');
});
