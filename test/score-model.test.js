import test from 'node:test';
import assert from 'node:assert/strict';
import {fraction as q,value,cycleLength} from '../src/score-time.js';
import {blankScore,note,gap,tuplet,duration,timeline,compileScore,validateScore,visualFragments,History} from '../src/score-model.js';
import {writeAt,replaceAt,deleteEvent,tieEvent,resizeMeasures,changeMeter,clearScore,removalNeedsConfirmation} from '../src/score-edit.js';

test('blank one-bar score grows freely and changes metadata without fixed eight beats',()=>{
  let score=blankScore();
  assert.equal(value(cycleLength(score)),4);
  assert.equal(compileScore(score).left.length,0);
  score=resizeMeasures(score,3);
  assert.equal(value(cycleLength(score)),12);
  score=changeMeter(score,6,8);
  assert.equal(value(cycleLength(score)),9);
  assert.deepEqual(score.tempoUnit,q(3,2));
  score=resizeMeasures(score,50);
  assert.equal(value(cycleLength(score)),150);
  assert.equal(score.left.length,1);
});
test('sequential write returns advanced cursor, exact tiny gaps and confirmation without mutation',()=>{
  const original=blankScore();
  const first=writeAt(original,'left',q(0),64,true,2);
  assert.deepEqual(first.end,q(7,64));
  assert.equal(first.requiresConfirmation,false);
  assert.equal(original.left[0].kind,'gap');
  const second=writeAt(first.score,'left',first.end,64,false,0);
  assert.deepEqual(second.end,q(11,64));
  assert.equal(compileScore(second.score).left.length,1);
  const overwritten=writeAt(second.score,'left',q(0),64,false,2);
  assert.equal(overwritten.requiresConfirmation,true);
  assert.throws(()=>writeAt(second.score,'left',q(0),64,true,0));
  assert.deepEqual(second.score.right,original.right);
  assert.throws(()=>writeAt(original,'left',q(4),4));
});
test('cross-bar logical note yields one target and multiple visual tied fragments',()=>{
  let score=resizeMeasures(blankScore(3,4),3);
  score=writeAt(score,'left',q(0),1,true,1).score;
  assert.deepEqual(compileScore(score).left.map(e=>e.onsetBeats),[q(0)]);
  const fragments=visualFragments(score,'left').filter(e=>e.kind==='hit');
  assert.equal(fragments.length,2);
  assert.equal(fragments[0].sustain,true);
  assert.equal(fragments[1].continuation,true);
  assert.deepEqual(fragments[1].end,q(6));
});
test('deleting the last authored tuplet child removes the empty group without shifting time',()=>{
  const group=tuplet();
  let score=replaceAt(blankScore(),'right',q(0),[group]).score;
  score=writeAt(score,'right',q(1),4).score;
  const before=structuredClone(score);
  score=deleteEvent(score,'right',group.children[2].id);
  assert.equal(score.right[0].kind,'tuplet');
  score=deleteEvent(score,'right',group.children[1].id);
  assert.equal(score.right[0].kind,'tuplet');
  score=deleteEvent(score,'right',group.children[0].id);
  assert.equal(score.right.some(n=>n.kind==='tuplet'),false);
  assert.deepEqual(compileScore(score).right.map(e=>e.onsetBeats),[q(1)]);
  assert.deepEqual(score.left,before.left);
  assert.equal(before.right[0].children.length,3);
});
test('manual ties suppress continuation onset, deletion repairs ties, loop ties reject',()=>{
  let score=writeAt(blankScore(),'left',q(0),4).score;
  score=writeAt(score,'left',q(1),4).score;
  const first=score.left[0].id, second=score.left[1].id;
  score=tieEvent(score,'left',first);
  assert.equal(compileScore(score).left.length,1);
  score=deleteEvent(score,'left',second);
  assert.equal(score.left[0].tieNext,undefined);
  assert.throws(()=>tieEvent(score,'left',first));
  const bad=blankScore();bad.left=[{...note(1),tieNext:true}];
  assert.throws(()=>validateScore(bad));
});
test('local tuplets allow mixed durations, rest timing and child writes with nominal scaling',()=>{
  let group=tuplet(3,2,8);
  group.children=[note(8),note(16,false),note(16),note(8)];
  let score=replaceAt(blankScore(),'left',q(0),[group]).score;
  assert.deepEqual(compileScore(score).left.map(e=>e.onsetBeats),[q(0),q(1,2),q(2,3)]);
  const edited=writeAt(score,'left',q(0),8,false,0,group.id);
  assert.deepEqual(edited.end,q(1,3));
  assert.equal(edited.requiresConfirmation,true);
  assert.equal(compileScore(edited.score).left.length,2);
  assert.throws(()=>replaceAt(score,'left',q(0),[note(8)]));
  assert.throws(()=>replaceAt(blankScore(),'left',q(7,2),[tuplet()]));
  for (const [a,n] of [[2,3],[5,4],[7,4]]) {
    const g=tuplet(a,n,16);
    assert.deepEqual(duration(g),q(n,4));
    validateScore(replaceAt(blankScore(),'right',q(0),[g]).score);
  }
});
test('measure removal confirms content and refuses partial sustains or groups',()=>{
  let score=resizeMeasures(blankScore(),2);
  assert.equal(removalNeedsConfirmation(score),false);
  score=writeAt(score,'left',q(4),4).score;
  assert.equal(removalNeedsConfirmation(score),true);
  assert.equal(compileScore(resizeMeasures(score,1)).left.length,0);
  const crossing=writeAt(resizeMeasures(blankScore(3,4),2),'left',q(0),1).score;
  assert.throws(()=>resizeMeasures(crossing,1));
  assert.throws(()=>resizeMeasures(blankScore(),0));
});
test('meter changes preserve absolute onsets and reject content truncation or crossing groups',()=>{
  let score=writeAt(blankScore(),'left',q(1),4).score;
  score=changeMeter(score,3,4);
  assert.deepEqual(compileScore(score).left[0].onsetBeats,q(1));
  assert.throws(()=>changeMeter(score,2,8));
  let grouped=replaceAt(blankScore(),'left',q(2),[tuplet(3,2,4)]).score;
  assert.throws(()=>changeMeter(grouped,3,4));
});
test('clear, swap and history retain score metadata and undo all changes',()=>{
  const history=new History(blankScore(6,8,3));
  history.apply(writeAt(history.current,'left',q(0),4).score);
  history.apply({...history.current,left:history.current.right,right:history.current.left});
  assert.equal(compileScore(history.current).right.length,1);
  history.apply(clearScore(history.current));
  assert.equal(history.current.measures,3);
  assert.deepEqual(history.current.grouping,[3,3]);
  assert.equal(compileScore(history.undo()).right.length,1);
  assert.equal(compileScore(history.undo()).left.length,1);
  history.redo(); assert.equal(compileScore(history.current).right.length,1);
});
test('overwrite removes incoming ties to replaced endpoints at top level and inside groups',()=>{
  for (const grouped of [false,true]) {
    let score=blankScore(), groupId=null;
    if (grouped) {
      const group=tuplet(); groupId=group.id;
      score=replaceAt(score,'left',q(0),[group]).score;
    } else {
      score=writeAt(score,'left',q(0),4).score;
      score=writeAt(score,'left',q(1),4).score;
    }
    const list=grouped?score.left[0].children:score.left;
    score=tieEvent(score,'left',list[0].id);
    const before=structuredClone(score), oldId=list[1].id;
    const at=grouped?q(1,3):q(1);
    const result=writeAt(score,'left',at,grouped?8:4,true,0,groupId);
    const changed=grouped?result.score.left[0].children:result.score.left;
    assert.notEqual(changed[1].id,oldId);
    assert.equal(changed[0].tieNext,undefined);
    assert.equal(result.requiresConfirmation,true);
    assert.ok(compileScore(result.score).left.some(e=>e.onsetBeats.numerator===at.numerator && e.onsetBeats.denominator===at.denominator));
    assert.deepEqual(score,before);
    assert.deepEqual(changed.slice(2),(grouped?score.left[0].children:score.left).slice(2));
  }
});
test('replacement structure rejects deep nesting and huge arrays before duration access',()=>{
  const original=blankScore(), before=structuredClone(original);
  let nested=note();
  for (let i=0;i<10000;i++) nested={id:`nested-${i}`,kind:'tuplet',actual:3,normal:2,base:8,children:[nested]};
  assert.throws(()=>replaceAt(original,'left',q(0),[nested]),/巢狀/);
  let reads=0;
  const huge={...tuplet(),children:Array.from({length:20000},(_,i)=>({id:`huge-${i}`,kind:'gap',get duration(){reads++;return q(1);}}))};
  assert.throws(()=>replaceAt(original,'left',q(0),[huge]),/超限/);
  assert.equal(reads,0);
  assert.deepEqual(original,before);
  const maximum=resizeMeasures(blankScore(),128);
  const leaves=Array.from({length:8192},()=>note(64));
  const accepted=replaceAt(maximum,'left',q(0),leaves).score;
  assert.equal(compileScore(accepted).left.length,8192);
});
test('validator rejects duplicated IDs, bad totals, nested groups and sparse children',()=>{
  const bad=blankScore();bad.right=bad.left;
  assert.throws(()=>validateScore(bad));
  const nested=tuplet();nested.children=[tuplet()];
  assert.throws(()=>replaceAt(blankScore(),'left',q(0),[nested]));
  const sparse=tuplet();delete sparse.children[1];
  assert.throws(()=>replaceAt(blankScore(),'left',q(0),[sparse]));
});
