import test from 'node:test';
import assert from 'node:assert/strict';
import {soundEvents} from '../src/sound-events.js';
import {Practice} from '../src/practice.js';
import {blankScore,tuplet} from '../src/score-model.js';
import {writeAt,replaceAt} from '../src/score-edit.js';
import {fraction as q} from '../src/score-time.js';

test('6/8 beat stream produces four count-in pulses and two BPM clicks per measure',()=>{
  const p=new Practice(writeAt(blankScore(6,8),'left',q(0),8).score,60);
  assert.deepEqual(soundEvents(p,-6,3,'beat').map(e=>e.position),[-6,-4.5,-3,-1.5,0,1.5]);
  assert.equal(p.tempo.timeAt(3),2000);
});
test('irregular grouping accents occupy actual denominator positions, not equal groups',()=>{
  const p=new Practice(writeAt(blankScore(5,8),'left',q(0),8).score,60);
  const events=soundEvents(p,0,2.5,'beat');
  assert.deepEqual(events.map(e=>e.position),[0,.5,1,1.5,2]);
  assert.deepEqual(events.filter(e=>e.frequency===1100).map(e=>e.position),[0,1]);
});
test('hand modes emit off-lattice dotted and tuplet onsets without hidden clicks',()=>{
  let score=writeAt(blankScore(),'left',q(0),64,true,2).score;
  score=writeAt(score,'left',q(7,64),64).score;
  score=replaceAt(score,'right',q(0),[tuplet(7,4,16)]).score;
  const p=new Practice(score,60);
  assert.deepEqual(soundEvents(p,0,1,'left').map(e=>e.position),[0,7/64]);
  assert.equal(soundEvents(p,0,1,'right').length,7);
  assert.equal(soundEvents(p,0,1,'both').length,9);
  assert.ok(soundEvents(p,0,1,'both').every(e=>[330,660].includes(e.frequency)));
});
test('tiny windows immediately after loop boundary include boundary onset exactly once',()=>{
  const p=new Practice(writeAt(blankScore(),'left',q(0),4).score,60);
  for(const mode of ['left','beat','subdivision']) {
    assert.equal(soundEvents(p,4,4+5e-10,mode).length,1,mode);
    assert.equal(soundEvents(p,4-5e-10,4,mode).length,0,mode);
  }
});
test('adjacent schedule windows do not duplicate boundaries and preserve all modes',()=>{
  const p=new Practice(writeAt(blankScore(),'left',q(0),4).score,60);
  for(const mode of ['beat','subdivision','left','right','both']) {
    const full=soundEvents(p,0,8,mode,3);
    const windows=[...soundEvents(p,0,1/3,mode,3),...soundEvents(p,1/3,4,mode,3),...soundEvents(p,4,8,mode,3)];
    assert.deepEqual(windows,full,mode);
  }
});
