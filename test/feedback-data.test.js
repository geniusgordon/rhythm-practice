import test from 'node:test';
import assert from 'node:assert/strict';
import {feedbackData} from '../src/feedback-data.js';
import {blankScore,fraction as q} from '../src/score-model.js';
import {writeAt,tieEvent} from '../src/score-edit.js';
import {Practice} from '../src/practice.js';
test('feedback projection preserves tied targets, misses, unmatched and previous cycles',()=>{
  let score=writeAt(blankScore(),'right',q(0),4).score;
  score=writeAt(score,'right',q(1),4).score;score=tieEvent(score,'right',score.right[0].id);
  const p=new Practice(score,60);p.tap('left',200);p.advance(1510);
  const data=feedbackData(score,p,0);
  assert.equal(data.lanes[0].hand,'right');assert.equal(data.lanes[0].targets.length,1);
  assert.equal(data.lanes[0].marks[0].kind,'miss');assert.equal(data.lanes[1].marks[0].kind,'extra');
  assert.equal(feedbackData(score,p,1).lanes[0].marks.length,0);
});
test('exact Swing tap aligns actual mark with notated target and early loop hit stays on target cycle',()=>{
  let score={...blankScore(),feel:'swing'};score=writeAt(score,'right',q(1,2),8).score;
  const p=new Practice(score,120);p.tap('right',1000/3);
  const mark=feedbackData(score,p,0).lanes[0].marks[0];assert.ok(Math.abs(mark.actual-mark.target)<1e-9);
  p.tap('right',2000+1000/3-100);
  const next=feedbackData(score,p,1).lanes[0].marks[0];assert.equal(next.kind,'early');assert.ok(next.actual<next.target);
});
