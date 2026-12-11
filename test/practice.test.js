import test from 'node:test';
import assert from 'node:assert/strict';
import {Practice} from '../src/practice.js';
import {blankScore,tuplet} from '../src/score-model.js';
import {writeAt,resizeMeasures,replaceAt} from '../src/score-edit.js';
import {fraction as q} from '../src/score-time.js';

test('6/8 dotted-quarter 60 has two seconds per measure and four pulse count-in',()=>{
  const score=writeAt(blankScore(6,8),'left',q(0),8).score;
  const p=new Practice(score,60);
  assert.equal(p.cycleMs,2000);
  assert.equal(p.tempo.timeAt(-6),-4000);
  assert.equal(p.tempo.timeAt(3),2000);
  assert.equal(p.tap('left',1900).kind,'early');
  assert.equal(p.latest.left.cycle,1);
  assert.equal(p.latest.left.targetPosition,3);
  assert.ok(Math.abs(p.latest.left.actualPosition-2.85)<1e-12);
});
test('early next-measure hit pairs across boundary and unmatched tap retains actual location',()=>{
  const score=writeAt(resizeMeasures(blankScore(),3),'left',q(4),4).score;
  const early=new Practice(score,60);
  assert.equal(early.tap('left',3900).kind,'early');
  assert.equal(early.latest.left.targetPosition,4);
  assert.ok(Math.abs(early.latest.left.actualPosition-3.9)<1e-12);
  const outside=new Practice(score,60);
  assert.equal(outside.tap('left',3800).kind,'extra');
  assert.ok(Math.abs(outside.latest.left.actualPosition-3.8)<1e-12);
  assert.equal(outside.latest.left.targetPosition,undefined);
  assert.equal(outside.summary().left.extra,1);
});
test('sparse long scores materialize only target horizon, not whole cycles',()=>{
  let score=resizeMeasures(blankScore(),4096);
  score=writeAt(score,'left',q(0),64,true,2).score;
  score=writeAt(score,'left',q(16000),64).score;
  const p=new Practice(score,200);
  assert.equal(p.pending.length,1);
  assert.equal(p.pending[0].onset,0);
  assert.equal(p.tap('left',0).kind,'accurate');
  p.advance(p.tempo.timeAt(15999));
  assert.equal(p.pending.length,0);
  p.advance(p.tempo.timeAt(16000));
  assert.equal(p.pending.length,1);
});
test('mixed tuplet targets remain exact and preserve independent simultaneous hands',()=>{
  let score=replaceAt(blankScore(),'left',q(0),[tuplet(7,4,16)]).score;
  score=writeAt(score,'right',q(0),4).score;
  const p=new Practice(score,60);
  assert.equal(p.tap('left',0).kind,'accurate');
  assert.equal(p.tap('right',0).kind,'accurate');
  assert.equal(p.tap('left',1000/7).kind,'accurate');
  assert.equal(p.summary().all.hit,3);
});
test('live tempo keeps judged feedback immutable and moves future targets',()=>{
  let score=writeAt(blankScore(6,8),'left',q(0),8).score;
  score=writeAt(score,'left',q(3,2),8).score;
  const p=new Practice(score,60);
  p.tap('left',0);
  const feedback=structuredClone(p.feedback);
  p.setTempo(120,1.5);
  assert.equal(p.tempo.timeAt(3),1500);
  assert.deepEqual(p.feedback,feedback);
  assert.equal(p.tempo.boundary(850),1.5);
});
test('count-in retains its active tempo segment for very short cycles',()=>{
  const p=new Practice(writeAt(blankScore(1,16),'left',q(0),64).score,60);
  p.setTempo(120,-.5);
  const start=p.tempo.timeAt(-1), position=p.tempo.beatAt(-3500);
  p.advance(-3500);
  assert.equal(p.tempo.timeAt(-1),start);
  assert.equal(p.tempo.beatAt(-3500),position);
  assert.equal(p.tempo.segments.length,2);
});
test('large clock jumps count expired cycles without materializing their history',()=>{
  const p=new Practice(writeAt(blankScore(1,16),'left',q(0),64).score,200);
  let peak=0;const record=p.record.bind(p);
  p.record=(...args)=>{const result=record(...args);peak=Math.max(peak,p.feedback.length);return result;};
  p.advance(86400000);
  assert.equal(p.summary().left.miss,288000);
  assert.ok(peak<=3);
  assert.ok(p.pending.length<=2);
});
test('unmatched display marks are bounded while aggregate statistics remain exact',()=>{
  const p=new Practice(writeAt(blankScore(4,4,4096),'left',q(0),4).score,60);
  for(let i=0;i<2200;i++)p.tap('right',i*10);
  assert.equal(p.summary().right.extra,2200);
  assert.equal(p.feedback.filter(e=>e.kind==='extra').length,2048);
});
test('feedback retains previous cycle and stop does not erase marks',()=>{
  const score=writeAt(blankScore(),'left',q(0),4).score;
  const p=new Practice(score,60);
  p.tap('left',0);p.tap('left',4000);p.tap('left',8000);
  assert.equal(p.feedback.some(e=>e.cycle===0),false);
  assert.equal(p.feedback.some(e=>e.cycle===1),true);
  assert.equal(p.feedback.some(e=>e.cycle===2),true);
  p.stop(8001);assert.equal(p.feedback.length,2);
});
