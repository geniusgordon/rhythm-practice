import test from 'node:test';
import assert from 'node:assert/strict';
import {feedbackMarkup} from '../src/feedback-view.js';
import {blankScore,tuplet} from '../src/score-model.js';
import {writeAt,replaceAt,tieEvent} from '../src/score-edit.js';
import {fraction as q} from '../src/score-time.js';
import {Practice} from '../src/practice.js';
test('manual tie continuations never appear as independent strike targets',()=>{
  for(const grouped of [false,true]) {
    let score=blankScore();
    if(grouped) score=replaceAt(score,'right',q(0),[tuplet()]).score;
    else {
      score=writeAt(score,'right',q(0),4).score;
      score=writeAt(score,'right',q(1),4).score;
    }
    const first=grouped?score.right[0].children[0]:score.right[0];
    score=tieEvent(score,'right',first.id);
    const rendered=feedbackMarkup(score,null,0);
    assert.equal((rendered.html.match(/<circle/g)||[]).length,grouped?2:1);
  }
});
test('timeline feedback contains target, actual position and persistent accessible timing text',()=>{
  const score=writeAt(blankScore(),'left',q(0),4).score;
  const p=new Practice(score,60);
  p.tap('left',-100);p.tap('right',100);p.stop(200);
  const rendered=feedbackMarkup(score,p,0);
  assert.match(rendered.html,/提早 -100 ms/);
  assert.match(rendered.html,/未配對/);
  assert.match(rendered.html,/line x1=/);
  assert.match(rendered.html,/第 1 輪回饋/);
  assert.ok(rendered.html.indexOf('feedback-lane right')<rendered.html.indexOf('feedback-lane left'));
  assert.ok(rendered.width>=580);
});
